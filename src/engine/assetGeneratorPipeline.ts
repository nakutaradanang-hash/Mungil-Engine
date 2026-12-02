import { sampleMegascansStoneHeight } from './photorealisticStack';
import { QOLBU_CONSTANTS } from './qolbuCore';
import type {
  AiPbrAssetModuleKind,
  GeneratedPbrAssetPackage,
  PbrAssetValidationResult,
  PreBuildAssetInput,
  StyleBibleSpec,
  UvIslandMetric,
} from './types';

function clampNum(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

function sanitizeAssetSlug(text: string, fallback: string): string {
  const clean = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 28);
  return clean || fallback;
}

function pickPromptColors(prompt: string, styleBible?: StyleBibleSpec): {
  albedo: string;
  secondary: string;
  accent: string;
} {
  const lower = prompt.toLowerCase();
  let albedo = styleBible?.palette[1]?.hex || '#475569';
  let secondary = styleBible?.palette[0]?.hex || '#1E293B';
  let accent = styleBible?.palette[2]?.hex || '#F59E0B';

  if (/(red|merah|crimson|lava|ruby)/.test(lower)) {
    albedo = '#B91C1C';
    accent = '#F59E0B';
  } else if (/(emerald|hijau|forest|jungle|moss)/.test(lower)) {
    albedo = '#15803D';
    accent = '#FBBF24';
  } else if (/(cyber|neon|cyan|holo|sci-fi|blue|biru)/.test(lower)) {
    albedo = '#1E3A8A';
    accent = '#38BDF8';
  } else if (/(gold|emas|temple|nusantara|sandstone|bronze)/.test(lower)) {
    albedo = '#92400E';
    accent = '#F59E0B';
  }

  return { albedo, secondary, accent };
}

/**
 * Computes UV overlap & out-of-bounds checks across UV islands.
 */
function analyzeUvLayout(islands: UvIslandMetric[]): {
  coveragePct: number;
  outOfBoundsCount: number;
  overlapCount: number;
} {
  let outOfBoundsCount = 0;
  let overlapCount = 0;
  let totalArea = 0;

  for (let i = 0; i < islands.length; i++) {
    const a = islands[i];
    if (
      !Number.isFinite(a.uMin) ||
      !Number.isFinite(a.vMin) ||
      !Number.isFinite(a.uMax) ||
      !Number.isFinite(a.vMax) ||
      a.uMin < 0 ||
      a.vMin < 0 ||
      a.uMax > 1 ||
      a.vMax > 1 ||
      a.uMax <= a.uMin ||
      a.vMax <= a.vMin
    ) {
      outOfBoundsCount += 1;
    }
    totalArea += Math.max(0, (a.uMax - a.uMin) * (a.vMax - a.vMin));
    for (let j = i + 1; j < islands.length; j++) {
      const b = islands[j];
      const overlapU = Math.min(a.uMax, b.uMax) - Math.max(a.uMin, b.uMin);
      const overlapV = Math.min(a.vMax, b.vMax) - Math.max(a.vMin, b.vMin);
      if (overlapU > 0.0001 && overlapV > 0.0001) {
        overlapCount += 1;
      }
    }
  }

  return {
    coveragePct: Number((totalArea * 100).toFixed(1)),
    outOfBoundsCount,
    overlapCount,
  };
}

/**
 * Automated Pre-Integration Validation Gate checking:
 * - Poly Count (<= 15,000 per modular asset & <= 60,000 Itel A70 scene cap)
 * - Texel Density (128..1024 px/m)
 * - UV Layout (0 out-of-bounds, 0 overlapping UV islands, >= 52% packing coverage)
 * - PBR Standard Completeness (distinct albedo/roughness/normal + bone cap <= 42)
 */
