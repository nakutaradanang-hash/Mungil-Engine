import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AudioChannelPool,
  DoubleBufferedTransforms,
  QOLBU_12_LAYERS,
  QOLBU_CONSTANTS,
  SoAWorld,
  evaluateOriginRebase,
  fastClampDt,
  isValidMove,
  runQolbu8StageAudit,
} from './qolbuCore';
import {
  createDefaultStateMachine,
  generateTechnicalDocs,
  runAssetCompilationGuard,
  runAutomatedLogicTests,
  stepStateMachine,
  validateStateMachine,
} from './stateMachine';
import { auditBinarySizeOptimization } from './assetAtlas';
import { computeArenaTopologyCoords } from './gameplayKernel';
import { GITHUB_33_GROUPS, GITHUB_33_KEYWORDS, search33KeywordsCatalog } from './github33Catalog';
import {
  MasterOrchestrationController,
  runMasterOrchestrationController,
} from './masterOrchestrator';
import {
  MULTI_DOMAIN_REFERENCE_LIBRARY,
  REFERENCE_DOMAIN_TABS,
  searchReferenceLibrary,
} from './referenceLibrary';
import {
  getLocalAiSelfLearningState,
  recordLocalAiArmOutcome,
  resetLocalAiSelfLearningState,
  runLocalAiSelfLearningCycle,
  selectVariationArmThompsonUcb,
  synthesizeLocalFreeTierAi,
} from './localAiEngine';
import { runBuildAuditorScan, scanDeprecatedEngineCode } from './buildAuditor';
import { buildMobilePerformancePdfModel, generateBuildAnalysisPdfBytes } from './pdfExport';
import {
  AAA_DEPARTMENTS_18,
  buildProjectFromPrompt,
  generateAndroidItelA70BuildPack,
  generateDesktopExeBuildPack,
  generatePlayableHtml5Export,
  generateProcedural3DMeshExport,
  runEngineCiCdPipeline,
  runEventDrivenTriadOrchestration,
  runMultiAgentTaskQueuePipeline,
} from './studioPipeline';

test('Qolbu v13.0 enforces 9 Larangan Mutlak, 12 Layers, SoA ECS, and passes 8-stage Itel A70 audit', () => {
  assert.equal(QOLBU_12_LAYERS.length, 12);
  const totalSystems = QOLBU_12_LAYERS.reduce((acc, l) => acc + l.systems.length, 0);
  assert.ok(totalSystems >= 50);

  assert.equal(fastClampDt(0.001), QOLBU_CONSTANTS.DT_MIN_SEC);
  assert.equal(fastClampDt(0.9), QOLBU_CONSTANTS.DT_MAX_SEC);
  assert.equal(fastClampDt(Number.NaN), QOLBU_CONSTANTS.DT_MAX_SEC);

  assert.equal(isValidMove(0, 0, 0, 3, 0, 4), true);
  assert.equal(isValidMove(0, 0, 0, Number.NaN, 0, 0), false);
  assert.equal(isValidMove(0, 0, 0, 0, -250, 0), false);
  assert.equal(isValidMove(0, 0, 0, 999, 0, 0), false);

  const rebase = evaluateOriginRebase(1250, -640, 0, 0);
  assert.equal(rebase.rebased, true);
  assert.equal(rebase.shiftX, 1000);
  assert.equal(rebase.shiftZ, -500);

  const ecs = new SoAWorld(128);
  const ids: number[] = [];
  for (let i = 0; i < 128; i++) ids.push(ecs.alloc());
  assert.equal(ecs.activeCount, 128);
  assert.equal(ecs.alloc(), -1);
  for (const id of ids) ecs.free(id);
  assert.equal(ecs.activeCount, 0);

  const db = new DoubleBufferedTransforms(128);
  assert.equal(db.writeBack(0, 15, 2, -9), true);
  assert.equal(db.writeBack(0, Number.NaN, 2, -9), false);
  db.swapBuffers();
  assert.equal(db.frontX[0], 15);

  const audioPool = new AudioChannelPool(16);
  for (let i = 0; i < 16; i++) assert.ok(audioPool.acquire(i + 1) >= 0);
  assert.equal(audioPool.acquire(99), -1);

  const audit = runQolbu8StageAudit(24, 187);
  assert.equal(audit.allPassed, true);
  assert.equal(audit.fuzzBlockedCount, 2000);
});

test('State machine validates transitions, catches asset compile issues, and updates tech docs', () => {
  const fsm = createDefaultStateMachine('3D Action');
  const report = validateStateMachine(fsm);
  assert.equal(report.valid, true);
  assert.equal(report.unreachableStates.length, 0);

  const step1 = stepStateMachine(fsm, 'boot', 'ASSETS_VERIFIED');
  assert.equal(step1.transitioned, true);
  assert.equal(step1.nextStateId, 'idle');

  const guard = runAssetCompilationGuard([
    { name: 'hero_rig.glb', kind: 'mesh', sizeKb: 420, tris: 85000 },
    { name: 'bad_norm.obj', kind: 'mesh', sizeKb: 120, hasNaN: true },
    { name: 'arena_tile.png', kind: 'texture', sizeKb: 640 },
    { name: 'oversized.pak', kind: 'mesh', sizeKb: 90000 },
  ]);
  assert.equal(guard.recoveredCount, 2);
  assert.equal(guard.fatalCount, 1);

  const tests = runAutomatedLogicTests(fsm, 24, 187);
  assert.equal(tests.every((t) => t.passed), true);

  const project = buildProjectFromPrompt('Nusantara Sanctuary 3D Parkour');
  const docs = generateTechnicalDocs(project.brief, project.gdd, project.styleBible, fsm, tests, 'v13.0.1');
  assert.ok(docs.includes('State Machine Specification'));
  assert.ok(docs.includes('6/6 Passed'));
});

test('AAA Multi-Agent Studio builds 18 departments, 3D exports, Android Itel A70 pack, and 33x10 GitHub catalog', () => {
  assert.equal(AAA_DEPARTMENTS_18.length, 18);
  const project = buildProjectFromPrompt('Cyber Nusantara 3D Action RPG');
  assert.equal(project.agents.length, 18);
  assert.ok(project.eventBus.length >= 4);
  assert.equal(project.gdd.pillars.length, 3);
  assert.equal(project.styleBible.palette.length, 5);

  const mesh = generateProcedural3DMeshExport('Guardian', 'hero');
  assert.ok(mesh.objText.includes('v ') && mesh.objText.includes('f '));
  const gltf = JSON.parse(mesh.gltfJson) as { asset: { version: string } };
  assert.equal(gltf.asset.version, '2.0');

  const apk = generateAndroidItelA70BuildPack(project.brief);
  assert.ok(apk.buildGradleKts.includes('minSdk = 21'));
  assert.ok(apk.mainActivityKt.includes('Dispatchers.IO'));

  assert.equal(GITHUB_33_KEYWORDS.length, 33);
  assert.equal(GITHUB_33_GROUPS.length, 33);
  for (const grp of GITHUB_33_GROUPS) {
    assert.equal(grp.repos.length, 10, `Expected 10 repos for ${grp.keyword}`);
  }
  const filtered = search33KeywordsCatalog('three', '3d');
  assert.equal(filtered.length, 1);
  assert.ok(filtered[0].repos.some((r) => r.repo === 'mrdoob/three.js'));

  assert.ok(apk.proguardRulesPro.includes('-optimizationpasses 5'));
  assert.ok(apk.androidManifestXml.includes('hardwareAccelerated="true"'));
});

test('Pre-build asset pipeline validates draw calls, texel density, and message-bus feedback loops', async () => {
  const { validateAssetPipelinePreBuild } = await import('./stateMachine');
  const { StudioMessageBus } = await import('./studioPipeline');

  const clean = validateAssetPipelinePreBuild(
    [
      { name: 'hero.gltf', kind: 'mesh', drawCalls: 6, texelDensityPxPerM: 512, tris: 4200, sizeKb: 420 },
      { name: 'stone.astc', kind: 'texture', drawCalls: 1, texelDensityPxPerM: 512, sizeKb: 900 },
    ],
    24
  );
  assert.equal(clean.passed, true);
  assert.equal(clean.flaggedAssets.length, 0);

  const flagged = validateAssetPipelinePreBuild(
    [
      { name: 'heavy_city.fbx', kind: 'mesh', drawCalls: 18, texelDensityPxPerM: 2048, tris: 74000, sizeKb: 8200 },
    ],
    42
  );
  assert.equal(flagged.passed, false);
  assert.ok(flagged.flaggedAssets.length >= 3);

  const bus = new StudioMessageBus();
  let receivedCount = 0;
  const unsub = bus.subscribe('*', () => {
    receivedCount += 1;
  });
  const proj = buildProjectFromPrompt('Isometric 2.5D Tactical Action');
  const history = bus.runTriadValidationLoop(proj.brief, 42, 310);
  unsub();
  assert.equal(receivedCount, 3);
  assert.ok(history.some((m) => m.channel === 'error'));
  assert.ok(proj.agents.some((a) => a.triadRole === 'Creative Director'));
  assert.ok(proj.agents.some((a) => a.triadRole === 'Art Lead'));
  assert.ok(proj.agents.some((a) => a.triadRole === 'Lead Engineer'));
});

test('18-Agent DAG resolves in topological order, tunes RuntimeConfig accurately, and generates Playable HTML5 build', async () => {
  const {
    resolveAgentDagOrder,
    synthesizeRuntimeConfig,
    runAll18AgentsPipeline,
    generatePlayableHtml5Export,
  } = await import('./studioPipeline');
  const { qolbuAudio } = await import('./audioSynth');

  const ordered = resolveAgentDagOrder();
  assert.equal(ordered.length, 18);
  const seen = new Set<string>();
  for (const dept of ordered) {
    for (const dep of dept.dependsOn) {
      assert.equal(seen.has(dep), true, `Expected dependency ${dep} before ${dept.id}`);
    }
    seen.add(dept.id);
  }

  const isoRacing = buildProjectFromPrompt(
    'Isometric 2.5D Cyber Drift Racing with neon cyber soundtrack and 7 shards',
    'Neon Drift'
  );
  assert.equal(isoRacing.runtimeConfig.projectionMode, '2.5d_isometric');
  assert.equal(isoRacing.runtimeConfig.audioScale, 'cyber_minor');
  assert.ok(isoRacing.runtimeConfig.moveSpeed >= 10);
  assert.ok(isoRacing.runtimeConfig.audioTempoBpm >= 130);
  assert.equal(isoRacing.runtimeConfig.shardCount, 7);

  const customCfg = synthesizeRuntimeConfig(
    'Survival horror pseudo-3d dungeon',
    isoRacing.brief,
    isoRacing.styleBible,
    ['mrdoob/three.js', 'Tonejs/Tone.js']
  );
  assert.equal(customCfg.projectionMode, 'pseudo_3d');
  assert.equal(customCfg.audioScale, 'tension_phrygian');
  assert.equal(customCfg.activeDnaSummary.length, 2);
  assert.ok(customCfg.activeDnaSummary.some((s) => s.includes('three.js')));

  const executed = runAll18AgentsPipeline(isoRacing, 24, 187);
  assert.equal(executed.agents.length, 18);
  assert.equal(executed.agents.every((a) => a.approved), true);
  assert.equal(executed.eventBus.length, 19);
  assert.ok(executed.eventBus.some((e) => e.toTopic === 'sync.tokens.locked'));

  const overBudget = runAll18AgentsPipeline(isoRacing, 42, 310);
  const perfAgent = overBudget.agents.find((a) => a.id === 'performance');
  assert.equal(perfAgent?.approved, false);
  assert.ok(overBudget.eventBus.some((e) => e.channel === 'error'));

  const html = generatePlayableHtml5Export(isoRacing);
  assert.ok(html.includes('<canvas id="game"'));
  assert.ok(html.includes('Neon Drift'));
  assert.ok(html.includes('"shardCount":7'));

  qolbuAudio.configureAudio({ tempoBpm: 140, scale: 'heroic_major' });
  qolbuAudio.setVolumes({ bgm: 0.4, sfx: 0.85 });
  assert.deepEqual(qolbuAudio.getVolumes(), { bgm: 0.4, sfx: 0.85 });
  assert.equal(qolbuAudio.getActiveVoiceCount(), 0);
  qolbuAudio.dispose();
});

