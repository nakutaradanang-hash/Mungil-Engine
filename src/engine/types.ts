export type StudioSectionId =
  | 'director'
  | 'sandbox'
  | 'statemachine'
  | 'media'
  | 'github'
  | 'telemetry'
  | 'collab';

export type CameraPreset3D = 'third_person' | 'isometric' | 'first_person' | 'orbit';
export type ProjectionMode = '3d_pbr' | '2.5d_isometric' | '2d_flat' | 'pseudo_3d';
export type QualityPresetId = 'itel_a70_eco' | 'hd_stylized' | 'ultra_pbr';
export type GameRunStatus = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface LiveTelemetrySnapshot {
  fps: number;
  cpuMs: number;
  gpuMs: number;
  drawCalls: number;
  triangles: number;
  memoryMb: number;
  texturesMb: number;
  meshesMb: number;
  audioMb: number;
  runtimeMb: number;
  vramBudgetMb?: number;
  vtActiveHighRes?: number;
  vtEvictedCount?: number;
  vtTotalTiles?: number;
  powerSave?: boolean;
}

export interface StudioBrief {
  title: string;
  prompt: string;
  genre: string;
  platform: string;
  targetDevice: string;
  artStyle: string;
  coreLoop: string;
  audience: string;
}

export interface GddSection {
  highConcept: string;
  pillars: string[];
  playerVerbs: string[];
  progressionLoop: string[];
  verticalSliceScope: string[];
  monetizationAndFairness: string;
  risks: Array<{ title: string; mitigation: string }>;
}

export interface StyleBibleSpec {
  visualThesis: string;
  palette: Array<{ role: string; hex: string; usage: string }>;
  materialRules: string[];
  lightingRig: string;
  silhouetteRules: string[];
  avoidList: string[];
}

export type AgentExecutionStatus = 'idle' | 'queued' | 'running' | 'synced' | 'verified';

export type StudioTriadRole = 'Creative Director' | 'Art Lead' | 'Lead Engineer' | 'Specialist';

export interface StudioAgentNode {
  id: string;
  role: string;
  triadRole?: StudioTriadRole;
  department: string;
  skills: string[];
  githubDna?: string[];
  dependsOn: string[];
  status: AgentExecutionStatus;
  latencyMs: number;
  deliverableSummary: string;
  qaCheck: string;
  approved: boolean;
}

export interface EventBusMessage {
  id: string;
  timestamp: string;
  fromAgent: string;
  toTopic: string;
  channel?: 'directive' | 'validation' | 'error' | 'feedback';
  ack?: boolean;
  payload: string;
  round: number;
}

export interface StateMachineNode {
  id: string;
  name: string;
  scriptHook: string;
  onEnter: string;
  onUpdate: string;
  isInitial?: boolean;
  x: number;
  y: number;
}

export interface StateMachineTransition {
  id: string;
  from: string;
  to: string;
  trigger: string;
  guardExpr: string;
  blendMs: number;
}

export interface StateMachineSpec {
  name: string;
  nodes: StateMachineNode[];
  transitions: StateMachineTransition[];
}

export interface StateMachineValidationReport {
  valid: boolean;
  reachableStates: string[];
  unreachableStates: string[];
  danglingTransitions: string[];
  deadEndStates: string[];
  warnings: string[];
}

export interface AutomatedTestCaseResult {
  id: string;
  suite: string;
  name: string;
  passed: boolean;
  durationMs: number;
  detail: string;
}

export interface AssetCompileCheck {
  assetName: string;
  kind: 'mesh' | 'texture' | 'audio' | 'shader' | 'script';
  sizeKb: number;
  status: 'ok' | 'recovered' | 'blocked';
  message: string;
}

export interface PreBuildAssetInput {
  name: string;
  kind: 'mesh' | 'texture' | 'audio';
  drawCalls: number;
  texelDensityPxPerM: number;
  tris?: number;
  sizeKb: number;
  hasNaN?: boolean;
}

export interface FlaggedAssetIssue {
  assetName: string;
  kind: PreBuildAssetInput['kind'];
  severity: 'warning' | 'error';
  reason: string;
  remediation: string;
  drawCalls: number;
  texelDensityPxPerM: number;
}

export interface PreBuildAssetValidationReport {
  passed: boolean;
  totalAssets: number;
  totalDrawCalls: number;
  maxDrawCallsAllowed: number;
  flaggedAssets: FlaggedAssetIssue[];
  summary: string;
  checkedAt: string;
}

export interface QolbuSystemEntry {
  code: string;
  name: string;
  features: string;
  reason: string;
  itelBudget: string;
}

export interface QolbuLayerSpec {
  layerIndex: number;
  title: string;
  subtitle: string;
  systems: QolbuSystemEntry[];
  moduleCount: number;
}

export interface QolbuStageResult {
  stage: number;
  name: string;
  metric: string;
  target: string;
  passed: boolean;
}

export interface QolbuAuditReport {
  maxEntities: number;
  particlePoolSize: number;
  audioPoolSize: number;
  memoryBudgetMb: number;
  frameBudgetMs: number;
  aiHz: number;
  fuzzEventsTested: number;
  fuzzBlockedCount: number;
  stages: QolbuStageResult[];
  allPassed: boolean;
}

export interface BuildRecordItem {
  id: string;
  versionTag: string;
  status: 'passed' | 'failed' | 'warning';
  targetPlatform: string;
  cpuMs: number;
  gpuMs: number;
  drawCalls: number;
  memoryMb: number;
  fpsAvg: number;
  errorSummary: string;
  logText: string;
  createdAt: string;
}

export interface TicketItem {
  id: string;
  title: string;
  department: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'resolved';
  assignee: string;
  createdAt: string;
}

export interface CommitItem {
  id: string;
  branch: string;
  hash: string;
  author: string;
  message: string;
  diffSummary: string;
  createdAt: string;
}

