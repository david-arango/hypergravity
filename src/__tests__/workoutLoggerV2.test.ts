import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorkoutPowerUpModal } from '../components/workout/WorkoutPowerUpModal';
import { WeeklyGoalBoard } from '../components/workout/WeeklyGoalBoard';
import { RadarHub } from '../components/battle/RadarHub';
import { hasActionableEncounter } from '../utils/encounterEngine';
import {
  evaluateLiveSessionGate,
  hydrateTemplateExercises,
} from '../utils/workoutHydration';
import {
  calculateWorkoutRewards,
  createInitialFighter,
  STARTER_APPEARANCE,
} from '../utils/progressionMath';
import { LoggedExercise, RoutineExerciseTemplate, WorkoutSession } from '../types/game';

const BASE_MS = Date.UTC(2026, 11, 2, 12, 0, 0);

function makePastWorkout(exercises: LoggedExercise[], completedAtMs: number): WorkoutSession {
  return {
    id: `w_${completedAtMs}`,
    ownerId: 'u_1',
    routineName: 'Prev',
    durationSec: 1800,
    workingSetsCount: 3,
    cardioMinutes: 0,
    mobilityMinutes: 0,
    totalVolumeLbs: 3000,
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
    powerLevelAfter: 120,
    exercises,
    prHighlights: [],
    completedAtMs,
    createdAt: new Date(completedAtMs).toISOString(),
  };
}

