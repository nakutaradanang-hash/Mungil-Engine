import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Download,
  Globe,
  Headphones,
  MessageSquare,
  Mic,
  MicOff,
  Music,
  Send,
  Upload,
  Volume2,
  Zap,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  autoRepairPbrAssetPackage,
  generateTextTo3DAsset,
  generateTextToAnimationAsset,
  generateTextToTextureAsset,
  renderPbrMapsPreviewToCanvas,
} from '../engine/assetGeneratorPipeline';
import { qolbuAudio } from '../engine/audioSynth';
import { downloadDataUrl, downloadTextFile, sanitizeSlug } from '../engine/ioUtils';
import { METAHUMAN_SHADER_MODES } from '../engine/photorealisticStack';
import {
  generateSpriteAtlas512,
  renderPixelSpriteBuffer,
  renderSurfaceToHtmlCanvas,
} from '../engine/pixelSpriteEngine';
import { generateProcedural3DMeshExport } from '../engine/studioPipeline';
import type {
  AiPbrAssetModuleKind,
  GeneratedPbrAssetPackage,
  PreBuildAssetInput,
  SpritePoseKind,
  StudioProjectState,
} from '../engine/types';

interface MediaVoiceForgePanelProps {
  project: StudioProjectState;
  onAddValidatedAssetToProject?: (asset: PreBuildAssetInput, detail: string) => void;
}

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
  model?: string;
  sources?: Array<{ uri: string; title?: string }>;
}

