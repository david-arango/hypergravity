import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Coins,
  Flame,
  ShieldCheck,
  Sparkles,
  Sprout,
  Swords,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { FighterProfile, WorkoutRewardCalculation } from '../../types/game';
import { FighterAvatarSVG } from '../avatar/FighterAvatarSVG';
import { playPowerUpFanfare } from '../../utils/audioSynth';
import { formatDistance, formatWeight } from '../../utils/progressionMath';

interface WorkoutPowerUpModalProps {
  fighter: FighterProfile;
  reward: WorkoutRewardCalculation;
  onClose: () => void;
}

export const WorkoutPowerUpModal: React.FC<WorkoutPowerUpModalProps> = ({
  fighter,
  reward,
  onClose,
}) => {
  const [displayedPower, setDisplayedPower] = useState(reward.powerLevelBefore);
  const fanfarePlayedRef = useRef(false);

  const leveledUp = reward.levelAfter > reward.levelBefore;
  const physiqueEvolved = reward.physiqueTierAfter.tier > reward.physiqueTierBefore.tier;
  const unlockedForms = reward.newlyUnlockedForms || [];
  const hasNewForm = unlockedForms.length > 0;
  const powerDelta = reward.powerLevelAfter - reward.powerLevelBefore;

  // Show the newest unlocked form during the celebration preview if earned
  const previewFormIndex = useMemo(() => {
    if (unlockedForms.length > 0) {
      return unlockedForms[unlockedForms.length - 1].index;
    }
    return fighter.activeFormIndex;
  }, [unlockedForms, fighter.activeFormIndex]);

  useEffect(() => {
    if (!fanfarePlayedRef.current) {
      fanfarePlayedRef.current = true;
      playPowerUpFanfare(fighter.soundMuted);
    }
  }, [fighter.soundMuted]);

  useEffect(() => {
    const startVal = reward.powerLevelBefore;
    const endVal = reward.powerLevelAfter;
    if (startVal === endVal) {
      setDisplayedPower(endVal);
      return;
    }
    const durationMs = 1100;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayedPower(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reward.powerLevelBefore, reward.powerLevelAfter]);

  const formatPrText = (pr: WorkoutRewardCalculation['prHighlights'][number]): string => {
    if (pr.metric === '1RM') {
      const prev = formatWeight(pr.previousValue, fighter.unitWeight);
      const next = formatWeight(pr.newValue, fighter.unitWeight);
      return `Est. 1RM ${prev} → ${next} ${fighter.unitWeight}`;
    }
    if (pr.metric === 'DISTANCE') {
      const prev = formatDistance(pr.previousValue, fighter.unitDistance);
      const next = formatDistance(pr.newValue, fighter.unitDistance);
      return `Distance ${prev} → ${next} ${fighter.unitDistance}`;
    }
    if (pr.metric === 'TIME') {
      return `Hold/Time ${pr.previousValue}s → ${pr.newValue}s`;
    }
    return `Reps ${pr.previousValue} → ${pr.newValue}`;
  };

  return (
    <div
      className="hg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Workout Power-Up Summary"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="hg-modal anim-slam-in"
        style={{
          maxWidth: 720,
          borderColor: hasNewForm || leveledUp ? 'var(--accent-gold)' : 'var(--accent-emerald)',
          boxShadow:
            '0 18px 46px rgba(0, 0, 0, 0.72), 0 0 28px rgba(245, 158, 11, 0.22)',
        }}
      >
        <div className="hg-between" style={{ marginBottom: 12 }}>
          <div>
            <span className="hg-section-kicker">
              {reward.isValidSession ? 'Chamber Output Verified' : 'Light Training Logged'}
            </span>
            <h2
              className="font-display"
              style={{
                fontSize: '1.55rem',
                fontWeight: 800,
                fontStyle: 'italic',
                textTransform: 'uppercase',
                color: reward.isValidSession ? 'var(--accent-gold)' : 'var(--text-primary)',
                marginTop: 2,
              }}
            >
              {hasNewForm
                ? 'Ascension Achieved!'
                : leveledUp
                ? 'Power Level Surged!'
                : reward.isValidSession
                ? 'Workout Complete!'
                : 'Session Recorded'}
            </h2>
          </div>
          <button
            type="button"
            className="hg-btn-icon"
            onClick={onClose}
            aria-label="Close power-up summary"
          >
            <X size={18} />
          </button>
        </div>

        {/* Hero Avatar + Power Level Scouter Readout */}
        <div
          style={{
            background:
              'radial-gradient(ellipse 65% 70% at 50% 55%, rgba(245, 158, 11, 0.22), transparent 72%), linear-gradient(180deg, #0d141f 0%, #090e16 100%)',
            border: '2px solid var(--ink-hard)',
            borderRadius: 12,
            padding: '16px 14px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <FighterAvatarSVG
            lineage={fighter.lineage}
            appearance={fighter.appearance}
            level={reward.levelAfter}
            activeFormIndex={previewFormIndex}
            isRusty={false}
            size={172}
            charging={reward.isValidSession}
            actionState="idle"
          />

          <div
            className="power-readout-box"
            style={{
              maxWidth: 420,
              marginBottom: 0,
              alignItems: 'center',
              borderLeftColor: powerDelta > 0 ? 'var(--accent-gold)' : 'var(--accent-emerald-bright)',
            }}
          >
            <div>
              <div className="font-mono hg-text-xs hg-muted">SCOUTER POWER LEVEL</div>
              <div
                className="power-readout-value"
                style={{ color: powerDelta > 0 ? 'var(--accent-gold)' : 'var(--accent-emerald-bright)' }}
              >
                {displayedPower.toLocaleString()}
              </div>
            </div>
            {powerDelta > 0 && (
              <span className="hg-badge hg-badge-emerald" style={{ fontSize: '0.78rem', padding: '5px 9px' }}>
                <TrendingUp size={13} /> +{powerDelta.toLocaleString()}
              </span>
            )}
          </div>

          <div className="hg-row-wrap" style={{ justifyContent: 'center', gap: 6 }}>
            <span className="hg-badge hg-badge-muted">
              {reward.workingSetsCount} Working Sets
            </span>
            {reward.cardioMinutes > 0 && (
              <span className="hg-badge hg-badge-cyan">
                {reward.cardioMinutes}m Cardio
              </span>
            )}
            {reward.totalVolumeLbs > 0 && (
              <span className="hg-badge hg-badge-amber">
                {Number(formatWeight(reward.totalVolumeLbs, fighter.unitWeight)).toLocaleString()}{' '}
                {fighter.unitWeight} Volume
              </span>
            )}
          </div>
        </div>

        {/* Milestone Banners */}
        <div className="hg-col" style={{ gap: 8, marginBottom: 14 }}>
          {leveledUp && (
            <div
              className="hg-between anim-slam-in"
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                border: '2px solid var(--accent-gold)',
                background: '#2b1e06',
                color: '#fde68a',
                flexWrap: 'wrap',
                gap: 6,
              }}
            >
              <span className="font-display" style={{ fontSize: '1.05rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Zap size={18} /> LEVEL UP!
              </span>
              <span className="font-mono" style={{ fontWeight: 800 }}>
                Lv {reward.levelBefore} → Lv {reward.levelAfter}
              </span>
            </div>
          )}

          {physiqueEvolved && (
            <div
              className="hg-between anim-slam-in"
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                border: '2px solid var(--accent-emerald)',
                background: '#0c291e',
                color: '#a7f3d0',
                flexWrap: 'wrap',
                gap: 6,
              }}
            >
              <span className="font-display" style={{ fontSize: '1.02rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={18} /> PHYSIQUE EVOLVED!
              </span>
              <span className="font-mono" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                {reward.physiqueTierBefore.label} → {reward.physiqueTierAfter.label}
              </span>
            </div>
          )}

          {hasNewForm && (
            <div
              className="anim-slam-in"
              style={{
                padding: '12px 14px',
                borderRadius: 8,
                border: '2px solid var(--accent-sky)',
                background: '#0c2233',
                color: '#e0f2fe',
              }}
            >
              <div className="font-display" style={{ fontSize: '1.02rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Sparkles size={18} style={{ color: 'var(--accent-sky)' }} />
                NEW TRANSFORMATION UNLOCKED!
              </div>
              <div className="hg-row-wrap" style={{ gap: 6 }}>
                {unlockedForms.map((form) => (
                  <span key={form.index} className="hg-badge hg-badge-cyan">
                    {form.name} ({form.shortTag} · {form.powerMult}× PL)
                  </span>
                ))}
              </div>
            </div>
          )}

          {reward.recoveryBeanAwarded && (
            <div
              className="hg-between anim-slam-in"
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                border: '2px solid var(--accent-emerald-bright)',
                background: '#0e2c21',
                color: '#a7f3d0',
              }}
            >
              <span className="font-display" style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sprout size={17} /> Recovery Bean Earned!
              </span>
              <span className="font-mono hg-text-xs">3-Week Streak Milestone (+1 Bean)</span>
            </div>
          )}

          {!reward.isValidSession && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid var(--border-steel)',
                background: 'var(--bg-input)',
                color: 'var(--text-secondary)',
                fontSize: '0.84rem',
              }}
            >
              Under the <strong>3 working sets</strong> or <strong>15 min cardio</strong> threshold — reduced XP/Zeni awarded and Rust timer was not reset.
            </div>
          )}
        </div>

        {/* PR Limit Breaker Highlights */}
        {reward.prHighlights.length > 0 && (
          <div
            style={{
              background: '#221a08',
              border: '2px solid var(--accent-amber)',
              borderRadius: 10,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <div
              className="font-display"
              style={{
                fontSize: '0.96rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                color: 'var(--accent-gold)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                marginBottom: 8,
              }}
            >
              <Award size={17} /> LIMIT BREAKER! ({reward.prHighlights.length} PR
              {reward.prHighlights.length === 1 ? '' : 's'})
            </div>
            <div className="hg-col" style={{ gap: 6 }}>
              {reward.prHighlights.map((pr, idx) => (
                <div
                  key={`${pr.exerciseId}-${idx}`}
                  className="hg-between"
                  style={{
                    background: 'rgba(10, 14, 20, 0.7)',
                    borderRadius: 6,
                    padding: '6px 10px',
                    flexWrap: 'wrap',
                    gap: 6,
                  }}
                >
                  <strong style={{ fontSize: '0.88rem' }}>{pr.exerciseName}</strong>
                  <span className="font-mono hg-text-xs" style={{ color: 'var(--accent-gold)' }}>
                    {formatPrText(pr)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reward Breakdown Grid */}
        <div className="hg-grid-3" style={{ marginBottom: 12 }}>
          <div
            style={{
              background: 'var(--bg-input)',
              border: '2px solid var(--ink-hard)',
              borderRadius: 8,
              padding: 12,
            }}
          >
            <div className="font-mono hg-text-xs hg-muted" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Flame size={13} style={{ color: 'var(--accent-orange)' }} /> XP EARNED
            </div>
            <div className="font-mono" style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--accent-emerald-bright)', marginTop: 2 }}>
              +{reward.xpEarned.toLocaleString()}
            </div>
            <div className="font-mono hg-text-xs hg-muted" style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span>Base: +{reward.baseXp}</span>
              <span>PR Bonus: +{reward.prBonusXp}</span>
              <span>Streak: {reward.streakMultiplier.toFixed(2).replace(/\.00$/, '')}×</span>
              {reward.zenkaiMultiplier > 1 && (
                <span style={{ color: 'var(--accent-gold)' }}>
                  Zenkai: {reward.zenkaiMultiplier}× Comeback!
                </span>
              )}
            </div>
          </div>

          <div
            style={{
              background: 'var(--bg-input)',
              border: '2px solid var(--ink-hard)',
              borderRadius: 8,
              padding: 12,
            }}
          >
            <div className="font-mono hg-text-xs hg-muted" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Swords size={13} style={{ color: 'var(--accent-sky)' }} /> BATTLE POINTS
            </div>
            <div className="font-mono" style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--accent-sky)', marginTop: 2 }}>
              +{reward.bpEarned} BP
            </div>
            <div className="hg-text-xs hg-muted" style={{ marginTop: 6 }}>
              {reward.bpCappedToday
                ? 'Daily BP cap reached (2/2 workouts today). XP & Zeni still counted!'
                : 'Banked for Saga Boss duels.'}
            </div>
          </div>

          <div
            style={{
              background: 'var(--bg-input)',
              border: '2px solid var(--ink-hard)',
              borderRadius: 8,
              padding: 12,
            }}
          >
            <div className="font-mono hg-text-xs hg-muted" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Coins size={13} style={{ color: 'var(--accent-gold)' }} /> ZENI EARNED
            </div>
            <div className="font-mono" style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--accent-gold)', marginTop: 2 }}>
              +{reward.zeniEarned}
            </div>
            <div className="hg-text-xs hg-muted" style={{ marginTop: 6 }}>
              Spend at Capsule Shop on gear, auras, and signature beams.
            </div>
          </div>
        </div>

        {/* Stat Gains */}
        <div style={{ marginBottom: 16 }}>
          <div className="font-mono hg-text-xs hg-muted" style={{ marginBottom: 6 }}>
            ATTRIBUTE GAINS
          </div>
          <div className="stat-grid-4">
            <div className="stat-tile">
              <div className="stat-tile-label">STR</div>
              <div className="stat-tile-val" style={{ color: 'var(--accent-gold)' }}>
                +{reward.statGains.str}
              </div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile-label">SPD</div>
              <div className="stat-tile-val" style={{ color: 'var(--accent-sky)' }}>
                +{reward.statGains.spd}
              </div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile-label">KI</div>
              <div className="stat-tile-val" style={{ color: 'var(--accent-emerald-bright)' }}>
                +{reward.statGains.ki}
              </div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile-label">MAX HP</div>
              <div className="stat-tile-val" style={{ color: '#fca5a5' }}>
                +{reward.statGains.maxHp}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="hg-btn hg-btn-primary"
          style={{ width: '100%', padding: '12px 18px', fontSize: '0.98rem' }}
          onClick={onClose}
        >
          Claim Rewards & Continue
        </button>
      </div>
    </div>
  );
};
