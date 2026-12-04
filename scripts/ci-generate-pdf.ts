import fs from 'node:fs';
import path from 'node:path';
import { generateBuildAnalysisPdfBytes } from '../src/engine/pdfExport';
import { runQolbu8StageAudit } from '../src/engine/qolbuCore';
import { runAutomatedLogicTests } from '../src/engine/stateMachine';
import {
  buildProjectFromPrompt,
  runEngineCiCdPipeline,
  runEventDrivenTriadOrchestration,
} from '../src/engine/studioPipeline';
import type { PreBuildAssetInput } from '../src/engine/types';

const baselineAssets: PreBuildAssetInput[] = [
  { name: 'temple_guardian_instanced.glb', kind: 'mesh', drawCalls: 8, texelDensityPxPerM: 512, tris: 6400, sizeKb: 520 },
  { name: 'basalt_tile_astc.ktx2', kind: 'texture', drawCalls: 2, texelDensityPxPerM: 512, sizeKb: 240 },
];

const initialProject = buildProjectFromPrompt(
  'Cyber-Nusantara 3D Sanctuary Guardian optimized for Itel A70',
  'MungilEngine V13 CI Probe'
);
const { project, trace } = runEventDrivenTriadOrchestration(initialProject, {
  importedAssets: baselineAssets,
  liveDrawCalls: 24,
  liveMemoryMb: 187.4,
});

const liveTelemetry = {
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
};

const ciReport = runEngineCiCdPipeline(project, baselineAssets, liveTelemetry, {
  targetMode: 'all',
  versionTag: 'v13.0.5-ci',
});
const audit = runQolbu8StageAudit(liveTelemetry.drawCalls, liveTelemetry.memoryMb);
const tests = runAutomatedLogicTests(project.stateMachine, liveTelemetry.drawCalls, liveTelemetry.memoryMb);

const pdfOutput = generateBuildAnalysisPdfBytes(
  project,
  [ciReport.buildRecord],
  tests,
  audit,
  liveTelemetry
);

const outDir = path.resolve(process.cwd(), 'artifacts');
fs.mkdirSync(outDir, { recursive: true });
const pdfPath = path.join(outDir, 'mobile-performance-report.pdf');
const summaryPath = path.join(outDir, 'mobile-performance-summary.json');

fs.writeFileSync(pdfPath, pdfOutput.bytes);
fs.writeFileSync(
  summaryPath,
  JSON.stringify(
    {
      architectureTrace: {
        protocolVersion: trace.protocolVersion,
        finalStatus: trace.finalStatus,
        styleBibleConsistent: trace.styleBibleConsistent,
        totalLatencyMs: trace.totalLatencyMs,
      },
      ciOverallStatus: ciReport.overallStatus,
      pdfFilename: pdfOutput.filename,
      pdfBytes: pdfOutput.bytes.byteLength,
      model: pdfOutput.model,
    },
    null,
    2
  )
);

console.log(
  `[CI PDF Report] Generated ${pdfPath} (${pdfOutput.bytes.byteLength} bytes) | CI=${ciReport.overallStatus.toUpperCase()} | EDP=${trace.finalStatus.toUpperCase()}`
);

if (ciReport.overallStatus !== 'passed' || pdfOutput.bytes.byteLength < 1000) {
  process.exit(1);
}