export function validatePbrAssetPackage(
  pkg: Omit<GeneratedPbrAssetPackage, 'validation' | 'preBuildDescriptor'>,
  sceneDrawCalls = 24,
  sceneTris = 4800
): PbrAssetValidationResult {
  const maxSinglePoly = 15000;
  const minTexel = 128;
  const maxTexel = 1024;
  const uv = analyzeUvLayout(pkg.uvIslands);
  const issues: string[] = [];
  const remediation: string[] = [];

  if (pkg.polyCount > maxSinglePoly) {
    issues.push(
      `Poly count ${pkg.polyCount.toLocaleString()} tris exceeds ${maxSinglePoly.toLocaleString()} modular Itel A70 limit.`
    );
    remediation.push('Apply Auto-LOD decimation pass (LOD1 ~40% reduction) before project integration.');
  }
  if (sceneTris + pkg.polyCount > QOLBU_CONSTANTS.MAX_TRIS_ITEL_A70) {
    issues.push(
      `Combined scene triangles (${(sceneTris + pkg.polyCount).toLocaleString()}) exceed ${QOLBU_CONSTANTS.MAX_TRIS_ITEL_A70.toLocaleString()} tris budget.`
    );
    remediation.push('Decimate asset tris or replace distant props with InstancedMesh LOD1.');
  }
  if (pkg.texelDensityPxPerM < minTexel || pkg.texelDensityPxPerM > maxTexel) {
    issues.push(
      `Texel density ${pkg.texelDensityPxPerM} px/m outside PBR mobile target [${minTexel}..${maxTexel} px/m].`
    );
    remediation.push('Resample albedo/roughness/normal maps to 512 px/m ASTC 6x6 target.');
  }
  if (uv.outOfBoundsCount > 0 || uv.overlapCount > 0 || uv.coveragePct < 52) {
    issues.push(
      `UV layout defect: ${uv.outOfBoundsCount} out-of-bounds, ${uv.overlapCount} overlapping islands, ${uv.coveragePct}% UV packing (<52%).`
    );
    remediation.push('Repack non-overlapping UV islands inside [0.02..0.98] with >= 2px padding.');
  }
  if (pkg.boneCount > QOLBU_CONSTANTS.MAX_BONES) {
    issues.push(`Skeleton bone count (${pkg.boneCount}) exceeds ${QOLBU_CONSTANTS.MAX_BONES} Qolbu limit.`);
    remediation.push(`Bake secondary cloth/hair bones down to <= ${QOLBU_CONSTANTS.MAX_BONES} SoA bones.`);
  }

  const roughnessSpan = Math.abs(pkg.roughnessRange[1] - pkg.roughnessRange[0]);
  const pbrMapsComplete =
    Boolean(pkg.albedoHex && pkg.secondaryHex && pkg.accentHex) &&
    roughnessSpan >= 0.2 &&
    pkg.textureResolution >= 256;
  if (!pbrMapsComplete) {
    issues.push('PBR material roughness contrast < 0.20 or missing Albedo/Roughness/Normal maps.');
    remediation.push('Generate full Albedo + Roughness (contrast >= 0.25) + Tangent Normal map set.');
  }

  if (sceneDrawCalls + pkg.drawCalls > QOLBU_CONSTANTS.MAX_DRAW_CALLS) {
    issues.push(
      `Projected draw calls (${sceneDrawCalls + pkg.drawCalls}) exceed ${QOLBU_CONSTANTS.MAX_DRAW_CALLS} DC limit.`
    );
    remediation.push('Merge PBR sub-materials into a single texture atlas InstancedMesh.');
  }

  return {
    passed: issues.length === 0,
    polyCount: pkg.polyCount,
    maxPolyAllowed: maxSinglePoly,
    texelDensityPxPerM: pkg.texelDensityPxPerM,
    minTexelAllowed: minTexel,
    maxTexelAllowed: maxTexel,
    uvCoveragePct: uv.coveragePct,
    uvOutOfBoundsCount: uv.outOfBoundsCount,
    uvOverlapCount: uv.overlapCount,
    boneCount: pkg.boneCount,
    pbrMapsComplete,
    issues,
    remediation,
  };
}

