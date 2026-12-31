import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentReference,
  onSnapshot,
  query,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { chunkArray } from '../utils/characterReset';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BattleLog,
  CustomRoutine,
  FighterProfile,
  WorkoutSession,
} from '../types/game';

export const COLLECTIONS = {
  fighters: 'fighters',
  workouts: 'workouts',
  routines: 'routines',
  battles: 'battles',
} as const;

export function subscribeFighter(
  uid: string,
  onData: (fighter: FighterProfile | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `${COLLECTIONS.fighters}/${uid}`;
  return onSnapshot(
    doc(db, COLLECTIONS.fighters, uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as FighterProfile);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export function subscribeWorkouts(
  uid: string,
  onData: (workouts: WorkoutSession[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTIONS.workouts), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ ...(d.data() as WorkoutSession), id: d.id }))
        .sort((a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0));
      onData(rows);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, COLLECTIONS.workouts);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export function subscribeRoutines(
  uid: string,
  onData: (routines: CustomRoutine[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTIONS.routines), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ ...(d.data() as CustomRoutine), id: d.id }))
        .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(rows);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, COLLECTIONS.routines);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export function subscribeBattles(
  uid: string,
  onData: (battles: BattleLog[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTIONS.battles), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ ...(d.data() as BattleLog), id: d.id }))
        .sort((a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0));
      onData(rows);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, COLLECTIONS.battles);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function saveFighterProfile(fighter: FighterProfile): Promise<void> {
  const path = `${COLLECTIONS.fighters}/${fighter.uid}`;
  try {
    await setDoc(doc(db, COLLECTIONS.fighters, fighter.uid), fighter);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function patchFighterProfile(
  uid: string,
  updates: Partial<FighterProfile>
): Promise<void> {
  const path = `${COLLECTIONS.fighters}/${uid}`;
  try {
    await updateDoc(doc(db, COLLECTIONS.fighters, uid), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createWorkoutSession(
  session: Omit<WorkoutSession, 'id'>
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, COLLECTIONS.workouts), session);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, COLLECTIONS.workouts);
  }
}

export async function upsertCustomRoutine(
  ownerId: string,
  routine: {
    id?: string;
    name: string;
    category: CustomRoutine['category'];
    notes: string;
    exercises: CustomRoutine['exercises'];
  }
): Promise<string> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (routine.id) {
    const path = `${COLLECTIONS.routines}/${routine.id}`;
    try {
      await updateDoc(doc(db, COLLECTIONS.routines, routine.id), {
        name: routine.name.trim().slice(0, 60),
        category: routine.category,
        notes: routine.notes.trim().slice(0, 300),
        exercises: routine.exercises.slice(0, 30),
        updatedAtMs: nowMs,
        updatedAt: nowIso,
      });
      return routine.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  } else {
    try {
      const ref = await addDoc(collection(db, COLLECTIONS.routines), {
        ownerId,
        name: routine.name.trim().slice(0, 60),
        category: routine.category,
        notes: routine.notes.trim().slice(0, 300),
        exercises: routine.exercises.slice(0, 30),
        updatedAtMs: nowMs,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      return ref.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, COLLECTIONS.routines);
    }
  }
}

export async function removeCustomRoutine(routineId: string): Promise<void> {
  const path = `${COLLECTIONS.routines}/${routineId}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.routines, routineId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createBattleLog(log: Omit<BattleLog, 'id'>): Promise<string> {
  try {
    const ref = await addDoc(collection(db, COLLECTIONS.battles), log);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, COLLECTIONS.battles);
  }
}

export interface DeleteCharacterOptions {
  wipeWorkoutHistory: boolean;
}

const FIRESTORE_DELETE_BATCH_SIZE = 450;

async function commitDeleteRefsInChunks(refs: DocumentReference[]): Promise<void> {
  const { writeBatch } = await import('firebase/firestore');
  for (const chunk of chunkArray(refs, FIRESTORE_DELETE_BATCH_SIZE)) {
    const batch = writeBatch(db);
    chunk.forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

export async function deleteCharacterData(
  uid: string,
  options: DeleteCharacterOptions
): Promise<void> {
  try {
    const { getDocs } = await import('firebase/firestore');
    const collectionsToWipe = options.wipeWorkoutHistory
      ? ([COLLECTIONS.battles, COLLECTIONS.workouts, COLLECTIONS.routines] as const)
      : ([COLLECTIONS.battles] as const);

    const refsToDelete: DocumentReference[] = [];
    for (const colName of collectionsToWipe) {
      const snap = await getDocs(query(collection(db, colName), where('ownerId', '==', uid)));
      snap.docs.forEach((d) => refsToDelete.push(d.ref));
    }

    // Delete the fighter profile last so live listeners do not unmount the modal mid-delete
    // and partial failures leave the fighter intact for retry.
    refsToDelete.push(doc(db, COLLECTIONS.fighters, uid));
    await commitDeleteRefsInChunks(refsToDelete);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `delete-character/${uid}`);
  }
}

export async function wipeLegacyUserData(uid: string): Promise<void> {
  return deleteCharacterData(uid, { wipeWorkoutHistory: true });
}

