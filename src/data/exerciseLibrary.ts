import {
  ExerciseCatalogItem,
  ExerciseSetLog,
  RoutineExerciseTemplate,
  StarterRoutineTemplate,
  WorkoutSession,
} from '../types/game';

export const EXERCISE_CATEGORIES: ExerciseCatalogItem['category'][] = [
  'Chest',
  'Back',
  'Shoulders',
  'Arms',
  'Legs',
  'Core',
  'Cardio',
  'Mobility',
];

export const EXERCISE_LIBRARY: ExerciseCatalogItem[] = [
  // Chest (5)
  {
    id: 'barbell_bench_press',
    name: 'Barbell Bench Press',
    category: 'Chest',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Barbell',
    defaultRestSec: 120,
    defaultReps: 8,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'incline_db_press',
    name: 'Incline Dumbbell Press',
    category: 'Chest',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Dumbbells',
    defaultRestSec: 90,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'cable_chest_fly',
    name: 'Cable Chest Fly',
    category: 'Chest',
    format: 'weighted',
    statAffinity: 'ki',
    equipment: 'Cable',
    defaultRestSec: 60,
    defaultReps: 12,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'chest_dip',
    name: 'Chest Dip',
    category: 'Chest',
    format: 'bodyweight',
    statAffinity: 'str',
    equipment: 'Dip Bars',
    defaultRestSec: 90,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'push_up',
    name: 'Push-Up',
    category: 'Chest',
    format: 'bodyweight',
    statAffinity: 'spd',
    equipment: 'Bodyweight',
    defaultRestSec: 60,
    defaultReps: 15,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },

  // Back (5)
  {
    id: 'barbell_row',
    name: 'Barbell Bent-Over Row',
    category: 'Back',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Barbell',
    defaultRestSec: 120,
    defaultReps: 8,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'lat_pulldown',
    name: 'Lat Pulldown',
    category: 'Back',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Cable',
    defaultRestSec: 90,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'pull_up',
    name: 'Pull-Up',
    category: 'Back',
    format: 'bodyweight',
    statAffinity: 'str',
    equipment: 'Pull-Up Bar',
    defaultRestSec: 120,
    defaultReps: 8,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'seated_cable_row',
    name: 'Seated Cable Row',
    category: 'Back',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Cable',
    defaultRestSec: 90,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'single_arm_db_row',
    name: 'Single-Arm Dumbbell Row',
    category: 'Back',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Dumbbell',
    defaultRestSec: 75,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },

  // Shoulders (4)
  {
    id: 'overhead_press',
    name: 'Barbell Overhead Press',
    category: 'Shoulders',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Barbell',
    defaultRestSec: 120,
    defaultReps: 6,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'db_shoulder_press',
    name: 'Seated Dumbbell Press',
    category: 'Shoulders',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Dumbbells',
    defaultRestSec: 90,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'db_lateral_raise',
    name: 'Dumbbell Lateral Raise',
    category: 'Shoulders',
    format: 'weighted',
    statAffinity: 'ki',
    equipment: 'Dumbbells',
    defaultRestSec: 60,
    defaultReps: 15,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'face_pull',
    name: 'Rope Face Pull',
    category: 'Shoulders',
    format: 'weighted',
    statAffinity: 'ki',
    equipment: 'Cable',
    defaultRestSec: 60,
    defaultReps: 15,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },

  // Arms (4)
  {
    id: 'barbell_curl',
    name: 'Barbell Bicep Curl',
    category: 'Arms',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Barbell',
    defaultRestSec: 60,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'hammer_curl',
    name: 'Dumbbell Hammer Curl',
    category: 'Arms',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Dumbbells',
    defaultRestSec: 60,
    defaultReps: 12,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'tricep_rope_pushdown',
    name: 'Tricep Rope Pushdown',
    category: 'Arms',
    format: 'weighted',
    statAffinity: 'ki',
    equipment: 'Cable',
    defaultRestSec: 60,
    defaultReps: 12,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'overhead_tricep_ext',
    name: 'Overhead Tricep Extension',
    category: 'Arms',
    format: 'weighted',
    statAffinity: 'ki',
    equipment: 'Cable',
    defaultRestSec: 60,
    defaultReps: 12,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },

  // Legs (6)
  {
    id: 'barbell_squat',
    name: 'Barbell Back Squat',
    category: 'Legs',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Barbell',
    defaultRestSec: 150,
    defaultReps: 6,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'romanian_deadlift',
    name: 'Romanian Deadlift',
    category: 'Legs',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Barbell',
    defaultRestSec: 120,
    defaultReps: 8,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'conventional_deadlift',
    name: 'Conventional Deadlift',
    category: 'Legs',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Barbell',
    defaultRestSec: 180,
    defaultReps: 5,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'leg_press',
    name: 'Leg Press',
    category: 'Legs',
    format: 'weighted',
    statAffinity: 'str',
    equipment: 'Machine',
    defaultRestSec: 120,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'bulgarian_split_squat',
    name: 'Bulgarian Split Squat',
    category: 'Legs',
    format: 'weighted',
    statAffinity: 'spd',
    equipment: 'Dumbbells',
    defaultRestSec: 90,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'standing_calf_raise',
    name: 'Standing Calf Raise',
    category: 'Legs',
    format: 'weighted',
    statAffinity: 'spd',
    equipment: 'Machine',
    defaultRestSec: 60,
    defaultReps: 15,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },

  // Core (4)
  {
    id: 'plank_hold',
    name: 'Plank Hold',
    category: 'Core',
    format: 'timed',
    statAffinity: 'ki',
    equipment: 'Bodyweight',
    defaultRestSec: 60,
    defaultReps: 0,
    defaultDurationSec: 60,
    defaultDistanceMiles: 0,
  },
  {
    id: 'side_plank_hold',
    name: 'Side Plank Hold',
    category: 'Core',
    format: 'timed',
    statAffinity: 'ki',
    equipment: 'Bodyweight',
    defaultRestSec: 45,
    defaultReps: 0,
    defaultDurationSec: 45,
    defaultDistanceMiles: 0,
  },
  {
    id: 'hanging_leg_raise',
    name: 'Hanging Leg Raise',
    category: 'Core',
    format: 'bodyweight',
    statAffinity: 'ki',
    equipment: 'Pull-Up Bar',
    defaultRestSec: 60,
    defaultReps: 12,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },
  {
    id: 'ab_wheel_rollout',
    name: 'Ab Wheel Rollout',
    category: 'Core',
    format: 'bodyweight',
    statAffinity: 'ki',
    equipment: 'Ab Wheel',
    defaultRestSec: 75,
    defaultReps: 10,
    defaultDurationSec: 0,
    defaultDistanceMiles: 0,
  },

  // Cardio (5)
  {
    id: 'treadmill_run',
    name: 'Treadmill Run',
    category: 'Cardio',
    format: 'cardio',
    statAffinity: 'spd',
    equipment: 'Treadmill',
    defaultRestSec: 60,
    defaultReps: 0,
    defaultDurationSec: 1200,
    defaultDistanceMiles: 2.0,
  },
  {
    id: 'outdoor_run',
    name: 'Outdoor Run',
    category: 'Cardio',
    format: 'cardio',
    statAffinity: 'spd',
    equipment: 'Track / Road',
    defaultRestSec: 60,
    defaultReps: 0,
    defaultDurationSec: 1500,
    defaultDistanceMiles: 2.5,
  },
  {
    id: 'stationary_bike',
    name: 'Stationary Bike',
    category: 'Cardio',
    format: 'cardio',
    statAffinity: 'spd',
    equipment: 'Bike',
    defaultRestSec: 60,
    defaultReps: 0,
    defaultDurationSec: 1200,
    defaultDistanceMiles: 5.0,
  },
  {
    id: 'rowing_machine',
    name: 'Rowing Machine',
    category: 'Cardio',
    format: 'cardio',
    statAffinity: 'spd',
    equipment: 'Rower',
    defaultRestSec: 60,
    defaultReps: 0,
    defaultDurationSec: 900,
    defaultDistanceMiles: 1.5,
  },
  {
    id: 'jump_rope',
    name: 'Jump Rope',
    category: 'Cardio',
    format: 'cardio',
    statAffinity: 'spd',
    equipment: 'Jump Rope',
    defaultRestSec: 60,
    defaultReps: 0,
    defaultDurationSec: 600,
    defaultDistanceMiles: 0,
  },

  // Mobility (3)
  {
    id: 'hip_flexor_stretch',
    name: 'Hip Flexor Stretch',
    category: 'Mobility',
    format: 'timed',
    statAffinity: 'ki',
    equipment: 'Mat',
    defaultRestSec: 30,
    defaultReps: 0,
    defaultDurationSec: 60,
    defaultDistanceMiles: 0,
  },
  {
    id: 'thoracic_rotation',
    name: 'Thoracic Spine Mobility',
    category: 'Mobility',
    format: 'timed',
    statAffinity: 'ki',
    equipment: 'Mat',
    defaultRestSec: 30,
    defaultReps: 0,
    defaultDurationSec: 60,
    defaultDistanceMiles: 0,
  },
  {
    id: 'dead_hang',
    name: 'Bar Dead Hang',
    category: 'Mobility',
    format: 'timed',
    statAffinity: 'ki',
    equipment: 'Pull-Up Bar',
    defaultRestSec: 60,
    defaultReps: 0,
    defaultDurationSec: 45,
    defaultDistanceMiles: 0,
  },
];

