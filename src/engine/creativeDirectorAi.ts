import type {
  CreativeAiDirectorDna,
  CreativeArtSpriteDna,
  CreativeAudiovisualDna,
  CreativeCharacterDna,
  CreativeCrestStyle,
  CreativeDashStyle,
  CreativeFloorPattern,
  CreativeGameDna,
  CreativeGameplayDna,
  CreativeGraphicDna,
  CreativeHudStyle,
  CreativeIoControlDna,
  CreativeLeadWaveform,
  CreativeMechanicsDna,
  CreativeMusicDna,
  CreativeNpcArchetypeDna,
  CreativeNpcBtPolicy,
  CreativeNpcSilhouette,
  CreativeObjectiveVariant,
  CreativePhysicsDna,
  CreativePillarSilhouette,
  CreativeSpecVariant,
  CreativeUiDna,
  CreativeVitalityShape,
  CreativeWeaponStyle,
  SpriteExpression,
  SpriteFaceShape,
  SpriteStyleKind,
  StyleBibleSpec,
} from './types';
import { computeEuclideanRhythm, generateMarkovMelodySequence } from './audioSynth';

export interface SynthesizeCreativeDnaOptions {
  prompt: string;
  genre: string;
  variationSeed: number;
  variant?: CreativeSpecVariant;
  styleBible?: StyleBibleSpec;
  cameraPreset?: string;
  sceneBiome?: string;
  baseSpeed?: number;
  deterministic?: boolean;
}

const ARCHIVE_MAX_SIZE = 12;
const creativeDnaArchive: CreativeGameDna[] = [];

export function resetCreativeDnaMemory(): void {
  creativeDnaArchive.length = 0;
}

export function getCreativeDnaArchiveCount(): number {
  return creativeDnaArchive.length;
}

