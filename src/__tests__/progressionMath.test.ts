import { describe, expect, it } from 'vitest';
import {
  applyRecoveryBean,
  calculateWorkoutRewards,
  createInitialFighter,
  evaluateFighterDecay,
  getModalityAttributeSplit,
  getPhysiqueTier,
  getUnlockedTransformations,
  LINEAGE_LIST,
  STARTER_APPEARANCE,
  switchFighterLineage,
  xpRequiredForAttributeLevel,
  xpRequiredForLevel,
} from '../utils/progressionMath';
import { COSMETIC_CATALOG, getHairStylesForLineage } from '../data/cosmeticsCatalog';
import { ACTIVE_EQUIPMENT_CATALOG } from '../data/equipmentCatalog';
import { TECHNIQUES_CATALOG } from '../data/techniquesCatalog';
import { EXERCISE_LIBRARY, STARTER_ROUTINES } from '../data/exerciseLibrary';
import { SAGA_BOSSES } from '../data/sagaBosses';
import { ExerciseModality, FighterProfile, LineageId, LoggedExercise, WorkoutSession } from '../types/game';

const BASE_MS = Date.UTC(2026, 11, 2, 12, 0, 0); // Wed Dec 2, 2026

function makeFighter(lineage: LineageId = 'primal', overrides: Partial<FighterProfile> = {}): FighterProfile {
  return {
    ...createInitialFighter({
      uid: 'u_test',
      name: 'Kael',
      lineage,
      appearance: STARTER_APPEARANCE[lineage],
      weeklyTarget: 3,
      nowMs: BASE_MS,
    }),
    ...overrides,
  };
}

function makeExercise(params: {
  exerciseId?: string;
  name?: string;
  modality: ExerciseModality;
  isLegExercise?: boolean;
  sets: number;
  weightLbs?: number;
  reps?: number;
  durationSec?: number;
  distanceMiles?: number;
}): LoggedExercise {
  const format =
    params.modality === 'cardio_distance' || params.modality === 'cardio_timed'
      ? 'cardio'
      : params.modality === 'static_hold' || params.modality === 'mobility_yoga'
      ? 'timed'
      : params.modality === 'bodyweight'
      ? 'bodyweight'
      : 'weighted';
  return {
    exerciseId: params.exerciseId ?? `ex_${params.modality}`,
    name: params.name ?? `Test ${params.modality}`,
    category: params.isLegExercise ? 'Legs' : 'Chest',
    format,
    modality: params.modality,
    isLegExercise: Boolean(params.isLegExercise),
    sets: Array.from({ length: params.sets }, (_, i) => ({
      id: `s_${i}`,
      tag: 'working' as const,
      completed: true,
      weightLbs: params.weightLbs ?? 0,
      reps: params.reps ?? 0,
      durationSec: params.durationSec ?? 0,
      distanceMiles: params.distanceMiles ?? 0,
      rpe: 8,
    })),
  };
}

function makePastWorkout(exercises: LoggedExercise[]): WorkoutSession {
  return {
    id: `w_${Math.random()}`,
    ownerId: 'u_test',
    routineName: 'Past',
    durationSec: 1800,
    workingSetsCount: 3,
    cardioMinutes: 0,
    mobilityMinutes: 0,
    totalVolumeLbs: 1000,
    prCount: 0,
    isValidSession: true,
    prPromoted: false,
    xpEarned: 100,
    attributeXpGains: { str: 100, spd: 0, end: 0, ki: 0 },
    bpEarned: 100,
    streakMultiplier: 1,
    zenkaiApplied: false,
    levelBefore: 1,
    levelAfter: 2,
    powerLevelAfter: 100,
    exercises,
    prHighlights: [],
    completedAtMs: BASE_MS - 86400000,
    createdAt: new Date(BASE_MS - 86400000).toISOString(),
  };
}

