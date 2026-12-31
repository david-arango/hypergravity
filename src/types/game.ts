import {
  ActiveBattleState,
  AttributeKey,
  AttributeSet,
  AttributeValues,
  CapsuleShopSnapshot,
  EncounterSlot,
  EnemyArchetype,
  EnemyTier,
  ExerciseModality,
  ItemRarity,
  TacticalModifierId,
  V2LineageId,
  WeeklyGoalBoardState,
} from './rpgV2';

export * from './rpgV2';

export type LineageId = V2LineageId;

export type BodyFrame = 'masc' | 'fem';
export type UnitWeight = 'lbs' | 'kg';
export type UnitDistance = 'mi' | 'km';
export type SetTag = 'warmup' | 'working' | 'drop' | 'failure';
export type ExerciseFormat = 'weighted' | 'bodyweight' | 'timed' | 'cardio';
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
  auraPresetId: string;
  scouterColor: string;
}

export interface FighterProfile {
  schemaVersion: 2;
  uid: string;
  name: string;
  lineage: LineageId;
  appearance: FighterAppearance;
  level: number;
  currentXp: number;
  totalXpEarned: number;
  peakLevel: number;
  /** Cosmetic DBZ Scouter flavor readout only; mechanical PL is `level`. */
  powerLevel: number;
  attributes: AttributeSet;
  activeEquipmentId: string | null;
  unlockedEquipment: string[];
  unlockedScars: string[];
  unlockedAuras: string[];
  battlePoints: number;
  zeni: number;
  recoveryBeans: number;
  weeklyTarget: number;
  pendingWeeklyTarget: number | null;
  streakActive: boolean;
  streakWeeks: number;
  workoutsThisWeek: number;
  currentWeekKey: string;
  cardioXpToday: number;
  mobilityXpToday: number;
  workingSetsToday: number;
  lastWorkoutDayKey: string;
  zenkaiActive: boolean;
  activeFormIndex: number;
  prSurgeStacks: number;
  weeklyBoard: WeeklyGoalBoardState;
  activeEncounters: EncounterSlot[];
  capsuleShop: CapsuleShopSnapshot | null;
  activeBattle: ActiveBattleState | null;
  equippedMoves: string[];
  unlockedCosmetics: string[];
  unlockedMoves: string[];
  defeatedBossIds: string[];
  unitWeight: UnitWeight;
  unitDistance: UnitDistance;
  soundMuted: boolean;
  lastWorkoutAtMs: number;
  decayAppliedAtMs: number;
  decayTicksApplied: number;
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
  silhouetteNote: string;
  buffAttr: AttributeKey;
  nerfAttr: AttributeKey;
  perkName: string;
  perkDescription: string;
  starterTechniqueId: string;
  defaultSkin: string;
  skinOptions: { name: string; hex: string }[];
  eyeOptions: { name: string; hex: string }[];
  hairStyleIds: string[];
  starterOutfit: { topId: string; bottomId: string; bootsId: string };
  defaultHairColor: string;
  defaultEyeColor: string;
  defaultAura: string;
  defaultAuraPresetId: string;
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
  overdriveGrade: number; // 0 for Base/named, 1+ for infinite Overdrive Grades
}

export interface DecayStateEvaluation {
  status: 'active' | 'frozen' | 'warning' | 'decaying';
  isRusty: boolean;
  hoursIdle: number;
  graceHours: number;
  decayCadenceHours: number;
  hoursUntilDecay: number;
  freezeStacksActive: number;
  levelsLost: number;
  streakReset: boolean;
  missedWeeklyGoal: boolean;
  weekRolledOver: boolean;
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
  modality: ExerciseModality;
  isLegExercise: boolean;
  restSeconds?: number;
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
  xpBonus?: number;
}

export interface WorkoutSession {
  id?: string;
  ownerId: string;
  routineName: string;
  durationSec: number;
  workingSetsCount: number;
  cardioMinutes: number;
  mobilityMinutes: number;
  totalVolumeLbs: number;
  prCount: number;
  isValidSession: boolean;
  prPromoted: boolean;
  xpEarned: number;
  attributeXpGains: AttributeValues;
  bpEarned: number;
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
  modality: ExerciseModality;
  isLegExercise: boolean;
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
  encounterType: 'saga' | 'procedural';
  bossId: string;
  bossName: string;
  enemyTier?: EnemyTier;
  isBandit?: boolean;
  isReplay: boolean;
  outcome: 'victory' | 'defeat' | 'fled';
  emboldenedRefund?: boolean;
  bpSpent: number;
  turnsTaken: number;
  zeniEarned: number;
  zeniLost?: number;
  salvageZeni?: number;
  droppedCosmeticId: string;
  droppedEquipmentId?: string;
  droppedMoveId: string;
  recoveryBeanAwarded?: boolean;
  fighterLevel: number;
  completedAtMs: number;
  createdAt: string;
}

export interface WorkoutRewardCalculation {
  isValidSession: boolean;
  prPromoted: boolean;
  workingSetsCount: number;
  cardioMinutes: number;
  cardioKm: number;
  mobilityMinutes: number;
  totalVolumeLbs: number;
  prHighlights: WorkoutPRHighlight[];
  rawXpTotal: number;
  floorScaled: boolean;
  prBonusXp: number;
  attributeXpGains: AttributeValues;
  attributeLevelsBefore: AttributeValues;
  attributeLevelsAfter: AttributeValues;
  newlyUnlockedTechIds: string[];
  unlockedEncounter: EncounterSlot | null;
  prStacksAdded: number;
  streakMultiplier: number;
  zenkaiApplied: boolean;
  xpEarned: number;
  bpEarned: number;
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
  priceZeni: number; // 0 if starter or boss trophy
  source: 'starter' | 'shop' | 'boss';
  lineageId?: LineageId;
  bossSourceId?: string;
  accentColor: string;
  secondaryColor?: string;
  rarity: ItemRarity;
}

export interface ExerciseCatalogItem {
  id: string;
  name: string;
  category: 'Chest' | 'Back' | 'Shoulders' | 'Arms' | 'Legs' | 'Core' | 'Cardio' | 'Mobility';
  format: ExerciseFormat;
  modality: ExerciseModality;
  isLegExercise: boolean;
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
  archetype: EnemyArchetype;
  recommendedWorkouts: number;
  recommendedLevel: number;
  minBpGate: number;
  powerLevelDisplay: number;
  attributes: AttributeValues;
  modifiers?: TacticalModifierId[];
  roll1ZeniReward: number;
  droppedCosmeticId: string;
  droppedCosmeticName: string;
  droppedEquipmentId: string;
  droppedEquipmentName: string;
  droppedMoveId: string;
  droppedMoveName: string;
  themeColor: string;
  accentColor: string;
  intents: BossIntent[];
}

export type AppTab = 'deck' | 'gym' | 'radar' | 'shop' | 'stats';
