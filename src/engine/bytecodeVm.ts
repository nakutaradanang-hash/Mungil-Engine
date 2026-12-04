import { computeCrc32 } from './assetAtlas';
import { QOLBU_CONSTANTS } from './qolbuCore';

/**
 * QolbuVM v14 (Binary Magic QVM13) — Zero-GC Register Assembly (.qasm) & 3D Bytecode (.qvm) Engine.
 * Compiles deterministic 3D kinematics, trig-LUT transforms, Circle-AABB physics, LOD selection,
 * floating-origin rebasing, thermal throttling guards, and bounded subroutines into fixed-width 8-byte
 * little-endian instructions executed over 16 pre-allocated Float64 registers (R0..R15).
 */

export const QVM_MAGIC = 'QVM13\0\0\0';
export const QVM_HEADER_BYTES = 24;
export const QVM_INSN_BYTES = 8;
export const FIXED_ONE = 65536;
export const MAX_QVM_INSTRUCTIONS = 8192;
export const QVM_REG_COUNT = 16;
export const QVM_CALL_STACK_DEPTH = 8;

const TRIG_LUT_BITS = 10;
const TRIG_LUT_SIZE = 1 << TRIG_LUT_BITS; // 1024 entries (4 KB, L1 cache friendly)
const TRIG_LUT_MASK = TRIG_LUT_SIZE - 1;
const TWO_PI = Math.PI * 2;
const SIN_LUT = new Float32Array(TRIG_LUT_SIZE);
const COS_LUT = new Float32Array(TRIG_LUT_SIZE);
for (let i = 0; i < TRIG_LUT_SIZE; i++) {
  const rad = (i / TRIG_LUT_SIZE) * TWO_PI;
  SIN_LUT[i] = Math.sin(rad);
  COS_LUT[i] = Math.cos(rad);
}

export function fastLutSin(rad: number): number {
  if (!Number.isFinite(rad)) return 0;
  const norm = rad / TWO_PI;
  const idx = Math.floor((norm - Math.floor(norm)) * TRIG_LUT_SIZE) & TRIG_LUT_MASK;
  return SIN_LUT[idx];
}

export function fastLutCos(rad: number): number {
  if (!Number.isFinite(rad)) return 1;
  const norm = rad / TWO_PI;
  const idx = Math.floor((norm - Math.floor(norm)) * TRIG_LUT_SIZE) & TRIG_LUT_MASK;
  return COS_LUT[idx];
}

export enum QvmOpcode {
  NOP = 0x00,
  LOADI = 0x01,         // r[dst] = imm32 (signed integer or scaled fixed-point)
  MOV = 0x02,           // r[dst] = r[a]
  ADD = 0x03,           // r[dst] = r[a] + r[b]
  SUB = 0x04,           // r[dst] = r[a] - r[b]
  MUL = 0x05,           // r[dst] = r[a] * r[b]
  CLAMP_DT = 0x06,      // r[dst] = clamp(r[a], DT_MIN_SEC, DT_MAX_SEC)
  DIST_SQ = 0x07,       // r[dst] = (r[a] * r[a]) + (r[b] * r[b])
  REBASE_500 = 0x08,    // r[dst] = trunc(r[a] / 500) * 500
  CHECK_MOVE = 0x09,    // r[dst] = (finite & dist <= MAX_DELTA) ? 1 : 0
  CMP_GT = 0x0a,        // r[dst] = r[a] > r[b] ? 1 : 0
  CMP_LT = 0x0b,        // r[dst] = r[a] < r[b] ? 1 : 0
  JMP = 0x0c,           // pc = imm32
  JZ = 0x0d,            // if r[a] == 0 then pc = imm32
  EMIT_FSM = 0x0e,      // push FSM signal code imm32 to ring
  HALT = 0x0f,          // stop execution
  FX_MUL = 0x10,        // Q16.16 fixed-point multiply: trunc((r[a] * r[b]) / 65536) with saturation
  FX_DIV = 0x11,        // Q16.16 fixed-point divide: trunc((r[a] * 65536) / r[b]) with div-0 guard
  DIV = 0x12,           // r[dst] = r[b] === 0 ? 0 : r[a] / r[b] (div-0 guarded)
  ABS = 0x13,           // r[dst] = Math.abs(r[a])
  MIN = 0x14,           // r[dst] = Math.min(r[a], r[b])
  MAX = 0x15,           // r[dst] = Math.max(r[a], r[b])
  CLAMP01 = 0x16,       // r[dst] = clamp(r[a], 0, 1)
  LERP = 0x17,          // r[dst] = r[dst] + (r[a] - r[dst]) * clamp(r[b], 0, 1)
  SQRT = 0x18,          // r[dst] = r[a] < 0 ? 0 : Math.sqrt(r[a])
  SIN_LUT = 0x19,       // r[dst] = fastLutSin(r[a])
  COS_LUT = 0x1a,       // r[dst] = fastLutCos(r[a])
  DOT3 = 0x1b,          // r[dst] = dot(r[a..a+2], r[b..b+2])
  DIST3_SQ = 0x1c,      // r[dst] = squared distance between r[a..a+2] and r[b..b+2]
  AABB_HIT = 0x1d,      // r[dst] = circle(r[a], r[a+1], rad=r[a+2]) overlaps AABB(r[b], r[b+1], half=r[b+2]) ? 1 : 0
  LOD_SEL = 0x1e,       // r[dst] = LOD tier (0..3) from dist=r[a] and hwTier=r[b] (0=T0..3=T3)
  THERMAL_GUARD = 0x1f, // r[dst] = throttle level (0=Normal, 1=EcoScale, 2=PowerSave) from frameMs=r[a], budgetMs=r[b]
  CMP_EQ = 0x20,        // r[dst] = r[a] === r[b] ? 1 : 0
  JNZ = 0x21,           // if r[a] != 0 then pc = imm32
  CALL = 0x22,          // push pc+1 on bounded 8-slot call stack; pc = imm32
  RET = 0x23,           // pop pc from call stack (halts cleanly if stack empty)
}

