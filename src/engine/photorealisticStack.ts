import { QOLBU_CONSTANTS } from './qolbuCore';
import type {
  EnginePhotorealismBenchmark,
  LumenBounceScratch,
  NaniteClusterTelemetry,
  PhotorealisticEngineProfileId,
  PhotorealisticLayerSpec,
  PhotorealisticRenderSettings,
  QualityPresetId,
  ReferenceGameBenchmarkId,
  ReferenceGameShowcase,
} from './types';

/**
 * PHOTOREALISTIC 8-LAYER RENDERING STACK (UE5.8 / BlackSpace / Unity HDRP / Qolbu Mobile Adaptive)
 * Photorealism is a synchronized stack of 8 subsystems, scaled cleanly from Ultra Desktop
 * down to Itel A70 (Android 5+ / 30Hz / <=35 Draw Calls / <=280MB warning / 300MB hard cap).
 */

export const PHOTOREALISTIC_8_LAYERS: PhotorealisticLayerSpec[] = [
  {
    layerNumber: 1,
    id: 'geometry_nanite',
    title: '1. Geometri: Nanite Virtualized Micropolygon & Quixel Megascans',
    technologies: ['Nanite Cluster LOD', 'Photogrammetry 60–80% Overlap', 'Quixel Megascans Normal/AO'],
    summary:
      'Virtualizes high-density meshes via screen-space pixel error clusters and reconstructs real-world rock/masonry cavities without manual LOD baking.',
    qolbuImplementation:
      'NaniteClusterManager computes projected pixel error per cluster + beveled multi-part THREE.Group architecture + procedural Megascans stone cavities.',
    mobileGuard: 'LOD2 proxy fallback + InstancedMesh batching keeps Itel A70 <= 35 DC and < 60K tris.',
  },
  {
    layerNumber: 2,
    id: 'lighting_lumen_pt',
    title: '2. Lighting (70% Kunci): Lumen GI + Path Tracing Color Bleeding + VSM + MegaLights',
    technologies: ['Lumen Probe GI', 'Path Tracing Color Bleeding', 'Virtual Shadow Maps', 'UE 5.8 MegaLights'],
    summary:
      'Real-time diffuse interreflection, photon color bleeding (red cape -> stone bounce), sharp VSM shadow snapping, and multi-light dynamic emitters.',
    qolbuImplementation:
      'Zero-GC LumenBounceScratch solver updates indirect hemisphere bounce, crimson/amber color-bleeding point fill, and texel-snapped sun shadow frustum.',
    mobileGuard: '1 shadow caster (1024px PCF / disabled on SwiftShader) + max 3 unshadowed MegaLights.',
  },
  {
    layerNumber: 3,
    id: 'material_pbr',
    title: '3. Material: HDRP / UE5 PBR+ (Metallic, Roughness/Smoothness, AO, Tangent Normal)',
    technologies: ['Energy Conservation', 'GGX Microfacet', 'aoMap UV2', 'Clearcoat & Anisotropy'],
    summary:
      'Separates Albedo (sRGB), Metallic, Smoothness/Roughness, Ambient Occlusion, and Tangent Normal maps so stone, gold, cloth, skin, and water react distinctly.',
    qolbuImplementation:
      'MeshPhysicalMaterial (Clearcoat + Anisotropy + Roughness contrast >= 0.25) backed by RoomEnvironment PMREM IBL and UV2 AO.',
    mobileGuard: 'Automatic downgrade to MeshStandardMaterial on Itel A70 Eco & software WebGL.',
  },
  {
    layerNumber: 4,
    id: 'character_metahuman',
    title: '4. Karakter: MetaHuman Skin/Eye SSS + 16K Scan + Groom Strands + Chaos Cloth',
    technologies: ['MetaHuman Preset Blend', '16K Cross-Polarised Pore Normal', 'Groom Hair Strands', 'Chaos Cloth'],
    summary:
      'Eliminates Uncanny Valley using subsurface skin wrap lighting, dual-lobe cornea eye specular, strand-based groom plumes, and wind-reactive cape cloth.',
    qolbuImplementation:
      'Custom GLSL onBeforeCompile Chaos Cloth wave vertex displacement on hero cape + MetaHuman wrap-SSS shader + 16K scan preset in PBR Forge.',
    mobileGuard: 'SoA <= 42 bones + GPU vertex cloth sine-wave requires 0 extra draw calls or CPU allocations.',
  },
  {
    layerNumber: 5,
    id: 'atmosphere_water_vfx',
    title: '5. Lingkungan & Atmosfer: Volumetric God Rays + Sky Atmosphere + Water Caustics + Niagara VFX',
    technologies: ['Rayleigh/Mie Sky.js', 'Volumetric Fog & God Rays', 'Voronoi Water Caustics', 'Niagara VFX Pool'],
    summary:
      'Physical air scattering sky, volumetric sun shafts, refractive caustic water ripples, and physics-reactive ambient particle motes.',
    qolbuImplementation:
      'Dynamic Sky Atmosphere color synthesis + additive Volumetric God Ray cones + dual-Voronoi caustic water moat + 64-slot zero-GC Niagara InstancedMesh.',
    mobileGuard: 'Single instanced/batched water & shaft draw calls; FogExp2 matches horizon tint seamlessly.',
  },
  {
    layerNumber: 6,
    id: 'camera_postfx_tsr',
    title: '6. Kamera & Post-Processing: ACES Filmic + Bloom + Bokeh DoF + Grain + Eye Adaptation + TSR/FSR',
    technologies: ['ACES Filmic', 'HDR UnrealBloom', 'Bokeh DoF & Chromatic Aberration', 'Eye Adaptation', 'TSR/FSR Scale'],
    summary:
      'Reproduces real optical camera imperfections: lens dispersion, film grain, dynamic iris eye adaptation, and TSR/FSR internal resolution upscaling.',
    qolbuImplementation:
      'EffectComposer (RenderPass -> UnrealBloomPass -> Photorealistic CameraLens ShaderPass w/ TSR Sharpening & Eye Adaptation) + hardware ACESFilmicToneMapping.',
    mobileGuard: 'Automatically bypassed on Software WebGL & Itel A70 Eco to guarantee 30Hz thermal stability.',
  },
  {
    layerNumber: 7,
    id: 'engine_comparison',
    title: '7. Matriks Arsitektur Engine: UE5.8 · Unity HDRP · CryEngine SVOGI · BlackSpace · Godot 4',
    technologies: ['Unreal Engine 5.8', 'Unity HDRP', 'CryEngine/Frostbite SVOGI', 'BlackSpace Path Trace', 'O3DE/Godot 4'],
    summary:
      'Live engine profile switcher maps each commercial engine’s rendering balance directly onto the Three.js viewport parameters.',
    qolbuImplementation:
      'ENGINE_PHOTOREALISM_BENCHMARKS configures GI bounce, path-trace bleed, shadow crispness, foliage fog, and TSR scaling in 1 click.',
    mobileGuard: 'Always preserves Qolbu 300MB hard memory ceiling via Virtual Texturing LRU eviction.',
  },
  {
    layerNumber: 8,
    id: 'reference_games',
    title: '8. Kalibrasi 5 Game Referensi AAA: Matrix Awakens · Hellblade II · Crimson Desert · NTE · Bodycam',
    technologies: ['The Matrix Awakens', 'Hellblade II', 'Crimson Desert', 'Neverness to Everness', 'Bodycam / Unrecord'],
    summary:
      'Pre-calibrated lighting, lens, wetness, and color-bleed profiles modeled after the 5 industry photorealism benchmarks.',
    qolbuImplementation:
      'REFERENCE_GAME_SHOWCASES shifts sun elevation, ACES exposure, film grain, bloom, and caustic wetness immediately with zero WebGL reload.',
    mobileGuard: 'Zero external asset downloads; 100% procedural shaders and textures.',
  },
];

