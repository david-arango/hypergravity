import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Coins,
  Flame,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { BossIntent, FighterProfile, SagaBoss, SignatureMove } from '../../types/game';
import { getUnlockedTransformations, LINEAGES } from '../../utils/progressionMath';
import { getSignatureMoveById } from '../../data/cosmeticsCatalog';
import {
  playBeamBlast,
  playGuardDeflect,
  playImpactHit,
  playPowerUpFanfare,
} from '../../utils/audioSynth';
import { FighterAvatarSVG } from '../avatar/FighterAvatarSVG';
import { BossAvatarSVG } from './BossAvatarSVG';

export interface DuelCompletionResult {
  outcome: 'victory' | 'defeat' | 'retreat';
  bpSpent: number;
  turnsTaken: number;
  zeniEarned: number;
  droppedCosmeticId: string;
  droppedMoveId: string;
  recoveryBeanAwarded: boolean;
}

export interface BossDuelStageProps {
  fighter: FighterProfile;
  boss: SagaBoss;
  isReplay: boolean;
  onBattleComplete: (result: DuelCompletionResult) => void;
  onExit: () => void;
}

interface FloatingPopup {
  id: number;
  side: 'player' | 'boss';
  text: string;
  color: string;
}

const STRIKE_BP = 28;
const GUARD_BP = 18;
const CHARGE_BP = 22;
const TRANSFORM_BP = 35;
const MIN_ACTION_BP = GUARD_BP;
const MAX_KI = 100;

function getEffectiveMoveBpCost(move: SignatureMove): number {
  if (move.bpCost > 0) return move.bpCost;
  // Fallback when catalog defines ki-scaled signature moves with bpCost: 0
  return Math.round(32 + Math.max(0, move.kiCost - 20) * 0.45);
}

function getIntentBadgeMeta(type: BossIntent['type']): { cls: string; label: string } {
  switch (type) {
    case 'ultimate':
      return { cls: 'hg-badge-red', label: 'ULTIMATE' };
    case 'heavy':
      return { cls: 'hg-badge-amber', label: 'HEAVY' };
    case 'barrage':
      return { cls: 'hg-badge-amber', label: 'BARRAGE' };
    case 'fortify':
      return { cls: 'hg-badge-cyan', label: 'FORTIFY' };
    case 'assault':
    default:
      return { cls: 'hg-badge-muted', label: 'ASSAULT' };
  }
}

