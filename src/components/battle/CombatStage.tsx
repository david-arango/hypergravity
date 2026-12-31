import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Coins,
  FastForward,
  Flame,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  ActiveBattleState,
  CombatActionInput,
  CombatantBuffState,
  CombatBeat,
  CombatPopupEvent,
  CombatResolutionSummary,
  EncounterSlot,
  FighterProfile,
  LootDropResult,
  SagaBoss,
  SagaFirstClearRewards,
} from '../../types/game';
import {
  ACTIVE_GUARD_KI_GAIN,
  CHARGE_FOCUS_BONUS,
  computeDerivedCombatStats,
  createInitialBattleState,
  engageBattle,
  EnemyIntentType,
  executeCombatRound,
  getChargeKiGain,
  getCurrentEnemyIntent,
  getTechniqueKiCost,
  MODIFIER_DEFINITIONS,
  resolveBattleSettlement,
  STRIKE_KI_GAIN,
} from '../../utils/combatEngine';
import { rollEnemyDrop, rollSagaFirstClearRewards } from '../../utils/encounterEngine';
import { getTechniqueById } from '../../data/techniquesCatalog';
import { COSMETIC_ARMOR_POOL, getCosmeticById } from '../../data/cosmeticsCatalog';
import {
  getAttributeLevels,
  getUnlockedTransformations,
} from '../../utils/progressionMath';
import { FighterAvatarSVG } from '../avatar/FighterAvatarSVG';
import { EquipmentThumbnailSVG, RewardThumbnailSVG } from '../avatar/ActiveEquipmentSVG';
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
  onFleeProceduralEncounter?: (slotId: string) => Promise<void> | void;
  onPreTurnExit: () => void;
}

const INTENT_STYLE: Record<
  EnemyIntentType,
  { color: string; bg: string; border: string; icon: 'sword' | 'heavy' | 'shield' | 'flame' }
> = {
  assault: {
    color: 'var(--accent-gold)',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.5)',
    icon: 'sword',
  },
  barrage: {
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(251, 191, 36, 0.55)',
    icon: 'sword',
  },
  heavy: {
    color: '#fca5a5',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.55)',
    icon: 'heavy',
  },
  ultimate: {
    color: '#fecaca',
    bg: 'rgba(220, 38, 38, 0.2)',
    border: 'rgba(248, 113, 113, 0.7)',
    icon: 'flame',
  },
  fortify: {
    color: '#67e8f9',
    bg: 'rgba(6, 182, 212, 0.14)',
    border: 'rgba(34, 211, 238, 0.55)',
    icon: 'shield',
  },
};

function renderIntentIcon(icon: 'sword' | 'heavy' | 'shield' | 'flame', size = 12) {
  if (icon === 'shield') return <Shield size={size} />;
  if (icon === 'flame') return <Flame size={size} />;
  if (icon === 'heavy') return <AlertTriangle size={size} />;
  return <Swords size={size} />;
}

function getActiveBuffPills(
  buffs: CombatantBuffState,
  isGuarding: boolean,
  fortified = false
): { label: string; badgeClass: string }[] {
  const pills: { label: string; badgeClass: string }[] = [];
  if (isGuarding) {
    pills.push({
      label: buffs.activeGuardBlockPct > 0
        ? `Guard ${Math.round(buffs.activeGuardBlockPct * 100)}%`
        : 'Guarding',
      badgeClass: 'hg-badge-emerald',
    });
  }
  if (fortified) {
    pills.push({ label: 'Fortified', badgeClass: 'hg-badge-cyan' });
  }
  if (buffs.focusBonusPct > 0) {
    pills.push({
      label: `Focus +${Math.round(buffs.focusBonusPct * 100)}%`,
      badgeClass: 'hg-badge-amber',
    });
  }
  if (buffs.guaranteedCritNext) {
    pills.push({ label: 'Guaranteed Crit', badgeClass: 'hg-badge-amber' });
  }
  if (buffs.afterimageEvadeActive) {
    pills.push({ label: 'Afterimage', badgeClass: 'hg-badge-cyan' });
  }
  if (buffs.deepMeditationTurnsLeft > 0) {
    pills.push({
      label: `Meditating (${buffs.deepMeditationTurnsLeft}t)`,
      badgeClass: 'hg-badge-amber',
    });
  }
  if (buffs.meleeDmgBonusTurns > 0 && buffs.meleeDmgBonusPct > 0) {
    pills.push({
      label: `+${Math.round(buffs.meleeDmgBonusPct * 100)}% DMG (${buffs.meleeDmgBonusTurns}t)`,
      badgeClass: 'hg-badge-amber',
    });
  }
  if (buffs.dodgeBonusTurns > 0 && buffs.dodgeBonus > 0) {
    pills.push({
      label: `+${Math.round(buffs.dodgeBonus * 100)}% Dodge (${buffs.dodgeBonusTurns}t)`,
      badgeClass: 'hg-badge-cyan',
    });
  }
  if (buffs.drBonusTurns > 0 && buffs.drBonus > 0) {
    pills.push({
      label: `+${Math.round(buffs.drBonus * 100)}% DR (${buffs.drBonusTurns}t)`,
      badgeClass: 'hg-badge-emerald',
    });
  }
  if (buffs.counterTurns > 0 && buffs.counterDamageOnHit > 0) {
    pills.push({
      label: `Counter (${buffs.counterTurns}t)`,
      badgeClass: 'hg-badge-cyan',
    });
  }
  if (buffs.reflectTurns > 0 && buffs.reflectBlockedPct > 0) {
    pills.push({
      label: `Reflect ${Math.round(buffs.reflectBlockedPct * 100)}% (${buffs.reflectTurns}t)`,
      badgeClass: 'hg-badge-emerald',
    });
  }
  if (buffs.speedDebuffTurns > 0 && buffs.speedDebuffPct > 0) {
    pills.push({
      label: `Slowed -${Math.round(buffs.speedDebuffPct * 100)}% (${buffs.speedDebuffTurns}t)`,
      badgeClass: 'hg-badge-red',
    });
  }
  return pills;
}