test('AssetAtlas packs .qbin RLE + CRC32 cleanly, GameplayKernel enforces collisions/tokens/trauma, and Orchestration self-heals', async () => {
  const {
    compressBinaryRle,
    createStudioTextureAtlasSpec,
    decompressBinaryRle,
    packGameBinaryBundle,
    verifyQbinBundle,
  } = await import('./assetAtlas');
  const {
    AttackTokenPool,
    SeededPrng,
    advanceTrauma,
    resolveCircleAabbCollision,
    stepExponentialDamp,
  } = await import('./gameplayKernel');
  const { runSynchronizedOrchestrationCycle } = await import('./studioPipeline');

  // RLE + CRC32 round-trip
  const raw = new Uint8Array([1, 1, 1, 1, 1, 9, 2, 7, 7, 7, 7, 3, 4]);
  const rle = compressBinaryRle(raw);
  const restored = decompressBinaryRle(rle, raw.length);
  assert.deepEqual(restored, raw);

  // Project .qbin packing & verification
  const project = buildProjectFromPrompt('Nusantara Obsidian 3D Action', 'Garuda Sanctuary');
  const atlas = createStudioTextureAtlasSpec(project.styleBible, project.runtimeConfig);
  assert.equal(atlas.atlasWidth, 512);
  assert.equal(atlas.tiles.length, 5);

  const qbin = packGameBinaryBundle(project);
  assert.equal(qbin.headerSummary.magic, 'QBIN13');
  const verified = verifyQbinBundle(qbin.bytes);
  assert.equal(verified.valid, true);
  assert.equal(verified.crc32Match, true);
  assert.ok(verified.manifestJson.includes('Garuda Sanctuary'));

  // Tamper byte -> CRC32 mismatch check
  const tampered = new Uint8Array(qbin.bytes);
  tampered[tampered.length - 1] ^= 0xff;
  const badVerify = verifyQbinBundle(tampered);
  assert.equal(badVerify.valid, false);

  // GameplayKernel Circle vs AABB push-out
  const hit = resolveCircleAabbCollision(0.9, 0.2, 0.55, 0, 0, 1.0, 1.0);
  assert.equal(hit.collided, true);
  assert.ok(hit.x >= 1.54);
  const miss = resolveCircleAabbCollision(4, 4, 0.55, 0, 0, 1.0, 1.0);
  assert.equal(miss.collided, false);

  // AttackTokenPool crowd limit
  const pool = new AttackTokenPool(2);
  assert.equal(pool.acquire(0), true);
  assert.equal(pool.acquire(1), true);
  assert.equal(pool.acquire(2), false);
  pool.release(0);
  assert.equal(pool.acquire(2), true);

  // Trauma, PRNG & Exponential damping
  const t = advanceTrauma(0.5, 0.1, 2.0);
  assert.equal(t.shakeIntensity, 0.25);
  assert.ok(t.nextTrauma < 0.5);
  const prngA = new SeededPrng(42);
  const prngB = new SeededPrng(42);
  assert.equal(prngA.next(), prngB.next());
  assert.ok(stepExponentialDamp(0.8, 1.0, 14, 0.03) > 0.8);

  // Synchronized 4-agent feedback loop self-healing convergence
  const healed = runSynchronizedOrchestrationCycle(project, 44, 312);
  assert.ok(healed.orchestration);
  assert.equal(healed.orchestration.roundsExecuted, 2);
  assert.equal(healed.orchestration.converged, true);
  assert.ok(healed.orchestration.autoHealedIssues.length >= 1);
  assert.ok(healed.eventBus.some((m) => m.toTopic === 'orchestrator.qa.feedback_repair'));

  // Zero-deprecation Android 5+ APK pack checks (including C++/CMake NDK native VM)
  const apk = generateAndroidItelA70BuildPack(project.brief);
  assert.ok(apk.mainActivityKt.includes('WebViewAssetLoader'));
  assert.ok(apk.mainActivityKt.includes('OnBackPressedCallback'));
  assert.ok(apk.mainActivityKt.includes('onTrimMemory'));
  assert.equal(apk.mainActivityKt.includes('file:///android_asset'), false);
  assert.ok(apk.cmakeListsTxt.includes('qolbu_native_vm'));
  assert.ok(apk.nativeVmCpp.includes('MainActivity_nativeStepQvm'));
  assert.ok(qbin.headerSummary.ratioPct <= 100.0);
});

test('QolbuVM v13 assembles .qasm to CRC32 bytecode, executes zero-GC ops, and SyncProtocol detects/locks token drift', async () => {
  const {
    QASM_PRESETS,
    QolbuBytecodeVm,
    assembleQolbuAsm,
    disassembleQvmBinary,
    verifyQvmBinary,
  } = await import('./bytecodeVm');
  const {
    generatePlayableHtml5Export,
    reconcileProjectSyncProtocol,
  } = await import('./studioPipeline');

  // Assemble & verify locomotion preset
  const asm = assembleQolbuAsm(QASM_PRESETS[0].source);
  assert.equal(asm.valid, true);
  assert.equal(asm.errors.length, 0);
  const check = verifyQvmBinary(asm.binary);
  assert.equal(check.valid, true);
  assert.equal(check.crc32Match, true);

  const disasm = disassembleQvmBinary(asm.binary);
  assert.equal(disasm.length, asm.instructions.length);

  // Tamper bytecode -> CRC32 fails
  const badBin = new Uint8Array(asm.binary);
  badBin[badBin.length - 1] ^= 0x55;
  assert.equal(verifyQvmBinary(badBin).valid, false);

  // Execute locomotion kernel & 500m rebase preset in VM
  const vm = new QolbuBytecodeVm();
  const trace0 = vm.run(asm.binary);
  assert.equal(trace0.halted, true);
  assert.equal(trace0.registers[2], 41); // 5^2 + 4^2
  assert.equal(trace0.registers[3], 1); // CHECK_MOVE valid
  assert.deepEqual(trace0.emittedSignals, [101]);

  const rebaseAsm = assembleQolbuAsm(QASM_PRESETS[1].source);
  const trace1 = vm.run(rebaseAsm.binary);
  assert.equal(trace1.registers[2], 1000);
  assert.equal(trace1.registers[3], -500);
  assert.equal(trace1.registers[4], 240);
  assert.equal(trace1.registers[5], -140);
  assert.deepEqual(trace1.emittedSignals, [202]);

  // Centralized Sync Protocol token hash updates deterministically on edits
  const proj = buildProjectFromPrompt('Retro 2D dungeon adventure', 'PixelVault');
  assert.ok(proj.syncProtocol);
  assert.equal(proj.syncProtocol.barrierLocked, true);
  const hashBefore = proj.syncProtocol.designTokenHash;
  const modified = reconcileProjectSyncProtocol({
    ...proj,
    runtimeConfig: { ...proj.runtimeConfig, shardCount: 8, projectionMode: '2.5d_isometric' },
  });
  assert.ok(modified.syncProtocol);
  assert.notEqual(modified.syncProtocol.designTokenHash, hashBefore);
  assert.equal(modified.syncProtocol.stateChecksum, proj.syncProtocol.stateChecksum);

  const html = generatePlayableHtml5Export(modified);
  assert.ok(html.includes('2.5d_isometric'));
  assert.ok(html.includes('DASH PARRY'));
});

test('Workspace persistence saves CRC32 envelope, recovers backup on corruption, and hardens HTML5/JSON I/O', async () => {
  const {
    WORKSPACE_BACKUP_KEY,
    WORKSPACE_STORAGE_KEY,
    loadStudioWorkspaceSnapshot,
    saveStudioWorkspaceSnapshot,
    validateAndMigrateImportedProjectJson,
  } = await import('./storageRecovery');
  const { generatePlayableHtml5Export } = await import('./studioPipeline');

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };

  const proj1 = buildProjectFromPrompt('Nusantara Temple Runner', 'Garuda Dawn');
  const firstSave = saveStudioWorkspaceSnapshot(mockStorage, {
    project: proj1,
    builds: [],
    tickets: [],
    commits: [],
    importedAssets: [],
    projectionMode: '3d_pbr',
  });
  assert.equal(firstSave.ok, true);

  const proj2 = buildProjectFromPrompt('Cyber Drift Racing', 'Neon Circuit');
  saveStudioWorkspaceSnapshot(mockStorage, {
    project: proj2,
    builds: [],
    tickets: [],
    commits: [],
    importedAssets: [],
    projectionMode: '2.5d_isometric',
  });

  const cleanLoad = loadStudioWorkspaceSnapshot(mockStorage);
  assert.equal(cleanLoad.recoveredFromBackup, false);
  assert.equal(cleanLoad.snapshot?.project.brief.title, 'Neon Circuit');

  // Corrupt primary save -> should recover proj1 from CRC32-verified backup slot
  store.set(WORKSPACE_STORAGE_KEY, '{"schemaVersion":2,"checksumCrc32":"DEADBEEF","payload":{}}');
  assert.ok(store.get(WORKSPACE_BACKUP_KEY));
  const recovered = loadStudioWorkspaceSnapshot(mockStorage);
  assert.equal(recovered.recoveredFromBackup, true);
  assert.equal(recovered.snapshot?.project.brief.title, 'Garuda Dawn');

  // Reject malformed or incomplete JSON project imports
  assert.equal(validateAndMigrateImportedProjectJson('{bad json').ok, false);
  assert.equal(validateAndMigrateImportedProjectJson('{"hello":1}').ok, false);

  // Sanitize out-of-range numeric tuning and invalid hex on import
  const validImport = validateAndMigrateImportedProjectJson(
    JSON.stringify({
      ...proj1,
      runtimeConfig: { ...proj1.runtimeConfig, skyHex: 'red;position:fixed', moveSpeed: 999 },
    })
  );
  assert.equal(validImport.ok, true);
  assert.ok(/^#[0-9a-fA-F]{6}$/.test(validImport.project?.runtimeConfig.skyHex || ''));
  assert.ok((validImport.project?.runtimeConfig.moveSpeed || 0) <= 15);

  // Escape </script> injection inside playable HTML5 export
  const xssProject = buildProjectFromPrompt('Test arena', 'Title</script><script>alert(1)</script>');
  const exportedHtml = generatePlayableHtml5Export(xssProject);
  assert.equal(exportedHtml.includes('</script><script>alert(1)'), false);
  assert.ok(exportedHtml.includes('\\u003c/script\\u003e'));
});

test('Canvas2D fallback engine supports shard pickup, pillar collision, dash parry, and victory state', async () => {
  const { createCanvas2DFallbackState, stepCanvas2DFallback } = await import('./canvas2dFallback');
  const proj = buildProjectFromPrompt('Isometric Shrine Guardian', 'Shrine Fallback');
  const fb = createCanvas2DFallbackState(4);
  assert.equal(fb.shards.length, 4);

  // Move player onto shard 0 and verify pickup
  fb.playerX = fb.shards[0].x;
  fb.playerZ = fb.shards[0].z;
  const ev = stepCanvas2DFallback(fb, 0.033, proj.runtimeConfig, { moveX: 0, moveZ: 0, dashJustPressed: false });
  assert.equal(ev.collectedShard, true);
  assert.equal(fb.score, 200);

  // Dash parry stuns nearby enemy
  fb.enemies[0].x = fb.playerX + 0.5;
  fb.enemies[0].z = fb.playerZ;
  const parryEv = stepCanvas2DFallback(fb, 0.033, proj.runtimeConfig, { moveX: 0, moveZ: 0, dashJustPressed: true });
  assert.equal(parryEv.parried, true);
  assert.ok(fb.enemies[0].stunTimer > 0);

  // Collect remaining shards and enter gate -> victory
  fb.shards.forEach((s) => {
    s.collected = true;
  });
  fb.playerX = fb.gateX;
  fb.playerZ = fb.gateZ;
  const winEv = stepCanvas2DFallback(fb, 0.033, proj.runtimeConfig, { moveX: 0, moveZ: 0, dashJustPressed: false });
  assert.equal(winEv.outcomeChanged, 'victory');
  assert.equal(fb.status, 'victory');
});

test('CI/CD pipeline builds Android APK + Win64 EXE cleanly, blocks over-budget assets, and generates Multi-Agent Blueprint DAG', async () => {
  const {
    buildMultiAgentArchitectureBlueprint,
    generateDesktopExeBuildPack,
    runEngineCiCdPipeline,
  } = await import('./studioPipeline');

  const project = buildProjectFromPrompt('Cyber Nusantara Sanctuary Runner', 'Garuda Engine');

  // 1. Desktop Win64 EXE CMake/C++/PowerShell + GitHub CI YAML pack
  const exePack = generateDesktopExeBuildPack(project.brief, project.runtimeConfig);
  assert.equal(exePack.exeName, 'garuda_engine_win64.exe');
  assert.ok(exePack.cmakeListsTxt.includes('add_executable(garuda_engine_win64 WIN32'));
  assert.ok(exePack.desktopMainCpp.includes('step_fixed_frame'));
  assert.ok(exePack.buildWin64Ps1.includes('cmake --build build-win64'));
  assert.ok(exePack.ciWorkflowYaml.includes('stage-3-android-apk'));
  assert.ok(exePack.ciWorkflowYaml.includes('stage-4-windows-exe'));

  // 2. Clean CI/CD pass (all 4 stages green + APK & Win64 EXE artifacts)
  const cleanCi = runEngineCiCdPipeline(
    project,
    [
      { name: 'hero_lod0.glb', kind: 'mesh', drawCalls: 4, texelDensityPxPerM: 512, tris: 4200, sizeKb: 380 },
      { name: 'stone_astc.ktx2', kind: 'texture', drawCalls: 1, texelDensityPxPerM: 512, sizeKb: 220 },
    ],
    { fps: 30, cpuMs: 12.1, gpuMs: 9.4, drawCalls: 24, memoryMb: 187.4 },
    { targetMode: 'all', versionTag: 'v13.0.9-ci' }
  );
  assert.equal(cleanCi.overallStatus, 'passed');
  assert.equal(cleanCi.stages.length, 4);
  assert.equal(cleanCi.stages.every((s) => s.status === 'passed'), true);
  assert.equal(cleanCi.errorLogs.length, 0);
  assert.ok(cleanCi.artifacts.some((a) => a.target === 'Android APK'));
  assert.ok(cleanCi.artifacts.some((a) => a.target === 'Desktop EXE' && a.name === 'garuda_engine_win64.exe'));
  assert.ok(cleanCi.updatedTechDocsMd?.includes('v13.0.9-ci'));

  // 3. Over-budget / high-poly asset fails Stage 2 and blocks Stages 3 & 4
  const blockedCi = runEngineCiCdPipeline(
    project,
    [
      { name: 'bloated_boss.fbx', kind: 'mesh', drawCalls: 22, texelDensityPxPerM: 2048, tris: 92000, sizeKb: 14200 },
    ],
    { fps: 30, cpuMs: 12.8, gpuMs: 9.8, drawCalls: 24, memoryMb: 192.0 },
    { targetMode: 'all', versionTag: 'v13.0.10-ci' }
  );
  assert.equal(blockedCi.overallStatus, 'failed');
  assert.equal(blockedCi.stages[0].status, 'passed');
  assert.equal(blockedCi.stages[1].status, 'failed');
  assert.equal(blockedCi.stages[2].status, 'blocked');
  assert.equal(blockedCi.stages[3].status, 'blocked');
  assert.equal(blockedCi.artifacts.length, 0);
  assert.ok(blockedCi.errorLogs.some((e) => e.code === 'ERR_ASSET_POLY' || e.code === 'ERR_SCENE_POLY_BUDGET'));

  // 4. Multi-Agent Architectural Blueprint topological wave consistency
  const blueprint = buildMultiAgentArchitectureBlueprint(project);
  assert.equal(blueprint.totalAgents, 18);
  assert.ok(blueprint.waveCount >= 6);
  assert.ok(blueprint.parallelCriticalPathMs < blueprint.serialLatencyMs);
  assert.equal(blueprint.channels.length, 4);
  assert.ok(blueprint.blueprintMarkdown.includes('Topological DAG Execution Waves'));

  const waveOfAgent = new Map<string, number>();
  for (const w of blueprint.waves) {
    for (const n of w.nodes) {
      waveOfAgent.set(n.id, w.waveIndex);
    }
  }
  for (const w of blueprint.waves) {
    for (const n of w.nodes) {
      for (const dep of n.dependsOn) {
        assert.ok((waveOfAgent.get(dep) ?? 999) < w.waveIndex, `Expected ${dep} in earlier wave than ${n.id}`);
      }
    }
  }
});

