/**
 * Deterministic Gameplay Kernel Utilities.
 * Adopts patterns from rot.js (seeded Mulberry32 PRNG), Rapier/Collision sweeps (Circle-vs-AABB push-out),
 * Yuka (Attack Token Crowd Pool), and spring damping / quadratic trauma camera shake.
 */
import type { ArenaLayoutTopology } from './types';

export class SeededPrng {
  private state: number;

  constructor(seed = 1337) {
    this.state = seed >>> 0 || 1;
  }

  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}

export class AttackTokenPool {
  private readonly maxConcurrent: number;
  private readonly owners = new Set<number>();

  constructor(maxConcurrent = 2) {
    this.maxConcurrent = Math.max(1, maxConcurrent);
  }

  acquire(enemyIdx: number): boolean {
    if (this.owners.has(enemyIdx)) return true;
    if (this.owners.size >= this.maxConcurrent) return false;
    this.owners.add(enemyIdx);
    return true;
  }

  release(enemyIdx: number): void {
    this.owners.delete(enemyIdx);
  }

  clear(): void {
    this.owners.clear();
  }

  activeCount(): number {
    return this.owners.size;
  }
}

export interface CircleAabbResolution {
  collided: boolean;
  x: number;
  z: number;
}

/**
 * Zero-allocation scalar Circle vs AABB collision push-out in XZ plane.
 * Keeps hero and AI entities sliding smoothly around architectural pillars & gate pedestal.
 */
export function resolveCircleAabbCollision(
  cx: number,
  cz: number,
  radius: number,
  boxX: number,
  boxZ: number,
  halfW: number,
  halfD: number,
  out: CircleAabbResolution = { collided: false, x: cx, z: cz }
): CircleAabbResolution {
  const closestX = Math.max(boxX - halfW, Math.min(cx, boxX + halfW));
  const closestZ = Math.max(boxZ - halfD, Math.min(cz, boxZ + halfD));
  const dx = cx - closestX;
  const dz = cz - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    out.collided = false;
    out.x = cx;
    out.z = cz;
    return out;
  }

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const push = radius - dist;
    out.collided = true;
    out.x = cx + (dx / dist) * push;
    out.z = cz + (dz / dist) * push;
    return out;
  }

  // Fallback when circle center is exactly inside box
  const penLeft = Math.abs(cx - (boxX - halfW));
  const penRight = Math.abs(boxX + halfW - cx);
  const penTop = Math.abs(cz - (boxZ - halfD));
  const penBottom = Math.abs(boxZ + halfD - cz);
  const minPen = Math.min(penLeft, penRight, penTop, penBottom);

  out.collided = true;
  if (minPen === penLeft) {
    out.x = boxX - halfW - radius;
    out.z = cz;
  } else if (minPen === penRight) {
    out.x = boxX + halfW + radius;
    out.z = cz;
  } else if (minPen === penTop) {
    out.x = cx;
    out.z = boxZ - halfD - radius;
  } else {
    out.x = cx;
    out.z = boxZ + halfD + radius;
  }
  return out;
}

export function stepExponentialDamp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function advanceTrauma(trauma: number, dt: number, decayPerSec = 2.4): {
  nextTrauma: number;
  shakeIntensity: number;
} {
  const clamped = Math.min(1, Math.max(0, trauma));
  const shakeIntensity = clamped * clamped;
  const nextTrauma = Math.max(0, clamped - decayPerSec * dt);
  return { nextTrauma, shakeIntensity };
}

export interface ProceduralArenaTopologyCoords {
  pillarPositions: Array<[number, number]>;
  shardCoords: Array<[number, number]>;
  enemyHomes: Array<[number, number]>;
}

/**
 * Generates non-overlapping procedural pillar, shard, and enemy home coordinates
 * from (variationSeed, layoutTopology) while keeping hero spawn (0, 8) and North Gate (0, -11.5) clear.
 */
