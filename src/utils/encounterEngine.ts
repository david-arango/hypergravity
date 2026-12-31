import {
  getBossSignatureEquipment,
  getEquipmentByRarity,
  getSalvageValue,
  RARITY_BASE_PRICES,
} from '../data/equipmentCatalog';
import {
  AttributeValues,
  CapsuleShopSnapshot,
  EncounterSlot,
  EnemyArchetype,
  EnemyModelVariant,
  EnemyTier,
  ItemRarity,
  LootCacheReward,
  LootDropResult,
  ProceduralEnemy,
  SagaFirstClearRewards,
  ShopStockOffer,
  TacticalModifierId,
  V2LineageId,
  WanderingMerchantOffer,
} from '../types/rpgV2';
import { MODIFIER_DEFINITIONS } from './combatEngine';

export interface CosmeticDropCandidate {
  id: string;
  name: string;
  rarity: ItemRarity;
  source?: 'starter' | 'shop' | 'boss' | 'general';
  bossSourceId?: string;
  priceZeni?: number;
}

export function hasActionableEncounter(slot: EncounterSlot): boolean {
  if (slot.status !== 'active') return false;
  if (slot.kind === 'merchant') {
    return Boolean(
      slot.merchant &&
        !slot.merchant.dismissed &&
        slot.merchant.offers.some((o) => !o.purchased)
    );
  }
  return true;
}

export const ENEMY_TIER_RANGES: Record<EnemyTier, { minPl: number; maxPl: number | null; label: string }> = {
  1: { minPl: 1, maxPl: 15, label: 'Tier 1' },
  2: { minPl: 16, maxPl: 35, label: 'Tier 2' },
  3: { minPl: 36, maxPl: 60, label: 'Tier 3' },
  4: { minPl: 61, maxPl: null, label: 'Tier 4' },
};

export const BANDIT_PURSES: Record<EnemyTier, number> = {
  1: 100,
  2: 220,
  3: 400,
  4: 700,
};

export const LOOT_CACHE_ZENI: Record<EnemyTier, number> = {
  1: 100,
  2: 200,
  3: 350,
  4: 600,
};

export const SAGA_ROLL1_ZENI: Record<string, number> = {
  boss_radok: 200,
  boss_nappor: 350,
  boss_ginyar: 500,
  boss_vex: 750,
  boss_zeroth: 1000,
};

export const RECOVERY_BEAN_MERCHANT_PRICE = 1000;

export const ENEMY_DROP_WEIGHTS: Record<EnemyTier, Partial<Record<ItemRarity, number>>> = {
  1: { common: 75, uncommon: 25 },
  2: { common: 35, uncommon: 45, rare: 20 },
  3: { uncommon: 10, rare: 45, epic: 35, legendary: 10 },
  4: { rare: 20, epic: 50, legendary: 30 },
};

export const ENEMY_BEAN_DROP_CHANCE: Record<EnemyTier, number> = {
  1: 0,
  2: 0,
  3: 0.08,
  4: 0.1,
};

export const LOOT_CACHE_DROP_WEIGHTS: Partial<Record<ItemRarity, number>> = {
  common: 45,
  uncommon: 30,
  rare: 17,
  epic: 6,
  legendary: 2,
};

export const CAPSULE_SHOP_WEIGHTS: Partial<Record<ItemRarity, number>> = {
  common: 55,
  uncommon: 30,
  rare: 15,
};

export const WANDERING_MERCHANT_WEIGHTS: Partial<Record<ItemRarity, number>> = {
  uncommon: 35,
  rare: 35,
  epic: 22,
  legendary: 8,
};

export const TACTICAL_MODIFIER_IDS: TacticalModifierId[] = Object.keys(
  MODIFIER_DEFINITIONS
) as TacticalModifierId[];

const RARITY_ORDER: ItemRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

const ARCHETYPE_WEIGHTS: Record<EnemyArchetype, AttributeValues> = {
  bruiser: { str: 0.44, spd: 0.18, end: 0.26, ki: 0.12 },
  speedster: { str: 0.18, spd: 0.46, end: 0.14, ki: 0.22 },
  tank: { str: 0.24, spd: 0.12, end: 0.48, ki: 0.16 },
  ki_caster: { str: 0.12, spd: 0.22, end: 0.18, ki: 0.48 },
};

