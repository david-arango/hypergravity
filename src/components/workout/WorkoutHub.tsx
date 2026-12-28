import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Clock,
  Copy,
  Dumbbell,
  Flame,
  Pencil,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  CustomRoutine,
  FighterProfile,
  RoutineCategory,
  RoutineExerciseTemplate,
  StatAffinity,
  WorkoutSession,
} from '../../types/game';
import { STARTER_ROUTINES } from '../../data/exerciseLibrary';
import { getDayKey, DAILY_BP_CAP } from '../../utils/progressionMath';
import { RoutineBuilderModal } from './RoutineBuilderModal';

interface WorkoutHubProps {
  fighter: FighterProfile;
  customRoutines: CustomRoutine[];
  pastWorkouts: WorkoutSession[];
  activeDraftExists: boolean;
  onStartFromTemplate: (name: string, exercises: RoutineExerciseTemplate[]) => void;
  onStartFreestyle: () => void;
  onResumeDraft: () => void;
  onSaveRoutine: (routine: {
    id?: string;
    name: string;
    category: RoutineCategory;
    notes: string;
    exercises: RoutineExerciseTemplate[];
  }) => Promise<void> | void;
  onDeleteRoutine: (routineId: string) => void;
}

const STAT_BADGE_MAP: Record<StatAffinity, { label: string; cls: string }> = {
  str: { label: 'STR', cls: 'hg-badge-amber' },
  spd: { label: 'SPD', cls: 'hg-badge-cyan' },
  ki: { label: 'KI', cls: 'hg-badge-emerald' },
};

function getStatFocusList(exercises: RoutineExerciseTemplate[]): StatAffinity[] {
  const counts: Record<StatAffinity, number> = { str: 0, spd: 0, ki: 0 };
  for (const ex of exercises) {
    counts[ex.statAffinity] = (counts[ex.statAffinity] || 0) + ex.targetSets;
  }
  return (Object.entries(counts) as [StatAffinity, number][])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key);
}