describe('v2 XP Curves, Tiers, Transformations & Starter State', () => {
  it('computes Overall (100 * L^0.54) and Attribute (25 * L^0.54) curves', () => {
    expect(xpRequiredForLevel(1)).toBe(100);
    expect(xpRequiredForLevel(10)).toBe(Math.round(100 * Math.pow(10, 0.54)));
    expect(xpRequiredForAttributeLevel(1)).toBe(25);
    expect(xpRequiredForAttributeLevel(10)).toBe(Math.round(25 * Math.pow(10, 0.54)));
    expect(xpRequiredForLevel(50)).toBeGreaterThan(xpRequiredForLevel(10));
    expect(xpRequiredForAttributeLevel(50)).toBeGreaterThan(xpRequiredForAttributeLevel(10));
  });

  it('gates 5 physique tiers cleanly at Lv 1/10/20/35/50', () => {
    expect(getPhysiqueTier(1).tier).toBe(1);
    expect(getPhysiqueTier(9).tier).toBe(1);
    expect(getPhysiqueTier(10).tier).toBe(2);
    expect(getPhysiqueTier(20).tier).toBe(3);
    expect(getPhysiqueTier(35).tier).toBe(4);
    expect(getPhysiqueTier(50).tier).toBe(5);
    expect(getPhysiqueTier(120).tier).toBe(5);
  });

  it('unlocks forms at Lv 50/75/100/150 and Overdrive every 25 levels from 175+ for all 4 lineages', () => {
    const lineages: LineageId[] = ['primal', 'cyber', 'veridian', 'frost'];
    expect(LINEAGE_LIST.map((l) => l.id)).toEqual(lineages);
    for (const lineage of lineages) {
      expect(getUnlockedTransformations(lineage, 1)).toHaveLength(1);
      expect(getUnlockedTransformations(lineage, 49)).toHaveLength(1);
      expect(getUnlockedTransformations(lineage, 50)).toHaveLength(2);
      expect(getUnlockedTransformations(lineage, 75)).toHaveLength(3);
      expect(getUnlockedTransformations(lineage, 100)).toHaveLength(4);
      expect(getUnlockedTransformations(lineage, 150)).toHaveLength(5);
      expect(getUnlockedTransformations(lineage, 175)).toHaveLength(6);
      expect(getUnlockedTransformations(lineage, 200)).toHaveLength(7);
      expect(getUnlockedTransformations(lineage, 200)[6].overdriveGrade).toBe(2);
    }
  });

  it('initializes tight v2 starter state with exact 48 keys, Lv 1 all stats, 0 BP/Zeni/Beans, 6-slot shop', () => {
    const f = makeFighter('cyber');
    expect(Object.keys(f)).toHaveLength(48);
    expect(f.schemaVersion).toBe(2);
    expect(f.level).toBe(1);
    expect(f.attributes.str.level).toBe(1);
    expect(f.attributes.spd.level).toBe(1);
    expect(f.attributes.end.level).toBe(1);
    expect(f.attributes.ki.level).toBe(1);
    expect(f.battlePoints).toBe(0);
    expect(f.zeni).toBe(0);
    expect(f.recoveryBeans).toBe(0);
    expect(f.equippedMoves).toHaveLength(1);
    expect(f.capsuleShop?.offers).toHaveLength(6);
    expect(f.capsuleShop?.offers.some((o) => o.kind === 'bean')).toBe(false);
    expect(f.activeBattle).toBeNull();
  });
});