const ARCHETYPE_MODIFIER_POOLS: Record<EnemyArchetype, TacticalModifierId[]> = {
  bruiser: ['berserker_tempo', 'ruthless_precision', 'thorns_plating'],
  speedster: ['overclocked_reflexes', 'phantom_reflex', 'ruthless_precision'],
  tank: ['iron_shell', 'thorns_plating', 'berserker_tempo'],
  ki_caster: ['ki_siphon', 'ruthless_precision', 'phantom_reflex'],
};

const TIER_NAMES: Record<EnemyTier, string[]> = {
  1: ['Dockyard Brawler', 'Scrap Runner', 'Alley Enforcer', 'Dust Raider'],
  2: ['Cyber-Mercenary', 'Bounty Striker', 'Gravity Enforcer', 'Ion Stalker'],
  3: ['Rogue Champion', 'Bio-Horror Alpha', 'Shatter Duelist', 'Eclipse Marauder'],
  4: ['Apex Warlord', 'Orbital Anomaly', 'Void Tyrant', 'Starbreaker'],
};

const MERCHANT_NAMES = [
  'Capsule Nomad Taro',
  'Wandering Tinkerer Mina',
  'Orbital Peddler Jex',
  'Redline Broker Koda',
];

const ARCHETYPE_COLORS: Record<EnemyArchetype, { theme: string; accent: string }> = {
  bruiser: { theme: '#f97316', accent: '#fbbf24' },
  speedster: { theme: '#0ea5e9', accent: '#67e8f9' },
  tank: { theme: '#64748b', accent: '#cbd5e1' },
  ki_caster: { theme: '#a855f7', accent: '#e9d5ff' },
};

export function getEnemyTierForPL(pl: number): EnemyTier {
  const safe = Math.max(1, Math.round(pl));
  if (safe <= 15) return 1;
  if (safe <= 35) return 2;
  if (safe <= 60) return 3;
  return 4;
}

export function applyCyberScannerWeights(
  weights: Partial<Record<ItemRarity, number>>,
  isCyber: boolean
): Partial<Record<ItemRarity, number>> {
  if (!isCyber) return { ...weights };
  const present = RARITY_ORDER.filter((r) => (weights[r] ?? 0) > 0);
  const top2 = new Set(present.slice(-2));
  const boosted: Partial<Record<ItemRarity, number>> = {};
  for (const r of present) {
    const base = weights[r] ?? 0;
    boosted[r] = top2.has(r) ? base * 1.5 : base;
  }
  return boosted;
}

export function rollWeightedRarity(
  weights: Partial<Record<ItemRarity, number>>,
  isCyber: boolean,
  rng: () => number = Math.random
): ItemRarity {
  const adjusted = applyCyberScannerWeights(weights, isCyber);
  const entries = RARITY_ORDER.map((r) => [r, adjusted[r] ?? 0] as const).filter(
    ([, w]) => w > 0
  );
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  if (total <= 0 || entries.length === 0) return 'common';

  let cursor = rng() * total;
  for (const [rarity, weight] of entries) {
    cursor -= weight;
    if (cursor <= 0) return rarity;
  }
  return entries[entries.length - 1][0];
}

export function rollEnemyPowerLevel(
  playerOverallLevel: number,
  isPrOverride: boolean,
  rng: () => number = Math.random
): number {
  const base = Math.max(1, Math.round(playerOverallLevel));
  if (isPrOverride) {
    const mult = 1.0 + rng() * 1.0; // 1.0x - 2.0x
    return Math.max(1, Math.round(base * mult));
  }

  // Weighted RNG: highest probability inside 0.8x - 1.25x; lower-PL more common than higher-PL outside band
  const bandRoll = rng();
  let mult: number;
  if (bandRoll < 0.6) {
    mult = 0.8 + rng() * 0.45; // 0.8x - 1.25x
  } else if (bandRoll < 0.85) {
    mult = 0.35 + rng() * 0.45; // lower-PL band (25%)
  } else {
    mult = 1.25 + rng() * 0.65; // higher-PL band (15%)
  }
  return Math.max(1, Math.round(base * mult));
}

