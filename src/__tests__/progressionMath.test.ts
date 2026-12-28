import { describe, expect, it } from 'vitest';
import {
  calculateStreakMultiplier,
  calculateWorkoutRewards,
  createInitialFighter,
  DAILY_BP_CAP,
  evaluateFighterDecay,
  getPhysiqueTier,
  getUnlockedTransformations,
  STARTER_APPEARANCE,
  xpRequiredForLevel,
} from '../utils/progressionMath';
import { COSMETIC_CATALOG, SIGNATURE_MOVES } from '../data/cosmeticsCatalog';
import { EXERCISE_LIBRARY, STARTER_ROUTINES } from '../data/exerciseLibrary';
import { SAGA_BOSSES } from '../data/sagaBosses';
import { LineageId, LoggedExercise } from '../types/game';

function makeWorkoutExercises(workingSetCount: number, weightLbs = 135, reps = 10): LoggedExercise[] {
  return [
    {
      exerciseId: 'bench_press',
      name: 'Barbell Bench Press',
      category: 'Chest',
      format: 'weighted',
      statAffinity: 'str',
      sets: Array.from({ length: workingSetCount }, (_, idx) => ({
        id: `s_${idx}`,
        tag: 'working' as const,
        completed: true,
        weightLbs,
        reps,
        durationSec: 0,
        distanceMiles: 0,
        rpe: 8,
      })),
    },
  ];
}

