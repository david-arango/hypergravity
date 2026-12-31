import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CustomRoutine,
  ExerciseCatalogItem,
  ExerciseFormat,
  ExerciseModality,
  RoutineCategory,
  RoutineExerciseTemplate,
  UnitDistance,
} from '../../types/game';
import {
  EXERCISE_CATEGORIES,
  EXERCISE_LIBRARY,
  buildRoutineExerciseFromCatalog,
} from '../../data/exerciseLibrary';
import { formatDistance, formatModalityLabel, toDistanceMiles } from '../../utils/progressionMath';

interface RoutineBuilderModalProps {
  isOpen: boolean;
  initialRoutine?: CustomRoutine | null;
  unitDistance?: UnitDistance;
  onSave: (routine: {
    id?: string;
    name: string;
    category: RoutineCategory;
    notes: string;
    exercises: RoutineExerciseTemplate[];
  }) => Promise<void> | void;
  onClose: () => void;
}

const ROUTINE_CATEGORIES: { value: RoutineCategory; label: string }[] = [
  { value: 'push', label: 'Push' },
  { value: 'pull', label: 'Pull' },
  { value: 'legs', label: 'Legs' },
  { value: 'upper', label: 'Upper' },
  { value: 'lower', label: 'Lower' },
  { value: 'full_body', label: 'Full Body' },
  { value: 'conditioning', label: 'Conditioning' },
  { value: 'custom', label: 'Custom' },
];

const FORMAT_OPTIONS: { value: ExerciseFormat; label: string }[] = [
  { value: 'weighted', label: 'Weighted (load × reps)' },
  { value: 'bodyweight', label: 'Bodyweight (reps + opt. load)' },
  { value: 'timed', label: 'Timed Hold (seconds)' },
  { value: 'cardio', label: 'Cardio (min + distance)' },
];

function makeCustomExerciseId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  return `custom_${slug || 'move'}_${Date.now().toString(36).slice(-4)}`;
}