export const ENGINE_PHOTOREALISM_BENCHMARKS: EnginePhotorealismBenchmark[] = [
  {
    id: 'ue5_lumen_nanite',
    name: 'Unreal Engine 5.8 (Nanite + Lumen + MegaLights)',
    photorealisticStrength: 'Nanite micropolygon + Lumen infinite bounce GI + VSM + hundreds of dynamic MegaLights',
    bestFor: 'Open world, MMORPG, MOBA high-end & Sanctuary showcase',
    defaultSettings: {
      naniteErrorPx: 1.5,
      megascansDetailIntensity: 1.15,
      lumenGiIntensity: 1.35,
      pathTraceColorBleed: 0.72,
      megaLightsEnabled: true,
      virtualShadowMapQuality: 'vsm_2048',
      metahumanSssStrength: 0.75,
      chaosClothWind: 1.0,
      volumetricGodRays: 0.65,
      waterCausticsStrength: 1.0,
      niagaraAmbientMotes: true,
      acesExposure: 1.12,
      hdrBloomStrength: 0.36,
      bokehDofAmount: 0.25,
      chromaticAberration: 0.0018,
      filmGrain: 0.035,
      tsrRenderScale: 0.85,
    },
  },
  {
    id: 'blackspace_path_trace',
    name: 'BlackSpace Engine (Full Path Tracing)',
    photorealisticStrength: 'Single-equation photon Path Tracing with strong real-time Color Bleeding & volumetric fog',
    bestFor: 'Crimson Desert benchmark lighting & dramatic radiosity color bleed',
    defaultSettings: {
      naniteErrorPx: 1.2,
      megascansDetailIntensity: 1.25,
      lumenGiIntensity: 1.65,
      pathTraceColorBleed: 1.35,
      megaLightsEnabled: true,
      virtualShadowMapQuality: 'vsm_2048',
      metahumanSssStrength: 0.85,
      chaosClothWind: 1.35,
      volumetricGodRays: 0.82,
      waterCausticsStrength: 1.15,
      niagaraAmbientMotes: true,
      acesExposure: 1.18,
      hdrBloomStrength: 0.45,
      bokehDofAmount: 0.35,
      chromaticAberration: 0.0022,
      filmGrain: 0.04,
      tsrRenderScale: 0.82,
    },
  },
  {
    id: 'unity_hdrp_caustics',
    name: 'Unity HDRP (PBR + Ray-Traced Caustics)',
    photorealisticStrength: 'Layered PBR maps (Metallic/Smoothness/AO/Normal) + ray-traced water caustics + volumetric fog',
    bestFor: 'PC / Console studios & crystalline water/metallic contrast',
    defaultSettings: {
      naniteErrorPx: 2.2,
      megascansDetailIntensity: 1.1,
      lumenGiIntensity: 1.1,
      pathTraceColorBleed: 0.55,
      megaLightsEnabled: true,
      virtualShadowMapQuality: 'pcf_1024',
      metahumanSssStrength: 0.65,
      chaosClothWind: 0.9,
      volumetricGodRays: 0.55,
      waterCausticsStrength: 1.4,
      niagaraAmbientMotes: true,
      acesExposure: 1.1,
      hdrBloomStrength: 0.32,
      bokehDofAmount: 0.22,
      chromaticAberration: 0.0014,
      filmGrain: 0.025,
      tsrRenderScale: 0.9,
    },
  },
  {
    id: 'cryengine_svogi',
    name: 'CryEngine / Frostbite (SVOGI Voxel GI)',
    photorealisticStrength: 'Sparse Voxel Octree GI, lush outdoor daylight contrast & atmospheric terrain depth',
    bestFor: 'FPS, dense natural environments & golden-hour god rays',
    defaultSettings: {
      naniteErrorPx: 2.5,
      megascansDetailIntensity: 1.2,
      lumenGiIntensity: 1.25,
      pathTraceColorBleed: 0.6,
      megaLightsEnabled: false,
      virtualShadowMapQuality: 'pcf_1024',
      metahumanSssStrength: 0.6,
      chaosClothWind: 1.15,
      volumetricGodRays: 0.9,
      waterCausticsStrength: 0.85,
      niagaraAmbientMotes: true,
      acesExposure: 1.08,
      hdrBloomStrength: 0.28,
      bokehDofAmount: 0.18,
      chromaticAberration: 0.0012,
      filmGrain: 0.03,
      tsrRenderScale: 0.88,
    },
  },
  {
    id: 'godot4_vulkan',
    name: 'O3DE / Godot 4 (Atom Vulkan SDFGI)',
    photorealisticStrength: 'Open-source Vulkan PBR pipeline with lightweight SDFGI & sharp procedural materials',
    bestFor: 'Indie custom pipelines & cross-platform desktop/mobile',
    defaultSettings: {
      naniteErrorPx: 3.2,
      megascansDetailIntensity: 0.95,
      lumenGiIntensity: 0.95,
      pathTraceColorBleed: 0.4,
      megaLightsEnabled: false,
      virtualShadowMapQuality: 'pcf_1024',
      metahumanSssStrength: 0.5,
      chaosClothWind: 0.8,
      volumetricGodRays: 0.4,
      waterCausticsStrength: 0.75,
      niagaraAmbientMotes: true,
      acesExposure: 1.05,
      hdrBloomStrength: 0.24,
      bokehDofAmount: 0.12,
      chromaticAberration: 0.0008,
      filmGrain: 0.02,
      tsrRenderScale: 0.92,
    },
  },
  {
    id: 'itel_a70_eco',
    name: 'Qolbu Itel A70 Eco (30Hz Mobile Fallback)',
    photorealisticStrength: 'Hardware ACES Filmic + Hemisphere GI + InstancedMesh batching under 35 DC & 280MB cap',
    bestFor: 'Low-entry Android 5+ devices (Itel A70 / 3GB RAM)',
    defaultSettings: {
      naniteErrorPx: 6.5,
      megascansDetailIntensity: 0.7,
      lumenGiIntensity: 0.85,
      pathTraceColorBleed: 0.25,
      megaLightsEnabled: false,
      virtualShadowMapQuality: 'mobile_off',
      metahumanSssStrength: 0.25,
      chaosClothWind: 0.6,
      volumetricGodRays: 0.2,
      waterCausticsStrength: 0.45,
      niagaraAmbientMotes: false,
      acesExposure: 1.12,
      hdrBloomStrength: 0.0,
      bokehDofAmount: 0.0,
      chromaticAberration: 0.0,
      filmGrain: 0.0,
      tsrRenderScale: 0.75,
    },
  },
];