describe('HyperGravity Progression Math', () => {
  it('computes classic RPG power curve starting at 100 XP for Lv 1 -> 2', () => {
    expect(xpRequiredForLevel(1)).toBe(100);
    expect(xpRequiredForLevel(10)).toBeGreaterThan(xpRequiredForLevel(1));
    expect(xpRequiredForLevel(50)).toBeGreaterThan(xpRequiredForLevel(10));
    expect(xpRequiredForLevel(100)).toBeGreaterThan(xpRequiredForLevel(50));

    let totalTo100 = 0;
    for (let lv = 1; lv < 100; lv++) {
      totalTo100 += xpRequiredForLevel(lv);
    }
    // ~2 years at 5 workouts/week with 1.5x streak (150 XP/workout => ~520 workouts)
    const workoutsNeeded = totalTo100 / 150;
    expect(workoutsNeeded).toBeGreaterThan(450);
    expect(workoutsNeeded).toBeLessThan(600);
  });

  it('gates 5 physique tiers cleanly by level', () => {
    expect(getPhysiqueTier(1).tier).toBe(1);
    expect(getPhysiqueTier(9).tier).toBe(1);
    expect(getPhysiqueTier(10).tier).toBe(2);
    expect(getPhysiqueTier(20).tier).toBe(3);
    expect(getPhysiqueTier(35).tier).toBe(4);
    expect(getPhysiqueTier(50).tier).toBe(5);
    expect(getPhysiqueTier(120).tier).toBe(5);
  });

  it('unlocks lineage forms at Lv 50/75/100/150 and infinite Overdrive Grades from Lv 175+', () => {
    const lineages: LineageId[] = ['primal', 'terran', 'veridian', 'cyber', 'frost'];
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

  it('applies streak multiplier caps and Cyber lineage bonus', () => {
    expect(calculateStreakMultiplier(0, 'primal')).toBe(1);
    expect(calculateStreakMultiplier(5, 'primal')).toBe(1.5);
    expect(calculateStreakMultiplier(12, 'primal')).toBe(1.5);
    expect(calculateStreakMultiplier(5, 'cyber')).toBe(1.55);
  });
});

describe('Rust Decay & Zenkai Recovery', () => {
  const baseMs = Date.UTC(2026, 11, 1, 12, 0, 0);

  it('keeps active fighters safe within 72h (84h for Veridian)', () => {
    const primal = createInitialFighter({
      uid: 'u1',
      name: 'Kael',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
      nowMs: baseMs,
    });
    expect(evaluateFighterDecay(primal, baseMs + 48 * 3600000).status).toBe('active');
    expect(evaluateFighterDecay(primal, baseMs + 73 * 3600000).isRusty).toBe(true);

    const veridian = createInitialFighter({
      uid: 'u2',
      name: 'Soren',
      lineage: 'veridian',
      appearance: STARTER_APPEARANCE.veridian,
      weeklyTarget: 4,
      nowMs: baseMs,
    });
    expect(evaluateFighterDecay(veridian, baseMs + 78 * 3600000).status).toBe('active');
    expect(evaluateFighterDecay(veridian, baseMs + 85 * 3600000).isRusty).toBe(true);
  });

  it('honors Recovery Bean decay freeze shield', () => {
    const fighter = createInitialFighter({
      uid: 'u1',
      name: 'Kael',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
      nowMs: baseMs,
    });
    fighter.decayFreezeUntilMs = baseMs + 48 * 3600000;
    const evalRes = evaluateFighterDecay(fighter, baseMs + 36 * 3600000);
    expect(evalRes.status).toBe('frozen');
    expect(evalRes.isRusty).toBe(false);
    expect(evalRes.xpDrained).toBe(0);
  });

  it('drains XP, drops transformation to base, de-levels, and activates Zenkai on long idle', () => {
    const fighter = createInitialFighter({
      uid: 'u1',
      name: 'Kael',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
      nowMs: baseMs,
    });
    fighter.level = 52;
    fighter.peakLevel = 52;
    fighter.currentXp = 20;
    fighter.activeFormIndex = 1;
    fighter.streakWeeks = 4;

    const evalRes = evaluateFighterDecay(fighter, baseMs + 8 * 86400000);
    expect(evalRes.status).toBe('heavy_decay');
    expect(evalRes.streakReset).toBe(true);
    expect(evalRes.formDroppedToBase).toBe(true);
    expect(evalRes.xpDrained).toBeGreaterThan(0);
    expect(evalRes.levelsLost).toBeGreaterThan(0);
    expect(evalRes.updatedFighter.level).toBeLessThan(52);
    expect(evalRes.updatedFighter.activeFormIndex).toBe(0);
    expect(evalRes.updatedFighter.zenkaiActive).toBe(true);
  });
});

describe('Workout Rewards & Catalog Integrity', () => {
  it('levels a Day-1 fighter from Lv 1 to Lv 2 on a valid 3+ working-set session', () => {
    const fighter = createInitialFighter({
      uid: 'u1',
      name: 'Nova',
      lineage: 'terran',
      appearance: STARTER_APPEARANCE.terran,
      weeklyTarget: 4,
      nowMs: Date.UTC(2026, 11, 10, 12, 0, 0),
    });
    const reward = calculateWorkoutRewards({
      fighter,
      exercises: makeWorkoutExercises(3),
      pastWorkouts: [],
      durationSec: 1800,
      nowMs: Date.UTC(2026, 11, 10, 12, 30, 0),
    });
    expect(reward.isValidSession).toBe(true);
    expect(reward.xpEarned).toBeGreaterThanOrEqual(100);
    expect(reward.levelAfter).toBeGreaterThanOrEqual(2);
    expect(reward.bpEarned).toBe(100);
    expect(reward.zeniEarned).toBeGreaterThan(0);
  });

  it('rejects < 3 working sets from full BP session status', () => {
    const fighter = createInitialFighter({
      uid: 'u1',
      name: 'Nova',
      lineage: 'terran',
      appearance: STARTER_APPEARANCE.terran,
      weeklyTarget: 4,
    });
    const reward = calculateWorkoutRewards({
      fighter,
      exercises: makeWorkoutExercises(2),
      pastWorkouts: [],
      durationSec: 300,
    });
    expect(reward.isValidSession).toBe(false);
    expect(reward.bpEarned).toBe(0);
  });

  it('enforces daily BP cap of 1000 workouts and detects PR Limit Breakers', () => {
    expect(DAILY_BP_CAP).toBe(1000);
    const nowMs = Date.UTC(2026, 11, 10, 18, 0, 0);
    const fighter = createInitialFighter({
      uid: 'u1',
      name: 'Kael',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
      nowMs,
    });
    const first = calculateWorkoutRewards({
      fighter,
      exercises: makeWorkoutExercises(4, 135, 10),
      pastWorkouts: [],
      durationSec: 1800,
      nowMs,
    });
    expect(first.bpEarned).toBe(100);
    expect(first.bpCappedToday).toBe(false);
    expect(first.updatedFighter.bpWorkoutsToday).toBe(1);

    const priorSession = {
      id: 'w1',
      ownerId: 'u1',
      routineName: 'First',
      durationSec: 1800,
      workingSetsCount: 4,
      cardioMinutes: 0,
      totalVolumeLbs: 5400,
      prCount: 0,
      isValidSession: true,
      xpEarned: first.xpEarned,
      bpEarned: 100,
      zeniEarned: first.zeniEarned,
      streakMultiplier: 1,
      zenkaiApplied: false,
      levelBefore: 1,
      levelAfter: first.levelAfter,
      powerLevelAfter: first.powerLevelAfter,
      exercises: makeWorkoutExercises(4, 135, 10),
      prHighlights: [],
      completedAtMs: nowMs,
      createdAt: new Date(nowMs).toISOString(),
    };

    const second = calculateWorkoutRewards({
      fighter: first.updatedFighter,
      exercises: makeWorkoutExercises(4, 155, 10),
      pastWorkouts: [priorSession],
      durationSec: 1800,
      nowMs: nowMs + 3600000,
    });
    expect(second.prHighlights.length).toBe(1);
    expect(second.prBonusXp).toBeGreaterThan(0);
    expect(second.bpEarned).toBeGreaterThanOrEqual(100);
    expect(second.bpCappedToday).toBe(false);
    expect(second.updatedFighter.bpWorkoutsToday).toBe(2);

    // Third workout on the same day still awards BP because cap is 1000
    const third = calculateWorkoutRewards({
      fighter: second.updatedFighter,
      exercises: makeWorkoutExercises(4, 160, 10),
      pastWorkouts: [priorSession],
      durationSec: 1800,
      nowMs: nowMs + 7200000,
    });
    expect(third.bpCappedToday).toBe(false);
    expect(third.bpEarned).toBeGreaterThanOrEqual(100);
    expect(third.updatedFighter.bpWorkoutsToday).toBe(3);

    // When the 1000 cap is reached, further workouts are capped
    const cappedFighter = {
      ...second.updatedFighter,
      bpWorkoutsToday: DAILY_BP_CAP,
    };
    const cappedResult = calculateWorkoutRewards({
      fighter: cappedFighter,
      exercises: makeWorkoutExercises(4, 160, 10),
      pastWorkouts: [priorSession],
      durationSec: 1800,
      nowMs: nowMs + 7200000,
    });
    expect(cappedResult.bpCappedToday).toBe(true);
    expect(cappedResult.bpEarned).toBe(0);
    expect(cappedResult.updatedFighter.bpWorkoutsToday).toBe(DAILY_BP_CAP);
  });

  it('ships complete, unique cosmetic, move, exercise, routine, and boss catalogs', () => {
    expect(COSMETIC_CATALOG).toHaveLength(42);
    expect(SIGNATURE_MOVES).toHaveLength(8);
    expect(SIGNATURE_MOVES.every((m) => m.bpCost > 0)).toBe(true);
    expect(EXERCISE_LIBRARY).toHaveLength(36);
    expect(STARTER_ROUTINES).toHaveLength(7);
    expect(SAGA_BOSSES).toHaveLength(5);
  });

  it('keeps all Saga Boss trophy cosmetic and move names synchronized with the canonical catalog', () => {
    for (const boss of SAGA_BOSSES) {
      const cosmetic = COSMETIC_CATALOG.find((c) => c.id === boss.droppedCosmeticId);
      const move = SIGNATURE_MOVES.find((m) => m.id === boss.droppedMoveId);
      expect(cosmetic, `missing cosmetic ${boss.droppedCosmeticId}`).toBeDefined();
      expect(move, `missing move ${boss.droppedMoveId}`).toBeDefined();
      expect(boss.droppedCosmeticName).toBe(cosmetic!.name);
      expect(boss.droppedMoveName).toBe(move!.name);
    }
  });
});
