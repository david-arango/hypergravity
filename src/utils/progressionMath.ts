import {
  FighterAppearance,
  FighterProfile,
  FighterStats,
  LineageDefinition,
  LineageId,
  LoggedExercise,
  PhysiqueTierInfo,
  TransformationForm,
  DecayStateEvaluation,
  WorkoutPRHighlight,
  WorkoutRewardCalculation,
  WorkoutSession,
} from '../types/game';

export const LINEAGES: Record<LineageId, LineageDefinition> = {
  primal: {
    id: 'primal',
    name: 'Primal Warrior',
    shortName: 'Primal',
    homageLabel: 'Tail Lineage',
    tagline: 'Fierce battle-born fighter whose limits shatter after every setback.',
    perkName: 'Limit Breaker',
    perkDescription: '+15% PR bonus XP & +15% extra Zenkai comeback XP (2.15× total).',
    defaultSkin: '#f2c4a2',
    skinOptions: ['#f7d7be', '#f2c4a2', '#e0a97f', '#c68652', '#8d5524', '#5c3a21'],
    defaultHairColor: '#111827',
    defaultAura: '#f59e0b',
    baseGraceHours: 72,
    namedForms: [
      { level: 50, name: 'Golden Ascended', shortTag: 'ASC I', auraColor: '#facc15', hairColor: '#fde047', eyeColor: '#10b981', powerMult: 1.5, lightning: false },
      { level: 75, name: 'Voltage Ascended', shortTag: 'ASC II', auraColor: '#fbbf24', hairColor: '#fef08a', eyeColor: '#22d3ee', powerMult: 1.9, lightning: true },
      { level: 100, name: 'Crimson Apex', shortTag: 'CRMSN', auraColor: '#ef4444', hairColor: '#dc2626', eyeColor: '#fef08a', powerMult: 2.4, lightning: true },
      { level: 150, name: 'Primal Sovereign', shortTag: 'PRML', auraColor: '#38bdf8', hairColor: '#e2e8f0', eyeColor: '#bae6fd', powerMult: 3.1, lightning: true },
    ],
  },
  terran: {
    id: 'terran',
    name: 'Terran Fighter',
    shortName: 'Terran',
    homageLabel: 'Earth Discipline',
    tagline: 'Relentless martial artist honed by iron discipline and blazing spirit techniques.',
    perkName: 'Martial Discipline',
    perkDescription: '+10% Zeni earned & +15% faster Ki Charge inside Boss Duels.',
    defaultSkin: '#eec19d',
    skinOptions: ['#f9dec8', '#eec19d', '#d8a075', '#b97a4b', '#86502a', '#53311a'],
    defaultHairColor: '#1f2937',
    defaultAura: '#38bdf8',
    baseGraceHours: 72,
    namedForms: [
      { level: 50, name: 'Kaio-Flare', shortTag: 'FLARE', auraColor: '#ef4444', hairColor: '#1f2937', eyeColor: '#ef4444', powerMult: 1.48, lightning: false },
      { level: 75, name: 'Potential Unleashed', shortTag: 'UNLSH', auraColor: '#f8fafc', hairColor: '#0f172a', eyeColor: '#f8fafc', powerMult: 1.88, lightning: false },
      { level: 100, name: 'Solar Fist', shortTag: 'SOLAR', auraColor: '#fb923c', hairColor: '#fff7ed', eyeColor: '#fb923c', powerMult: 2.38, lightning: true },
      { level: 150, name: 'Astral Mystic', shortTag: 'ASTRL', auraColor: '#22d3ee', hairColor: '#e0f2fe', eyeColor: '#67e8f9', powerMult: 3.05, lightning: true },
    ],
  },
  veridian: {
    id: 'veridian',
    name: 'Veridian Mystic',
    shortName: 'Veridian',
    homageLabel: 'Emerald Sage',
    tagline: 'Ancient sage warrior boasting rapid cellular recovery and calm mental fortitude.',
    perkName: 'Regeneration',
    perkDescription: 'Restores 6% Max HP every battle turn & +12h grace buffer (84h before Rust).',
    defaultSkin: '#52b788',
    skinOptions: ['#74c69d', '#52b788', '#40916c', '#2d6a4f', '#38a3a5', '#65a30d'],
    defaultHairColor: '#40916c',
    defaultAura: '#34d399',
    baseGraceHours: 84,
    namedForms: [
      { level: 50, name: 'Awakened Sage', shortTag: 'SAGE', auraColor: '#34d399', hairColor: '#86efac', eyeColor: '#fef08a', powerMult: 1.48, lightning: false },
      { level: 75, name: 'Amber Colossus', shortTag: 'AMBER', auraColor: '#f59e0b', hairColor: '#f59e0b', eyeColor: '#ef4444', powerMult: 1.9, lightning: true },
      { level: 100, name: 'Jade Catalyst', shortTag: 'JADE', auraColor: '#10b981', hairColor: '#6ee7b7', eyeColor: '#f8fafc', powerMult: 2.38, lightning: true },
      { level: 150, name: 'Dragon Sovereign', shortTag: 'DRGN', auraColor: '#f97316', hairColor: '#fbbf24', eyeColor: '#facc15', powerMult: 3.1, lightning: true },
    ],
  },
  cyber: {
    id: 'cyber',
    name: 'Cyber-Construct',
    shortName: 'Cyber',
    homageLabel: 'Infinite Core',
    tagline: 'Engineered combatant fueled by a limitless fusion core and precision output.',
    perkName: 'Infinite Reactor',
    perkDescription: 'Starts Boss Battles with 40 pre-charged Ki & +10% boosted streak bonus XP.',
    defaultSkin: '#e2e8f0',
    skinOptions: ['#f1f5f9', '#e2e8f0', '#cbd5e1', '#f3c6a5', '#c89b7b', '#94a3b8'],
    defaultHairColor: '#f97316',
    defaultAura: '#22d3ee',
    baseGraceHours: 72,
    namedForms: [
      { level: 50, name: 'Overclock Mode', shortTag: 'OVCLK', auraColor: '#06b6d4', hairColor: '#67e8f9', eyeColor: '#22d3ee', powerMult: 1.5, lightning: true },
      { level: 75, name: 'Super Barrier Core', shortTag: 'BARR', auraColor: '#38bdf8', hairColor: '#bae6fd', eyeColor: '#38bdf8', powerMult: 1.9, lightning: true },
      { level: 100, name: 'Plasma Drive', shortTag: 'PLSM', auraColor: '#f59e0b', hairColor: '#fcd34d', eyeColor: '#f97316', powerMult: 2.4, lightning: true },
      { level: 150, name: 'Omega Reactor', shortTag: 'OMEGA', auraColor: '#ef4444', hairColor: '#f8fafc', eyeColor: '#ef4444', powerMult: 3.12, lightning: true },
    ],
  },
  frost: {
    id: 'frost',
    name: 'Frost Sovereign',
    shortName: 'Frost',
    homageLabel: 'Bio-Plating',
    tagline: 'Sleek bio-armored conqueror specializing in ruthless finishing beams.',
    perkName: "Emperor's Cruelty",
    perkDescription: '+10% Battle Points banked per valid workout & +20% Beam crit damage.',
    defaultSkin: '#cbd5e1',
    skinOptions: ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8', '#bae6fd', '#fecdd3'],
    defaultHairColor: '#0f172a',
    defaultAura: '#67e8f9',
    baseGraceHours: 72,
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
  LINEAGES.terran,
  LINEAGES.veridian,
  LINEAGES.cyber,
  LINEAGES.frost,
];

export const DEFAULT_STARTER_COSMETICS: string[] = [
  'hair_spiky_01',
  'hair_spiky_02',
  'hair_swept_01',
  'hair_flat_01',
  'hair_ponytail_01',
  'hair_bob_01',
  'hair_bald_01',
  'top_dojo_gi',
  'top_gravity_tank',
  'top_slacker_tracksuit',
  'bot_gi_pants',
  'bot_battle_tights',
  'bot_training_joggers',
  'boot_martial_boots',
  'boot_wrist_wraps',
  'acc_none',
  'acc_headband',
  'aura_amber',
  'aura_cyan',
  'aura_emerald',
  'aura_crimson',
];

export const DEFAULT_STARTER_MOVES: string[] = ['move_energy_volley', 'move_kame_beam'];

export const DAILY_BP_CAP = 1000;

export const STARTER_APPEARANCE: Record<LineageId, FighterAppearance> = {
  primal: {
    bodyFrame: 'masc',
    skinColor: LINEAGES.primal.defaultSkin,
    hairStyle: 'hair_spiky_01',
    hairColor: '#111827',
    eyeStyle: 'fierce',
    eyeColor: '#0f172a',
    scarStyle: 'none',
    tailEnabled: true,
    topId: 'top_dojo_gi',
    bottomId: 'bot_gi_pants',
    bootsId: 'boot_martial_boots',
    accessoryId: 'acc_none',
    auraColor: '#f59e0b',
    scouterColor: '#10b981',
  },
  terran: {
    bodyFrame: 'masc',
    skinColor: LINEAGES.terran.defaultSkin,
    hairStyle: 'hair_swept_01',
    hairColor: '#1f2937',
    eyeStyle: 'focused',
    eyeColor: '#0f172a',
    scarStyle: 'none',
    tailEnabled: false,
    topId: 'top_gravity_tank',
    bottomId: 'bot_gi_pants',
    bootsId: 'boot_wrist_wraps',
    accessoryId: 'acc_headband',
    auraColor: '#38bdf8',
    scouterColor: '#10b981',
  },
  veridian: {
    bodyFrame: 'masc',
    skinColor: LINEAGES.veridian.defaultSkin,
    hairStyle: 'hair_bald_01',
    hairColor: '#40916c',
    eyeStyle: 'stoic',
    eyeColor: '#0f172a',
    scarStyle: 'none',
    tailEnabled: false,
    topId: 'top_dojo_gi',
    bottomId: 'bot_gi_pants',
    bootsId: 'boot_martial_boots',
    accessoryId: 'acc_none',
    auraColor: '#34d399',
    scouterColor: '#f59e0b',
  },
  cyber: {
    bodyFrame: 'fem',
    skinColor: LINEAGES.cyber.defaultSkin,
    hairStyle: 'hair_bob_01',
    hairColor: '#f97316',
    eyeStyle: 'sharp',
    eyeColor: '#0284c7',
    scarStyle: 'cyber_lines',
    tailEnabled: false,
    topId: 'top_gravity_tank',
    bottomId: 'bot_battle_tights',
    bootsId: 'boot_martial_boots',
    accessoryId: 'acc_none',
    auraColor: '#22d3ee',
    scouterColor: '#ef4444',
  },
  frost: {
    bodyFrame: 'masc',
    skinColor: LINEAGES.frost.defaultSkin,
    hairStyle: 'hair_bald_01',
    hairColor: '#0f172a',
    eyeStyle: 'stoic',
    eyeColor: '#dc2626',
    scarStyle: 'none',
    tailEnabled: true,
    topId: 'top_gravity_tank',
    bottomId: 'bot_battle_tights',
    bootsId: 'boot_martial_boots',
    accessoryId: 'acc_none',
    auraColor: '#67e8f9',
    scouterColor: '#ef4444',
  },
};

/**
 * Classic RPG Power Curve: round(100 * L^0.54)
 * Lv 1 -> 2 = 100 XP (1 valid workout)
 * Lv 50 ~ 8.3 months at 5x/wk + 1.5x streak
 * Lv 100 ~ 2.0 years at 5x/wk + 1.5x streak
 */
export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(100 * Math.pow(safeLevel, 0.54));
}

