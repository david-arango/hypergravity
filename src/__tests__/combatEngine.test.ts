import { describe, expect, it } from 'vitest';
import {
  CHARGE_BP,
  computeDerivedCombatStats,
  createInitialBattleState,
  executePlayerAction,
  GUARD_BP,
  resolveBattleSettlement,
  resolveEnemyOpeningTurn,
  resolveTurnOrder,
  STRIKE_BP,
  TRANSFORM_BP,
  validateCombatLoadout,
} from '../utils/combatEngine';

const FIXED_NO_DODGE_NO_CRIT = () => 0.99;
const FIXED_ALWAYS_CRIT = () => 0.0;

describe('v2 Combat Derived Stats & Hard Caps', () => {
  it('enforces exact derived formulas and hard asymptotic caps', () => {
    const base = computeDerivedCombatStats({
      baseAttributes: { str: 10, spd: 10, end: 10, ki: 10 },
    });
    expect(base.baseMeleeDmg).toBe(43); // 18 + 2.5*10
    expect(base.maxHp).toBe(260); // 120 + 14*10
    expect(base.maxKi).toBe(80); // 60 + 2*10
    expect(base.maxAttacks).toBe(2);
    expect(base.dodgeChance).toBeCloseTo((0.55 * 10) / 40, 5);
    expect(base.critChance).toBeCloseTo((0.45 * 10) / 40, 5);
    expect(base.passiveDr).toBeCloseTo((0.4 * 10) / 40, 5);

    const capped = computeDerivedCombatStats({
      baseAttributes: { str: 500, spd: 500, end: 500, ki: 500 },
      lineageId: 'cyber',
      activeEquipmentId: 'eq_starcore_lens',
      formMult: 3.15,
      prSurgeStacks: 5,
      modifiers: ['iron_shell', 'phantom_reflex', 'ruthless_precision'],
    });
    expect(capped.dodgeChance).toBeLessThanOrEqual(0.55);
    expect(capped.critChance).toBeLessThanOrEqual(0.45);
    expect(capped.critMultiplier).toBeLessThanOrEqual(1.75);
    expect(capped.passiveDr).toBeLessThanOrEqual(0.4);
    expect(capped.maxBlockPct).toBeLessThanOrEqual(0.7);
    expect(capped.maxAttacks).toBe(4);
  });

  it('applies lineage +15%/-10% stat affinities accurately', () => {
    const primal = computeDerivedCombatStats({
      baseAttributes: { str: 20, spd: 20, end: 20, ki: 20 },
      lineageId: 'primal',
    });
    const neutral = computeDerivedCombatStats({
      baseAttributes: { str: 20, spd: 20, end: 20, ki: 20 },
    });
    expect(primal.baseMeleeDmg).toBeGreaterThan(neutral.baseMeleeDmg);
    expect(primal.maxBlockPct).toBeGreaterThan(neutral.maxBlockPct);
    expect(primal.maxKi).toBeLessThan(neutral.maxKi);
    expect(primal.critChance).toBeLessThan(neutral.critChance);
  });

  it('computes SPD multi-attack thresholds and additive PR Surge + Transformation stacking', () => {
    expect(computeDerivedCombatStats({ baseAttributes: { str: 1, spd: 9, end: 1, ki: 1 } }).maxAttacks).toBe(1);
    expect(computeDerivedCombatStats({ baseAttributes: { str: 1, spd: 10, end: 1, ki: 1 } }).maxAttacks).toBe(2);
    expect(computeDerivedCombatStats({ baseAttributes: { str: 1, spd: 25, end: 1, ki: 1 } }).maxAttacks).toBe(3);
    expect(computeDerivedCombatStats({ baseAttributes: { str: 1, spd: 40, end: 1, ki: 1 } }).maxAttacks).toBe(4);

    // 1.5x Transformation + 2 PR Surge stacks (+100%) = 2.5x effective attributes
    const stacked = computeDerivedCombatStats({
      baseAttributes: { str: 20, spd: 10, end: 10, ki: 10 },
      formMult: 1.5,
      prSurgeStacks: 2,
    });
    expect(stacked.effectiveAttrs.str).toBe(50); // 20 * (1.5 + 1.0)
    expect(stacked.effectiveAttrs.spd).toBe(25);
    expect(stacked.maxAttacks).toBe(3);
  });

  it('resolves turn-order ties deterministically (player on non-boss, boss on boss)', () => {
    expect(resolveTurnOrder(20, 10, true)).toBe('player');
    expect(resolveTurnOrder(10, 20, false)).toBe('enemy');
    expect(resolveTurnOrder(15, 15, false)).toBe('player');
    expect(resolveTurnOrder(15, 15, true)).toBe('enemy');
  });
});