describe('v2 Workout Modalities, Tapers, Floor, PR Auto-Promotion & Lineage XP', () => {
  it('splits all 7 modalities accurately including leg 50% SPD caveat and dead_hang -> static_hold/END', () => {
    expect(getModalityAttributeSplit('weighted', false)).toEqual({ str: 1 });
    expect(getModalityAttributeSplit('weighted', true)).toEqual({ str: 0.5, spd: 0.5 });
    expect(getModalityAttributeSplit('bodyweight', false)).toEqual({ str: 0.5, end: 0.5 });
    expect(getModalityAttributeSplit('bodyweight', true)).toEqual({ spd: 0.5, str: 0.25, end: 0.25 });
    expect(getModalityAttributeSplit('static_hold', false)).toEqual({ end: 1 });
    expect(getModalityAttributeSplit('static_hold', true)).toEqual({ end: 0.5, spd: 0.5 });
    expect(getModalityAttributeSplit('weighted_hold', false)).toEqual({ str: 0.5, end: 0.5 });
    expect(getModalityAttributeSplit('weighted_hold', true)).toEqual({ spd: 0.5, str: 0.25, end: 0.25 });
    expect(getModalityAttributeSplit('cardio_distance', false)).toEqual({ spd: 1 });
    expect(getModalityAttributeSplit('cardio_timed', false)).toEqual({ spd: 0.5, end: 0.5 });
    expect(getModalityAttributeSplit('mobility_yoga', false)).toEqual({ ki: 1 });

    const deadHang = EXERCISE_LIBRARY.find((e) => e.id === 'dead_hang');
    expect(deadHang).toBeDefined();
    expect(deadHang?.modality).toBe('static_hold');
    expect(deadHang?.isLegExercise).toBe(false);
  });

  it('applies daily set taper (8 for 1-16, 3 for 17-25, 0 for 26+) and cardio/mobility caps', () => {
    const f = makeFighter('frost'); // neutral on STR/KI, +END/-SPD
    const res1 = calculateWorkoutRewards({
      fighter: f,
      exercises: [makeExercise({ modality: 'weighted', sets: 28, weightLbs: 100, reps: 5 })],
      pastWorkouts: [],
      durationSec: 3600,
      nowMs: BASE_MS,
      rng: () => 0.5,
    });
    // 16*8 + 9*3 + 3*0 = 128 + 27 = 155 raw
    expect(res1.rawXpTotal).toBe(155);
    expect(res1.floorScaled).toBe(false);
    expect(res1.updatedFighter.workingSetsToday).toBe(28);

    // Cardio: 40 min -> 160 uncapped, capped at 120/day
    const cardioRes = calculateWorkoutRewards({
      fighter: makeFighter('primal'),
      exercises: [makeExercise({ modality: 'cardio_timed', sets: 1, durationSec: 2400 })],
      pastWorkouts: [],
      durationSec: 2400,
      nowMs: BASE_MS,
      rng: () => 0.5,
    });
    expect(cardioRes.rawXpTotal).toBe(120);
    expect(cardioRes.updatedFighter.cardioXpToday).toBe(120);

    // Mobility: 30 min -> 120 uncapped, capped at 100/day
    const mobRes = calculateWorkoutRewards({
      fighter: makeFighter('cyber'),
      exercises: [makeExercise({ modality: 'mobility_yoga', sets: 1, durationSec: 1800 })],
      pastWorkouts: [],
      durationSec: 1800,
      nowMs: BASE_MS,
      rng: () => 0.5,
    });
    expect(mobRes.rawXpTotal).toBe(100);
    expect(mobRes.updatedFighter.mobilityXpToday).toBe(100);
  });

  it('scales qualifying sessions up to 100 XP floor preserving multi-attribute ratios', () => {
    const f = makeFighter('frost'); // STR/KI neutral -> 50/50 split on mobility + weighted stays exact
    const res = calculateWorkoutRewards({
      fighter: f,
      exercises: [
        makeExercise({ modality: 'weighted', sets: 2, weightLbs: 100, reps: 5 }), // 16 raw STR
        makeExercise({ modality: 'mobility_yoga', sets: 1, durationSec: 240 }), // 16 raw KI
      ],
      pastWorkouts: [],
      durationSec: 16 * 60, // passes mixed 15m gate
      nowMs: BASE_MS,
      rng: () => 0.5,
    });
    expect(res.isValidSession).toBe(true);
    expect(res.floorScaled).toBe(true);
    expect(res.attributeXpGains.str).toBe(50);
    expect(res.attributeXpGains.ki).toBe(50);
    expect(res.xpEarned).toBe(100); // 1:1 feed to Overall
  });

  it('auto-promotes sub-gate sessions with >=1 PR and awards +15 standard / +30 Primal PR XP uncapped', () => {
    const past = [
      makePastWorkout([
        makeExercise({ exerciseId: 'bench_press', name: 'Bench', modality: 'weighted', sets: 1, weightLbs: 135, reps: 5 }),
      ]),
    ];
    const primalRes = calculateWorkoutRewards({
      fighter: makeFighter('primal'),
      exercises: [
        makeExercise({ exerciseId: 'bench_press', name: 'Bench', modality: 'weighted', sets: 1, weightLbs: 185, reps: 5 }),
      ],
      pastWorkouts: past,
      durationSec: 300, // under 15m and only 1 set
      nowMs: BASE_MS,
      rng: () => 0.5,
    });
    expect(primalRes.prPromoted).toBe(true);
    expect(primalRes.isValidSession).toBe(true);
    expect(primalRes.prBonusXp).toBe(30);
    // Floor raises 8 -> 100, +30 PR = 130 raw STR, Primal +25% STR = 163
    expect(primalRes.attributeXpGains.str).toBe(Math.round(130 * 1.25));
    expect(primalRes.xpEarned).toBe(primalRes.attributeXpGains.str);

    const frostRes = calculateWorkoutRewards({
      fighter: makeFighter('frost'),
      exercises: [
        makeExercise({ exerciseId: 'bench_press', name: 'Bench', modality: 'weighted', sets: 1, weightLbs: 185, reps: 5 }),
      ],
      pastWorkouts: past,
      durationSec: 300,
      nowMs: BASE_MS,
      rng: () => 0.5,
    });
    expect(frostRes.prBonusXp).toBe(15);
    expect(frostRes.attributeXpGains.str).toBe(115);
  });

  it('activates 1.25x Normal Streak after 1 full Weekly Target and grants 0 workout Zeni', () => {
    let f = makeFighter('primal', { weeklyTarget: 2, weeklyBoard: { weekKey: '2026-W49', targetSlots: 2, unlockedSlots: 0 } });
    const ex = [makeExercise({ modality: 'weighted', sets: 3, weightLbs: 100, reps: 5 })];
    const r1 = calculateWorkoutRewards({ fighter: f, exercises: ex, pastWorkouts: [], durationSec: 1200, nowMs: BASE_MS, rng: () => 0.5 });
    expect(r1.bpEarned).toBe(100);
    expect(r1.updatedFighter.zeni).toBe(0);
    expect(r1.updatedFighter.streakActive).toBe(false);
    expect(r1.unlockedEncounter).not.toBeNull();

    f = r1.updatedFighter;
    const r2 = calculateWorkoutRewards({ fighter: f, exercises: ex, pastWorkouts: [], durationSec: 1200, nowMs: BASE_MS + 3600000, rng: () => 0.5 });
    expect(r2.updatedFighter.streakActive).toBe(true);
    expect(r2.updatedFighter.streakWeeks).toBe(1);
    expect(r2.bpEarned).toBe(125);
    expect(r2.streakMultiplier).toBe(1.25);
  });
});