const OPCODE_NAMES: Record<number, string> = {
  [QvmOpcode.NOP]: 'NOP',
  [QvmOpcode.LOADI]: 'LOADI',
  [QvmOpcode.MOV]: 'MOV',
  [QvmOpcode.ADD]: 'ADD',
  [QvmOpcode.SUB]: 'SUB',
  [QvmOpcode.MUL]: 'MUL',
  [QvmOpcode.CLAMP_DT]: 'CLAMP_DT',
  [QvmOpcode.DIST_SQ]: 'DIST_SQ',
  [QvmOpcode.REBASE_500]: 'REBASE_500',
  [QvmOpcode.CHECK_MOVE]: 'CHECK_MOVE',
  [QvmOpcode.CMP_GT]: 'CMP_GT',
  [QvmOpcode.CMP_LT]: 'CMP_LT',
  [QvmOpcode.JMP]: 'JMP',
  [QvmOpcode.JZ]: 'JZ',
  [QvmOpcode.EMIT_FSM]: 'EMIT_FSM',
  [QvmOpcode.HALT]: 'HALT',
  [QvmOpcode.FX_MUL]: 'FX_MUL',
  [QvmOpcode.FX_DIV]: 'FX_DIV',
  [QvmOpcode.DIV]: 'DIV',
  [QvmOpcode.ABS]: 'ABS',
  [QvmOpcode.MIN]: 'MIN',
  [QvmOpcode.MAX]: 'MAX',
  [QvmOpcode.CLAMP01]: 'CLAMP01',
  [QvmOpcode.LERP]: 'LERP',
  [QvmOpcode.SQRT]: 'SQRT',
  [QvmOpcode.SIN_LUT]: 'SIN_LUT',
  [QvmOpcode.COS_LUT]: 'COS_LUT',
  [QvmOpcode.DOT3]: 'DOT3',
  [QvmOpcode.DIST3_SQ]: 'DIST3_SQ',
  [QvmOpcode.AABB_HIT]: 'AABB_HIT',
  [QvmOpcode.LOD_SEL]: 'LOD_SEL',
  [QvmOpcode.THERMAL_GUARD]: 'THERMAL_GUARD',
  [QvmOpcode.CMP_EQ]: 'CMP_EQ',
  [QvmOpcode.JNZ]: 'JNZ',
  [QvmOpcode.CALL]: 'CALL',
  [QvmOpcode.RET]: 'RET',
};

const NAME_TO_OPCODE: Record<string, QvmOpcode> = Object.fromEntries(
  Object.entries(OPCODE_NAMES).map(([k, v]) => [v, Number(k) as QvmOpcode])
);

export interface QvmInstruction {
  pc: number;
  op: QvmOpcode;
  mnemonic: string;
  dst: number;
  a: number;
  b: number;
  imm: number;
}

export interface QvmAssembleOptions {
  optimize?: boolean;
}

export interface QvmAssembleResult {
  valid: boolean;
  binary: Uint8Array;
  instructions: QvmInstruction[];
  opHex: string;
  crc32Hex: string;
  codeBytes: number;
  errors: string[];
  optimizedRemovedCount: number;
}

export interface QvmExecutionTrace {
  halted: boolean;
  cycles: number;
  pc: number;
  registers: number[];
  emittedSignals: number[];
  nanGuarded: boolean;
}

export interface QvmCompiledProgram {
  readonly instructionCount: number;
  readonly opcodes: Uint8Array;
  readonly dstRegs: Uint8Array;
  readonly aRegs: Uint8Array;
  readonly bRegs: Uint8Array;
  readonly imms: Int32Array;
  readonly crc32Hex: string;
}

export interface QasmPreset {
  id: string;
  label: string;
  description: string;
  source: string;
}

