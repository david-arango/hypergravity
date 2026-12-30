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
  Play,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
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
  createBattleLog,
  createWorkoutSession,
  patchFighterProfile,
  removeCustomRoutine,
  saveFighterProfile,
  subscribeBattles,
  subscribeFighter,
  subscribeRoutines,
  subscribeWorkouts,
  upsertCustomRoutine,
} from './services/firestoreService';
import {
  AppTab,
  BattleLog,
  CosmeticItem,
  CosmeticSlot,
  CustomRoutine,
  FighterAppearance,
  FighterProfile,
  LineageId,
  LoggedExercise,
  RoutineCategory,
  RoutineExerciseTemplate,
  SagaBoss,
  SignatureTechnique as SignatureMove,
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
  xpRequiredForLevel,
} from './utils/progressionMath';
import { getCosmeticById } from './data/cosmeticsCatalog';
import { getTechniqueById as getSignatureMoveById } from './data/techniquesCatalog';
import { FighterAvatarSVG } from './components/avatar/FighterAvatarSVG';
import { CharacterCreator } from './components/avatar/CharacterCreator';
import { CapsuleShop } from './components/avatar/CapsuleShop';
import { WorkoutHub } from './components/workout/WorkoutHub';
import { ActiveWorkoutSession } from './components/workout/ActiveWorkoutSession';
import { WorkoutPowerUpModal } from './components/workout/WorkoutPowerUpModal';
import { ScouterAnalytics } from './components/analytics/ScouterAnalytics';
import { SagaArena } from './components/battle/SagaArena';
import { BossDuelStage } from './components/battle/BossDuelStage';

interface ActiveWorkoutDraft {
  routineName: string;
  exercises: LoggedExercise[];
  startedAtMs: number;
}

interface ActiveDuel {
  boss: SagaBoss;
  isReplay: boolean;
}