export interface PostLaunchMetricPoint {
  dayLabel: string;
  dau: number;
  crashRate: number;
  avgFps: number;
  retentionPct: number;
}

export interface StudioNotification {
  id: string;
  channel: 'push' | 'email' | 'build';
  severity: 'info' | 'warning' | 'error' | 'success';
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
}

export interface GitHubRepoEntry {
  rank: number;
  repo: string;
  url: string;
  license: string;
  starsLabel: string;
  description: string;
  dnaIntegration: string;
  adopted?: boolean;
}

export interface GitHubKeywordGroup {
  keyword: string;
  category: string;
  repos: GitHubRepoEntry[];
}

export type AudioScaleId = 'pentatonic' | 'cyber_minor' | 'heroic_major' | 'tension_phrygian';
export type ArenaLayoutTopology =
  | 'ring_sanctuary'
  | 'voxel_steppes'
  | 'isometric_citadel'
  | 'spiral_gauntlet';

export interface GameRuntimeConfig {
  projectionMode: ProjectionMode;
  skyHex: string;
  groundHex: string;
  accentHex: string;
  hazardHex: string;
  nominalHex: string;
  moveSpeed: number;
  jumpForce: number;
  gravity: number;
  enemySpeed: number;
  shardCount: number;
  fogDensity: number;
  pillarScale: number;
  sunWarmth: number;
  audioTempoBpm: number;
  audioScale: AudioScaleId;
  mechanicsTags: string[];
  activeDnaSummary: string[];
  variationSeed?: number;
  layoutTopology?: ArenaLayoutTopology;
  variationTag?: string;
  cameraPreset?: CameraPreset3D;
  sceneBiome?: string;
  playerMoves?: string[];
  controlScheme?: string;
  creativeDna?: CreativeGameDna;
}

export interface AtlasTileSpec {
  id: string;
  label: string;
  u: number;
  v: number;
  w: number;
  h: number;
  hex: string;
  roughness: number;
}

export type CoreAgentFlagshipId = 'gdd_writer' | 'asset_generator' | 'code_architect' | 'qa_tester';

export interface OrchestrationStageSummary {
  id: CoreAgentFlagshipId;
  name: string;
  mappedDepartments: string[];
  status: 'idle' | 'passed' | 'healed';
  summary: string;
  iteration: number;
}

export interface SyncProtocolSnapshot {
  protocolVersion: string;
  correlationId: string;
  designTokenHash: string;
  stateChecksum: string;
  barrierLocked: boolean;
  driftEventsDetected: number;
  driftEventsResolved: number;
  lastSyncedAt: string;
}

export interface OrchestrationFeedbackTrace {
  converged: boolean;
  roundsExecuted: number;
  autoHealedIssues: string[];
  stages: OrchestrationStageSummary[];
  syncProtocol?: SyncProtocolSnapshot;
}

export interface ServerHealthStatus {
  ok: boolean;
  engine: string;
  aiConfigured: boolean;
  latencyMs: number;
  checkedAt: string;
}

export interface InGameSettings {
  bgmVolume: number;
  sfxVolume: number;
  reduceScreenShake: boolean;
  showControlHints: boolean;
}

export type OrchestrationPhaseId =
  | 'gdd_generation'
  | 'asset_pipeline'
  | 'code_execution'
  | 'build_verified';

export interface OrchestrationPhaseGateReport {
  phase: OrchestrationPhaseId;
  label: string;
  entered: boolean;
  validated: boolean;
  feedbackIterations: number;
  validatorAgent: string;
  checks: Array<{ name: string; passed: boolean; detail: string }>;
  autoHealedNotes: string[];
  blockedReason?: string;
}

export interface UnifiedOrchestrationState {
  currentPhase: OrchestrationPhaseId;
  completedPhases: OrchestrationPhaseId[];
  converged: boolean;
  totalFeedbackRounds: number;
  correlationId: string;
  phases: OrchestrationPhaseGateReport[];
  transitionLog: Array<{
    from: OrchestrationPhaseId | 'init';
    to: OrchestrationPhaseId;
    validated: boolean;
    note: string;
  }>;
}

export interface QolbuLayerDispatchPacket {
  packetId: string;
  correlationId: string;
  layerIndex: number;
  layerTitle: string;
  assignedAgent: string;
  priority: 'critical' | 'high' | 'normal';
  channel: 'directive' | 'validation' | 'feedback';
  ack: boolean;
  validated: boolean;
  summary: string;
}

export interface Qolbu12LayerDispatchReport {
  correlationId: string;
  dispatchedCount: number;
  validatedCount: number;
  allLayersValidated: boolean;
  packets: QolbuLayerDispatchPacket[];
}

export type AiPbrAssetModuleKind = 'text_to_3d' | 'text_to_texture' | 'text_to_animation';

export interface UvIslandMetric {
  islandId: string;
  uMin: number;
  vMin: number;
  uMax: number;
  vMax: number;
  areaPct: number;
}

export interface PbrAssetValidationResult {
  passed: boolean;
  polyCount: number;
  maxPolyAllowed: number;
  texelDensityPxPerM: number;
  minTexelAllowed: number;
  maxTexelAllowed: number;
  uvCoveragePct: number;
  uvOutOfBoundsCount: number;
  uvOverlapCount: number;
  boneCount: number;
  pbrMapsComplete: boolean;
  issues: string[];
  remediation: string[];
}

export interface GeneratedPbrAssetPackage {
  id: string;
  name: string;
  prompt: string;
  moduleKind: AiPbrAssetModuleKind;
  createdAt: string;
  polyCount: number;
  vertexCount: number;
  drawCalls: number;
  texelDensityPxPerM: number;
  textureResolution: number;
  roughnessRange: [number, number];
  metalnessDefault: number;
  uvIslands: UvIslandMetric[];
  boneCount: number;
  animationClips: Array<{
    name: string;
    durationSec: number;
    keyframeCount: number;
    loop: boolean;
    rootMotionSpeedMps: number;
  }>;
  objText: string;
  gltfJson: string;
  albedoHex: string;
  secondaryHex: string;
  accentHex: string;
  validation: PbrAssetValidationResult;
  preBuildDescriptor: PreBuildAssetInput;
}