function allocateEnemyAttributes(
  pl: number,
  archetype: EnemyArchetype,
  rng: () => number
): AttributeValues {
  // Late-game PL 50+ scales upward gently to account for player mid-fight Transformations
  const transformFactor = pl >= 50 ? 1 + Math.min(0.85, (pl - 45) * 0.015) : 1;
  const totalBudget = Math.max(4, Math.round(pl * 4 * transformFactor));
  const w = ARCHETYPE_WEIGHTS[archetype];
  const jitter = () => 0.9 + rng() * 0.2;

  let str = Math.max(1, Math.round(totalBudget * w.str * jitter()));
  let spd = Math.max(1, Math.round(totalBudget * w.spd * jitter()));
  let end = Math.max(1, Math.round(totalBudget * w.end * jitter()));
  let ki = Math.max(1, Math.round(totalBudget * w.ki * jitter()));

  // Guarantee the archetype's signature attribute is strictly its highest stat.
  if (archetype === 'bruiser') str = Math.max(str, Math.max(spd, end, ki) + 1);
  if (archetype === 'speedster') spd = Math.max(spd, Math.max(str, end, ki) + 1);
  if (archetype === 'tank') end = Math.max(end, Math.max(str, spd, ki) + 1);
  if (archetype === 'ki_caster') ki = Math.max(ki, Math.max(str, spd, end) + 1);

  return { str, spd, end, ki };
}

function pickModifiers(
  archetype: EnemyArchetype,
  tier: EnemyTier,
  rng: () => number
): TacticalModifierId[] {
  const count = tier <= 2 ? 1 : 2;
  const pool = [...(ARCHETYPE_MODIFIER_POOLS[archetype] ?? TACTICAL_MODIFIER_IDS)];
  const picked: TacticalModifierId[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length);
    picked.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return picked;
}

export function generateProceduralEnemy(params: {
  id: string;
  playerLevel: number;
  isPrOverride: boolean;
  rng?: () => number;
}): ProceduralEnemy {
  const rng = params.rng ?? Math.random;
  const powerLevel = rollEnemyPowerLevel(params.playerLevel, params.isPrOverride, rng);
  const tier = getEnemyTierForPL(powerLevel);

  const archetypes: EnemyArchetype[] = ['bruiser', 'speedster', 'tank', 'ki_caster'];
  const archetype = archetypes[Math.floor(rng() * archetypes.length)];
  const modelVariant = Math.floor(rng() * 4) as EnemyModelVariant;
  const attributes = allocateEnemyAttributes(powerLevel, archetype, rng);
  const modifiers = pickModifiers(archetype, tier, rng);
  const isBandit = rng() < 0.25;
  const namePool = TIER_NAMES[tier];
  const baseName = namePool[Math.floor(rng() * namePool.length)];
  const colors = ARCHETYPE_COLORS[archetype];

  return {
    id: params.id,
    name: isBandit ? `Bandit ${baseName}` : baseName,
    title: `${ENEMY_TIER_RANGES[tier].label} ${archetype.replace('_', ' ').toUpperCase()}`,
    tier,
    powerLevel,
    archetype,
    modelVariant,
    attributes,
    modifiers,
    isBandit,
    banditPurseZeni: isBandit ? BANDIT_PURSES[tier] : 0,
    themeColor: isBandit ? '#ef4444' : colors.theme,
    accentColor: isBandit ? '#fde047' : colors.accent,
  };
}

function pickFromPool<T extends { id: string }>(
  pool: T[],
  preferUnownedIds: Set<string>,
  excludeIds: Set<string>,
  rng: () => number
): T | undefined {
  const available = pool.filter((item) => !excludeIds.has(item.id));
  if (available.length === 0) return undefined;
  const unowned = available.filter((item) => !preferUnownedIds.has(item.id));
  const target = unowned.length > 0 ? unowned : available;
  return target[Math.floor(rng() * target.length)];
}