function makeSetId(): string {
  return `set_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function hydrateTemplateExercises(
  templates: RoutineExerciseTemplate[]
): LoggedExercise[] {
  return templates.map((t) => ({
    exerciseId: t.exerciseId,
    name: t.name,
    category: t.category,
    format: t.format,
    modality: t.modality,
    isLegExercise: t.isLegExercise,
    restSeconds: t.restSeconds,
    sets: Array.from({ length: Math.max(1, t.targetSets || 3) }, () => ({
      id: makeSetId(),
      tag: 'working' as const,
      completed: false,
      weightLbs: 0,
      reps: t.targetReps || 10,
      durationSec: t.targetDurationSec || 60,
      distanceMiles: t.targetDistanceMiles || 1,
      rpe: 7,
    })),
  }));
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [fighterLoading, setFighterLoading] = useState(false);

  const [fighter, setFighter] = useState<FighterProfile | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [routines, setRoutines] = useState<CustomRoutine[]>([]);
  const [battles, setBattles] = useState<BattleLog[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('deck');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isEditingFighter, setIsEditingFighter] = useState(false);
  const [isSavingFighter, setIsSavingFighter] = useState(false);

  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [showActiveSession, setShowActiveSession] = useState(false);
  const [powerUpReward, setPowerUpReward] =
    useState<WorkoutRewardCalculation | null>(null);

  const [activeDuel, setActiveDuel] = useState<ActiveDuel | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [authErrorBanner, setAuthErrorBanner] = useState<string | null>(null);
  const [needsStandaloneBrowser, setNeedsStandaloneBrowser] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const decaySyncedForKey = useRef<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const settingsWrapRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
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
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      setAuthErrorBanner(null);
      if (!currentUser) {
        setFighter(null);
        setWorkouts([]);
        setRoutines([]);
        setBattles([]);
        setActiveDraft(null);
        setShowActiveSession(false);
        setActiveDuel(null);
        setIsEditingFighter(false);
        setSettingsOpen(false);
        setFighterLoading(false);
        decaySyncedForKey.current = null;
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!user) return;
    setFighterLoading(true);
    setDataError(null);
    let settled = false;

    const unsubFighter = subscribeFighter(
      user.uid,
      (profile) => {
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
  }, [user]);

  const decayEval = useMemo(() => {
    if (!fighter) return null;
    return evaluateFighterDecay(fighter, Date.now());
  }, [fighter]);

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
    const syncKey = `${fighter.uid}_${fighter.updatedAt}_${decayEval.levelsLost}_${decayEval.updatedFighter.currentWeekKey}`;
    if (decaySyncedForKey.current === syncKey) return;
    decaySyncedForKey.current = syncKey;

    const next = decayEval.updatedFighter;
    patchFighterProfile(user.uid, {
      level: next.level,
      currentXp: next.currentXp,
      powerLevel: next.powerLevel,
      attributes: next.attributes,
      streakActive: next.streakActive,
      streakWeeks: next.streakWeeks,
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

  const handleCreateFighter = async (data: {
    name: string;
    lineage: LineageId;
    appearance: FighterAppearance;
    weeklyTarget: number;
  }) => {
    setIsSavingFighter(true);
    setAuthErrorBanner(null);
    try {
      let activeUser = auth.currentUser;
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

      const freshFighter = createInitialFighter({
        uid: activeUser.uid,
        name: data.name,
        lineage: data.lineage,
        appearance: data.appearance,
        weeklyTarget: data.weeklyTarget,
      });
      await saveFighterProfile(freshFighter);
      setFighter(freshFighter);
      setActiveTab('deck');
      showToast(`${freshFighter.name} entered Gravity Gym!`);
    } catch (err) {
      console.error(err);
      showToast('Failed to forge fighter. Please try again.');
    } finally {
      setIsSavingFighter(false);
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
      await patchFighterProfile(fighter.uid, {
        name: data.name.trim().slice(0, 40) || fighter.name,
        appearance: data.appearance,
        weeklyTarget: Math.max(2, Math.min(6, Math.round(data.weeklyTarget))),
      });
      setIsEditingFighter(false);
      showToast('Fighter profile updated.');
    } catch (err) {
      console.error(err);
      showToast('Could not save profile changes.');
    } finally {
      setIsSavingFighter(false);
    }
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

  const handleSelectTransformation = async (formIndex: number) => {
    if (!fighter || !decayEval) return;
    if (decayEval.isRusty && formIndex > 0) {
      showToast('Clear Rust with a valid workout before transforming.');
      return;
    }
    const unlocked = getUnlockedTransformations(fighter.lineage, fighter.level);
    const chosen = unlocked[formIndex] || unlocked[0];
    const powerLevel = computePowerLevel(
      fighter.level,
      getAttributeLevels(fighter.attributes),
      chosen.powerMult
    );
    await patchFighterProfile(fighter.uid, {
      activeFormIndex: chosen.index,
      powerLevel,
    });
    showToast(
      chosen.index === 0
        ? 'Reverted to Base Form'
        : `Transformed into ${chosen.name}`
    );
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
    await patchFighterProfile(fighter.uid, { pendingWeeklyTarget: clamped });
    showToast(`Weekly target queued: ${clamped}×/week (applies Monday).`);
  };

  const handleBuyCosmetic = async (item: CosmeticItem) => {
    if (!fighter) return;
    if (fighter.unlockedCosmetics.includes(item.id)) return;
    if (fighter.zeni < item.priceZeni) {
      showToast('Not enough Zeni — defeat Bandits or open Loot Caches.');
      return;
    }
    const slotKeyMap: Record<CosmeticSlot, keyof FighterAppearance> = {
      hair: 'hairStyle',
      top: 'topId',
      bottom: 'bottomId',
      boots: 'bootsId',
      accessory: 'accessoryId',
      aura: 'auraColor',
    };
    const nextValue = item.slot === 'aura' ? item.accentColor : item.id;
    const nextAppearance: FighterAppearance = {
      ...fighter.appearance,
      [slotKeyMap[item.slot]]: nextValue,
    };
    await patchFighterProfile(fighter.uid, {
      zeni: fighter.zeni - item.priceZeni,
      unlockedCosmetics: [...fighter.unlockedCosmetics, item.id],
      appearance: nextAppearance,
    });
    showToast(`Unlocked & equipped ${item.name}`);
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

  const handleBuyMove = async (_move: SignatureMove) => {
    showToast('Techniques unlock through Attribute Milestones & Boss drops.');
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
      exercises: hydrateTemplateExercises(exercises),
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
      setActiveTab('deck');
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

  const handleBattleComplete = async (result: {
    outcome: 'victory' | 'defeat' | 'retreat';
    bpSpent: number;
    turnsTaken: number;
    zeniEarned: number;
    droppedCosmeticId: string;
    droppedMoveId: string;
    recoveryBeanAwarded: boolean;
  }) => {
    if (!fighter || !activeDuel) return;
    const boss = activeDuel.boss;
    const isVictory = result.outcome === 'victory';
    const nextBp = Math.max(0, fighter.battlePoints - result.bpSpent);
    const nextZeni = fighter.zeni + Math.max(0, result.zeniEarned);
    const nextDefeated =
      isVictory && !fighter.defeatedBossIds.includes(boss.id)
        ? [...fighter.defeatedBossIds, boss.id]
        : fighter.defeatedBossIds;
    const nextCosmetics =
      isVictory &&
      result.droppedCosmeticId &&
      !fighter.unlockedCosmetics.includes(result.droppedCosmeticId)
        ? [...fighter.unlockedCosmetics, result.droppedCosmeticId]
        : fighter.unlockedCosmetics;
    const nextMoves =
      isVictory &&
      result.droppedMoveId &&
      !fighter.unlockedMoves.includes(result.droppedMoveId)
        ? [...fighter.unlockedMoves, result.droppedMoveId]
        : fighter.unlockedMoves;
    const nextBeans =
      fighter.recoveryBeans + (result.recoveryBeanAwarded ? 1 : 0);

    const log: Omit<BattleLog, 'id'> = {
      ownerId: fighter.uid,
      encounterType: 'saga',
      bossId: boss.id,
      bossName: boss.name,
      isReplay: activeDuel.isReplay,
      outcome: result.outcome === 'retreat' ? 'fled' : result.outcome,
      bpSpent: Math.max(0, Math.round(result.bpSpent)),
      turnsTaken: Math.max(0, Math.round(result.turnsTaken)),
      zeniEarned: Math.max(0, Math.round(result.zeniEarned)),
      droppedCosmeticId: isVictory ? result.droppedCosmeticId || '' : '',
      droppedMoveId: isVictory ? result.droppedMoveId || '' : '',
      fighterLevel: fighter.level,
      completedAtMs: Date.now(),
      createdAt: new Date().toISOString(),
    };

    try {
      await Promise.all([
        patchFighterProfile(fighter.uid, {
          battlePoints: nextBp,
          zeni: nextZeni,
          defeatedBossIds: nextDefeated,
          unlockedCosmetics: nextCosmetics,
          unlockedMoves: nextMoves,
          recoveryBeans: nextBeans,
        }),
        createBattleLog(log),
      ]);
      if (isVictory) {
        showToast(
          activeDuel.isReplay
            ? `Defeated ${boss.name}`
            : `Trophies claimed from ${boss.name}`
        );
      }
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
            {user ? (
              <button
                type="button"
                className="hg-btn hg-btn-ghost hg-btn-sm"
                onClick={signOutUser}
              >
                <LogOut size={14} /> Sign Out
              </button>
            ) : (
              <button
                type="button"
                className="hg-btn hg-btn-primary hg-btn-sm"
                onClick={handleSignIn}
              >
                <LogIn size={14} /> Sign In
              </button>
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
            mode="create"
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
  const activeForm =
    unlockedForms[Math.min(fighter.activeFormIndex, unlockedForms.length - 1)] ||
    unlockedForms[0];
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
  const bpReadyCount = fighter.battlePoints >= 200;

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

  const isDeckActive = activeTab === 'deck' && !showActiveSession && !activeDuel;
  const isGymActive = activeTab === 'gym' || showActiveSession;
  const isRadarActive = activeTab === 'radar' || Boolean(activeDuel);
  const isShopActive = activeTab === 'shop' && !showActiveSession && !activeDuel;
  const isStatsActive = activeTab === 'stats' && !showActiveSession && !activeDuel;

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

              <button
                type="button"
                className="hg-btn hg-btn-ghost hg-btn-sm"
                style={{ width: '100%' }}
                onClick={() => {
                  setSettingsOpen(false);
                  setIsEditingFighter(true);
                }}
              >
                <Pencil size={14} /> Restyle Fighter
              </button>

              <div
                style={{
                  paddingTop: 8,
                  borderTop: '1px solid var(--border-steel)',
                }}
              >
                <button
                  type="button"
                  className="hg-btn hg-btn-ghost hg-btn-sm"
                  style={{ width: '100%', color: '#fca5a5' }}
                  onClick={() => {
                    setSettingsOpen(false);
                    signOutUser();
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
          className={`hg-nav-btn ${isDeckActive ? 'active' : ''}`}
          onClick={() => {
            setSettingsOpen(false);
            setShowActiveSession(false);
            setActiveDuel(null);
            setActiveTab('deck');
          }}
        >
          <Shield size={20} />
          <span>Deck</span>
        </button>
        <button
          id="nav-gym"
          type="button"
          aria-current={isGymActive ? 'page' : undefined}
          className={`hg-nav-btn ${isGymActive ? 'active' : ''}`}
          onClick={() => {
            setSettingsOpen(false);
            setActiveDuel(null);
            setActiveTab('gym');
          }}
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
          onClick={() => {
            setSettingsOpen(false);
            setShowActiveSession(false);
            setActiveTab('radar');
          }}
        >
          <Swords size={20} />
          <span>Radar</span>
          {bpReadyCount && !activeDuel && (
            <span
              className="hg-nav-dot"
              title="200+ BP ready for Radar & Boss Sagas"
              aria-label="Battle Points ready"
            />
          )}
        </button>
        <button
          id="nav-shop"
          type="button"
          aria-current={isShopActive ? 'page' : undefined}
          className={`hg-nav-btn ${isShopActive ? 'active' : ''}`}
          onClick={() => {
            setSettingsOpen(false);
            setShowActiveSession(false);
            setActiveDuel(null);
            setActiveTab('shop');
          }}
        >
          <ShoppingBag size={20} />
          <span>Shop</span>
        </button>
        <button
          id="nav-stats"
          type="button"
          aria-current={isStatsActive ? 'page' : undefined}
          className={`hg-nav-btn ${isStatsActive ? 'active' : ''}`}
          onClick={() => {
            setSettingsOpen(false);
            setShowActiveSession(false);
            setActiveDuel(null);
            setActiveTab('stats');
          }}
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
          <BossDuelStage
            fighter={fighter}
            boss={activeDuel.boss}
            isReplay={activeDuel.isReplay}
            onBattleComplete={handleBattleComplete}
            onExit={() => {
              setActiveDuel(null);
              setActiveTab('radar');
            }}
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
                      ZENKAI COMEBACK · {fighter.lineage === 'primal' ? '2.15×' : '2.0×'} XP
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

            {activeTab === 'deck' && (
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
                        {fighter.powerLevel.toLocaleString()}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span
                        className={`hg-badge ${
                          evalState.isRusty ? 'hg-badge-red' : 'hg-badge-amber'
                        }`}
                      >
                        {evalState.isRusty ? 'RUST' : activeForm.shortTag}
                      </span>
                      <div className="hg-text-xs hg-muted" style={{ marginTop: 3 }}>
                        T{physique.tier} · {physique.label}
                      </div>
                    </div>
                  </div>

                  <div className="anim-float hg-avatar-stage-svg">
                    <FighterAvatarSVG
                      lineage={fighter.lineage}
                      appearance={fighter.appearance}
                      level={fighter.level}
                      activeFormIndex={fighter.activeFormIndex}
                      isRusty={evalState.isRusty}
                      size={272}
                      charging={activeForm.index > 0 && !evalState.isRusty}
                    />
                  </div>
                  <div className="fighter-stage-ground" />

                  <div
                    className="hg-between"
                    style={{ width: '100%', marginTop: 10, flexWrap: 'wrap' }}
                  >
                    <div>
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
                    <button
                      type="button"
                      className="hg-btn hg-btn-ghost hg-btn-sm"
                      onClick={() => setIsEditingFighter(true)}
                    >
                      <Pencil size={14} /> Restyle
                    </button>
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
                </section>

                <div className="hg-col" style={{ gap: 14 }}>
                  {/* Quick Action Deck */}
                  <section className="hg-panel">
                    <div className="hg-panel-header">
                      <h2 className="hg-panel-title">
                        <Flame size={18} color="#f59e0b" /> Command Deck
                      </h2>
                      <span className={`hg-badge ${deckStatusBadge.cls}`}>
                        {deckStatusBadge.label}
                      </span>
                    </div>

                    <div className="hg-grid-2" style={{ marginBottom: 14 }}>
                      {activeDraft ? (
                        <button
                          type="button"
                          className="hg-btn hg-btn-emerald"
                          onClick={() => setShowActiveSession(true)}
                        >
                          <Play size={17} /> Resume Workout
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="hg-btn hg-btn-primary"
                          onClick={() => setActiveTab('gym')}
                        >
                          <Dumbbell size={17} /> Start Workout
                        </button>
                      )}
                      <button
                        type="button"
                        className="hg-btn hg-btn-cyan"
                        onClick={() => setActiveTab('radar')}
                      >
                        <Swords size={17} /> Radar & Sagas ({fighter.battlePoints} BP)
                      </button>
                    </div>

                    <div className="hg-between hg-text-xs" style={{ marginBottom: 4, flexWrap: 'wrap' }}>
                      <span>Weekly Target</span>
                      <span className="font-mono">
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

                    <div
                      className="hg-between"
                      style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-steel)', flexWrap: 'wrap', gap: 8 }}
                    >
                      <span className="hg-stat-chip bean">
                        <Leaf size={13} /> {fighter.recoveryBeans} Bean{fighter.recoveryBeans === 1 ? '' : 's'}
                      </span>
                      {fighter.recoveryBeans > 0 ? (
                        <button
                          type="button"
                          className="hg-btn hg-btn-ghost hg-btn-sm"
                          onClick={handleConsumeBean}
                        >
                          <Leaf size={13} /> Use Bean (+24h)
                        </button>
                      ) : (
                        <span className="hg-text-xs hg-muted">
                          Rare drops from Caches, Mini-Bosses, Boss Roll 1 & Merchants
                        </span>
                      )}
                    </div>
                  </section>

                  {/* Consolidated Combat Attributes & Transformations Panel */}
                  <section className="hg-panel">
                    <div className="hg-panel-header">
                      <h2 className="hg-panel-title">Attributes & Forms</h2>
                      <span className="font-mono hg-text-xs hg-muted">
                        Peak Lv {fighter.peakLevel}
                      </span>
                    </div>

                    <div className="stat-grid-4">
                      <div className="stat-tile">
                        <div className="stat-tile-label">STR</div>
                        <div className="stat-tile-val">{fighter.attributes.str.level}</div>
                      </div>
                      <div className="stat-tile">
                        <div className="stat-tile-label">SPD</div>
                        <div className="stat-tile-val">{fighter.attributes.spd.level}</div>
                      </div>
                      <div className="stat-tile">
                        <div className="stat-tile-label">END</div>
                        <div className="stat-tile-val">{fighter.attributes.end.level}</div>
                      </div>
                      <div className="stat-tile">
                        <div className="stat-tile-label">KI</div>
                        <div className="stat-tile-val">{fighter.attributes.ki.level}</div>
                      </div>
                    </div>

                    <p className="hg-text-xs hg-muted" style={{ margin: '8px 0 0' }}>
                      {lineageDef.perkDescription}
                    </p>

                    <div
                      style={{
                        marginTop: 14,
                        paddingTop: 12,
                        borderTop: '1px solid var(--border-steel)',
                      }}
                    >
                      <div className="hg-between" style={{ marginBottom: 8 }}>
                        <span className="hg-section-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Sparkles size={13} /> Transformations
                        </span>
                        <span className="hg-badge hg-badge-muted">
                          <Lock size={11} /> Next: Lv {nextMilestone.level} {nextMilestone.name}
                        </span>
                      </div>

                      <div className="hg-row-wrap">
                        {unlockedForms.map((form) => (
                          <button
                            key={form.index}
                            type="button"
                            className={`hg-btn hg-btn-sm ${
                              activeForm.index === form.index
                                ? 'hg-btn-primary'
                                : 'hg-btn-ghost'
                            }`}
                            onClick={() => handleSelectTransformation(form.index)}
                          >
                            {form.shortTag} ({form.powerMult.toFixed(2).replace(/\.00$/, '')}×)
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {activeTab === 'gym' && (
              <WorkoutHub
                fighter={fighter}
                customRoutines={routines}
                pastWorkouts={workouts}
                activeDraftExists={Boolean(activeDraft)}
                onStartFromTemplate={handleStartFromTemplate}
                onStartFreestyle={handleStartFreestyle}
                onResumeDraft={() => setShowActiveSession(true)}
                onSaveRoutine={handleSaveRoutine}
                onDeleteRoutine={handleDeleteRoutine}
              />
            )}

            {activeTab === 'radar' && (
              <SagaArena
                fighter={fighter}
                battleLogs={battles}
                onSelectBoss={(boss, isReplay) => setActiveDuel({ boss, isReplay })}
              />
            )}

            {activeTab === 'shop' && (
              <CapsuleShop
                fighter={fighter}
                onBuyCosmetic={handleBuyCosmetic}
                onEquipCosmetic={handleEquipCosmetic}
                onBuyMove={handleBuyMove}
                onToggleEquipMove={handleToggleEquipMove}
              />
            )}

            {activeTab === 'stats' && (
              <ScouterAnalytics
                fighter={fighter}
                workouts={workouts}
                decayEval={evalState}
                onConsumeBean={handleConsumeBean}
                onUpdateWeeklyTarget={handleUpdateWeeklyTarget}
              />
            )}
          </>
        )}
      </main>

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
              isSaving={isSavingFighter}
              submitLabel="Save Profile"
              onCancel={() => setIsEditingFighter(false)}
            />
          </div>
        </div>
      )}

      {powerUpReward && (
        <WorkoutPowerUpModal
          fighter={powerUpReward.updatedFighter}
          reward={powerUpReward}
          onClose={() => setPowerUpReward(null)}
        />
      )}

      {toast && <div className="hg-toast">{toast}</div>}
    </div>
  );
}