export const QASM_PRESETS: QasmPreset[] = [
  {
    id: 'locomotion_guard',
    label: 'Locomotion & Anti-Exploit Kernel',
    description: 'Clamps delta-time [16..33ms], checks move delta <= 10m, and emits FSM_IDLE_OR_MOVE.',
    source: `; QolbuVM v13 Zero-GC Locomotion & Anti-Exploit Kernel
LOADI R0, 60       ; raw dt milli-units (0.060s -> clamped)
MUL   R0, R0, R0   ; non-zero check demo (reset below)
LOADI R0, 5        ; dx = 5m
LOADI R1, 4        ; dz = 4m
DIST_SQ R2, R0, R1 ; R2 = dx^2 + dz^2 = 41
CHECK_MOVE R3, R0, R1
JZ    R3, exploit_blocked
EMIT_FSM 101       ; FSM_MOVE_VERIFIED
HALT
exploit_blocked:
EMIT_FSM 909       ; FSM_EXPLOIT_REJECTED
HALT`,
  },
  {
    id: 'origin_rebase',
    label: '500m Floating-Origin Rebase Step',
    description: 'Snaps distant coordinates (>500m) back to origin grid without float jitter.',
    source: `; Floating-Origin 500m Threshold Rebase (Itel A70 FP32 Precision Guard)
LOADI R0, 1240     ; world X = 1240m
LOADI R1, -640     ; world Z = -640m
REBASE_500 R2, R0  ; R2 = 1000m shift
REBASE_500 R3, R1  ; R3 = -500m shift
SUB   R4, R0, R2   ; local X = 240m
SUB   R5, R1, R3   ; local Z = -140m
EMIT_FSM 202       ; FSM_ORIGIN_REBASED
HALT`,
  },
  {
    id: 'dt_budget_guard',
    label: 'Itel A70 30Hz Frame & Token Guard',
    description: 'Validates clamped delta-time and triggers AI attack token signal when threshold passes.',
    source: `; 30Hz Eco Frame Clamp & AI Attack Token Verification
LOADI R0, 1        ; raw dt input (1s spike)
CLAMP_DT R1, R0    ; clamped to DT_MAX_SEC (0.033s)
LOADI R2, 24       ; active draw calls = 24
LOADI R3, 35       ; Itel A70 ceiling = 35
CMP_LT R4, R2, R3  ; R4 = 1 if DC < 35
JZ    R4, over_budget
EMIT_FSM 303       ; FSM_BUDGET_OK
HALT
over_budget:
EMIT_FSM 404       ; FSM_TRIGGER_LOD_DECIMATE
HALT`,
  },
  {
    id: 'nanite_lod_frustum',
    label: '3D Nanite LOD & Dot3 Frustum Culler',
    description: 'Uses DOT3 view-cone check and LOD_SEL(dist, tier) for mobile GPU triangle culling.',
    source: `; QolbuVM v14 3D Spatial Visibility & Tiered LOD Kernel
.const TIER_ITEL_A70 1
LOADI R0, 0        ; cam forward X
LOADI R1, 0        ; cam forward Y
LOADI R2, -1       ; cam forward Z
LOADI R4, 0        ; toTarget X
LOADI R5, 0        ; toTarget Y
LOADI R6, -12      ; toTarget Z (12m ahead)
DOT3  R8, R0, R4   ; view alignment (>0 = in frustum)
DIST3_SQ R9, R0, R4
SQRT  R10, R9      ; Euclidean distance
LOADI R11, TIER_ITEL_A70
LOD_SEL R12, R10, R11
CMP_GT R13, R8, R0 ; R13 = 1 if visible ahead
JZ    R13, culled_out
EMIT_FSM 501       ; FSM_CLUSTER_VISIBLE
HALT
culled_out:
EMIT_FSM 502       ; FSM_CLUSTER_CULLED
HALT`,
  },
  {
    id: 'kinematics_3d_physics',
    label: '3D AABB Physics & Q16.16 Kinematics',
    description: 'Fixed-point Q16.16 velocity integration plus zero-alloc AABB obstacle check.',
    source: `; QolbuVM v14 Fixed-Point 3D Actor Collision & Q16.16 Integrator
.const HALF_EXTENT 1
LOADI R0, 1.5q16   ; velocity X in Q16.16
LOADI R1, 0.5q16   ; dt factor in Q16.16
FX_MUL R2, R0, R1  ; deterministic displacement = 0.75q16
LOADI R4, 10       ; circle cx
LOADI R5, 10       ; circle cz
LOADI R6, 1        ; circle radius
LOADI R8, 10       ; pillar cx
LOADI R9, 10       ; pillar cz
LOADI R10, HALF_EXTENT
AABB_HIT R11, R4, R8
JNZ   R11, collision_resolve
EMIT_FSM 601       ; FSM_CLEAR_PATH
HALT
collision_resolve:
EMIT_FSM 602       ; FSM_AABB_SLIDE_PUSH
HALT`,
  },
  {
    id: 'thermal_governor_tier',
    label: 'Adaptive Thermal Frame Governor',
    description: 'Subroutine-driven frame time governor protecting low-entry Android devices from heat.',
    source: `; QolbuVM v14 Thermal Governor Subroutine Kernel
.const ITEL_FRAME_BUDGET_MS 33
LOADI R0, 38       ; measured frameMs = 38ms (>33ms budget)
LOADI R1, ITEL_FRAME_BUDGET_MS
CALL  evaluate_thermal
JNZ   R2, engage_eco_throttle
EMIT_FSM 701       ; FSM_THERMAL_NOMINAL
HALT
engage_eco_throttle:
EMIT_FSM 702       ; FSM_THERMAL_THROTTLE_ENGAGED
HALT
evaluate_thermal:
THERMAL_GUARD R2, R0, R1
RET`,
  },
];

function parseRegister(token: string): number {
  const clean = token.trim().toUpperCase().replace(/,$/, '');
  const match = /^R(1[0-5]|[0-9])$/.exec(clean);
  if (!match) return -1;
  return Number(match[1]);
}