function createMulberry32(seed: number): () => number {
  let state = (seed >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom<T>(arr: readonly T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length) % arr.length];
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function shiftHexHueLocal(hex: string, degDelta: number): string {
  const clean = hex.replace('#', '').padEnd(6, '0').slice(0, 6);
  const num = parseInt(clean, 16) || 0x334155;
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) * 0.5;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  const shiftedH = ((h + degDelta / 360) % 1 + 1) % 1;
  const hue2rgb = (p: number, q: number, tInput: number) => {
    let t = tInput;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let nr = l;
  let ng = l;
  let nb = l;
  if (s !== 0) {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    nr = hue2rgb(p, q, shiftedH + 1 / 3);
    ng = hue2rgb(p, q, shiftedH);
    nb = hue2rgb(p, q, shiftedH - 1 / 3);
  }
  const toByte = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * 255)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toByte(nr)}${toByte(ng)}${toByte(nb)}`;
}

// ── Curated Generative Grammar Pools (Tracery-inspired) ─────────────────────────
const HERO_PREFIXES = [
  'Kaelen', 'Surya', 'Raka', 'Kirana', 'Lyra', 'Arjuna', 'Zeph', 'Nadia', 'Bima', 'Tala', 'Orin', 'Vesper',
];
const HERO_ARCHETYPES = [
  'Chrono-Blade',
  'Tempest Runner',
  'Aegis Sentinel',
  'Nusantara Striker',
  'Prism Ronin',
  'Solar Warden',
  'Obsidian Monk',
  'Pulse Weaver',
];
const CREST_STYLES: readonly CreativeCrestStyle[] = [
  'blade_fin',
  'twin_horns',
  'halo_crown',
  'hood_crest',
];
const WEAPON_STYLES: readonly CreativeWeaponStyle[] = [
  'katana_arc',
  'twin_glaive',
  'pulse_halberd',
  'runic_gauntlet',
];
const PASSIVE_PERKS = [
  'Kinetic Reflex (+15% Parry Score)',
  'Windrunner Stride (+8% Dash Velocity)',
  'Ember Recovery (+10 HP on Clean Parry)',
  'Magnetic Resonance (+0.6m Shard Pull)',
  'Solar Capacitor (+20% Stamina Regen)',
  'Phantom Poise (-18% Hit Recovery)',
];
const HERO_ARMOR_BASES = [
  '#334155', '#1E3A5F', '#3F2E4D', '#28423B', '#4A2C2A', '#313E50', '#3C362A',
];
const HERO_TRIM_BASES = [
  '#F59E0B', '#38BDF8', '#34D399', '#FB7185', '#A78BFA', '#FBBF24', '#22D3EE',
];
const HERO_CAPE_BASES = [
  '#B91C1C', '#0369A1', '#047857', '#7C3AED', '#C2410C', '#BE123C', '#0F766E',
];

const NPC_TITLES: Record<'chaser' | 'flanker' | 'turret', readonly string[]> = {
  chaser: [
    'feral_rusher', 'obsidian_hound', 'ember_imp', 'garuda_skitter', 'neon_leech', 'shadow_crawler',
  ],
  flanker: [
    'prism_stalker', 'mirage_duelist', 'zephyr_blade', 'mist_prowler', 'arc_vanguard', 'eclipse_strider',
  ],
  turret: [
    'solar_monolith', 'rune_bastion', 'volt_sentinel', 'basalt_oracle', 'pyre_obelisk', 'chrono_turret',
  ],
};
const NPC_POLICIES: readonly CreativeNpcBtPolicy[] = [
  'rush_ambush',
  'spiral_feint',
  'kiting_orbit',
  'siege_volley',
  'phase_stalker',
];
const NPC_SILHOUETTES: readonly CreativeNpcSilhouette[] = [
  'spiked_octa',
  'twin_blade',
  'monolith_spire',
  'razor_wing',
];
const NPC_HULL_BASES = ['#475569', '#312E81', '#3F3F46', '#1E3A3A', '#4C1D24', '#2D3748'];
const NPC_GLOW_BASES = ['#EF4444', '#38BDF8', '#F97316', '#A855F7', '#10B981', '#FACC15'];

const GAMEPLAY_MUTATORS: ReadonlyArray<{
  id: string;
  label: string;
  summary: string;
  pickupRadiusBonus: number;
  parryHealHp: number;
  bonusScorePerPickup: number;
}> = [
  {
    id: 'magnet_aura',
    label: 'Magnet Aura',
    summary: 'Resonance Magnet Aura widens shard collection & adds +25 chain bonus.',
    pickupRadiusBonus: 0.75,
    parryHealHp: 0,
    bonusScorePerPickup: 25,
  },
  {
    id: 'vampiric_parry',
    label: 'Vampiric Parry',
    summary: 'Clean Dash Parries siphon +12 Vitality back to the Hero.',
    pickupRadiusBonus: 0.1,
    parryHealHp: 12,
    bonusScorePerPickup: 15,
  },
  {
    id: 'solar_overdrive',
    label: 'Solar Overdrive',
    summary: 'Chained shard surges and parries grant +80 bonus tactical score.',
    pickupRadiusBonus: 0.25,
    parryHealHp: 4,
    bonusScorePerPickup: 80,
  },
  {
    id: 'low_gravity_leap',
    label: 'Low-G Stride',
    summary: 'Reduced gravity arc extends airborne parkour hang-time.',
    pickupRadiusBonus: 0.2,
    parryHealHp: 5,
    bonusScorePerPickup: 35,
  },
  {
    id: 'twin_echo',
    label: 'Twin Echo',
    summary: 'Dual-pulse resonance rewards rapid shard chaining (+55 bonus).',
    pickupRadiusBonus: 0.45,
    parryHealHp: 6,
    bonusScorePerPickup: 55,
  },
  {
    id: 'resonance_shield',
    label: 'Resonance Shield',
    summary: 'Refracted dash parry restores stamina & +10 Vitality.',
    pickupRadiusBonus: 0.15,
    parryHealHp: 10,
    bonusScorePerPickup: 40,
  },
];

const OBJECTIVE_VARIANTS: readonly CreativeObjectiveVariant[] = [
  'shard_harvest',
  'relic_purge',
  'beacon_overcharge',
  'chrono_ascension',
];
const OBJECTIVE_NOUNS = [
  'Resonance Shards',
  'Chrono Relics',
  'Garuda Crystals',
  'Aether Beacons',
  'Obsidian Sigils',
  'Solar Cores',
];

const HUD_STYLES: readonly CreativeHudStyle[] = [
  'tactical_corners',
  'imperial_crest',
  'cyber_rail',
];
const VITALITY_SHAPES: readonly CreativeVitalityShape[] = [
  'pentagon',
  'diamond',
  'hexagon',
  'chevron',
];
const HUD_BADGES = [
  'VANGUARD RIG',
  'SANCTUM HUD',
  'PULSE TELEMETRY',
  'KINETIC SEAL',
  'ARCHIPELAGO OS',
  'IRON CITADEL',
];

const PILLAR_SILHOUETTES: readonly CreativePillarSilhouette[] = [
  'octagonal_obelisk',
  'stepped_monolith',
  'twisted_spire',
];
const FLOOR_PATTERNS: readonly CreativeFloorPattern[] = [
  'hex_tiles',
  'basalt_slabs',
  'circuit_grid',
  'sandstone_blocks',
];

const DASH_STYLES: readonly CreativeDashStyle[] = [
  'flash_blink',
  'aegis_parry',
  'kinetic_ram',
];
const CONTROL_PROFILES = [
  'Feather-Touch Agile',
  'Precision Parry Guard',
  'Turbo Apex Drift',
  'Tactical Snap Frame',
];

const LEAD_WAVEFORMS: readonly CreativeLeadWaveform[] = [
  'triangle',
  'sawtooth',
  'square',
  'sine',
];

const PHYSICS_ARCHETYPES: ReadonlyArray<{
  label: string;
  gravityScale: number;
  speedScale: number;
  jumpScale: number;
  dashMult: number;
  airControl: number;
  staminaRegen: number;
  knockback: number;
}> = [
  { label: 'Kinetic Balanced', gravityScale: 1.0, speedScale: 1.0, jumpScale: 1.0, dashMult: 2.15, airControl: 0.88, staminaRegen: 20, knockback: 3.4 },
  { label: 'Feather Acrobatic', gravityScale: 0.84, speedScale: 1.08, jumpScale: 1.12, dashMult: 2.35, airControl: 1.0, staminaRegen: 24, knockback: 2.9 },
  { label: 'Hyper Velocity', gravityScale: 1.05, speedScale: 1.18, jumpScale: 0.96, dashMult: 2.55, airControl: 0.82, staminaRegen: 26, knockback: 4.1 },
  { label: 'Bastion Heavy', gravityScale: 1.16, speedScale: 0.92, jumpScale: 0.92, dashMult: 1.95, airControl: 0.72, staminaRegen: 18, knockback: 5.2 },
  { label: 'Solar Glide', gravityScale: 0.9, speedScale: 1.05, jumpScale: 1.06, dashMult: 2.28, airControl: 0.95, staminaRegen: 22, knockback: 3.7 },
];

const VERB_PAIRS: ReadonlyArray<{
  primary: string;
  secondary: string;
  synergy: string;
  tags: string[];
}> = [
  {
    primary: 'Precision Dash Parry',
    secondary: 'Coyote Aerial Vault',
    synergy: 'Parry-Vault Chain (+40ms Hitstop)',
    tags: ['dash-parry-chain', 'coyote-aerial-vault', 'telegraph-counter'],
  },
  {
    primary: 'Momentum Drift Boost',
    secondary: 'Shockwave Stagger Burst',
    synergy: 'Apex Velocity Ram (Double Stagger)',
    tags: ['momentum-drift', 'shockwave-stagger', 'speed-chain'],
  },
  {
    primary: 'Tactical Kite Blink',
    secondary: 'Resonance Pulse Ward',
    synergy: 'Phase-Counter Nova (Stuns Flanking Units)',
    tags: ['kite-blink', 'pulse-ward', 'token-crowd-control'],
  },
  {
    primary: 'Grapple Ruin Vault',
    secondary: 'Aegis Shield Slam',
    synergy: 'Slam-Into-Seal Burst (Area Knockback)',
    tags: ['ruin-vault', 'aegis-slam', 'pillar-ricochet'],
  },
  {
    primary: 'Arcane Blade Lunge',
    secondary: 'Phantom Decoy Step',
    synergy: 'Mirage Counterstrike (Critical Telegraph)',
    tags: ['blade-lunge', 'phantom-step', 'mirage-critical'],
  },
];

const SPRITE_STYLES: readonly SpriteStyleKind[] = [
  'pixel_art',
  'anime_cel',
  'chibi',
  'semi_realistic',
];
const SPRITE_FACES: readonly SpriteFaceShape[] = [
  'oval',
  'round',
  'square',
  'heart',
  'diamond',
];
const SPRITE_EXPRESSIONS: readonly SpriteExpression[] = [
  'friendly_smile',
  'neutral',
  'happy',
  'angry',
  'surprised',
];
const SPRITE_HAIRS: readonly CreativeArtSpriteDna['hairStyle'][] = [
  'long_flowing',
  'ponytail',
  'bob',
  'spiky',
  'twin_tails',
];
const ART_HAIR_HEXES = ['#1F2433', '#EAB308', '#5C3A21', '#CBD5E1', '#B91C1C', '#1D4ED8', '#0F766E'];
const ART_EYE_HEXES = ['#2563EB', '#10B981', '#D97706', '#DC2626', '#7C3AED', '#06B6D4'];
const ART_OUTFIT_HEXES = ['#C82834', '#2563EB', '#15803D', '#7C3AED', '#D97706', '#0F766E', '#475569'];
const ART_SKIN_HEXES = ['#F2C6A5', '#D79E78', '#F8D9C6', '#8D583B', '#E5B08D'];

function buildTraceryOracleLines(
  heroName: string,
  heroArchetype: string,
  objectiveNoun: string,
  mutatorLabel: string,
  npcOneName: string,
  grooveLabel: string,
  shardCount: number,
  rand: () => number
): string[] {
  const openings = [
    `${heroName} (${heroArchetype}) awakens inside the circuit:`,
    `Telemetry Link Active — ${heroName} enters sector zero:`,
    `Ancient Beacon Transmission for ${heroName}:`,
    `Tactical Brief unlocked [${heroArchetype}]:`,
  ];
  const tacticalMid = [
    `Watch ${npcOneName.replace(/_/g, ' ')} — wait for the crimson telegraph flash before tapping Shift/E to trigger a Parry stun.`,
    `Thread between stone pillars to break line-of-sight while ${mutatorLabel} stays active.`,
    `Maintain stamina above 25% so your parry window remains ready when squad tokens shift.`,
  ];
  const closingLines = [
    `Pulse Harmony (${grooveLabel}) adapts dynamically from explore to combat whenever threats close in.`,
    `All ${shardCount} ${objectiveNoun} synchronize cleanly under Itel A70 <=35 Draw Call guard.`,
    `Unseal the Northern Sanctuary Gate once every ${objectiveNoun.slice(0, -1)} harmonic aligns.`,
  ];
  return [
    `${pickFrom(openings, rand)} Recover ${shardCount} ${objectiveNoun} using ${mutatorLabel}.`,
    pickFrom(tacticalMid, rand),
    pickFrom(closingLines, rand),
  ];
}

function buildSingleCandidateDna(
  opts: SynthesizeCreativeDnaOptions,
  salt: number
): CreativeGameDna {
  const mixedSeed = ((opts.variationSeed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0) || 0x13579bdf;
  const rand = createMulberry32(mixedSeed);
  const lower = opts.prompt.toLowerCase();
  const isRacing = /\bracing\b/i.test(lower) || lower.includes('balap') || /\bdrift\b/i.test(lower);
  const variant = opts.variant ?? 'balanced';

  const hueOffset = opts.deterministic ? 0 : Math.round((rand() - 0.5) * 90);

  // 1. Character DNA
  const heroName = `${pickFrom(HERO_PREFIXES, rand)}-${((mixedSeed & 0xff) % 90 + 10)}`;
  const archetypeTitle = pickFrom(HERO_ARCHETYPES, rand);
  const armorBase = opts.styleBible?.palette[1]?.hex || pickFrom(HERO_ARMOR_BASES, rand);
  const trimBase = opts.styleBible?.palette[2]?.hex || pickFrom(HERO_TRIM_BASES, rand);
  const character: CreativeCharacterDna = {
    heroName,
    archetypeTitle,
    heightScale: Number((0.92 + rand() * 0.22).toFixed(2)),
    shoulderScale: Number((0.88 + rand() * 0.28).toFixed(2)),
    crestStyle: pickFrom(CREST_STYLES, rand),
    weaponStyle: pickFrom(WEAPON_STYLES, rand),
    armorHex: shiftHexHueLocal(armorBase, hueOffset),
    trimHex: shiftHexHueLocal(trimBase, Math.round(hueOffset * 0.65)),
    capeHex: shiftHexHueLocal(pickFrom(HERO_CAPE_BASES, rand), hueOffset),
    coreHex: shiftHexHueLocal(trimBase, Math.round(hueOffset * 0.5) + 18),
    passivePerk: pickFrom(PASSIVE_PERKS, rand),
  };

  // 2. NPC Trio DNA (3 distinct roles: chaser, flanker, turret)
  const roles: Array<'chaser' | 'flanker' | 'turret'> = ['chaser', 'flanker', 'turret'];
  const npcs: CreativeNpcArchetypeDna[] = roles.map((role, idx) => {
    const basePolicyPool = NPC_POLICIES.filter((p) =>
      role === 'turret' ? p === 'siege_volley' || p === 'kiting_orbit' : p !== 'siege_volley'
    );
    const btPolicy = pickFrom(basePolicyPool, rand);
    const hullHex = shiftHexHueLocal(pickFrom(NPC_HULL_BASES, rand), hueOffset + idx * 28);
    const glowHex = shiftHexHueLocal(pickFrom(NPC_GLOW_BASES, rand), hueOffset + idx * 42);
    const speedMul =
      role === 'chaser'
        ? 0.96 + rand() * 0.34
        : role === 'flanker'
          ? 0.88 + rand() * 0.36
          : 0.72 + rand() * 0.38;
    const displayName = `${pickFrom(NPC_TITLES[role], rand)}_${idx + 1}`;
    return {
      id: `npc_${role}_${(mixedSeed >>> (idx * 4)) & 0xff}`,
      displayName,
      role,
      btPolicy,
      silhouette: pickFrom(NPC_SILHOUETTES, rand),
      hullHex,
      glowHex,
      scale: Number((0.86 + rand() * 0.32).toFixed(2)),
      speedMul: Number(speedMul.toFixed(2)),
      flankAngleDeg: Math.round((idx === 1 ? 1 : -1) * (28 + rand() * 58)),
      kiteRadius: Number((role === 'turret' ? 7.5 + rand() * 5.0 : 1.5 + rand() * 2.8).toFixed(1)),
      telegraphSec: Number((0.28 + rand() * 0.28).toFixed(2)),
      cooldownSec: Number((1.35 + rand() * 1.25).toFixed(2)),
      aggression: Number((0.45 + rand() * 0.5).toFixed(2)),
      burstCount: role === 'turret' ? 1 + Math.floor(rand() * 3) : 1,
    };
  });

  // 3. Gameplay DNA
  const chosenMut = pickFrom(GAMEPLAY_MUTATORS, rand);
  const shardMatch = lower.match(/\b([3-8])\s*(?:[a-z]+\s+){0,3}(?:shard|crystal|beacon|gem|orb|relic|coin|checkpoint)s?\b/i);
  const shardTarget = shardMatch
    ? Number(shardMatch[1])
    : isRacing
      ? 8
      : Math.min(8, Math.max(3, 4 + Math.floor(rand() * 4)));

  const gameplay: CreativeGameplayDna = {
    objectiveVariant: pickFrom(OBJECTIVE_VARIANTS, rand),
    objectiveNoun: pickFrom(OBJECTIVE_NOUNS, rand),
    activeMutatorId: chosenMut.id,
    activeMutatorLabel: chosenMut.label,
    mutatorEffectSummary: chosenMut.summary,
    pickupRadius: Number((1.55 + chosenMut.pickupRadiusBonus + rand() * 0.35).toFixed(2)),
    parryHealHp: chosenMut.parryHealHp,
    bonusScorePerPickup: chosenMut.bonusScorePerPickup,
  };

  // 4. Music DNA (Bjorklund Euclidean + 1st-Order Markov Melody)
  const pulses = 3 + Math.floor(rand() * 7); // 3..9
  const steps = rand() > 0.45 ? 16 : 12;
  const rotation = Math.floor(rand() * steps);
  const euclideanPattern = computeEuclideanRhythm(pulses, steps, rotation);
  const markovSeed = (mixedSeed ^ 0x51a7c3) >>> 0;
  const melodyMotif = generateMarkovMelodySequence(8, markovSeed, 16);
  const leadWaveform = pickFrom(LEAD_WAVEFORMS, rand);
  const grooveLabel = `E(${pulses},${steps}) r${rotation} · Markov-${leadWaveform}`;
  const music: CreativeMusicDna = {
    euclideanPulses: pulses,
    euclideanSteps: steps,
    euclideanRotation: rotation,
    euclideanPattern,
    markovSeed,
    melodyMotif,
    leadWaveform,
    bassWaveform: rand() > 0.5 ? 'sine' : 'triangle',
    harmonicIntervalRatio: pickFrom([1.25, 1.333, 1.5, 2.0], rand),
    swingPct: Math.round(rand() * 14),
    grooveLabel,
  };

  // 5. UI / HUD DNA (Tracery Oracle Lines + Polygon Vitality Sockets + HUD Style)
  const ui: CreativeUiDna = {
    hudStyle: pickFrom(HUD_STYLES, rand),
    vitalityShape: pickFrom(VITALITY_SHAPES, rand),
    badgeTitle: pickFrom(HUD_BADGES, rand),
    oracleLines: buildTraceryOracleLines(
      character.heroName,
      character.archetypeTitle,
      gameplay.objectiveNoun,
      gameplay.activeMutatorLabel,
      npcs[0].displayName,
      music.grooveLabel,
      shardTarget,
      rand
    ),
  };

  // 6. AI Director DNA
  const attackTokenCap: 1 | 2 | 3 = rand() > 0.6 ? 3 : rand() > 0.25 ? 2 : 1;
  const wavePacingMode = pickFrom(
    ['escalating_ambush', 'tactical_cadence', 'relentless_pressure'] as const,
    rand
  );
  const ai: CreativeAiDirectorDna = {
    attackTokenCap,
    wavePacingMode,
    aggressionScale: Number((0.78 + rand() * 0.44).toFixed(2)),
    feintProbability: Number((0.12 + rand() * 0.36).toFixed(2)),
    coordinationSummary: `${wavePacingMode.replace(/_/g, ' ')} · max ${attackTokenCap} active attacker tokens`,
  };

  // 7. IO & Controls DNA
  const io: CreativeIoControlDna = {
    profileName: pickFrom(CONTROL_PROFILES, rand),
    coyoteMs: Math.round(110 + rand() * 75),
    inputBufferMs: Math.round(95 + rand() * 65),
    dashStyle: pickFrom(DASH_STYLES, rand),
    dashCooldownSec: Number((0.52 + rand() * 0.34).toFixed(2)),
    cameraRigLabel: `${(opts.cameraPreset || 'third_person').replace(/_/g, ' ')} rig`,
  };

  // 8. Graphic & Lighting DNA
  const graphic: CreativeGraphicDna = {
    biomeLabel: `${(opts.sceneBiome || 'sanctuary_obsidian').replace(/_/g, ' ')} · ${pickFrom(
      ['Amber Twilight', 'Cobalt Dusk', 'Aurora Rim', 'Crimson Haze', 'Jade Mist', 'Obsidian Noon'],
      rand
    )}`,
    sunElevationDeg: Number((18 + rand() * 44).toFixed(1)),
    sunAzimuthDeg: Number((15 + rand() * 320).toFixed(1)),
    lumenGiIntensity: Number((0.75 + rand() * 0.65).toFixed(2)),
    pillarSilhouette: pickFrom(PILLAR_SILHOUETTES, rand),
    floorPattern: pickFrom(FLOOR_PATTERNS, rand),
  };

  // 9. Art & Pixel Sprite DNA
  const art: CreativeArtSpriteDna = {
    styleVariant: pickFrom(SPRITE_STYLES, rand),
    faceShape: pickFrom(SPRITE_FACES, rand),
    expression: pickFrom(SPRITE_EXPRESSIONS, rand),
    hairStyle: pickFrom(SPRITE_HAIRS, rand),
    hairColorHex: shiftHexHueLocal(pickFrom(ART_HAIR_HEXES, rand), Math.round(hueOffset * 0.45)),
    eyeColorHex: shiftHexHueLocal(pickFrom(ART_EYE_HEXES, rand), hueOffset),
    outfitColorHex: shiftHexHueLocal(pickFrom(ART_OUTFIT_HEXES, rand), hueOffset),
    skinToneHex: pickFrom(ART_SKIN_HEXES, rand),
    ditherEnabled: rand() > 0.35,
    paletteMoodName: pickFrom(['Sunlit Warm', 'Cool Cyber', 'Earthy Nusantara', 'Crimson Dusk', 'Glacial Contrast'], rand),
  };

  // 10. Audiovisual DNA
  const audiovisual: CreativeAudiovisualDna = {
    hitstopMs: Math.round(28 + rand() * 34),
    cameraTraumaScale: Number((0.68 + rand() * 0.56).toFixed(2)),
    particleBurstCount: Math.round(8 + rand() * 12),
    waterCausticsStrength: Number((0.35 + rand() * 0.65).toFixed(2)),
    chaosClothWind: Number((0.3 + rand() * 0.85).toFixed(2)),
    sfxPitchShift: Number((0.88 + rand() * 0.28).toFixed(2)),
    hdrBloomStrength: Number((0.18 + rand() * 0.34).toFixed(2)),
  };

  // 11. Physics DNA
  const physPreset = pickFrom(PHYSICS_ARCHETYPES, rand);
  const lowGravityActive =
    /low[- ]?gravity|moon|gravitasi rendah|float/i.test(lower) ||
    gameplay.activeMutatorId === 'low_gravity_leap';
  const baseSpeed = opts.baseSpeed ?? (isRacing ? 10.6 : 7.4);
  const variantBoost = variant === 'wild' ? 1.12 : variant === 'safe' ? 0.91 : 1.0;
  const rawMoveSpeed = baseSpeed * physPreset.speedScale * variantBoost;
  const rawGravity =
    (lowGravityActive ? 13.8 : 21.0) * physPreset.gravityScale * (0.94 + rand() * 0.12);
  const rawJump = (lowGravityActive ? 9.8 : 8.5) * physPreset.jumpScale * (0.94 + rand() * 0.12);

  const physics: CreativePhysicsDna = {
    physicsArchetypeLabel: physPreset.label,
    gravity: Number(clamp(rawGravity, 10.5, 34).toFixed(1)),
    moveSpeed: Number(
      clamp(isRacing ? Math.max(10.1, rawMoveSpeed) : rawMoveSpeed, 4.5, 13.8).toFixed(1)
    ),
    jumpForce: Number(clamp(rawJump, 5.5, 13.6).toFixed(1)),
    dashMultiplier: Number(clamp(physPreset.dashMult + (rand() - 0.5) * 0.25, 1.75, 2.85).toFixed(2)),
    airControlFactor: physPreset.airControl,
    staminaRegenPerSec: Math.round(physPreset.staminaRegen + (rand() - 0.5) * 4),
    knockbackForce: physPreset.knockback,
  };

  // 12. Mechanics DNA
  const chosenVerb = pickFrom(VERB_PAIRS, rand);
  const mechanicsTags = Array.from(
    new Set([
      ...chosenVerb.tags,
      gameplay.activeMutatorId.replace(/_/g, '-'),
      npcs[0].btPolicy.replace(/_/g, '-'),
    ])
  ).slice(0, 5);

  const mechanics: CreativeMechanicsDna = {
    primaryVerb: chosenVerb.primary,
    secondaryVerb: chosenVerb.secondary,
    synergyComboLabel: chosenVerb.synergy,
    mechanicsTags,
  };

  return {
    dnaId: `DNA-${mixedSeed.toString(16).toUpperCase().padStart(8, '0')}`,
    creativeSeed: mixedSeed,
    noveltyDistanceScore: 100,
    promptThemeInspiration: opts.prompt.trim().slice(0, 140) || opts.genre,
    character,
    npcs,
    gameplay,
    ui,
    ai,
    io,
    graphic,
    art,
    music,
    audiovisual,
    physics,
    mechanics,
  };
}

/**
 * Computes how distinct two CreativeGameDna instances are across all 12 axes (0..100).
 */
export function computeCreativeDnaNoveltyDistance(a: CreativeGameDna, b: CreativeGameDna): number {
  let distinctCount = 0;
  const totalChecks = 12;

  if (a.character.heroName !== b.character.heroName || a.character.armorHex !== b.character.armorHex) distinctCount++;
  if (a.npcs[0].btPolicy !== b.npcs[0].btPolicy || a.npcs[0].hullHex !== b.npcs[0].hullHex) distinctCount++;
  if (a.gameplay.activeMutatorId !== b.gameplay.activeMutatorId || a.gameplay.objectiveNoun !== b.gameplay.objectiveNoun) distinctCount++;
  if (a.ui.vitalityShape !== b.ui.vitalityShape || a.ui.hudStyle !== b.ui.hudStyle) distinctCount++;
  if (a.ai.attackTokenCap !== b.ai.attackTokenCap || a.ai.wavePacingMode !== b.ai.wavePacingMode) distinctCount++;
  if (a.io.dashStyle !== b.io.dashStyle || a.io.coyoteMs !== b.io.coyoteMs) distinctCount++;
  if (a.graphic.pillarSilhouette !== b.graphic.pillarSilhouette || a.graphic.floorPattern !== b.graphic.floorPattern) distinctCount++;
  if (a.art.hairStyle !== b.art.hairStyle || a.art.outfitColorHex !== b.art.outfitColorHex || a.art.expression !== b.art.expression) distinctCount++;
  if (a.music.euclideanPulses !== b.music.euclideanPulses || a.music.leadWaveform !== b.music.leadWaveform) distinctCount++;
  if (a.audiovisual.hitstopMs !== b.audiovisual.hitstopMs || a.audiovisual.sfxPitchShift !== b.audiovisual.sfxPitchShift) distinctCount++;
  if (a.physics.physicsArchetypeLabel !== b.physics.physicsArchetypeLabel || a.physics.gravity !== b.physics.gravity) distinctCount++;
  if (a.mechanics.primaryVerb !== b.mechanics.primaryVerb || a.mechanics.synergyComboLabel !== b.mechanics.synergyComboLabel) distinctCount++;

  return Math.round((distinctCount / totalChecks) * 100);
}

/**
 * Synthesizes a completely unique 12-axis CreativeGameDna using the user prompt strictly as
 * creative inspiration while actively maximizing novelty against recent generated builds.
 */
export function synthesizeCreativeGameDna(opts: SynthesizeCreativeDnaOptions): CreativeGameDna {
  if (opts.deterministic) {
    return buildSingleCandidateDna(opts, 0);
  }

  let bestCandidate = buildSingleCandidateDna(opts, 0);
  let bestScore = -1;

  if (creativeDnaArchive.length === 0) {
    bestCandidate.noveltyDistanceScore = 100;
    creativeDnaArchive.unshift(bestCandidate);
    return bestCandidate;
  }

  // Evaluate up to 6 diverse candidates against the most recent archive entry & archive average
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = attempt === 0 ? bestCandidate : buildSingleCandidateDna(opts, attempt * 17 + 3);
    const latest = creativeDnaArchive[0];
    const latestDist = computeCreativeDnaNoveltyDistance(candidate, latest);
    const avgDist =
      creativeDnaArchive.reduce((sum, prev) => sum + computeCreativeDnaNoveltyDistance(candidate, prev), 0) /
      creativeDnaArchive.length;

    const nonSamePenalty =
      (candidate.gameplay.activeMutatorId === latest.gameplay.activeMutatorId ? -18 : 0) +
      (candidate.mechanics.primaryVerb === latest.mechanics.primaryVerb ? -14 : 0) +
      (candidate.art.styleVariant === latest.art.styleVariant ? -8 : 0) +
      (candidate.ui.vitalityShape === latest.ui.vitalityShape ? -8 : 0) +
      (candidate.music.leadWaveform === latest.music.leadWaveform ? -8 : 0);

    const score = latestDist * 0.65 + avgDist * 0.35 + nonSamePenalty;
    if (score > bestScore) {
      bestScore = score;
      bestCandidate = candidate;
      bestCandidate.noveltyDistanceScore = Math.max(15, Math.min(100, Math.round(latestDist)));
    }
    if (latestDist >= 92) break;
  }

  creativeDnaArchive.unshift(bestCandidate);
  if (creativeDnaArchive.length > ARCHIVE_MAX_SIZE) {
    creativeDnaArchive.pop();
  }
  return bestCandidate;
}