test('ZeroGcVirtualTextureAllocator evicts off-screen high-res textures strictly below 1GB VRAM and protects pinned/visible tiles', async () => {
  const { VT_ALLOCATOR_CONSTANTS, ZeroGcVirtualTextureAllocator } = await import('./virtualTextureAllocator');

  // Even if caller requests >= 1024 MB, allocator hard-clamps strictly below 1 GB
  const vt = new ZeroGcVirtualTextureAllocator(2048, 18, 16);
  assert.ok(vt.getStatsSnapshot().budgetCapMb < VT_ALLOCATOR_CONSTANTS.HARD_VRAM_CAP_1GB_MB);

  // Switch to tight Itel A70 texture budget (160 MB)
  vt.setBudgetCapMb(VT_ALLOCATOR_CONSTANTS.MOBILE_ITEL_TEX_CAP_MB);

  const pinnedHeroSlot = vt.registerTile(
    { id: 'hero_shadow_atlas', posX: 0, posZ: 0, radius: 4, highResMb: 20, lowMipMb: 4, pinned: true, activeRefs: 1, startHighRes: true },
    1000
  );
  const frontPillarSlot = vt.registerTile(
    { id: 'front_sanctuary_tile', posX: 0, posZ: -16, radius: 4, highResMb: 64, lowMipMb: 8, pinned: false, activeRefs: 1, startHighRes: true },
    1000
  );
  const behindTileSlotA = vt.registerTile(
    { id: 'behind_sector_a', posX: 0, posZ: 18, radius: 3, highResMb: 72, lowMipMb: 6, pinned: false, activeRefs: 0, startHighRes: true },
    1000
  );
  const behindTileSlotB = vt.registerTile(
    { id: 'behind_sector_b', posX: 16, posZ: 18, radius: 3, highResMb: 72, lowMipMb: 6, pinned: false, activeRefs: 0, startHighRes: true },
    1000
  );

  // Camera at origin looking north (-Z): frontPillarSlot is visible, behindTileSlotA/B are off-screen
  const evictedSlots: number[] = [];
  const promotedSlots: number[] = [];
  const stats = vt.stepVisibilityAndEvict(
    0,
    0,
    0,
    -1,
    2500,
    (slotIdx) => evictedSlots.push(slotIdx),
    (slotIdx) => promotedSlots.push(slotIdx)
  );

  assert.equal(stats.under1GbCap, true);
  assert.ok(stats.activeVramMb <= VT_ALLOCATOR_CONSTANTS.MOBILE_ITEL_TEX_CAP_MB);
  assert.ok(evictedSlots.includes(behindTileSlotA));
  assert.ok(evictedSlots.includes(behindTileSlotB));
  assert.equal(vt.getResidentTier(pinnedHeroSlot), 1);
  assert.equal(vt.getResidentTier(frontPillarSlot), 1);
  assert.equal(vt.getResidentTier(behindTileSlotA), 0);

  // Turn camera south (+Z) toward behindTileSlotA -> promotes back to high-res if budget allows
  const turnStats = vt.stepVisibilityAndEvict(0, 0, 0, 1, 4000, undefined, (s) => promotedSlots.push(s));
  assert.ok(turnStats.activeVramMb <= VT_ALLOCATOR_CONSTANTS.MOBILE_ITEL_TEX_CAP_MB);
  assert.equal(turnStats.under1GbCap, true);
  assert.ok(promotedSlots.includes(behindTileSlotA));
});

test('BuildAuditor scans stateMachine.ts and asset configs for dead code and redundant double constructors', async () => {
  const { runBuildAuditorScan } = await import('./buildAuditor');

  // 1. Clean FSM + clean deduplicated assets pass cleanly
  const cleanFsm = createDefaultStateMachine('3D Action');
  const cleanReport = runBuildAuditorScan(
    cleanFsm,
    [
      { name: 'basalt_tile_astc.ktx2', kind: 'texture', drawCalls: 1, texelDensityPxPerM: 512, sizeKb: 240 },
      { name: 'sanctuary_pillars_instanced.glb', kind: 'mesh', drawCalls: 5, texelDensityPxPerM: 384, tris: 4200, sizeKb: 310 },
    ],
    24
  );
  assert.equal(cleanReport.passed, true);
  assert.equal(cleanReport.deadCodeCount, 0);
  assert.equal(cleanReport.doubleConstructorCount, 0);
  assert.ok(cleanReport.summaryTitle.includes('Clean'));

  // 2. Dirty FSM (unreachable state, duplicate scriptHook constructor) + duplicate asset registration
  const dirtyFsm = createDefaultStateMachine('3D Action');
  dirtyFsm.nodes.push({
    id: 'orphan_secret',
    name: 'Orphan Legacy State',
    scriptHook: 'onBootAsync()', // Redundant double constructor hook matching 'boot'
    onEnter: 'Alloc 128 SoA Pool', // Redundant double allocator matching 'boot'
    onUpdate: 'Idle',
    x: 600,
    y: 260,
  });
  const dirtyReport = runBuildAuditorScan(
    dirtyFsm,
    [
      { name: 'basalt_tile_astc.ktx2', kind: 'texture', drawCalls: 1, texelDensityPxPerM: 512, sizeKb: 240 },
      { name: 'basalt_tile_astc.ktx2', kind: 'texture', drawCalls: 1, texelDensityPxPerM: 512, sizeKb: 240 },
    ],
    24
  );
  assert.equal(dirtyReport.passed, false);
  assert.ok(dirtyReport.deadCodeCount >= 1);
  assert.ok(dirtyReport.doubleConstructorCount >= 2);
  assert.ok(dirtyReport.findings.some((f) => f.category === 'dead_code' && f.symbol.includes('orphan_secret')));
  assert.ok(dirtyReport.findings.some((f) => f.category === 'double_constructor' && f.symbol === 'onBootAsync()'));
  assert.ok(dirtyReport.findings.some((f) => f.category === 'double_constructor' && f.symbol === 'basalt_tile_astc.ktx2'));
});

test('Pixel Sprite Engine v6 parses Indonesian/English prompts, renders transparent RGBA with catchlights, and packs 512x512 atlas', async () => {
  const {
    generateSpriteAtlas512,
    parsePromptToDrawingBrief,
    renderPixelSpriteBuffer,
    validateAndRepairSpriteSpec,
  } = await import('./pixelSpriteEngine');

  const prompt =
    'gadis 17 tahun, wajah oval, mata coklat besar dengan bulu mata, rambut hitam panjang berponytail, senyum ramah, baju merah dengan lipatan kain, pose berdiri, pixel art 128';
  const brief = parsePromptToDrawingBrief(prompt);
  assert.equal(brief.ageYears, 17);
  assert.equal(brief.gender, 'female');
  assert.equal(brief.faceShape, 'oval');
  assert.equal(brief.expression, 'friendly_smile');
  assert.equal(brief.hairStyle, 'ponytail');
  assert.equal(brief.hasEyelashes, true);
  assert.equal(brief.canvasSize, 128);

  const { surface, construction } = renderPixelSpriteBuffer(brief);
  // Corner background pixels must remain strictly transparent (alpha === 0)
  assert.equal(surface.getAlpha(0, 0), 0);
  assert.equal(surface.getAlpha(surface.width - 1, 0), 0);
  assert.equal(surface.getAlpha(0, surface.height - 1), 0);

  const validation = validateAndRepairSpriteSpec(brief, construction, surface);
  assert.equal(validation.passed, true);
  assert.equal(validation.hasEyesNoseMouth, true);
  assert.equal(validation.hasIrisPupilCatchlight, true);
  assert.equal(validation.hasHairStrandsAndFlyaways, true);
  assert.equal(validation.hasCleanOutline, true);
  assert.equal(validation.hasTransparentBackground, true);

  // Underspecified prompt fills artistic defaults cleanly via compromises
  const minimalBrief = parsePromptToDrawingBrief('hero');
  assert.ok(minimalBrief.compromises.length >= 3);

  // 512x512 sprite sheet packs 9 frames (2f Idle, 4f Walk, 3f Attack) + JSON metadata
  const atlas = generateSpriteAtlas512(prompt, { lodSize: 128 });
  assert.equal(atlas.atlasSize, 512);
  assert.equal(atlas.frames.length, 9);
  const parsedMeta = JSON.parse(atlas.atlasMetadataJson) as { frames: unknown[]; atlasSize: number };
  assert.equal(parsedMeta.atlasSize, 512);
  assert.equal(parsedMeta.frames.length, 9);
});

test('AI PBR Asset Pipeline generates Text-to-3D/Texture/Animation, blocks unoptimized defects, and Auto-Repairs to compliance', async () => {
  const {
    autoRepairPbrAssetPackage,
    generateTextTo3DAsset,
    generateTextToAnimationAsset,
    generateTextToTextureAsset,
  } = await import('./assetGeneratorPipeline');

  const clean3d = generateTextTo3DAsset('Sanctuary Basalt Pillar');
  assert.equal(clean3d.validation.passed, true);
  assert.ok(clean3d.polyCount <= 15000);
  assert.equal(clean3d.validation.uvOverlapCount, 0);
  assert.equal(clean3d.validation.uvOutOfBoundsCount, 0);

  const cleanTex = generateTextToTextureAsset('Mossy Temple Stone');
  assert.equal(cleanTex.validation.passed, true);
  assert.ok(cleanTex.texelDensityPxPerM >= 128 && cleanTex.texelDensityPxPerM <= 1024);

  const cleanAnim = generateTextToAnimationAsset('Agile Hero Dash Parry');
  assert.equal(cleanAnim.validation.passed, true);
  assert.ok(cleanAnim.boneCount <= QOLBU_CONSTANTS.MAX_BONES);
  assert.equal(cleanAnim.animationClips.length, 3);

  // Unoptimized Text-to-3D fails poly, texel & UV overlap/OOB checks
  const bad3d = generateTextTo3DAsset('Unoptimized Boss Statue', { simulateUnoptimized: true });
  assert.equal(bad3d.validation.passed, false);
  assert.ok(bad3d.validation.issues.length >= 3);
  assert.ok(bad3d.validation.uvOverlapCount > 0 || bad3d.validation.uvOutOfBoundsCount > 0);

  const repaired3d = autoRepairPbrAssetPackage(bad3d);
  assert.equal(repaired3d.validation.passed, true);
  assert.equal(repaired3d.validation.uvOverlapCount, 0);
  assert.equal(repaired3d.validation.uvOutOfBoundsCount, 0);
  assert.ok(repaired3d.polyCount <= 15000);

  // Unoptimized Text-to-Animation fails bone > 42 & poly > 15k, then auto-repairs
  const badAnim = generateTextToAnimationAsset('Heavy Cape Rig', { simulateUnoptimized: true });
  assert.equal(badAnim.validation.passed, false);
  const repairedAnim = autoRepairPbrAssetPackage(badAnim);
  assert.equal(repairedAnim.validation.passed, true);
  assert.ok(repairedAnim.boneCount <= QOLBU_CONSTANTS.MAX_BONES);
});

test('Unified Orchestration State Machine, 12-Layer Dispatch, 12 Ecosystem Connectors, Local AI, and 300MB Hard Cap operate cleanly', async () => {
  const {
    MUNGIL_ECOSYSTEM_CONNECTORS,
    buildConnectorSyncPayload,
    dispatch12LayerOrchestration,
    runUnifiedOrchestrationStateMachine,
    synthesizeLocalFreeTierAi,
  } = await import('./localAiEngine');
  const { generateTextTo3DAsset } = await import('./assetGeneratorPipeline');

  assert.equal(QOLBU_CONSTANTS.HARD_MEMORY_LIMIT_MB, 300);
  assert.equal(QOLBU_CONSTANTS.MEMORY_BUDGET_MB, 280);

  const project = buildProjectFromPrompt('Nusantara Obsidian Sanctuary 3D Action');
  assert.ok(project.unifiedOrchestration);
  assert.equal(project.unifiedOrchestration.currentPhase, 'build_verified');
  assert.deepEqual(project.unifiedOrchestration.completedPhases, [
    'gdd_generation',
    'asset_pipeline',
    'code_execution',
    'build_verified',
  ]);
  assert.ok(project.layerDispatch);
  assert.equal(project.layerDispatch.dispatchedCount, 12);
  assert.equal(project.layerDispatch.validatedCount, 12);

  // Inject an unoptimized asset + over-budget telemetry -> state machine feedback loop auto-heals & still reaches build_verified
  const badAsset = generateTextTo3DAsset('Heavy Gate Mesh', { simulateUnoptimized: true });
  const healedRun = runUnifiedOrchestrationStateMachine(project, {
    generatedPbrAssets: [badAsset],
    liveDrawCalls: 46,
    liveMemoryMb: 325,
  });
  assert.equal(healedRun.orchestrationState.converged, true);
  assert.equal(healedRun.orchestrationState.currentPhase, 'build_verified');
  assert.ok(healedRun.orchestrationState.phases[1].autoHealedNotes.length >= 1);
  assert.ok(healedRun.orchestrationState.phases[2].autoHealedNotes.length >= 1);

  const layerReport = dispatch12LayerOrchestration(project, 24, 190);
  assert.equal(layerReport.allLayersValidated, true);

  // All 12 @ ecosystem connectors present and build valid JSON payloads
  assert.equal(MUNGIL_ECOSYSTEM_CONNECTORS.length, 12);
  const handles = MUNGIL_ECOSYSTEM_CONNECTORS.map((c) => c.handle);
  assert.ok(handles.includes('@Figma'));
  assert.ok(handles.includes('@InstaPlay Game Studio Ultimate'));
  assert.ok(handles.includes('@AI Image Generator by RunComfy'));
  assert.ok(handles.includes('@AI Video and Image by AIRP'));

  const payload = buildConnectorSyncPayload('figma', project);
  const parsed = JSON.parse(payload.payloadJson) as { plugin: string; connector: string };
  assert.equal(parsed.plugin, 'mungil-engine-unified-bridge-v13');
  assert.equal(parsed.connector, '@Figma');

  const localAi = synthesizeLocalFreeTierAi('gadis 17 tahun wajah oval baju merah');
  assert.equal(localAi.freeTierZeroKey, true);
  assert.equal(localAi.category, 'human_character');
  assert.equal(localAi.recommendedSettings.memoryHardCapMb, 300);
});