function filterCosmeticsByRarity(
  cosmetics: CosmeticDropCandidate[],
  rarity: ItemRarity,
  defeatedBossIds: string[]
): CosmeticDropCandidate[] {
  const defeated = new Set(defeatedBossIds);
  return cosmetics.filter((c) => {
    if (c.source === 'starter') return false;
    if (c.rarity !== rarity) return false;
    if (c.source === 'boss') {
      return Boolean(c.bossSourceId && defeated.has(c.bossSourceId));
    }
    return true;
  });
}

export function rollEquipmentOrCosmeticDrop(params: {
  weights: Partial<Record<ItemRarity, number>>;
  lineage: V2LineageId;
  defeatedBossIds: string[];
  ownedEquipmentIds: string[];
  ownedCosmeticIds: string[];
  cosmeticPool: CosmeticDropCandidate[];
  rng?: () => number;
}): LootDropResult {
  const rng = params.rng ?? Math.random;
  const isCyber = params.lineage === 'cyber';
  const rarity = rollWeightedRarity(params.weights, isCyber, rng);
  const pickEquipment = rng() < 0.5;

  if (pickEquipment) {
    let eqPool = getEquipmentByRarity(rarity, params.defeatedBossIds);
    if (eqPool.length === 0) {
      eqPool = getEquipmentByRarity('common', params.defeatedBossIds);
    }
    const chosen = eqPool[Math.floor(rng() * eqPool.length)];
    const isDuplicate = params.ownedEquipmentIds.includes(chosen.id);
    return {
      kind: 'equipment',
      itemId: chosen.id,
      name: chosen.name,
      rarity: chosen.rarity,
      isDuplicate,
      salvageZeni: isDuplicate ? getSalvageValue(chosen.rarity) : 0,
    };
  }

  let cosPool = filterCosmeticsByRarity(params.cosmeticPool, rarity, params.defeatedBossIds);
  if (cosPool.length === 0) {
    cosPool = params.cosmeticPool.filter((c) => c.source !== 'starter' && c.source !== 'boss');
  }
  if (cosPool.length === 0) {
    // Fallback to equipment if caller passed an empty cosmetic pool
    const eqPool = getEquipmentByRarity(rarity, params.defeatedBossIds);
    const fallbackEq = (eqPool.length > 0 ? eqPool : getEquipmentByRarity('common'))[0];
    const isDup = params.ownedEquipmentIds.includes(fallbackEq.id);
    return {
      kind: 'equipment',
      itemId: fallbackEq.id,
      name: fallbackEq.name,
      rarity: fallbackEq.rarity,
      isDuplicate: isDup,
      salvageZeni: isDup ? getSalvageValue(fallbackEq.rarity) : 0,
    };
  }

  const chosen = cosPool[Math.floor(rng() * cosPool.length)];
  const isDuplicate = params.ownedCosmeticIds.includes(chosen.id);
  return {
    kind: 'cosmetic',
    itemId: chosen.id,
    name: chosen.name,
    rarity: chosen.rarity,
    isDuplicate,
    salvageZeni: isDuplicate ? getSalvageValue(chosen.rarity) : 0,
  };
}

export function rollEnemyDrop(params: {
  tier: EnemyTier;
  lineage: V2LineageId;
  defeatedBossIds: string[];
  ownedEquipmentIds: string[];
  ownedCosmeticIds: string[];
  cosmeticPool: CosmeticDropCandidate[];
  rng?: () => number;
}): { drop: LootDropResult; recoveryBeanAwarded: boolean } {
  const rng = params.rng ?? Math.random;
  const drop = rollEquipmentOrCosmeticDrop({
    weights: ENEMY_DROP_WEIGHTS[params.tier],
    lineage: params.lineage,
    defeatedBossIds: params.defeatedBossIds,
    ownedEquipmentIds: params.ownedEquipmentIds,
    ownedCosmeticIds: params.ownedCosmeticIds,
    cosmeticPool: params.cosmeticPool,
    rng,
  });
  const recoveryBeanAwarded = rng() < ENEMY_BEAN_DROP_CHANCE[params.tier];
  return { drop, recoveryBeanAwarded };
}

