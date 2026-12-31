import React, { useEffect, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { isDeleteConfirmationValid } from '../../utils/characterReset';

export interface DeleteCharacterModalProps {
  fighterName: string;
  fighterLevel: number;
  workoutCount: number;
  routineCount: number;
  battleCount: number;
  hasActiveWorkout: boolean;
  hasActiveBattle: boolean;
  isDeleting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onConfirm: (options: { wipeWorkoutHistory: boolean }) => Promise<void> | void;
}

export const DeleteCharacterModal: React.FC<DeleteCharacterModalProps> = ({
  fighterName,
  fighterLevel,
  workoutCount,
  routineCount,
  battleCount,
  hasActiveWorkout,
  hasActiveBattle,
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}) => {
  const [wipeWorkoutHistory, setWipeWorkoutHistory] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDeleting, onCancel]);

  const canConfirm = isDeleteConfirmationValid(confirmText) && !isDeleting;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    void onConfirm({ wipeWorkoutHistory });
  };

  const activeWarningText =
    hasActiveWorkout && hasActiveBattle
      ? 'Your in-progress workout draft and active battle will be discarded.'
      : hasActiveWorkout
      ? 'Your in-progress workout draft will be discarded.'
      : hasActiveBattle
      ? 'Your active battle will be discarded.'
      : null;

  return (
    <div
      className="hg-modal-backdrop"
      onClick={() => {
        if (!isDeleting) onCancel();
      }}
    >
      <div
        className="hg-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-character-title"
        style={{ maxWidth: 520, borderColor: '#ef4444' }}
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="hg-col" style={{ gap: 14 }}>
          <div className="hg-between" style={{ alignItems: 'flex-start', gap: 12 }}>
            <div className="hg-col" style={{ gap: 2 }}>
              <span
                className="hg-section-kicker"
                style={{ color: '#fca5a5', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Trash2 size={13} /> Permanent Reset
              </span>
              <h2
                id="delete-character-title"
                className="font-display"
                style={{ fontSize: '1.35rem', fontWeight: 700, textTransform: 'uppercase', margin: 0 }}
              >
                Delete Character
              </h2>
              <span className="font-mono hg-text-xs hg-secondary">
                {fighterName} · Lv {fighterLevel}
              </span>
            </div>
            <button
              type="button"
              className="hg-btn hg-btn-ghost hg-btn-icon"
              aria-label="Close delete character dialog"
              disabled={isDeleting}
              onClick={onCancel}
            >
              <X size={16} />
            </button>
          </div>

          <div
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '2px solid rgba(239, 68, 68, 0.45)',
              borderRadius: 10,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span className="font-mono hg-text-xs" style={{ color: '#fca5a5', fontWeight: 700 }}>
              ALWAYS PERMANENTLY DELETED
            </span>
            <p className="hg-text-sm" style={{ margin: 0, color: 'var(--text-primary)' }}>
              Your fighter profile (level, attributes, Power Level, gear, cosmetics, techniques,
              Zeni, BP, Senzu Beans, saga progress) and{' '}
              <strong>
                {battleCount} battle history log{battleCount === 1 ? '' : 's'}
              </strong>{' '}
              will be permanently deleted.
            </p>
            <p className="hg-text-xs hg-secondary" style={{ margin: 0 }}>
              Weight/distance units, sound setting, and weekly workout goal will carry over to your
              next fighter.
            </p>
          </div>

          {activeWarningText && (
            <div
              role="note"
              style={{
                background: 'rgba(245, 158, 11, 0.14)',
                border: '2px solid rgba(245, 158, 11, 0.55)',
                borderRadius: 10,
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              <AlertTriangle size={16} style={{ color: 'var(--accent-gold)', flexShrink: 0, marginTop: 1 }} />
              <span className="hg-text-xs" style={{ color: 'var(--accent-gold)' }}>
                {activeWarningText}
              </span>
            </div>
          )}

          <div
            className="hg-col"
            style={{ gap: 8 }}
            role="radiogroup"
            aria-label="Workout history retention option"
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: 12,
                borderRadius: 10,
                border: `2px solid ${!wipeWorkoutHistory ? 'var(--accent-emerald, #10b981)' : 'var(--border-steel)'}`,
                background: !wipeWorkoutHistory ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-input)',
                cursor: isDeleting ? 'not-allowed' : 'pointer',
              }}
            >
              <input
                type="radio"
                name="delete-reset-mode"
                value="keep"
                checked={!wipeWorkoutHistory}
                disabled={isDeleting}
                onChange={() => setWipeWorkoutHistory(false)}
                style={{ marginTop: 3 }}
              />
              <div className="hg-col" style={{ gap: 2 }}>
                <span className="hg-text-sm" style={{ fontWeight: 700 }}>
                  Keep Workout History &amp; Routines{' '}
                  <span className="hg-badge hg-badge-emerald" style={{ marginLeft: 4 }}>
                    Recommended
                  </span>
                </span>
                <span className="hg-text-xs hg-secondary">
                  Preserves {workoutCount} workout{workoutCount === 1 ? '' : 's'}, {routineCount}{' '}
                  custom routine{routineCount === 1 ? '' : 's'}, all-time PRs, Gym auto-fill, and
                  6-Week Output. Power Level History starts fresh for your new fighter.
                </span>
              </div>
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: 12,
                borderRadius: 10,
                border: `2px solid ${wipeWorkoutHistory ? '#ef4444' : 'var(--border-steel)'}`,
                background: wipeWorkoutHistory ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-input)',
                cursor: isDeleting ? 'not-allowed' : 'pointer',
              }}
            >
              <input
                type="radio"
                name="delete-reset-mode"
                value="wipe"
                checked={wipeWorkoutHistory}
                disabled={isDeleting}
                onChange={() => setWipeWorkoutHistory(true)}
                style={{ marginTop: 3 }}
              />
              <div className="hg-col" style={{ gap: 2 }}>
                <span className="hg-text-sm" style={{ fontWeight: 700, color: '#fca5a5' }}>
                  Wipe Everything
                </span>
                <span className="hg-text-xs hg-secondary">
                  Permanently deletes all {workoutCount} workout{workoutCount === 1 ? '' : 's'} and{' '}
                  {routineCount} custom routine{routineCount === 1 ? '' : 's'} along with your
                  fighter and battle history.
                </span>
              </div>
            </label>
          </div>

          <div className="hg-col" style={{ gap: 6 }}>
            <label
              htmlFor="delete-character-confirm-input"
              className="font-mono hg-text-xs hg-secondary"
            >
              Type DELETE to confirm permanent deletion
            </label>
            <input
              id="delete-character-confirm-input"
              type="text"
              className="hg-input font-mono"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              autoComplete="off"
              spellCheck={false}
              disabled={isDeleting}
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              style={{
                background: 'rgba(239, 68, 68, 0.16)',
                border: '2px solid #ef4444',
                borderRadius: 8,
                padding: '8px 12px',
                color: '#fca5a5',
              }}
              className="hg-text-xs"
            >
              {errorMessage}
            </div>
          )}

          <div className="hg-row" style={{ justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="hg-btn hg-btn-ghost"
              disabled={isDeleting}
              onClick={onCancel}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="hg-btn hg-btn-danger"
              disabled={!canConfirm}
              style={!canConfirm ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
            >
              <Trash2 size={15} />
              {isDeleting
                ? 'Deleting...'
                : wipeWorkoutHistory
                ? 'Delete Character & Wipe History'
                : 'Delete Character'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
