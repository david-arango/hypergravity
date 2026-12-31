import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import {
  chunkArray,
  clearCarryoverPreferences,
  extractCarryoverPreferences,
  filterWorkoutsForCurrentFighter,
  getCarryoverPrefsStorageKey,
  isDeleteConfirmationValid,
  loadCarryoverPreferences,
  saveCarryoverPreferences,
} from '../utils/characterReset';
import {
  createInitialFighter,
  evaluateFighterDecay,
  getHistoricalExercisePRs,
  STARTER_APPEARANCE,
} from '../utils/progressionMath';
import { hydrateTemplateExercises } from '../utils/workoutHydration';
import { DeleteCharacterModal } from '../components/avatar/DeleteCharacterModal';
import { ScouterAnalytics } from '../components/analytics/ScouterAnalytics';
import {
  LoggedExercise,
  RoutineExerciseTemplate,
  WorkoutSession,
} from '../types/game';

const CREATED_AT_MS = Date.UTC(2026, 11, 30, 12, 0, 0);
const OLD_WORKOUT_MS = Date.UTC(2026, 11, 29, 12, 0, 0);

const ORIGINAL_WINDOW = (globalThis as { window?: unknown }).window;

afterEach(() => {
  if (ORIGINAL_WINDOW === undefined) {
    delete (globalThis as { window?: unknown }).window;
  } else {
    (globalThis as { window?: unknown }).window = ORIGINAL_WINDOW;
  }
});

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
  (globalThis as { window?: unknown }).window = { localStorage: mockLocalStorage };
  return { store, mockLocalStorage };
}

function makeBenchExercise(weightLbs: number, reps: number): LoggedExercise {
  return {
    exerciseId: 'bench_press',
    name: 'Barbell Bench Press',
    category: 'Chest',
    format: 'weighted',
    modality: 'weighted',
    isLegExercise: false,
    sets: [
      {
        id: 's1',
        tag: 'working',
        weightLbs,
        reps,
        durationSec: 0,
        distanceMiles: 0,
        completed: true,
        rpe: 8,
      },
    ],
  };
}

function makeWorkout(params: {
  id: string;
  completedAtMs: number;
  powerLevelAfter: number;
  workingSetsCount?: number;
  totalVolumeLbs?: number;
  exercises?: LoggedExercise[];
}): WorkoutSession {
  return {
    id: params.id,
    ownerId: 'u_reset',
    routineName: 'Push Day',
    durationSec: 2400,
    workingSetsCount: params.workingSetsCount ?? 4,
    cardioMinutes: 0,
    mobilityMinutes: 0,
    totalVolumeLbs: params.totalVolumeLbs ?? 4000,
    prCount: 0,
    isValidSession: true,
    prPromoted: false,
    xpEarned: 150,
    attributeXpGains: { str: 150, spd: 0, end: 0, ki: 0 },
    bpEarned: 100,
    streakMultiplier: 1,
    zenkaiApplied: false,
    levelBefore: 5,
    levelAfter: 6,
    powerLevelAfter: params.powerLevelAfter,
    exercises: params.exercises ?? [makeBenchExercise(225, 5)],
    prHighlights: [],
    completedAtMs: params.completedAtMs,
    createdAt: new Date(params.completedAtMs).toISOString(),
  };
}

