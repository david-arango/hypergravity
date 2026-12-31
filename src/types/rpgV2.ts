export type V2LineageId = 'primal' | 'cyber' | 'veridian' | 'frost';

export type AttributeKey = 'str' | 'spd' | 'end' | 'ki';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type ExerciseModality =
  | 'weighted'
  | 'bodyweight'
  | 'static_hold'
  | 'weighted_hold'
  | 'cardio_distance'
  | 'cardio_timed'
  | 'mobility_yoga';

export type EnemyTier = 1 | 2 | 3 | 4;

export type EnemyArchetype = 'bruiser' | 'speedster' | 'tank' | 'ki_caster';

export type EnemyModelVariant = 0 | 1 | 2 | 3;

export type EquipmentArchetype = 'str' | 'spd' | 'end' | 'ki' | 'hybrid';

export type TacticalModifierId =
  | 'high_gravity'
  | 'iron_shell'
  | 'phantom_reflex'
  | 'berserker_tempo'
  | 'ki_siphon'
  | 'thorns_plating'
  | 'overclocked_reflexes'
  | 'ruthless_precision';

export interface AttributeProgress {
  level: number;
  currentXp: number;
  peakLevel: number;
}

export type AttributeSet = Record<AttributeKey, AttributeProgress>;
export type AttributeValues = Record<AttributeKey, number>;

export type TechniqueEffectTag =
  | 'low_hp_bonus'
  | 'dodge_buff_2t'
  | 'crit_ki_refund'
  | 'dr_counter_2t'
  | 'armor_pierce'
  | 'guard_shatter'
  | 'adrenaline_sacrifice'
  | 'block_str_finisher'
  | 'dodge_buff_1t'
  | 'afterimage_feint'
  | 'speed_multi_hit'
  | 'phantom_barrage'
  | 'iron_brace'
  | 'fortified_guard'
  | 'second_wind'
  | 'unbreakable_bastion'
  | 'crit_mult_boost'
  | 'deep_meditation'
  | 'nova_beam'
  | 'supernova_overload'
  | 'twin_breaker'
  | 'speed_debuff'
  | 'squadron_volley'
  | 'royal_nova'
  | 'collapse_supernova';

export interface SignatureTechnique {
  id: string;
  name: string;
  shortName: string;
  source: 'lineage' | 'milestone' | 'boss';
  lineageId?: V2LineageId;
  bossSourceId?: string;
  gates: Partial<Record<AttributeKey, number>>;
  kiCost: number;
  /** When set, Ki cost is computed as round(maxKi * kiCostPctMax) instead of flat kiCost. */
  kiCostPctMax?: number;
  /** When true, drains all remaining Ki above kiCost (min cast cost) to scale damage. */
  drainsExtraKi?: boolean;
  cooldownTurns: number;
  maxUsesPerBattle?: number;
  powerMultiplier: number;
  hitCount: number;
  effectTag: TechniqueEffectTag;
  /** True for free Quick Actions (e.g. Adrenaline Sacrifice) that do not end the player's turn. */
  isQuickAction?: boolean;
  description: string;
  beamColor: string;
  beamCoreColor: string;
}

export interface EquipmentStatBonuses {
  meleeDamageFlat?: number;
  meleeDamagePct?: number;
  maxBlockPctBonus?: number;
  attackSpeedFlat?: number;
  dodgeChanceBonus?: number;
  maxHpFlat?: number;
  passiveDrBonus?: number;
  maxKiFlat?: number;
  critChanceBonus?: number;
  critMultiplierBonus?: number;
}

export type EquipmentPassiveTag =
  | 'guard_ki_surge'
  | 'crit_ki_refund'
  | 'armor_shred'
  | 'dodge_counter'
  | 'low_hp_fury'
  | 'thorn_guard'
  | 'opening_momentum'
  | 'execute_burst'
  | 'meditation_efficiency'
  | 'adaptive_aegis'
  | 'apex_dominion';

