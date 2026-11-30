import type { VirtualTextureBudgetStats, VirtualTextureSlotConfig } from './types';

export const VT_ALLOCATOR_CONSTANTS = {
  MAX_SLOTS: 32,
  HARD_VRAM_CAP_1GB_MB: 1024,
  MOBILE_ITEL_TEX_CAP_MB: 160,
  HD_STYLIZED_TEX_CAP_MB: 384,
  ULTRA_DESKTOP_TEX_CAP_MB: 896, // Strictly below 1024 MB (1 GB) ceiling
  OFFSCREEN_EVICT_GRACE_MS: 850,
  MAX_VISIBLE_DIST_SQ: 26 * 26,
  CLOSE_PROXIMITY_DIST_SQ: 10 * 10,
} as const;

/**
 * Zero-GC Structure-of-Arrays (SoA) Virtual Texturing Memory Budget Allocator.
 * Operates exclusively over pre-allocated TypedArrays in the render hot loop
 * to enforce < 1 GB (1024 MB) VRAM on desktop and <= 160 MB texture ceilings
 * on low-end mobile devices (Itel A70) with zero per-frame heap allocations.
 */
export class ZeroGcVirtualTextureAllocator {
  private readonly capacity: number;
  private slotCount = 0;
  private budgetCapMb: number;
  private baseSystemTexMb: number;

  // Pre-allocated SoA buffers (zero allocations during render loop)
  private readonly slotIds: string[];
  private readonly posX: Float32Array;
  private readonly posZ: Float32Array;
  private readonly radius: Float32Array;
  private readonly highResMb: Float32Array;
  private readonly lowMipMb: Float32Array;
  private readonly pinned: Uint8Array;
  private readonly activeRefs: Uint16Array;
  private readonly residentTier: Uint8Array; // 0 = low_mip/evicted, 1 = high_res
  private readonly lastSeenMs: Float64Array;
  private readonly distSqScratch: Float32Array;

  // Pre-allocated reusable stats object (mutated in-place)
  private readonly stats: VirtualTextureBudgetStats = {
    activeVramMb: 0,
    lowMipVramMb: 0,
    budgetCapMb: VT_ALLOCATOR_CONSTANTS.MOBILE_ITEL_TEX_CAP_MB,
    hard1GbCapMb: VT_ALLOCATOR_CONSTANTS.HARD_VRAM_CAP_1GB_MB,
    totalTiles: 0,
    highResResidentCount: 0,
    evictedThisStep: 0,
    promotedThisStep: 0,
    totalEvictions: 0,
    peakVramMb: 0,
    under1GbCap: true,
  };

  constructor(
    initialBudgetCapMb: number = VT_ALLOCATOR_CONSTANTS.MOBILE_ITEL_TEX_CAP_MB,
    baseSystemTexMb: number = 18,
    capacity: number = VT_ALLOCATOR_CONSTANTS.MAX_SLOTS
  ) {
    this.capacity = Math.max(4, Math.min(128, capacity));
    this.baseSystemTexMb = Math.max(0, baseSystemTexMb);
    this.budgetCapMb = Math.min(
      VT_ALLOCATOR_CONSTANTS.HARD_VRAM_CAP_1GB_MB - 1,
      Math.max(48, initialBudgetCapMb)
    );
    this.slotIds = new Array<string>(this.capacity);
    this.posX = new Float32Array(this.capacity);
    this.posZ = new Float32Array(this.capacity);
    this.radius = new Float32Array(this.capacity);
    this.highResMb = new Float32Array(this.capacity);
    this.lowMipMb = new Float32Array(this.capacity);
    this.pinned = new Uint8Array(this.capacity);
    this.activeRefs = new Uint16Array(this.capacity);
    this.residentTier = new Uint8Array(this.capacity);
    this.lastSeenMs = new Float64Array(this.capacity);
    this.distSqScratch = new Float32Array(this.capacity);
    this.stats.budgetCapMb = this.budgetCapMb;
    this.recomputeStats(0, 0);
  }