function buildPbrMeshAndGltf(
  slug: string,
  kind: AiPbrAssetModuleKind,
  polyCount: number,
  uvIslands: UvIslandMetric[],
  colors: { albedo: string; secondary: string; accent: string },
  roughnessRange: [number, number],
  metalnessDefault: number,
  texelDensityPxPerM: number,
  boneCount: number,
  animationClips: GeneratedPbrAssetPackage['animationClips']
): { objText: string; gltfJson: string; vertexCount: number } {
  const verts: Array<[number, number, number]> = [
    [-0.55, 0.0, 0.55],
    [0.55, 0.0, 0.55],
    [0.55, 0.0, -0.55],
    [-0.55, 0.0, -0.55],
    [-0.4, 1.35, 0.4],
    [0.4, 1.35, 0.4],
    [0.4, 1.35, -0.4],
    [-0.4, 1.35, -0.4],
    [0.0, 2.05, 0.0],
  ];
  const uvs: Array<[number, number]> = [
    [uvIslands[0]?.uMin ?? 0.04, uvIslands[0]?.vMin ?? 0.04],
    [uvIslands[0]?.uMax ?? 0.46, uvIslands[0]?.vMin ?? 0.04],
    [uvIslands[0]?.uMax ?? 0.46, uvIslands[0]?.vMax ?? 0.48],
    [uvIslands[0]?.uMin ?? 0.04, uvIslands[0]?.vMax ?? 0.48],
    [uvIslands[1]?.uMin ?? 0.52, uvIslands[1]?.vMin ?? 0.04],
    [uvIslands[1]?.uMax ?? 0.96, uvIslands[1]?.vMin ?? 0.04],
    [uvIslands[1]?.uMax ?? 0.96, uvIslands[1]?.vMax ?? 0.96],
    [uvIslands[1]?.uMin ?? 0.52, uvIslands[1]?.vMax ?? 0.96],
    [0.25, 0.92],
  ];
  const faces: Array<[number, number, number]> = [
    [1, 2, 6], [1, 6, 5],
    [2, 3, 7], [2, 7, 6],
    [3, 4, 8], [3, 8, 7],
    [4, 1, 5], [4, 5, 8],
    [5, 6, 9], [6, 7, 9],
    [7, 8, 9], [8, 5, 9],
  ];

  const objText = [
    `# MungilEngine V13 AI PBR Forge (${kind})`,
    `o ${slug}`,
    ...verts.map(([x, y, z]) => `v ${x.toFixed(3)} ${y.toFixed(3)} ${z.toFixed(3)}`),
    ...uvs.map(([u, v]) => `vt ${clampNum(u, 0, 1).toFixed(4)} ${clampNum(v, 0, 1).toFixed(4)}`),
    'vn 0.000 1.000 0.000',
    ...faces.map(([a, b, c]) => `f ${a}/${a}/1 ${b}/${b}/1 ${c}/${c}/1`),
  ].join('\n');

  const gltfJson = JSON.stringify(
    {
      asset: { version: '2.0', generator: 'MungilEngine V13 AI PBR Asset Pipeline' },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name: slug, mesh: 0 }],
      meshes: [
        {
          name: slug,
          primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1, NORMAL: 2 }, material: 0, mode: 4 }],
        },
      ],
      materials: [
        {
          name: `${slug}_pbr_mat`,
          pbrMetallicRoughness: {
            roughnessFactor: Number(((roughnessRange[0] + roughnessRange[1]) * 0.5).toFixed(2)),
            metallicFactor: metalnessDefault,
            baseColorHex: colors.albedo,
          },
          normalTexture: { scale: 1.0 },
        },
      ],
      animations: animationClips.map((c) => ({ name: c.name, durationSec: c.durationSec, keyframes: c.keyframeCount })),
      extras: {
        moduleKind: kind,
        polyCount,
        texelDensityPxPerM,
        boneCount,
        uvIslands,
      },
    },
    null,
    2
  );

  return { objText, gltfJson, vertexCount: verts.length };
}

