import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  ActiveBattleState,
  CombatActionInput,
  CombatResolutionSummary,
  EncounterSlot,
  FighterProfile,
  LootDropResult,
  SagaBoss,
  SagaFirstClearRewards,
} from '../../types/game';
import {
  CHARGE_BP,
  computeDerivedCombatStats,
  createInitialBattleState,
  executePlayerAction,
  getStrikeKiCost,
  getTechniqueKiCost,
  GUARD_BP,
  MODIFIER_DEFINITIONS,
  resolveBattleSettlement,
  resolveEnemyOpeningTurn,
  STRIKE_BP,
  TRANSFORM_BP,
} from '../../utils/combatEngine';
import { rollEnemyDrop, rollSagaFirstClearRewards } from '../../utils/encounterEngine';
import { getTechniqueById } from '../../data/techniquesCatalog';
import { COSMETIC_ARMOR_POOL, getCosmeticById } from '../../data/cosmeticsCatalog';
import {
  getAttributeLevels,
  getUnlockedTransformations,
} from '../../utils/progressionMath';
import { FighterAvatarSVG } from '../avatar/FighterAvatarSVG';
import { BossAvatarSVG } from './BossAvatarSVG';
import { ProceduralEnemySVG } from './ProceduralEnemySVG';
import {
  playBeamBlast,
  playGuardDeflect,
  playImpactHit,
  playPowerUpFanfare,
} from '../../utils/audioSynth';
import { sanitizeForFirestore } from '../../utils/battlePersistence';

export interface CombatCompletionPayload {
  state: ActiveBattleState;
  summary: CombatResolutionSummary;
  sagaRewards?: SagaFirstClearRewards;
  proceduralDrop?: LootDropResult;
  recoveryBeanAwarded: boolean;
}

export interface CombatStageProps {
  fighter: FighterProfile;
  initialBattleState?: ActiveBattleState;
  boss?: SagaBoss;
  encounterSlot?: EncounterSlot;
  isReplay?: boolean;
  onPersistBattleState: (state: ActiveBattleState | null) => void;
  onBattleComplete: (payload: CombatCompletionPayload) => Promise<void> | void;
  onPreTurnExit: () => void;
}