function parseImmediate(
  token: string,
  labels: Map<string, number>,
  constants: Map<string, number>
): number | null {
  const clean = token.trim().replace(/,$/, '');
  if (labels.has(clean)) return labels.get(clean)!;
  if (constants.has(clean)) return constants.get(clean)!;
  if (/^-?\d+$/.test(clean)) return Number.parseInt(clean, 10);
  if (/^0x[0-9a-f]+$/i.test(clean)) return Number.parseInt(clean, 16);
  const q16Match = /^(-?\d+(?:\.\d+)?)q16$/i.exec(clean);
  if (q16Match) {
    return Math.round(Number.parseFloat(q16Match[1]) * FIXED_ONE);
  }
  return null;
}

const THREE_REG_OPCODES = new Set<QvmOpcode>([
  QvmOpcode.ADD,
  QvmOpcode.SUB,
  QvmOpcode.MUL,
  QvmOpcode.DIV,
  QvmOpcode.FX_MUL,
  QvmOpcode.FX_DIV,
  QvmOpcode.DIST_SQ,
  QvmOpcode.CHECK_MOVE,
  QvmOpcode.CMP_GT,
  QvmOpcode.CMP_LT,
  QvmOpcode.CMP_EQ,
  QvmOpcode.MIN,
  QvmOpcode.MAX,
  QvmOpcode.LERP,
  QvmOpcode.DOT3,
  QvmOpcode.DIST3_SQ,
  QvmOpcode.AABB_HIT,
  QvmOpcode.LOD_SEL,
  QvmOpcode.THERMAL_GUARD,
]);

const TWO_REG_OPCODES = new Set<QvmOpcode>([
  QvmOpcode.MOV,
  QvmOpcode.CLAMP_DT,
  QvmOpcode.REBASE_500,
  QvmOpcode.ABS,
  QvmOpcode.CLAMP01,
  QvmOpcode.SQRT,
  QvmOpcode.SIN_LUT,
  QvmOpcode.COS_LUT,
]);

const JUMP_IMM_OPCODES = new Set<QvmOpcode>([
  QvmOpcode.JMP,
  QvmOpcode.CALL,
]);

const REG_BRANCH_OPCODES = new Set<QvmOpcode>([
  QvmOpcode.JZ,
  QvmOpcode.JNZ,
]);

