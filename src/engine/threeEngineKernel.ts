import {
  QolbuBytecodeVm,
  assembleQolbuAsm,
  compileQvmProgram,
  type QvmCompiledProgram,
  type QvmInstruction,
} from './bytecodeVm';
import {
  resolveRuntimeCompatibilityProfile,
  type CompatibilityTierId,
  type DeviceCompatibilityProbe,
  type RuntimeCompatibilityProfile,
} from './qolbuCore';
import type { GameRuntimeConfig, QualityPresetId } from './types';

export interface BrowserHardwareProbeResult {
  gpuRenderer: string;
  gpuVendor: string;
  isSoftwareGl: boolean;
  isMobileGpu: boolean;
  webgl2Available: boolean;
  webgpuAvailable: boolean;
  cpuCores: number;
  deviceMemoryGb: number;
  profile: RuntimeCompatibilityProfile;
  recommendedPreset: QualityPresetId;
}

export interface LiveQvmTelemetry {
  crc32Hex: string;
  instructionCount: number;
  lastCycles: number;
  clampedDt: number;
  moveValid: number;
  rebaseX: number;
  rebaseZ: number;
  lodLevel: number;
  thermalThrottle: number;
  nanGuarded: boolean;
  thermalLabel: 'COOL' | 'WARM' | 'ECO_THROTTLE';
  effectiveDpr: number;
  postFxAllowed: boolean;
  shadowsAllowed: boolean;
  targetFps: number;
}

/**
 * Probes WebGL2, WebGPU, CPU cores, RAM, and GPU renderer string cleanly,
 * immediately releasing the probe GL context via WEBGL_lose_context so no VRAM leaks.
 */
export function probeBrowserHardwareProfile(): BrowserHardwareProbeResult {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number; gpu?: unknown }) : undefined;
  const cpuCores = Math.max(1, Number(nav?.hardwareConcurrency ?? 4) || 4);
  const deviceMemoryGb = Math.max(1, Number(nav?.deviceMemory ?? 4) || 4);
  const webgpuAvailable = Boolean(nav && 'gpu' in nav && nav.gpu);
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isMobileUa = /Android|iPhone|iPad|Mobile|Itel/i.test(ua);

  let gpuRenderer = 'CPU / Headless Rasterizer';
  let gpuVendor = 'Unknown';
  let webgl2Available = false;
  let isSoftwareGl = true;

  if (typeof document !== 'undefined') {
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2');
      if (probeGl) {
        webgl2Available = true;
        const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
        gpuRenderer = String(probeGl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER) ?? '');
        gpuVendor = String(probeGl.getParameter(dbg ? dbg.UNMASKED_VENDOR_WEBGL : probeGl.VENDOR) ?? '');
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa Offscreen/i.test(gpuRenderer);
        probeGl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      webgl2Available = false;
      isSoftwareGl = true;
    }
  }

  const isMaliOrLowEndGpu = /Mali-G57|Mali-G52|Mali-T|PowerVR|Adreno [345]/i.test(gpuRenderer);
  const isLowRamDevice = deviceMemoryGb <= 3 || (isMobileUa && isMaliOrLowEndGpu);

  const signals: DeviceCompatibilityProbe = {
    isLowRamDevice,
    deviceMemoryGb,
    cpuCores,
    webgl2Available,
    webgpuAvailable,
    isSoftwareGl,
  };
  const profile = resolveRuntimeCompatibilityProfile(signals);
  const recommendedPreset: QualityPresetId =
    profile.tier === 'T0' || profile.tier === 'T1'
      ? 'itel_a70_eco'
      : profile.tier === 'T2'
        ? 'hd_stylized'
        : 'ultra_pbr';

  return {
    gpuRenderer,
    gpuVendor,
    isSoftwareGl,
    isMobileGpu: isMobileUa || isMaliOrLowEndGpu,
    webgl2Available,
    webgpuAvailable,
    cpuCores,
    deviceMemoryGb,
    profile,
    recommendedPreset,
  };
}

export const FRAME_KERNEL_QASM_SOURCE = `; QolbuVM v14 Real-Time 3D Frame Governor & Kinematics Kernel
; Inputs mapped in pre-allocated registers R0..R7:
; R0 = rawDt, R1 = dx, R2 = dz, R3 = playerX, R4 = playerZ
; R5 = camDist, R6 = tierIdx (0..3), R7 = frameMs, R8 = budgetMs
CLAMP_DT R9, R0       ; R9 = clampedDt [DT_MIN_SEC..DT_MAX_SEC]
CHECK_MOVE R10, R1, R2 ; R10 = 1 if move step within anti-exploit cap
REBASE_500 R11, R3    ; R11 = origin rebase delta X
REBASE_500 R12, R4    ; R12 = origin rebase delta Z
LOD_SEL R13, R5, R6   ; R13 = tier-aware LOD tier (0..3)
THERMAL_GUARD R14, R7, R8 ; R14 = thermal throttle level (0..2)
JZ R10, skip_valid
EMIT_FSM 101          ; FSM_FRAME_STEP_OK
skip_valid:
JNZ R14, thermal_warn
HALT
thermal_warn:
EMIT_FSM 702          ; FSM_THERMAL_THROTTLE
HALT`;

