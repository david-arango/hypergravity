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
  { id: 'barbell_bench_press', name: 'Barbell Bench Press', category: 'Chest', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Barbell', defaultRestSec: 120, defaultReps: 8, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'incline_db_press', name: 'Incline Dumbbell Press', category: 'Chest', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Dumbbells', defaultRestSec: 90, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'cable_chest_fly', name: 'Cable Chest Fly', category: 'Chest', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Cable', defaultRestSec: 60, defaultReps: 12, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'chest_dip', name: 'Chest Dip', category: 'Chest', format: 'bodyweight', modality: 'bodyweight', isLegExercise: false, equipment: 'Dip Bars', defaultRestSec: 90, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'push_up', name: 'Push-Up', category: 'Chest', format: 'bodyweight', modality: 'bodyweight', isLegExercise: false, equipment: 'Bodyweight', defaultRestSec: 60, defaultReps: 15, defaultDurationSec: 0, defaultDistanceMiles: 0 },

  // Back (5)
  { id: 'barbell_row', name: 'Barbell Bent-Over Row', category: 'Back', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Barbell', defaultRestSec: 120, defaultReps: 8, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'lat_pulldown', name: 'Lat Pulldown', category: 'Back', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Cable', defaultRestSec: 90, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'pull_up', name: 'Pull-Up', category: 'Back', format: 'bodyweight', modality: 'bodyweight', isLegExercise: false, equipment: 'Pull-Up Bar', defaultRestSec: 120, defaultReps: 8, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'seated_cable_row', name: 'Seated Cable Row', category: 'Back', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Cable', defaultRestSec: 90, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'single_arm_db_row', name: 'Single-Arm Dumbbell Row', category: 'Back', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Dumbbell', defaultRestSec: 75, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },

  // Shoulders (4)
  { id: 'overhead_press', name: 'Barbell Overhead Press', category: 'Shoulders', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Barbell', defaultRestSec: 120, defaultReps: 6, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'db_shoulder_press', name: 'Seated Dumbbell Press', category: 'Shoulders', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Dumbbells', defaultRestSec: 90, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'db_lateral_raise', name: 'Dumbbell Lateral Raise', category: 'Shoulders', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Dumbbells', defaultRestSec: 60, defaultReps: 15, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'face_pull', name: 'Rope Face Pull', category: 'Shoulders', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Cable', defaultRestSec: 60, defaultReps: 15, defaultDurationSec: 0, defaultDistanceMiles: 0 },

  // Arms (4)
  { id: 'barbell_curl', name: 'Barbell Bicep Curl', category: 'Arms', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Barbell', defaultRestSec: 60, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'hammer_curl', name: 'Dumbbell Hammer Curl', category: 'Arms', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Dumbbells', defaultRestSec: 60, defaultReps: 12, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'tricep_rope_pushdown', name: 'Tricep Rope Pushdown', category: 'Arms', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Cable', defaultRestSec: 60, defaultReps: 12, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'overhead_tricep_ext', name: 'Overhead Tricep Extension', category: 'Arms', format: 'weighted', modality: 'weighted', isLegExercise: false, equipment: 'Cable', defaultRestSec: 60, defaultReps: 12, defaultDurationSec: 0, defaultDistanceMiles: 0 },

  // Legs (10: weighted + bodyweight + wall sit)
  { id: 'barbell_squat', name: 'Barbell Back Squat', category: 'Legs', format: 'weighted', modality: 'weighted', isLegExercise: true, equipment: 'Barbell', defaultRestSec: 150, defaultReps: 6, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'romanian_deadlift', name: 'Romanian Deadlift', category: 'Legs', format: 'weighted', modality: 'weighted', isLegExercise: true, equipment: 'Barbell', defaultRestSec: 120, defaultReps: 8, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'conventional_deadlift', name: 'Conventional Deadlift', category: 'Legs', format: 'weighted', modality: 'weighted', isLegExercise: true, equipment: 'Barbell', defaultRestSec: 180, defaultReps: 5, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'leg_press', name: 'Leg Press', category: 'Legs', format: 'weighted', modality: 'weighted', isLegExercise: true, equipment: 'Machine', defaultRestSec: 120, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'bulgarian_split_squat', name: 'Bulgarian Split Squat', category: 'Legs', format: 'weighted', modality: 'weighted', isLegExercise: true, equipment: 'Dumbbells', defaultRestSec: 90, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'standing_calf_raise', name: 'Standing Calf Raise', category: 'Legs', format: 'weighted', modality: 'weighted', isLegExercise: true, equipment: 'Machine', defaultRestSec: 60, defaultReps: 15, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'bodyweight_squat', name: 'Bodyweight Squat', category: 'Legs', format: 'bodyweight', modality: 'bodyweight', isLegExercise: true, equipment: 'Bodyweight', defaultRestSec: 60, defaultReps: 20, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'walking_lunge', name: 'Walking Lunge', category: 'Legs', format: 'bodyweight', modality: 'bodyweight', isLegExercise: true, equipment: 'Bodyweight', defaultRestSec: 60, defaultReps: 16, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'weighted_lunge', name: 'Dumbbell Lunge', category: 'Legs', format: 'weighted', modality: 'weighted', isLegExercise: true, equipment: 'Dumbbells', defaultRestSec: 90, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'wall_sit', name: 'Wall Sit Hold', category: 'Legs', format: 'timed', modality: 'static_hold', isLegExercise: true, equipment: 'Bodyweight', defaultRestSec: 60, defaultReps: 0, defaultDurationSec: 60, defaultDistanceMiles: 0 },

  // Core & Weighted Holds (7)
  { id: 'plank_hold', name: 'Plank Hold', category: 'Core', format: 'timed', modality: 'static_hold', isLegExercise: false, equipment: 'Bodyweight', defaultRestSec: 60, defaultReps: 0, defaultDurationSec: 60, defaultDistanceMiles: 0 },
  { id: 'side_plank_hold', name: 'Side Plank Hold', category: 'Core', format: 'timed', modality: 'static_hold', isLegExercise: false, equipment: 'Bodyweight', defaultRestSec: 45, defaultReps: 0, defaultDurationSec: 45, defaultDistanceMiles: 0 },
  { id: 'dead_hang', name: 'Bar Dead Hang', category: 'Core', format: 'timed', modality: 'static_hold', isLegExercise: false, equipment: 'Pull-Up Bar', defaultRestSec: 60, defaultReps: 0, defaultDurationSec: 45, defaultDistanceMiles: 0 },
  { id: 'farmers_walk', name: "Farmer's Walk", category: 'Core', format: 'timed', modality: 'weighted_hold', isLegExercise: false, equipment: 'Dumbbells / Trap Bar', defaultRestSec: 90, defaultReps: 0, defaultDurationSec: 45, defaultDistanceMiles: 0 },
  { id: 'weighted_plank', name: 'Weighted Plank Hold', category: 'Core', format: 'timed', modality: 'weighted_hold', isLegExercise: false, equipment: 'Weight Plate', defaultRestSec: 60, defaultReps: 0, defaultDurationSec: 45, defaultDistanceMiles: 0 },
  { id: 'hanging_leg_raise', name: 'Hanging Leg Raise', category: 'Core', format: 'bodyweight', modality: 'bodyweight', isLegExercise: false, equipment: 'Pull-Up Bar', defaultRestSec: 60, defaultReps: 12, defaultDurationSec: 0, defaultDistanceMiles: 0 },
  { id: 'ab_wheel_rollout', name: 'Ab Wheel Rollout', category: 'Core', format: 'bodyweight', modality: 'bodyweight', isLegExercise: false, equipment: 'Ab Wheel', defaultRestSec: 75, defaultReps: 10, defaultDurationSec: 0, defaultDistanceMiles: 0 },

  // Cardio (6: distance/sprint + timed)
  { id: 'treadmill_run', name: 'Treadmill Run', category: 'Cardio', format: 'cardio', modality: 'cardio_timed', isLegExercise: false, equipment: 'Treadmill', defaultRestSec: 60, defaultReps: 0, defaultDurationSec: 1200, defaultDistanceMiles: 2.0 },
  { id: 'outdoor_run', name: 'Outdoor Distance Run', category: 'Cardio', format: 'cardio', modality: 'cardio_distance', isLegExercise: false, equipment: 'Track / Road', defaultRestSec: 60, defaultReps: 0, defaultDurationSec: 1500, defaultDistanceMiles: 2.5 },
  { id: 'sprint_drills', name: 'Sprint Drills', category: 'Cardio', format: 'cardio', modality: 'cardio_distance', isLegExercise: false, equipment: 'Track / Field', defaultRestSec: 90, defaultReps: 0, defaultDurationSec: 600, defaultDistanceMiles: 1.0 },
  { id: 'stationary_bike', name: 'Stationary Bike', category: 'Cardio', format: 'cardio', modality: 'cardio_timed', isLegExercise: false, equipment: 'Bike', defaultRestSec: 60, defaultReps: 0, defaultDurationSec: 1200, defaultDistanceMiles: 5.0 },
  { id: 'rowing_machine', name: 'Rowing Machine', category: 'Cardio', format: 'cardio', modality: 'cardio_timed', isLegExercise: false, equipment: 'Rower', defaultRestSec: 60, defaultReps: 0, defaultDurationSec: 900, defaultDistanceMiles: 1.5 },
  { id: 'jump_rope', name: 'Jump Rope', category: 'Cardio', format: 'cardio', modality: 'cardio_timed', isLegExercise: false, equipment: 'Jump Rope', defaultRestSec: 60, defaultReps: 0, defaultDurationSec: 600, defaultDistanceMiles: 0 },

  // Mobility / Yoga (4)
  { id: 'hip_flexor_stretch', name: 'Hip Flexor Stretch', category: 'Mobility', format: 'timed', modality: 'mobility_yoga', isLegExercise: false, equipment: 'Mat', defaultRestSec: 30, defaultReps: 0, defaultDurationSec: 120, defaultDistanceMiles: 0 },
  { id: 'thoracic_rotation', name: 'Thoracic Spine Mobility', category: 'Mobility', format: 'timed', modality: 'mobility_yoga', isLegExercise: false, equipment: 'Mat', defaultRestSec: 30, defaultReps: 0, defaultDurationSec: 120, defaultDistanceMiles: 0 },
  { id: 'yoga_flow', name: 'Vinyasa Yoga Flow', category: 'Mobility', format: 'timed', modality: 'mobility_yoga', isLegExercise: false, equipment: 'Mat', defaultRestSec: 30, defaultReps: 0, defaultDurationSec: 600, defaultDistanceMiles: 0 },
  { id: 'full_body_stretch', name: 'Static Recovery Stretch', category: 'Mobility', format: 'timed', modality: 'mobility_yoga', isLegExercise: false, equipment: 'Mat', defaultRestSec: 30, defaultReps: 0, defaultDurationSec: 600, defaultDistanceMiles: 0 },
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
    modality: item.modality,
    isLegExercise: item.isLegExercise,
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
    notes: 'Back density, rear delts, and grip pulling endurance.',
    exercises: [
      pick('barbell_row', 4, { targetReps: 8, restSeconds: 120 }),
      pick('pull_up', 3, { targetReps: 8, restSeconds: 120 }),
      pick('seated_cable_row', 3, { targetReps: 10, restSeconds: 90 }),
      pick('face_pull', 3, { targetReps: 15, restSeconds: 60 }),
      pick('dead_hang', 2, { targetDurationSec: 45, restSeconds: 60 }),
    ],
  },
  {
    id: 'starter_leg_day',
    name: 'Leg Day',
    category: 'legs',
    gravityLabel: '50x Gravity',
    notes: 'Lower-body power fueling both Strength and Speed (50/50 split).',
    exercises: [
      pick('barbell_squat', 4, { targetReps: 6, restSeconds: 150 }),
      pick('romanian_deadlift', 3, { targetReps: 8, restSeconds: 120 }),
      pick('leg_press', 3, { targetReps: 10, restSeconds: 120 }),
      pick('weighted_lunge', 3, { targetReps: 10, restSeconds: 90 }),
      pick('wall_sit', 2, { targetDurationSec: 60, restSeconds: 60 }),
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
    notes: 'Deadlift drive, unilateral balance, and loaded carries.',
    exercises: [
      pick('conventional_deadlift', 3, { targetReps: 5, restSeconds: 180 }),
      pick('barbell_squat', 3, { targetReps: 8, restSeconds: 150 }),
      pick('bulgarian_split_squat', 3, { targetReps: 10, restSeconds: 90 }),
      pick('farmers_walk', 3, { targetDurationSec: 45, restSeconds: 90 }),
      pick('plank_hold', 3, { targetDurationSec: 60, restSeconds: 60 }),
    ],
  },
  {
    id: 'starter_full_body_chamber',
    name: 'Full Body Chamber',
    category: 'full_body',
    gravityLabel: '100x Gravity',
    notes: 'Total-body session hitting STR, SPD, END, and KI together.',
    exercises: [
      pick('barbell_squat', 3, { targetReps: 6, restSeconds: 150 }),
      pick('barbell_bench_press', 3, { targetReps: 8, restSeconds: 120 }),
      pick('single_arm_db_row', 3, { targetReps: 10, restSeconds: 75 }),
      pick('push_up', 3, { targetReps: 15, restSeconds: 60 }),
      pick('hip_flexor_stretch', 2, { targetDurationSec: 120, restSeconds: 30 }),
    ],
  },
  {
    id: 'starter_conditioning_ki',
    name: 'Conditioning & Ki Flow',
    category: 'conditioning',
    gravityLabel: '15x Gravity',
    notes: 'Cardio tempo, isometric holds, and mobility/yoga recovery.',
    exercises: [
      pick('treadmill_run', 1, { targetDurationSec: 1200, targetDistanceMiles: 2.0, restSeconds: 60 }),
      pick('sprint_drills', 1, { targetDurationSec: 600, targetDistanceMiles: 1.0, restSeconds: 90 }),
      pick('plank_hold', 3, { targetDurationSec: 60, restSeconds: 45 }),
      pick('yoga_flow', 1, { targetDurationSec: 600, restSeconds: 30 }),
    ],
  },
];

export interface LastExerciseSessionEntry {
  completedAtMs: number;
  routineName: string;
  sets: ExerciseSetLog[];
}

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

export function getLastExercisePerformance(
  exerciseId: string,
  pastWorkouts: WorkoutSession[]
): ExerciseSetLog[] {
  return getLastExerciseSessionMeta(exerciseId, pastWorkouts)?.sets ?? [];
}