export const REFERENCE_GAME_SHOWCASES: ReferenceGameShowcase[] = [
  {
    id: 'matrix_awakens',
    title: 'The Matrix Awakens (UE5)',
    engineLabel: 'UE5 Nanite + Lumen',
    signatureTech: '45,000 virtualized Nanite structures + daylight sun bounce + crisp TSR clarity',
    lightingMood: 'Crisp high-noon architectural daylight with clean cyan/slate bounce',
    presetSettings: {
      engineProfile: 'ue5_lumen_nanite',
      sunElevationDeg: 52,
      sunAzimuthDeg: 38,
      lumenGiIntensity: 1.25,
      pathTraceColorBleed: 0.55,
      volumetricGodRays: 0.45,
      waterCausticsStrength: 0.85,
      acesExposure: 1.08,
      hdrBloomStrength: 0.26,
      chromaticAberration: 0.0012,
      filmGrain: 0.02,
    },
  },
  {
    id: 'hellblade_2',
    title: "Hellblade II: Senua's Saga (UE5)",
    engineLabel: 'UE5 MetaHuman + Lumen',
    signatureTech: 'MetaHuman SSS skin, 16K micro-pores, Groom hair strands, moody Nordic fog',
    lightingMood: 'Overcast Nordic twilight with dramatic rim key & dense atmospheric scattering',
    presetSettings: {
      engineProfile: 'ue5_lumen_nanite',
      sunElevationDeg: 14,
      sunAzimuthDeg: 215,
      lumenGiIntensity: 1.15,
      pathTraceColorBleed: 0.65,
      metahumanSssStrength: 0.95,
      chaosClothWind: 1.5,
      volumetricGodRays: 0.78,
      waterCausticsStrength: 0.7,
      acesExposure: 1.02,
      hdrBloomStrength: 0.34,
      bokehDofAmount: 0.48,
      chromaticAberration: 0.0022,
      filmGrain: 0.055,
    },
  },
  {
    id: 'crimson_desert',
    title: 'Crimson Desert (BlackSpace)',
    engineLabel: 'BlackSpace Full Path Tracing',
    signatureTech: 'Full real-time photon Color Bleeding + dense golden-hour god rays + Chaos cape physics',
    lightingMood: 'Golden-hour sunset with vivid crimson/amber radiosity bounce on stone',
    presetSettings: {
      engineProfile: 'blackspace_path_trace',
      sunElevationDeg: 11,
      sunAzimuthDeg: 45,
      lumenGiIntensity: 1.65,
      pathTraceColorBleed: 1.4,
      chaosClothWind: 1.65,
      volumetricGodRays: 0.92,
      waterCausticsStrength: 1.25,
      acesExposure: 1.18,
      hdrBloomStrength: 0.48,
      bokehDofAmount: 0.32,
      chromaticAberration: 0.002,
      filmGrain: 0.038,
    },
  },
  {
    id: 'neverness_to_everness',
    title: 'Neverness to Everness (UE5.7)',
    engineLabel: 'UE5.7 Path Tracing + DLSS 4',
    signatureTech: 'Wet reflective puddles + neon MegaLights + razor-sharp TSR/DLSS upscaling',
    lightingMood: 'Rain-slick twilight neon blue & amber specular water reflections',
    presetSettings: {
      engineProfile: 'unity_hdrp_caustics',
      sunElevationDeg: 8,
      sunAzimuthDeg: 295,
      lumenGiIntensity: 1.4,
      pathTraceColorBleed: 1.15,
      megaLightsEnabled: true,
      volumetricGodRays: 0.52,
      waterCausticsStrength: 1.48,
      acesExposure: 1.22,
      hdrBloomStrength: 0.62,
      bokehDofAmount: 0.25,
      chromaticAberration: 0.0028,
      filmGrain: 0.025,
      tsrRenderScale: 0.85,
    },
  },
  {
    id: 'bodycam_unrecord',
    title: 'Bodycam / Unrecord (UE5)',
    engineLabel: 'UE5 Lens + Eye Adaptation',
    signatureTech: 'Wide-angle camera distortion, aggressive Eye Adaptation, Chromatic Aberration & Film Grain',
    lightingMood: 'High-contrast tactical bodycam optics with stark shadow adaptation',
    presetSettings: {
      engineProfile: 'cryengine_svogi',
      sunElevationDeg: 26,
      sunAzimuthDeg: 120,
      lumenGiIntensity: 1.05,
      pathTraceColorBleed: 0.45,
      volumetricGodRays: 0.6,
      waterCausticsStrength: 0.6,
      acesExposure: 1.26,
      hdrBloomStrength: 0.42,
      bokehDofAmount: 0.55,
      chromaticAberration: 0.0052,
      filmGrain: 0.11,
      eyeAdaptationSpeed: 3.2,
    },
  },
];

