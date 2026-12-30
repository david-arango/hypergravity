import {
  ExerciseSetLog,
  LoggedExercise,
  RoutineExerciseTemplate,
  WorkoutSession,
} from '../types/game';

function makeSetId(idx: number): string {
  return `set_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Finds the most recent completed non-warmup sets logged for a given exerciseId.
 */
export function getMostRecentWorkingSets(
  exerciseId: string,
  pastWorkouts: WorkoutSession[]
): ExerciseSetLog[] {
  const ordered = [...pastWorkouts].sort(
    (a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0)
  );
  for (const w of ordered) {
    const match = (w.exercises || []).find((ex) => ex.exerciseId === exerciseId);
    if (!match) continue;
    const working = (match.sets || []).filter((s) => s.completed && s.tag !== 'warmup');
    if (working.length > 0) return working;
  }
  return [];
}

/**
 * Hydrates routine templates into active logged exercises, preserving restSeconds
 * and auto-filling the user's most recent completed working weights/reps/durations/distances.
 */
export function hydrateTemplateExercises(
  templates: RoutineExerciseTemplate[],
  pastWorkouts: WorkoutSession[] = []
): LoggedExercise[] {
  return templates.map((t, exIdx) => {
    const prevSets = getMostRecentWorkingSets(t.exerciseId, pastWorkouts);
    const setCount = Math.max(1, t.targetSets || 3);
    const fallbackRest = t.format === 'timed' ? 45 : t.format === 'cardio' ? 60 : 90;
    const restSeconds =
      typeof t.restSeconds === 'number' && Number.isFinite(t.restSeconds) && t.restSeconds >= 0
        ? Math.round(t.restSeconds)
        : fallbackRest;

    return {
      exerciseId: t.exerciseId,
      name: t.name,
      category: t.category,
      format: t.format,
      modality: t.modality,
      isLegExercise: t.isLegExercise,
      restSeconds,
      sets: Array.from({ length: setCount }, (_, sIdx) => {
        const ref = prevSets[sIdx] || prevSets[prevSets.length - 1];
        return {
          id: makeSetId(exIdx * 100 + sIdx),
          tag: 'working' as const,
          completed: false,
          weightLbs: ref?.weightLbs ?? 0,
          reps: ref?.reps ?? (t.targetReps || 0),
          durationSec: ref?.durationSec ?? (t.targetDurationSec || 0),
          distanceMiles: ref?.distanceMiles ?? (t.targetDistanceMiles || 0),
          rpe: ref?.rpe ?? 7,
        };
      }),
    };
  });
}

/**
 * Evaluates live session qualification status matching progressionMath v2 gates.
 */
export function evaluateLiveSessionGate(params: {
  exercises: LoggedExercise[];
  elapsedSec: number;
  hasAnyPr: boolean;
}): {
  workingSets: number;
  resistanceMinutes: number;
  cardioMinutes: number;
  cardioKm: number;
  mobilityMinutes: number;
  completedAnyNonWarmup: boolean;
  passesSingleModality: boolean;
  passesMixedGate: boolean;
  prPromoted: boolean;
  isValid: boolean;
} {
  let workingSets = 0;
  let resistanceMinutes = 0;
  let cardioMinutes = 0;
  let cardioKm = 0;
  let mobilityMinutes = 0;
  let completedAnyNonWarmup = false;

  for (const ex of params.exercises) {
    for (const s of ex.sets) {
      if (!s.completed || s.tag === 'warmup') continue;
      completedAnyNonWarmup = true;
      if (ex.modality === 'cardio_distance' || ex.modality === 'cardio_timed') {
        cardioMinutes += Math.max(0, s.durationSec / 60);
        cardioKm += Math.max(0, s.distanceMiles * 1.60934);
      } else if (ex.modality === 'mobility_yoga') {
        mobilityMinutes += Math.max(0, s.durationSec / 60);
      } else if (ex.modality === 'static_hold' || ex.modality === 'weighted_hold') {
        workingSets += 1;
        resistanceMinutes += Math.max(0, s.durationSec / 60);
      } else {
        workingSets += 1;
      }
    }
  }

  const roundedCardioMin = Math.round(cardioMinutes * 10) / 10;
  const roundedCardioKm = Math.round(cardioKm * 100) / 100;
  const roundedMobilityMin = Math.round(mobilityMinutes * 10) / 10;
  const passesSingleModality =
    workingSets >= 3 ||
    resistanceMinutes >= 15 ||
    roundedCardioMin >= 10 ||
    roundedCardioKm >= 1.0 ||
    roundedMobilityMin >= 10;
  const passesMixedGate = completedAnyNonWarmup && params.elapsedSec / 60 >= 15;
  const baseValid = passesSingleModality || passesMixedGate;
  const prPromoted = !baseValid && params.hasAnyPr;

  return {
    workingSets,
    resistanceMinutes: Math.round(resistanceMinutes * 10) / 10,
    cardioMinutes: roundedCardioMin,
    cardioKm: roundedCardioKm,
    mobilityMinutes: roundedMobilityMin,
    completedAnyNonWarmup,
    passesSingleModality,
    passesMixedGate,
    prPromoted,
    isValid: baseValid || prPromoted,
  };
}
