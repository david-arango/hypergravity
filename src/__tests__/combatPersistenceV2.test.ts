import { describe, expect, it } from 'vitest';
import {
  createInitialBattleState,
  executePlayerAction,
  resolveBattleSettlement,
  resolveEnemyOpeningTurn,
  validateCombatLoadout,
} from '../utils/combatEngine';
import {
  rollSagaFirstClearRewards,
  generateWanderingMerchant,
  openLootCache,
} from '../utils/encounterEngine';
import { sanitizeForFirestore } from '../utils/battlePersistence';
import { COSMETIC_ARMOR_POOL } from '../data/cosmeticsCatalog';
import { SAGA_BOSSES } from '../data/sagaBosses';

function hasUndefinedDeep(obj: unknown): boolean {
  if (obj === undefined) return true;
  if (obj === null || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) return obj.some(hasUndefinedDeep);
  return Object.values(obj as Record<string, unknown>).some(hasUndefinedDeep);
}

describe('v2 Radar Combat Persistence, Bandit Stakes & Saga Roll 1/2', () => {
  it('serializes ActiveBattleState with zero undefined keys and locks Turn-1 retreat once started', () => {
    const init = createInitialBattleState({
      battleId: 'b_persist_1',
      encounterType: 'procedural',
      encounterSlotId: 'slot_0',
      enemyTier: 1,
      enemyName: 'Test Bruiser',
      enemyPowerLevel: 5,
      enemyAttributes: { str: 5, spd: 5, end: 5, ki: 5 },
      enemyArchetype: 'bruiser',
      playerName: 'Kael',
      playerPowerLevel: 5,
      playerAttributes: { str: 6, spd: 8, end: 6, ki: 6 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: [{ index: 0, name: 'Base', shortTag: 'BASE', powerMult: 1, auraColor: '#f59e0b' }],
      playerBp: 150,
      playerZeni: 200,
      prSurgeStacks: 0,
    });
    expect(init.ok).toBe(true);
    if (!init.ok) return;

    expect(init.state.turnStarted).toBe(false);
    const cleanInit = sanitizeForFirestore(init.state);
    expect(hasUndefinedDeep(cleanInit)).toBe(false);

    // First action flips turnStarted = true (retreat locked permanently)
    const afterAct = executePlayerAction(cleanInit, { type: 'strike' }, () => 0.99);
    expect(afterAct.ok).toBe(true);
    if (!afterAct.ok) return;
    expect(afterAct.state.turnStarted).toBe(true);
    expect(hasUndefinedDeep(sanitizeForFirestore(afterAct.state))).toBe(false);
    expect(afterAct.state.log.length).toBeLessThanOrEqual(200);
  });

  it('forfeits 100% Zeni on Bandit defeat and awards purse + Emboldened BP refund on win', () => {
    const banditInit = createInitialBattleState({
      battleId: 'b_bandit',
      encounterType: 'procedural',
      encounterSlotId: 'slot_b',
      isBandit: true,
      banditPurseZeni: 220,
      enemyTier: 2,
      enemyName: 'Bandit Viper',
      enemyPowerLevel: 18,
      enemyAttributes: { str: 10, spd: 12, end: 10, ki: 10 },
      playerName: 'Kael',
      playerPowerLevel: 18,
      playerAttributes: { str: 10, spd: 8, end: 10, ki: 10 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: [],
      playerBp: 150,
      playerZeni: 750,
      prSurgeStacks: 0,
    });
    expect(banditInit.ok).toBe(true);
    if (!banditInit.ok) return;

    const opened = resolveEnemyOpeningTurn(banditInit.state, () => 0.99);
    const loseSettlement = resolveBattleSettlement({ ...opened, outcome: 'defeat', defeatReason: 'hp' });
    expect(loseSettlement.zeniLost).toBe(750);
    expect(loseSettlement.nextZeni).toBe(0);

    const winSettlement = resolveBattleSettlement({ ...opened, outcome: 'victory' });
    expect(winSettlement.emboldenedRefund).toBe(true);
    expect(winSettlement.bpDelta).toBe(0);
    expect(winSettlement.zeniDelta).toBe(220);
    expect(winSettlement.nextZeni).toBe(970);
  });

  it('enforces Saga Roll 1 (85% Zeni / 15% Bean) and Roll 2 (50/50 cosmetic or equipment, ZERO Beans)', () => {
    const boss = SAGA_BOSSES[0];
    // rng=0.95 -> Roll 1 gives Bean, Roll 2 gives Signature Equipment (never Bean)
    const rBean = rollSagaFirstClearRewards({
      bossId: boss.id,
      techniqueId: boss.droppedMoveId,
      cosmeticId: boss.droppedCosmeticId,
      cosmeticName: boss.droppedCosmeticName,
      cosmeticRarity: 'rare',
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      rng: () => 0.95,
    });
    expect(rBean.roll1.kind).toBe('bean');
    expect(rBean.roll1.recoveryBeanAwarded).toBe(true);
    expect(['cosmetic', 'equipment']).toContain(rBean.roll2.kind);

    // Confirm Roll 2 across 100 random values never drops a Bean and produces an unrolledItemId
    for (let i = 0; i < 100; i++) {
      const sample = rollSagaFirstClearRewards({
        bossId: boss.id,
        techniqueId: boss.droppedMoveId,
        cosmeticId: boss.droppedCosmeticId,
        cosmeticName: boss.droppedCosmeticName,
        cosmeticRarity: 'rare',
        ownedEquipmentIds: [],
        ownedCosmeticIds: [],
        rng: () => i / 100,
      });
      expect(sample.roll2.kind === 'cosmetic' || sample.roll2.kind === 'equipment').toBe(true);
      expect(sample.roll2.unrolledItemId.length).toBeGreaterThan(0);
    }

    // Merchant & Cache never throw and support post-defeat boss pool entry
    const merchant = generateWanderingMerchant({
      id: 'm_1',
      defeatedBossIds: [boss.id],
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      cosmeticPool: COSMETIC_ARMOR_POOL,
      rng: () => 0.01, // triggers 6% bean slot too!
    });
    expect(merchant.offers.some((o) => o.kind === 'bean' && o.basePriceZeni === 1000)).toBe(true);

    const cache = openLootCache({
      playerLevel: 12,
      lineage: 'cyber',
      defeatedBossIds: [boss.id],
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      cosmeticPool: COSMETIC_ARMOR_POOL,
      rng: () => 0.02,
    });
    expect(cache.recoveryBeanAwarded).toBe(true);
    expect(cache.bpBonus).toBe(50);
  });

  it('blocks combat entry when Deck loadout contains Rusty LOCKED items', () => {
    const check = validateCombatLoadout({
      attributes: { str: 5, spd: 5, end: 5, ki: 5 },
      activeEquipmentId: 'eq_worldbreaker_fists',
      equippedMoveIds: ['tech_savage_slam'],
    });
    expect(check.valid).toBe(false);
    expect(check.errorMessage).toContain('Deck');
  });
});