export function openLootCache(params: {
  playerLevel: number;
  lineage: V2LineageId;
  defeatedBossIds: string[];
  ownedEquipmentIds: string[];
  ownedCosmeticIds: string[];
  cosmeticPool: CosmeticDropCandidate[];
  rng?: () => number;
}): LootCacheReward {
  const rng = params.rng ?? Math.random;
  const tier = getEnemyTierForPL(params.playerLevel);
  const zeniEarned = LOOT_CACHE_ZENI[tier];
  const bpBonus = rng() < 0.25 ? 50 : 0;
  const recoveryBeanAwarded = rng() < 0.05;
  const drop = rollEquipmentOrCosmeticDrop({
    weights: LOOT_CACHE_DROP_WEIGHTS,
    lineage: params.lineage,
    defeatedBossIds: params.defeatedBossIds,
    ownedEquipmentIds: params.ownedEquipmentIds,
    ownedCosmeticIds: params.ownedCosmeticIds,
    cosmeticPool: params.cosmeticPool,
    rng,
  });
  return { zeniEarned, bpBonus, recoveryBeanAwarded, drop };
}

export function generateWanderingMerchant(params: {
  id: string;
  defeatedBossIds: string[];
  ownedEquipmentIds: string[];
  ownedCosmeticIds: string[];
  cosmeticPool: CosmeticDropCandidate[];
  rng?: () => number;
}): WanderingMerchantOffer {
  const rng = params.rng ?? Math.random;
  const offers: ShopStockOffer[] = [];
  const usedEq = new Set<string>();
  const usedCos = new Set<string>();
  const ownedEqSet = new Set(params.ownedEquipmentIds);
  const ownedCosSet = new Set(params.ownedCosmeticIds);

  // 2 Active Gear slots
  const merchantEqFallback = (['uncommon', 'rare', 'epic', 'legendary'] as ItemRarity[]).flatMap((r) =>
    getEquipmentByRarity(r, params.defeatedBossIds)
  );
  for (let i = 0; i < 2; i++) {
    const rarity = rollWeightedRarity(WANDERING_MERCHANT_WEIGHTS, false, rng);
    const pool = getEquipmentByRarity(rarity, params.defeatedBossIds);
    const chosen =
      pickFromPool(pool, ownedEqSet, usedEq, rng) ??
      pickFromPool(merchantEqFallback, ownedEqSet, usedEq, rng);
    if (chosen) {
      usedEq.add(chosen.id);
      offers.push({
        slotId: `${params.id}_eq_${i}`,
        kind: 'equipment',
        itemId: chosen.id,
        name: chosen.name,
        rarity: chosen.rarity,
        basePriceZeni: RARITY_BASE_PRICES[chosen.rarity],
        purchased: false,
      });
    }
  }

  // 2 Cosmetic slots
  const merchantCosFallback = params.cosmeticPool.filter(
    (c) =>
      c.source !== 'starter' &&
      (c.source !== 'boss' || Boolean(c.bossSourceId && params.defeatedBossIds.includes(c.bossSourceId)))
  );
  for (let i = 0; i < 2; i++) {
    const rarity = rollWeightedRarity(WANDERING_MERCHANT_WEIGHTS, false, rng);
    const pool = filterCosmeticsByRarity(params.cosmeticPool, rarity, params.defeatedBossIds);
    const chosen =
      pickFromPool(pool, ownedCosSet, usedCos, rng) ??
      pickFromPool(merchantCosFallback, ownedCosSet, usedCos, rng);
    if (chosen) {
      usedCos.add(chosen.id);
      offers.push({
        slotId: `${params.id}_cos_${i}`,
        kind: 'cosmetic',
        itemId: chosen.id,
        name: chosen.name,
        rarity: chosen.rarity,
        basePriceZeni: chosen.priceZeni ?? RARITY_BASE_PRICES[chosen.rarity],
        purchased: false,
      });
    }
  }

  // Very rare 6% chance to stock 1 Recovery Bean at 1,000 Zeni
  if (rng() < 0.06) {
    offers.push({
      slotId: `${params.id}_bean`,
      kind: 'bean',
      itemId: 'consumable_recovery_bean',
      name: 'Recovery Bean',
      rarity: 'legendary',
      basePriceZeni: RECOVERY_BEAN_MERCHANT_PRICE,
      purchased: false,
    });
  }

  const name = MERCHANT_NAMES[Math.floor(rng() * MERCHANT_NAMES.length)];
  return {
    id: params.id,
    name,
    offers,
    dismissed: false,
  };
}

function makeSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateWeeklyCapsuleShop(params: {
  weekKey: string;
  uid: string;
  ownedEquipmentIds: string[];
  ownedCosmeticIds: string[];
  defeatedBossIds: string[];
  cosmeticPool: CosmeticDropCandidate[];
}): CapsuleShopSnapshot {
  const rng = makeSeededRng(`${params.uid}:${params.weekKey}:capsule_shop_v2`);
  const offers: ShopStockOffer[] = [];
  const usedEq = new Set<string>();
  const usedCos = new Set<string>();
  const ownedEqSet = new Set(params.ownedEquipmentIds);
  const ownedCosSet = new Set(params.ownedCosmeticIds);

  // 3 Active Gear slots (Common - Rare; ZERO Recovery Beans)
  const capEqFallback = (['common', 'uncommon', 'rare'] as ItemRarity[]).flatMap((r) =>
    getEquipmentByRarity(r, params.defeatedBossIds)
  );
  for (let i = 0; i < 3; i++) {
    const rarity = rollWeightedRarity(CAPSULE_SHOP_WEIGHTS, false, rng);
    const pool = getEquipmentByRarity(rarity, params.defeatedBossIds);
    const chosen =
      pickFromPool(pool, ownedEqSet, usedEq, rng) ??
      pickFromPool(capEqFallback, ownedEqSet, usedEq, rng);
    if (chosen) {
      usedEq.add(chosen.id);
      offers.push({
        slotId: `cap_${params.weekKey}_eq_${i}`,
        kind: 'equipment',
        itemId: chosen.id,
        name: chosen.name,
        rarity: chosen.rarity,
        basePriceZeni: RARITY_BASE_PRICES[chosen.rarity],
        purchased: false,
      });
    }
  }

  // 3 Cosmetic slots (Common - Rare Armor, Scars & Auras; ZERO Recovery Beans)
  const capCosFallback = params.cosmeticPool.filter(
    (c) =>
      c.source !== 'starter' &&
      c.source !== 'boss' &&
      (c.rarity === 'common' || c.rarity === 'uncommon' || c.rarity === 'rare')
  );
  for (let i = 0; i < 3; i++) {
    const rarity = rollWeightedRarity(CAPSULE_SHOP_WEIGHTS, false, rng);
    const pool = filterCosmeticsByRarity(params.cosmeticPool, rarity, params.defeatedBossIds);
    const chosen =
      pickFromPool(pool, ownedCosSet, usedCos, rng) ??
      pickFromPool(capCosFallback, ownedCosSet, usedCos, rng);
    if (chosen) {
      usedCos.add(chosen.id);
      offers.push({
        slotId: `cap_${params.weekKey}_cos_${i}`,
        kind: 'cosmetic',
        itemId: chosen.id,
        name: chosen.name,
        rarity: chosen.rarity,
        basePriceZeni: chosen.priceZeni ?? RARITY_BASE_PRICES[chosen.rarity],
        purchased: false,
      });
    }
  }

  return { weekKey: params.weekKey, offers };
}