describe('v2 Decay, Zenkai Recovery, Beans & Lineage Switching', () => {
  it('ticks -1 Lv across all 4 attrs and Overall every 24h (48h Veridian) without double-ticking', () => {
    const trained = makeFighter('primal', {
      level: 10,
      peakLevel: 10,
      currentXp: 90,
      attributes: {
        str: { level: 8, currentXp: 20, peakLevel: 8 },
        spd: { level: 7, currentXp: 15, peakLevel: 7 },
        end: { level: 6, currentXp: 10, peakLevel: 6 },
        ki: { level: 5, currentXp: 5, peakLevel: 5 },
      },
      streakActive: true,
      streakWeeks: 2,
      zenkaiActive: true,
    });

    // 72h + 24h = 96h overdue -> 1 tick
    const d1 = evaluateFighterDecay(trained, BASE_MS + 96 * 3600000);
    expect(d1.status).toBe('decaying');
    expect(d1.levelsLost).toBe(1);
    expect(d1.streakReset).toBe(true);
    expect(d1.updatedFighter.level).toBe(9);
    expect(d1.updatedFighter.currentXp).toBe(0);
    expect(d1.updatedFighter.attributes.str.level).toBe(7);
    expect(d1.updatedFighter.attributes.str.currentXp).toBe(0);
    expect(d1.updatedFighter.attributes.ki.level).toBe(4);
    expect(d1.updatedFighter.zenkaiActive).toBe(false);
    expect(d1.updatedFighter.peakLevel).toBe(10);

    // Re-evaluating at same timestamp must NOT double-tick
    const d1Repeat = evaluateFighterDecay(d1.updatedFighter, BASE_MS + 96 * 3600000);
    expect(d1Repeat.levelsLost).toBe(0);
    expect(d1Repeat.updatedFighter.level).toBe(9);

    // Veridian at 96h (24h past grace) -> 0 ticks (needs 48h past grace = 120h)
    const veridian = { ...trained, lineage: 'veridian' as const };
    const vEarly = evaluateFighterDecay(veridian, BASE_MS + 96 * 3600000);
    expect(vEarly.levelsLost).toBe(0);
    const vLate = evaluateFighterDecay(veridian, BASE_MS + 120 * 3600000);
    expect(vLate.levelsLost).toBe(1);
  });

  it('activates Zenkai 2x XP strictly on below-peak attributes and keeps peaks intact', () => {
    const recovering = makeFighter('frost', {
      level: 8,
      peakLevel: 12,
      streakActive: false,
      zenkaiActive: false,
      attributes: {
        str: { level: 5, currentXp: 0, peakLevel: 9 }, // below peak -> 2x XP
        spd: { level: 5, currentXp: 0, peakLevel: 5 }, // at peak -> 1x XP
        end: { level: 5, currentXp: 0, peakLevel: 5 },
        ki: { level: 5, currentXp: 0, peakLevel: 5 }, // at peak -> 1x XP
      },
    });
    const res = calculateWorkoutRewards({
      fighter: recovering,
      exercises: [
        makeExercise({ modality: 'weighted', sets: 3, weightLbs: 100, reps: 5 }), // 24 raw STR
        makeExercise({ modality: 'mobility_yoga', sets: 1, durationSec: 600 }), // 40 raw KI
      ],
      pastWorkouts: [],
      durationSec: 1800,
      nowMs: BASE_MS,
      rng: () => 0.5,
    });
    expect(res.zenkaiApplied).toBe(true);
    expect(res.bpEarned).toBe(125);
    expect(res.updatedFighter.zenkaiActive).toBe(true); // stays active while below peak!
    // STR raw scaled to floor: 24/64 * 100 = 37.5, * 2.0 Zenkai = 75
    // KI raw scaled to floor: 40/64 * 100 = 62.5, * 1.0 (at peak) = 63
    expect(res.attributeXpGains.str).toBe(75);
    expect(res.attributeXpGains.ki).toBe(63);
    expect(res.updatedFighter.peakLevel).toBe(12);
    expect(res.updatedFighter.attributes.str.peakLevel).toBe(9);
  });

  it('caps Recovery Bean shields at 3 active stacks (+72h) and switches Lineage for 3,000 Zeni', () => {
    let f = makeFighter('primal', { recoveryBeans: 4, zeni: 3500, level: 25, peakLevel: 28, defeatedBossIds: ['boss_1'] });
    const b1 = applyRecoveryBean(f, BASE_MS);
    expect(b1.ok).toBe(true);
    if (!b1.ok) return;
    f = b1.updatedFighter;

    const b2 = applyRecoveryBean(f, BASE_MS);
    expect(b2.ok).toBe(true);
    if (!b2.ok) return;
    f = b2.updatedFighter;

    const b3 = applyRecoveryBean(f, BASE_MS);
    expect(b3.ok).toBe(true);
    if (!b3.ok) return;
    expect(b3.activeStacks).toBe(3);
    f = b3.updatedFighter;

    const b4 = applyRecoveryBean(f, BASE_MS);
    expect(b4.ok).toBe(false);

    const switched = switchFighterLineage(f, 'veridian', BASE_MS);
    expect(switched.ok).toBe(true);
    if (!switched.ok) return;
    expect(switched.updatedFighter.lineage).toBe('veridian');
    expect(switched.updatedFighter.zeni).toBe(500);
    expect(switched.updatedFighter.level).toBe(25);
    expect(switched.updatedFighter.peakLevel).toBe(28);
    expect(switched.updatedFighter.defeatedBossIds).toEqual(['boss_1']);
    expect(switched.updatedFighter.equippedMoves).not.toEqual(f.equippedMoves);
  });
});

describe('v2 Catalog & Saga Boss Integrity', () => {
  it('contains 4 lineages × 4 hair styles, 5 synced Saga Bosses, and valid starter routines', () => {
    for (const l of ['primal', 'cyber', 'veridian', 'frost'] as LineageId[]) {
      expect(getHairStylesForLineage(l)).toHaveLength(4);
    }
    expect(SAGA_BOSSES).toHaveLength(5);
    const cosmeticIds = new Set(COSMETIC_CATALOG.map((c) => c.id));
    const equipIds = new Set(ACTIVE_EQUIPMENT_CATALOG.map((e) => e.id));
    const techIds = new Set(TECHNIQUES_CATALOG.map((t) => t.id));
    for (const boss of SAGA_BOSSES) {
      expect(cosmeticIds.has(boss.droppedCosmeticId)).toBe(true);
      expect(equipIds.has(boss.droppedEquipmentId)).toBe(true);
      expect(techIds.has(boss.droppedMoveId)).toBe(true);
    }
    expect(STARTER_ROUTINES.length).toBeGreaterThanOrEqual(3);
  });
});