export function assembleQolbuAsm(source: string, options: QvmAssembleOptions = {}): QvmAssembleResult {
  const rawLines = source.split(/\r?\n/);
  const cleaned: Array<{ lineNum: number; text: string }> = [];
  const labels = new Map<string, number>();
  const constants = new Map<string, number>();
  const errors: string[] = [];

  // Pass 1: strip comments, resolve .const/.equ directives & collect label addresses
  let pcCounter = 0;
  for (let i = 0; i < rawLines.length; i++) {
    const noComment = rawLines[i].split(';')[0].trim();
    if (!noComment) continue;

    // Support .const NAME VALUE or .equ NAME VALUE
    const constMatch = /^\.(?:const|equ)\s+([A-Za-z_][A-Za-z0-9_]*)\s*=?\s*(\S+)$/i.exec(noComment);
    if (constMatch) {
      const constName = constMatch[1];
      const constVal = parseImmediate(constMatch[2], labels, constants);
      if (constVal === null) {
        errors.push(`Line ${i + 1}: Invalid constant value "${constMatch[2]}"`);
      } else {
        constants.set(constName, constVal | 0);
      }
      continue;
    }

    if (noComment.endsWith(':')) {
      const labelName = noComment.slice(0, -1).trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(labelName)) {
        errors.push(`Line ${i + 1}: Invalid label "${labelName}"`);
      } else {
        labels.set(labelName, pcCounter);
      }
      continue;
    }

    const labelPrefixMatch = /^([A-Za-z_][A-Za-z0-9_]*):\s*(.+)$/.exec(noComment);
    if (labelPrefixMatch) {
      labels.set(labelPrefixMatch[1], pcCounter);
      cleaned.push({ lineNum: i + 1, text: labelPrefixMatch[2].trim() });
      pcCounter += 1;
    } else {
      cleaned.push({ lineNum: i + 1, text: noComment });
      pcCounter += 1;
    }
  }

  // Pass 2: encode 8-byte little-endian instructions & verify branch targets
  let instructions: QvmInstruction[] = [];
  for (let idx = 0; idx < cleaned.length; idx++) {
    const { lineNum, text } = cleaned[idx];
    const parts = text.replace(/,/g, ' ').trim().split(/\s+/);
    const mnemonic = (parts[0] || '').toUpperCase();
    const op = NAME_TO_OPCODE[mnemonic];
    if (op === undefined) {
      errors.push(`Line ${lineNum}: Unknown opcode "${mnemonic}"`);
      continue;
    }

    let dst = 0;
    let a = 0;
    let b = 0;
    let imm = 0;

    if (op === QvmOpcode.NOP || op === QvmOpcode.HALT || op === QvmOpcode.RET) {
      // Zero operands
    } else if (op === QvmOpcode.LOADI) {
      dst = parseRegister(parts[1] ?? '');
      const val = parseImmediate(parts[2] ?? '', labels, constants);
      if (dst < 0 || val === null) {
        errors.push(`Line ${lineNum}: LOADI expects "R0..R15, imm32|const|q16"`);
        continue;
      }
      imm = val | 0;
    } else if (TWO_REG_OPCODES.has(op)) {
      dst = parseRegister(parts[1] ?? '');
      a = parseRegister(parts[2] ?? '');
      if (dst < 0 || a < 0) {
        errors.push(`Line ${lineNum}: ${mnemonic} expects "Rdst, Ra"`);
        continue;
      }
    } else if (THREE_REG_OPCODES.has(op)) {
      dst = parseRegister(parts[1] ?? '');
      a = parseRegister(parts[2] ?? '');
      b = parseRegister(parts[3] ?? '');
      if (dst < 0 || a < 0 || b < 0) {
        errors.push(`Line ${lineNum}: ${mnemonic} expects "Rdst, Ra, Rb"`);
        continue;
      }
    } else if (JUMP_IMM_OPCODES.has(op) || op === QvmOpcode.EMIT_FSM) {
      const target = parseImmediate(parts[1] ?? '', labels, constants);
      if (target === null) {
        errors.push(`Line ${lineNum}: ${mnemonic} expects label or integer`);
        continue;
      }
      imm = target | 0;
      if (JUMP_IMM_OPCODES.has(op) && (imm < 0 || imm >= cleaned.length)) {
        errors.push(`Line ${lineNum}: Jump target ${imm} out of bounds [0..${Math.max(0, cleaned.length - 1)}]`);
        continue;
      }
    } else if (REG_BRANCH_OPCODES.has(op)) {
      a = parseRegister(parts[1] ?? '');
      const target = parseImmediate(parts[2] ?? '', labels, constants);
      if (a < 0 || target === null) {
        errors.push(`Line ${lineNum}: ${mnemonic} expects "Ra, label"`);
        continue;
      }
      imm = target | 0;
      if (imm < 0 || imm >= cleaned.length) {
        errors.push(`Line ${lineNum}: Branch target ${imm} out of bounds [0..${Math.max(0, cleaned.length - 1)}]`);
        continue;
      }
    }

    instructions.push({ pc: instructions.length, op, mnemonic, dst, a, b, imm });
  }

  // Optional peephole optimizer: strips dead NOPs & redundant self-MOV Rx, Rx while remapping jump targets
  let optimizedRemovedCount = 0;
  if (options.optimize && errors.length === 0 && instructions.length > 0) {
    const oldToNewPc = new Int32Array(instructions.length + 1);
    const kept: QvmInstruction[] = [];
    for (let i = 0; i < instructions.length; i++) {
      const insn = instructions[i];
      oldToNewPc[i] = kept.length;
      const isNoOp = insn.op === QvmOpcode.NOP || (insn.op === QvmOpcode.MOV && insn.dst === insn.a);
      if (isNoOp) {
        optimizedRemovedCount += 1;
      } else {
        kept.push({ ...insn, pc: kept.length });
      }
    }
    oldToNewPc[instructions.length] = kept.length;
    for (let i = 0; i < kept.length; i++) {
      const insn = kept[i];
      if (JUMP_IMM_OPCODES.has(insn.op) || REG_BRANCH_OPCODES.has(insn.op)) {
        const clampedOld = Math.max(0, Math.min(instructions.length - 1, insn.imm));
        insn.imm = Math.min(Math.max(0, kept.length - 1), oldToNewPc[clampedOld]);
      }
    }
    if (kept.length > 0) {
      instructions = kept;
    }
  }

  if (instructions.length > MAX_QVM_INSTRUCTIONS) {
    errors.push(`Program exceeds MAX_QVM_INSTRUCTIONS (${instructions.length} > ${MAX_QVM_INSTRUCTIONS})`);
  }

  const codeBytes = instructions.length * QVM_INSN_BYTES;
  const binary = new Uint8Array(QVM_HEADER_BYTES + codeBytes);
  const view = new DataView(binary.buffer);

  for (let i = 0; i < instructions.length; i++) {
    const insn = instructions[i];
    const base = QVM_HEADER_BYTES + i * QVM_INSN_BYTES;
    binary[base] = insn.op;
    binary[base + 1] = insn.dst & 0x0f;
    binary[base + 2] = insn.a & 0x0f;
    binary[base + 3] = insn.b & 0x0f;
    view.setInt32(base + 4, insn.imm, true);
  }

  const codeSlice = binary.subarray(QVM_HEADER_BYTES);
  const crc32 = computeCrc32(codeSlice);

  for (let i = 0; i < 8; i++) {
    binary[i] = QVM_MAGIC.charCodeAt(i);
  }
  const flags = 1 | (1 << 1) | (optimizedRemovedCount > 0 ? 1 << 2 : 0);
  view.setUint16(8, 13, true); // Binary format v13 (backward-compatible)
  view.setUint16(10, flags, true); // LE + 16-reg 3D ISA + opt flag
  view.setUint32(12, instructions.length, true);
  view.setUint16(16, QVM_REG_COUNT, true);
  view.setUint16(18, 0, true); // entryPc
  view.setUint32(20, crc32, true);

  const hexTokens: string[] = [];
  for (let i = 0; i < Math.min(binary.length, 64); i++) {
    hexTokens.push(binary[i].toString(16).toUpperCase().padStart(2, '0'));
  }

  return {
    valid: errors.length === 0 && instructions.length > 0,
    binary,
    instructions,
    opHex: hexTokens.join(' '),
    crc32Hex: `0x${crc32.toString(16).toUpperCase().padStart(8, '0')}`,
    codeBytes,
    errors,
    optimizedRemovedCount,
  };
}

