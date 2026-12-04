import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Code2,
  Compass,
  Download,
  FileText,
  GitMerge,
  Lock,
  Mic,
  MicOff,
  Palette,
  Play,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { Cpu, Layers, Plug } from 'lucide-react';
import { downloadDataUrl, downloadTextFile, sanitizeSlug } from '../engine/ioUtils';
import {
  MUNGIL_ECOSYSTEM_CONNECTORS,
  buildConnectorSyncPayload,
  getLocalAiSelfLearningState,
  runLocalAiSelfLearningCycle,
  runUnifiedOrchestrationStateMachine,
  synthesizeLocalFreeTierAi,
} from '../engine/localAiEngine';
import {
  generateSpriteAtlas512,
  renderPixelSpriteBuffer,
  renderSurfaceToHtmlCanvas,
} from '../engine/pixelSpriteEngine';
import { runMasterOrchestrationController } from '../engine/masterOrchestrator';
import { runFormalMultiAgentPipeline } from '../engine/multiAgentProtocol';
import {
  buildMultiAgentArchitectureBlueprint,
  generatePlayableHtml5Export,
  runEventDrivenTriadOrchestration,
  runMultiAgentTaskQueuePipeline,
} from '../engine/studioPipeline';
import type {
  AudioScaleId,
  CreativeSpecVariant,
  EcosystemConnectorId,
  EventDrivenPipelineArchitectureTrace,
  FormalMultiAgentPipelineResult,
  GameRuntimeConfig,
  GeneratedGameLibraryItem,
  MasterOrchestrationSnapshot,
  ProjectionMode,
  SpritePoseKind,
  StudioProjectState,
  StudioTriadRole,
} from '../engine/types';

interface DirectorGddPanelProps {
  project: StudioProjectState;
  projectionMode: ProjectionMode;
  onProjectionChange: (mode: ProjectionMode) => void;
  onUpdateRuntimeConfig?: (next: GameRuntimeConfig) => void;
  onGenerateFromPrompt: (prompt: string, customTitle?: string) => Promise<void>;
  onSelectPromptVariant?: (variant: CreativeSpecVariant) => void;
  onToggleAgentApproval: (agentId: string) => void;
  onSyncRound: () => void;
  onRunAll18Agents: () => void;
  onTriggerFeedbackCycle?: () => void;
  onJumpToSandbox: () => void;
  onInstantPlay?: () => void;
  generatedLibrary?: GeneratedGameLibraryItem[];
  onPlayLibraryGame?: (item: GeneratedGameLibraryItem) => void;
  onEditLibraryGame?: (item: GeneratedGameLibraryItem) => void;
  isGenerating: boolean;
  aiNotice: string | null;
}

const PROMPT_TEMPLATES = [
  {
    label: 'Cyber-Nusantara 3D Action',
    title: 'Garuda Obsidian',
    prompt: 'Cyber-Nusantara 3D action platformer with parkour dash parry, 6 floating temple shards, and Itel A70 30Hz optimization.',
  },
  {
    label: '2.5D Isometric Tactical',
    title: 'Sentinel Protocol',
    prompt: 'Isometric 2.5D tactical mech skirmish with 3 AI archetypes, cover pillars, destructible shields, and 16-voice cyber audio.',
  },
  {
    label: 'Pseudo-3D Synth Drift',
    title: 'Archipelago Drift',
    prompt: 'Pseudo-3D fake-3d coastal arcade racing with 8 speed checkpoints, dynamic mist, and Android 5+ APK release.',
  },
  {
    label: 'Retro 2D Top-Down',
    title: 'Labyrinth Keeper',
    prompt: 'Retro 2D top-down pixel survival dungeon with 5 relic shards, stealth fog, and low-RAM mobile controls.',
  },
];