  /**
   * Updates budget ceiling while guaranteeing strict < 1 GB (1024 MB) invariant.
   */
  public setBudgetCapMb(capMb: number): void {
    const clamped = Math.min(VT_ALLOCATOR_CONSTANTS.HARD_VRAM_CAP_1GB_MB - 1, Math.max(48, capMb));
    this.budgetCapMb = clamped;
    this.stats.budgetCapMb = clamped;
  }

  public getSlotId(slotIdx: number): string {
    return slotIdx >= 0 && slotIdx < this.slotCount ? this.slotIds[slotIdx] : '';
  }

  public getResidentTier(slotIdx: number): number {
    return slotIdx >= 0 && slotIdx < this.slotCount ? this.residentTier[slotIdx] : 0;
  }

  public setActiveRefs(slotIdx: number, refs: number): void {
    if (slotIdx >= 0 && slotIdx < this.slotCount) {
      this.activeRefs[slotIdx] = Math.max(0, Math.min(65535, refs | 0));
    }
  }

  public setPinned(slotIdx: number, isPinned: boolean): void {
    if (slotIdx >= 0 && slotIdx < this.slotCount) {
      this.pinned[slotIdx] = isPinned ? 1 : 0;
    }
  }

  /**
   * Registers a virtual texture tile or high-res sector at setup time.
   * Returns its integer slot index, or -1 if capacity is reached.
   */
  public registerTile(config: VirtualTextureSlotConfig, nowMs: number = 0): number {
    if (this.slotCount >= this.capacity) return -1;
    const idx = this.slotCount;
    this.slotCount += 1;

    this.slotIds[idx] = config.id;
    this.posX[idx] = config.posX;
    this.posZ[idx] = config.posZ;
    this.radius[idx] = Math.max(0.5, config.radius);
    const lowMb = Math.max(0.5, config.lowMipMb);
    const highMb = Math.max(lowMb, config.highResMb);
    this.lowMipMb[idx] = lowMb;
    this.highResMb[idx] = highMb;
    this.pinned[idx] = config.pinned ? 1 : 0;
    this.activeRefs[idx] = Math.max(0, config.activeRefs ?? 0);
    this.residentTier[idx] = config.startHighRes ? 1 : 0;
    this.lastSeenMs[idx] = nowMs;
    this.distSqScratch[idx] = 0;

    this.recomputeStats(0, 0);
    return idx;
  }

