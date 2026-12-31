import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  ACTIVE_GUARD_KI_GAIN,
  CHARGE_FOCUS_BONUS,
  computeDerivedCombatStats,
  createInitialBattleState,
  engageBattle,
  executeCombatRound,
  getBattleEntryBpCost,
  getChargeKiGain,
  getCurrentEnemyIntent,
  getProceduralEnemyIntents,
  getStrikeComboProfile,
  getTechniqueKiCost,
  PROCEDURAL_ENTRY_BP,
  resolveBattleSettlement,
  resolveTurnOrder,
  STRIKE_KI_GAIN,
  validateCombatLoadout,
} from '../utils/combatEngine';
import { createInitialFighter, STARTER_APPEARANCE } from '../utils/progressionMath';
import { CombatStage } from '../components/battle/CombatStage';
import { getTechniqueById } from '../data/techniquesCatalog';

const FIXED_NO_DODGE_NO_CRIT = () => 0.99;
const FIXED_ALWAYS_CRIT = () => 0.0;

describe('v3 Combat Derived Stats, Entry Fees & Hard Caps', () => {
  it('enforces exact derived formulas, hard asymptotic caps, and combo hit scaling', () => {
    const base = computeDerivedCombatStats({
      baseAttributes: { str: 10, spd: 10, end: 10, ki: 10 },
    });
    expect(base.baseMeleeDmg).toBe(43);
    expect(base.maxHp).toBe(260);
    expect(base.maxKi).toBe(80);
    expect(base.maxAttacks).toBe(2);
    expect(base.dodgeChance).toBeCloseTo((0.55 * 10) / 40, 5);
    expect(base.critChance).toBeCloseTo((0.45 * 10) / 40, 5);
    expect(base.passiveDr).toBeCloseTo((0.4 * 10) / 40, 5);

    expect(getStrikeComboProfile(1)).toEqual({ hits: 1, perHitMult: 1.0 });
    expect(getStrikeComboProfile(2)).toEqual({ hits: 2, perHitMult: 0.6 });
    expect(getStrikeComboProfile(3)).toEqual({ hits: 3, perHitMult: 0.45 });
    expect(getStrikeComboProfile(4)).toEqual({ hits: 4, perHitMult: 0.38 });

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

  it('computes tier-scaled procedural fees, Saga entry fees, and Free 0 BP replays', () => {
    expect(PROCEDURAL_ENTRY_BP).toEqual({ 1: 50, 2: 75, 3: 100, 4: 125 });
    expect(getBattleEntryBpCost({ encounterType: 'procedural', enemyTier: 1 })).toBe(50);
    expect(getBattleEntryBpCost({ encounterType: 'procedural', enemyTier: 2 })).toBe(75);
    expect(getBattleEntryBpCost({ encounterType: 'procedural', enemyTier: 3 })).toBe(100);
    expect(getBattleEntryBpCost({ encounterType: 'procedural', enemyTier: 4 })).toBe(125);
    expect(getBattleEntryBpCost({ encounterType: 'saga', minBpGate: 300 })).toBe(300);
    expect(getBattleEntryBpCost({ encounterType: 'saga', minBpGate: 300, isReplay: true })).toBe(0);

    expect(resolveTurnOrder(20, 10, true)).toBe('player');
    expect(resolveTurnOrder(10, 20, false)).toBe('enemy');
    expect(resolveTurnOrder(15, 15, false)).toBe('player');
    expect(resolveTurnOrder(15, 15, true)).toBe('enemy');
  });

  it('populates rotating archetype intents for all 4 procedural archetypes and Bandit flavor', () => {
    for (const arch of ['bruiser', 'speedster', 'tank', 'ki_caster'] as const) {
      const normal = getProceduralEnemyIntents(arch, false);
      const bandit = getProceduralEnemyIntents(arch, true);
      expect(normal.length).toBeGreaterThanOrEqual(3);
      expect(bandit.length).toBe(normal.length);
      expect(bandit[0].label).not.toBe(normal[0].label);
    }
    expect(getProceduralEnemyIntents('tank', false).some((i) => i.type === 'fortify')).toBe(true);
    expect(getProceduralEnemyIntents('ki_caster', false).some((i) => i.type === 'ultimate')).toBe(true);
  });
});

describe('v3 Combat Round Flow, Resource Loop, Quick Actions & Settlement', () => {
  it('blocks combat entry when Deck loadout contains Rusty-locked items or insufficient entry BP', () => {
    const check = validateCombatLoadout({
      attributes: { str: 8, spd: 2, end: 5, ki: 5 },
      activeEquipmentId: 'eq_gravity_hammer',
      equippedMoveIds: ['tech_twin_breaker_barrage'],
    });
    expect(check.valid).toBe(false);
    expect(check.lockedEquipmentId).toBe('eq_gravity_hammer');
    expect(check.lockedTechniqueIds).toEqual(['tech_twin_breaker_barrage']);

    const shortBp = createInitialBattleState({
      battleId: 'b_short',
      encounterType: 'procedural',
      enemyTier: 2, // 75 BP required
      enemyName: 'Tier 2 Foe',
      enemyPowerLevel: 18,
      enemyAttributes: { str: 10, spd: 10, end: 10, ki: 10 },
      playerName: 'Kael',
      playerPowerLevel: 18,
      playerAttributes: { str: 10, spd: 10, end: 10, ki: 10 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: [],
      playerBp: 60,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    expect(shortBp.ok).toBe(false);
    if (!shortBp.ok) expect(shortBp.error).toContain('75 BP');
  });

  it('uses 0-Ki Strike combo builder (+12 Ki), +15 Ki Guard, +40% Ki + 15% Focus Charge, and 0-Ki Transform', () => {
    const init = createInitialBattleState({
      battleId: 'b_loop',
      encounterType: 'procedural',
      enemyTier: 1,
      enemyName: 'Sparring Bot',
      enemyPowerLevel: 10,
      enemyAttributes: { str: 4, spd: 4, end: 100, ki: 4 },
      playerName: 'Kael',
      playerPowerLevel: 50,
      playerAttributes: { str: 20, spd: 20, end: 20, ki: 20 }, // SPD 20 => 2x combo hits
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: [
        { index: 0, name: 'Base Form', shortTag: 'BASE', powerMult: 1, auraColor: '#f59e0b' },
        { index: 1, name: 'Golden Ascended', shortTag: 'ASC I', powerMult: 1.5, auraColor: '#facc15' },
      ],
      playerBp: 100,
      playerZeni: 500,
      prSurgeStacks: 0,
    });
    expect(init.ok).toBe(true);
    if (!init.ok) return;

    const s0 = engageBattle(init.state, FIXED_NO_DODGE_NO_CRIT).state;
    const kiStart = s0.player.currentKi;
    // Strike generates +12 Ki and emits 2 beats (player Strike combo + enemy reply)
    const afterStrike = executeCombatRound(
      { ...s0, player: { ...s0.player, currentKi: 0 } },
      { type: 'strike' },
      FIXED_NO_DODGE_NO_CRIT
    );
    expect(afterStrike.ok).toBe(true);
    if (!afterStrike.ok) return;
    expect(afterStrike.beats).toHaveLength(2);
    expect(afterStrike.beats[0].title).toContain('2×');
    expect(afterStrike.state.player.currentKi).toBe(STRIKE_KI_GAIN);
    expect(afterStrike.state.turn).toBe(2);
    expect(afterStrike.state.bpSpent).toBe(50); // No per-action BP deducted!

    // Guard generates +15 Ki and blocks enemy swing
    const afterGuard = executeCombatRound(afterStrike.state, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
    expect(afterGuard.ok).toBe(true);
    if (!afterGuard.ok) return;
    expect(afterGuard.state.player.currentKi).toBe(
      Math.min(afterGuard.state.player.maxKi, STRIKE_KI_GAIN + ACTIVE_GUARD_KI_GAIN)
    );
    expect(afterGuard.beats[1].popups.some((p) => p.text.startsWith('BLOCKED'))).toBe(true);

    // Charge restores >= 40% Max Ki (min 35) and primes +15% Focus bonus consumed on next attack
    const expectedCharge = getChargeKiGain(afterGuard.state.player.maxKi, null);
    expect(expectedCharge).toBeGreaterThanOrEqual(Math.round(afterGuard.state.player.maxKi * 0.4));
    const afterCharge = executeCombatRound(
      { ...afterGuard.state, player: { ...afterGuard.state.player, currentKi: 0 } },
      { type: 'charge' },
      FIXED_NO_DODGE_NO_CRIT
    );
    expect(afterCharge.ok).toBe(true);
    if (!afterCharge.ok) return;
    expect(afterCharge.state.player.currentKi).toBe(expectedCharge);
    expect(afterCharge.state.player.buffs.focusBonusPct).toBe(CHARGE_FOCUS_BONUS);

    const focusedStrike = executeCombatRound(afterCharge.state, { type: 'strike' }, FIXED_NO_DODGE_NO_CRIT);
    expect(focusedStrike.ok).toBe(true);
    if (!focusedStrike.ok) return;
    expect(focusedStrike.state.player.buffs.focusBonusPct).toBe(0);
    expect(focusedStrike.beats[0].subtitle).toContain('Focused +15%');

    // Transform costs 0 Ki and 0 extra BP and scales HP/Ki proportionally
    const preTf = focusedStrike.state;
    const oldHpRatio = preTf.player.currentHp / preTf.player.maxHp;
    const afterTf = executeCombatRound(preTf, { type: 'transform', formIndex: 1 }, FIXED_ALWAYS_CRIT);
    expect(afterTf.ok).toBe(true);
    if (!afterTf.ok) return;
    expect(afterTf.state.player.formIndex).toBe(1);
    expect(afterTf.state.bpSpent).toBe(50);
    expect(afterTf.state.player.currentHp / afterTf.state.player.maxHp).toBeCloseTo(oldHpRatio, 2);
    expect(kiStart).toBeGreaterThan(0);
  });

  it('handles Deep Meditation lock, Adrenaline Sacrifice Quick Action, and Collapse Supernova self-KO recoil', () => {
    const init = createInitialBattleState({
      battleId: 'b_techs',
      encounterType: 'procedural',
      enemyTier: 1,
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

    // Cannot call end_turn normally
    expect(executeCombatRound(init.state, { type: 'end_turn' }).ok).toBe(false);

    // Deep Meditation locks player for 2 channeling turns, then refills 100% Ki + guaranteed Crit
    const m1 = executeCombatRound(init.state, { type: 'technique', techId: 'tech_deep_meditation' }, FIXED_NO_DODGE_NO_CRIT);
    expect(m1.ok).toBe(true);
    if (!m1.ok) return;
    expect(m1.state.player.buffs.deepMeditationTurnsLeft).toBe(1);
    expect(executeCombatRound(m1.state, { type: 'strike' }).ok).toBe(false);

    const m2 = executeCombatRound(m1.state, { type: 'end_turn' }, FIXED_NO_DODGE_NO_CRIT);
    expect(m2.ok).toBe(true);
    if (!m2.ok) return;
    expect(m2.state.player.buffs.deepMeditationTurnsLeft).toBe(0);
    expect(m2.state.player.currentKi).toBe(m2.state.player.maxKi);
    expect(m2.state.player.buffs.guaranteedCritNext).toBe(true);

    // Adrenaline Sacrifice is a Quick Action: returns 1 beat, does NOT advance turn or trigger enemy hit
    const hpBefore = m2.state.player.currentHp;
    const turnBefore = m2.state.turn;
    const ad = executeCombatRound(m2.state, { type: 'technique', techId: 'tech_adrenaline_sacrifice' }, FIXED_NO_DODGE_NO_CRIT);
    expect(ad.ok).toBe(true);
    if (!ad.ok) return;
    expect(ad.beats).toHaveLength(1);
    expect(ad.beats[0].actionKind).toBe('quick_action');
    expect(ad.state.turn).toBe(turnBefore);
    expect(ad.state.player.currentHp).toBe(hpBefore - Math.round(ad.state.player.maxHp * 0.25));
    expect(ad.state.player.buffs.meleeDmgBonusTurns).toBe(1);

    // Collapse Supernova recoil can KO player
    const lowHpState = {
      ...ad.state,
      player: { ...ad.state.player, currentHp: 50, currentKi: ad.state.player.maxKi },
    };
    const sup = executeCombatRound(lowHpState, { type: 'technique', techId: 'tech_collapse_supernova' }, FIXED_NO_DODGE_NO_CRIT);
    expect(sup.ok).toBe(true);
    if (!sup.ok) return;
    expect(sup.state.outcome).toBe('defeat');
    expect(sup.state.defeatReason).toBe('recoil');
  });

  it('plays opening strike once on faster enemy engage, alternates strictly [player -> enemy], and keeps surplus BP on Saga loss', () => {
    const fastInit = createInitialBattleState({
      battleId: 'b_fast_saga',
      encounterType: 'saga',
      bossId: 'boss_radok',
      minBpGate: 200,
      enemyName: 'Fast Boss',
      enemyPowerLevel: 10,
      enemyAttributes: { str: 8, spd: 20, end: 20, ki: 8 },
      playerName: 'Defender',
      playerPowerLevel: 5,
      playerAttributes: { str: 10, spd: 5, end: 20, ki: 10 },
      playerLineage: 'frost',
      equippedTechIds: ['tech_cryo_carapace'],
      unlockedForms: [],
      playerBp: 500, // 300 surplus above 200 entry fee
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    expect(fastInit.ok).toBe(true);
    if (!fastInit.ok) return;
    expect(fastInit.state.turnOwner).toBe('enemy');
    expect(fastInit.state.bpSpent).toBe(200);

    const engaged = engageBattle(fastInit.state, FIXED_NO_DODGE_NO_CRIT);
    expect(engaged.beats).toHaveLength(1);
    expect(engaged.beats[0].actionKind).toBe('enemy_opening');
    expect(engaged.state.turnOwner).toBe('player');
    expect(engaged.state.enemyActedThisTurn).toBe(true);

    // Every subsequent round is strictly [player beat, enemy beat] — zero double-enemy-turn!
    const r1 = executeCombatRound(engaged.state, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(r1.beats).toHaveLength(2);
    expect(r1.beats[0].actor).toBe('player');
    expect(r1.beats[1].actor).toBe('enemy');
    expect(r1.beats[1].popups.some((p) => p.text.startsWith('BLOCKED'))).toBe(true);
    expect(r1.state.turn).toBe(2);
    expect(r1.state.turnOwner).toBe('player');

    // Saga defeat loses ONLY the entry fee (200 BP), keeping surplus 300 BP!
    const sagaLoss = resolveBattleSettlement({ ...r1.state, outcome: 'defeat', defeatReason: 'hp' });
    expect(sagaLoss.bpSpent).toBe(200);
    expect(sagaLoss.nextBp).toBe(300);

    // Saga replay is Free (0 BP)
    const replayInit = createInitialBattleState({
      battleId: 'b_replay',
      encounterType: 'saga',
      bossId: 'boss_radok',
      isReplay: true,
      minBpGate: 200,
      enemyName: 'Fast Boss',
      enemyPowerLevel: 10,
      enemyAttributes: { str: 8, spd: 5, end: 20, ki: 8 },
      playerName: 'Defender',
      playerPowerLevel: 5,
      playerAttributes: { str: 10, spd: 10, end: 20, ki: 10 },
      playerLineage: 'frost',
      equippedTechIds: ['tech_cryo_carapace'],
      unlockedForms: [],
      playerBp: 0, // Allowed on Free Replay!
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    expect(replayInit.ok).toBe(true);
    if (!replayInit.ok) return;
    const replaySettle = resolveBattleSettlement({ ...replayInit.state, outcome: 'victory' });
    expect(replaySettle.bpSpent).toBe(0);
    expect(replaySettle.bpDelta).toBe(0);
    expect(replaySettle.nextBp).toBe(0);

    // High Gravity adds +5 Ki to Ki-spending techniques only (0-Ki techniques remain 0 Ki)
    const savage = getTechniqueById('tech_savage_slam')!;
    const adrenaline = getTechniqueById('tech_adrenaline_sacrifice')!;
    expect(getTechniqueKiCost(savage, 100, ['high_gravity'])).toBe(25);
    expect(getTechniqueKiCost(adrenaline, 100, ['high_gravity'])).toBe(0);
  });

  it('cycles procedural tank fortify intent and lets Guard Crusher shatter it', () => {
    const init = createInitialBattleState({
      battleId: 'b_tank_intent',
      encounterType: 'procedural',
      enemyTier: 2,
      enemyArchetype: 'tank',
      enemyName: 'Iron Bulwark',
      enemyPowerLevel: 25,
      enemyAttributes: { str: 10, spd: 5, end: 60, ki: 10 },
      playerName: 'Breaker',
      playerPowerLevel: 25,
      playerAttributes: { str: 30, spd: 10, end: 20, ki: 20 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_guard_crusher'],
      unlockedForms: [],
      playerBp: 200,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    expect(init.ok).toBe(true);
    if (!init.ok) return;
    expect(getCurrentEnemyIntent(init.state)?.type).toBe('assault');

    const r1 = executeCombatRound(init.state, { type: 'strike' }, FIXED_NO_DODGE_NO_CRIT);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    // Tank intent index 1 is 'fortify'
    expect(getCurrentEnemyIntent(r1.state)?.type).toBe('fortify');

    const r2 = executeCombatRound(r1.state, { type: 'charge' }, FIXED_NO_DODGE_NO_CRIT);
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.state.bossFortified).toBe(true);

    const r3 = executeCombatRound(
      r2.state,
      { type: 'technique', techId: 'tech_guard_crusher' },
      FIXED_NO_DODGE_NO_CRIT
    );
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;
    expect(r3.beats[0].popups.some((p) => p.text === 'SHATTER!')).toBe(true);
  });
});

describe('CombatStage SSR rendering', () => {
  it('renders procedural Pre-Fight Face-Off with Engage fee, Flee & Dismiss, intent telegraph, and no damage numbers', () => {
    const fighter = createInitialFighter({
      uid: 'u_ssr',
      name: 'Kael',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
    });
    const fighterReady = { ...fighter, battlePoints: 200 };
    const init = createInitialBattleState({
      battleId: 'b_ssr_proc',
      encounterType: 'procedural',
      encounterSlotId: 'slot_ssr',
      enemyTier: 1,
      enemyArchetype: 'bruiser',
      enemyName: 'Arena Bruiser',
      enemyPowerLevel: 5,
      enemyAttributes: { str: 5, spd: 20, end: 5, ki: 5 },
      playerName: fighterReady.name,
      playerPowerLevel: fighterReady.level,
      playerAttributes: { str: 5, spd: 5, end: 5, ki: 5 },
      playerLineage: fighterReady.lineage,
      equippedTechIds: fighterReady.equippedMoves,
      unlockedForms: [{ index: 0, name: 'Base', shortTag: 'BASE', powerMult: 1, auraColor: '#f59e0b' }],
      playerBp: fighterReady.battlePoints,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    if (!init.ok) throw new Error(init.error);

    const html = renderToStaticMarkup(
      React.createElement(CombatStage, {
        fighter: fighterReady,
        initialBattleState: init.state,
        onPersistBattleState: () => {},
        onBattleComplete: () => {},
        onPreTurnExit: () => {},
      })
    );

    expect(html).toContain('PRE-FIGHT FACE-OFF');
    expect(html).toContain('Engage (50 BP)');
    expect(html).toContain('Flee &amp; Dismiss (0 BP)');
    expect(html).toContain('Strikes First on Engage!');
    expect(html).toContain('Opening Intent:');
    expect(html).not.toContain('~');
    expect(html).not.toContain('End Turn');
  });

  it('renders active combat with YOUR TURN, speed toggle, Ki-only controls, no End Turn, and Deep Meditation Continue', () => {
    const fighter = {
      ...createInitialFighter({
        uid: 'u_ssr_2',
        name: 'Lyra',
        lineage: 'veridian',
        appearance: STARTER_APPEARANCE.veridian,
        weeklyTarget: 4,
      }),
      battlePoints: 300,
      equippedMoves: ['tech_spirit_siphon', 'tech_adrenaline_sacrifice'],
    };
    const init = createInitialBattleState({
      battleId: 'b_ssr_active',
      encounterType: 'procedural',
      enemyTier: 2,
      enemyArchetype: 'ki_caster',
      enemyName: 'Arc Caster',
      enemyPowerLevel: 12,
      enemyAttributes: { str: 8, spd: 8, end: 10, ki: 12 },
      playerName: fighter.name,
      playerPowerLevel: fighter.level,
      playerAttributes: { str: 40, spd: 12, end: 12, ki: 12 },
      playerLineage: fighter.lineage,
      equippedTechIds: fighter.equippedMoves,
      unlockedForms: [{ index: 0, name: 'Base', shortTag: 'BASE', powerMult: 1, auraColor: '#10b981' }],
      playerBp: 300,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    if (!init.ok) throw new Error(init.error);
    const active = engageBattle(init.state, FIXED_NO_DODGE_NO_CRIT).state;

    const html = renderToStaticMarkup(
      React.createElement(CombatStage, {
        fighter,
        initialBattleState: active,
        onPersistBattleState: () => {},
        onBattleComplete: () => {},
        onPreTurnExit: () => {},
      })
    );

    expect(html).toContain('YOUR TURN');
    expect(html).toContain('1× Speed');
    expect(html).toContain('Strike (2×)');
    expect(html).toContain('+12 Ki');
    expect(html).toContain('+15 Ki');
    expect(html).toContain('⚡ Quick');
    expect(html).not.toContain('End Turn');
    expect(html).not.toContain('sole');
    expect(html).not.toContain('20 BP');

    // Deep Meditation channeling view
    const medState = {
      ...active,
      player: {
        ...active.player,
        buffs: { ...active.player.buffs, deepMeditationTurnsLeft: 2 },
      },
    };
    const medHtml = renderToStaticMarkup(
      React.createElement(CombatStage, {
        fighter,
        initialBattleState: medState,
        onPersistBattleState: () => {},
        onBattleComplete: () => {},
        onPreTurnExit: () => {},
      })
    );
    expect(medHtml).toContain('Channeling Deep Meditation (2 turns left) — Continue');
  });
});
