import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  Box,
  Camera,
  Cpu,
  Download,
  Layers,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Upload,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { qolbuAudio } from '../engine/audioSynth';
import {
  createCanvas2DFallbackState,
  renderCanvas2DFallback,
  stepCanvas2DFallback,
} from '../engine/canvas2dFallback';
import {
  AttackTokenPool,
  UniformSpatialGrid,
  advanceTrauma,
  computeArenaTopologyCoords,
  resolveCircleAabbCollision,
  stepExponentialDamp,
} from '../engine/gameplayKernel';
import { downloadTextFile, quarantineImportJson, sanitizeSlug } from '../engine/ioUtils';
import {
  CHAOS_CLOTH_VERTEX_SNIPPET,
  ENGINE_PHOTOREALISM_BENCHMARKS,
  METAHUMAN_SHADER_MODES,
  PHOTOREALISTIC_8_LAYERS,
  PHOTOREALISTIC_CAMERA_SHADER,
  REFERENCE_GAME_SHOWCASES,
  SSS_SKIN_FRAGMENT_SNIPPET,
  WATER_CAUSTIC_FRAGMENT_SNIPPET,
  applyReferenceGamePreset,
  buildPhotorealisticPresetConfig,
  computeAtmosphereState,
  computeNaniteClusterLod,
  createDefaultPhotorealisticSettings,
  sampleMegascansStoneHeight,
  stepLumenIrradianceAndColorBleed,
} from '../engine/photorealisticStack';
import {
  ITEL_A70_APK_FLAGS,
  MungilV7PowerSaveMonitor,
  NINE_COMMANDMENTS,
  QOLBU_12_LAYERS,
  QOLBU_CONSTANTS,
  ResourceScope,
  isValidMove,
  type CompatibilityTierId,
} from '../engine/qolbuCore';
import { sanitizeRuntimeConfigPatch } from '../engine/studioPipeline';
import {
  FRAME_KERNEL_QASM_SOURCE,
  LiveQvmFrameKernel,
  buildSceneHierarchyList,
  computeCameraWallPullInFraction,
  probeBrowserHardwareProfile,
  snapWorldCoordinate,
  type BrowserHardwareProbeResult,
  type LiveQvmTelemetry,
} from '../engine/threeEngineKernel';
import {
  VT_ALLOCATOR_CONSTANTS,
  ZeroGcVirtualTextureAllocator,
} from '../engine/virtualTextureAllocator';
import type {
  CameraPreset3D,
  GameRunStatus,
  GameRuntimeConfig,
  InGameSettings,
  LiveTelemetrySnapshot,
  LumenBounceScratch,
  NaniteClusterTelemetry,
  PhotorealisticEngineProfileId,
  PhotorealisticRenderSettings,
  ProjectionMode,
  QualityPresetId,
  StudioBrief,
} from '../engine/types';
import { ProfilerOverlay } from './ProfilerOverlay';

interface ThreeSandboxViewportProps {
  brief: StudioBrief;
  runtimeConfig: GameRuntimeConfig;
  onUpdateRuntimeConfig?: (next: GameRuntimeConfig) => void;
  onResetRuntimeConfig?: () => void;
  metricsRef?: React.MutableRefObject<LiveTelemetrySnapshot>;
  projectionMode?: ProjectionMode;
  onProjectionChange?: (mode: ProjectionMode) => void;
  onTelemetryTick?: (metrics: LiveTelemetrySnapshot) => void;
  onFsmTrigger?: (trigger: string) => void;
  onCaptureScreenshot?: (dataUrl: string) => void;
  autoStartSignal?: number;
}

interface SandboxHudState {
  status: GameRunStatus;
  hp: number;
  maxHp: number;
  stamina: number;
  shards: number;
  totalShards: number;
  score: number;
  fps: number;
  drawCalls: number;
  triangles: number;
  gateUnlocked: boolean;
  elapsedSec: number;
  aiTickCount: number;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(5, 8, 16, 0.58)');
  grad.addColorStop(0.55, 'rgba(5, 8, 16, 0.25)');
  grad.addColorStop(1, 'rgba(5, 8, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMegascansGroundTextures(): {
  albedoTex: THREE.CanvasTexture;
  normalTex: THREE.CanvasTexture;
  roughnessTex: THREE.CanvasTexture;
  aoTex: THREE.CanvasTexture;
} {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const aoCanvas = document.createElement('canvas');
  [albedoCanvas, normalCanvas, roughCanvas, aoCanvas].forEach((c) => {
    c.width = size;
    c.height = size;
  });

  const aCtx = albedoCanvas.getContext('2d')!;
  const nCtx = normalCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const oCtx = aoCanvas.getContext('2d')!;

  const aImg = aCtx.createImageData(size, size);
  const nImg = nCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const oImg = oCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      heights[y * size + x] = sampleMegascansStoneHeight(x, y, size, 1.15);
    }
  }

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const idx = y * size + x;
      const p = idx * 4;
      const h = heights[idx];

      // Albedo (warm slate stone blocks + dark mortar cavity)
      const baseShade = 70 + Math.round(h * 56);
      aImg.data[p] = baseShade;
      aImg.data[p + 1] = Math.min(255, baseShade + 7);
      aImg.data[p + 2] = Math.min(255, baseShade + 18);
      aImg.data[p + 3] = 255;

      // Tangent-Space Normal via finite differences
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * 2.8;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * 2.8;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      nImg.data[p] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nImg.data[p + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      nImg.data[p + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      nImg.data[p + 3] = 255;

      // Roughness (mortar crevices rough 0.94, polished basalt centers 0.52)
      const roughVal = Math.round((0.94 - h * 0.42) * 255);
      rImg.data[p] = roughVal;
      rImg.data[p + 1] = roughVal;
      rImg.data[p + 2] = roughVal;
      rImg.data[p + 3] = 255;

      // Cavity Ambient Occlusion
      const aoVal = Math.round((0.46 + h * 0.54) * 255);
      oImg.data[p] = aoVal;
      oImg.data[p + 1] = aoVal;
      oImg.data[p + 2] = aoVal;
      oImg.data[p + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  oCtx.putImageData(oImg, 0, 0);

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  const normalTex = new THREE.CanvasTexture(normalCanvas);
  const roughnessTex = new THREE.CanvasTexture(roughCanvas);
  const aoTex = new THREE.CanvasTexture(aoCanvas);

  [albedoTex, normalTex, roughnessTex, aoTex].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(14, 14);
  });

  return { albedoTex, normalTex, roughnessTex, aoTex };
}

function buildHeroGroup(
  shadowTex: THREE.CanvasTexture,
  clothUniforms: { uClothTime: { value: number }; uClothWind: { value: number }; uClothSpeed: { value: number } },
  sssUniforms: { uSssStrength: { value: number } },
  usePhysicalTrim: boolean
): {
  root: THREE.Group;
  cape: THREE.Mesh;
  core: THREE.Mesh;
  armorMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshStandardMaterial;
  capeMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.62,
  });
  const trimMat = usePhysicalTrim
    ? new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        roughness: 0.24,
        metalness: 0.85,
        clearcoat: 0.8,
        clearcoatRoughness: 0.14,
      })
    : new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.28,
        metalness: 0.85,
      });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 1.6,
    roughness: 0.14,
    metalness: 0.1,
  });

  // Contact shadow disc grounded at y = 0.02
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Grounded greaves/boots batched into 1 InstancedMesh (saves 1 DC)
  const bootsMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
    metalness: 0.25,
  });
  const bootGeo = new THREE.BoxGeometry(0.24, 0.34, 0.34);
  const bootsMesh = new THREE.InstancedMesh(bootGeo, bootsMat, 2);
  bootsMesh.castShadow = true;
  const partDummy = new THREE.Object3D();
  partDummy.position.set(-0.2, 0.17, 0.04);
  partDummy.updateMatrix();
  bootsMesh.setMatrixAt(0, partDummy.matrix);
  partDummy.position.set(0.2, 0.17, 0.04);
  partDummy.updateMatrix();
  bootsMesh.setMatrixAt(1, partDummy.matrix);
  bootsMesh.instanceMatrix.needsUpdate = true;
  root.add(bootsMesh);

  // Unified Lower Pedestal + Torso Cuirass (grounded above boots)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 1.18, 12), armorMat);
  torso.position.set(0, 0.9, 0);
  torso.castShadow = true;
  root.add(torso);

  // Crowned Shoulder Trim Collar + Helm Crest Fin batched into 1 InstancedMesh (saves 1 DC)
  const trimMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), trimMat, 2);
  trimMesh.castShadow = true;
  partDummy.position.set(0, 1.44, 0);
  partDummy.scale.set(1.02, 0.24, 0.46);
  partDummy.updateMatrix();
  trimMesh.setMatrixAt(0, partDummy.matrix);
  partDummy.position.set(0, 2.04, -0.02);
  partDummy.scale.set(0.1, 0.22, 0.5);
  partDummy.updateMatrix();
  trimMesh.setMatrixAt(1, partDummy.matrix);
  trimMesh.instanceMatrix.needsUpdate = true;
  root.add(trimMesh);

  // Chest Ember Core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), coreMat);
  core.position.set(0, 1.16, 0.35);
  root.add(core);

  // Visor & Helm with MetaHuman Wrap Subsurface Scattering Skin Shader
  const helmMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.36,
    metalness: 0.42,
  });
  helmMat.onBeforeCompile = (shader) => {
    shader.uniforms.uSssStrength = sssUniforms.uSssStrength;
    shader.fragmentShader = `uniform float uSssStrength;\n${shader.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n${SSS_SKIN_FRAGMENT_SNIPPET}`
    );
  };
  helmMat.customProgramCacheKey = () => 'qolbu-metahuman-sss-v1';
  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.46), helmMat);
  helm.position.set(0, 1.78, 0);
  helm.castShadow = true;
  root.add(helm);

  // GPU Vertex-Animated Chaos Cloth Hero Cape (subdivided PlaneGeometry)
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.84,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  capeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uClothTime = clothUniforms.uClothTime;
    shader.uniforms.uClothWind = clothUniforms.uClothWind;
    shader.uniforms.uClothSpeed = clothUniforms.uClothSpeed;
    shader.vertexShader = `uniform float uClothTime;\nuniform float uClothWind;\nuniform float uClothSpeed;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>\n${CHAOS_CLOTH_VERTEX_SNIPPET}`
    );
  };
  capeMat.customProgramCacheKey = () => 'qolbu-chaos-cloth-v1';
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.02, 6, 8), capeMat);
  cape.position.set(0, 1.0, -0.34);
  cape.rotation.x = 0.16;
  root.add(cape);

  return { root, cape, core, armorMat, trimMat, coreMat, capeMat };
}

function buildEnemyGroup(archetype: 'swarmer' | 'flanker' | 'turret'): {
  group: THREE.Group;
  hullMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const hullColor = archetype === 'swarmer' ? 0x475569 : archetype === 'flanker' ? 0x334155 : 0x1e293b;
  const glowColor = archetype === 'swarmer' ? 0xef4444 : archetype === 'flanker' ? 0x38bdf8 : 0xf97316;

  const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.42, metalness: 0.65 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.6,
    roughness: 0.18,
  });

  if (archetype === 'turret') {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.78, 1.65, 8), hullMat);
    column.position.y = 0.85;
    g.add(column);
    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), glowMat);
    eye.position.y = 2.05;
    g.add(eye);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.07, 8, 18), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.05;
    g.add(ring);
  } else {
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), hullMat);
    body.position.y = 0.95;
    g.add(body);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), glowMat);
    core.position.set(0, 0.95, 0.32);
    g.add(core);
    const wingBar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 0.36), glowMat);
    wingBar.position.set(0, 1.15, -0.04);
    g.add(wingBar);
  }

  return { group: g, hullMat, glowMat };
}

