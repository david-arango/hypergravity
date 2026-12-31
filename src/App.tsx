/// <reference types="vite/client" />
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  AlertTriangle,
  BarChart3,
  Coins,
  Dumbbell,
  ExternalLink,
  Flame,
  Leaf,
  Lock,
  LogIn,
  LogOut,
  Pencil,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  auth,
  getStandaloneUrl,
  isEmbeddedWebview,
  signInWithGooglePopup,
  signOutUser,
} from './firebase';
import {
  createBattleLog as fsCreateBattleLog,
  createWorkoutSession as fsCreateWorkoutSession,
  deleteCharacterData,
  patchFighterProfile as fsPatchFighterProfile,
  removeCustomRoutine as fsRemoveCustomRoutine,
  saveFighterProfile as fsSaveFighterProfile,
  subscribeBattles,
  subscribeFighter,
  subscribeRoutines,
  subscribeWorkouts,
  upsertCustomRoutine as fsUpsertCustomRoutine,
  wipeLegacyUserData,
} from './services/firestoreService';
import {
  ActiveBattleState,
  AppTab,
  BattleLog,
  CosmeticSlot,
  CustomRoutine,
  EncounterSlot,
  FighterAppearance,
  FighterProfile,
  LineageId,
  LoggedExercise,
  RoutineCategory,
  RoutineExerciseTemplate,
  SagaBoss,
  ShopStockOffer,
  UnitDistance,
  UnitWeight,
  WorkoutRewardCalculation,
  WorkoutSession,
} from './types/game';
import {
  applyRecoveryBean,
  calculateWorkoutRewards,
  computePowerLevel,
  createInitialFighter,
  evaluateFighterDecay,
  getAttributeLevels,
  getNextTransformationMilestone,
  getPhysiqueTier,
  getUnlockedTransformations,
  LINEAGES,
  STREAK_XP_MULTIPLIER,
  switchFighterLineage,
  xpRequiredForAttributeLevel,
  xpRequiredForLevel,
} from './utils/progressionMath';
import { computeDerivedCombatStats, isCurrentCombatBattle } from './utils/combatEngine';
import { applyRestyleCheckout } from './utils/restylePricing';
import {
  clearLocalActiveBattle,
  loadLocalActiveBattle,
  sanitizeForFirestore,
  saveLocalActiveBattle,
} from './utils/battlePersistence';
import {
  CarryoverPreferences,
  clearCarryoverPreferences,
  extractCarryoverPreferences,
  loadCarryoverPreferences,
  saveCarryoverPreferences,
} from './utils/characterReset';
import { hasActionableEncounter, openLootCache } from './utils/encounterEngine';
import { isLegacyFighterProfile, purchaseCapsuleShopOffer } from './utils/shopPurchase';
import { assertValidFighterCreatePayload } from './utils/fighterForgeGuard';
import { getDiscountedPrice, SALVAGE_RATE } from './data/equipmentCatalog';
import { COSMETIC_ARMOR_POOL, getCosmeticById, parseScarShopId } from './data/cosmeticsCatalog';
import { getBossById } from './data/sagaBosses';
import { getTechniqueById as getSignatureMoveById } from './data/techniquesCatalog';
import { FighterAvatarSVG } from './components/avatar/FighterAvatarSVG';
import { CharacterCreator } from './components/avatar/CharacterCreator';
import { CapsuleShop } from './components/avatar/CapsuleShop';
import { DeleteCharacterModal } from './components/avatar/DeleteCharacterModal';
import { DeckLoadoutPanel } from './components/deck/DeckLoadoutPanel';
import { WorkoutHub } from './components/workout/WorkoutHub';
import { ActiveWorkoutSession } from './components/workout/ActiveWorkoutSession';
import { WorkoutPowerUpModal } from './components/workout/WorkoutPowerUpModal';
import { ScouterAnalytics } from './components/analytics/ScouterAnalytics';
import { RadarHub } from './components/battle/RadarHub';
import { WanderingMerchantPage } from './components/battle/WanderingMerchantPage';
import { CombatCompletionPayload, CombatStage } from './components/battle/CombatStage';
import { hydrateTemplateExercises } from './utils/workoutHydration';

interface ActiveWorkoutDraft {
  routineName: string;
  exercises: LoggedExercise[];
  startedAtMs: number;
}

interface ActiveDuel {
  boss?: SagaBoss;
  encounterSlot?: EncounterSlot;
  initialBattleState?: ActiveBattleState;
  isReplay: boolean;
}

const DEV_BYPASS_USER = {
  uid: 'dev-local-user',
  email: 'dev@hypergravity.local',
  displayName: 'Dev Tester',
} as User;