export function verifyQvmBinary(binary: Uint8Array): {
  valid: boolean;
  version: number;
  instructionCount: number;
  crc32Match: boolean;
} {
  if (binary.byteLength < QVM_HEADER_BYTES) {
    return { valid: false, version: 0, instructionCount: 0, crc32Match: false };
  }
  let magic = '';
  for (let i = 0; i < 8; i++) magic += String.fromCharCode(binary[i]);
  if (magic !== QVM_MAGIC) {
    return { valid: false, version: 0, instructionCount: 0, crc32Match: false };
  }

  const view = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
  const version = view.getUint16(8, true);
  const instructionCount = view.getUint32(12, true);
  if (instructionCount === 0 || instructionCount > MAX_QVM_INSTRUCTIONS) {
    return { valid: false, version, instructionCount, crc32Match: false };
  }
  const expectedCrc = view.getUint32(20, true);
  const expectedLength = QVM_HEADER_BYTES + instructionCount * QVM_INSN_BYTES;
  if (binary.byteLength < expectedLength) {
    return { valid: false, version, instructionCount, crc32Match: false };
  }

  const codeSlice = binary.subarray(QVM_HEADER_BYTES, expectedLength);
  const actualCrc = computeCrc32(codeSlice);
  const crc32Match = actualCrc === expectedCrc;

  return {
    valid: crc32Match && version === 13 && instructionCount > 0,
    version,
    instructionCount,
    crc32Match,
  };
}

export function disassembleQvmBinary(binary: Uint8Array): QvmInstruction[] {
  const check = verifyQvmBinary(binary);
  if (!check.valid) return [];
  const view = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
  const out: QvmInstruction[] = [];
  for (let i = 0; i < check.instructionCount; i++) {
    const base = QVM_HEADER_BYTES + i * QVM_INSN_BYTES;
    const op = binary[base] as QvmOpcode;
    out.push({
      pc: i,
      op,
      mnemonic: OPCODE_NAMES[op] ?? `OP_${op}`,
      dst: binary[base + 1],
      a: binary[base + 2],
      b: binary[base + 3],
      imm: view.getInt32(base + 4, true),
    });
  }
  return out;
}

/**
 * Decodes and verifies a QVM binary once into flat SoA TypedArrays for zero-alloc per-frame dispatch.
 */
export function compileQvmProgram(binary: Uint8Array): QvmCompiledProgram | null {
  const check = verifyQvmBinary(binary);
  if (!check.valid) return null;
  const view = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
  const n = check.instructionCount;
  const opcodes = new Uint8Array(n);
  const dstRegs = new Uint8Array(n);
  const aRegs = new Uint8Array(n);
  const bRegs = new Uint8Array(n);
  const imms = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const base = QVM_HEADER_BYTES + i * QVM_INSN_BYTES;
    opcodes[i] = binary[base];
    dstRegs[i] = binary[base + 1] & 0x0f;
    aRegs[i] = binary[base + 2] & 0x0f;
    bRegs[i] = binary[base + 3] & 0x0f;
    imms[i] = view.getInt32(base + 4, true);
  }
  const crc = view.getUint32(20, true);
  return {
    instructionCount: n,
    opcodes,
    dstRegs,
    aRegs,
    bRegs,
    imms,
    crc32Hex: `0x${crc.toString(16).toUpperCase().padStart(8, '0')}`,
  };
}

/**
 * Pre-allocated deterministic Virtual Machine running QVM13/v14 binary bytecode with zero heap allocations per cycle.
 */
export class QolbuBytecodeVm {
  public readonly registers = new Float64Array(QVM_REG_COUNT);
  private readonly signalRing = new Int32Array(32);
  private readonly callStack = new Int32Array(QVM_CALL_STACK_DEPTH);
  private sp = 0;
  private signalCount = 0;
  private pc = 0;
  private halted = false;
  private nanGuarded = false;
  private lastCycles = 0;

  public reset(): void {
    this.registers.fill(0);
    this.signalRing.fill(0);
    this.callStack.fill(0);
    this.sp = 0;
    this.signalCount = 0;
    this.pc = 0;
    this.halted = false;
    this.nanGuarded = false;
    this.lastCycles = 0;
  }

  public getLastCycles(): number {
    return this.lastCycles;
  }

  public getSignalCount(): number {
    return this.signalCount;
  }

  public getSignalAt(index: number): number {
    return index >= 0 && index < this.signalCount ? this.signalRing[index] : 0;
  }

  public wasNanGuarded(): boolean {
    return this.nanGuarded;
  }

  /**
   * Executes a pre-verified QvmCompiledProgram directly on current register state with ZERO allocations.
   * Intended for the real-time 30Hz/60Hz 3D render/physics loop.
   */
  public runCompiledZeroAlloc(program: QvmCompiledProgram, maxCycles = 256): number {
    this.signalCount = 0;
    this.sp = 0;
    this.pc = 0;
    this.halted = false;
    this.nanGuarded = false;

    const { instructionCount, opcodes, dstRegs, aRegs, bRegs, imms } = program;
    let cycles = 0;

    while (!this.halted && this.pc >= 0 && this.pc < instructionCount && cycles < maxCycles) {
      const op = opcodes[this.pc];
      const dst = dstRegs[this.pc];
      const a = aRegs[this.pc];
      const b = bRegs[this.pc];
      const imm = imms[this.pc];
      cycles += 1;
      this.executeStep(op, dst, a, b, imm);
    }

    this.lastCycles = cycles;
    return cycles;
  }