export function BossDuelStage({
  fighter,
  boss,
  isReplay,
  onBattleComplete,
  onExit,
}: BossDuelStageProps) {
  const unlockedForms = useMemo(
    () => getUnlockedTransformations(fighter.lineage, fighter.level),
    [fighter.lineage, fighter.level]
  );
  const maxFormIndex = Math.max(0, unlockedForms.length - 1);

  const equippedMoves = useMemo(
    () =>
      (fighter.equippedMoves || [])
        .slice(0, 3)
        .map((id) => getSignatureMoveById(id))
        .filter((m): m is SignatureMove => Boolean(m)),
    [fighter.equippedMoves]
  );

  const initialKi = fighter.lineage === 'cyber' ? 40 : 15;
  const initialFormIdx = Math.min(Math.max(0, fighter.activeFormIndex || 0), maxFormIndex);

  const [currentBp, setCurrentBp] = useState<number>(fighter.battlePoints);
  const [bpSpent, setBpSpent] = useState<number>(0);
  const [playerHp, setPlayerHp] = useState<number>(fighter.stats.maxHp);
  const [playerKi, setPlayerKi] = useState<number>(initialKi);
  const [focusCharged, setFocusCharged] = useState<boolean>(false);
  const [bossHp, setBossHp] = useState<number>(boss.maxHp);
  const [bossFortified, setBossFortified] = useState<boolean>(false);
  const [bossGuardPct, setBossGuardPct] = useState<number>(0.3);
  const [turn, setTurn] = useState<number>(1);
  const [intentIndex, setIntentIndex] = useState<number>(0);
  const [activeFormIdx, setActiveFormIdx] = useState<number>(initialFormIdx);

  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [playerState, setPlayerState] = useState<'idle' | 'attack' | 'guard' | 'hit' | 'beam'>('idle');
  const [bossState, setBossState] = useState<'idle' | 'attack' | 'guard' | 'hit' | 'ultimate'>('idle');
  const [beamEffect, setBeamEffect] = useState<{
    color: string;
    coreColor: string;
    label: string;
    hitCount: number;
    key: number;
  } | null>(null);
  const [bossFlare, setBossFlare] = useState<{ label: string; color: string; key: number } | null>(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [combatLog, setCombatLog] = useState<string[]>([
    `${boss.name} enters the arena (PL ${boss.powerLevelDisplay.toLocaleString()})!`,
    fighter.lineage === 'cyber'
      ? `Infinite Reactor online: ${fighter.name} opens with 40 Ki.`
      : `${fighter.name} takes stance. Read telegraphs and manage your BP!`,
  ]);
  const [duelResult, setDuelResult] = useState<DuelCompletionResult | null>(null);
  const [confirmRetreat, setConfirmRetreat] = useState<boolean>(false);

  const timersRef = useRef<number[]>([]);
  const popupIdRef = useRef<number>(1);
  const submittedRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // Edge case: entered with insufficient BP to act
  useEffect(() => {
    if (!duelResult && fighter.battlePoints < MIN_ACTION_BP) {
      setDuelResult({
        outcome: 'defeat',
        bpSpent: 0,
        turnsTaken: 0,
        zeniEarned: 0,
        droppedCosmeticId: '',
        droppedMoveId: '',
        recoveryBeanAwarded: false,
      });
    }
  }, [duelResult, fighter.battlePoints]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const pushLog = (entry: string) => {
    setCombatLog((prev) => [...prev.slice(-4), entry]);
  };

  const spawnPopup = (side: 'player' | 'boss', text: string, color: string) => {
    const id = popupIdRef.current++;
    setPopups((prev) => [...prev, { id, side, text, color }]);
    schedule(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 950);
  };

  const activeForm = unlockedForms[activeFormIdx] || unlockedForms[0];
  const currentIntent = boss.intents[intentIndex % boss.intents.length];
  const intentMeta = getIntentBadgeMeta(currentIntent.type);
  const lineageDef = LINEAGES[fighter.lineage];
  const primalActive = fighter.lineage === 'primal' && playerHp / fighter.stats.maxHp < 0.4;
  const muted = Boolean(fighter.soundMuted);
  const canTransform = maxFormIndex > 0 && activeFormIdx < maxFormIndex;

  const playerHpPct = Math.max(0, Math.min(100, (playerHp / fighter.stats.maxHp) * 100));
  const bossHpPct = Math.max(0, Math.min(100, (bossHp / boss.maxHp) * 100));
  const playerKiPct = Math.max(0, Math.min(100, (playerKi / MAX_KI) * 100));

  const computePlayerDef = () =>
    Math.round(fighter.stats.spd * 0.14 + fighter.stats.str * 0.12 + fighter.level * 0.4);

  const computeIncomingBossDmg = (intent: BossIntent, isGuarding: boolean): number => {
    if (intent.type === 'fortify' || intent.damageMultiplier <= 0) return 0;
    const raw = boss.attack * intent.damageMultiplier;
    const mitigated = Math.max(8, Math.round(raw - computePlayerDef()));
    return isGuarding ? Math.max(4, Math.round(mitigated * 0.32)) : mitigated;
  };

  const computeReflectDamage = (intent: BossIntent): number => {
    const raw = boss.attack * intent.damageMultiplier;
    return Math.max(
      22,
      Math.round(raw * 0.45 + fighter.stats.str * 0.55 + fighter.level * 2.2)
    );
  };

  const finishVictory = (finalBpSpent: number, turnsUsed: number) => {
    playPowerUpFanfare(muted);
    setBossState('hit');
    setPlayerState('idle');
    setIsBusy(false);
    setDuelResult({
      outcome: 'victory',
      bpSpent: finalBpSpent,
      turnsTaken: turnsUsed,
      zeniEarned: isReplay ? boss.replayZeniReward : boss.zeniReward,
      droppedCosmeticId: isReplay ? '' : boss.droppedCosmeticId,
      droppedMoveId: isReplay ? '' : boss.droppedMoveId,
      recoveryBeanAwarded: !isReplay,
    });
  };

  const finishDefeat = (finalBpSpent: number, turnsUsed: number) => {
    setIsBusy(false);
    setDuelResult({
      outcome: 'defeat',
      bpSpent: finalBpSpent,
      turnsTaken: turnsUsed,
      zeniEarned: 0,
      droppedCosmeticId: '',
      droppedMoveId: '',
      recoveryBeanAwarded: false,
    });
  };

  const runTurn = (
    actionType: 'strike' | 'guard' | 'charge' | 'transform' | 'move',
    move?: SignatureMove
  ) => {
    if (isBusy || duelResult) return;
    setConfirmRetreat(false);

    const cost =
      actionType === 'strike'
        ? STRIKE_BP
        : actionType === 'guard'
        ? GUARD_BP
        : actionType === 'charge'
        ? CHARGE_BP
        : actionType === 'transform'
        ? TRANSFORM_BP
        : move
        ? getEffectiveMoveBpCost(move)
        : 0;

    if (currentBp < cost) return;
    if (actionType === 'move' && (!move || playerKi < move.kiCost)) return;
    if (actionType === 'transform' && (!canTransform || currentBp < TRANSFORM_BP)) return;

    setIsBusy(true);

    const nextBp = currentBp - cost;
    const nextBpSpent = bpSpent + cost;
    setCurrentBp(nextBp);
    setBpSpent(nextBpSpent);

    let nextPlayerHp = playerHp;
    let nextPlayerKi = playerKi;
    let nextBossHp = bossHp;
    let nextFocus = focusCharged;
    let nextFormIdx = activeFormIdx;
    let nextBossFortified = bossFortified;
    let nextBossGuardPct = bossGuardPct;

    const formMult = activeForm.powerMult;
    const focusMult = focusCharged ? 1.25 : 1.0;
    const primalMult = fighter.lineage === 'primal' && playerHp / fighter.stats.maxHp < 0.4 ? 1.22 : 1.0;
    const guardReductMult = bossFortified ? 1 - bossGuardPct : 1.0;

    let playerBeatDelay = 520;
    const isGuarding = actionType === 'guard';

    // === 1. Player Action Phase ===
    if (actionType === 'strike') {
      const kiGain = fighter.lineage === 'terran' ? 21 : 18;
      const raw =
        (26 + fighter.stats.str * 1.05 + fighter.level * 4.2) *
        formMult *
        focusMult *
        primalMult *
        guardReductMult;
      const dmg = Math.max(18, Math.round(raw - boss.defense * 0.85));
      nextBossHp = Math.max(0, bossHp - dmg);
      nextPlayerKi = Math.min(MAX_KI, playerKi + kiGain);
      nextFocus = false;
      nextBossFortified = false;

      setPlayerState('attack');
      setBossState('hit');
      playImpactHit(muted);
      spawnPopup('boss', `-${dmg}`, primalMult > 1 ? '#fbbf24' : '#f8fafc');
      spawnPopup('player', `+${kiGain} KI`, '#38bdf8');
      pushLog(
        `T${turn}: Strike Combo hits ${boss.name} for ${dmg} DMG (+${kiGain} Ki)${
          primalMult > 1 ? ' [Limit Breaker]' : ''
        }.`
      );
    } else if (actionType === 'guard') {
      const kiGain = 16;
      nextPlayerKi = Math.min(MAX_KI, playerKi + kiGain);
      setPlayerState('guard');
      playGuardDeflect(muted);
      spawnPopup('player', `+${kiGain} KI`, '#38bdf8');
      pushLog(`T${turn}: Braced in Guard stance (-68% incoming DMG, +${kiGain} Ki).`);
      playerBeatDelay = 340;
    } else if (actionType === 'charge') {
      const kiGain = fighter.lineage === 'terran' ? 51 : 44;
      nextPlayerKi = Math.min(MAX_KI, playerKi + kiGain);
      nextFocus = true;
      setPlayerState('beam');
      playPowerUpFanfare(muted);
      spawnPopup('player', `+${kiGain} KI • FOCUS`, '#38bdf8');
      pushLog(`T${turn}: Ki Charge surges +${kiGain} Ki & primes +25% Focus Surge!`);
      playerBeatDelay = 450;
    } else if (actionType === 'transform') {
      nextFormIdx = maxFormIndex;
      const targetForm = unlockedForms[maxFormIndex];
      setActiveFormIdx(maxFormIndex);
      setPlayerState('beam');
      playPowerUpFanfare(muted);
      spawnPopup('player', `${targetForm.shortTag} ${targetForm.powerMult}×`, targetForm.auraColor);
      pushLog(
        `T${turn}: TRANSFORMED into ${targetForm.name}! Power output ×${targetForm.powerMult}.`
      );
      playerBeatDelay = 520;
    } else if (actionType === 'move' && move) {
      const critChance = fighter.lineage === 'frost' ? 0.28 : 0.22;
      const isCrit = Math.random() < critChance;
      const critMult = isCrit ? (fighter.lineage === 'frost' ? 1.5 : 1.25) : 1.0;

      const baseKiAtk =
        30 + fighter.stats.ki * 1.15 + fighter.stats.str * 0.35 + fighter.level * 5.2;
      const factor = 0.4 + move.powerMultiplier * 0.42;
      const raw = baseKiAtk * factor * formMult * focusMult * primalMult * critMult * guardReductMult;
      const dmg = Math.max(28, Math.round(raw - boss.defense * 0.65));

      nextBossHp = Math.max(0, bossHp - dmg);
      nextPlayerKi = Math.max(0, playerKi - move.kiCost);
      nextFocus = false;
      nextBossFortified = false;

      setPlayerState('beam');
      setBossState('hit');
      setBeamEffect({
        color: move.beamColor,
        coreColor: move.beamCoreColor,
        label: move.shortName,
        hitCount: move.hitCount,
        key: Date.now(),
      });
      playBeamBlast(muted);
      spawnPopup(
        'boss',
        `-${dmg}${isCrit ? ' CRIT!' : ''}`,
        isCrit ? '#fde047' : move.beamCoreColor
      );
      pushLog(
        `T${turn}: ${move.name}${move.hitCount > 1 ? ` (${move.hitCount}-Hit)` : ''} blasts for ${dmg} DMG${
          isCrit ? ' CRIT!' : ''
        }`
      );
      playerBeatDelay = 720;
    }

    setPlayerKi(nextPlayerKi);
    setFocusCharged(nextFocus);
    setBossHp(nextBossHp);
    setBossFortified(nextBossFortified);

    // Check Boss KO before counter-attack
    if (nextBossHp <= 0) {
      schedule(() => {
        setBeamEffect(null);
        pushLog(`VICTORY! ${boss.name} defeated in ${turn} turns (${nextBpSpent} BP spent).`);
        finishVictory(nextBpSpent, turn);
      }, playerBeatDelay);
      return;
    }

    // === 2. Boss Counter-Attack Phase ===
    schedule(() => {
      setBeamEffect(null);
      const intent = currentIntent;

      if (intent.type === 'fortify') {
        const gPct = intent.guardBonus ?? 0.3;
        setBossFortified(true);
        setBossGuardPct(gPct);
        setBossState('guard');
        setPlayerState(isGuarding ? 'guard' : 'idle');
        playGuardDeflect(muted);
        spawnPopup('boss', `SHIELD ${Math.round(gPct * 100)}%`, '#67e8f9');
        pushLog(`Boss uses ${intent.label}: next hit reduced by ${Math.round(gPct * 100)}%.`);
      } else {
        const isUlt = intent.type === 'ultimate';
        const isHeavy = intent.type === 'heavy';
        setBossState(isUlt ? 'ultimate' : 'attack');
        setBossFlare({
          label: intent.label,
          color: isUlt ? boss.accentColor : boss.themeColor,
          key: Date.now(),
        });

        const incoming = computeIncomingBossDmg(intent, isGuarding);
        nextPlayerHp = Math.max(0, nextPlayerHp - incoming);
        setPlayerHp(nextPlayerHp);

        if (isGuarding) {
          playGuardDeflect(muted);
          setPlayerState('guard');
          spawnPopup('player', `BLOCKED -${incoming}`, '#34d399');
          if (isHeavy || isUlt) {
            const reflect = computeReflectDamage(intent);
            nextBossHp = Math.max(0, nextBossHp - reflect);
            setBossHp(nextBossHp);
            spawnPopup('boss', `REFLECT -${reflect}`, '#fbbf24');
            pushLog(
              `Guard deflects ${intent.label}! Took ${incoming} DMG and reflected ${reflect} back.`
            );
          } else {
            pushLog(`Guard absorbs ${intent.label} (reduced to ${incoming} DMG).`);
          }
        } else {
          playImpactHit(muted);
          setPlayerState('hit');
          spawnPopup('player', `-${incoming}`, isUlt ? '#f87171' : '#fca5a5');
          pushLog(`${boss.name} strikes with ${intent.label} for ${incoming} DMG.`);
        }
      }

      // Reset poses & finalize turn after brief beat
      schedule(() => {
        setBossFlare(null);
        setPlayerState('idle');
        setBossState('idle');

        if (nextBossHp <= 0) {
          pushLog(`COUNTER KO! ${boss.name} defeated in ${turn} turns!`);
          finishVictory(nextBpSpent, turn);
          return;
        }

        if (nextPlayerHp <= 0) {
          pushLog(`DEFEAT! Overwhelmed by ${boss.name} on Turn ${turn}.`);
          finishDefeat(nextBpSpent, turn);
          return;
        }

        // Veridian Regeneration perk: heal 6% Max HP each turn after turn 1
        let regenHp = nextPlayerHp;
        if (fighter.lineage === 'veridian' && turn >= 2 && nextPlayerHp < fighter.stats.maxHp) {
          const heal = Math.max(1, Math.round(fighter.stats.maxHp * 0.06));
          regenHp = Math.min(fighter.stats.maxHp, nextPlayerHp + heal);
          setPlayerHp(regenHp);
          spawnPopup('player', `+${regenHp - nextPlayerHp} REGEN`, '#34d399');
          pushLog(`Veridian Regeneration restores +${regenHp - nextPlayerHp} HP.`);
        }

        // Out of BP to take any action -> Defeat
        if (nextBp < MIN_ACTION_BP) {
          pushLog(`BP DEPLETED (${nextBp} BP left). Return to the Gravity Chamber to train!`);
          finishDefeat(nextBpSpent, turn);
          return;
        }

        setTurn((t) => t + 1);
        setIntentIndex((idx) => (idx + 1) % boss.intents.length);
        setIsBusy(false);
      }, 420);
    }, playerBeatDelay);
  };

  const handleRetreatConfirm = () => {
    if (bpSpent === 0) {
      onExit();
      return;
    }
    setDuelResult({
      outcome: 'retreat',
      bpSpent,
      turnsTaken: Math.max(0, turn - 1),
      zeniEarned: 0,
      droppedCosmeticId: '',
      droppedMoveId: '',
      recoveryBeanAwarded: false,
    });
  };

  const handleFinalizeResult = () => {
    if (!duelResult || submittedRef.current) return;
    submittedRef.current = true;
    onBattleComplete(duelResult);
  };

  return (
    <div className="hg-col" style={{ gap: 14, position: 'relative' }}>
      {/* Top Duel HUD Bar */}
      <div
        className="hg-panel"
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div className="hg-row" style={{ gap: 10 }}>
          <span className="hg-badge hg-badge-amber">
            {isReplay ? 'REPLAY DUEL' : `STAGE 0${boss.order}`}
          </span>
          <span className="font-display" style={{ fontWeight: 700, fontSize: '1.05rem', textTransform: 'uppercase' }}>
            {fighter.name} <span className="hg-muted">VS</span> {boss.name}
          </span>
        </div>

        <div className="hg-row-wrap" style={{ gap: 8 }}>
          <span className="hg-stat-chip bp">
            <Zap size={13} /> {currentBp} BP
          </span>
          <span className="hg-badge hg-badge-muted">TURN {turn}</span>
          {!confirmRetreat ? (
            <button
              className="hg-btn hg-btn-ghost hg-btn-sm"
              disabled={isBusy || Boolean(duelResult)}
              onClick={() => (bpSpent === 0 ? onExit() : setConfirmRetreat(true))}
            >
              <ArrowLeft size={14} /> {bpSpent === 0 ? 'Exit' : 'Retreat'}
            </button>
          ) : (
            <div className="hg-row" style={{ gap: 6 }}>
              <button className="hg-btn hg-btn-danger hg-btn-sm" onClick={handleRetreatConfirm}>
                Confirm Retreat (-{bpSpent} BP)
              </button>
              <button className="hg-btn hg-btn-ghost hg-btn-sm" onClick={() => setConfirmRetreat(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Boss Telegraph Banner */}
      <div
        style={{
          padding: '10px 14px',
          borderRadius: 8,
          border: `2px solid ${
            currentIntent.type === 'ultimate'
              ? 'var(--accent-vermilion)'
              : currentIntent.type === 'heavy'
              ? 'var(--accent-amber)'
              : 'var(--border-steel)'
          }`,
          background:
            currentIntent.type === 'ultimate'
              ? 'linear-gradient(90deg, #3b1114 0%, #1d0c10 100%)'
              : currentIntent.type === 'fortify'
              ? 'linear-gradient(90deg, #0d2230 0%, #111824 100%)'
              : 'linear-gradient(90deg, #1b2230 0%, #121720 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          boxShadow: 'var(--shadow-ink)',
        }}
      >
        <div className="hg-row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className={`hg-badge ${intentMeta.cls}`}>
            {currentIntent.type === 'ultimate' && <AlertTriangle size={12} />}
            NEXT INTENT: {intentMeta.label}
          </span>
          <strong className="font-display" style={{ textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            {currentIntent.label}
          </strong>
          <span className="hg-secondary hg-text-sm">{currentIntent.telegraphText}</span>
        </div>
        {currentIntent.type === 'ultimate' || currentIntent.type === 'heavy' ? (
          <span className="hg-badge hg-badge-emerald">
            <Shield size={11} /> GUARD REFLECTS
          </span>
        ) : currentIntent.type === 'fortify' ? (
          <span className="hg-badge hg-badge-cyan">GOOD TURN TO CHARGE</span>
        ) : null}
      </div>

      {/* Main Arena Stage */}
      <div
        className="hg-panel"
        style={{
          padding: '16px 14px 12px',
          overflow: 'hidden',
          background: `radial-gradient(ellipse 55% 65% at 22% 56%, ${activeForm.auraColor}22, transparent 70%), radial-gradient(ellipse 55% 65% at 78% 56%, ${boss.themeColor}28, transparent 70%), linear-gradient(180deg, #101722 0%, #0b1017 75%, #161d28 100%)`,
          minHeight: 330,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        {/* Top Vitality Bars */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 14,
            zIndex: 3,
          }}
        >
          {/* Player Vital Bar */}
          <div className="hg-col" style={{ gap: 5 }}>
            <div className="hg-between" style={{ gap: 6, flexWrap: 'wrap' }}>
              <span className="font-display" style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                {fighter.name}{' '}
                <span className="hg-badge hg-badge-amber" style={{ marginLeft: 4 }}>
                  {activeForm.shortTag}
                </span>
              </span>
              <span className="scouter-num hg-text-xs">
                {playerHp}/{fighter.stats.maxHp} HP
              </span>
            </div>
            <div className="hg-bar-track" style={{ height: 14 }}>
              <div
                className="hg-bar-fill hp"
                style={{
                  width: `${playerHpPct}%`,
                  background:
                    playerHpPct < 35
                      ? 'linear-gradient(90deg, #b91c1c, #f59e0b)'
                      : undefined,
                }}
              />
            </div>
            <div className="hg-between" style={{ gap: 6 }}>
              <div className="hg-bar-track" style={{ height: 9, flex: 1 }}>
                <div className="hg-bar-fill ki" style={{ width: `${playerKiPct}%` }} />
              </div>
              <span className="scouter-num hg-text-xs" style={{ color: 'var(--accent-sky)', minWidth: 58, textAlign: 'right' }}>
                {playerKi}/{MAX_KI} KI
              </span>
            </div>
            <div className="hg-row-wrap" style={{ gap: 5 }}>
              {focusCharged && (
                <span className="hg-badge hg-badge-cyan">
                  <Sparkles size={10} /> FOCUS +25%
                </span>
              )}
              {primalActive && (
                <span className="hg-badge hg-badge-amber">
                  <Flame size={10} /> LIMIT BREAKER +22%
                </span>
              )}
              <span className="hg-badge hg-badge-muted">{lineageDef.perkName}</span>
            </div>
          </div>

          {/* Boss Vital Bar */}
          <div className="hg-col" style={{ gap: 5 }}>
            <div className="hg-between" style={{ gap: 6, flexWrap: 'wrap' }}>
              <span className="scouter-num hg-text-xs">
                {bossHp}/{boss.maxHp} HP
              </span>
              <span className="font-display" style={{ fontWeight: 700, fontSize: '0.9rem', textAlign: 'right' }}>
                {boss.name}
              </span>
            </div>
            <div className="hg-bar-track" style={{ height: 14 }}>
              <div className="hg-bar-fill boss-hp" style={{ width: `${bossHpPct}%`, marginLeft: 'auto' }} />
            </div>
            <div className="hg-row-wrap" style={{ justifyContent: 'flex-end', gap: 5 }}>
              {bossFortified && (
                <span className="hg-badge hg-badge-cyan">
                  <Shield size={10} /> SHIELDED (-{Math.round(bossGuardPct * 100)}%)
                </span>
              )}
              <span className="hg-badge hg-badge-muted">
                PL {boss.powerLevelDisplay.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Fighters Face-Off */}
        <div
          style={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            alignItems: 'end',
            minHeight: 228,
            paddingTop: 12,
          }}
        >
          {/* Player Side */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-end',
              position: 'relative',
              zIndex: 2,
            }}
          >
            <FighterAvatarSVG
              lineage={fighter.lineage}
              appearance={fighter.appearance}
              level={fighter.level}
              activeFormIndex={activeFormIdx}
              size={188}
              charging={playerState === 'beam' || focusCharged}
              actionState={playerState}
            />
            <div
              style={{
                position: 'absolute',
                top: 4,
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                pointerEvents: 'none',
                zIndex: 10,
              }}
            >
              {popups
                .filter((p) => p.side === 'player')
                .map((p) => (
                  <div
                    key={p.id}
                    className="font-display anim-slam-in"
                    style={{
                      fontSize: '1.1rem',
                      fontWeight: 800,
                      color: p.color,
                      textShadow: '0 2px 0 #040609, 0 0 8px #040609',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.text}
                  </div>
                ))}
            </div>
          </div>

          {/* Boss Side */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-end',
              position: 'relative',
              zIndex: 2,
            }}
          >
            <BossAvatarSVG
              bossId={boss.id}
              size={194}
              actionState={bossState}
            />
            <div
              style={{
                position: 'absolute',
                top: 4,
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                pointerEvents: 'none',
                zIndex: 10,
              }}
            >
              {popups
                .filter((p) => p.side === 'boss')
                .map((p) => (
                  <div
                    key={p.id}
                    className="font-display anim-slam-in"
                    style={{
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      color: p.color,
                      textShadow: '0 2px 0 #040609, 0 0 10px #040609',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.text}
                  </div>
                ))}
            </div>
          </div>

          {/* Player Cel-Shaded Ki Beam Overlay */}
          {beamEffect && (
            <div
              key={beamEffect.key}
              className="anim-beam"
              style={{
                position: 'absolute',
                left: '24%',
                right: '16%',
                top: '42%',
                height: beamEffect.hitCount > 1 ? 42 : 52,
                transform: 'translateY(-50%)',
                zIndex: 6,
                pointerEvents: 'none',
                borderRadius: '99px 18px 18px 99px',
                background: `linear-gradient(180deg, ${beamEffect.color} 0%, ${beamEffect.coreColor} 38%, #ffffff 50%, ${beamEffect.coreColor} 62%, ${beamEffect.color} 100%)`,
                boxShadow: `0 0 28px ${beamEffect.color}, 0 0 10px #ffffff`,
                border: '2px solid #040609',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span
                className="font-display"
                style={{
                  color: '#040609',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                {beamEffect.label}
                {beamEffect.hitCount > 1 ? ` ×${beamEffect.hitCount}` : ''}
              </span>
            </div>
          )}

          {/* Boss Attack Callout Flash */}
          {bossFlare && (
            <div
              key={bossFlare.key}
              className="anim-slam-in"
              style={{
                position: 'absolute',
                top: '20%',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 7,
                padding: '6px 16px',
                background: '#0b0f16',
                border: `2px solid ${bossFlare.color}`,
                borderRadius: 6,
                boxShadow: 'var(--shadow-ink)',
                pointerEvents: 'none',
              }}
            >
              <span
                className="font-display"
                style={{
                  color: bossFlare.color,
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  fontSize: '0.88rem',
                }}
              >
                {bossFlare.label}!
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tactical Action Deck + Combat Log */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 14,
          alignItems: 'start',
        }}
      >
        {/* Player Action Deck */}
        <section className="hg-panel" style={{ padding: 14 }}>
          <div className="hg-between" style={{ marginBottom: 10 }}>
            <span className="hg-section-kicker">TACTICAL ACTION DECK</span>
            <span className="font-mono hg-text-xs hg-muted">SPENT: {bpSpent} BP</span>
          </div>

          {/* Core Combat Commands */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
              gap: 8,
              marginBottom: 10,
            }}
          >
            <button
              className="hg-btn hg-btn-primary"
              style={{ flexDirection: 'column', gap: 2, padding: '10px 8px', whiteSpace: 'normal', textAlign: 'center' }}
              disabled={isBusy || Boolean(duelResult) || currentBp < STRIKE_BP}
              onClick={() => runTurn('strike')}
            >
              <span className="hg-row" style={{ gap: 5 }}>
                <Swords size={14} /> Strike
              </span>
              <span className="font-mono" style={{ fontSize: '0.67rem', opacity: 0.9 }}>
                {STRIKE_BP} BP • +{fighter.lineage === 'terran' ? 21 : 18} KI
              </span>
            </button>

            <button
              className="hg-btn hg-btn-emerald"
              style={{ flexDirection: 'column', gap: 2, padding: '10px 8px', whiteSpace: 'normal', textAlign: 'center' }}
              disabled={isBusy || Boolean(duelResult) || currentBp < GUARD_BP}
              onClick={() => runTurn('guard')}
            >
              <span className="hg-row" style={{ gap: 5 }}>
                <Shield size={14} /> Guard
              </span>
              <span className="font-mono" style={{ fontSize: '0.67rem', opacity: 0.9 }}>
                {GUARD_BP} BP • -68% / +16 KI
              </span>
            </button>

            <button
              className="hg-btn hg-btn-cyan"
              style={{ flexDirection: 'column', gap: 2, padding: '10px 8px', whiteSpace: 'normal', textAlign: 'center' }}
              disabled={isBusy || Boolean(duelResult) || currentBp < CHARGE_BP}
              onClick={() => runTurn('charge')}
            >
              <span className="hg-row" style={{ gap: 5 }}>
                <Zap size={14} /> Ki Charge
              </span>
              <span className="font-mono" style={{ fontSize: '0.67rem', opacity: 0.9 }}>
                {CHARGE_BP} BP • +{fighter.lineage === 'terran' ? 51 : 44} KI
              </span>
            </button>

            <button
              className="hg-btn hg-btn-ghost"
              style={{
                flexDirection: 'column',
                gap: 2,
                padding: '10px 8px',
                whiteSpace: 'normal',
                textAlign: 'center',
                borderColor: canTransform ? 'var(--accent-gold)' : undefined,
              }}
              disabled={isBusy || Boolean(duelResult) || !canTransform || currentBp < TRANSFORM_BP}
              onClick={() => runTurn('transform')}
            >
              <span className="hg-row" style={{ gap: 5 }}>
                <Flame size={14} /> Transform
              </span>
              <span className="font-mono" style={{ fontSize: '0.66rem', opacity: 0.85 }}>
                {maxFormIndex === 0
                  ? 'Lv 50+ Form'
                  : activeFormIdx >= maxFormIndex
                  ? 'MAX FORM'
                  : `${TRANSFORM_BP} BP • ${unlockedForms[maxFormIndex].shortTag}`}
              </span>
            </button>
          </div>

          {/* Equipped Signature Techniques */}
          <div className="hg-text-xs font-mono hg-muted" style={{ marginBottom: 6, letterSpacing: '0.08em' }}>
            SIGNATURE TECHNIQUES
          </div>
          <div className="hg-col" style={{ gap: 7 }}>
            {equippedMoves.length === 0 ? (
              <div className="hg-text-xs hg-muted">No signature moves equipped.</div>
            ) : (
              equippedMoves.map((move) => {
                const effBp = getEffectiveMoveBpCost(move);
                const disabled =
                  isBusy ||
                  Boolean(duelResult) ||
                  currentBp < effBp ||
                  playerKi < move.kiCost;
                return (
                  <button
                    key={move.id}
                    className="hg-btn hg-btn-ghost"
                    disabled={disabled}
                    onClick={() => runTurn('move', move)}
                    style={{
                      width: '100%',
                      justifyContent: 'space-between',
                      borderLeft: `4px solid ${move.beamColor}`,
                      padding: '9px 12px',
                    }}
                  >
                    <span className="hg-row" style={{ gap: 7 }}>
                      <Sparkles size={14} color={move.beamColor} />
                      <span>
                        {move.name}
                        {move.hitCount > 1 && (
                          <span className="hg-muted" style={{ fontSize: '0.7rem', marginLeft: 5 }}>
                            ({move.hitCount}×)
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                      {effBp} BP • {move.kiCost} KI
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Scrolling Combat Log */}
        <section className="hg-panel" style={{ padding: 14 }}>
          <div className="hg-between" style={{ marginBottom: 10 }}>
            <span className="hg-section-kicker">COMBAT FEED</span>
            <span className="font-mono hg-text-xs hg-muted">LAST 5 BEATS</span>
          </div>
          <div className="hg-col" style={{ gap: 6 }}>
            {combatLog.slice(-5).map((line, idx, arr) => {
              const isLatest = idx === arr.length - 1;
              return (
                <div
                  key={`${turn}-${idx}-${line.slice(0, 14)}`}
                  style={{
                    padding: '7px 10px',
                    background: isLatest ? 'rgba(245, 158, 11, 0.1)' : 'var(--bg-input)',
                    border: `1px solid ${isLatest ? 'rgba(245, 158, 11, 0.45)' : 'var(--border-steel)'}`,
                    borderRadius: 6,
                    fontSize: '0.82rem',
                    color: isLatest ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {line}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Outcome Overlay */}
      {duelResult && (
        <div className="hg-modal-backdrop">
          <div className="hg-modal anim-slam-in" style={{ maxWidth: 460, textAlign: 'center' }}>
            <div className="hg-col" style={{ gap: 14, alignItems: 'center' }}>
              <span
                className={`hg-badge ${
                  duelResult.outcome === 'victory'
                    ? 'hg-badge-emerald'
                    : duelResult.outcome === 'defeat'
                    ? 'hg-badge-red'
                    : 'hg-badge-muted'
                }`}
              >
                {duelResult.outcome === 'victory'
                  ? isReplay
                    ? 'REPLAY VICTORY'
                    : 'FIRST-CLEAR VICTORY'
                  : duelResult.outcome === 'defeat'
                  ? 'DEFEAT'
                  : 'TACTICAL RETREAT'}
              </span>

              <h2
                className="font-display"
                style={{
                  fontSize: '2rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  color:
                    duelResult.outcome === 'victory'
                      ? 'var(--accent-gold)'
                      : duelResult.outcome === 'defeat'
                      ? '#fca5a5'
                      : 'var(--text-primary)',
                }}
              >
                {duelResult.outcome === 'victory'
                  ? `${boss.name} Fallen`
                  : duelResult.outcome === 'defeat'
                  ? 'Out of Battle Power'
                  : 'Withdrew From Arena'}
              </h2>

              <div className="stat-grid-4" style={{ width: '100%', gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="stat-tile">
                  <div className="stat-tile-label">TURNS</div>
                  <div className="stat-tile-val">{duelResult.turnsTaken}</div>
                </div>
                <div className="stat-tile">
                  <div className="stat-tile-label">BP SPENT</div>
                  <div className="stat-tile-val" style={{ color: 'var(--accent-sky)' }}>
                    -{duelResult.bpSpent}
                  </div>
                </div>
                <div className="stat-tile">
                  <div className="stat-tile-label">ZENI</div>
                  <div className="stat-tile-val" style={{ color: 'var(--accent-gold)' }}>
                    +{duelResult.zeniEarned}
                  </div>
                </div>
              </div>

              {duelResult.outcome === 'victory' && !isReplay && (
                <div
                  className="hg-col"
                  style={{
                    width: '100%',
                    gap: 8,
                    padding: 12,
                    borderRadius: 8,
                    background: 'var(--bg-input)',
                    border: '2px solid var(--accent-emerald)',
                    textAlign: 'left',
                  }}
                >
                  <span className="hg-section-kicker" style={{ color: 'var(--accent-emerald-bright)' }}>
                    EXCLUSIVE FIRST-CLEAR TROPHIES
                  </span>
                  <div className="hg-row" style={{ gap: 8 }}>
                    <Trophy size={16} color="var(--accent-gold)" />
                    <span className="hg-text-sm">
                      Cosmetic Unlocked: <strong>{boss.droppedCosmeticName}</strong>
                    </span>
                  </div>
                  <div className="hg-row" style={{ gap: 8 }}>
                    <Sparkles size={16} color="var(--accent-sky)" />
                    <span className="hg-text-sm">
                      Technique Unlocked: <strong>{boss.droppedMoveName}</strong>
                    </span>
                  </div>
                  <div className="hg-row" style={{ gap: 8 }}>
                    <Coins size={16} color="var(--accent-emerald-bright)" />
                    <span className="hg-text-sm">
                      Bonus Item: <strong>+1 Recovery Bean</strong>
                    </span>
                  </div>
                </div>
              )}

              {duelResult.outcome === 'defeat' && (
                <p className="hg-secondary hg-text-sm" style={{ margin: 0 }}>
                  Your spent Battle Points ({duelResult.bpSpent} BP) are deducted. Return to the Gravity Chamber to log workouts, grow stronger, and bank more BP for a rematch.
                </p>
              )}

              <button
                className={
                  duelResult.outcome === 'victory'
                    ? 'hg-btn hg-btn-primary'
                    : 'hg-btn hg-btn-ghost'
                }
                style={{ width: '100%', padding: '12px 16px' }}
                onClick={handleFinalizeResult}
              >
                {duelResult.outcome === 'victory'
                  ? 'Claim Rewards & Return to Saga Map'
                  : 'Return to Saga Map'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BossDuelStage;