export type EcosystemConnectorId =
  | 'figma'
  | 'instaplay'
  | 'ai_music'
  | 'lovable'
  | 'github'
  | 'openai'
  | 'make_a_game'
  | 'coder_agents'
  | 'website_builder'
  | 'mobile_builder'
  | 'runcomfy_image'
  | 'airp_video_image';

export interface EcosystemConnectorEntry {
  id: EcosystemConnectorId;
  handle: string;
  category: 'Design' | 'Game Engine' | 'Audio' | 'Code & Web' | 'Mobile' | 'Image & Video' | 'AI Platform';
  roleInMungilEngine: string;
  executionMode: 'local_deterministic' | 'free_tier_hybrid';
  connected: boolean;
  supportedTaxonomy: string[];
  lastSyncedPayloadSummary: string;
}

export type LocalAiTaxonomyCategory =
  | 'human_character'
  | 'creature_nature'
  | 'world_terrain'
  | 'audio_music_sfx'
  | 'shader_texture'
  | 'logic_physics'
  | 'web_mobile_ui';

export interface LocalAiKnowledgeConcept {
  id: string;
  domain: string;
  title: string;
  summary: string;
  efficiencyScore: number;
  avgLatencyMs: number;
  rewardAlpha: number;
  rewardBeta: number;
  pullCount: number;
  deprecated: boolean;
  fusedFrom?: [string, string];
  sourceUrl?: string;
  lastUpdatedAt: string;
}

export interface LocalAiVariationArm {
  id: string;
  label: string;
  layoutTopology: ArenaLayoutTopology;
  paletteShiftDeg: number;
  speedBias: number;
  tempoBias: number;
  alpha: number;
  beta: number;
  pulls: number;
  avgReward: number;
}

export interface LocalAiFusionExperiment {
  id: string;
  parentIds: [string, string];
  hybridTitle: string;
  predictedGainPct: number;
  benchmarkLatencyMs: number;
  benchmarkScore: number;
  promoted: boolean;
  createdAt: string;
}

export interface LocalAiSelfLearningState {
  version: string;
  cycleCount: number;
  learningRate: number;
  concepts: LocalAiKnowledgeConcept[];
  variationArms: LocalAiVariationArm[];
  prunedConceptIds: string[];
  experiments: LocalAiFusionExperiment[];
  curatedSources: Array<{
    url: string;
    domain: string;
    note: string;
    addedAt: string;
  }>;
  lastCycleSummary: string;
}

export interface LocalAiSynthesisResponse {
  provider: string;
  freeTierZeroKey: boolean;
  latencyMs: number;
  category: LocalAiTaxonomyCategory;
  summary: string;
  tokens: string[];
  recommendedSettings: Record<string, string | number | boolean>;
  evolvedInsights?: string[];
  prunedCount?: number;
  cycleCount?: number;
}

export type SpriteFaceShape = 'oval' | 'round' | 'square' | 'heart' | 'diamond';
export type SpriteExpression = 'friendly_smile' | 'happy' | 'sad' | 'angry' | 'afraid' | 'surprised' | 'disgusted' | 'neutral';
export type SpritePoseKind = 'idle' | 'walk' | 'run' | 'attack';
export type SpriteStyleKind = 'pixel_art' | 'anime_cel' | 'semi_realistic' | 'chibi';

export interface SpriteColorPalette {
  skinShadowDeep: string;
  skinShadow: string;
  skinBase: string;
  skinLight: string;
  skinHighlight: string;
  hairOutline: string;
  hairShadow: string;
  hairBase: string;
  hairHighlight: string;
  irisDark: string;
  irisBase: string;
  irisGlow: string;
  outfitOutline: string;
  outfitShadow: string;
  outfitBase: string;
  outfitHighlight: string;
  lipColor: string;
  lipHighlight: string;
  blushColor: string;
}

export interface SpriteDrawingBrief {
  prompt: string;
  ageYears: number;
  gender: 'female' | 'male' | 'neutral';
  style: SpriteStyleKind;
  headUnitsRatio: number;
  canvasSize: 64 | 128 | 256;
  faceShape: SpriteFaceShape;
  expression: SpriteExpression;
  pose: SpritePoseKind;
  eyeColorName: string;
  eyeColorHex: string;
  eyeSizeFactor: number;
  hasEyelashes: boolean;
  hairColorName: string;
  hairColorHex: string;
  hairStyle: 'ponytail' | 'long_flowing' | 'bob' | 'spiky' | 'twin_tails';
  skinToneHex: string;
  outfitDescription: string;
  outfitColorHex: string;
  hasClothFolds: boolean;
  accessories: string[];
  palette: SpriteColorPalette;
  compromises: string[];
}

export interface SpriteFaceObject {
  centerX: number;
  headTopY: number;
  chinY: number;
  headWidth: number;
  headHeight: number;
  eyeLineY: number;
  noseLineY: number;
  mouthLineY: number;
  leftEyeX: number;
  rightEyeX: number;
  eyeWidth: number;
  eyeHeight: number;
  eyeSpacingPx: number;
  browTiltDeg: number;
  mouthCurve: number;
  hasCatchlights: boolean;
  hasLashes: boolean;
}

export interface SpriteHairObject {
  style: SpriteDrawingBrief['hairStyle'];
  crownLiftPx: number;
  clumpCount: number;
  fringeStrandCount: number;
  flyawayCount: number;
  ponytailLengthPx: number;
}

export interface SpriteConstructionPose {
  animKind: SpritePoseKind;
  frameIndex: number;
  totalFrames: number;
  canvasSize: number;
  lineOfActionBend: number;
  shoulderTilt: number;
  hipTilt: number;
  breathOffsetY: number;
  leftLegSwing: number;
  rightLegSwing: number;
  leftArmSwing: number;
  rightArmSwing: number;
  silhouetteReadabilityScore: number;
  face: SpriteFaceObject;
  hair: SpriteHairObject;
}

