import {
  AttributeKey,
  AttributeSet,
  AttributeValues,
  DecayStateEvaluation,
  ExerciseModality,
  FighterAppearance,
  FighterProfile,
  LineageDefinition,
  LineageId,
  LoggedExercise,
  PhysiqueTierInfo,
  TransformationForm,
  UnitDistance,
  UnitWeight,
  WorkoutPRHighlight,
  WorkoutRewardCalculation,
  WorkoutSession,
} from '../types/game';
import {
  CAPSULE_SHOP_COSMETIC_POOL,
  COSMETIC_ARMOR_POOL,
  COSMETIC_CATALOG,
  getHairStylesForLineage,
  LINEAGE_SWITCH_FEE_ZENI,
  MERCHANT_COSMETIC_POOL,
  toScarShopId,
} from '../data/cosmeticsCatalog';
import {
  getLineageStarterTechnique,
  getMilestoneTechniquesForAttributes,
  LINEAGE_STARTER_TECH_ID,
} from '../data/techniquesCatalog';
import {
  generateEncounterSlot,
  generateWeeklyCapsuleShop,
} from './encounterEngine';

export const ATTRIBUTE_KEYS: AttributeKey[] = ['str', 'spd', 'end', 'ki'];

export const BASE_REST_BUFFER_HOURS = 72;
export const DECAY_TICK_HOURS = 24;
export const VERIDIAN_DECAY_TICK_HOURS = 48;
export const MAX_FREEZE_STACKS = 3; // +72h max active freeze
export const FREEZE_HOURS_PER_BEAN = 24;
export const BASE_WORKOUT_BP = 100;
export const STREAK_BP_MULTIPLIER = 1.25;
export const STREAK_XP_MULTIPLIER = 1.25;
export const ZENKAI_XP_MULTIPLIER = 2.0;
export const PR_XP_BONUS_BASE = 15;
export const PR_XP_BONUS_PRIMAL = 30;
export const QUALIFYING_FLOOR_XP = 100;
export const DAILY_CARDIO_XP_CAP = 120;
export const DAILY_MOBILITY_XP_CAP = 100;