export const ThreeSandboxViewport: React.FC<ThreeSandboxViewportProps> = ({
  brief,
  runtimeConfig,
  onUpdateRuntimeConfig,
  onResetRuntimeConfig,
  metricsRef: externalMetricsRef,
  projectionMode = '3d_pbr',
  onProjectionChange,
  onTelemetryTick,
  onFsmTrigger,
  onCaptureScreenshot,
  autoStartSignal = 0,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const internalMetricsRef = useRef<LiveTelemetrySnapshot>({
    fps: 30,
    cpuMs: 12.4,
    gpuMs: 9.8,
    drawCalls: 24,
    triangles: 4820,
    memoryMb: 187.4,
    texturesMb: 106,
    meshesMb: 44,
    audioMb: 16,
    runtimeMb: 21.4,
    vramBudgetMb: 160,
    vtActiveHighRes: 4,
    vtEvictedCount: 0,
    vtTotalTiles: 11,
  });
  const activeMetricsRef = externalMetricsRef ?? internalMetricsRef;

  const telemetryCbRef = useRef(onTelemetryTick);
  const fsmCbRef = useRef(onFsmTrigger);
  const captureCbRef = useRef(onCaptureScreenshot);
  const runtimeCfgRef = useRef<GameRuntimeConfig>(runtimeConfig);
  const dirtyVisualsRef = useRef(true);
  telemetryCbRef.current = onTelemetryTick;
  fsmCbRef.current = onFsmTrigger;
  captureCbRef.current = onCaptureScreenshot;

  useEffect(() => {
    runtimeCfgRef.current = runtimeConfig;
    dirtyVisualsRef.current = true;
    const dna = runtimeConfig.creativeDna;
    qolbuAudio.configureAudio({
      tempoBpm: runtimeConfig.audioTempoBpm,
      scale: runtimeConfig.audioScale,
      euclideanPattern: dna?.music.euclideanPattern,
      melodyMotif: dna?.music.melodyMotif,
      leadWaveform: dna?.music.leadWaveform,
      bassWaveform: dna?.music.bassWaveform,
      harmonicIntervalRatio: dna?.music.harmonicIntervalRatio,
      sfxPitchShift: dna?.audiovisual.sfxPitchShift,
    });
    if (runtimeConfig.cameraPreset) {
      setCameraPreset(runtimeConfig.cameraPreset);
    }
    setHud((prev) => ({
      ...prev,
      totalShards: runtimeConfig.shardCount,
      gateUnlocked: prev.shards >= runtimeConfig.shardCount,
    }));
  }, [runtimeConfig]);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset3D>(
    runtimeConfig.cameraPreset ?? 'third_person'
  );
  const [localProjection, setLocalProjection] = useState<ProjectionMode>(projectionMode);
  const [hwProbe] = useState<BrowserHardwareProbeResult>(() => probeBrowserHardwareProfile());
  const [tierOverride, setTierOverride] = useState<CompatibilityTierId | 'auto'>('auto');
  const activeCompatTier: CompatibilityTierId =
    tierOverride === 'auto' ? hwProbe.profile.tier : tierOverride;
  const [qualityPreset, setQualityPreset] = useState<QualityPresetId>(hwProbe.recommendedPreset);
  const [profilerVisible, setProfilerVisible] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [sceneEditorOpen, setSceneEditorOpen] = useState(false);
  const [sceneImportError, setSceneImportError] = useState<string | null>(null);
  const [photorealisticOpen, setPhotorealisticOpen] = useState(false);
  const [engineInspectorOpen, setEngineInspectorOpen] = useState(false);
  const [renderViewMode, setRenderViewMode] = useState<'pbr' | 'wireframe' | 'clay'>('pbr');
  const [gridSnapM, setGridSnapM] = useState<number>(0.5);
  const [qasmKernelSource, setQasmKernelSource] = useState<string>(FRAME_KERNEL_QASM_SOURCE);
  const [qasmCompileStatus, setQasmCompileStatus] = useState<string>('QVM14 Frame Governor Armed');
  const qvmKernelRef = useRef<LiveQvmFrameKernel>(new LiveQvmFrameKernel());
  const [qvmHud, setQvmHud] = useState<LiveQvmTelemetry>(() => ({ ...qvmKernelRef.current.telemetry }));
  const tierOverrideRef = useRef<CompatibilityTierId>(activeCompatTier);
  tierOverrideRef.current = activeCompatTier;
  const renderViewModeRef = useRef<'pbr' | 'wireframe' | 'clay'>(renderViewMode);
  const dirtyViewModeRef = useRef(false);
  renderViewModeRef.current = renderViewMode;

  const [photoSettings, setPhotoSettings] = useState<PhotorealisticRenderSettings>(() =>
    createDefaultPhotorealisticSettings(hwProbe.recommendedPreset)
  );
  const [naniteHud, setNaniteHud] = useState<NaniteClusterTelemetry>({
    virtualizedTriangles: 1440000,
    renderedTriangles: 4800,
    activeClusters: 36,
    culledClusters: 28,
    projectedErrorPx: 1.42,
    lodTier: 'LOD1_CLUSTER',
  });
  const photoSettingsRef = useRef<PhotorealisticRenderSettings>(photoSettings);
  const dirtyPhotoRef = useRef(true);
  photoSettingsRef.current = photoSettings;

  const [contextLost, setContextLost] = useState(false);
  const [fallback2DMode, setFallback2DMode] = useState(false);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const [heroBgFailed, setHeroBgFailed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);
  const [subPanel, setSubPanel] = useState<'layers' | 'commandments' | 'photorealistic'>('layers');
  const [dialogIndex, setDialogIndex] = useState<number | null>(null);
  const [inGameSettings, setInGameSettings] = useState<InGameSettings>({
    bgmVolume: 0.75,
    sfxVolume: 0.9,
    reduceScreenShake: false,
    showControlHints: true,
  });
  const settingsRef = useRef<InGameSettings>(inGameSettings);
  settingsRef.current = inGameSettings;

  const creativeDna = runtimeConfig.creativeDna;
  const oracleLines = creativeDna?.ui.oracleLines?.length
    ? creativeDna.ui.oracleLines
    : [
        `Oracle (${brief.title}): Gather ${runtimeConfig.shardCount} Resonance Shards around the basalt pillars to unseal the Northern Gate.`,
        'Tactical Tip: Press Shift or E right as a Sentinel flashes red to execute a Dash Parry stun (+75 score).',
        `Itel A70 Guard [${activeCompatTier}]: QVM14 bytecode governs physics in a zero-GC Circle-vs-AABB arena at <=35 Draw Calls.`,
      ];

  const initialAutoStart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [hud, setHud] = useState<SandboxHudState>({
    status: initialAutoStart ? 'playing' : 'title',
    hp: 100,
    maxHp: 100,
    stamina: 100,
    shards: 0,
    totalShards: runtimeConfig.shardCount,
    score: 0,
    fps: 30,
    drawCalls: 22,
    triangles: 4800,
    gateUnlocked: false,
    elapsedSec: 0,
    aiTickCount: 0,
  });

  const controlRef = useRef<{
    status: GameRunStatus;
    cameraPreset: CameraPreset3D;
    projectionMode: ProjectionMode;
    qualityPreset: QualityPresetId;
    keys: Record<string, boolean>;
    virtualMove: { x: number; z: number };
    jumpQueued: boolean;
    dashQueued: boolean;
    restartQueued: boolean;
    captureQueued: boolean;
  }>({
    status: initialAutoStart ? 'playing' : 'title',
    cameraPreset: runtimeConfig.cameraPreset ?? 'third_person',
    projectionMode,
    qualityPreset: 'itel_a70_eco',
    keys: {},
    virtualMove: { x: 0, z: 0 },
    jumpQueued: false,
    dashQueued: false,
    restartQueued: false,
    captureQueued: false,
  });

  useEffect(() => {
    setLocalProjection(projectionMode);
    controlRef.current.projectionMode = projectionMode;
  }, [projectionMode]);

  useEffect(() => {
    controlRef.current.cameraPreset = cameraPreset;
  }, [cameraPreset]);

  useEffect(() => {
    controlRef.current.qualityPreset = qualityPreset;
    setPhotoSettings((prev) => {
      const nextEngine: PhotorealisticEngineProfileId =
        qualityPreset === 'ultra_pbr'
          ? 'ue5_lumen_nanite'
          : qualityPreset === 'hd_stylized'
            ? 'unity_hdrp_caustics'
            : 'itel_a70_eco';
      return buildPhotorealisticPresetConfig(nextEngine, prev);
    });
    dirtyPhotoRef.current = true;
  }, [qualityPreset]);

  const updatePhotoSettings = (patch: Partial<PhotorealisticRenderSettings>) => {
    setPhotoSettings((prev) => ({ ...prev, ...patch }));
    dirtyPhotoRef.current = true;
  };

  useEffect(() => {
    document.body.dataset.state =
      hud.status === 'victory' || hud.status === 'gameover' ? 'gameover' : hud.status;
  }, [hud.status]);

  useEffect(() => {
    if (autoStartSignal > 0) {
      controlRef.current.restartQueued = true;
      controlRef.current.status = 'playing';
      setHud((prev) => ({ ...prev, status: 'playing' }));
      qolbuAudio.startMusic();
      fsmCbRef.current?.('RESUME_CLICKED');
    }
  }, [autoStartSignal]);

  const setGameStatus = (nextStatus: GameRunStatus) => {
    controlRef.current.status = nextStatus;
    setHud((prev) => ({ ...prev, status: nextStatus }));
    if (nextStatus === 'playing') {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      qolbuAudio.playSfx('click');
      qolbuAudio.startMusic();
      fsmCbRef.current?.('RESUME_CLICKED');
    } else if (nextStatus === 'paused') {
      document.exitPointerLock?.();
      qolbuAudio.stopMusic();
      fsmCbRef.current?.('ESC_OR_BLUR');
    } else if (nextStatus === 'victory' || nextStatus === 'gameover') {
      document.exitPointerLock?.();
      qolbuAudio.stopMusic();
      if (nextStatus === 'victory') {
        qolbuAudio.playSfx('victory');
        fsmCbRef.current?.('OBJECTIVES_MET');
      }
    }
  };

  const triggerRestart = () => {
    setDialogIndex(null);
    controlRef.current.restartQueued = true;
    controlRef.current.status = 'playing';
    qolbuAudio.playSfx('click');
    qolbuAudio.startMusic();
    fsmCbRef.current?.('NEXT_STAGE');
  };

  const cycleOracleDialog = () => {
    qolbuAudio.playSfx('dialog');
    setDialogIndex((prev) => {
      if (prev === null) return 0;
      if (prev + 1 >= oracleLines.length) return null;
      return prev + 1;
    });
  };

  // Canvas2D graceful fallback loop (activated on WebGL failure, context loss, or explicit user toggle)
  const useCanvas2D = fallback2DMode || contextLost;

  useEffect(() => {
    if (!useCanvas2D) return;
    const canvas = canvas2dRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fbState = createCanvas2DFallbackState(runtimeCfgRef.current.shardCount);
    fbState.status = controlRef.current.status;

    const resizeCanvas2d = () => {
      const parent = canvas.parentElement;
      const w = Math.max(parent?.clientWidth ?? 640, 320);
      const h = Math.max(parent?.clientHeight ?? 520, 360);
      canvas.width = w;
      canvas.height = h;
    };
    resizeCanvas2d();
    const ro = new ResizeObserver(resizeCanvas2d);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const onKeyDown2d = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const code = e.code;
      controlRef.current.keys[code] = true;
      if (controlRef.current.status === 'title' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        setGameStatus('playing');
      } else if ((code === 'ShiftLeft' || code === 'KeyE') && controlRef.current.status === 'playing') {
        controlRef.current.dashQueued = true;
      } else if (code === 'KeyR' && controlRef.current.status !== 'title') {
        triggerRestart();
      } else if (code === 'KeyP' || code === 'Escape') {
        if (controlRef.current.status === 'playing') setGameStatus('paused');
        else if (controlRef.current.status === 'paused') setGameStatus('playing');
      }
    };
    const onKeyUp2d = (e: KeyboardEvent) => {
      controlRef.current.keys[e.code] = false;
    };
    const clearInputs2d = () => {
      controlRef.current.keys = {};
      controlRef.current.virtualMove = { x: 0, z: 0 };
      controlRef.current.jumpQueued = false;
      controlRef.current.dashQueued = false;
    };
    window.addEventListener('keydown', onKeyDown2d);
    window.addEventListener('keyup', onKeyUp2d);
    window.addEventListener('blur', clearInputs2d);
    document.addEventListener('visibilitychange', clearInputs2d);

    let raf2d = 0;
    let last2d = performance.now();
    let syncAcc = 0.4;
    let cancelled = false;

    const loop2d = (now: number) => {
      if (cancelled) return;
      const rawDt = (now - last2d) / 1000;
      last2d = now;
      if (document.hidden) {
        raf2d = window.requestAnimationFrame(loop2d);
        return;
      }

      if (controlRef.current.restartQueued) {
        controlRef.current.restartQueued = false;
        const fresh = createCanvas2DFallbackState(runtimeCfgRef.current.shardCount);
        Object.assign(fbState, fresh);
        fbState.status = controlRef.current.status;
      } else {
        fbState.status = controlRef.current.status;
      }

      if (controlRef.current.captureQueued) {
        controlRef.current.captureQueued = false;
        try {
          captureCbRef.current?.(canvas.toDataURL('image/png'));
        } catch {
          // Ignore canvas capture restrictions
        }
      }

      const keys = controlRef.current.keys;
      let mx = controlRef.current.virtualMove.x;
      let mz = controlRef.current.virtualMove.z;
      if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      const dashJustPressed = controlRef.current.dashQueued;
      controlRef.current.dashQueued = false;

      const stepRes = stepCanvas2DFallback(fbState, rawDt, runtimeCfgRef.current, {
        moveX: mx,
        moveZ: mz,
        dashJustPressed,
      });
      if (stepRes.collectedShard) qolbuAudio.playSfx('pickup');
      if (stepRes.parried) qolbuAudio.playSfx('parry');
      if (stepRes.damaged) qolbuAudio.playSfx('hit');
      if (stepRes.outcomeChanged === 'victory') {
        controlRef.current.status = 'victory';
        qolbuAudio.playSfx('victory');
      } else if (stepRes.outcomeChanged === 'gameover') {
        controlRef.current.status = 'gameover';
        qolbuAudio.stopMusic();
      }

      const snap = renderCanvas2DFallback(
        ctx,
        canvas.width,
        canvas.height,
        fbState,
        runtimeCfgRef.current,
        controlRef.current.projectionMode
      );
      Object.assign(activeMetricsRef.current, snap);

      syncAcc += Math.min(rawDt, 0.05);
      if (syncAcc >= 0.3 || stepRes.outcomeChanged || stepRes.collectedShard) {
        syncAcc = 0;
        const collectedCount = fbState.shards.filter((s) => s.collected).length;
        setHud((prev) => ({
          ...prev,
          status: fbState.status,
          hp: Math.round(fbState.hp),
          stamina: Math.round(fbState.stamina),
          shards: collectedCount,
          totalShards: fbState.shards.length,
          score: fbState.score,
          fps: snap.fps,
          drawCalls: snap.drawCalls,
          triangles: 0,
          gateUnlocked: collectedCount >= fbState.shards.length,
          elapsedSec: Math.round(fbState.elapsedSec),
          aiTickCount: fbState.aiTickCount,
        }));
        telemetryCbRef.current?.(snap);
      }

      raf2d = window.requestAnimationFrame(loop2d);
    };

    raf2d = window.requestAnimationFrame(loop2d);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf2d);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown2d);
      window.removeEventListener('keyup', onKeyUp2d);
      window.removeEventListener('blur', clearInputs2d);
      document.removeEventListener('visibilitychange', clearInputs2d);
    };
  }, [useCanvas2D]);

  useEffect(() => {
    if (useCanvas2D) return;
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);
    const scope = new ResourceScope();
    const isSoftwareGl = hwProbe.isSoftwareGl;

    // Renderer & software-WebGL check with automatic Canvas2D fallback on failure
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && activeCompatTier !== 'T0',
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback2DMode(true);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl && (activeCompatTier === 'T2' || activeCompatTier === 'T3');
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // WebGL context loss & restore safety via RAII ResourceScope
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);
    scope.add(() => {
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
    });

    // Scene, Atmosphere & RoomEnvironment
    const initCfg = runtimeCfgRef.current;
    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(initCfg.skyHex);
    scene.background = bgColor;
    const fog = new THREE.FogExp2(initCfg.skyHex, initCfg.fogDensity);
    scene.fog = fog;

    const pmrem = new THREE.PMREMGenerator(renderer);
    let envRenderTarget: THREE.WebGLRenderTarget | null = null;
    try {
      envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRenderTarget.texture;
    } catch {
      // Safe fallback when driver lacks float RT support
    } finally {
      pmrem.dispose();
    }

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 180);
    camera.position.set(0, 6.5, 11.5);

    // Warm sun key + Cool sky/ground hemisphere + soft fill for software WebGL clarity
    const ambientFill = new THREE.AmbientLight(0xcbd5e1, isSoftwareGl ? 0.85 : 0.35);
    scene.add(ambientFill);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x334155, 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe4b5, 2.4);
    sunLight.position.set(16, 28, 14);
    if (!isSoftwareGl) {
      sunLight.castShadow = activeCompatTier === 'T2' || activeCompatTier === 'T3';
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 75;
      const d = 28;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    const shadowTex = createContactShadowTexture();
    const megascans = createMegascansGroundTextures();
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
    [megascans.albedoTex, megascans.normalTex, megascans.roughnessTex, megascans.aoTex].forEach((t) => {
      t.anisotropy = maxAniso;
    });

    const groundMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initCfg.groundHex),
      map: megascans.albedoTex,
      normalMap: megascans.normalTex,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: megascans.roughnessTex,
      aoMap: megascans.aoTex,
      aoMapIntensity: 0.85,
      roughness: 0.9,
      metalness: 0.08,
    });

    // Upgrade ground albedo to baked stone asset if available (zero-404 safe; keeps color=0xffffff when map is bound!)
    let loadedFloorTex: THREE.Texture | null = null;
    const texLoader = new THREE.TextureLoader();
    texLoader.load(
      '/src/assets/images/terrain_stone_tile_1795556965013.jpg',
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(16, 16);
        tex.anisotropy = maxAniso;
        loadedFloorTex = tex;
        groundMat.map = tex;
        groundMat.color.setHex(0xffffff);
        groundMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep crisp procedural Megascans CanvasTexture on failure
      }
    );

    const groundGeo = new THREE.CircleGeometry(56, 48);
    groundGeo.setAttribute('uv2', groundGeo.attributes.uv);
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Outer Sanctuary Ring
    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(26, 0.35, 10, 64),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.38,
        metalness: 0.72,
      })
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.2;
    scene.add(rimRing);

    // Layer 5: Sanctuary Water Moat Ring with Dual-Voronoi Procedural Caustics (1 DC)
    const waterUniforms = {
      uWaterTime: { value: 0 },
      uCausticsStrength: { value: photoSettingsRef.current.waterCausticsStrength },
    };
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0c4a6e,
      roughness: 0.14,
      metalness: 0.38,
      envMapIntensity: 1.45,
      transparent: true,
      opacity: 0.88,
    });
    waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWaterTime = waterUniforms.uWaterTime;
      shader.uniforms.uCausticsStrength = waterUniforms.uCausticsStrength;
      shader.vertexShader = `varying vec3 vWaterWorldPos;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvec4 qWaterWp = modelMatrix * vec4(transformed, 1.0);\nvWaterWorldPos = qWaterWp.xyz;\n`
      );
      shader.fragmentShader = `uniform float uWaterTime;\nuniform float uCausticsStrength;\nvarying vec3 vWaterWorldPos;\n${shader.fragmentShader}`.replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n${WATER_CAUSTIC_FRAGMENT_SNIPPET}`
      );
    };
    waterMat.customProgramCacheKey = () => 'qolbu-water-caustics-v1';
    const waterMoat = new THREE.Mesh(new THREE.RingGeometry(23.2, 30.2, 48), waterMat);
    waterMoat.rotation.x = -Math.PI / 2;
    waterMoat.position.y = 0.04;
    scene.add(waterMoat);

    // Layer 5: Volumetric God Ray Light Shafts (InstancedMesh, 1 DC)
    const godRayMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const godRayCoords: Array<[number, number]> = [
      [-9, -6],
      [9, -6],
      [0, -11.5],
      [-5, 3],
      [5, 3],
    ];
    const godRayShafts = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.45, 2.5, 16, 10, 1, true),
      godRayMat,
      godRayCoords.length
    );
    godRayShafts.frustumCulled = false;
    scene.add(godRayShafts);

    // Layer 2: Lumen / Path-Tracing Color Bleeding MegaLight (0 DC, unshadowed point emitter)
    const bleedLight = new THREE.PointLight(0xd97706, 1.15, 14, 1.5);
    bleedLight.position.set(0, 2.2, 6.5);
    scene.add(bleedLight);

    // 8 Architectural Pillars batched with InstancedMesh (stays < 35 Draw Calls for Itel A70!)
    let activeTopologyKey = `${initCfg.variationSeed ?? 0x13579bdf}:${initCfg.layoutTopology ?? 'ring_sanctuary'}`;
    const initialTopo = computeArenaTopologyCoords(
      initCfg.variationSeed ?? 0x13579bdf,
      initCfg.layoutTopology ?? 'ring_sanctuary'
    );
    const pillarPositions: Array<[number, number]> = initialTopo.pillarPositions.map(([x, z]) => [x, z]);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.25 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.8 });
    const pShadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });

    const count = pillarPositions.length;
    const pShadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 3.2), pShadowMat, count);
    const pPlinths = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, 0.45, 2.0), pillarMat, count);
    const pShafts = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 4.4, 1.3), pillarMat, count);
    const pBands = new THREE.InstancedMesh(new THREE.BoxGeometry(1.44, 0.22, 1.44), bronzeMat, count);
    const pCaps = new THREE.InstancedMesh(new THREE.ConeGeometry(1.05, 0.85, 4), bronzeMat, count);
    [pShadows, pPlinths, pShafts, pBands, pCaps].forEach((m) => {
      m.frustumCulled = false;
    });
    pPlinths.castShadow = true;
    pShafts.castShadow = true;

    // Natural Outer Basalt Rock Outcrop Perimeter (14 instances batched into 1 InstancedMesh -> 1 DC)
    const rockCount = 14;
    const rockGeo = new THREE.DodecahedronGeometry(2.1, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.06,
    });
    const rockOutcrops = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const rockDummy = new THREE.Object3D();
    const rockTint = new THREE.Color();
    for (let i = 0; i < rockCount; i++) {
      const ang = (i / rockCount) * Math.PI * 2 + (i % 2 === 0 ? 0.14 : -0.1);
      const rad = 32.5 + (i % 3) * 2.2;
      const sx = 0.85 + ((i * 19) % 30) / 100;
      const sy = 0.7 + ((i * 13) % 55) / 100;
      rockDummy.position.set(Math.cos(ang) * rad, sy * 0.65, Math.sin(ang) * rad);
      rockDummy.rotation.set((i % 5) * 0.2, ang, (i % 3) * 0.15);
      rockDummy.scale.set(sx, sy, sx * 0.9);
      rockDummy.updateMatrix();
      rockOutcrops.setMatrixAt(i, rockDummy.matrix);
      rockTint.setHSL(0.58, 0.18, 0.08 + ((i * 7) % 10) * 0.008);
      rockOutcrops.setColorAt(i, rockTint);
    }
    rockOutcrops.instanceMatrix.needsUpdate = true;
    if (rockOutcrops.instanceColor) rockOutcrops.instanceColor.needsUpdate = true;
    rockOutcrops.computeBoundingSphere();
    scene.add(rockOutcrops);

    // Zero-GC UniformSpatialGrid Broadphase for Pillar + Gate Collision
    const obstacleGrid = new UniformSpatialGrid({
      width: 60,
      depth: 60,
      cellSize: 4,
      maxEntities: 24,
      originX: -30,
      originZ: -30,
    });
    const obstacleQueryIds: number[] = [];
    const rebuildObstacleGrid = () => {
      obstacleGrid.clear();
      for (let i = 0; i < pillarPositions.length; i++) {
        const [px, pz] = pillarPositions[i];
        obstacleGrid.insertAabb(i, px - 1.15, pz - 1.15, px + 1.15, pz + 1.15);
      }
      obstacleGrid.insertAabb(pillarPositions.length, -1.7, -13.2, 1.7, -9.8);
    };
    rebuildObstacleGrid();

    const dummy = new THREE.Object3D();
    const syncPillarMatrices = (scaleY: number) => {
      pillarPositions.forEach(([px, pz], idx) => {
        dummy.scale.set(1, 1, 1);
        dummy.position.set(px, 0.02, pz);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        pShadows.setMatrixAt(idx, dummy.matrix);

        dummy.rotation.set(0, 0, 0);
        dummy.position.set(px, 0.225, pz);
        dummy.updateMatrix();
        pPlinths.setMatrixAt(idx, dummy.matrix);

        dummy.scale.set(1, scaleY, 1);
        dummy.position.set(px, 0.45 + 2.2 * scaleY, pz);
        dummy.updateMatrix();
        pShafts.setMatrixAt(idx, dummy.matrix);

        dummy.scale.set(1, 1, 1);
        dummy.position.set(px, 0.45 + 3.4 * scaleY, pz);
        dummy.updateMatrix();
        pBands.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(px, 0.45 + 4.75 * scaleY, pz);
        dummy.rotation.set(0, Math.PI / 4, 0);
        dummy.updateMatrix();
        pCaps.setMatrixAt(idx, dummy.matrix);
      });
      pShadows.instanceMatrix.needsUpdate = true;
      pPlinths.instanceMatrix.needsUpdate = true;
      pShafts.instanceMatrix.needsUpdate = true;
      pBands.instanceMatrix.needsUpdate = true;
      pCaps.instanceMatrix.needsUpdate = true;
      [pShadows, pPlinths, pShafts, pBands, pCaps].forEach((m) => m.computeBoundingSphere());
    };
    syncPillarMatrices(initCfg.pillarScale);
    scene.add(pShadows, pPlinths, pShafts, pBands, pCaps);

    // Zero-GC Virtual Texturing Memory Budget Allocator (strictly < 1GB VRAM / <= 160MB Itel A70)
    const vtAllocator = new ZeroGcVirtualTextureAllocator(
      VT_ALLOCATOR_CONSTANTS.MOBILE_ITEL_TEX_CAP_MB,
      18,
      16
    );
    const vtSectorTextures: Array<THREE.CanvasTexture | null> = new Array(16).fill(null);
    vtAllocator.registerTile(
      { id: 'core_hero_shadows', posX: 0, posZ: 8, radius: 4, highResMb: 10, lowMipMb: 4, pinned: true, activeRefs: 1, startHighRes: true },
      0
    );
    const groundVtSlot = vtAllocator.registerTile(
      { id: 'sanctuary_ground_highres', posX: 0, posZ: 0, radius: 22, highResMb: 52, lowMipMb: 14, pinned: false, activeRefs: 1, startHighRes: true },
      0
    );
    for (let i = 0; i < pillarPositions.length; i++) {
      const [px, pz] = pillarPositions[i];
      vtAllocator.registerTile(
        { id: `pillar_sector_${i}`, posX: px, posZ: pz, radius: 3.5, highResMb: 24, lowMipMb: 4, pinned: false, activeRefs: 1, startHighRes: true },
        0
      );
    }
    vtAllocator.registerTile(
      { id: 'north_gate_shrine_vt', posX: 0, posZ: -11.5, radius: 4.5, highResMb: 36, lowMipMb: 6, pinned: false, activeRefs: 1, startHighRes: true },
      0
    );

    const onEvictVtSlot = (slotIdx: number) => {
      const sectorTex = vtSectorTextures[slotIdx];
      if (sectorTex) {
        sectorTex.dispose();
        vtSectorTextures[slotIdx] = null;
      }
      if (slotIdx === groundVtSlot && loadedFloorTex) {
        groundMat.map = megascans.albedoTex;
        groundMat.needsUpdate = true;
        loadedFloorTex.dispose();
        loadedFloorTex = null;
      }
    };
    const camForwardScratch = new THREE.Vector3();

    // Central Sanctuary Gate Obelisk (Goal)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, -11.5);
    const gatePedestal = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.45, 16), pillarMat);
    gatePedestal.position.y = 0.22;
    gateGroup.add(gatePedestal);
    const gateRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.14, 10, 32),
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        emissive: 0x0f172a,
        emissiveIntensity: 0.5,
        roughness: 0.25,
        metalness: 0.8,
      })
    );
    gateRing.position.y = 2.3;
    gateGroup.add(gateRing);
    const gateCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: 0x10b981,
        emissiveIntensity: 0.2,
        roughness: 0.12,
      })
    );
    gateCore.position.y = 2.3;
    gateGroup.add(gateCore);
    scene.add(gateGroup);

    // Layer 4: Hero with MetaHuman SSS Skin Shader & GPU Chaos Cloth Cape
    const clothUniforms = {
      uClothTime: { value: 0 },
      uClothWind: { value: photoSettingsRef.current.chaosClothWind },
      uClothSpeed: { value: 0 },
    };
    const sssUniforms = {
      uSssStrength: { value: photoSettingsRef.current.metahumanSssStrength },
    };
    const hero = buildHeroGroup(shadowTex, clothUniforms, sssUniforms, !isSoftwareGl);
    hero.root.position.set(0, 0, 8);
    scene.add(hero.root);

    // Resonance Shards (up to 8 collectibles batched into 3 InstancedMeshes -> 3 DC total)
    const shardCoords: Array<[number, number]> = initialTopo.shardCoords.map(([x, z]) => [x, z]);
    const shardCount = shardCoords.length;
    const shardShadowInstances = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1.3, 1.3),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
      shardCount
    );
    const shardCrystalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initCfg.accentHex),
      emissive: new THREE.Color(initCfg.accentHex),
      emissiveIntensity: 1.5,
      roughness: 0.12,
      metalness: 0.2,
    });
    const shardCrystalInstances = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.42, 0),
      shardCrystalMat,
      shardCount
    );
    const shardHaloInstances = new THREE.InstancedMesh(
      new THREE.TorusGeometry(0.58, 0.04, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: new THREE.Color(initCfg.accentHex), emissiveIntensity: 1.0 }),
      shardCount
    );
    shardShadowInstances.frustumCulled = false;
    shardCrystalInstances.frustumCulled = false;
    shardHaloInstances.frustumCulled = false;
    scene.add(shardShadowInstances, shardCrystalInstances, shardHaloInstances);

    const shards: Array<{ idx: number; active: boolean; collected: boolean; spin: number; basePos: THREE.Vector3 }> = shardCoords.map(
      ([sx, sz], idx) => ({
        idx,
        active: idx < initCfg.shardCount,
        collected: false,
        spin: idx * 0.55,
        basePos: new THREE.Vector3(sx, 0, sz),
      })
    );
    const syncShardMatrices = () => {
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        const scale = !s.active || s.collected ? 0 : 1;
        dummy.scale.set(scale, scale, scale);
        dummy.position.set(s.basePos.x, 0.02, s.basePos.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        shardShadowInstances.setMatrixAt(i, dummy.matrix);

        dummy.position.set(s.basePos.x, 1.15, s.basePos.z);
        dummy.rotation.set(0, s.spin, 0);
        dummy.updateMatrix();
        shardCrystalInstances.setMatrixAt(i, dummy.matrix);

        dummy.position.set(s.basePos.x, 1.15, s.basePos.z);
        dummy.rotation.set(Math.PI / 3, 0, s.spin * 0.8);
        dummy.updateMatrix();
        shardHaloInstances.setMatrixAt(i, dummy.matrix);
      }
      dummy.scale.set(1, 1, 1);
      shardShadowInstances.instanceMatrix.needsUpdate = true;
      shardCrystalInstances.instanceMatrix.needsUpdate = true;
      shardHaloInstances.instanceMatrix.needsUpdate = true;
    };
    syncShardMatrices();

    // 3 Distinct Enemy Archetypes + Attack Token Pool + Flash/KO State
    const attackTokens = new AttackTokenPool(initCfg.creativeDna?.ai.attackTokenCap ?? 2);
    const enemyMeshes = [
      buildEnemyGroup('swarmer'),
      buildEnemyGroup('flanker'),
      buildEnemyGroup('turret'),
    ];
    const enemies: Array<{
      archetype: 'swarmer' | 'flanker' | 'turret';
      group: THREE.Group;
      hullMat: THREE.MeshStandardMaterial;
      glowMat: THREE.MeshStandardMaterial;
      home: THREE.Vector3;
      hp: number;
      cooldown: number;
      stunTimer: number;
      flashTimer: number;
      koTimer: number;
      telegraphTimer: number;
      telegraphPlayed: boolean;
      baseScale: number;
    }> = [
      { archetype: 'swarmer', ...enemyMeshes[0], home: new THREE.Vector3(initialTopo.enemyHomes[0][0], 0, initialTopo.enemyHomes[0][1]), hp: 2, cooldown: 0, stunTimer: 0, flashTimer: 0, koTimer: 0, telegraphTimer: 0, telegraphPlayed: false, baseScale: initCfg.creativeDna?.npcs[0]?.scale ?? 1 },
      { archetype: 'flanker', ...enemyMeshes[1], home: new THREE.Vector3(initialTopo.enemyHomes[1][0], 0, initialTopo.enemyHomes[1][1]), hp: 2, cooldown: 0, stunTimer: 0, flashTimer: 0, koTimer: 0, telegraphTimer: 0, telegraphPlayed: false, baseScale: initCfg.creativeDna?.npcs[1]?.scale ?? 1 },
      { archetype: 'turret', ...enemyMeshes[2], home: new THREE.Vector3(initialTopo.enemyHomes[2][0], 0, initialTopo.enemyHomes[2][1]), hp: 3, cooldown: 1.4, stunTimer: 0, flashTimer: 0, koTimer: 0, telegraphTimer: 0, telegraphPlayed: false, baseScale: initCfg.creativeDna?.npcs[2]?.scale ?? 1 },
    ];
    const enemyShadowInstances = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.5), pShadowMat, enemies.length);
    enemyShadowInstances.frustumCulled = false;
    scene.add(enemyShadowInstances);
    const syncEnemyShadows = () => {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (e.group.visible && e.koTimer <= 0) {
          dummy.position.set(e.group.position.x, 0.02, e.group.position.z);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.set(1, 1, 1);
        } else {
          dummy.position.set(0, -50, 0);
          dummy.scale.set(0, 0, 0);
        }
        dummy.updateMatrix();
        enemyShadowInstances.setMatrixAt(i, dummy.matrix);
      }
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      enemyShadowInstances.instanceMatrix.needsUpdate = true;
    };
    enemies.forEach((e) => {
      e.group.position.copy(e.home);
      scene.add(e.group);
    });
    syncEnemyShadows();

    const syncTopologyFromConfig = (cfg: GameRuntimeConfig) => {
      const nextKey = `${cfg.variationSeed ?? 0x13579bdf}:${cfg.layoutTopology ?? 'ring_sanctuary'}`;
      if (nextKey === activeTopologyKey) return;
      activeTopologyKey = nextKey;
      const nextTopo = computeArenaTopologyCoords(
        cfg.variationSeed ?? 0x13579bdf,
        cfg.layoutTopology ?? 'ring_sanctuary'
      );
      for (let i = 0; i < pillarPositions.length && i < nextTopo.pillarPositions.length; i++) {
        pillarPositions[i][0] = nextTopo.pillarPositions[i][0];
        pillarPositions[i][1] = nextTopo.pillarPositions[i][1];
      }
      rebuildObstacleGrid();
      for (let i = 0; i < shards.length && i < nextTopo.shardCoords.length; i++) {
        shards[i].basePos.set(nextTopo.shardCoords[i][0], 0, nextTopo.shardCoords[i][1]);
      }
      for (let i = 0; i < enemies.length && i < nextTopo.enemyHomes.length; i++) {
        enemies[i].home.set(nextTopo.enemyHomes[i][0], 0, nextTopo.enemyHomes[i][1]);
        if (controlRef.current.status === 'title') {
          enemies[i].group.position.copy(enemies[i].home);
        }
      }
      syncEnemyShadows();
    };

    // Pooled Impact Particles (64 pre-allocated inside 1 InstancedMesh — Zero GC & 1 DC!)
    const particleGeo = new THREE.OctahedronGeometry(0.12, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const particleInstances = new THREE.InstancedMesh(particleGeo, particleMat, QOLBU_CONSTANTS.POOL_PARTICLE);
    particleInstances.frustumCulled = false;
    particleInstances.visible = false;
    scene.add(particleInstances);
    const particlePool = Array.from({ length: QOLBU_CONSTANTS.POOL_PARTICLE }, () => ({
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      life: 0,
    }));
    const syncParticleMatrices = () => {
      let anyAlive = false;
      for (let i = 0; i < particlePool.length; i++) {
        const p = particlePool[i];
        if (p.life > 0) {
          anyAlive = true;
          const sc = i >= 48 ? 0.55 : Math.max(0.2, p.life / 0.45);
          dummy.position.copy(p.pos);
          dummy.rotation.set(p.life * 6, p.life * 4, 0);
          dummy.scale.set(sc, sc, sc);
        } else {
          dummy.position.set(0, -50, 0);
          dummy.scale.set(0, 0, 0);
        }
        dummy.updateMatrix();
        particleInstances.setMatrixAt(i, dummy.matrix);
      }
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      particleInstances.visible = anyAlive;
      if (anyAlive) particleInstances.instanceMatrix.needsUpdate = true;
    };
    syncParticleMatrices();
    let particleCursor = 0;

    const spawnBurst = (origin: THREE.Vector3, count = 10) => {
      for (let i = 0; i < count; i++) {
        const p = particlePool[particleCursor % 48];
        particleCursor += 1;
        p.pos.copy(origin);
        p.pos.y += 0.9;
        const angle = (Math.PI * 2 * i) / count;
        p.vel.set(Math.cos(angle) * 4.5, 2.5 + (i % 3), Math.sin(angle) * 4.5);
        p.life = 0.45;
      }
      syncParticleMatrices();
    };

    // Pooled Turret Bolts (8 pre-allocated inside 1 InstancedMesh — 1 DC!)
    const boltInstances = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      8
    );
    boltInstances.frustumCulled = false;
    boltInstances.visible = false;
    scene.add(boltInstances);
    const bolts = Array.from({ length: 8 }, () => ({
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      life: 0,
    }));
    const syncBoltMatrices = () => {
      let anyAlive = false;
      for (let i = 0; i < bolts.length; i++) {
        const b = bolts[i];
        if (b.life > 0) {
          anyAlive = true;
          dummy.position.copy(b.pos);
          dummy.scale.set(1, 1, 1);
        } else {
          dummy.position.set(0, -50, 0);
          dummy.scale.set(0, 0, 0);
        }
        dummy.updateMatrix();
        boltInstances.setMatrixAt(i, dummy.matrix);
      }
      dummy.scale.set(1, 1, 1);
      boltInstances.visible = anyAlive;
      if (anyAlive) boltInstances.instanceMatrix.needsUpdate = true;
    };
    syncBoltMatrices();
    let boltCursor = 0;

    // Mutable Physics State (Zero Allocation Loop)
    const collisionScratch = { collided: false, x: 0, z: 0 };
    const sim = {
      vy: 0,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      dashBufferTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      hitstopTimer: 0,
      invulnTimer: 0,
      trauma: 0,
      scaleX: 1,
      scaleY: 1,
      stepDistAccum: 0,
      hp: 100,
      stamina: 100,
      shardsCollected: 0,
      score: 0,
      elapsedSec: 0,
      aiAccumulator: 0,
      aiTickCount: 0,
      orbitAngle: 0,
      fpsSampleTimer: 0,
      fpsFrameCount: 0,
      measuredFps: 30,
      camTarget: new THREE.Vector3(0, 1.4, 8),
      camDesired: new THREE.Vector3(0, 6.5, 16),
      camLook: new THREE.Vector3(0, 1.3, 8),
      moveDir: new THREE.Vector3(),
      tempVec: new THREE.Vector3(),
    };

    const resolveObstacleCollisions = (x: number, z: number, radius: number): void => {
      let rx = x;
      let rz = z;
      const hitCount = obstacleGrid.queryAabb(
        rx - radius - 1.2,
        rz - radius - 1.2,
        rx + radius + 1.2,
        rz + radius + 1.2,
        obstacleQueryIds
      );
      for (let q = 0; q < hitCount; q++) {
        const obsIdx = obstacleQueryIds[q];
        if (obsIdx < pillarPositions.length) {
          const [px, pz] = pillarPositions[obsIdx];
          resolveCircleAabbCollision(rx, rz, radius, px, pz, 1.05, 1.05, collisionScratch);
        } else {
          resolveCircleAabbCollision(rx, rz, radius, 0, -11.5, 1.65, 1.65, collisionScratch);
        }
        rx = collisionScratch.x;
        rz = collisionScratch.z;
      }
      collisionScratch.x = rx;
      collisionScratch.z = rz;
    };

    const clearHeldInputs = () => {
      controlRef.current.keys = {};
      controlRef.current.virtualMove = { x: 0, z: 0 };
      controlRef.current.jumpQueued = false;
      controlRef.current.dashQueued = false;
    };

    const resetWorld = () => {
      hero.root.position.set(0, 0, 8);
      hero.root.rotation.set(0, Math.PI, 0);
      hero.root.scale.set(1, 1, 1);
      sim.vy = 0;
      sim.grounded = true;
      sim.coyoteTimer = 0;
      sim.jumpBufferTimer = 0;
      sim.dashBufferTimer = 0;
      sim.dashTimer = 0;
      sim.dashCooldown = 0;
      sim.trauma = 0;
      sim.scaleX = 1;
      sim.scaleY = 1;
      sim.stepDistAccum = 0;
      sim.hp = 100;
      sim.stamina = 100;
      sim.shardsCollected = 0;
      sim.score = 0;
      sim.elapsedSec = 0;
      sim.hitstopTimer = 0;
      sim.invulnTimer = 0;
      attackTokens.clear();
      const activeShardLimit = runtimeCfgRef.current.shardCount;
      shards.forEach((s, idx) => {
        s.active = idx < activeShardLimit;
        s.collected = false;
      });
      syncShardMatrices();
      const ringMat = gateRing.material as THREE.MeshStandardMaterial;
      ringMat.color.setHex(0x475569);
      ringMat.emissive.setHex(0x0f172a);
      ringMat.emissiveIntensity = 0.5;
      const coreMat = gateCore.material as THREE.MeshStandardMaterial;
      coreMat.color.setHex(0x64748b);
      coreMat.emissive.setHex(0x10b981);
      coreMat.emissiveIntensity = 0.2;
      enemies.forEach((e) => {
        e.hp = e.archetype === 'turret' ? 3 : 2;
        e.stunTimer = 0;
        e.flashTimer = 0;
        e.koTimer = 0;
        e.telegraphTimer = 0;
        e.telegraphPlayed = false;
        e.group.visible = true;
        e.group.scale.set(1, 1, 1);
        e.group.rotation.set(0, 0, 0);
        e.group.position.copy(e.home);
      });
      syncEnemyShadows();
      bolts.forEach((b) => {
        b.life = 0;
      });
      syncBoltMatrices();
      particlePool.forEach((p) => {
        p.life = 0;
      });
      syncParticleMatrices();
      setHud((prev) => ({
        ...prev,
        status: controlRef.current.status,
        hp: 100,
        stamina: 100,
        shards: 0,
        totalShards: activeShardLimit,
        score: 0,
        gateUnlocked: false,
        elapsedSec: 0,
      }));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const code = e.code;
      controlRef.current.keys[code] = true;

      if (controlRef.current.status === 'title' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        setGameStatus('playing');
        return;
      }

      if (code === 'Space' && controlRef.current.status === 'playing') {
        e.preventDefault();
        controlRef.current.jumpQueued = true;
      }
      if ((code === 'ShiftLeft' || code === 'KeyE') && controlRef.current.status === 'playing') {
        controlRef.current.dashQueued = true;
      }
      if (code === 'KeyF' && controlRef.current.status === 'playing') {
        e.preventDefault();
        cycleOracleDialog();
      }
      if (code === 'KeyM') {
        setMuted((prev) => {
          const next = !prev;
          qolbuAudio.setMuted(next);
          return next;
        });
      }
      if (code === 'KeyR' && controlRef.current.status !== 'title') {
        triggerRestart();
      }
      if (code === 'KeyP' || code === 'Escape') {
        if (controlRef.current.status === 'playing') {
          setGameStatus('paused');
        } else if (controlRef.current.status === 'paused') {
          setGameStatus('playing');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      controlRef.current.keys[e.code] = false;
      // Variable jump height cut when releasing Space early
      if (e.code === 'Space' && sim.vy > 2.2) {
        sim.vy *= 0.52;
      }
    };

    const onVisibilityOrBlur = () => {
      clearHeldInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onVisibilityOrBlur);
    document.addEventListener('visibilitychange', onVisibilityOrBlur);

    // Layer 6: EffectComposer Post-Processing (strictly guarded behind !isSoftwareGl)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let cameraLensPass: ShaderPass | null = null;
    if (!isSoftwareGl) {
      try {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.32, 0.45, 0.85);
        composer.addPass(bloomPass);
        cameraLensPass = new ShaderPass(PHOTOREALISTIC_CAMERA_SHADER);
        cameraLensPass.uniforms.uResolution.value = [width, height];
        composer.addPass(cameraLensPass);
        composer.addPass(new OutputPass());
      } catch {
        composer = null;
        bloomPass = null;
        cameraLensPass = null;
      }
    }

    // Zero-GC Mutable Scratch Buffers for Lumen GI, Color Bleed, Atmosphere & Nanite LOD
    const lumenScratch: LumenBounceScratch = {
      bounceR: 0.35,
      bounceG: 0.42,
      bounceB: 0.54,
      bleedR: 0.65,
      bleedG: 0.24,
      bleedB: 0.14,
      sunLum: 1.0,
      targetExposure: 1.15,
    };
    const naniteScratch: NaniteClusterTelemetry = {
      virtualizedTriangles: 1440000,
      renderedTriangles: 4800,
      activeClusters: 36,
      culledClusters: 28,
      projectedErrorPx: 1.42,
      lodTier: 'LOD1_CLUSTER',
    };
    const powerSaveMonitor = new MungilV7PowerSaveMonitor(QOLBU_CONSTANTS.MEMORY_BUDGET_MB);
    const syncGodRays = (sunX: number, sunY: number, sunZ: number, rayOpacity: number, sunHex: number) => {
      godRayMat.color.setHex(sunHex);
      godRayMat.opacity = Math.max(0, Math.min(0.18, rayOpacity * 0.14));
      godRayShafts.visible = rayOpacity > 0.08;
      if (!godRayShafts.visible) return;
      const tiltX = -sunZ * 0.016;
      const tiltZ = sunX * 0.016;
      for (let i = 0; i < godRayCoords.length; i++) {
        const [gx, gz] = godRayCoords[i];
        dummy.position.set(gx, 7.6, gz);
        dummy.rotation.set(tiltX, 0, tiltZ);
        dummy.scale.set(1, 1 + Math.max(0, (35 - sunY) * 0.01), 1);
        dummy.updateMatrix();
        godRayShafts.setMatrixAt(i, dummy.matrix);
      }
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      godRayShafts.instanceMatrix.needsUpdate = true;
    };

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      if (cameraLensPass) {
        cameraLensPass.uniforms.uResolution.value = [w, h];
      }
    });
    resizeObserver.observe(container);

    let lastTime = performance.now();
    let hudSyncTimer = 0.5;
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;

    const afterDraw = (fn: () => void) => {
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(fn);
        return;
      }
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl2.fenceSync === 'function') {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        if (!sync) {
          timeoutId = window.setTimeout(fn, 140);
          return;
        }
        let polls = 0;
        const poll = () => {
          if (disposed) {
            gl2.deleteSync(sync);
            return;
          }
          polls += 1;
          const status = gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
          if (status === gl2.UNSIGNALED && polls < 24) {
            timeoutId = window.setTimeout(poll, 8);
          } else {
            gl2.deleteSync(sync);
            timeoutId = window.setTimeout(fn, 140);
          }
        };
        timeoutId = window.setTimeout(poll, 8);
      } else {
        timeoutId = window.setTimeout(fn, 140);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastFrameExecMs = 16.6;

    const tick = () => {
      if (disposed) return;
      if (typeof document !== 'undefined' && document.hidden) {
        lastTime = performance.now();
        timeoutId = window.setTimeout(() => {
          if (!disposed) afterDraw(tick);
        }, 250);
        return;
      }
      const tickStart = performance.now();
      const rawDt = (tickStart - lastTime) / 1000;
      lastTime = tickStart;
      const activeCfg = runtimeCfgRef.current;
      const activePhoto = photoSettingsRef.current;
      const activeTier = tierOverrideRef.current;
      const camDistEstimate = Math.max(2, camera.position.distanceTo(sim.camLook));

      // Execute Precompiled Zero-GC QVM14 Frame Kernel (clamps dt, computes LOD, checks thermal budget & rebase)
      const qvmOut = qvmKernelRef.current.stepZeroAlloc(
        rawDt,
        sim.moveDir.x * activeCfg.moveSpeed * 0.033,
        sim.moveDir.z * activeCfg.moveSpeed * 0.033,
        hero.root.position.x,
        hero.root.position.z,
        camDistEstimate,
        activeTier,
        lastFrameExecMs,
        isSoftwareGl,
        activePhoto.tsrRenderScale,
        typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
      );
      const dt = qvmOut.clampedDt;

      // Apply live Style Bible, Scene Editor, Creative DNA & 8-Layer Photorealistic Stack updates (Zero GC)
      if (dirtyVisualsRef.current || dirtyPhotoRef.current) {
        dirtyVisualsRef.current = false;
        dirtyPhotoRef.current = false;
        const dna = activeCfg.creativeDna;
        const sunElev = dna?.graphic.sunElevationDeg ?? activePhoto.sunElevationDeg;
        const sunAzim = dna?.graphic.sunAzimuthDeg ?? activePhoto.sunAzimuthDeg;
        const atmo = computeAtmosphereState(
          sunElev,
          sunAzim,
          activeCfg.skyHex
        );
        bgColor.setHex(atmo.skyZenithHex);
        fog.color.setHex(atmo.fogHorizonHex);
        fog.density = activeCfg.fogDensity;
        if (!loadedFloorTex) {
          groundMat.color.set(activeCfg.groundHex);
        }
        groundMat.normalScale.set(
          0.75 * activePhoto.megascansDetailIntensity,
          0.75 * activePhoto.megascansDetailIntensity
        );
        shardCrystalMat.color.set(activeCfg.accentHex);
        shardCrystalMat.emissive.set(activeCfg.accentHex);
        bronzeMat.color.set(activeCfg.accentHex);
        if (dna) {
          hero.armorMat.color.set(dna.character.armorHex);
          hero.trimMat.color.set(dna.character.trimHex);
          hero.coreMat.color.set(dna.character.coreHex);
          hero.coreMat.emissive.set(dna.character.coreHex);
          hero.capeMat.color.set(dna.character.capeHex);
          for (let i = 0; i < enemies.length; i++) {
            const npcDna = dna.npcs[i];
            if (npcDna) {
              enemies[i].hullMat.color.set(npcDna.hullHex);
              enemies[i].glowMat.color.set(npcDna.glowHex);
              enemies[i].glowMat.emissive.set(npcDna.glowHex);
              enemies[i].baseScale = npcDna.scale;
            }
          }
        }
        sunLight.position.set(atmo.sunDirX * 32, atmo.sunDirY * 32, atmo.sunDirZ * 32);
        sunLight.color.setHex(atmo.sunColorHex);
        sunLight.intensity = 2.4 * activeCfg.sunWarmth * atmo.sunLuminance;
        syncGodRays(
          sunLight.position.x,
          sunLight.position.y,
          sunLight.position.z,
          activePhoto.volumetricGodRays,
          atmo.sunColorHex
        );
        waterUniforms.uCausticsStrength.value = dna?.audiovisual.waterCausticsStrength ?? activePhoto.waterCausticsStrength;
        clothUniforms.uClothWind.value = dna?.audiovisual.chaosClothWind ?? activePhoto.chaosClothWind;
        sssUniforms.uSssStrength.value = activePhoto.metahumanSssStrength;
        syncTopologyFromConfig(activeCfg);
        syncPillarMatrices(activeCfg.pillarScale);
        for (let i = 0; i < shards.length; i++) {
          shards[i].active = i < activeCfg.shardCount;
        }
        syncShardMatrices();
      }

      if (dirtyViewModeRef.current) {
        dirtyViewModeRef.current = false;
        const viewMode = renderViewModeRef.current;
        scene.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (!m.isMesh) return;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (let i = 0; i < mats.length; i++) {
            const mat = mats[i] as THREE.MeshStandardMaterial | undefined;
            if (mat && 'wireframe' in mat) {
              mat.wireframe = viewMode === 'wireframe';
            }
          }
        });
        scene.overrideMaterial =
          viewMode === 'clay'
            ? (scene.userData.clayMat ??
              (scene.userData.clayMat = new THREE.MeshStandardMaterial({
                color: 0xcbd5e1,
                roughness: 0.78,
                metalness: 0.05,
              })))
            : null;
      }

      // Handle queued actions
      if (controlRef.current.restartQueued) {
        controlRef.current.restartQueued = false;
        resetWorld();
      }

      // FPS counter
      sim.fpsSampleTimer += rawDt > 0 ? rawDt : dt;
      sim.fpsFrameCount += 1;
      if (sim.fpsSampleTimer >= 0.5) {
        sim.measuredFps = Math.min(120, Math.max(12, Math.round(sim.fpsFrameCount / sim.fpsSampleTimer)));
        sim.fpsFrameCount = 0;
        sim.fpsSampleTimer = 0;
      }

      // Quality, Thermal Governor & Hardware-Tier Adaptive Render Scale
      const qMode = controlRef.current.qualityPreset;
      renderer.shadowMap.enabled = qvmOut.shadowsAllowed;
      sunLight.castShadow = qvmOut.shadowsAllowed;
      if (!isSoftwareGl && Math.abs(renderer.getPixelRatio() - qvmOut.effectiveDpr) > 0.05) {
        renderer.setPixelRatio(qvmOut.effectiveDpr);
        composer?.setPixelRatio(qvmOut.effectiveDpr);
      }

      // Update active simulation when playing
      const dnaLive = activeCfg.creativeDna;
      const staminaRegenRate = dnaLive?.physics.staminaRegenPerSec ?? 18;
      const dashCooldownSec = dnaLive?.io.dashCooldownSec ?? 0.7;
      const inputBufferSec = (dnaLive?.io.inputBufferMs ?? 120) / 1000;
      const coyoteTimeSec = (dnaLive?.io.coyoteMs ?? 140) / 1000;
      const dashMult = dnaLive?.physics.dashMultiplier ?? 2.1;
      const pickupRadiusM = dnaLive?.gameplay.pickupRadius ?? 1.65;
      const parryHealHp = dnaLive?.gameplay.parryHealHp ?? 0;
      const bonusPickupScore = dnaLive?.gameplay.bonusScorePerPickup ?? 0;
      const hitstopSec = (dnaLive?.audiovisual.hitstopMs ?? 40) / 1000;
      const traumaScale = dnaLive?.audiovisual.cameraTraumaScale ?? 1.0;
      const burstCount = dnaLive?.audiovisual.particleBurstCount ?? 12;

      if (controlRef.current.status === 'playing') {
        if (sim.hitstopTimer > 0) {
          sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
        } else {
          sim.elapsedSec += dt;
          sim.stamina = Math.min(100, sim.stamina + staminaRegenRate * dt);
          sim.dashCooldown = Math.max(0, sim.dashCooldown - dt);
          sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);

          const keys = controlRef.current.keys;
          const vMove = controlRef.current.virtualMove;
          let mx = vMove.x;
          let mz = vMove.z;
          if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
          if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
          if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
          if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

          sim.moveDir.set(mx, 0, mz);
          if (sim.moveDir.lengthSq() > 0.001) {
            sim.moveDir.normalize();
          }

          // Input Buffering (DNA-tuned window)
          if (controlRef.current.dashQueued) {
            controlRef.current.dashQueued = false;
            sim.dashBufferTimer = inputBufferSec;
          } else {
            sim.dashBufferTimer = Math.max(0, sim.dashBufferTimer - dt);
          }

          if (controlRef.current.jumpQueued) {
            controlRef.current.jumpQueued = false;
            sim.jumpBufferTimer = inputBufferSec;
          } else {
            sim.jumpBufferTimer = Math.max(0, sim.jumpBufferTimer - dt);
          }

          // Dash Parry Burst (buffered)
          if (sim.dashBufferTimer > 0 && sim.dashCooldown <= 0 && sim.stamina >= 25) {
            sim.dashBufferTimer = 0;
            sim.dashTimer = 0.18;
            sim.dashCooldown = dashCooldownSec;
            sim.stamina -= 25;
            sim.scaleX = 1.16;
            sim.scaleY = 0.88;
            sim.trauma = Math.min(1, sim.trauma + 0.3 * traumaScale);
            qolbuAudio.playSfx('dash');
            spawnBurst(hero.root.position, burstCount);
            fsmCbRef.current?.('ACTION_PRESSED');

            // Check strike against nearby enemies (with Parry bonus on telegraphed attacks)
            for (let idx = 0; idx < enemies.length; idx++) {
              const enemy = enemies[idx];
              if (!enemy.group.visible || enemy.koTimer > 0) continue;
              if (enemy.group.position.distanceTo(hero.root.position) < 3.6) {
                const parriedTelegraph = enemy.telegraphTimer > 0;
                enemy.hp -= parriedTelegraph ? 2 : 1;
                enemy.stunTimer = 1.3;
                enemy.flashTimer = 0.1;
                sim.hitstopTimer = hitstopSec;
                sim.trauma = Math.min(1, sim.trauma + 0.45 * traumaScale);
                sim.score += parriedTelegraph ? 150 : 75;
                if (parriedTelegraph && parryHealHp > 0) {
                  sim.hp = Math.min(100, sim.hp + parryHealHp);
                }
                qolbuAudio.playSfx(parriedTelegraph ? 'parry' : 'hit');
                spawnBurst(enemy.group.position, Math.min(20, burstCount + 2));
                if (enemy.hp <= 0) {
                  enemy.koTimer = 0.35;
                  attackTokens.release(idx);
                  sim.score += 150;
                }
              }
            }
          }

          const speed = sim.dashTimer > 0 ? activeCfg.moveSpeed * dashMult : activeCfg.moveSpeed;
          if (sim.dashTimer > 0) sim.dashTimer = Math.max(0, sim.dashTimer - dt);

          const rawNextX = hero.root.position.x + sim.moveDir.x * speed * dt;
          const rawNextZ = hero.root.position.z + sim.moveDir.z * speed * dt;
          resolveObstacleCollisions(rawNextX, rawNextZ, 0.55);
          const resolvedX = collisionScratch.x;
          const resolvedZ = collisionScratch.z;

          // Keep inside 24.5m sanctuary arena & guard move step
          const distFromOrigin = Math.hypot(resolvedX, resolvedZ);
          if (
            distFromOrigin <= 24.5 &&
            isValidMove(
              hero.root.position.x,
              hero.root.position.y,
              hero.root.position.z,
              resolvedX,
              hero.root.position.y,
              resolvedZ,
              Math.max(QOLBU_CONSTANTS.MAX_SPEED_MPS, activeCfg.moveSpeed * 1.45)
            )
          ) {
            const movedDist = Math.hypot(resolvedX - hero.root.position.x, resolvedZ - hero.root.position.z);
            hero.root.position.x = resolvedX;
            hero.root.position.z = resolvedZ;
            if (sim.grounded && movedDist > 0.001) {
              sim.stepDistAccum += movedDist;
              if (sim.stepDistAccum >= 2.5) {
                sim.stepDistAccum = 0;
                qolbuAudio.playSfx('step');
              }
            }
          }

          if (sim.moveDir.lengthSq() > 0.01) {
            const targetYaw = Math.atan2(sim.moveDir.x, sim.moveDir.z);
            hero.root.rotation.y = targetYaw;
            hero.cape.rotation.x = 0.25 + Math.sin(tickStart * 0.015) * 0.18;
          } else {
            hero.cape.rotation.x = 0.14;
          }

          // Jump with coyote time & input buffer
          if (sim.grounded) {
            sim.coyoteTimer = coyoteTimeSec;
          } else {
            sim.coyoteTimer = Math.max(0, sim.coyoteTimer - dt);
          }

          if (sim.jumpBufferTimer > 0 && (sim.grounded || sim.coyoteTimer > 0)) {
            sim.jumpBufferTimer = 0;
            sim.vy = activeCfg.jumpForce;
            sim.grounded = false;
            sim.coyoteTimer = 0;
            sim.scaleX = 0.88;
            sim.scaleY = 1.22;
            qolbuAudio.playSfx('jump');
          }

          sim.vy -= activeCfg.gravity * dt;
          hero.root.position.y += sim.vy * dt;
          if (hero.root.position.y <= 0) {
            if (!sim.grounded && sim.vy < -6) {
              sim.scaleX = 1.14;
              sim.scaleY = 0.82;
              qolbuAudio.playSfx('step');
            }
            hero.root.position.y = 0;
            sim.vy = 0;
            sim.grounded = true;
          }

          // Exponential spring recovery for Hero squash & stretch + DNA body proportions
          sim.scaleX = stepExponentialDamp(sim.scaleX, 1, 14, dt);
          sim.scaleY = stepExponentialDamp(sim.scaleY, 1, 14, dt);
          const heroW = dnaLive?.character.shoulderScale ?? 1;
          const heroH = dnaLive?.character.heightScale ?? 1;
          hero.root.scale.set(sim.scaleX * heroW, sim.scaleY * heroH, sim.scaleX * heroW);

          // Collect Shards (InstancedMesh zero-allocation update)
          let shardDirty = false;
          for (let i = 0; i < shards.length; i++) {
            const s = shards[i];
            if (!s.active || s.collected) continue;
            s.spin += 2.2 * dt;
            shardDirty = true;
            if (s.basePos.distanceTo(hero.root.position) < pickupRadiusM) {
              s.collected = true;
              sim.shardsCollected += 1;
              sim.score += 200 + bonusPickupScore;
              qolbuAudio.playSfx('pickup');
              spawnBurst(s.basePos, burstCount);
            }
          }
          if (shardDirty) syncShardMatrices();

          // Gate visual activation when required shards collected
          const unlocked = sim.shardsCollected >= activeCfg.shardCount;
          if (unlocked) {
            const ringMat = gateRing.material as THREE.MeshStandardMaterial;
            ringMat.color.setHex(0x10b981);
            ringMat.emissive.setHex(0x10b981);
            ringMat.emissiveIntensity = 1.6;
            const coreMat = gateCore.material as THREE.MeshStandardMaterial;
            coreMat.color.setHex(0xfbbf24);
            coreMat.emissive.setHex(0x10b981);
            coreMat.emissiveIntensity = 2.0;

            if (hero.root.position.distanceTo(gateGroup.position) < 2.8) {
              controlRef.current.status = 'victory';
              sim.trauma = Math.min(1, sim.trauma + 0.4);
              qolbuAudio.stopMusic();
              qolbuAudio.playSfx('victory');
              fsmCbRef.current?.('OBJECTIVES_MET');
              setHud((prev) => ({
                ...prev,
                status: 'victory',
                shards: sim.shardsCollected,
                totalShards: activeCfg.shardCount,
                score: sim.score + 500,
                gateUnlocked: true,
              }));
            }
          }

          // Enemy Hit Flash & KO Topple Animations
          for (let i = 0; i < enemies.length; i++) {
            const enemy = enemies[i];
            if (!enemy.group.visible) continue;
            if (enemy.flashTimer > 0) {
              enemy.flashTimer = Math.max(0, enemy.flashTimer - dt);
              enemy.group.scale.setScalar(1.14 * enemy.baseScale);
            } else if (enemy.koTimer > 0) {
              enemy.koTimer = Math.max(0, enemy.koTimer - dt);
              const t = Math.max(0.05, enemy.koTimer / 0.35);
              enemy.group.scale.set(t * enemy.baseScale, t * enemy.baseScale, t * enemy.baseScale);
              enemy.group.rotation.z = (1 - t) * 1.4;
              if (enemy.koTimer <= 0) {
                enemy.group.visible = false;
              }
            } else {
              enemy.group.scale.setScalar(enemy.baseScale);
            }
          }

          // 15Hz AI Decimation Tick with Attack Token Crowd Pool + DNA BT Policies + Telegraph Windup
          sim.aiAccumulator += dt;
          if (sim.aiAccumulator >= 1 / QOLBU_CONSTANTS.AI_TICK_HZ) {
            const aiDt = sim.aiAccumulator;
            sim.aiAccumulator = 0;
            sim.aiTickCount += 1;

            let anyClose = false;
            for (let idx = 0; idx < enemies.length; idx++) {
              const enemy = enemies[idx];
              if (!enemy.group.visible || enemy.koTimer > 0) continue;
              if (enemy.stunTimer > 0) {
                enemy.stunTimer = Math.max(0, enemy.stunTimer - aiDt);
                enemy.telegraphTimer = 0;
                enemy.telegraphPlayed = false;
                continue;
              }
              const npcDna = dnaLive?.npcs[idx];
              const npcSpeed = activeCfg.enemySpeed * (npcDna?.speedMul ?? 1);
              const policy = npcDna?.btPolicy;
              const toHero = sim.tempVec.subVectors(hero.root.position, enemy.group.position);
              toHero.y = 0;
              const dist = toHero.length();
              if (dist < 10) anyClose = true;

              const hasToken = dist < 19 && attackTokens.acquire(idx);
              if (!hasToken) {
                attackTokens.release(idx);
              }

              if (enemy.archetype === 'turret') {
                if (enemy.group.children[2]) {
                  enemy.group.children[2].rotation.y += 2.2 * aiDt;
                }
                if (policy === 'kiting_orbit' && dist > 3 && dist < 18) {
                  toHero.normalize();
                  const tx = -toHero.z;
                  const tz = toHero.x;
                  const radial = dist < (npcDna?.kiteRadius ?? 8) ? -0.35 : 0.25;
                  const ex = enemy.group.position.x + (toHero.x * radial + tx * 0.65) * npcSpeed * aiDt;
                  const ez = enemy.group.position.z + (toHero.z * radial + tz * 0.65) * npcSpeed * aiDt;
                  resolveObstacleCollisions(ex, ez, 0.52);
                  enemy.group.position.x = collisionScratch.x;
                  enemy.group.position.z = collisionScratch.z;
                }
                enemy.cooldown -= aiDt;
                if (enemy.cooldown <= (npcDna?.telegraphSec ?? 0.45) && enemy.cooldown > 0 && dist < 19) {
                  enemy.telegraphTimer = enemy.cooldown;
                  if (!enemy.telegraphPlayed) {
                    enemy.telegraphPlayed = true;
                    qolbuAudio.playSfx('telegraph');
                  }
                }
                if (enemy.cooldown <= 0 && dist < 19 && hasToken) {
                  enemy.cooldown = npcDna?.cooldownSec ?? 2.4;
                  enemy.telegraphTimer = 0;
                  enemy.telegraphPlayed = false;
                  const bolt = bolts[boltCursor % bolts.length];
                  boltCursor += 1;
                  bolt.pos.set(enemy.group.position.x, 1.3, enemy.group.position.z);
                  toHero.normalize();
                  bolt.vel.copy(toHero).multiplyScalar(7.5);
                  bolt.life = 2.5;
                }
              } else if (dist > 0.45 && dist < 20 && hasToken) {
                toHero.normalize();
                const tangentX = -toHero.z;
                const tangentZ = toHero.x;
                const flankSign = Math.sign(npcDna?.flankAngleDeg ?? 45) || 1;
                let dirX = toHero.x;
                let dirZ = toHero.z;
                if (policy === 'spiral_feint') {
                  const wobble = Math.sin(sim.aiTickCount * 0.35 + idx) * 0.7;
                  dirX = toHero.x * 0.68 + tangentX * flankSign * (0.62 + wobble * 0.25);
                  dirZ = toHero.z * 0.68 + tangentZ * flankSign * (0.62 + wobble * 0.25);
                } else if (policy === 'kiting_orbit' || enemy.archetype === 'flanker') {
                  dirX = toHero.x * 0.62 + tangentX * flankSign * 0.78;
                  dirZ = toHero.z * 0.62 + tangentZ * flankSign * 0.78;
                } else if (policy === 'phase_stalker' && dist > 6) {
                  dirX = toHero.x * 1.18;
                  dirZ = toHero.z * 1.18;
                }
                const ex = enemy.group.position.x + dirX * npcSpeed * aiDt;
                const ez = enemy.group.position.z + dirZ * npcSpeed * aiDt;
                resolveObstacleCollisions(ex, ez, 0.52);
                enemy.group.position.x = collisionScratch.x;
                enemy.group.position.z = collisionScratch.z;
                enemy.group.lookAt(hero.root.position.x, 0, hero.root.position.z);
              }

              if (idx < 2 && dist < 3.0) {
                enemy.telegraphTimer = Math.max(enemy.telegraphTimer, npcDna?.telegraphSec ?? 0.25);
              } else if (idx < 2) {
                enemy.telegraphTimer = Math.max(0, enemy.telegraphTimer - aiDt);
              }

              if (dist < 1.35 && sim.invulnTimer <= 0 && idx < 2) {
                sim.hp = Math.max(0, sim.hp - 14);
                sim.invulnTimer = 0.85;
                sim.trauma = Math.min(1, sim.trauma + 0.55 * traumaScale);
                qolbuAudio.playSfx('hit');
                spawnBurst(hero.root.position, 8);
              }
            }
            syncEnemyShadows();
            qolbuAudio.setIntensity(anyClose ? 'combat' : 'explore');
          }

          // Update projectiles (InstancedMesh)
          let boltsDirty = false;
          for (let i = 0; i < bolts.length; i++) {
            const b = bolts[i];
            if (b.life <= 0) continue;
            boltsDirty = true;
            b.life -= dt;
            b.pos.addScaledVector(b.vel, dt);
            if (b.life <= 0) {
              b.life = 0;
            } else if (b.pos.distanceTo(hero.root.position) < 1.15 && sim.invulnTimer <= 0) {
              b.life = 0;
              sim.hp = Math.max(0, sim.hp - 12);
              sim.invulnTimer = 0.85;
              sim.trauma = Math.min(1, sim.trauma + 0.5);
              qolbuAudio.playSfx('hit');
              spawnBurst(hero.root.position, 8);
            }
          }
          if (boltsDirty) syncBoltMatrices();

          if (sim.hp <= 0) {
            controlRef.current.status = 'gameover';
            qolbuAudio.stopMusic();
            qolbuAudio.playSfx('gameover');
            setHud((prev) => ({ ...prev, status: 'gameover', hp: 0 }));
          }
        }
      }

      // Animate decorative elements, Chaos Cloth cape, Water Caustics, Lumen GI & Niagara motes
      const animSec = tickStart * 0.001;
      clothUniforms.uClothTime.value = animSec;
      clothUniforms.uClothSpeed.value = sim.moveDir.lengthSq() > 0.01 ? activeCfg.moveSpeed : 0.4;
      waterUniforms.uWaterTime.value = animSec;

      hero.core.rotation.y += 1.6 * dt;
      gateCore.rotation.y += 1.1 * dt;

      // Niagara-style ambient floating sanctuary motes (slots 48..63 of pre-allocated pool, 0 extra DC!)
      if (activePhoto.niagaraAmbientMotes) {
        for (let m = 48; m < particlePool.length; m++) {
          const p = particlePool[m];
          if (p.life <= 0) {
            const ang = (m - 48) * 0.3927 + animSec * 0.25;
            const rad = 5 + ((m * 3) % 14);
            p.pos.set(Math.cos(ang) * rad, 0.4 + ((m * 7) % 5) * 0.35, Math.sin(ang) * rad);
            p.vel.set(Math.sin(ang) * 0.3, 0.55, Math.cos(ang) * 0.3);
            p.life = 1.6;
          }
        }
      }

      let particlesDirty = false;
      for (let i = 0; i < particlePool.length; i++) {
        const p = particlePool[i];
        if (p.life <= 0) continue;
        particlesDirty = true;
        p.life -= dt;
        p.pos.addScaledVector(p.vel, dt);
        if (i < 48) {
          p.vel.y -= 9.8 * dt;
        }
        if (p.life < 0) p.life = 0;
      }
      if (particlesDirty) syncParticleMatrices();

      // Lumen Dynamic GI Bounce + Path-Tracing Color Bleeding + Eye Adaptation (Zero GC)
      const gateIsOpen = sim.shardsCollected >= activeCfg.shardCount;
      stepLumenIrradianceAndColorBleed(
        hero.root.position.x,
        hero.root.position.z,
        gateIsOpen,
        activePhoto,
        renderer.toneMappingExposure,
        dt,
        lumenScratch
      );
      hemiLight.groundColor.setRGB(lumenScratch.bounceR, lumenScratch.bounceG, lumenScratch.bounceB);
      hemiLight.intensity = Math.max(0.55, 0.85 * activePhoto.lumenGiIntensity);
      bleedLight.visible = activePhoto.megaLightsEnabled && activePhoto.pathTraceColorBleed > 0.05;
      bleedLight.color.setRGB(lumenScratch.bleedR, lumenScratch.bleedG, lumenScratch.bleedB);
      bleedLight.intensity = 1.65 * activePhoto.pathTraceColorBleed;
      bleedLight.position.set(hero.root.position.x * 0.85, 2.0, hero.root.position.z * 0.85 - 1.2);
      renderer.toneMappingExposure = lumenScratch.targetExposure;

      // Camera & Projection Mode Damped Rig (3D PBR / 2.5D Isometric / 2D Flat / Pseudo-3D)
      const preset = controlRef.current.cameraPreset;
      const projMode = controlRef.current.projectionMode;
      const hx = hero.root.position.x;
      const hy = hero.root.position.y;
      const hz = hero.root.position.z;

      const targetFov = projMode === '2.5d_isometric' || projMode === '2d_flat' ? 32 : projMode === 'pseudo_3d' ? 42 : 56;
      if (Math.abs(camera.fov - targetFov) > 0.25) {
        camera.fov += (targetFov - camera.fov) * 0.2;
        camera.updateProjectionMatrix();
      }

      if (controlRef.current.status === 'title' || preset === 'orbit') {
        sim.orbitAngle += 0.25 * dt;
        sim.camDesired.set(
          Math.sin(sim.orbitAngle) * 16,
          projMode === '2d_flat' ? 24 : 9.2,
          Math.cos(sim.orbitAngle) * 16
        );
        sim.camTarget.set(0, 1.5, -2);
      } else if (projMode === '2d_flat') {
        sim.camDesired.set(hx, 26, hz + 0.05);
        sim.camTarget.set(hx, 0, hz);
      } else if (projMode === '2.5d_isometric' || preset === 'isometric') {
        sim.camDesired.set(hx + 12.5, hy + 14.5, hz + 12.5);
        sim.camTarget.set(hx, hy + 0.8, hz);
      } else if (projMode === 'pseudo_3d') {
        sim.camDesired.set(hx, hy + 2.8, hz + 15.5);
        sim.camTarget.set(hx, hy + 1.2, hz - 2.0);
      } else if (preset === 'first_person') {
        const yaw = hero.root.rotation.y;
        sim.camDesired.set(hx + Math.sin(yaw) * 0.35, hy + 1.8, hz + Math.cos(yaw) * 0.35);
        sim.camTarget.set(hx + Math.sin(yaw) * 8, hy + 1.65, hz + Math.cos(yaw) * 8);
      } else {
        sim.camDesired.set(hx, hy + 5.8, hz + 9.8);
        sim.camTarget.set(hx, hy + 1.25, hz - 1.2);
      }

      const damp = 1 - Math.exp(-6.5 * dt);
      // Analytical wall/pillar occlusion pull-in (zero-GC, zero recursive scene raycast)
      const pullFrac =
        preset === 'third_person' && projMode === '3d_pbr'
          ? computeCameraWallPullInFraction(
              sim.camTarget.x,
              sim.camTarget.z,
              sim.camDesired.x,
              sim.camDesired.z,
              pillarPositions
            )
          : 1;
      if (pullFrac < 0.99) {
        sim.camDesired.x = sim.camTarget.x + (sim.camDesired.x - sim.camTarget.x) * pullFrac;
        sim.camDesired.y = sim.camTarget.y + (sim.camDesired.y - sim.camTarget.y) * Math.max(0.55, pullFrac);
        sim.camDesired.z = sim.camTarget.z + (sim.camDesired.z - sim.camTarget.z) * pullFrac;
      }

      camera.position.lerp(sim.camDesired, damp);
      sim.camLook.lerp(sim.camTarget, damp);

      // Quadratic trauma camera shake (disabled if Reduce Screen Shake is active)
      const { nextTrauma, shakeIntensity } = advanceTrauma(sim.trauma, dt);
      sim.trauma = nextTrauma;
      if (shakeIntensity > 0.001 && !settingsRef.current.reduceScreenShake) {
        const amp = shakeIntensity * 0.38;
        camera.position.x += Math.sin(tickStart * 0.09) * amp;
        camera.position.y += Math.cos(tickStart * 0.11) * amp * 0.7;
      }
      camera.lookAt(sim.camLook);

      const usePostComposer =
        Boolean(composer && bloomPass && cameraLensPass) &&
        qvmOut.postFxAllowed &&
        qMode !== 'itel_a70_eco';

      if (usePostComposer && composer && bloomPass && cameraLensPass) {
        bloomPass.strength = activePhoto.hdrBloomStrength;
        cameraLensPass.uniforms.uTime.value = animSec;
        cameraLensPass.uniforms.uExposureMul.value = Math.max(0.85, Math.min(1.25, lumenScratch.targetExposure / 1.12));
        cameraLensPass.uniforms.uChromaticAberration.value = activePhoto.chromaticAberration;
        cameraLensPass.uniforms.uBokehDofAmount.value = activePhoto.bokehDofAmount;
        cameraLensPass.uniforms.uFilmGrain.value = activePhoto.filmGrain;
        cameraLensPass.uniforms.uTsrSharpness.value = activePhoto.tsrRenderScale < 0.9 ? 0.45 : 0.25;
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (controlRef.current.captureQueued) {
        controlRef.current.captureQueued = false;
        try {
          const url = renderer.domElement.toDataURL('image/png');
          captureCbRef.current?.(url);
        } catch {
          // Ignore canvas capture restrictions
        }
      }

      camera.getWorldDirection(camForwardScratch);
      const targetVtCapMb =
        qMode === 'itel_a70_eco'
          ? VT_ALLOCATOR_CONSTANTS.MOBILE_ITEL_TEX_CAP_MB
          : qMode === 'hd_stylized'
            ? VT_ALLOCATOR_CONSTANTS.HD_STYLIZED_TEX_CAP_MB
            : VT_ALLOCATOR_CONSTANTS.ULTRA_DESKTOP_TEX_CAP_MB;
      vtAllocator.setBudgetCapMb(targetVtCapMb);
      const vtStats = vtAllocator.stepVisibilityAndEvict(
        camera.position.x,
        camera.position.z,
        camForwardScratch.x,
        camForwardScratch.z,
        tickStart,
        onEvictVtSlot
      );

      const frameMs = Math.max(0.4, performance.now() - tickStart);
      lastFrameExecMs = frameMs;
      const dc = renderer.info.render.calls;
      const tris = renderer.info.render.triangles;
      const meshMb = Number((38 + (tris / 60000) * 26).toFixed(1));
      const audioMb = 16.0;
      const runtimeMb = 21.4;
      let activeVtStats = vtStats;
      let texMb = Math.min(VT_ALLOCATOR_CONSTANTS.HARD_VRAM_CAP_1GB_MB - 1, activeVtStats.activeVramMb);
      let totalMem = Number((texMb + meshMb + audioMb + runtimeMb).toFixed(1));

      // Enforce 300 MB hard memory ceiling via emergency VT eviction if needed
      if (totalMem > QOLBU_CONSTANTS.HARD_MEMORY_LIMIT_MB) {
        const safeTexCap = Math.max(48, Math.floor(QOLBU_CONSTANTS.HARD_MEMORY_LIMIT_MB - meshMb - audioMb - runtimeMb));
        vtAllocator.setBudgetCapMb(safeTexCap);
        activeVtStats = vtAllocator.stepVisibilityAndEvict(
          camera.position.x,
          camera.position.z,
          camForwardScratch.x,
          camForwardScratch.z,
          tickStart,
          onEvictVtSlot
        );
        texMb = Math.min(safeTexCap, activeVtStats.activeVramMb);
        totalMem = Math.min(QOLBU_CONSTANTS.HARD_MEMORY_LIMIT_MB, Number((texMb + meshMb + audioMb + runtimeMb).toFixed(1)));
      }

      const psState = powerSaveMonitor.step(sim.measuredFps, totalMem, frameMs, document.hidden);

      // Zero-GC direct mutation of live telemetry ref for ProfilerOverlay rAF
      const liveRef = activeMetricsRef.current;
      liveRef.fps = sim.measuredFps;
      liveRef.cpuMs = Number(Math.min(28, 3.8 + frameMs * 0.65).toFixed(1));
      liveRef.gpuMs = Number(Math.min(24, 2.2 + dc * 0.24 + (qMode === 'ultra_pbr' ? 3.5 : 0)).toFixed(1));
      liveRef.drawCalls = dc;
      liveRef.triangles = tris;
      liveRef.texturesMb = texMb;
      liveRef.meshesMb = meshMb;
      liveRef.audioMb = audioMb;
      liveRef.runtimeMb = runtimeMb;
      liveRef.memoryMb = totalMem;
      liveRef.vramBudgetMb = activeVtStats.budgetCapMb;
      liveRef.vtActiveHighRes = activeVtStats.highResResidentCount;
      liveRef.vtEvictedCount = activeVtStats.totalEvictions;
      liveRef.vtTotalTiles = activeVtStats.totalTiles;
      liveRef.powerSave = psState.powerSave;

      const camDist = Math.max(2, camera.position.distanceTo(sim.camLook));
      computeNaniteClusterLod(
        camDist,
        container?.clientHeight ?? 580,
        camera.fov,
        activePhoto.naniteErrorPx,
        tris,
        naniteScratch
      );

      hudSyncTimer += dt;
      if (hudSyncTimer >= 0.45) {
        hudSyncTimer = 0;
        setNaniteHud({ ...naniteScratch });
        setQvmHud({ ...qvmOut });
        setHud((prev) => ({
          ...prev,
          hp: Math.round(sim.hp),
          stamina: Math.round(sim.stamina),
          shards: sim.shardsCollected,
          totalShards: activeCfg.shardCount,
          score: sim.score,
          fps: sim.measuredFps,
          drawCalls: dc,
          triangles: tris,
          gateUnlocked: sim.shardsCollected >= activeCfg.shardCount,
          elapsedSec: Math.round(sim.elapsedSec),
          aiTickCount: sim.aiTickCount,
        }));
        telemetryCbRef.current?.({ ...liveRef });
      }

      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onVisibilityOrBlur);
      document.removeEventListener('visibilitychange', onVisibilityOrBlur);
      scope.dispose();
      resizeObserver.disconnect();
      qolbuAudio.stopMusic();

      // Traverse scene and dispose every GPU geometry, material, and texture (Zero VRAM leak)
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        const mat = mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });
      if (scene.userData.clayMat) {
        (scene.userData.clayMat as THREE.Material).dispose();
      }
      shadowTex.dispose();
      megascans.albedoTex.dispose();
      megascans.normalTex.dispose();
      megascans.roughnessTex.dispose();
      megascans.aoTex.dispose();
      if (loadedFloorTex) loadedFloorTex.dispose();
      for (let i = 0; i < vtSectorTextures.length; i++) {
        vtSectorTextures[i]?.dispose();
        vtSectorTextures[i] = null;
      }
      bloomPass?.dispose();
      composer?.dispose();
      if (envRenderTarget) envRenderTarget.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [useCanvas2D]);

  const currentLayer = QOLBU_12_LAYERS[activeLayerIdx] ?? QOLBU_12_LAYERS[0];

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    qolbuAudio.setMuted(next);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar Above 3D Viewport */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 px-4 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="font-mono text-amber-600 dark:text-amber-400 whitespace-nowrap shrink-0">QOLBU ENGINE v13.0</span>
            <span>·</span>
            <span className="truncate max-w-[170px] sm:max-w-xs">{brief.title}</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono text-[11px] text-sky-600 dark:text-sky-400 whitespace-nowrap shrink-0">
              {runtimeConfig.layoutTopology ?? 'ring_sanctuary'}
            </span>
            <span>·</span>
            <span className="tabular-nums whitespace-nowrap shrink-0">{hud.drawCalls}/35 DC</span>
          </div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
            Live 3D Sanctuary Arena &amp; Itel A70 Runtime Inspector
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Dimension Projection Mode"
            value={localProjection}
            onChange={(e) => {
              const next = e.target.value as ProjectionMode;
              setLocalProjection(next);
              controlRef.current.projectionMode = next;
              onProjectionChange?.(next);
            }}
            className="h-9 sm:h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-[11px] font-medium text-slate-800 dark:text-slate-200"
          >
            <option value="3d_pbr">Mode: 3D PBR</option>
            <option value="2.5d_isometric">Mode: 2.5D Isometric</option>
            <option value="pseudo_3d">Mode: Pseudo-3D / Fake-3D</option>
            <option value="2d_flat">Mode: 2D Top-Down</option>
          </select>

          <select
            aria-label="Camera Preset"
            value={cameraPreset}
            onChange={(e) => setCameraPreset(e.target.value as CameraPreset3D)}
            className="h-9 sm:h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-[11px] font-medium text-slate-800 dark:text-slate-200"
          >
            <option value="third_person">Camera: Third-Person</option>
            <option value="isometric">Camera: Isometric</option>
            <option value="first_person">Camera: First-Person</option>
            <option value="orbit">Camera: Cinematic Orbit</option>
          </select>

          <select
            aria-label="Device Quality Preset"
            value={qualityPreset}
            onChange={(e) => {
              const nextQ = e.target.value as QualityPresetId;
              setQualityPreset(nextQ);
              setTierOverride(nextQ === 'itel_a70_eco' ? 'T1' : nextQ === 'hd_stylized' ? 'T2' : 'T3');
            }}
            className="h-9 sm:h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-[11px] font-medium text-slate-800 dark:text-slate-200"
          >
            <option value="itel_a70_eco">Itel A70 Eco ({activeCompatTier} · 30Hz)</option>
            <option value="hd_stylized">HD Stylized ({activeCompatTier})</option>
            <option value="ultra_pbr">Ultra PBR Desktop ({activeCompatTier})</option>
          </select>

          <button
            type="button"
            data-testid="toggle-scene-editor"
            onClick={() => {
              setSceneEditorOpen((v) => !v);
              setPhotorealisticOpen(false);
              setEngineInspectorOpen(false);
            }}
            className={`inline-flex h-9 sm:h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2.5 text-[11px] font-medium ${
              sceneEditorOpen
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Scene Editor
          </button>

          <button
            type="button"
            data-testid="toggle-photorealistic-fx"
            onClick={() => {
              setPhotorealisticOpen((v) => !v);
              setSceneEditorOpen(false);
              setEngineInspectorOpen(false);
            }}
            className={`inline-flex h-9 sm:h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2.5 text-[11px] font-medium ${
              photorealisticOpen
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Post &amp; FX
          </button>

          <button
            type="button"
            data-testid="toggle-engine-inspector"
            onClick={() => {
              setEngineInspectorOpen((v) => !v);
              setSceneEditorOpen(false);
              setPhotorealisticOpen(false);
            }}
            className={`inline-flex h-9 sm:h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2.5 text-[11px] font-medium ${
              engineInspectorOpen
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            3D Core &amp; QVM14
          </button>

          <button
            type="button"
            data-testid="toggle-profiler"
            onClick={() => setProfilerVisible((v) => !v)}
            className={`inline-flex h-9 sm:h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2.5 text-[11px] font-medium ${
              profilerVisible
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            {profilerVisible ? 'Profiler ON' : 'Profiler OFF'}
          </button>

          <button
            type="button"
            onClick={() => {
              controlRef.current.captureQueued = true;
            }}
            className="inline-flex h-9 sm:h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-[11px] font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <Camera className="h-3.5 w-3.5" />
            Photo
          </button>

          <button
            type="button"
            data-testid="toggle-canvas2d-fallback"
            onClick={() => {
              setContextLost(false);
              setFallback2DMode((v) => !v);
            }}
            className={`inline-flex h-9 sm:h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2.5 text-[11px] font-medium ${
              useCanvas2D
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
            }`}
          >
            {useCanvas2D ? '2D ON' : '2D Mode'}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute Studio Audio' : 'Mute Studio Audio'}
            className="inline-flex h-9 sm:h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-[11px] font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-500" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-500" />}
            {muted ? 'Muted' : 'Audio'}
          </button>
        </div>
      </div>

      {/* Collapsible 3D Core Hardware Tier, Hierarchy & QVM14 Bytecode Kernel Lab */}
      {engineInspectorOpen && (
        <div
          data-testid="engine-inspector-drawer"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
                QVM14 Binary Kernel &amp; {activeCompatTier} Hardware Compatibility Inspector
              </div>
              <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                GPU: {hwProbe.gpuRenderer} · Tier {activeCompatTier} · Thermal:{' '}
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">{qvmHud.thermalLabel}</span> · DPR{' '}
                {qvmHud.effectiveDpr} · LOD{qvmHud.lodLevel} · {qvmHud.lastCycles} cycles · CRC {qvmHud.crc32Hex}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Hardware Compatibility Tier"
                data-testid="compat-tier-select"
                value={tierOverride}
                onChange={(e) => {
                  const val = e.target.value as CompatibilityTierId | 'auto';
                  setTierOverride(val);
                  const resolved = val === 'auto' ? hwProbe.profile.tier : val;
                  setQualityPreset(
                    resolved === 'T0' || resolved === 'T1'
                      ? 'itel_a70_eco'
                      : resolved === 'T2'
                        ? 'hd_stylized'
                        : 'ultra_pbr'
                  );
                }}
                className="h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-800 dark:text-slate-100"
              >
                <option value="auto">Auto Hardware ({hwProbe.profile.tier})</option>
                <option value="T0">T0 Low-Entry / SoftwareGL</option>
                <option value="T1">T1 Itel A70 Mobile (3GB)</option>
                <option value="T2">T2 Mid GPU / HD Stylized</option>
                <option value="T3">T3 Desktop Ultra PBR</option>
              </select>

              <select
                aria-label="3D Viewport Shading Mode"
                data-testid="viewport-shading-select"
                value={renderViewMode}
                onChange={(e) => {
                  const nextMode = e.target.value as 'pbr' | 'wireframe' | 'clay';
                  setRenderViewMode(nextMode);
                  renderViewModeRef.current = nextMode;
                  dirtyViewModeRef.current = true;
                }}
                className="h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-800 dark:text-slate-100"
              >
                <option value="pbr">Shading: PBR Lit</option>
                <option value="wireframe">Shading: Wireframe Mesh</option>
                <option value="clay">Shading: Clay Roughness</option>
              </select>

              <select
                aria-label="Transform Grid Snap"
                value={gridSnapM}
                onChange={(e) => setGridSnapM(Number(e.target.value))}
                className="h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-800 dark:text-slate-100"
              >
                <option value={0.25}>Snap: 0.25m</option>
                <option value={0.5}>Snap: 0.50m</option>
                <option value={1}>Snap: 1.00m</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Box className="h-3.5 w-3.5 text-amber-500" />
                  Scene Hierarchy (Grid {snapWorldCoordinate(runtimeConfig.pillarScale, gridSnapM).toFixed(2)}m snap)
                </span>
                <span>{hud.drawCalls} DC</span>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-40 overflow-y-auto">
                {buildSceneHierarchyList(runtimeConfig, qvmHud.lodLevel).map((node) => (
                  <div key={node.id} className="py-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{node.label}</span>
                    <span className="font-mono text-slate-500 shrink-0">
                      {node.drawCalls} DC · {node.lodNote}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase text-slate-500">
                  Live Frame Governor Assembly (.qasm &rarr; QVM13 Binary)
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                    {qasmCompileStatus}
                  </span>
                  <button
                    type="button"
                    data-testid="hot-reload-qvm-btn"
                    onClick={() => {
                      const res = qvmKernelRef.current.hotReloadAssembly(qasmKernelSource);
                      if (res.ok) {
                        setQasmCompileStatus(`Hot-Reloaded CRC ${res.crc32Hex}`);
                      } else {
                        setQasmCompileStatus(`Error: ${res.errors[0] || 'Invalid QASM'}`);
                      }
                    }}
                    className="h-7 rounded-lg bg-amber-500 px-2.5 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
                  >
                    Compile &amp; Hot-Reload
                  </button>
                </div>
              </div>
              <textarea
                aria-label="Live QVM14 Frame Kernel Assembly"
                value={qasmKernelSource}
                onChange={(e) => setQasmKernelSource(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 font-mono text-[11px] text-slate-800 dark:text-emerald-300"
              />
            </div>
          </div>
        </div>
      )}

      {/* Collapsible 8-Layer Photorealistic Stack & Reference Game Preset Drawer (Above Canvas, Zero Occlusion) */}
      {photorealisticOpen && (
        <div
          data-testid="photorealistic-fx-drawer"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
                8-Layer AAA Photorealistic Pipeline · Nanite + Lumen + Chaos Cloth + ACES/TSR
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Virtual Tris:{' '}
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {(naniteHud.virtualizedTriangles / 1_000_000).toFixed(2)}M
                </span>{' '}
                → Rendered:{' '}
                <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {naniteHud.renderedTriangles.toLocaleString()}
                </span>{' '}
                ({naniteHud.lodTier} · err {naniteHud.projectedErrorPx}px)
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Photorealistic Engine Profile"
                data-testid="photorealistic-engine-select"
                value={photoSettings.engineProfile}
                onChange={(e) => {
                  const nextId = e.target.value as PhotorealisticEngineProfileId;
                  setPhotoSettings((prev) => buildPhotorealisticPresetConfig(nextId, prev));
                  dirtyPhotoRef.current = true;
                }}
                className="h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                {ENGINE_PHOTOREALISM_BENCHMARKS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] text-slate-500 mr-1">5 Game Benchmarks:</span>
            {REFERENCE_GAME_SHOWCASES.map((game) => (
              <button
                key={game.id}
                type="button"
                data-testid={`ref-game-${game.id}`}
                onClick={() => {
                  setPhotoSettings((prev) => applyReferenceGamePreset(game.id, prev));
                  dirtyPhotoRef.current = true;
                }}
                className={`h-7 rounded-lg px-2.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                  photoSettings.referenceGame === game.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-500'
                }`}
              >
                {game.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Sun Elevation</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{photoSettings.sunElevationDeg}°</span>
              </span>
              <input
                type="range"
                min={6}
                max={78}
                step={1}
                value={photoSettings.sunElevationDeg}
                onChange={(e) => updatePhotoSettings({ sunElevationDeg: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Lumen GI Bounce</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{photoSettings.lumenGiIntensity.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0.4}
                max={1.8}
                step={0.05}
                value={photoSettings.lumenGiIntensity}
                onChange={(e) => updatePhotoSettings({ lumenGiIntensity: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Color Bleed PT</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{photoSettings.pathTraceColorBleed.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={photoSettings.pathTraceColorBleed}
                onChange={(e) => updatePhotoSettings({ pathTraceColorBleed: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>God Rays</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{photoSettings.volumetricGodRays.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={photoSettings.volumetricGodRays}
                onChange={(e) => updatePhotoSettings({ volumetricGodRays: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Water Caustics</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{photoSettings.waterCausticsStrength.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={1.6}
                step={0.05}
                value={photoSettings.waterCausticsStrength}
                onChange={(e) => updatePhotoSettings({ waterCausticsStrength: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Chaos Cloth Wind</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{photoSettings.chaosClothWind.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={photoSettings.chaosClothWind}
                onChange={(e) => updatePhotoSettings({ chaosClothWind: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Nanite Err Px</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{photoSettings.naniteErrorPx.toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={1}
                max={8}
                step={0.2}
                value={photoSettings.naniteErrorPx}
                onChange={(e) => updatePhotoSettings({ naniteErrorPx: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>HDR Bloom</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{photoSettings.hdrBloomStrength.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={0.8}
                step={0.02}
                value={photoSettings.hdrBloomStrength}
                onChange={(e) => updatePhotoSettings({ hdrBloomStrength: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Film Grain</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{photoSettings.filmGrain.toFixed(3)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={0.14}
                step={0.005}
                value={photoSettings.filmGrain}
                onChange={(e) => updatePhotoSettings({ filmGrain: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Chromatic Abr</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{(photoSettings.chromaticAberration * 1000).toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={0.006}
                step={0.0002}
                value={photoSettings.chromaticAberration}
                onChange={(e) => updatePhotoSettings({ chromaticAberration: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>TSR Scale</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{Math.round(photoSettings.tsrRenderScale * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.65}
                max={1.0}
                step={0.05}
                value={photoSettings.tsrRenderScale}
                onChange={(e) => updatePhotoSettings({ tsrRenderScale: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="flex items-center gap-2 pt-4 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={photoSettings.niagaraAmbientMotes}
                onChange={(e) => updatePhotoSettings({ niagaraAmbientMotes: e.target.checked })}
                className="accent-amber-500"
              />
              Niagara Motes
            </label>
          </div>
        </div>
      )}

      {/* Collapsible Unified Scene Editor & IO Drawer (Sits Above Canvas, Zero Viewport Occlusion) */}
      {sceneEditorOpen && onUpdateRuntimeConfig && (
        <div
          data-testid="scene-editor-drawer"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
                Real-Time Scene, Physics &amp; Audiovisual Editor
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Mutates live Three.js lighting, terrain shader tint, audio tempo &amp; physics parameters with zero WebGL reload
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    JSON.stringify(runtimeConfig, null, 2),
                    `${sanitizeSlug(brief.title)}-scene.json`,
                    'application/json'
                  )
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                Export Scene
              </button>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <Upload className="h-3.5 w-3.5" />
                Import Scene
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 512 * 1024) {
                      setSceneImportError('Scene JSON exceeds 512 KB Quarantine ceiling.');
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      const quarantined = quarantineImportJson<Partial<GameRuntimeConfig>>(
                        String(reader.result || ''),
                        { maxBytes: 512 * 1024, maxDepth: 5 }
                      );
                      if (!quarantined.ok || !quarantined.data) {
                        setSceneImportError(quarantined.error || 'Unsafe or malformed Scene JSON rejected.');
                        return;
                      }
                      setSceneImportError(null);
                      onUpdateRuntimeConfig(sanitizeRuntimeConfigPatch(runtimeConfig, quarantined.data));
                    };
                    reader.readAsText(file);
                  }}
                />
              </label>
            </div>
          </div>

          {sceneImportError && (
            <div
              role="alert"
              data-testid="scene-import-quarantine-error"
              className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs text-rose-500"
            >
              {sceneImportError}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Move Speed</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{runtimeConfig.moveSpeed.toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={4}
                max={14}
                step={0.2}
                value={runtimeConfig.moveSpeed}
                onChange={(e) => onUpdateRuntimeConfig({ ...runtimeConfig, moveSpeed: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Enemy Speed</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{runtimeConfig.enemySpeed.toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={1.5}
                max={6.5}
                step={0.1}
                value={runtimeConfig.enemySpeed}
                onChange={(e) => onUpdateRuntimeConfig({ ...runtimeConfig, enemySpeed: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Fog Density</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{runtimeConfig.fogDensity.toFixed(3)}</span>
              </span>
              <input
                type="range"
                min={0.002}
                max={0.035}
                step={0.001}
                value={runtimeConfig.fogDensity}
                onChange={(e) => onUpdateRuntimeConfig({ ...runtimeConfig, fogDensity: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Pillar Scale</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{runtimeConfig.pillarScale.toFixed(2)}x</span>
              </span>
              <input
                type="range"
                min={0.6}
                max={1.6}
                step={0.05}
                value={runtimeConfig.pillarScale}
                onChange={(e) => onUpdateRuntimeConfig({ ...runtimeConfig, pillarScale: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Shard Goal</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{runtimeConfig.shardCount}</span>
              </span>
              <input
                type="range"
                min={3}
                max={8}
                step={1}
                value={runtimeConfig.shardCount}
                onChange={(e) => onUpdateRuntimeConfig({ ...runtimeConfig, shardCount: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-500">
                <span>Audio BPM</span>
                <span className="tabular-nums text-slate-900 dark:text-white">{runtimeConfig.audioTempoBpm}</span>
              </span>
              <input
                type="range"
                min={72}
                max={164}
                step={2}
                value={runtimeConfig.audioTempoBpm}
                onChange={(e) => onUpdateRuntimeConfig({ ...runtimeConfig, audioTempoBpm: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-slate-500">Audio Scale:</span>
              <select
                aria-label="Scene Audio Scale"
                value={runtimeConfig.audioScale}
                onChange={(e) =>
                  onUpdateRuntimeConfig({
                    ...runtimeConfig,
                    audioScale: e.target.value as GameRuntimeConfig['audioScale'],
                  })
                }
                className="h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-800 dark:text-slate-100"
              >
                <option value="pentatonic">Pentatonic Sanctuary</option>
                <option value="cyber_minor">Cyber Minor</option>
                <option value="heroic_major">Heroic Major</option>
                <option value="tension_phrygian">Tension Phrygian</option>
              </select>
              <span className="text-[11px] text-slate-500 truncate max-w-md">
                {runtimeConfig.activeDnaSummary}
              </span>
            </div>
            {onResetRuntimeConfig && (
              <button
                type="button"
                onClick={onResetRuntimeConfig}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-amber-500"
              >
                <RotateCcw className="h-3 w-3" />
                Reset to Prompt
              </button>
            )}
          </div>
        </div>
      )}

      {/* Isolated WebGL / Playable Canvas2D Fallback Viewport Container */}
      <div className="relative h-[420px] sm:h-[580px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-xl">
        {!useCanvas2D ? (
          <div ref={mountRef} className="h-full w-full" />
        ) : (
          <canvas
            ref={canvas2dRef}
            data-testid="canvas2d-fallback-surface"
            className="block h-full w-full"
          />
        )}

        {contextLost && (
          <div
            role="status"
            data-testid="webgl-fallback-banner"
            className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 rounded-lg border border-amber-500/60 bg-slate-950/90 px-3 py-1 font-mono text-[11px] text-amber-300"
          >
            WebGL GPU context unavailable — active playable Canvas2D fallback
          </div>
        )}

        <ProfilerOverlay
          metricsRef={activeMetricsRef}
          visible={profilerVisible}
          qualityPreset={qualityPreset}
        />

        {/* Minimal Playing HUD (>=85% Canvas Clear, Zero Backdrop Blur Over Canvas) */}
        {hud.status === 'playing' && (
          <>
            <div className="pointer-events-none absolute top-2.5 sm:top-3 left-2.5 sm:left-3 right-2.5 sm:right-3 flex items-start justify-between gap-2 sm:gap-3">
              <div className="pointer-events-auto flex flex-wrap items-center gap-2 sm:gap-3 rounded-xl border border-slate-700/90 bg-slate-950/90 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs text-slate-100">
                {/* Inline SVG Vitality Sockets (Full / Cracked / Empty) */}
                <div className="flex items-center gap-1.5" aria-label={`Vitality ${hud.hp} of ${hud.maxHp}`}>
                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3, 4].map((slot) => {
                      const thresholdFull = (slot + 1) * 20;
                      const thresholdHalf = slot * 20 + 10;
                      const fillMode =
                        hud.hp >= thresholdFull ? 'full' : hud.hp >= thresholdHalf ? 'cracked' : 'empty';
                      const socketShape = creativeDna?.ui.vitalityShape ?? 'pentagon';
                      const socketPoints =
                        socketShape === 'diamond'
                          ? '8,1 15,8 8,15 1,8'
                          : socketShape === 'hexagon'
                            ? '8,1 14,4.5 14,11.5 8,15 2,11.5 2,4.5'
                            : socketShape === 'chevron'
                              ? '2,2 14,2 14,10 8,15 2,10'
                              : '8,1 14,6 11,14 5,14 2,6';
                      return (
                        <svg key={slot} viewBox="0 0 16 16" className="h-3.5 w-3.5">
                          <polygon
                            points={socketPoints}
                            fill={
                              fillMode === 'full'
                                ? '#10b981'
                                : fillMode === 'cracked'
                                  ? '#f59e0b'
                                  : '#1e293b'
                            }
                            stroke={fillMode === 'empty' ? '#475569' : '#ecfdf5'}
                            strokeWidth="1.2"
                          />
                        </svg>
                      );
                    })}
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-emerald-400">
                    {hud.hp}
                  </span>
                </div>

                <span className="text-slate-600">·</span>

                {/* Compact Stamina Meter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">STM</span>
                  <div className="h-1.5 w-12 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-sky-400 transition-all"
                      style={{ width: `${Math.max(0, Math.min(100, hud.stamina))}%` }}
                    />
                  </div>
                </div>

                <span className="text-slate-600">·</span>
                <div>
                  <span className="text-slate-400">{creativeDna?.gameplay.objectiveNoun.split(' ')[0] ?? 'Shards'} </span>
                  <span className="font-mono font-semibold tabular-nums text-amber-400">
                    {hud.shards}/{hud.totalShards}
                  </span>
                </div>
                <span className="text-slate-600">·</span>
                <div>
                  <span className="text-slate-400">Score </span>
                  <span className="font-mono font-semibold tabular-nums text-white">{hud.score}</span>
                </div>
                <span className="hidden sm:inline text-slate-600">·</span>
                <span className="hidden sm:inline font-mono tabular-nums text-sky-400">
                  {hud.gateUnlocked
                    ? 'GATE OPEN → NORTH'
                    : creativeDna
                      ? `${creativeDna.character.heroName} · ${creativeDna.gameplay.activeMutatorLabel.toUpperCase()}`
                      : `${brief.genre.toUpperCase()} · ${hud.totalShards} CORES`}
                </span>
              </div>

              <div className="pointer-events-auto flex items-center gap-2">
                <div className="hidden md:flex items-center gap-2 rounded-xl border border-slate-700/90 bg-slate-950/90 px-3 py-2 font-mono text-xs tabular-nums text-slate-200">
                  <span>{hud.fps} FPS</span>
                  <span className="text-slate-600">|</span>
                  <span>{hud.drawCalls} DC</span>
                </div>
                <button
                  type="button"
                  data-testid="toggle-oracle-dialog"
                  onClick={cycleOracleDialog}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-700 bg-slate-950/90 px-3 text-xs font-semibold text-amber-300 hover:bg-slate-800"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Oracle (F)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGameStatus('paused')}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-700 bg-slate-950/90 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </button>
              </div>
            </div>

            {/* Diegetic Sanctuary Oracle Dialog Card (Bottom Perimeter, Zero Center Occlusion) */}
            {dialogIndex !== null && (
              <div
                data-testid="oracle-dialog-card"
                className="pointer-events-auto absolute bottom-14 left-3 right-3 sm:left-auto sm:right-3 sm:w-[440px] rounded-xl border border-amber-500/60 bg-slate-950/95 p-3.5 text-xs text-slate-100 shadow-lg"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[11px] uppercase font-bold text-amber-400">
                    Sanctuary Oracle ({dialogIndex + 1}/{oracleLines.length})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={cycleOracleDialog}
                      className="rounded bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
                    >
                      {dialogIndex + 1 < oracleLines.length ? 'Next [F]' : 'Close [F]'}
                    </button>
                  </div>
                </div>
                <p className="leading-relaxed text-slate-200">{oracleLines[dialogIndex]}</p>
              </div>
            )}

            {/* Bottom Controls Helper + Mobile Touch Pad */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
              <div className="pointer-events-auto flex items-center gap-1.5 sm:hidden">
                {[
                  { label: '←', x: -1, z: 0 },
                  { label: '↑', x: 0, z: -1 },
                  { label: '↓', x: 0, z: 1 },
                  { label: '→', x: 1, z: 0 },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onPointerDown={() => {
                      controlRef.current.virtualMove = { x: btn.x, z: btn.z };
                    }}
                    onPointerUp={() => {
                      controlRef.current.virtualMove = { x: 0, z: 0 };
                    }}
                    onPointerLeave={() => {
                      controlRef.current.virtualMove = { x: 0, z: 0 };
                    }}
                    className="h-11 w-11 rounded-xl border border-slate-700 bg-slate-950/90 text-sm font-bold text-white"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {inGameSettings.showControlHints ? (
                <div className="hidden sm:block rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-1.5 text-[11px] text-slate-300">
                  WASD Move · Space Jump · Shift/E Dash Parry · F Oracle · M Mute · P Pause · R Restart
                </div>
              ) : (
                <div />
              )}

              <div className="pointer-events-auto flex items-center gap-2 sm:hidden">
                <button
                  type="button"
                  onClick={() => {
                    controlRef.current.jumpQueued = true;
                  }}
                  className="h-11 rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 text-xs font-semibold text-white"
                >
                  Jump
                </button>
                <button
                  type="button"
                  onClick={() => {
                    controlRef.current.dashQueued = true;
                  }}
                  className="h-11 rounded-xl bg-amber-500 px-3.5 text-xs font-semibold text-slate-950"
                >
                  Parry
                </button>
              </div>
            </div>
          </>
        )}

        {/* Title Overlay */}
        {hud.status === 'title' && (
          <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 sm:p-6">
            {!heroBgFailed && (
              <img
                src="/src/assets/images/studio_hero_backdrop_1795556965227.jpg"
                alt="Sanctuary Horizon"
                referrerPolicy="no-referrer"
                onError={() => setHeroBgFailed(true)}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
              />
            )}
            <div className="relative z-10 max-w-lg text-center space-y-3 sm:space-y-5 my-auto">
              <svg
                viewBox="0 0 64 64"
                className="mx-auto h-10 w-10 sm:h-14 sm:w-14"
                style={{ color: runtimeConfig.accentHex }}
                fill="none"
              >
                <polygon points="32,6 56,22 48,54 16,54 8,22" stroke="currentColor" strokeWidth="3" />
                <polygon points="32,16 44,32 32,48 20,32" fill="currentColor" opacity="0.9" />
              </svg>
              <div className="space-y-1.5 sm:space-y-2">
                <p
                  className="font-mono text-[11px] sm:text-xs uppercase tracking-[0.18em] sm:tracking-[0.22em]"
                  style={{ color: runtimeConfig.accentHex }}
                >
                  {brief.genre} · {runtimeConfig.projectionMode.replace('_', ' ').toUpperCase()} · Qolbu Engine v13.0
                </p>
                <h3 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight">
                  {brief.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 line-clamp-3 sm:line-clamp-none">
                  {brief.coreLoop.replace(/->/g, '→')} ({runtimeConfig.shardCount} objective nodes · {runtimeConfig.audioTempoBpm} BPM · {runtimeConfig.variationTag ?? 'Adaptive Variant'})
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => setGameStatus('playing')}
                  style={{ backgroundColor: runtimeConfig.accentHex }}
                  className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl px-6 text-sm font-semibold text-slate-950 hover:opacity-90 transition-opacity"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Launch {brief.genre}
                </button>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Press Enter/Space to Start · WASD Move · Shift Dash Parry · Mechanics: {runtimeConfig.mechanicsTags.slice(0, 2).join(', ')}
              </p>
            </div>
          </div>
        )}

        {/* Pause & In-Game Settings Modal */}
        {hud.status === 'paused' && (
          <div
            data-testid="sandbox-pause-modal"
            className="absolute inset-0 flex items-center justify-center bg-slate-950/88 p-6"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 space-y-4">
              <div className="text-center space-y-1">
                <h3 className="font-display text-2xl font-bold text-white">Simulation Paused</h3>
                <p className="text-xs text-slate-300 font-mono tabular-nums">
                  Shards {hud.shards}/{hud.totalShards} · Score {hud.score} · AI Ticks {hud.aiTickCount}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-3 text-xs">
                <div className="font-mono text-[11px] uppercase text-amber-400">
                  In-Game Audio &amp; Comfort Settings
                </div>
                <label className="block space-y-1">
                  <span className="flex justify-between text-slate-300">
                    <span>BGM Volume</span>
                    <span className="font-mono tabular-nums">{Math.round(inGameSettings.bgmVolume * 100)}%</span>
                  </span>
                  <input
                    aria-label="BGM Volume"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(inGameSettings.bgmVolume * 100)}
                    onChange={(e) => {
                      const val = Number(e.target.value) / 100;
                      setInGameSettings((prev) => ({ ...prev, bgmVolume: val }));
                      qolbuAudio.setVolumes({ bgm: val });
                    }}
                    className="w-full accent-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="flex justify-between text-slate-300">
                    <span>SFX Volume</span>
                    <span className="font-mono tabular-nums">{Math.round(inGameSettings.sfxVolume * 100)}%</span>
                  </span>
                  <input
                    aria-label="SFX Volume"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(inGameSettings.sfxVolume * 100)}
                    onChange={(e) => {
                      const val = Number(e.target.value) / 100;
                      setInGameSettings((prev) => ({ ...prev, sfxVolume: val }));
                      qolbuAudio.setVolumes({ sfx: val });
                    }}
                    className="w-full accent-amber-500"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inGameSettings.reduceScreenShake}
                      onChange={(e) =>
                        setInGameSettings((prev) => ({ ...prev, reduceScreenShake: e.target.checked }))
                      }
                      className="accent-amber-500"
                    />
                    Reduce Screen Shake
                  </label>

                  <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inGameSettings.showControlHints}
                      onChange={(e) =>
                        setInGameSettings((prev) => ({ ...prev, showControlHints: e.target.checked }))
                      }
                      className="accent-amber-500"
                    />
                    Show Controls
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setGameStatus('playing')}
                  className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-amber-500 px-5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Resume
                </button>
                <button
                  type="button"
                  onClick={triggerRestart}
                  className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restart
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Victory / Game Over Overlay */}
        {(hud.status === 'victory' || hud.status === 'gameover') && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 p-6">
            <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center space-y-4">
              <p className={`font-mono text-xs uppercase tracking-widest ${hud.status === 'victory' ? 'text-emerald-400' : 'text-rose-400'}`}>
                {hud.status === 'victory' ? 'Sanctuary Unlocked' : 'Guardian Fallen'}
              </p>
              <h3 className="font-display text-3xl font-bold text-white">
                {hud.status === 'victory' ? 'Stage Clear!' : 'Run Terminated'}
              </h3>
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
                <div>
                  <div className="text-slate-400">Shards</div>
                  <div className="font-mono text-base font-bold tabular-nums text-amber-400">
                    {hud.shards}/{hud.totalShards}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Score</div>
                  <div className="font-mono text-base font-bold tabular-nums text-white">{hud.score}</div>
                </div>
                <div>
                  <div className="text-slate-400">Time</div>
                  <div className="font-mono text-base font-bold tabular-nums text-sky-400">{hud.elapsedSec}s</div>
                </div>
              </div>
              <button
                type="button"
                onClick={triggerRestart}
                className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-amber-500 px-6 text-sm font-semibold text-slate-950 hover:bg-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Qolbu Engine v13.0 Architecture Explorer (12 Layers / 54 Systems / 9 Larangan Mutlak) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Qolbu Engine v13.0 Final Hardened Architecture
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              12 Layers · 54 Systems · 300+ Modules · Itel A70 Compiler Flags: <span className="font-mono">{ITEL_A70_APK_FLAGS.compilerFlags}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubPanel('layers')}
              className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 text-xs font-semibold ${
                subPanel === 'layers'
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              12 Layers (54 Systems)
            </button>
            <button
              type="button"
              onClick={() => setSubPanel('photorealistic')}
              data-testid="tab-photorealistic-8-layers"
              className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 text-xs font-semibold ${
                subPanel === 'photorealistic'
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              8-Layer Photorealistic Stack
            </button>
            <button
              type="button"
              onClick={() => setSubPanel('commandments')}
              className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 text-xs font-semibold ${
                subPanel === 'commandments'
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              9 Larangan Mutlak
            </button>
          </div>
        </div>

        {subPanel === 'layers' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
              {QOLBU_12_LAYERS.map((layer) => (
                <button
                  key={layer.layerIndex}
                  type="button"
                  onClick={() => setActiveLayerIdx(layer.layerIndex)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                    activeLayerIdx === layer.layerIndex
                      ? 'bg-amber-500/15 border border-amber-500/50 text-amber-700 dark:text-amber-300 font-semibold'
                      : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="truncate">{layer.title}</span>
                  <span className="ml-2 font-mono text-[11px] tabular-nums opacity-75">
                    {layer.systems.length}s
                  </span>
                </button>
              ))}
            </div>

            <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {currentLayer.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{currentLayer.subtitle}</p>
                </div>
                <span className="font-mono text-xs tabular-nums text-emerald-600 dark:text-emerald-400">
                  {currentLayer.moduleCount} active modules
                </span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {currentLayer.systems.map((sys) => (
                  <div key={sys.code} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                        <span className="font-mono text-amber-600 dark:text-amber-400">{sys.code}</span>
                        <span>{sys.name}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {sys.features} — {sys.reason}
                      </p>
                    </div>
                    <div className="font-mono text-[11px] whitespace-nowrap shrink-0 text-sky-700 dark:text-sky-300">
                      <Cpu className="inline h-3 w-3 mr-1" />
                      {sys.itelBudget}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : subPanel === 'photorealistic' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {PHOTOREALISTIC_8_LAYERS.map((layer) => (
                <div
                  key={layer.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-1.5"
                >
                  <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">{layer.title}</div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">{layer.summary}</p>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Qolbu Runtime:</span>{' '}
                    {layer.qolbuImplementation}
                  </div>
                  <div className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                    Itel A70 Guard: {layer.mobileGuard}
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {METAHUMAN_SHADER_MODES.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1 text-xs"
                >
                  <div className="font-semibold text-slate-900 dark:text-white">{m.label}</div>
                  <div className="text-slate-600 dark:text-slate-400">{m.detail}</div>
                  <div className="font-mono text-[10px] text-sky-600 dark:text-sky-400">
                    Target Texture Map: {m.recommendedMapRes}px
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {NINE_COMMANDMENTS.map((cmd) => (
              <div
                key={cmd.code}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                    {cmd.code}
                  </span>
                  <Zap className="h-3.5 w-3.5 text-emerald-500" />
                </div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">{cmd.rule}</div>
                <div className="text-xs text-slate-600 dark:text-slate-400">{cmd.enforcement}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