export interface SpriteValidationReport {
  passed: boolean;
  hasEyesNoseMouth: boolean;
  hasIrisPupilCatchlight: boolean;
  hasHairStrandsAndFlyaways: boolean;
  hasNonBoxLimbs: boolean;
  shadingToneCount: number;
  hasCleanOutline: boolean;
  hasTransparentBackground: boolean;
  silhouetteCoveragePct: number;
  checks: Array<{ id: string; label: string; passed: boolean; detail: string }>;
  autoRepairedNotes: string[];
}

export interface SpriteAtlasFrameEntry {
  id: string;
  anim: SpritePoseKind;
  frameIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  durationMs: number;
}

export interface GeneratedSpriteAtlasResult {
  brief: SpriteDrawingBrief;
  construction: SpriteConstructionPose;
  validation: SpriteValidationReport;
  frameSize: number;
  atlasSize: 512;
  frames: SpriteAtlasFrameEntry[];
  anchor: { x: number; y: number };
  hitbox: { x: number; y: number; w: number; h: number };
  previewDataUrlPng: string;
  atlasDataUrlPng: string;
  atlasDataUrlWebp: string;
  atlasMetadataJson: string;
}

export interface StudioProjectState {
  dbId?: number;
  brief: StudioBrief;
  gdd: GddSection;
  styleBible: StyleBibleSpec;
  runtimeConfig: GameRuntimeConfig;
  agents: StudioAgentNode[];
  eventBus: EventBusMessage[];
  stateMachine: StateMachineSpec;
  techDocsMd: string;
  adoptedRepos: string[];
  activeBranch: string;
  orchestration?: OrchestrationFeedbackTrace;
  syncProtocol?: SyncProtocolSnapshot;
  unifiedOrchestration?: UnifiedOrchestrationState;
  layerDispatch?: Qolbu12LayerDispatchReport;
  spriteBrief?: SpriteDrawingBrief;
  generatedPbrAssets?: GeneratedPbrAssetPackage[];
  handoffReport?: MultiAgentHandoffReport;
  creativeSpec?: CreativeSpecV2Audit;
  taskQueueReport?: MultiAgentTaskQueueReport;
  masterSnapshot?: MasterOrchestrationSnapshot;
  formalProtocolResult?: FormalMultiAgentPipelineResult;
  top100EngineResearch?: Top100EngineResearchReport;
  creativeDna?: CreativeGameDna;
}

export type CiCdTargetPlatform = 'all' | 'android_apk' | 'desktop_exe';
export type CiCdStageStatus = 'passed' | 'failed' | 'blocked';

export interface CiCdPipelineStageResult {
  stageNumber: 1 | 2 | 3 | 4;
  id: 'code_tests' | 'asset_validation' | 'binary_compile' | 'telemetry_release';
  name: string;
  status: CiCdStageStatus;
  durationMs: number;
  summary: string;
  metrics: string[];
}

export interface CiCdErrorLogEntry {
  stageId: CiCdPipelineStageResult['id'];
  severity: 'warning' | 'error';
  code: string;
  message: string;
  remediation: string;
}

export interface DesktopExeBuildPack {
  exeName: string;
  cmakeListsTxt: string;
  desktopMainCpp: string;
  buildWin64Ps1: string;
  ciWorkflowYaml: string;
}

export interface CiCdArtifactSummary {
  name: string;
  target: 'Android APK' | 'Desktop EXE' | 'CI/CD' | 'Bundle';
  sizeLabel: string;
  checksum: string;
}

export interface CiCdPipelineRunReport {
  runId: string;
  versionTag: string;
  targetMode: CiCdTargetPlatform;
  overallStatus: 'passed' | 'failed';
  executedAt: string;
  totalDurationMs: number;
  stages: CiCdPipelineStageResult[];
  errorLogs: CiCdErrorLogEntry[];
  assetReport: PreBuildAssetValidationReport;
  testResults: AutomatedTestCaseResult[];
  buildRecord: BuildRecordItem;
  artifacts: CiCdArtifactSummary[];
  updatedTechDocsMd?: string;
  handoffReport?: MultiAgentHandoffReport;
  taskQueueReport?: MultiAgentTaskQueueReport;
  binaryOptimization?: {
    qbinRawBytes: number;
    qbinCompressedBytes: number;
    qbinRatioPct: number;
    qbinCrc32Hex: string;
    projectedWebGzipKb: number;
    projectedApkMb: number;
    projectedExeKb: number;
    estimatedSavingsPct: number;
    withinMobileBinaryBudget: boolean;
    optimizationPasses: string[];
  };
}

export type AgentPodCategory = 'GDD' | 'Assets' | 'Code' | 'QA';

export interface AgentBlueprintWaveNode {
  id: string;
  role: string;
  triadRole: StudioTriadRole;
  podCategory: AgentPodCategory;
  dependsOn: string[];
  skills: string[];
  latencyMs: number;
  approved: boolean;
}

export interface AgentBlueprintWave {
  waveIndex: number;
  label: string;
  executionMode: 'barrier_root' | 'parallel_pod' | 'convergence_gate';
  nodes: AgentBlueprintWaveNode[];
}

export interface MultiAgentArchitectureBlueprint {
  protocolVersion: string;
  syncSnapshot: SyncProtocolSnapshot;
  totalAgents: number;
  waveCount: number;
  maxParallelism: number;
  serialLatencyMs: number;
  parallelCriticalPathMs: number;
  speedupFactor: string;
  waves: AgentBlueprintWave[];
  channels: Array<{
    channel: NonNullable<EventBusMessage['channel']>;
    producerPod: string;
    consumerPod: string;
    topicPattern: string;
    guarantee: string;
  }>;
  bottleneckMitigations: Array<{
    title: string;
    mechanism: string;
    metricBound: string;
  }>;
  blueprintMarkdown: string;
}

