import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  AttributeKey,
  DecayStateEvaluation,
  ExerciseFormat,
  ExerciseModality,
  FighterProfile,
  WorkoutSession,
} from '../../types/game';
import { EXERCISE_LIBRARY } from '../../data/exerciseLibrary';
import {
  ATTRIBUTE_KEYS,
  FREEZE_HOURS_PER_BEAN,
  LINEAGES,
  MAX_FREEZE_STACKS,
  STREAK_XP_MULTIPLIER,
  formatDistance,
  formatModalityLabel,
  formatWeight,
  getHistoricalExercisePRs,
  getIsoWeekKey,
  xpRequiredForAttributeLevel,
} from '../../utils/progressionMath';
import { filterWorkoutsForCurrentFighter } from '../../utils/characterReset';

interface ScouterAnalyticsProps {
  fighter: FighterProfile;
  workouts: WorkoutSession[];
  decayEval: DecayStateEvaluation;
  nowMs: number;
  onConsumeBean: () => void;
  onUpdateWeeklyTarget: (target: number) => void;
}

const WEEKLY_TARGETS = [2, 3, 4, 5, 6];
const PR_MODALITIES: ('all' | ExerciseModality)[] = [
  'all',
  'weighted',
  'bodyweight',
  'static_hold',
  'weighted_hold',
  'cardio_distance',
  'cardio_timed',
  'mobility_yoga',
];

const ATTR_META: Record<AttributeKey, { label: string; color: string }> = {
  str: { label: 'STR', color: 'var(--accent-gold)' },
  spd: { label: 'SPD', color: 'var(--accent-sky)' },
  end: { label: 'END', color: '#fca5a5' },
  ki: { label: 'KI', color: 'var(--accent-emerald-bright)' },
};

function modalityFromLegacyFormat(format: ExerciseFormat): ExerciseModality {
  switch (format) {
    case 'weighted':
      return 'weighted';
    case 'bodyweight':
      return 'bodyweight';
    case 'timed':
      return 'static_hold';
    case 'cardio':
      return 'cardio_timed';
  }
}

function formatHoursLabel(hours: number): string {
  const safe = Math.max(0, hours);
  const h = Math.floor(safe);
  const m = Math.round((safe - h) * 60);
  if (h >= 24) {
    const d = Math.floor(h / 24);
    const remH = h % 24;
    return `${d}d ${remH}h`;
  }
  return `${h}h ${m}m`;
}

function formatWeekShortLabel(weekKey: string): string {
  const parts = weekKey.split('-W');
  return parts.length === 2 ? `W${parts[1]}` : weekKey;
}

function formatDurationHold(sec: number): string {
  if (sec >= 60) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return s > 0 ? `${m}m ${s}s` : `${m}m`;
  }
  return `${Math.round(sec)}s`;
}

