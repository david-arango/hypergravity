export type LineageId = 'primal' | 'terran' | 'veridian' | 'cyber' | 'frost';

export type BodyFrame = 'masc' | 'fem';
export type UnitWeight = 'lbs' | 'kg';
export type UnitDistance = 'mi' | 'km';
export type SetTag = 'warmup' | 'working' | 'drop' | 'failure';
export type ExerciseFormat = 'weighted' | 'bodyweight' | 'timed' | 'cardio';
export type StatAffinity = 'str' | 'spd' | 'ki';
export type RoutineCategory =
  | 'push'
  | 'pull'
  | 'legs'
  | 'upper'
  | 'lower'
  | 'full_body'
  | 'conditioning'
  | 'custom';

export interface FighterAppearance {
  bodyFrame: BodyFrame;
  skinColor: string;
  hairStyle: string;
  hairColor: string;
  eyeStyle: string;
  eyeColor: string;
  scarStyle: string;
  tailEnabled: boolean;
  topId: string;
  bottomId: string;
  bootsId: string;
  accessoryId: string;
  auraColor: string;
  scouterColor: string;
}

export interface FighterStats {
  str: number;
  spd: number;
  ki: number;
  maxHp: number;
}

export interface FighterProfile {
  uid: string;
  name: string;
  lineage: LineageId;
  appearance: FighterAppearance;
  level: number;
  currentXp: number;
  totalXpEarned: number;
  peakLevel: number;
  powerLevel: number;
  stats: FighterStats;
  battlePoints: number;
  zeni: number;
  recoveryBeans: number;
  weeklyTarget: number;
  streakWeeks: number;
  workoutsThisWeek: number;
  currentWeekKey: string;
  bpWorkoutsToday: number;
  workingSetsToday: number;
  lastWorkoutDayKey: string;
  zenkaiActive: boolean;
  activeFormIndex: number;
  equippedMoves: string[];
  unlockedCosmetics: string[];
  unlockedMoves: string[];
  defeatedBossIds: string[];
  unitWeight: UnitWeight;
  unitDistance: UnitDistance;
  soundMuted: boolean;
  lastWorkoutAtMs: number;
  decayAppliedAtMs: number;
  decayFreezeUntilMs: number;
  createdAt: string;
  updatedAt: string;
}

export interface LineageDefinition {
  id: LineageId;
  name: string;
  shortName: string;
  homageLabel: string;
  tagline: string;
  perkName: string;
  perkDescription: string;
  defaultSkin: string;
  skinOptions: string[];
  defaultHairColor: string;
  defaultAura: string;
  baseGraceHours: number;
  namedForms: {
    level: number;
    name: string;
    shortTag: string;
    auraColor: string;
    hairColor: string;
    eyeColor: string;
    powerMult: number;
    lightning: boolean;
  }[];
}

export interface PhysiqueTierInfo {
  tier: 1 | 2 | 3 | 4 | 5;
  label: string;
  minLevel: number;
  maxLevel: number | null;
  description: string;
}

export interface TransformationForm {
  index: number; // 0 = Base
  levelRequired: number;
  name: string;
  shortTag: string;
  auraColor: string;
  hairColor: string | null;
  eyeColor: string | null;
  powerMult: number;
  lightning: boolean;
  overdriveGrade: number; // 0 for Base/named, 1+ for infinite Ascended Grades
}

export interface DecayStateEvaluation {
  status: 'active' | 'frozen' | 'warning' | 'early_decay' | 'heavy_decay';
  isRusty: boolean;
  hoursIdle: number;
  graceHours: number;
  hoursUntilDecay: number;
  xpDrained: number;
  levelsLost: number;
  streakReset: boolean;
  missedWeeklyGoal: boolean;
  formDroppedToBase: boolean;
  updatedFighter: FighterProfile;
  summaryText: string;
}

export interface ExerciseSetLog {
  id: string;
  tag: SetTag;
  completed: boolean;
  weightLbs: number;
  reps: number;
  durationSec: number;
  distanceMiles: number;
  rpe: number;
}

export interface LoggedExercise {
  exerciseId: string;
  name: string;
  category: string;
  format: ExerciseFormat;
  statAffinity: StatAffinity;
  sets: ExerciseSetLog[];
  notes?: string;
}

export interface WorkoutPRHighlight {
  exerciseId: string;
  exerciseName: string;
  metric: '1RM' | 'REPS' | 'TIME' | 'DISTANCE';
  previousValue: number;
  newValue: number;
  label: string;
}