export const LINEAGES: Record<LineageId, LineageDefinition> = {
  primal: {
    id: 'primal',
    name: 'Primal Warrior',
    shortName: 'Primal',
    homageLabel: 'STR + / KI -',
    tagline: 'Broad-shouldered battle-born fighter turning Personal Records into explosive growth.',
    silhouetteNote: 'Descended from fierce battle-born clans who live for raw physical dominance. They forge terrifying brute strength with every milestone, though channeling delicate Ki reserves has never been their way.',
    buffAttr: 'str',
    nerfAttr: 'ki',
    perkName: 'Limitless Drive',
    perkDescription: 'Battle-born instincts surge when you push past your peak, doubling your XP bonus on every Personal Record (PR).',
    starterTechniqueId: LINEAGE_STARTER_TECH_ID.primal,
    defaultSkin: '#e0a97f',
    skinOptions: [
      { name: 'Fair Ivory', hex: '#f7decb' },
      { name: 'Warm Peach', hex: '#f2c4a2' },
      { name: 'Golden Tan', hex: '#e0a97f' },
      { name: 'Olive Bronze', hex: '#b88454' },
      { name: 'Deep Mahogany', hex: '#7a4928' },
      { name: 'Obsidian Black', hex: '#3d281e' },
    ],
    eyeOptions: [
      { name: 'Dark Brown', hex: '#3b2314' },
      { name: 'Chestnut', hex: '#6b4226' },
      { name: 'Hazel', hex: '#856d47' },
      { name: 'Amber', hex: '#b47b2b' },
      { name: 'Steel Blue', hex: '#2563eb' },
      { name: 'Emerald Green', hex: '#15803d' },
    ],
    hairStyleIds: [
      'hair_primal_spikes',
      'hair_primal_bald',
      'hair_primal_mane',
      'hair_primal_dreads',
    ],
    starterOutfit: {
      topId: 'top_primal_gi',
      bottomId: 'bot_primal_pants',
      bootsId: 'boot_primal_sandals',
    },
    defaultHairColor: '#111827',
    defaultEyeColor: '#3b2314',
    defaultAura: '#f59e0b',
    defaultAuraPresetId: 'aura_amber',
    baseGraceHours: BASE_REST_BUFFER_HOURS,
    namedForms: [
      { level: 50, name: 'Golden Ascended', shortTag: 'ASC I', auraColor: '#facc15', hairColor: '#fde047', eyeColor: '#10b981', powerMult: 1.5, lightning: false },
      { level: 75, name: 'Voltage Ascended', shortTag: 'ASC II', auraColor: '#fbbf24', hairColor: '#fef08a', eyeColor: '#22d3ee', powerMult: 1.9, lightning: true },
      { level: 100, name: 'Crimson Apex', shortTag: 'CRMSN', auraColor: '#ef4444', hairColor: '#dc2626', eyeColor: '#fef08a', powerMult: 2.4, lightning: true },
      { level: 150, name: 'Primal Sovereign', shortTag: 'PRML', auraColor: '#38bdf8', hairColor: '#e2e8f0', eyeColor: '#bae6fd', powerMult: 3.1, lightning: true },
    ],
  },
  cyber: {
    id: 'cyber',
    name: 'Cyber-Construct',
    shortName: 'Cyber',
    homageLabel: 'SPD + / END -',
    tagline: 'Angular high-velocity construct built to strike first and scan elite loot drops.',
    silhouetteNote: 'Engineered in orbital labs for blinding strike velocity and tactical precision. Built to outpace any foe before they can react, their streamlined chassis trades raw durability for relentless speed.',
    buffAttr: 'spd',
    nerfAttr: 'end',
    perkName: 'Cache Scanner',
    perkDescription: 'Optical sensors pinpoint high-value gear in the wreckage, increasing higher-rarity loot drops from Caches and enemies.',
    starterTechniqueId: LINEAGE_STARTER_TECH_ID.cyber,
    defaultSkin: '#aabccd',
    skinOptions: [
      { name: 'Pale Steel', hex: '#c7d7e8' },
      { name: 'Frosted Blue-Grey', hex: '#aabccd' },
      { name: 'Silvered Slate', hex: '#8d9eb2' },
      { name: 'Titanium Blue', hex: '#6f8297' },
      { name: 'Gunmetal Blue', hex: '#52657c' },
      { name: 'Deep Slate Blue', hex: '#354961' },
    ],
    eyeOptions: [
      { name: 'Electric Cyan', hex: '#0891b2' },
      { name: 'Neon Lime', hex: '#4d7c0f' },
      { name: 'Violet-Blue', hex: '#6366f1' },
      { name: 'Laser Magenta', hex: '#ec4899' },
      { name: 'Plasma Amber', hex: '#c2410c' },
      { name: 'Laser Red', hex: '#ef4444' },
    ],
    hairStyleIds: [
      'hair_cyber_undercut',
      'hair_cyber_cables',
      'hair_cyber_mohawk',
      'hair_cyber_topknot',
    ],
    starterOutfit: {
      topId: 'top_cyber_weave',
      bottomId: 'bot_cyber_pants',
      bootsId: 'boot_cyber_runners',
    },
    defaultHairColor: '#00f0ff',
    defaultEyeColor: '#0891b2',
    defaultAura: '#38bdf8',
    defaultAuraPresetId: 'aura_cyan',
    baseGraceHours: BASE_REST_BUFFER_HOURS,
    namedForms: [
      { level: 50, name: 'Overclock Mode', shortTag: 'OVCLK', auraColor: '#06b6d4', hairColor: '#67e8f9', eyeColor: '#22d3ee', powerMult: 1.5, lightning: true },
      { level: 75, name: 'Super Barrier Core', shortTag: 'BARR', auraColor: '#38bdf8', hairColor: '#bae6fd', eyeColor: '#38bdf8', powerMult: 1.9, lightning: true },
      { level: 100, name: 'Plasma Drive', shortTag: 'PLSM', auraColor: '#f59e0b', hairColor: '#fcd34d', eyeColor: '#f97316', powerMult: 2.4, lightning: true },
      { level: 150, name: 'Omega Reactor', shortTag: 'OMEGA', auraColor: '#ef4444', hairColor: '#f8fafc', eyeColor: '#ef4444', powerMult: 3.12, lightning: true },
    ],
  },
  veridian: {
    id: 'veridian',
    name: 'Veridian Mystic',
    shortName: 'Veridian',
    homageLabel: 'KI + / STR -',
    tagline: 'Calm sage warrior mastering Ki efficiency while shrugging off missed-session decay.',
    silhouetteNote: 'Disciplined monastic guardians from verdant high-gravity sanctuaries. Years of deep meditation grant them unmatched Ki mastery and mental fortitude, though they rely on spirit over heavy muscle.',
    buffAttr: 'ki',
    nerfAttr: 'str',
    perkName: 'Ascetic Resilience',
    perkDescription: 'Inner stillness preserves your hard-won discipline — Rust decay is cut in half when you miss workouts.',
    starterTechniqueId: LINEAGE_STARTER_TECH_ID.veridian,
    defaultSkin: '#52b788',
    skinOptions: [
      { name: 'Pale Mint', hex: '#b7e4c7' },
      { name: 'Jade Cream', hex: '#95d5b2' },
      { name: 'Moss Green', hex: '#74c69d' },
      { name: 'Fern Olive', hex: '#52b788' },
      { name: 'Canopy Emerald', hex: '#2d6a4f' },
      { name: 'Deep Jungle Teal', hex: '#1b6e65' },
    ],
    eyeOptions: [
      { name: 'Emerald', hex: '#059669' },
      { name: 'Chartreuse', hex: '#4d7c0f' },
      { name: 'Verdant Olive', hex: '#3f6212' },
      { name: 'Burnished Gold', hex: '#a16207' },
      { name: 'Deep Jade', hex: '#047857' },
      { name: 'Lotus Violet', hex: '#a855f7' },
    ],
    hairStyleIds: [
      'hair_veridian_sage',
      'hair_veridian_lotus',
      'hair_veridian_whiskers',
      'hair_veridian_spire',
    ],
    starterOutfit: {
      topId: 'top_veridian_tunic',
      bottomId: 'bot_veridian_pants',
      bootsId: 'boot_veridian_slippers',
    },
    defaultHairColor: '#065f46',
    defaultEyeColor: '#059669',
    defaultAura: '#34d399',
    defaultAuraPresetId: 'aura_emerald',
    baseGraceHours: BASE_REST_BUFFER_HOURS,
    namedForms: [
      { level: 50, name: 'Awakened Sage', shortTag: 'SAGE', auraColor: '#34d399', hairColor: '#86efac', eyeColor: '#fef08a', powerMult: 1.48, lightning: false },
      { level: 75, name: 'Amber Colossus', shortTag: 'AMBER', auraColor: '#f59e0b', hairColor: '#f59e0b', eyeColor: '#ef4444', powerMult: 1.9, lightning: true },
      { level: 100, name: 'Jade Catalyst', shortTag: 'JADE', auraColor: '#10b981', hairColor: '#6ee7b7', eyeColor: '#f8fafc', powerMult: 2.38, lightning: true },
      { level: 150, name: 'Dragon Sovereign', shortTag: 'DRGN', auraColor: '#f97316', hairColor: '#fbbf24', eyeColor: '#facc15', powerMult: 3.1, lightning: true },
    ],
  },
  frost: {
    id: 'frost',
    name: 'Frost Sovereign',
    shortName: 'Frost',
    homageLabel: 'END + / SPD -',
    tagline: 'Immovable armored titan thriving in attrition fights and bargaining sharp shop discounts.',
    silhouetteNote: 'Born of an ancient glacial empire where only the unbreakable rule. Their dense crystalline armor shrugs off punishing blows through sheer endurance, sacrificing quickness for immovable might.',
    buffAttr: 'end',
    nerfAttr: 'spd',
    perkName: 'Cold Pragmatism',
    perkDescription: 'Imperial authority commands favorable tribute — grants a 15% Zeni discount on everything at the Capsule Shop and Wandering Merchants.',
    starterTechniqueId: LINEAGE_STARTER_TECH_ID.frost,
    defaultSkin: '#bae6fd',
    skinOptions: [
      { name: 'Snow Porcelain', hex: '#f1f5f9' },
      { name: 'Glacial Mist', hex: '#e2e8f0' },
      { name: 'Frost Periwinkle', hex: '#c7d2fe' },
      { name: 'Slate Ice', hex: '#94a3b8' },
      { name: 'Cobalt Rime', hex: '#60a5fa' },
      { name: 'Deep Abyssal Blue', hex: '#3b82f6' },
    ],
    eyeOptions: [
      { name: 'Ice Blue', hex: '#0284c7' },
      { name: 'Slate Silver', hex: '#64748b' },
      { name: 'Glacier Teal', hex: '#0f766e' },
      { name: 'Deep Indigo', hex: '#4f46e5' },
      { name: 'Frostbite Cyan', hex: '#0e7490' },
      { name: 'Crystal Violet', hex: '#9333ea' },
    ],
    hairStyleIds: [
      'hair_frost_spires',
      'hair_frost_ram',
      'hair_frost_antlers',
      'hair_frost_tusks',
    ],
    starterOutfit: {
      topId: 'top_frost_lamellar',
      bottomId: 'bot_frost_pants',
      bootsId: 'boot_frost_greaves',
    },
    defaultHairColor: '#cbd5e1',
    defaultEyeColor: '#0284c7',
    defaultAura: '#67e8f9',
    defaultAuraPresetId: 'aura_frost',
    baseGraceHours: BASE_REST_BUFFER_HOURS,
    namedForms: [
      { level: 50, name: 'Hyper Form', shortTag: 'HYPR', auraColor: '#38bdf8', hairColor: '#e2e8f0', eyeColor: '#ef4444', powerMult: 1.5, lightning: false },
      { level: 75, name: 'Gilded Tyrant', shortTag: 'GOLD', auraColor: '#facc15', hairColor: '#eab308', eyeColor: '#dc2626', powerMult: 1.92, lightning: true },
      { level: 100, name: 'Crimson Monarch', shortTag: 'MNCH', auraColor: '#fb7185', hairColor: '#f43f5e', eyeColor: '#fef08a', powerMult: 2.42, lightning: true },
      { level: 150, name: 'Obsidian Sovereign', shortTag: 'OBSD', auraColor: '#f8fafc', hairColor: '#1e293b', eyeColor: '#fbbf24', powerMult: 3.15, lightning: true },
    ],
  },
};

export const LINEAGE_LIST: LineageDefinition[] = [
  LINEAGES.primal,
  LINEAGES.cyber,
  LINEAGES.veridian,
  LINEAGES.frost,
];

export const DEFAULT_STARTER_AURAS: string[] = [
  'aura_amber',
  'aura_cyan',
  'aura_emerald',
  'aura_frost',
];

export function getStarterCosmeticsForLineage(lineage: LineageId): string[] {
  const def = LINEAGES[lineage];
  return [
    ...def.hairStyleIds,
    def.starterOutfit.topId,
    def.starterOutfit.bottomId,
    def.starterOutfit.bootsId,
    'acc_none',
    def.defaultAuraPresetId,
  ];
}