export function generateTextTo3DAsset(
  prompt: string,
  options?: {
    styleBible?: StyleBibleSpec;
    simulateUnoptimized?: boolean;
    sceneDrawCalls?: number;
    sceneTris?: number;
  }
): GeneratedPbrAssetPackage {
  const cleanPrompt = prompt.trim() || 'Sanctuary Stone Guardian Statue';
  const slug = sanitizeAssetSlug(cleanPrompt, 'guardian_mesh');
  const colors = pickPromptColors(cleanPrompt, options?.styleBible);
  const unopt = Boolean(options?.simulateUnoptimized);

  const polyCount = unopt ? 28400 : 3240;
  const drawCalls = unopt ? 14 : 2;
  const texelDensityPxPerM = unopt ? 2048 : 512;
  const uvIslands: UvIslandMetric[] = unopt
    ? [
        { islandId: 'body_uv', uMin: 0.05, vMin: 0.05, uMax: 0.72, vMax: 0.65, areaPct: 40.2 },
        { islandId: 'trim_overlap_uv', uMin: 0.3, vMin: 0.25, uMax: 1.12, vMax: 0.85, areaPct: 49.2 },
      ]
    : [
        { islandId: 'primary_hull', uMin: 0.03, vMin: 0.03, uMax: 0.48, vMax: 0.95, areaPct: 41.4 },
        { islandId: 'trim_core', uMin: 0.52, vMin: 0.03, uMax: 0.97, vMax: 0.78, areaPct: 33.8 },
      ];

  const roughnessRange: [number, number] = [0.22, 0.84];
  const metalnessDefault = /(metal|armor|cyber|bronze|mech)/.test(cleanPrompt.toLowerCase()) ? 0.68 : 0.18;
  const boneCount = 12;
  const animationClips = [
    { name: 'idle_hover', durationSec: 1.6, keyframeCount: 24, loop: true, rootMotionSpeedMps: 0 },
  ];

  const { objText, gltfJson, vertexCount } = buildPbrMeshAndGltf(
    slug,
    'text_to_3d',
    polyCount,
    uvIslands,
    colors,
    roughnessRange,
    metalnessDefault,
    texelDensityPxPerM,
    boneCount,
    animationClips
  );

  const basePkg: Omit<GeneratedPbrAssetPackage, 'validation' | 'preBuildDescriptor'> = {
    id: `pbr3d-${Date.now()}-${slug}`,
    name: `${slug}_lod0.gltf`,
    prompt: cleanPrompt,
    moduleKind: 'text_to_3d',
    createdAt: new Date().toISOString(),
    polyCount,
    vertexCount,
    drawCalls,
    texelDensityPxPerM,
    textureResolution: unopt ? 2048 : 512,
    roughnessRange,
    metalnessDefault,
    uvIslands,
    boneCount,
    animationClips,
    objText,
    gltfJson,
    albedoHex: colors.albedo,
    secondaryHex: colors.secondary,
    accentHex: colors.accent,
  };

  const validation = validatePbrAssetPackage(basePkg, options?.sceneDrawCalls ?? 24, options?.sceneTris ?? 4800);
  const preBuildDescriptor: PreBuildAssetInput = {
    name: basePkg.name,
    kind: 'mesh',
    drawCalls: basePkg.drawCalls,
    texelDensityPxPerM: basePkg.texelDensityPxPerM,
    tris: basePkg.polyCount,
    sizeKb: Math.round(basePkg.polyCount * 0.12),
    hasNaN: false,
  };

  return { ...basePkg, validation, preBuildDescriptor };
}