/**
 * Zero-GC pre-compiled QVM13/v14 frame kernel bound directly into the 3D render tick.
 * Reads scalar inputs into registers R0..R8, executes deterministic assembly bytecode in <= 12 cycles,
 * and outputs LOD tier, thermal throttle level, origin rebase shifts, and clamped dt in-place.
 */
export class LiveQvmFrameKernel {
  private readonly vm = new QolbuBytecodeVm();
  private compiled: QvmCompiledProgram;
  public readonly instructions: QvmInstruction[];
  public readonly telemetry: LiveQvmTelemetry;

  // Hysteresis thermal & DPR state
  private emaFrameMs = 16.6;
  private overheatFrames = 0;
  private cooldownFrames = 0;
  private dprScale = 1.0;

  constructor(customSource: string = FRAME_KERNEL_QASM_SOURCE) {
    const assembled = assembleQolbuAsm(customSource, { optimize: true });
    const compiled = assembled.valid ? compileQvmProgram(assembled.binary) : null;
    if (!compiled) {
      throw new Error(`Failed to compile LiveQvmFrameKernel: ${assembled.errors.join('; ')}`);
    }
    this.compiled = compiled;
    this.instructions = assembled.instructions;
    this.telemetry = {
      crc32Hex: compiled.crc32Hex,
      instructionCount: compiled.instructionCount,
      lastCycles: 0,
      clampedDt: 0.033,
      moveValid: 1,
      rebaseX: 0,
      rebaseZ: 0,
      lodLevel: 0,
      thermalThrottle: 0,
      nanGuarded: false,
      thermalLabel: 'COOL',
      effectiveDpr: 1.0,
      postFxAllowed: false,
      shadowsAllowed: false,
      targetFps: 30,
    };
  }

  public hotReloadAssembly(source: string): { ok: boolean; errors: string[]; crc32Hex: string } {
    const assembled = assembleQolbuAsm(source, { optimize: true });
    if (!assembled.valid) {
      return { ok: false, errors: assembled.errors, crc32Hex: this.compiled.crc32Hex };
    }
    const nextCompiled = compileQvmProgram(assembled.binary);
    if (!nextCompiled) {
      return { ok: false, errors: ['CRC32 verification failed after assembly'], crc32Hex: this.compiled.crc32Hex };
    }
    this.compiled = nextCompiled;
    this.telemetry.crc32Hex = nextCompiled.crc32Hex;
    this.telemetry.instructionCount = nextCompiled.instructionCount;
    return { ok: true, errors: [], crc32Hex: nextCompiled.crc32Hex };
  }

  public stepZeroAlloc(
    rawDt: number,
    dx: number,
    dz: number,
    playerX: number,
    playerZ: number,
    camDist: number,
    tier: CompatibilityTierId,
    measuredFrameMs: number,
    isSoftwareGl: boolean,
    tsrRenderScale: number,
    devicePixelRatio: number
  ): LiveQvmTelemetry {
    const tierIdx = tier === 'T0' ? 0 : tier === 'T1' ? 1 : tier === 'T2' ? 2 : 3;
    const targetFps = tier === 'T0' ? 24 : tier === 'T1' ? 30 : 60;
    const budgetMs = 1000 / targetFps;

    // Smooth frame time EMA so single GC pauses don't thrash DPR
    this.emaFrameMs = this.emaFrameMs * 0.85 + Math.max(0.5, Math.min(120, measuredFrameMs)) * 0.15;

    const regs = this.vm.registers;
    regs[0] = rawDt;
    regs[1] = dx;
    regs[2] = dz;
    regs[3] = playerX;
    regs[4] = playerZ;
    regs[5] = camDist;
    regs[6] = tierIdx;
    regs[7] = this.emaFrameMs;
    regs[8] = budgetMs;

    const cycles = this.vm.runCompiledZeroAlloc(this.compiled, 128);
    const thermalLvl = Math.round(regs[14] || 0);

    // Hysteresis thermal DPR governor (zero oscillation)
    if (thermalLvl >= 1 && !isSoftwareGl) {
      this.overheatFrames += 1;
      this.cooldownFrames = 0;
      if (this.overheatFrames >= 12) {
        this.dprScale = Math.max(0.65, this.dprScale - 0.1);
        this.overheatFrames = 0;
      }
    } else {
      this.cooldownFrames += 1;
      this.overheatFrames = 0;
      if (this.cooldownFrames >= 30 && this.dprScale < 1.0) {
        this.dprScale = Math.min(1.0, this.dprScale + 0.05);
        this.cooldownFrames = 0;
      }
    }

    const tierMaxDpr = isSoftwareGl
      ? 1.0
      : tier === 'T0'
        ? 0.85
        : tier === 'T1'
          ? 1.1
          : tier === 'T2'
            ? 1.5
            : Math.min(2.0, devicePixelRatio);

    const effectiveDpr = isSoftwareGl
      ? 1.0
      : Number(Math.max(0.6, Math.min(tierMaxDpr, tierMaxDpr * tsrRenderScale * this.dprScale)).toFixed(2));

    this.telemetry.lastCycles = cycles;
    this.telemetry.clampedDt = regs[9];
    this.telemetry.moveValid = regs[10] === 0 ? 0 : 1;
    this.telemetry.rebaseX = regs[11];
    this.telemetry.rebaseZ = regs[12];
    this.telemetry.lodLevel = Math.round(regs[13] || 0);
    this.telemetry.thermalThrottle = thermalLvl;
    this.telemetry.nanGuarded = this.vm.wasNanGuarded();
    this.telemetry.thermalLabel = thermalLvl >= 2 ? 'ECO_THROTTLE' : thermalLvl === 1 ? 'WARM' : 'COOL';
    this.telemetry.effectiveDpr = effectiveDpr;
    this.telemetry.postFxAllowed = !isSoftwareGl && (tier === 'T2' || tier === 'T3') && thermalLvl < 2;
    this.telemetry.shadowsAllowed = !isSoftwareGl && (tier === 'T2' || tier === 'T3') && thermalLvl < 2;
    this.telemetry.targetFps = thermalLvl >= 2 && (tier === 'T0' || tier === 'T1') ? 20 : targetFps;

    return this.telemetry;
  }
}