export interface VirtualTextureSlotConfig {
  id: string;
  posX: number;
  posZ: number;
  radius: number;
  highResMb: number;
  lowMipMb: number;
  pinned?: boolean;
  activeRefs?: number;
  startHighRes?: boolean;
}

export interface VirtualTextureBudgetStats {
  activeVramMb: number;
  lowMipVramMb: number;
  budgetCapMb: number;
  hard1GbCapMb: number;
  totalTiles: number;
  highResResidentCount: number;
  evictedThisStep: number;
  promotedThisStep: number;
  totalEvictions: number;
  peakVramMb: number;
  under1GbCap: boolean;
}

export type BuildAuditorCategory =
  | 'dead_code'
  | 'double_constructor'
  | 'asset_budget'
  | 'deprecated_api';

export interface BuildAuditorFinding {
  id: string;
  category: BuildAuditorCategory;
  severity: 'warning' | 'error';
  source: 'stateMachine.ts' | 'assetConfig' | 'generatedCode';
  symbol: string;
  message: string;
  remediation: string;
}

export interface BuildAuditorReport {
  auditId: string;
  passed: boolean;
  scannedAt: string;
  statesScanned: number;
  transitionsScanned: number;
  assetsScanned: number;
  deadCodeCount: number;
  doubleConstructorCount: number;
  assetBudgetCount: number;
  deprecatedApiCount?: number;
  findings: BuildAuditorFinding[];
  summaryTitle: string;
  summaryBody: string;
}

export type PhotorealisticEngineProfileId =
  | 'ue5_lumen_nanite'
  | 'blackspace_path_trace'
  | 'unity_hdrp_caustics'
  | 'cryengine_svogi'
  | 'godot4_vulkan'
  | 'itel_a70_eco';

export type ReferenceGameBenchmarkId =
  | 'matrix_awakens'
  | 'hellblade_2'
  | 'crimson_desert'
  | 'neverness_to_everness'
  | 'bodycam_unrecord';

export interface PhotorealisticRenderSettings {
  engineProfile: PhotorealisticEngineProfileId;
  referenceGame: ReferenceGameBenchmarkId;
  naniteErrorPx: number; // 1.0 (ultra micropolygon) .. 8.0 (mobile LOD)
  megascansDetailIntensity: number; // 0 .. 1.5
  sunElevationDeg: number; // 4 (golden hour) .. 78 (noon)
  sunAzimuthDeg: number; // 0 .. 360
  lumenGiIntensity: number; // 0 .. 2.0
  pathTraceColorBleed: number; // 0 .. 1.5
  megaLightsEnabled: boolean;
  virtualShadowMapQuality: 'vsm_2048' | 'pcf_1024' | 'mobile_off';
  metahumanSssStrength: number; // 0 .. 1.0
  chaosClothWind: number; // 0 .. 2.0
  volumetricGodRays: number; // 0 .. 1.0
  waterCausticsStrength: number; // 0 .. 1.5
  niagaraAmbientMotes: boolean;
  acesExposure: number; // 0.7 .. 1.6
  hdrBloomStrength: number; // 0 .. 1.2
  bokehDofAmount: number; // 0 .. 1.0
  chromaticAberration: number; // 0 .. 0.008
  filmGrain: number; // 0 .. 0.18
  eyeAdaptationSpeed: number; // 0.5 .. 4.0
  tsrRenderScale: number; // 0.65 .. 1.0
}

export interface PhotorealisticLayerSpec {
  layerNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  id: string;
  title: string;
  technologies: string[];
  summary: string;
  qolbuImplementation: string;
  mobileGuard: string;
}

export interface EnginePhotorealismBenchmark {
  id: PhotorealisticEngineProfileId;
  name: string;
  photorealisticStrength: string;
  bestFor: string;
  defaultSettings: Partial<PhotorealisticRenderSettings>;
}

export interface ReferenceGameShowcase {
  id: ReferenceGameBenchmarkId;
  title: string;
  engineLabel: string;
  signatureTech: string;
  lightingMood: string;
  presetSettings: Partial<PhotorealisticRenderSettings>;
}

export interface NaniteClusterTelemetry {
  virtualizedTriangles: number;
  renderedTriangles: number;
  activeClusters: number;
  culledClusters: number;
  projectedErrorPx: number;
  lodTier: 'LOD0_MICROPOLY' | 'LOD1_CLUSTER' | 'LOD2_PROXY';
}

export interface LumenBounceScratch {
  bounceR: number;
  bounceG: number;
  bounceB: number;
  bleedR: number;
  bleedG: number;
  bleedB: number;
  sunLum: number;
  targetExposure: number;
}

export type HandoffAgentId = 'GDD' | 'Asset' | 'Code' | 'QA';

export type HandoffMachineState =
  | 'INIT'
  | 'GDD_SYNTHESIS'
  | 'GDD_VERIFY'
  | 'ASSET_GENERATION'
  | 'ASSET_VERIFY'
  | 'CODE_INTEGRATION'
  | 'CODE_VERIFY'
  | 'FEEDBACK_REPAIR'
  | 'BUILD_READY'
  | 'BUILD_BLOCKED';

export type AgentProtocolMessageType =
  | 'HANDOFF'
  | 'VALIDATION_PASS'
  | 'VALIDATION_FAIL'
  | 'REPAIR_REQUEST';

export interface AgentProtocolEnvelope<TPayload = Record<string, unknown>> {
  messageId: string;
  protocolVersion: 'QOLBU-HANDOFF-v1.0';
  correlationId: string;
  sequence: number;
  fromAgent: HandoffAgentId;
  toAgent: HandoffAgentId;
  stateAtEmit: HandoffMachineState;
  messageType: AgentProtocolMessageType;
  contractHash: string;
  timestamp: string;
  payload: TPayload;
}