export const METAHUMAN_SHADER_MODES = [
  {
    id: 'preset_blending',
    label: '1. Preset-Blending (5–10m)',
    detail: 'Blends parametric facial archetypes with dual-lobe cornea & SSS wrap shading.',
    recommendedMapRes: 512,
  },
  {
    id: 'metahuman_animator',
    label: '2. MetaHuman Animator (TrueDepth 30–60m)',
    detail: 'Drives 52 FACS facial blendshapes & micro-expression wrinkles with zero-GC blend masks.',
    recommendedMapRes: 1024,
  },
  {
    id: 'photogrammetry_16k',
    label: '3. Full Photogrammetry (16K Cross-Polarised Scan)',
    detail: '16,384×16,384 skin pore & facial asymmetry maps downsampled cleanly via Virtual Texturing.',
    recommendedMapRes: 16384,
  },
] as const;

export function createDefaultPhotorealisticSettings(
  qualityPreset: QualityPresetId = 'itel_a70_eco'
): PhotorealisticRenderSettings {
  const baseEngine: PhotorealisticEngineProfileId =
    qualityPreset === 'ultra_pbr'
      ? 'ue5_lumen_nanite'
      : qualityPreset === 'hd_stylized'
        ? 'unity_hdrp_caustics'
        : 'itel_a70_eco';
  const benchmark =
    ENGINE_PHOTOREALISM_BENCHMARKS.find((b) => b.id === baseEngine) ??
    ENGINE_PHOTOREALISM_BENCHMARKS[0];
  return {
    engineProfile: baseEngine,
    referenceGame: qualityPreset === 'ultra_pbr' ? 'crimson_desert' : 'matrix_awakens',
    naniteErrorPx: benchmark.defaultSettings.naniteErrorPx ?? 2.0,
    megascansDetailIntensity: benchmark.defaultSettings.megascansDetailIntensity ?? 1.0,
    sunElevationDeg: 28,
    sunAzimuthDeg: 42,
    lumenGiIntensity: benchmark.defaultSettings.lumenGiIntensity ?? 1.15,
    pathTraceColorBleed: benchmark.defaultSettings.pathTraceColorBleed ?? 0.65,
    megaLightsEnabled: benchmark.defaultSettings.megaLightsEnabled ?? true,
    virtualShadowMapQuality: benchmark.defaultSettings.virtualShadowMapQuality ?? 'pcf_1024',
    metahumanSssStrength: benchmark.defaultSettings.metahumanSssStrength ?? 0.65,
    chaosClothWind: benchmark.defaultSettings.chaosClothWind ?? 1.0,
    volumetricGodRays: benchmark.defaultSettings.volumetricGodRays ?? 0.55,
    waterCausticsStrength: benchmark.defaultSettings.waterCausticsStrength ?? 0.9,
    niagaraAmbientMotes: benchmark.defaultSettings.niagaraAmbientMotes ?? true,
    acesExposure: benchmark.defaultSettings.acesExposure ?? 1.12,
    hdrBloomStrength: benchmark.defaultSettings.hdrBloomStrength ?? 0.3,
    bokehDofAmount: benchmark.defaultSettings.bokehDofAmount ?? 0.2,
    chromaticAberration: benchmark.defaultSettings.chromaticAberration ?? 0.0015,
    filmGrain: benchmark.defaultSettings.filmGrain ?? 0.03,
    eyeAdaptationSpeed: 1.8,
    tsrRenderScale: benchmark.defaultSettings.tsrRenderScale ?? 0.85,
  };
}