export function generateTextToTextureAsset(
  prompt: string,
  options?: {
    styleBible?: StyleBibleSpec;
    targetResolution?: 256 | 512 | 1024;
    simulateUnoptimized?: boolean;
    sceneDrawCalls?: number;
    sceneTris?: number;
  }
): GeneratedPbrAssetPackage {
  const cleanPrompt = prompt.trim() || 'Weathered Basalt Temple Brick Tile';
  const slug = sanitizeAssetSlug(cleanPrompt, 'pbr_tile');
  const colors = pickPromptColors(cleanPrompt, options?.styleBible);
  const unopt = Boolean(options?.simulateUnoptimized);
  const res = unopt ? 2048 : options?.targetResolution ?? 512;
  const texelDensityPxPerM = unopt ? 2048 : res;

  const uvIslands: UvIslandMetric[] = [
    { islandId: 'tileable_pbr_01', uMin: 0.02, vMin: 0.02, uMax: 0.98, vMax: 0.98, areaPct: 92.2 },
  ];
  const roughnessRange: [number, number] = [0.28, 0.88];
  const { objText, gltfJson, vertexCount } = buildPbrMeshAndGltf(
    slug,
    'text_to_texture',
    240,
    uvIslands,
    colors,
    roughnessRange,
    0.12,
    texelDensityPxPerM,
    0,
    []
  );

  const basePkg: Omit<GeneratedPbrAssetPackage, 'validation' | 'preBuildDescriptor'> = {
    id: `pbrtex-${Date.now()}-${slug}`,
    name: `${slug}_pbr_astc.ktx2`,
    prompt: cleanPrompt,
    moduleKind: 'text_to_texture',
    createdAt: new Date().toISOString(),
    polyCount: 240,
    vertexCount,
    drawCalls: 1,
    texelDensityPxPerM,
    textureResolution: res,
    roughnessRange,
    metalnessDefault: 0.12,
    uvIslands,
    boneCount: 0,
    animationClips: [],
    objText,
    gltfJson,
    albedoHex: colors.albedo,
    secondaryHex: colors.secondary,
    accentHex: colors.accent,
  };

  const validation = validatePbrAssetPackage(basePkg, options?.sceneDrawCalls ?? 24, options?.sceneTris ?? 4800);
  const preBuildDescriptor: PreBuildAssetInput = {
    name: basePkg.name,
    kind: 'texture',
    drawCalls: basePkg.drawCalls,
    texelDensityPxPerM: basePkg.texelDensityPxPerM,
    sizeKb: unopt ? 6400 : Math.round((res * res * 0.5) / 1024),
    hasNaN: false,
  };

  return { ...basePkg, validation, preBuildDescriptor };
}