describe('characterReset utilities', () => {
  it('validates typed DELETE confirmation case-insensitively with trimming', () => {
    expect(isDeleteConfirmationValid('DELETE')).toBe(true);
    expect(isDeleteConfirmationValid('delete')).toBe(true);
    expect(isDeleteConfirmationValid('  DeLeTe  ')).toBe(true);

    expect(isDeleteConfirmationValid('')).toBe(false);
    expect(isDeleteConfirmationValid('DEL')).toBe(false);
    expect(isDeleteConfirmationValid('DELETE!')).toBe(false);
    expect(isDeleteConfirmationValid('Goku')).toBe(false);
  });

  it('filters workouts to current fighter createdAt timestamp safely', () => {
    const older = makeWorkout({ id: 'old', completedAtMs: OLD_WORKOUT_MS, powerLevelAfter: 25000 });
    const exact = makeWorkout({ id: 'exact', completedAtMs: CREATED_AT_MS, powerLevelAfter: 100 });
    const newer = makeWorkout({ id: 'new', completedAtMs: CREATED_AT_MS + 60_000, powerLevelAfter: 150 });
    const createdAtIso = new Date(CREATED_AT_MS).toISOString();

    expect(filterWorkoutsForCurrentFighter([older, exact, newer], createdAtIso).map((w) => w.id)).toEqual([
      'exact',
      'new',
    ]);
    expect(filterWorkoutsForCurrentFighter([older, exact], undefined)).toHaveLength(2);
    expect(filterWorkoutsForCurrentFighter([older, exact], 'not-a-date')).toHaveLength(2);
  });

  it('chunks large reference lists into batches of at most 450 while preserving order', () => {
    const items = Array.from({ length: 1000 }, (_, i) => i);
    const chunks = chunkArray(items, 450);

    expect(chunks.map((c) => c.length)).toEqual([450, 450, 100]);
    expect(chunks.flat()).toEqual(items);
    expect(chunks[chunks.length - 1][99]).toBe(999);
    expect(chunkArray([], 450)).toEqual([]);
    expect(chunkArray([1, 2, 3], 450)).toEqual([[1, 2, 3]]);
  });

  it('extracts, persists, validates, and clears carryover preferences in localStorage', () => {
    const { store } = installMockLocalStorage();
    const extracted = extractCarryoverPreferences({
      unitWeight: 'kg',
      unitDistance: 'km',
      soundMuted: true,
      weeklyTarget: 9,
    });
    expect(extracted).toEqual({
      unitWeight: 'kg',
      unitDistance: 'km',
      soundMuted: true,
      weeklyTarget: 6,
    });

    saveCarryoverPreferences('u_1', {
      unitWeight: 'kg',
      unitDistance: 'km',
      soundMuted: true,
      weeklyTarget: 5,
    });
    expect(loadCarryoverPreferences('u_1')).toEqual({
      unitWeight: 'kg',
      unitDistance: 'km',
      soundMuted: true,
      weeklyTarget: 5,
    });

    // Rejects malformed JSON or invalid values safely.
    store.set(getCarryoverPrefsStorageKey('u_bad'), '{invalid');
    expect(loadCarryoverPreferences('u_bad')).toBeNull();
    store.set(
      getCarryoverPrefsStorageKey('u_bad_vals'),
      JSON.stringify({ unitWeight: 'stone', unitDistance: 'mi', soundMuted: false, weeklyTarget: 4 })
    );
    expect(loadCarryoverPreferences('u_bad_vals')).toBeNull();

    // Clamps out-of-range weekly target on load.
    store.set(
      getCarryoverPrefsStorageKey('u_clamp'),
      JSON.stringify({ unitWeight: 'lbs', unitDistance: 'mi', soundMuted: false, weeklyTarget: 1 })
    );
    expect(loadCarryoverPreferences('u_clamp')?.weeklyTarget).toBe(2);

    clearCarryoverPreferences('u_1');
    expect(loadCarryoverPreferences('u_1')).toBeNull();
  });

  it('applies carried-over preferences in createInitialFighter while resetting RPG progress', () => {
    const carried = createInitialFighter({
      uid: 'u_reset',
      name: 'Neo',
      lineage: 'frost',
      appearance: STARTER_APPEARANCE.frost,
      weeklyTarget: 5,
      unitWeight: 'kg',
      unitDistance: 'km',
      soundMuted: true,
      nowMs: CREATED_AT_MS,
    });
    expect(carried.unitWeight).toBe('kg');
    expect(carried.unitDistance).toBe('km');
    expect(carried.soundMuted).toBe(true);
    expect(carried.weeklyTarget).toBe(5);
    expect(carried.level).toBe(1);
    expect(carried.currentXp).toBe(0);
    expect(carried.zeni).toBe(0);
    expect(carried.battlePoints).toBe(0);
    expect(carried.workoutsThisWeek).toBe(0);
    expect(carried.streakActive).toBe(false);
    expect(carried.defeatedBossIds).toEqual([]);
    expect(carried.activeBattle).toBeNull();

    const defaults = createInitialFighter({
      uid: 'u_default',
      name: 'Base',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
      nowMs: CREATED_AT_MS,
    });
    expect(defaults.unitWeight).toBe('lbs');
    expect(defaults.unitDistance).toBe('mi');
    expect(defaults.soundMuted).toBe(false);
  });

  it('keeps all-time PRs and gym auto-fill while isolating Power Level History workouts', () => {
    const oldWorkout = makeWorkout({
      id: 'w_old',
      completedAtMs: OLD_WORKOUT_MS,
      powerLevelAfter: 25000,
      exercises: [makeBenchExercise(225, 5)],
    });
    const newFighter = createInitialFighter({
      uid: 'u_reset',
      name: 'Restart',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
      nowMs: CREATED_AT_MS,
    });

    // Power Level series excludes workouts predating new fighter.
    expect(filterWorkoutsForCurrentFighter([oldWorkout], newFighter.createdAt)).toEqual([]);

    // PR lookup and Gym hydration continue using kept workout history.
    const prs = getHistoricalExercisePRs([oldWorkout]);
    expect(prs.bench_press.best1RM).toBeGreaterThan(225);

    const template: RoutineExerciseTemplate[] = [
      {
        exerciseId: 'bench_press',
        name: 'Barbell Bench Press',
        category: 'Chest',
        format: 'weighted',
        modality: 'weighted',
        isLegExercise: false,
        targetSets: 3,
        targetReps: 5,
        targetDurationSec: 0,
        targetDistanceMiles: 0,
        restSeconds: 120,
      },
    ];
    const hydrated = hydrateTemplateExercises(template, [oldWorkout]);
    expect(hydrated[0].sets[0].weightLbs).toBe(225);
    expect(hydrated[0].sets[0].reps).toBe(5);
  });
});