export default function App() {
  const [devBypassActive, setDevBypassActive] = useState<boolean>(
    () =>
      import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('dev') === '1'
  );
  const [user, setUser] = useState<User | null>(() =>
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('dev') === '1'
      ? DEV_BYPASS_USER
      : null
  );
  const [authReady, setAuthReady] = useState<boolean>(
    () =>
      import.meta.env.DEV &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('dev') === '1'
  );
  const [fighterLoading, setFighterLoading] = useState(false);

  const [fighter, setFighter] = useState<FighterProfile | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [routines, setRoutines] = useState<CustomRoutine[]>([]);
  const [battles, setBattles] = useState<BattleLog[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('deck');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isEditingFighter, setIsEditingFighter] = useState(false);
  const [isLoadoutOpen, setIsLoadoutOpen] = useState(false);
  const [beansModalOpen, setBeansModalOpen] = useState(false);
  const [isSavingFighter, setIsSavingFighter] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingFighter, setIsDeletingFighter] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [carryoverPrefs, setCarryoverPrefs] = useState<CarryoverPreferences | null>(null);

  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [showActiveSession, setShowActiveSession] = useState(false);
  const [powerUpReward, setPowerUpReward] =
    useState<WorkoutRewardCalculation | null>(null);

  const [activeDuel, setActiveDuel] = useState<ActiveDuel | null>(null);
  const [activeMerchantSlotId, setActiveMerchantSlotId] = useState<string | null>(null);
  const [battleTurnLocked, setBattleTurnLocked] = useState(false);
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());

  const [toast, setToast] = useState<string | null>(null);
  const [authErrorBanner, setAuthErrorBanner] = useState<string | null>(null);
  const [needsStandaloneBrowser, setNeedsStandaloneBrowser] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const decaySyncedForKey = useRef<string | null>(null);
  const legacyWipedUidRef = useRef<string | null>(null);
  const hasAutoResumedBattleRef = useRef(false);
  const forgeInFlightRef = useRef(false);
  const toastTimer = useRef<number | null>(null);
  const settingsWrapRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const saveFighterProfile = useCallback(
    async (profile: FighterProfile) => {
      if (import.meta.env.DEV && devBypassActive) {
        setFighter(profile);
        return;
      }
      await fsSaveFighterProfile(profile);
    },
    [devBypassActive]
  );

  const patchFighterProfile = useCallback(
    async (uid: string, patch: Partial<FighterProfile>) => {
      if (import.meta.env.DEV && devBypassActive) {
        setFighter((prev) =>
          prev ? { ...prev, ...patch, updatedAt: new Date().toISOString() } : prev
        );
        return;
      }
      await fsPatchFighterProfile(uid, patch);
    },
    [devBypassActive]
  );

  const createWorkoutSession = useCallback(
    async (session: Omit<WorkoutSession, 'id'>) => {
      if (import.meta.env.DEV && devBypassActive) {
        const localSession: WorkoutSession = {
          id: `dev-wo-${Date.now()}`,
          ...session,
        };
        setWorkouts((prev) => [localSession, ...prev]);
        return localSession.id;
      }
      return fsCreateWorkoutSession(session);
    },
    [devBypassActive]
  );

  const upsertCustomRoutine = useCallback(
    async (
      uid: string,
      routine: {
        id?: string;
        name: string;
        category: RoutineCategory;
        notes: string;
        exercises: RoutineExerciseTemplate[];
      }
    ) => {
      if (import.meta.env.DEV && devBypassActive) {
        const id = routine.id || `dev-rt-${Date.now()}`;
        const nowMs = Date.now();
        const nextRoutine: CustomRoutine = {
          id,
          ownerId: uid,
          name: routine.name,
          category: routine.category,
          notes: routine.notes,
          exercises: routine.exercises,
          updatedAtMs: nowMs,
          createdAt: new Date(nowMs).toISOString(),
          updatedAt: new Date(nowMs).toISOString(),
        };
        setRoutines((prev) => {
          const exists = prev.some((r) => r.id === id);
          return exists
            ? prev.map((r) => (r.id === id ? nextRoutine : r))
            : [nextRoutine, ...prev];
        });
        return id;
      }
      return fsUpsertCustomRoutine(uid, routine);
    },
    [devBypassActive]
  );

  const removeCustomRoutine = useCallback(
    async (routineId: string) => {
      if (import.meta.env.DEV && devBypassActive) {
        setRoutines((prev) => prev.filter((r) => r.id !== routineId));
        return;
      }
      await fsRemoveCustomRoutine(routineId);
    },
    [devBypassActive]
  );

  const createBattleLog = useCallback(
    async (log: Omit<BattleLog, 'id'>) => {
      if (import.meta.env.DEV && devBypassActive) {
        const localLog: BattleLog = {
          id: `dev-bt-${Date.now()}`,
          ...log,
        };
        setBattles((prev) => [localLog, ...prev]);
        return localLog.id;
      }
      return fsCreateBattleLog(log);
    },
    [devBypassActive]
  );

  // Live 60s clock driving decay countdowns, Monday rollovers, and shop reset timers.
  useEffect(() => {
    const tick = () => setNowTickMs(Date.now());
    const intervalId = window.setInterval(tick, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        settingsWrapRef.current &&
        !settingsWrapRef.current.contains(e.target as Node)
      ) {
        setSettingsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen]);

  useEffect(() => {
    if (isEmbeddedWebview()) {
      setNeedsStandaloneBrowser(true);
    }
    if (import.meta.env.DEV && devBypassActive) return;
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      setAuthErrorBanner(null);
      if (currentUser) {
        setCarryoverPrefs(loadCarryoverPreferences(currentUser.uid));
      } else {
        setFighter(null);
        setWorkouts([]);
        setRoutines([]);
        setBattles([]);
        setActiveDraft(null);
        setShowActiveSession(false);
        setActiveDuel(null);
        setBattleTurnLocked(false);
        setIsEditingFighter(false);
        setSettingsOpen(false);
        setShowDeleteModal(false);
        setIsDeletingFighter(false);
        setDeleteError(null);
        setCarryoverPrefs(null);
        setFighterLoading(false);
        decaySyncedForKey.current = null;
        legacyWipedUidRef.current = null;
        hasAutoResumedBattleRef.current = false;
      }
    });
    return () => unsubAuth();
  }, [devBypassActive]);

  useEffect(() => {
    if (!user || (import.meta.env.DEV && devBypassActive)) return;
    setFighterLoading(true);
    setDataError(null);
    let settled = false;

    const unsubFighter = subscribeFighter(
      user.uid,
      (profile) => {
        if (isLegacyFighterProfile(profile)) {
          setFighter(null);
          if (legacyWipedUidRef.current !== user.uid) {
            legacyWipedUidRef.current = user.uid;
            clearLocalActiveBattle(user.uid);
            wipeLegacyUserData(user.uid)
              .then(() => {
                showToast(
                  'Welcome to HyperGravity v2! Legacy v1 save cleared — forge your new fighter.'
                );
              })
              .catch((err) => console.error('Legacy wipe error', err))
              .finally(() => {
                if (!settled) {
                  settled = true;
                  setFighterLoading(false);
                }
              });
          } else if (!settled) {
            settled = true;
            setFighterLoading(false);
          }
          return;
        }
        setFighter(profile);
        if (!settled) {
          settled = true;
          setFighterLoading(false);
        }
      },
      (err) => {
        setDataError('Could not load fighter profile.');
        setFighterLoading(false);
        console.error(err);
      }
    );

    const unsubWorkouts = subscribeWorkouts(user.uid, setWorkouts, (err) => {
      console.error(err);
    });
    const unsubRoutines = subscribeRoutines(user.uid, setRoutines, (err) => {
      console.error(err);
    });
    const unsubBattles = subscribeBattles(user.uid, setBattles, (err) => {
      console.error(err);
    });

    return () => {
      unsubFighter();
      unsubWorkouts();
      unsubRoutines();
      unsubBattles();
    };
  }, [user, showToast]);

  // Auto-resume an ongoing battle from Firestore (or localStorage fallback) once per load.
  useEffect(() => {
    if (!user || !fighter || hasAutoResumedBattleRef.current) return;
    hasAutoResumedBattleRef.current = true;
    const saved =
      (fighter.activeBattle && fighter.activeBattle.outcome === 'ongoing'
        ? fighter.activeBattle
        : null) ?? loadLocalActiveBattle(user.uid);
    if (!saved || saved.outcome !== 'ongoing') return;

    if (!isCurrentCombatBattle(saved)) {
      clearLocalActiveBattle(user.uid);
      if (fighter.activeBattle) {
        patchFighterProfile(user.uid, { activeBattle: null }).catch((err) =>
          console.error('Failed clearing stale activeBattle', err)
        );
      }
      showToast('Combat updated — previous unfinished battle cleared with 0 BP lost.');
      return;
    }

    const boss =
      saved.encounterType === 'saga' && saved.bossId
        ? getBossById(saved.bossId)
        : undefined;
    const encounterSlot =
      saved.encounterType === 'procedural' && saved.encounterSlotId
        ? fighter.activeEncounters.find((s) => s.id === saved.encounterSlotId)
        : undefined;

    setBattleTurnLocked(Boolean(saved.turnStarted));
    setActiveDuel({
      boss,
      encounterSlot,
      initialBattleState: saved,
      isReplay: saved.isReplay,
    });
    setActiveTab('radar');
    showToast('Resumed ongoing combat!');
  }, [user, fighter, showToast]);

  const decayEval = useMemo(() => {
    if (!fighter) return null;
    return evaluateFighterDecay(fighter, nowTickMs);
  }, [fighter, nowTickMs]);

  // Persist real decay / week-rollover transitions once per state snapshot
  useEffect(() => {
    if (!fighter || !decayEval || !user) return;
    const shouldSync =
      decayEval.levelsLost > 0 ||
      decayEval.streakReset ||
      decayEval.formDroppedToBase ||
      decayEval.missedWeeklyGoal ||
      decayEval.updatedFighter.currentWeekKey !== fighter.currentWeekKey;

    if (!shouldSync) return;
    const next = decayEval.updatedFighter;
    const syncKey = `${fighter.uid}_${fighter.updatedAt}_${decayEval.levelsLost}_${next.currentWeekKey}_${next.weeklyTarget}_${next.decayTicksApplied}`;
    if (decaySyncedForKey.current === syncKey) return;
    decaySyncedForKey.current = syncKey;

    patchFighterProfile(user.uid, {
      level: next.level,
      currentXp: next.currentXp,
      powerLevel: next.powerLevel,
      attributes: next.attributes,
      streakActive: next.streakActive,
      streakWeeks: next.streakWeeks,
      weeklyTarget: next.weeklyTarget,
      pendingWeeklyTarget: next.pendingWeeklyTarget,
      workoutsThisWeek: next.workoutsThisWeek,
      currentWeekKey: next.currentWeekKey,
      zenkaiActive: next.zenkaiActive,
      activeFormIndex: next.activeFormIndex,
      decayAppliedAtMs: next.decayAppliedAtMs,
      decayTicksApplied: next.decayTicksApplied,
      weeklyBoard: next.weeklyBoard,
      activeEncounters: next.activeEncounters,
      capsuleShop: next.capsuleShop,
      prSurgeStacks: next.prSurgeStacks,
    }).catch((err) => console.error('Decay sync error', err));
  }, [fighter, decayEval, user]);

  const handleSignIn = async () => {
    setAuthErrorBanner(null);
    const res = await signInWithGooglePopup();
    if (!res.ok && res.errorCode !== 'redirecting-localhost') {
      if (res.needsStandaloneBrowser) {
        setNeedsStandaloneBrowser(true);
      }
      setAuthErrorBanner(
        res.errorCode === 'auth/unauthorized-domain'
          ? 'Sign-in domain is still propagating — reload in a moment or open in your main browser.'
          : 'Google Sign-In popup was blocked or closed. Open in a full browser tab to sign in.'
      );
    }
  };

  const handleEnableDevBypass = () => {
    if (!import.meta.env.DEV) return;
    setDevBypassActive(true);
    setUser(DEV_BYPASS_USER);
    setAuthReady(true);
    setAuthErrorBanner(null);
    showToast('Dev Bypass active — pick any Evolution level and forge your fighter!');
  };

  const handleExitDevBypass = () => {
    setDevBypassActive(false);
    setUser(null);
    setFighter(null);
    setWorkouts([]);
    setRoutines([]);
    setBattles([]);
    setActiveDraft(null);
    setShowActiveSession(false);
    setActiveDuel(null);
    setBattleTurnLocked(false);
    setIsEditingFighter(false);
    setSettingsOpen(false);
  };

  const handleCreateFighter = async (data: {
    name: string;
    lineage: LineageId;
    appearance: FighterAppearance;
    weeklyTarget: number;
    selectedLevel?: number;
  }) => {
    if (forgeInFlightRef.current) return;
    forgeInFlightRef.current = true;
    setIsSavingFighter(true);
    setAuthErrorBanner(null);
    try {
      const isDevBypass = import.meta.env.DEV && devBypassActive;
      let activeUser = isDevBypass ? DEV_BYPASS_USER : auth.currentUser;
      if (!activeUser) {
        const res = await signInWithGooglePopup();
        if (!res.ok) {
          if (res.needsStandaloneBrowser) setNeedsStandaloneBrowser(true);
          setAuthErrorBanner(
            res.errorCode === 'auth/unauthorized-domain'
              ? 'Sign-in domain is still propagating — reload in a moment or open in your main browser.'
              : 'Sign in with Google to save your fighter and begin training.'
          );
          return;
        }
        activeUser = auth.currentUser;
      }
      if (!activeUser) return;

      const carried = carryoverPrefs ?? loadCarryoverPreferences(activeUser.uid);
      let freshFighter = createInitialFighter({
        uid: activeUser.uid,
        name: data.name,
        lineage: data.lineage,
        appearance: data.appearance,
        weeklyTarget: data.weeklyTarget,
        unitWeight: carried?.unitWeight,
        unitDistance: carried?.unitDistance,
        soundMuted: carried?.soundMuted,
      });

      if (isDevBypass) {
        const targetLevel = Math.max(1, Math.round(data.selectedLevel ?? 1));
        let totalXp = 0;
        for (let lv = 1; lv < targetLevel; lv += 1) {
          totalXp += xpRequiredForLevel(lv);
        }
        const seededAttrs = {
          str: { level: targetLevel, currentXp: 0, peakLevel: targetLevel },
          spd: { level: targetLevel, currentXp: 0, peakLevel: targetLevel },
          end: { level: targetLevel, currentXp: 0, peakLevel: targetLevel },
          ki: { level: targetLevel, currentXp: 0, peakLevel: targetLevel },
        };
        freshFighter = {
          ...freshFighter,
          level: targetLevel,
          peakLevel: targetLevel,
          totalXpEarned: totalXp,
          attributes: seededAttrs,
          powerLevel: computePowerLevel(
            targetLevel,
            getAttributeLevels(seededAttrs),
            1
          ),
          zeni: 999999,
          battlePoints: 999999,
        };
      }

      if (!isDevBypass) {
        freshFighter = assertValidFighterCreatePayload(freshFighter);
      }

      await saveFighterProfile(freshFighter);
      clearCarryoverPreferences(activeUser.uid);
      setCarryoverPrefs(null);
      setFighter(freshFighter);
      setActiveTab('deck');
      showToast(
        isDevBypass
          ? `DEV: ${freshFighter.name} (Lv ${freshFighter.level}) forged with 999,999 Zeni & BP!`
          : `${freshFighter.name} entered Gravity Gym!`
      );
    } catch (err) {
      console.error(err);
      showToast('Failed to forge fighter. Please try again.');
    } finally {
      forgeInFlightRef.current = false;
      setIsSavingFighter(false);
    }
  };

  const handleDeleteCharacter = async ({
    wipeWorkoutHistory,
  }: {
    wipeWorkoutHistory: boolean;
  }) => {
    if (!user || !fighter || isDeletingFighter) return;
    const deletedName = fighter.name;
    const prefs = extractCarryoverPreferences(fighter);
    setIsDeletingFighter(true);
    setDeleteError(null);
    // Persist preferences before deleting so a refresh right after commit still carries them over.
    saveCarryoverPreferences(user.uid, prefs);
    setCarryoverPrefs(prefs);
    try {
      if (!(import.meta.env.DEV && devBypassActive)) {
        await deleteCharacterData(user.uid, { wipeWorkoutHistory });
      }
      clearLocalActiveBattle(user.uid);
      setFighter(null);
      setBattles([]);
      if (wipeWorkoutHistory) {
        setWorkouts([]);
        setRoutines([]);
      }
      setActiveDraft(null);
      setShowActiveSession(false);
      setPowerUpReward(null);
      setActiveDuel(null);
      setBattleTurnLocked(false);
      setIsEditingFighter(false);
      setSettingsOpen(false);
      setShowDeleteModal(false);
      setActiveTab('deck');
      decaySyncedForKey.current = null;
      hasAutoResumedBattleRef.current = false;
      showToast(
        wipeWorkoutHistory
          ? `${deletedName} and all training history deleted — forge your new fighter!`
          : `${deletedName} deleted. Workout history & routines kept — forge your new fighter!`
      );
    } catch (err) {
      console.error(err);
      clearCarryoverPreferences(user.uid);
      setCarryoverPrefs(null);
      setDeleteError('Could not delete character. Check your connection and try again.');
    } finally {
      setIsDeletingFighter(false);
    }
  };

  const handleEditFighter = async (data: {
    name: string;
    lineage: LineageId;
    appearance: FighterAppearance;
    weeklyTarget: number;
  }) => {
    if (!fighter) return;
    setIsSavingFighter(true);
    try {
      const res = applyRestyleCheckout(fighter, {
        nextName: data.name,
        nextAppearance: data.appearance,
      });
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      const nextTarget = Math.max(2, Math.min(6, Math.round(data.weeklyTarget)));
      const targetPatch =
        nextTarget !== fighter.weeklyTarget ? { pendingWeeklyTarget: nextTarget } : {};
      await patchFighterProfile(fighter.uid, {
        name: res.updatedFighter.name,
        zeni: res.updatedFighter.zeni,
        appearance: res.updatedFighter.appearance,
        unlockedScars: res.updatedFighter.unlockedScars,
        unlockedAuras: res.updatedFighter.unlockedAuras,
        ...targetPatch,
      });
      setIsEditingFighter(false);
      showToast(
        res.cost.totalZeni > 0
          ? `Restyled (-${res.cost.totalZeni.toLocaleString()} Zeni).`
          : 'Fighter profile updated.'
      );
    } catch (err) {
      console.error(err);
      showToast('Could not save profile changes.');
    } finally {
      setIsSavingFighter(false);
    }
  };

  const handleSwitchLineage = async (nextLineage: LineageId) => {
    if (!fighter) return;
    setIsSavingFighter(true);
    try {
      const res = switchFighterLineage(fighter, nextLineage, Date.now());
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      const next = res.updatedFighter;
      // Isolated patch so firestore.rules verifies the >= 3,000 Zeni lineage-switch deduction cleanly.
      await patchFighterProfile(fighter.uid, {
        lineage: next.lineage,
        zeni: next.zeni,
        appearance: next.appearance,
        unlockedCosmetics: next.unlockedCosmetics,
        unlockedMoves: next.unlockedMoves,
        equippedMoves: next.equippedMoves,
        activeFormIndex: next.activeFormIndex,
        powerLevel: next.powerLevel,
      });
      setIsEditingFighter(false);
      showToast(`Lineage switched to ${LINEAGES[nextLineage].name}!`);
    } catch (err) {
      console.error(err);
      showToast('Lineage switch failed. Verify Zeni balance and try again.');
    } finally {
      setIsSavingFighter(false);
    }
  };

  const handleEquipEquipment = async (equipmentId: string | null) => {
    if (!fighter) return;
    await patchFighterProfile(fighter.uid, { activeEquipmentId: equipmentId });
    showToast(equipmentId ? 'Active equipment equipped.' : 'Equipment unequipped.');
  };

  const handleSetUnitsWeight = async (next: UnitWeight) => {
    if (!fighter || fighter.unitWeight === next) return;
    await patchFighterProfile(fighter.uid, { unitWeight: next });
    showToast(`Weight unit set to ${next.toUpperCase()}`);
  };

  const handleSetUnitsDistance = async (next: UnitDistance) => {
    if (!fighter || fighter.unitDistance === next) return;
    await patchFighterProfile(fighter.uid, { unitDistance: next });
    showToast(`Distance unit set to ${next.toUpperCase()}`);
  };

  const handleSetMute = async (nextMuted: boolean) => {
    if (!fighter || fighter.soundMuted === nextMuted) return;
    await patchFighterProfile(fighter.uid, { soundMuted: nextMuted });
    showToast(nextMuted ? 'Audio muted' : 'Audio chimes enabled');
  };

  const handleConsumeBean = async () => {
    if (!fighter) return;
    const res = applyRecoveryBean(fighter, Date.now());
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    await patchFighterProfile(fighter.uid, {
      recoveryBeans: res.updatedFighter.recoveryBeans,
      decayFreezeUntilMs: res.updatedFighter.decayFreezeUntilMs,
    });
    showToast(`Recovery Bean used — decay shielded (${res.activeStacks}/3 stacks).`);
  };

  const handleUpdateWeeklyTarget = async (target: number) => {
    if (!fighter) return;
    const clamped = Math.max(2, Math.min(6, Math.round(target)));
    if (clamped === fighter.weeklyTarget) {
      if (fighter.pendingWeeklyTarget !== null) {
        await patchFighterProfile(fighter.uid, { pendingWeeklyTarget: null });
        showToast('Weekly target unchanged (pending change cleared).');
      }
      return;
    }
    await patchFighterProfile(fighter.uid, { pendingWeeklyTarget: clamped });
    showToast(`Weekly target queued: ${clamped}×/week (applies Monday).`);
  };

  const handleBuyShopOffer = async (slotId: string) => {
    if (!fighter) return;
    const res = purchaseCapsuleShopOffer(fighter, slotId);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    const next = res.updatedFighter;
    await patchFighterProfile(fighter.uid, {
      zeni: next.zeni,
      unlockedEquipment: next.unlockedEquipment,
      unlockedCosmetics: next.unlockedCosmetics,
      unlockedScars: next.unlockedScars,
      unlockedAuras: next.unlockedAuras,
      capsuleShop: next.capsuleShop,
    });
    showToast(res.message);
  };

  const handleEquipCosmetic = async (slot: CosmeticSlot, itemId: string) => {
    if (!fighter) return;
    const slotKeyMap: Record<CosmeticSlot, keyof FighterAppearance> = {
      hair: 'hairStyle',
      top: 'topId',
      bottom: 'bottomId',
      boots: 'bootsId',
      accessory: 'accessoryId',
      aura: 'auraColor',
    };
    const nextValue =
      slot === 'aura'
        ? getCosmeticById(itemId)?.accentColor || itemId
        : itemId;
    const nextAppearance: FighterAppearance = {
      ...fighter.appearance,
      [slotKeyMap[slot]]: nextValue,
    };
    await patchFighterProfile(fighter.uid, { appearance: nextAppearance });
    showToast('Gear equipped.');
  };

  const handleToggleEquipMove = async (moveId: string) => {
    if (!fighter) return;
    if (!fighter.unlockedMoves.includes(moveId)) return;
    const exists = fighter.equippedMoves.includes(moveId);
    if (exists) {
      if (fighter.equippedMoves.length <= 1) {
        showToast('Keep at least 1 Signature Move equipped.');
        return;
      }
      await patchFighterProfile(fighter.uid, {
        equippedMoves: fighter.equippedMoves.filter((id) => id !== moveId),
      });
      return;
    }
    if (fighter.equippedMoves.length >= 3) {
      showToast('Loadout full (3/3) — unequip a move first.');
      return;
    }
    const mv = getSignatureMoveById(moveId);
    await patchFighterProfile(fighter.uid, {
      equippedMoves: [...fighter.equippedMoves, moveId],
    });
    if (mv) showToast(`Equipped ${mv.shortName}`);
  };

  const handleStartFromTemplate = (
    name: string,
    exercises: RoutineExerciseTemplate[]
  ) => {
    setActiveDraft({
      routineName: name,
      exercises: hydrateTemplateExercises(exercises, workouts),
      startedAtMs: Date.now(),
    });
    setShowActiveSession(true);
  };

  const handleStartFreestyle = () => {
    setActiveDraft({
      routineName: 'Freestyle Session',
      exercises: [],
      startedAtMs: Date.now(),
    });
    setShowActiveSession(true);
  };

  const handleFinishWorkout = async (
    durationSec: number,
    exercises: LoggedExercise[]
  ) => {
    if (!fighter || !activeDraft) return;
    const baseFighter = decayEval ? decayEval.updatedFighter : fighter;
    const reward = calculateWorkoutRewards({
      fighter: baseFighter,
      exercises,
      pastWorkouts: workouts,
      durationSec,
      nowMs: Date.now(),
    });

    const cleanExercises = JSON.parse(JSON.stringify(exercises)) as LoggedExercise[];
    const sessionPayload: Omit<WorkoutSession, 'id'> = {
      ownerId: fighter.uid,
      routineName: activeDraft.routineName.slice(0, 80),
      durationSec: Math.max(0, Math.round(durationSec)),
      workingSetsCount: reward.workingSetsCount,
      cardioMinutes: reward.cardioMinutes,
      mobilityMinutes: reward.mobilityMinutes,
      totalVolumeLbs: reward.totalVolumeLbs,
      prCount: reward.prHighlights.length,
      isValidSession: reward.isValidSession,
      prPromoted: reward.prPromoted,
      xpEarned: reward.xpEarned,
      attributeXpGains: reward.attributeXpGains,
      bpEarned: reward.bpEarned,
      streakMultiplier: reward.streakMultiplier,
      zenkaiApplied: reward.zenkaiApplied,
      levelBefore: reward.levelBefore,
      levelAfter: reward.levelAfter,
      powerLevelAfter: reward.powerLevelAfter,
      exercises: cleanExercises,
      prHighlights: reward.prHighlights,
      completedAtMs: Date.now(),
      createdAt: new Date().toISOString(),
    };

    try {
      await Promise.all([
        saveFighterProfile(reward.updatedFighter),
        createWorkoutSession(sessionPayload),
      ]);
      setActiveDraft(null);
      setShowActiveSession(false);
      setPowerUpReward(reward);
      setActiveTab('gym');
    } catch (err) {
      console.error(err);
      showToast('Could not save workout. Check connection and retry.');
    }
  };

  const handleSaveRoutine = async (routine: {
    id?: string;
    name: string;
    category: RoutineCategory;
    notes: string;
    exercises: RoutineExerciseTemplate[];
  }) => {
    if (!fighter) return;
    try {
      await upsertCustomRoutine(fighter.uid, routine);
      showToast(routine.id ? 'Routine updated.' : 'Routine saved.');
    } catch (err) {
      console.error(err);
      showToast('Failed to save routine.');
    }
  };

  const handleDeleteRoutine = async (routineId: string) => {
    try {
      await removeCustomRoutine(routineId);
      showToast('Routine deleted.');
    } catch (err) {
      console.error(err);
      showToast('Failed to delete routine.');
    }
  };

  const handlePersistBattleState = useCallback(
    (nextState: ActiveBattleState | null) => {
      setBattleTurnLocked(
        Boolean(nextState && nextState.outcome === 'ongoing' && nextState.turnStarted)
      );
      if (!fighter) return;
      saveLocalActiveBattle(fighter.uid, nextState);
      patchFighterProfile(fighter.uid, {
        activeBattle: nextState ? sanitizeForFirestore(nextState) : null,
      }).catch((err) => console.error('Active battle persist error', err));
    },
    [fighter]
  );

  const handleFleeProceduralEncounter = async (slotId: string) => {
    if (!fighter) return;
    const nextEncounters = fighter.activeEncounters.map((slot) =>
      slot.id === slotId ? { ...slot, status: 'fled' as const } : slot
    );
    await patchFighterProfile(fighter.uid, { activeEncounters: nextEncounters });
    showToast('Encounter fled.');
  };

  const handleDismissMerchant = async (slotId: string) => {
    if (!fighter) return;
    const nextEncounters = fighter.activeEncounters.map((slot) =>
      slot.id === slotId
        ? {
            ...slot,
            status: 'resolved' as const,
            ...(slot.merchant ? { merchant: { ...slot.merchant, dismissed: true } } : {}),
          }
        : slot
    );
    await patchFighterProfile(fighter.uid, { activeEncounters: nextEncounters });
    setActiveMerchantSlotId((curr) => (curr === slotId ? null : curr));
    showToast('Wandering Merchant dismissed.');
  };

  const handleBuyMerchantOffer = async (slotId: string, offer: ShopStockOffer) => {
    if (!fighter || offer.purchased) return;
    const price = getDiscountedPrice(offer.basePriceZeni, fighter.lineage === 'frost');
    if (fighter.zeni < price) {
      showToast('Not enough Zeni for that offer.');
      return;
    }

    let nextZeni = fighter.zeni - price;
    let nextBeans = fighter.recoveryBeans;
    const nextEquipment = [...fighter.unlockedEquipment];
    const nextCosmetics = [...fighter.unlockedCosmetics];
    const nextScars = [...fighter.unlockedScars];
    const nextAuras = [...fighter.unlockedAuras];
    const dupSalvage = Math.round(offer.basePriceZeni * SALVAGE_RATE);
    let msg = `Purchased ${offer.name}`;

    if (offer.kind === 'bean') {
      nextBeans += 1;
      msg = 'Acquired rare Recovery Bean!';
    } else if (offer.kind === 'equipment') {
      if (nextEquipment.includes(offer.itemId)) {
        nextZeni += dupSalvage;
        msg = `Duplicate ${offer.name} salvaged for +${dupSalvage} Zeni.`;
      } else {
        nextEquipment.push(offer.itemId);
      }
    } else {
      const scarId = parseScarShopId(offer.itemId);
      const cosItem = getCosmeticById(offer.itemId);
      if (scarId) {
        if (nextScars.includes(scarId)) {
          nextZeni += dupSalvage;
          msg = `Duplicate ${offer.name} salvaged for +${dupSalvage} Zeni.`;
        } else {
          nextScars.push(scarId);
          msg = `Purchased ${offer.name}! Equip it in Restyle.`;
        }
      } else if (cosItem?.slot === 'aura') {
        if (nextAuras.includes(offer.itemId)) {
          nextZeni += dupSalvage;
          msg = `Duplicate ${offer.name} salvaged for +${dupSalvage} Zeni.`;
        } else {
          nextAuras.push(offer.itemId);
          msg = `Purchased ${offer.name}! Equip it in Restyle.`;
        }
      } else if (nextCosmetics.includes(offer.itemId)) {
        nextZeni += dupSalvage;
        msg = `Duplicate ${offer.name} salvaged for +${dupSalvage} Zeni.`;
      } else {
        nextCosmetics.push(offer.itemId);
      }
    }

    let resolvedNow = false;
    const nextEncounters = fighter.activeEncounters.map((slot) => {
      if (slot.id !== slotId || !slot.merchant) return slot;
      const updatedOffers = slot.merchant.offers.map((o) =>
        o.slotId === offer.slotId ? { ...o, purchased: true } : o
      );
      const allPurchased = updatedOffers.every((o) => o.purchased);
      if (allPurchased) resolvedNow = true;
      return {
        ...slot,
        status: allPurchased ? ('resolved' as const) : slot.status,
        merchant: {
          ...slot.merchant,
          offers: updatedOffers,
        },
      };
    });

    await patchFighterProfile(fighter.uid, {
      zeni: nextZeni,
      recoveryBeans: nextBeans,
      unlockedEquipment: nextEquipment,
      unlockedCosmetics: nextCosmetics,
      unlockedScars: nextScars,
      unlockedAuras: nextAuras,
      activeEncounters: nextEncounters,
    });
    if (resolvedNow) {
      setActiveMerchantSlotId((curr) => (curr === slotId ? null : curr));
      showToast(`${msg} All wares sold — merchant departed.`);
    } else {
      showToast(msg);
    }
  };

  const handleOpenLootCache = async (slotId: string) => {
    if (!fighter) return;
    const reward = openLootCache({
      playerLevel: fighter.level,
      lineage: fighter.lineage,
      defeatedBossIds: fighter.defeatedBossIds,
      ownedEquipmentIds: fighter.unlockedEquipment,
      ownedCosmeticIds: fighter.unlockedCosmetics,
      cosmeticPool: COSMETIC_ARMOR_POOL,
    });
    const nextZeni = fighter.zeni + reward.zeniEarned + reward.drop.salvageZeni;
    const nextBp = fighter.battlePoints + reward.bpBonus;
    const nextBeans = fighter.recoveryBeans + (reward.recoveryBeanAwarded ? 1 : 0);
    const nextEquipment =
      reward.drop.kind === 'equipment' && !reward.drop.isDuplicate
        ? [...fighter.unlockedEquipment, reward.drop.itemId]
        : fighter.unlockedEquipment;
    const nextCosmetics =
      reward.drop.kind === 'cosmetic' && !reward.drop.isDuplicate
        ? [...fighter.unlockedCosmetics, reward.drop.itemId]
        : fighter.unlockedCosmetics;

    const nextEncounters = fighter.activeEncounters.map((slot) =>
      slot.id === slotId ? { ...slot, status: 'resolved' as const, cacheReward: reward } : slot
    );

    await patchFighterProfile(fighter.uid, {
      zeni: nextZeni,
      battlePoints: nextBp,
      recoveryBeans: nextBeans,
      unlockedEquipment: nextEquipment,
      unlockedCosmetics: nextCosmetics,
      activeEncounters: nextEncounters,
    });
    showToast(
      `Cache: +${reward.zeniEarned}z${reward.bpBonus ? ` · +${reward.bpBonus} BP` : ''}${reward.recoveryBeanAwarded ? ' · +1 Bean!' : ''} · ${reward.drop.name}${reward.drop.isDuplicate ? ` (dup +${reward.drop.salvageZeni}z)` : ''}`
    );
  };

  const handleCombatComplete = async (payload: CombatCompletionPayload) => {
    if (!fighter) return;
    const { state, summary, sagaRewards, proceduralDrop, recoveryBeanAwarded } = payload;
    const isVictory = summary.outcome === 'victory';

    let nextZeni = summary.nextZeni;
    let nextBeans = fighter.recoveryBeans + (recoveryBeanAwarded ? 1 : 0);
    const nextDefeated =
      isVictory && state.encounterType === 'saga' && state.bossId && !fighter.defeatedBossIds.includes(state.bossId)
        ? [...fighter.defeatedBossIds, state.bossId]
        : fighter.defeatedBossIds;
    const nextCosmetics = [...fighter.unlockedCosmetics];
    const nextEquipment = [...fighter.unlockedEquipment];
    const nextMoves = [...fighter.unlockedMoves];

    let droppedCosmeticId = '';
    let droppedEquipmentId = '';
    let droppedMoveId = '';
    let salvageZeni = 0;

    if (sagaRewards) {
      nextZeni += sagaRewards.roll1.zeniEarned;
      if (!nextMoves.includes(sagaRewards.techniqueId)) {
        nextMoves.push(sagaRewards.techniqueId);
      }
      droppedMoveId = sagaRewards.techniqueId;
      if (sagaRewards.roll2.kind === 'cosmetic') {
        droppedCosmeticId = sagaRewards.roll2.itemId;
        if (sagaRewards.roll2.isDuplicate) {
          salvageZeni += sagaRewards.roll2.salvageZeni;
        } else if (!nextCosmetics.includes(sagaRewards.roll2.itemId)) {
          nextCosmetics.push(sagaRewards.roll2.itemId);
        }
      } else {
        droppedEquipmentId = sagaRewards.roll2.itemId;
        if (sagaRewards.roll2.isDuplicate) {
          salvageZeni += sagaRewards.roll2.salvageZeni;
        } else if (!nextEquipment.includes(sagaRewards.roll2.itemId)) {
          nextEquipment.push(sagaRewards.roll2.itemId);
        }
      }
    } else if (proceduralDrop) {
      if (proceduralDrop.kind === 'cosmetic') {
        droppedCosmeticId = proceduralDrop.itemId;
        if (proceduralDrop.isDuplicate) {
          salvageZeni += proceduralDrop.salvageZeni;
        } else if (!nextCosmetics.includes(proceduralDrop.itemId)) {
          nextCosmetics.push(proceduralDrop.itemId);
        }
      } else {
        droppedEquipmentId = proceduralDrop.itemId;
        if (proceduralDrop.isDuplicate) {
          salvageZeni += proceduralDrop.salvageZeni;
        } else if (!nextEquipment.includes(proceduralDrop.itemId)) {
          nextEquipment.push(proceduralDrop.itemId);
        }
      }
    }

    nextZeni += salvageZeni;
    const nextEncounters = state.encounterSlotId
      ? fighter.activeEncounters.map((slot) =>
          slot.id === state.encounterSlotId ? { ...slot, status: 'resolved' as const } : slot
        )
      : fighter.activeEncounters;

    const zeniEarnedTotal = Math.max(
      0,
      (summary.zeniDelta > 0 ? summary.zeniDelta : 0) + (sagaRewards?.roll1.zeniEarned || 0)
    );

    const rawLog: Omit<BattleLog, 'id'> = {
      ownerId: fighter.uid,
      encounterType: state.encounterType,
      bossId: state.bossId || state.battleId,
      bossName: state.enemy.name,
      ...(state.enemyTier ? { enemyTier: state.enemyTier } : {}),
      isBandit: state.isBandit,
      isReplay: state.isReplay,
      outcome: summary.outcome,
      emboldenedRefund: summary.emboldenedRefund,
      bpSpent: Math.max(0, Math.round(summary.bpSpent)),
      turnsTaken: Math.max(isVictory ? 1 : 0, Math.round(summary.turnsTaken)),
      zeniEarned: Math.max(0, Math.round(zeniEarnedTotal)),
      zeniLost: Math.max(0, Math.round(summary.zeniLost)),
      salvageZeni: Math.max(0, Math.round(salvageZeni)),
      droppedCosmeticId,
      ...(droppedEquipmentId ? { droppedEquipmentId } : {}),
      droppedMoveId,
      recoveryBeanAwarded,
      fighterLevel: fighter.level,
      completedAtMs: Date.now(),
      createdAt: new Date().toISOString(),
    };

    try {
      clearLocalActiveBattle(fighter.uid);
      await Promise.all([
        patchFighterProfile(fighter.uid, {
          battlePoints: summary.nextBp,
          zeni: nextZeni,
          recoveryBeans: nextBeans,
          prSurgeStacks: 0,
          defeatedBossIds: nextDefeated,
          unlockedCosmetics: nextCosmetics,
          unlockedEquipment: nextEquipment,
          unlockedMoves: nextMoves,
          activeEncounters: nextEncounters,
          activeBattle: null,
        }),
        createBattleLog(sanitizeForFirestore(rawLog)),
      ]);
      showToast(
        isVictory
          ? `Victory over ${state.enemy.name}!`
          : `Defeated by ${state.enemy.name}.`
      );
      setBattleTurnLocked(false);
      setActiveDuel(null);
      setActiveTab('radar');
    } catch (err) {
      console.error(err);
      showToast('Failed to record battle outcome.');
    }
  };

  if (!authReady || fighterLoading) {
    return (
      <div className="hg-loading">
        <div className="hg-spinner" />
        <p className="hg-section-kicker">CALIBRATING GRAVITY GYM...</p>
      </div>
    );
  }

  const authFallbackBanner =
    authErrorBanner || (needsStandaloneBrowser && !user) ? (
      <div className="auth-banner">
        <div>
          <strong className="font-display">Sign-In Required to Save Progress</strong>
          <div className="hg-text-xs">
            {authErrorBanner ||
              'If embedded previews block the sign-in popup, open HyperGravity directly in a browser tab.'}
          </div>
        </div>
        <a
          className="hg-btn hg-btn-cyan hg-btn-sm"
          href={getStandaloneUrl()}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={14} /> Open in Browser
        </a>
      </div>
    ) : null;

  // First-time visitor OR signed-in user without a fighter yet -> Interactive Character Forge (NO login wall)
  if (!user || !fighter) {
    return (
      <div className="hg-shell" style={{ paddingLeft: 0, paddingBottom: 24 }}>
        <header className="hg-topbar">
          <div className="hg-brand">
            <img src="/icon-192.svg" alt="HyperGravity" className="hg-brand-mark" />
            <div className="hg-brand-text">
              <span className="hg-brand-title">HyperGravity</span>
              <span className="hg-brand-sub">100G Workout RPG</span>
            </div>
          </div>
          <div className="hg-topbar-actions">
            {import.meta.env.DEV && devBypassActive && (
              <span className="hg-stat-chip bp" title="Local Dev Bypass Active">
                DEV BYPASS
              </span>
            )}
            {user ? (
              <button
                type="button"
                className="hg-btn hg-btn-ghost hg-btn-sm"
                onClick={devBypassActive ? handleExitDevBypass : signOutUser}
              >
                <LogOut size={14} /> {devBypassActive ? 'Exit Dev' : 'Sign Out'}
              </button>
            ) : (
              <>
                {import.meta.env.DEV && (
                  <button
                    type="button"
                    className="hg-btn hg-btn-cyan hg-btn-sm"
                    onClick={handleEnableDevBypass}
                  >
                    <Zap size={14} /> Dev Bypass
                  </button>
                )}
                <button
                  type="button"
                  className="hg-btn hg-btn-primary hg-btn-sm"
                  onClick={handleSignIn}
                >
                  <LogIn size={14} /> Sign In
                </button>
              </>
            )}
          </div>
        </header>

        <main className="hg-main">
          {authFallbackBanner}
          <section style={{ marginBottom: 14 }}>
            <p className="hg-section-kicker">Fighter Creation</p>
            <h1
              className="font-display"
              style={{
                fontSize: 'clamp(1.45rem, 3.8vw, 2.2rem)',
                fontWeight: 700,
                textTransform: 'uppercase',
                marginTop: 2,
              }}
            >
              Forge Your Martial Artist
            </h1>
            <p className="hg-secondary hg-text-sm" style={{ maxWidth: 620, margin: '4px 0 0' }}>
              Choose a lineage, customize your warrior, and log real workouts to surge your Power Level and challenge Saga Bosses.
            </p>
          </section>

          <CharacterCreator
            key={
              user?.uid
                ? `create-${user.uid}-${carryoverPrefs?.weeklyTarget ?? 'default'}`
                : 'create-anon'
            }
            mode="create"
            initialWeeklyTarget={carryoverPrefs?.weeklyTarget ?? 4}
            onSubmit={handleCreateFighter}
            isSaving={isSavingFighter}
            submitLabel={
              user ? 'Forge Fighter' : 'Sign In & Forge Fighter'
            }
          />
        </main>
        {toast && <div className="hg-toast">{toast}</div>}
      </div>
    );
  }

  // Signed-in Fighter Experience
  const evalState = decayEval!;
  const lineageDef = LINEAGES[fighter.lineage];
  const physique = getPhysiqueTier(fighter.level);
  const unlockedForms = getUnlockedTransformations(fighter.lineage, fighter.level);
  const isBattleLocked = Boolean(
    activeDuel &&
      (battleTurnLocked ||
        (fighter.activeBattle?.outcome === 'ongoing' && fighter.activeBattle.turnStarted))
  );
  const handleSwitchTab = (target: AppTab) => {
    if (isBattleLocked && target !== 'radar') {
      showToast('Combat locked after Turn 1 — finish the battle before leaving Radar!');
      return;
    }
    setSettingsOpen(false);
    if (target !== 'gym') setShowActiveSession(false);
    if (target !== 'radar') {
      setActiveDuel(null);
      setActiveMerchantSlotId(null);
    }
    setActiveTab(target);
  };
  const nextMilestone = getNextTransformationMilestone(
    fighter.lineage,
    fighter.level
  );
  const xpNeeded = xpRequiredForLevel(fighter.level);
  const xpPct = Math.min(100, Math.round((fighter.currentXp / xpNeeded) * 100));
  const streakMult = fighter.streakActive ? STREAK_XP_MULTIPLIER : 1.0;
  const weeklyPct = Math.min(
    100,
    Math.round((fighter.workoutsThisWeek / fighter.weeklyTarget) * 100)
  );
  const pendingEncounterCount = (fighter.activeEncounters || []).filter(
    hasActionableEncounter
  ).length;
  const activeMerchantSlot = activeMerchantSlotId
    ? (fighter.activeEncounters || []).find(
        (slot) =>
          slot.id === activeMerchantSlotId &&
          slot.kind === 'merchant' &&
          hasActionableEncounter(slot)
      ) ?? null
    : null;

  const deckStatusBadge = (() => {
    if (evalState.status === 'frozen') {
      return {
        cls: 'hg-badge-cyan',
        label: `SHIELDED · ${Math.max(1, Math.ceil(evalState.hoursUntilDecay))}H`,
      };
    }
    if (evalState.status === 'warning') {
      return { cls: 'hg-badge-amber', label: 'RUST WARNING' };
    }
    if (evalState.isRusty) {
      return { cls: 'hg-badge-red', label: 'RUST' };
    }
    return {
      cls: 'hg-badge-emerald',
      label: `PRIME · ${Math.ceil(evalState.hoursUntilDecay)}H`,
    };
  })();

  const isDeckActive = activeTab === 'deck' && !showActiveSession && !activeDuel && !activeMerchantSlot;
  const isGymActive = activeTab === 'gym' || showActiveSession;
  const isRadarActive = activeTab === 'radar' || Boolean(activeDuel) || Boolean(activeMerchantSlot);
  const isShopActive = activeTab === 'shop' && !showActiveSession && !activeDuel && !activeMerchantSlot;
  const isStatsActive = activeTab === 'stats' && !showActiveSession && !activeDuel && !activeMerchantSlot;

  return (
    <div className="hg-shell">
      <header className="hg-topbar">
        <div className="hg-brand hg-brand--authed">
          <img src="/icon-192.svg" alt="HyperGravity" className="hg-brand-mark" />
          <div className="hg-brand-text">
            <span className="hg-brand-title">HyperGravity</span>
            <span className="hg-brand-sub">
              Lv {fighter.level}
              <span className="hg-brand-lineage"> · {lineageDef.shortName}</span>
            </span>
          </div>
        </div>

        <div className="hg-topbar-stats">
          <span className="hg-stat-chip bp" title="Battle Points">
            <Zap size={13} /> {fighter.battlePoints.toLocaleString()} BP
          </span>
          <span className="hg-stat-chip zeni" title="Zeni">
            <Coins size={13} /> {fighter.zeni.toLocaleString()}
          </span>
          {evalState.isRusty && (
            <span className="hg-stat-chip rusty" title="Rust decay active">
              <AlertTriangle size={13} /> RUST
            </span>
          )}
        </div>

        <div className="hg-topbar-actions" ref={settingsWrapRef}>
          <button
            type="button"
            className="hg-btn-icon"
            aria-label="Preferences and account"
            aria-expanded={settingsOpen}
            aria-haspopup="dialog"
            title="Preferences & account"
            onClick={() => setSettingsOpen((v) => !v)}
            style={
              settingsOpen
                ? { borderColor: 'var(--accent-amber)', color: 'var(--accent-gold)' }
                : undefined
            }
          >
            <SlidersHorizontal size={17} />
          </button>

          {settingsOpen && (
            <div
              className="hg-settings-popover anim-slam-in"
              role="dialog"
              aria-label="Capsule Preferences"
            >
              <div className="hg-between">
                <span className="hg-section-kicker">Capsule Settings</span>
                <span className="font-mono hg-text-xs hg-muted">{fighter.name}</span>
              </div>

              <div className="hg-col" style={{ gap: 6 }}>
                <span className="font-mono hg-text-xs hg-secondary">WEIGHT UNIT</span>
                <div className="hg-seg-group">
                  <button
                    type="button"
                    className={`hg-seg-btn ${fighter.unitWeight === 'lbs' ? 'active' : ''}`}
                    onClick={() => handleSetUnitsWeight('lbs')}
                  >
                    LBS
                  </button>
                  <button
                    type="button"
                    className={`hg-seg-btn ${fighter.unitWeight === 'kg' ? 'active' : ''}`}
                    onClick={() => handleSetUnitsWeight('kg')}
                  >
                    KG
                  </button>
                </div>
              </div>

              <div className="hg-col" style={{ gap: 6 }}>
                <span className="font-mono hg-text-xs hg-secondary">DISTANCE UNIT</span>
                <div className="hg-seg-group">
                  <button
                    type="button"
                    className={`hg-seg-btn ${fighter.unitDistance === 'mi' ? 'active' : ''}`}
                    onClick={() => handleSetUnitsDistance('mi')}
                  >
                    MI
                  </button>
                  <button
                    type="button"
                    className={`hg-seg-btn ${fighter.unitDistance === 'km' ? 'active' : ''}`}
                    onClick={() => handleSetUnitsDistance('km')}
                  >
                    KM
                  </button>
                </div>
              </div>

              <div className="hg-col" style={{ gap: 6 }}>
                <span className="font-mono hg-text-xs hg-secondary">SOUND CHIMES</span>
                <div className="hg-seg-group">
                  <button
                    type="button"
                    className={`hg-seg-btn ${!fighter.soundMuted ? 'active' : ''}`}
                    onClick={() => handleSetMute(false)}
                  >
                    <Volume2 size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                    ON
                  </button>
                  <button
                    type="button"
                    className={`hg-seg-btn ${fighter.soundMuted ? 'active' : ''}`}
                    onClick={() => handleSetMute(true)}
                  >
                    <VolumeX size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                    MUTED
                  </button>
                </div>
              </div>

              <div className="hg-col" style={{ gap: 6 }}>
                <div className="hg-between" style={{ gap: 6 }}>
                  <span className="font-mono hg-text-xs hg-secondary">WEEKLY TARGET</span>
                  <span className="font-mono hg-text-xs" style={{ color: 'var(--accent-gold)', fontWeight: 700 }}>
                    {fighter.weeklyTarget}×/wk
                  </span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, 1fr)',
                    gap: 4,
                  }}
                >
                  {([2, 3, 4, 5, 6] as const).map((t) => {
                    const isActive = fighter.weeklyTarget === t;
                    const isQueued =
                      fighter.pendingWeeklyTarget !== null &&
                      fighter.pendingWeeklyTarget !== fighter.weeklyTarget &&
                      fighter.pendingWeeklyTarget === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        className={`hg-seg-btn ${isActive ? 'active' : ''}`}
                        style={{
                          flexDirection: 'column',
                          lineHeight: 1.05,
                          padding: '5px 2px',
                          ...(isQueued
                            ? {
                                borderColor: 'var(--accent-sky)',
                                color: 'var(--accent-sky)',
                                background: 'rgba(56, 189, 248, 0.14)',
                              }
                            : undefined),
                        }}
                        onClick={() => handleUpdateWeeklyTarget(t)}
                      >
                        <span>{t}×</span>
                        {isQueued && (
                          <span className="font-mono" style={{ fontSize: '0.52rem', display: 'block' }}>
                            NEXT
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {fighter.pendingWeeklyTarget !== null &&
                  fighter.pendingWeeklyTarget !== fighter.weeklyTarget && (
                    <span className="font-mono" style={{ fontSize: '0.66rem', color: 'var(--accent-sky)' }}>
                      Queued: {fighter.pendingWeeklyTarget}× (applies Monday)
                    </span>
                  )}
              </div>

              <div
                className="hg-col"
                style={{
                  gap: 6,
                  paddingTop: 8,
                  borderTop: '1px solid var(--border-steel)',
                }}
              >
                <button
                  type="button"
                  className="hg-btn hg-btn-ghost hg-btn-sm"
                  style={{ width: '100%', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.45)' }}
                  onClick={() => {
                    setSettingsOpen(false);
                    setDeleteError(null);
                    setShowDeleteModal(true);
                  }}
                >
                  <Trash2 size={14} /> Delete Character
                </button>
                <button
                  type="button"
                  className="hg-btn hg-btn-ghost hg-btn-sm"
                  style={{ width: '100%', color: '#fca5a5' }}
                  onClick={() => {
                    setSettingsOpen(false);
                    if (devBypassActive) {
                      handleExitDevBypass();
                    } else {
                      signOutUser();
                    }
                  }}
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <nav className="hg-nav" aria-label="Primary navigation">
        <button
          id="nav-deck"
          type="button"
          aria-current={isDeckActive ? 'page' : undefined}
          aria-disabled={isBattleLocked || undefined}
          title={isBattleLocked ? 'Finish locked battle before leaving Radar' : 'Deck'}
          className={`hg-nav-btn ${isDeckActive ? 'active' : ''}`}
          style={isBattleLocked ? { opacity: 0.48 } : undefined}
          onClick={() => handleSwitchTab('deck')}
        >
          <Shield size={20} />
          <span>Deck</span>
        </button>
        <button
          id="nav-gym"
          type="button"
          aria-current={isGymActive ? 'page' : undefined}
          aria-disabled={isBattleLocked || undefined}
          title={isBattleLocked ? 'Finish locked battle before leaving Radar' : 'Gym'}
          className={`hg-nav-btn ${isGymActive ? 'active' : ''}`}
          style={isBattleLocked ? { opacity: 0.48 } : undefined}
          onClick={() => handleSwitchTab('gym')}
        >
          <Dumbbell size={20} />
          <span>Gym</span>
          {activeDraft && (
            <span className="hg-nav-badge" aria-label="Session in progress">
              !
            </span>
          )}
        </button>
        <button
          id="nav-radar"
          type="button"
          aria-current={isRadarActive ? 'page' : undefined}
          className={`hg-nav-btn ${isRadarActive ? 'active' : ''}`}
          onClick={() => handleSwitchTab('radar')}
        >
          <Swords size={20} />
          <span>Radar</span>
          {pendingEncounterCount > 0 && !activeDuel && (
            <span
              className="hg-nav-dot"
              title={`${pendingEncounterCount} pending encounter${pendingEncounterCount === 1 ? '' : 's'} on Radar`}
              aria-label="Pending Radar encounters"
            />
          )}
        </button>
        <button
          id="nav-shop"
          type="button"
          aria-current={isShopActive ? 'page' : undefined}
          aria-disabled={isBattleLocked || undefined}
          title={isBattleLocked ? 'Finish locked battle before leaving Radar' : 'Shop'}
          className={`hg-nav-btn ${isShopActive ? 'active' : ''}`}
          style={isBattleLocked ? { opacity: 0.48 } : undefined}
          onClick={() => handleSwitchTab('shop')}
        >
          <ShoppingBag size={20} />
          <span>Shop</span>
        </button>
        <button
          id="nav-stats"
          type="button"
          aria-current={isStatsActive ? 'page' : undefined}
          aria-disabled={isBattleLocked || undefined}
          title={isBattleLocked ? 'Finish locked battle before leaving Radar' : 'Stats'}
          className={`hg-nav-btn ${isStatsActive ? 'active' : ''}`}
          style={isBattleLocked ? { opacity: 0.48 } : undefined}
          onClick={() => handleSwitchTab('stats')}
        >
          <BarChart3 size={20} />
          <span>Stats</span>
        </button>
      </nav>

      <main className="hg-main">
        {dataError && (
          <div className="rust-banner">
            <span>{dataError}</span>
          </div>
        )}

        {activeDuel ? (
          <CombatStage
            fighter={fighter}
            boss={activeDuel.boss}
            encounterSlot={activeDuel.encounterSlot}
            initialBattleState={activeDuel.initialBattleState}
            isReplay={activeDuel.isReplay}
            onPersistBattleState={handlePersistBattleState}
            onBattleComplete={handleCombatComplete}
            onFleeProceduralEncounter={handleFleeProceduralEncounter}
            onPreTurnExit={() => {
              setBattleTurnLocked(false);
              setActiveDuel(null);
              setActiveTab('radar');
            }}
          />
        ) : activeMerchantSlot ? (
          <WanderingMerchantPage
            fighter={fighter}
            slot={activeMerchantSlot}
            onBuyOffer={handleBuyMerchantOffer}
            onDismiss={handleDismissMerchant}
            onBack={() => setActiveMerchantSlotId(null)}
          />
        ) : showActiveSession && activeDraft ? (
          <ActiveWorkoutSession
            fighter={fighter}
            routineName={activeDraft.routineName}
            exercises={activeDraft.exercises}
            startedAtMs={activeDraft.startedAtMs}
            pastWorkouts={workouts}
            onUpdateDraft={(exercises) =>
              setActiveDraft((prev) => (prev ? { ...prev, exercises } : null))
            }
            onFinish={handleFinishWorkout}
            onDiscard={() => {
              setActiveDraft(null);
              setShowActiveSession(false);
              showToast('Session discarded.');
            }}
          />
        ) : (
          <>
            {evalState.isRusty && (
              <div className="rust-banner">
                <div className="hg-row">
                  <AlertTriangle size={19} style={{ flexShrink: 0 }} />
                  <div>
                    <strong className="font-display">
                      {evalState.status === 'warning' ? 'RUST WARNING' : 'RUST ACTIVE'}
                    </strong>
                    <div className="hg-text-xs">{evalState.summaryText}</div>
                  </div>
                </div>
                <div className="hg-row-wrap">
                  {fighter.recoveryBeans > 0 && (
                    <button
                      type="button"
                      className="hg-btn hg-btn-emerald hg-btn-sm"
                      onClick={handleConsumeBean}
                    >
                      <Leaf size={14} /> Use Bean (+24h)
                    </button>
                  )}
                  <button
                    type="button"
                    className="hg-btn hg-btn-primary hg-btn-sm"
                    onClick={() => setActiveTab('gym')}
                  >
                    <Dumbbell size={14} /> Start Workout
                  </button>
                </div>
              </div>
            )}

            {fighter.zenkaiActive && (
              <div className="zenkai-banner">
                <div className="hg-row">
                  <Sparkles size={19} style={{ flexShrink: 0 }} />
                  <div>
                    <strong className="font-display">
                      ZENKAI COMEBACK · 2.0× XP
                    </strong>
                    <div className="hg-text-xs">
                      Accelerated recovery XP active up to Peak Lv {fighter.peakLevel}.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="hg-btn hg-btn-primary hg-btn-sm"
                  onClick={() => setActiveTab('gym')}
                >
                  Train Now
                </button>
              </div>
            )}

            {activeTab === 'deck' && (() => {
              const attrLevels = getAttributeLevels(fighter.attributes);
              const derived = computeDerivedCombatStats({
                baseAttributes: attrLevels,
                lineageId: fighter.lineage,
                activeEquipmentId: fighter.activeEquipmentId,
                formMult: 1,
                prSurgeStacks: fighter.prSurgeStacks || 0,
              });
              const consistencyState = evalState.isRusty
                ? 'rusty'
                : fighter.zenkaiActive
                ? 'zenkai'
                : fighter.streakActive
                ? 'streak'
                : 'prime';
              return (
                <div className="hg-col" style={{ gap: 14 }}>
                  <div className="deck-grid">
                    <section
                      className={`fighter-stage ${evalState.isRusty ? 'rusty' : ''}`}
                    >
                      <div
                        className={`power-readout-box ${evalState.isRusty ? 'rusty' : ''}`}
                      >
                        <div>
                          <span className="hg-section-kicker">Power Level</span>
                          <div className="power-readout-value">
                            Lv {fighter.level}
                          </div>
                          <div className="font-mono hg-text-xs hg-muted">
                            Scouter: {fighter.powerLevel.toLocaleString()}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span className={`hg-badge ${deckStatusBadge.cls}`}>
                            {deckStatusBadge.label}
                          </span>
                          <div className="hg-text-xs hg-muted" style={{ marginTop: 3 }}>
                            T{physique.tier} · {physique.label}
                          </div>
                        </div>
                      </div>

                      {fighter.prSurgeStacks > 0 && (
                        <div
                          className="hg-badge hg-badge-amber"
                          style={{ width: '100%', justifyContent: 'center', marginBottom: 6 }}
                        >
                          <Flame size={12} /> PR Combat Surge ×{fighter.prSurgeStacks} (+{fighter.prSurgeStacks * 50}% all attrs next fight)
                        </div>
                      )}

                      <div className="anim-float hg-avatar-stage-svg">
                        <FighterAvatarSVG
                          lineage={fighter.lineage}
                          appearance={fighter.appearance}
                          level={fighter.level}
                          activeFormIndex={0}
                          activeEquipmentId={fighter.activeEquipmentId}
                          isRusty={evalState.isRusty}
                          consistencyState={consistencyState}
                          size={272}
                          charging={consistencyState === 'streak' || consistencyState === 'zenkai'}
                        />
                      </div>
                      <div className="fighter-stage-ground" />

                      <div style={{ width: '100%', marginTop: 10 }}>
                        <h1
                          className="font-display"
                          style={{
                            fontSize: '1.38rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                          }}
                        >
                          {fighter.name}
                        </h1>
                        <div className="hg-text-xs hg-secondary">
                          {lineageDef.name} · {lineageDef.perkName}
                        </div>
                      </div>

                      {/* Level & XP Bar */}
                      <div style={{ width: '100%', marginTop: 12 }}>
                        <div className="hg-between hg-text-xs" style={{ marginBottom: 4 }}>
                          <span className="font-mono" style={{ fontWeight: 700 }}>
                            LV {fighter.level} → {fighter.level + 1}
                          </span>
                          <span className="font-mono hg-secondary">
                            {fighter.currentXp.toLocaleString()} /{' '}
                            {xpNeeded.toLocaleString()} XP ({xpPct}%)
                          </span>
                        </div>
                        <div className="hg-bar-track">
                          <div
                            className="hg-bar-fill xp"
                            style={{ width: `${xpPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Weekly Target Tracker */}
                      <div style={{ width: '100%', marginTop: 10 }}>
                        <div className="hg-between hg-text-xs" style={{ marginBottom: 4, flexWrap: 'wrap' }}>
                          <span className="font-mono" style={{ fontWeight: 700 }}>Weekly Target</span>
                          <span className="font-mono hg-secondary">
                            {fighter.workoutsThisWeek}/{fighter.weeklyTarget} Sessions ·{' '}
                            {fighter.streakWeeks}w ({streakMult.toFixed(2).replace(/\.00$/, '')}× XP)
                          </span>
                        </div>
                        <div className="hg-bar-track">
                          <div
                            className="hg-bar-fill hp"
                            style={{ width: `${weeklyPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Character Card Action Row */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                          gap: 8,
                          width: '100%',
                          marginTop: 12,
                        }}
                      >
                        <button
                          type="button"
                          className="hg-btn hg-btn-cyan hg-btn-sm"
                          style={{ padding: '0 6px' }}
                          onClick={() => {
                            if (isBattleLocked) {
                              showToast('Combat locked after Turn 1 — finish the battle before editing loadout!');
                              return;
                            }
                            setIsLoadoutOpen(true);
                          }}
                        >
                          <Shield size={14} /> Loadout
                        </button>
                        <button
                          type="button"
                          className="hg-btn hg-btn-ghost hg-btn-sm"
                          style={{ padding: '0 6px' }}
                          onClick={() => {
                            if (isBattleLocked) {
                              showToast('Combat locked after Turn 1 — finish the battle before restyling!');
                              return;
                            }
                            setIsEditingFighter(true);
                          }}
                        >
                          <Pencil size={14} /> Restyle
                        </button>
                        <button
                          type="button"
                          className="hg-btn hg-btn-ghost hg-btn-sm"
                          style={{ padding: '0 6px' }}
                          onClick={() => setBeansModalOpen(true)}
                        >
                          <Leaf size={14} /> Beans ({fighter.recoveryBeans})
                        </button>
                      </div>
                    </section>

                    <div className="hg-col" style={{ gap: 14 }}>
                      {/* 4 Attributes + Progress Bars + Derived Combat Stats */}
                      <section className="hg-panel">
                        <div className="hg-panel-header">
                          <h2 className="hg-panel-title">Attributes & Combat Stats</h2>
                          <span className="font-mono hg-text-xs hg-muted">
                            Peak Lv {fighter.peakLevel}
                          </span>
                        </div>

                        <div className="hg-col" style={{ gap: 8 }}>
                          {([
                            { key: 'str', label: 'STR', color: 'var(--accent-gold)' },
                            { key: 'spd', label: 'SPD', color: 'var(--accent-sky)' },
                            { key: 'end', label: 'END', color: '#fca5a5' },
                            { key: 'ki', label: 'KI', color: 'var(--accent-emerald-bright)' },
                          ] as const).map(({ key, label, color }) => {
                            const attr = fighter.attributes[key];
                            const needed = xpRequiredForAttributeLevel(attr.level);
                            const pct = Math.min(100, Math.round((attr.currentXp / needed) * 100));
                            const aff =
                              lineageDef.buffAttr === key
                                ? '+25% XP / +15% Stat'
                                : lineageDef.nerfAttr === key
                                ? '-15% XP / -10% Stat'
                                : 'Neutral';
                            return (
                              <div key={key}>
                                <div className="hg-between hg-text-xs" style={{ marginBottom: 3 }}>
                                  <span className="font-mono" style={{ fontWeight: 700, color }}>
                                    {label} Lv {attr.level}
                                    {attr.level < attr.peakLevel && (
                                      <span style={{ color: 'var(--accent-gold)', marginLeft: 6 }}>
                                        (Peak {attr.peakLevel} · 2× Zenkai)
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-mono hg-muted">
                                    {Math.round(attr.currentXp)}/{needed} XP · {aff}
                                  </span>
                                </div>
                                <div className="hg-bar-track" style={{ height: 7 }}>
                                  <div
                                    className="hg-bar-fill xp"
                                    style={{ width: `${pct}%`, background: color }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div
                          className="stat-grid-4"
                          style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-steel)' }}
                        >
                          <div className="stat-tile">
                            <div className="stat-tile-label">MAX HP</div>
                            <div className="stat-tile-val">{derived.maxHp}</div>
                          </div>
                          <div className="stat-tile">
                            <div className="stat-tile-label">MAX KI</div>
                            <div className="stat-tile-val">{derived.maxKi}</div>
                          </div>
                          <div className="stat-tile">
                            <div className="stat-tile-label">MELEE</div>
                            <div className="stat-tile-val">{Math.round(derived.baseMeleeDmg)}</div>
                          </div>
                          <div className="stat-tile">
                            <div className="stat-tile-label">STRIKE</div>
                            <div className="stat-tile-val">{derived.maxAttacks}×</div>
                          </div>
                          <div className="stat-tile">
                            <div className="stat-tile-label">DODGE</div>
                            <div className="stat-tile-val">{Math.round(derived.dodgeChance * 100)}%</div>
                          </div>
                          <div className="stat-tile">
                            <div className="stat-tile-label">CRIT</div>
                            <div className="stat-tile-val">{Math.round(derived.critChance * 100)}%</div>
                          </div>
                          <div className="stat-tile">
                            <div className="stat-tile-label">DR</div>
                            <div className="stat-tile-val">{Math.round(derived.passiveDr * 100)}%</div>
                          </div>
                          <div className="stat-tile">
                            <div className="stat-tile-label">BLOCK</div>
                            <div className="stat-tile-val">{Math.round(derived.maxBlockPct * 100)}%</div>
                          </div>
                        </div>

                        <div
                          style={{
                            marginTop: 12,
                            paddingTop: 10,
                            borderTop: '1px solid var(--border-steel)',
                          }}
                        >
                          <div className="hg-between" style={{ marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
                            <span className="hg-section-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <Sparkles size={13} /> Combat Transformations (0 Ki · 1-turn action)
                            </span>
                            <span className="hg-badge hg-badge-muted">
                              <Lock size={11} /> Next: Lv {nextMilestone.level} {nextMilestone.name}
                            </span>
                          </div>
                          <div className="hg-row-wrap" style={{ gap: 5 }}>
                            {unlockedForms.map((form) => (
                              <span key={form.index} className="hg-badge hg-badge-amber">
                                {form.shortTag} ({form.powerMult.toFixed(2).replace(/\.00$/, '')}×)
                              </span>
                            ))}
                          </div>
                        </div>
                      </section>
                    </div>
                  </div>
                </div>
              );
            })()}

            {activeTab === 'gym' && (
              <WorkoutHub
                fighter={fighter}
                customRoutines={routines}
                pastWorkouts={workouts}
                activeDraftExists={Boolean(activeDraft)}
                onStartFromTemplate={handleStartFromTemplate}
                onStartFreestyle={handleStartFreestyle}
                onResumeDraft={() => setShowActiveSession(true)}
                onOpenRadar={() => setActiveTab('radar')}
                onSaveRoutine={handleSaveRoutine}
                onDeleteRoutine={handleDeleteRoutine}
              />
            )}

            {activeTab === 'radar' && (
              <RadarHub
                fighter={fighter}
                battleLogs={battles}
                onStartProceduralEncounter={(slot) =>
                  setActiveDuel({ encounterSlot: slot, isReplay: false })
                }
                onFleeProceduralEncounter={handleFleeProceduralEncounter}
                onOpenMerchant={(slotId) => setActiveMerchantSlotId(slotId)}
                onBuyMerchantOffer={handleBuyMerchantOffer}
                onDismissMerchant={handleDismissMerchant}
                onOpenLootCache={handleOpenLootCache}
                onSelectBoss={(boss, isReplay) => setActiveDuel({ boss, isReplay })}
                onOpenDeck={() => setActiveTab('deck')}
              />
            )}

            {activeTab === 'shop' && (
              <CapsuleShop
                fighter={fighter}
                nowMs={nowTickMs}
                onBuyOffer={handleBuyShopOffer}
                onOpenDeck={() => setActiveTab('deck')}
              />
            )}

            {activeTab === 'stats' && (
              <ScouterAnalytics
                fighter={fighter}
                workouts={workouts}
                decayEval={evalState}
                nowMs={nowTickMs}
                onConsumeBean={handleConsumeBean}
              />
            )}
          </>
        )}
      </main>

      {isLoadoutOpen && (
        <div className="hg-modal-backdrop" onClick={() => setIsLoadoutOpen(false)}>
          <div
            className="hg-modal"
            style={{ maxWidth: 960 }}
            onClick={(e) => e.stopPropagation()}
          >
            <DeckLoadoutPanel
              fighter={fighter}
              onEquipEquipment={handleEquipEquipment}
              onToggleEquipMove={handleToggleEquipMove}
              onEquipCosmetic={handleEquipCosmetic}
              onClose={() => setIsLoadoutOpen(false)}
            />
          </div>
        </div>
      )}

      {beansModalOpen && (
        <div className="hg-modal-backdrop" onClick={() => setBeansModalOpen(false)}>
          <div
            className="hg-modal anim-slam-in"
            role="dialog"
            aria-modal="true"
            aria-label="Recovery Beans"
            style={{ maxWidth: 380 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hg-col" style={{ gap: 12 }}>
              <div className="hg-between">
                <h3 className="font-display" style={{ fontSize: '1.15rem', margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Leaf size={18} color="#34d399" /> Recovery Beans
                </h3>
                <button
                  type="button"
                  className="hg-btn-icon"
                  aria-label="Close Recovery Beans"
                  onClick={() => setBeansModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="hg-between" style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--bg-input)', border: '1px solid var(--border-steel)' }}>
                <span className="hg-text-xs hg-secondary">Status</span>
                <span className={`hg-badge ${deckStatusBadge.cls}`}>{deckStatusBadge.label}</span>
              </div>
              <div className="hg-between" style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--bg-input)', border: '1px solid var(--border-steel)' }}>
                <span className="hg-text-xs hg-secondary">Freeze Stacks</span>
                <span className="font-mono hg-text-xs" style={{ fontWeight: 700, color: 'var(--accent-sky)' }}>
                  {evalState.freezeStacksActive}/3 (+24h per Bean)
                </span>
              </div>
              {fighter.recoveryBeans <= 0 ? (
                <p className="hg-text-xs hg-muted" style={{ margin: 0 }}>
                  Rare drops: Loot Caches, Mini-Bosses, Saga Boss Roll 1 & Wandering Merchants.
                </p>
              ) : evalState.freezeStacksActive >= 3 ? (
                <p className="hg-text-xs hg-muted" style={{ margin: 0 }}>
                  Maximum freeze shield active (3/3 stacks). Wait for a stack to expire before using another Bean.
                </p>
              ) : (
                <p className="hg-text-xs hg-secondary" style={{ margin: 0 }}>
                  Consume 1 Recovery Bean to freeze Rust decay for +24 hours.
                </p>
              )}
              <button
                type="button"
                className="hg-btn hg-btn-emerald"
                disabled={fighter.recoveryBeans <= 0 || evalState.freezeStacksActive >= 3}
                onClick={() => {
                  handleConsumeBean();
                  setBeansModalOpen(false);
                }}
              >
                <Leaf size={15} />{' '}
                {evalState.freezeStacksActive >= 3 ? 'Max Freeze (3/3)' : 'Use Bean (+24h)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isEditingFighter && (
        <div className="hg-modal-backdrop" onClick={() => setIsEditingFighter(false)}>
          <div
            className="hg-modal"
            style={{ maxWidth: 960 }}
            onClick={(e) => e.stopPropagation()}
          >
            <CharacterCreator
              mode="edit"
              fighter={fighter}
              initialName={fighter.name}
              initialLineage={fighter.lineage}
              initialAppearance={fighter.appearance}
              initialWeeklyTarget={fighter.weeklyTarget}
              onSubmit={handleEditFighter}
              onSwitchLineage={handleSwitchLineage}
              isSaving={isSavingFighter}
              submitLabel="Save Profile"
              onCancel={() => setIsEditingFighter(false)}
            />
          </div>
        </div>
      )}

      {showDeleteModal && fighter && (
        <DeleteCharacterModal
          fighterName={fighter.name}
          fighterLevel={fighter.level}
          workoutCount={workouts.length}
          routineCount={routines.length}
          battleCount={battles.length}
          hasActiveWorkout={Boolean(activeDraft)}
          hasActiveBattle={Boolean(
            activeDuel ||
              (fighter.activeBattle && fighter.activeBattle.outcome === 'ongoing')
          )}
          isDeleting={isDeletingFighter}
          errorMessage={deleteError}
          onCancel={() => {
            if (!isDeletingFighter) {
              setShowDeleteModal(false);
              setDeleteError(null);
            }
          }}
          onConfirm={handleDeleteCharacter}
        />
      )}

      {powerUpReward && (
        <WorkoutPowerUpModal
          fighter={powerUpReward.updatedFighter}
          reward={powerUpReward}
          onClose={() => setPowerUpReward(null)}
          onOpenRadar={() => setActiveTab('radar')}
        />
      )}

      {toast && <div className="hg-toast">{toast}</div>}
    </div>
  );
}