export function generateTextToAnimationAsset(
  prompt: string,
  options?: {
    styleBible?: StyleBibleSpec;
    simulateUnoptimized?: boolean;
    sceneDrawCalls?: number;
    sceneTris?: number;
  }
): GeneratedPbrAssetPackage {
  const cleanPrompt = prompt.trim() || 'Agile Dash Parry & Idle Locomotion Rig';
  const slug = sanitizeAssetSlug(cleanPrompt, 'hero_rig');
  const colors = pickPromptColors(cleanPrompt, options?.styleBible);
  const unopt = Boolean(options?.simulateUnoptimized);

  const boneCount = unopt ? 68 : 28;
  const polyCount = unopt ? 18200 : 4860;
  const texelDensityPxPerM = 512;
  const uvIslands: UvIslandMetric[] = [
    { islandId: 'rig_torso_uv', uMin: 0.03, vMin: 0.03, uMax: 0.47, vMax: 0.94, areaPct: 40.0 },
    { islandId: 'rig_limbs_uv', uMin: 0.52, vMin: 0.03, uMax: 0.96, vMax: 0.94, areaPct: 40.0 },
  ];
  const animationClips = [
    { name: 'idle_breath', durationSec: 1.8, keyframeCount: 36, loop: true, rootMotionSpeedMps: 0 },
    { name: 'walk_cycle', durationSec: 0.85, keyframeCount: 28, loop: true, rootMotionSpeedMps: 4.5 },
    { name: 'dash_parry', durationSec: 0.42, keyframeCount: 16, loop: false, rootMotionSpeedMps: 7.8 },
  ];
  const roughnessRange: [number, number] = [0.24, 0.78];

  const { objText, gltfJson, vertexCount } = buildPbrMeshAndGltf(
    slug,
    'text_to_animation',
    polyCount,
    uvIslands,
    colors,
    roughnessRange,
    0.35,
    texelDensityPxPerM,
    boneCount,
    animationClips
  );

  const basePkg: Omit<GeneratedPbrAssetPackage, 'validation' | 'preBuildDescriptor'> = {
    id: `pbranim-${Date.now()}-${slug}`,
    name: `${slug}_rig.gltf`,
    prompt: cleanPrompt,
    moduleKind: 'text_to_animation',
    createdAt: new Date().toISOString(),
    polyCount,
    vertexCount,
    drawCalls: unopt ? 9 : 2,
    texelDensityPxPerM,
    textureResolution: 512,
    roughnessRange,
    metalnessDefault: 0.35,
    uvIslands,
    boneCount,
    animationClips,
    objText,
    gltfJson,
    albedoHex: colors.albedo,
    secondaryHex: colors.secondary,
    accentHex: colors.accent,
  };

  const validation = validatePbrAssetPackage(basePkg, options?.sceneDrawCalls ?? 24, options?.sceneTris ?? 4800);
  const preBuildDescriptor: PreBuildAssetInput = {
    name: basePkg.name,
    kind: 'mesh',
    drawCalls: basePkg.drawCalls,
    texelDensityPxPerM: basePkg.texelDensityPxPerM,
    tris: basePkg.polyCount,
    sizeKb: Math.round(basePkg.polyCount * 0.14),
    hasNaN: false,
  };

  return { ...basePkg, validation, preBuildDescriptor };
}

/**
 * Auto-Repairs poly count, texel density, UV island packing, and bone budget
 * so flagged generated assets become compliant before project integration.
 */
export function autoRepairPbrAssetPackage(
  pkg: GeneratedPbrAssetPackage,
  sceneDrawCalls = 24,
  sceneTris = 4800
): GeneratedPbrAssetPackage {
  const repairedPoly = Math.min(pkg.polyCount, 6400);
  const repairedDrawCalls = Math.min(pkg.drawCalls, 2);
  const repairedTexel = clampNum(pkg.texelDensityPxPerM, 256, 512);
  const repairedRes = Math.min(512, Math.max(256, pkg.textureResolution));
  const repairedBones = Math.min(pkg.boneCount, QOLBU_CONSTANTS.MAX_BONES);

  const count = Math.max(1, pkg.uvIslands.length);
  const slotWidth = (0.94 - (count - 1) * 0.03) / count;
  const repairedIslands: UvIslandMetric[] = pkg.uvIslands.map((isl, idx) => {
    const uMin = Number((0.03 + idx * (slotWidth + 0.03)).toFixed(3));
    const uMax = Number((uMin + slotWidth).toFixed(3));
    return {
      islandId: isl.islandId,
      uMin,
      vMin: 0.04,
      uMax,
      vMax: 0.94,
      areaPct: Number(((uMax - uMin) * 0.9 * 100).toFixed(1)),
    };
  });

  const roughnessRange: [number, number] =
    Math.abs(pkg.roughnessRange[1] - pkg.roughnessRange[0]) >= 0.25
      ? pkg.roughnessRange
      : [0.22, 0.82];

  const slug = sanitizeAssetSlug(pkg.name.replace(/\.(gltf|ktx2|glb)$/i, ''), 'repaired_asset');
  const { objText, gltfJson, vertexCount } = buildPbrMeshAndGltf(
    slug,
    pkg.moduleKind,
    repairedPoly,
    repairedIslands,
    { albedo: pkg.albedoHex, secondary: pkg.secondaryHex, accent: pkg.accentHex },
    roughnessRange,
    pkg.metalnessDefault,
    repairedTexel,
    repairedBones,
    pkg.animationClips
  );

  const nextBase: Omit<GeneratedPbrAssetPackage, 'validation' | 'preBuildDescriptor'> = {
    ...pkg,
    polyCount: repairedPoly,
    vertexCount,
    drawCalls: repairedDrawCalls,
    texelDensityPxPerM: repairedTexel,
    textureResolution: repairedRes,
    roughnessRange,
    uvIslands: repairedIslands,
    boneCount: repairedBones,
    objText,
    gltfJson,
  };

  const validation = validatePbrAssetPackage(nextBase, sceneDrawCalls, sceneTris);
  return {
    ...nextBase,
    validation,
    preBuildDescriptor: {
      name: nextBase.name,
      kind: nextBase.moduleKind === 'text_to_texture' ? 'texture' : 'mesh',
      drawCalls: nextBase.drawCalls,
      texelDensityPxPerM: nextBase.texelDensityPxPerM,
      tris: nextBase.moduleKind === 'text_to_texture' ? undefined : nextBase.polyCount,
      sizeKb: Math.max(120, Math.round(nextBase.polyCount * 0.1)),
      hasNaN: false,
    },
  };
}