export interface HandoffGateCheck {
  id: string;
  stage: 'GDD' | 'Asset' | 'Code' | 'QA';
  label: string;
  passed: boolean;
  blocking: boolean;
  detail: string;
  remediation?: string;
}

export interface HandoffStageReport {
  stage: 'GDD' | 'Asset' | 'Code' | 'QA';
  enterState: HandoffMachineState;
  verifyState: HandoffMachineState;
  status: 'verified' | 'repaired' | 'blocked';
  contractHash: string;
  checks: HandoffGateCheck[];
  durationMs: number;
}

export interface MultiAgentHandoffReport {
  protocolVersion: 'QOLBU-HANDOFF-v1.0';
  correlationId: string;
  currentState: HandoffMachineState;
  stateTrace: HandoffMachineState[];
  buildBlocked: boolean;
  blockingReasons: string[];
  repairAttempts: number;
  maxRepairAttempts: number;
  designTokenHash: string;
  stateChecksum: string;
  verifiedAt: string;
  stages: HandoffStageReport[];
  envelopes: AgentProtocolEnvelope[];
}

export type CreativeSpecVariant = 'balanced' | 'wild' | 'safe';

export interface CreativeSpecV2Audit {
  variant: CreativeSpecVariant;
  protagonistName: string;
  soulScore: number;
  sacredRules: string[];
  quotedDialogues: string[];
  openAmbiguities: string[];
  technicalCompromises: string[];
  genresDetected: string[];
}

export interface QuarantineValidationResult<T = unknown> {
  ok: boolean;
  data: T | null;
  error: string | null;
  depth: number;
  byteLength: number;
  flaggedPatterns: string[];
}

export interface PowerSaveTelemetryState {
  powerSave: boolean;
  lowFpsAccumMs: number;
  targetFps: number;
  particleBudget: number;
  shadowsEnabled: boolean;
  reason: string | null;
}

export type AgentQueueTaskStatus =
  | 'queued'
  | 'running'
  | 'awaiting_qa'
  | 'qa_validated'
  | 'qa_rejected'
  | 'compiled'
  | 'blocked';

export interface AgentTaskQueueItem {
  taskId: string;
  order: number;
  agentName: 'GDD Agent' | 'Asset Agent' | 'Logic Agent' | 'QA Agent' | 'Compiler Agent';
  stage: 'gdd' | 'asset' | 'logic' | 'qa_validation' | 'compile';
  status: AgentQueueTaskStatus;
  dependsOnTaskIds: string[];
  deliverableSummary: string;
  qaChecks: Array<{ name: string; passed: boolean; detail: string }>;
  durationMs: number;
}

export interface MultiAgentTaskQueueReport {
  queueId: string;
  compileUnlocked: boolean;
  blockedByQa: boolean;
  blockingReasons: string[];
  tasks: AgentTaskQueueItem[];
  logicToQaAudit: {
    fsmValid: boolean;
    buildAuditorClean: boolean;
    qvm13Verified: boolean;
    logicTestsPassedCount: number;
    logicTestsTotalCount: number;
    fuzzBlockedCount: number;
    zeroBugIntegrityScore: number;
  };
  executedAt: string;
}

export interface MobilePerformancePdfModel {
  title: string;
  genre: string;
  branch: string;
  targetDevice: string;
  generatedAt: string;
  cpuMs: number;
  gpuMs: number;
  fps: number;
  drawCalls: number;
  triangles: number;
  memoryBreakdownMb: {
    textures: number;
    meshes: number;
    audio: number;
    runtime: number;
    total: number;
    warningCap: number;
    hardCap: number;
  };
  binaryOptimizationSummary: string[];
  taskQueueIntegrityLabel: string;
}

export type MasterSubsystemId = 'gdd_generator' | 'asset_pipeline' | 'logic_agents';

export interface MasterTaskDispatchRecord {
  taskId: string;
  subsystem: MasterSubsystemId;
  agentLabel: string;
  wave: 1 | 2 | 3;
  priority: 'critical' | 'high';
  status: 'completed' | 'auto_repaired' | 'blocked';
  inputChecksum: string;
  outputChecksum: string;
  deliverableSummary: string;
  durationMs: number;
}

export interface MasterConsistencyCheck {
  id: string;
  modulePair: string;
  invariant: string;
  passed: boolean;
  autoRepaired: boolean;
  detail: string;
}

export interface MasterOrchestrationSnapshot {
  controllerId: string;
  controllerVersion: 'QOLBU-MASTER-v13.4';
  status: 'synchronized' | 'repaired' | 'drift_blocked';
  stateConsistent: boolean;
  driftDetectedCount: number;
  driftRepairedCount: number;
  masterIntegritySeal: string;
  designTokenHash: string;
  stateChecksum: string;
  tasks: MasterTaskDispatchRecord[];
  consistencyChecks: MasterConsistencyCheck[];
  blockingReasons: string[];
  syncedAt: string;
}

export interface DeprecatedCodeFinding {
  id: string;
  file: string;
  line: number;
  api: string;
  severity: 'warning' | 'error';
  replacement: string;
  snippet: string;
}

export interface DeprecatedCodeScanReport {
  clean: boolean;
  errorCount: number;
  warningCount: number;
  scannedFiles: number;
  findings: DeprecatedCodeFinding[];
}

export type CrashLogSource =
  | 'runtime_error'
  | 'unhandled_rejection'
  | 'error_boundary'
  | 'build_failure'
  | 'cicd_gate';

export interface CrashLogEntry {
  id: string;
  source: CrashLogSource;
  severity: 'warning' | 'error' | 'critical';
  versionTag: string;
  message: string;
  stack: string;
  context: string;
  notified: boolean;
  resolved: boolean;
  timestamp: string;
}

export interface GeneratedGameLibraryItem {
  id: string;
  title: string;
  genre: string;
  projectionMode: ProjectionMode;
  variationSeed: number;
  variationTag: string;
  prompt: string;
  createdAt: string;
  project: StudioProjectState;
}