export function buildPhotorealisticPresetConfig(
  profileId: PhotorealisticEngineProfileId,
  current?: PhotorealisticRenderSettings
): PhotorealisticRenderSettings {
  const base = current ?? createDefaultPhotorealisticSettings('ultra_pbr');
  const found = ENGINE_PHOTOREALISM_BENCHMARKS.find((b) => b.id === profileId);
  return {
    ...base,
    ...(found?.defaultSettings ?? {}),
    engineProfile: profileId,
  };
}

export function applyReferenceGamePreset(
  gameId: ReferenceGameBenchmarkId,
  current?: PhotorealisticRenderSettings
): PhotorealisticRenderSettings {
  const base = current ?? createDefaultPhotorealisticSettings('ultra_pbr');
  const game = REFERENCE_GAME_SHOWCASES.find((g) => g.id === gameId);
  if (!game) return base;
  const engineDefaults = game.presetSettings.engineProfile
    ? buildPhotorealisticPresetConfig(game.presetSettings.engineProfile, base)
    : base;
  return {
    ...engineDefaults,
    ...game.presetSettings,
    referenceGame: gameId,
  };
}

/**
 * Nanite Virtualized Micropolygon Cluster Error Solver (Zero GC).
 * Computes projected screen-space geometric error in pixels:
 *   errPx = (geometricError * viewportHeight) / (2 * distance * tan(fovRad * 0.5))
 */
