import {
  FighterProfile,
  UnitDistance,
  UnitWeight,
  WorkoutSession,
} from '../types/game';

const RESET_PREFS_STORAGE_PREFIX = 'hg_reset_prefs_';

export interface CarryoverPreferences {
  unitWeight: UnitWeight;
  unitDistance: UnitDistance;
  soundMuted: boolean;
  weeklyTarget: number;
}

function clampWeeklyTarget(value: number): number {
  if (!Number.isFinite(value)) return 4;
  return Math.max(2, Math.min(6, Math.round(value)));
}

export function getCarryoverPrefsStorageKey(uid: string): string {
  return `${RESET_PREFS_STORAGE_PREFIX}${uid}`;
}

export function extractCarryoverPreferences(
  fighter: Pick<
    FighterProfile,
    'unitWeight' | 'unitDistance' | 'soundMuted' | 'weeklyTarget'
  >
): CarryoverPreferences {
  return {
    unitWeight: fighter.unitWeight === 'kg' ? 'kg' : 'lbs',
    unitDistance: fighter.unitDistance === 'km' ? 'km' : 'mi',
    soundMuted: Boolean(fighter.soundMuted),
    weeklyTarget: clampWeeklyTarget(fighter.weeklyTarget),
  };
}

export function saveCarryoverPreferences(
  uid: string,
  prefs: CarryoverPreferences | null
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const key = getCarryoverPrefsStorageKey(uid);
    if (!prefs) {
      window.localStorage.removeItem(key);
      return;
    }
    const normalized: CarryoverPreferences = {
      unitWeight: prefs.unitWeight === 'kg' ? 'kg' : 'lbs',
      unitDistance: prefs.unitDistance === 'km' ? 'km' : 'mi',
      soundMuted: Boolean(prefs.soundMuted),
      weeklyTarget: clampWeeklyTarget(prefs.weeklyTarget),
    };
    window.localStorage.setItem(key, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function loadCarryoverPreferences(uid: string): CarryoverPreferences | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(getCarryoverPrefsStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CarryoverPreferences>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.unitWeight !== 'lbs' && parsed.unitWeight !== 'kg') return null;
    if (parsed.unitDistance !== 'mi' && parsed.unitDistance !== 'km') return null;
    if (typeof parsed.soundMuted !== 'boolean') return null;
    if (typeof parsed.weeklyTarget !== 'number' || !Number.isFinite(parsed.weeklyTarget)) {
      return null;
    }
    return {
      unitWeight: parsed.unitWeight,
      unitDistance: parsed.unitDistance,
      soundMuted: parsed.soundMuted,
      weeklyTarget: clampWeeklyTarget(parsed.weeklyTarget),
    };
  } catch {
    return null;
  }
}

export function clearCarryoverPreferences(uid: string): void {
  saveCarryoverPreferences(uid, null);
}

export function isDeleteConfirmationValid(input: string): boolean {
  return input.trim().toUpperCase() === 'DELETE';
}

export function filterWorkoutsForCurrentFighter(
  workouts: WorkoutSession[],
  fighterCreatedAt: string | undefined
): WorkoutSession[] {
  const createdAtMs = fighterCreatedAt ? Date.parse(fighterCreatedAt) : NaN;
  if (!Number.isFinite(createdAtMs)) return workouts;
  return workouts.filter((w) => (w.completedAtMs || 0) >= createdAtMs);
}

export function chunkArray<T>(items: readonly T[], chunkSize = 450): T[][] {
  const size = Math.max(1, Math.floor(chunkSize));
  if (items.length === 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}
