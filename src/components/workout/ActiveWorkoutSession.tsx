import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  Search,
  SkipForward,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  ExerciseCatalogItem,
  ExerciseFormat,
  ExerciseSetLog,
  FighterProfile,
  LoggedExercise,
  SetTag,
  ExerciseModality,
  WorkoutSession,
} from '../../types/game';
import {
  EXERCISE_CATEGORIES,
  EXERCISE_LIBRARY,
  getLastExercisePerformance,
  getLastExerciseSessionMeta,
} from '../../data/exerciseLibrary';
import {
  estimateOneRepMax,
  formatDistance,
  formatModalityLabel,
  formatWeight,
  getHistoricalExercisePRs,
  toDistanceMiles,
  toWeightLbs,
} from '../../utils/progressionMath';
import { evaluateLiveSessionGate } from '../../utils/workoutHydration';
import { playRestCompleteChime, playSetPulse } from '../../utils/audioSynth';

interface ActiveWorkoutSessionProps {
  fighter: FighterProfile;
  routineName: string;
  exercises: LoggedExercise[];
  startedAtMs: number;
  pastWorkouts: WorkoutSession[];
  onUpdateDraft: (exercises: LoggedExercise[]) => void;
  onFinish: (durationSec: number, exercises: LoggedExercise[]) => void;
  onDiscard: () => void;
}

const SET_TAG_ORDER: SetTag[] = ['warmup', 'working', 'drop', 'failure'];
const SET_TAG_META: Record<SetTag, { short: string; label: string; color: string; bg: string }> = {
  warmup: { short: 'W', label: 'Warmup (excluded from working sets)', color: '#a8b5c8', bg: 'rgba(114, 130, 153, 0.2)' },
  working: { short: 'WK', label: 'Working set', color: '#34d399', bg: 'rgba(16, 185, 129, 0.18)' },
  drop: { short: 'DR', label: 'Drop set', color: '#fbbf24', bg: 'rgba(245, 158, 11, 0.2)' },
  failure: { short: 'FL', label: 'Failure set', color: '#fca5a5', bg: 'rgba(239, 68, 68, 0.22)' },
};

const REST_PRESETS = [30, 60, 90, 120, 180];

const DEFAULT_REST_BY_ID: Record<string, number> = EXERCISE_LIBRARY.reduce((acc, item) => {
  acc[item.id] = item.defaultRestSec;
  return acc;
}, {} as Record<string, number>);