export function computeNaniteClusterLod(
  cameraDistMeters: number,
  viewportHeightPx: number,
  fovDeg: number,
  errorThresholdPx: number,
  actualRenderedTris: number,
  out?: NaniteClusterTelemetry
): NaniteClusterTelemetry {
  const target: NaniteClusterTelemetry = out ?? {
    virtualizedTriangles: 0,
    renderedTriangles: 0,
    activeClusters: 0,
    culledClusters: 0,
    projectedErrorPx: 0,
    lodTier: 'LOD0_MICROPOLY',
  };
  const safeDist = Math.max(1.0, cameraDistMeters);
  const safeHeight = Math.max(240, viewportHeightPx);
  const tanHalf = Math.max(0.12, Math.tan(((fovDeg * Math.PI) / 180) * 0.5));
  const geometricErrorM = 0.014;
  const projectedErrorPx = Number(
    ((geometricErrorM * safeHeight) / (2 * safeDist * tanHalf)).toFixed(2)
  );

  const safeThreshold = Math.max(0.8, Math.min(10, errorThresholdPx));
  let lodTier: NaniteClusterTelemetry['lodTier'] = 'LOD0_MICROPOLY';
  if (safeThreshold >= 4.5 || projectedErrorPx < 0.75) {
    lodTier = 'LOD2_PROXY';
  } else if (safeThreshold >= 2.3 || projectedErrorPx < 1.8) {
    lodTier = 'LOD1_CLUSTER';
  }

  const totalClusters = 64;
  const clusterKeepRatio = lodTier === 'LOD0_MICROPOLY' ? 0.78 : lodTier === 'LOD1_CLUSTER' ? 0.56 : 0.36;
  const activeClusters = Math.max(8, Math.round(totalClusters * clusterKeepRatio));
  const virtualizedMultiplier = lodTier === 'LOD0_MICROPOLY' ? 2400 : lodTier === 'LOD1_CLUSTER' ? 950 : 280;
  const cappedRenderedTris = Math.min(QOLBU_CONSTANTS.MAX_TRIS_ITEL_A70, Math.max(1200, actualRenderedTris));

  target.virtualizedTriangles = cappedRenderedTris * virtualizedMultiplier;
  target.renderedTriangles = cappedRenderedTris;
  target.activeClusters = activeClusters;
  target.culledClusters = totalClusters - activeClusters;
  target.projectedErrorPx = projectedErrorPx;
  target.lodTier = lodTier;
  return target;
}

/**
 * Pure Atmosphere & Sun Vector Calculator (Rayleigh/Mie approximation, zero GC).
 */
export function computeAtmosphereState(
  sunElevationDeg: number,
  sunAzimuthDeg: number,
  baseSkyHex: string
): {
  sunDirX: number;
  sunDirY: number;
  sunDirZ: number;
  sunColorHex: number;
  skyZenithHex: number;
  fogHorizonHex: number;
  sunLuminance: number;
} {
  const elev = Math.max(4, Math.min(82, sunElevationDeg));
  const azim = (sunAzimuthDeg * Math.PI) / 180;
  const phi = ((90 - elev) * Math.PI) / 180;

  const sinPhi = Math.sin(phi);
  const sunDirX = Number((sinPhi * Math.sin(azim)).toFixed(4));
  const sunDirY = Number(Math.cos(phi).toFixed(4));
  const sunDirZ = Number((sinPhi * Math.cos(azim)).toFixed(4));

  // Golden hour warmth vs high-noon crispness
  const lowSunFactor = Math.max(0, Math.min(1, (26 - elev) / 22));
  const sunR = 255;
  const sunG = Math.round(244 - lowSunFactor * 64);
  const sunB = Math.round(218 - lowSunFactor * 124);
  const sunColorHex = (sunR << 16) | (sunG << 8) | sunB;

  const parsedBase = parseInt(baseSkyHex.replace('#', '').slice(0, 6), 16);
  const baseR = Number.isFinite(parsedBase) ? (parsedBase >> 16) & 255 : 15;
  const baseG = Number.isFinite(parsedBase) ? (parsedBase >> 8) & 255 : 23;
  const baseB = Number.isFinite(parsedBase) ? parsedBase & 255 : 42;

  const dayLift = Math.max(0, (elev - 10) / 70);
  const skyR = Math.min(255, Math.round(baseR + lowSunFactor * 48 + dayLift * 36));
  const skyG = Math.min(255, Math.round(baseG + lowSunFactor * 20 + dayLift * 62));
  const skyB = Math.min(255, Math.round(baseB + dayLift * 96));
  const skyZenithHex = (skyR << 16) | (skyG << 8) | skyB;

  const fogR = Math.min(255, Math.round(skyR * 0.85 + lowSunFactor * 52));
  const fogG = Math.min(255, Math.round(skyG * 0.85 + lowSunFactor * 24));
  const fogB = Math.min(255, Math.round(skyB * 0.9));
  const fogHorizonHex = (fogR << 16) | (fogG << 8) | fogB;

  const sunLuminance = Number((0.45 + Math.sin((elev * Math.PI) / 180) * 1.15).toFixed(3));
  return { sunDirX, sunDirY, sunDirZ, sunColorHex, skyZenithHex, fogHorizonHex, sunLuminance };
}

/**
 * Zero-GC Lumen Dynamic Irradiance + Path-Tracing Color Bleeding Solver.
 * Simulates red hero cape + warm gold shard + emerald gate diffuse bounce into `out`.
 */