export const CombatStage: React.FC<CombatStageProps> = ({
  fighter,
  initialBattleState,
  boss,
  encounterSlot,
  isReplay = false,
  onPersistBattleState,
  onBattleComplete,
  onPreTurnExit,
}) => {
  const [initError, setInitError] = useState<string | null>(null);
  const [battle, setBattle] = useState<ActiveBattleState | null>(() => {
    if (initialBattleState) return initialBattleState;
    const attrLevels = getAttributeLevels(fighter.attributes);
    const unlockedForms = getUnlockedTransformations(fighter.lineage, fighter.level).map((f) => ({
      index: f.index,
      name: f.name,
      shortTag: f.shortTag,
      powerMult: f.powerMult,
      auraColor: f.auraColor,
    }));

    if (boss) {
      const res = createInitialBattleState({
        battleId: `saga_${boss.id}_${Date.now()}`,
        encounterType: 'saga',
        bossId: boss.id,
        isReplay,
        enemyName: boss.name,
        enemyPowerLevel: boss.recommendedLevel,
        enemyAttributes: boss.attributes,
        minBpGate: boss.minBpGate,
        bossIntents: boss.intents,
        playerName: fighter.name,
        playerPowerLevel: fighter.level,
        playerAttributes: attrLevels,
        playerLineage: fighter.lineage,
        activeEquipmentId: fighter.activeEquipmentId,
        equippedTechIds: fighter.equippedMoves,
        unlockedForms,
        playerBp: fighter.battlePoints,
        playerZeni: fighter.zeni,
        prSurgeStacks: fighter.prSurgeStacks || 0,
      });
      if (!res.ok) return null;
      return sanitizeForFirestore(res.state);
    }

    if (encounterSlot?.enemy) {
      const e = encounterSlot.enemy;
      const res = createInitialBattleState({
        battleId: `proc_${encounterSlot.id}_${Date.now()}`,
        encounterType: 'procedural',
        encounterSlotId: encounterSlot.id,
        isBandit: e.isBandit,
        banditPurseZeni: e.banditPurseZeni,
        enemyTier: e.tier,
        enemyName: e.name,
        enemyPowerLevel: e.powerLevel,
        enemyAttributes: e.attributes,
        enemyArchetype: e.archetype,
        enemyModelVariant: e.modelVariant,
        enemyModifiers: e.modifiers,
        playerName: fighter.name,
        playerPowerLevel: fighter.level,
        playerAttributes: attrLevels,
        playerLineage: fighter.lineage,
        activeEquipmentId: fighter.activeEquipmentId,
        equippedTechIds: fighter.equippedMoves,
        unlockedForms,
        playerBp: fighter.battlePoints,
        playerZeni: fighter.zeni,
        prSurgeStacks: fighter.prSurgeStacks || 0,
      });
      if (!res.ok) return null;
      return sanitizeForFirestore(res.state);
    }
    return null;
  });

  const [showTransformPicker, setShowTransformPicker] = useState(false);
  const [selectedFormIdx, setSelectedFormIdx] = useState<number>(1);
  const [actionError, setActionError] = useState<string | null>(null);
  const [completion, setCompletion] = useState<CombatCompletionPayload | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const openingResolvedRef = useRef(false);
  const muted = Boolean(fighter.soundMuted);

  useEffect(() => {
    if (!battle) {
      setInitError('Could not initialize combat. Verify BP and Deck loadout stat gates.');
      return;
    }
    const highest = Math.max(0, battle.unlockedForms.length - 1);
    if (highest > 0) setSelectedFormIdx(highest);
  }, []);

  // Resolve enemy opening attack immediately when enemy acts first on Turn 1.
  useEffect(() => {
    if (!battle || openingResolvedRef.current) return;
    if (battle.outcome === 'ongoing' && battle.turn === 1 && battle.turnOwner === 'enemy' && !battle.turnStarted) {
      openingResolvedRef.current = true;
      const next = sanitizeForFirestore(resolveEnemyOpeningTurn(battle));
      setBattle(next);
      onPersistBattleState(next);
      if (next.outcome !== 'ongoing') {
        finalizeBattle(next);
      }
    }
  }, [battle]);

  const playerDerived = useMemo(() => {
    if (!battle) return null;
    return computeDerivedCombatStats({
      baseAttributes: battle.player.baseAttributes,
      lineageId: battle.player.lineageId,
      activeEquipmentId: battle.player.activeEquipmentId,
      formMult: battle.player.formMult,
      prSurgeStacks: battle.player.prSurgeStacks,
    });
  }, [battle]);

  const finalizeBattle = (finalState: ActiveBattleState) => {
    const summary = resolveBattleSettlement(finalState);
    if (summary.outcome === 'victory') {
      playPowerUpFanfare(muted);
    }

    let sagaRewards: SagaFirstClearRewards | undefined;
    let proceduralDrop: LootDropResult | undefined;
    let recoveryBeanAwarded = false;

    if (summary.outcome === 'victory' && finalState.encounterType === 'saga' && !finalState.isReplay && boss) {
      const cos = getCosmeticById(boss.droppedCosmeticId);
      sagaRewards = rollSagaFirstClearRewards({
        bossId: boss.id,
        techniqueId: boss.droppedMoveId,
        cosmeticId: boss.droppedCosmeticId,
        cosmeticName: boss.droppedCosmeticName,
        cosmeticRarity: cos?.rarity || 'epic',
        ownedEquipmentIds: fighter.unlockedEquipment,
        ownedCosmeticIds: fighter.unlockedCosmetics,
      });
      recoveryBeanAwarded = sagaRewards.roll1.recoveryBeanAwarded;
    } else if (summary.outcome === 'victory' && finalState.encounterType === 'procedural' && finalState.enemyTier) {
      const rolled = rollEnemyDrop({
        tier: finalState.enemyTier,
        lineage: fighter.lineage,
        defeatedBossIds: fighter.defeatedBossIds,
        ownedEquipmentIds: fighter.unlockedEquipment,
        ownedCosmeticIds: fighter.unlockedCosmetics,
        cosmeticPool: COSMETIC_ARMOR_POOL,
      });
      proceduralDrop = rolled.drop;
      recoveryBeanAwarded = rolled.recoveryBeanAwarded;
    }

    onPersistBattleState(null);
    setCompletion({
      state: finalState,
      summary,
      sagaRewards,
      proceduralDrop,
      recoveryBeanAwarded,
    });
  };

  const handleAction = (action: CombatActionInput) => {
    if (!battle || battle.outcome !== 'ongoing' || completion) return;
    setActionError(null);
    const res = executePlayerAction(battle, action);
    if (!res.ok) {
      setActionError(res.error);
      return;
    }
    const next = sanitizeForFirestore(res.state);
    if (action.type === 'guard') playGuardDeflect(muted);
    else if (action.type === 'charge' || action.type === 'transform') playPowerUpFanfare(muted);
    else if (action.type === 'technique') playBeamBlast(muted);
    else if (action.type === 'strike') playImpactHit(muted);

    setShowTransformPicker(false);
    setBattle(next);
    if (next.outcome !== 'ongoing') {
      finalizeBattle(next);
    } else {
      onPersistBattleState(next);
    }
  };

  const handleConfirmFinish = async () => {
    if (!completion || submitting) return;
    setSubmitting(true);
    try {
      await onBattleComplete(completion);
    } finally {
      setSubmitting(false);
    }
  };

  if (initError || !battle || !playerDerived) {
    return (
      <section className="hg-panel" style={{ textAlign: 'center', padding: 24 }}>
        <p className="hg-text-sm" style={{ color: '#fca5a5' }}>
          {initError || 'Encounter could not be loaded.'}
        </p>
        <button type="button" className="hg-btn hg-btn-ghost" onClick={onPreTurnExit}>
          <ArrowLeft size={15} /> Back to Radar
        </button>
      </section>
    );
  }

  const pHpPct = Math.max(0, Math.min(100, (battle.player.currentHp / battle.player.maxHp) * 100));
  const pKiPct = Math.max(0, Math.min(100, (battle.player.currentKi / battle.player.maxKi) * 100));
  const eHpPct = Math.max(0, Math.min(100, (battle.enemy.currentHp / battle.enemy.maxHp) * 100));
  const strikeKiCost = getStrikeKiCost(battle.enemy.modifiers);
  const canTransform = battle.unlockedForms.length > 1 && battle.playerCurrentBp >= TRANSFORM_BP;
  const maxAttacks = playerDerived.maxAttacks;
  const attacksLeft = Math.max(0, maxAttacks - battle.attacksUsedThisTurn);
  const canExitPreTurn = !battle.turnStarted && !completion;

  return (
    <div className="hg-col" style={{ gap: 12 }}>
      {/* Top Bar */}
      <div className="hg-between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div className="hg-row-wrap" style={{ gap: 6 }}>
          {canExitPreTurn ? (
            <button type="button" className="hg-btn hg-btn-ghost hg-btn-sm" onClick={onPreTurnExit}>
              <ArrowLeft size={14} /> Exit Before Turn 1
            </button>
          ) : (
            <span className="hg-badge hg-badge-red">Locked In · No Retreat</span>
          )}
          <span className="hg-badge hg-badge-muted">TURN {battle.turn}</span>
          <span className="hg-badge hg-badge-cyan">
            <Zap size={11} /> {battle.playerCurrentBp} BP
          </span>
          {battle.isBandit && (
            <span className="hg-badge hg-badge-red">
              Bandit Stakes: +{battle.banditPurseZeni}z / Lose 100% Zeni
            </span>
          )}
        </div>
        <span className="font-mono hg-text-xs hg-muted">
          Attacks: {battle.attacksUsedThisTurn}/{maxAttacks} ({attacksLeft} left)
        </span>
      </div>

      {/* Arena Viewport */}
      <section className="hg-panel" style={{ padding: 14 }}>
        <div className="hg-grid-2" style={{ gap: 12, marginBottom: 12 }}>
          <div>
            <div className="hg-between hg-text-xs" style={{ marginBottom: 3 }}>
              <strong>
                {battle.player.name}{' '}
                {battle.player.formIndex > 0 && (
                  <span className="hg-badge hg-badge-amber">
                    {battle.unlockedForms[battle.player.formIndex]?.shortTag}
                  </span>
                )}
              </strong>
              <span className="font-mono">
                {battle.player.currentHp}/{battle.player.maxHp} HP
              </span>
            </div>
            <div className="hg-bar-track" style={{ height: 11 }}>
              <div className="hg-bar-fill hp" style={{ width: `${pHpPct}%` }} />
            </div>
            <div className="hg-between hg-text-xs" style={{ marginTop: 4 }}>
              <div className="hg-bar-track" style={{ height: 7, flex: 1, marginRight: 8 }}>
                <div className="hg-bar-fill ki" style={{ width: `${pKiPct}%` }} />
              </div>
              <span className="font-mono" style={{ color: 'var(--accent-sky)' }}>
                {battle.player.currentKi}/{battle.player.maxKi} Ki
              </span>
            </div>
          </div>

          <div>
            <div className="hg-between hg-text-xs" style={{ marginBottom: 3 }}>
              <span className="font-mono">
                {battle.enemy.currentHp}/{battle.enemy.maxHp} HP
              </span>
              <strong>{battle.enemy.name}</strong>
            </div>
            <div className="hg-bar-track" style={{ height: 11 }}>
              <div className="hg-bar-fill boss-hp" style={{ width: `${eHpPct}%`, marginLeft: 'auto' }} />
            </div>
            <div className="hg-row-wrap" style={{ justifyContent: 'flex-end', gap: 4, marginTop: 4 }}>
              {battle.bossFortified && (
                <span className="hg-badge hg-badge-cyan">Fortified</span>
              )}
              {battle.enemy.modifiers.map((m) => (
                <span key={m} className="hg-badge hg-badge-muted">
                  {MODIFIER_DEFINITIONS[m]?.name || m}
                </span>
              ))}
              <span className="hg-badge hg-badge-muted">PL {battle.enemy.powerLevel}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'end', minHeight: 156 }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <FighterAvatarSVG
              lineage={fighter.lineage}
              appearance={fighter.appearance}
              level={fighter.level}
              activeFormIndex={battle.player.formIndex}
              size={156}
              charging={battle.player.formIndex > 0}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            {battle.encounterType === 'saga' && battle.bossId ? (
              <BossAvatarSVG bossId={battle.bossId} size={156} actionState="idle" />
            ) : (
              <ProceduralEnemySVG
                tier={battle.enemyTier || 1}
                archetype={battle.enemy.archetype || 'bruiser'}
                variant={battle.enemy.modelVariant}
                isBandit={battle.isBandit}
                size={150}
              />
            )}
          </div>
        </div>

        {battle.encounterType === 'saga' && battle.bossIntentNames.length > 0 && (
          <div
            className="hg-text-xs font-mono"
            style={{
              marginTop: 10,
              padding: '7px 10px',
              borderRadius: 6,
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              color: 'var(--accent-gold)',
            }}
          >
            Next Intent: <strong>{battle.bossIntentNames[battle.bossIntentIndex % battle.bossIntentNames.length]}</strong> —{' '}
            {battle.bossIntentTelegraphs[battle.bossIntentIndex % battle.bossIntentTelegraphs.length]}
          </div>
        )}
      </section>

      {actionError && (
        <div className="rust-banner">
          <span className="hg-text-xs">{actionError}</span>
        </div>
      )}

      {/* Action Deck & Combat Log */}
      <div className="hg-grid-2" style={{ gap: 12, alignItems: 'start' }}>
        <section className="hg-panel" style={{ padding: 12 }}>
          <div className="hg-between" style={{ marginBottom: 8 }}>
            <span className="hg-section-kicker">Actions (Turn {battle.turn})</span>
            <span className="font-mono hg-text-xs hg-muted">Spent {battle.bpSpent} BP</span>
          </div>

          <div className="hg-grid-2" style={{ gap: 7, marginBottom: 8 }}>
            <button
              type="button"
              className="hg-btn hg-btn-primary hg-btn-sm"
              disabled={
                battle.outcome !== 'ongoing' ||
                battle.playerCurrentBp < STRIKE_BP ||
                battle.player.currentKi < strikeKiCost ||
                battle.attacksUsedThisTurn >= maxAttacks
              }
              onClick={() => handleAction({ type: 'strike' })}
            >
              <Swords size={14} /> Strike ({STRIKE_BP} BP / {strikeKiCost} Ki)
            </button>

            <button
              type="button"
              className="hg-btn hg-btn-emerald hg-btn-sm"
              disabled={battle.outcome !== 'ongoing' || battle.tookActionThisTurn || battle.playerCurrentBp < GUARD_BP}
              onClick={() => handleAction({ type: 'guard' })}
            >
              <Shield size={14} /> Guard ({GUARD_BP} BP, sole)
            </button>

            <button
              type="button"
              className="hg-btn hg-btn-cyan hg-btn-sm"
              disabled={battle.outcome !== 'ongoing' || battle.tookActionThisTurn || battle.playerCurrentBp < CHARGE_BP}
              onClick={() => handleAction({ type: 'charge' })}
            >
              <Zap size={14} /> Charge ({CHARGE_BP} BP, sole)
            </button>

            <button
              type="button"
              className="hg-btn hg-btn-ghost hg-btn-sm"
              disabled={battle.outcome !== 'ongoing' || battle.tookActionThisTurn || !canTransform}
              onClick={() => setShowTransformPicker((v) => !v)}
            >
              <Flame size={14} /> Transform ({TRANSFORM_BP} BP)
            </button>
          </div>

          {showTransformPicker && canTransform && (
            <div
              style={{
                padding: 10,
                borderRadius: 8,
                background: 'var(--bg-input)',
                border: '1px solid var(--accent-gold)',
                marginBottom: 8,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <span className="hg-text-xs font-mono" style={{ color: 'var(--accent-gold)' }}>
                Pick Form (sole turn action · scales HP/Ki proportionally):
              </span>
              <div className="hg-row-wrap" style={{ gap: 5 }}>
                {battle.unlockedForms
                  .filter((f) => f.index > 0)
                  .map((form) => (
                    <button
                      key={form.index}
                      type="button"
                      className={`hg-btn hg-btn-sm ${selectedFormIdx === form.index ? 'hg-btn-primary' : 'hg-btn-ghost'}`}
                      onClick={() => setSelectedFormIdx(form.index)}
                    >
                      {form.shortTag} ({form.powerMult}×)
                    </button>
                  ))}
              </div>
              <button
                type="button"
                className="hg-btn hg-btn-sm hg-btn-primary"
                onClick={() => handleAction({ type: 'transform', formIndex: selectedFormIdx })}
              >
                Activate Form ({TRANSFORM_BP} BP)
              </button>
            </div>
          )}

          <div className="hg-col" style={{ gap: 6, marginBottom: 8 }}>
            {battle.equippedTechIds.map((tid) => {
              const tech = getTechniqueById(tid);
              if (!tech) return null;
              const cd = battle.cooldowns[tid] || 0;
              const usesLeft = battle.usesRemaining[tid];
              const kiCost = getTechniqueKiCost(tech, battle.player.maxKi, battle.enemy.modifiers);
              const disabled =
                battle.outcome !== 'ongoing' ||
                cd > 0 ||
                (usesLeft !== undefined && usesLeft <= 0) ||
                battle.playerCurrentBp < tech.bpCost ||
                battle.player.currentKi < kiCost ||
                (tech.isSoleTurnAction && battle.tookActionThisTurn) ||
                battle.attacksUsedThisTurn >= maxAttacks;

              return (
                <button
                  key={tid}
                  type="button"
                  className="hg-btn hg-btn-ghost hg-btn-sm"
                  disabled={disabled}
                  onClick={() => handleAction({ type: 'technique', techId: tid })}
                  style={{ width: '100%', justifyContent: 'space-between', borderLeft: `4px solid ${tech.beamColor}` }}
                >
                  <span className="hg-row" style={{ gap: 5 }}>
                    <Sparkles size={13} color={tech.beamColor} />
                    {tech.name}
                    {cd > 0 && <span className="hg-badge hg-badge-red">{cd}t CD</span>}
                    {usesLeft !== undefined && <span className="hg-badge hg-badge-muted">{usesLeft} left</span>}
                  </span>
                  <span className="font-mono hg-text-xs">
                    {tech.bpCost} BP · {kiCost} Ki
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="hg-btn hg-btn-ghost hg-btn-sm"
            style={{ width: '100%' }}
            disabled={battle.outcome !== 'ongoing'}
            onClick={() => handleAction({ type: 'end_turn' })}
          >
            End Turn
          </button>
        </section>

        <section className="hg-panel" style={{ padding: 12 }}>
          <div className="hg-between" style={{ marginBottom: 8 }}>
            <span className="hg-section-kicker">Combat Log</span>
            <span className="font-mono hg-text-xs hg-muted">{battle.log.length} entries</span>
          </div>
          <div className="hg-col" style={{ gap: 5, maxHeight: 280, overflowY: 'auto' }}>
            {battle.log.slice(-10).reverse().map((entry, idx) => (
              <div
                key={`${entry.turn}-${idx}-${entry.text.slice(0, 12)}`}
                className="font-mono hg-text-xs"
                style={{
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: idx === 0 ? 'rgba(245, 158, 11, 0.1)' : 'var(--bg-input)',
                  border: `1px solid ${idx === 0 ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-steel)'}`,
                  color: entry.actor === 'enemy' ? '#fca5a5' : entry.actor === 'player' ? '#bae6fd' : 'var(--text-secondary)',
                }}
              >
                T{entry.turn}: {entry.text}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Settlement Modal */}
      {completion && (
        <div className="hg-modal-backdrop">
          <div className="hg-modal anim-slam-in" style={{ maxWidth: 460, textAlign: 'center' }}>
            <div className="hg-col" style={{ gap: 12, alignItems: 'center' }}>
              <span className={`hg-badge ${completion.summary.outcome === 'victory' ? 'hg-badge-emerald' : 'hg-badge-red'}`}>
                {completion.summary.outcome === 'victory'
                  ? completion.summary.isReplay
                    ? 'REPLAY VICTORY'
                    : 'VICTORY'
                  : 'DEFEAT'}
              </span>
              <h2 className="font-display" style={{ fontSize: '1.75rem', fontWeight: 800, textTransform: 'uppercase' }}>
                {completion.summary.outcome === 'victory'
                  ? `${battle.enemy.name} Defeated`
                  : completion.summary.defeatReason === 'recoil'
                  ? 'Self-KO Recoil'
                  : completion.summary.defeatReason === 'bp'
                  ? 'Out of BP'
                  : 'Knocked Out'}
              </h2>

              <div className="stat-grid-4" style={{ width: '100%', gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="stat-tile">
                  <div className="stat-tile-label">TURNS</div>
                  <div className="stat-tile-val">{completion.summary.turnsTaken}</div>
                </div>
                <div className="stat-tile">
                  <div className="stat-tile-label">BP</div>
                  <div className="stat-tile-val" style={{ color: 'var(--accent-sky)' }}>
                    {completion.summary.emboldenedRefund ? 'REFUND' : `${completion.summary.bpDelta}`}
                  </div>
                </div>
                <div className="stat-tile">
                  <div className="stat-tile-label">ZENI</div>
                  <div className="stat-tile-val" style={{ color: completion.summary.zeniLost > 0 ? '#fca5a5' : 'var(--accent-gold)' }}>
                    {completion.summary.zeniLost > 0
                      ? `-${completion.summary.zeniLost}`
                      : `+${completion.summary.zeniDelta + (completion.sagaRewards?.roll1.zeniEarned || 0) + (completion.sagaRewards?.roll2.salvageZeni || 0) + (completion.proceduralDrop?.salvageZeni || 0)}`}
                  </div>
                </div>
              </div>

              {completion.sagaRewards && (
                <div style={{ width: '100%', textAlign: 'left', padding: 10, borderRadius: 8, background: 'var(--bg-input)', border: '1px solid var(--accent-emerald)', fontSize: '0.82rem' }}>
                  <div><strong>Technique:</strong> {getTechniqueById(completion.sagaRewards.techniqueId)?.name || completion.sagaRewards.techniqueId}</div>
                  <div><strong>Roll 1:</strong> {completion.sagaRewards.roll1.recoveryBeanAwarded ? '+1 Recovery Bean!' : `+${completion.sagaRewards.roll1.zeniEarned} Zeni`}</div>
                  <div>
                    <strong>Roll 2:</strong> {completion.sagaRewards.roll2.name} ({completion.sagaRewards.roll2.kind})
                    {completion.sagaRewards.roll2.isDuplicate ? ` — Duplicate (+${completion.sagaRewards.roll2.salvageZeni}z salvage)` : ''}
                  </div>
                </div>
              )}

              {completion.proceduralDrop && (
                <div style={{ width: '100%', textAlign: 'left', padding: 10, borderRadius: 8, background: 'var(--bg-input)', border: '1px solid var(--accent-sky)', fontSize: '0.82rem' }}>
                  <div>
                    <strong>Drop:</strong> {completion.proceduralDrop.name} ({completion.proceduralDrop.rarity})
                    {completion.proceduralDrop.isDuplicate ? ` — Duplicate (+${completion.proceduralDrop.salvageZeni}z salvage)` : ''}
                  </div>
                  {completion.recoveryBeanAwarded && <div style={{ color: '#34d399', fontWeight: 700 }}>+1 Rare Recovery Bean!</div>}
                </div>
              )}

              <button
                type="button"
                className="hg-btn hg-btn-primary"
                style={{ width: '100%' }}
                disabled={submitting}
                onClick={handleConfirmFinish}
              >
                {submitting ? 'Saving...' : 'Claim & Return to Radar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