export interface WorkoutSession {
  id?: string;
  ownerId: string;
  routineName: string;
  durationSec: number;
  workingSetsCount: number;
  cardioMinutes: number;
  totalVolumeLbs: number;
  prCount: number;
  isValidSession: boolean;
  xpEarned: number;
  bpEarned: number;
  zeniEarned: number;
  streakMultiplier: number;
  zenkaiApplied: boolean;
  levelBefore: number;
  levelAfter: number;
  powerLevelAfter: number;
  exercises: LoggedExercise[];
  prHighlights: WorkoutPRHighlight[];
  completedAtMs: number;
  createdAt: string;
}

export interface RoutineExerciseTemplate {
  exerciseId: string;
  name: string;
  category: string;
  format: ExerciseFormat;
  statAffinity: StatAffinity;
  targetSets: number;
  targetReps: number;
  targetDurationSec: number;
  targetDistanceMiles: number;
  restSeconds: number;
}

export interface CustomRoutine {
  id?: string;
  ownerId: string;
  name: string;
  category: RoutineCategory;
  notes: string;
  exercises: RoutineExerciseTemplate[];
  updatedAtMs: number;
  createdAt: string;
  updatedAt: string;
}

export interface BattleLog {
  id?: string;
  ownerId: string;
  bossId: string;
  bossName: string;
  isReplay: boolean;
  outcome: 'victory' | 'defeat' | 'retreat';
  bpSpent: number;
  turnsTaken: number;
  zeniEarned: number;
  droppedCosmeticId: string;
  droppedMoveId: string;
  fighterLevel: number;
  completedAtMs: number;
  createdAt: string;
}

export interface WorkoutRewardCalculation {
  isValidSession: boolean;
  workingSetsCount: number;
  cardioMinutes: number;
  totalVolumeLbs: number;
  prHighlights: WorkoutPRHighlight[];
  baseXp: number;
  prBonusXp: number;
  streakMultiplier: number;
  zenkaiMultiplier: number;
  xpEarned: number;
  bpEarned: number;
  bpCappedToday: boolean;
  zeniEarned: number;
  recoveryBeanAwarded: boolean;
  statGains: FighterStats;
  levelBefore: number;
  levelAfter: number;
  xpIntoLevelAfter: number;
  physiqueTierBefore: PhysiqueTierInfo;
  physiqueTierAfter: PhysiqueTierInfo;
  newlyUnlockedForms: TransformationForm[];
  powerLevelBefore: number;
  powerLevelAfter: number;
  newPeakReached: boolean;
  updatedFighter: FighterProfile;
}

export type CosmeticSlot = 'hair' | 'top' | 'bottom' | 'boots' | 'accessory' | 'aura';

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  priceZeni: number; // 0 if starter or trophy
  source: 'starter' | 'shop' | 'boss';
  bossSourceId?: string;
  accentColor: string;
  secondaryColor?: string;
  rarity: 'standard' | 'rare' | 'epic' | 'legendary';
}

export interface SignatureMove {
  id: string;
  name: string;
  shortName: string;
  description: string;
  bpCost: number;
  kiCost: number;
  powerMultiplier: number;
  hitCount: number;
  beamColor: string;
  beamCoreColor: string;
  priceZeni: number;
  source: 'starter' | 'shop' | 'boss';
  bossSourceId?: string;
}

export interface ExerciseCatalogItem {
  id: string;
  name: string;
  category: 'Chest' | 'Back' | 'Shoulders' | 'Arms' | 'Legs' | 'Core' | 'Cardio' | 'Mobility';
  format: ExerciseFormat;
  statAffinity: StatAffinity;
  equipment: string;
  defaultRestSec: number;
  defaultReps: number;
  defaultDurationSec: number;
  defaultDistanceMiles: number;
}

export interface StarterRoutineTemplate {
  id: string;
  name: string;
  category: RoutineCategory;
  notes: string;
  gravityLabel: string;
  exercises: RoutineExerciseTemplate[];
}

export type BossIntentType = 'assault' | 'heavy' | 'barrage' | 'fortify' | 'ultimate';

export interface BossIntent {
  type: BossIntentType;
  label: string;
  damageMultiplier: number;
  guardBonus?: number;
  telegraphText: string;
}

export interface SagaBoss {
  id: string;
  order: number;
  sagaName: string;
  name: string;
  title: string;
  description: string;
  recommendedWorkouts: number;
  recommendedBp: number;
  recommendedLevel: number;
  powerLevelDisplay: number;
  maxHp: number;
  attack: number;
  defense: number;
  zeniReward: number;
  replayZeniReward: number;
  droppedCosmeticId: string;
  droppedCosmeticName: string;
  droppedMoveId: string;
  droppedMoveName: string;
  themeColor: string;
  accentColor: string;
  intents: BossIntent[];
}

export type AppTab = 'deck' | 'gym' | 'sagas' | 'shop' | 'stats';
