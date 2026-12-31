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
import {
  BattleSettlementModal,
  COMBAT_POPUP_DURATION_MS,
  CombatStage,
  getBeatDurationMs,
  INTER_TURN_PAUSE_MS,
} from '../components/battle/CombatStage';
import { ProceduralEnemySVG } from '../components/battle/ProceduralEnemySVG';
import { getBossById, SAGA_BOSSES } from '../data/sagaBosses';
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

describe('Procedural Enemy & Reverse Beam VFX Parity', () => {
  const baseForms = [{ index: 0, name: 'Base', shortTag: 'BASE', powerMult: 1, auraColor: '#f59e0b' }];

  it('renders ProceduralEnemySVG VFX overlays across idle, attack, guard, hit, and ultimate states', () => {
    const idleHtml = renderToStaticMarkup(
      React.createElement(ProceduralEnemySVG, {
        tier: 2,
        archetype: 'ki_caster',
        variant: 1,
        actionState: 'idle',
      })
    );
    expect(idleHtml).toContain('anim-float');
    expect(idleHtml).not.toContain('data-vfx="enemy-');

    const attackHtml = renderToStaticMarkup(
      React.createElement(ProceduralEnemySVG, {
        tier: 2,
        archetype: 'bruiser',
        actionState: 'attack',
      })
    );
    expect(attackHtml).toContain('data-vfx="enemy-attack-lines"');
    expect(attackHtml).toContain('translate(-10px, 2px)');

    const guardHtml = renderToStaticMarkup(
      React.createElement(ProceduralEnemySVG, {
        tier: 2,
        archetype: 'tank',
        actionState: 'guard',
      })
    );
    expect(guardHtml).toContain('data-vfx="enemy-guard-dome"');
    expect(guardHtml).toContain('translate(4px, 0px)');

    const hitHtml = renderToStaticMarkup(
      React.createElement(ProceduralEnemySVG, {
        tier: 2,
        archetype: 'speedster',
        actionState: 'hit',
      })
    );
    expect(hitHtml).toContain('data-vfx="enemy-hit-burst"');
    expect(hitHtml).toContain('anim-shake');
    expect(hitHtml).toContain('brightness(1.65)');

    const ultimateHtml = renderToStaticMarkup(
      React.createElement(ProceduralEnemySVG, {
        tier: 2,
        archetype: 'ki_caster',
        actionState: 'ultimate',
      })
    );
    expect(ultimateHtml).toContain('data-vfx="enemy-ultimate-ring"');
    expect(ultimateHtml).toContain('data-vfx="enemy-ultimate-orb"');
    expect(ultimateHtml).toContain('scale(1.05)');
    expect(ultimateHtml).toContain('drop-shadow(0 0 18px');
  });

  it('emits reverse beam metadata across ki_caster 3-turn cycle and faster-enemy opening strike', () => {
    const init = createInitialBattleState({
      battleId: 'b_vfx_ki_caster',
      encounterType: 'procedural',
      enemyTier: 2,
      enemyArchetype: 'ki_caster',
      enemyName: 'Void Mystic',
      enemyPowerLevel: 12,
      enemyAttributes: { str: 5, spd: 8, end: 80, ki: 10 },
      playerName: 'Aria',
      playerPowerLevel: 12,
      playerAttributes: { str: 5, spd: 12, end: 80, ki: 10 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: baseForms,
      playerBp: 300,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    if (!init.ok) throw new Error(init.error);

    let state = engageBattle(init.state, FIXED_NO_DODGE_NO_CRIT).state;
    const enemyBeats = [];
    for (let turn = 0; turn < 3; turn++) {
      const round = executeCombatRound(state, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
      if (!round.ok) throw new Error(round.error);
      state = round.state;
      const eBeat = round.beats.find((b) => b.actor === 'enemy');
      if (!eBeat) throw new Error(`Missing enemy beat on turn ${turn + 1}`);
      enemyBeats.push(eBeat);
    }

    expect(enemyBeats[0].title).toContain('Void Blast');
    expect(enemyBeats[0].beamColor).toBe('#a855f7');
    expect(enemyBeats[0].beamCoreColor).toBe('#fae8ff');
    expect(enemyBeats[0].beamDirection).toBe('enemy_to_player');
    expect(enemyBeats[0].enemyAnim).toBe('attack');

    expect(enemyBeats[1].title).toContain('Focused Beam');
    expect(enemyBeats[1].beamColor).toBe('#a855f7');
    expect(enemyBeats[1].beamCoreColor).toBe('#fae8ff');
    expect(enemyBeats[1].beamDirection).toBe('enemy_to_player');
    expect(enemyBeats[1].enemyAnim).toBe('attack');

    expect(enemyBeats[2].title).toContain('Starburst Barrage');
    expect(enemyBeats[2].beamColor).toBe('#e879f9');
    expect(enemyBeats[2].beamCoreColor).toBe('#ffffff');
    expect(enemyBeats[2].beamDirection).toBe('enemy_to_player');
    expect(enemyBeats[2].enemyAnim).toBe('ultimate');

    // Faster ki_caster opening strike emits reverse beam on engageBattle
    const fastInit = createInitialBattleState({
      battleId: 'b_vfx_ki_open',
      encounterType: 'procedural',
      enemyTier: 2,
      enemyArchetype: 'ki_caster',
      enemyName: 'Astral Oracle',
      enemyPowerLevel: 12,
      enemyAttributes: { str: 5, spd: 30, end: 80, ki: 10 },
      playerName: 'Aria',
      playerPowerLevel: 12,
      playerAttributes: { str: 5, spd: 8, end: 80, ki: 10 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: baseForms,
      playerBp: 300,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    if (!fastInit.ok) throw new Error(fastInit.error);
    const engaged = engageBattle(fastInit.state, FIXED_NO_DODGE_NO_CRIT);
    expect(engaged.beats).toHaveLength(1);
    expect(engaged.beats[0].actionKind).toBe('enemy_opening');
    expect(engaged.beats[0].beamColor).toBe('#a855f7');
    expect(engaged.beats[0].beamDirection).toBe('enemy_to_player');
  });

  it('emits gold reverse beam for Bandit ki_caster', () => {
    const init = createInitialBattleState({
      battleId: 'b_vfx_bandit_caster',
      encounterType: 'procedural',
      enemyTier: 2,
      enemyArchetype: 'ki_caster',
      isBandit: true,
      banditPurseZeni: 250,
      enemyName: 'Bandit Mystic',
      enemyPowerLevel: 12,
      enemyAttributes: { str: 5, spd: 6, end: 80, ki: 10 },
      playerName: 'Aria',
      playerPowerLevel: 12,
      playerAttributes: { str: 5, spd: 12, end: 80, ki: 10 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: baseForms,
      playerBp: 300,
      playerZeni: 100,
      prSurgeStacks: 0,
    });
    if (!init.ok) throw new Error(init.error);

    const active = engageBattle(init.state, FIXED_NO_DODGE_NO_CRIT).state;
    const round = executeCombatRound(active, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
    if (!round.ok) throw new Error(round.error);
    const eBeat = round.beats.find((b) => b.actor === 'enemy');
    expect(eBeat?.beamColor).toBe('#facc15');
    expect(eBeat?.beamCoreColor).toBe('#fef9c3');
    expect(eBeat?.beamDirection).toBe('enemy_to_player');
  });

  it('keeps beams off tank fortify guard turns and bruiser melee intents', () => {
    const tankInit = createInitialBattleState({
      battleId: 'b_vfx_tank',
      encounterType: 'procedural',
      enemyTier: 2,
      enemyArchetype: 'tank',
      enemyName: 'Bastion Golem',
      enemyPowerLevel: 12,
      enemyAttributes: { str: 5, spd: 6, end: 80, ki: 5 },
      playerName: 'Aria',
      playerPowerLevel: 12,
      playerAttributes: { str: 5, spd: 12, end: 80, ki: 10 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: baseForms,
      playerBp: 300,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    if (!tankInit.ok) throw new Error(tankInit.error);
    let tankState = engageBattle(tankInit.state, FIXED_NO_DODGE_NO_CRIT).state;
    // Turn 1: Shield Bash; Turn 2: Iron Guard (fortify)
    const t1 = executeCombatRound(tankState, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
    if (!t1.ok) throw new Error(t1.error);
    tankState = t1.state;
    const t2 = executeCombatRound(tankState, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
    if (!t2.ok) throw new Error(t2.error);
    const guardBeat = t2.beats.find((b) => b.actor === 'enemy');
    expect(guardBeat?.title).toContain('Iron Guard');
    expect(guardBeat?.enemyAnim).toBe('guard');
    expect(guardBeat?.beamColor).toBeUndefined();

    const bruiserInit = createInitialBattleState({
      battleId: 'b_vfx_bruiser',
      encounterType: 'procedural',
      enemyTier: 2,
      enemyArchetype: 'bruiser',
      enemyName: 'Titan Brawler',
      enemyPowerLevel: 12,
      enemyAttributes: { str: 5, spd: 6, end: 80, ki: 5 },
      playerName: 'Aria',
      playerPowerLevel: 12,
      playerAttributes: { str: 5, spd: 12, end: 80, ki: 10 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: baseForms,
      playerBp: 300,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    if (!bruiserInit.ok) throw new Error(bruiserInit.error);
    const bActive = engageBattle(bruiserInit.state, FIXED_NO_DODGE_NO_CRIT).state;
    const bRound = executeCombatRound(bActive, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
    if (!bRound.ok) throw new Error(bRound.error);
    const bBeat = bRound.beats.find((b) => b.actor === 'enemy');
    expect(bBeat?.enemyAnim).toBe('attack');
    expect(bBeat?.beamColor).toBeUndefined();
  });

  it('emits reverse beams only on ranged/ultimate Saga boss intents and forward beams on player techniques', () => {
    const radok = getBossById('boss_radok');
    const zeroth = getBossById('boss_zeroth');
    if (!radok || !zeroth) throw new Error('Missing expected Saga bosses');

    const radokInit = createInitialBattleState({
      battleId: 'b_vfx_radok',
      encounterType: 'saga',
      bossId: radok.id,
      isReplay: true,
      enemyName: radok.name,
      enemyPowerLevel: radok.recommendedLevel,
      enemyAttributes: { str: 4, spd: 4, end: 80, ki: 4 },
      minBpGate: radok.minBpGate,
      bossIntents: radok.intents,
      playerName: 'Aria',
      playerPowerLevel: 20,
      playerAttributes: { str: 8, spd: 20, end: 120, ki: 30 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: baseForms,
      playerBp: 600,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    if (!radokInit.ok) throw new Error(radokInit.error);

    let rState = engageBattle(radokInit.state, FIXED_NO_DODGE_NO_CRIT).state;
    const radokBeats = [];
    for (let i = 0; i < 5; i++) {
      const action = i === 0 ? ({ type: 'technique', techId: 'tech_savage_slam' } as const) : ({ type: 'guard' } as const);
      const round = executeCombatRound(rState, action, FIXED_NO_DODGE_NO_CRIT);
      if (!round.ok) throw new Error(round.error);
      if (i === 0) {
        const pBeat = round.beats.find((b) => b.actor === 'player');
        expect(pBeat?.beamColor).toBe(getTechniqueById('tech_savage_slam')?.beamColor);
        expect(pBeat?.beamDirection).toBe('player_to_enemy');
      }
      const eBeat = round.beats.find((b) => b.actor === 'enemy');
      if (!eBeat) throw new Error(`Missing Radok beat ${i}`);
      radokBeats.push(eBeat);
      rState = round.state;
    }

    // Pod Lunge (melee) -> no beam
    expect(radokBeats[0].title).toContain('Pod Lunge');
    expect(radokBeats[0].beamColor).toBeUndefined();
    // Scouter Lock (fortify) -> guard, no beam
    expect(radokBeats[2].title).toContain('Scouter Lock');
    expect(radokBeats[2].enemyAnim).toBe('guard');
    expect(radokBeats[2].beamColor).toBeUndefined();
    // Double Sunday (ultimate) -> emerald reverse beam
    expect(radokBeats[4].title).toContain('Double Sunday');
    expect(radokBeats[4].enemyAnim).toBe('ultimate');
    expect(radokBeats[4].beamColor).toBe('#10b981');
    expect(radokBeats[4].beamDirection).toBe('enemy_to_player');

    const zerothInit = createInitialBattleState({
      battleId: 'b_vfx_zeroth',
      encounterType: 'saga',
      bossId: zeroth.id,
      isReplay: true,
      enemyName: zeroth.name,
      enemyPowerLevel: zeroth.recommendedLevel,
      enemyAttributes: { str: 5, spd: 5, end: 120, ki: 5 },
      minBpGate: zeroth.minBpGate,
      bossIntents: zeroth.intents,
      playerName: 'Aria',
      playerPowerLevel: 30,
      playerAttributes: { str: 5, spd: 20, end: 180, ki: 20 },
      playerLineage: 'primal',
      equippedTechIds: ['tech_savage_slam'],
      unlockedForms: baseForms,
      playerBp: 1000,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    if (!zerothInit.ok) throw new Error(zerothInit.error);
    let zState = engageBattle(zerothInit.state, FIXED_NO_DODGE_NO_CRIT).state;
    const zerothBeats = [];
    for (let i = 0; i < 5; i++) {
      const round = executeCombatRound(zState, { type: 'guard' }, FIXED_NO_DODGE_NO_CRIT);
      if (!round.ok) throw new Error(round.error);
      const eBeat = round.beats.find((b) => b.actor === 'enemy');
      if (!eBeat) throw new Error(`Missing Zeroth beat ${i}`);
      zerothBeats.push(eBeat);
      zState = round.state;
    }

    expect(zerothBeats[1].title).toContain('Piercing Beam');
    expect(zerothBeats[1].beamColor).toBe('#f59e0b');
    expect(zerothBeats[1].beamDirection).toBe('enemy_to_player');

    expect(zerothBeats[4].title).toContain('Supernova Sphere');
    expect(zerothBeats[4].enemyAnim).toBe('ultimate');
    expect(zerothBeats[4].beamColor).toBe('#f59e0b');
    expect(zerothBeats[4].beamDirection).toBe('enemy_to_player');
  });
});

describe('v2 Clean Up Combat Encounter Polish', () => {
  const advicePattern =
    /advised|Guard now|Brace now|use Active Guard|ideal turn to charge|prime chance to Charge|store up Ki/i;

  it('contains zero tactical recommendations across procedural and Saga boss Next Intent telegraphs', () => {
    const archetypes = ['bruiser', 'speedster', 'tank', 'ki_caster'] as const;
    for (const archetype of archetypes) {
      for (const isBandit of [false, true]) {
        const intents = getProceduralEnemyIntents(archetype, isBandit);
        for (const intent of intents) {
          expect(intent.telegraphText).not.toMatch(advicePattern);
        }
      }
    }
    for (const boss of SAGA_BOSSES) {
      for (const intent of boss.intents) {
        expect(intent.telegraphText).not.toMatch(advicePattern);
      }
    }
  });

  it('renders mobile 2-col vitals and omits the long Face-Off description paragraph', () => {
    const fighter = {
      ...createInitialFighter({
        uid: 'u_v2_faceoff',
        name: 'Kael',
        lineage: 'primal',
        appearance: STARTER_APPEARANCE.primal,
        weeklyTarget: 4,
      }),
      battlePoints: 200,
    };
    const init = createInitialBattleState({
      battleId: 'b_v2_faceoff',
      encounterType: 'procedural',
      enemyTier: 2,
      isBandit: true,
      banditPurseZeni: 220,
      enemyName: 'Bandit Striker',
      enemyPowerLevel: 10,
      enemyAttributes: { str: 8, spd: 8, end: 8, ki: 6 },
      playerName: fighter.name,
      playerPowerLevel: fighter.level,
      playerAttributes: { str: 10, spd: 10, end: 10, ki: 10 },
      playerLineage: fighter.lineage,
      equippedTechIds: fighter.equippedMoves,
      unlockedForms: [{ index: 0, name: 'Base', shortTag: 'BASE', powerMult: 1, auraColor: '#f59e0b' }],
      playerBp: 200,
      playerZeni: 150,
      prSurgeStacks: 0,
    });
    if (!init.ok) throw new Error(init.error);

    const html = renderToStaticMarkup(
      React.createElement(CombatStage, {
        fighter,
        initialBattleState: init.state,
        onPersistBattleState: () => {},
        onBattleComplete: () => {},
        onPreTurnExit: () => {},
      })
    );

    expect(html).toContain('grid-template-columns:minmax(0, 1fr) minmax(0, 1fr)');
    expect(html).not.toContain('Entry fee is');
    expect(html).toContain('Entry:');
    expect(html).toContain('Engage (');
    expect(html).toContain('Flee &amp; Dismiss');
  });

  it('uses lengthened timing constants and speed-scaled beat durations', () => {
    expect(INTER_TURN_PAUSE_MS).toBe(700);
    expect(COMBAT_POPUP_DURATION_MS).toBe(1500);

    const init = createInitialBattleState({
      battleId: 'b_v2_timing',
      encounterType: 'procedural',
      enemyTier: 1,
      enemyName: 'Drone',
      enemyPowerLevel: 1,
      enemyAttributes: { str: 2, spd: 2, end: 2, ki: 2 },
      playerName: 'Kael',
      playerPowerLevel: 1,
      playerAttributes: { str: 2, spd: 2, end: 2, ki: 2 },
      playerLineage: 'primal',
      equippedTechIds: [],
      unlockedForms: [{ index: 0, name: 'Base', shortTag: 'BASE', powerMult: 1, auraColor: '#f59e0b' }],
      playerBp: 200,
      playerZeni: 0,
      prSurgeStacks: 0,
    });
    if (!init.ok) throw new Error(init.error);

    const baseBeat = {
      id: 'beat_1',
      title: 'Action',
      playerAnim: 'idle' as const,
      enemyAnim: 'idle' as const,
      popups: [],
      stateAfter: init.state,
    };
    expect(getBeatDurationMs({ ...baseBeat, actor: 'player', actionKind: 'strike' }, 1)).toBe(720);
    expect(getBeatDurationMs({ ...baseBeat, actor: 'enemy', actionKind: 'assault' }, 1)).toBe(820);
    expect(getBeatDurationMs({ ...baseBeat, actor: 'player', actionKind: 'quick_action' }, 1)).toBe(520);
    expect(getBeatDurationMs({ ...baseBeat, actor: 'player', actionKind: 'strike' }, 2)).toBe(360);
    expect(getBeatDurationMs({ ...baseBeat, actor: 'enemy', actionKind: 'assault' }, 2)).toBe(410);
    expect(getBeatDurationMs({ ...baseBeat, actor: 'player', actionKind: 'quick_action' }, 2)).toBe(260);
  });

  it('renders BattleSettlementModal SSR for procedural victory, saga first clear, and defeat', () => {
    const init = createInitialBattleState({
      battleId: 'b_v2_settle',
      encounterType: 'procedural',
      enemyTier: 2,
      enemyName: 'Iron Marauder',
      enemyPowerLevel: 10,
      enemyAttributes: { str: 8, spd: 8, end: 8, ki: 6 },
      playerName: 'Kael',
      playerPowerLevel: 10,
      playerAttributes: { str: 10, spd: 10, end: 10, ki: 10 },
      playerLineage: 'primal',
      equippedTechIds: [],
      unlockedForms: [{ index: 0, name: 'Base', shortTag: 'BASE', powerMult: 1, auraColor: '#f59e0b' }],
      playerBp: 200,
      playerZeni: 100,
      prSurgeStacks: 0,
    });
    if (!init.ok) throw new Error(init.error);

    const procVictoryHtml = renderToStaticMarkup(
      React.createElement(BattleSettlementModal, {
        enemyName: 'Iron Marauder',
        submitting: false,
        onConfirm: () => {},
        completion: {
          state: { ...init.state, outcome: 'victory' },
          summary: {
            outcome: 'victory',
            encounterType: 'procedural',
            isReplay: false,
            emboldenedRefund: true,
            bpSpent: 50,
            bpDelta: 0,
            nextBp: 200,
            zeniDelta: 120,
            zeniLost: 0,
            nextZeni: 220,
            prStacksCleared: 0,
            turnsTaken: 4,
          },
          proceduralDrop: {
            kind: 'equipment',
            itemId: 'eq_titan_gauntlets',
            name: 'Titan Gauntlets',
            rarity: 'rare',
            isDuplicate: false,
            salvageZeni: 0,
          },
          recoveryBeanAwarded: true,
        },
      })
    );

    expect(procVictoryHtml).toContain('>VICTORY<');
    expect(procVictoryHtml).toContain('font-size:2.2rem');
    expect(procVictoryHtml).toContain('EMBOLDENED');
    expect(procVictoryHtml).toContain('Your surging battle spirit preserved your Battle Points');
    expect(procVictoryHtml).toContain('Return to Radar');
    expect(procVictoryHtml).toContain('data-equipment-thumb="eq_titan_gauntlets"');
    expect(procVictoryHtml).toContain('data-reward-thumb="bean"');
    expect(procVictoryHtml).toContain('width="40"');
    expect(procVictoryHtml).not.toContain('REFUND');
    expect(procVictoryHtml).not.toContain('Claim &amp; Return');

    const sagaVictoryHtml = renderToStaticMarkup(
      React.createElement(BattleSettlementModal, {
        enemyName: 'Pod Recon Radok',
        submitting: false,
        onConfirm: () => {},
        completion: {
          state: { ...init.state, encounterType: 'saga', outcome: 'victory' },
          summary: {
            outcome: 'victory',
            encounterType: 'saga',
            isReplay: false,
            emboldenedRefund: false,
            bpSpent: 200,
            bpDelta: -200,
            nextBp: 0,
            zeniDelta: 0,
            zeniLost: 0,
            nextZeni: 100,
            prStacksCleared: 0,
            turnsTaken: 6,
          },
          sagaRewards: {
            techniqueId: 'tech_twin_breaker_barrage',
            roll1: {
              kind: 'zeni',
              zeniEarned: 200,
              recoveryBeanAwarded: false,
            },
            roll2: {
              kind: 'cosmetic',
              itemId: 'acc_scouter_emerald',
              name: 'Emerald Scouter',
              rarity: 'epic',
              isDuplicate: false,
              salvageZeni: 0,
              unrolledItemId: 'acc_scouter_emerald',
              unrolledKind: 'cosmetic',
            },
          },
          recoveryBeanAwarded: false,
        },
      })
    );

    expect(sagaVictoryHtml).toContain('data-reward-thumb="technique"');
    expect(sagaVictoryHtml).toContain('data-reward-thumb="zeni"');
    expect(sagaVictoryHtml).toContain('data-reward-thumb="cosmetic"');

    const defeatHtml = renderToStaticMarkup(
      React.createElement(BattleSettlementModal, {
        enemyName: 'Iron Marauder',
        submitting: false,
        onConfirm: () => {},
        completion: {
          state: { ...init.state, outcome: 'defeat', defeatReason: 'hp' },
          summary: {
            outcome: 'defeat',
            defeatReason: 'hp',
            encounterType: 'procedural',
            isReplay: false,
            emboldenedRefund: false,
            bpSpent: 50,
            bpDelta: -50,
            nextBp: 150,
            zeniDelta: 0,
            zeniLost: 0,
            nextZeni: 100,
            prStacksCleared: 0,
            turnsTaken: 5,
          },
          recoveryBeanAwarded: false,
        },
      })
    );

    expect(defeatHtml).toContain('>DEFEAT<');
    expect(defeatHtml).toContain('-50');
    expect(defeatHtml).toContain('Return to Radar');
    expect(defeatHtml).not.toContain('EMBOLDENED');
    expect(defeatHtml).not.toContain('Claim &amp; Return');
  });
});


