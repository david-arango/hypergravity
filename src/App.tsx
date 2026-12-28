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
  SignatureMove,
  WorkoutRewardCalculation,
  WorkoutSession,
} from './types/game';
import {
  calculateStreakMultiplier,
  calculateWorkoutRewards,
  computePowerLevel,
  createInitialFighter,
  evaluateFighterDecay,
  getNextTransformationMilestone,
  getPhysiqueTier,
  getUnlockedTransformations,
  LINEAGES,
  xpRequiredForLevel,
} from './utils/progressionMath';
import { getCosmeticById, getSignatureMoveById } from './data/cosmeticsCatalog';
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
    statAffinity: t.statAffinity,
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

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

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
      decayEval.xpDrained > 0 ||
      decayEval.levelsLost > 0 ||
      decayEval.streakReset ||
      decayEval.formDroppedToBase ||
      decayEval.missedWeeklyGoal ||
      decayEval.updatedFighter.currentWeekKey !== fighter.currentWeekKey;

    if (!shouldSync) return;
    const syncKey = `${fighter.uid}_${fighter.updatedAt}_${decayEval.xpDrained}_${decayEval.levelsLost}_${decayEval.updatedFighter.currentWeekKey}`;
    if (decaySyncedForKey.current === syncKey) return;
    decaySyncedForKey.current = syncKey;

    const next = decayEval.updatedFighter;
    patchFighterProfile(user.uid, {
      level: next.level,
      currentXp: next.currentXp,
      powerLevel: next.powerLevel,
      stats: next.stats,
      streakWeeks: next.streakWeeks,
      workoutsThisWeek: next.workoutsThisWeek,
      currentWeekKey: next.currentWeekKey,
      zenkaiActive: next.zenkaiActive,
      activeFormIndex: next.activeFormIndex,
      decayAppliedAtMs: next.decayAppliedAtMs,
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
      showToast(`${freshFighter.name} entered the Gravity Chamber!`);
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
      showToast('Fighter appearance updated!');
    } catch (err) {
      console.error(err);
      showToast('Could not save appearance changes.');
    } finally {
      setIsSavingFighter(false);
    }
  };

  const handleToggleUnitsWeight = async () => {
    if (!fighter) return;
    const next = fighter.unitWeight === 'lbs' ? 'kg' : 'lbs';
    await patchFighterProfile(fighter.uid, { unitWeight: next });
    showToast(`Weight unit set to ${next.toUpperCase()}`);
  };

  const handleToggleUnitsDistance = async () => {
    if (!fighter) return;
    const next = fighter.unitDistance === 'mi' ? 'km' : 'mi';
    await patchFighterProfile(fighter.uid, { unitDistance: next });
    showToast(`Distance unit set to ${next.toUpperCase()}`);
  };

  const handleToggleMute = async () => {
    if (!fighter) return;
    const next = !fighter.soundMuted;
    await patchFighterProfile(fighter.uid, { soundMuted: next });
    showToast(next ? 'Audio muted' : 'Audio chimes enabled');
  };

  const handleSelectTransformation = async (formIndex: number) => {
    if (!fighter || !decayEval) return;
    if (decayEval.isRusty && formIndex > 0) {
      showToast('Clear Rust Decay with a workout before transforming!');
      return;
    }
    const unlocked = getUnlockedTransformations(fighter.lineage, fighter.level);
    const chosen = unlocked[formIndex] || unlocked[0];
    const powerLevel = computePowerLevel(
      fighter.level,
      fighter.stats,
      chosen.powerMult
    );
    await patchFighterProfile(fighter.uid, {
      activeFormIndex: chosen.index,
      powerLevel,
    });
    showToast(
      chosen.index === 0
        ? 'Reverted to Base Form'
        : `Transformed into ${chosen.name}!`
    );
  };

  const handleConsumeBean = async () => {
    if (!fighter || fighter.recoveryBeans <= 0) return;
    const baseMs = Math.max(Date.now(), fighter.decayFreezeUntilMs || 0);
    await patchFighterProfile(fighter.uid, {
      recoveryBeans: fighter.recoveryBeans - 1,
      decayFreezeUntilMs: baseMs + 24 * 3600000,
    });
    showToast('Recovery Bean consumed! Decay frozen for +24 hours.');
  };

  const handleUpdateWeeklyTarget = async (target: number) => {
    if (!fighter) return;
    const clamped = Math.max(2, Math.min(6, Math.round(target)));
    await patchFighterProfile(fighter.uid, { weeklyTarget: clamped });
    showToast(`Weekly target updated to ${clamped}×/week.`);
  };

  const handleBuyCosmetic = async (item: CosmeticItem) => {
    if (!fighter) return;
    if (fighter.unlockedCosmetics.includes(item.id)) return;
    if (fighter.zeni < item.priceZeni) {
      showToast('Not enough Zeni yet — train or replay bosses!');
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
    showToast(`Unlocked & equipped ${item.name}!`);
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
    showToast('Gear equipped!');
  };

  const handleBuyMove = async (move: SignatureMove) => {
    if (!fighter) return;
    if (fighter.unlockedMoves.includes(move.id)) return;
    if (fighter.zeni < move.priceZeni) {
      showToast('Not enough Zeni for that technique!');
      return;
    }
    const nextEquipped =
      fighter.equippedMoves.length < 3
        ? [...fighter.equippedMoves, move.id]
        : fighter.equippedMoves;
    await patchFighterProfile(fighter.uid, {
      zeni: fighter.zeni - move.priceZeni,
      unlockedMoves: [...fighter.unlockedMoves, move.id],
      equippedMoves: nextEquipped,
    });
    showToast(`Learned ${move.name}!`);
  };

  const handleToggleEquipMove = async (moveId: string) => {
    if (!fighter) return;
    if (!fighter.unlockedMoves.includes(moveId)) return;
    const exists = fighter.equippedMoves.includes(moveId);
    if (exists) {
      if (fighter.equippedMoves.length <= 1) {
        showToast('Keep at least 1 Signature Technique equipped.');
        return;
      }
      await patchFighterProfile(fighter.uid, {
        equippedMoves: fighter.equippedMoves.filter((id) => id !== moveId),
      });
      return;
    }
    if (fighter.equippedMoves.length >= 3) {
      showToast('Max 3 equipped moves! Unequip one first.');
      return;
    }
    const mv = getSignatureMoveById(moveId);
    await patchFighterProfile(fighter.uid, {
      equippedMoves: [...fighter.equippedMoves, moveId],
    });
    if (mv) showToast(`Equipped ${mv.shortName}!`);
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
      routineName: 'Freestyle Gravity Session',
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
      totalVolumeLbs: reward.totalVolumeLbs,
      prCount: reward.prHighlights.length,
      isValidSession: reward.isValidSession,
      xpEarned: reward.xpEarned,
      bpEarned: reward.bpEarned,
      zeniEarned: reward.zeniEarned,
      streakMultiplier: reward.streakMultiplier,
      zenkaiApplied: reward.zenkaiMultiplier > 1,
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
      showToast(routine.id ? 'Routine updated!' : 'Custom routine saved!');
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
      bossId: boss.id,
      bossName: boss.name,
      isReplay: activeDuel.isReplay,
      outcome: result.outcome,
      bpSpent: Math.max(0, result.bpSpent),
      turnsTaken: Math.max(0, result.turnsTaken),
      zeniEarned: Math.max(0, result.zeniEarned),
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
            ? `Defeated ${boss.name}! +${result.zeniEarned} Zeni`
            : `Trophy Claimed from ${boss.name}!`
        );
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to record battle outcome.');
    }
  };

  if (!authReady || fighterLoading) {
    return (
      <div className="hg-loading">
        <div className="hg-spinner" />
        <p className="hg-section-kicker">CALIBRATING GRAVITY CHAMBER...</p>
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
          <ExternalLink size={14} /> Open in Browser to Sign In
        </a>
      </div>
    ) : null;

  // First-time visitor OR signed-in user without a fighter yet -> Interactive Character Forge (NO login wall!)
  if (!user || !fighter) {
    return (
      <div className="hg-shell" style={{ paddingLeft: 0, paddingBottom: 24 }}>
        <header className="hg-topbar">
          <div className="hg-brand">
            <img src="/icon-192.svg" alt="HyperGravity" className="hg-brand-mark" />
            <div>
              <span className="hg-brand-title">HyperGravity</span>
              <span className="hg-brand-sub">100G Workout RPG</span>
            </div>
          </div>
          <div className="hg-topbar-actions">
            {user ? (
              <button
                className="hg-btn hg-btn-ghost hg-btn-sm"
                onClick={signOutUser}
              >
                <LogOut size={14} /> Sign Out
              </button>
            ) : (
              <button
                className="hg-btn hg-btn-primary hg-btn-sm"
                onClick={handleSignIn}
              >
                <LogIn size={14} /> Sign in with Google
              </button>
            )}
          </div>
        </header>

        <main className="hg-main">
          {authFallbackBanner}
          <section style={{ marginBottom: 18 }}>
            <p className="hg-section-kicker">Step 1 · Fighter Creation</p>
            <h1
              className="font-display"
              style={{
                fontSize: 'clamp(1.65rem, 4vw, 2.5rem)',
                fontWeight: 700,
                textTransform: 'uppercase',
                marginTop: 4,
              }}
            >
              Forge Your Martial Artist
            </h1>
            <p className="hg-secondary" style={{ maxWidth: 680, marginTop: 6 }}>
              Customize your cel-shaded warrior and drag the Evolution Preview slider
              from Level 1 to Ascended forms. Real workouts grow your Power Level,
              sculpt physique tiers up to Level 50, unlock infinite transformations
              past Level 50, and bank Battle Points for Saga Boss duels.
            </p>
          </section>

          <CharacterCreator
            mode="create"
            onSubmit={handleCreateFighter}
            isSaving={isSavingFighter}
            submitLabel={
              user ? 'Forge Fighter & Enter Chamber' : 'Sign in with Google & Forge'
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
  const streakMult = calculateStreakMultiplier(
    fighter.streakWeeks,
    fighter.lineage
  );
  const weeklyPct = Math.min(
    100,
    Math.round((fighter.workoutsThisWeek / fighter.weeklyTarget) * 100)
  );
  const bpReadyCount = fighter.battlePoints >= 300;

  return (
    <div className="hg-shell">
      <header className="hg-topbar">
        <div className="hg-brand">
          <img src="/icon-192.svg" alt="HyperGravity" className="hg-brand-mark" />
          <div>
            <span className="hg-brand-title">HyperGravity</span>
            <span className="hg-brand-sub">Lv {fighter.level} · {lineageDef.shortName}</span>
          </div>
        </div>

        <div className="hg-topbar-stats">
          <span className="hg-stat-chip bp" title="Banked Battle Points">
            <Zap size={13} /> {fighter.battlePoints.toLocaleString()} BP
          </span>
          <span className="hg-stat-chip zeni" title="Zeni Balance">
            <Coins size={13} /> {fighter.zeni.toLocaleString()}
          </span>
          <span className="hg-stat-chip bean" title="Recovery Beans">
            <Leaf size={13} /> {fighter.recoveryBeans}
          </span>
          <span className="hg-stat-chip streak" title="Weekly Streak Multiplier">
            <Flame size={13} /> {streakMult.toFixed(2)}×
          </span>
          {evalState.isRusty && (
            <span className="hg-stat-chip rusty">
              <AlertTriangle size={13} /> RUST
            </span>
          )}
        </div>

        <div className="hg-topbar-actions">
          <button
            className="hg-btn-icon"
            title={`Toggle Weight Unit (${fighter.unitWeight})`}
            onClick={handleToggleUnitsWeight}
          >
            <span className="font-mono" style={{ fontSize: '0.7rem', fontWeight: 700 }}>
              {fighter.unitWeight.toUpperCase()}
            </span>
          </button>
          <button
            className="hg-btn-icon"
            title={`Toggle Distance Unit (${fighter.unitDistance})`}
            onClick={handleToggleUnitsDistance}
          >
            <span className="font-mono" style={{ fontSize: '0.7rem', fontWeight: 700 }}>
              {fighter.unitDistance.toUpperCase()}
            </span>
          </button>
          <button
            className="hg-btn-icon"
            title={fighter.soundMuted ? 'Unmute chimes' : 'Mute chimes'}
            onClick={handleToggleMute}
          >
            {fighter.soundMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            className="hg-btn-icon"
            title="Sign Out"
            onClick={signOutUser}
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <nav className="hg-nav" aria-label="Primary navigation">
        <button
          id="nav-deck"
          className={`hg-nav-btn ${activeTab === 'deck' && !showActiveSession && !activeDuel ? 'active' : ''}`}
          onClick={() => {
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
          className={`hg-nav-btn ${activeTab === 'gym' || showActiveSession ? 'active' : ''}`}
          onClick={() => {
            setActiveDuel(null);
            setActiveTab('gym');
          }}
        >
          <Dumbbell size={20} />
          <span>Gym</span>
          {activeDraft && <span className="hg-nav-badge">!</span>}
        </button>
        <button
          id="nav-sagas"
          className={`hg-nav-btn ${activeTab === 'sagas' || activeDuel ? 'active' : ''}`}
          onClick={() => {
            setShowActiveSession(false);
            setActiveTab('sagas');
          }}
        >
          <Swords size={20} />
          <span>Sagas</span>
          {bpReadyCount && !activeDuel && <span className="hg-nav-badge">BP</span>}
        </button>
        <button
          id="nav-shop"
          className={`hg-nav-btn ${activeTab === 'shop' && !showActiveSession && !activeDuel ? 'active' : ''}`}
          onClick={() => {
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
          className={`hg-nav-btn ${activeTab === 'stats' && !showActiveSession && !activeDuel ? 'active' : ''}`}
          onClick={() => {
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
              setActiveTab('sagas');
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
                  <AlertTriangle size={20} />
                  <div>
                    <strong className="font-display">
                      {evalState.status === 'warning'
                        ? 'RUST WARNING'
                        : 'DECAY ACTIVE'}
                    </strong>
                    <div className="hg-text-xs">{evalState.summaryText}</div>
                  </div>
                </div>
                <div className="hg-row">
                  {fighter.recoveryBeans > 0 && (
                    <button
                      className="hg-btn hg-btn-emerald hg-btn-sm"
                      onClick={handleConsumeBean}
                    >
                      <Leaf size={14} /> Use Bean (+24h)
                    </button>
                  )}
                  <button
                    className="hg-btn hg-btn-primary hg-btn-sm"
                    onClick={() => setActiveTab('gym')}
                  >
                    <Dumbbell size={14} /> Train Now
                  </button>
                </div>
              </div>
            )}

            {fighter.zenkaiActive && (
              <div className="zenkai-banner">
                <div className="hg-row">
                  <Sparkles size={20} />
                  <div>
                    <strong className="font-display">
                      ZENKAI COMEBACK ACTIVE ·{' '}
                      {fighter.lineage === 'primal' ? '2.15×' : '2.0×'} XP
                    </strong>
                    <div className="hg-text-xs">
                      Train back up to your Peak Level (Lv {fighter.peakLevel}) at
                      accelerated recovery speed!
                    </div>
                  </div>
                </div>
                <button
                  className="hg-btn hg-btn-primary hg-btn-sm"
                  onClick={() => setActiveTab('gym')}
                >
                  Log Recovery Session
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
                      <span className="hg-section-kicker">Scouter Power Level</span>
                      <div className="power-readout-value">
                        {fighter.powerLevel.toLocaleString()}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span
                        className={`hg-badge ${evalState.isRusty ? 'hg-badge-red' : 'hg-badge-amber'}`}
                      >
                        {evalState.isRusty ? 'RUSTY' : activeForm.shortTag}
                      </span>
                      <div className="hg-text-xs hg-muted" style={{ marginTop: 4 }}>
                        Tier {physique.tier} · {physique.label}
                      </div>
                    </div>
                  </div>

                  <div className="anim-float">
                    <FighterAvatarSVG
                      lineage={fighter.lineage}
                      appearance={fighter.appearance}
                      level={fighter.level}
                      activeFormIndex={fighter.activeFormIndex}
                      isRusty={evalState.isRusty}
                      size={290}
                      charging={activeForm.index > 0 && !evalState.isRusty}
                    />
                  </div>
                  <div className="fighter-stage-ground" />

                  <div
                    className="hg-between"
                    style={{ width: '100%', marginTop: 12, flexWrap: 'wrap' }}
                  >
                    <div>
                      <h1
                        className="font-display"
                        style={{
                          fontSize: '1.5rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                        }}
                      >
                        {fighter.name}
                      </h1>
                      <div className="hg-text-xs hg-secondary">
                        {lineageDef.name} · Perk: {lineageDef.perkName}
                      </div>
                    </div>
                    <button
                      className="hg-btn hg-btn-ghost hg-btn-sm"
                      onClick={() => setIsEditingFighter(true)}
                    >
                      <Pencil size={14} /> Restyle
                    </button>
                  </div>

                  {/* Level & XP Bar */}
                  <div style={{ width: '100%', marginTop: 14 }}>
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

                <div className="hg-col" style={{ gap: 16 }}>
                  {/* Quick Action Deck */}
                  <section className="hg-panel">
                    <div className="hg-panel-header">
                      <h2 className="hg-panel-title">
                        <Flame size={18} color="#f59e0b" /> Command Deck
                      </h2>
                      <span className="hg-badge hg-badge-emerald">
                        {evalState.status === 'frozen'
                          ? 'SHIELDED'
                          : evalState.isRusty
                            ? 'RUSTY'
                            : `${Math.ceil(evalState.hoursUntilDecay)}h BUFFER`}
                      </span>
                    </div>

                    <div className="hg-grid-2" style={{ marginBottom: 14 }}>
                      <button
                        className="hg-btn hg-btn-primary"
                        onClick={() => setActiveTab('gym')}
                      >
                        <Dumbbell size={17} /> Enter Gravity Gym
                      </button>
                      <button
                        className="hg-btn hg-btn-cyan"
                        onClick={() => setActiveTab('sagas')}
                      >
                        <Swords size={17} /> Boss Sagas ({fighter.battlePoints} BP)
                      </button>
                    </div>

                    <div className="hg-between hg-text-xs" style={{ marginBottom: 4 }}>
                      <span>Weekly Commitment</span>
                      <span className="font-mono">
                        {fighter.workoutsThisWeek} / {fighter.weeklyTarget} Workouts
                        · {fighter.streakWeeks}w Streak ({streakMult.toFixed(2)}× XP)
                      </span>
                    </div>
                    <div className="hg-bar-track">
                      <div
                        className="hg-bar-fill hp"
                        style={{ width: `${weeklyPct}%` }}
                      />
                    </div>
                  </section>

                  {/* 4 Combat Stats */}
                  <section className="hg-panel">
                    <div className="hg-panel-header">
                      <h2 className="hg-panel-title">Combat Attributes</h2>
                      <span className="hg-text-xs hg-muted">
                        Peak Lv {fighter.peakLevel}
                      </span>
                    </div>
                    <div className="stat-grid-4">
                      <div className="stat-tile">
                        <div className="stat-tile-label">STR</div>
                        <div className="stat-tile-val">{fighter.stats.str}</div>
                      </div>
                      <div className="stat-tile">
                        <div className="stat-tile-label">SPD</div>
                        <div className="stat-tile-val">{fighter.stats.spd}</div>
                      </div>
                      <div className="stat-tile">
                        <div className="stat-tile-label">KI</div>
                        <div className="stat-tile-val">{fighter.stats.ki}</div>
                      </div>
                      <div className="stat-tile">
                        <div className="stat-tile-label">MAX HP</div>
                        <div className="stat-tile-val">{fighter.stats.maxHp}</div>
                      </div>
                    </div>
                    <p className="hg-text-xs hg-muted" style={{ marginTop: 10 }}>
                      {lineageDef.perkDescription}
                    </p>
                  </section>

                  {/* Transformations Panel */}
                  <section className="hg-panel">
                    <div className="hg-panel-header">
                      <h2 className="hg-panel-title">
                        <Sparkles size={18} color="#fbbf24" /> Transformations
                      </h2>
                      <span className="hg-badge hg-badge-amber">
                        Next: Lv {nextMilestone.level}
                      </span>
                    </div>

                    <div className="hg-row-wrap" style={{ marginBottom: 10 }}>
                      {unlockedForms.map((form) => (
                        <button
                          key={form.index}
                          className={`hg-btn hg-btn-sm ${activeForm.index === form.index ? 'hg-btn-primary' : 'hg-btn-ghost'}`}
                          onClick={() => handleSelectTransformation(form.index)}
                        >
                          {form.shortTag} ({form.powerMult.toFixed(2)}×)
                        </button>
                      ))}
                    </div>

                    <div
                      className="hg-row"
                      style={{
                        padding: '8px 12px',
                        background: 'var(--bg-input)',
                        borderRadius: 6,
                        border: '1px solid var(--border-steel)',
                      }}
                    >
                      <Lock size={14} color="#728299" />
                      <span className="hg-text-xs hg-secondary">
                        Next Milestone at <strong>Lv {nextMilestone.level}</strong>:{' '}
                        {nextMilestone.name}. Transformations lock if decay drops
                        you below their level threshold.
                      </span>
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

            {activeTab === 'sagas' && (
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
            style={{ maxWidth: 980 }}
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
              submitLabel="Save Appearance"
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