  private executeStep(op: number, dst: number, a: number, b: number, imm: number): void {
    const r = this.registers;
    switch (op) {
      case QvmOpcode.NOP:
        this.pc += 1;
        break;
      case QvmOpcode.LOADI:
        r[dst] = imm;
        this.pc += 1;
        break;
      case QvmOpcode.MOV:
        r[dst] = r[a];
        this.pc += 1;
        break;
      case QvmOpcode.ADD:
        r[dst] = r[a] + r[b];
        this.pc += 1;
        break;
      case QvmOpcode.SUB:
        r[dst] = r[a] - r[b];
        this.pc += 1;
        break;
      case QvmOpcode.MUL:
        r[dst] = r[a] * r[b];
        this.pc += 1;
        break;
      case QvmOpcode.DIV: {
        const va = r[a];
        const vb = r[b];
        if (!Number.isFinite(va) || !Number.isFinite(vb) || vb === 0) {
          r[dst] = 0;
          this.nanGuarded = true;
        } else {
          r[dst] = va / vb;
        }
        this.pc += 1;
        break;
      }
      case QvmOpcode.FX_MUL: {
        const va = r[a];
        const vb = r[b];
        if (!Number.isFinite(va) || !Number.isFinite(vb)) {
          r[dst] = 0;
          this.nanGuarded = true;
        } else {
          const scaled = Math.trunc((va * vb) / FIXED_ONE);
          if (scaled > 2147483647) {
            r[dst] = 2147483647;
            this.nanGuarded = true;
          } else if (scaled < -2147483648) {
            r[dst] = -2147483648;
            this.nanGuarded = true;
          } else {
            r[dst] = scaled;
          }
        }
        this.pc += 1;
        break;
      }
      case QvmOpcode.FX_DIV: {
        const va = r[a];
        const vb = r[b];
        if (!Number.isFinite(va) || !Number.isFinite(vb) || vb === 0) {
          r[dst] = 0;
          this.nanGuarded = true;
        } else {
          const scaled = Math.trunc((va * FIXED_ONE) / vb);
          if (scaled > 2147483647) {
            r[dst] = 2147483647;
            this.nanGuarded = true;
          } else if (scaled < -2147483648) {
            r[dst] = -2147483648;
            this.nanGuarded = true;
          } else {
            r[dst] = scaled;
          }
        }
        this.pc += 1;
        break;
      }
      case QvmOpcode.CLAMP_DT: {
        const v = r[a];
        if (!Number.isFinite(v)) {
          r[dst] = QOLBU_CONSTANTS.DT_MAX_SEC;
          this.nanGuarded = true;
        } else {
          r[dst] = Math.min(QOLBU_CONSTANTS.DT_MAX_SEC, Math.max(QOLBU_CONSTANTS.DT_MIN_SEC, v));
        }
        this.pc += 1;
        break;
      }
      case QvmOpcode.DIST_SQ:
        r[dst] = r[a] * r[a] + r[b] * r[b];
        this.pc += 1;
        break;
      case QvmOpcode.REBASE_500: {
        const val = r[a];
        const thr = QOLBU_CONSTANTS.ORIGIN_REBASE_M;
        r[dst] = Math.abs(val) > thr ? Math.trunc(val / thr) * thr : 0;
        this.pc += 1;
        break;
      }
      case QvmOpcode.CHECK_MOVE: {
        const dx = r[a];
        const dz = r[b];
        const ok =
          Number.isFinite(dx) &&
          Number.isFinite(dz) &&
          Math.hypot(dx, dz) <= QOLBU_CONSTANTS.MAX_SPEED_MPS;
        r[dst] = ok ? 1 : 0;
        this.pc += 1;
        break;
      }
      case QvmOpcode.CMP_GT:
        r[dst] = r[a] > r[b] ? 1 : 0;
        this.pc += 1;
        break;
      case QvmOpcode.CMP_LT:
        r[dst] = r[a] < r[b] ? 1 : 0;
        this.pc += 1;
        break;
      case QvmOpcode.CMP_EQ:
        r[dst] = r[a] === r[b] ? 1 : 0;
        this.pc += 1;
        break;
      case QvmOpcode.ABS:
        r[dst] = Math.abs(r[a]);
        this.pc += 1;
        break;
      case QvmOpcode.MIN:
        r[dst] = Math.min(r[a], r[b]);
        this.pc += 1;
        break;
      case QvmOpcode.MAX:
        r[dst] = Math.max(r[a], r[b]);
        this.pc += 1;
        break;
      case QvmOpcode.CLAMP01: {
        const v = r[a];
        if (!Number.isFinite(v)) {
          r[dst] = 0;
          this.nanGuarded = true;
        } else {
          r[dst] = v < 0 ? 0 : v > 1 ? 1 : v;
        }
        this.pc += 1;
        break;
      }
      case QvmOpcode.LERP: {
        const t = r[b];
        const ct = !Number.isFinite(t) ? 0 : t < 0 ? 0 : t > 1 ? 1 : t;
        r[dst] = r[dst] + (r[a] - r[dst]) * ct;
        this.pc += 1;
        break;
      }
      case QvmOpcode.SQRT: {
        const v = r[a];
        if (!Number.isFinite(v) || v < 0) {
          r[dst] = 0;
          this.nanGuarded = true;
        } else {
          r[dst] = Math.sqrt(v);
        }
        this.pc += 1;
        break;
      }
      case QvmOpcode.SIN_LUT:
        r[dst] = fastLutSin(r[a]);
        this.pc += 1;
        break;
      case QvmOpcode.COS_LUT:
        r[dst] = fastLutCos(r[a]);
        this.pc += 1;
        break;
      case QvmOpcode.DOT3: {
        const a0 = a & 0x0f;
        const a1 = (a + 1) & 0x0f;
        const a2 = (a + 2) & 0x0f;
        const b0 = b & 0x0f;
        const b1 = (b + 1) & 0x0f;
        const b2 = (b + 2) & 0x0f;
        r[dst] = r[a0] * r[b0] + r[a1] * r[b1] + r[a2] * r[b2];
        this.pc += 1;
        break;
      }
      case QvmOpcode.DIST3_SQ: {
        const dx = r[a & 0x0f] - r[b & 0x0f];
        const dy = r[(a + 1) & 0x0f] - r[(b + 1) & 0x0f];
        const dz = r[(a + 2) & 0x0f] - r[(b + 2) & 0x0f];
        r[dst] = dx * dx + dy * dy + dz * dz;
        this.pc += 1;
        break;
      }
      case QvmOpcode.AABB_HIT: {
        const cx = r[a & 0x0f];
        const cz = r[(a + 1) & 0x0f];
        const rad = Math.max(0, r[(a + 2) & 0x0f]);
        const bx = r[b & 0x0f];
        const bz = r[(b + 1) & 0x0f];
        const half = Math.max(0, r[(b + 2) & 0x0f]);
        const clampedX = Math.max(bx - half, Math.min(cx, bx + half));
        const clampedZ = Math.max(bz - half, Math.min(cz, bz + half));
        const dx = cx - clampedX;
        const dz = cz - clampedZ;
        r[dst] = dx * dx + dz * dz < rad * rad ? 1 : 0;
        this.pc += 1;
        break;
      }
      case QvmOpcode.LOD_SEL: {
        const dist = Math.max(0, r[a]);
        const tier = Math.max(0, Math.min(3, Math.round(r[b])));
        // Lower hardware tiers (T0/T1 Itel A70) step down LOD distances earlier to save vertex/fill rate
        const scale = tier === 0 ? 0.65 : tier === 1 ? 0.85 : tier === 2 ? 1.15 : 1.45;
        r[dst] = dist < 10 * scale ? 0 : dist < 20 * scale ? 1 : dist < 34 * scale ? 2 : 3;
        this.pc += 1;
        break;
      }
      case QvmOpcode.THERMAL_GUARD: {
        const frameMs = r[a];
        const budgetMs = Math.max(8, r[b]);
        if (!Number.isFinite(frameMs)) {
          r[dst] = 1;
          this.nanGuarded = true;
        } else if (frameMs >= budgetMs * 1.25) {
          r[dst] = 2; // PowerSave 20Hz / Ultra-Eco throttle
        } else if (frameMs > budgetMs) {
          r[dst] = 1; // Scale render DPR / drop secondary effects
        } else {
          r[dst] = 0; // Nominal
        }
        this.pc += 1;
        break;
      }
      case QvmOpcode.JMP:
        this.pc = imm;
        break;
      case QvmOpcode.JZ:
        this.pc = r[a] === 0 ? imm : this.pc + 1;
        break;
      case QvmOpcode.JNZ:
        this.pc = r[a] !== 0 ? imm : this.pc + 1;
        break;
      case QvmOpcode.CALL:
        if (this.sp >= QVM_CALL_STACK_DEPTH) {
          this.halted = true;
          this.nanGuarded = true;
        } else {
          this.callStack[this.sp++] = this.pc + 1;
          this.pc = imm;
        }
        break;
      case QvmOpcode.RET:
        if (this.sp <= 0) {
          this.halted = true;
        } else {
          this.pc = this.callStack[--this.sp];
        }
        break;
      case QvmOpcode.EMIT_FSM:
        if (this.signalCount < this.signalRing.length) {
          this.signalRing[this.signalCount++] = imm;
        }
        this.pc += 1;
        break;
      case QvmOpcode.HALT:
        this.halted = true;
        break;
      default:
        this.halted = true;
        this.nanGuarded = true;
        break;
    }
  }