export function generateEncounterSlot(params: {
  id: string;
  weekKey: string;
  slotIndex: number;
  playerLevel: number;
  hasPR: boolean;
  lineage: V2LineageId;
  defeatedBossIds: string[];
  ownedEquipmentIds: string[];
  ownedCosmeticIds: string[];
  cosmeticPool: CosmeticDropCandidate[];
  merchantCosmeticPool?: CosmeticDropCandidate[];
  nowMs?: number;
  rng?: () => number;
}): EncounterSlot {
  const rng = params.rng ?? Math.random;
  const nowMs = params.nowMs ?? Date.now();

  if (params.hasPR) {
    return {
      id: params.id,
      weekKey: params.weekKey,
      slotIndex: params.slotIndex,
      kind: 'combat',
      isPrOverride: true,
      status: 'active',
      unlockedAtMs: nowMs,
      enemy: generateProceduralEnemy({
        id: `enemy_${params.id}`,
        playerLevel: params.playerLevel,
        isPrOverride: true,
        rng,
      }),
    };
  }

  const eventRoll = rng();
  if (eventRoll < 0.75) {
    return {
      id: params.id,
      weekKey: params.weekKey,
      slotIndex: params.slotIndex,
      kind: 'combat',
      isPrOverride: false,
      status: 'active',
      unlockedAtMs: nowMs,
      enemy: generateProceduralEnemy({
        id: `enemy_${params.id}`,
        playerLevel: params.playerLevel,
        isPrOverride: false,
        rng,
      }),
    };
  }

  if (eventRoll < 0.95) {
    return {
      id: params.id,
      weekKey: params.weekKey,
      slotIndex: params.slotIndex,
      kind: 'merchant',
      isPrOverride: false,
      status: 'active',
      unlockedAtMs: nowMs,
      merchant: generateWanderingMerchant({
        id: `merch_${params.id}`,
        defeatedBossIds: params.defeatedBossIds,
        ownedEquipmentIds: params.ownedEquipmentIds,
        ownedCosmeticIds: params.ownedCosmeticIds,
        cosmeticPool: params.merchantCosmeticPool ?? params.cosmeticPool,
        rng,
      }),
    };
  }

  return {
    id: params.id,
    weekKey: params.weekKey,
    slotIndex: params.slotIndex,
    kind: 'cache',
    isPrOverride: false,
    status: 'active',
    unlockedAtMs: nowMs,
    cacheReward: openLootCache({
      playerLevel: params.playerLevel,
      lineage: params.lineage,
      defeatedBossIds: params.defeatedBossIds,
      ownedEquipmentIds: params.ownedEquipmentIds,
      ownedCosmeticIds: params.ownedCosmeticIds,
      cosmeticPool: params.cosmeticPool,
      rng,
    }),
  };
}

export function rollSagaFirstClearRewards(params: {
  bossId: string;
  techniqueId: string;
  cosmeticId: string;
  cosmeticName: string;
  cosmeticRarity: ItemRarity;
  ownedEquipmentIds: string[];
  ownedCosmeticIds: string[];
  rng?: () => number;
}): SagaFirstClearRewards {
  const rng = params.rng ?? Math.random;

  // Roll 1: 85% Zeni vs 15% Recovery Bean
  const roll1Bean = rng() >= 0.85;
  const roll1Zeni = roll1Bean ? 0 : SAGA_ROLL1_ZENI[params.bossId] ?? 200;

  // Roll 2: 50% Signature Trophy Cosmetic vs 50% Signature Active Equipment (NO Recovery Bean)
  const sigEquip = getBossSignatureEquipment(params.bossId);
  const pickCosmetic = !sigEquip || rng() < 0.5;

  if (pickCosmetic) {
    const isDuplicate = params.ownedCosmeticIds.includes(params.cosmeticId);
    return {
      techniqueId: params.techniqueId,
      roll1: {
        kind: roll1Bean ? 'bean' : 'zeni',
        zeniEarned: roll1Zeni,
        recoveryBeanAwarded: roll1Bean,
      },
      roll2: {
        kind: 'cosmetic',
        itemId: params.cosmeticId,
        name: params.cosmeticName,
        rarity: params.cosmeticRarity,
        isDuplicate,
        salvageZeni: isDuplicate ? getSalvageValue(params.cosmeticRarity) : 0,
        unrolledItemId: sigEquip?.id ?? '',
        unrolledKind: 'equipment',
      },
    };
  }

  const isDuplicate = params.ownedEquipmentIds.includes(sigEquip.id);
  return {
    techniqueId: params.techniqueId,
    roll1: {
      kind: roll1Bean ? 'bean' : 'zeni',
      zeniEarned: roll1Zeni,
      recoveryBeanAwarded: roll1Bean,
    },
    roll2: {
      kind: 'equipment',
      itemId: sigEquip.id,
      name: sigEquip.name,
      rarity: sigEquip.rarity,
      isDuplicate,
      salvageZeni: isDuplicate ? getSalvageValue(sigEquip.rarity) : 0,
      unrolledItemId: params.cosmeticId,
      unrolledKind: 'cosmetic',
    },
  };
}
