import { describe, expect, it } from 'vitest';
import {
  applyCyberScannerWeights,
  BANDIT_PURSES,
  CosmeticDropCandidate,
  ENEMY_DROP_WEIGHTS,
  generateEncounterSlot,
  generateProceduralEnemy,
  generateWanderingMerchant,
  generateWeeklyCapsuleShop,
  getEnemyTierForPL,
  LOOT_CACHE_ZENI,
  openLootCache,
  RECOVERY_BEAN_MERCHANT_PRICE,
  rollEnemyDrop,
  rollSagaFirstClearRewards,
} from '../utils/encounterEngine';

const TEST_COSMETICS: CosmeticDropCandidate[] = [
  { id: 'cos_c1', name: 'Common Top', rarity: 'common', source: 'shop' },
  { id: 'cos_c2', name: 'Common Boots', rarity: 'common', source: 'shop' },
  { id: 'cos_u1', name: 'Uncommon Pants', rarity: 'uncommon', source: 'shop' },
  { id: 'cos_r1', name: 'Rare Helm', rarity: 'rare', source: 'shop' },
  { id: 'cos_e1', name: 'Epic Armor', rarity: 'epic', source: 'shop' },
  { id: 'cos_l1', name: 'Legendary Cape', rarity: 'legendary', source: 'shop' },
  { id: 'acc_scouter_emerald', name: 'Emerald Scouter', rarity: 'rare', source: 'boss', bossSourceId: 'boss_radok' },
];

