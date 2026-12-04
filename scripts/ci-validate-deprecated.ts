import fs from 'node:fs';
import path from 'node:path';
import { runBuildAuditorScan, scanDeprecatedEngineCode } from '../src/engine/buildAuditor';
import {
  buildProjectFromPrompt,
  generateAndroidItelA70BuildPack,
  generateDesktopExeBuildPack,
} from '../src/engine/studioPipeline';

const EXCLUDED_FILES = new Set(['buildAuditor.ts', 'engine.test.ts', 'ci-validate-deprecated.ts']);

function collectSourceFiles(dir: string): Array<{ file: string; content: string }> {
  const results: Array<{ file: string; content: string }> = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !EXCLUDED_FILES.has(entry.name)) {
      results.push({
        file: path.relative(process.cwd(), full),
        content: fs.readFileSync(full, 'utf-8'),
      });
    }
  }
  return results;
}

const project = buildProjectFromPrompt(
  'CI Validation Probe optimized for Itel A70 Android 5+',
  'CI Deprecated Gate'
);
const apkPack = generateAndroidItelA70BuildPack(project.brief);
const exePack = generateDesktopExeBuildPack(project.brief, project.runtimeConfig);

const workspaceSources = collectSourceFiles(path.resolve(process.cwd(), 'src'));
const generatedSources = [
  { file: 'generated/MainActivity.kt', content: apkPack.mainActivityKt },
  { file: 'generated/build.gradle.kts', content: apkPack.buildGradleKts },
  { file: 'generated/qolbu_native_vm.cpp', content: apkPack.nativeVmCpp },
  { file: 'generated/qolbu_desktop_main.cpp', content: exePack.desktopMainCpp },
];

const scanReport = scanDeprecatedEngineCode([...workspaceSources, ...generatedSources]);
const auditorReport = runBuildAuditorScan(project.stateMachine, [], 24, generatedSources);

console.log(
  `[CI Deprecated Gate] Scanned ${scanReport.scannedFiles} files (${workspaceSources.length} workspace + ${generatedSources.length} generated targets). Errors=${scanReport.errorCount}, Warnings=${scanReport.warningCount}, AuditorPassed=${auditorReport.passed}`
);

if (!scanReport.clean || !auditorReport.passed) {
  for (const f of scanReport.findings) {
    console.error(`  [${f.severity.toUpperCase()}] ${f.file}:${f.line} -> ${f.api} (${f.replacement})`);
  }
  for (const af of auditorReport.findings) {
    console.error(`  [AUDITOR:${af.severity.toUpperCase()}] ${af.symbol} -> ${af.message}`);
  }
  process.exit(1);
}