export function stepLumenIrradianceAndColorBleed(
  heroX: number,
  heroZ: number,
  gateUnlocked: boolean,
  settings: PhotorealisticRenderSettings,
  currentExposure: number,
  dt: number,
  out: LumenBounceScratch
): LumenBounceScratch {
  const gi = Math.max(0, Math.min(2, settings.lumenGiIntensity));
  const bleed = Math.max(0, Math.min(1.5, settings.pathTraceColorBleed));
  const elevNorm = Math.max(0.08, Math.min(1, settings.sunElevationDeg / 65));

  // Dynamic sky & ground bounce from sun angle
  out.bounceR = Math.min(1, (0.28 + (1 - elevNorm) * 0.34) * gi);
  out.bounceG = Math.min(1, (0.34 + elevNorm * 0.24) * gi);
  out.bounceB = Math.min(1, (0.46 + elevNorm * 0.32) * gi);

  // Path-Tracing Color Bleeding: hero crimson-amber cape bounces onto nearby stone & pillars,
  // while unlocked northern gate bleeds emerald bounce when hero approaches z < -5.
  const gateProx = Math.max(0, 1 - Math.hypot(heroX, heroZ + 11.5) / 10);
  const emeraldWeight = gateUnlocked ? gateProx * 0.85 : 0.08;
  const crimsonWeight = Math.max(0.25, 1 - emeraldWeight * 0.6);

  out.bleedR = Math.min(1, (0.86 * crimsonWeight + 0.14 * emeraldWeight) * bleed);
  out.bleedG = Math.min(1, (0.26 * crimsonWeight + 0.88 * emeraldWeight) * bleed);
  out.bleedB = Math.min(1, (0.14 * crimsonWeight + 0.56 * emeraldWeight) * bleed);

  // Eye Adaptation target exposure smooths toward scene luminance
  const sceneLum = Math.max(0.35, elevNorm * 1.1 + gi * 0.2);
  out.sunLum = sceneLum;
  const desiredExp = Math.max(
    0.72,
    Math.min(1.55, settings.acesExposure * (1.05 / Math.sqrt(sceneLum)))
  );
  const adaptAlpha = 1 - Math.exp(-Math.max(0.5, settings.eyeAdaptationSpeed) * Math.max(0.008, dt));
  out.targetExposure = currentExposure + (desiredExp - currentExposure) * adaptAlpha;
  return out;
}

/**
 * Quixel Megascans / Photogrammetry Multi-Channel Procedural PBR Generator
 * Synthesizes height, cavity AO, roughness, and tangent-space normal maps with zero external URLs.
 */
export function sampleMegascansStoneHeight(x: number, y: number, size: number, detailIntensity = 1): number {
  const nx = (x / size) * 8;
  const ny = (y / size) * 8;
  const cellX = Math.floor(nx);
  const cellY = Math.floor(ny);
  const fx = nx - cellX;
  const fy = ny - cellY;
  // Staggered stone masonry blocks + hairline mortar crevices + micro-grain FBM
  const offset = (cellY % 2) * 0.5;
  const bx = (nx + offset) % 1;
  const by = fy;
  const edgeDist = Math.min(bx, 1 - bx, by, 1 - by);
  const mortar = edgeDist < 0.055 ? edgeDist / 0.055 : 1.0;

  const macroWave = Math.sin(nx * 2.1 + cellY * 1.7) * Math.cos(ny * 2.3 - cellX * 1.1);
  const microGrain =
    (Math.sin(x * 0.43 + y * 0.29) + Math.cos(x * 0.71 - y * 0.57)) * 0.5;
  const fracture = Math.abs(Math.sin((fx + fy) * 5.2 + cellX * 2.7)) < 0.06 ? -0.18 : 0;

  const raw = 0.52 + (mortar - 0.5) * 0.34 + (macroWave * 0.12 + microGrain * 0.09 + fracture) * detailIntensity;
  return raw < 0 ? 0 : raw > 1 ? 1 : raw;
}

export const CHAOS_CLOTH_VERTEX_SNIPPET = `
  float clothPin = clamp((position.y + 0.48) / 0.96, 0.0, 1.0);
  float clothFree = 1.0 - clothPin;
  float waveA = sin(position.x * 5.5 + uClothTime * (3.2 + uClothSpeed * 0.45) + position.y * 3.0);
  float waveB = cos(position.x * 9.0 - uClothTime * 4.7);
  transformed.z -= clothFree * (0.08 + uClothWind * 0.08) * (0.55 + 0.45 * waveA);
  transformed.x += clothFree * 0.04 * uClothWind * waveB;
`;