export type Top100EngineCategory =
  | 'aaa_3d'
  | 'oss_3d_webgl'
  | 'indie_2d_mobile'
  | 'html5_micro'
  | 'rpg_narrative'
  | 'voxel_fantasy_native';

export interface Top100CraftPillars {
  graphicsArt: string;
  audiovisual: string;
  storyPlot: string;
  gameMechanics: string;
  uiUx: string;
  ioPersistence: string;
  aiArchitecture: string;
}

export interface Top100EngineEntry {
  rank: number;
  id: string;
  name: string;
  category: Top100EngineCategory;
  platforms: Array<'Desktop' | 'Mobile' | 'Web' | 'Console'>;
  dimensions: '2D' | '2.5D' | '3D' | '2D/2.5D' | '2D/3D' | '3D/2D' | '2D/2.5D/3D';
  primaryLang: string;
  license: string;
  mobileFootprintScore: number; // 1 (heavy desktop) .. 10 (ultra-light mobile / Itel A70 ready)
  desktopPowerScore: number; // 1 .. 10
  renderPipeline: string;
  formatsSupported: string[];
  flagshipShippedTrait: string;
  mungilAdapterStrategy: string;
}

export interface UniversalAssetAdapterEntry {
  sourceFamily: string;
  extensions: string[];
  targetQolbuModule: 'Mesh/LOD' | 'VirtualTexture/Atlas' | 'AudioPool' | 'FSM/Bytecode' | 'Scene/Map';
  normalizationRule: string;
  mobileBudgetGuard: string;
}

export interface Top100EngineMatchScore {
  engine: Top100EngineEntry;
  fitScore: number; // 0 .. 100
  mobileFit: number;
  desktopFit: number;
  extractedPattern: string;
}

export interface Top100EngineResearchReport {
  researchId: string;
  promptQuery: string;
  targetDeviceMode: 'mobile_low_entry' | 'desktop_ultra' | 'cross_platform';
  dimensionMode: ProjectionMode;
  enginesScanned: number;
  topMatchedEngines: Top100EngineMatchScore[];
  synthesizedCraftPillars: Top100CraftPillars;
  compatibleAdapters: UniversalAssetAdapterEntry[];
  efficiencyGainSummary: string;
  recommendedRuntimeOverrides: Partial<GameRuntimeConfig>;
  generatedAt: string;
}

export type FormalAgentRoleId =
  | 'GDD_GENERATOR'
  | 'STYLE_BIBLE'
  | 'CODE_GEN_LOGIC'
  | 'CODE_GEN_RENDER'
  | 'CODE_GEN_PLATFORM'
  | 'SYNC_COORDINATOR'
  | 'QA_VERIFIER';

export type FormalPipelineStageId =
  | 'gdd_generation'
  | 'style_bible_lock'
  | 'asset_adaptation'
  | 'code_generation'
  | 'qa_verification'
  | 'sync_barrier';

export type FormalProtocolIntent =
  | 'EMIT_GDD_CONTRACT'
  | 'LOCK_DESIGN_TOKENS'
  | 'BIND_ENGINE_ADAPTER'
  | 'EMIT_FSM_AND_BYTECODE'
  | 'SYNC_BARRIER_COMMIT'
  | 'DRIFT_REJECT'
  | 'AUTO_REPAIR_ACK';

export interface FormalProtocolPacket {
  messageId: string;
  protocolVersion: 'QOLBU-MAP-v14.0';
  correlationId: string;
  sequence: number;
  stage: FormalPipelineStageId;
  sender: FormalAgentRoleId;
  receiver: FormalAgentRoleId;
  intent: FormalProtocolIntent;
  topic: string;
  payloadHash: string;
  designTokenHash: string;
  requiresAck: boolean;
  ackReceived: boolean;
  latencyMs: number;
  summary: string;
  timestamp: string;
}

export interface SyncStageInvariantCheck {
  id: string;
  stagePair: string;
  invariant: string;
  passed: boolean;
  autoRepaired: boolean;
  blocking: boolean;
  detail: string;
}

export interface EventDrivenSyncSnapshot {
  syncId: string;
  protocolVersion: 'QOLBU-MAP-v14.0';
  correlationId: string;
  barrierSealed: boolean;
  designTokenHash: string;
  stateChecksum: string;
  engineResearchSeal: string;
  driftDetectedCount: number;
  driftRepairedCount: number;
  activeTopics: string[];
  invariants: SyncStageInvariantCheck[];
  lastCommittedAt: string;
}

export interface FormalMultiAgentPipelineResult {
  protocolVersion: 'QOLBU-MAP-v14.0';
  status: 'barrier_sealed' | 'repaired_and_sealed' | 'blocked';
  blockedReasons: string[];
  packets: FormalProtocolPacket[];
  syncSnapshot: EventDrivenSyncSnapshot;
  engineResearch: Top100EngineResearchReport;
  protocolSpecMarkdown: string;
}

export type PipelineProtocolRoleName =
  | 'GDD Generator'
  | 'Style Bible'
  | 'Code Execution'
  | 'Quality Assurance';

export interface PipelineProtocolHop {
  sequence: number;
  from: PipelineProtocolRoleName;
  to: PipelineProtocolRoleName;
  topic: string;
  channel: NonNullable<EventBusMessage['channel']>;
  latencyMs: number;
  designTokenHash: string;
  payloadSummary: string;
  validated: boolean;
}

export interface EventDrivenPipelineArchitectureTrace {
  architectureId: string;
  protocolVersion: 'QOLBU-EDP-v13.5';
  correlationId: string;
  designTokenHash: string;
  styleBibleConsistent: boolean;
  totalLatencyMs: number;
  feedbackRounds: number;
  autoRepairedIssues: string[];
  finalStatus: 'converged' | 'repaired' | 'blocked';
  roles: Array<{
    role: PipelineProtocolRoleName;
    alias: string;
    subscribedTopics: string[];
    publishedTopic: string;
    checksum: string;
    status: 'verified' | 'repaired' | 'blocked';
  }>;
  hops: PipelineProtocolHop[];
}