describe('DeleteCharacterModal rendering', () => {
  it('shows counts, defaults to Keep Workout History, disables submit, and displays warnings/errors', () => {
    const htmlWithWarnings = renderToStaticMarkup(
      React.createElement(DeleteCharacterModal, {
        fighterName: 'Vegeta',
        fighterLevel: 42,
        workoutCount: 12,
        routineCount: 3,
        battleCount: 7,
        hasActiveWorkout: true,
        hasActiveBattle: true,
        isDeleting: false,
        errorMessage: 'Network error',
        onCancel: () => {},
        onConfirm: () => {},
      })
    );

    expect(htmlWithWarnings).toContain('Vegeta · Lv 42');
    expect(htmlWithWarnings).toContain('12 workouts');
    expect(htmlWithWarnings).toContain('3 custom routines');
    expect(htmlWithWarnings).toContain('7 battle history logs');
    expect(htmlWithWarnings).toMatch(/<input[^>]*type="radio"[^>]*checked=""[^>]*value="keep"/);
    expect(htmlWithWarnings).toContain(
      'Your in-progress workout draft and active battle will be discarded.'
    );
    expect(htmlWithWarnings).toContain('role="alert"');
    expect(htmlWithWarnings).toContain('Network error');
    expect(htmlWithWarnings).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);

    const htmlClean = renderToStaticMarkup(
      React.createElement(DeleteCharacterModal, {
        fighterName: 'Gohan',
        fighterLevel: 10,
        workoutCount: 1,
        routineCount: 1,
        battleCount: 1,
        hasActiveWorkout: false,
        hasActiveBattle: false,
        isDeleting: false,
        errorMessage: null,
        onCancel: () => {},
        onConfirm: () => {},
      })
    );
    expect(htmlClean).toContain('1 workout');
    expect(htmlClean).toContain('1 custom routine');
    expect(htmlClean).toContain('1 battle history log');
    expect(htmlClean).not.toContain('will be discarded');
    expect(htmlClean).not.toContain('role="alert"');
  });
});

describe('ScouterAnalytics kept workout scoping', () => {
  it('shows 0 sessions in Power Level History for old workouts while keeping 6-Week Output and PRs', () => {
    const newFighter = createInitialFighter({
      uid: 'u_reset',
      name: 'FreshStart',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
      nowMs: CREATED_AT_MS,
    });
    const oldWorkout = makeWorkout({
      id: 'w_prior',
      completedAtMs: OLD_WORKOUT_MS,
      powerLevelAfter: 25000,
      workingSetsCount: 11,
      totalVolumeLbs: 9876,
      exercises: [makeBenchExercise(225, 5)],
    });
    const decayEval = evaluateFighterDecay(newFighter, CREATED_AT_MS);

    const html = renderToStaticMarkup(
      React.createElement(ScouterAnalytics, {
        fighter: newFighter,
        workouts: [oldWorkout],
        decayEval,
        nowMs: CREATED_AT_MS,
        onConsumeBean: () => {},
        onUpdateWeeklyTarget: () => {},
      })
    );

    // Power Level History is scoped to the new fighter (no old PL 25,000 cliff, 0 sessions).
    expect(html).toContain('Current Fighter');
    expect(html).toContain('0 sessions');
    expect(html).not.toContain('25,000');

    // 6-Week Output and PR Leaderboard still reflect kept history.
    expect(html).toContain('Barbell Bench Press');
    expect(html).toContain('11');
  });
});
