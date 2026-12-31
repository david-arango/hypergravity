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
  AttributeKey,
  CustomRoutine,
  FighterProfile,
  RoutineCategory,
  RoutineExerciseTemplate,
  WorkoutSession,
} from '../../types/game';
import { STARTER_ROUTINES } from '../../data/exerciseLibrary';
import { BASE_WORKOUT_BP, getModalityAttributeSplit } from '../../utils/progressionMath';
import { RoutineBuilderModal } from './RoutineBuilderModal';
import { WeeklyGoalBoard } from './WeeklyGoalBoard';

interface WorkoutHubProps {
  fighter: FighterProfile;
  customRoutines: CustomRoutine[];
  pastWorkouts: WorkoutSession[];
  activeDraftExists: boolean;
  onStartFromTemplate: (name: string, exercises: RoutineExerciseTemplate[]) => void;
  onStartFreestyle: () => void;
  onResumeDraft: () => void;
  onOpenRadar?: () => void;
  onSaveRoutine: (routine: {
    id?: string;
    name: string;
    category: RoutineCategory;
    notes: string;
    exercises: RoutineExerciseTemplate[];
  }) => Promise<void> | void;
  onDeleteRoutine: (routineId: string) => void;
}

const STAT_BADGE_MAP: Record<AttributeKey, { label: string; cls: string }> = {
  str: { label: 'STR', cls: 'hg-badge-amber' },
  spd: { label: 'SPD', cls: 'hg-badge-cyan' },
  end: { label: 'END', cls: 'hg-badge-muted' },
  ki: { label: 'KI', cls: 'hg-badge-emerald' },
};