  public run(binary: Uint8Array, maxCycles = 256): QvmExecutionTrace {
    this.reset();
    const verification = verifyQvmBinary(binary);
    if (!verification.valid) {
      return {
        halted: true,
        cycles: 0,
        pc: 0,
        registers: Array.from(this.registers),
        emittedSignals: [],
        nanGuarded: true,
      };
    }

    const view = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
    const insnCount = verification.instructionCount;
    let cycles = 0;

    while (!this.halted && this.pc >= 0 && this.pc < insnCount && cycles < maxCycles) {
      const base = QVM_HEADER_BYTES + this.pc * QVM_INSN_BYTES;
      const op = binary[base];
      const dst = binary[base + 1] & 0x0f;
      const a = binary[base + 2] & 0x0f;
      const b = binary[base + 3] & 0x0f;
      const imm = view.getInt32(base + 4, true);
      cycles += 1;
      this.executeStep(op, dst, a, b, imm);
    }

    this.lastCycles = cycles;
    const signals: number[] = [];
    for (let i = 0; i < this.signalCount; i++) signals.push(this.signalRing[i]);

    return {
      halted: this.halted,
      cycles,
      pc: this.pc,
      registers: Array.from(this.registers),
      emittedSignals: signals,
      nanGuarded: this.nanGuarded,
    };
  }
}
