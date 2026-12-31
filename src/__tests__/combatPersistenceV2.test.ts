import { describe, expect, it } from 'vitest';
import {
  COMBAT_BATTLE_ID_PREFIX,
  createInitialBattleState,
  engageBattle,
  executeCombatRound,
  isCurrentCombatBattle,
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

const RULES_ALLOWED_BATTLE_KEYS = new Set([
  'battleId', 'encounterType', 'encounterSlotId', 'bossId',
  'isReplay', 'isBandit', 'banditPurseZeni', 'enemyTier',
  'startedAtMs', 'turn', 'turnStarted', 'turnOwner',
  'enemyActedThisTurn', 'attacksUsedThisTurn', 'tookActionThisTurn',
  'playerCurrentBp', 'bpSpent', 'startingBp', 'startingZeni',
  'equippedTechIds', 'unlockedForms', 'cooldowns', 'usesRemaining',
  'bossIntentIndex', 'bossIntentNames', 'bossIntentMultipliers',
  'bossIntentTypes', 'bossIntentTelegraphs', 'bossGuardBonus',
  'bossFortified', 'player', 'enemy', 'log', 'outcome', 'defeatReason',
]);

const RULES_ALLOWED_COMBATANT_KEYS = new Set([
  'name', 'isBoss', 'archetype', 'tier', 'powerLevel',
  'baseAttributes', 'lineageId', 'activeEquipmentId',
  'formIndex', 'formMult', 'prSurgeStacks',
  'currentHp', 'maxHp', 'currentKi', 'maxKi',
  'isGuarding', 'modifiers', 'buffs',
]);

describe('v3 Radar Combat Persistence, Firestore Schema, Bandit Stakes & Saga Roll 1/2', () => {
  it('prefixes v3 battles, rejects stale battles, matches firestore.rules keys, and locks retreat on Engage', () => {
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

    expect(init.state.battleId.startsWith(COMBAT_BATTLE_ID_PREFIX)).toBe(true);
    expect(isCurrentCombatBattle(init.state)).toBe(true);
    expect(isCurrentCombatBattle({ ...init.state, battleId: 'proc_old_123' })).toBe(false);
    expect(init.state.turnStarted).toBe(false);
    expect(init.state.bpSpent).toBe(50);

    const cleanInit = sanitizeForFirestore(init.state);
    expect(hasUndefinedDeep(cleanInit)).toBe(false);

    // Every serialized key stays strictly inside firestore.rules hasOnly allowlists.
    for (const k of Object.keys(cleanInit)) {
      expect(RULES_ALLOWED_BATTLE_KEYS.has(k)).toBe(true);
    }
    for (const k of Object.keys(cleanInit.player)) {
      expect(RULES_ALLOWED_COMBATANT_KEYS.has(k)).toBe(true);
    }
    for (const k of Object.keys(cleanInit.enemy)) {
      expect(RULES_ALLOWED_COMBATANT_KEYS.has(k)).toBe(true);
    }
    expect(Object.keys(cleanInit.player.buffs).length).toBeLessThanOrEqual(20);

    // Engaging locks turnStarted = true immediately before any player action
    const engaged = engageBattle(cleanInit, () => 0.99);
    expect(engaged.state.turnStarted).toBe(true);

    const afterAct = executeCombatRound(engaged.state, { type: 'strike' }, () => 0.99);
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
    expect(loseSettlement.bpDelta).toBe(-75); // Tier 2 fee lost
    expect(loseSettlement.nextBp).toBe(75);

    const winSettlement = resolveBattleSettlement({ ...opened, outcome: 'victory' });
    expect(winSettlement.emboldenedRefund).toBe(true);
    expect(winSettlement.bpDelta).toBe(0);
    expect(winSettlement.nextBp).toBe(150);
    expect(winSettlement.zeniDelta).toBe(220);
    expect(winSettlement.nextZeni).toBe(970);
  });

  it('enforces Saga Roll 1 (85% Zeni / 15% Bean) and Roll 2 (50/50 cosmetic or equipment, ZERO Beans)', () => {
    const boss = SAGA_BOSSES[0];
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

    const merchant = generateWanderingMerchant({
      id: 'm_1',
      defeatedBossIds: [boss.id],
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      cosmeticPool: COSMETIC_ARMOR_POOL,
      rng: () => 0.01,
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
