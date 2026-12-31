import { ActiveBattleState } from '../types/game';
import { isCurrentCombatBattle } from './combatEngine';

const STORAGE_PREFIX = 'hg_active_battle_';

/**
 * Strips undefined keys recursively so Firestore never rejects optional battle fields.
 */
export function sanitizeForFirestore<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function getActiveBattleStorageKey(uid: string): string {
  return `${STORAGE_PREFIX}${uid}`;
}

export function saveLocalActiveBattle(uid: string, battle: ActiveBattleState | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const key = getActiveBattleStorageKey(uid);
    if (!battle) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(sanitizeForFirestore(battle)));
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function loadLocalActiveBattle(uid: string): ActiveBattleState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(getActiveBattleStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveBattleState;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.battleId ||
      parsed.outcome !== 'ongoing' ||
      !isCurrentCombatBattle(parsed)
    ) {
      window.localStorage.removeItem(getActiveBattleStorageKey(uid));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearLocalActiveBattle(uid: string): void {
  saveLocalActiveBattle(uid, null);
}