export function getPhysiqueTier(level: number): PhysiqueTierInfo {
  const lv = Math.max(1, Math.floor(level));
  if (lv >= 50) {
    return {
      tier: 5,
      label: 'Apex Titan',
      minLevel: 50,
      maxLevel: null,
      description: 'Peak martial proportions and commanding ambient aura.',
    };
  }
  if (lv >= 35) {
    return {
      tier: 4,
      label: 'Shredded Warrior',
      minLevel: 35,
      maxLevel: 49,
      description: 'Heavy muscle striation, broad frame, and crackling sparks.',
    };
  }
  if (lv >= 20) {
    return {
      tier: 3,
      label: 'Toned Martial Artist',
      minLevel: 20,
      maxLevel: 34,
      description: 'Defined V-taper, muscular arms, and sharp fighting stance.',
    };
  }
  if (lv >= 10) {
    return {
      tier: 2,
      label: 'Lean Initiate',
      minLevel: 10,
      maxLevel: 19,
      description: 'Athletic posture with early shoulder and arm definition.',
    };
  }
  return {
    tier: 1,
    label: 'Untrained Rookie',
    minLevel: 1,
    maxLevel: 9,
    description: 'Slim starter frame ready to forge strength under gravity.',
  };
}

function toRoman(num: number): string {
  const map: [number, string][] = [
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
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

export function calculateStreakMultiplier(
  streakWeeks: number,
  lineage: LineageId
): number {
  const cappedWeeks = Math.max(0, Math.min(5, Math.floor(streakWeeks)));
  const rawBonus = cappedWeeks * 0.1; // up to +0.5 (1.5x)
  const adjustedBonus = lineage === 'cyber' ? rawBonus * 1.1 : rawBonus;
  return Number((1 + adjustedBonus).toFixed(3));
}

export function computePowerLevel(
  level: number,
  stats: FighterStats,
  activeFormMult: number = 1
): number {
  const core = level * 42 + stats.str * 11 + stats.spd * 9 + stats.ki * 10 + stats.maxHp * 0.8;
  return Math.max(100, Math.round(core * activeFormMult));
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

export function createInitialFighter(params: {
  uid: string;
  name: string;
  lineage: LineageId;
  appearance: FighterAppearance;
  weeklyTarget: number;
  nowMs?: number;
}): FighterProfile {
  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const initialStats: FighterStats = { str: 10, spd: 10, ki: 10, maxHp: 140 };
  return {
    uid: params.uid,
    name: params.name.trim().slice(0, 40) || 'Gravity Fighter',
    lineage: params.lineage,
    appearance: params.appearance,
    level: 1,
    currentXp: 0,
    totalXpEarned: 0,
    peakLevel: 1,
    powerLevel: computePowerLevel(1, initialStats, 1),
    stats: initialStats,
    battlePoints: 120, // starter BP so new fighters can feel a duel quickly after 1-2 workouts
    zeni: 250,
    recoveryBeans: 1,
    weeklyTarget: Math.max(2, Math.min(6, Math.round(params.weeklyTarget || 4))),
    streakWeeks: 0,
    workoutsThisWeek: 0,
    currentWeekKey: getIsoWeekKey(nowMs),
    bpWorkoutsToday: 0,
    workingSetsToday: 0,
    lastWorkoutDayKey: '',
    zenkaiActive: false,
    activeFormIndex: 0,
    equippedMoves: [...DEFAULT_STARTER_MOVES],
    unlockedCosmetics: [...DEFAULT_STARTER_COSMETICS],
    unlockedMoves: [...DEFAULT_STARTER_MOVES],
    defeatedBossIds: [],
    unitWeight: 'lbs',
    unitDistance: 'mi',
    soundMuted: false,
    lastWorkoutAtMs: nowMs,
    decayAppliedAtMs: nowMs,
    decayFreezeUntilMs: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Evaluates escalating Rust Decay, Recovery Bean freezes, missed weekly target penalties,
 * and Zenkai Comeback status without mutating the input fighter.
 */
export function evaluateFighterDecay(
  fighter: FighterProfile,
  nowMs: number = Date.now()
): DecayStateEvaluation {
  const lineageDef = LINEAGES[fighter.lineage];
  const graceHours = lineageDef.baseGraceHours;
  const referenceMs = Math.max(fighter.lastWorkoutAtMs, fighter.decayFreezeUntilMs);
  const hoursIdle = Math.max(0, (nowMs - referenceMs) / 3600000);
  const hoursUntilDecay = Math.max(0, graceHours - hoursIdle);
  const isFrozen = fighter.decayFreezeUntilMs > nowMs;

  const updated: FighterProfile = {
    ...fighter,
    stats: { ...fighter.stats },
    appearance: { ...fighter.appearance },
    equippedMoves: [...fighter.equippedMoves],
    unlockedCosmetics: [...fighter.unlockedCosmetics],
    unlockedMoves: [...fighter.unlockedMoves],
    defeatedBossIds: [...fighter.defeatedBossIds],
  };

  let status: DecayStateEvaluation['status'] = 'active';
  let isRusty = false;
  let xpDrained = 0;
  let levelsLost = 0;
  let streakReset = false;
  let missedWeeklyGoal = false;
  let formDroppedToBase = false;

  // Check ISO week rollover for weekly target completion or miss
  const currentWeekKey = getIsoWeekKey(nowMs);
  if (fighter.currentWeekKey && fighter.currentWeekKey !== currentWeekKey) {
    const diff = getWeekDiff(fighter.currentWeekKey, currentWeekKey);
    if (diff >= 1) {
      if (fighter.workoutsThisWeek < fighter.weeklyTarget && !isFrozen) {
        missedWeeklyGoal = true;
        if (updated.streakWeeks > 0) {
          updated.streakWeeks = 0;
          streakReset = true;
        }
      }
      updated.workoutsThisWeek = 0;
      updated.currentWeekKey = currentWeekKey;
    }
  }

  if (isFrozen) {
    const freezeHrsLeft = Math.ceil((fighter.decayFreezeUntilMs - nowMs) / 3600000);
    return {
      status: 'frozen',
      isRusty: false,
      hoursIdle,
      graceHours,
      hoursUntilDecay: freezeHrsLeft + graceHours,
      xpDrained: 0,
      levelsLost: 0,
      streakReset: false,
      missedWeeklyGoal: false,
      formDroppedToBase: false,
      updatedFighter: updated,
      summaryText: `Recovery Bean shield active (${freezeHrsLeft}h remaining). Decay paused.`,
    };
  }

  if (hoursIdle >= graceHours) {
    isRusty = true;
    status = 'warning';
    if (updated.activeFormIndex > 0) {
      updated.activeFormIndex = 0;
      formDroppedToBase = true;
    }

    const lastDecayRef = Math.max(fighter.decayAppliedAtMs || fighter.lastWorkoutAtMs, fighter.lastWorkoutAtMs + graceHours * 3600000);
    const daysSinceLastDecay = Math.max(0, (nowMs - lastDecayRef) / 86400000);

    if (hoursIdle >= 96 || missedWeeklyGoal) {
      status = hoursIdle >= 144 || missedWeeklyGoal ? 'heavy_decay' : 'early_decay';
      if (updated.streakWeeks > 0) {
        updated.streakWeeks = 0;
        streakReset = true;
      }

      if (daysSinceLastDecay >= 1 || missedWeeklyGoal) {
        const wholeDays = Math.floor(daysSinceLastDecay);
        let pendingDrain = 0;
        if (wholeDays > 0) {
          const idleDaysTotal = hoursIdle / 24;
          const ratePerDay = idleDaysTotal >= 6 ? 200 : 100;
          pendingDrain = Math.min(2000, wholeDays * ratePerDay);
          updated.decayAppliedAtMs = nowMs;
        }
        if (missedWeeklyGoal) {
          pendingDrain += 200;
        }

        if (pendingDrain > 0) {
          xpDrained = pendingDrain;
          let rem = pendingDrain;
          while (rem > 0 && (updated.level > 1 || updated.currentXp > 0)) {
            if (updated.currentXp >= rem) {
              updated.currentXp -= rem;
              rem = 0;
            } else {
              rem -= updated.currentXp;
              if (updated.level > 1) {
                updated.level -= 1;
                levelsLost += 1;
                updated.currentXp = xpRequiredForLevel(updated.level);
              } else {
                updated.currentXp = 0;
                rem = 0;
              }
            }
          }
          // Scale stats gently down with level if levels were lost, never below starter 10
          if (levelsLost > 0) {
            updated.stats.str = Math.max(10, Math.round(updated.stats.str - levelsLost * 1.4));
            updated.stats.spd = Math.max(10, Math.round(updated.stats.spd - levelsLost * 1.1));
            updated.stats.ki = Math.max(10, Math.round(updated.stats.ki - levelsLost * 1.2));
            updated.stats.maxHp = Math.max(140, Math.round(updated.stats.maxHp - levelsLost * 10));
          }
        }
      }
    }
  }

  // Clamp active transformation strictly by current level
  const unlocked = getUnlockedTransformations(updated.lineage, updated.level);
  if (updated.activeFormIndex >= unlocked.length) {
    updated.activeFormIndex = 0;
    formDroppedToBase = true;
  }

  if (updated.level < updated.peakLevel) {
    updated.zenkaiActive = true;
  }

  const activeForm = unlocked[updated.activeFormIndex] || unlocked[0];
  updated.powerLevel = computePowerLevel(updated.level, updated.stats, activeForm.powerMult);

  let summaryText = `Prime condition. ${Math.ceil(hoursUntilDecay)}h left in idle grace buffer.`;
  if (status === 'warning') {
    summaryText = 'RUST WARNING: Idle buffer expired! Transformation dropped to Base. Log a workout before XP drains.';
  } else if (status === 'early_decay') {
    summaryText = `EARLY RUST: Losing 100 XP/day${xpDrained > 0 ? ` (-${xpDrained} XP applied)` : ''}. Next workout activates Zenkai 2× recovery.`;
  } else if (status === 'heavy_decay') {
    summaryText = `HEAVY RUST: Losing 200 XP/day${levelsLost > 0 ? ` (-${levelsLost} Lv)` : ''}. Hit the chamber to trigger Zenkai 2× comeback!`;
  }

  return {
    status,
    isRusty,
    hoursIdle,
    graceHours,
    hoursUntilDecay,
    xpDrained,
    levelsLost,
    streakReset,
    missedWeeklyGoal,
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
}): WorkoutRewardCalculation {
  const nowMs = params.nowMs ?? Date.now();
  const f = params.fighter;
  const dayKey = getDayKey(nowMs);
  const weekKey = getIsoWeekKey(nowMs);

  let workingSetsCount = 0;
  let cardioMinutes = 0;
  let totalVolumeLbs = 0;
  let strSets = 0;
  let spdSets = 0;
  let kiSets = 0;

  const historicalPRs = getHistoricalExercisePRs(params.pastWorkouts);
  const prHighlights: WorkoutPRHighlight[] = [];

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

    for (const s of ex.sets) {
      if (!s.completed || s.tag === 'warmup') continue;

      if (ex.format === 'cardio') {
        const mins = Math.max(0, s.durationSec / 60);
        cardioMinutes += mins;
        spdSets += Math.max(1, Math.round(mins / 5));
        if (s.distanceMiles > exBestDist && prev.bestDistanceMiles > 0 && !prRecordedForEx) {
          prHighlights.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            metric: 'DISTANCE',
            previousValue: Number(prev.bestDistanceMiles.toFixed(2)),
            newValue: Number(s.distanceMiles.toFixed(2)),
            label: `${s.distanceMiles.toFixed(2)} mi Distance PR`,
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
          });
          exBestDur = s.durationSec;
          prRecordedForEx = true;
        }
      } else if (ex.format === 'timed') {
        workingSetsCount += 1;
        cardioMinutes += Math.max(0, s.durationSec / 60);
        kiSets += 1;
        if (s.durationSec > exBestDur && prev.bestDurationSec > 0 && !prRecordedForEx) {
          prHighlights.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            metric: 'TIME',
            previousValue: prev.bestDurationSec,
            newValue: s.durationSec,
            label: `${s.durationSec}s Hold PR`,
          });
          exBestDur = s.durationSec;
          prRecordedForEx = true;
        }
      } else if (ex.format === 'bodyweight') {
        workingSetsCount += 1;
        totalVolumeLbs += Math.max(0, s.weightLbs) * Math.max(0, s.reps);
        if (ex.statAffinity === 'str') strSets += 1;
        else if (ex.statAffinity === 'ki') kiSets += 1;
        else spdSets += 1;
        if (s.reps >= 12) spdSets += 0.5;
        if (s.reps > exBestReps && prev.bestReps > 0 && !prRecordedForEx) {
          prHighlights.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            metric: 'REPS',
            previousValue: prev.bestReps,
            newValue: s.reps,
            label: `${s.reps} Reps PR`,
          });
          exBestReps = s.reps;
          prRecordedForEx = true;
        }
      } else {
        // weighted
        workingSetsCount += 1;
        totalVolumeLbs += Math.max(0, s.weightLbs) * Math.max(0, s.reps);
        strSets += 1;
        if (s.reps >= 12) spdSets += 0.5;
        if (ex.statAffinity === 'ki') kiSets += 0.6;
        const e1rm = estimateOneRepMax(s.weightLbs, s.reps);
        if (e1rm > exBest1RM && prev.best1RM > 0 && !prRecordedForEx) {
          prHighlights.push({
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            metric: '1RM',
            previousValue: prev.best1RM,
            newValue: e1rm,
            label: `Est. 1RM ${e1rm} lbs (+${e1rm - prev.best1RM})`,
          });
          exBest1RM = e1rm;
          prRecordedForEx = true;
        }
      }
    }
  }

  cardioMinutes = Math.round(cardioMinutes * 10) / 10;
  totalVolumeLbs = Math.round(totalVolumeLbs);
  const isValidSession = workingSetsCount >= 3 || cardioMinutes >= 15;

  const isSameDay = f.lastWorkoutDayKey === dayKey;
  const bpWorkoutsTodayPrior = isSameDay ? f.bpWorkoutsToday : 0;
  const setsTodayPrior = isSameDay ? f.workingSetsToday : 0;
  const sameWeek = f.currentWeekKey === weekKey;

  let workoutsThisWeek = sameWeek ? f.workoutsThisWeek : 0;
  let streakWeeks = f.streakWeeks;
  let recoveryBeanAwarded = false;

  // Compute fair tapered working-set XP
  let setXp = 0;
  if (isValidSession) {
    let cursor = setsTodayPrior;
    for (let i = 0; i < workingSetsCount; i++) {
      cursor += 1;
      if (cursor <= 16) setXp += 5;
      else if (cursor <= 25) setXp += 2;
    }
    const cardioBonus = Math.min(75, Math.round(cardioMinutes * 2.5));
    // Ensure a valid Day-1 workout (3+ working sets or 15+ min cardio) gives at least 100 base XP
    const rawBase = 65 + setXp + cardioBonus;
    var baseXp = Math.max(100, rawBase);
  } else {
    var baseXp = Math.min(25, workingSetsCount * 5 + Math.round(cardioMinutes));
  }

  // PR Limit Breaker bonus (capped at 4 PRs per session)
  const rawPrXp = Math.min(4, prHighlights.length) * 12;
  const prBonusXp = f.lineage === 'primal' ? Math.round(rawPrXp * 1.15) : rawPrXp;

  if (isValidSession) {
    workoutsThisWeek += 1;
    // Award streak week increment when hitting weekly target for the first time this week
    if (workoutsThisWeek === f.weeklyTarget) {
      streakWeeks += 1;
      if (streakWeeks % 3 === 0) {
        recoveryBeanAwarded = true;
      }
    }
  }

  const streakMultiplier = calculateStreakMultiplier(streakWeeks, f.lineage);
  const zenkaiMultiplier =
    f.zenkaiActive || f.level < f.peakLevel
      ? f.lineage === 'primal'
        ? 2.15
        : 2.0
      : 1.0;

  const xpEarned = Math.max(
    0,
    Math.round((baseXp + prBonusXp) * streakMultiplier * zenkaiMultiplier)
  );

  // BP daily cap (max 1000 BP-awarding workouts/day)
  let bpEarned = 0;
  let bpCappedToday = false;
  if (isValidSession) {
    if (bpWorkoutsTodayPrior < DAILY_BP_CAP) {
      const baseBp = 100 + Math.min(20, prHighlights.length * 5);
      bpEarned = f.lineage === 'frost' ? Math.round(baseBp * 1.1) : baseBp;
    } else {
      bpCappedToday = true;
    }
  }

  const rawZeni = isValidSession
    ? 60 + Math.min(40, workingSetsCount * 2 + Math.round(cardioMinutes)) + prHighlights.length * 10
    : 10;
  const zeniEarned = f.lineage === 'terran' ? Math.round(rawZeni * 1.1) : rawZeni;

  // Stat gains mapped to real-world training balance
  const statGains: FighterStats = {
    str: isValidSession ? Math.max(1, Math.round(strSets * 0.45 + 0.5)) : 0,
    spd: isValidSession ? Math.max(1, Math.round(spdSets * 0.45 + 0.4)) : 0,
    ki: isValidSession ? Math.max(1, Math.round(kiSets * 0.5 + streakWeeks * 0.3 + 0.5)) : 0,
    maxHp: isValidSession ? 12 + Math.min(18, Math.round(workingSetsCount * 0.8 + cardioMinutes * 0.4)) : 0,
  };

  // Level up loop across uncapped curve
  const levelBefore = f.level;
  const formsBefore = getUnlockedTransformations(f.lineage, levelBefore);
  let levelAfter = f.level;
  let xpPool = f.currentXp + xpEarned;

  while (xpPool >= xpRequiredForLevel(levelAfter)) {
    xpPool -= xpRequiredForLevel(levelAfter);
    levelAfter += 1;
  }

  const formsAfter = getUnlockedTransformations(f.lineage, levelAfter);
  const newlyUnlockedForms = formsAfter.filter((form) => form.index >= formsBefore.length);
  const physiqueTierBefore = getPhysiqueTier(levelBefore);
  const physiqueTierAfter = getPhysiqueTier(levelAfter);

  const nextStats: FighterStats = {
    str: f.stats.str + statGains.str,
    spd: f.stats.spd + statGains.spd,
    ki: f.stats.ki + statGains.ki,
    maxHp: f.stats.maxHp + statGains.maxHp,
  };

  const newPeakReached = levelAfter >= f.peakLevel;
  const nextPeakLevel = Math.max(f.peakLevel, levelAfter);
  const nextZenkaiActive = levelAfter < nextPeakLevel;

  const currentForm = formsAfter[Math.min(f.activeFormIndex, formsAfter.length - 1)] || formsAfter[0];
  const powerLevelBefore = f.powerLevel;
  const powerLevelAfter = computePowerLevel(levelAfter, nextStats, currentForm.powerMult);

  const updatedFighter: FighterProfile = {
    ...f,
    level: levelAfter,
    currentXp: xpPool,
    totalXpEarned: f.totalXpEarned + xpEarned,
    peakLevel: nextPeakLevel,
    powerLevel: powerLevelAfter,
    stats: nextStats,
    battlePoints: f.battlePoints + bpEarned,
    zeni: f.zeni + zeniEarned,
    recoveryBeans: f.recoveryBeans + (recoveryBeanAwarded ? 1 : 0),
    streakWeeks,
    workoutsThisWeek,
    currentWeekKey: weekKey,
    bpWorkoutsToday: isValidSession ? Math.min(DAILY_BP_CAP, bpWorkoutsTodayPrior + 1) : bpWorkoutsTodayPrior,
    workingSetsToday: setsTodayPrior + workingSetsCount,
    lastWorkoutDayKey: dayKey,
    zenkaiActive: nextZenkaiActive,
    lastWorkoutAtMs: isValidSession ? nowMs : f.lastWorkoutAtMs,
    decayAppliedAtMs: isValidSession ? nowMs : f.decayAppliedAtMs,
    updatedAt: new Date(nowMs).toISOString(),
  };

  return {
    isValidSession,
    workingSetsCount,
    cardioMinutes,
    totalVolumeLbs,
    prHighlights,
    baseXp,
    prBonusXp,
    streakMultiplier,
    zenkaiMultiplier,
    xpEarned,
    bpEarned,
    bpCappedToday,
    zeniEarned,
    recoveryBeanAwarded,
    statGains,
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
    return Math.round(displayValue / 0.453592 * 2) / 2;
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