test('8-Layer Photorealistic Stack solves Nanite LOD, Lumen Color Bleed, Rayleigh Atmosphere, Megascans Height, and 5 Reference Games', async () => {
  const {
    ENGINE_PHOTOREALISM_BENCHMARKS,
    METAHUMAN_SHADER_MODES,
    PHOTOREALISTIC_8_LAYERS,
    PHOTOREALISTIC_CAMERA_SHADER,
    REFERENCE_GAME_SHOWCASES,
    applyReferenceGamePreset,
    buildPhotorealisticPresetConfig,
    computeAtmosphereState,
    computeNaniteClusterLod,
    createDefaultPhotorealisticSettings,
    sampleMegascansStoneHeight,
    stepLumenIrradianceAndColorBleed,
  } = await import('./photorealisticStack');

  assert.equal(PHOTOREALISTIC_8_LAYERS.length, 8);
  assert.equal(ENGINE_PHOTOREALISM_BENCHMARKS.length, 6);
  assert.equal(REFERENCE_GAME_SHOWCASES.length, 5);
  assert.equal(METAHUMAN_SHADER_MODES.length, 3);
  assert.ok(PHOTOREALISTIC_CAMERA_SHADER.fragmentShader.includes('uChromaticAberration'));

  const ecoDefaults = createDefaultPhotorealisticSettings('itel_a70_eco');
  assert.equal(ecoDefaults.engineProfile, 'itel_a70_eco');
  assert.equal(ecoDefaults.hdrBloomStrength, 0);

  const blackspace = buildPhotorealisticPresetConfig('blackspace_path_trace', ecoDefaults);
  assert.equal(blackspace.engineProfile, 'blackspace_path_trace');
  assert.ok(blackspace.pathTraceColorBleed >= 1.2);

  const crimson = applyReferenceGamePreset('crimson_desert', ecoDefaults);
  assert.equal(crimson.referenceGame, 'crimson_desert');
  assert.equal(crimson.engineProfile, 'blackspace_path_trace');
  assert.ok(crimson.volumetricGodRays >= 0.9);

  // Zero-GC Nanite LOD calculation
  const lodScratch = {
    virtualizedTriangles: 0,
    renderedTriangles: 0,
    activeClusters: 0,
    culledClusters: 0,
    projectedErrorPx: 0,
    lodTier: 'LOD0_MICROPOLY' as const,
  };
  const closeRef = computeNaniteClusterLod(3.5, 720, 56, 1.4, 5200, lodScratch);
  assert.equal(closeRef, lodScratch);
  assert.equal(lodScratch.lodTier, 'LOD0_MICROPOLY');
  assert.ok(lodScratch.virtualizedTriangles > 1_000_000);

  computeNaniteClusterLod(8, 720, 56, 1.4, 5200, lodScratch);
  assert.equal(lodScratch.lodTier, 'LOD1_CLUSTER');

  computeNaniteClusterLod(45, 720, 56, 5.5, 5200, lodScratch);
  assert.equal(lodScratch.lodTier, 'LOD2_PROXY');

  // Zero-GC Lumen GI + Color Bleeding (crimson near hero -> emerald near unlocked gate)
  const lumenOut = {
    bounceR: 0,
    bounceG: 0,
    bounceB: 0,
    bleedR: 0,
    bleedG: 0,
    bleedB: 0,
    sunLum: 1,
    targetExposure: 1,
  };
  stepLumenIrradianceAndColorBleed(0, 8, false, crimson, 1.1, 0.033, lumenOut);
  assert.ok(lumenOut.bleedR > lumenOut.bleedG);

  stepLumenIrradianceAndColorBleed(0, -11.5, true, crimson, 1.1, 0.033, lumenOut);
  assert.ok(lumenOut.bleedG > lumenOut.bleedR);

  // Rayleigh/Mie atmosphere shifts warmer at golden hour than high noon
  const goldenHour = computeAtmosphereState(10, 45, '#0f172a');
  const highNoon = computeAtmosphereState(62, 45, '#0f172a');
  assert.ok((goldenHour.sunColorHex & 0xff) < (highNoon.sunColorHex & 0xff));

  // Megascans procedural stone height stays normalized [0..1]
  for (let i = 0; i < 64; i += 7) {
    const h = sampleMegascansStoneHeight(i * 3, i * 5, 256, 1.2);
    assert.ok(h >= 0 && h <= 1);
  }
});

test('Multi-Agent Handoff State Machine enforces GDD->Asset->Code protocol envelopes and blocks unverified builds', async () => {
  const {
    buildProjectFromPrompt,
    generateCleanGameTitleFromPrompt,
    runEngineCiCdPipeline,
    runMultiAgentHandoffOrchestration,
    sanitizeRuntimeConfigPatch,
  } = await import('./studioPipeline');

  // 1. Clean Indonesian + English prompt synthesis strips filler verbs & tailors genre/loop/sprite
  const racingTitle = generateCleanGameTitleFromPrompt(
    'buatkan game balap cyber neon di jakarta dengan 7 shard',
    '3D Arcade Racing'
  );
  assert.equal(racingTitle.toLowerCase().startsWith('buat'), false);
  assert.ok(racingTitle.includes('Balap'));
  assert.ok(racingTitle.includes('Jakarta'));

  const racingProj = buildProjectFromPrompt('buatkan game balap cyber neon di jakarta dengan 7 shard');
  assert.equal(racingProj.brief.genre, '3D Arcade Racing');
  assert.equal(racingProj.runtimeConfig.shardCount, 7);
  assert.ok(racingProj.brief.coreLoop.toLowerCase().includes('drift'));
  assert.ok(racingProj.spriteBrief);
  assert.ok(racingProj.handoffReport);
  assert.equal(racingProj.handoffReport!.currentState, 'BUILD_READY');
  assert.equal(racingProj.handoffReport!.buildBlocked, false);
  assert.ok(
    racingProj.handoffReport!.envelopes.some(
      (e) => e.fromAgent === 'GDD' && e.toAgent === 'Asset' && e.messageType === 'HANDOFF'
    )
  );
  assert.ok(
    racingProj.handoffReport!.envelopes.some(
      (e) => e.fromAgent === 'Asset' && e.toAgent === 'Code' && e.messageType === 'HANDOFF'
    )
  );
  assert.ok(
    racingProj.handoffReport!.envelopes.some(
      (e) => e.fromAgent === 'Code' && e.toAgent === 'QA' && e.messageType === 'VALIDATION_PASS'
    )
  );

  // 2. Strict blocking when GDD contract fails (allowAutoRepair: false)
  const brokenGddProj = {
    ...racingProj,
    brief: { ...racingProj.brief, title: '' },
  };
  const gddBlocked = runMultiAgentHandoffOrchestration(brokenGddProj, { allowAutoRepair: false });
  assert.equal(gddBlocked.report.currentState, 'BUILD_BLOCKED');
  assert.equal(gddBlocked.report.buildBlocked, true);
  assert.ok(gddBlocked.report.blockingReasons.some((r) => r.includes('[GDD]')));

  // 3. Strict blocking when Asset Pipeline violates draw calls / texel density / NaN
  const dirtyAssets = [
    {
      name: 'Corrupt_Boss_Mesh',
      kind: 'mesh' as const,
      drawCalls: 48,
      texelDensityPxPerM: 64,
      tris: 72000,
      sizeKb: 2400,
      hasNaN: true,
    },
  ];
  const assetBlocked = runMultiAgentHandoffOrchestration(racingProj, {
    importedAssets: dirtyAssets,
    liveDrawCalls: 48,
    liveMemoryMb: 210,
    allowAutoRepair: false,
  });
  assert.equal(assetBlocked.report.currentState, 'BUILD_BLOCKED');
  assert.equal(assetBlocked.report.buildBlocked, true);
  assert.ok(assetBlocked.report.blockingReasons.some((r) => r.includes('[Asset]')));

  // CI/CD pipeline must also refuse to emit compilation artifacts when handoff/assets are blocked
  const blockedCiCd = runEngineCiCdPipeline(
    racingProj,
    dirtyAssets,
    { cpuMs: 14, gpuMs: 11, drawCalls: 48, memoryMb: 210, fps: 26 },
    { targetMode: 'all', versionTag: 'v13.0.9-test' }
  );
  assert.equal(blockedCiCd.overallStatus, 'failed');
  assert.equal(blockedCiCd.artifacts.length, 0);
  assert.equal(blockedCiCd.handoffReport?.buildBlocked, true);
  assert.ok(blockedCiCd.errorLogs.some((l) => l.code === 'ERR_HANDOFF_GATE'));

  // 4. Strict blocking when Code/FSM has an unreachable state
  const unreachableFsmProj = {
    ...racingProj,
    stateMachine: {
      ...racingProj.stateMachine,
      nodes: [
        ...racingProj.stateMachine.nodes,
        {
          id: 'orphan_secret',
          name: 'Orphan Secret',
          onEnter: 'noop',
          onUpdate: 'noop',
          onExit: 'noop',
          scriptHook: 'onOrphan()',
          x: 600,
          y: 180,
        },
      ],
    },
  };
  const codeBlocked = runMultiAgentHandoffOrchestration(unreachableFsmProj, { allowAutoRepair: false });
  assert.equal(codeBlocked.report.currentState, 'BUILD_BLOCKED');
  assert.equal(codeBlocked.report.buildBlocked, true);
  assert.ok(codeBlocked.report.blockingReasons.some((r) => r.includes('[Code]')));

  // 5. Validation feedback repair loop converges when allowAutoRepair is true on runtime budget overrun
  const repaired = runMultiAgentHandoffOrchestration(racingProj, {
    liveDrawCalls: 44,
    liveMemoryMb: 325,
    allowAutoRepair: true,
    maxRepairAttempts: 2,
  });
  assert.equal(repaired.report.currentState, 'BUILD_READY');
  assert.equal(repaired.report.buildBlocked, false);
  assert.ok(repaired.report.repairAttempts >= 1);
  assert.ok(repaired.report.stateTrace.includes('FEEDBACK_REPAIR'));

  // 6. sanitizeRuntimeConfigPatch rejects malformed hex & clamps out-of-range numeric inputs
  const sanitized = sanitizeRuntimeConfigPatch(racingProj.runtimeConfig, {
    skyHex: 'not-a-hex;javascript:alert(1)',
    moveSpeed: 999,
    shardCount: 42,
    audioTempoBpm: 999,
    projectionMode: 'invalid_mode' as never,
  });
  assert.equal(sanitized.skyHex, racingProj.runtimeConfig.skyHex);
  assert.equal(sanitized.moveSpeed, 14);
  assert.equal(sanitized.shardCount, 8);
  assert.equal(sanitized.audioTempoBpm, 164);
  assert.equal(sanitized.projectionMode, racingProj.runtimeConfig.projectionMode);
});

