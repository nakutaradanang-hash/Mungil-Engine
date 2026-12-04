import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Cpu, ExternalLink, Layers, RefreshCw, Search, Sparkles } from 'lucide-react';
import {
  GITHUB_33_KEYWORDS,
  fetchLiveGitHubTop10,
  search33KeywordsCatalog,
} from '../engine/github33Catalog';
import { runLocalAiSelfLearningCycle } from '../engine/localAiEngine';
import {
  MULTI_DOMAIN_REFERENCE_LIBRARY,
  REFERENCE_DOMAIN_TABS,
  searchReferenceLibrary,
  type ReferenceDomainId,
} from '../engine/referenceLibrary';
import {
  TOP_100_ENGINE_CATEGORIES,
  UNIVERSAL_ASSET_ADAPTERS,
  researchTop100EnginesForPrompt,
  searchTop100GameEngines,
} from '../engine/top100GameEngines';
import type {
  GitHubRepoEntry,
  ProjectionMode,
  Top100EngineCategory,
  Top100EngineResearchReport,
} from '../engine/types';

interface GitHub33PanelProps {
  adoptedRepos: string[];
  onToggleAdoptRepo: (repo: string) => void;
  projectPrompt?: string;
  projectGenre?: string;
  targetDevice?: string;
  projectionMode?: ProjectionMode;
  engineResearch?: Top100EngineResearchReport;
  onAdoptEnginePattern?: (engineName: string, dnaTag: string, recommendedMechanics: string[]) => void;
}