export const STARTER_APPEARANCE: Record<LineageId, FighterAppearance> = {
  primal: {
    bodyFrame: 'masc',
    skinColor: LINEAGES.primal.defaultSkin,
    hairStyle: LINEAGES.primal.hairStyleIds[0],
    hairColor: LINEAGES.primal.defaultHairColor,
    eyeStyle: 'fierce',
    eyeColor: LINEAGES.primal.defaultEyeColor,
    scarStyle: 'none',
    tailEnabled: true,
    ...LINEAGES.primal.starterOutfit,
    accessoryId: 'acc_none',
    auraColor: LINEAGES.primal.defaultAura,
    auraPresetId: LINEAGES.primal.defaultAuraPresetId,
    scouterColor: '#10b981',
  },
  cyber: {
    bodyFrame: 'masc',
    skinColor: LINEAGES.cyber.defaultSkin,
    hairStyle: LINEAGES.cyber.hairStyleIds[0],
    hairColor: LINEAGES.cyber.defaultHairColor,
    eyeStyle: 'cyber_visor',
    eyeColor: LINEAGES.cyber.defaultEyeColor,
    scarStyle: 'none',
    tailEnabled: false,
    ...LINEAGES.cyber.starterOutfit,
    accessoryId: 'acc_none',
    auraColor: LINEAGES.cyber.defaultAura,
    auraPresetId: LINEAGES.cyber.defaultAuraPresetId,
    scouterColor: '#06b6d4',
  },
  veridian: {
    bodyFrame: 'masc',
    skinColor: LINEAGES.veridian.defaultSkin,
    hairStyle: LINEAGES.veridian.hairStyleIds[0],
    hairColor: LINEAGES.veridian.defaultHairColor,
    eyeStyle: 'stoic',
    eyeColor: LINEAGES.veridian.defaultEyeColor,
    scarStyle: 'none',
    tailEnabled: false,
    ...LINEAGES.veridian.starterOutfit,
    accessoryId: 'acc_none',
    auraColor: LINEAGES.veridian.defaultAura,
    auraPresetId: LINEAGES.veridian.defaultAuraPresetId,
    scouterColor: '#10b981',
  },
  frost: {
    bodyFrame: 'masc',
    skinColor: LINEAGES.frost.defaultSkin,
    hairStyle: LINEAGES.frost.hairStyleIds[0],
    hairColor: LINEAGES.frost.defaultHairColor,
    eyeStyle: 'sharp',
    eyeColor: LINEAGES.frost.defaultEyeColor,
    scarStyle: 'none',
    tailEnabled: false,
    ...LINEAGES.frost.starterOutfit,
    accessoryId: 'acc_none',
    auraColor: LINEAGES.frost.defaultAura,
    auraPresetId: LINEAGES.frost.defaultAuraPresetId,
    scouterColor: '#ef4444',
  },
};

export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(100 * Math.pow(safeLevel, 0.54));
}

export function xpRequiredForAttributeLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(25 * Math.pow(safeLevel, 0.54));
}

export function getAttributeLevels(attrs: AttributeSet): AttributeValues {
  return {
    str: Math.max(1, Math.floor(attrs.str.level)),
    spd: Math.max(1, Math.floor(attrs.spd.level)),
    end: Math.max(1, Math.floor(attrs.end.level)),
    ki: Math.max(1, Math.floor(attrs.ki.level)),
  };
}

export function getPhysiqueTier(level: number): PhysiqueTierInfo {
  const lv = Math.max(1, Math.floor(level));
  if (lv >= 50) {
    return { tier: 5, label: 'Apex Titan', minLevel: 50, maxLevel: null, description: 'Peak martial proportions and commanding ambient aura.' };
  }
  if (lv >= 35) {
    return { tier: 4, label: 'Shredded Warrior', minLevel: 35, maxLevel: 49, description: 'Heavy muscle striation, broad frame, and crackling sparks.' };
  }
  if (lv >= 20) {
    return { tier: 3, label: 'Toned Martial Artist', minLevel: 20, maxLevel: 34, description: 'Defined V-taper, muscular arms, and sharp fighting stance.' };
  }
  if (lv >= 10) {
    return { tier: 2, label: 'Lean Initiate', minLevel: 10, maxLevel: 19, description: 'Athletic posture with early shoulder and arm definition.' };
  }
  return { tier: 1, label: 'Untrained Rookie', minLevel: 1, maxLevel: 9, description: 'Slim starter frame ready to forge strength under gravity.' };
}