const EXERCISE_BY_ID: Record<string, ExerciseCatalogItem> = EXERCISE_LIBRARY.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, ExerciseCatalogItem>
);

export function buildRoutineExerciseFromCatalog(
  item: ExerciseCatalogItem,
  overrides: Partial<RoutineExerciseTemplate> = {}
): RoutineExerciseTemplate {
  return {
    exerciseId: item.id,
    name: item.name,
    category: item.category,
    format: item.format,
    statAffinity: item.statAffinity,
    targetSets: item.format === 'cardio' ? 1 : 3,
    targetReps: item.defaultReps,
    targetDurationSec: item.defaultDurationSec,
    targetDistanceMiles: item.defaultDistanceMiles,
    restSeconds: item.defaultRestSec,
    ...overrides,
  };
}

function pick(
  id: string,
  targetSets: number,
  overrides: Partial<RoutineExerciseTemplate> = {}
): RoutineExerciseTemplate {
  const item = EXERCISE_BY_ID[id];
  if (!item) {
    throw new Error(`Unknown exercise id in starter routine: ${id}`);
  }
  return buildRoutineExerciseFromCatalog(item, { targetSets, ...overrides });
}

export const STARTER_ROUTINES: StarterRoutineTemplate[] = [
  {
    id: 'starter_push_day',
    name: 'Push Day',
    category: 'push',
    gravityLabel: '10x Gravity',
    notes: 'Chest, front delts, and triceps compound pressure session.',
    exercises: [
      pick('barbell_bench_press', 4, { targetReps: 6, restSeconds: 150 }),
      pick('incline_db_press', 3, { targetReps: 10, restSeconds: 90 }),
      pick('db_shoulder_press', 3, { targetReps: 10, restSeconds: 90 }),
      pick('db_lateral_raise', 3, { targetReps: 15, restSeconds: 60 }),
      pick('tricep_rope_pushdown', 3, { targetReps: 12, restSeconds: 60 }),
    ],
  },
  {
    id: 'starter_pull_day',
    name: 'Pull Day',
    category: 'pull',
    gravityLabel: '20x Gravity',
    notes: 'Back density, rear delts, and arm pulling endurance.',
    exercises: [
      pick('barbell_row', 4, { targetReps: 8, restSeconds: 120 }),
      pick('pull_up', 3, { targetReps: 8, restSeconds: 120 }),
      pick('seated_cable_row', 3, { targetReps: 10, restSeconds: 90 }),
      pick('face_pull', 3, { targetReps: 15, restSeconds: 60 }),
      pick('hammer_curl', 3, { targetReps: 12, restSeconds: 60 }),
    ],
  },
  {
    id: 'starter_leg_day',
    name: 'Leg Day',
    category: 'legs',
    gravityLabel: '50x Gravity',
    notes: 'Heavy lower-body force output under peak chamber gravity.',
    exercises: [
      pick('barbell_squat', 4, { targetReps: 6, restSeconds: 150 }),
      pick('romanian_deadlift', 3, { targetReps: 8, restSeconds: 120 }),
      pick('leg_press', 3, { targetReps: 10, restSeconds: 120 }),
      pick('bulgarian_split_squat', 3, { targetReps: 10, restSeconds: 90 }),
      pick('standing_calf_raise', 3, { targetReps: 15, restSeconds: 60 }),
    ],
  },
  {
    id: 'starter_upper_power',
    name: 'Upper Power',
    category: 'upper',
    gravityLabel: '30x Gravity',
    notes: 'Balanced upper-body strength and explosive pressing & pulling.',
    exercises: [
      pick('barbell_bench_press', 3, { targetReps: 5, restSeconds: 150 }),
      pick('barbell_row', 3, { targetReps: 6, restSeconds: 120 }),
      pick('overhead_press', 3, { targetReps: 6, restSeconds: 120 }),
      pick('lat_pulldown', 3, { targetReps: 10, restSeconds: 90 }),
      pick('barbell_curl', 2, { targetReps: 10, restSeconds: 60 }),
      pick('overhead_tricep_ext', 2, { targetReps: 12, restSeconds: 60 }),
    ],
  },
  {
    id: 'starter_lower_gravity',
    name: 'Lower Gravity',
    category: 'lower',
    gravityLabel: '40x Gravity',
    notes: 'Deadlift drive, unilateral balance, and core stability.',
    exercises: [
      pick('conventional_deadlift', 3, { targetReps: 5, restSeconds: 180 }),
      pick('barbell_squat', 3, { targetReps: 8, restSeconds: 150 }),
      pick('bulgarian_split_squat', 3, { targetReps: 10, restSeconds: 90 }),
      pick('standing_calf_raise', 3, { targetReps: 15, restSeconds: 60 }),
      pick('plank_hold', 3, { targetDurationSec: 60, restSeconds: 60 }),
    ],
  },
  {
    id: 'starter_full_body_chamber',
    name: 'Full Body Chamber',
    category: 'full_body',
    gravityLabel: '100x Gravity',
    notes: 'High-efficiency total-body split hitting STR, SPD, and KI in one session.',
    exercises: [
      pick('barbell_squat', 3, { targetReps: 6, restSeconds: 150 }),
      pick('barbell_bench_press', 3, { targetReps: 8, restSeconds: 120 }),
      pick('single_arm_db_row', 3, { targetReps: 10, restSeconds: 75 }),
      pick('overhead_press', 3, { targetReps: 8, restSeconds: 120 }),
      pick('hanging_leg_raise', 3, { targetReps: 12, restSeconds: 60 }),
    ],
  },
  {
    id: 'starter_conditioning_core',
    name: 'Conditioning & Core',
    category: 'conditioning',
    gravityLabel: '15x Gravity',
    notes: 'Cardiovascular output, braced core stamina, and joint recovery.',
    exercises: [
      pick('treadmill_run', 1, { targetDurationSec: 1200, targetDistanceMiles: 2.0, restSeconds: 60 }),
      pick('plank_hold', 3, { targetDurationSec: 60, restSeconds: 45 }),
      pick('ab_wheel_rollout', 3, { targetReps: 10, restSeconds: 60 }),
      pick('hanging_leg_raise', 3, { targetReps: 12, restSeconds: 60 }),
      pick('dead_hang', 2, { targetDurationSec: 45, restSeconds: 45 }),
      pick('hip_flexor_stretch', 2, { targetDurationSec: 60, restSeconds: 30 }),
    ],
  },
];