describe('v2 Combat Engine Actions, Loadout Lockouts & Settlement', () => {
  it('blocks combat entry when equipped gear or techniques are Rusty-locked', () => {
    const check = validateCombatLoadout({
      attributes: { str: 8, spd: 2, end: 5, ki: 5 },
      activeEquipmentId: 'eq_gravity_hammer', // needs STR 15
      equippedMoveIds: ['tech_twin_breaker_barrage'], // needs SPD 3 & STR 3
    });
    expect(check.valid).toBe(false);
    expect(check.lockedEquipmentId).toBe('eq_gravity_hammer');
    expect(check.lockedTechniqueIds).toEqual(['tech_twin_breaker_barrage']);
    expect(check.errorMessage).toContain('Deck');
  });

  it('starts battles in Base Form at 50% Max Ki and enforces sole-action Guard/Charge/Transform', () => {
    const init = createInitialBattleState({
      battleId: 'b1',
      encounterType: 'procedural',
      enemyName: 'Scrap Runner',
      enemyPowerLevel: 10,
      enemyAttributes: { str: 8, spd: 8, end: 8, ki: 8 },
      playerName: 'Kael',
      playerPowerLevel: 50,
      playerAttributes: { str: 20, spd: 20, end: 20, ki: 20 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: [
        { index: 0, name: 'Base Form', shortTag: 'BASE', powerMult: 1, auraColor: '#f59e0b' },
        { index: 1, name: 'Golden Ascended', shortTag: 'ASC I', powerMult: 1.5, auraColor: '#facc15' },
      ],
      playerBp: 200,
      playerZeni: 500,
      prSurgeStacks: 0,
    });
    expect(init.ok).toBe(true);
    if (!init.ok) return;

    const s0 = init.state;
    expect(s0.player.formIndex).toBe(0);
    expect(s0.player.currentKi).toBe(Math.round(s0.player.maxKi * 0.5));
    expect(s0.turnStarted).toBe(false);

    // Take 1 Strike -> allowed, still same turn because SPD 20 allows 2 attacks
    const s1 = executePlayerAction(s0, { type: 'strike' }, FIXED_NO_DODGE_NO_CRIT);
    expect(s1.ok).toBe(true);
    if (!s1.ok) return;
    expect(s1.state.turnStarted).toBe(true);
    expect(s1.state.bpSpent).toBe(STRIKE_BP);
    expect(s1.state.attacksUsedThisTurn).toBe(1);

    // Cannot Guard, Charge, or Transform after attacking on the same turn
    expect(executePlayerAction(s1.state, { type: 'guard' }).ok).toBe(false);
    expect(executePlayerAction(s1.state, { type: 'charge' }).ok).toBe(false);
    expect(executePlayerAction(s1.state, { type: 'transform', formIndex: 1 }).ok).toBe(false);
  });

  it('scales current HP and Ki proportionally when transforming mid-fight', () => {
    const init = createInitialBattleState({
      battleId: 'b_tf',
      encounterType: 'procedural',
      enemyName: 'Test Dummy',
      enemyPowerLevel: 50,
      enemyAttributes: { str: 5, spd: 5, end: 50, ki: 5 },
      playerName: 'Kael',
      playerPowerLevel: 50,
      playerAttributes: { str: 20, spd: 20, end: 20, ki: 20 },
      playerLineage: 'cyber',
      equippedTechIds: ['tech_overclock'],
      unlockedForms: [
        { index: 0, name: 'Base Form', shortTag: 'BASE', powerMult: 1, auraColor: '#22d3ee' },
        { index: 1, name: 'Overclock Mode', shortTag: 'OVCLK', powerMult: 1.5, auraColor: '#06b6d4' },
      ],
      playerBp: 200,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    expect(init.ok).toBe(true);
    if (!init.ok) return;

    const oldHpRatio = init.state.player.currentHp / init.state.player.maxHp;
    const oldMaxHp = init.state.player.maxHp;
    const oldMaxKi = init.state.player.maxKi;
    // Use rng=0 so player dodges enemy hit cleanly to assert exact proportional HP scaling
    const res = executePlayerAction(init.state, { type: 'transform', formIndex: 1 }, FIXED_ALWAYS_CRIT);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.bpSpent).toBe(TRANSFORM_BP);
    expect(res.state.player.formIndex).toBe(1);
    expect(res.state.player.maxHp).toBeGreaterThan(oldMaxHp);
    expect(res.state.player.maxKi).toBeGreaterThan(oldMaxKi);
    expect(res.state.player.currentHp / res.state.player.maxHp).toBeCloseTo(oldHpRatio, 2);
  });

  it('handles Deep Meditation 2-turn channel, Adrenaline Sacrifice, and Collapse Supernova self-KO recoil', () => {
    const init = createInitialBattleState({
      battleId: 'b_techs',
      encounterType: 'procedural',
      enemyName: 'Training Golem',
      enemyPowerLevel: 40,
      enemyAttributes: { str: 2, spd: 2, end: 120, ki: 2 },
      playerName: 'Sage',
      playerPowerLevel: 45,
      playerAttributes: { str: 40, spd: 10, end: 40, ki: 40 },
      playerLineage: 'veridian',
      equippedTechIds: [
        'tech_deep_meditation',
        'tech_adrenaline_sacrifice',
        'tech_collapse_supernova',
      ],
      unlockedForms: [],
      playerBp: 500,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    expect(init.ok).toBe(true);
    if (!init.ok) return;

    // Deep Meditation locks player for 2 enemy hits, then refills Ki to 100% + guaranteed Crit
    const m1 = executePlayerAction(init.state, { type: 'technique', techId: 'tech_deep_meditation' }, FIXED_NO_DODGE_NO_CRIT);
    expect(m1.ok).toBe(true);
    if (!m1.ok) return;
    expect(m1.state.player.buffs.deepMeditationTurnsLeft).toBe(1);
    expect(executePlayerAction(m1.state, { type: 'strike' }).ok).toBe(false);

    const m2 = executePlayerAction(m1.state, { type: 'end_turn' }, FIXED_NO_DODGE_NO_CRIT);
    expect(m2.ok).toBe(true);
    if (!m2.ok) return;
    expect(m2.state.player.buffs.deepMeditationTurnsLeft).toBe(0);
    expect(m2.state.player.currentKi).toBe(m2.state.player.maxKi);
    expect(m2.state.player.buffs.guaranteedCritNext).toBe(true);

    // Adrenaline Sacrifice costs 25% Max HP, boosts Ki & melee dmg, does NOT end turn
    const hpBefore = m2.state.player.currentHp;
    const ad = executePlayerAction(m2.state, { type: 'technique', techId: 'tech_adrenaline_sacrifice' }, FIXED_NO_DODGE_NO_CRIT);
    expect(ad.ok).toBe(true);
    if (!ad.ok) return;
    expect(ad.state.player.currentHp).toBe(hpBefore - Math.round(ad.state.player.maxHp * 0.25));
    expect(ad.state.attacksUsedThisTurn).toBe(0);

    // Collapse Supernova self-recoil can KO player when low HP
    const lowHpState = {
      ...ad.state,
      player: { ...ad.state.player, currentHp: 50, currentKi: ad.state.player.maxKi },
      attacksUsedThisTurn: 0,
    };
    const sup = executePlayerAction(lowHpState, { type: 'technique', techId: 'tech_collapse_supernova' }, FIXED_NO_DODGE_NO_CRIT);
    expect(sup.ok).toBe(true);
    if (!sup.ok) return;
    expect(sup.state.outcome).toBe('defeat');
    expect(sup.state.defeatReason).toBe('recoil');
  });

  it('enforces Active Guard min 1 chip floor, Emboldened refunds, Saga BP drain, and Bandit Zeni stakes', () => {
    const init = createInitialBattleState({
      battleId: 'b_settle',
      encounterType: 'procedural',
      isBandit: true,
      banditPurseZeni: 400,
      enemyName: 'Bandit Alpha',
      enemyPowerLevel: 36,
      enemyAttributes: { str: 1, spd: 1, end: 1, ki: 1 },
      playerName: 'Wall',
      playerPowerLevel: 40,
      playerAttributes: { str: 60, spd: 10, end: 60, ki: 10 },
      playerLineage: 'frost',
      equippedTechIds: ['tech_cryo_carapace'],
      unlockedForms: [],
      playerBp: 300,
      playerZeni: 1200,
      prSurgeStacks: 2,
    });
    expect(init.ok).toBe(true);
    if (!init.ok) return;

    const guarded = executePlayerAction(init.state, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
    expect(guarded.ok).toBe(true);
    if (!guarded.ok) return;
    expect(guarded.state.bpSpent).toBe(GUARD_BP);
    expect(guarded.state.player.currentHp).toBeLessThan(init.state.player.maxHp); // min 1 chip damage

    // Procedural win => Emboldened BP refund + Bandit purse
    const procWin = resolveBattleSettlement({ ...guarded.state, outcome: 'victory' });
    expect(procWin.emboldenedRefund).toBe(true);
    expect(procWin.nextBp).toBe(300);
    expect(procWin.nextZeni).toBe(1600);
    expect(procWin.prStacksCleared).toBe(2);

    // Bandit loss => forfeits 100% Zeni
    const banditLoss = resolveBattleSettlement({ ...guarded.state, outcome: 'defeat', defeatReason: 'hp' });
    expect(banditLoss.zeniLost).toBe(1200);
    expect(banditLoss.nextZeni).toBe(0);

    // Saga first-clear win => NO BP refund; Saga defeat => wipes all BP to 0
    const sagaWin = resolveBattleSettlement({
      ...guarded.state,
      encounterType: 'saga',
      isReplay: false,
      outcome: 'victory',
      bpSpent: 120,
    });
    expect(sagaWin.emboldenedRefund).toBe(false);
    expect(sagaWin.nextBp).toBe(180);

    const sagaReplayWin = resolveBattleSettlement({
      ...guarded.state,
      encounterType: 'saga',
      isReplay: true,
      outcome: 'victory',
      bpSpent: 120,
    });
    expect(sagaReplayWin.emboldenedRefund).toBe(true);
    expect(sagaReplayWin.nextBp).toBe(300);

    const sagaLoss = resolveBattleSettlement({
      ...guarded.state,
      encounterType: 'saga',
      outcome: 'defeat',
      bpSpent: 90,
    });
    expect(sagaLoss.nextBp).toBe(0);

    // Enemy opening turn triggers cleanly if faster
    const fastEnemy = createInitialBattleState({
      battleId: 'b_open',
      encounterType: 'saga',
      bossId: 'boss_radok',
      minBpGate: 200,
      enemyName: 'Fast Boss',
      enemyPowerLevel: 5,
      enemyAttributes: { str: 5, spd: 30, end: 5, ki: 5 },
      playerName: 'Slow',
      playerPowerLevel: 2,
      playerAttributes: { str: 2, spd: 2, end: 2, ki: 2 },
      playerLineage: 'frost',
      equippedTechIds: ['tech_cryo_carapace'],
      unlockedForms: [],
      playerBp: 200,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    expect(fastEnemy.ok).toBe(true);
    if (!fastEnemy.ok) return;
    expect(fastEnemy.state.turnOwner).toBe('enemy');
    const afterOpen = resolveEnemyOpeningTurn(fastEnemy.state, FIXED_NO_DODGE_NO_CRIT);
    expect(afterOpen.turnStarted).toBe(true);
    expect(afterOpen.turnOwner).toBe('player');
    expect(afterOpen.player.currentHp).toBeLessThan(fastEnemy.state.player.maxHp);

    // High Gravity adds +5 Ki cost
    const grav = executePlayerAction(
      { ...init.state, enemy: { ...init.state.enemy, modifiers: ['high_gravity'] } },
      { type: 'charge' },
      FIXED_NO_DODGE_NO_CRIT
    );
    expect(grav.ok).toBe(true);
    if (!grav.ok) return;
    expect(grav.state.bpSpent).toBe(CHARGE_BP);
  });

  it('prevents fast enemies from attacking twice on Turn 1 and carries Active Guard into Turn 2 opening attack', () => {
    const fastInit = createInitialBattleState({
      battleId: 'b_fast_guard',
      encounterType: 'saga',
      bossId: 'boss_radok',
      minBpGate: 200,
      enemyName: 'Fast Boss',
      enemyPowerLevel: 10,
      enemyAttributes: { str: 10, spd: 9, end: 10, ki: 10 },
      playerName: 'Defender',
      playerPowerLevel: 5,
      playerAttributes: { str: 10, spd: 5, end: 20, ki: 10 },
      playerLineage: 'frost',
      equippedTechIds: ['tech_cryo_carapace'],
      unlockedForms: [],
      playerBp: 250,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    expect(fastInit.ok).toBe(true);
    if (!fastInit.ok) return;
    expect(fastInit.state.turnOwner).toBe('enemy');

    const afterOpen = resolveEnemyOpeningTurn(fastInit.state, FIXED_NO_DODGE_NO_CRIT);
    expect(afterOpen.enemyActedThisTurn).toBe(true);
    const dmgTurn1 = fastInit.state.player.maxHp - afterOpen.player.currentHp;
    expect(dmgTurn1).toBeGreaterThan(0);
    const enemyAttacksTurn1 = afterOpen.log.filter((l) => l.turn === 1 && l.actor === 'enemy').length;
    expect(enemyAttacksTurn1).toBe(1);

    // Player raises Active Guard after Turn 1 opening attack -> should NOT get hit again on Turn 1,
    // and Active Guard MUST mitigate the enemy's Turn 2 opening attack, then clear.
    const afterGuard = executePlayerAction(afterOpen, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
    expect(afterGuard.ok).toBe(true);
    if (!afterGuard.ok) return;
    expect(afterGuard.state.turn).toBe(2);
    expect(afterGuard.state.log.filter((l) => l.turn === 1 && l.actor === 'enemy').length).toBe(1);
    const turn2EnemyLogs = afterGuard.state.log.filter((l) => l.turn === 2 && l.actor === 'enemy');
    expect(turn2EnemyLogs.length).toBe(1);
    expect(turn2EnemyLogs[0].text.toLowerCase()).toContain('block');
    expect(afterGuard.state.player.isGuarding).toBe(false);
    expect(afterGuard.state.enemyActedThisTurn).toBe(true);
  });
});