export function computeArenaTopologyCoords(
  variationSeed = 0x13579bdf,
  layoutTopology: ArenaLayoutTopology = 'ring_sanctuary'
): ProceduralArenaTopologyCoords {
  const rng = new SeededPrng(variationSeed);
  const angleOffset = (rng.next() - 0.5) * 0.45;
  const jitter = () => (rng.next() - 0.5) * 1.6;

  const isClearSpot = (x: number, z: number, minRad = 2.9): boolean => {
    if (Math.hypot(x - 0, z - 8) < minRad) return false;
    if (Math.hypot(x - 0, z + 11.5) < 3.4) return false;
    return Math.hypot(x, z) <= 21.2;
  };

  let rawPillars: Array<[number, number]>;
  let rawShards: Array<[number, number]>;
  let enemyHomes: Array<[number, number]>;

  if (layoutTopology === 'voxel_steppes') {
    rawPillars = [
      [-6.5, -10.5], [6.5, -10.5],
      [-6.5, -2.5], [6.5, -2.5],
      [-6.5, 5.5], [6.5, 5.5],
      [-14.5, -3.5], [14.5, -3.5],
    ];
    rawShards = [
      [-10.5, 4.5], [10.5, 4.5],
      [-3.4, 0.5], [3.4, 0.5],
      [-11.5, -7.5], [11.5, -7.5],
      [-3.6, -15.2], [3.6, -15.2],
    ];
    enemyHomes = [[-10.5, -2], [10.5, -2], [0, -5.5]];
  } else if (layoutTopology === 'spiral_gauntlet') {
    rawPillars = Array.from({ length: 8 }, (_, i) => {
      const ang = angleOffset + i * 2.39996;
      const rad = 7.5 + i * 1.55;
      return [Number((Math.cos(ang) * rad).toFixed(2)), Number((Math.sin(ang) * rad).toFixed(2))] as [number, number];
    });
    rawShards = Array.from({ length: 8 }, (_, i) => {
      const ang = angleOffset + 1.15 + i * 2.39996;
      const rad = 5.2 + i * 1.65;
      return [Number((Math.cos(ang) * rad).toFixed(2)), Number((Math.sin(ang) * rad).toFixed(2))] as [number, number];
    });
    enemyHomes = [[-8.2, -3.4], [8.2, -1.2], [0.8, -5.8]];
  } else if (layoutTopology === 'isometric_citadel') {
    rawPillars = [
      [0, -17.5], [0, 17.5], [-17.5, 0], [17.5, 0],
      [-9.5, -9.5], [9.5, -9.5], [-9.5, 9.5], [9.5, 9.5],
    ];
    rawShards = [
      [-6.5, 0], [6.5, 0],
      [0, 12.8], [-5.8, -14.5],
      [5.8, -14.5], [-13.5, 5.5],
      [13.5, 5.5], [0, -16.8],
    ];
    enemyHomes = [[-6.5, -4.5], [6.5, -4.5], [0, -6.0]];
  } else {
    rawPillars = [
      [-10, -10], [10, -10], [-10, 10], [10, 10],
      [-18, 0], [18, 0], [0, -18], [0, 18],
    ];
    rawShards = [
      [-6.5, 4.5], [6.5, 4.5],
      [-13.5, -5.5], [13.5, -5.5],
      [-5.5, -14.5], [5.5, -14.5],
      [-15.5, 6.5], [15.5, 6.5],
    ];
    enemyHomes = [[-7, -2], [7, -2], [0, -5]];
  }

  const pillarPositions: Array<[number, number]> = rawPillars.map(([bx, bz], i) => {
    const px = Number((bx + (i % 2 === 0 ? jitter() : -jitter()) * 0.7).toFixed(2));
    const pz = Number((bz + jitter() * 0.7).toFixed(2));
    if (isClearSpot(px, pz, 3.3)) return [px, pz];
    const pushX = px >= 0 ? Math.max(4.5, px) : Math.min(-4.5, px);
    return [Number(pushX.toFixed(2)), Number(Math.max(-18.5, Math.min(18.5, pz)).toFixed(2))];
  });

  const shardCoords: Array<[number, number]> = rawShards.map(([bx, bz], i) => {
    let sx = Number((bx + jitter() * 0.85).toFixed(2));
    let sz = Number((bz + jitter() * 0.85).toFixed(2));
    if (!isClearSpot(sx, sz, 2.8)) {
      sx = i % 2 === 0 ? -5.8 : 5.8;
      sz = -2.5 - i * 1.4;
    }
    for (const [px, pz] of pillarPositions) {
      const dx = sx - px;
      const dz = sz - pz;
      const d = Math.hypot(dx, dz);
      if (d < 2.35) {
        const ang = d > 0.01 ? Math.atan2(dz, dx) : i * 0.9;
        sx = Number((px + Math.cos(ang) * 2.6).toFixed(2));
        sz = Number((pz + Math.sin(ang) * 2.6).toFixed(2));
      }
    }
    return [sx, sz];
  });

  return {
    pillarPositions,
    shardCoords,
    enemyHomes: enemyHomes.map(([ex, ez]) => [
      Number((ex + jitter() * 0.45).toFixed(2)),
      Number((ez + jitter() * 0.45).toFixed(2)),
    ]),
  };
}