function makeSetId(): string {
  return `set_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const rem = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function roundTo2(val: number): number {
  return Math.round(val * 100) / 100;
}

interface ScouterNumberInputProps {
  value: number;
  placeholder?: string;
  min?: number;
  step?: string;
  inputMode?: 'decimal' | 'numeric';
  ariaLabel: string;
  onCommit: (nextVal: number) => void;
}

const ScouterNumberInput: React.FC<ScouterNumberInputProps> = ({
  value,
  placeholder = '0',
  min = 0,
  step = 'any',
  inputMode = 'decimal',
  ariaLabel,
  onCommit,
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(value > 0 ? String(value) : '');

  useEffect(() => {
    if (!focused) {
      setDraft(value > 0 ? String(value) : '');
    }
  }, [value, focused]);

  return (
    <input
      type="number"
      inputMode={inputMode}
      enterKeyHint="done"
      min={min}
      step={step}
      aria-label={ariaLabel}
      placeholder={placeholder}
      className="hg-input font-mono"
      style={{
        minWidth: 0,
        minHeight: 40,
        padding: '6px 4px',
        textAlign: 'center',
        fontWeight: 700,
      }}
      value={focused ? draft : value > 0 ? String(value) : ''}
      onFocus={(e) => {
        setFocused(true);
        setDraft(value > 0 ? String(value) : '');
        e.target.select();
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw === '') {
          onCommit(0);
          return;
        }
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= min) {
          onCommit(parsed);
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = Number(draft);
        if (!Number.isFinite(parsed) || parsed < min) {
          onCommit(0);
        } else {
          onCommit(parsed);
        }
      }}
    />
  );
};

export const ActiveWorkoutSession: React.FC<ActiveWorkoutSessionProps> = ({
  fighter,
  routineName,
  exercises,
  startedAtMs,
  pastWorkouts,
  onUpdateDraft,
  onFinish,
  onDiscard,
}) => {
  const [elapsedSec, setElapsedSec] = useState(() =>
    Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000))
  );
  const [pulsingSetIds, setPulsingSetIds] = useState<Record<string, number>>({});
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExerciseCatalogItem['category']>('All');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customFormat, setCustomFormat] = useState<ExerciseFormat>('weighted');
  const [customCategory, setCustomCategory] = useState<ExerciseCatalogItem['category']>('Chest');
  const [customModality, setCustomModality] = useState<ExerciseModality>('weighted');
  const [customIsLeg, setCustomIsLeg] = useState<boolean>(false);

  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmLightFinish, setConfirmLightFinish] = useState(false);

  // Rest timer state backed by wall-clock target ms
  const [restActive, setRestActive] = useState(false);
  const [restPaused, setRestPaused] = useState(false);
  const [restDurationSec, setRestDurationSec] = useState(90);
  const [restRemainingSec, setRestRemainingSec] = useState(90);
  const [restCompleteFlash, setRestCompleteFlash] = useState(false);
  const restEndAtMsRef = useRef<number>(0);
  const restChimedRef = useRef(false);
  const mutedRef = useRef(fighter.soundMuted);
  mutedRef.current = fighter.soundMuted;

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [startedAtMs]);

  useEffect(() => {
    if (!restActive || restPaused) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((restEndAtMsRef.current - Date.now()) / 1000));
      setRestRemainingSec(rem);
      if (rem === 0 && !restChimedRef.current) {
        restChimedRef.current = true;
        setRestCompleteFlash(true);
        playRestCompleteChime(mutedRef.current);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [restActive, restPaused]);

  const startRestTimer = (seconds: number) => {
    const clean = Math.max(5, Math.min(600, Math.round(seconds)));
    setRestDurationSec(clean);
    setRestRemainingSec(clean);
    restEndAtMsRef.current = Date.now() + clean * 1000;
    restChimedRef.current = false;
    setRestCompleteFlash(false);
    setRestPaused(false);
    setRestActive(true);
  };

  const adjustRestTimer = (delta: number) => {
    if (restPaused) {
      const next = Math.max(0, Math.min(600, restRemainingSec + delta));
      setRestRemainingSec(next);
      setRestDurationSec((d) => Math.max(next, d));
      if (next > 0) setRestCompleteFlash(false);
      return;
    }
    const next = Math.max(0, Math.min(600, restRemainingSec + delta));
    setRestRemainingSec(next);
    restEndAtMsRef.current = Date.now() + next * 1000;
    if (next > 0) {
      restChimedRef.current = false;
      setRestCompleteFlash(false);
    }
  };

  const togglePauseRest = () => {
    if (!restActive) return;
    if (restPaused) {
      restEndAtMsRef.current = Date.now() + restRemainingSec * 1000;
      setRestPaused(false);
    } else {
      const rem = Math.max(0, Math.ceil((restEndAtMsRef.current - Date.now()) / 1000));
      setRestRemainingSec(rem);
      setRestPaused(true);
    }
  };

  const dismissRest = () => {
    setRestActive(false);
    setRestPaused(false);
    setRestCompleteFlash(false);
  };

  const historicalPRs = useMemo(
    () => getHistoricalExercisePRs(pastWorkouts),
    [pastWorkouts]
  );

  const liveProgress = useMemo(() => {
    let hasAnyPr = false;
    let totalCompletedSets = 0;
    for (const ex of exercises) {
      const prev = historicalPRs[ex.exerciseId];
      for (const s of ex.sets) {
        if (!s.completed) continue;
        totalCompletedSets += 1;
        if (s.tag === 'warmup' || !prev) continue;
        if (ex.modality === 'weighted' && s.weightLbs > 0 && s.reps > 0 && prev.best1RM > 0) {
          if (estimateOneRepMax(s.weightLbs, s.reps) > prev.best1RM) hasAnyPr = true;
        } else if (
          (ex.modality === 'cardio_distance' || ex.modality === 'cardio_timed') &&
          ((s.distanceMiles > prev.bestDistanceMiles && prev.bestDistanceMiles > 0) ||
            (s.durationSec > prev.bestDurationSec && prev.bestDurationSec > 0))
        ) {
          hasAnyPr = true;
        } else if (
          (ex.modality === 'static_hold' ||
            ex.modality === 'weighted_hold' ||
            ex.modality === 'mobility_yoga') &&
          s.durationSec > prev.bestDurationSec &&
          prev.bestDurationSec > 0
        ) {
          hasAnyPr = true;
        } else if (s.reps > prev.bestReps && prev.bestReps > 0) {
          hasAnyPr = true;
        }
      }
    }
    const gate = evaluateLiveSessionGate({ exercises, elapsedSec, hasAnyPr });
    return { ...gate, totalCompletedSets, hasAnyPr };
  }, [exercises, elapsedSec, historicalPRs]);

  const prevMetaByExercise = useMemo(() => {
    const map: Record<string, ReturnType<typeof getLastExerciseSessionMeta>> = {};
    for (const ex of exercises) {
      if (!map[ex.exerciseId]) {
        map[ex.exerciseId] = getLastExerciseSessionMeta(ex.exerciseId, pastWorkouts);
      }
    }
    return map;
  }, [exercises, pastWorkouts]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.equipment.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, categoryFilter]);

  const triggerPulse = (setId: string) => {
    setPulsingSetIds((prev) => ({ ...prev, [setId]: Date.now() }));
    window.setTimeout(() => {
      setPulsingSetIds((prev) => {
        const next = { ...prev };
        delete next[setId];
        return next;
      });
    }, 520);
  };

  const updateSet = (
    exIdx: number,
    setIdx: number,
    patch: Partial<ExerciseSetLog>
  ) => {
    const next = exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s, si) => (si === setIdx ? { ...s, ...patch } : s)),
      };
    });
    onUpdateDraft(next);
  };

  const toggleSetCompleted = (exIdx: number, setIdx: number) => {
    const ex = exercises[exIdx];
    const targetSet = ex?.sets[setIdx];
    if (!ex || !targetSet) return;
    const nextCompleted = !targetSet.completed;
    updateSet(exIdx, setIdx, { completed: nextCompleted });
    if (nextCompleted) {
      triggerPulse(targetSet.id);
      playSetPulse(fighter.soundMuted);
      const restSec =
        typeof ex.restSeconds === 'number' && Number.isFinite(ex.restSeconds) && ex.restSeconds >= 0
          ? ex.restSeconds
          : DEFAULT_REST_BY_ID[ex.exerciseId] ?? (ex.format === 'timed' ? 45 : 90);
      if (restSec > 0) startRestTimer(restSec);
    }
  };

  const cycleSetTag = (exIdx: number, setIdx: number) => {
    const cur = exercises[exIdx]?.sets[setIdx]?.tag ?? 'working';
    const nextTag = SET_TAG_ORDER[(SET_TAG_ORDER.indexOf(cur) + 1) % SET_TAG_ORDER.length];
    updateSet(exIdx, setIdx, { tag: nextTag });
  };

  const addSetToExercise = (exIdx: number) => {
    const ex = exercises[exIdx];
    if (!ex) return;
    const lastSet = ex.sets[ex.sets.length - 1];
    const prevPerf = getLastExercisePerformance(ex.exerciseId, pastWorkouts);
    const prevMatch = prevPerf[ex.sets.length] || prevPerf[prevPerf.length - 1];
    const newSet: ExerciseSetLog = {
      id: makeSetId(),
      tag: 'working',
      completed: false,
      weightLbs: lastSet?.weightLbs ?? prevMatch?.weightLbs ?? 0,
      reps: lastSet?.reps ?? prevMatch?.reps ?? (ex.format === 'weighted' || ex.format === 'bodyweight' ? 10 : 0),
      durationSec: lastSet?.durationSec ?? prevMatch?.durationSec ?? (ex.format === 'timed' ? 60 : ex.format === 'cardio' ? 1200 : 0),
      distanceMiles: lastSet?.distanceMiles ?? prevMatch?.distanceMiles ?? 0,
      rpe: 8,
    };
    const next = exercises.map((item, i) =>
      i === exIdx ? { ...item, sets: [...item.sets, newSet] } : item
    );
    onUpdateDraft(next);
  };

  const removeSetFromExercise = (exIdx: number, setIdx: number) => {
    const next = exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      if (ex.sets.length <= 1) return ex;
      return { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) };
    });
    onUpdateDraft(next);
  };

  const removeExercise = (exIdx: number) => {
    onUpdateDraft(exercises.filter((_, i) => i !== exIdx));
  };

  const appendExercise = (meta: {
    exerciseId: string;
    name: string;
    category: string;
    format: ExerciseFormat;
    modality: ExerciseModality;
    isLegExercise: boolean;
    defaultReps: number;
    defaultDurationSec: number;
    defaultDistanceMiles: number;
  }) => {
    const prevPerf = getLastExercisePerformance(meta.exerciseId, pastWorkouts);
    const setCount = meta.format === 'cardio' ? 1 : 3;
    const sets: ExerciseSetLog[] = Array.from({ length: setCount }, (_, idx) => {
      const ref = prevPerf[idx] || prevPerf[prevPerf.length - 1];
      return {
        id: makeSetId(),
        tag: 'working',
        completed: false,
        weightLbs: ref?.weightLbs ?? 0,
        reps: ref?.reps ?? meta.defaultReps,
        durationSec: ref?.durationSec ?? meta.defaultDurationSec,
        distanceMiles: ref?.distanceMiles ?? meta.defaultDistanceMiles,
        rpe: 8,
      };
    });
    const newEx: LoggedExercise = {
      exerciseId: meta.exerciseId,
      name: meta.name,
      category: meta.category,
      format: meta.format,
      modality: meta.modality,
      isLegExercise: meta.isLegExercise,
      sets,
    };
    onUpdateDraft([...exercises, newEx]);
    setShowAddDrawer(false);
    setShowCustomForm(false);
    setSearchQuery('');
  };

  const handleAddCatalogExercise = (item: ExerciseCatalogItem) => {
    appendExercise({
      exerciseId: item.id,
      name: item.name,
      category: item.category,
      format: item.format,
      modality: item.modality,
      isLegExercise: item.isLegExercise,
      defaultReps: item.defaultReps,
      defaultDurationSec: item.defaultDurationSec,
      defaultDistanceMiles: item.defaultDistanceMiles,
    });
  };

  const handleAddCustomExercise = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 28);
    appendExercise({
      exerciseId: `custom_${slug || 'move'}_${Date.now().toString(36).slice(-4)}`,
      name: trimmed.slice(0, 50),
      category: customCategory,
      format: customFormat,
      modality: customModality,
      isLegExercise: customIsLeg || customCategory === 'Legs',
      defaultReps: customFormat === 'weighted' || customFormat === 'bodyweight' ? 10 : 0,
      defaultDurationSec: customFormat === 'timed' ? 60 : customFormat === 'cardio' ? 1200 : 0,
      defaultDistanceMiles: customFormat === 'cardio' ? 2 : 0,
    });
    setCustomName('');
  };

  const handleFinishClick = () => {
    if (!liveProgress.isValid && !confirmLightFinish) {
      setConfirmLightFinish(true);
      return;
    }
    setConfirmLightFinish(false);
    onFinish(elapsedSec, exercises);
  };

  const formatPrevSummary = (format: ExerciseFormat, prev?: ExerciseSetLog): string => {
    if (!prev) return '—';
    if (format === 'weighted') {
      const w = formatWeight(prev.weightLbs, fighter.unitWeight);
      return `${w}×${prev.reps}`;
    }
    if (format === 'bodyweight') {
      return prev.weightLbs > 0
        ? `+${formatWeight(prev.weightLbs, fighter.unitWeight)}×${prev.reps}`
        : `${prev.reps}r`;
    }
    if (format === 'timed') {
      return `${prev.durationSec}s`;
    }
    const mins = Math.round((prev.durationSec / 60) * 10) / 10;
    return prev.distanceMiles > 0
      ? `${mins}m·${formatDistance(prev.distanceMiles, fighter.unitDistance)}${fighter.unitDistance}`
      : `${mins}m`;
  };

  const restProgressPct =
    restDurationSec > 0
      ? Math.max(0, Math.min(100, ((restDurationSec - restRemainingSec) / restDurationSec) * 100))
      : 100;

  return (
    <div className="hg-col" style={{ gap: 12, paddingBottom: restActive ? 116 : 20 }}>
      {/* Sticky Scouter Session Bar */}
      <div
        className="hg-panel"
        style={{
          position: 'sticky',
          top: 'calc(var(--topbar-height) + env(safe-area-inset-top, 0px) + 6px)',
          zIndex: 30,
          padding: '10px 12px',
          background: 'rgba(13, 18, 26, 0.96)',
          backdropFilter: 'blur(10px)',
          borderColor: liveProgress.isValid ? 'var(--accent-emerald)' : 'var(--ink-hard)',
        }}
      >
        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div className="hg-row-wrap" style={{ gap: 7 }}>
              <span
                className="font-display"
                style={{ fontSize: '1.05rem', fontWeight: 700, textTransform: 'uppercase' }}
              >
                {routineName || 'Freestyle Session'}
              </span>
              <span
                className="hg-stat-chip"
                style={{ color: 'var(--accent-gold)', padding: '3px 8px' }}
              >
                <Clock size={13} /> {formatClock(elapsedSec)}
              </span>
            </div>
            <div className="hg-row-wrap" style={{ gap: 5, marginTop: 4 }}>
              {liveProgress.prPromoted ? (
                <span className="hg-badge hg-badge-amber">
                  <Sparkles size={11} /> PR Auto-Promotion Ready
                </span>
              ) : liveProgress.isValid ? (
                <span className="hg-badge hg-badge-emerald">
                  <CheckCircle2 size={11} /> Qualified ({liveProgress.workingSets} sets
                  {liveProgress.cardioMinutes > 0 ? ` · ${liveProgress.cardioMinutes}m cardio` : ''}
                  {liveProgress.mobilityMinutes > 0 ? ` · ${liveProgress.mobilityMinutes}m mob` : ''}
                  {liveProgress.passesMixedGate && !liveProgress.passesSingleModality ? ' · 15m mixed' : ''})
                </span>
              ) : (
                <span className="hg-badge hg-badge-red">
                  No XP/BP · {liveProgress.workingSets}/3 sets · {Math.floor(elapsedSec / 60)}/15m mixed
                  {liveProgress.cardioMinutes > 0 ? ` · ${liveProgress.cardioMinutes}/10m cardio` : ''}
                  {liveProgress.mobilityMinutes > 0 ? ` · ${liveProgress.mobilityMinutes}/10m mob` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="hg-row-wrap" style={{ gap: 6 }}>
            {confirmDiscard ? (
              <div className="hg-row" style={{ gap: 4 }}>
                <button type="button" className="hg-btn hg-btn-danger hg-btn-sm" onClick={onDiscard}>
                  Discard
                </button>
                <button
                  type="button"
                  className="hg-btn hg-btn-ghost hg-btn-sm"
                  onClick={() => setConfirmDiscard(false)}
                >
                  Keep
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="hg-btn-icon"
                aria-label="Discard workout"
                title="Discard workout"
                onClick={() => {
                  setConfirmDiscard(true);
                  setConfirmLightFinish(false);
                }}
              >
                <Trash2 size={15} />
              </button>
            )}

            <button
              type="button"
              className="hg-btn hg-btn-cyan hg-btn-sm"
              onClick={() => setShowAddDrawer((v) => !v)}
            >
              <Plus size={14} /> Add Exercise
            </button>

            <button
              type="button"
              className="hg-btn hg-btn-emerald hg-btn-sm"
              onClick={handleFinishClick}
            >
              <Check size={14} /> {confirmLightFinish ? 'Log Light?' : 'Finish Workout'}
            </button>
          </div>
        </div>

        {confirmLightFinish && !liveProgress.isValid && (
          <div
            className="hg-between"
            style={{
              marginTop: 8,
              padding: '8px 10px',
              background: '#2b1e07',
              border: '1px solid var(--accent-amber)',
              borderRadius: 6,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span className="hg-text-xs" style={{ color: '#fde68a' }}>
              Below session gate (3 sets, 10m/1km cardio, 10m mobility, 15m mixed, or 1 PR) — logs as <strong>No XP/BP</strong> and Rust timer stays active.
            </span>
            <button
              type="button"
              className="hg-btn hg-btn-ghost hg-btn-sm"
              onClick={() => setConfirmLightFinish(false)}
            >
              Keep Logging
            </button>
          </div>
        )}
      </div>

      {/* Inline Add Exercise Drawer */}
      {showAddDrawer && (
        <div
          className="hg-panel anim-slam-in"
          style={{ borderColor: 'var(--accent-sky)' }}
        >
          <div className="hg-panel-header" style={{ marginBottom: 10 }}>
            <h3 className="hg-panel-title">
              <Plus size={16} style={{ color: 'var(--accent-sky)' }} />
              Add Exercise
            </h3>
            <div className="hg-row" style={{ gap: 6 }}>
              <button
                type="button"
                className={`hg-btn hg-btn-sm ${showCustomForm ? 'hg-btn-ghost' : 'hg-btn-primary'}`}
                onClick={() => setShowCustomForm((v) => !v)}
              >
                <Sparkles size={13} /> {showCustomForm ? 'Library' : 'Custom'}
              </button>
              <button
                type="button"
                className="hg-btn-icon"
                onClick={() => setShowAddDrawer(false)}
                aria-label="Close add exercise drawer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {showCustomForm ? (
            <div className="hg-col" style={{ gap: 10 }}>
              <div className="hg-grid-2">
                <input
                  type="text"
                  className="hg-input"
                  placeholder="Exercise name (e.g. Sled Push)"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                />
                <select
                  className="hg-select"
                  value={customFormat}
                  onChange={(e) => setCustomFormat(e.target.value as ExerciseFormat)}
                >
                  <option value="weighted">Weighted</option>
                  <option value="bodyweight">Bodyweight</option>
                  <option value="timed">Timed Hold</option>
                  <option value="cardio">Cardio</option>
                </select>
                <select
                  className="hg-select"
                  value={customCategory}
                  onChange={(e) =>
                    setCustomCategory(e.target.value as ExerciseCatalogItem['category'])
                  }
                >
                  {EXERCISE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  className="hg-select"
                  value={customModality}
                  onChange={(e) => setCustomModality(e.target.value as ExerciseModality)}
                >
                  <option value="weighted">Weighted</option>
                  <option value="bodyweight">Bodyweight</option>
                  <option value="static_hold">Static Hold</option>
                  <option value="weighted_hold">Weighted Hold</option>
                  <option value="cardio_distance">Cardio (Dist)</option>
                  <option value="cardio_timed">Cardio (Timed)</option>
                  <option value="mobility_yoga">Mobility / Yoga</option>
                </select>
                <label className="hg-row hg-text-xs" style={{ gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={customIsLeg}
                    onChange={(e) => setCustomIsLeg(e.target.checked)}
                  />
                  Leg Exercise (+50% SPD)
                </label>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="hg-btn hg-btn-emerald hg-btn-sm"
                  disabled={!customName.trim()}
                  onClick={handleAddCustomExercise}
                >
                  <Plus size={14} /> Add Exercise
                </button>
              </div>
            </div>
          ) : (
            <>
              <div style={{ position: 'relative', marginBottom: 8 }}>
                <Search
                  size={15}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
                <input
                  type="search"
                  enterKeyHint="search"
                  className="hg-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Search exercises..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="hg-pill-strip" style={{ marginBottom: 10 }}>
                {(['All', ...EXERCISE_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`hg-badge ${
                      categoryFilter === cat ? 'hg-badge-amber' : 'hg-badge-muted'
                    }`}
                    style={{ cursor: 'pointer', padding: '5px 10px' }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div
                style={{
                  maxHeight: 220,
                  overflowY: 'auto',
                  overscrollBehavior: 'contain',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: 6,
                }}
              >
                {filteredCatalog.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAddCatalogExercise(item)}
                    style={{
                      minHeight: 44,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      textAlign: 'left',
                      padding: '8px 10px',
                      background: 'var(--bg-input)',
                      border: '2px solid var(--ink-hard)',
                      borderRadius: 6,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.86rem',
                          fontWeight: 700,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.name}
                      </div>
                      <div className="font-mono hg-text-xs hg-muted">
                        {item.category} · {item.format}
                      </div>
                    </div>
                    <Plus size={15} style={{ color: 'var(--accent-sky)', flexShrink: 0 }} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Exercise Logging Cards */}
      {exercises.length === 0 ? (
        <div
          className="hg-panel"
          style={{ textAlign: 'center', padding: '32px 16px' }}
        >
          <p className="font-display" style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 6 }}>
            No Exercises Queued
          </p>
          <p className="hg-secondary hg-text-sm" style={{ margin: '0 0 14px' }}>
            Add an exercise from the library or create a custom movement to start logging sets.
          </p>
          <button
            type="button"
            className="hg-btn hg-btn-cyan"
            onClick={() => setShowAddDrawer(true)}
          >
            <Plus size={16} /> Add Exercise
          </button>
        </div>
      ) : (
        exercises.map((ex, exIdx) => {
          const prevMeta = prevMetaByExercise[ex.exerciseId];
          const prevDateLabel = prevMeta
            ? new Date(prevMeta.completedAtMs).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })
            : null;
          const gridClass =
            ex.format === 'timed' ? 'hg-set-grid hg-set-grid--timed' : 'hg-set-grid';

          return (
            <section
              key={`${ex.exerciseId}-${exIdx}`}
              className="hg-panel"
              style={{ padding: '13px 11px' }}
            >
              <div className="hg-between" style={{ gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0 }}>
                  <div className="hg-row-wrap" style={{ gap: 6 }}>
                    <h2 className="font-display" style={{ fontSize: '1.06rem', fontWeight: 700 }}>
                      {ex.name}
                    </h2>
                    <span className="hg-badge hg-badge-cyan">
                      {formatModalityLabel(ex.modality)}
                      {ex.isLegExercise ? ' · LEG' : ''}
                    </span>
                  </div>
                  <div className="font-mono hg-text-xs hg-muted" style={{ marginTop: 2 }}>
                    {ex.category} · {ex.format}
                    {prevMeta ? ` · Prev ${prevDateLabel}` : ''}
                  </div>
                </div>
                <div className="hg-row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="hg-btn-icon"
                    title="Start rest timer"
                    onClick={() =>
                      startRestTimer(DEFAULT_REST_BY_ID[ex.exerciseId] ?? (ex.format === 'timed' ? 45 : 90))
                    }
                    aria-label={`Start rest timer for ${ex.name}`}
                  >
                    <Timer size={15} />
                  </button>
                  <button
                    type="button"
                    className="hg-btn-icon"
                    title="Remove exercise"
                    onClick={() => removeExercise(exIdx)}
                    aria-label={`Remove ${ex.name}`}
                    style={{ color: '#fca5a5' }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* Column headers */}
              <div
                className={`${gridClass} font-mono hg-text-xs hg-muted`}
                style={{
                  padding: '0 3px 5px',
                  textTransform: 'uppercase',
                }}
              >
                <span>Tag</span>
                <span>Prev</span>
                {ex.format === 'weighted' && (
                  <>
                    <span style={{ textAlign: 'center' }}>{fighter.unitWeight}</span>
                    <span style={{ textAlign: 'center' }}>Reps</span>
                  </>
                )}
                {ex.format === 'bodyweight' && (
                  <>
                    <span style={{ textAlign: 'center' }}>+{fighter.unitWeight}</span>
                    <span style={{ textAlign: 'center' }}>Reps</span>
                  </>
                )}
                {ex.format === 'timed' && <span style={{ textAlign: 'center' }}>Sec</span>}
                {ex.format === 'cardio' && (
                  <>
                    <span style={{ textAlign: 'center' }}>Min</span>
                    <span style={{ textAlign: 'center' }}>{fighter.unitDistance}</span>
                  </>
                )}
                <span style={{ textAlign: 'center' }}>Done</span>
                <span />
              </div>

              {/* Set rows */}
              <div className="hg-col" style={{ gap: 6 }}>
                {ex.sets.map((s, setIdx) => {
                  const tagMeta = SET_TAG_META[s.tag];
                  const prevSet = prevMeta?.sets[setIdx];
                  const isPulsing = Boolean(pulsingSetIds[s.id]);
                  const weightDisplay =
                    s.weightLbs > 0 ? Number(formatWeight(s.weightLbs, fighter.unitWeight)) : 0;
                  const distDisplay =
                    s.distanceMiles > 0
                      ? Number(formatDistance(s.distanceMiles, fighter.unitDistance))
                      : 0;
                  const minsDisplay =
                    s.durationSec > 0 ? Math.round((s.durationSec / 60) * 10) / 10 : 0;

                  return (
                    <div
                      key={s.id}
                      className={`${gridClass}${isPulsing ? ' anim-set-pulse' : ''}`}
                      style={{
                        padding: '5px 4px',
                        borderRadius: 8,
                        border: s.completed
                          ? '2px solid rgba(52, 211, 153, 0.55)'
                          : '2px solid var(--ink-hard)',
                        background: s.completed
                          ? 'rgba(16, 185, 129, 0.1)'
                          : 'var(--bg-input)',
                        transition: 'background-color 150ms var(--ease-out), border-color 150ms var(--ease-out)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => cycleSetTag(exIdx, setIdx)}
                        title={`${tagMeta.label} — tap to cycle`}
                        aria-label={`Set ${setIdx + 1} tag: ${s.tag}. Tap to cycle`}
                        className="font-mono"
                        style={{
                          height: 40,
                          borderRadius: 6,
                          border: '2px solid var(--ink-hard)',
                          background: tagMeta.bg,
                          color: tagMeta.color,
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          padding: 0,
                        }}
                      >
                        {tagMeta.short}
                      </button>

                      <span
                        className="font-mono hg-text-xs hg-muted"
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={formatPrevSummary(ex.format, prevSet)}
                      >
                        {formatPrevSummary(ex.format, prevSet)}
                      </span>

                      {ex.format === 'weighted' && (
                        <>
                          <ScouterNumberInput
                            value={weightDisplay}
                            inputMode="decimal"
                            placeholder={prevSet ? formatWeight(prevSet.weightLbs, fighter.unitWeight) : '0'}
                            ariaLabel={`${ex.name} set ${setIdx + 1} weight in ${fighter.unitWeight}`}
                            onCommit={(val) =>
                              updateSet(exIdx, setIdx, {
                                weightLbs: Math.max(0, toWeightLbs(val, fighter.unitWeight)),
                              })
                            }
                          />
                          <ScouterNumberInput
                            value={s.reps}
                            step="1"
                            inputMode="numeric"
                            placeholder={prevSet ? String(prevSet.reps) : '0'}
                            ariaLabel={`${ex.name} set ${setIdx + 1} reps`}
                            onCommit={(val) =>
                              updateSet(exIdx, setIdx, { reps: Math.max(0, Math.round(val)) })
                            }
                          />
                        </>
                      )}

                      {ex.format === 'bodyweight' && (
                        <>
                          <ScouterNumberInput
                            value={weightDisplay}
                            inputMode="decimal"
                            placeholder="BW"
                            ariaLabel={`${ex.name} set ${setIdx + 1} added weight in ${fighter.unitWeight}`}
                            onCommit={(val) =>
                              updateSet(exIdx, setIdx, {
                                weightLbs: Math.max(0, toWeightLbs(val, fighter.unitWeight)),
                              })
                            }
                          />
                          <ScouterNumberInput
                            value={s.reps}
                            step="1"
                            inputMode="numeric"
                            placeholder={prevSet ? String(prevSet.reps) : '0'}
                            ariaLabel={`${ex.name} set ${setIdx + 1} reps`}
                            onCommit={(val) =>
                              updateSet(exIdx, setIdx, { reps: Math.max(0, Math.round(val)) })
                            }
                          />
                        </>
                      )}

                      {ex.format === 'timed' && (
                        <ScouterNumberInput
                          value={s.durationSec}
                          step="1"
                          inputMode="numeric"
                          placeholder={prevSet ? String(prevSet.durationSec) : '60'}
                          ariaLabel={`${ex.name} set ${setIdx + 1} duration seconds`}
                          onCommit={(val) =>
                            updateSet(exIdx, setIdx, { durationSec: Math.max(0, Math.round(val)) })
                          }
                        />
                      )}

                      {ex.format === 'cardio' && (
                        <>
                          <ScouterNumberInput
                            value={minsDisplay}
                            inputMode="decimal"
                            placeholder={prevSet ? String(Math.round(prevSet.durationSec / 60)) : '20'}
                            ariaLabel={`${ex.name} set ${setIdx + 1} duration minutes`}
                            onCommit={(val) =>
                              updateSet(exIdx, setIdx, {
                                durationSec: Math.max(0, Math.round(val * 60)),
                              })
                            }
                          />
                          <ScouterNumberInput
                            value={distDisplay}
                            inputMode="decimal"
                            placeholder={prevSet ? formatDistance(prevSet.distanceMiles, fighter.unitDistance) : '0'}
                            ariaLabel={`${ex.name} set ${setIdx + 1} distance in ${fighter.unitDistance}`}
                            onCommit={(val) =>
                              updateSet(exIdx, setIdx, {
                                distanceMiles: Math.max(
                                  0,
                                  roundTo2(toDistanceMiles(val, fighter.unitDistance))
                                ),
                              })
                            }
                          />
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleSetCompleted(exIdx, setIdx)}
                        aria-label={`Mark ${ex.name} set ${setIdx + 1} ${
                          s.completed ? 'incomplete' : 'complete'
                        }`}
                        style={{
                          height: 44,
                          width: 44,
                          borderRadius: 6,
                          border: '2px solid var(--ink-hard)',
                          background: s.completed
                            ? 'linear-gradient(180deg, #34d399 0%, #10b981 100%)'
                            : 'var(--bg-panel-elev)',
                          color: s.completed ? 'var(--ink-hard)' : 'var(--text-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 2px 0 var(--ink-hard)',
                        }}
                      >
                        <Check size={18} strokeWidth={3} />
                      </button>

                      <button
                        type="button"
                        onClick={() => removeSetFromExercise(exIdx, setIdx)}
                        disabled={ex.sets.length <= 1}
                        aria-label={`Delete set ${setIdx + 1}`}
                        style={{
                          height: 36,
                          width: '100%',
                          border: 'none',
                          background: 'transparent',
                          color: ex.sets.length <= 1 ? 'var(--border-steel)' : 'var(--text-muted)',
                          opacity: ex.sets.length <= 1 ? 0.35 : 0.75,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: ex.sets.length <= 1 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="hg-btn hg-btn-ghost hg-btn-sm"
                  style={{ width: '100%' }}
                  onClick={() => addSetToExercise(exIdx)}
                >
                  <Plus size={14} /> Add Set
                </button>
              </div>
            </section>
          );
        })
      )}

      {/* Floating Rest Timer Bar (Audit Fix #3: .hg-rest-bar handles 960px desktop bottom: 24px & transform-safe centering) */}
      {restActive && (
        <div
          className={`hg-rest-bar anim-slam-in${restCompleteFlash ? ' is-ready' : ''}`}
          role="region"
          aria-label="Rest timer"
        >
          <div className="hg-between" style={{ gap: 8, flexWrap: 'wrap' }}>
            <div className="hg-row" style={{ gap: 8 }}>
              <Timer
                size={18}
                style={{
                  color: restCompleteFlash ? 'var(--accent-emerald-bright)' : 'var(--accent-gold)',
                  flexShrink: 0,
                }}
              />
              <div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: '1.18rem',
                    fontWeight: 800,
                    lineHeight: 1.05,
                    color: restCompleteFlash ? 'var(--accent-emerald-bright)' : 'var(--text-primary)',
                  }}
                >
                  {restCompleteFlash ? 'READY' : formatClock(restRemainingSec)}
                </div>
                <div className="font-mono hg-text-xs hg-muted">
                  {restCompleteFlash ? 'Next set ready' : restPaused ? 'PAUSED' : 'REST'}
                </div>
              </div>
            </div>

            <div className="hg-row" style={{ gap: 5 }}>
              <button
                type="button"
                className="hg-btn hg-btn-ghost hg-btn-sm"
                style={{ padding: '5px 9px' }}
                onClick={() => adjustRestTimer(-15)}
              >
                -15s
              </button>
              <button
                type="button"
                className="hg-btn hg-btn-ghost hg-btn-sm"
                style={{ padding: '5px 9px' }}
                onClick={() => adjustRestTimer(15)}
              >
                +15s
              </button>
              <button
                type="button"
                className="hg-btn hg-btn-cyan hg-btn-sm"
                style={{ padding: '5px 10px' }}
                onClick={togglePauseRest}
                aria-label={restPaused ? 'Resume rest timer' : 'Pause rest timer'}
              >
                {restPaused ? <Play size={14} /> : <Pause size={14} />}
              </button>
              <button
                type="button"
                className="hg-btn hg-btn-ghost hg-btn-sm"
                style={{ padding: '5px 9px' }}
                onClick={dismissRest}
                aria-label="Skip rest timer"
              >
                <SkipForward size={13} /> Skip
              </button>
            </div>
          </div>

          <div className="hg-bar-track" style={{ height: 5, marginTop: 7 }}>
            <div
              className="hg-bar-fill"
              style={{
                width: `${restProgressPct}%`,
                background: restCompleteFlash
                  ? 'linear-gradient(90deg, #10b981, #34d399)'
                  : 'linear-gradient(90deg, #f59e0b, #fbbf24)',
              }}
            />
          </div>

          <div className="hg-pill-strip" style={{ marginTop: 6 }}>
            {REST_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => startRestTimer(preset)}
                className={`hg-badge ${
                  restDurationSec === preset ? 'hg-badge-amber' : 'hg-badge-muted'
                }`}
                style={{ cursor: 'pointer', padding: '4px 9px' }}
              >
                {preset}s
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