export const MediaVoiceForgePanel: React.FC<MediaVoiceForgePanelProps> = ({
  project,
  onAddValidatedAssetToProject,
}) => {
  // AI Director Chat State
  const [chatInput, setChatInput] = useState('');
  const [lowLatency, setLowLatency] = useState(false);
  const [useSearch, setUseSearch] = useState(true);
  const [useThinking, setUseThinking] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatTurns, setChatTurns] = useState<ChatTurn[]>([
    {
      role: 'model',
      text: `Studio Director ready for "${project.brief.title}". Ask about FSM edge cases, Itel A70 draw-call budgets, or shader roughness tuning.`,
      model: 'gemini-4-hydrogen',
    },
  ]);

  // TTS & Audio Synth State
  const [ttsText, setTtsText] = useState(
    `Welcome to ${project.brief.title}. Six resonance shards await across the obsidian sanctuary.`
  );
  const [ttsVoice, setTtsVoice] = useState('Kore');
  const [ttsHighQuality, setTtsHighQuality] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  // Live API Voice Session State
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const [livePromptText, setLivePromptText] = useState('');
  const liveWsRef = useRef<WebSocket | null>(null);
  const liveMicStreamRef = useRef<MediaStream | null>(null);
  const liveAudioCtxRef = useRef<AudioContext | null>(null);
  const liveMicCtxRef = useRef<AudioContext | null>(null);
  const liveMicProcRef = useRef<ScriptProcessorNode | null>(null);

  // Media Inspector & 3D Mesh Forge
  const [mediaAnalysis, setMediaAnalysis] = useState<string>(
    'Upload a concept render, sprite sheet, or gameplay clip to run Style Bible & Itel A70 silhouette verification.'
  );
  const [mediaLoading, setMediaLoading] = useState(false);
  const [meshKind, setMeshKind] = useState<'hero' | 'obelisk' | 'drone'>('hero');
  const meshData = generateProcedural3DMeshExport(project.brief.title, meshKind);

  // AI-Driven PBR Asset Generation Pipeline (Text-to-3D / Text-to-Texture / Text-to-Animation)
  const [pbrKind, setPbrKind] = useState<AiPbrAssetModuleKind>('text_to_3d');
  const [pbrPrompt, setPbrPrompt] = useState('Obsidian Sanctuary Stone Guardian with Gold Filigree');
  const [scanStandard, setScanStandard] = useState<'itel_512' | 'megascans_photogrammetry' | 'metahuman_16k'>('megascans_photogrammetry');
  const [simulateUnoptimized, setSimulateUnoptimized] = useState(false);
  const [pbrPackage, setPbrPackage] = useState<GeneratedPbrAssetPackage>(() =>
    generateTextTo3DAsset('Obsidian Sanctuary Stone Guardian with Gold Filigree', {
      styleBible: project.styleBible,
    })
  );
  const albedoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const roughnessCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const normalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const aoCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Pixel Sprite Drawing Engine v6 & 512x512 Atlas Forge
  const [spritePrompt, setSpritePrompt] = useState(
    'gadis 17 tahun, wajah oval, mata coklat besar dengan bulu mata, rambut hitam panjang berponytail, senyum ramah, baju merah dengan lipatan kain, pose berdiri, pixel art 128'
  );
  const [spriteLod, setSpriteLod] = useState<64 | 128 | 256>(128);
  const [spriteDither, setSpriteDither] = useState(true);
  const [spriteAnim, setSpriteAnim] = useState<SpritePoseKind>('idle');
  const [spriteFrame, setSpriteFrame] = useState(0);
  const [spriteAtlas, setSpriteAtlas] = useState(() =>
    generateSpriteAtlas512(
      'gadis 17 tahun, wajah oval, mata coklat besar dengan bulu mata, rambut hitam panjang berponytail, senyum ramah, baju merah dengan lipatan kain, pose berdiri, pixel art 128',
      { lodSize: 128, enableDither: true, styleBible: project.styleBible }
    )
  );
  const singleSpriteCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (albedoCanvasRef.current) renderPbrMapsPreviewToCanvas(albedoCanvasRef.current, pbrPackage, 'albedo');
    if (roughnessCanvasRef.current) renderPbrMapsPreviewToCanvas(roughnessCanvasRef.current, pbrPackage, 'roughness');
    if (normalCanvasRef.current) renderPbrMapsPreviewToCanvas(normalCanvasRef.current, pbrPackage, 'normal');
    if (aoCanvasRef.current) renderPbrMapsPreviewToCanvas(aoCanvasRef.current, pbrPackage, 'ao');
  }, [pbrPackage, scanStandard]);

  useEffect(() => {
    const canvas = singleSpriteCanvasRef.current;
    if (!canvas) return;
    const total = spriteAnim === 'idle' ? 2 : spriteAnim === 'attack' ? 3 : 4;
    const { surface } = renderPixelSpriteBuffer(spriteAtlas.brief, {
      animKind: spriteAnim,
      frameIndex: spriteFrame % total,
      totalFrames: total,
      enableDither: spriteDither,
      lodSize: spriteLod,
    });
    renderSurfaceToHtmlCanvas(surface, canvas);
  }, [spriteAtlas.brief, spriteAnim, spriteFrame, spriteDither, spriteLod]);

  useEffect(() => {
    return () => {
      stopLiveSession();
      if (liveAudioCtxRef.current && liveAudioCtxRef.current.state !== 'closed') {
        void liveAudioCtxRef.current.close();
      }
      liveAudioCtxRef.current = null;
    };
  }, []);

  const handleChatSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = chatInput.trim();
    if (!msg || chatLoading) return;
    setChatInput('');
    const nextHistory: ChatTurn[] = [...chatTurns, { role: 'user', text: msg }];
    setChatTurns(nextHistory);
    setChatLoading(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          history: nextHistory.slice(0, -1),
          lowLatency,
          useSearch,
          useThinking,
          projectContext: `${project.brief.title} (${project.brief.genre}) · Target: ${project.brief.targetDevice}`,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setChatTurns((prev) => [
          ...prev,
          { role: 'model', text: err.error || 'AI service unavailable. Check server configuration.' },
        ]);
      } else {
        const data = (await res.json()) as {
          reply: string;
          model?: string;
          sources?: Array<{ uri: string; title?: string }>;
        };
        setChatTurns((prev) => [
          ...prev,
          { role: 'model', text: data.reply, model: data.model, sources: data.sources },
        ]);
      }
    } catch {
      setChatTurns((prev) => [
        ...prev,
        { role: 'model', text: 'Network error reaching Studio AI Director.' },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleGenerateTts = async () => {
    if (!ttsText.trim() || ttsLoading) return;
    setTtsLoading(true);
    setTtsError(null);
    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: ttsText.trim(),
          voiceName: ttsVoice,
          highQuality: ttsHighQuality,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setTtsError(err.error || 'TTS synthesis unavailable.');
      } else {
        const data = (await res.json()) as { audioBase64: string; mimeType: string };
        setTtsAudioUrl(`data:${data.mimeType};base64,${data.audioBase64}`);
      }
    } catch {
      setTtsError('Network error during speech synthesis.');
    } finally {
      setTtsLoading(false);
    }
  };

  const playPcm24kChunk = (base64: string) => {
    try {
      const ctx = liveAudioCtxRef.current || new AudioContext({ sampleRate: 24000 });
      liveAudioCtxRef.current = ctx;
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const int16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(int16.length);
      for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;
      const buf = ctx.createBuffer(1, float32.length, 24000);
      buf.copyToChannel(float32, 0);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start();
    } catch {
      // Ignore browser autoplay constraints
    }
  };

  const stopLiveSession = () => {
    liveWsRef.current?.close();
    liveWsRef.current = null;
    if (liveMicProcRef.current) {
      liveMicProcRef.current.disconnect();
      liveMicProcRef.current.onaudioprocess = null;
      liveMicProcRef.current = null;
    }
    if (liveMicCtxRef.current && liveMicCtxRef.current.state !== 'closed') {
      void liveMicCtxRef.current.close();
    }
    liveMicCtxRef.current = null;
    liveMicStreamRef.current?.getTracks().forEach((t) => t.stop());
    liveMicStreamRef.current = null;
    setLiveStatus('idle');
  };

  const startLiveSession = async () => {
    if (liveStatus === 'connected' || liveStatus === 'connecting') {
      stopLiveSession();
      return;
    }
    setLiveStatus('connecting');
    setLiveLogs(['Connecting to Gemini 3.8 Live Studio Director...']);
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/live`);
    liveWsRef.current = ws;

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as {
          type?: string;
          data?: string;
          text?: string;
          message?: string;
        };
        if (msg.type === 'ready') {
          setLiveStatus('connected');
          setLiveLogs((prev) => [...prev, 'Live session connected. Speak or send a directive.']);
        } else if (msg.type === 'audio' && msg.data) {
          playPcm24kChunk(msg.data);
        } else if (msg.type === 'input_transcript' && msg.text) {
          setLiveLogs((prev) => [...prev.slice(-14), `You: ${msg.text}`]);
        } else if (msg.type === 'output_transcript' && msg.text) {
          setLiveLogs((prev) => [...prev.slice(-14), `Director: ${msg.text}`]);
        } else if (msg.type === 'error') {
          setLiveStatus('error');
          setLiveLogs((prev) => [...prev, `Notice: ${msg.message || 'Live connection closed'}`]);
        }
      } catch {
        // Ignore parse failures
      }
    };

    ws.onerror = () => setLiveStatus('error');
    ws.onclose = () => setLiveStatus((s) => (s === 'error' ? 'error' : 'idle'));

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { sampleRate: 16000, channelCount: 1 } });
      liveMicStreamRef.current = stream;
      const micCtx = new AudioContext({ sampleRate: 16000 });
      liveMicCtxRef.current = micCtx;
      const source = micCtx.createMediaStreamSource(stream);
      const proc = micCtx.createScriptProcessor(4096, 1, 1);
      liveMicProcRef.current = proc;
      proc.onaudioprocess = (e) => {
        if (ws.readyState !== 1) return;
        const input = e.inputBuffer.getChannelData(0);
        const pcm16 = new Int16Array(input.length);
        for (let i = 0; i < input.length; i++) {
          const s = Math.max(-1, Math.min(1, input[i]));
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        const bytes = new Uint8Array(pcm16.buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        ws.send(JSON.stringify({ type: 'audio', data: btoa(binary) }));
      };
      source.connect(proc);
      proc.connect(micCtx.destination);
    } catch {
      setLiveLogs((prev) => [...prev, 'Microphone unavailable — text directives still active in Live session.']);
    }
  };

  const sendLiveText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!livePromptText.trim() || liveWsRef.current?.readyState !== 1) return;
    liveWsRef.current.send(JSON.stringify({ type: 'text', text: livePromptText.trim() }));
    setLiveLogs((prev) => [...prev.slice(-14), `You: ${livePromptText.trim()}`]);
    setLivePromptText('');
  };

  const handleMediaFile = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = String(reader.result || '').split(',')[1] || '';
      if (!base64) return;
      setMediaLoading(true);
      try {
        const res = await fetch('/api/ai/analyze-media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dataBase64: base64,
            mimeType: file.type || 'image/png',
            goal: `Inspect ${file.name} for "${project.brief.title}" Style Bible contrast, silhouette clarity, and Itel A70 compression fit.`,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { analysis: string };
          setMediaAnalysis(data.analysis || 'No analysis returned.');
        } else {
          setMediaAnalysis('Unable to analyze media file right now.');
        }
      } finally {
        setMediaLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* AI Director Chat */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-amber-500" />
                AI Studio Director (Reasoning + Search Grounding)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between deep architectural reasoning and low-latency rapid replies
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={useThinking} onChange={(e) => setUseThinking(e.target.checked)} />
                Deep Think
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={lowLatency} onChange={(e) => setLowLatency(e.target.checked)} />
                <Zap className="h-3 w-3 text-amber-500" />
                Fast Mode
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={useSearch} onChange={(e) => setUseSearch(e.target.checked)} />
                <Globe className="h-3 w-3 text-sky-500" />
                Web Search
              </label>
            </div>
          </div>

          <div className="h-64 overflow-y-auto space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 text-xs">
            {chatTurns.map((t, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-3 ${
                  t.role === 'user'
                    ? 'ml-8 bg-amber-500/15 border border-amber-500/30 text-slate-900 dark:text-amber-50'
                    : 'mr-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="font-mono text-[10px] uppercase text-slate-500 mb-1">
                  {t.role === 'user' ? 'Lead Developer' : `Studio AI ${t.model ? `· ${t.model}` : ''}`}
                </div>
                <div className="whitespace-pre-wrap leading-relaxed">{t.text}</div>
                {t.sources && t.sources.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                    {t.sources.map((src, sIdx) => (
                      <a
                        key={sIdx}
                        href={src.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-sky-600 dark:text-sky-400 underline"
                      >
                        {src.title || src.uri}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleChatSend} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about enemy AI, Android 5+ shader caps, or level pacing..."
              className="flex-1 h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={chatLoading}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-amber-500 px-4 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {chatLoading ? 'Thinking...' : 'Ask'}
            </button>
          </form>
        </div>

        {/* Live Real-Time Voice Session */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Headphones className="h-4 w-4 text-emerald-500" />
                Live Studio Voice Session
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time bidirectional voice with the Creative Director
              </p>
            </div>
            <button
              type="button"
              onClick={startLiveSession}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3.5 text-xs font-semibold ${
                liveStatus === 'connected'
                  ? 'bg-rose-600 text-white'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
              }`}
            >
              {liveStatus === 'connected' ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {liveStatus === 'connected' ? 'End Live' : liveStatus === 'connecting' ? 'Connecting...' : 'Start Live Voice'}
            </button>
          </div>

          <div className="h-52 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
            {liveLogs.length === 0 ? (
              <div className="text-slate-500">Click Start Live Voice to stream 16kHz microphone audio or send live text cues.</div>
            ) : (
              liveLogs.map((l, idx) => <div key={idx}>{l}</div>)
            )}
          </div>

          <form onSubmit={sendLiveText} className="flex gap-2">
            <input
              type="text"
              value={livePromptText}
              onChange={(e) => setLivePromptText(e.target.value)}
              disabled={liveStatus !== 'connected'}
              placeholder={liveStatus === 'connected' ? 'Send live text cue...' : 'Start Live session first'}
              className="flex-1 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={liveStatus !== 'connected'}
              className="inline-flex h-9 items-center whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Row: TTS + Procedural Music/SFX + Media Analyzer + 3D Mesh Forge */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* TTS & Procedural 16-Voice Audio */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-amber-500" />
            TTS Voiceover & 16-Voice Synth
          </h3>
          <textarea
            rows={3}
            value={ttsText}
            onChange={(e) => setTtsText(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 text-xs text-slate-900 dark:text-white"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={ttsVoice}
              onChange={(e) => setTtsVoice(e.target.value)}
              className="h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="Kore">Voice: Kore</option>
              <option value="Aoede">Voice: Aoede</option>
              <option value="Puck">Voice: Puck</option>
              <option value="Charon">Voice: Charon</option>
            </select>
            <label className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={ttsHighQuality} onChange={(e) => setTtsHighQuality(e.target.checked)} />
              HD TTS
            </label>
            <button
              type="button"
              onClick={handleGenerateTts}
              disabled={ttsLoading}
              className="ml-auto inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-slate-950"
            >
              {ttsLoading ? 'Synthesizing...' : 'Generate WAV'}
            </button>
          </div>
          {ttsError && <div className="text-xs text-rose-500">{ttsError}</div>}
          {ttsAudioUrl && <audio controls src={ttsAudioUrl} className="w-full h-9" />}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Music className="h-3.5 w-3.5 text-sky-500" />
              Zero-Asset Web Audio Foley & Adaptive Stems
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['pickup', 'jump', 'dash', 'hit', 'victory'] as const).map((sfx) => (
                <button
                  key={sfx}
                  type="button"
                  onClick={() => qolbuAudio.playSfx(sfx)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-mono uppercase text-slate-700 dark:text-slate-200 hover:border-amber-500"
                >
                  {sfx}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  qolbuAudio.setIntensity('explore');
                  qolbuAudio.startMusic();
                }}
                className="rounded-lg bg-slate-900 dark:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-white dark:text-slate-900"
              >
                Play Stem
              </button>
              <button
                type="button"
                onClick={() => qolbuAudio.stopMusic()}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] text-slate-600 dark:text-slate-300"
              >
                Stop
              </button>
            </div>
          </div>
        </div>

        {/* Multimodal Media Inspector */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Upload className="h-4 w-4 text-sky-500" />
            Visual / Audio Asset QA Inspector
          </h3>
          <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-4 text-xs text-slate-600 dark:text-slate-300 hover:border-amber-500">
            <input
              type="file"
              accept="image/*,video/*,audio/*"
              className="hidden"
              onChange={(e) => handleMediaFile(e.target.files?.[0] ?? null)}
            />
            {mediaLoading ? 'Inspecting asset with AI Director...' : 'Drop or select Image / Video / Audio to inspect'}
          </label>
          <div className="h-36 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
            {mediaAnalysis}
          </div>
        </div>

        {/* Procedural 3D Mesh Forge */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Box className="h-4 w-4 text-emerald-500" />
            Procedural 3D Mesh Forge (.OBJ / .GLTF)
          </h3>
          <div className="flex gap-1.5">
            {(['hero', 'obelisk', 'drone'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setMeshKind(kind)}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold capitalize ${
                  meshKind === kind
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {kind}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-[11px] text-slate-700 dark:text-slate-300 space-y-1">
            <div>Mesh: {meshData.name}_{meshKind}</div>
            <div>Vertices: {meshData.vertexCount} · Triangles: {meshData.triangleCount} (Itel A70 LOD0 Safe)</div>
            <pre className="max-h-24 overflow-auto text-[10px] text-slate-500 dark:text-slate-400 pt-1">
              {meshData.objText}
            </pre>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => downloadTextFile(meshData.objText, `${sanitizeSlug(meshData.name)}-${meshKind}.obj`, 'text/plain')}
              className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export .OBJ
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(meshData.gltfJson, `${sanitizeSlug(meshData.name)}-${meshKind}.gltf`, 'model/gltf+json')}
              className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-xs font-semibold text-white dark:text-slate-900"
            >
              <Download className="h-3.5 w-3.5" />
              Export .GLTF
            </button>
          </div>
        </div>
      </div>

      {/* AI-Driven PBR Asset Pipeline (Text-to-3D, Text-to-Texture, Text-to-Animation + Validation Gate) */}
      <div
        data-testid="ai-pbr-asset-pipeline"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
              AI-Driven PBR Asset Generation Pipeline · Poly / Texel / UV Automated Gate
            </p>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Text-to-3D · Text-to-Texture · Text-to-Animation Forge
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {([
              { id: 'text_to_3d', label: 'Text-to-3D' },
              { id: 'text_to_texture', label: 'Text-to-Texture' },
              { id: 'text_to_animation', label: 'Text-to-Animation' },
            ] as const).map((mod) => (
              <button
                key={mod.id}
                type="button"
                data-testid={`pbr-mod-${mod.id}`}
                onClick={() => setPbrKind(mod.id)}
                className={`h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  pbrKind === mod.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {mod.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={pbrPrompt}
            onChange={(e) => setPbrPrompt(e.target.value)}
            placeholder="Describe 3D prop, tileable PBR material, or character animation rig..."
            className="flex-1 min-w-[220px] h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
          />
          <select
            aria-label="Scan Standard"
            data-testid="pbr-scan-standard-select"
            value={scanStandard}
            onChange={(e) => setScanStandard(e.target.value as 'itel_512' | 'megascans_photogrammetry' | 'metahuman_16k')}
            className="h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="itel_512">Scan: Itel A70 512px</option>
            <option value="megascans_photogrammetry">Scan: Quixel Megascans Photogrammetry</option>
            <option value="metahuman_16k">Scan: MetaHuman 16K Skin Scan</option>
          </select>
          <label className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              data-testid="pbr-simulate-unoptimized"
              checked={simulateUnoptimized}
              onChange={(e) => setSimulateUnoptimized(e.target.checked)}
              className="accent-rose-500"
            />
            Simulate Unoptimized Asset
          </label>
          <button
            type="button"
            data-testid="generate-pbr-asset-btn"
            onClick={() => {
              const opts = { styleBible: project.styleBible, simulateUnoptimized };
              const nextPkg =
                pbrKind === 'text_to_3d'
                  ? generateTextTo3DAsset(pbrPrompt, opts)
                  : pbrKind === 'text_to_texture'
                    ? generateTextToTextureAsset(pbrPrompt, opts)
                    : generateTextToAnimationAsset(pbrPrompt, opts);
              setPbrPackage(nextPkg);
            }}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-amber-500 px-4 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate &amp; Validate PBR
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            {scanStandard === 'metahuman_16k'
              ? METAHUMAN_SHADER_MODES[2].detail
              : scanStandard === 'megascans_photogrammetry'
                ? 'Quixel Megascans 60–80% overlap photogrammetry cavity synthesis with tangent normal + AO.'
                : METAHUMAN_SHADER_MODES[0].detail}
          </span>
          <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400">
            {scanStandard === 'metahuman_16k'
              ? '16K -> VT 512px Downsample'
              : scanStandard === 'megascans_photogrammetry'
                ? 'HDRP PBR+ 4-Channel'
                : 'Itel A70 Eco 512px'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 4-Channel PBR Canvas Previews (Albedo / Roughness / Tangent Normal / Cavity AO) */}
          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2 text-center space-y-1">
              <canvas ref={albedoCanvasRef} className="w-full aspect-square rounded-lg" />
              <div className="font-mono text-[10px] text-slate-500">Albedo ({pbrPackage.albedoHex})</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2 text-center space-y-1">
              <canvas ref={roughnessCanvasRef} className="w-full aspect-square rounded-lg" />
              <div className="font-mono text-[10px] text-slate-500 tabular-nums">
                Rough ({pbrPackage.roughnessRange[0]}–{pbrPackage.roughnessRange[1]})
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2 text-center space-y-1">
              <canvas ref={normalCanvasRef} className="w-full aspect-square rounded-lg" />
              <div className="font-mono text-[10px] text-slate-500">Tangent Normal</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2 text-center space-y-1">
              <canvas ref={aoCanvasRef} data-testid="pbr-ao-canvas" className="w-full aspect-square rounded-lg" />
              <div className="font-mono text-[10px] text-slate-500">Cavity AO</div>
            </div>
          </div>

          {/* Poly / Texel / UV Validation Telemetry + Gate Actions */}
          <div className="lg:col-span-7 space-y-3">
            <div
              data-testid="pbr-validation-status"
              className={`rounded-xl border p-3 text-xs space-y-2 ${
                pbrPackage.validation.passed
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-rose-500/50 bg-rose-500/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono font-bold">
                  {pbrPackage.validation.passed ? (
                    <>
                      <ShieldCheck className="h-4 w-4 text-emerald-500" />
                      <span className="text-emerald-700 dark:text-emerald-300">
                        VALIDATION PASSED · READY FOR PROJECT ({pbrPackage.name})
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 text-rose-500" />
                      <span className="text-rose-700 dark:text-rose-300">
                        BLOCKED BY ASSET GATE · {pbrPackage.validation.issues.length} VIOLATION(S)
                      </span>
                    </>
                  )}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                  {pbrPackage.polyCount.toLocaleString()} tris · {pbrPackage.texelDensityPxPerM} px/m · UV {pbrPackage.validation.uvCoveragePct}%
                </span>
              </div>

              {!pbrPackage.validation.passed && (
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-rose-700 dark:text-rose-200">
                  {pbrPackage.validation.issues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2">
                <div className="text-[10px] text-slate-500">Poly Count</div>
                <div className="font-bold tabular-nums">{pbrPackage.polyCount.toLocaleString()} / 15K</div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2">
                <div className="text-[10px] text-slate-500">Texel Density</div>
                <div className="font-bold tabular-nums">{pbrPackage.texelDensityPxPerM} px/m</div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2">
                <div className="text-[10px] text-slate-500">UV Overlaps / OOB</div>
                <div className="font-bold tabular-nums">
                  {pbrPackage.validation.uvOverlapCount} / {pbrPackage.validation.uvOutOfBoundsCount}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2">
                <div className="text-[10px] text-slate-500">Bones / Clips</div>
                <div className="font-bold tabular-nums">
                  {pbrPackage.boneCount}B · {pbrPackage.animationClips.length} Clips
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!pbrPackage.validation.passed && (
                <button
                  type="button"
                  data-testid="autorepair-pbr-btn"
                  onClick={() => setPbrPackage((prev) => autoRepairPbrAssetPackage(prev))}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-3.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Auto-Repair Poly / Texel / UV
                </button>
              )}
              {onAddValidatedAssetToProject && (
                <button
                  type="button"
                  data-testid="add-validated-pbr-btn"
                  disabled={!pbrPackage.validation.passed}
                  onClick={() =>
                    onAddValidatedAssetToProject(
                      pbrPackage.preBuildDescriptor,
                      `${pbrPackage.moduleKind} · ${pbrPackage.polyCount} tris · ${pbrPackage.texelDensityPxPerM} px/m · UV ${pbrPackage.validation.uvCoveragePct}%`
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-45"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Add Validated Asset to Project
                </button>
              )}
              <button
                type="button"
                onClick={() => downloadTextFile(pbrPackage.objText, `${sanitizeSlug(pbrPackage.name)}.obj`, 'text/plain')}
                className="inline-flex h-9 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                .OBJ
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(pbrPackage.gltfJson, `${sanitizeSlug(pbrPackage.name)}.gltf`, 'model/gltf+json')}
                className="inline-flex h-9 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                .GLTF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pixel Sprite Drawing Engine v6 & 512x512 Sprite Sheet Atlas Forge */}
      <div
        data-testid="pixel-sprite-forge-v6"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
              Pixel Sprite Drawing Engine v6 · 512×512 PNG/WebP Atlas · Loomis Face &amp; Cloth Drape
            </p>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Character &amp; Sprite Sheet Studio Forge
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {([64, 128, 256] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSpriteLod(sz)}
                className={`h-8 rounded-lg px-2.5 font-mono font-semibold ${
                  spriteLod === sz
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {sz}px
              </button>
            ))}
            <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={spriteDither}
                onChange={(e) => setSpriteDither(e.target.checked)}
                className="accent-amber-500"
              />
              Dither
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={spritePrompt}
            onChange={(e) => setSpritePrompt(e.target.value)}
            placeholder="Describe age, face shape, eyes, hair, expression, outfit & style..."
            className="flex-1 min-w-[240px] h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
          />
          <button
            type="button"
            data-testid="generate-sprite-atlas-btn"
            onClick={() =>
              setSpriteAtlas(
                generateSpriteAtlas512(spritePrompt, {
                  lodSize: spriteLod,
                  enableDither: spriteDither,
                  styleBible: project.styleBible,
                })
              )
            }
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-amber-500 px-4 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Render Sprite &amp; 512×512 Atlas
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-3 flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] [background-size:16px_16px] p-4">
            <canvas
              ref={singleSpriteCanvasRef}
              className="h-36 w-36"
              style={{ imageRendering: 'pixelated' }}
            />
            <div className="flex items-center gap-1.5">
              {(['idle', 'walk', 'attack'] as const).map((anim) => (
                <button
                  key={anim}
                  type="button"
                  onClick={() => {
                    setSpriteAnim(anim);
                    setSpriteFrame((n) => n + 1);
                  }}
                  className={`rounded px-2 py-0.5 text-[11px] font-semibold capitalize ${
                    spriteAnim === anim
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900/80 text-slate-200 border border-slate-700'
                  }`}
                >
                  {anim}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 flex flex-col items-center justify-center gap-2">
            {spriteAtlas.atlasDataUrlPng && (
              <img
                src={spriteAtlas.atlasDataUrlPng}
                alt="512x512 Generated Sprite Atlas"
                className="h-40 w-40 object-contain rounded-lg border border-slate-300 dark:border-slate-700 bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] [background-size:12px_12px]"
                style={{ imageRendering: 'pixelated' }}
              />
            )}
            <div className="font-mono text-[11px] text-slate-500 tabular-nums">
              512×512 Atlas · {spriteAtlas.frames.length} Frames ({spriteAtlas.frameSize}px cell)
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2.5 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1">
              <div className="font-mono text-[11px] uppercase text-emerald-600 dark:text-emerald-400">
                Validation Gate ({spriteAtlas.validation.passed ? 'PASSED' : 'REPAIRED'}) · {spriteAtlas.validation.shadingToneCount} Tones
              </div>
              {spriteAtlas.validation.checks.map((chk) => (
                <div key={chk.id} className="text-[11px] text-slate-700 dark:text-slate-300">
                  {chk.passed ? 'OK' : 'FIX'} · {chk.label} — <span className="text-slate-500">{chk.detail}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {spriteAtlas.previewDataUrlPng && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(spriteAtlas.previewDataUrlPng, `sprite-${spriteLod}px.png`)}
                  className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Sprite PNG
                </button>
              )}
              {spriteAtlas.atlasDataUrlPng && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(spriteAtlas.atlasDataUrlPng, 'sprite-atlas-512.png')}
                  className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Atlas PNG
                </button>
              )}
              {spriteAtlas.atlasDataUrlWebp && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(spriteAtlas.atlasDataUrlWebp, 'sprite-atlas-512.webp')}
                  className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Atlas WebP
                </button>
              )}
              <button
                type="button"
                onClick={() => downloadTextFile(spriteAtlas.atlasMetadataJson, 'sprite-atlas-512.json', 'application/json')}
                className="inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 dark:bg-slate-100 px-3 text-xs font-semibold text-white dark:text-slate-900"
              >
                <Download className="h-3.5 w-3.5" />
                Atlas JSON
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