describe('v2 Encounter, Loot & Vendor Engine', () => {
  it('maps fixed Enemy Tier boundaries cleanly including Tier 3 (36-60) and Tier 4 (61+)', () => {
    expect(getEnemyTierForPL(1)).toBe(1);
    expect(getEnemyTierForPL(15)).toBe(1);
    expect(getEnemyTierForPL(16)).toBe(2);
    expect(getEnemyTierForPL(35)).toBe(2);
    expect(getEnemyTierForPL(36)).toBe(3);
    expect(getEnemyTierForPL(60)).toBe(3);
    expect(getEnemyTierForPL(61)).toBe(4);
    expect(getEnemyTierForPL(150)).toBe(4);
  });

  it('enforces exact Bandit purses, Loot Cache Zeni, and non-Bandit zero base Zeni', () => {
    expect(BANDIT_PURSES).toEqual({ 1: 100, 2: 220, 3: 400, 4: 700 });
    expect(LOOT_CACHE_ZENI).toEqual({ 1: 100, 2: 200, 3: 350, 4: 600 });

    const nonBandit = generateEncounterSlot({
      id: 'slot_nb',
      weekKey: '2026-W53',
      slotIndex: 0,
      playerLevel: 10,
      hasPR: false,
      lineage: 'primal',
      defeatedBossIds: [],
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      cosmeticPool: TEST_COSMETICS,
      rng: () => 0.5, // combat, non-bandit
    });
    expect(nonBandit.kind).toBe('combat');
    expect(nonBandit.enemy?.isBandit).toBe(false);
    expect(nonBandit.enemy?.banditPurseZeni).toBe(0);
    expect(nonBandit.enemy?.modifiers.length).toBe(1); // T1-2 gets 1 modifier

    const prSlot = generateEncounterSlot({
      id: 'slot_pr',
      weekKey: '2026-W53',
      slotIndex: 1,
      playerLevel: 40,
      hasPR: true,
      lineage: 'primal',
      defeatedBossIds: [],
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      cosmeticPool: TEST_COSMETICS,
      rng: () => 0.99, // would roll cache without PR override
    });
    expect(prSlot.kind).toBe('combat');
    expect(prSlot.isPrOverride).toBe(true);
    expect(prSlot.enemy!.powerLevel).toBeGreaterThanOrEqual(40);
    expect(prSlot.enemy!.powerLevel).toBeLessThanOrEqual(80);
    expect(prSlot.enemy!.modifiers.length).toBe(2); // T3-4 gets 2 modifiers
  });

  it('applies Cyber Cache Scanner 1.5x boost strictly to top 2 rarities in a table', () => {
    const t2Cyber = applyCyberScannerWeights(ENEMY_DROP_WEIGHTS[2], true);
    expect(t2Cyber.common).toBe(35);
    expect(t2Cyber.uncommon).toBe(45 * 1.5);
    expect(t2Cyber.rare).toBe(20 * 1.5);

    const t1Normal = applyCyberScannerWeights(ENEMY_DROP_WEIGHTS[1], false);
    expect(t1Normal).toEqual({ common: 75, uncommon: 25 });
  });

  it('generates weekly 6-slot Capsule Shop with zero Recovery Beans and deterministic stock', () => {
    const shopA = generateWeeklyCapsuleShop({
      weekKey: '2026-W53',
      uid: 'u1',
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      defeatedBossIds: [],
      cosmeticPool: TEST_COSMETICS,
    });
    const shopB = generateWeeklyCapsuleShop({
      weekKey: '2026-W53',
      uid: 'u1',
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      defeatedBossIds: [],
      cosmeticPool: TEST_COSMETICS,
    });
    expect(shopA).toEqual(shopB);
    expect(shopA.offers).toHaveLength(6);
    expect(shopA.offers.filter((o) => o.kind === 'equipment')).toHaveLength(3);
    expect(shopA.offers.filter((o) => o.kind === 'cosmetic')).toHaveLength(3);
    expect(shopA.offers.some((o) => o.kind === 'bean')).toBe(false);
    expect(
      shopA.offers.every((o) => ['common', 'uncommon', 'rare'].includes(o.rarity))
    ).toBe(true);
  });

  it('generates Wandering Merchant with 4 slots plus rare 6% Recovery Bean at 1,000 Zeni', () => {
    const merchNoBean = generateWanderingMerchant({
      id: 'm1',
      defeatedBossIds: [],
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      cosmeticPool: TEST_COSMETICS,
      rng: () => 0.5,
    });
    expect(merchNoBean.offers).toHaveLength(4);
    expect(merchNoBean.offers.some((o) => o.kind === 'bean')).toBe(false);

    const merchWithBean = generateWanderingMerchant({
      id: 'm2',
      defeatedBossIds: [],
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      cosmeticPool: TEST_COSMETICS,
      rng: () => 0.01,
    });
    expect(merchWithBean.offers).toHaveLength(5);
    const bean = merchWithBean.offers.find((o) => o.kind === 'bean');
    expect(bean?.basePriceZeni).toBe(RECOVERY_BEAN_MERCHANT_PRICE);
  });

  it('awards 30% duplicate auto-salvage and excludes Recovery Beans from Saga Roll 2', () => {
    const cache = openLootCache({
      playerLevel: 20,
      lineage: 'cyber',
      defeatedBossIds: [],
      ownedEquipmentIds: ['eq_iron_knuckles'],
      ownedCosmeticIds: ['cos_c1'],
      cosmeticPool: TEST_COSMETICS,
      rng: () => 0.0,
    });
    expect(cache.zeniEarned).toBe(200);
    expect(cache.bpBonus).toBe(50);
    expect(cache.recoveryBeanAwarded).toBe(true);
    expect(cache.drop.isDuplicate).toBe(true);
    expect(cache.drop.salvageZeni).toBeGreaterThan(0);

    const t4Drop = rollEnemyDrop({
      tier: 4,
      lineage: 'primal',
      defeatedBossIds: [],
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      cosmeticPool: TEST_COSMETICS,
      rng: () => 0.05,
    });
    expect(t4Drop.recoveryBeanAwarded).toBe(true);

    // Saga Roll 1: 85% Zeni / 15% Bean; Roll 2: 50% Cosmetic / 50% Equipment (NO Bean)
    const sagaZeni = rollSagaFirstClearRewards({
      bossId: 'boss_radok',
      techniqueId: 'tech_twin_breaker_barrage',
      cosmeticId: 'acc_scouter_emerald',
      cosmeticName: 'Emerald Scouter',
      cosmeticRarity: 'rare',
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      rng: () => 0.2,
    });
    expect(sagaZeni.roll1.kind).toBe('zeni');
    expect(sagaZeni.roll1.zeniEarned).toBe(200);
    expect(sagaZeni.roll2.kind).toBe('cosmetic');
    expect(sagaZeni.roll2.unrolledItemId).toBe('eq_boss_radok_thrusters');

    const sagaBean = rollSagaFirstClearRewards({
      bossId: 'boss_zeroth',
      techniqueId: 'tech_collapse_supernova',
      cosmeticId: 'acc_weighted_cape',
      cosmeticName: 'Weighted Cape',
      cosmeticRarity: 'legendary',
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      rng: () => 0.9,
    });
    expect(sagaBean.roll1.kind).toBe('bean');
    expect(sagaBean.roll1.recoveryBeanAwarded).toBe(true);
    expect(sagaBean.roll2.kind).toBe('equipment');
    expect(sagaBean.roll2.itemId).toBe('eq_boss_zeroth_singularity');
    expect(sagaBean.roll2.unrolledItemId).toBe('acc_weighted_cape');
  });

  it('aligns procedural enemy primary attributes, modifier pools, and 0..3 model variants with archetype', () => {
    const allowedMods: Record<string, string[]> = {
      bruiser: ['berserker_tempo', 'ruthless_precision', 'thorns_plating'],
      speedster: ['overclocked_reflexes', 'phantom_reflex', 'ruthless_precision'],
      tank: ['iron_shell', 'thorns_plating', 'berserker_tempo'],
      ki_caster: ['ki_siphon', 'ruthless_precision', 'phantom_reflex'],
    };

    const seenVariants = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const seedRng = (() => {
        let s = (i + 1) * 9301;
        return () => {
          s = (s * 49297 + 233280) % 233280;
          return s / 233280;
        };
      })();
      const enemy = generateProceduralEnemy({
        id: `e_${i}`,
        playerLevel: 5 + (i % 70),
        isPrOverride: i % 5 === 0,
        rng: seedRng,
      });

      expect([0, 1, 2, 3]).toContain(enemy.modelVariant);
      seenVariants.add(enemy.modelVariant!);

      const { str, spd, end, ki } = enemy.attributes;
      if (enemy.archetype === 'bruiser') expect(str).toBeGreaterThan(Math.max(spd, end, ki));
      if (enemy.archetype === 'speedster') expect(spd).toBeGreaterThan(Math.max(str, end, ki));
      if (enemy.archetype === 'tank') expect(end).toBeGreaterThan(Math.max(str, spd, ki));
      if (enemy.archetype === 'ki_caster') expect(ki).toBeGreaterThan(Math.max(str, spd, end));

      for (const mod of enemy.modifiers) {
        expect(allowedMods[enemy.archetype]).toContain(mod);
      }
    }
    expect(seenVariants.size).toBe(4);
  });
});