export interface ActiveEquipmentItem {
  id: string;
  name: string;
  rarity: ItemRarity;
  archetype: EquipmentArchetype;
  gates: Partial<Record<AttributeKey, number>>;
  statBonuses: EquipmentStatBonuses;
  passiveTag?: EquipmentPassiveTag;
  passiveDescription?: string;
  priceZeni: number;
  source: 'general' | 'boss';
  bossSourceId?: string;
  accentColor: string;
  description: string;
}

export interface TacticalModifierDefinition {
  id: TacticalModifierId;
  name: string;
  description: string;
  accentColor: string;
  kiCostAdd?: number;
  drBonus?: number;
  dodgeBonus?: number;
  damagePerTurnPct?: number;
  kiSiphonOnHit?: number;
  thornsPct?: number;
  speedPctBonus?: number;
  critChanceBonus?: number;
}

export interface ProceduralEnemy {
  id: string;
  name: string;
  title: string;
  tier: EnemyTier;
  powerLevel: number;
  archetype: EnemyArchetype;
  modelVariant?: EnemyModelVariant;
  attributes: AttributeValues;
  modifiers: TacticalModifierId[];
  isBandit: boolean;
  banditPurseZeni: number;
  themeColor: string;
  accentColor: string;
}

export interface ShopStockOffer {
  slotId: string;
  kind: 'equipment' | 'cosmetic' | 'bean';
  itemId: string;
  name: string;
  rarity: ItemRarity;
  basePriceZeni: number;
  purchased: boolean;
}

export interface WanderingMerchantOffer {
  id: string;
  name: string;
  offers: ShopStockOffer[];
  dismissed: boolean;
}

export interface LootDropResult {
  kind: 'equipment' | 'cosmetic';
  itemId: string;
  name: string;
  rarity: ItemRarity;
  isDuplicate: boolean;
  salvageZeni: number;
}

export interface LootCacheReward {
  zeniEarned: number;
  bpBonus: number;
  recoveryBeanAwarded: boolean;
  drop: LootDropResult;
}

export interface SagaRoll1Result {
  kind: 'zeni' | 'bean';
  zeniEarned: number;
  recoveryBeanAwarded: boolean;
}

export interface SagaRoll2Result {
  kind: 'cosmetic' | 'equipment';
  itemId: string;
  name: string;
  rarity: ItemRarity;
  isDuplicate: boolean;
  salvageZeni: number;
  unrolledItemId: string;
  unrolledKind: 'cosmetic' | 'equipment';
}

export interface SagaFirstClearRewards {
  techniqueId: string;
  roll1: SagaRoll1Result;
  roll2: SagaRoll2Result;
}

export interface EncounterSlot {
  id: string;
  weekKey: string;
  slotIndex: number;
  kind: 'combat' | 'merchant' | 'cache';
  isPrOverride: boolean;
  status: 'active' | 'resolved' | 'fled' | 'expired';
  unlockedAtMs: number;
  enemy?: ProceduralEnemy;
  merchant?: WanderingMerchantOffer;
  cacheReward?: LootCacheReward;
}

export interface WeeklyGoalBoardState {
  weekKey: string;
  targetSlots: number;
  unlockedSlots: number;
}

export interface CapsuleShopSnapshot {
  weekKey: string;
  offers: ShopStockOffer[];
}

export interface DerivedCombatStats {
  effectiveAttrs: AttributeValues;
  baseMeleeDmg: number;
  maxBlockPct: number;
  minBlockPct: number;
  attackSpeed: number;
  maxAttacks: 1 | 2 | 3 | 4;
  dodgeChance: number;
  maxHp: number;
  passiveDr: number;
  maxKi: number;
  critChance: number;
  critMultiplier: number;
}

export interface CombatantBuffState {
  dodgeBonus: number;
  dodgeBonusTurns: number;
  drBonus: number;
  drBonusTurns: number;
  meleeDmgBonusPct: number;
  meleeDmgBonusTurns: number;
  counterDamageOnHit: number;
  counterTurns: number;
  afterimageEvadeActive: boolean;
  reflectBlockedPct: number;
  reflectTurns: number;
  fortifiedGuardActive: boolean;
  guaranteedCritNext: boolean;
  speedDebuffPct: number;
  speedDebuffTurns: number;
  deepMeditationTurnsLeft: number;
  activeGuardBlockPct: number;
  focusBonusPct: number;
}