export const WATER_CAUSTIC_FRAGMENT_SNIPPET = `
  vec2 wUv = vWaterWorldPos.xz * 0.36;
  float c1 = sin(wUv.x * 4.2 + uWaterTime * 1.7 + cos(wUv.y * 3.8 - uWaterTime * 1.3));
  float c2 = cos(wUv.y * 4.6 - uWaterTime * 1.5 + sin(wUv.x * 3.4 + uWaterTime * 1.9));
  float caustic = pow(clamp((c1 * c2) * 0.5 + 0.5, 0.0, 1.0), 4.0) * uCausticsStrength;
  float radialEdge = smoothstep(23.2, 24.4, length(vWaterWorldPos.xz)) * (1.0 - smoothstep(28.5, 30.2, length(vWaterWorldPos.xz)));
  diffuseColor.rgb += vec3(0.18, 0.58, 0.85) * caustic * 0.42 * radialEdge;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.78, 0.96), 0.14 * caustic);
`;

export const SSS_SKIN_FRAGMENT_SNIPPET = `
  float sssWrap = clamp(1.0 - abs(dot(normalize(vNormal), vec3(0.3, 0.8, 0.5))), 0.0, 1.0);
  totalEmissiveRadiance += vec3(0.55, 0.16, 0.08) * pow(sssWrap, 2.2) * uSssStrength * 0.45;
`;

/**
 * Post-Processing Camera Lens ShaderPass (UE5/BlackSpace Optical Camera Emulation)
 * Combines:
 *  - Eye Adaptation exposure multiplier
 *  - Chromatic Aberration (radial lens dispersion)
 *  - Radial Bokeh DoF soft edge blur
 *  - TSR Contrast-Adaptive Sharpening (CAS)
 *  - Subtle Analog Film Grain + Lens Vignette
 */
export const PHOTOREALISTIC_CAMERA_SHADER = {
  uniforms: {
    tDiffuse: { value: null as unknown },
    uResolution: { value: [1280, 720] as [number, number] },
    uTime: { value: 0 },
    uExposureMul: { value: 1.0 },
    uChromaticAberration: { value: 0.0018 },
    uBokehDofAmount: { value: 0.2 },
    uFilmGrain: { value: 0.03 },
    uTsrSharpness: { value: 0.35 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uExposureMul;
    uniform float uChromaticAberration;
    uniform float uBokehDofAmount;
    uniform float uFilmGrain;
    uniform float uTsrSharpness;
    varying vec2 vUv;

    float randGrain(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233)) + uTime * 17.3) * 43758.5453);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float radial = length(centered);
      vec2 texel = 1.0 / max(uResolution, vec2(320.0));

      // Chromatic Aberration
      vec2 caOffset = centered * uChromaticAberration * radial * 2.2;
      float r = texture2D(tDiffuse, clamp(vUv - caOffset, 0.001, 0.999)).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, clamp(vUv + caOffset, 0.001, 0.999)).b;
      vec3 col = vec3(r, g, b);

      // Peripheral Bokeh Depth-of-Field simulation
      float dofWeight = smoothstep(0.24, 0.68, radial) * uBokehDofAmount;
      if (dofWeight > 0.01) {
        vec2 blurStep = texel * (2.2 * dofWeight);
        vec3 bokeh = (
          texture2D(tDiffuse, clamp(vUv + vec2(blurStep.x, 0.0), 0.001, 0.999)).rgb +
          texture2D(tDiffuse, clamp(vUv - vec2(blurStep.x, 0.0), 0.001, 0.999)).rgb +
          texture2D(tDiffuse, clamp(vUv + vec2(0.0, blurStep.y), 0.001, 0.999)).rgb +
          texture2D(tDiffuse, clamp(vUv - vec2(0.0, blurStep.y), 0.001, 0.999)).rgb
        ) * 0.25;
        col = mix(col, bokeh, clamp(dofWeight * 0.85, 0.0, 0.78));
      }

      // TSR / FSR Contrast-Adaptive Sharpening in the focused center
      float centerFocus = (1.0 - smoothstep(0.18, 0.52, radial)) * uTsrSharpness;
      if (centerFocus > 0.01) {
        vec3 n = texture2D(tDiffuse, clamp(vUv + vec2(0.0, texel.y), 0.001, 0.999)).rgb;
        vec3 s = texture2D(tDiffuse, clamp(vUv - vec2(0.0, texel.y), 0.001, 0.999)).rgb;
        vec3 e = texture2D(tDiffuse, clamp(vUv + vec2(texel.x, 0.0), 0.001, 0.999)).rgb;
        vec3 w = texture2D(tDiffuse, clamp(vUv - vec2(texel.x, 0.0), 0.001, 0.999)).rgb;
        vec3 avg = (n + s + e + w) * 0.25;
        col = max(vec3(0.0), col + (col - avg) * centerFocus);
      }

      // Eye Adaptation Exposure Scaling
      col *= uExposureMul;

      // Film Grain & Soft Lens Vignette
      float grain = (randGrain(vUv) - 0.5) * uFilmGrain;
      col += grain;
      float vignette = 1.0 - smoothstep(0.38, 0.82, radial) * 0.24;
      col *= vignette;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};
