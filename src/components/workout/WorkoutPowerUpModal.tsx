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
import { getTechniqueById } from '../../data/techniquesCatalog';

interface WorkoutPowerUpModalProps {
  fighter: FighterProfile;
  reward: WorkoutRewardCalculation;
  onClose: () => void;
  onOpenRadar?: () => void;
}

export const WorkoutPowerUpModal: React.FC<WorkoutPowerUpModalProps> = ({
  fighter,
  reward,
  onClose,
  onOpenRadar,
}) => {
  const [displayedPower, setDisplayedPower] = useState(reward.powerLevelBefore);
  const fanfarePlayedRef = useRef(false);

  const leveledUp = reward.levelAfter > reward.levelBefore;
  const physiqueEvolved = reward.physiqueTierAfter.tier > reward.physiqueTierBefore.tier;
  const unlockedForms = reward.newlyUnlockedForms || [];
  const hasNewForm = unlockedForms.length > 0;
  const powerDelta = reward.powerLevelAfter - reward.powerLevelBefore;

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
    const durationMs = 1000;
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
      return `e1RM ${prev} → ${next} ${fighter.unitWeight}`;
    }
    if (pr.metric === 'DISTANCE') {
      const prev = formatDistance(pr.previousValue, fighter.unitDistance);
      const next = formatDistance(pr.newValue, fighter.unitDistance);
      return `Distance ${prev} → ${next} ${fighter.unitDistance}`;
    }
    if (pr.metric === 'TIME') {
      return `Hold ${pr.previousValue}s → ${pr.newValue}s`;
    }
    return `Reps ${pr.previousValue} → ${pr.newValue}`;
  };

  return (
    <div
      className="hg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Workout Summary"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="hg-modal anim-slam-in"
        style={{
          maxWidth: 700,
          borderColor: hasNewForm || leveledUp ? 'var(--accent-gold)' : 'var(--accent-emerald)',
        }}
      >
        <div className="hg-between" style={{ marginBottom: 12 }}>
          <div>
            <span className="hg-section-kicker">
              {reward.isValidSession ? 'Valid Session Verified' : 'Light Session Logged'}
            </span>
            <h2
              className="font-display"
              style={{
                fontSize: '1.45rem',
                fontWeight: 800,
                fontStyle: 'italic',
                textTransform: 'uppercase',
                color: reward.isValidSession ? 'var(--accent-gold)' : 'var(--text-primary)',
                marginTop: 2,
              }}
            >
              {hasNewForm
                ? 'Ascension Unlocked'
                : leveledUp
                ? 'Power Level Surged'
                : reward.isValidSession
                ? 'Workout Complete'
                : 'Session Recorded'}
            </h2>
          </div>
          <button
            type="button"
            className="hg-btn-icon"
            onClick={onClose}
            aria-label="Close workout summary"
          >
            <X size={18} />
          </button>
        </div>

        {/* Hero Avatar + Power Level Readout */}
        <div
          style={{
            background:
              'radial-gradient(ellipse 65% 70% at 50% 55%, rgba(245, 158, 11, 0.2), transparent 72%), linear-gradient(180deg, #0d141f 0%, #090e16 100%)',
            border: '2px solid var(--ink-hard)',
            borderRadius: 12,
            padding: '14px 12px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            marginBottom: 12,
          }}
        >
          <FighterAvatarSVG
            lineage={fighter.lineage}
            appearance={fighter.appearance}
            level={reward.levelAfter}
            activeFormIndex={previewFormIndex}
            activeEquipmentId={fighter.activeEquipmentId}
            isRusty={false}
            size={158}
            charging={reward.isValidSession}
            actionState="idle"
          />

          <div
            className="power-readout-box"
            style={{
              maxWidth: 400,
              marginBottom: 0,
              borderLeftColor: powerDelta > 0 ? 'var(--accent-gold)' : 'var(--accent-emerald-bright)',
            }}
          >
            <div>
              <div className="font-mono hg-text-xs hg-muted">POWER LEVEL</div>
              <div
                className="power-readout-value"
                style={{ color: powerDelta > 0 ? 'var(--accent-gold)' : 'var(--accent-emerald-bright)' }}
              >
                {displayedPower.toLocaleString()}
              </div>
            </div>
            {powerDelta > 0 && (
              <span className="hg-badge hg-badge-emerald" style={{ fontSize: '0.76rem', padding: '5px 9px' }}>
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
        <div className="hg-col" style={{ gap: 8, marginBottom: 12 }}>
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
              <span className="font-display" style={{ fontSize: '1.02rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Zap size={17} /> Level Up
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
              <span className="font-display" style={{ fontSize: '1rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={17} /> Physique Evolved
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
                padding: '11px 14px',
                borderRadius: 8,
                border: '2px solid var(--accent-sky)',
                background: '#0c2233',
                color: '#e0f2fe',
              }}
            >
              <div className="font-display" style={{ fontSize: '1rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Sparkles size={17} style={{ color: 'var(--accent-sky)' }} />
                New Transformation Unlocked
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

          {reward.prPromoted && (
            <div
              className="hg-between anim-slam-in"
              style={{
                padding: '9px 13px',
                borderRadius: 8,
                border: '2px solid var(--accent-gold)',
                background: 'rgba(245, 158, 11, 0.14)',
                color: '#fde68a',
                gap: 6,
                flexWrap: 'wrap',
              }}
            >
              <span className="font-display" style={{ fontSize: '0.94rem', fontWeight: 800, textTransform: 'uppercase' }}>
                PR Auto-Promotion
              </span>
              <span className="font-mono hg-text-xs">
                Sub-gate session promoted by {reward.prHighlights.length} PR{reward.prHighlights.length === 1 ? '' : 's'} — full rewards unlocked!
              </span>
            </div>
          )}

          {(reward.newlyUnlockedTechIds || []).length > 0 && (
            <div
              className="anim-slam-in"
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                border: '2px solid var(--accent-sky)',
                background: '#0d2233',
                color: '#e0f2fe',
              }}
            >
              <div className="font-display" style={{ fontSize: '0.96rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Sparkles size={15} /> Technique Milestone Unlocked
              </div>
              <div className="hg-row-wrap" style={{ gap: 6 }}>
                {reward.newlyUnlockedTechIds.map((id) => {
                  const tech = getTechniqueById(id);
                  const kiLabel = tech
                    ? tech.kiCostPctMax
                      ? `${Math.round(tech.kiCostPctMax * 100)}% Max Ki`
                      : `${tech.kiCost} Ki`
                    : '';
                  return (
                    <span key={id} className="hg-badge hg-badge-cyan">
                      {tech ? `${tech.name} (${kiLabel})` : id}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {reward.unlockedEncounter && (
            <div
              className="hg-between anim-slam-in"
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                border: '2px solid var(--accent-emerald)',
                background: '#0b251c',
                color: '#a7f3d0',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div>
                <div className="font-display" style={{ fontSize: '0.96rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Swords size={15} /> Radar Encounter Revealed
                </div>
                <div className="hg-text-xs font-mono" style={{ marginTop: 2 }}>
                  {reward.unlockedEncounter.kind === 'merchant'
                    ? 'Wandering Merchant arrived (4 offers + rare Bean check)'
                    : reward.unlockedEncounter.kind === 'cache'
                    ? 'Loot Cache ready to open on Radar!'
                    : reward.unlockedEncounter.enemy?.isBandit
                    ? `T${reward.unlockedEncounter.enemy.tier} Bandit Spotted (+${reward.unlockedEncounter.enemy.banditPurseZeni} Zeni · 100% Zeni at risk)`
                    : reward.unlockedEncounter.enemy
                    ? `T${reward.unlockedEncounter.enemy.tier} ${reward.unlockedEncounter.enemy.name} (PL ${reward.unlockedEncounter.enemy.powerLevel})`
                    : 'New encounter awaiting on Radar'}
                </div>
              </div>
              {onOpenRadar && (
                <button
                  type="button"
                  className="hg-btn hg-btn-sm hg-btn-emerald"
                  onClick={() => {
                    onClose();
                    onOpenRadar();
                  }}
                >
                  Open Radar
                </button>
              )}
            </div>
          )}

          {!reward.isValidSession && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 8,
                border: '1px solid var(--border-steel)',
                background: 'var(--bg-input)',
                color: 'var(--text-secondary)',
                fontSize: '0.82rem',
              }}
            >
              Logged as <strong>No XP/BP</strong> — failed session gate and Rust timer was not reset.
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
              marginBottom: 12,
            }}
          >
            <div
              className="font-display"
              style={{
                fontSize: '0.94rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                color: 'var(--accent-gold)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                marginBottom: 8,
              }}
            >
              <Award size={16} /> Limit Breaker ({reward.prHighlights.length} PR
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
                  <strong style={{ fontSize: '0.86rem' }}>{pr.exerciseName}</strong>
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
          <div className="stat-tile">
            <div className="stat-tile-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Flame size={12} style={{ color: 'var(--accent-orange)' }} /> XP EARNED
            </div>
            <div className="stat-tile-val" style={{ color: 'var(--accent-emerald-bright)' }}>
              +{reward.xpEarned.toLocaleString()}
            </div>
            <div className="font-mono hg-text-xs hg-muted" style={{ marginTop: 4 }}>
              Raw +{reward.rawXpTotal} · PR +{reward.prBonusXp} · {reward.streakMultiplier.toFixed(2).replace(/\.00$/, '')}×
              {reward.zenkaiApplied ? ' · Zenkai 2×' : ''}
            </div>
          </div>

          <div className="stat-tile">
            <div className="stat-tile-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Swords size={12} style={{ color: 'var(--accent-sky)' }} /> BATTLE POINTS
            </div>
            <div className="stat-tile-val" style={{ color: 'var(--accent-sky)' }}>
              +{reward.bpEarned} BP
            </div>
            <div className="hg-text-xs hg-muted" style={{ marginTop: 4 }}>
              Banked for Radar & Saga battles.
            </div>
          </div>

          <div className="stat-tile">
            <div className="stat-tile-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Coins size={12} style={{ color: 'var(--accent-gold)' }} /> PR SURGE
            </div>
            <div className="stat-tile-val" style={{ color: 'var(--accent-gold)' }}>
              +{reward.prStacksAdded}
            </div>
            <div className="hg-text-xs hg-muted" style={{ marginTop: 4 }}>
              +50% all attributes on next fight.
            </div>
          </div>
        </div>

        {/* Stat Gains & Attribute Level-Ups */}
        <div style={{ marginBottom: 14 }}>
          <div className="font-mono hg-text-xs hg-muted" style={{ marginBottom: 6 }}>
            ATTRIBUTE XP & LEVEL-UPS
          </div>
          <div className="stat-grid-4">
            {([
              { key: 'str', label: 'STR', color: 'var(--accent-gold)' },
              { key: 'spd', label: 'SPD', color: 'var(--accent-sky)' },
              { key: 'end', label: 'END', color: '#fca5a5' },
              { key: 'ki', label: 'KI', color: 'var(--accent-emerald-bright)' },
            ] as const).map(({ key, label, color }) => {
              const beforeLv = reward.attributeLevelsBefore[key];
              const afterLv = reward.attributeLevelsAfter[key];
              const leveled = afterLv > beforeLv;
              return (
                <div key={key} className="stat-tile">
                  <div className="stat-tile-label">{label}</div>
                  <div className="stat-tile-val" style={{ color }}>
                    +{reward.attributeXpGains[key]}
                  </div>
                  <div
                    className="font-mono hg-text-xs"
                    style={{
                      marginTop: 3,
                      color: leveled ? 'var(--accent-gold)' : 'var(--text-muted)',
                      fontWeight: leveled ? 700 : 400,
                    }}
                  >
                    {leveled ? `Lv ${beforeLv} → ${afterLv}` : `Lv ${afterLv}`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="hg-btn hg-btn-primary"
          style={{ width: '100%' }}
          onClick={onClose}
        >
          Claim Rewards
        </button>
      </div>
    </div>
  );
};