export interface CombatantState {
  name: string;
  isBoss: boolean;
  archetype?: EnemyArchetype;
  modelVariant?: EnemyModelVariant;
  tier?: EnemyTier;
  powerLevel: number;
  baseAttributes: AttributeValues;
  lineageId?: V2LineageId;
  activeEquipmentId?: string | null;
  formIndex: number;
  formMult: number;
  prSurgeStacks: number;
  currentHp: number;
  maxHp: number;
  currentKi: number;
  maxKi: number;
  isGuarding: boolean;
  modifiers: TacticalModifierId[];
  buffs: CombatantBuffState;
}

export interface CombatTurnLogEntry {
  turn: number;
  actor: 'player' | 'enemy' | 'system';
  text: string;
}

export interface CombatPopupEvent {
  target: 'player' | 'enemy';
  text: string;
  color: string;
}

export interface CombatBeat {
  id: string;
  actor: 'player' | 'enemy' | 'system';
  actionKind:
    | 'strike'
    | 'technique'
    | 'guard'
    | 'charge'
    | 'transform'
    | 'quick_action'
    | 'meditate'
    | 'enemy_opening'
    | 'assault'
    | 'heavy'
    | 'barrage'
    | 'fortify'
    | 'ultimate';
  title: string;
  subtitle?: string;
  playerAnim: 'idle' | 'attack' | 'guard' | 'hit' | 'beam';
  enemyAnim: 'idle' | 'attack' | 'guard' | 'hit' | 'ultimate';
  beamColor?: string;
  beamCoreColor?: string;
  beamDirection?: 'player_to_enemy' | 'enemy_to_player';
  beamLabel?: string;
  popups: CombatPopupEvent[];
  stateAfter: ActiveBattleState;
}

export interface ActiveBattleState {
  battleId: string;
  encounterType: 'procedural' | 'saga';
  encounterSlotId?: string;
  bossId?: string;
  isReplay: boolean;
  isBandit: boolean;
  banditPurseZeni: number;
  enemyTier?: EnemyTier;
  startedAtMs: number;
  turn: number;
  turnStarted: boolean;
  turnOwner: 'player' | 'enemy';
  enemyActedThisTurn: boolean;
  attacksUsedThisTurn: number;
  tookActionThisTurn: boolean;
  playerCurrentBp: number;
  bpSpent: number;
  startingBp: number;
  startingZeni: number;
  equippedTechIds: string[];
  unlockedForms: { index: number; name: string; shortTag: string; powerMult: number; auraColor: string }[];
  cooldowns: Record<string, number>;
  usesRemaining: Record<string, number>;
  bossIntentIndex: number;
  bossIntentNames: string[];
  bossIntentMultipliers: number[];
  bossIntentTypes: ('assault' | 'heavy' | 'barrage' | 'fortify' | 'ultimate')[];
  bossIntentTelegraphs: string[];
  bossGuardBonus: number;
  bossFortified: boolean;
  player: CombatantState;
  enemy: CombatantState;
  log: CombatTurnLogEntry[];
  outcome: 'ongoing' | 'victory' | 'defeat';
  defeatReason?: 'hp' | 'bp' | 'recoil';
}

export type CombatActionInput =
  | { type: 'strike' }
  | { type: 'guard' }
  | { type: 'charge' }
  | { type: 'transform'; formIndex: number }
  | { type: 'technique'; techId: string }
  | { type: 'end_turn' };

export interface LoadoutValidationResult {
  valid: boolean;
  lockedEquipmentId: string | null;
  lockedEquipmentReason: string | null;
  lockedTechniqueIds: string[];
  lockedTechniqueReasons: Record<string, string>;
  errorMessage: string | null;
}

export interface CombatResolutionSummary {
  outcome: 'victory' | 'defeat';
  defeatReason?: 'hp' | 'bp' | 'recoil';
  encounterType: 'procedural' | 'saga';
  isReplay: boolean;
  emboldenedRefund: boolean;
  bpSpent: number;
  bpDelta: number;
  nextBp: number;
  zeniDelta: number;
  zeniLost: number;
  nextZeni: number;
  prStacksCleared: number;
  turnsTaken: number;
}