/**
 * Renders procedural tileable PBR Albedo, Roughness, Tangent-Space Normal, and Ambient Occlusion maps
 * modeled after Quixel Megascans & MetaHuman cross-polarised photogrammetry (zero external network fetches).
 */
export function renderPbrMapsPreviewToCanvas(
  canvas: HTMLCanvasElement,
  pkg: GeneratedPbrAssetPackage,
  channel: 'albedo' | 'roughness' | 'normal' | 'ao'
): void {
  const size = 128;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  const parseHex = (h: string): [number, number, number] => {
    const c = h.replace('#', '').padEnd(6, '0').slice(0, 6);
    const v = parseInt(c, 16) || 0;
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  };
  const [ar, ag, ab] = parseHex(pkg.albedoHex);
  const [sr, sg, sb] = parseHex(pkg.secondaryHex);

  const isSkinScan = /(skin|face|metahuman|human|gadis|character|pore)/i.test(pkg.prompt);

  const heightSample = (x: number, y: number): number => {
    if (isSkinScan) {
      // Cross-polarised micro-pore skin height synthesis
      const pore = Math.sin(x * 1.15) * Math.cos(y * 1.15) * 0.14;
      const micro = Math.sin(x * 0.35 + y * 0.28) * 0.08;
      return clampNum(0.62 + pore + micro, 0, 1);
    }
    return sampleMegascansStoneHeight(x, y, size, 1.05);
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const h = heightSample(x, y);
      if (channel === 'albedo') {
        const mix = h;
        data[idx] = Math.round(sr * (1 - mix) + ar * mix);
        data[idx + 1] = Math.round(sg * (1 - mix) + ag * mix);
        data[idx + 2] = Math.round(sb * (1 - mix) + ab * mix);
        data[idx + 3] = 255;
      } else if (channel === 'roughness') {
        const rSpan = pkg.roughnessRange[1] - pkg.roughnessRange[0];
        const rVal = Math.round((pkg.roughnessRange[0] + (1 - h) * rSpan) * 255);
        data[idx] = rVal;
        data[idx + 1] = rVal;
        data[idx + 2] = rVal;
        data[idx + 3] = 255;
      } else if (channel === 'ao') {
        const aoVal = Math.round(clampNum(0.28 + h * 0.72, 0, 1) * 255);
        data[idx] = aoVal;
        data[idx + 1] = aoVal;
        data[idx + 2] = aoVal;
        data[idx + 3] = 255;
      } else {
        const hx = heightSample((x + 1) % size, y) - heightSample((x - 1 + size) % size, y);
        const hy = heightSample(x, (y + 1) % size) - heightSample(x, (y - 1 + size) % size);
        const nx = clampNum(-hx * 2.4, -1, 1);
        const ny = clampNum(-hy * 2.4, -1, 1);
        const nz = Math.sqrt(Math.max(0.1, 1 - nx * nx - ny * ny));
        data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