  /**
   * Per-frame Zero-GC budget enforcement pass.
   * Checks frustum cone visibility + LRU age + memory cap, evicting off-screen
   * high-res textures first (preserving pinned & visible slots unless cap requires emergency trim).
   */
  public stepVisibilityAndEvict(
    camX: number,
    camZ: number,
    camForwardX: number,
    camForwardZ: number,
    nowMs: number,
    onEvictHighRes?: (slotIdx: number) => void,
    onPromoteHighRes?: (slotIdx: number) => void
  ): VirtualTextureBudgetStats {
    const fLen = Math.hypot(camForwardX, camForwardZ) || 1;
    const dirX = camForwardX / fLen;
    const dirZ = camForwardZ / fLen;

    let currentVram = this.baseSystemTexMb;
    for (let i = 0; i < this.slotCount; i++) {
      currentVram += this.residentTier[i] === 1 ? this.highResMb[i] : this.lowMipMb[i];
    }

    let evictedThisStep = 0;
    let promotedThisStep = 0;
    const pressureThreshold = this.budgetCapMb * 0.85;

    // Pass 1: Evaluate visibility & aggressively evict off-screen high-res tiles
    for (let i = 0; i < this.slotCount; i++) {
      const dx = this.posX[i] - camX;
      const dz = this.posZ[i] - camZ;
      const distSq = dx * dx + dz * dz;
      this.distSqScratch[i] = distSq;

      const rad = this.radius[i];
      const maxVisibleDistSq = (26 + rad) * (26 + rad);
      const closeDistSq = (9 + rad) * (9 + rad);

      let visible = false;
      if (distSq <= closeDistSq) {
        visible = true;
      } else if (distSq <= maxVisibleDistSq) {
        const invDist = 1 / Math.sqrt(distSq);
        const dot = dx * invDist * dirX + dz * invDist * dirZ;
        // ~120 deg horizontal frustum cone (dot >= 0.22)
        visible = dot >= 0.22;
      }

      if (visible) {
        this.lastSeenMs[i] = nowMs;
      } else if (this.residentTier[i] === 1 && this.pinned[i] === 0) {
        const ageMs = nowMs - this.lastSeenMs[i];
        const overPressure = currentVram >= pressureThreshold;
        const graceExpired = ageMs >= VT_ALLOCATOR_CONSTANTS.OFFSCREEN_EVICT_GRACE_MS;
        // Guardrail: never evict unpinned tiles that are visible; only evict off-screen tiles
        if (overPressure || graceExpired) {
          this.residentTier[i] = 0;
          currentVram -= this.highResMb[i] - this.lowMipMb[i];
          evictedThisStep += 1;
          this.stats.totalEvictions += 1;
          if (onEvictHighRes) onEvictHighRes(i);
        }
      }
    }

    // Pass 2: Emergency LRU trim if still above strict cap (never exceeding 1GB or mobile cap)
    while (currentVram > this.budgetCapMb) {
      let victimIdx = -1;
      let worstScore = -1;

      for (let i = 0; i < this.slotCount; i++) {
        if (this.residentTier[i] !== 1 || this.pinned[i] === 1) continue;
        // Prefer slots with 0 activeRefs & farthest / oldest lastSeenMs
        const refPenalty = this.activeRefs[i] === 0 ? 1_000_000 : 0;
        const score = refPenalty + Math.max(0, nowMs - this.lastSeenMs[i]) + this.distSqScratch[i];
        if (score > worstScore) {
          worstScore = score;
          victimIdx = i;
        }
      }

      if (victimIdx === -1) break;
      this.residentTier[victimIdx] = 0;
      currentVram -= this.highResMb[victimIdx] - this.lowMipMb[victimIdx];
      evictedThisStep += 1;
      this.stats.totalEvictions += 1;
      if (onEvictHighRes) onEvictHighRes(victimIdx);
    }

    // Pass 3: Promote closest visible low-mip tiles if headroom exists strictly below budgetCapMb
    for (let i = 0; i < this.slotCount; i++) {
      if (this.residentTier[i] === 1) continue;
      if (this.lastSeenMs[i] !== nowMs) continue; // Only promote tiles visible this tick
      const deltaMb = this.highResMb[i] - this.lowMipMb[i];
      if (currentVram + deltaMb <= this.budgetCapMb && currentVram + deltaMb < VT_ALLOCATOR_CONSTANTS.HARD_VRAM_CAP_1GB_MB) {
        this.residentTier[i] = 1;
        currentVram += deltaMb;
        promotedThisStep += 1;
        if (onPromoteHighRes) onPromoteHighRes(i);
      }
    }

    return this.recomputeStats(evictedThisStep, promotedThisStep);
  }

  public getStatsSnapshot(): VirtualTextureBudgetStats {
    return this.stats;
  }

  private recomputeStats(evictedThisStep: number, promotedThisStep: number): VirtualTextureBudgetStats {
    let activeVram = this.baseSystemTexMb;
    let lowMipTotal = this.baseSystemTexMb;
    let highCount = 0;

    for (let i = 0; i < this.slotCount; i++) {
      lowMipTotal += this.lowMipMb[i];
      if (this.residentTier[i] === 1) {
        activeVram += this.highResMb[i];
        highCount += 1;
      } else {
        activeVram += this.lowMipMb[i];
      }
    }

    this.stats.activeVramMb = Number(activeVram.toFixed(1));
    this.stats.lowMipVramMb = Number(lowMipTotal.toFixed(1));
    this.stats.totalTiles = this.slotCount;
    this.stats.highResResidentCount = highCount;
    this.stats.evictedThisStep = evictedThisStep;
    this.stats.promotedThisStep = promotedThisStep;
    if (this.stats.activeVramMb > this.stats.peakVramMb) {
      this.stats.peakVramMb = this.stats.activeVramMb;
    }
    this.stats.under1GbCap = this.stats.activeVramMb < VT_ALLOCATOR_CONSTANTS.HARD_VRAM_CAP_1GB_MB;
    return this.stats;
  }
}