test('MungilV7 Security Quarantine, GameSpec v2, ZeroGcPool/LRU/PowerSave, ShelfAtlas 512 & Mini-Graph 32-step cap work accurately', async () => {
  const {
    QUARANTINE_MAX_BYTES,
    quarantineImportJson,
    scanUnsafePayloadPatterns,
  } = await import('./ioUtils');
  const {
    BoundedLruCache,
    MungilV7PowerSaveMonitor,
    ZeroGcObjectPool,
    runMungilV7SmokeTest,
  } = await import('./qolbuCore');
  const {
    evaluateLogicMiniGraph,
    packShelfAtlas512,
    validateActionFrameData,
  } = await import('./stateMachine');
  const { validateAndMigrateImportedProjectJson } = await import('./storageRecovery');
  const {
    applyCreativeVariantToProject,
    buildCreativeSpecV2,
    buildProjectFromPrompt,
    runMultiAgentHandoffOrchestration,
  } = await import('./studioPipeline');

  // 1. Security Quarantine blocks XSS, prototype pollution, excessive nesting > 5, and > 512 KB payloads
  assert.equal(QUARANTINE_MAX_BYTES, 512 * 1024);
  assert.equal(quarantineImportJson('{"name":"<script>alert(1)</script>"}').ok, false);
  assert.equal(quarantineImportJson('{"url":"javascript:alert(1)"}').ok, false);
  assert.equal(quarantineImportJson('{"__proto__":{"polluted":true}}').ok, false);
  assert.equal(quarantineImportJson('{"a":{"b":{"c":{"d":{"e":{"f":1}}}}}}').ok, false);

  const oversized = JSON.stringify({ pad: 'x'.repeat(QUARANTINE_MAX_BYTES + 2048) });
  assert.equal(quarantineImportJson(oversized).ok, false);

  const cleanConfig = quarantineImportJson<{ mode: string; speed: number }>('{"mode":"3d_pbr","speed":8.5}');
  assert.equal(cleanConfig.ok, true);
  assert.equal(cleanConfig.data?.mode, '3d_pbr');

  const protoObj = Object.create(null) as Record<string, unknown>;
  Object.defineProperty(protoObj, 'prototype', { value: { evil: true }, enumerable: true });
  assert.ok(scanUnsafePayloadPatterns(protoObj).some((f) => f.includes('prototype-key')));

  const cleanProj = buildProjectFromPrompt('Nusantara Temple Parkour', 'Garuda Trial');
  const poisonedImportJson = JSON.stringify({
    ...cleanProj,
    brief: { ...cleanProj.brief, title: '<script>evil()</script>' },
  });
  assert.equal(validateAndMigrateImportedProjectJson(poisonedImportJson).ok, false);

  // 2. Handoff orchestration blocks BUILD_BLOCKED on XSS/prototype injection even when allowAutoRepair is true
  const poisonedGddProj = {
    ...cleanProj,
    brief: { ...cleanProj.brief, prompt: 'javascript:alert(document.cookie)' },
  };
  const blockedGddSec = runMultiAgentHandoffOrchestration(poisonedGddProj, { allowAutoRepair: true });
  assert.equal(blockedGddSec.report.currentState, 'BUILD_BLOCKED');
  assert.equal(blockedGddSec.report.buildBlocked, true);
  assert.ok(blockedGddSec.report.blockingReasons.some((r) => r.includes('Security Quarantine')));
  assert.equal(
    blockedGddSec.report.stages[0].checks.find((c) => c.id === 'gdd_security_quarantine')?.passed,
    false
  );

  const poisonedFsmProj = {
    ...cleanProj,
    stateMachine: {
      ...cleanProj.stateMachine,
      nodes: cleanProj.stateMachine.nodes.map((n, idx) =>
        idx === 0 ? { ...n, scriptHook: 'eval("bad()")' } : n
      ),
    },
  };
  const blockedCodeSec = runMultiAgentHandoffOrchestration(poisonedFsmProj, { allowAutoRepair: true });
  assert.equal(blockedCodeSec.report.currentState, 'BUILD_BLOCKED');
  assert.equal(blockedCodeSec.report.buildBlocked, true);
  assert.ok(blockedCodeSec.report.blockingReasons.some((r) => r.includes('Quarantine blocked FSM payload')));
  assert.equal(
    blockedCodeSec.report.stages[2].checks.find((c) => c.id === 'code_security_and_v7_smoke')?.passed,
    false
  );

  // 3. GameSpec v2 extracts protagonist, Indonesian Sacred Rules, quoted dialogue, compromises & 3 variants
  const promptV2 =
    'Ksatria bernama Arya harus menjaga gerbang dengan 1000+ karakter dan ray tracing dan tidak boleh jatuh, "Bangkitlah!"';
  const specBalanced = buildCreativeSpecV2(promptV2, 'Action RPG', 'balanced');
  assert.equal(specBalanced.protagonistName, 'Arya');
  assert.ok(specBalanced.soulScore >= 55);
  assert.ok(specBalanced.sacredRules.some((r) => /tidak boleh|harus/i.test(r)));
  assert.ok(specBalanced.quotedDialogues.includes('Bangkitlah!'));
  assert.ok(specBalanced.technicalCompromises.some((c) => c.includes('Itel A70 Eco Adaptation')));

  const projBalanced = buildProjectFromPrompt(promptV2, undefined, undefined, 'balanced');
  assert.equal(projBalanced.brief.genre, 'Action RPG');
  assert.equal(projBalanced.handoffReport?.currentState, 'BUILD_READY');
  const projWild = applyCreativeVariantToProject(projBalanced, 'wild');
  const projSafe = applyCreativeVariantToProject(projBalanced, 'safe');
  assert.equal(projWild.creativeSpec?.variant, 'wild');
  assert.equal(projSafe.creativeSpec?.variant, 'safe');
  assert.equal(projWild.handoffReport?.currentState, 'BUILD_READY');
  assert.equal(projSafe.handoffReport?.currentState, 'BUILD_READY');
  assert.ok(projWild.runtimeConfig.moveSpeed > projSafe.runtimeConfig.moveSpeed);
  assert.ok(projWild.runtimeConfig.shardCount >= projSafe.runtimeConfig.shardCount);

  // 4. ZeroGcObjectPool, BoundedLruCache, MungilV7PowerSaveMonitor & Smoke Test
  const pool = new ZeroGcObjectPool(3, (i) => ({ id: i, x: 0 }), (item) => { item.x = 0; });
  const a = pool.acquire();
  const b = pool.acquire();
  const c = pool.acquire();
  assert.ok(a && b && c);
  assert.equal(pool.acquire(), null);
  assert.equal(pool.activeCount, 3);
  assert.equal(pool.release(b.handle), true);
  assert.equal(pool.activeCount, 2);
  pool.releaseAll();
  assert.equal(pool.activeCount, 0);

  const lru = new BoundedLruCache<string, number>(2);
  lru.set('k1', 1);
  lru.set('k2', 2);
  assert.equal(lru.get('k1'), 1); // k1 becomes most recent; k2 is oldest
  lru.set('k3', 3); // evicts k2
  assert.equal(lru.size, 2);
  assert.equal(lru.evictions, 1);
  assert.equal(lru.has('k2'), false);
  assert.equal(lru.has('k1'), true);

  const ps = new MungilV7PowerSaveMonitor(280);
  for (let i = 0; i < 8; i++) ps.step(20, 180, 400, false); // 3200ms < 25 FPS -> enters PowerSave
  assert.equal(ps.getState().powerSave, true);
  assert.equal(ps.getState().targetFps, 20);
  for (let i = 0; i < 20; i++) ps.step(30, 180, 400, false); // recovers > 28 FPS -> exits PowerSave
  assert.equal(ps.getState().powerSave, false);

  // Immediate heap > 80% budget trigger (80% of 280 = 224)
  ps.step(30, 240, 16, false);
  assert.equal(ps.getState().powerSave, true);

  const smoke = runMungilV7SmokeTest();
  assert.equal(smoke.passed, true);

  // 5. Shelf Atlas 512px packer, Action Frame Data validator & 32-step capped Logic Mini-Graph
  const atlasOk = packShelfAtlas512([
    { id: 'hero', w: 128, h: 128 },
    { id: 'enemy', w: 128, h: 128 },
    { id: 'shard', w: 64, h: 64 },
  ]);
  assert.equal(atlasOk.allFit, true);
  assert.equal(atlasOk.packedCount, 3);

  const atlasOverflow = packShelfAtlas512([
    { id: 'huge_boss', w: 600, h: 128 },
  ]);
  assert.equal(atlasOverflow.allFit, false);
  assert.deepEqual(atlasOverflow.overflowIds, ['huge_boss']);

  const framesOk = validateActionFrameData([
    { id: 'slash', startupFrames: 4, activeFrames: 3, recoveryFrames: 8, damage: 25 },
  ]);
  assert.equal(framesOk.valid, true);
  const framesBad = validateActionFrameData([
    { id: 'broken', startupFrames: 2, activeFrames: 0, recoveryFrames: 5, damage: 150 },
  ]);
  assert.equal(framesBad.valid, false);
  assert.ok(framesBad.issues.length >= 2);

  const acyclicGraph = evaluateLogicMiniGraph(
    [
      { id: 'trig', kind: 'Trigger', nextId: 'act' },
      { id: 'act', kind: 'Action', actionEffect: { key: 'score', delta: 50 }, nextId: 'cond' },
      { id: 'cond', kind: 'Condition', conditionKey: 'hasKey', trueNextId: 'win', falseNextId: 'lose' },
      { id: 'win', kind: 'Result' },
      { id: 'lose', kind: 'Result' },
    ],
    'trig',
    { hasKey: true, score: 100 }
  );
  assert.equal(acyclicGraph.haltedCleanly, true);
  assert.equal(acyclicGraph.loopCapped, false);
  assert.equal(acyclicGraph.context.score, 150);
  assert.deepEqual(acyclicGraph.visitedIds, ['trig', 'act', 'cond', 'win']);

  const cyclicGraph = evaluateLogicMiniGraph(
    [
      { id: 'n1', kind: 'Action', actionEffect: { key: 'ticks', delta: 1 }, nextId: 'n2' },
      { id: 'n2', kind: 'Action', actionEffect: { key: 'ticks', delta: 1 }, nextId: 'n1' },
    ],
    'n1'
  );
  assert.equal(cyclicGraph.haltedCleanly, false);
  assert.equal(cyclicGraph.loopCapped, true);
  assert.equal(cyclicGraph.stepsExecuted, 32);
  assert.equal(cyclicGraph.context.ticks, 32);
});

test('Same prompt generates non-identical game outputs, shifted palettes, and clear procedural arena topologies', () => {
  resetLocalAiSelfLearningState();
  const prompt = 'Cyber-Nusantara 3D action platformer with parkour dash parry and 7 floating temple shards';
  const runA = buildProjectFromPrompt(prompt);
  const runB = buildProjectFromPrompt(prompt);

  assert.notEqual(runA.runtimeConfig.variationSeed, runB.runtimeConfig.variationSeed);
  assert.notEqual(runA.syncProtocol?.designTokenHash, runB.syncProtocol?.designTokenHash);
  assert.notEqual(runA.runtimeConfig.variationTag, runB.runtimeConfig.variationTag);
  assert.notEqual(runA.brief.title, runB.brief.title);
  assert.equal(runA.runtimeConfig.shardCount, 7);
  assert.equal(runB.runtimeConfig.shardCount, 7);

  const htmlA = generatePlayableHtml5Export(runA);
  const htmlB = generatePlayableHtml5Export(runB);
  assert.notEqual(htmlA, htmlB);

  const topoA = computeArenaTopologyCoords(
    runA.runtimeConfig.variationSeed,
    runA.runtimeConfig.layoutTopology
  );
  const topoB = computeArenaTopologyCoords(
    runB.runtimeConfig.variationSeed,
    runB.runtimeConfig.layoutTopology
  );
  assert.equal(topoA.pillarPositions.length, 8);
  assert.equal(topoA.shardCoords.length, 8);
  assert.equal(topoA.enemyHomes.length, 3);
  assert.notDeepEqual(topoA.pillarPositions, topoB.pillarPositions);

  // Verify hero spawn (0, 8) and North Sanctuary Gate (0, -11.5) stay clear of pillars
  for (const [px, pz] of [...topoA.pillarPositions, ...topoB.pillarPositions]) {
    assert.ok(Math.hypot(px - 0, pz - 8) >= 2.8, `Pillar (${px}, ${pz}) too close to hero spawn`);
    assert.ok(Math.hypot(px - 0, pz + 11.5) >= 3.0, `Pillar (${px}, ${pz}) too close to North Gate`);
  }
});

test('Multi-Agent Task Queue enforces Logic Agent -> QA Agent sign-off before Compiler Agent unlocks', () => {
  resetLocalAiSelfLearningState();
  const cleanProj = buildProjectFromPrompt('Nusantara Tactical Sanctuary');
  const cleanQueue = runMultiAgentTaskQueuePipeline(cleanProj, {
    liveDrawCalls: 22,
    liveMemoryMb: 184,
  });

  assert.equal(cleanQueue.tasks.length, 5);
  assert.equal(cleanQueue.compileUnlocked, true);
  assert.equal(cleanQueue.blockedByQa, false);
  assert.equal(cleanQueue.tasks[2].agentName, 'Logic Agent');
  assert.equal(cleanQueue.tasks[2].status, 'qa_validated');
  assert.equal(cleanQueue.tasks[3].agentName, 'QA Agent');
  assert.equal(cleanQueue.tasks[3].status, 'qa_validated');
  assert.equal(cleanQueue.tasks[4].agentName, 'Compiler Agent');
  assert.equal(cleanQueue.tasks[4].status, 'compiled');

  // Unreachable FSM state must be caught by QA Agent and keep Compiler Agent blocked
  const brokenLogicProj = {
    ...cleanProj,
    stateMachine: {
      ...cleanProj.stateMachine,
      nodes: [
        ...cleanProj.stateMachine.nodes,
        {
          id: 'dead_orphan_state',
          name: 'Dead Orphan',
          scriptHook: 'orphan()',
          onEnter: 'noop()',
          onUpdate: 'noop()',
          x: 420,
          y: 220,
        },
      ],
    },
  };
  const blockedQueue = runMultiAgentTaskQueuePipeline(brokenLogicProj, {
    liveDrawCalls: 22,
    liveMemoryMb: 184,
  });
  assert.equal(blockedQueue.compileUnlocked, false);
  assert.equal(blockedQueue.blockedByQa, true);
  assert.equal(blockedQueue.tasks[2].status, 'awaiting_qa');
  assert.equal(blockedQueue.tasks[3].status, 'qa_rejected');
  assert.equal(blockedQueue.tasks[4].status, 'blocked');
});

test('Self-Learning Local AI Core curates references, prunes slow patterns, fuses hybrids, and adapts Thompson/UCB1 arms', () => {
  const initial = resetLocalAiSelfLearningState();
  assert.ok(initial.concepts.some((c) => c.id === 'legacy_unbatched_drawloop' && !c.deprecated));

  const cycle1 = runLocalAiSelfLearningCycle({
    sourceUrl: 'https://github.com/pmndrs/three-stdlib',
    domain: 'rendering_batching',
    title: 'WebGPU Instanced Mesh Stream',
    summary: 'Zero-GC instanced draw batching with shared uniforms under 1.6ms frame cost.',
  });

  assert.equal(cycle1.state.cycleCount, initial.cycleCount + 1);
  assert.ok(cycle1.newlyPrunedIds.includes('legacy_unbatched_drawloop'));
  assert.ok(cycle1.newlyPrunedIds.includes('legacy_sync_obj_runtime'));
  assert.ok(cycle1.newExperiment !== null);
  assert.ok(cycle1.newExperiment!.predictedGainPct > 0);
  assert.ok(cycle1.state.curatedSources.some((s) => s.url.includes('pmndrs/three-stdlib')));

  const synth = synthesizeLocalFreeTierAi('Procedural terrain shader for low-end mobile');
  assert.equal(synth.freeTierZeroKey, true);
  assert.equal(synth.prunedCount, 2);
  assert.equal(synth.cycleCount, initial.cycleCount + 1);
  assert.ok((synth.evolvedInsights?.length ?? 0) >= 2);
  assert.ok(synth.summary.includes('2 slow patterns pruned'));

  const pick1 = selectVariationArmThompsonUcb({ seed: 2026 });
  const pick2 = selectVariationArmThompsonUcb({ seed: 2026, avoidArmId: pick1.selectedArm.id });
  assert.notEqual(pick2.selectedArm.id, pick1.selectedArm.id);

  const afterFeedback = recordLocalAiArmOutcome(pick1.selectedArm.id, 0.92);
  const updatedArm = afterFeedback.variationArms.find((a) => a.id === pick1.selectedArm.id)!;
  assert.ok(updatedArm.pulls > getLocalAiSelfLearningState().variationArms[0].pulls || updatedArm.pulls >= 2);
  resetLocalAiSelfLearningState();
});