export type CreativeCrestStyle = 'blade_fin' | 'twin_horns' | 'halo_crown' | 'hood_crest';
export type CreativeWeaponStyle = 'katana_arc' | 'twin_glaive' | 'pulse_halberd' | 'runic_gauntlet';
export type CreativeNpcBtPolicy =
  | 'rush_ambush'
  | 'spiral_feint'
  | 'kiting_orbit'
  | 'siege_volley'
  | 'phase_stalker';
export type CreativeNpcSilhouette = 'spiked_octa' | 'twin_blade' | 'monolith_spire' | 'razor_wing';
export type CreativeObjectiveVariant =
  | 'shard_harvest'
  | 'relic_purge'
  | 'beacon_overcharge'
  | 'chrono_ascension';
export type CreativeHudStyle = 'tactical_corners' | 'imperial_crest' | 'cyber_rail';
export type CreativeVitalityShape = 'pentagon' | 'diamond' | 'hexagon' | 'chevron';
export type CreativeDashStyle = 'flash_blink' | 'aegis_parry' | 'kinetic_ram';
export type CreativePillarSilhouette = 'octagonal_obelisk' | 'stepped_monolith' | 'twisted_spire';
export type CreativeFloorPattern = 'hex_tiles' | 'basalt_slabs' | 'circuit_grid' | 'sandstone_blocks';
export type CreativeLeadWaveform = 'triangle' | 'sawtooth' | 'square' | 'sine';

export interface CreativeCharacterDna {
  heroName: string;
  archetypeTitle: string;
  heightScale: number;
  shoulderScale: number;
  crestStyle: CreativeCrestStyle;
  weaponStyle: CreativeWeaponStyle;
  armorHex: string;
  trimHex: string;
  capeHex: string;
  coreHex: string;
  passivePerk: string;
}

export interface CreativeNpcArchetypeDna {
  id: string;
  displayName: string;
  role: 'chaser' | 'flanker' | 'turret';
  btPolicy: CreativeNpcBtPolicy;
  silhouette: CreativeNpcSilhouette;
  hullHex: string;
  glowHex: string;
  scale: number;
  speedMul: number;
  flankAngleDeg: number;
  kiteRadius: number;
  telegraphSec: number;
  cooldownSec: number;
  aggression: number;
  burstCount: number;
}

export interface CreativeGameplayDna {
  objectiveVariant: CreativeObjectiveVariant;
  objectiveNoun: string;
  activeMutatorId: string;
  activeMutatorLabel: string;
  mutatorEffectSummary: string;
  pickupRadius: number;
  parryHealHp: number;
  bonusScorePerPickup: number;
}

export interface CreativeUiDna {
  hudStyle: CreativeHudStyle;
  vitalityShape: CreativeVitalityShape;
  badgeTitle: string;
  oracleLines: string[];
}

export interface CreativeAiDirectorDna {
  attackTokenCap: 1 | 2 | 3;
  wavePacingMode: 'escalating_ambush' | 'tactical_cadence' | 'relentless_pressure';
  aggressionScale: number;
  feintProbability: number;
  coordinationSummary: string;
}

export interface CreativeIoControlDna {
  profileName: string;
  coyoteMs: number;
  inputBufferMs: number;
  dashStyle: CreativeDashStyle;
  dashCooldownSec: number;
  cameraRigLabel: string;
}

export interface CreativeGraphicDna {
  biomeLabel: string;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  lumenGiIntensity: number;
  pillarSilhouette: CreativePillarSilhouette;
  floorPattern: CreativeFloorPattern;
}

export interface CreativeArtSpriteDna {
  styleVariant: SpriteStyleKind;
  faceShape: SpriteFaceShape;
  expression: SpriteExpression;
  hairStyle: SpriteDrawingBrief['hairStyle'];
  hairColorHex: string;
  eyeColorHex: string;
  outfitColorHex: string;
  skinToneHex: string;
  ditherEnabled: boolean;
  paletteMoodName: string;
}

export interface CreativeMusicDna {
  euclideanPulses: number;
  euclideanSteps: number;
  euclideanRotation: number;
  euclideanPattern: number[];
  markovSeed: number;
  melodyMotif: number[];
  leadWaveform: CreativeLeadWaveform;
  bassWaveform: 'sine' | 'triangle';
  harmonicIntervalRatio: number;
  swingPct: number;
  grooveLabel: string;
}

export interface CreativeAudiovisualDna {
  hitstopMs: number;
  cameraTraumaScale: number;
  particleBurstCount: number;
  waterCausticsStrength: number;
  chaosClothWind: number;
  sfxPitchShift: number;
  hdrBloomStrength: number;
}

export interface CreativePhysicsDna {
  physicsArchetypeLabel: string;
  gravity: number;
  moveSpeed: number;
  jumpForce: number;
  dashMultiplier: number;
  airControlFactor: number;
  staminaRegenPerSec: number;
  knockbackForce: number;
}

export interface CreativeMechanicsDna {
  primaryVerb: string;
  secondaryVerb: string;
  synergyComboLabel: string;
  mechanicsTags: string[];
}

export interface CreativeGameDna {
  dnaId: string;
  creativeSeed: number;
  noveltyDistanceScore: number;
  promptThemeInspiration: string;
  character: CreativeCharacterDna;
  npcs: CreativeNpcArchetypeDna[];
  gameplay: CreativeGameplayDna;
  ui: CreativeUiDna;
  ai: CreativeAiDirectorDna;
  io: CreativeIoControlDna;
  graphic: CreativeGraphicDna;
  art: CreativeArtSpriteDna;
  music: CreativeMusicDna;
  audiovisual: CreativeAudiovisualDna;
  physics: CreativePhysicsDna;
  mechanics: CreativeMechanicsDna;
}