export const ScouterAnalytics: React.FC<ScouterAnalyticsProps> = ({
  fighter,
  workouts,
  decayEval,
  nowMs,
  onConsumeBean,
  onUpdateWeeklyTarget,
}) => {
  const [barMetric, setBarMetric] = useState<'sets' | 'tonnage'>('sets');
  const [selectedPowerIdx, setSelectedPowerIdx] = useState<number | null>(null);
  const [prFilter, setPrFilter] = useState<'all' | ExerciseModality>('all');

  const lineageDef = LINEAGES[fighter.lineage];
  const streakMult = fighter.streakActive ? STREAK_XP_MULTIPLIER : 1.0;
  const zenkaiReady =
    fighter.zenkaiActive ||
    fighter.level < fighter.peakLevel ||
    ATTRIBUTE_KEYS.some((k) => fighter.attributes[k].level < fighter.attributes[k].peakLevel);
  const zenkaiMultLabel = '2.0×';
  const maxFreezeMs = MAX_FREEZE_STACKS * FREEZE_HOURS_PER_BEAN * 3600000;
  const freezeCapReached = (fighter.decayFreezeUntilMs || 0) - nowMs >= maxFreezeMs - 60000;

  // Power Level timeline points scoped to the current fighter so kept history doesn't cause a cliff
  const fighterPowerWorkouts = useMemo(
    () => filterWorkoutsForCurrentFighter(workouts, fighter.createdAt),
    [workouts, fighter.createdAt]
  );

  const powerPoints = useMemo(() => {
    const sorted = [...fighterPowerWorkouts].sort(
      (a, b) => (a.completedAtMs || 0) - (b.completedAtMs || 0)
    );
    const pts = sorted.map((w) => ({
      ms: w.completedAtMs,
      dateLabel: new Date(w.completedAtMs).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      label: w.routineName,
      powerLevel: w.powerLevelAfter,
      xpEarned: w.xpEarned,
    }));
    if (pts.length === 0) {
      pts.push({
        ms: Date.now(),
        dateLabel: 'Now',
        label: 'Current Fighter',
        powerLevel: fighter.powerLevel,
        xpEarned: 0,
      });
    }
    return pts;
  }, [fighterPowerWorkouts, fighter.powerLevel]);

  // Last 6 ISO weeks bar data
  const weeklyBars = useMemo(() => {
    const now = new Date();
    const keys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      d.setUTCDate(d.getUTCDate() - i * 7);
      keys.push(getIsoWeekKey(d.getTime()));
    }
    const buckets: Record<
      string,
      { weekKey: string; label: string; sets: number; tonnageLbs: number; sessions: number }
    > = {};
    keys.forEach((k) => {
      buckets[k] = {
        weekKey: k,
        label: formatWeekShortLabel(k),
        sets: 0,
        tonnageLbs: 0,
        sessions: 0,
      };
    });
    for (const w of workouts) {
      const wk = getIsoWeekKey(w.completedAtMs);
      if (!buckets[wk]) continue;
      buckets[wk].sets += w.workingSetsCount || 0;
      buckets[wk].tonnageLbs += w.totalVolumeLbs || 0;
      if (w.isValidSession) buckets[wk].sessions += 1;
    }
    return keys.map((k) => buckets[k]);
  }, [workouts]);

  const sixWeekTotals = useMemo(() => {
    return weeklyBars.reduce(
      (acc, b) => ({
        sets: acc.sets + b.sets,
        tonnageLbs: acc.tonnageLbs + b.tonnageLbs,
        sessions: acc.sessions + b.sessions,
      }),
      { sets: 0, tonnageLbs: 0, sessions: 0 }
    );
  }, [weeklyBars]);

  // PR Leaderboard built strictly via getHistoricalExercisePRs(workouts)
  const prRows = useMemo(() => {
    const prMap = getHistoricalExercisePRs(workouts);
    const metaById: Record<string, { name: string; modality: ExerciseModality; category: string }> = {};
    for (const item of EXERCISE_LIBRARY) {
      metaById[item.id] = {
        name: item.name,
        modality: item.modality,
        category: item.category,
      };
    }
    for (const w of workouts) {
      for (const ex of w.exercises || []) {
        if (!metaById[ex.exerciseId]) {
          metaById[ex.exerciseId] = {
            name: ex.name,
            modality: ex.modality || modalityFromLegacyFormat(ex.format),
            category: ex.category,
          };
        }
      }
    }

    const rows = Object.entries(prMap)
      .map(([exerciseId, stats]) => {
        const meta = metaById[exerciseId] || {
          name: exerciseId.replace(/_/g, ' '),
          modality: (stats.best1RM > 0
            ? 'weighted'
            : stats.bestDistanceMiles > 0
            ? 'cardio_distance'
            : stats.bestDurationSec > 0
            ? 'static_hold'
            : 'bodyweight') as ExerciseModality,
          category: 'Custom',
        };
        const hasData =
          stats.best1RM > 0 ||
          stats.bestReps > 0 ||
          stats.bestDurationSec > 0 ||
          stats.bestDistanceMiles > 0;
        if (!hasData) return null;
        return {
          exerciseId,
          ...meta,
          ...stats,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    const filtered = prFilter === 'all' ? rows : rows.filter((r) => r.modality === prFilter);
    return filtered.sort((a, b) => {
      if (b.best1RM !== a.best1RM) return b.best1RM - a.best1RM;
      if (b.bestDistanceMiles !== a.bestDistanceMiles) return b.bestDistanceMiles - a.bestDistanceMiles;
      if (b.bestDurationSec !== a.bestDurationSec) return b.bestDurationSec - a.bestDurationSec;
      return b.bestReps - a.bestReps;
    });
  }, [workouts, prFilter]);

  // SVG chart dimensions & geometry (Power Level)
  const pW = 640;
  const pH = 210;
  const pPad = { top: 20, right: 20, bottom: 32, left: 62 };
  const pInnerW = pW - pPad.left - pPad.right;
  const pInnerH = pH - pPad.top - pPad.bottom;
  const pMinRaw = Math.min(...powerPoints.map((p) => p.powerLevel));
  const pMaxRaw = Math.max(...powerPoints.map((p) => p.powerLevel));
  const pMin = Math.max(0, Math.floor(pMinRaw * 0.92));
  const pMax = Math.max(pMin + 100, Math.ceil(pMaxRaw * 1.06));
  const pCoords = powerPoints.map((pt, i) => {
    const x =
      powerPoints.length === 1
        ? pPad.left + pInnerW / 2
        : pPad.left + (i / (powerPoints.length - 1)) * pInnerW;
    const y = pPad.top + pInnerH - ((pt.powerLevel - pMin) / (pMax - pMin)) * pInnerH;
    return { ...pt, x, y };
  });
  const linePath = pCoords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    pCoords.length > 1
      ? `${linePath} L ${pCoords[pCoords.length - 1].x.toFixed(1)} ${(pPad.top + pInnerH).toFixed(1)} L ${pCoords[0].x.toFixed(1)} ${(pPad.top + pInnerH).toFixed(1)} Z`
      : '';
  const activePowerPt =
    selectedPowerIdx !== null && pCoords[selectedPowerIdx]
      ? pCoords[selectedPowerIdx]
      : pCoords[pCoords.length - 1];

  // SVG bar chart geometry
  const bW = 640;
  const bH = 210;
  const bPad = { top: 22, right: 20, bottom: 32, left: 56 };
  const bInnerW = bW - bPad.left - bPad.right;
  const bInnerH = bH - bPad.top - bPad.bottom;
  const barValues = weeklyBars.map((b) =>
    barMetric === 'sets'
      ? b.sets
      : Math.round(Number(formatWeight(b.tonnageLbs, fighter.unitWeight)))
  );
  const bMaxVal = Math.max(barMetric === 'sets' ? 10 : 1000, ...barValues) * 1.15;
  const slotW = bInnerW / weeklyBars.length;
  const barWidth = Math.min(54, slotW * 0.58);

  const gracePct =
    decayEval.status === 'frozen'
      ? 100
      : decayEval.graceHours > 0
      ? Math.max(0, Math.min(100, (decayEval.hoursUntilDecay / decayEval.graceHours) * 100))
      : 0;

  const statusMeta = (() => {
    switch (decayEval.status) {
      case 'frozen':
        return { label: 'SHIELDED', badge: 'hg-badge-cyan', color: 'var(--accent-sky)' };
      case 'warning':
        return { label: 'RUST WARNING', badge: 'hg-badge-amber', color: 'var(--accent-gold)' };
      case 'decaying':
        return { label: 'RUST', badge: 'hg-badge-red', color: '#f87171' };
      default:
        return { label: 'PRIME', badge: 'hg-badge-emerald', color: 'var(--accent-emerald-bright)' };
    }
  })();

  const weeklyProgressPct = Math.max(
    0,
    Math.min(100, (fighter.workoutsThisWeek / Math.max(1, fighter.weeklyTarget)) * 100)
  );

  const formatRecordText = (row: (typeof prRows)[number]): { best: string; sub: string } => {
    if (row.modality === 'weighted' && row.best1RM > 0) {
      return {
        best: `${formatWeight(row.best1RM, fighter.unitWeight)} ${fighter.unitWeight} e1RM`,
        sub: row.bestReps > 0 ? `Max ${row.bestReps} reps` : '',
      };
    }
    if (row.modality === 'bodyweight') {
      return { best: `${row.bestReps} reps`, sub: '' };
    }
    if (row.modality === 'static_hold' || row.modality === 'weighted_hold') {
      return {
        best: `${formatDurationHold(row.bestDurationSec)} hold`,
        sub: row.modality === 'weighted_hold' && row.best1RM > 0 ? `${formatWeight(row.best1RM, fighter.unitWeight)} ${fighter.unitWeight} e1RM` : '',
      };
    }
    if (row.modality === 'cardio_distance' && row.bestDistanceMiles > 0) {
      return {
        best: `${formatDistance(row.bestDistanceMiles, fighter.unitDistance)} ${fighter.unitDistance}`,
        sub: row.bestDurationSec > 0 ? `${Math.round(row.bestDurationSec / 60)}m best` : '',
      };
    }
    if (row.modality === 'mobility_yoga') {
      return {
        best: `${Math.round(row.bestDurationSec / 60)}m session`,
        sub: row.bestDurationSec > 0 && row.bestDurationSec < 60 ? `${Math.round(row.bestDurationSec)}s hold` : '',
      };
    }
    if (row.bestDistanceMiles > 0) {
      return {
        best: `${formatDistance(row.bestDistanceMiles, fighter.unitDistance)} ${fighter.unitDistance}`,
        sub: row.bestDurationSec > 0 ? `${Math.round(row.bestDurationSec / 60)}m best` : '',
      };
    }
    return { best: `${Math.round(row.bestDurationSec / 60)}m session`, sub: '' };
  };

  return (
    <div className="hg-col" style={{ gap: 14 }}>
      {/* Unified Header + Consistency & Decay Panel */}
      <section className="hg-panel">
        <div className="hg-panel-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <span className="hg-section-kicker">Scouter Telemetry</span>
            <h1 className="hg-panel-title" style={{ fontSize: '1.35rem', marginTop: 2 }}>
              {decayEval.isRusty ? (
                <ShieldAlert size={20} style={{ color: '#f87171' }} />
              ) : (
                <ShieldCheck size={20} style={{ color: 'var(--accent-emerald-bright)' }} />
              )}
              Scouter Stats
            </h1>
          </div>
          <div className="hg-row-wrap" style={{ gap: 6 }}>
            <span className="font-mono hg-text-xs hg-muted">
              72H BUFFER · -1 LV / {decayEval.decayCadenceHours}H{fighter.lineage === 'veridian' ? ' (VERIDIAN)' : ''}
            </span>
            <span className={`hg-badge ${statusMeta.badge}`}>{statusMeta.label}</span>
          </div>
        </div>

        <div className="hg-grid-2" style={{ gap: 12 }}>
          {/* Idle Countdown + Freeze Stacks (0-3/3) */}
          <div
            style={{
              background: 'var(--bg-input)',
              border: '2px solid var(--ink-hard)',
              borderRadius: 10,
              padding: 13,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div className="hg-between" style={{ marginBottom: 4 }}>
                <span className="font-mono hg-text-xs hg-muted">DECAY BUFFER</span>
                <span className="font-mono hg-text-xs" style={{ color: 'var(--accent-emerald-bright)' }}>
                  Lv {fighter.level} · PL {fighter.powerLevel.toLocaleString()}
                </span>
              </div>
              <div
                className="font-mono"
                style={{ fontSize: '1.5rem', fontWeight: 800, color: statusMeta.color, lineHeight: 1.1 }}
              >
                {decayEval.status === 'frozen'
                  ? `+${Math.round(decayEval.hoursUntilDecay)}h Shielded`
                  : decayEval.hoursUntilDecay > 0
                  ? `${formatHoursLabel(decayEval.hoursUntilDecay)} until Rust`
                  : `Rust (${formatHoursLabel(decayEval.hoursIdle)} idle)`}
              </div>
              <div className="hg-bar-track" style={{ marginTop: 8 }}>
                <div
                  className="hg-bar-fill"
                  style={{
                    width: `${gracePct}%`,
                    background:
                      decayEval.status === 'frozen'
                        ? 'linear-gradient(90deg, #0284c7, #38bdf8)'
                        : decayEval.isRusty
                        ? 'linear-gradient(90deg, #b91c1c, #f87171)'
                        : 'linear-gradient(90deg, #059669, #34d399)',
                  }}
                />
              </div>
              <p className="hg-secondary hg-text-xs" style={{ margin: '8px 0 0' }}>
                {decayEval.summaryText}
              </p>

              {/* Active Freeze Stacks 0-3/3 */}
              <div style={{ marginTop: 10 }}>
                <div className="hg-between hg-text-xs" style={{ marginBottom: 5 }}>
                  <span className="font-mono hg-muted">ACTIVE FREEZE STACKS</span>
                  <span className="font-mono" style={{ color: 'var(--accent-sky)', fontWeight: 700 }}>
                    {decayEval.freezeStacksActive}/{MAX_FREEZE_STACKS} Stacks (max +72h)
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  {[1, 2, 3].map((stack) => {
                    const active = decayEval.freezeStacksActive >= stack;
                    return (
                      <div
                        key={stack}
                        style={{
                          height: 10,
                          borderRadius: 99,
                          border: '1.5px solid #040609',
                          background: active
                            ? 'linear-gradient(90deg, #0284c7, #38bdf8)'
                            : '#162030',
                          boxShadow: active ? '0 0 8px rgba(56, 189, 248, 0.35)' : undefined,
                        }}
                        title={`Freeze stack ${stack} (+24h)`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-steel)' }}>
              <div className="hg-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                <span className="hg-stat-chip bean">
                  <Sprout size={14} /> {fighter.recoveryBeans} Bean{fighter.recoveryBeans === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  className="hg-btn hg-btn-emerald hg-btn-sm"
                  disabled={fighter.recoveryBeans <= 0 || freezeCapReached}
                  onClick={onConsumeBean}
                >
                  <Sprout size={14} />{' '}
                  {freezeCapReached ? 'Max Freeze (3/3)' : 'Use Bean (+24h)'}
                </button>
              </div>
              <p className="hg-muted hg-text-xs" style={{ margin: '7px 0 0', lineHeight: 1.38 }}>
                Ultra-rare drops: Loot Caches (5%), T3–T4 Mini-Bosses (8%/10%), Saga Boss Roll 1 (15%), Wandering Merchant (6% at 1,000z).
              </p>
            </div>
          </div>

          {/* Weekly Target (with Queued pendingWeeklyTarget), Streak & Zenkai */}
          <div
            style={{
              background: 'var(--bg-input)',
              border: '2px solid var(--ink-hard)',
              borderRadius: 10,
              padding: 13,
              display: 'flex',
              flexDirection: 'column',
              gap: 11,
            }}
          >
            <div>
              <div className="hg-between" style={{ marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
                <span className="font-mono hg-text-xs hg-muted">WEEKLY TARGET</span>
                <span className="font-mono" style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
                  {fighter.workoutsThisWeek} / {fighter.weeklyTarget} Sessions
                </span>
              </div>
              <div className="hg-bar-track">
                <div className="hg-bar-fill xp" style={{ width: `${weeklyProgressPct}%` }} />
              </div>

              {fighter.pendingWeeklyTarget !== null && fighter.pendingWeeklyTarget !== fighter.weeklyTarget && (
                <div style={{ marginTop: 8 }}>
                  <span className="hg-badge hg-badge-amber">
                    Queued: {fighter.pendingWeeklyTarget}×/wk (applies Monday 00:00)
                  </span>
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, 1fr)',
                  gap: 6,
                  marginTop: 10,
                }}
              >
                {WEEKLY_TARGETS.map((t) => {
                  const isActive = fighter.weeklyTarget === t;
                  const isQueued =
                    fighter.pendingWeeklyTarget !== null &&
                    fighter.pendingWeeklyTarget !== fighter.weeklyTarget &&
                    fighter.pendingWeeklyTarget === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onUpdateWeeklyTarget(t)}
                      className={`hg-btn hg-btn-sm ${
                        isActive ? 'hg-btn-primary' : isQueued ? 'hg-btn-cyan' : 'hg-btn-ghost'
                      }`}
                      style={{ flexDirection: 'column', gap: 1, padding: '5px 4px', minHeight: 40 }}
                    >
                      <span>{t}×</span>
                      {isQueued && (
                        <span className="font-mono" style={{ fontSize: '0.56rem', lineHeight: 1 }}>
                          NEXT
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hg-grid-2" style={{ gap: 8 }}>
              <div className="stat-tile" style={{ background: 'var(--bg-panel)' }}>
                <div className="stat-tile-label">STREAK</div>
                <div className="stat-tile-val" style={{ color: 'var(--accent-orange)' }}>
                  {streakMult.toFixed(2).replace(/\.00$/, '')}× XP
                </div>
                <div className="hg-text-xs hg-muted">{fighter.streakWeeks}w streak</div>
              </div>

              <div
                className="stat-tile"
                style={{
                  background: zenkaiReady ? '#291c05' : 'var(--bg-panel)',
                  borderColor: zenkaiReady ? 'var(--accent-amber)' : 'var(--ink-hard)',
                }}
              >
                <div className="stat-tile-label">ZENKAI</div>
                <div
                  className="stat-tile-val"
                  style={{
                    fontSize: '1.1rem',
                    color: zenkaiReady ? 'var(--accent-gold)' : 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Zap size={14} />
                  {zenkaiReady ? `${zenkaiMultLabel}` : 'PEAK'}
                </div>
                <div className="hg-text-xs hg-muted">Peak Lv {fighter.peakLevel}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Attribute Breakdown & All-Time Peaks */}
      <section className="hg-panel">
        <div className="hg-panel-header" style={{ flexWrap: 'wrap', gap: 6 }}>
          <h2 className="hg-panel-title">
            <Zap size={18} style={{ color: 'var(--accent-gold)' }} />
            4-Attribute Breakdown &amp; Peaks
          </h2>
          <span className="font-mono hg-text-xs hg-muted">
            {lineageDef.name} ({lineageDef.homageLabel})
          </span>
        </div>

        <div className="hg-grid-2" style={{ gap: 10 }}>
          {ATTRIBUTE_KEYS.map((key) => {
            const attr = fighter.attributes[key];
            const meta = ATTR_META[key];
            const needed = xpRequiredForAttributeLevel(attr.level);
            const pct = Math.min(100, Math.round((attr.currentXp / needed) * 100));
            const isBuff = lineageDef.buffAttr === key;
            const isNerf = lineageDef.nerfAttr === key;
            const belowPeak = attr.level < attr.peakLevel;
            return (
              <div
                key={key}
                style={{
                  background: 'var(--bg-input)',
                  border: '2px solid var(--ink-hard)',
                  borderRadius: 10,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div className="hg-between" style={{ flexWrap: 'wrap', gap: 6 }}>
                  <div className="hg-row" style={{ gap: 6 }}>
                    <span className="font-display" style={{ fontWeight: 800, fontSize: '1.05rem', color: meta.color }}>
                      {meta.label} Lv {attr.level}
                    </span>
                    {belowPeak && (
                      <span className="hg-badge hg-badge-amber">2× Zenkai</span>
                    )}
                  </div>
                  <span
                    className={`hg-badge ${
                      isBuff ? 'hg-badge-emerald' : isNerf ? 'hg-badge-red' : 'hg-badge-muted'
                    }`}
                  >
                    {isBuff ? '+25% XP / +15% Stat' : isNerf ? '-15% XP / -10% Stat' : 'Neutral'}
                  </span>
                </div>

                <div className="hg-between font-mono hg-text-xs hg-muted">
                  <span>Peak Lv {attr.peakLevel}</span>
                  <span>
                    {Math.round(attr.currentXp)} / {needed} XP ({pct}%)
                  </span>
                </div>
                <div className="hg-bar-track" style={{ height: 7 }}>
                  <div
                    className="hg-bar-fill xp"
                    style={{ width: `${pct}%`, background: meta.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SVG Charts Row */}
      <div className="hg-grid-2" style={{ gap: 14 }}>
        {/* Power Level History Chart */}
        <section className="hg-panel">
          <div className="hg-panel-header" style={{ flexWrap: 'wrap', gap: 6 }}>
            <h2 className="hg-panel-title">
              <TrendingUp size={18} style={{ color: 'var(--accent-emerald-bright)' }} />
              Power Level History
            </h2>
            {activePowerPt && (
              <span className="font-mono hg-text-xs" style={{ color: 'var(--accent-emerald-bright)' }}>
                {activePowerPt.dateLabel}: {activePowerPt.powerLevel.toLocaleString()}
              </span>
            )}
          </div>

          <div
            style={{
              background: 'var(--bg-input)',
              border: '2px solid var(--ink-hard)',
              borderRadius: 8,
              padding: 8,
            }}
          >
            <svg
              viewBox={`0 0 ${pW} ${pH}`}
              style={{ width: '100%', height: 'auto', display: 'block' }}
              role="img"
              aria-label="Power Level History Line Chart"
            >
              <defs>
                <linearGradient id="hgPowerAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = pPad.top + pInnerH * (1 - t);
                const val = Math.round(pMin + (pMax - pMin) * t);
                return (
                  <g key={t}>
                    <line
                      x1={pPad.left}
                      y1={y}
                      x2={pPad.left + pInnerW}
                      y2={y}
                      stroke="#2c3a4f"
                      strokeDasharray={t === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={pPad.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#728299"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {val.toLocaleString()}
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#hgPowerAreaGrad)" />}
              {pCoords.length > 1 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}

              {pCoords.map((c, idx) => {
                const isSelected = activePowerPt === c;
                return (
                  <g
                    key={`${c.ms}-${idx}`}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setSelectedPowerIdx(idx)}
                    onClick={() => setSelectedPowerIdx(idx)}
                  >
                    {/* Generous transparent touch target for mobile fingers */}
                    <circle cx={c.x} cy={c.y} r={18} fill="transparent" />
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isSelected ? 7 : 4.5}
                      fill={isSelected ? '#fbbf24' : '#34d399'}
                      stroke="#040609"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}

              {pCoords.length > 0 && (
                <text
                  x={pCoords[0].x}
                  y={pH - 8}
                  textAnchor={pCoords.length === 1 ? 'middle' : 'start'}
                  fill="#a8b5c8"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pCoords[0].dateLabel}
                </text>
              )}
              {pCoords.length > 2 && (
                <text
                  x={pCoords[Math.floor(pCoords.length / 2)].x}
                  y={pH - 8}
                  textAnchor="middle"
                  fill="#a8b5c8"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pCoords[Math.floor(pCoords.length / 2)].dateLabel}
                </text>
              )}
              {pCoords.length > 1 && (
                <text
                  x={pCoords[pCoords.length - 1].x}
                  y={pH - 8}
                  textAnchor="end"
                  fill="#a8b5c8"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pCoords[pCoords.length - 1].dateLabel}
                </text>
              )}
            </svg>
          </div>
          <div className="hg-between font-mono hg-text-xs hg-muted" style={{ marginTop: 8 }}>
            <span>{activePowerPt.label}</span>
            <span>
              {fighterPowerWorkouts.length} session
              {fighterPowerWorkouts.length === 1 ? '' : 's'}
            </span>
          </div>
        </section>

        {/* Weekly Working Sets & Tonnage Chart */}
        <section className="hg-panel">
          <div className="hg-panel-header" style={{ flexWrap: 'wrap', gap: 6 }}>
            <h2 className="hg-panel-title">
              <BarChart3 size={18} style={{ color: 'var(--accent-gold)' }} />
              6-Week Output
            </h2>
            <div className="hg-row" style={{ gap: 5 }}>
              <button
                type="button"
                className={`hg-badge ${barMetric === 'sets' ? 'hg-badge-amber' : 'hg-badge-muted'}`}
                style={{ cursor: 'pointer', padding: '5px 10px' }}
                onClick={() => setBarMetric('sets')}
              >
                Sets
              </button>
              <button
                type="button"
                className={`hg-badge ${barMetric === 'tonnage' ? 'hg-badge-cyan' : 'hg-badge-muted'}`}
                style={{ cursor: 'pointer', padding: '5px 10px' }}
                onClick={() => setBarMetric('tonnage')}
              >
                Tonnage ({fighter.unitWeight})
              </button>
            </div>
          </div>

          <div
            style={{
              background: 'var(--bg-input)',
              border: '2px solid var(--ink-hard)',
              borderRadius: 8,
              padding: 8,
            }}
          >
            <svg
              viewBox={`0 0 ${bW} ${bH}`}
              style={{ width: '100%', height: 'auto', display: 'block' }}
              role="img"
              aria-label="Weekly Working Sets and Tonnage Bar Chart"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = bPad.top + bInnerH * (1 - t);
                const val = Math.round(bMaxVal * t);
                return (
                  <g key={t}>
                    <line
                      x1={bPad.left}
                      y1={y}
                      x2={bPad.left + bInnerW}
                      y2={y}
                      stroke="#2c3a4f"
                      strokeDasharray={t === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={bPad.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#728299"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {barMetric === 'tonnage' && val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                    </text>
                  </g>
                );
              })}

              {weeklyBars.map((bucket, idx) => {
                const val = barValues[idx];
                const h = Math.max(val > 0 ? 4 : 0, (val / bMaxVal) * bInnerH);
                const x = bPad.left + idx * slotW + (slotW - barWidth) / 2;
                const y = bPad.top + bInnerH - h;
                const isCurrent = idx === weeklyBars.length - 1;
                return (
                  <g key={bucket.weekKey}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={h}
                      rx={4}
                      fill={
                        barMetric === 'sets'
                          ? isCurrent
                            ? '#fbbf24'
                            : '#f59e0b'
                          : isCurrent
                          ? '#38bdf8'
                          : '#0ea5e9'
                      }
                      stroke="#040609"
                      strokeWidth="2"
                    />
                    {val > 0 && (
                      <text
                        x={x + barWidth / 2}
                        y={y - 6}
                        textAnchor="middle"
                        fill="#f3f6fb"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {barMetric === 'tonnage' && val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                      </text>
                    )}
                    <text
                      x={x + barWidth / 2}
                      y={bH - 8}
                      textAnchor="middle"
                      fill={isCurrent ? '#f3f6fb' : '#a8b5c8'}
                      fontSize="11"
                      fontWeight={isCurrent ? '700' : '400'}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {bucket.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="hg-between font-mono hg-text-xs hg-muted" style={{ marginTop: 8, flexWrap: 'wrap', gap: 8 }}>
            <span>Sets: <strong style={{ color: 'var(--accent-gold)' }}>{sixWeekTotals.sets}</strong></span>
            <span>
              Tonnage:{' '}
              <strong style={{ color: 'var(--accent-sky)' }}>
                {Number(formatWeight(sixWeekTotals.tonnageLbs, fighter.unitWeight)).toLocaleString()} {fighter.unitWeight}
              </strong>
            </span>
            <span>Valid: <strong style={{ color: 'var(--text-primary)' }}>{sixWeekTotals.sessions}</strong></span>
          </div>
        </section>
      </div>

      {/* Responsive PR & Estimated 1RM Leaderboard */}
      <section className="hg-panel">
        <div className="hg-panel-header" style={{ flexWrap: 'wrap', gap: 8 }}>
          <h2 className="hg-panel-title">
            <Award size={18} style={{ color: 'var(--accent-gold)' }} />
            Personal Records
          </h2>
          <div className="hg-pill-strip">
            {PR_MODALITIES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPrFilter(m)}
                className={`hg-badge ${prFilter === m ? 'hg-badge-amber' : 'hg-badge-muted'}`}
                style={{ cursor: 'pointer', padding: '5px 10px' }}
              >
                {m === 'all' ? 'All' : formatModalityLabel(m)}
              </button>
            ))}
          </div>
        </div>

        {prRows.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '22px 12px' }}>
            <Activity size={22} style={{ color: 'var(--text-muted)', marginBottom: 6 }} />
            <p className="hg-muted hg-text-sm" style={{ margin: 0 }}>
              No personal records in this filter yet. Complete working sets in Gravity Gym to record PRs.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked PR Rows (<640px) */}
            <div className="hg-mobile-list">
              {prRows.map((row, idx) => {
                const rec = formatRecordText(row);
                return (
                  <div
                    key={row.exerciseId}
                    style={{
                      background: 'var(--bg-input)',
                      border: '2px solid var(--ink-hard)',
                      borderRadius: 8,
                      padding: '9px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                        <span className="font-mono hg-text-xs hg-muted" style={{ marginRight: 6 }}>
                          #{idx + 1}
                        </span>
                        {row.name}
                      </div>
                      <div className="font-mono hg-text-xs hg-muted" style={{ marginTop: 2 }}>
                        {row.category} · {formatModalityLabel(row.modality)}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="font-mono" style={{ fontWeight: 800, color: 'var(--accent-gold)', fontSize: '0.88rem' }}>
                        {rec.best}
                      </div>
                      {rec.sub && (
                        <div className="font-mono hg-text-xs hg-muted">{rec.sub}</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>=640px) */}
            <div className="hg-desktop-table">
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                }}
              >
                <thead>
                  <tr
                    className="font-mono hg-text-xs hg-muted"
                    style={{ borderBottom: '2px solid var(--border-steel)', textAlign: 'left' }}
                  >
                    <th style={{ padding: '8px 10px' }}>#</th>
                    <th style={{ padding: '8px 10px' }}>Exercise</th>
                    <th style={{ padding: '8px 10px' }}>Category</th>
                    <th style={{ padding: '8px 10px' }}>Modality</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Best Record</th>
                  </tr>
                </thead>
                <tbody>
                  {prRows.map((row, idx) => {
                    const rec = formatRecordText(row);
                    return (
                      <tr
                        key={row.exerciseId}
                        style={{
                          borderBottom: '1px solid rgba(44, 58, 79, 0.6)',
                          background: idx % 2 === 0 ? 'rgba(14, 20, 29, 0.45)' : 'transparent',
                        }}
                      >
                        <td className="font-mono hg-text-xs hg-muted" style={{ padding: '10px' }}>
                          {idx + 1}
                        </td>
                        <td style={{ padding: '10px', fontWeight: 700 }}>{row.name}</td>
                        <td className="hg-secondary hg-text-xs" style={{ padding: '10px' }}>
                          {row.category}
                        </td>
                        <td style={{ padding: '10px' }}>
                          <span className="hg-badge hg-badge-muted">{formatModalityLabel(row.modality)}</span>
                        </td>
                        <td style={{ padding: '10px', textAlign: 'right' }}>
                          <div className="font-mono" style={{ fontWeight: 800, color: 'var(--accent-gold)' }}>
                            {rec.best}
                          </div>
                          {rec.sub && (
                            <div className="font-mono hg-text-xs hg-muted">{rec.sub}</div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
