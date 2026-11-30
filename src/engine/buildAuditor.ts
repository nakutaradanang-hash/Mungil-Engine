import { validateAssetPipelinePreBuild, validateStateMachine } from './stateMachine';
import type {
  BuildAuditorFinding,
  BuildAuditorReport,
  PreBuildAssetInput,
  StateMachineSpec,
} from './types';

const TERMINAL_STATE_NAME_RE = /(victory|gameover|dead|end|clear|quit|exit)/i;

/**
 * Automated BuildAuditor Agent.
 * Scans `stateMachine.ts` specs and `assetConfigs` before every production build for:
 *  1) Dead code (unreachable states, orphan/empty script hooks, dead-end non-terminal states, zero-byte/empty asset configs)
 *  2) Redundant double constructors (duplicate scriptHook constructors across states, duplicate from+trigger transitions, duplicate asset registrations)
 *  3) Budget hazards (draw calls / texel density exceeding Itel A70 targets)
 */
export function runBuildAuditorScan(
  stateMachine: StateMachineSpec,
  assetConfigs: PreBuildAssetInput[],
  sceneDrawCalls: number = 24
): BuildAuditorReport {
  const findings: BuildAuditorFinding[] = [];
  const fsmValidation = validateStateMachine(stateMachine);

  // 1. Dead Code Scan in stateMachine.ts
  for (const unreachableId of fsmValidation.unreachableStates) {
    findings.push({
      id: `audit-dead-state-${unreachableId}`,
      category: 'dead_code',
      severity: 'error',
      source: 'stateMachine.ts',
      symbol: `state:${unreachableId}`,
      message: `Unreachable state '${unreachableId}' has no inbound path from initial state.`,
      remediation: `Connect an inbound transition into '${unreachableId}' or prune dead state node.`,
    });
  }

  for (const danglingId of fsmValidation.danglingTransitions) {
    findings.push({
      id: `audit-dangling-tr-${danglingId}`,
      category: 'dead_code',
      severity: 'error',
      source: 'stateMachine.ts',
      symbol: `transition:${danglingId}`,
      message: `Dangling transition '${danglingId}' points to a missing state ID.`,
      remediation: `Fix source/target ID on '${danglingId}' or remove orphaned transition.`,
    });
  }

  for (const deadEndId of fsmValidation.deadEndStates) {
    const node = stateMachine.nodes.find((n) => n.id === deadEndId);
    if (node && !TERMINAL_STATE_NAME_RE.test(node.id) && !TERMINAL_STATE_NAME_RE.test(node.name)) {
      findings.push({
        id: `audit-deadend-${deadEndId}`,
        category: 'dead_code',
        severity: 'warning',
        source: 'stateMachine.ts',
        symbol: `state:${deadEndId}`,
        message: `Non-terminal state '${deadEndId}' has no outbound exit transitions.`,
        remediation: `Add recovery/exit transition out of '${deadEndId}' to prevent soft-locks.`,
      });
    }
  }

  // 2. Redundant Double Constructors & Orphan Script Hooks in stateMachine.ts
  const seenHooks = new Map<string, string[]>();
  const seenConstructors = new Map<string, string[]>();

  for (const node of stateMachine.nodes) {
    const cleanHook = node.scriptHook.trim();
    if (!cleanHook) {
      findings.push({
        id: `audit-empty-hook-${node.id}`,
        category: 'dead_code',
        severity: 'warning',
        source: 'stateMachine.ts',
        symbol: `state:${node.id}.scriptHook`,
        message: `State '${node.id}' defines an empty scriptHook binding.`,
        remediation: `Bind a concrete lifecycle handler (e.g. on${node.id}Update()).`,
      });
    } else {
      const list = seenHooks.get(cleanHook) ?? [];
      list.push(node.id);
      seenHooks.set(cleanHook, list);
    }

    const onEnterKey = node.onEnter.trim().toLowerCase();
    if (onEnterKey && /(alloc|init|create|new |construct|pool)/i.test(onEnterKey)) {
      const list = seenConstructors.get(onEnterKey) ?? [];
      list.push(node.id);
      seenConstructors.set(onEnterKey, list);
    }
  }

  for (const [hook, stateIds] of seenHooks.entries()) {
    if (stateIds.length > 1) {
      findings.push({
        id: `audit-dup-hook-${hook}`,
        category: 'double_constructor',
        severity: 'error',
        source: 'stateMachine.ts',
        symbol: hook,
        message: `Redundant double constructor/hook '${hook}' bound across states [${stateIds.join(', ')}].`,
        remediation: `Extract unique state hooks or move shared allocator to Boot state.`,
      });
    }
  }

  for (const [ctor, stateIds] of seenConstructors.entries()) {
    if (stateIds.length > 1) {
      findings.push({
        id: `audit-dup-ctor-${ctor}`,
        category: 'double_constructor',
        severity: 'error',
        source: 'stateMachine.ts',
        symbol: ctor,
        message: `Redundant double allocator/constructor '${ctor}' executed in [${stateIds.join(', ')}].`,
        remediation: `Consolidate SoA pool allocation into a single pre-warmed constructor.`,
      });
    }
  }

  const seenTransitions = new Map<string, string[]>();
  for (const t of stateMachine.transitions) {
    const key = `${t.from}::${t.trigger.trim().toLowerCase()}`;
    const list = seenTransitions.get(key) ?? [];
    list.push(`${t.id}->${t.to}`);
    seenTransitions.set(key, list);
  }
  for (const [key, list] of seenTransitions.entries()) {
    if (list.length > 1) {
      findings.push({
        id: `audit-dup-transition-${key}`,
        category: 'double_constructor',
        severity: 'warning',
        source: 'stateMachine.ts',
        symbol: key,
        message: `Duplicate transition handler for '${key}' (${list.join(', ')}).`,
        remediation: `Merge or disambiguate guards so trigger routes deterministically.`,
      });
    }
  }

  // 3. Asset Config Scan (Duplicate registrations, dead/zero-size assets, budget overflows)
  const seenAssets = new Map<string, PreBuildAssetInput[]>();
  for (const asset of assetConfigs) {
    const normalizedName = asset.name.trim().toLowerCase();
    const list = seenAssets.get(normalizedName) ?? [];
    list.push(asset);
    seenAssets.set(normalizedName, list);

    if (asset.sizeKb <= 0) {
      findings.push({
        id: `audit-empty-asset-${asset.name}`,
        category: 'dead_code',
        severity: 'warning',
        source: 'assetConfig',
        symbol: asset.name,
        message: `Zero-byte or stub asset entry '${asset.name}' occupies manifest slot without payload.`,
        remediation: `Remove unused manifest entry or bake valid asset bundle.`,
      });
    }
  }

  for (const [assetName, dupes] of seenAssets.entries()) {
    if (dupes.length > 1) {
      findings.push({
        id: `audit-dup-asset-${assetName}`,
        category: 'double_constructor',
        severity: 'error',
        source: 'assetConfig',
        symbol: dupes[0].name,
        message: `Redundant double asset registration for '${dupes[0].name}' (${dupes.length}x entries) risks double GPU texture/mesh allocation.`,
        remediation: `Deduplicate asset manifest reference and share single VirtualTexture/InstancedMesh pool.`,
      });
    }
  }

  const assetPreBuild = validateAssetPipelinePreBuild(assetConfigs, sceneDrawCalls);
  for (const issue of assetPreBuild.flaggedAssets) {
    findings.push({
      id: `audit-asset-${issue.assetName}`,
      category: 'asset_budget',
      severity: issue.severity,
      source: 'assetConfig',
      symbol: issue.assetName,
      message: issue.reason,
      remediation: issue.remediation,
    });
  }

  const deadCodeCount = findings.filter((f) => f.category === 'dead_code').length;
  const doubleConstructorCount = findings.filter((f) => f.category === 'double_constructor').length;
  const assetBudgetCount = findings.filter((f) => f.category === 'asset_budget').length;
  const hasBlocking = findings.some((f) => f.severity === 'error');
  const passed = findings.length === 0;

  const summaryTitle = passed
    ? 'BuildAuditor Pre-Build Scan: Clean (0 Dead Code, 0 Double Constructors)'
    : `BuildAuditor Pre-Build Scan: ${findings.length} Issue(s) Flagged${hasBlocking ? ' (Action Required)' : ''}`;

  const summaryBody = passed
    ? `Scanned ${stateMachine.nodes.length} FSM states (${stateMachine.transitions.length} transitions) and ${assetConfigs.length} asset configs. Zero dead code, zero redundant double constructors, and <=35 DC / <1GB VRAM contracts verified.`
    : `Scanned ${stateMachine.nodes.length} states & ${assetConfigs.length} assets: ${deadCodeCount} dead-code, ${doubleConstructorCount} double-constructor, ${assetBudgetCount} asset-budget findings. Top: ${findings
        .slice(0, 2)
        .map((f) => `[${f.symbol}] ${f.message}`)
        .join(' | ')}`;

  return {
    auditId: `audit-${Date.now()}`,
    passed,
    scannedAt: new Date().toISOString(),
    statesScanned: stateMachine.nodes.length,
    transitionsScanned: stateMachine.transitions.length,
    assetsScanned: assetConfigs.length,
    deadCodeCount,
    doubleConstructorCount,
    assetBudgetCount,
    findings,
    summaryTitle,
    summaryBody,
  };
}