test('GitHub Actions CI/CD workflow, Binary Size Optimization & Mobile CPU/Memory PDF model verify cleanly', () => {
  resetLocalAiSelfLearningState();
  const project = buildProjectFromPrompt('Nusantara Archipelago Drift');
  const binOpt = auditBinarySizeOptimization(project, 96);
  assert.ok(binOpt.qbinCompressedBytes < binOpt.qbinRawBytes);
  assert.ok(binOpt.estimatedSavingsPct > 30);
  assert.equal(binOpt.withinMobileBinaryBudget, true);

  const pdfModel = buildMobilePerformancePdfModel(project, {
    fps: 30,
    cpuMs: 11.6,
    gpuMs: 9.2,
    drawCalls: 23,
    triangles: 4680,
    memoryMb: 186.4,
    texturesMb: 104,
    meshesMb: 45,
    audioMb: 16,
    runtimeMb: 21.4,
  });
  assert.equal(pdfModel.memoryBreakdownMb.warningCap, QOLBU_CONSTANTS.MEMORY_BUDGET_MB);
  assert.equal(pdfModel.memoryBreakdownMb.hardCap, QOLBU_CONSTANTS.HARD_MEMORY_LIMIT_MB);
  assert.equal(pdfModel.memoryBreakdownMb.total, 186.4);
  assert.ok(pdfModel.binaryOptimizationSummary.some((s) => s.includes('QBIN13 Bundle')));
  assert.ok(pdfModel.taskQueueIntegrityLabel.includes('UNLOCKED'));

  const exePack = generateDesktopExeBuildPack(project.brief, project.runtimeConfig);
  assert.ok(exePack.ciWorkflowYaml.includes('stage-1-unit-tests-and-binary-opt'));
  assert.ok(exePack.ciWorkflowYaml.includes('stage-2-mobile-profile-and-pdf-report'));
  assert.ok(exePack.ciWorkflowYaml.includes('actions/upload-artifact@v4'));
  assert.ok(exePack.ciWorkflowYaml.includes('stage-3-android-apk'));
  assert.ok(exePack.ciWorkflowYaml.includes('stage-4-windows-exe'));

  const ciReport = runEngineCiCdPipeline(
    project,
    [
      { name: 'tile_astc.ktx2', kind: 'texture', drawCalls: 2, texelDensityPxPerM: 512, sizeKb: 180 },
      { name: 'pillars_instanced.glb', kind: 'mesh', drawCalls: 5, texelDensityPxPerM: 384, tris: 4200, sizeKb: 240 },
    ],
    { fps: 30, cpuMs: 12.1, gpuMs: 9.4, drawCalls: 22, memoryMb: 186.4 },
    { targetMode: 'all', versionTag: 'v13.0.99-ci' }
  );
  assert.equal(ciReport.overallStatus, 'passed');
  assert.equal(ciReport.taskQueueReport?.compileUnlocked, true);
  assert.ok((ciReport.binaryOptimization?.estimatedSavingsPct ?? 0) > 30);
});

test('MasterOrchestrationController dispatches 3 subsystem waves, enforces 6 cross-module checks, and auto-heals palette/FSM drift', () => {
  const project = buildProjectFromPrompt('Cyber-Nusantara 3D action with 6 shards and dash parry');
  assert.ok(project.masterSnapshot);
  assert.equal(project.masterSnapshot!.tasks.length, 3);
  assert.deepEqual(
    project.masterSnapshot!.tasks.map((t) => t.subsystem),
    ['gdd_generator', 'asset_pipeline', 'logic_agents']
  );
  assert.equal(project.masterSnapshot!.consistencyChecks.length, 6);
  assert.equal(project.masterSnapshot!.stateConsistent, true);
  assert.ok(project.masterSnapshot!.masterIntegritySeal.startsWith('0x'));

  // Inject deliberate palette drift + invalid shardCount
  const drifted = structuredClone(project);
  drifted.runtimeConfig.skyHex = '#FF00AA';
  drifted.runtimeConfig.shardCount = 99;

  const strictBlocked = runMasterOrchestrationController(drifted, { allowAutoRepair: false });
  assert.equal(strictBlocked.snapshot.status, 'drift_blocked');
  assert.equal(strictBlocked.snapshot.stateConsistent, false);
  assert.ok(strictBlocked.snapshot.driftDetectedCount >= 2);
  assert.ok(strictBlocked.snapshot.blockingReasons.length >= 2);

  const controller = new MasterOrchestrationController('TEST-MASTER-CTRL');
  const repaired = controller.orchestrate(drifted, { allowAutoRepair: true });
  assert.equal(repaired.snapshot.status, 'repaired');
  assert.equal(repaired.snapshot.stateConsistent, true);
  assert.ok(repaired.snapshot.driftRepairedCount >= 2);
  assert.equal(
    repaired.project.runtimeConfig.skyHex.toUpperCase(),
    repaired.project.styleBible.palette[0].hex.toUpperCase()
  );
  assert.ok(repaired.project.runtimeConfig.shardCount >= 3 && repaired.project.runtimeConfig.shardCount <= 8);
});

test('GitHub 33x10 catalog uses repaired valid slugs and Multi-Domain Reference Library covers all 10 knowledge domains', () => {
  assert.equal(GITHUB_33_KEYWORDS.length, 33);
  assert.equal(GITHUB_33_GROUPS.length, 33);

  const staleSlugs = new Set(['LÖVE/love', 'kaboom/kaboom', 'desandro/zdog', 'cpettitt/dagre', 'p5js/p5.js', 'fusejs/Fuse', 'litegraph/litegraph.js']);
  for (const grp of GITHUB_33_GROUPS) {
    assert.equal(grp.repos.length, 10, `Expected 10 repos for ${grp.keyword}`);
    for (const r of grp.repos) {
      assert.equal(staleSlugs.has(r.repo), false, `Stale repo slug found: ${r.repo}`);
      assert.ok(r.url.startsWith('https://github.com/'), `Invalid GitHub URL: ${r.url}`);
    }
  }

  const domainIds = REFERENCE_DOMAIN_TABS.filter((t) => t.id !== 'all').map((t) => t.id);
  assert.equal(domainIds.length, 10);
  for (const domain of domainIds) {
    const entries = searchReferenceLibrary('', domain);
    assert.ok(entries.length >= 2, `Expected >= 2 references for domain ${domain}`);
  }

  const cadResults = searchReferenceLibrary('sculptor', 'all');
  assert.ok(cadResults.length >= 1);
  const bytecodeResults = searchReferenceLibrary('bytecode', 'all');
  assert.ok(bytecodeResults.length >= 1);
  assert.ok(MULTI_DOMAIN_REFERENCE_LIBRARY.length >= 25);
});

test('Prompt-to-game parser maps cameraPreset, expanded sceneBiome, playerMoves, and physics while keeping identical prompts non-identical', () => {
  const isoPrompt =
    'Isometric 2.5D volcanic caldera platformer with low gravity, double jump, grapple hook, and WASD tap dash control with 5 shards';
  const buildA = buildProjectFromPrompt(isoPrompt);
  const buildB = buildProjectFromPrompt(isoPrompt);

  assert.equal(buildA.runtimeConfig.cameraPreset, 'isometric');
  assert.equal(buildA.runtimeConfig.projectionMode, '2.5d_isometric');
  assert.equal(buildA.runtimeConfig.sceneBiome, 'volcanic_caldera');
  assert.ok(buildA.runtimeConfig.gravity < 20, `Expected low gravity < 20, got ${buildA.runtimeConfig.gravity}`);
  assert.ok(buildA.runtimeConfig.playerMoves?.some((m) => /double-jump/i.test(m)));
  assert.ok(buildA.runtimeConfig.playerMoves?.some((m) => /grapple/i.test(m)));
  assert.ok(buildA.gdd.playerVerbs.some((v) => /grapple|double-jump/i.test(v)));

  const htmlExport = generatePlayableHtml5Export(buildA);
  assert.ok(htmlExport.includes('volcanic_caldera'));
  assert.ok(htmlExport.includes('isometric'));

  // Identical prompts must never yield identical variation seeds or builds
  assert.notEqual(buildA.runtimeConfig.variationSeed, buildB.runtimeConfig.variationSeed);
  assert.ok(
    buildA.runtimeConfig.layoutTopology !== buildB.runtimeConfig.layoutTopology ||
      buildA.runtimeConfig.variationTag !== buildB.runtimeConfig.variationTag ||
      buildA.runtimeConfig.skyHex !== buildB.runtimeConfig.skyHex
  );

  // First-person arctic build verification
  const fpsArctic = buildProjectFromPrompt('First-person arctic glacier stealth survival with parry shield and 4 shards');
  assert.equal(fpsArctic.runtimeConfig.cameraPreset, 'first_person');
  assert.equal(fpsArctic.runtimeConfig.sceneBiome, 'arctic_glacier');
  assert.equal(fpsArctic.runtimeConfig.shardCount, 4);
});


test('MasterOrchestrationController dispatches 3 subsystem waves, enforces 6 cross-module checks, and auto-heals palette/FSM drift', () => {
  const project = buildProjectFromPrompt('Cyber-Nusantara 3D action with 6 shards and dash parry');
  assert.ok(project.masterSnapshot);
  assert.equal(project.masterSnapshot!.tasks.length, 3);
  assert.deepEqual(
    project.masterSnapshot!.tasks.map((t) => t.subsystem),
    ['gdd_generator', 'asset_pipeline', 'logic_agents']
  );
  assert.equal(project.masterSnapshot!.consistencyChecks.length, 6);
  assert.equal(project.masterSnapshot!.stateConsistent, true);
  assert.ok(project.masterSnapshot!.masterIntegritySeal.startsWith('0x'));

  // Inject deliberate palette drift + invalid shardCount
  const drifted = structuredClone(project);
  drifted.runtimeConfig.skyHex = '#FF00AA';
  drifted.runtimeConfig.shardCount = 99;

  const strictBlocked = runMasterOrchestrationController(drifted, { allowAutoRepair: false });
  assert.equal(strictBlocked.snapshot.status, 'drift_blocked');
  assert.equal(strictBlocked.snapshot.stateConsistent, false);
  assert.ok(strictBlocked.snapshot.driftDetectedCount >= 2);
  assert.ok(strictBlocked.snapshot.blockingReasons.length >= 2);

  const controller = new MasterOrchestrationController('TEST-MASTER-CTRL');
  const repaired = controller.orchestrate(drifted, { allowAutoRepair: true });
  assert.equal(repaired.snapshot.status, 'repaired');
  assert.equal(repaired.snapshot.stateConsistent, true);
  assert.ok(repaired.snapshot.driftRepairedCount >= 2);
  assert.equal(
    repaired.project.runtimeConfig.skyHex.toUpperCase(),
    repaired.project.styleBible.palette[0].hex.toUpperCase()
  );
  assert.ok(repaired.project.runtimeConfig.shardCount >= 3 && repaired.project.runtimeConfig.shardCount <= 8);
});

test('Event-driven triad orchestration wires 4 roles, enforces Style Bible tokens, and heals QA budget violations', () => {
  const base = buildProjectFromPrompt('Nusantara Solar Temple 3D parkour with 5 shards');
  const drifted = structuredClone(base);
  drifted.runtimeConfig.skyHex = '#ABCDEF';
  drifted.runtimeConfig.accentHex = '#123456';

  const result = runEventDrivenTriadOrchestration(drifted, {
    liveDrawCalls: 42,
    liveMemoryMb: 300,
    maxFeedbackRounds: 2,
  });

  assert.equal(result.trace.roles.length, 4);
  assert.deepEqual(
    result.trace.roles.map((r) => r.role),
    ['GDD Generator', 'Style Bible', 'Code Execution', 'Quality Assurance']
  );
  assert.equal(result.trace.styleBibleConsistent, true);
  assert.equal(result.trace.finalStatus, 'repaired');
  assert.equal(result.trace.feedbackRounds, 2);
  assert.ok(result.trace.autoRepairedIssues.length >= 2);
  assert.ok(result.trace.hops.some((h) => h.topic === 'pipeline.qa.feedback_repair'));
  assert.ok(result.trace.hops.some((h) => h.topic === 'pipeline.qa.approved' && h.validated));
  assert.equal(
    result.project.runtimeConfig.skyHex.toUpperCase(),
    result.project.styleBible.palette[0].hex.toUpperCase()
  );
});

test('Deprecated API scanner flags legacy APIs while BuildAuditor and generated packs stay clean', () => {
  const dirtyScan = scanDeprecatedEngineCode([
    {
      file: 'legacySample.ts',
      content: [
        'const g = new THREE.Geometry();',
        'renderer.outputEncoding = THREE.sRGBEncoding;',
        'class Loader extends AsyncTask<Void, Void, Void> {}',
        'override fun onBackPressed() { super.onBackPressed() }',
      ].join('\n'),
    },
  ]);

  assert.equal(dirtyScan.clean, false);
  assert.ok(dirtyScan.errorCount >= 4);
  assert.ok(dirtyScan.findings.some((f) => f.api === 'THREE.Geometry'));
  assert.ok(dirtyScan.findings.some((f) => f.api === 'android.os.AsyncTask'));
  assert.ok(dirtyScan.findings.some((f) => f.api === 'Activity.onBackPressed()'));

  const project = buildProjectFromPrompt('Borobudur Skyline 3D glider with 4 shards');
  const apk = generateAndroidItelA70BuildPack(project.brief);
  const exe = generateDesktopExeBuildPack(project.brief, project.runtimeConfig);

  const packScan = scanDeprecatedEngineCode([
    { file: 'MainActivity.kt', content: apk.mainActivityKt },
    { file: 'build.gradle.kts', content: apk.buildGradleKts },
    { file: 'qolbu_desktop_main.cpp', content: exe.desktopMainCpp },
  ]);
  assert.equal(packScan.clean, true);
  assert.equal(packScan.errorCount, 0);

  const auditReport = runBuildAuditorScan(project.stateMachine, [], 24, [
    { file: 'MainActivity.kt', content: apk.mainActivityKt },
    { file: 'build.gradle.kts', content: apk.buildGradleKts },
  ]);
  assert.equal(auditReport.passed, true);
  assert.equal(auditReport.deprecatedApiCount, 0);
});