describe('v2 Workout Logger Hydration & Gates', () => {
  it('preserves restSeconds and auto-fills most recent completed working weights/reps', () => {
    const templates: RoutineExerciseTemplate[] = [
      {
        exerciseId: 'bench_press',
        name: 'Barbell Bench Press',
        category: 'Chest',
        format: 'weighted',
        modality: 'weighted',
        isLegExercise: false,
        targetSets: 3,
        targetReps: 8,
        targetDurationSec: 0,
        targetDistanceMiles: 0,
        restSeconds: 150,
      },
      {
        exerciseId: 'plank',
        name: 'Plank',
        category: 'Core',
        format: 'timed',
        modality: 'static_hold',
        isLegExercise: false,
        targetSets: 2,
        targetReps: 0,
        targetDurationSec: 60,
        targetDistanceMiles: 0,
        restSeconds: 30,
      },
    ];

    const older = makePastWorkout(
      [
        {
          exerciseId: 'bench_press',
          name: 'Barbell Bench Press',
          category: 'Chest',
          format: 'weighted',
          modality: 'weighted',
          isLegExercise: false,
          sets: [
            { id: 'old1', tag: 'working', completed: true, weightLbs: 135, reps: 10, durationSec: 0, distanceMiles: 0, rpe: 8 },
          ],
        },
      ],
      BASE_MS - 172800000
    );

    const newer = makePastWorkout(
      [
        {
          exerciseId: 'bench_press',
          name: 'Barbell Bench Press',
          category: 'Chest',
          format: 'weighted',
          modality: 'weighted',
          isLegExercise: false,
          sets: [
            { id: 'w1', tag: 'warmup', completed: true, weightLbs: 95, reps: 10, durationSec: 0, distanceMiles: 0, rpe: 5 },
            { id: 'n1', tag: 'working', completed: true, weightLbs: 185, reps: 6, durationSec: 0, distanceMiles: 0, rpe: 9 },
            { id: 'n2', tag: 'working', completed: true, weightLbs: 185, reps: 5, durationSec: 0, distanceMiles: 0, rpe: 9.5 },
          ],
        },
      ],
      BASE_MS - 86400000
    );

    const hydrated = hydrateTemplateExercises(templates, [older, newer]);
    expect(hydrated[0].restSeconds).toBe(150);
    expect(hydrated[0].sets).toHaveLength(3);
    expect(hydrated[0].sets[0].weightLbs).toBe(185);
    expect(hydrated[0].sets[0].reps).toBe(6);
    expect(hydrated[0].sets[1].weightLbs).toBe(185);
    expect(hydrated[0].sets[1].reps).toBe(5);
    expect(hydrated[0].sets[2].weightLbs).toBe(185); // falls back to last working set
    expect(hydrated[0].sets[2].completed).toBe(false);

    expect(hydrated[1].restSeconds).toBe(30);
    expect(hydrated[1].sets).toHaveLength(2);
    expect(hydrated[1].sets[0].durationSec).toBe(60);
  });

  it('evaluates mixed-modality 15m gate, No XP/BP state, and PR Auto-Promotion accurately', () => {
    const shortWarmupOnly: LoggedExercise[] = [
      {
        exerciseId: 'bench_press',
        name: 'Bench',
        category: 'Chest',
        format: 'weighted',
        modality: 'weighted',
        isLegExercise: false,
        sets: [
          { id: 's1', tag: 'warmup', completed: true, weightLbs: 95, reps: 10, durationSec: 0, distanceMiles: 0, rpe: 5 },
        ],
      },
    ];
    expect(
      evaluateLiveSessionGate({ exercises: shortWarmupOnly, elapsedSec: 1200, hasAnyPr: false }).isValid
    ).toBe(false);

    const mixedValid: LoggedExercise[] = [
      {
        exerciseId: 'bench_press',
        name: 'Bench',
        category: 'Chest',
        format: 'weighted',
        modality: 'weighted',
        isLegExercise: false,
        sets: [
          { id: 's1', tag: 'working', completed: true, weightLbs: 155, reps: 8, durationSec: 0, distanceMiles: 0, rpe: 8 },
        ],
      },
      {
        exerciseId: 'yoga_flow',
        name: 'Yoga',
        category: 'Core',
        format: 'timed',
        modality: 'mobility_yoga',
        isLegExercise: false,
        sets: [
          { id: 's2', tag: 'working', completed: true, weightLbs: 0, reps: 0, durationSec: 300, distanceMiles: 0, rpe: 5 },
        ],
      },
    ];
    const mixedGate = evaluateLiveSessionGate({ exercises: mixedValid, elapsedSec: 15 * 60, hasAnyPr: false });
    expect(mixedGate.passesSingleModality).toBe(false);
    expect(mixedGate.passesMixedGate).toBe(true);
    expect(mixedGate.isValid).toBe(true);

    const promotedGate = evaluateLiveSessionGate({ exercises: mixedValid, elapsedSec: 300, hasAnyPr: true });
    expect(promotedGate.passesMixedGate).toBe(false);
    expect(promotedGate.prPromoted).toBe(true);
    expect(promotedGate.isValid).toBe(true);
  });

  it('reveals one Weekly Goal Board encounter per qualifying session up to targetSlots', () => {
    let fighter = createInitialFighter({
      uid: 'u_board',
      name: 'Goku',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 2,
      nowMs: BASE_MS,
    });
    const ex: LoggedExercise[] = [
      {
        exerciseId: 'squat',
        name: 'Back Squat',
        category: 'Legs',
        format: 'weighted',
        modality: 'weighted',
        isLegExercise: true,
        sets: Array.from({ length: 3 }, (_, i) => ({
          id: `s${i}`,
          tag: 'working' as const,
          completed: true,
          weightLbs: 225,
          reps: 5,
          durationSec: 0,
          distanceMiles: 0,
          rpe: 8,
        })),
      },
    ];

    const r1 = calculateWorkoutRewards({ fighter, exercises: ex, pastWorkouts: [], durationSec: 1200, nowMs: BASE_MS, rng: () => 0.1 });
    expect(r1.unlockedEncounter).not.toBeNull();
    expect(r1.updatedFighter.weeklyBoard.unlockedSlots).toBe(1);
    expect(r1.updatedFighter.activeEncounters).toHaveLength(1);
    fighter = r1.updatedFighter;

    const r2 = calculateWorkoutRewards({ fighter, exercises: ex, pastWorkouts: [], durationSec: 1200, nowMs: BASE_MS + 3600000, rng: () => 0.99 });
    expect(r2.unlockedEncounter).not.toBeNull();
    expect(r2.updatedFighter.weeklyBoard.unlockedSlots).toBe(2);
    expect(r2.updatedFighter.activeEncounters).toHaveLength(2);
    fighter = r2.updatedFighter;

    // 3rd session in same week does not exceed targetSlots
    const r3 = calculateWorkoutRewards({ fighter, exercises: ex, pastWorkouts: [], durationSec: 1200, nowMs: BASE_MS + 7200000, rng: () => 0.5 });
    expect(r3.unlockedEncounter).toBeNull();
    expect(r3.updatedFighter.weeklyBoard.unlockedSlots).toBe(2);
    expect(r3.updatedFighter.activeEncounters).toHaveLength(2);
  });

  it('cleans up Gym WorkoutPowerUpModal, WeeklyGoalBoard, and RadarHub badges', () => {
    const fighter = {
      ...createInitialFighter({
        uid: 'u_gym_radar',
        name: 'Nova',
        lineage: 'cyber',
        appearance: STARTER_APPEARANCE.cyber,
        weeklyTarget: 3,
        nowMs: BASE_MS,
      }),
      battlePoints: 500,
    };
    const ex: LoggedExercise[] = [
      {
        exerciseId: 'squat',
        name: 'Back Squat',
        category: 'Legs',
        format: 'weighted',
        modality: 'weighted',
        isLegExercise: true,
        sets: [
          { id: 's1', tag: 'working', completed: true, weightLbs: 225, reps: 5, durationSec: 0, distanceMiles: 0, rpe: 8 },
        ],
      },
    ];
    const reward = calculateWorkoutRewards({
      fighter,
      exercises: ex,
      pastWorkouts: [],
      durationSec: 1200,
      nowMs: BASE_MS,
      rng: () => 0.1,
    });

    // No pending encounter on a fresh 500 BP fighter (blue dot bug regression guard)
    expect((fighter.activeEncounters || []).filter(hasActionableEncounter)).toHaveLength(0);

    const modalHtml = renderToStaticMarkup(
      React.createElement(WorkoutPowerUpModal, {
        fighter: reward.updatedFighter,
        reward,
        onClose: () => {},
        onOpenRadar: () => {},
      })
    );
    expect(modalHtml).not.toContain('Open Radar');

    const boardHtml = renderToStaticMarkup(
      React.createElement(WeeklyGoalBoard, {
        fighter: reward.updatedFighter,
        onOpenRadar: () => {},
        nowMs: BASE_MS,
      })
    );
    expect(boardHtml).toContain('var(--accent-sky)');
    expect(boardHtml).not.toContain('>Open Radar<');
    expect(boardHtml).toContain('Go to Radar');

    const radarHtml = renderToStaticMarkup(
      React.createElement(RadarHub, {
        fighter: reward.updatedFighter,
        battleLogs: [],
        onStartProceduralEncounter: () => {},
        onFleeProceduralEncounter: () => {},
        onOpenMerchant: () => {},
        onDismissMerchant: () => {},
        onOpenLootCache: () => {},
        onSelectBoss: () => {},
        onOpenDeck: () => {},
      })
    );
    expect(radarHtml).not.toContain('Entry:');
    expect(radarHtml).not.toContain('>READY<');
    expect(radarHtml).not.toContain('Roll 1:');
    expect(radarHtml).not.toContain('Roll 2:');
    expect(radarHtml).not.toMatch(/Tier \d+ · PL \d+/);
  });
});