export const RoutineBuilderModal: React.FC<RoutineBuilderModalProps> = ({
  isOpen,
  initialRoutine,
  unitDistance = 'mi',
  onSave,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<RoutineCategory>('custom');
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<RoutineExerciseTemplate[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExerciseCatalogItem['category']>('All');
  const [showCustomForm, setShowCustomForm] = useState(false);

  const [customName, setCustomName] = useState('');
  const [customFormat, setCustomFormat] = useState<ExerciseFormat>('weighted');
  const [customCategory, setCustomCategory] = useState<ExerciseCatalogItem['category']>('Chest');
  const [customModality, setCustomModality] = useState<ExerciseModality>('weighted');
  const [customIsLeg, setCustomIsLeg] = useState<boolean>(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName(initialRoutine?.name ?? '');
    setCategory(initialRoutine?.category ?? 'custom');
    setNotes(initialRoutine?.notes ?? '');
    setExercises(
      initialRoutine?.exercises
        ? initialRoutine.exercises.map((ex) => ({ ...ex }))
        : []
    );
    setSearchQuery('');
    setCategoryFilter('All');
    setShowCustomForm(false);
    setCustomName('');
    setCustomFormat('weighted');
    setCustomCategory('Chest');
    setCustomModality('weighted');
    setCustomIsLeg(false);
    setErrorMsg('');
    setIsSaving(false);
  }, [isOpen, initialRoutine]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((item) => {
      const catOk = categoryFilter === 'All' || item.category === categoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.equipment.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, categoryFilter]);

  if (!isOpen) return null;

  const handleAddFromCatalog = (item: ExerciseCatalogItem) => {
    setExercises((prev) => [...prev, buildRoutineExerciseFromCatalog(item)]);
    setErrorMsg('');
  };

  const handleAddCustomExercise = () => {
    const trimmed = customName.trim();
    if (!trimmed) {
      setErrorMsg('Enter a name for your custom exercise.');
      return;
    }
    const newEx: RoutineExerciseTemplate = {
      exerciseId: makeCustomExerciseId(trimmed),
      name: trimmed.slice(0, 50),
      category: customCategory,
      format: customFormat,
      modality: customModality,
      isLegExercise: customIsLeg || customCategory === 'Legs',
      targetSets: customFormat === 'cardio' ? 1 : 3,
      targetReps: customFormat === 'weighted' || customFormat === 'bodyweight' ? 10 : 0,
      targetDurationSec: customFormat === 'timed' ? 60 : customFormat === 'cardio' ? 1200 : 0,
      targetDistanceMiles: customFormat === 'cardio' ? 2 : 0,
      restSeconds: customFormat === 'timed' ? 45 : customFormat === 'cardio' ? 60 : 90,
    };
    setExercises((prev) => [...prev, newEx]);
    setCustomName('');
    setShowCustomForm(false);
    setErrorMsg('');
  };

  const handleUpdateExercise = (
    idx: number,
    patch: Partial<RoutineExerciseTemplate>
  ) => {
    setExercises((prev) =>
      prev.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex))
    );
  };

  const handleMoveExercise = (idx: number, dir: -1 | 1) => {
    setExercises((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleRemoveExercise = (idx: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setErrorMsg('Routine name is required.');
      return;
    }
    if (exercises.length === 0) {
      setErrorMsg('Add at least one exercise to save this routine.');
      return;
    }
    setErrorMsg('');
    setIsSaving(true);
    try {
      await onSave({
        id: initialRoutine?.id,
        name: cleanName.slice(0, 60),
        category,
        notes: notes.trim().slice(0, 220),
        exercises,
      });
      onClose();
    } catch {
      setErrorMsg('Could not save routine. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="hg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={initialRoutine?.id ? 'Edit Routine' : 'New Routine'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="hg-modal anim-slam-in"
        style={{ maxWidth: 800, display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div className="hg-panel-header" style={{ marginBottom: 0 }}>
          <div>
            <span className="hg-section-kicker">Routine Builder</span>
            <h2 className="hg-panel-title" style={{ marginTop: 2 }}>
              {initialRoutine?.id ? 'Edit Routine' : 'New Routine'}
            </h2>
          </div>
          <button
            type="button"
            className="hg-btn-icon"
            onClick={onClose}
            aria-label="Close routine builder"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="hg-col" style={{ gap: 13 }}>
          <div className="hg-grid-2">
            <label className="hg-col" style={{ gap: 5 }}>
              <span className="hg-text-xs font-mono hg-secondary" style={{ textTransform: 'uppercase' }}>
                Routine Name
              </span>
              <input
                type="text"
                className="hg-input"
                placeholder="e.g. Heavy Chest & Core"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="hg-col" style={{ gap: 5 }}>
              <span className="hg-text-xs font-mono hg-secondary" style={{ textTransform: 'uppercase' }}>
                Category
              </span>
              <select
                className="hg-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as RoutineCategory)}
              >
                {ROUTINE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="hg-col" style={{ gap: 5 }}>
            <span className="hg-text-xs font-mono hg-secondary" style={{ textTransform: 'uppercase' }}>
              Notes (optional)
            </span>
            <input
              type="text"
              className="hg-input"
              placeholder="Tempo cues, progression goal..."
              value={notes}
              maxLength={220}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          {/* Selected exercises */}
          <div
            style={{
              background: 'var(--bg-input)',
              border: '2px solid var(--ink-hard)',
              borderRadius: 'var(--radius-md)',
              padding: 12,
            }}
          >
            <div className="hg-between" style={{ marginBottom: 10 }}>
              <span className="font-display" style={{ fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase' }}>
                Exercises ({exercises.length})
              </span>
              <span className="hg-text-xs font-mono hg-muted">
                Targets & rest
              </span>
            </div>

            {exercises.length === 0 ? (
              <div
                className="hg-muted hg-text-sm"
                style={{
                  textAlign: 'center',
                  padding: '14px 8px',
                  border: '1px dashed var(--border-steel)',
                  borderRadius: 6,
                }}
              >
                Select exercises from the library below or add a custom exercise.
              </div>
            ) : (
              <div className="hg-col" style={{ gap: 8 }}>
                {exercises.map((ex, idx) => {
                  const displayDist = Number(
                    formatDistance(ex.targetDistanceMiles, unitDistance)
                  );
                  return (
                    <div
                      key={`${ex.exerciseId}-${idx}`}
                      style={{
                        background: 'var(--bg-panel)',
                        border: '2px solid var(--ink-hard)',
                        borderRadius: 8,
                        padding: 10,
                      }}
                    >
                      <div className="hg-between" style={{ flexWrap: 'wrap', marginBottom: 8 }}>
                        <div className="hg-row-wrap" style={{ gap: 6 }}>
                          <span className="font-mono hg-text-xs hg-muted">#{idx + 1}</span>
                          <strong style={{ fontSize: '0.92rem' }}>{ex.name}</strong>
                          <span className="hg-badge hg-badge-cyan">
                            {formatModalityLabel(ex.modality)}
                          </span>
                          <span className="hg-badge hg-badge-muted">{ex.format}</span>
                        </div>
                        <div className="hg-row" style={{ gap: 4 }}>
                          <button
                            type="button"
                            className="hg-btn-icon"
                            disabled={idx === 0}
                            onClick={() => handleMoveExercise(idx, -1)}
                            aria-label={`Move ${ex.name} up`}
                            style={{ opacity: idx === 0 ? 0.35 : 1 }}
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="hg-btn-icon"
                            disabled={idx === exercises.length - 1}
                            onClick={() => handleMoveExercise(idx, 1)}
                            aria-label={`Move ${ex.name} down`}
                            style={{ opacity: idx === exercises.length - 1 ? 0.35 : 1 }}
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="hg-btn-icon"
                            onClick={() => handleRemoveExercise(idx)}
                            aria-label={`Remove ${ex.name}`}
                            style={{ color: '#fca5a5' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(108px, 1fr))',
                          gap: 8,
                        }}
                      >
                        <label className="hg-col" style={{ gap: 3 }}>
                          <span className="font-mono hg-text-xs hg-muted">MODALITY</span>
                          <select
                            className="hg-select"
                            style={{ minHeight: 38, padding: '4px 6px', fontSize: '0.76rem' }}
                            value={ex.modality}
                            onChange={(e) =>
                              handleUpdateExercise(idx, {
                                modality: e.target.value as ExerciseModality,
                              })
                            }
                          >
                            <option value="weighted">Weighted</option>
                            <option value="bodyweight">Bodyweight</option>
                            <option value="static_hold">Static Hold</option>
                            <option value="weighted_hold">Weighted Hold</option>
                            <option value="cardio_distance">Cardio (Dist)</option>
                            <option value="cardio_timed">Cardio (Timed)</option>
                            <option value="mobility_yoga">Mobility / Yoga</option>
                          </select>
                        </label>

                        <label
                          className="hg-row hg-text-xs"
                          style={{ gap: 5, alignSelf: 'end', minHeight: 38, cursor: 'pointer' }}
                        >
                          <input
                            type="checkbox"
                            checked={ex.isLegExercise}
                            onChange={(e) =>
                              handleUpdateExercise(idx, { isLegExercise: e.target.checked })
                            }
                          />
                          <span className="font-mono">Leg (+50% SPD)</span>
                        </label>

                        <label className="hg-col" style={{ gap: 3 }}>
                          <span className="font-mono hg-text-xs hg-muted">SETS</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={20}
                            className="hg-input font-mono"
                            style={{ minHeight: 38, padding: '6px 8px' }}
                            value={ex.targetSets}
                            onChange={(e) =>
                              handleUpdateExercise(idx, {
                                targetSets: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                              })
                            }
                          />
                        </label>

                        {(ex.format === 'weighted' || ex.format === 'bodyweight') && (
                          <label className="hg-col" style={{ gap: 3 }}>
                            <span className="font-mono hg-text-xs hg-muted">REPS</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={200}
                              className="hg-input font-mono"
                              style={{ minHeight: 38, padding: '6px 8px' }}
                              value={ex.targetReps}
                              onChange={(e) =>
                                handleUpdateExercise(idx, {
                                  targetReps: Math.max(1, Math.min(200, Number(e.target.value) || 1)),
                                })
                              }
                            />
                          </label>
                        )}

                        {ex.format === 'timed' && (
                          <label className="hg-col" style={{ gap: 3 }}>
                            <span className="font-mono hg-text-xs hg-muted">HOLD (SEC)</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={5}
                              max={3600}
                              className="hg-input font-mono"
                              style={{ minHeight: 38, padding: '6px 8px' }}
                              value={ex.targetDurationSec}
                              onChange={(e) =>
                                handleUpdateExercise(idx, {
                                  targetDurationSec: Math.max(5, Math.min(3600, Number(e.target.value) || 30)),
                                })
                              }
                            />
                          </label>
                        )}

                        {ex.format === 'cardio' && (
                          <>
                            <label className="hg-col" style={{ gap: 3 }}>
                              <span className="font-mono hg-text-xs hg-muted">MIN</span>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={300}
                                className="hg-input font-mono"
                                style={{ minHeight: 38, padding: '6px 8px' }}
                                value={Math.max(1, Math.round(ex.targetDurationSec / 60))}
                                onChange={(e) =>
                                  handleUpdateExercise(idx, {
                                    targetDurationSec: Math.max(1, Number(e.target.value) || 1) * 60,
                                  })
                                }
                              />
                            </label>
                            <label className="hg-col" style={{ gap: 3 }}>
                              <span className="font-mono hg-text-xs hg-muted">
                                DIST ({unitDistance.toUpperCase()})
                              </span>
                              <input
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={160}
                                step="0.1"
                                className="hg-input font-mono"
                                style={{ minHeight: 38, padding: '6px 8px' }}
                                value={displayDist}
                                onChange={(e) =>
                                  handleUpdateExercise(idx, {
                                    targetDistanceMiles: Math.max(
                                      0,
                                      Math.round(toDistanceMiles(Number(e.target.value) || 0, unitDistance) * 100) / 100
                                    ),
                                  })
                                }
                              />
                            </label>
                          </>
                        )}

                        <label className="hg-col" style={{ gap: 3 }}>
                          <span className="font-mono hg-text-xs hg-muted">REST (SEC)</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={600}
                            step={15}
                            className="hg-input font-mono"
                            style={{ minHeight: 38, padding: '6px 8px' }}
                            value={ex.restSeconds}
                            onChange={(e) =>
                              handleUpdateExercise(idx, {
                                restSeconds: Math.max(0, Math.min(600, Number(e.target.value) || 0)),
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Add Exercise Panel */}
          <div
            style={{
              background: 'var(--bg-carbon)',
              border: '2px solid var(--border-steel)',
              borderRadius: 'var(--radius-md)',
              padding: 12,
            }}
          >
            <div className="hg-between" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="font-display" style={{ fontSize: '0.88rem', fontWeight: 700, textTransform: 'uppercase' }}>
                Exercise Library
              </span>
              <button
                type="button"
                className={`hg-btn hg-btn-sm ${showCustomForm ? 'hg-btn-ghost' : 'hg-btn-cyan'}`}
                onClick={() => setShowCustomForm((v) => !v)}
              >
                <Sparkles size={14} />
                {showCustomForm ? 'Back to Library' : 'Custom Exercise'}
              </button>
            </div>

            {showCustomForm ? (
              <div
                style={{
                  background: 'var(--bg-panel)',
                  border: '2px solid var(--ink-hard)',
                  borderRadius: 8,
                  padding: 12,
                }}
                className="hg-col"
              >
                <div className="hg-grid-2">
                  <label className="hg-col" style={{ gap: 4 }}>
                    <span className="font-mono hg-text-xs hg-muted">EXERCISE NAME</span>
                    <input
                      type="text"
                      className="hg-input"
                      placeholder="e.g. Kettlebell Swing"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                    />
                  </label>
                  <label className="hg-col" style={{ gap: 4 }}>
                    <span className="font-mono hg-text-xs hg-muted">FORMAT</span>
                    <select
                      className="hg-select"
                      value={customFormat}
                      onChange={(e) => setCustomFormat(e.target.value as ExerciseFormat)}
                    >
                      {FORMAT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="hg-col" style={{ gap: 4 }}>
                    <span className="font-mono hg-text-xs hg-muted">CATEGORY</span>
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
                  </label>
                  <label className="hg-col" style={{ gap: 4 }}>
                    <span className="font-mono hg-text-xs hg-muted">MODALITY</span>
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
                  </label>
                  <label className="hg-row hg-text-xs" style={{ gap: 6, alignSelf: 'end', minHeight: 38, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={customIsLeg}
                      onChange={(e) => setCustomIsLeg(e.target.checked)}
                    />
                    <span className="font-mono">Leg Exercise (+50% SPD)</span>
                  </label>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="hg-btn hg-btn-emerald hg-btn-sm"
                    onClick={handleAddCustomExercise}
                  >
                    <Plus size={14} /> Add Custom Exercise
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
                    placeholder="Search 36 movements..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="hg-pill-strip" style={{ marginBottom: 10 }}>
                  {(['All', ...EXERCISE_CATEGORIES] as const).map((cat) => {
                    const active = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`hg-badge ${active ? 'hg-badge-amber' : 'hg-badge-muted'}`}
                        style={{ cursor: 'pointer', padding: '5px 10px' }}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div
                  style={{
                    maxHeight: 210,
                    overflowY: 'auto',
                    overscrollBehavior: 'contain',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                    gap: 6,
                    paddingRight: 2,
                  }}
                >
                  {filteredCatalog.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleAddFromCatalog(item)}
                      style={{
                        minHeight: 44,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '8px 10px',
                        textAlign: 'left',
                        background: 'var(--bg-panel)',
                        border: '2px solid var(--ink-hard)',
                        borderRadius: 6,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '0.84rem',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.name}
                        </div>
                        <div className="hg-row" style={{ gap: 4, marginTop: 2 }}>
                          <span className="font-mono hg-text-xs hg-muted">
                            {item.category} · {item.format}
                          </span>
                          <span className="hg-badge hg-badge-cyan">
                            {formatModalityLabel(item.modality)}
                          </span>
                        </div>
                      </div>
                      <Plus size={16} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
                    </button>
                  ))}
                  {filteredCatalog.length === 0 && (
                    <div className="hg-muted hg-text-sm" style={{ padding: 12 }}>
                      No exercises match "{searchQuery}". Use Custom Exercise to add it.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {errorMsg && (
            <div
              className="hg-badge hg-badge-red"
              style={{ padding: '8px 12px', fontSize: '0.78rem', textTransform: 'none' }}
            >
              {errorMsg}
            </div>
          )}

          <div className="hg-between" style={{ paddingTop: 4 }}>
            <button type="button" className="hg-btn hg-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="hg-btn hg-btn-primary" disabled={isSaving}>
              {isSaving
                ? 'Saving...'
                : initialRoutine?.id
                ? 'Save Changes'
                : 'Save Routine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