/**
 * Zero-GC analytical ray-vs-pillar-cylinder camera pull-in check.
 * Pulls camera inward cleanly when an arena pillar sits along the line of sight from target to desired camera.
 */
export function computeCameraWallPullInFraction(
  targetX: number,
  targetZ: number,
  camX: number,
  camZ: number,
  pillars: ReadonlyArray<readonly [number, number]>,
  pillarRadius = 1.35,
  minFraction = 0.35
): number {
  const vx = camX - targetX;
  const vz = camZ - targetZ;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.25) return 1;

  let bestFrac = 1;
  const rSq = pillarRadius * pillarRadius;

  for (let i = 0; i < pillars.length; i++) {
    const px = pillars[i][0] - targetX;
    const pz = pillars[i][1] - targetZ;
    const t = Math.max(0.05, Math.min(0.95, (px * vx + pz * vz) / lenSq));
    const closestX = vx * t;
    const closestZ = vz * t;
    const dx = px - closestX;
    const dz = pz - closestZ;
    if (dx * dx + dz * dz < rSq) {
      const pull = Math.max(minFraction, t - 0.12);
      if (pull < bestFrac) bestFrac = pull;
    }
  }
  return bestFrac;
}

export function snapWorldCoordinate(value: number, stepMeters = 0.5): number {
  if (!Number.isFinite(value) || !Number.isFinite(stepMeters) || stepMeters <= 0) return value;
  return Math.round(value / stepMeters) * stepMeters;
}

export interface SceneHierarchyNode {
  id: string;
  label: string;
  kind: 'actor' | 'instanced' | 'light' | 'environment' | 'goal';
  drawCalls: number;
  position: [number, number, number];
  lodNote: string;
}

export function buildSceneHierarchyList(
  cfg: GameRuntimeConfig,
  lodLevel: number
): SceneHierarchyNode[] {
  return [
    {
      id: 'hero_guardian',
      label: 'Hero Guardian Rig (SSS + Chaos Cloth)',
      kind: 'actor',
      drawCalls: 7,
      position: [0, 0, 8],
      lodNote: `LOD0 (9-part Instanced Composite)`,
    },
    {
      id: 'sanctuary_pillars',
      label: `Arena Pillars (${cfg.layoutTopology ?? 'ring_sanctuary'})`,
      kind: 'instanced',
      drawCalls: 5,
      position: [0, 0, 0],
      lodNote: `8x InstancedMesh · LOD${lodLevel}`,
    },
    {
      id: 'resonance_shards',
      label: `Resonance Cores (${cfg.shardCount} Active)`,
      kind: 'instanced',
      drawCalls: 3,
      position: [0, 1.15, 0],
      lodNote: `3x InstancedMesh`,
    },
    {
      id: 'north_gate',
      label: 'North Sanctuary Portal Gate',
      kind: 'goal',
      drawCalls: 3,
      position: [0, 0, -11.5],
      lodNote: `Grounded Pedestal + Halo`,
    },
    {
      id: 'perimeter_outcrops',
      label: 'Natural Stone Outcrop Perimeter',
      kind: 'instanced',
      drawCalls: 1,
      position: [0, 0, 0],
      lodNote: `14x InstancedMesh (1 DC)`,
    },
    {
      id: 'water_moat_caustics',
      label: 'Voronoi Caustics Water Moat',
      kind: 'environment',
      drawCalls: 1,
      position: [0, 0.04, 0],
      lodNote: `Dual-Voronoi GLSL`,
    },
    {
      id: 'lighting_rig',
      label: 'Sun Key + Hemisphere GI + Bleed Light',
      kind: 'light',
      drawCalls: 0,
      position: [16, 28, 14],
      lodNote: `ACESFilmic + PMREM IBL`,
    },
  ];
}
