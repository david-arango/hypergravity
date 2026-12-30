import React, { useMemo } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Flame,
  Gift,
  Lock,
  ShoppingBag,
  Skull,
  Swords,
} from 'lucide-react';
import { EncounterSlot, FighterProfile } from '../../types/game';
import { getNextMondayResetMs } from '../../utils/progressionMath';

interface WeeklyGoalBoardProps {
  fighter: FighterProfile;
  onOpenRadar?: () => void;
  nowMs?: number;
}

function formatResetCountdown(targetMs: number, nowMs: number): string {
  const diffMs = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

function renderEncounterPillMeta(slot: EncounterSlot): {
  label: string;
  cls: string;
  icon: React.ReactNode;
} {
  if (slot.kind === 'merchant') {
    return {
      label: slot.status === 'resolved' ? 'Merchant Visited' : 'Wandering Merchant',
      cls: slot.status === 'active' ? 'hg-badge-amber' : 'hg-badge-muted',
      icon: <ShoppingBag size={12} />,
    };
  }
  if (slot.kind === 'cache') {
    return {
      label: slot.status === 'resolved' ? 'Cache Opened' : 'Loot Cache Ready',
      cls: slot.status === 'active' ? 'hg-badge-emerald' : 'hg-badge-muted',
      icon: <Gift size={12} />,
    };
  }
  if (slot.enemy?.isBandit) {
    return {
      label: `T${slot.enemy.tier} Bandit`,
      cls: slot.status === 'active' ? 'hg-badge-red' : 'hg-badge-muted',
      icon: <Skull size={12} />,
    };
  }
  return {
    label: slot.enemy ? `T${slot.enemy.tier} ${slot.enemy.name}` : 'Combat Encounter',
    cls: slot.status === 'active' ? 'hg-badge-cyan' : 'hg-badge-muted',
    icon: <Swords size={12} />,
  };
}

export const WeeklyGoalBoard: React.FC<WeeklyGoalBoardProps> = ({
  fighter,
  onOpenRadar,
  nowMs = Date.now(),
}) => {
  const board = fighter.weeklyBoard;
  const targetSlots = board?.targetSlots || fighter.weeklyTarget;
  const unlockedSlots = Math.min(targetSlots, board?.unlockedSlots || 0);
  const resetMs = useMemo(() => getNextMondayResetMs(nowMs), [nowMs]);
  const countdown = formatResetCountdown(resetMs, nowMs);

  const slots = useMemo(() => {
    return Array.from({ length: targetSlots }, (_, idx) => {
      const encounter = (fighter.activeEncounters || []).find((e) => e.slotIndex === idx) || null;
      const unlocked = idx < unlockedSlots;
      return { idx, unlocked, encounter };
    });
  }, [targetSlots, unlockedSlots, fighter.activeEncounters]);

  const activeEncounterCount = (fighter.activeEncounters || []).filter(
    (e) => e.status === 'active'
  ).length;

  return (
    <section className="hg-panel" aria-label="Weekly Goal Board">
      <div className="hg-between" style={{ flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
        <div>
          <span className="hg-section-kicker">Weekly Goal Board · {board?.weekKey || fighter.currentWeekKey}</span>
          <h2 className="hg-panel-title" style={{ marginTop: 2 }}>
            <CheckCircle2 size={18} style={{ color: 'var(--accent-emerald-bright)' }} />
            {unlockedSlots} / {targetSlots} Encounters Revealed
          </h2>
        </div>

        <div className="hg-row-wrap" style={{ gap: 6 }}>
          <span className="hg-badge hg-badge-muted" title="Resets every Monday at 00:00 local time">
            <CalendarClock size={12} /> Reset in {countdown}
          </span>
          {fighter.prSurgeStacks > 0 && (
            <span className="hg-badge hg-badge-amber" title="Applies +50% all attributes per stack to next battle">
              <Flame size={12} /> PR Surge ×{fighter.prSurgeStacks} (+{fighter.prSurgeStacks * 50}%)
            </span>
          )}
          {fighter.streakActive && (
            <span className="hg-badge hg-badge-emerald">
              Streak {fighter.streakWeeks}w (1.25×)
            </span>
          )}
        </div>
      </div>

      {fighter.pendingWeeklyTarget !== null && (
        <div
          className="hg-text-xs font-mono"
          style={{
            marginBottom: 10,
            padding: '7px 10px',
            borderRadius: 6,
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.4)',
            color: 'var(--accent-gold)',
          }}
        >
          Queued target change: {fighter.pendingWeeklyTarget} sessions/wk applies Monday 00:00.
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: 8,
        }}
      >
        {slots.map(({ idx, unlocked, encounter }) => {
          const pill = encounter ? renderEncounterPillMeta(encounter) : null;
          return (
            <div
              key={idx}
              style={{
                padding: '9px 10px',
                borderRadius: 8,
                border: `2px solid ${unlocked ? 'var(--border-bright)' : 'var(--border-steel)'}`,
                background: unlocked ? 'rgba(15, 23, 35, 0.95)' : 'var(--bg-input)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div className="hg-between" style={{ gap: 6 }}>
                <span className="font-mono hg-text-xs hg-muted">SLOT {idx + 1}</span>
                {encounter?.isPrOverride && (
                  <span className="hg-badge hg-badge-amber" style={{ fontSize: '0.62rem' }}>
                    PR Override
                  </span>
                )}
              </div>

              {unlocked && pill ? (
                <div className="hg-col" style={{ gap: 6 }}>
                  <span className={`hg-badge ${pill.cls}`} style={{ width: 'fit-content', maxWidth: '100%' }}>
                    {pill.icon}
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {pill.label}
                    </span>
                  </span>
                  {encounter?.status === 'active' && onOpenRadar && (
                    <button
                      type="button"
                      className="hg-btn hg-btn-sm hg-btn-cyan"
                      style={{ width: '100%', minHeight: 30, fontSize: '0.72rem' }}
                      onClick={onOpenRadar}
                    >
                      Open Radar
                    </button>
                  )}
                </div>
              ) : unlocked ? (
                <span className="hg-badge hg-badge-emerald" style={{ width: 'fit-content' }}>
                  <CheckCircle2 size={12} /> Cleared
                </span>
              ) : (
                <span className="hg-badge hg-badge-muted" style={{ width: 'fit-content' }}>
                  <Lock size={11} /> Log Workout
                </span>
              )}
            </div>
          );
        })}
      </div>

      {activeEncounterCount > 0 && onOpenRadar && (
        <div
          className="hg-between"
          style={{
            marginTop: 10,
            paddingTop: 10,
            borderTop: '1px solid var(--border-steel)',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <span className="hg-text-xs hg-secondary">
            <strong>{activeEncounterCount}</strong> active encounter{activeEncounterCount === 1 ? '' : 's'} waiting on Radar.
          </span>
          <button type="button" className="hg-btn hg-btn-sm hg-btn-primary" onClick={onOpenRadar}>
            <Swords size={13} /> Go to Radar
          </button>
        </div>
      )}
    </section>
  );
};