export const INTER_TURN_PAUSE_MS = 700;
export const COMBAT_POPUP_DURATION_MS = 1500;

export function getBeatDurationMs(beat: CombatBeat, speed: 1 | 2): number {
  const base =
    beat.actionKind === 'quick_action'
      ? 520
      : beat.actor === 'enemy'
      ? 820
      : 720;
  return Math.round(base / speed);
}

interface FloatingPopupItem {
  id: string;
  target: 'player' | 'enemy';
  text: string;
  color: string;
  durationMs: number;
}

export const CombatStage: React.FC<CombatStageProps> = ({
  fighter,
  initialBattleState,
  boss,
  encounterSlot,
  isReplay = false,
  onPersistBattleState,
  onBattleComplete,
  onFleeProceduralEncounter,
  onPreTurnExit,
}) => {
  const [initError, setInitError] = useState<string | null>(null);
  const initialCreated = useMemo<ActiveBattleState | null>(() => {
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
    // Initialize once on mount for the selected encounter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [settledBattle, setSettledBattle] = useState<ActiveBattleState | null>(initialCreated);
  const [displayBattle, setDisplayBattle] = useState<ActiveBattleState | null>(initialCreated);
  const [beatQueue, setBeatQueue] = useState<CombatBeat[]>([]);
  const [activeBeat, setActiveBeat] = useState<CombatBeat | null>(null);
  const [interTurnPause, setInterTurnPause] = useState(false);
  const [activePopups, setActivePopups] = useState<FloatingPopupItem[]>([]);
  const [battleSpeed, setBattleSpeed] = useState<1 | 2>(1);
  const [showTransformPicker, setShowTransformPicker] = useState(false);
  const [selectedFormIdx, setSelectedFormIdx] = useState<number>(1);
  const [actionError, setActionError] = useState<string | null>(null);
  const [completion, setCompletion] = useState<CombatCompletionPayload | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fleeing, setFleeing] = useState(false);

  const autoEngagedRef = useRef(false);
  const beatTimerRef = useRef<number | null>(null);
  const lastBeatActorRef = useRef<CombatBeat['actor'] | null>(null);
  const popupTimersRef = useRef<Set<number>>(new Set());
  const popupSeqRef = useRef(0);
  const finalizedRef = useRef(false);
  const muted = Boolean(fighter.soundMuted);

  const clearBeatTimer = useCallback(() => {
    if (beatTimerRef.current !== null) {
      window.clearTimeout(beatTimerRef.current);
      beatTimerRef.current = null;
    }
  }, []);

  const enqueuePopups = useCallback((popups: CombatPopupEvent[], speed: 1 | 2) => {
    if (popups.length === 0) return;
    const durationMs = Math.round(COMBAT_POPUP_DURATION_MS / speed);
    const items: FloatingPopupItem[] = popups.map((popup) => ({
      id: `popup-${++popupSeqRef.current}`,
      target: popup.target,
      text: popup.text,
      color: popup.color,
      durationMs,
    }));
    const itemIds = new Set(items.map((item) => item.id));
    setActivePopups((prev) => [...prev, ...items]);
    const timer = window.setTimeout(() => {
      popupTimersRef.current.delete(timer);
      setActivePopups((prev) => prev.filter((item) => !itemIds.has(item.id)));
    }, durationMs);
    popupTimersRef.current.add(timer);
  }, []);

  useEffect(
    () => () => {
      clearBeatTimer();
      popupTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      popupTimersRef.current.clear();
    },
    [clearBeatTimer]
  );

  const playBeatSound = useCallback(
    (beat: CombatBeat) => {
      if (beat.actionKind === 'guard' || beat.actionKind === 'fortify') {
        playGuardDeflect(muted);
      } else if (
        beat.actionKind === 'charge' ||
        beat.actionKind === 'transform' ||
        beat.actionKind === 'quick_action' ||
        beat.actionKind === 'meditate'
      ) {
        playPowerUpFanfare(muted);
      } else if (beat.beamColor || beat.actionKind === 'ultimate') {
        playBeamBlast(muted);
      } else {
        playImpactHit(muted);
      }
    },
    [muted]
  );

  const finalizeBattle = useCallback(
    (finalState: ActiveBattleState) => {
      if (finalizedRef.current) return;
      finalizedRef.current = true;
      const summary = resolveBattleSettlement(finalState);
      if (summary.outcome === 'victory') {
        playPowerUpFanfare(muted);
      }

      let sagaRewards: SagaFirstClearRewards | undefined;
      let proceduralDrop: LootDropResult | undefined;
      let recoveryBeanAwarded = false;

      if (
        summary.outcome === 'victory' &&
        finalState.encounterType === 'saga' &&
        !finalState.isReplay &&
        boss
      ) {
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
      } else if (
        summary.outcome === 'victory' &&
        finalState.encounterType === 'procedural' &&
        finalState.enemyTier
      ) {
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
    },
    [
      boss,
      fighter.defeatedBossIds,
      fighter.lineage,
      fighter.unlockedCosmetics,
      fighter.unlockedEquipment,
      muted,
      onPersistBattleState,
    ]
  );

  // Initial setup + Saga Boss immediate engage (StrictMode-guarded)
  useEffect(() => {
    if (!settledBattle) {
      setInitError('Could not initialize combat. Verify BP and Deck loadout stat gates.');
      return;
    }
    const highest = Math.max(0, settledBattle.unlockedForms.length - 1);
    if (highest > 0) setSelectedFormIdx(highest);

    if (
      settledBattle.encounterType === 'saga' &&
      !settledBattle.turnStarted &&
      settledBattle.outcome === 'ongoing' &&
      !autoEngagedRef.current
    ) {
      autoEngagedRef.current = true;
      const engaged = engageBattle(settledBattle);
      const clean = sanitizeForFirestore(engaged.state);
      setSettledBattle(clean);
      onPersistBattleState(clean);
      if (engaged.beats.length > 0) {
        setBeatQueue(engaged.beats);
      } else {
        setDisplayBattle(clean);
      }
    }
    // Run strictly once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drive sequential playback of combat beats (player -> pause -> enemy) before revealing completion.
  useEffect(() => {
    if (activeBeat !== null || interTurnPause) return;
    if (beatQueue.length === 0) {
      lastBeatActorRef.current = null;
      if (
        settledBattle &&
        settledBattle.outcome !== 'ongoing' &&
        !completion &&
        !finalizedRef.current
      ) {
        beatTimerRef.current = window.setTimeout(() => {
          finalizeBattle(settledBattle);
        }, Math.round(320 / battleSpeed));
      }
      return;
    }

    const nextBeat = beatQueue[0];
    if (lastBeatActorRef.current === 'player' && nextBeat.actor === 'enemy') {
      lastBeatActorRef.current = null;
      setInterTurnPause(true);
      beatTimerRef.current = window.setTimeout(() => {
        beatTimerRef.current = null;
        setInterTurnPause(false);
      }, Math.round(INTER_TURN_PAUSE_MS / battleSpeed));
      return;
    }

    const rest = beatQueue.slice(1);
    setBeatQueue(rest);
    lastBeatActorRef.current = nextBeat.actor;
    setActiveBeat(nextBeat);
    setDisplayBattle(sanitizeForFirestore(nextBeat.stateAfter));
    playBeatSound(nextBeat);
    enqueuePopups(nextBeat.popups, battleSpeed);

    beatTimerRef.current = window.setTimeout(() => {
      beatTimerRef.current = null;
      setActiveBeat(null);
    }, getBeatDurationMs(nextBeat, battleSpeed));
  }, [
    activeBeat,
    beatQueue,
    battleSpeed,
    completion,
    enqueuePopups,
    finalizeBattle,
    interTurnPause,
    playBeatSound,
    settledBattle,
  ]);

  const skipCurrentBeat = () => {
    if (activeBeat) {
      clearBeatTimer();
      setActiveBeat(null);
    } else if (interTurnPause) {
      clearBeatTimer();
      setInterTurnPause(false);
    }
  };

  const handleEngageProcedural = () => {
    if (!settledBattle || settledBattle.turnStarted || activeBeat) return;
    setActionError(null);
    const engaged = engageBattle(settledBattle);
    const clean = sanitizeForFirestore(engaged.state);
    setSettledBattle(clean);
    onPersistBattleState(clean);
    if (engaged.beats.length > 0) {
      setBeatQueue(engaged.beats);
    } else {
      setDisplayBattle(clean);
    }
  };

  const handleFleeFaceOff = async () => {
    if (fleeing || !encounterSlot) {
      onPreTurnExit();
      return;
    }
    setFleeing(true);
    try {
      await onFleeProceduralEncounter?.(encounterSlot.id);
      onPreTurnExit();
    } finally {
      setFleeing(false);
    }
  };

  const handleAction = (action: CombatActionInput) => {
    if (
      !settledBattle ||
      !settledBattle.turnStarted ||
      settledBattle.outcome !== 'ongoing' ||
      activeBeat !== null ||
      beatQueue.length > 0 ||
      completion
    ) {
      return;
    }
    setActionError(null);
    const res = executeCombatRound(settledBattle, action);
    if (!res.ok) {
      setActionError(res.error);
      return;
    }
    const clean = sanitizeForFirestore(res.state);
    setShowTransformPicker(false);
    setSettledBattle(clean);
    onPersistBattleState(clean);
    if (res.beats.length > 0) {
      setBeatQueue(res.beats);
    } else {
      setDisplayBattle(clean);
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

  const playerDerived = useMemo(() => {
    if (!displayBattle) return null;
    return computeDerivedCombatStats({
      baseAttributes: displayBattle.player.baseAttributes,
      lineageId: displayBattle.player.lineageId,
      activeEquipmentId: displayBattle.player.activeEquipmentId,
      formMult: displayBattle.player.formMult,
      prSurgeStacks: displayBattle.player.prSurgeStacks,
      buffs: displayBattle.player.buffs,
    });
  }, [displayBattle]);

  const enemyDerived = useMemo(() => {
    if (!displayBattle) return null;
    return computeDerivedCombatStats({
      baseAttributes: displayBattle.enemy.baseAttributes,
      modifiers: displayBattle.enemy.modifiers,
      buffs: displayBattle.enemy.buffs,
    });
  }, [displayBattle]);

  if (initError || !settledBattle || !displayBattle || !playerDerived || !enemyDerived) {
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

  const isFaceOff =
    displayBattle.encounterType === 'procedural' &&
    !settledBattle.turnStarted &&
    displayBattle.outcome === 'ongoing';
  const isAnimating = activeBeat !== null || beatQueue.length > 0 || interTurnPause;
  const isEnemyPhase =
    activeBeat?.actor === 'enemy' || (interTurnPause && beatQueue[0]?.actor === 'enemy');
  const isPlayerPhase =
    !isFaceOff && !isEnemyPhase && !interTurnPause && displayBattle.outcome === 'ongoing';

  const pHpPct = Math.max(
    0,
    Math.min(100, (displayBattle.player.currentHp / displayBattle.player.maxHp) * 100)
  );
  const pKiPct = Math.max(
    0,
    Math.min(100, (displayBattle.player.currentKi / displayBattle.player.maxKi) * 100)
  );
  const eHpPct = Math.max(
    0,
    Math.min(100, (displayBattle.enemy.currentHp / displayBattle.enemy.maxHp) * 100)
  );
  const canTransform =
    displayBattle.unlockedForms.length > 1 &&
    displayBattle.player.formIndex <
      displayBattle.unlockedForms[displayBattle.unlockedForms.length - 1].index;
  const chargeGain = getChargeKiGain(
    displayBattle.player.maxKi,
    displayBattle.player.activeEquipmentId
  );
  const strikeHits = playerDerived.maxAttacks;
  const currentIntent = getCurrentEnemyIntent(displayBattle);
  const intentTheme = currentIntent ? INTENT_STYLE[currentIntent.type] : INTENT_STYLE.assault;
  const enemyHasInitiative = settledBattle.turnOwner === 'enemy';
  const isMeditating = displayBattle.player.buffs.deepMeditationTurnsLeft > 0;
  const controlsLocked = isAnimating || Boolean(completion) || displayBattle.outcome !== 'ongoing';

  const playerBuffPills = getActiveBuffPills(
    displayBattle.player.buffs,
    displayBattle.player.isGuarding
  );
  const enemyBuffPills = getActiveBuffPills(
    displayBattle.enemy.buffs,
    displayBattle.enemy.isGuarding,
    displayBattle.bossFortified
  );

  const playerPopups = activePopups.filter((p) => p.target === 'player');
  const enemyPopups = activePopups.filter((p) => p.target === 'enemy');

  const phaseBannerText = activeBeat
    ? activeBeat.subtitle
      ? `${activeBeat.subtitle.toUpperCase()} — ${activeBeat.title}`
      : activeBeat.title
    : interTurnPause
    ? 'ENEMY TURN INCOMING'
    : isFaceOff
    ? 'PRE-FIGHT FACE-OFF'
    : isMeditating
    ? 'CHANNELING DEEP MEDITATION'
    : 'YOUR TURN';

  return (
    <div className="hg-col" style={{ gap: 12 }}>
      {/* Top Bar */}
      <div className="hg-between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div className="hg-row-wrap" style={{ gap: 6 }}>
          {isFaceOff ? (
            <span className="hg-badge hg-badge-amber">Pre-Fight Face-Off</span>
          ) : (
            <span className="hg-badge hg-badge-red">Locked In · No Retreat</span>
          )}
          <span className="hg-badge hg-badge-muted">TURN {displayBattle.turn}</span>
          <span className="hg-badge hg-badge-cyan">
            <Zap size={11} />{' '}
            {settledBattle.isReplay
              ? 'Free Replay (0 BP)'
              : isFaceOff
              ? `Entry: ${settledBattle.bpSpent} BP`
              : `Committed: ${settledBattle.bpSpent} BP`}
          </span>
          {displayBattle.isBandit && (
            <span className="hg-badge hg-badge-red">
              Bandit Stakes: +{displayBattle.banditPurseZeni}z / Lose 100% Zeni
            </span>
          )}
        </div>

        {!isFaceOff && (
          <button
            type="button"
            className={`hg-btn hg-btn-sm ${battleSpeed === 2 ? 'hg-btn-primary' : 'hg-btn-ghost'}`}
            onClick={() => setBattleSpeed((s) => (s === 1 ? 2 : 1))}
            aria-label="Toggle combat playback speed"
          >
            <FastForward size={13} /> {battleSpeed}× Speed
          </button>
        )}
      </div>

      {/* Prominent Phase Banner */}
      <div
        role="status"
        aria-live="polite"
        style={{
          padding: '8px 14px',
          borderRadius: 10,
          textAlign: 'center',
          fontFamily: 'var(--font-display, inherit)',
          fontWeight: 800,
          fontSize: '0.92rem',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          border: `2px solid ${
            isEnemyPhase
              ? 'rgba(239, 68, 68, 0.8)'
              : isFaceOff
              ? 'rgba(245, 158, 11, 0.7)'
              : 'rgba(56, 189, 248, 0.75)'
          }`,
          background: isEnemyPhase
            ? 'rgba(239, 68, 68, 0.16)'
            : isFaceOff
            ? 'rgba(245, 158, 11, 0.12)'
            : 'rgba(56, 189, 248, 0.12)',
          color: isEnemyPhase ? '#fecaca' : isFaceOff ? 'var(--accent-gold)' : '#bae6fd',
        }}
      >
        {phaseBannerText}
      </div>

      {/* Arena Viewport (tap while playing a beat to skip forward immediately) */}
      <section
        className="hg-panel"
        style={{ padding: 14, cursor: activeBeat || interTurnPause ? 'pointer' : 'default' }}
        onClick={skipCurrentBeat}
        title={activeBeat || interTurnPause ? 'Tap to skip beat' : undefined}
      >
        <div
          data-vitals-grid="two-col"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
            gap: 10,
            marginBottom: 10,
            alignItems: 'start',
          }}
        >
          {/* Player Vitals */}
          <div style={{ minWidth: 0 }}>
            <div className="hg-between hg-text-xs" style={{ marginBottom: 3, gap: 4, flexWrap: 'wrap' }}>
              <strong style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                {displayBattle.player.name}{' '}
                {displayBattle.player.formIndex > 0 && (
                  <span className="hg-badge hg-badge-amber">
                    {displayBattle.unlockedForms[displayBattle.player.formIndex]?.shortTag}
                  </span>
                )}
              </strong>
              <span className="font-mono" style={{ whiteSpace: 'nowrap' }}>
                {displayBattle.player.currentHp}/{displayBattle.player.maxHp} HP
              </span>
            </div>
            <div className="hg-bar-track" style={{ height: 11 }}>
              <div className="hg-bar-fill hp" style={{ width: `${pHpPct}%` }} />
            </div>
            <div className="hg-between hg-text-xs" style={{ marginTop: 4, gap: 6 }}>
              <div className="hg-bar-track" style={{ height: 7, flex: 1, minWidth: 0 }}>
                <div className="hg-bar-fill ki" style={{ width: `${pKiPct}%` }} />
              </div>
              <span className="font-mono" style={{ color: 'var(--accent-sky)', whiteSpace: 'nowrap' }}>
                {displayBattle.player.currentKi}/{displayBattle.player.maxKi} Ki
              </span>
            </div>
            {playerBuffPills.length > 0 && (
              <div className="hg-row-wrap" style={{ gap: 4, marginTop: 5 }}>
                {playerBuffPills.map((p) => (
                  <span key={p.label} className={`hg-badge ${p.badgeClass}`}>
                    {p.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Enemy Vitals */}
          <div style={{ minWidth: 0 }}>
            <div className="hg-between hg-text-xs" style={{ marginBottom: 3, gap: 4, flexWrap: 'wrap' }}>
              <span className="font-mono" style={{ whiteSpace: 'nowrap' }}>
                {displayBattle.enemy.currentHp}/{displayBattle.enemy.maxHp} HP
              </span>
              <strong style={{ minWidth: 0, overflowWrap: 'anywhere', textAlign: 'right' }}>
                {displayBattle.enemy.name}
              </strong>
            </div>
            <div className="hg-bar-track" style={{ height: 11 }}>
              <div
                className="hg-bar-fill boss-hp"
                style={{ width: `${eHpPct}%`, marginLeft: 'auto' }}
              />
            </div>
            <div
              className="hg-row-wrap"
              style={{ justifyContent: 'flex-end', gap: 4, marginTop: 4 }}
            >
              {enemyBuffPills.map((p) => (
                <span key={p.label} className={`hg-badge ${p.badgeClass}`}>
                  {p.label}
                </span>
              ))}
              {displayBattle.enemy.modifiers.map((m) => (
                <span key={m} className="hg-badge hg-badge-muted">
                  {MODIFIER_DEFINITIONS[m]?.name || m}
                </span>
              ))}
              <span className="hg-badge hg-badge-muted">PL {displayBattle.enemy.powerLevel}</span>
            </div>
          </div>
        </div>

        {/* Universal Enemy Intent Chip (Move type + telegraph text only; NO estimated damage numbers) */}
        {currentIntent && (
          <div
            className="hg-text-xs font-mono"
            style={{
              marginBottom: 8,
              padding: '6px 10px',
              borderRadius: 8,
              background: intentTheme.bg,
              border: `1px solid ${intentTheme.border}`,
              color: intentTheme.color,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
              {renderIntentIcon(intentTheme.icon)}
              {isFaceOff ? 'Opening Intent:' : 'Next Intent:'} {currentIntent.label}
            </span>
            <span style={{ opacity: 0.9 }}>— {currentIntent.telegraphText}</span>
          </div>
        )}

        {/* Avatars + Beam Overlay + Floating Popups */}
        <div
          style={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            alignItems: 'end',
            gap: 10,
            minHeight: 162,
          }}
        >
          {activeBeat?.beamColor && (() => {
            const isReverseBeam =
              activeBeat.beamDirection === 'enemy_to_player' ||
              (activeBeat.beamDirection == null && activeBeat.actor === 'enemy');
            return (
              <div
                key={activeBeat.id}
                className={`hg-beam-overlay ${isReverseBeam ? 'anim-beam-reverse' : 'anim-beam'}`}
                data-beam-direction={isReverseBeam ? 'enemy_to_player' : 'player_to_enemy'}
                style={{
                  background: activeBeat.beamColor,
                  boxShadow: `0 0 18px ${activeBeat.beamColor}`,
                }}
              >
                <div
                  style={{
                    width: '92%',
                    height: 6,
                    borderRadius: 999,
                    background: activeBeat.beamCoreColor || '#ffffff',
                  }}
                />
              </div>
            );
          })()}

          <div
            className={`hg-turn-spotlight ${isPlayerPhase ? 'hg-turn-spotlight-player' : ''}`}
            style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}
          >
            {playerPopups.map((popup, idx) => (
              <span
                key={popup.id}
                className="hg-combat-popup"
                style={{
                  color: popup.color,
                  top: 8 + (idx % 4) * 20,
                  animationDuration: `${popup.durationMs}ms`,
                }}
              >
                {popup.text}
              </span>
            ))}
            <FighterAvatarSVG
              lineage={fighter.lineage}
              appearance={fighter.appearance}
              level={fighter.level}
              activeFormIndex={displayBattle.player.formIndex}
              activeEquipmentId={displayBattle.player.activeEquipmentId}
              actionState={activeBeat?.playerAnim ?? 'idle'}
              size={152}
              charging={
                displayBattle.player.formIndex > 0 ||
                displayBattle.player.buffs.deepMeditationTurnsLeft > 0
              }
            />
          </div>

          <div
            className={`hg-turn-spotlight ${isEnemyPhase ? 'hg-turn-spotlight-enemy' : ''}`}
            style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}
          >
            {enemyPopups.map((popup, idx) => (
              <span
                key={popup.id}
                className="hg-combat-popup"
                style={{
                  color: popup.color,
                  top: 8 + (idx % 4) * 20,
                  animationDuration: `${popup.durationMs}ms`,
                }}
              >
                {popup.text}
              </span>
            ))}
            {displayBattle.encounterType === 'saga' && displayBattle.bossId ? (
              <BossAvatarSVG
                bossId={displayBattle.bossId}
                size={152}
                actionState={activeBeat?.enemyAnim ?? 'idle'}
              />
            ) : (
              <ProceduralEnemySVG
                tier={displayBattle.enemyTier || 1}
                archetype={displayBattle.enemy.archetype || 'bruiser'}
                variant={encounterSlot?.enemy?.modelVariant ?? displayBattle.enemy.modelVariant}
                isBandit={displayBattle.isBandit}
                actionState={activeBeat?.enemyAnim ?? 'idle'}
                size={146}
              />
            )}
          </div>
        </div>
      </section>

      {actionError && (
        <div className="rust-banner">
          <span className="hg-text-xs">{actionError}</span>
        </div>
      )}

      {/* Pre-Fight Face-Off OR Active Turn Actions + Combat Log */}
      {isFaceOff ? (
        <section className="hg-panel" style={{ padding: 14 }}>
          <div className="hg-col" style={{ gap: 12 }}>
            <div className="hg-between" style={{ flexWrap: 'wrap', gap: 8 }}>
              <div>
                <span className="hg-section-kicker">Scout Report</span>
                <h2 className="font-display" style={{ fontSize: '1.15rem', margin: '2px 0 0' }}>
                  {displayBattle.enemy.name}
                </h2>
                <div className="font-mono hg-text-xs hg-muted" style={{ marginTop: 2 }}>
                  STR {displayBattle.enemy.baseAttributes.str} · SPD{' '}
                  {displayBattle.enemy.baseAttributes.spd} · END{' '}
                  {displayBattle.enemy.baseAttributes.end} · KI{' '}
                  {displayBattle.enemy.baseAttributes.ki}
                </div>
              </div>
              <span className={`hg-badge ${enemyHasInitiative ? 'hg-badge-red' : 'hg-badge-emerald'}`}>
                {enemyHasInitiative
                  ? `Enemy Faster (SPD ${enemyDerived.attackSpeed} vs ${playerDerived.attackSpeed}) — Strikes First on Engage!`
                  : `You Strike First (SPD ${playerDerived.attackSpeed} vs ${enemyDerived.attackSpeed})`}
              </span>
            </div>

            <div className="hg-grid-2" style={{ gap: 8 }}>
              <button
                type="button"
                className="hg-btn hg-btn-primary"
                disabled={fleeing}
                onClick={handleEngageProcedural}
              >
                <Swords size={15} /> Engage ({settledBattle.bpSpent} BP)
              </button>
              <button
                type="button"
                className="hg-btn hg-btn-ghost"
                disabled={fleeing}
                onClick={handleFleeFaceOff}
              >
                {fleeing ? 'Fleeing...' : 'Flee & Dismiss (0 BP)'}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="hg-grid-2" style={{ gap: 12, alignItems: 'start' }}>
          <section
            className="hg-panel"
            style={{ padding: 12, opacity: isAnimating ? 0.68 : 1, transition: 'opacity 160ms ease' }}
          >
            <div className="hg-between" style={{ marginBottom: 8 }}>
              <span className="hg-section-kicker">
                {isMeditating ? 'Deep Meditation' : `Your Action (Turn ${displayBattle.turn})`}
              </span>
              <span className="font-mono hg-text-xs hg-muted">
                {isAnimating ? 'Resolving...' : '1 action / turn'}
              </span>
            </div>

            {isMeditating ? (
              <div className="hg-col" style={{ gap: 8 }}>
                <p className="hg-text-xs hg-secondary" style={{ margin: 0 }}>
                  Vulnerability window active — dodge is disabled until meditation finishes (
                  {displayBattle.player.buffs.deepMeditationTurnsLeft} turn
                  {displayBattle.player.buffs.deepMeditationTurnsLeft === 1 ? '' : 's'} left).
                </p>
                <button
                  type="button"
                  className="hg-btn hg-btn-primary hg-btn-sm"
                  style={{ width: '100%' }}
                  disabled={controlsLocked}
                  onClick={() => handleAction({ type: 'end_turn' })}
                >
                  Channeling Deep Meditation ({displayBattle.player.buffs.deepMeditationTurnsLeft}{' '}
                  turn{displayBattle.player.buffs.deepMeditationTurnsLeft === 1 ? '' : 's'} left) —
                  Continue
                </button>
              </div>
            ) : (
              <>
                <div className="hg-grid-2" style={{ gap: 7, marginBottom: 8 }}>
                  <button
                    type="button"
                    className="hg-btn hg-btn-primary hg-btn-sm"
                    disabled={controlsLocked}
                    onClick={() => handleAction({ type: 'strike' })}
                    style={{ justifyContent: 'space-between' }}
                  >
                    <span className="hg-row" style={{ gap: 5 }}>
                      <Swords size={14} /> Strike ({strikeHits}×)
                    </span>
                    <span className="font-mono hg-text-xs">+{STRIKE_KI_GAIN} Ki</span>
                  </button>

                  <button
                    type="button"
                    className="hg-btn hg-btn-emerald hg-btn-sm"
                    disabled={controlsLocked}
                    onClick={() => handleAction({ type: 'guard' })}
                    style={{ justifyContent: 'space-between' }}
                  >
                    <span className="hg-row" style={{ gap: 5 }}>
                      <Shield size={14} /> Guard
                    </span>
                    <span className="font-mono hg-text-xs">+{ACTIVE_GUARD_KI_GAIN} Ki</span>
                  </button>

                  <button
                    type="button"
                    className="hg-btn hg-btn-cyan hg-btn-sm"
                    disabled={controlsLocked}
                    onClick={() => handleAction({ type: 'charge' })}
                    style={{ justifyContent: 'space-between' }}
                  >
                    <span className="hg-row" style={{ gap: 5 }}>
                      <Zap size={14} /> Charge
                    </span>
                    <span className="font-mono hg-text-xs">
                      +{chargeGain} Ki · +{Math.round(CHARGE_FOCUS_BONUS * 100)}%
                    </span>
                  </button>

                  <button
                    type="button"
                    className="hg-btn hg-btn-ghost hg-btn-sm"
                    disabled={controlsLocked || !canTransform}
                    onClick={() => setShowTransformPicker((v) => !v)}
                    style={{ justifyContent: 'space-between' }}
                  >
                    <span className="hg-row" style={{ gap: 5 }}>
                      <Flame size={14} /> Transform
                    </span>
                    <span className="font-mono hg-text-xs">0 Ki</span>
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
                      Pick Form (1-turn action · scales HP/Ki proportionally):
                    </span>
                    <div className="hg-row-wrap" style={{ gap: 5 }}>
                      {displayBattle.unlockedForms
                        .filter((f) => f.index > 0 && f.index !== displayBattle.player.formIndex)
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
                      disabled={controlsLocked}
                      onClick={() => handleAction({ type: 'transform', formIndex: selectedFormIdx })}
                    >
                      Activate Form (0 Ki)
                    </button>
                  </div>
                )}

                <div className="hg-col" style={{ gap: 6 }}>
                  {displayBattle.equippedTechIds.map((tid) => {
                    const tech = getTechniqueById(tid);
                    if (!tech) return null;
                    const cd = displayBattle.cooldowns[tid] || 0;
                    const usesLeft = displayBattle.usesRemaining[tid];
                    const kiCost = getTechniqueKiCost(
                      tech,
                      displayBattle.player.maxKi,
                      displayBattle.enemy.modifiers
                    );
                    const disabled =
                      controlsLocked ||
                      cd > 0 ||
                      (usesLeft !== undefined && usesLeft <= 0) ||
                      displayBattle.player.currentKi < kiCost;

                    return (
                      <button
                        key={tid}
                        type="button"
                        className="hg-btn hg-btn-ghost hg-btn-sm"
                        disabled={disabled}
                        onClick={() => handleAction({ type: 'technique', techId: tid })}
                        style={{
                          width: '100%',
                          justifyContent: 'space-between',
                          borderLeft: `4px solid ${tech.beamColor}`,
                        }}
                      >
                        <span className="hg-row" style={{ gap: 5, flexWrap: 'wrap' }}>
                          <Sparkles size={13} color={tech.beamColor} />
                          {tech.name}
                          {tech.isQuickAction && (
                            <span className="hg-badge hg-badge-amber">⚡ Quick</span>
                          )}
                          {cd > 0 && <span className="hg-badge hg-badge-red">{cd}t CD</span>}
                          {usesLeft !== undefined && (
                            <span className="hg-badge hg-badge-muted">{usesLeft} left</span>
                          )}
                        </span>
                        <span className="font-mono hg-text-xs">{kiCost} Ki</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          <section className="hg-panel" style={{ padding: 12 }}>
            <div className="hg-between" style={{ marginBottom: 8 }}>
              <span className="hg-section-kicker">Combat Log</span>
              <span className="font-mono hg-text-xs hg-muted">
                {displayBattle.log.length} entries
              </span>
            </div>
            <div className="hg-col" style={{ gap: 5, maxHeight: 280, overflowY: 'auto' }}>
              {displayBattle.log
                .slice(-10)
                .reverse()
                .map((entry, idx) => (
                  <div
                    key={`${entry.turn}-${idx}-${entry.text.slice(0, 12)}`}
                    className="font-mono hg-text-xs"
                    style={{
                      padding: '6px 8px',
                      borderRadius: 6,
                      background: idx === 0 ? 'rgba(245, 158, 11, 0.1)' : 'var(--bg-input)',
                      border: `1px solid ${idx === 0 ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-steel)'}`,
                      color:
                        entry.actor === 'enemy'
                          ? '#fca5a5'
                          : entry.actor === 'player'
                          ? '#bae6fd'
                          : 'var(--text-secondary)',
                    }}
                  >
                    T{entry.turn}: {entry.text}
                  </div>
                ))}
            </div>
          </section>
        </div>
      )}

      {/* Settlement Modal */}
      {completion && (
        <BattleSettlementModal
          completion={completion}
          enemyName={displayBattle.enemy.name}
          submitting={submitting}
          onConfirm={handleConfirmFinish}
        />
      )}
    </div>
  );
};

export interface BattleSettlementModalProps {
  completion: CombatCompletionPayload;
  enemyName: string;
  submitting: boolean;
  onConfirm: () => void;
}

export const BattleSettlementModal: React.FC<BattleSettlementModalProps> = ({
  completion,
  enemyName,
  submitting,
  onConfirm,
}) => {
  const isVictory = completion.summary.outcome === 'victory';
  const totalZeniEarned =
    completion.summary.zeniDelta +
    (completion.sagaRewards?.roll1.zeniEarned || 0) +
    (completion.sagaRewards?.roll2.salvageZeni || 0) +
    (completion.proceduralDrop?.salvageZeni || 0);

  const rewardRows: { key: string; thumb: React.ReactNode; title: string; subtitle: string; color?: string }[] = [];

  if (completion.sagaRewards) {
    const tech = getTechniqueById(completion.sagaRewards.techniqueId);
    rewardRows.push({
      key: 'saga-tech',
      thumb: (
        <RewardThumbnailSVG
          kind="technique"
          accentColor={tech?.beamColor || '#38bdf8'}
          rarity="epic"
          size={40}
        />
      ),
      title: tech?.name || completion.sagaRewards.techniqueId,
      subtitle: 'New Technique Unlocked',
    });

    if (completion.sagaRewards.roll1.recoveryBeanAwarded) {
      rewardRows.push({
        key: 'saga-roll1-bean',
        thumb: <RewardThumbnailSVG kind="bean" rarity="epic" size={40} />,
        title: '+1 Recovery Bean',
        subtitle: 'Saga Roll 1 Reward',
        color: '#34d399',
      });
    } else {
      rewardRows.push({
        key: 'saga-roll1-zeni',
        thumb: <RewardThumbnailSVG kind="zeni" rarity="uncommon" size={40} />,
        title: `+${completion.sagaRewards.roll1.zeniEarned} Zeni`,
        subtitle: 'Saga Roll 1 Reward',
        color: 'var(--accent-gold)',
      });
    }

    const r2 = completion.sagaRewards.roll2;
    rewardRows.push({
      key: 'saga-roll2',
      thumb:
        r2.kind === 'equipment' ? (
          <EquipmentThumbnailSVG equipmentId={r2.itemId} size={40} />
        ) : (
          <RewardThumbnailSVG
            kind="cosmetic"
            itemId={r2.itemId}
            accentColor={getCosmeticById(r2.itemId)?.accentColor || '#38bdf8'}
            rarity={r2.rarity}
            size={40}
          />
        ),
      title: r2.name,
      subtitle: r2.isDuplicate
        ? `${r2.rarity} ${r2.kind} · Duplicate (+${r2.salvageZeni}z salvage)`
        : `${r2.rarity} ${r2.kind}`,
    });
  } else if (isVictory) {
    if (completion.summary.zeniDelta > 0) {
      rewardRows.push({
        key: 'proc-zeni',
        thumb: <RewardThumbnailSVG kind="zeni" rarity="rare" size={40} />,
        title: `+${completion.summary.zeniDelta} Zeni`,
        subtitle: completion.state.isBandit ? 'Bandit Purse Claimed' : 'Victory Bounty',
        color: 'var(--accent-gold)',
      });
    }
    if (completion.proceduralDrop) {
      const drop = completion.proceduralDrop;
      rewardRows.push({
        key: 'proc-drop',
        thumb:
          drop.kind === 'equipment' ? (
            <EquipmentThumbnailSVG equipmentId={drop.itemId} size={40} />
          ) : (
            <RewardThumbnailSVG
              kind="cosmetic"
              itemId={drop.itemId}
              accentColor={getCosmeticById(drop.itemId)?.accentColor || '#38bdf8'}
              rarity={drop.rarity}
              size={40}
            />
          ),
        title: drop.name,
        subtitle: drop.isDuplicate
          ? `${drop.rarity} ${drop.kind} · Duplicate (+${drop.salvageZeni}z salvage)`
          : `${drop.rarity} ${drop.kind}`,
      });
    }
    if (completion.recoveryBeanAwarded) {
      rewardRows.push({
        key: 'proc-bean',
        thumb: <RewardThumbnailSVG kind="bean" rarity="epic" size={40} />,
        title: '+1 Rare Recovery Bean',
        subtitle: 'Bonus Encounter Drop',
        color: '#34d399',
      });
    }
  }

  return (
    <div className="hg-modal-backdrop">
      <div className="hg-modal anim-slam-in" style={{ maxWidth: 460, textAlign: 'center' }}>
        <div className="hg-col" style={{ gap: 12, alignItems: 'center' }}>
          <h2
            className="font-display"
            style={{
              fontSize: '2.2rem',
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              margin: 0,
              color: isVictory ? '#34d399' : '#f87171',
            }}
          >
            {isVictory
              ? completion.summary.isReplay
                ? 'REPLAY VICTORY'
                : 'VICTORY'
              : 'DEFEAT'}
          </h2>
          <div
            className="hg-text-sm hg-secondary"
            style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}
          >
            {isVictory
              ? `${enemyName} Defeated`
              : completion.summary.defeatReason === 'recoil'
              ? 'Self-KO Recoil'
              : 'Knocked Out'}
          </div>

          <div
            className="stat-grid-4"
            style={{ width: '100%', gridTemplateColumns: 'repeat(3, 1fr)' }}
          >
            <div className="stat-tile">
              <div className="stat-tile-label">TURNS</div>
              <div className="stat-tile-val">{completion.summary.turnsTaken}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile-label">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Zap size={13} color="var(--accent-sky)" /> BP
                </span>
              </div>
              <div
                className="stat-tile-val"
                style={{
                  color: completion.summary.emboldenedRefund ? '#34d399' : 'var(--accent-sky)',
                  fontSize: completion.summary.emboldenedRefund ? '0.92rem' : undefined,
                }}
              >
                {completion.summary.isReplay
                  ? 'FREE'
                  : completion.summary.emboldenedRefund
                  ? 'EMBOLDENED'
                  : `${completion.summary.bpDelta}`}
              </div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile-label">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Coins size={13} color="var(--accent-gold)" /> ZENI
                </span>
              </div>
              <div
                className="stat-tile-val"
                style={{
                  color: completion.summary.zeniLost > 0 ? '#fca5a5' : 'var(--accent-gold)',
                }}
              >
                {completion.summary.zeniLost > 0
                  ? `-${completion.summary.zeniLost}`
                  : `+${totalZeniEarned}`}
              </div>
            </div>
          </div>

          {isVictory && completion.summary.emboldenedRefund && (
            <div
              data-settlement-emboldened="true"
              className="hg-text-xs"
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '8px 10px',
                borderRadius: 8,
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(52, 211, 153, 0.45)',
                color: '#a7f3d0',
              }}
            >
              <strong>Emboldened!</strong> Your surging battle spirit preserved your Battle Points
              — 0 BP consumed.
            </div>
          )}

          {rewardRows.length > 0 && (
            <div
              style={{
                width: '100%',
                textAlign: 'left',
                padding: 10,
                borderRadius: 8,
                background: 'var(--bg-input)',
                border: `1px solid ${completion.sagaRewards ? 'var(--accent-emerald)' : 'var(--accent-sky)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {rewardRows.map((row) => (
                <div
                  key={row.key}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}
                >
                  {row.thumb}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      className="hg-text-sm"
                      style={{
                        fontWeight: 700,
                        color: row.color || 'var(--text-primary)',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {row.title}
                    </div>
                    <div className="hg-text-xs hg-secondary" style={{ textTransform: 'capitalize' }}>
                      {row.subtitle}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="hg-btn hg-btn-primary"
            style={{ width: '100%' }}
            disabled={submitting}
            onClick={onConfirm}
          >
            {submitting ? 'Saving...' : 'Return to Radar'}
          </button>
        </div>
      </div>
    </div>
  );
};