function getStatFocusList(exercises: RoutineExerciseTemplate[]): AttributeKey[] {
  const counts: Record<AttributeKey, number> = { str: 0, spd: 0, end: 0, ki: 0 };
  for (const ex of exercises) {
    const split = getModalityAttributeSplit(ex.modality, ex.isLegExercise);
    for (const [k, v] of Object.entries(split) as [AttributeKey, number][]) {
      counts[k] = (counts[k] || 0) + ex.targetSets * v;
    }
  }
  return (Object.entries(counts) as [AttributeKey, number][])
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
  onOpenRadar,
  onSaveRoutine,
  onDeleteRoutine,
}) => {
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<CustomRoutine | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

  const openCloneStarterModal = (
    name: string,
    category: RoutineCategory,
    notes: string,
    exercises: RoutineExerciseTemplate[]
  ) => {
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
    <div className="hg-col" style={{ gap: 14 }}>
      {/* Resume Active Draft Card (Top Priority When Active) */}
      {activeDraftExists && (
        <div
          className="hg-panel anim-slam-in"
          style={{
            background: 'linear-gradient(90deg, #102a20 0%, #14222c 100%)',
            borderColor: 'var(--accent-emerald)',
          }}
        >
          <div className="hg-between" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div className="hg-row" style={{ gap: 10 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: 'rgba(16, 185, 129, 0.2)',
                  border: '2px solid var(--accent-emerald-bright)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-emerald-bright)',
                  flexShrink: 0,
                }}
              >
                <Activity size={20} />
              </div>
              <div>
                <span className="hg-badge hg-badge-emerald" style={{ marginBottom: 3 }}>
                  In Progress
                </span>
                <h2
                  className="font-display"
                  style={{ fontSize: '1.1rem', fontWeight: 700, textTransform: 'uppercase' }}
                >
                  Active Workout Draft
                </h2>
              </div>
            </div>
            <button type="button" className="hg-btn hg-btn-emerald" onClick={onResumeDraft}>
              <Play size={16} /> Resume Workout
            </button>
          </div>
        </div>
      )}

      {/* Weekly Goal Board & Revealed Encounters */}
      <WeeklyGoalBoard fighter={fighter} onOpenRadar={onOpenRadar} />

      {/* Header & Quick Actions */}
      <div className="hg-panel">
        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span className="hg-section-kicker">Training Terminal</span>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 700, textTransform: 'uppercase', marginTop: 2 }}>
              Gravity Gym
            </h1>
          </div>
          <div className="hg-row-wrap">
            <button type="button" className="hg-btn hg-btn-emerald" onClick={onStartFreestyle}>
              <Zap size={16} /> Start Freestyle
            </button>
            <button type="button" className="hg-btn hg-btn-primary" onClick={openCreateModal}>
              <Plus size={16} /> New Routine
            </button>
          </div>
        </div>

        {/* Compact Valid Session & BP Bar */}
        <div
          style={{
            marginTop: 12,
            padding: '8px 11px',
            background: 'var(--bg-input)',
            border: '2px solid var(--ink-hard)',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div className="hg-row" style={{ gap: 7 }}>
            <ShieldCheck size={15} style={{ color: 'var(--accent-emerald-bright)', flexShrink: 0 }} />
            <span className="hg-text-xs hg-secondary">
              Valid session: <strong style={{ color: 'var(--accent-gold)' }}>3+ sets</strong>,{' '}
              <strong style={{ color: 'var(--accent-sky)' }}>10m/1km cardio</strong>,{' '}
              <strong style={{ color: 'var(--accent-emerald-bright)' }}>10m mobility</strong>,{' '}
              <strong>15m mixed</strong>, or any PR.
            </span>
          </div>
          <span
            className="hg-badge hg-badge-cyan"
            title="Every qualifying session earns 100 BP (125 BP with Streak or Zenkai)"
          >
            Workout BP: +{fighter.streakActive || fighter.zenkaiActive ? 125 : 100}
          </span>
        </div>
      </div>

      {/* Custom Routines (Compact inline bar when empty so Starter Splits stay above the fold) */}
      {customRoutines.length === 0 ? (
        <div
          className="hg-panel hg-between"
          style={{ padding: '11px 15px', flexWrap: 'wrap', gap: 10 }}
        >
          <div className="hg-row" style={{ gap: 8 }}>
            <Dumbbell size={16} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
            <span className="hg-text-sm hg-secondary">
              No custom routines yet — build your own split or clone any starter below.
            </span>
          </div>
          <button type="button" className="hg-btn hg-btn-ghost hg-btn-sm" onClick={openCreateModal}>
            <Plus size={14} /> Build Routine
          </button>
        </div>
      ) : (
        <section className="hg-panel">
          <div className="hg-panel-header">
            <h2 className="hg-panel-title">
              <Dumbbell size={18} style={{ color: 'var(--accent-gold)' }} />
              Custom Routines
              <span className="hg-badge hg-badge-muted">{customRoutines.length}</span>
            </h2>
            <button type="button" className="hg-btn hg-btn-sm hg-btn-ghost" onClick={openCreateModal}>
              <Plus size={14} /> New Routine
            </button>
          </div>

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
                    padding: 13,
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
                        {(routine.exercises || []).length} ex
                      </span>
                    </div>
                    <h3 className="font-display" style={{ fontSize: '1.02rem', fontWeight: 700 }}>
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

                  <div
                    className="hg-between"
                    style={{ gap: 6, paddingTop: 8, borderTop: '1px solid var(--border-steel)' }}
                  >
                    <button
                      type="button"
                      className="hg-btn hg-btn-primary hg-btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => onStartFromTemplate(routine.name, routine.exercises || [])}
                    >
                      <Play size={13} /> Start Workout
                    </button>
                    <div className="hg-row" style={{ gap: 5 }}>
                      <button
                        type="button"
                        className="hg-btn-icon"
                        onClick={() => openEditModal(routine)}
                        aria-label={`Edit ${routine.name}`}
                        title="Edit routine"
                      >
                        <Pencil size={14} />
                      </button>
                      {routineId &&
                        (isConfirming ? (
                          <button
                            type="button"
                            className="hg-btn hg-btn-danger hg-btn-sm"
                            onClick={() => {
                              onDeleteRoutine(routineId);
                              setConfirmDeleteId(null);
                            }}
                          >
                            Delete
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
                        ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 7 Starter Splits */}
      <section className="hg-panel">
        <div className="hg-panel-header">
          <h2 className="hg-panel-title">
            <Flame size={18} style={{ color: 'var(--accent-orange)' }} />
            Starter Splits
            <span className="hg-badge hg-badge-cyan">{STARTER_ROUTINES.length}</span>
          </h2>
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
                  padding: 13,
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
                  <h3
                    className="font-display"
                    style={{ fontSize: '1.04rem', fontWeight: 700, textTransform: 'uppercase' }}
                  >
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

                <div
                  className="hg-between"
                  style={{ gap: 6, paddingTop: 8, borderTop: '1px solid var(--border-steel)' }}
                >
                  <button
                    type="button"
                    className="hg-btn hg-btn-primary hg-btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onStartFromTemplate(tpl.name, tpl.exercises)}
                  >
                    <Play size={13} /> Start Workout
                  </button>
                  <button
                    type="button"
                    className="hg-btn-icon"
                    title="Clone to custom routine"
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
            Recent Sessions
          </h2>
          {recentWorkouts.length > 0 && (
            <span className="hg-badge hg-badge-muted">Last {recentWorkouts.length}</span>
          )}
        </div>

        {recentWorkouts.length === 0 ? (
          <p className="hg-muted hg-text-sm" style={{ margin: 0, textAlign: 'center', padding: '16px 8px' }}>
            No completed sessions yet. Start any split above to log your first workout.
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
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 170 }}>
                  <div className="hg-row-wrap" style={{ gap: 6 }}>
                    <strong className="font-display" style={{ fontSize: '0.96rem' }}>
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

                <div className="hg-row-wrap" style={{ gap: 5 }}>
                  <span className="hg-badge hg-badge-emerald">+{session.xpEarned} XP</span>
                  <span className="hg-badge hg-badge-cyan">+{session.bpEarned} BP</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <RoutineBuilderModal
        isOpen={builderOpen}
        initialRoutine={editingRoutine}
        unitDistance={fighter.unitDistance}
        onSave={onSaveRoutine}
        onClose={() => setBuilderOpen(false)}
      />
    </div>
  );
};