export const GitHub33Panel: React.FC<GitHub33PanelProps> = ({
  adoptedRepos,
  onToggleAdoptRepo,
  projectPrompt = 'Cyber-Nusantara 3D action platformer with parkour dash parry for Itel A70 mobile & desktop',
  projectGenre = '3D Action RPG',
  targetDevice = 'Itel A70 Android 5+',
  projectionMode = '3d_pbr',
  engineResearch: initialEngineResearch,
  onAdoptEnginePattern,
}) => {
  const [selectedKeyword, setSelectedKeyword] = useState<string>('all');
  const [selectedRefDomain, setSelectedRefDomain] = useState<ReferenceDomainId | 'all'>('all');
  const [curatedRefIds, setCuratedRefIds] = useState<string[]>([]);
  const [curateFeedback, setCurateFeedback] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [liveOverrides, setLiveOverrides] = useState<Record<string, GitHubRepoEntry[]>>({});
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  // Top 100 Engines Compatibility & AI Cross-Engine Research State
  const [engineSearch, setEngineSearch] = useState('');
  const [selectedEngineCategory, setSelectedEngineCategory] = useState<Top100EngineCategory | 'all'>('all');
  const [selectedPlatform, setSelectedPlatform] = useState<'All' | 'Desktop' | 'Mobile' | 'Web'>('All');
  const [researchDeviceProfile, setResearchDeviceProfile] = useState<'mobile' | 'cross' | 'desktop'>('mobile');
  const [adoptedEngineIds, setAdoptedEngineIds] = useState<string[]>([]);
  const [showAll100Engines, setShowAll100Engines] = useState(false);

  const liveEngineResearch = useMemo(() => {
    const devLabel =
      researchDeviceProfile === 'mobile'
        ? 'Itel A70 Android 5+ low-entry mobile'
        : researchDeviceProfile === 'desktop'
          ? 'Desktop 4K Ultra PC'
          : targetDevice;
    if (
      initialEngineResearch &&
      researchDeviceProfile === 'mobile' &&
      initialEngineResearch.promptQuery === projectPrompt &&
      initialEngineResearch.dimensionMode === projectionMode
    ) {
      return initialEngineResearch;
    }
    return researchTop100EnginesForPrompt(projectPrompt, projectionMode, devLabel, projectGenre);
  }, [initialEngineResearch, projectGenre, projectPrompt, projectionMode, researchDeviceProfile, targetDevice]);

  const filteredEngines = useMemo(
    () => searchTop100GameEngines(engineSearch, selectedEngineCategory, selectedPlatform),
    [engineSearch, selectedEngineCategory, selectedPlatform]
  );

  const visibleEngines = showAll100Engines ? filteredEngines : filteredEngines.slice(0, 12);

  const groups = useMemo(() => {
    const base = search33KeywordsCatalog(query, selectedKeyword);
    return base.map((g) => ({
      ...g,
      repos: Object.hasOwn(liveOverrides, g.keyword) ? liveOverrides[g.keyword] : g.repos,
    }));
  }, [query, selectedKeyword, liveOverrides]);

  const filteredReferences = useMemo(
    () => searchReferenceLibrary(query, selectedRefDomain),
    [query, selectedRefDomain]
  );

  const totalShownRepos = groups.reduce((acc, g) => acc + g.repos.length, 0);

  const handleRefreshLive = async () => {
    const targetKw = selectedKeyword === 'all' ? 'game' : selectedKeyword;
    setLoadingLive(true);
    setLiveError(null);
    try {
      const fresh = await fetchLiveGitHubTop10(targetKw);
      if (fresh.length > 0) {
        setLiveOverrides((prev) => ({ ...prev, [targetKw]: fresh }));
      }
    } catch {
      setLiveError('GitHub public rate limit reached — displaying curated offline DNA catalog.');
    } finally {
      setLoadingLive(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* GitHub 33 Keywords Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
              33 Keywords × Top 10 Open-Source Repositories = 330 DNA Connectors
            </p>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              GitHub Ecosystem &amp; Multi-Agent Skill Catalog
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            <span>{adoptedRepos.length} Adopted</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-600 dark:text-slate-400">{totalShownRepos} Visible</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 330 repos by keyword, license, or engine integration..."
              className="h-9 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="button"
            onClick={handleRefreshLive}
            disabled={loadingLive}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingLive ? 'animate-spin' : ''}`} />
            Sync Live GitHub Top 10 ({selectedKeyword === 'all' ? 'game' : selectedKeyword})
          </button>
        </div>

        {liveError && <div className="text-xs text-amber-600 dark:text-amber-400">{liveError}</div>}

        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedKeyword('all')}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
              selectedKeyword === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500'
            }`}
          >
            All 33 Keywords
          </button>
          {GITHUB_33_KEYWORDS.map((kw) => (
            <button
              key={kw}
              type="button"
              onClick={() => setSelectedKeyword(kw)}
              className={`rounded-lg px-2.5 py-1 font-mono text-[11px] ${
                selectedKeyword === kw
                  ? 'bg-amber-500 font-semibold text-slate-950'
                  : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500'
              }`}
            >
              {kw}
            </button>
          ))}
        </div>
      </div>

      {/* Top 100 Popular Game Engines Compatibility & AI Project Research */}
      <div
        data-testid="top100-engines-card"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
              Top 100 Game Engines Compatibility Matrix · Desktop, Mobile (Android 5+/iOS) &amp; Web
            </p>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Cpu className="h-4 w-4 text-amber-500" />
              Cross-Engine AI Research &amp; Universal Project Adapter ({filteredEngines.length}/100 Engines)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'mobile', label: 'Itel A70 Mobile' },
              { id: 'cross', label: 'Cross-Platform' },
              { id: 'desktop', label: 'Desktop Ultra' },
            ] as const).map((prof) => (
              <button
                key={prof.id}
                type="button"
                data-testid={`research-profile-${prof.id}`}
                onClick={() => setResearchDeviceProfile(prof.id)}
                className={`h-8 rounded-lg px-2.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                  researchDeviceProfile === prof.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500'
                }`}
              >
                {prof.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live AI Research Synthesis: Top 5 Matched Engines + 7 World-Class Craft Pillars */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase text-amber-600 dark:text-amber-400">
              AI Research Synthesis · {liveEngineResearch.targetDeviceMode.replace(/_/g, ' ')} ({liveEngineResearch.dimensionMode})
            </span>
            <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
              {liveEngineResearch.efficiencyGainSummary}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {liveEngineResearch.topMatchedEngines.map((match) => (
              <div
                key={match.engine.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="font-bold text-slate-900 dark:text-white truncate">
                    #{match.engine.rank} {match.engine.name}
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">{match.fitScore}%</span>
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  Mobile {match.mobileFit}% · Desktop {match.desktopFit}%
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                  {match.extractedPattern}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {[
              { label: 'Graphics & Art', text: liveEngineResearch.synthesizedCraftPillars.graphicsArt },
              { label: 'Audiovisual', text: liveEngineResearch.synthesizedCraftPillars.audiovisual },
              { label: 'Story & Plot', text: liveEngineResearch.synthesizedCraftPillars.storyPlot },
              { label: 'Game Mechanics', text: liveEngineResearch.synthesizedCraftPillars.gameMechanics },
              { label: 'UI / UX HUD', text: liveEngineResearch.synthesizedCraftPillars.uiUx },
              { label: 'I/O & Persistence', text: liveEngineResearch.synthesizedCraftPillars.ioPersistence },
              { label: 'AI Architecture', text: liveEngineResearch.synthesizedCraftPillars.aiArchitecture },
            ].map((pillar) => (
              <div
                key={pillar.label}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-2.5 space-y-0.5"
              >
                <div className="font-mono text-[10px] font-bold uppercase text-sky-600 dark:text-sky-400">
                  {pillar.label}
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">{pillar.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Universal Format & Project Adapter Matrix */}
        <div className="space-y-2">
          <div className="font-mono text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-amber-500" />
            Universal Multi-Engine Asset &amp; Script Adapters ({UNIVERSAL_ASSET_ADAPTERS.length} Pipelines)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
            {UNIVERSAL_ASSET_ADAPTERS.map((ad) => (
              <div
                key={ad.targetQolbuModule}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 space-y-1"
              >
                <div className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  → {ad.targetQolbuModule}
                </div>
                <div className="text-[11px] font-semibold text-slate-900 dark:text-white leading-snug">
                  {ad.sourceFamily}
                </div>
                <div className="font-mono text-[10px] text-slate-500 truncate">
                  {ad.extensions.join(' ')}
                </div>
                <p className="text-[10px] text-emerald-700 dark:text-emerald-400 leading-snug">
                  {ad.mobileBudgetGuard}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Filter Controls for All 100 Engines */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              data-testid="top100-engine-search"
              value={engineSearch}
              onChange={(e) => setEngineSearch(e.target.value)}
              placeholder="Filter 100 engines by name, language, format (.glb, .tmj, .lua, .ink), or trait..."
              className="h-8 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-3 text-xs text-slate-900 dark:text-white"
            />
          </div>
          {(['All', 'Desktop', 'Mobile', 'Web'] as const).map((plat) => (
            <button
              key={plat}
              type="button"
              data-testid={`top100-platform-${plat.toLowerCase()}`}
              onClick={() => setSelectedPlatform(plat)}
              className={`h-8 rounded-lg px-2.5 text-[11px] font-semibold ${
                selectedPlatform === plat
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500'
              }`}
            >
              {plat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TOP_100_ENGINE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              data-testid={`top100-cat-${cat.id}`}
              onClick={() => setSelectedEngineCategory(cat.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                selectedEngineCategory === cat.id
                  ? 'bg-amber-500 font-semibold text-slate-950'
                  : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleEngines.map((eng) => {
            const isAdopted = adoptedEngineIds.includes(eng.id) || adoptedRepos.includes(`engine:${eng.id}`);
            return (
              <div
                key={eng.id}
                data-testid={`engine100-card-${eng.id}`}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 flex flex-col justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      #{eng.rank} · {eng.dimensions}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      {eng.license} · {eng.primaryLang}
                    </span>
                  </div>
                  <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {eng.name}
                  </div>
                  <div className="font-mono text-[10px] text-sky-600 dark:text-sky-400 truncate">
                    {eng.platforms.join(' / ')} · {eng.renderPipeline}
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300">{eng.flagshipShippedTrait}</p>
                  <p className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                    Qolbu Adapter: {eng.mungilAdapterStrategy}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 text-[10px] font-mono">
                  <span className="text-slate-500 truncate">{eng.formatsSupported.join(' ')}</span>
                  <button
                    type="button"
                    data-testid={`adopt-engine-${eng.id}`}
                    onClick={() => {
                      runLocalAiSelfLearningCycle({
                        sourceUrl: `https://mungil-engine.local/engines/${eng.id}`,
                        domain: 'architecture',
                        title: `${eng.name} Compatibility Pattern`,
                        summary: `${eng.flagshipShippedTrait} -> ${eng.mungilAdapterStrategy}`,
                      });
                      setAdoptedEngineIds((prev) => (prev.includes(eng.id) ? prev : [...prev, eng.id]));
                      onAdoptEnginePattern?.(
                        eng.name,
                        `engine:${eng.id}`,
                        liveEngineResearch.recommendedRuntimeOverrides.mechanicsTags ?? ['dash-parry-hitstop']
                      );
                      setCurateFeedback(
                        `Adopted "${eng.name}" (#${eng.rank}) craft & adapter rules into Local AI & Studio Pipeline.`
                      );
                    }}
                    className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2 py-1 font-sans text-[11px] font-semibold ${
                      isAdopted
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-amber-500 hover:text-slate-950'
                    }`}
                  >
                    {isAdopted ? <Check className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                    {isAdopted ? 'Adopted Pattern' : 'Adopt Pattern into AI'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filteredEngines.length > 12 && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              data-testid="toggle-all-100-engines-btn"
              onClick={() => setShowAll100Engines((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500"
            >
              {showAll100Engines
                ? 'Collapse to Top 12 Engines'
                : `Show All ${filteredEngines.length} Compatible Engines`}
            </button>
          </div>
        )}
      </div>

      {/* Multi-Domain Reference Knowledge Atlas */}
      <div
        data-testid="reference-atlas-card"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase text-amber-600 dark:text-amber-400">
              {MULTI_DOMAIN_REFERENCE_LIBRARY.length} Curated Open-Source References · {REFERENCE_DOMAIN_TABS.length - 1} Specialized Domains
            </p>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-amber-500" />
              Multi-Domain Reference Knowledge Atlas
            </h3>
          </div>
          <div className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
            {filteredReferences.length} References Matched · {curatedRefIds.length} Curated to Local AI
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {REFERENCE_DOMAIN_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`ref-domain-tab-${tab.id}`}
              onClick={() => setSelectedRefDomain(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                selectedRefDomain === tab.id
                  ? 'bg-amber-500 font-semibold text-slate-950'
                  : 'border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {curateFeedback && (
          <div
            data-testid="reference-curate-feedback"
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300"
          >
            {curateFeedback}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredReferences.map((entry) => {
            const isCurated = curatedRefIds.includes(entry.id);
            return (
              <div
                key={entry.id}
                data-testid={`ref-entry-${entry.id}`}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-amber-600 dark:text-amber-400 font-semibold truncate">
                      {entry.domainLabel}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      {entry.license}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {entry.title}
                    </div>
                    <a
                      href={entry.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[11px] text-sky-600 dark:text-sky-400 hover:text-amber-500 inline-flex items-center gap-1 shrink-0"
                    >
                      <span>{entry.repoOrSource}</span>
                      <ExternalLink className="h-3 w-3 opacity-70" />
                    </a>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">{entry.engineApplication}</p>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {entry.snippetSummary}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 text-[11px]">
                  <span className="font-mono text-slate-500 dark:text-slate-400 truncate">
                    {entry.keywords.join(' · ')}
                  </span>
                  <button
                    type="button"
                    data-testid={`curate-ref-${entry.id}`}
                    onClick={() => {
                      const res = runLocalAiSelfLearningCycle({
                        sourceUrl: entry.url,
                        domain: entry.domain,
                        title: entry.title,
                        summary: `${entry.engineApplication} (${entry.snippetSummary})`,
                      });
                      setCuratedRefIds((prev) => (prev.includes(entry.id) ? prev : [...prev, entry.id]));
                      setCurateFeedback(
                        `Curated "${entry.title}" into Local AI cycle #${res.state.cycleCount} (${res.state.curatedSources.length} active sources).`
                      );
                    }}
                    className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 font-semibold ${
                      isCurated
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-amber-500 hover:text-slate-950'
                    }`}
                  >
                    {isCurated ? <Check className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                    {isCurated ? 'Curated into AI' : 'Curate into Local AI'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Keyword Groups & Ranked Repositories */}
      <div className="space-y-4">
        {groups.map((group) => (
          <div
            key={group.keyword}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold uppercase text-amber-600 dark:text-amber-400">
                  #{group.keyword}
                </span>
                <span className="text-xs text-slate-500">·</span>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{group.category}</span>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                Top {group.repos.length} Free OSS
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {group.repos.map((repo) => {
                const isAdopted = adoptedRepos.includes(repo.repo);
                return (
                  <div
                    key={`${group.keyword}-${repo.repo}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <a
                          href={repo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono font-semibold text-slate-900 dark:text-white hover:text-amber-500 inline-flex items-center gap-1 truncate"
                        >
                          <span className="text-slate-400">#{repo.rank}</span>
                          <span className="truncate">{repo.repo}</span>
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                        </a>
                        <span className="font-mono text-[11px] tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                          {repo.starsLabel} · {repo.license}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{repo.description}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-800 text-[11px]">
                      <span className="text-sky-700 dark:text-sky-300 truncate">{repo.dnaIntegration}</span>
                      <button
                        type="button"
                        onClick={() => onToggleAdoptRepo(repo.repo)}
                        className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 font-semibold ${
                          isAdopted
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-amber-500 hover:text-slate-950'
                        }`}
                      >
                        {isAdopted && <Check className="h-3 w-3" />}
                        {isAdopted ? 'Adopted' : 'Adopt DNA'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