function toRoman(num: number): string {
  const map: [number, string][] = [
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.max(1, Math.floor(num));
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

const OVERDRIVE_PALETTE = [
  { aura: '#38bdf8', eye: '#fef08a' },
  { aura: '#f59e0b', eye: '#ffffff' },
  { aura: '#ef4444', eye: '#fde047' },
  { aura: '#34d399', eye: '#f8fafc' },
  { aura: '#f8fafc', eye: '#38bdf8' },
];

export function getUnlockedTransformations(
  lineage: LineageId,
  level: number
): TransformationForm[] {
  const def = LINEAGES[lineage];
  const forms: TransformationForm[] = [
    {
      index: 0,
      levelRequired: 1,
      name: 'Base Form',
      shortTag: 'BASE',
      auraColor: def.defaultAura,
      hairColor: null,
      eyeColor: null,
      powerMult: 1.0,
      lightning: false,
      overdriveGrade: 0,
    },
  ];

  def.namedForms.forEach((nf, idx) => {
    if (level >= nf.level) {
      forms.push({
        index: idx + 1,
        levelRequired: nf.level,
        name: nf.name,
        shortTag: nf.shortTag,
        auraColor: nf.auraColor,
        hairColor: nf.hairColor,
        eyeColor: nf.eyeColor,
        powerMult: nf.powerMult,
        lightning: nf.lightning,
        overdriveGrade: 0,
      });
    }
  });

  if (level >= 175) {
    const maxGrade = Math.floor((level - 175) / 25) + 1;
    const apexForm = def.namedForms[def.namedForms.length - 1];
    for (let grade = 1; grade <= maxGrade; grade++) {
      const palette = OVERDRIVE_PALETTE[(grade - 1) % OVERDRIVE_PALETTE.length];
      forms.push({
        index: def.namedForms.length + grade,
        levelRequired: 175 + (grade - 1) * 25,
        name: `Overdrive Grade ${toRoman(grade)}`,
        shortTag: `OD-${grade}`,
        auraColor: palette.aura,
        hairColor: apexForm.hairColor,
        eyeColor: palette.eye,
        powerMult: Number((apexForm.powerMult + grade * 0.35).toFixed(2)),
        lightning: true,
        overdriveGrade: grade,
      });
    }
  }

  return forms;
}

export function getNextTransformationMilestone(
  lineage: LineageId,
  level: number
): { level: number; name: string } {
  const def = LINEAGES[lineage];
  for (const nf of def.namedForms) {
    if (level < nf.level) {
      return { level: nf.level, name: nf.name };
    }
  }
  const nextGrade = level < 175 ? 1 : Math.floor((level - 175) / 25) + 2;
  return {
    level: 175 + (nextGrade - 1) * 25,
    name: `Overdrive Grade ${toRoman(nextGrade)}`,
  };
}

/** Cosmetic DBZ Scouter display readout ONLY. Mechanical Power Level is `level`. */
export function computePowerLevel(
  level: number,
  attributes: AttributeValues,
  activeFormMult: number = 1
): number {
  const core =
    level * 42 +
    attributes.str * 11 +
    attributes.spd * 9 +
    attributes.end * 10 +
    attributes.ki * 10;
  return Math.max(100, Math.round(core * activeFormMult));
}

export function getModalityAttributeSplit(
  modality: ExerciseModality,
  isLegExercise: boolean
): Partial<Record<AttributeKey, number>> {
  switch (modality) {
    case 'weighted':
      return isLegExercise ? { str: 0.5, spd: 0.5 } : { str: 1 };
    case 'bodyweight':
      return isLegExercise ? { spd: 0.5, str: 0.25, end: 0.25 } : { str: 0.5, end: 0.5 };
    case 'static_hold':
      return isLegExercise ? { end: 0.5, spd: 0.5 } : { end: 1 };
    case 'weighted_hold':
      return isLegExercise ? { spd: 0.5, str: 0.25, end: 0.25 } : { str: 0.5, end: 0.5 };
    case 'cardio_distance':
      return { spd: 1 };
    case 'cardio_timed':
      return { spd: 0.5, end: 0.5 };
    case 'mobility_yoga':
      return { ki: 1 };
  }
}

export function formatModalityLabel(modality: ExerciseModality): string {
  switch (modality) {
    case 'weighted':
      return 'Weighted';
    case 'bodyweight':
      return 'Bodyweight';
    case 'static_hold':
      return 'Static Hold';
    case 'weighted_hold':
      return 'Weighted Hold';
    case 'cardio_distance':
      return 'Cardio (Dist)';
    case 'cardio_timed':
      return 'Cardio (Timed)';
    case 'mobility_yoga':
      return 'Mobility / Yoga';
  }
}

export function getDayKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getIsoWeekKey(ms: number): string {
  const d = new Date(ms);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getWeekDiff(oldWeekKey: string, newWeekKey: string): number {
  const parse = (k: string) => {
    const [yStr, wStr] = k.split('-W');
    return { y: Number(yStr) || 2026, w: Number(wStr) || 1 };
  };
  const a = parse(oldWeekKey);
  const b = parse(newWeekKey);
  return (b.y - a.y) * 52 + (b.w - a.w);
}

export function getNextMondayResetMs(nowMs: number = Date.now()): number {
  const d = new Date(nowMs);
  const day = d.getDay(); // 0 = Sun, 1 = Mon
  const daysUntilMon = day === 0 ? 1 : 8 - day;
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + daysUntilMon, 0, 0, 0, 0);
  return next.getTime();
}

export function createInitialFighter(params: {
  uid: string;
  name: string;
  lineage: LineageId;
  appearance: FighterAppearance;
  weeklyTarget: number;
  unitWeight?: UnitWeight;
  unitDistance?: UnitDistance;
  soundMuted?: boolean;
  nowMs?: number;
}): FighterProfile {
  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const weekKey = getIsoWeekKey(nowMs);
  const safeTarget = Math.max(2, Math.min(6, Math.round(params.weeklyTarget || 4)));
  const starterTech = getLineageStarterTechnique(params.lineage);
  const initialAttrs: AttributeSet = {
    str: { level: 1, currentXp: 0, peakLevel: 1 },
    spd: { level: 1, currentXp: 0, peakLevel: 1 },
    end: { level: 1, currentXp: 0, peakLevel: 1 },
    ki: { level: 1, currentXp: 0, peakLevel: 1 },
  };
  const attrLevels = getAttributeLevels(initialAttrs);
  const starterCosmetics = getStarterCosmeticsForLineage(params.lineage);
  const capsuleShop = generateWeeklyCapsuleShop({
    weekKey,
    uid: params.uid,
    ownedEquipmentIds: [],
    ownedCosmeticIds: [
      ...starterCosmetics,
      LINEAGES[params.lineage].defaultAuraPresetId,
    ],
    defeatedBossIds: [],
    cosmeticPool: CAPSULE_SHOP_COSMETIC_POOL,
  });

  return {
    schemaVersion: 2,
    uid: params.uid,
    name: params.name.replace(/[\r\n]+/g, ' ').trim().slice(0, 40) || 'Gravity Fighter',
    lineage: params.lineage,
    appearance: {
      ...params.appearance,
      auraPresetId: params.appearance.auraPresetId || LINEAGES[params.lineage].defaultAuraPresetId,
    },
    level: 1,
    currentXp: 0,
    totalXpEarned: 0,
    peakLevel: 1,
    powerLevel: computePowerLevel(1, attrLevels, 1),
    attributes: initialAttrs,
    activeEquipmentId: null,
    unlockedEquipment: [],
    unlockedScars: ['none'],
    unlockedAuras: [LINEAGES[params.lineage].defaultAuraPresetId],
    battlePoints: 0, // Tight economy: must complete Workout #1 before fighting
    zeni: 0,
    recoveryBeans: 0, // Very rare: zero starting Beans
    weeklyTarget: safeTarget,
    pendingWeeklyTarget: null,
    streakActive: false,
    streakWeeks: 0,
    workoutsThisWeek: 0,
    currentWeekKey: weekKey,
    cardioXpToday: 0,
    mobilityXpToday: 0,
    workingSetsToday: 0,
    lastWorkoutDayKey: '',
    zenkaiActive: false,
    activeFormIndex: 0,
    prSurgeStacks: 0,
    weeklyBoard: {
      weekKey,
      targetSlots: safeTarget,
      unlockedSlots: 0,
    },
    activeEncounters: [],
    capsuleShop,
    activeBattle: null,
    equippedMoves: [starterTech.id],
    unlockedMoves: [starterTech.id],
    unlockedCosmetics: starterCosmetics,
    defeatedBossIds: [],
    unitWeight: params.unitWeight ?? 'lbs',
    unitDistance: params.unitDistance ?? 'mi',
    soundMuted: params.soundMuted ?? false,
    lastWorkoutAtMs: nowMs,
    decayAppliedAtMs: nowMs,
    decayTicksApplied: 0,
    decayFreezeUntilMs: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function applyRecoveryBean(
  fighter: FighterProfile,
  nowMs: number = Date.now()
): { ok: true; updatedFighter: FighterProfile; activeStacks: number } | { ok: false; error: string } {
  if (fighter.recoveryBeans <= 0) {
    return { ok: false, error: 'No Recovery Beans available.' };
  }
  const currentRemainingMs = Math.max(0, (fighter.decayFreezeUntilMs || 0) - nowMs);
  const maxFreezeMs = MAX_FREEZE_STACKS * FREEZE_HOURS_PER_BEAN * 3600000;
  if (currentRemainingMs >= maxFreezeMs - 60000) {
    return { ok: false, error: 'Recovery Bean shield is already at max (3 stacks / +72h).' };
  }
  const nextFreezeMs = Math.min(
    nowMs + maxFreezeMs,
    Math.max(nowMs, fighter.decayFreezeUntilMs || 0) + FREEZE_HOURS_PER_BEAN * 3600000
  );
  const activeStacks = Math.min(
    MAX_FREEZE_STACKS,
    Math.ceil((nextFreezeMs - nowMs) / (FREEZE_HOURS_PER_BEAN * 3600000))
  );
  return {
    ok: true,
    activeStacks,
    updatedFighter: {
      ...fighter,
      recoveryBeans: fighter.recoveryBeans - 1,
      decayFreezeUntilMs: nextFreezeMs,
      updatedAt: new Date(nowMs).toISOString(),
    },
  };
}

export function switchFighterLineage(
  fighter: FighterProfile,
  newLineage: LineageId,
  nowMs: number = Date.now()
): { ok: true; updatedFighter: FighterProfile } | { ok: false; error: string } {
  if (fighter.lineage === newLineage) {
    return { ok: false, error: 'Fighter already belongs to this lineage.' };
  }
  if (fighter.zeni < LINEAGE_SWITCH_FEE_ZENI) {
    return {
      ok: false,
      error: `Switching lineage costs ${LINEAGE_SWITCH_FEE_ZENI.toLocaleString()} Zeni.`,
    };
  }

  const oldStarterId = LINEAGES[fighter.lineage].starterTechniqueId;
  const newDef = LINEAGES[newLineage];
  const newStarterId = newDef.starterTechniqueId;

  const unlockedMoves = Array.from(
    new Set([...fighter.unlockedMoves.filter((id) => id !== oldStarterId), newStarterId])
  );
  let equippedMoves = fighter.equippedMoves.map((id) => (id === oldStarterId ? newStarterId : id));
  equippedMoves = Array.from(new Set(equippedMoves)).slice(0, 3);
  if (equippedMoves.length === 0) equippedMoves = [newStarterId];

  const nextCosmetics = Array.from(
    new Set([...fighter.unlockedCosmetics, ...getStarterCosmeticsForLineage(newLineage)])
  );

  const nextAppearance: FighterAppearance = {
    ...fighter.appearance,
    bodyFrame: 'masc',
    skinColor: newDef.defaultSkin,
    hairStyle: newDef.hairStyleIds[0],
    hairColor: newDef.defaultHairColor,
    eyeStyle: STARTER_APPEARANCE[newLineage].eyeStyle,
    eyeColor: newDef.defaultEyeColor,
    tailEnabled: newLineage === 'primal',
    topId: newDef.starterOutfit.topId,
    bottomId: newDef.starterOutfit.bottomId,
    bootsId: newDef.starterOutfit.bootsId,
    auraColor: newDef.defaultAura,
    auraPresetId: newDef.defaultAuraPresetId,
  };

  const unlockedAuras = Array.from(
    new Set([...fighter.unlockedAuras, newDef.defaultAuraPresetId])
  );

  const unlockedForms = getUnlockedTransformations(newLineage, fighter.level);
  const safeFormIdx = Math.min(fighter.activeFormIndex, unlockedForms.length - 1);

  return {
    ok: true,
    updatedFighter: {
      ...fighter,
      lineage: newLineage,
      zeni: fighter.zeni - LINEAGE_SWITCH_FEE_ZENI,
      appearance: nextAppearance,
      unlockedCosmetics: nextCosmetics,
      unlockedAuras,
      unlockedMoves,
      equippedMoves,
      activeFormIndex: safeFormIdx,
      powerLevel: computePowerLevel(
        fighter.level,
        getAttributeLevels(fighter.attributes),
        unlockedForms[safeFormIdx]?.powerMult ?? 1
      ),
      updatedAt: new Date(nowMs).toISOString(),
    },
  };
}

function cloneAttributes(attrs: AttributeSet): AttributeSet {
  return {
    str: { ...attrs.str },
    spd: { ...attrs.spd },
    end: { ...attrs.end },
    ki: { ...attrs.ki },
  };
}

export function evaluateFighterDecay(
  fighter: FighterProfile,
  nowMs: number = Date.now()
): DecayStateEvaluation {
  const isVeridian = fighter.lineage === 'veridian';
  const graceHours = BASE_REST_BUFFER_HOURS;
  const decayCadenceHours = isVeridian ? VERIDIAN_DECAY_TICK_HOURS : DECAY_TICK_HOURS;
  const referenceMs = Math.max(fighter.lastWorkoutAtMs, fighter.decayFreezeUntilMs);
  const hoursIdle = Math.max(0, (nowMs - referenceMs) / 3600000);
  const hoursUntilDecay = Math.max(0, graceHours - hoursIdle);
  const isFrozen = fighter.decayFreezeUntilMs > nowMs;
  const freezeStacksActive = isFrozen
    ? Math.min(
        MAX_FREEZE_STACKS,
        Math.ceil((fighter.decayFreezeUntilMs - nowMs) / (FREEZE_HOURS_PER_BEAN * 3600000))
      )
    : 0;

  const updated: FighterProfile = {
    ...fighter,
    attributes: cloneAttributes(fighter.attributes),
    appearance: { ...fighter.appearance },
    weeklyBoard: { ...fighter.weeklyBoard },
    activeEncounters: fighter.activeEncounters.map((e) => ({ ...e })),
    equippedMoves: [...fighter.equippedMoves],
    unlockedCosmetics: [...fighter.unlockedCosmetics],
    unlockedEquipment: [...fighter.unlockedEquipment],
    unlockedScars: [...fighter.unlockedScars],
    unlockedAuras: [...fighter.unlockedAuras],
    unlockedMoves: [...fighter.unlockedMoves],
    defeatedBossIds: [...fighter.defeatedBossIds],
  };

  let status: DecayStateEvaluation['status'] = 'active';
  let isRusty = false;
  let levelsLost = 0;
  let streakReset = false;
  let missedWeeklyGoal = false;
  let weekRolledOver = false;
  let formDroppedToBase = false;

  // ISO week rollover (Monday 00:00 local)
  const currentWeekKey = getIsoWeekKey(nowMs);
  if (fighter.currentWeekKey && fighter.currentWeekKey !== currentWeekKey) {
    const diff = getWeekDiff(fighter.currentWeekKey, currentWeekKey);
    if (diff >= 1) {
      weekRolledOver = true;
      if (fighter.workoutsThisWeek < fighter.weeklyTarget && !isFrozen) {
        missedWeeklyGoal = true;
        if (updated.streakActive || updated.streakWeeks > 0) {
          updated.streakActive = false;
          updated.streakWeeks = 0;
          streakReset = true;
        }
      }
      if (updated.pendingWeeklyTarget !== null) {
        updated.weeklyTarget = Math.max(2, Math.min(6, updated.pendingWeeklyTarget));
        updated.pendingWeeklyTarget = null;
      }
      updated.workoutsThisWeek = 0;
      updated.currentWeekKey = currentWeekKey;
      updated.weeklyBoard = {
        weekKey: currentWeekKey,
        targetSlots: updated.weeklyTarget,
        unlockedSlots: 0,
      };
      updated.activeEncounters = [];
      updated.prSurgeStacks = 0;
      updated.capsuleShop = generateWeeklyCapsuleShop({
        weekKey: currentWeekKey,
        uid: updated.uid,
        ownedEquipmentIds: updated.unlockedEquipment,
        ownedCosmeticIds: [
          ...updated.unlockedCosmetics,
          ...updated.unlockedScars.map(toScarShopId),
          ...updated.unlockedAuras,
        ],
        defeatedBossIds: updated.defeatedBossIds,
        cosmeticPool: CAPSULE_SHOP_COSMETIC_POOL,
      });
    }
  }

  if (isFrozen) {
    const freezeHrsLeft = Math.ceil((fighter.decayFreezeUntilMs - nowMs) / 3600000);
    return {
      status: 'frozen',
      isRusty: false,
      hoursIdle,
      graceHours,
      decayCadenceHours,
      hoursUntilDecay: freezeHrsLeft + graceHours,
      freezeStacksActive,
      levelsLost: 0,
      streakReset,
      missedWeeklyGoal,
      weekRolledOver,
      formDroppedToBase: false,
      updatedFighter: updated,
      summaryText: `Recovery Bean shield active (${freezeStacksActive}/${MAX_FREEZE_STACKS} stacks, ${freezeHrsLeft}h remaining). Decay paused.`,
    };
  }

  if (hoursIdle >= graceHours) {
    isRusty = true;
    status = 'warning';
    if (updated.activeFormIndex > 0) {
      updated.activeFormIndex = 0;
      formDroppedToBase = true;
    }
    if (updated.streakActive || updated.streakWeeks > 0) {
      updated.streakActive = false;
      updated.streakWeeks = 0;
      streakReset = true;
    }

    const hoursPastGrace = hoursIdle - graceHours;
    const totalTicksDue = Math.floor(hoursPastGrace / decayCadenceHours);
    const alreadyApplied = Math.max(0, fighter.decayTicksApplied || 0);
    const newTicks = Math.max(0, totalTicksDue - alreadyApplied);

    if (newTicks > 0) {
      status = 'decaying';
      levelsLost = newTicks;
      updated.decayTicksApplied = totalTicksDue;
      updated.decayAppliedAtMs = nowMs;

      for (const key of ATTRIBUTE_KEYS) {
        const attr = updated.attributes[key];
        attr.level = Math.max(1, attr.level - newTicks);
        attr.currentXp = 0;
      }
      updated.level = Math.max(1, updated.level - newTicks);
      updated.currentXp = 0;
    } else if (hoursPastGrace >= decayCadenceHours) {
      status = 'decaying';
    }
  }

  const belowAnyPeak =
    updated.level < updated.peakLevel ||
    ATTRIBUTE_KEYS.some((k) => updated.attributes[k].level < updated.attributes[k].peakLevel);
  if (!belowAnyPeak || isRusty || missedWeeklyGoal) {
    // Breaking Zenkai drops the active comeback boost immediately while preserving all-time peaks.
    updated.zenkaiActive = false;
  } else {
    updated.zenkaiActive = fighter.zenkaiActive;
  }

  const unlockedForms = getUnlockedTransformations(updated.lineage, updated.level);
  if (updated.activeFormIndex >= unlockedForms.length) {
    updated.activeFormIndex = 0;
    formDroppedToBase = true;
  }
  const activeForm = unlockedForms[updated.activeFormIndex] || unlockedForms[0];
  updated.powerLevel = computePowerLevel(
    updated.level,
    getAttributeLevels(updated.attributes),
    activeForm.powerMult
  );

  let summaryText = `Prime condition. ${Math.ceil(hoursUntilDecay)}h left in 72h rest buffer.`;
  if (status === 'warning') {
    summaryText = `RUST WARNING: 72h buffer expired! Streak reset. Decay ticks (-1 Lv all) in ${Math.max(
      1,
      Math.ceil(decayCadenceHours - (hoursIdle - graceHours))
    )}h${isVeridian ? ' (Veridian 48h cadence)' : ''}.`;
  } else if (status === 'decaying') {
    summaryText = `RUST DECAY: Losing -1 Lv across all 4 attributes & Overall Level every ${decayCadenceHours}h${
      levelsLost > 0 ? ` (-${levelsLost} Lv applied)` : ''
    }. Train now to reactivate Zenkai 2× recovery.`;
  }

  return {
    status,
    isRusty,
    hoursIdle,
    graceHours,
    decayCadenceHours,
    hoursUntilDecay,
    freezeStacksActive,
    levelsLost,
    streakReset,
    missedWeeklyGoal,
    weekRolledOver,
    formDroppedToBase,
    updatedFighter: updated,
    summaryText,
  };
}

export function estimateOneRepMax(weightLbs: number, reps: number): number {
  if (weightLbs <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightLbs);
  return Math.round(weightLbs * (1 + reps / 30));
}

export function getHistoricalExercisePRs(pastWorkouts: WorkoutSession[]): Record<
  string,
  { best1RM: number; bestReps: number; bestDurationSec: number; bestDistanceMiles: number }
> {
  const prs: Record<
    string,
    { best1RM: number; bestReps: number; bestDurationSec: number; bestDistanceMiles: number }
  > = {};
  for (const w of pastWorkouts) {
    for (const ex of w.exercises || []) {
      const entry = prs[ex.exerciseId] || {
        best1RM: 0,
        bestReps: 0,
        bestDurationSec: 0,
        bestDistanceMiles: 0,
      };
      for (const s of ex.sets || []) {
        if (!s.completed || s.tag === 'warmup') continue;
        if (ex.format === 'weighted' && s.weightLbs > 0 && s.reps > 0) {
          const e1rm = estimateOneRepMax(s.weightLbs, s.reps);
          if (e1rm > entry.best1RM) entry.best1RM = e1rm;
        }
        if (s.reps > entry.bestReps) entry.bestReps = s.reps;
        if (s.durationSec > entry.bestDurationSec) entry.bestDurationSec = s.durationSec;
        if (s.distanceMiles > entry.bestDistanceMiles) entry.bestDistanceMiles = s.distanceMiles;
      }
      prs[ex.exerciseId] = entry;
    }
  }
  return prs;
}

export function calculateWorkoutRewards(params: {
  fighter: FighterProfile;
  exercises: LoggedExercise[];
  pastWorkouts: WorkoutSession[];
  durationSec: number;
  nowMs?: number;
  rng?: () => number;
}): WorkoutRewardCalculation {
  const nowMs = params.nowMs ?? Date.now();
  const rng = params.rng ?? Math.random;
  const f = params.fighter;
  const lineageDef = LINEAGES[f.lineage];
  const dayKey = getDayKey(nowMs);
  const weekKey = getIsoWeekKey(nowMs);

  const isSameDay = f.lastWorkoutDayKey === dayKey;
  let setsCursor = isSameDay ? f.workingSetsToday : 0;
  let cardioCapLeft = Math.max(0, DAILY_CARDIO_XP_CAP - (isSameDay ? f.cardioXpToday : 0));
  let mobilityCapLeft = Math.max(0, DAILY_MOBILITY_XP_CAP - (isSameDay ? f.mobilityXpToday : 0));

  let workingSetsCount = 0;
  let resistanceMinutes = 0;
  let cardioMinutes = 0;
  let cardioKm = 0;
  let mobilityMinutes = 0;
  let totalVolumeLbs = 0;
  let completedAnyNonWarmup = false;

  const historicalPRs = getHistoricalExercisePRs(params.pastWorkouts);
  const prHighlights: WorkoutPRHighlight[] = [];
  const prUnitBonus = f.lineage === 'primal' ? PR_XP_BONUS_PRIMAL : PR_XP_BONUS_BASE;

  interface PerExXp {
    rawXp: number;
    prXp: number;
    split: Partial<Record<AttributeKey, number>>;
  }
  const exEntries: PerExXp[] = [];

  for (const ex of params.exercises) {
    const prev = historicalPRs[ex.exerciseId] || {
      best1RM: 0,
      bestReps: 0,
      bestDurationSec: 0,
      bestDistanceMiles: 0,
    };
    let exBest1RM = prev.best1RM;
    let exBestReps = prev.bestReps;
    let exBestDur = prev.bestDurationSec;
    let exBestDist = prev.bestDistanceMiles;
    let prRecordedForEx = false;
    let exRawXp = 0;

    const split = getModalityAttributeSplit(ex.modality, ex.isLegExercise);

    for (const s of ex.sets) {
      if (!s.completed || s.tag === 'warmup') continue;
      completedAnyNonWarmup = true;

      if (ex.modality === 'cardio_distance' || ex.modality === 'cardio_timed') {
        const mins = Math.max(0, s.durationSec / 60);
        const km = Math.max(0, s.distanceMiles * 1.60934);
        cardioMinutes += mins;
        cardioKm += km;
        const uncapped = Math.max(mins * 4, km * 20);
        const granted = Math.min(cardioCapLeft, uncapped);
        cardioCapLeft = Math.max(0, cardioCapLeft - granted);
        exRawXp += granted;

        if (s.distanceMiles > exBestDist && prev.bestDistanceMiles > 0 && !prRecordedForEx) {
          prHighlights.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            metric: 'DISTANCE',
            previousValue: Number(prev.bestDistanceMiles.toFixed(2)),
            newValue: Number(s.distanceMiles.toFixed(2)),
            label: `${(s.distanceMiles * 1.60934).toFixed(2)} km Distance PR`,
            xpBonus: prUnitBonus,
          });
          exBestDist = s.distanceMiles;
          prRecordedForEx = true;
        } else if (s.durationSec > exBestDur && prev.bestDurationSec > 0 && !prRecordedForEx) {
          prHighlights.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            metric: 'TIME',
            previousValue: prev.bestDurationSec,
            newValue: s.durationSec,
            label: `${Math.round(s.durationSec / 60)}m Endurance PR`,
            xpBonus: prUnitBonus,
          });
          exBestDur = s.durationSec;
          prRecordedForEx = true;
        }
      } else if (ex.modality === 'mobility_yoga') {
        const mins = Math.max(0, s.durationSec / 60);
        mobilityMinutes += mins;
        const granted = Math.min(mobilityCapLeft, mins * 4);
        mobilityCapLeft = Math.max(0, mobilityCapLeft - granted);
        exRawXp += granted;

        if (s.durationSec > exBestDur && prev.bestDurationSec > 0 && !prRecordedForEx) {
          prHighlights.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            metric: 'TIME',
            previousValue: prev.bestDurationSec,
            newValue: s.durationSec,
            label: `${s.durationSec}s Flow PR`,
            xpBonus: prUnitBonus,
          });
          exBestDur = s.durationSec;
          prRecordedForEx = true;
        }
      } else if (ex.modality === 'static_hold' || ex.modality === 'weighted_hold') {
        workingSetsCount += 1;
        resistanceMinutes += Math.max(0, s.durationSec / 60);
        totalVolumeLbs += Math.max(0, s.weightLbs);
        setsCursor += 1;
        if (setsCursor <= 16) exRawXp += 8;
        else if (setsCursor <= 25) exRawXp += 3;

        if (s.durationSec > exBestDur && prev.bestDurationSec > 0 && !prRecordedForEx) {
          prHighlights.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            metric: 'TIME',
            previousValue: prev.bestDurationSec,
            newValue: s.durationSec,
            label: `${s.durationSec}s Hold PR`,
            xpBonus: prUnitBonus,
          });
          exBestDur = s.durationSec;
          prRecordedForEx = true;
        }
      } else {
        // weighted or bodyweight
        workingSetsCount += 1;
        totalVolumeLbs += Math.max(0, s.weightLbs) * Math.max(0, s.reps);
        setsCursor += 1;
        if (setsCursor <= 16) exRawXp += 8;
        else if (setsCursor <= 25) exRawXp += 3;

        if (ex.modality === 'weighted' && s.weightLbs > 0 && s.reps > 0) {
          const e1rm = estimateOneRepMax(s.weightLbs, s.reps);
          if (e1rm > exBest1RM && prev.best1RM > 0 && !prRecordedForEx) {
            prHighlights.push({
              exerciseId: ex.exerciseId,
              exerciseName: ex.name,
              metric: '1RM',
              previousValue: prev.best1RM,
              newValue: e1rm,
              label: `Est. 1RM ${e1rm} lbs (+${e1rm - prev.best1RM})`,
              xpBonus: prUnitBonus,
            });
            exBest1RM = e1rm;
            prRecordedForEx = true;
          }
        } else if (s.reps > exBestReps && prev.bestReps > 0 && !prRecordedForEx) {
          prHighlights.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            metric: 'REPS',
            previousValue: prev.bestReps,
            newValue: s.reps,
            label: `${s.reps} Reps PR`,
            xpBonus: prUnitBonus,
          });
          exBestReps = s.reps;
          prRecordedForEx = true;
        }
      }
    }

    exEntries.push({
      rawXp: exRawXp,
      prXp: prRecordedForEx ? prUnitBonus : 0,
      split,
    });
  }

  cardioMinutes = Math.round(cardioMinutes * 10) / 10;
  cardioKm = Math.round(cardioKm * 100) / 100;
  mobilityMinutes = Math.round(mobilityMinutes * 10) / 10;
  totalVolumeLbs = Math.round(totalVolumeLbs);
  const totalActiveMinutes = params.durationSec / 60;

  const passesResistanceGate = workingSetsCount >= 3 || resistanceMinutes >= 15;
  const passesCardioGate = cardioMinutes >= 10 || cardioKm >= 1.0;
  const passesMobilityGate = mobilityMinutes >= 10;
  const passesMixedGate = completedAnyNonWarmup && totalActiveMinutes >= 15;

  const baseValid = passesResistanceGate || passesCardioGate || passesMobilityGate || passesMixedGate;
  const prPromoted = !baseValid && prHighlights.length > 0;
  const isValidSession = baseValid || prPromoted;

  const sameWeek = f.currentWeekKey === weekKey;
  let effectiveWeeklyTarget = f.weeklyTarget;
  let nextPendingWeeklyTarget = f.pendingWeeklyTarget;
  if (!sameWeek && f.pendingWeeklyTarget !== null) {
    effectiveWeeklyTarget = Math.max(2, Math.min(6, f.pendingWeeklyTarget));
    nextPendingWeeklyTarget = null;
  }
  let workoutsThisWeek = sameWeek ? f.workoutsThisWeek : 0;
  let streakActive = f.streakActive;
  let streakWeeks = f.streakWeeks;

  if (isValidSession) {
    workoutsThisWeek += 1;
    if (workoutsThisWeek === effectiveWeeklyTarget) {
      streakActive = true;
      streakWeeks += 1;
    }
  }

  const belowAnyPeakBefore =
    f.level < f.peakLevel ||
    ATTRIBUTE_KEYS.some((k) => f.attributes[k].level < f.attributes[k].peakLevel);
  const zenkaiActiveBefore = isValidSession && belowAnyPeakBefore;

  // Qualifying session 100 XP minimum floor (preserves modality split ratios)
  const rawXpTotal = exEntries.reduce((sum, e) => sum + e.rawXp, 0);
  const prBonusXp = prHighlights.length * prUnitBonus;
  let floorScaled = false;
  let floorFactor = 1;
  if (isValidSession && rawXpTotal > 0 && rawXpTotal < QUALIFYING_FLOOR_XP) {
    floorFactor = QUALIFYING_FLOOR_XP / rawXpTotal;
    floorScaled = true;
  }

  const attrRaw: AttributeValues = { str: 0, spd: 0, end: 0, ki: 0 };
  if (isValidSession) {
    for (const entry of exEntries) {
      const exXp = entry.rawXp * floorFactor + entry.prXp;
      if (exXp <= 0) continue;
      for (const [key, share] of Object.entries(entry.split) as [AttributeKey, number][]) {
        attrRaw[key] += exXp * share;
      }
    }
  }

  // Apply lineage XP rate (+25% / -15%) + Streak (1.25x) / Zenkai (2.0x below peak) per attribute
  const attributeXpGains: AttributeValues = { str: 0, spd: 0, end: 0, ki: 0 };
  const attributeLevelsBefore = getAttributeLevels(f.attributes);
  const nextAttrs = cloneAttributes(f.attributes);

  for (const key of ATTRIBUTE_KEYS) {
    if (!isValidSession || attrRaw[key] <= 0) continue;
    const lineageMult =
      lineageDef.buffAttr === key ? 1.25 : lineageDef.nerfAttr === key ? 0.85 : 1.0;
    const consistencyMult =
      nextAttrs[key].level < nextAttrs[key].peakLevel
        ? ZENKAI_XP_MULTIPLIER
        : streakActive
        ? STREAK_XP_MULTIPLIER
        : 1.0;
    const gained = Math.round(attrRaw[key] * lineageMult * consistencyMult);
    attributeXpGains[key] = gained;

    let pool = nextAttrs[key].currentXp + gained;
    while (pool >= xpRequiredForAttributeLevel(nextAttrs[key].level)) {
      pool -= xpRequiredForAttributeLevel(nextAttrs[key].level);
      nextAttrs[key].level += 1;
    }
    nextAttrs[key].currentXp = pool;
    nextAttrs[key].peakLevel = Math.max(nextAttrs[key].peakLevel, nextAttrs[key].level);
  }

  const attributeLevelsAfter = getAttributeLevels(nextAttrs);

  // 1-for-1 linked Overall Level XP feed
  const xpEarned = ATTRIBUTE_KEYS.reduce((sum, k) => sum + attributeXpGains[k], 0);
  const levelBefore = f.level;
  const formsBefore = getUnlockedTransformations(f.lineage, levelBefore);
  let levelAfter = f.level;
  let xpPool = f.currentXp + xpEarned;
  while (xpPool >= xpRequiredForLevel(levelAfter)) {
    xpPool -= xpRequiredForLevel(levelAfter);
    levelAfter += 1;
  }

  // BP: 100 base (125 with streak or Zenkai); Zeni: 0 workout drip!
  const bpMult = streakActive || zenkaiActiveBefore ? STREAK_BP_MULTIPLIER : 1.0;
  const bpEarned = isValidSession ? Math.round(BASE_WORKOUT_BP * bpMult) : 0;

  // Auto-unlock Attribute Milestone Signature Techniques
  const milestoneTechs = getMilestoneTechniquesForAttributes(attributeLevelsAfter);
  const newlyUnlockedTechIds: string[] = [];
  const nextUnlockedMoves = [...f.unlockedMoves];
  for (const tech of milestoneTechs) {
    if (!nextUnlockedMoves.includes(tech.id)) {
      nextUnlockedMoves.push(tech.id);
      newlyUnlockedTechIds.push(tech.id);
    }
  }

  // Goal Board Slot & Immediate Radar Encounter Reveal
  const nextBoard = sameWeek
    ? { ...f.weeklyBoard }
    : { weekKey, targetSlots: effectiveWeeklyTarget, unlockedSlots: 0 };
  const nextEncounters = sameWeek ? f.activeEncounters.map((e) => ({ ...e })) : [];
  let unlockedEncounter = null;

  if (isValidSession && nextBoard.unlockedSlots < nextBoard.targetSlots) {
    const slotIndex = nextBoard.unlockedSlots;
    nextBoard.unlockedSlots += 1;
    unlockedEncounter = generateEncounterSlot({
      id: `enc_${weekKey}_${slotIndex}_${nowMs}`,
      weekKey,
      slotIndex,
      playerLevel: levelAfter,
      hasPR: prHighlights.length > 0,
      lineage: f.lineage,
      defeatedBossIds: f.defeatedBossIds,
      ownedEquipmentIds: f.unlockedEquipment,
      ownedCosmeticIds: [
        ...f.unlockedCosmetics,
        ...f.unlockedScars.map(toScarShopId),
        ...f.unlockedAuras,
      ],
      cosmeticPool: COSMETIC_ARMOR_POOL,
      merchantCosmeticPool: MERCHANT_COSMETIC_POOL,
      nowMs,
      rng,
    });
    nextEncounters.push(unlockedEncounter);
  }

  const prStacksAdded = isValidSession ? prHighlights.length : 0;
  const formsAfter = getUnlockedTransformations(f.lineage, levelAfter);
  const newlyUnlockedForms = formsAfter.filter((form) => form.index >= formsBefore.length);
  const physiqueTierBefore = getPhysiqueTier(levelBefore);
  const physiqueTierAfter = getPhysiqueTier(levelAfter);

  const nextPeakLevel = Math.max(f.peakLevel, levelAfter);
  const newPeakReached = levelAfter >= f.peakLevel && isValidSession;
  const stillBelowAnyPeak =
    levelAfter < nextPeakLevel ||
    ATTRIBUTE_KEYS.some((k) => nextAttrs[k].level < nextAttrs[k].peakLevel);
  const currentForm =
    formsAfter[Math.min(f.activeFormIndex, formsAfter.length - 1)] || formsAfter[0];
  const powerLevelBefore = f.powerLevel;
  const powerLevelAfter = computePowerLevel(levelAfter, attributeLevelsAfter, currentForm.powerMult);

  const cardioXpGranted = Math.max(0, (isSameDay ? DAILY_CARDIO_XP_CAP - f.cardioXpToday : DAILY_CARDIO_XP_CAP) - cardioCapLeft);
  const mobilityXpGranted = Math.max(0, (isSameDay ? DAILY_MOBILITY_XP_CAP - f.mobilityXpToday : DAILY_MOBILITY_XP_CAP) - mobilityCapLeft);

  const updatedFighter: FighterProfile = {
    ...f,
    level: levelAfter,
    currentXp: xpPool,
    totalXpEarned: f.totalXpEarned + xpEarned,
    peakLevel: nextPeakLevel,
    powerLevel: powerLevelAfter,
    attributes: nextAttrs,
    battlePoints: f.battlePoints + bpEarned,
    weeklyTarget: effectiveWeeklyTarget,
    pendingWeeklyTarget: nextPendingWeeklyTarget,
    streakActive,
    streakWeeks,
    workoutsThisWeek,
    currentWeekKey: weekKey,
    cardioXpToday: (isSameDay ? f.cardioXpToday : 0) + Math.round(cardioXpGranted),
    mobilityXpToday: (isSameDay ? f.mobilityXpToday : 0) + Math.round(mobilityXpGranted),
    workingSetsToday: setsCursor,
    lastWorkoutDayKey: dayKey,
    zenkaiActive: isValidSession ? stillBelowAnyPeak : f.zenkaiActive,
    prSurgeStacks: (f.prSurgeStacks || 0) + prStacksAdded,
    weeklyBoard: nextBoard,
    activeEncounters: nextEncounters,
    unlockedMoves: nextUnlockedMoves,
    lastWorkoutAtMs: isValidSession ? nowMs : f.lastWorkoutAtMs,
    decayAppliedAtMs: isValidSession ? nowMs : f.decayAppliedAtMs,
    decayTicksApplied: isValidSession ? 0 : f.decayTicksApplied,
    updatedAt: new Date(nowMs).toISOString(),
  };

  return {
    isValidSession,
    prPromoted,
    workingSetsCount,
    cardioMinutes,
    cardioKm,
    mobilityMinutes,
    totalVolumeLbs,
    prHighlights,
    rawXpTotal: Math.round(rawXpTotal),
    floorScaled,
    prBonusXp,
    attributeXpGains,
    attributeLevelsBefore,
    attributeLevelsAfter,
    newlyUnlockedTechIds,
    unlockedEncounter,
    prStacksAdded,
    streakMultiplier: streakActive ? STREAK_XP_MULTIPLIER : 1.0,
    zenkaiApplied: zenkaiActiveBefore,
    xpEarned,
    bpEarned,
    levelBefore,
    levelAfter,
    xpIntoLevelAfter: xpPool,
    physiqueTierBefore,
    physiqueTierAfter,
    newlyUnlockedForms,
    powerLevelBefore,
    powerLevelAfter,
    newPeakReached,
    updatedFighter,
  };
}

export function formatWeight(lbs: number, unit: 'lbs' | 'kg'): string {
  if (unit === 'kg') {
    return `${Math.round(lbs * 0.453592 * 2) / 2}`;
  }
  return `${Math.round(lbs * 2) / 2}`;
}

export function toWeightLbs(displayValue: number, unit: 'lbs' | 'kg'): number {
  if (unit === 'kg') {
    return Math.round((displayValue / 0.453592) * 2) / 2;
  }
  return displayValue;
}

export function formatDistance(miles: number, unit: 'mi' | 'km'): string {
  if (unit === 'km') {
    return `${Math.round(miles * 1.60934 * 100) / 100}`;
  }
  return `${Math.round(miles * 100) / 100}`;
}

export function toDistanceMiles(displayValue: number, unit: 'mi' | 'km'): number {
  if (unit === 'km') {
    return Math.round((displayValue / 1.60934) * 100) / 100;
  }
  return displayValue;
}