function formatDurationCompact(sec: number): string {
  const total = Math.max(0, Math.round(sec));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

function formatShortDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export const WorkoutHub: React.FC<WorkoutHubProps> = ({
  fighter,
  customRoutines,
  pastWorkouts,
  activeDraftExists,
  onStartFromTemplate,
  onStartFreestyle,
  onResumeDraft,
  onSaveRoutine,
  onDeleteRoutine,
}) => {
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<CustomRoutine | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayKey = getDayKey(Date.now());
  const bpUsedToday = fighter.lastWorkoutDayKey === todayKey ? fighter.bpWorkoutsToday : 0;
  const bpRemainingToday = Math.max(0, DAILY_BP_CAP - bpUsedToday);

  const recentWorkouts = useMemo(() => {
    return [...pastWorkouts]
      .sort((a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0))
      .slice(0, 6);
  }, [pastWorkouts]);

  const openCreateModal = () => {
    setEditingRoutine(null);
    setBuilderOpen(true);
  };

  const openEditModal = (routine: CustomRoutine) => {
    setEditingRoutine(routine);
    setBuilderOpen(true);
  };

  const openCloneStarterModal = (name: string, category: RoutineCategory, notes: string, exercises: RoutineExerciseTemplate[]) => {
    const nowIso = new Date().toISOString();
    setEditingRoutine({
      ownerId: fighter.uid,
      name: `${name} (Custom)`,
      category,
      notes,
      exercises: exercises.map((ex) => ({ ...ex })),
      updatedAtMs: Date.now(),
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setBuilderOpen(true);
  };

  return (
    <div className="hg-col" style={{ gap: 18 }}>
      {/* Header & Quick Actions */}
      <div className="hg-panel">
        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span className="hg-section-kicker">Gravity Chamber Terminal</span>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 700, textTransform: 'uppercase', marginTop: 2 }}>
              Training Hub
            </h1>
            <p className="hg-secondary hg-text-sm" style={{ margin: '4px 0 0' }}>
              Log real sets, hit PRs, and convert every chamber session into XP, Battle Points, and Zeni.
            </p>
          </div>
          <div className="hg-row-wrap">
            <button type="button" className="hg-btn hg-btn-emerald" onClick={onStartFreestyle}>
              <Zap size={16} /> Empty Freestyle Session
            </button>
            <button type="button" className="hg-btn hg-btn-primary" onClick={openCreateModal}>
              <Plus size={16} /> New Custom Routine
            </button>
          </div>
        </div>

        {/* Valid session & BP cap readout */}
        <div
          style={{
            marginTop: 14,
            padding: '10px 12px',
            background: 'var(--bg-input)',
            border: '2px solid var(--ink-hard)',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div className="hg-row" style={{ gap: 8 }}>
            <ShieldCheck size={17} style={{ color: 'var(--accent-emerald-bright)', flexShrink: 0 }} />
            <span className="hg-text-sm">
              <strong>Valid Session:</strong> Log{' '}
              <span className="font-mono" style={{ color: 'var(--accent-gold)' }}>3+ working sets</span>{' '}
              or{' '}
              <span className="font-mono" style={{ color: 'var(--accent-sky)' }}>15+ min cardio</span>{' '}
              to reset Rust timer and bank full rewards.
            </span>
          </div>
          <div className="hg-row" style={{ gap: 6 }}>
            <span className="font-mono hg-text-xs hg-muted">DAILY BP SLOTS:</span>
            <span
              className={`hg-badge ${
                bpRemainingToday > 0 ? 'hg-badge-cyan' : 'hg-badge-amber'
              }`}
              title={`${bpRemainingToday} / ${DAILY_BP_CAP} Remaining Today`}
            >
              {bpRemainingToday > 0 ? '∞ Remaining Today' : '0 Remaining Today'}
            </span>
          </div>
        </div>
      </div>

      {/* Resume Active Draft Card */}
      {activeDraftExists && (
        <div
          className="hg-panel anim-slam-in"
          style={{
            background: 'linear-gradient(90deg, #102a20 0%, #14222c 100%)',
            borderColor: 'var(--accent-emerald)',
            boxShadow: '0 4px 0 #040609, 0 0 18px rgba(16, 185, 129, 0.2)',
          }}
        >
          <div className="hg-between" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div className="hg-row" style={{ gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: 'rgba(16, 185, 129, 0.2)',
                  border: '2px solid var(--accent-emerald-bright)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-emerald-bright)',
                  flexShrink: 0,
                }}
              >
                <Activity size={22} />
              </div>
              <div>
                <span className="hg-badge hg-badge-emerald" style={{ marginBottom: 4 }}>
                  Session In Progress
                </span>
                <h2 className="font-display" style={{ fontSize: '1.18rem', fontWeight: 700, textTransform: 'uppercase' }}>
                  Resume Active Session
                </h2>
                <p className="hg-secondary hg-text-xs" style={{ margin: '2px 0 0' }}>
                  Your active gravity workout draft is autosaved and waiting to finish.
                </p>
              </div>
            </div>
            <button type="button" className="hg-btn hg-btn-emerald" onClick={onResumeDraft}>
              <Play size={16} /> Resume Workout
            </button>
          </div>
        </div>
      )}

      {/* Custom Routines */}
      <section className="hg-panel">
        <div className="hg-panel-header">
          <h2 className="hg-panel-title">
            <Dumbbell size={18} style={{ color: 'var(--accent-gold)' }} />
            Custom Routines
            <span className="hg-badge hg-badge-muted">{customRoutines.length}</span>
          </h2>
          <button type="button" className="hg-btn hg-btn-sm hg-btn-ghost" onClick={openCreateModal}>
            <Plus size={14} /> Add Routine
          </button>
        </div>

        {customRoutines.length === 0 ? (
          <div
            style={{
              border: '2px dashed var(--border-steel)',
              borderRadius: 10,
              padding: '22px 16px',
              textAlign: 'center',
            }}
          >
            <p className="hg-secondary hg-text-sm" style={{ margin: '0 0 10px' }}>
              No custom splits forged yet. Build your own split or clone any starter template below.
            </p>
            <button type="button" className="hg-btn hg-btn-primary hg-btn-sm" onClick={openCreateModal}>
              <Plus size={14} /> Build First Routine
            </button>
          </div>
        ) : (
          <div className="hg-grid-3">
            {customRoutines.map((routine) => {
              const focus = getStatFocusList(routine.exercises || []);
              const routineId = routine.id || '';
              const isConfirming = confirmDeleteId === routineId && Boolean(routineId);
              return (
                <div
                  key={routine.id || routine.name}
                  style={{
                    background: 'var(--bg-input)',
                    border: '2px solid var(--ink-hard)',
                    borderRadius: 10,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div className="hg-between" style={{ gap: 6, marginBottom: 6 }}>
                      <span className="hg-badge hg-badge-amber">
                        {routine.category.replace('_', ' ')}
                      </span>
                      <span className="font-mono hg-text-xs hg-muted">
                        {(routine.exercises || []).length} moves
                      </span>
                    </div>
                    <h3 className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                      {routine.name}
                    </h3>
                    {routine.notes && (
                      <p className="hg-muted hg-text-xs" style={{ margin: '4px 0 0' }}>
                        {routine.notes}
                      </p>
                    )}
                    <div className="hg-row-wrap" style={{ gap: 4, marginTop: 8 }}>
                      {focus.map((stat) => (
                        <span key={stat} className={`hg-badge ${STAT_BADGE_MAP[stat].cls}`}>
                          {STAT_BADGE_MAP[stat].label}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="hg-between" style={{ gap: 6, paddingTop: 6, borderTop: '1px solid var(--border-steel)' }}>
                    <button
                      type="button"
                      className="hg-btn hg-btn-primary hg-btn-sm"
                      onClick={() => onStartFromTemplate(routine.name, routine.exercises || [])}
                    >
                      <Play size={13} /> Start
                    </button>
                    <div className="hg-row" style={{ gap: 4 }}>
                      <button
                        type="button"
                        className="hg-btn-icon"
                        onClick={() => openEditModal(routine)}
                        aria-label={`Edit ${routine.name}`}
                        title="Edit routine"
                      >
                        <Pencil size={14} />
                      </button>
                      {routineId && (
                        isConfirming ? (
                          <button
                            type="button"
                            className="hg-btn hg-btn-danger hg-btn-sm"
                            style={{ padding: '5px 8px' }}
                            onClick={() => {
                              onDeleteRoutine(routineId);
                              setConfirmDeleteId(null);
                            }}
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="hg-btn-icon"
                            onClick={() => setConfirmDeleteId(routineId)}
                            aria-label={`Delete ${routine.name}`}
                            title="Delete routine"
                            style={{ color: '#fca5a5' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 7 Starter Splits */}
      <section className="hg-panel">
        <div className="hg-panel-header">
          <h2 className="hg-panel-title">
            <Flame size={18} style={{ color: 'var(--accent-orange)' }} />
            Starter Gravity Splits
            <span className="hg-badge hg-badge-cyan">{STARTER_ROUTINES.length}</span>
          </h2>
          <span className="font-mono hg-text-xs hg-muted">READY TO DEPLOY</span>
        </div>

        <div className="hg-grid-3">
          {STARTER_ROUTINES.map((tpl) => {
            const focus = getStatFocusList(tpl.exercises);
            const totalSets = tpl.exercises.reduce((acc, ex) => acc + ex.targetSets, 0);
            return (
              <div
                key={tpl.id}
                style={{
                  background: 'linear-gradient(180deg, #16202e 0%, #0f1620 100%)',
                  border: '2px solid var(--ink-hard)',
                  borderRadius: 10,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <div className="hg-between" style={{ gap: 6, marginBottom: 6 }}>
                    <span className="hg-badge hg-badge-amber">{tpl.gravityLabel}</span>
                    <span className="font-mono hg-text-xs hg-muted">
                      {tpl.exercises.length} ex · {totalSets} sets
                    </span>
                  </div>
                  <h3 className="font-display" style={{ fontSize: '1.08rem', fontWeight: 700, textTransform: 'uppercase' }}>
                    {tpl.name}
                  </h3>
                  <p className="hg-secondary hg-text-xs" style={{ margin: '4px 0 8px' }}>
                    {tpl.notes}
                  </p>
                  <div className="hg-row-wrap" style={{ gap: 4 }}>
                    {focus.map((stat) => (
                      <span key={stat} className={`hg-badge ${STAT_BADGE_MAP[stat].cls}`}>
                        {STAT_BADGE_MAP[stat].label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="hg-between" style={{ gap: 6, paddingTop: 8, borderTop: '1px solid var(--border-steel)' }}>
                  <button
                    type="button"
                    className="hg-btn hg-btn-primary hg-btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onStartFromTemplate(tpl.name, tpl.exercises)}
                  >
                    <Play size={13} /> Start
                  </button>
                  <button
                    type="button"
                    className="hg-btn-icon"
                    title="Clone & customize"
                    aria-label={`Clone ${tpl.name} to custom routine`}
                    onClick={() =>
                      openCloneStarterModal(tpl.name, tpl.category, tpl.notes, tpl.exercises)
                    }
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Training Log */}
      <section className="hg-panel">
        <div className="hg-panel-header">
          <h2 className="hg-panel-title">
            <Clock size={18} style={{ color: 'var(--accent-sky)' }} />
            Recent Training Log
          </h2>
          <span className="font-mono hg-text-xs hg-muted">LAST {Math.min(6, recentWorkouts.length)} SESSIONS</span>
        </div>

        {recentWorkouts.length === 0 ? (
          <p className="hg-muted hg-text-sm" style={{ margin: 0, textAlign: 'center', padding: '18px 8px' }}>
            No completed sessions recorded yet. Start a routine above to claim your first Level Up!
          </p>
        ) : (
          <div className="hg-col" style={{ gap: 8 }}>
            {recentWorkouts.map((session, idx) => (
              <div
                key={session.id || `${session.completedAtMs}-${idx}`}
                style={{
                  background: 'var(--bg-input)',
                  border: '2px solid var(--ink-hard)',
                  borderRadius: 8,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 180 }}>
                  <div className="hg-row-wrap" style={{ gap: 6 }}>
                    <strong className="font-display" style={{ fontSize: '0.98rem' }}>
                      {session.routineName}
                    </strong>
                    {session.prCount > 0 && (
                      <span className="hg-badge hg-badge-amber">
                        <Award size={11} /> {session.prCount} PR{session.prCount > 1 ? 's' : ''}
                      </span>
                    )}
                    {session.zenkaiApplied && (
                      <span className="hg-badge hg-badge-red">ZENKAI</span>
                    )}
                    {!session.isValidSession && (
                      <span className="hg-badge hg-badge-muted">LIGHT</span>
                    )}
                  </div>
                  <div className="font-mono hg-text-xs hg-muted" style={{ marginTop: 3 }}>
                    {formatShortDate(session.completedAtMs)} · {formatDurationCompact(session.durationSec)} ·{' '}
                    {session.workingSetsCount} working set{session.workingSetsCount === 1 ? '' : 's'}
                    {session.cardioMinutes >= 1 ? ` · ${Math.round(session.cardioMinutes)}m cardio` : ''}
                  </div>
                </div>

                <div className="hg-row-wrap" style={{ gap: 6 }}>
                  <span className="hg-badge hg-badge-emerald">+{session.xpEarned} XP</span>
                  <span className="hg-badge hg-badge-cyan">+{session.bpEarned} BP</span>
                  <span className="hg-badge hg-badge-amber">+{session.zeniEarned} Zeni</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <RoutineBuilderModal
        isOpen={builderOpen}
        initialRoutine={editingRoutine}
        onSave={onSaveRoutine}
        onClose={() => setBuilderOpen(false)}
      />
    </div>
  );
};