export const DirectorGddPanel: React.FC<DirectorGddPanelProps> = ({
  project,
  projectionMode,
  onProjectionChange,
  onUpdateRuntimeConfig,
  onGenerateFromPrompt,
  onSelectPromptVariant,
  onToggleAgentApproval,
  onSyncRound,
  onRunAll18Agents,
  onTriggerFeedbackCycle,
  onJumpToSandbox,
  onInstantPlay,
  generatedLibrary,
  onPlayLibraryGame,
  onEditLibraryGame,
  isGenerating,
  aiNotice,
}) => {
  const [promptInput, setPromptInput] = useState(project.brief.prompt);
  const [titleInput, setTitleInput] = useState(project.brief.title);
  const [compareMode, setCompareMode] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(true);
  const [activeDocTab, setActiveDocTab] = useState<'agents' | 'blueprint' | 'gdd' | 'style' | 'techdocs' | 'playable'>('agents');
  const [selectedPodFilter, setSelectedPodFilter] = useState<'all' | 'GDD' | 'Assets' | 'Code' | 'QA'>('all');
  const [triadFilter, setTriadFilter] = useState<'all' | StudioTriadRole>('all');
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [selectedConnectorId, setSelectedConnectorId] = useState<EcosystemConnectorId>('figma');
  const [localAiQuery, setLocalAiQuery] = useState('');
  const [curateRefTitle, setCurateRefTitle] = useState('');
  const [learningState, setLearningState] = useState(() => getLocalAiSelfLearningState());
  const [spriteAnimKind, setSpriteAnimKind] = useState<SpritePoseKind>('idle');
  const [spriteFrameIdx, setSpriteFrameIdx] = useState(0);
  const [manualMasterSnapshot, setManualMasterSnapshot] = useState<MasterOrchestrationSnapshot | null>(null);
  const [manualEdpTrace, setManualEdpTrace] = useState<EventDrivenPipelineArchitectureTrace | null>(null);
  const [manualFormalPipeline, setManualFormalPipeline] = useState<FormalMultiAgentPipelineResult | null>(null);
  const spriteCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setPromptInput(project.brief.prompt);
    setTitleInput(project.brief.title);
    setLearningState(getLocalAiSelfLearningState());
    setManualMasterSnapshot(null);
    setManualEdpTrace(null);
    setManualFormalPipeline(null);
  }, [project.brief.prompt, project.brief.title]);

  const playableHtml = useMemo(() => generatePlayableHtml5Export(project), [project]);
  const blueprint = useMemo(() => buildMultiAgentArchitectureBlueprint(project), [project]);
  const edpTrace = useMemo(
    () => manualEdpTrace ?? runEventDrivenTriadOrchestration(project).trace,
    [manualEdpTrace, project]
  );
  const taskQueue = useMemo(
    () => project.taskQueueReport ?? runMultiAgentTaskQueuePipeline(project),
    [project]
  );
  const masterSnapshot = useMemo(
    () =>
      manualMasterSnapshot ??
      project.masterSnapshot ??
      runMasterOrchestrationController(project, { allowAutoRepair: true }).snapshot,
    [manualMasterSnapshot, project]
  );
  const formalProtocol = useMemo(
    () =>
      manualFormalPipeline ??
      project.formalProtocolResult ??
      runFormalMultiAgentPipeline(project, { allowAutoRepair: true }).result,
    [manualFormalPipeline, project]
  );
  const fallbackUnified = useMemo(
    () =>
      project.unifiedOrchestration && project.layerDispatch
        ? {
            orchestrationState: project.unifiedOrchestration,
            layerDispatch: project.layerDispatch,
          }
        : runUnifiedOrchestrationStateMachine(project),
    [project]
  );
  const spriteAtlas = useMemo(
    () =>
      generateSpriteAtlas512(project.spriteBrief ?? project.brief.prompt, {
        styleBible: project.styleBible,
        creativeArt: project.creativeDna?.art,
      }),
    [project.spriteBrief, project.brief.prompt, project.styleBible, project.creativeDna?.art]
  );
  const connectorSync = useMemo(
    () => buildConnectorSyncPayload(selectedConnectorId, project),
    [selectedConnectorId, project]
  );
  const localAiResult = useMemo(
    () => synthesizeLocalFreeTierAi(localAiQuery.trim() || project.brief.prompt),
    [localAiQuery, project.brief.prompt, learningState.cycleCount]
  );

  useEffect(() => {
    const canvas = spriteCanvasRef.current;
    if (!canvas) return;
    const totalFrames = spriteAnimKind === 'idle' ? 2 : spriteAnimKind === 'attack' ? 3 : 4;
    const { surface } = renderPixelSpriteBuffer(spriteAtlas.brief, {
      animKind: spriteAnimKind,
      frameIndex: spriteFrameIdx % totalFrames,
      totalFrames,
    });
    renderSurfaceToHtmlCanvas(surface, canvas);
  }, [spriteAtlas.brief, spriteAnimKind, spriteFrameIdx]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onGenerateFromPrompt(promptInput, titleInput);
  };

  const toggleVoicePrompt = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1] || '';
          if (!base64) return;
          setTranscribing(true);
          try {
            const res = await fetch('/api/ai/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64, mimeType: blob.type || 'audio/webm' }),
            });
            if (res.ok) {
              const data = (await res.json()) as { transcript?: string };
              if (data.transcript) {
                setPromptInput((prev) => (prev ? `${prev} ${data.transcript}` : data.transcript!));
                setVoiceError(null);
              }
            } else {
              setVoiceError('Voice transcription unavailable — type or pick a template.');
            }
          } catch {
            setVoiceError('Network error transcribing voice prompt.');
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setVoiceError(null);
    } catch {
      setRecording(false);
      setVoiceError('Microphone access denied or unavailable in this browser.');
    }
  };

  const downloadMarkdownDocs = () => {
    downloadTextFile(
      project.techDocsMd,
      `${sanitizeSlug(project.brief.title)}-tech-docs.md`,
      'text/markdown;charset=utf-8'
    );
  };

  const downloadPlayableHtml = () => {
    downloadTextFile(
      playableHtml,
      `${sanitizeSlug(project.brief.title)}-playable.html`,
      'text/html;charset=utf-8'
    );
  };

  const approvedCount = project.agents.filter((a) => a.approved).length;
  const orch = project.orchestration;

  return (
    <div className="space-y-6">
      {/* Prompt-to-AAA Studio Generator */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Pipeline V2 · Event-Driven 18-Agent Feedback Loop
            </p>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              One-Prompt AAA Game Studio Generator
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCompareMode((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            {compareMode ? 'Hide Comparison' : 'Standard Prompt vs AAA Pipeline'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          <div className="md:col-span-1">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Project Title
            </label>
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="e.g., Aetherfall Sanctuary"
              className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-1">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Dimension Mode
            </label>
            <select
              aria-label="Target Dimension Mode"
              value={projectionMode}
              onChange={(e) => onProjectionChange(e.target.value as ProjectionMode)}
              className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-xs font-medium text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
            >
              <option value="3d_pbr">3D PBR Stylized</option>
              <option value="2.5d_isometric">2.5D Isometric</option>
              <option value="pseudo_3d">Pseudo-3D / Fake-3D</option>
              <option value="2d_flat">2D Top-Down</option>
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Natural Language Game Prompt
            </label>
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Describe genre, mechanics, visual mood, and target device..."
                className="flex-1 min-w-[200px] h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={toggleVoicePrompt}
                className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 text-xs font-medium ${
                  recording
                    ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {recording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {transcribing ? 'Transcribing...' : recording ? 'Stop Mic' : 'Voice'}
              </button>
              <button
                type="submit"
                disabled={isGenerating}
                data-testid="run-aaa-pipeline-btn"
                className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-amber-500 px-5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isGenerating ? 'Synthesizing...' : 'Run AAA Pipeline'}
              </button>
              <button
                type="button"
                disabled={isGenerating}
                data-testid="regenerate-variant-btn"
                onClick={() => void onGenerateFromPrompt(promptInput, undefined)}
                title="Generate a fresh non-identical game topology, seed, palette hue & physics from the same prompt"
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-amber-500/50 bg-amber-500/12 px-3.5 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 disabled:opacity-60"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Fresh Variant
              </button>
            </div>
          </div>
        </div>

        <div
          data-testid="active-variation-strip"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 font-mono text-[11px]"
        >
          <span className="text-slate-600 dark:text-slate-300">
            Variation Seed:{' '}
            <strong className="text-amber-600 dark:text-amber-400 tabular-nums">
              0x{(project.runtimeConfig.variationSeed ?? 0x13579bdf).toString(16).toUpperCase()}
            </strong>{' '}
            · Topology:{' '}
            <strong className="text-sky-600 dark:text-sky-400">
              {(project.runtimeConfig.layoutTopology ?? 'ring_sanctuary').replace(/_/g, ' ')}
            </strong>{' '}
            · Camera:{' '}
            <strong data-testid="strip-camera-preset" className="text-indigo-600 dark:text-indigo-400">
              {project.runtimeConfig.cameraPreset ?? 'third_person'}
            </strong>{' '}
            · Biome:{' '}
            <strong data-testid="strip-scene-biome" className="text-teal-600 dark:text-teal-400">
              {project.runtimeConfig.sceneBiome ?? 'sanctuary_obsidian'}
            </strong>
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
            {project.runtimeConfig.variationTag ?? 'Adaptive Seed'} · Move {project.runtimeConfig.moveSpeed} m/s · {project.runtimeConfig.audioTempoBpm} BPM
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Style &amp; Genre Presets:</span>
            {PROMPT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.title}
                type="button"
                onClick={() => {
                  setTitleInput(tpl.title);
                  setPromptInput(tpl.prompt);
                }}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1 text-slate-700 dark:text-slate-200 hover:border-amber-500"
              >
                {tpl.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCustomizerOpen((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-amber-500"
            >
              <Sliders className="h-3.5 w-3.5 text-amber-500" />
              {customizerOpen ? 'Hide Dev Mechanics' : 'Edit Mechanics'}
            </button>
            {onInstantPlay && (
              <button
                type="button"
                data-testid="instant-play-btn"
                onClick={onInstantPlay}
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Zap className="h-3.5 w-3.5" />
                1-Click Instant Play
              </button>
            )}
          </div>
        </div>

        {customizerOpen && onUpdateRuntimeConfig && (
          <div
            data-testid="dev-mechanics-customizer"
            className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 text-xs"
          >
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-slate-500 tabular-nums">
                Move ({project.runtimeConfig.moveSpeed} m/s)
              </span>
              <input
                type="range"
                min={4}
                max={14}
                step={0.5}
                value={project.runtimeConfig.moveSpeed}
                onChange={(e) =>
                  onUpdateRuntimeConfig({ ...project.runtimeConfig, moveSpeed: Number(e.target.value) })
                }
                className="w-full accent-amber-500"
              />
            </label>
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-slate-500 tabular-nums">
                Enemy ({project.runtimeConfig.enemySpeed} m/s)
              </span>
              <input
                type="range"
                min={1.5}
                max={6.5}
                step={0.2}
                value={project.runtimeConfig.enemySpeed}
                onChange={(e) =>
                  onUpdateRuntimeConfig({ ...project.runtimeConfig, enemySpeed: Number(e.target.value) })
                }
                className="w-full accent-rose-500"
              />
            </label>
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-slate-500 tabular-nums">
                Shards ({project.runtimeConfig.shardCount})
              </span>
              <input
                type="range"
                min={3}
                max={8}
                step={1}
                value={project.runtimeConfig.shardCount}
                onChange={(e) =>
                  onUpdateRuntimeConfig({ ...project.runtimeConfig, shardCount: Number(e.target.value) })
                }
                className="w-full accent-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-slate-500 tabular-nums">
                Tempo ({project.runtimeConfig.audioTempoBpm} BPM)
              </span>
              <input
                type="range"
                min={72}
                max={164}
                step={2}
                value={project.runtimeConfig.audioTempoBpm}
                onChange={(e) =>
                  onUpdateRuntimeConfig({ ...project.runtimeConfig, audioTempoBpm: Number(e.target.value) })
                }
                className="w-full accent-sky-500"
              />
            </label>
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-slate-500">Audio Scale</span>
              <select
                value={project.runtimeConfig.audioScale}
                onChange={(e) =>
                  onUpdateRuntimeConfig({ ...project.runtimeConfig, audioScale: e.target.value as AudioScaleId })
                }
                className="h-7 w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 text-[11px]"
              >
                <option value="pentatonic">Pentatonic</option>
                <option value="cyber_minor">Cyber Minor</option>
                <option value="heroic_major">Heroic Major</option>
                <option value="tension_phrygian">Phrygian</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-slate-500">Sky / Ground</span>
              <div className="flex gap-1.5">
                <input
                  aria-label="Sky Color Hex"
                  type="color"
                  value={project.runtimeConfig.skyHex}
                  onChange={(e) =>
                    onUpdateRuntimeConfig({ ...project.runtimeConfig, skyHex: e.target.value.toUpperCase() })
                  }
                  className="h-7 w-full cursor-pointer rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                />
                <input
                  aria-label="Ground Color Hex"
                  type="color"
                  value={project.runtimeConfig.groundHex}
                  onChange={(e) =>
                    onUpdateRuntimeConfig({ ...project.runtimeConfig, groundHex: e.target.value.toUpperCase() })
                  }
                  className="h-7 w-full cursor-pointer rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
            </label>
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-slate-500">Focal Accent</span>
              <input
                aria-label="Focal Accent Hex"
                type="color"
                value={project.runtimeConfig.accentHex}
                onChange={(e) =>
                  onUpdateRuntimeConfig({ ...project.runtimeConfig, accentHex: e.target.value.toUpperCase() })
                }
                className="h-7 w-full cursor-pointer rounded border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </label>
          </div>
        )}

        {(voiceError || aiNotice) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {voiceError && <span className="text-rose-500">{voiceError}</span>}
            {aiNotice && <span className="ml-auto text-sky-600 dark:text-sky-400">{aiNotice}</span>}
          </div>
        )}
      </form>

      {/* Non-Blocking Multi-Agent Generation Loading Screen */}
      {isGenerating && (
        <div
          role="status"
          data-testid="generation-loading-screen"
          className="rounded-2xl border border-amber-500/60 bg-amber-500/10 p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-amber-500" />
              <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Generating Unique Game Build via Event-Driven Multi-Agent Pipeline...
              </span>
            </div>
            <span className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
              Non-Blocking Synthesis
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
            {[
              { step: '1. GDD Generator', detail: 'Core Loop & Pillars' },
              { step: '2. Style Bible', detail: '60-30-10 & Sprite Atlas' },
              { step: '3. Code Execution', detail: 'FSM, Physics & Audio BPM' },
              { step: '4. Quality Assurance', detail: 'Itel A70 Budget Gate' },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-amber-500/35 bg-white/80 dark:bg-slate-950/75 p-3"
              >
                <div className="font-bold text-slate-900 dark:text-white">{item.step}</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">{item.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pustaka Game Hasil Generate (Generated Games Library) */}
      {generatedLibrary && generatedLibrary.length > 0 && (
        <div
          data-testid="generated-games-library"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
                Pustaka Game Hasil Generate · Saved Variants ({generatedLibrary.length})
              </p>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Generated Games Library — Instant Play, Mechanics Editor &amp; HTML5 Export
              </h3>
            </div>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {generatedLibrary.length} builds stored locally
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {generatedLibrary.slice(0, 6).map((item) => (
              <div
                key={item.id}
                data-testid={`library-game-card-${item.id}`}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 flex flex-col justify-between gap-2.5 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="font-bold text-amber-600 dark:text-amber-400 truncate">
                      {item.projectionMode}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      0x{item.variationSeed.toString(16).toUpperCase()}
                    </span>
                  </div>
                  <div className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.genre} · {item.variationTag}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  {onPlayLibraryGame && (
                    <button
                      type="button"
                      data-testid={`library-play-${item.id}`}
                      onClick={() => onPlayLibraryGame(item)}
                      className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
                    >
                      <Play className="h-3 w-3" />
                      Play
                    </button>
                  )}
                  {onEditLibraryGame && (
                    <button
                      type="button"
                      data-testid={`library-edit-${item.id}`}
                      onClick={() => {
                        onEditLibraryGame(item);
                        setCustomizerOpen(true);
                      }}
                      className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:border-amber-500"
                    >
                      <Sliders className="h-3 w-3 text-amber-500" />
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        generatePlayableHtml5Export(item.project),
                        `${sanitizeSlug(item.title)}-playable.html`,
                        'text/html;charset=utf-8'
                      )
                    }
                    className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-amber-500"
                  >
                    <Download className="h-3 w-3" />
                    HTML5
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Standard Prompt vs AAA Pipeline Comparison */}
      {compareMode && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-300 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50 p-4 space-y-2">
            <div className="text-xs font-mono uppercase text-slate-500">Standard Single-Prompt Output</div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Ad-hoc Unsynchronized Prototype
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
              <li>Single generic script block with unguarded state transitions & runtime GC spikes.</li>
              <li>No Style Bible contrast ratios, material roughness rules, or contact shadows.</li>
              <li>Uncapped draw calls and textures prone to OOM/thermal throttling on Itel A70.</li>
              <li>Zero automated logic test suite, technical docs, or ticket traceability.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4 space-y-2">
            <div className="text-xs font-mono uppercase text-amber-600 dark:text-amber-400">
              MungilEngine V13 AAA 18-Agent Pipeline
            </div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Production-Locked Studio Release
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200 list-disc pl-4">
              <li>18 specialist departments aligned via typed Event Bus & feedback verification loop.</li>
              <li>Complete GDD + 60-30-10 Style Bible + reachability-verified State Machine FSM.</li>
              <li>Qolbu v13.0 budgets enforced: &lt;35 draw calls, 128 SoA entities, 280MB LRU cap.</li>
              <li>Auto-updated Technical Docs, PDF telemetry report, and Android 5+ `.aab`/`.apk` pack.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Sub-Tabs for Multi-Agent / GDD / Style Bible / Tech Docs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'agents', label: `18-Agent Studio (${approvedCount}/18)`, icon: Users },
            { id: 'blueprint', label: 'Blueprint & Protocol', icon: GitMerge },
            { id: 'gdd', label: 'GDD Blueprint', icon: FileText },
            { id: 'style', label: 'Style Bible', icon: Palette },
            { id: 'techdocs', label: 'Auto Tech Docs', icon: Download },
            { id: 'playable', label: 'Playable Code (.html)', icon: Code2 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`director-tab-${tab.id}`}
                onClick={() => setActiveDocTab(tab.id as typeof activeDocTab)}
                className={`inline-flex h-10 sm:h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 text-xs font-semibold ${
                  activeDocTab === tab.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="run-all-18-agents"
            onClick={onRunAll18Agents}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Run All 18 Agents (DAG)
          </button>
          {onTriggerFeedbackCycle && (
            <button
              type="button"
              data-testid="test-self-healing-loop"
              onClick={onTriggerFeedbackCycle}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Test Self-Healing Loop
            </button>
          )}
          <button
            type="button"
            onClick={onSyncRound}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
          >
            <Play className="h-3.5 w-3.5" />
            Re-Sync Triad Loop
          </button>
          <button
            type="button"
            onClick={onJumpToSandbox}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-amber-500"
          >
            <Box className="h-3.5 w-3.5 text-amber-500" />
            Launch 3D Sandbox
          </button>
        </div>
      </div>

      {/* GameSpec v2 Creative Soul, Sacred Rules & 3-Variant Interpretation Switcher */}
      {project.creativeSpec && (
        <div
          data-testid="creative-spec-v2-card"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
                GameSpec v2 · Creative Soul, Sacred Rules &amp; Mobile Compromises
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Protagonist: <span className="font-semibold text-slate-900 dark:text-white">{project.creativeSpec.protagonistName}</span> · Soul Score:{' '}
                <span data-testid="creative-soul-score" className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {project.creativeSpec.soulScore}/100
                </span>{' '}
                · Genres: <span className="font-mono">{project.creativeSpec.genresDetected.join(', ')}</span>
              </div>
            </div>
            {onSelectPromptVariant && (
              <div className="flex items-center gap-1.5" role="group" aria-label="GameSpec Interpretation Variant">
                {(['balanced', 'wild', 'safe'] as const).map((variant) => {
                  const active = project.creativeSpec?.variant === variant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      data-testid={`variant-btn-${variant}`}
                      onClick={() => onSelectPromptVariant(variant)}
                      className={`h-8 rounded-lg px-3 text-xs font-semibold capitalize whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-amber-500 text-slate-950'
                          : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-amber-500'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1">
              <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
                Sacred Rules ({project.creativeSpec.sacredRules.length})
              </div>
              <p className="text-slate-700 dark:text-slate-200 leading-snug">
                {project.creativeSpec.sacredRules.join(' · ')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1">
              <div className="font-mono text-[11px] uppercase text-sky-600 dark:text-sky-400">
                Quoted Dialogue Hook
              </div>
              <p className="text-slate-700 dark:text-slate-200 italic leading-snug">
                &ldquo;{project.creativeSpec.quotedDialogues[0]}&rdquo;
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1">
              <div className="font-mono text-[11px] uppercase text-emerald-600 dark:text-emerald-400">
                Itel A70 Compromise Guard
              </div>
              <p className="text-slate-700 dark:text-slate-200 leading-snug">
                {project.creativeSpec.technicalCompromises[0]}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 12-Axis Top-Game-Developer Creative DNA Matrix */}
      {project.creativeDna && (
        <div
          data-testid="creative-dna-matrix"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
                12-Axis Creative Game DNA · Anti-Clone PCG ({project.creativeDna.dnaId})
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Novelty Distance:{' '}
                <span data-testid="creative-dna-novelty" className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {project.creativeDna.noveltyDistanceScore}%
                </span>{' '}
                · Hero: <span className="font-semibold text-slate-900 dark:text-white">{project.creativeDna.character.heroName}</span> ({project.creativeDna.character.archetypeTitle})
              </div>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-amber-700 dark:text-amber-300">
                {project.creativeDna.gameplay.activeMutatorLabel.toUpperCase()}
              </span>
              <span className="rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-sky-700 dark:text-sky-300">
                {project.creativeDna.music.grooveLabel}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 space-y-1">
              <div className="font-mono text-[10px] uppercase text-amber-600 dark:text-amber-400">1. Character &amp; Perk</div>
              <div className="font-semibold text-slate-900 dark:text-white truncate">{project.creativeDna.character.heroName} · {project.creativeDna.character.crestStyle.replace('_', ' ')}</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">{project.creativeDna.character.passivePerk}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 space-y-1">
              <div className="font-mono text-[10px] uppercase text-rose-600 dark:text-rose-400">2. NPC Trio &amp; AI Director</div>
              <div className="font-semibold text-slate-900 dark:text-white truncate">{project.creativeDna.npcs.map((n) => n.btPolicy.replace('_', ' ')).join(' / ')}</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">Tokens {project.creativeDna.ai.attackTokenCap} · {project.creativeDna.ai.wavePacingMode.replace(/_/g, ' ')}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 space-y-1">
              <div className="font-mono text-[10px] uppercase text-sky-600 dark:text-sky-400">3. Gameplay, Physics &amp; IO</div>
              <div className="font-semibold text-slate-900 dark:text-white truncate">{project.creativeDna.physics.physicsArchetypeLabel} ({project.creativeDna.physics.gravity}g)</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">{project.creativeDna.io.profileName} · {project.creativeDna.io.dashStyle.replace('_', ' ')}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 space-y-1">
              <div className="font-mono text-[10px] uppercase text-emerald-600 dark:text-emerald-400">4. Art, HUD &amp; Mechanics</div>
              <div className="font-semibold text-slate-900 dark:text-white truncate">{project.creativeDna.art.styleVariant.replace('_', ' ')} · {project.creativeDna.ui.vitalityShape} HUD</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">{project.creativeDna.mechanics.synergyComboLabel}</div>
            </div>
          </div>
        </div>
      )}

      {/* Event-Driven 4-Agent Synchronized Feedback Loop */}
      {orch && (
        <div
          data-testid="orchestration-feedback-loop"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
                Synchronized Event-Driven Feedback Loop · GDD Dictates Logic, Assets &amp; UI
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Rounds Executed: <span className="font-mono font-bold tabular-nums">{orch.roundsExecuted}</span> · Status:{' '}
                <span className={orch.converged ? 'font-mono font-bold text-emerald-600 dark:text-emerald-400' : 'font-mono font-bold text-amber-500'}>
                  {orch.converged ? 'CONVERGED' : 'IN REVIEW'}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(project.syncProtocol ?? orch.syncProtocol) && (
                <span
                  data-testid="sync-protocol-lock"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums"
                >
                  <Lock className="h-3 w-3" />
                  Tokens {(project.syncProtocol ?? orch.syncProtocol)!.designTokenHash} · FSM {(project.syncProtocol ?? orch.syncProtocol)!.stateChecksum} · {(project.syncProtocol ?? orch.syncProtocol)!.barrierLocked ? 'LOCKED' : 'DRIFT'}
                </span>
              )}
              {orch.autoHealedIssues.length > 0 && (
                <span className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                  Auto-Healed {orch.autoHealedIssues.length} Budget Breach
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {orch.stages.map((st, idx) => (
              <div
                key={st.id}
                className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                  st.status === 'healed'
                    ? 'border-sky-500/50 bg-sky-500/5'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    {idx + 1}. {st.name}
                  </span>
                  <span
                    className={`uppercase font-bold ${
                      st.status === 'healed'
                        ? 'text-sky-500'
                        : st.status === 'passed'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {st.status} · R{st.iteration}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {st.mappedDepartments.join(' · ')}
                </div>
                <p className="text-slate-700 dark:text-slate-200 leading-snug">{st.summary}</p>
              </div>
            ))}
          </div>

          {orch.autoHealedIssues.length > 0 && (
            <div className="rounded-xl border border-sky-500/30 bg-sky-500/8 px-3 py-2 text-[11px] text-sky-800 dark:text-sky-200">
              <span className="font-mono font-bold">QA Feedback Trace: </span>
              {orch.autoHealedIssues.join(' ')}
            </div>
          )}
        </div>
      )}

      {/* Formal Multi-Agent Handoff State Machine & Protocol Gate */}
      {project.handoffReport && (
        <div
          data-testid="handoff-state-machine-card"
          className={`rounded-2xl border p-4 space-y-3 ${
            project.handoffReport.buildBlocked
              ? 'border-rose-500/60 bg-rose-500/5'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
                {project.handoffReport.protocolVersion} · Multi-Agent Handoff State Machine (GDD → Asset → Code)
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                Correlation <span className="font-bold text-slate-900 dark:text-white">{project.handoffReport.correlationId}</span> · Repairs{' '}
                <span className="tabular-nums font-bold">
                  {project.handoffReport.repairAttempts}/{project.handoffReport.maxRepairAttempts}
                </span>
              </div>
            </div>
            <span
              data-testid="handoff-terminal-state"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold ${
                project.handoffReport.buildBlocked
                  ? 'border border-rose-500/50 bg-rose-500/15 text-rose-500'
                  : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {project.handoffReport.currentState}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
            {project.handoffReport.stateTrace.map((st, idx) => (
              <React.Fragment key={`${st}-${idx}`}>
                <span
                  className={`rounded px-2 py-0.5 border ${
                    st === 'BUILD_BLOCKED'
                      ? 'border-rose-500/60 bg-rose-500/15 text-rose-500 font-bold'
                      : st === 'BUILD_READY'
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold'
                        : st === 'FEEDBACK_REPAIR'
                          ? 'border-sky-500/50 bg-sky-500/15 text-sky-500'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {st}
                </span>
                {idx < project.handoffReport!.stateTrace.length - 1 && (
                  <span className="text-slate-400">→</span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {project.handoffReport.stages.map((stage) => (
              <div
                key={stage.stage}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="font-bold text-slate-900 dark:text-white">{stage.stage} Handoff</span>
                  <span
                    className={`uppercase font-bold ${
                      stage.status === 'blocked'
                        ? 'text-rose-500'
                        : stage.status === 'repaired'
                          ? 'text-sky-500'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {stage.status}
                  </span>
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  Contract {stage.contractHash} · {stage.durationMs}ms
                </div>
                <div className="space-y-1">
                  {stage.checks.map((chk) => (
                    <div key={chk.id} className="text-[11px] flex items-start gap-1.5">
                      <span className={chk.passed ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>
                        {chk.passed ? 'PASS' : 'FAIL'}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 leading-snug">{chk.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {project.handoffReport.buildBlocked && project.handoffReport.blockingReasons.length > 0 && (
            <div
              data-testid="handoff-blocking-alert"
              className="rounded-xl border border-rose-500/50 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 space-y-1"
            >
              <div className="font-mono text-[11px] font-bold uppercase">Build Progression Blocked</div>
              {project.handoffReport.blockingReasons.map((reason, idx) => (
                <div key={idx}>{reason}</div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono text-slate-500">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Protocol Envelopes:</span>
            {project.handoffReport.envelopes.map((env) => (
              <span
                key={env.messageId}
                className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-2 py-0.5"
              >
                #{env.sequence} {env.fromAgent}→{env.toAgent} [{env.messageType}]
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Pixel Sprite Drawing Engine v6 Live Preview (Generated Directly from Director Prompt) */}
      <div
        data-testid="director-sprite-v6-card"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
              Pixel Sprite Drawing Engine v6 · Loomis Proportions · Hue-Shifted 5-Tone Alpha RGBA
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {spriteAtlas.brief.style.replace('_', ' ')} ({spriteAtlas.frameSize}px) · {spriteAtlas.brief.faceShape} face · {spriteAtlas.brief.expression.replace('_', ' ')} · {spriteAtlas.frames.length} Atlas Frames (512×512)
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['idle', 'walk', 'attack'] as const).map((anim) => (
              <button
                key={anim}
                type="button"
                onClick={() => {
                  setSpriteAnimKind(anim);
                  setSpriteFrameIdx((idx) => idx + 1);
                }}
                className={`h-8 rounded-lg px-2.5 text-xs font-semibold capitalize whitespace-nowrap shrink-0 ${
                  spriteAnimKind === anim
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {anim}
              </button>
            ))}
            {spriteAtlas.previewDataUrlPng && (
              <button
                type="button"
                onClick={() =>
                  downloadDataUrl(
                    spriteAtlas.previewDataUrlPng,
                    `${sanitizeSlug(project.brief.title)}-sprite-${spriteAtlas.frameSize}px.png`
                  )
                }
                className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                PNG
              </button>
            )}
            {spriteAtlas.atlasDataUrlWebp && (
              <button
                type="button"
                onClick={() =>
                  downloadDataUrl(
                    spriteAtlas.atlasDataUrlWebp,
                    `${sanitizeSlug(project.brief.title)}-atlas-512.webp`
                  )
                }
                className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                Atlas WebP
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-3 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] [background-size:16px_16px] p-3">
            <canvas
              ref={spriteCanvasRef}
              data-testid="director-sprite-canvas"
              className="h-32 w-32"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1">
              <div className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">Drawing Brief</div>
              <div className="text-slate-800 dark:text-slate-200 font-medium">
                {spriteAtlas.brief.ageYears}y · {spriteAtlas.brief.gender} · {spriteAtlas.brief.headUnitsRatio}:1 Head Ratio
              </div>
              <div className="text-slate-600 dark:text-slate-400">
                Eyes: {spriteAtlas.brief.eyeColorName} · Hair: {spriteAtlas.brief.hairStyle.replace('_', ' ')} ({spriteAtlas.brief.hairColorName})
              </div>
              <div className="text-slate-600 dark:text-slate-400 truncate">
                Outfit: {spriteAtlas.brief.outfitDescription}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1">
              <div className="font-mono text-[11px] uppercase text-emerald-600 dark:text-emerald-400">
                Artist Checks ({spriteAtlas.validation.checks.filter((c) => c.passed).length}/{spriteAtlas.validation.checks.length})
              </div>
              {spriteAtlas.validation.checks.slice(0, 3).map((chk) => (
                <div key={chk.id} className="text-[11px] text-slate-700 dark:text-slate-300 truncate">
                  {chk.passed ? 'OK' : 'FIX'} · {chk.label}
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1">
              <div className="font-mono text-[11px] uppercase text-sky-600 dark:text-sky-400">
                Auto-Filled Defaults ({spriteAtlas.brief.compromises.length})
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                {spriteAtlas.brief.compromises.length > 0
                  ? spriteAtlas.brief.compromises.slice(0, 2).join(' ')
                  : 'All facial, hair, outfit & pose tokens matched directly from prompt.'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Triad Orchestration Spotlight: Creative Director · Art Lead · Lead Engineer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          {
            role: 'Creative Director' as StudioTriadRole,
            focus: 'GDD Pillars, Worldbuilding & Systems',
            detail: `${project.gdd.pillars.length} Pillars · ${project.gdd.playerVerbs.length} Player Verbs synced`,
            icon: Compass,
          },
          {
            role: 'Art Lead' as StudioTriadRole,
            focus: 'Style Bible, 60-30-10 Palette & Assets',
            detail: `${project.styleBible.palette.length} Color Tokens · Texel & Contact Shadow Rules`,
            icon: Palette,
          },
          {
            role: 'Lead Engineer' as StudioTriadRole,
            focus: 'Zero-GC SoA ECS, FSM & Itel A70 Runtime',
            detail: `${project.stateMachine.nodes.length} FSM States · Message-Bus Feedback Active`,
            icon: Code2,
          },
        ].map((triad) => {
          const Icon = triad.icon;
          const active = triadFilter === triad.role;
          return (
            <button
              key={triad.role}
              type="button"
              onClick={() => setTriadFilter((prev) => (prev === triad.role ? 'all' : triad.role))}
              className={`rounded-2xl border p-4 text-left transition-colors ${
                active
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 hover:border-amber-500/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-amber-600 dark:text-amber-400">
                  <Icon className="h-3.5 w-3.5" />
                  {triad.role}
                </span>
                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">LOCKED</span>
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">{triad.focus}</div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{triad.detail}</div>
            </button>
          );
        })}
      </div>

      {/* 18-Agent Grid + Event Bus */}
      {activeDocTab === 'agents' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Filter Triad Pod:</span>
            {(['all', 'Creative Director', 'Art Lead', 'Lead Engineer', 'Specialist'] as const).map((pod) => (
              <button
                key={pod}
                type="button"
                onClick={() => setTriadFilter(pod)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  triadFilter === pod
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                {pod === 'all' ? 'All 18 Agents' : pod}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {project.agents
                .filter((a) => triadFilter === 'all' || a.triadRole === triadFilter)
                .map((agent) => (
                  <div
                    key={agent.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400 truncate">
                          {agent.triadRole ?? agent.department}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-500">
                          {agent.latencyMs}ms
                        </span>
                      </div>
                      <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        {agent.role}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {agent.deliverableSummary}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Skills: <span className="font-mono text-slate-700 dark:text-slate-300">{agent.skills.join(' · ')}</span>
                      </div>
                      {agent.githubDna && agent.githubDna.length > 0 && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          DNA: <span className="font-mono text-sky-600 dark:text-sky-400">{agent.githubDna.join(' · ')}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 truncate">
                          {agent.qaCheck}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleAgentApproval(agent.id)}
                          className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold ${
                            agent.approved
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {agent.approved ? 'Synced' : 'Review'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            <div className="xl:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3 h-fit">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Studio Message Bus Log
                </h3>
                <span className="font-mono text-xs tabular-nums text-emerald-600 dark:text-emerald-400">
                  {project.eventBus.length} events
                </span>
              </div>
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {project.eventBus.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className={ev.channel === 'error' ? 'text-rose-500 font-semibold' : 'text-amber-600 dark:text-amber-400'}>
                        {ev.toTopic}
                      </span>
                      <span className="tabular-nums text-slate-500">
                        {(ev.channel ?? 'directive').toUpperCase()} · R{ev.round}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{ev.fromAgent}</div>
                    <p className="text-slate-600 dark:text-slate-400">{ev.payload}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Agent Architectural Blueprint & Event-Driven Sync Protocol */}
      {activeDocTab === 'blueprint' && (
        <div data-testid="multi-agent-blueprint-view" className="space-y-5">
          {/* Formal Multi-Agent Interaction Protocol & Event-Driven Sync Layer (QOLBU-MAP-v14.0) */}
          <div
            data-testid="formal-map-v14-card"
            className={`rounded-2xl border p-5 space-y-4 ${
              formalProtocol.status === 'blocked'
                ? 'border-rose-500/60 bg-rose-500/5'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
                  {formalProtocol.protocolVersion} · Event-Driven Sync Layer ({formalProtocol.syncSnapshot.correlationId}) · Seal {formalProtocol.syncSnapshot.engineResearchSeal}
                </p>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Formal Multi-Agent Interaction Protocol &amp; Cross-Engine Sync Coordinator
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                  Tokens {formalProtocol.syncSnapshot.designTokenHash} · FSM {formalProtocol.syncSnapshot.stateChecksum} · {formalProtocol.engineResearch.enginesScanned} Engines Researched ({formalProtocol.engineResearch.targetDeviceMode})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="formal-map-barrier-badge"
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold uppercase ${
                    formalProtocol.syncSnapshot.barrierSealed
                      ? formalProtocol.status === 'repaired_and_sealed'
                        ? 'border border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                        : 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border border-rose-500/50 bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {formalProtocol.syncSnapshot.barrierSealed
                    ? formalProtocol.status === 'repaired_and_sealed'
                      ? 'REPAIRED & SEALED'
                      : 'BARRIER SEALED'
                    : 'BARRIER BLOCKED'}
                </span>
                <button
                  type="button"
                  data-testid="verify-sync-barrier-btn"
                  onClick={() => {
                    const res = runFormalMultiAgentPipeline(project, { allowAutoRepair: true });
                    setManualFormalPipeline(res.result);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verify Sync Barrier
                </button>
                <button
                  type="button"
                  data-testid="test-drift-block-btn"
                  onClick={() => {
                    const driftedProj: StudioProjectState = {
                      ...project,
                      runtimeConfig: { ...project.runtimeConfig, skyHex: '#FF00AA' },
                    };
                    const blocked = runFormalMultiAgentPipeline(driftedProj, { allowAutoRepair: false });
                    setManualFormalPipeline(blocked.result);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
                >
                  Test Drift Block
                </button>
                <button
                  type="button"
                  data-testid="export-protocol-spec-btn"
                  onClick={() =>
                    downloadTextFile(
                      formalProtocol.protocolSpecMarkdown,
                      `${sanitizeSlug(project.brief.title)}-formal-protocol-v14.md`,
                      'text/markdown;charset=utf-8'
                    )
                  }
                  className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Spec (.md)
                </button>
              </div>
            </div>

            {formalProtocol.blockedReasons.length > 0 && (
              <div
                data-testid="formal-map-blocked-alert"
                className="rounded-xl border border-rose-500/50 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 space-y-1"
              >
                <div className="font-mono text-[11px] font-bold uppercase">
                  Sync Barrier Rejected Unverified Drift ({formalProtocol.blockedReasons.length})
                </div>
                {formalProtocol.blockedReasons.map((reason, idx) => (
                  <div key={idx}>{reason}</div>
                ))}
              </div>
            )}

            {/* 6 Stage Sync Invariants */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {formalProtocol.syncSnapshot.invariants.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {inv.stagePair}
                    </span>
                    <span
                      className={`font-bold shrink-0 ${
                        !inv.passed
                          ? 'text-rose-500'
                          : inv.autoRepaired
                            ? 'text-sky-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {!inv.passed ? 'BLOCKED' : inv.autoRepaired ? 'REPAIRED' : 'SEALED'}
                    </span>
                  </div>
                  <div className="font-medium text-slate-900 dark:text-white leading-snug">{inv.invariant}</div>
                  <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">{inv.detail}</div>
                </div>
              ))}
            </div>

            {/* Event-Driven Packet Sequence */}
            <div className="space-y-1.5">
              {formalProtocol.packets.map((pkt) => (
                <div
                  key={pkt.messageId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 text-[11px]"
                >
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    #{pkt.sequence} {pkt.sender} → {pkt.receiver} [{pkt.intent}]
                  </span>
                  <span className="text-slate-600 dark:text-slate-300 flex-1 min-w-[200px]">
                    {pkt.summary}
                  </span>
                  <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                    {pkt.topic} · {pkt.payloadHash} · {pkt.latencyMs}ms
                  </span>
                </div>
              ))}
            </div>

            {/* Top-5 Cross-Engine Research Summary */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold uppercase text-amber-600 dark:text-amber-400">
                  Top-5 Matched Engines (From {formalProtocol.engineResearch.enginesScanned} Desktop &amp; Mobile Engines)
                </span>
                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  {formalProtocol.engineResearch.efficiencyGainSummary}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {formalProtocol.engineResearch.topMatchedEngines.map((match) => (
                  <div
                    key={match.engine.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-bold text-slate-900 dark:text-white truncate">{match.engine.name}</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold shrink-0">{match.fitScore}%</span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">
                      Mob {match.mobileFit}% · Desk {match.desktopFit}%
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                      {match.engine.mungilAdapterStrategy}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Event-Driven Triad Architecture (GDD Generator <-> Style Bible <-> Code Execution <-> Quality Assurance) */}
          <div
            data-testid="event-driven-triad-card"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
                  {edpTrace.protocolVersion} · Event-Driven Pipeline ({edpTrace.correlationId}) · Latency {edpTrace.totalLatencyMs}ms
                </p>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  GDD Generator · Style Bible · Code Execution · Quality Assurance Protocol
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                  Style Lock: {edpTrace.designTokenHash} · Rounds: {edpTrace.feedbackRounds} · {edpTrace.finalStatus.toUpperCase()}
                </span>
                <button
                  type="button"
                  data-testid="run-edp-triad-btn"
                  onClick={() => {
                    const res = runEventDrivenTriadOrchestration(project, {
                      liveDrawCalls: 40,
                      liveMemoryMb: 295,
                    });
                    setManualEdpTrace(res.trace);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Test Feedback Repair
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {edpTrace.roles.map((r) => (
                <div
                  key={r.role}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1 font-mono text-[11px]">
                    <span className="font-bold text-amber-600 dark:text-amber-400">{r.role}</span>
                    <span className="font-bold uppercase text-emerald-600 dark:text-emerald-400">
                      {r.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">Role Alias: {r.alias}</div>
                  <div className="font-mono text-[10px] text-slate-500 truncate">
                    Pub: {r.publishedTopic}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 truncate tabular-nums">
                    CRC {r.checksum}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              {edpTrace.hops.map((hop) => (
                <div
                  key={hop.sequence}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 text-[11px]"
                >
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    #{hop.sequence} {hop.from} → {hop.to} ({hop.topic})
                  </span>
                  <span className="text-slate-600 dark:text-slate-300 flex-1 min-w-[200px]">
                    {hop.payloadSummary}
                  </span>
                  <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                    {hop.latencyMs}ms · {hop.channel.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Master Orchestration Controller (GDD Generator · Asset Pipeline · Logic Agents) */}
          <div
            data-testid="master-orchestrator-card"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
                  {masterSnapshot.controllerVersion} · Integrity Seal {masterSnapshot.masterIntegritySeal} ·{' '}
                  {masterSnapshot.status === 'synchronized'
                    ? 'SYNCHRONIZED'
                    : masterSnapshot.status === 'repaired'
                      ? 'REPAIRED'
                      : 'DRIFT BLOCKED'}
                </p>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Master Orchestration Controller — Cross-Module State Integrity
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Tokens {masterSnapshot.designTokenHash} · FSM {masterSnapshot.stateChecksum}
                </span>
                <button
                  type="button"
                  data-testid="reverify-master-state-btn"
                  onClick={() => {
                    const res = runMasterOrchestrationController(project, { allowAutoRepair: true });
                    setManualMasterSnapshot(res.snapshot);
                    if (res.snapshot.driftRepairedCount > 0 && onUpdateRuntimeConfig) {
                      onUpdateRuntimeConfig(res.project.runtimeConfig);
                    }
                  }}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-amber-500/50 bg-amber-500/12 px-3.5 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Re-Verify Master State
                </button>
              </div>
            </div>

            {/* 3 Sequential Wave Dispatches */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {masterSnapshot.tasks.map((task) => (
                <div
                  key={task.taskId}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {task.taskId} · Wave {task.wave}
                    </span>
                    <span
                      className={`font-semibold uppercase ${
                        task.status === 'blocked'
                          ? 'text-rose-600 dark:text-rose-400'
                          : task.status === 'auto_repaired'
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {task.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-900 dark:text-white">{task.agentLabel}</div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">{task.deliverableSummary}</p>
                  <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums pt-1 border-t border-slate-200/70 dark:border-slate-800">
                    In {task.inputChecksum} → Out {task.outputChecksum} · {task.durationMs}ms
                  </div>
                </div>
              ))}
            </div>

            {/* 6 Cross-Module Consistency Checks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {masterSnapshot.consistencyChecks.map((chk) => (
                <div
                  key={chk.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {chk.modulePair}
                    </span>
                    <span
                      className={`font-bold shrink-0 ${
                        !chk.passed
                          ? 'text-rose-600 dark:text-rose-400'
                          : chk.autoRepaired
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {!chk.passed ? 'DRIFT' : chk.autoRepaired ? 'AUTO-REPAIRED' : 'VERIFIED'}
                    </span>
                  </div>
                  <div className="font-medium text-slate-900 dark:text-white">{chk.invariant}</div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">{chk.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
                  {blueprint.protocolVersion} · Topological DAG &amp; Non-Blocking Pod Orchestration
                </p>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Multi-Agent System Architectural Blueprint
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="download-blueprint-md-btn"
                  onClick={() =>
                    downloadTextFile(
                      blueprint.blueprintMarkdown,
                      `${sanitizeSlug(project.brief.title)}-agent-blueprint.md`,
                      'text/markdown;charset=utf-8'
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-3.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Blueprint (.md)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
                <div className="text-slate-500">DAG Execution Waves</div>
                <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                  {blueprint.waveCount} Waves
                </div>
                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                  Max {blueprint.maxParallelism} parallel pods/wave
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
                <div className="text-slate-500">Critical Path Speedup</div>
                <div className="font-mono text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {blueprint.speedupFactor}
                </div>
                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {blueprint.parallelCriticalPathMs}ms vs {blueprint.serialLatencyMs}ms serial
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
                <div className="text-slate-500">Sync Barrier Tokens</div>
                <div className="font-mono text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
                  {blueprint.syncSnapshot.designTokenHash}
                </div>
                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                  FSM {blueprint.syncSnapshot.stateChecksum}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
                <div className="text-slate-500">Correlation Lock</div>
                <div className="font-mono text-sm font-bold text-slate-900 dark:text-white mt-1">
                  {blueprint.syncSnapshot.correlationId}
                </div>
                <div className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  {blueprint.syncSnapshot.barrierLocked ? 'BARRIER LOCKED' : 'DRIFT DETECTED'}
                </div>
              </div>
            </div>

            {/* Pod Task Assignment Filter */}
            <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
              <span className="text-slate-500 dark:text-slate-400">Filter Pod Assignment:</span>
              {(['all', 'GDD', 'Assets', 'Code', 'QA'] as const).map((pod) => (
                <button
                  key={pod}
                  type="button"
                  onClick={() => setSelectedPodFilter(pod)}
                  className={`h-8 rounded-lg px-3 text-xs font-semibold ${
                    selectedPodFilter === pod
                      ? 'bg-amber-500 text-slate-950'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pod === 'all' ? 'All Pods (GDD · Assets · Code · QA)' : `${pod} Pod`}
                </button>
              ))}
            </div>

            {/* Topological Execution Waves */}
            <div className="space-y-2.5">
              {blueprint.waves.map((wave) => {
                const visibleNodes = wave.nodes.filter(
                  (n) => selectedPodFilter === 'all' || n.podCategory === selectedPodFilter
                );
                if (visibleNodes.length === 0) return null;
                return (
                  <div
                    key={wave.waveIndex}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {wave.label}
                      </span>
                      <span className="font-mono text-[11px] uppercase text-amber-600 dark:text-amber-400">
                        {wave.executionMode.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {visibleNodes.map((node) => (
                        <div
                          key={node.id}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-1 font-mono text-[11px]">
                            <span className="font-bold text-sky-600 dark:text-sky-400">
                              {node.podCategory}
                            </span>
                            <span className="tabular-nums text-slate-500">{node.latencyMs}ms</span>
                          </div>
                          <div className="font-semibold text-slate-900 dark:text-white truncate">
                            {node.role}
                          </div>
                          <div className="font-mono text-[10px] text-slate-500 truncate">
                            Deps: {node.dependsOn.length ? node.dependsOn.join(', ') : 'root'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Communication Protocols & Bottleneck Prevention Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-3">
              <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Typed Event-Driven Communication Protocols
              </h4>
              <div className="space-y-2.5">
                {blueprint.channels.map((ch) => (
                  <div
                    key={ch.channel}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span
                        className={`font-bold uppercase ${
                          ch.channel === 'error'
                            ? 'text-rose-500'
                            : ch.channel === 'validation'
                              ? 'text-sky-500'
                              : ch.channel === 'feedback'
                                ? 'text-emerald-500'
                                : 'text-amber-500'
                        }`}
                      >
                        Channel: {ch.channel}
                      </span>
                      <span className="text-slate-500 truncate">{ch.topicPattern}</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {ch.producerPod} → {ch.consumerPod}
                    </div>
                    <div className="text-slate-600 dark:text-slate-400">{ch.guarantee}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-3">
              <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Bottleneck Prevention &amp; Convergence Guarantees
              </h4>
              <div className="space-y-2.5">
                {blueprint.bottleneckMitigations.map((guard) => (
                  <div
                    key={guard.title}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">{guard.title}</span>
                      <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                        {guard.metricBound}
                      </span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-400">{guard.mechanism}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Unified Orchestration State Machine (gdd_generation -> asset_pipeline -> code_execution -> build_verified) */}
          <div
            data-testid="unified-orchestration-fsm"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
                  Unified Orchestration State Machine · {fallbackUnified.orchestrationState.correlationId}
                </p>
                <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  GDD Generation → Asset Pipeline → Code Execution → Build Verified
                </h4>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                Phase: {fallbackUnified.orchestrationState.currentPhase} ({fallbackUnified.orchestrationState.completedPhases.length}/4)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {fallbackUnified.orchestrationState.phases.map((ph) => (
                <div
                  key={ph.phase}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1 font-mono text-[11px]">
                    <span className="font-bold text-amber-600 dark:text-amber-400">{ph.label}</span>
                    <span className={ph.validated ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-rose-500 font-bold'}>
                      {ph.validated ? 'VALIDATED' : 'BLOCKED'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{ph.validatorAgent} · R{ph.feedbackIterations}</div>
                  <div className="space-y-0.5 text-[11px] text-slate-700 dark:text-slate-300">
                    {ph.checks.map((ck) => (
                      <div key={ck.name} className="truncate">
                        {ck.passed ? 'OK' : 'FAIL'} · {ck.detail}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 12-Layer Qolbu Task Dispatch Matrix */}
          <div
            data-testid="layer-dispatch-12"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="h-4 w-4 text-sky-500" />
                12-Layer Qolbu Architecture Task Dispatch ({fallbackUnified.layerDispatch.validatedCount}/12 Verified)
              </h4>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {fallbackUnified.layerDispatch.correlationId}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {fallbackUnified.layerDispatch.packets.map((pkt) => (
                <div
                  key={pkt.packetId}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-amber-600 dark:text-amber-400">L{pkt.layerIndex} · {pkt.packetId}</span>
                    <span className={pkt.validated ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-rose-500 font-bold'}>
                      {pkt.validated ? 'ACK' : 'HOLD'}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-900 dark:text-white truncate">{pkt.layerTitle}</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                    {pkt.assignedAgent} · {pkt.summary}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mungil-Engine 12-Ecosystem Connector Hub & Local Free-Tier AI Synthesizer */}
          <div
            data-testid="ecosystem-connector-hub"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
                  Unified mungil-engine Plugin · 12 Platform Connectors + Local Zero-Key AI
                </p>
                <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Plug className="h-4 w-4 text-emerald-500" />
                  Ecosystem Bridge (@Figma · @InstaPlay · @Lovable · @RunComfy · @AIRP &amp; More)
                </h4>
              </div>
              <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {MUNGIL_ECOSYSTEM_CONNECTORS.length}/12 Active Bridges
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {MUNGIL_ECOSYSTEM_CONNECTORS.map((conn) => (
                <button
                  key={conn.id}
                  type="button"
                  onClick={() => setSelectedConnectorId(conn.id)}
                  className={`rounded-xl border p-3 text-left text-xs space-y-1 transition-colors ${
                    selectedConnectorId === conn.id
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:border-amber-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono text-[11px]">
                    <span className="font-bold text-slate-900 dark:text-white truncate">{conn.handle}</span>
                    <span className="text-emerald-600 dark:text-emerald-400 shrink-0">{conn.category}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                    {conn.roleInMungilEngine}
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Synced Bridge Payload: {connectorSync.connector.handle}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        connectorSync.payloadJson,
                        `mungil-${connectorSync.connector.id}-bridge.json`,
                        'application/json'
                      )
                    }
                    className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <Download className="h-3 w-3" />
                    JSON
                  </button>
                </div>
                <pre className="max-h-36 overflow-auto font-mono text-[10px] text-slate-600 dark:text-slate-300">
                  {connectorSync.payloadJson}
                </pre>
              </div>

              <div
                data-testid="self-learning-ai-card"
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3.5 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-amber-500" />
                    Self-Learning Local AI Core (Cycle #{learningState.cycleCount})
                  </span>
                  <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {localAiResult.latencyMs}ms · {learningState.concepts.filter((c) => !c.deprecated).length} Active · {learningState.prunedConceptIds.length} Pruned
                  </span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={localAiQuery}
                      onChange={(e) => setLocalAiQuery(e.target.value)}
                      placeholder="Query local AI taxonomy (character, terrain, music, PBR, physics)..."
                      className="flex-1 min-w-0 h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      data-testid="evolve-local-ai-btn"
                      onClick={() => {
                        const title = curateRefTitle.trim();
                        const evolved = runLocalAiSelfLearningCycle(
                          title
                            ? {
                                title,
                                domain: 'curated_architecture',
                                summary: `Curated research reference: ${title} fused for low-latency mobile runtime.`,
                              }
                            : undefined
                        );
                        setLearningState(evolved.state);
                        setCurateRefTitle('');
                      }}
                      className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-2.5 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
                    >
                      <Sparkles className="h-3 w-3" />
                      Evolve &amp; Prune
                    </button>
                  </div>
                  <input
                    type="text"
                    value={curateRefTitle}
                    onChange={(e) => setCurateRefTitle(e.target.value)}
                    placeholder="Optional new research note or repo pattern to curate & fuse..."
                    className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                  Category: {localAiResult.category} · Tokens: {localAiResult.tokens.join(' · ')}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">{localAiResult.summary}</p>
                {learningState.experiments[0] && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-2.5 py-1.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                    Latest Fusion: {learningState.experiments[0].hybridTitle} (+{learningState.experiments[0].predictedGainPct}% gain · {learningState.experiments[0].benchmarkLatencyMs}ms)
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Multi-Agent Task Queue: GDD -> Asset -> Logic -> QA -> Compiler */}
          <div
            data-testid="agent-task-queue-card"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
                  Zero-Bug Task Queue · Logic Agent -&gt; QA Agent -&gt; Compiler Gate
                </p>
                <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Multi-Agent Task Execution Queue ({taskQueue.queueId})
                </h4>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                  Zero-Bug Integrity: <strong>{taskQueue.logicToQaAudit.zeroBugIntegrityScore}/100</strong>
                </span>
                <span
                  data-testid="task-queue-compile-status"
                  className={`rounded-lg px-2.5 py-1 font-bold ${
                    taskQueue.compileUnlocked
                      ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'border border-rose-500/50 bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {taskQueue.compileUnlocked ? 'COMPILE UNLOCKED' : 'BLOCKED BY QA'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {taskQueue.tasks.map((task) => (
                <div
                  key={task.taskId}
                  data-testid={`task-queue-item-${task.taskId}`}
                  className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                    task.status === 'blocked' || task.status === 'qa_rejected'
                      ? 'border-rose-500/50 bg-rose-500/8'
                      : task.status === 'compiled' || task.status === 'qa_validated'
                        ? 'border-emerald-500/35 bg-slate-50 dark:bg-slate-950/60'
                        : 'border-amber-500/40 bg-amber-500/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                    <span className="font-bold text-amber-600 dark:text-amber-400">{task.taskId}</span>
                    <span
                      className={`uppercase font-bold ${
                        task.status === 'blocked' || task.status === 'qa_rejected'
                          ? 'text-rose-500'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {task.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-900 dark:text-white">{task.agentName}</div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                    {task.deliverableSummary}
                  </p>
                  <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800 space-y-0.5 text-[10px] font-mono">
                    {task.qaChecks.map((ck) => (
                      <div key={ck.name} className={ck.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                        {ck.passed ? 'OK' : 'FAIL'} · {ck.name}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* GDD Blueprint */}
      {activeDocTab === 'gdd' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                High Concept & Design Pillars
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{project.gdd.highConcept}</p>
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-mono uppercase text-amber-600 dark:text-amber-400">Core Pillars</h4>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                {project.gdd.pillars.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-mono uppercase text-amber-600 dark:text-amber-400">Player Verbs</h4>
              <div className="text-xs text-slate-700 dark:text-slate-300">
                {project.gdd.playerVerbs.join(' · ')}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4">
            <div className="space-y-2">
              <h4 className="text-xs font-mono uppercase text-amber-600 dark:text-amber-400">
                3-Phase Progression Loop
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                {project.gdd.progressionLoop.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-mono uppercase text-amber-600 dark:text-amber-400">
                Risk & Mitigation Register
              </h4>
              <div className="space-y-2">
                {project.gdd.risks.map((r, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs"
                  >
                    <div className="font-semibold text-slate-900 dark:text-white">{r.title}</div>
                    <div className="text-slate-600 dark:text-slate-400 mt-0.5">{r.mitigation}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Style Bible */}
      {activeDocTab === 'style' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-5">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Visual Thesis & 60-30-10 Palette
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{project.styleBible.visualThesis}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {project.styleBible.palette.map((sw) => (
              <div
                key={sw.role}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-2"
              >
                <div className="h-10 w-full rounded-lg border border-slate-300/40" style={{ backgroundColor: sw.hex }} />
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">{sw.role}</span>
                  <span className="font-mono text-slate-500">{sw.hex}</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">{sw.usage}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="font-mono uppercase text-amber-600 dark:text-amber-400">Material & PBR Rules</div>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
                {project.styleBible.materialRules.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5">
              <div className="font-mono uppercase text-amber-600 dark:text-amber-400">Silhouette & Avoid Guardrails</div>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
                {project.styleBible.silhouetteRules.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
                {project.styleBible.avoidList.map((a, idx) => (
                  <li key={`av-${idx}`} className="text-rose-600 dark:text-rose-400">
                    Avoid: {a}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Auto Tech Docs */}
      {activeDocTab === 'techdocs' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Auto-Generated Technical Documentation (Synced on Every Build)
            </h3>
            <button
              type="button"
              onClick={downloadMarkdownDocs}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Download .md
            </button>
          </div>
          <pre className="max-h-[460px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
            {project.techDocsMd}
          </pre>
        </div>
      )}

      {/* Playable Synthesized Runtime & Standalone HTML5 Export */}
      {activeDocTab === 'playable' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Synthesized Game Runtime &amp; Standalone HTML5 Export
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Parameters auto-compiled from your prompt and active GitHub DNA into both the 3D Sandbox and offline HTML5 build
              </p>
            </div>
            <button
              type="button"
              onClick={downloadPlayableHtml}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-3.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              <Download className="h-3.5 w-3.5" />
              Download Playable (.html)
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
              <div className="text-slate-500">Projection Mode</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">{project.runtimeConfig.projectionMode}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
              <div className="text-slate-500">Physics (Move / Enemy)</div>
              <div className="font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                {project.runtimeConfig.moveSpeed} / {project.runtimeConfig.enemySpeed} m/s
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
              <div className="text-slate-500">Objective &amp; Audio</div>
              <div className="font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                {project.runtimeConfig.shardCount} Shards · {project.runtimeConfig.audioTempoBpm} BPM
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
              <div className="text-slate-500">Active Scale &amp; Tags</div>
              <div className="font-bold text-amber-600 dark:text-amber-400 truncate mt-0.5">
                {project.runtimeConfig.audioScale} · {project.runtimeConfig.mechanicsTags.join(', ')}
              </div>
            </div>
          </div>

          <pre className="max-h-[420px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre">
            {playableHtml}
          </pre>
        </div>
      )}
    </div>
  );
};