test('Headless PDF byte generator produces valid %PDF- binary buffer and accurate mobile budget summary', () => {
  const project = buildProjectFromPrompt('Itel A70 Coral Reef 2.5D dash survival with 6 shards');
  const audit = runQolbu8StageAudit(22, 184);
  const tests = runAutomatedLogicTests(project.stateMachine, 22, 184);
  const { bytes, filename, model } = generateBuildAnalysisPdfBytes(
    project,
    [],
    tests,
    audit,
    {
      fps: 30,
      cpuMs: 11.2,
      gpuMs: 8.6,
      drawCalls: 22,
      triangles: 4400,
      memoryMb: 184,
      texturesMb: 102,
      meshesMb: 44,
      audioMb: 16,
      runtimeMb: 22,
    }
  );

  assert.ok(filename.endsWith('-build-analysis.pdf'));
  assert.ok(bytes.byteLength > 1000, `Expected PDF > 1000 bytes, got ${bytes.byteLength}`);
  assert.deepEqual(Array.from(bytes.slice(0, 5)), [0x25, 0x50, 0x44, 0x46, 0x2d]);
  assert.equal(model.drawCalls, 22);
  assert.equal(model.memoryBreakdownMb.total, 184);
});

test('Adopted MungilEngine foundation: generational SoA handles, FixedStepClock, ResourceScope, UndoRedoHistory, T0-T3 profiles, UniformSpatialGrid, Q16.16 VM, bounded RLE & BPM audio cadence', async () => {
  const {
    FixedStepClock,
    ResourceScope,
    UndoRedoHistory,
    resolveRuntimeCompatibilityProfile,
  } = await import('./qolbuCore');
  const {
    UniformSpatialGrid,
    isCircleInViewport,
    isRectInViewport,
  } = await import('./gameplayKernel');
  const {
    FIXED_ONE,
    QolbuBytecodeVm,
    assembleQolbuAsm,
  } = await import('./bytecodeVm');
  const {
    compressBinaryRle,
    decompressBinaryRle,
    packGameBinaryBundle,
    verifyQbinBundle,
  } = await import('./assetAtlas');
  const { computeTrackerStepMetrics } = await import('./audioSynth');

  // 1. Generational SoAWorld handle blocks stale use-after-free
  const world = new SoAWorld(8);
  const h1 = world.allocHandle();
  assert.ok(h1 > 0);
  assert.equal(world.isHandleAlive(h1), true);
  assert.equal(world.unpackHandleGeneration(h1), 1);
  assert.equal(world.freeHandle(h1), true);
  assert.equal(world.isHandleAlive(h1), false);
  const h2 = world.allocHandle();
  assert.equal(world.unpackHandleIndex(h2), world.unpackHandleIndex(h1));
  assert.equal(world.unpackHandleGeneration(h2), 2);
  assert.equal(world.isHandleAlive(h1), false);
  assert.equal(world.isHandleAlive(h2), true);

  // 2. FixedStepClock spiral-of-death substep cap & pause/resume
  const clock = new FixedStepClock({ stepSec: 1 / 30, maxDeltaSec: 0.2, maxSubsteps: 3 });
  let ticks = 0;
  const stepResult = clock.tick(100, () => {
    ticks += 1;
  }, 0.25); // clamped to 0.20s -> 3 substeps (0.10s run), remaining 0.10s dropped
  assert.equal(stepResult.stepsRun, 3);
  assert.equal(ticks, 3);
  assert.ok(clock.droppedBacklogSec > 0.05);
  clock.pause();
  const pausedResult = clock.tick(200, () => {
    ticks += 1;
  }, 0.05);
  assert.equal(pausedResult.stepsRun, 0);
  assert.equal(ticks, 3);
  clock.resume(200);

  // 3. ResourceScope idempotent cleanup & post-dispose guard
  const scope = new ResourceScope();
  let cleaned = 0;
  const removeFn = scope.add(() => {
    cleaned += 1;
  });
  removeFn();
  removeFn();
  assert.equal(cleaned, 1);
  scope.add(() => {
    cleaned += 10;
  });
  scope.dispose();
  scope.dispose();
  assert.equal(cleaned, 11);
  scope.add(() => {
    cleaned += 100; // executes immediately because scope is already disposed
  });
  assert.equal(cleaned, 111);

  // 4. UndoRedoHistory bounded capacity (maxEntries = 3)
  const history = new UndoRedoHistory({ score: 0 }, 3);
  history.push({ score: 10 });
  history.push({ score: 20 });
  history.push({ score: 30 });
  history.push({ score: 40 });
  assert.equal(history.counts().past, 3);
  assert.equal(history.undo()?.score, 30);
  assert.equal(history.undo()?.score, 20);
  assert.equal(history.redo()?.score, 30);
  history.push({ score: 99 }); // clears redo branch
  assert.equal(history.canRedo(), false);
  assert.equal(history.current().score, 99);

  // 5. Device Compatibility Tiers (T0..T3)
  const t0 = resolveRuntimeCompatibilityProfile({ deviceMemoryGb: 2, cpuCores: 4, webgl2Available: true, isSoftwareGl: true });
  const t1Itel = resolveRuntimeCompatibilityProfile({ isLowRamDevice: true, deviceMemoryGb: 3, cpuCores: 8, webgl2Available: true });
  const t3Desktop = resolveRuntimeCompatibilityProfile({ deviceMemoryGb: 16, cpuCores: 12, webgl2Available: true, webgpuAvailable: true });
  assert.equal(t0.tier, 'T0');
  assert.equal(t1Itel.tier, 'T1');
  assert.equal(t1Itel.simHz, 30);
  assert.equal(t1Itel.maxTexturePx, 512);
  assert.equal(t1Itel.shadowsEnabled, false);
  assert.equal(t3Desktop.tier, 'T3');
  assert.equal(t3Desktop.preferredBackend, 'WebGPU');

  // 6. UniformSpatialGrid signed world AABB + zero-GC query deduplication & viewport culling
  const grid = new UniformSpatialGrid({ width: 40, depth: 40, cellSize: 4, maxEntities: 32, originX: -20, originZ: -20 });
  assert.equal(grid.insertAabb(3, -8, -8, -2, -2), true);
  assert.equal(grid.insertAabb(7, 5, 5, 7, 7), true);
  const out: number[] = [];
  grid.queryAabb(-6, -6, -4, -4, out);
  assert.deepEqual(out, [3]);
  grid.queryAabb(-10, -10, 10, 10, out);
  assert.deepEqual(out.sort((a, b) => a - b), [3, 7]);
  assert.equal(isCircleInViewport(100, 100, 20, 800, 600, 16), true);
  assert.equal(isCircleInViewport(-200, 100, 20, 800, 600, 16), false);
  assert.equal(isRectInViewport(790, 10, 20, 20, 800, 600, 16), true);
  assert.equal(isRectInViewport(850, 10, 20, 20, 800, 600, 16), false);

  // 7. QolbuVM Q16.16 FX_MUL and FX_DIV fixed-point opcodes + div-0 nanGuarded
  const q16Asm = assembleQolbuAsm(`
LOADI R0, ${Math.round(2.5 * FIXED_ONE)}
LOADI R1, ${Math.round(1.5 * FIXED_ONE)}
FX_MUL R2, R0, R1
LOADI R3, 0
FX_DIV R4, R0, R3
FX_DIV R5, R0, R1
HALT`);
  assert.equal(q16Asm.valid, true);
  const vm = new QolbuBytecodeVm();
  const q16Trace = vm.run(q16Asm.binary);
  assert.equal(q16Trace.registers[2], Math.round(3.75 * FIXED_ONE)); // 2.5 * 1.5 = 3.75
  assert.equal(q16Trace.registers[4], 0); // div-by-zero guarded
  assert.equal(q16Trace.nanGuarded, true);
  assert.equal(Math.round((q16Trace.registers[5] / FIXED_ONE) * 100), 167); // 2.5 / 1.5 ~= 1.67

  // 8. Bounded RLE rejects truncated or oversized streams & verifyQbinBundle rejects bad bounds
  assert.throws(() => decompressBinaryRle(new Uint8Array([0x85]))); // truncated run byte
  assert.throws(() => decompressBinaryRle(compressBinaryRle(new Uint8Array(200).fill(7)), 64)); // expansion mismatch
  const proj = buildProjectFromPrompt('Nusantara Temple Runner');
  const qbin = packGameBinaryBundle(proj);
  assert.equal(verifyQbinBundle(qbin.bytes).valid, true);
  const truncatedQbin = qbin.bytes.slice(0, qbin.bytes.length - 5);
  assert.equal(verifyQbinBundle(truncatedQbin).valid, false);

  // 9. BPM-clamped tracker cadence & hardened Android NDK/ProGuard pack
  const fastTempo = computeTrackerStepMetrics(180);
  assert.ok(fastTempo.melodyStopSec < fastTempo.stepSec);
  assert.ok(fastTempo.bassStopSec < fastTempo.stepSec);
  const apkPack = generateAndroidItelA70BuildPack(proj.brief);
  assert.equal(apkPack.proguardRulesPro.includes('androidx.webkit.**'), false);
  assert.ok(apkPack.proguardRulesPro.includes('JavascriptInterface'));
  assert.ok(apkPack.nativeVmCpp.includes('MungilWorld'));
  assert.ok(apkPack.nativeVmCpp.includes('fx_mul_q16'));
});

test('Top 100 Game Engines Matrix, AI Cross-Engine Research, and Formal Multi-Agent Sync Protocol QOLBU-MAP-v14.0', async () => {
  const {
    TOP_100_ENGINE_CATEGORIES,
    TOP_100_GAME_ENGINES,
    UNIVERSAL_ASSET_ADAPTERS,
    researchTop100EnginesForPrompt,
    searchTop100GameEngines,
  } = await import('./top100GameEngines');
  const { runFormalMultiAgentPipeline } = await import('./multiAgentProtocol');
  const { buildProjectFromPrompt } = await import('./studioPipeline');

  // 1. Complete 100-engine registry validation (unique IDs, unique ranks 1..100, all 6 categories, desktop + mobile coverage)
  assert.equal(TOP_100_GAME_ENGINES.length, 100);
  const uniqueIds = new Set(TOP_100_GAME_ENGINES.map((e) => e.id));
  const uniqueRanks = new Set(TOP_100_GAME_ENGINES.map((e) => e.rank));
  assert.equal(uniqueIds.size, 100);
  assert.equal(uniqueRanks.size, 100);
  for (const cat of TOP_100_ENGINE_CATEGORIES) {
    if (cat.id !== 'all') {
      assert.ok(TOP_100_GAME_ENGINES.some((e) => e.category === cat.id));
    }
  }
  assert.ok(searchTop100GameEngines('', 'all', 'Mobile').length >= 60);
  assert.ok(searchTop100GameEngines('', 'all', 'Desktop').length >= 80);
  assert.ok(UNIVERSAL_ASSET_ADAPTERS.length >= 5);

  // 2. Cross-engine AI research adapts ranking between Itel A70 mobile vs Desktop 4K Ultra
  const mobileRes = researchTop100EnginesForPrompt(
    'Action platformer optimized for Itel A70 low-RAM mobile APK',
    '2d_flat',
    'Itel A70 Android 5+',
    '2D Action'
  );
  assert.equal(mobileRes.enginesScanned, 100);
  assert.equal(mobileRes.targetDeviceMode, 'mobile_low_entry');
  assert.equal(mobileRes.topMatchedEngines.length, 5);
  assert.ok(mobileRes.topMatchedEngines[0].mobileFit >= 80);
  assert.ok(mobileRes.synthesizedCraftPillars.graphicsArt.length > 20);
  assert.ok(mobileRes.synthesizedCraftPillars.storyPlot.length > 20);
  assert.ok(mobileRes.synthesizedCraftPillars.aiArchitecture.length > 20);

  const desktopRes = researchTop100EnginesForPrompt(
    'Desktop 4K Ultra ray tracing open world 3D showcase',
    '3d_pbr',
    'Desktop Ultra PC',
    '3D Action RPG'
  );
  assert.equal(desktopRes.targetDeviceMode, 'desktop_ultra');
  assert.ok(desktopRes.topMatchedEngines[0].desktopFit >= 80);

  // 3. Formal Multi-Agent Pipeline seals cleanly on valid projects
  const proj = buildProjectFromPrompt('Garuda Sanctuary 3D Action RPG on Itel A70');
  assert.ok(proj.formalProtocolResult);
  assert.equal(proj.formalProtocolResult!.protocolVersion, 'QOLBU-MAP-v14.0');
  assert.equal(proj.formalProtocolResult!.syncSnapshot.barrierSealed, true);
  assert.equal(proj.formalProtocolResult!.syncSnapshot.invariants.length, 6);
  assert.ok(proj.formalProtocolResult!.packets.some((p) => p.intent === 'SYNC_BARRIER_COMMIT'));

  // 4. Event-driven self-healing repairs drifted Style Bible palette & over-budget draw calls when allowAutoRepair=true
  const driftedProj = {
    ...proj,
    runtimeConfig: { ...proj.runtimeConfig, skyHex: '#ABCDEF', shardCount: 99 },
  };
  const repaired = runFormalMultiAgentPipeline(driftedProj, {
    liveDrawCalls: 45,
    liveMemoryMb: 310,
    allowAutoRepair: true,
  });
  assert.equal(repaired.result.status, 'repaired_and_sealed');
  assert.equal(repaired.result.syncSnapshot.barrierSealed, true);
  assert.ok(repaired.result.syncSnapshot.driftRepairedCount >= 2);
  assert.ok(repaired.result.packets.some((p) => p.intent === 'AUTO_REPAIR_ACK'));

  // 5. Strict barrier blocks build progression & emits DRIFT_REJECT when allowAutoRepair=false
  const blocked = runFormalMultiAgentPipeline(driftedProj, {
    liveDrawCalls: 45,
    liveMemoryMb: 310,
    allowAutoRepair: false,
  });
  assert.equal(blocked.result.status, 'blocked');
  assert.equal(blocked.result.syncSnapshot.barrierSealed, false);
  assert.ok(blocked.result.blockedReasons.length >= 2);
  assert.ok(blocked.result.packets.some((p) => p.intent === 'DRIFT_REJECT'));
});