export interface LastExerciseSessionEntry {
  completedAtMs: number;
  routineName: string;
  sets: ExerciseSetLog[];
}

/**
 * Returns metadata + completed working sets from the most recent prior session containing exerciseId.
 */
export function getLastExerciseSessionMeta(
  exerciseId: string,
  pastWorkouts: WorkoutSession[]
): LastExerciseSessionEntry | null {
  if (!exerciseId || !pastWorkouts.length) return null;
  const sorted = [...pastWorkouts].sort((a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0));
  for (const session of sorted) {
    const match = (session.exercises || []).find((ex) => ex.exerciseId === exerciseId);
    if (!match) continue;
    const completedWorking = (match.sets || []).filter(
      (s) => s.completed && s.tag !== 'warmup'
    );
    if (completedWorking.length > 0) {
      return {
        completedAtMs: session.completedAtMs,
        routineName: session.routineName,
        sets: completedWorking,
      };
    }
  }
  return null;
}

/**
 * Returns the previous session's completed working sets for auto-filling active workout rows.
 */
export function getLastExercisePerformance(
  exerciseId: string,
  pastWorkouts: WorkoutSession[]
): ExerciseSetLog[] {
  return getLastExerciseSessionMeta(exerciseId, pastWorkouts)?.sets ?? [];
}