test('QolbuVM v14 16-Register 3D Opcodes, Peephole Optimizer, Zero-GC 3D Engine Kernel & Reference Library', async () => {
  const {
    QVM_REG_COUNT,
    QASM_PRESETS,
    QolbuBytecodeVm,
    assembleQolbuAsm,
    compileQvmProgram,
    fastLutCos,
    fastLutSin,
    verifyQvmBinary,
  } = await import('./bytecodeVm');
  const {
    FRAME_KERNEL_QASM_SOURCE,
    LiveQvmFrameKernel,
    buildSceneHierarchyList,
    computeCameraWallPullInFraction,
    probeBrowserHardwareProfile,
    snapWorldCoordinate,
  } = await import('./threeEngineKernel');
  const { MULTI_DOMAIN_REFERENCE_LIBRARY } = await import('./referenceLibrary');
  const { buildProjectFromPrompt } = await import('./studioPipeline');

  assert.equal(QVM_REG_COUNT, 16);

  // 1. Trig LUT fast path accuracy
  assert.ok(Math.abs(fastLutSin(Math.PI / 2) - 1) < 0.01);
  assert.ok(Math.abs(fastLutCos(0) - 1) < 0.01);
  assert.equal(fastLutSin(Number.NaN), 0);
  assert.equal(fastLutCos(Number.POSITIVE_INFINITY), 1);

  // 2. .const / .equ directives, q16 fixed-point literals, high registers R8..R15, CALL/RET, 3D ops & optimizer
  const asm = `; 3D Kinematics, Constants, Subroutines & Peephole Optimization
.const ARENA_HALF 16
.equ HERO_SPEED 7
NOP
LOADI R0, ARENA_HALF
LOADI R1, HERO_SPEED
MOV R1, R1            ; redundant self-MOV stripped by optimizer
ADD R2, R0, R1        ; R2 = 23
CALL double_r2
DIV R14, R2, R1       ; R14 = 46 / 7
LOADI R15, 0
DIV R15, R2, R15      ; div-0 guarded -> 0 + nanGuarded
LOADI R8, -9
ABS R9, R8            ; R9 = 9
SQRT R10, R9          ; R10 = 3
LOADI R11, 1.5q16     ; 98304
LOADI R12, 2.0q16     ; 131072
FX_MUL R13, R11, R12  ; 3.0q16 = 196608
EMIT_FSM 808
HALT
double_r2:
ADD R2, R2, R2
RET`;

  const unopt = assembleQolbuAsm(asm, { optimize: false });
  const opt = assembleQolbuAsm(asm, { optimize: true });
  assert.equal(unopt.valid, true);
  assert.equal(opt.valid, true);
  assert.ok(opt.optimizedRemovedCount >= 2);
  assert.ok(opt.instructions.length < unopt.instructions.length);
  assert.equal(verifyQvmBinary(opt.binary).valid, true);

  const vm = new QolbuBytecodeVm();
  const trace = vm.run(opt.binary, 128);
  assert.equal(trace.halted, true);
  assert.equal(trace.registers.length, 16);
  assert.equal(trace.registers[2], 46);
  assert.equal(trace.registers[9], 9);
  assert.equal(trace.registers[10], 3);
  assert.equal(trace.registers[13], 196608);
  assert.equal(trace.registers[15], 0);
  assert.equal(trace.nanGuarded, true);
  assert.deepEqual(trace.emittedSignals, [808]);

  // 3. Zero-GC compiled execution & 3D opcodes (DOT3, DIST3_SQ, AABB_HIT, LOD_SEL, THERMAL_GUARD, MIN/MAX/CLAMP01/LERP)
  const opsAsm = `LOADI R0, 1
LOADI R1, 2
LOADI R2, 3
LOADI R4, 4
LOADI R5, 5
LOADI R6, 6
DOT3 R8, R0, R4       ; 1*4 + 2*5 + 3*6 = 32
DIST3_SQ R9, R0, R4   ; 9 + 9 + 9 = 27
MIN R10, R8, R9       ; 27
MAX R11, R8, R9       ; 32
LOADI R12, 100
CLAMP01 R12, R12      ; 1
LOADI R13, 15
LOADI R14, 1          ; tier 1 (Itel A70)
LOD_SEL R15, R13, R14 ; 15m >= 10*0.85 && < 20*0.85 -> LOD 1
HALT`;
  const opsAsmRes = assembleQolbuAsm(opsAsm, { optimize: true });
  assert.equal(opsAsmRes.valid, true);
  const compiled = compileQvmProgram(opsAsmRes.binary);
  assert.ok(compiled);
  const cycles = vm.runCompiledZeroAlloc(compiled!, 64);
  assert.ok(cycles >= 10);
  assert.equal(vm.registers[8], 32);
  assert.equal(vm.registers[9], 27);
  assert.equal(vm.registers[10], 27);
  assert.equal(vm.registers[11], 32);
  assert.equal(vm.registers[12], 1);
  assert.equal(vm.registers[15], 1);

  // 4. Presets #3..#5 assemble, pass CRC32, and execute cleanly
  assert.ok(QASM_PRESETS.length >= 6);
  for (let i = 3; i <= 5; i++) {
    const presetRes = assembleQolbuAsm(QASM_PRESETS[i].source, { optimize: true });
    assert.equal(presetRes.valid, true, `Preset ${QASM_PRESETS[i].id} failed: ${presetRes.errors.join(', ')}`);
    const presetTrace = vm.run(presetRes.binary, 128);
    assert.equal(presetTrace.halted, true);
    assert.ok(presetTrace.emittedSignals.length >= 1);
  }

  // 5. LiveQvmFrameKernel zero-alloc step, thermal hysteresis & hot-reload
  const kernel = new LiveQvmFrameKernel(FRAME_KERNEL_QASM_SOURCE);
  const stepCool = kernel.stepZeroAlloc(0.016, 1.2, 0.4, 2, 3, 14, 'T1', 16.0, false, 0.85, 1.5);
  assert.equal(stepCool.moveValid, 1);
  assert.equal(stepCool.thermalLabel, 'COOL');
  assert.equal(stepCool.postFxAllowed, false); // T1 disables expensive postFX

  // Push sustained overheat to verify hysteresis thermal throttle
  let stepHot = stepCool;
  for (let i = 0; i < 20; i++) {
    stepHot = kernel.stepZeroAlloc(0.033, 1.0, 0.0, 1200, -700, 26, 'T1', 55.0, false, 0.85, 1.5);
  }
  assert.equal(stepHot.thermalThrottle, 2);
  assert.equal(stepHot.thermalLabel, 'ECO_THROTTLE');
  assert.equal(stepHot.rebaseX, 1000);
  assert.equal(stepHot.rebaseZ, -500);
  assert.ok(stepHot.effectiveDpr < 1.1);

  const reloadOk = kernel.hotReloadAssembly(FRAME_KERNEL_QASM_SOURCE);
  assert.equal(reloadOk.ok, true);
  const reloadBad = kernel.hotReloadAssembly('BAD_OPCODE R99, 1');
  assert.equal(reloadBad.ok, false);

  // 6. Camera pull-in, grid snap, scene hierarchy, hardware probe & reference entries
  const pillars: Array<[number, number]> = [[0, 4]];
  const pullBlocked = computeCameraWallPullInFraction(0, 0, 0, 12, pillars);
  assert.ok(pullBlocked < 1.0 && pullBlocked >= 0.35);
  const pullClear = computeCameraWallPullInFraction(0, 0, 12, 0, pillars);
  assert.equal(pullClear, 1);
  assert.equal(snapWorldCoordinate(1.37, 0.5), 1.5);

  const cfg = buildProjectFromPrompt('Garuda Sanctuary 3D').runtimeConfig;
  const hierarchy = buildSceneHierarchyList(cfg, 1);
  assert.ok(hierarchy.length >= 6);
  const probe = probeBrowserHardwareProfile();
  assert.ok(['T0', 'T1', 'T2', 'T3'].includes(probe.profile.tier));

  const vmAndGpuRefs = MULTI_DOMAIN_REFERENCE_LIBRARY.filter((r) =>
    ['ref_quake3_qvm', 'ref_luajit_register_vm', 'ref_arm_mali_best_practices', 'ref_cmsis_q16_lut'].includes(r.id)
  );
  assert.equal(vmAndGpuRefs.length, 4);
});

test('Top-Game-Developer Local AI: Euclidean+Markov Music, 12-Axis Creative Game DNA, and Anti-Clone Divergence on Identical Prompts', async () => {
  const { computeEuclideanRhythm, generateMarkovMelodySequence } = await import('./audioSynth');
  const {
    computeCreativeDnaNoveltyDistance,
    resetCreativeDnaMemory,
  } = await import('./creativeDirectorAi');
  const { renderPixelSpriteBuffer } = await import('./pixelSpriteEngine');
  const {
    createCanvas2DFallbackState,
    stepCanvas2DFallback,
  } = await import('./canvas2dFallback');
  const { MULTI_DOMAIN_REFERENCE_LIBRARY } = await import('./referenceLibrary');

  // 1. Bjorklund Euclidean Rhythm & Markov Scale Motif invariants
  const e5_16 = computeEuclideanRhythm(5, 16, 0);
  assert.equal(e5_16.length, 16);
  assert.equal(e5_16.filter((x) => x === 1).length, 5);

  const e7_12 = computeEuclideanRhythm(7, 12, 3);
  assert.equal(e7_12.length, 12);
  assert.equal(e7_12.filter((x) => x === 1).length, 7);

  const motifA = generateMarkovMelodySequence(8, 101, 16);
  const motifB = generateMarkovMelodySequence(8, 909, 16);
  assert.equal(motifA.length, 16);
  assert.ok(motifA.every((n) => n >= 0 && n < 8));
  assert.notDeepEqual(motifA, motifB);

  // 2. Identical Prompt submitted twice produces unique 12-axis Creative Game DNA, sprites, and exports
  resetCreativeDnaMemory();
  const samePrompt = 'Cyber-Nusantara 3D Action Platformer with glowing relics and ancient ruins';
  const runA = buildProjectFromPrompt(samePrompt, undefined, undefined, 'balanced', { variationNonce: 0x11223344 });
  const runB = buildProjectFromPrompt(samePrompt, undefined, undefined, 'balanced', { variationNonce: 0x55667788 });

  assert.ok(runA.creativeDna && runB.creativeDna);
  const dnaA = runA.creativeDna!;
  const dnaB = runB.creativeDna!;

  const noveltyPct = computeCreativeDnaNoveltyDistance(dnaA, dnaB);
  assert.ok(noveltyPct >= 75, `Expected high multi-axis novelty >=75%, got ${noveltyPct}%`);

  // Verify character, NPCs, gameplay, UI, music, mechanics, and sprite rendering actually differ
  assert.notEqual(dnaA.dnaId, dnaB.dnaId);
  assert.notEqual(dnaA.character.heroName, dnaB.character.heroName);
  assert.notDeepEqual(
    dnaA.npcs.map((n) => `${n.displayName}:${n.btPolicy}`),
    dnaB.npcs.map((n) => `${n.displayName}:${n.btPolicy}`)
  );
  assert.ok(
    dnaA.gameplay.activeMutatorId !== dnaB.gameplay.activeMutatorId ||
      dnaA.gameplay.objectiveVariant !== dnaB.gameplay.objectiveVariant
  );
  assert.ok(
    dnaA.ui.vitalityShape !== dnaB.ui.vitalityShape ||
      dnaA.ui.badgeTitle !== dnaB.ui.badgeTitle ||
      dnaA.ui.oracleLines[0] !== dnaB.ui.oracleLines[0]
  );
  assert.ok(
    dnaA.music.grooveLabel !== dnaB.music.grooveLabel ||
      dnaA.music.euclideanPulses !== dnaB.music.euclideanPulses
  );
  assert.notEqual(dnaA.mechanics.synergyComboLabel, dnaB.mechanics.synergyComboLabel);

  // Rendered Pixel Sprite buffers must produce distinct pixel hashes
  const hashSurface = (data: Uint8ClampedArray) => {
    let h = 2166136261;
    for (let i = 0; i < data.length; i += 13) {
      h ^= data[i];
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  const surfA = renderPixelSpriteBuffer(runA.spriteBrief!).surface;
  const surfB = renderPixelSpriteBuffer(runB.spriteBrief!).surface;
  assert.notEqual(hashSurface(surfA.data), hashSurface(surfB.data));

  // Playable HTML5 Exports must differ
  const htmlA = generatePlayableHtml5Export(runA);
  const htmlB = generatePlayableHtml5Export(runB);
  assert.notEqual(htmlA, htmlB);
  assert.ok(htmlA.includes(dnaA.character.heroName));
  assert.ok(htmlB.includes(dnaB.character.heroName));

  // Canvas2D fallback consumes creativeDna mutators & physics cleanly
  const fb = createCanvas2DFallbackState(runA.runtimeConfig.shardCount);
  const fbRes = stepCanvas2DFallback(fb, 0.016, runA.runtimeConfig, {
    moveX: 1,
    moveZ: 0,
    dashJustPressed: true,
  });
  assert.ok(fb.dashTimer > 0);
  assert.equal(typeof fbRes.parried, 'boolean');

  // Verify curated PCG & Creative AI scholarly references exist
  const pcgRefs = MULTI_DOMAIN_REFERENCE_LIBRARY.filter((r) =>
    ['ref_togelius_pcgbook', 'ref_toussaint_euclidean_rhythm', 'ref_markov_melody_gen', 'ref_behavior_tree_utility_npc', 'ref_tracery_creative_grammar'].includes(r.id)
  );
  assert.equal(pcgRefs.length, 5);
});
