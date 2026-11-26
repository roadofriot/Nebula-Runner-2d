import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Achievement,
  ActivePowerUps,
  BestTimesMap,
  CommanderAction,
  DailyMission,
  DailyMissionsState,
  GameState,
  GameStats,
  HUDToast,
  LoginStreakState,
  PlayerSkin,
  ReplayData,
  ReplayFrame,
} from './types';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import { PLAYER_SKINS } from './constants';
import GameEngine from './components/GameEngine';
import Menu from './components/UI/Menu';
import GameOver from './components/UI/GameOver';
import LevelComplete from './components/UI/LevelComplete';
import HUD from './components/UI/HUD';
import { WorldMap } from './components/UI/WorldMap';
import { CharacterCustomization } from './components/UI/CharacterCustomization';
import { TouchControls } from './components/UI/TouchControls';
import { CommanderPanel } from './components/UI/CommanderPanel';
import { AchievementsModal } from './components/UI/AchievementsModal';
import { GlobalLeaderboardModal } from './components/UI/GlobalLeaderboardModal';
import { OfflineIndicator } from './components/PWA/OfflineIndicator';
import { levels } from './levels/levelData';
import {
  addCoinsToBalance,
  applyDailyMissionEvent,
  buildUserProgressSnapshot,
  DailyMissionEvent,
  evaluateAchievements,
  formatTimeMs,
  LevelProgressMap,
  loadAchievements,
  loadBestTimes,
  loadCoinBalance,
  loadDailyMissions,
  loadEquippedSkinId,
  loadLevelProgress,
  loadStats,
  loadThrusterTrailPref,
  loadUnlockedLevelIds,
  loadUnlockedSkins,
  mergeAndApplyCloudProgress,
  purchaseAndEquipSkin,
  recordLevelBestTime,
  recordLevelProgress,
  saveEquippedSkinId,
  saveStats,
  saveThrusterTrailPref,
  syncLoginStreakOnVisit,
  unlockLevelId,
} from './utils/gameProgress';
import { submitLeaderboardRecord } from './utils/leaderboardService';
import { loadCloudUserProgress, saveCloudUserProgress } from './utils/userProgressService';

const EMPTY_POWERUPS: ActivePowerUps = {
  speedRemainingMs: 0,
  invincibilityRemainingMs: 0,
};

const LEVEL_IDS = levels.map((l) => l.id);
const CROSSFADE_DURATION_MS = 300;

interface RunResult {
  completionTimeMs: number;
  bestTimeMs?: number;
  isNewBestTime: boolean;
  isPerfectRun: boolean;
  newlyUnlockedLevelName?: string | null;
}

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [exitingState, setExitingState] = useState<GameState | null>(null);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [sessionKey, setSessionKey] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [activePowerUps, setActivePowerUps] = useState<ActivePowerUps>(EMPTY_POWERUPS);

  const [isPaused, setIsPaused] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [thrusterTrailEnabled, setThrusterTrailEnabled] = useState<boolean>(() =>
    loadThrusterTrailPref()
  );
  const [showCommander, setShowCommander] = useState(true);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      window.matchMedia?.('(pointer: coarse)')?.matches === true
    );
  });

  const [initialVisit] = useState(() => syncLoginStreakOnVisit());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncState, setCloudSyncState] = useState<'idle' | 'syncing' | 'saved' | 'error'>('idle');
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [leaderboardLevelId, setLeaderboardLevelId] = useState<number>(levels[0]?.id ?? 1);

  const [tacticalHint, setTacticalHint] = useState<string>(
    'Advance right, collect energy coins, and stomp drones from above.'
  );
  const [activeDirectiveLabel, setActiveDirectiveLabel] = useState<string | null>(null);

  const [, setStats] = useState<GameStats>(() => loadStats());
  const [achievements, setAchievements] = useState<Achievement[]>(() => loadAchievements());
  const [bestTimes, setBestTimes] = useState<BestTimesMap>(() => loadBestTimes());
  const [unlockedLevelIds, setUnlockedLevelIds] = useState<number[]>(() =>
    loadUnlockedLevelIds(LEVEL_IDS)
  );
  const [levelProgress, setLevelProgress] = useState<LevelProgressMap>(() =>
    loadLevelProgress()
  );
  const [dailyMissions, setDailyMissions] = useState<DailyMissionsState>(() =>
    loadDailyMissions()
  );
  const [loginStreak, setLoginStreak] = useState<LoginStreakState>(() => initialVisit.state);
  const [toastQueue, setToastQueue] = useState<HUDToast[]>(() =>
    initialVisit.awardedNow > 0
      ? [
          {
            kind: 'streak',
            title: `Day ${initialVisit.state.currentStreak} Login Streak`,
            description: `+${initialVisit.awardedNow} Bonus Coins added to your wallet!`,
          },
        ]
      : []
  );
  const [activeToast, setActiveToast] = useState<HUDToast | null>(null);
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<'achievements' | 'daily'>('achievements');
  const [lastRunResult, setLastRunResult] = useState<RunResult>({
    completionTimeMs: 0,
    isNewBestTime: false,
    isPerfectRun: false,
    newlyUnlockedLevelName: null,
  });

  const [coinBalance, setCoinBalance] = useState<number>(() => initialVisit.newCoinBalance);
  const [unlockedSkinIds, setUnlockedSkinIds] = useState<string[]>(() => loadUnlockedSkins());
  const [equippedSkinId, setEquippedSkinId] = useState<string>(() => loadEquippedSkinId());

  const [lastReplay, setLastReplay] = useState<ReplayData | null>(null);
  const [replaySessionKey, setReplaySessionKey] = useState(0);
  const [replayPaused, setReplayPaused] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2>(1);
  const [replayScore, setReplayScore] = useState(0);
  const [replayLives, setReplayLives] = useState(3);
  const [replayElapsedMs, setReplayElapsedMs] = useState(0);
  const [replayProgress, setReplayProgress] = useState<{
    currentFrame: number;
    totalFrames: number;
    finished: boolean;
    elapsedMs: number;
  }>({
    currentFrame: 0,
    totalFrames: 0,
    finished: false,
    elapsedMs: 0,
  });

  const touchControlsRef = useRef({ left: false, right: false, jump: false });
  const commandQueueRef = useRef<CommanderAction | null>(null);
  const runStartSnapshotRef = useRef<{ score: number; lives: number }>({ score: 0, lives: 3 });
  const gameStateRef = useRef<GameState>(GameState.MENU);
  const transitionTimerRef = useRef<number | null>(null);
  const hydratedUidRef = useRef<string | null>(null);
  const skipNextCloudSyncRef = useRef(false);

  const transitionToState = useCallback((nextState: GameState) => {
    const prevState = gameStateRef.current;
    if (prevState === nextState) return;
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    gameStateRef.current = nextState;
    setExitingState(prevState);
    setGameState(nextState);
    transitionTimerRef.current = window.setTimeout(() => {
      setExitingState(null);
      transitionTimerRef.current = null;
    }, CROSSFADE_DURATION_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  // Firebase Auth listener + cloud progress merge & hydration
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setFirebaseUser(user);
      setAuthError(null);

      if (!user || !user.emailVerified) {
        hydratedUidRef.current = null;
        setCloudSyncState('idle');
        return;
      }

      setCloudSyncState('syncing');
      try {
        const cloud = await loadCloudUserProgress(user.uid);
        if (!active || auth.currentUser?.uid !== user.uid) return;

        if (cloud) {
          const merged = mergeAndApplyCloudProgress(cloud);
          await saveCloudUserProgress(buildUserProgressSnapshot());
          if (!active || auth.currentUser?.uid !== user.uid) return;

          skipNextCloudSyncRef.current = true;
          hydratedUidRef.current = user.uid;
          setCoinBalance(merged.coinBalance);
          setUnlockedSkinIds(merged.unlockedSkinIds);
          setEquippedSkinId(merged.equippedSkinId);
          setUnlockedLevelIds(merged.unlockedLevelIds);
          setBestTimes(merged.bestTimes);
          setLevelProgress(merged.levelProgress);
          setStats(merged.stats);
          setAchievements(merged.achievements);
          setDailyMissions(merged.dailyMissions);
          setLoginStreak(merged.loginStreak);
          if (merged.streakAwardedNow > 0) {
            setToastQueue((prev) => [
              ...prev,
              {
                kind: 'streak',
                title: `Day ${merged.loginStreak.currentStreak} Login Streak`,
                description: `+${merged.streakAwardedNow} Bonus Coins added to your wallet!`,
              },
            ]);
          }
        } else {
          await saveCloudUserProgress(buildUserProgressSnapshot());
          if (!active || auth.currentUser?.uid !== user.uid) return;
          hydratedUidRef.current = user.uid;
        }
        setCloudSyncState('saved');
      } catch (err) {
        console.warn('Cloud progress sync failed:', err);
        hydratedUidRef.current = user.uid;
        if (active) setCloudSyncState('error');
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Auto-save progress to Firestore whenever tracked state changes for a verified Google user
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    if (hydratedUidRef.current !== firebaseUser.uid) return;
    if (skipNextCloudSyncRef.current) {
      skipNextCloudSyncRef.current = false;
      return;
    }

    setCloudSyncState('syncing');
    const timer = window.setTimeout(async () => {
      try {
        await saveCloudUserProgress(buildUserProgressSnapshot());
        setCloudSyncState('saved');
      } catch (err) {
        console.warn('Cloud save failed:', err);
        setCloudSyncState('error');
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [
    firebaseUser,
    coinBalance,
    unlockedSkinIds,
    equippedSkinId,
    unlockedLevelIds,
    bestTimes,
    levelProgress,
    achievements,
    dailyMissions,
    loginStreak,
  ]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('Google sign-in was cancelled or blocked by popup settings.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutUser();
    } catch {
      setAuthError('Unable to sign out right now.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  // Dequeue achievement / daily mission toasts cleanly one by one
  useEffect(() => {
    if (activeToast || toastQueue.length === 0) return;
    const [next, ...rest] = toastQueue;
    setActiveToast(next);
    setToastQueue(rest);
  }, [activeToast, toastQueue]);

  useEffect(() => {
    if (!activeToast) return;
    const timer = window.setTimeout(() => {
      setActiveToast(null);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [activeToast]);

  const handleToggleThrusterTrail = useCallback(() => {
    setThrusterTrailEnabled((prev) => {
      const next = !prev;
      saveThrusterTrailPref(next);
      return next;
    });
  }, []);

  const openModal = useCallback(
    (tab: 'achievements' | 'daily') => {
      setDailyMissions(loadDailyMissions());
      const streakSync = syncLoginStreakOnVisit();
      if (streakSync.awardedNow > 0) {
        setLoginStreak(streakSync.state);
        setCoinBalance(streakSync.newCoinBalance);
        setToastQueue((prev) => [
          ...prev,
          {
            kind: 'streak',
            title: `Day ${streakSync.state.currentStreak} Login Streak`,
            description: `+${streakSync.awardedNow} Bonus Coins added to your wallet!`,
          },
        ]);
      }
      setModalInitialTab(tab);
      if (gameState === GameState.PLAYING) {
        setIsPaused(true);
      }
      setShowAchievementsModal(true);
    },
    [gameState]
  );

  const openLeaderboard = useCallback(
    (levelIdOverride?: number) => {
      if (gameState === GameState.PLAYING) {
        setIsPaused(true);
      }
      setLeaderboardLevelId(levelIdOverride ?? levels[currentLevelIdx]?.id ?? 1);
      setShowLeaderboardModal(true);
    },
    [currentLevelIdx, gameState]
  );

  const speakAnnouncement = useCallback(
    (message: string) => {
      if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      try {
        const utter = new SpeechSynthesisUtterance(message);
        utter.rate = 1.06;
        utter.volume = 0.85;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech errors
      }
    },
    [voiceEnabled]
  );

  const queueUnlockedToasts = useCallback(
    (newlyUnlocked: Achievement[]) => {
      if (newlyUnlocked.length === 0) return;
      const toasts: HUDToast[] = newlyUnlocked.map((a) => ({
        kind: 'achievement',
        title: a.title,
        description: a.description,
      }));
      setToastQueue((prev) => [...prev, ...toasts]);
      speakAnnouncement(`Achievement unlocked: ${newlyUnlocked.map((a) => a.title).join(', ')}`);
    },
    [speakAnnouncement]
  );

  const queueDailyCompletedToasts = useCallback(
    (newlyCompleted: DailyMission[]) => {
      if (newlyCompleted.length === 0) return;
      const toasts: HUDToast[] = newlyCompleted.map((m) => ({
        kind: 'daily',
        title: m.title,
        description: m.description,
        badgeLabel: `${m.badgeIcon} ${m.badgeName}`,
      }));
      setToastQueue((prev) => [...prev, ...toasts]);
      speakAnnouncement(
        `Daily mission complete! Badge earned: ${newlyCompleted.map((m) => m.badgeName).join(', ')}`
      );
    },
    [speakAnnouncement]
  );

  const dispatchDailyEvent = useCallback(
    (event: DailyMissionEvent) => {
      setDailyMissions((prevDaily) => {
        const { state: nextDaily, newlyCompleted } = applyDailyMissionEvent(prevDaily, event);
        if (newlyCompleted.length > 0) {
          queueDailyCompletedToasts(newlyCompleted);
        }
        return nextDaily;
      });
    },
    [queueDailyCompletedToasts]
  );

  const updateProgressStats = useCallback(
    (
      updater: (prev: GameStats) => GameStats,
      extra?: { levelTimeMs?: number; isPerfectRun?: boolean; bossDefeated?: boolean }
    ) => {
      setStats((prevStats) => {
        const nextStats = updater(prevStats);
        saveStats(nextStats);
        setAchievements((prevAchievements) => {
          const { updated, newlyUnlocked } = evaluateAchievements(
            prevAchievements,
            nextStats,
            extra
          );
          if (newlyUnlocked.length > 0) {
            queueUnlockedToasts(newlyUnlocked);
          }
          return updated;
        });
        return nextStats;
      });
    },
    [queueUnlockedToasts]
  );

  const equippedSkin =
    PLAYER_SKINS.find((s) => s.id === equippedSkinId) ?? PLAYER_SKINS[0];

  const startGame = useCallback(
    (levelIdx = 0) => {
      const safeIdx = Math.max(0, Math.min(levels.length - 1, levelIdx));
      touchControlsRef.current = { left: false, right: false, jump: false };
      commandQueueRef.current = null;
      runStartSnapshotRef.current = { score: 0, lives: 3 };
      setCurrentLevelIdx(safeIdx);
      setSessionKey((k) => k + 1);
      setScore(0);
      setLives(3);
      setElapsedMs(0);
      setIsPaused(false);
      setActivePowerUps(EMPTY_POWERUPS);
      setActiveDirectiveLabel(null);
      setDailyMissions(loadDailyMissions());
      transitionToState(GameState.PLAYING);
    },
    [transitionToState]
  );

  const handleStartCampaign = useCallback(() => {
    const nextIdx = levels.findIndex(
      (lvl) => unlockedLevelIds.includes(lvl.id) && bestTimes[lvl.id] === undefined
    );
    startGame(nextIdx !== -1 ? nextIdx : 0);
  }, [bestTimes, startGame, unlockedLevelIds]);

  const openWorldMap = useCallback(() => {
    setIsPaused(false);
    transitionToState(GameState.WORLD_MAP);
  }, [transitionToState]);

  const openCustomization = useCallback(() => {
    setIsPaused(false);
    setCoinBalance(loadCoinBalance());
    transitionToState(GameState.CUSTOMIZATION);
  }, [transitionToState]);

  const openMainMenu = useCallback(() => {
    setIsPaused(false);
    transitionToState(GameState.MENU);
  }, [transitionToState]);

  const handleUnlockAndEquipSkin = useCallback((skin: PlayerSkin) => {
    const res = purchaseAndEquipSkin(skin.id, skin.cost);
    if (res.success) {
      setCoinBalance(res.coinBalance);
      setUnlockedSkinIds(res.unlockedSkins);
      setEquippedSkinId(res.equippedSkinId);
    }
  }, []);

  const handleEquipSkin = useCallback(
    (skinId: string) => {
      if (!unlockedSkinIds.includes(skinId)) return;
      saveEquippedSkinId(skinId);
      setEquippedSkinId(skinId);
    },
    [unlockedSkinIds]
  );

  const startReplay = useCallback(() => {
    if (!lastReplay || lastReplay.frames.length === 0) return;
    setReplayScore(lastReplay.initialScore);
    setReplayLives(lastReplay.initialLives);
    setReplayElapsedMs(0);
    setReplayPaused(false);
    setReplaySpeed(1);
    setReplayProgress({
      currentFrame: 0,
      totalFrames: lastReplay.frames.length,
      finished: false,
      elapsedMs: 0,
    });
    setReplaySessionKey((k) => k + 1);
    transitionToState(GameState.REPLAY);
  }, [lastReplay, transitionToState]);

  const restartReplay = useCallback(() => {
    if (!lastReplay) return;
    setReplayScore(lastReplay.initialScore);
    setReplayLives(lastReplay.initialLives);
    setReplayElapsedMs(0);
    setReplayPaused(false);
    setReplayProgress({
      currentFrame: 0,
      totalFrames: lastReplay.frames.length,
      finished: false,
      elapsedMs: 0,
    });
    setReplaySessionKey((k) => k + 1);
  }, [lastReplay]);

  const exitReplay = useCallback(() => {
    setReplayPaused(false);
    transitionToState(lastReplay?.returnState ?? GameState.LEVEL_COMPLETE);
  }, [lastReplay, transitionToState]);

  const nextLevel = useCallback(() => {
    touchControlsRef.current = { left: false, right: false, jump: false };
    commandQueueRef.current = null;
    setActivePowerUps(EMPTY_POWERUPS);
    setElapsedMs(0);
    setIsPaused(false);
    setActiveDirectiveLabel(null);
    if (currentLevelIdx + 1 < levels.length) {
      runStartSnapshotRef.current = { score, lives };
      setCurrentLevelIdx((prev) => prev + 1);
      setSessionKey((k) => k + 1);
      transitionToState(GameState.PLAYING);
    } else {
      transitionToState(GameState.VICTORY);
    }
  }, [currentLevelIdx, lives, score, transitionToState]);

  const onGameOver = useCallback(
    (finalScore: number) => {
      setScore(finalScore);
      setActivePowerUps(EMPTY_POWERUPS);
      setIsPaused(false);
      transitionToState(GameState.GAME_OVER);
    },
    [transitionToState]
  );

  const handleCompletionMetrics = useCallback(
    (
      finalScore: number,
      runTimeMs: number,
      livesLostInLevel: number,
      isBoss: boolean,
      replayFrames?: ReplayFrame[]
    ) => {
      const level = levels[currentLevelIdx];
      const levelId = level.id;
      const { bestTimes: updatedTimes, isNewBestTime } = recordLevelBestTime(levelId, runTimeMs);
      setBestTimes(updatedTimes);

      const isPerfectRun = livesLostInLevel === 0;
      const updatedProgress = recordLevelProgress(levelId, finalScore, runTimeMs, isPerfectRun);
      setLevelProgress(updatedProgress);

      let newlyUnlockedLevelName: string | null = null;
      if (currentLevelIdx + 1 < levels.length) {
        const nextLvl = levels[currentLevelIdx + 1];
        const { unlockedIds, newlyUnlocked } = unlockLevelId(nextLvl.id, LEVEL_IDS);
        setUnlockedLevelIds(unlockedIds);
        if (newlyUnlocked) {
          newlyUnlockedLevelName = `Sector 0${nextLvl.id}: ${nextLvl.name}`;
        }
      }

      const returnState = isBoss ? GameState.VICTORY : GameState.LEVEL_COMPLETE;
      if (replayFrames && replayFrames.length > 0) {
        setLastReplay({
          levelId: level.id,
          levelName: level.name,
          skinId: equippedSkin.id,
          initialScore: runStartSnapshotRef.current.score,
          initialLives: runStartSnapshotRef.current.lives,
          durationMs: runTimeMs,
          finalScore,
          returnState,
          frames: [...replayFrames],
        });
      }

      setLastRunResult({
        completionTimeMs: runTimeMs,
        bestTimeMs: updatedTimes[levelId],
        isNewBestTime,
        isPerfectRun,
        newlyUnlockedLevelName,
      });

      updateProgressStats(
        (prev) => ({
          ...prev,
          perfectLevels: prev.perfectLevels + (isPerfectRun ? 1 : 0),
          bossesDefeated: prev.bossesDefeated + (isBoss ? 1 : 0),
        }),
        { levelTimeMs: runTimeMs, isPerfectRun, bossDefeated: isBoss }
      );

      dispatchDailyEvent({
        type: 'LEVEL_COMPLETED',
        levelId,
        elapsedMs: runTimeMs,
        isPerfectRun,
        isBoss,
      });

      // Submit to Firebase global leaderboard if signed in with verified account
      submitLeaderboardRecord({
        levelId,
        timeMs: runTimeMs,
        score: finalScore,
        isPerfectRun,
      }).catch((err) => {
        console.warn('Leaderboard sync skipped:', err);
      });

      setScore(finalScore);
      setActivePowerUps(EMPTY_POWERUPS);
      setIsPaused(false);
      transitionToState(returnState);
    },
    [currentLevelIdx, dispatchDailyEvent, equippedSkin.id, transitionToState, updateProgressStats]
  );

  const onLevelWin = useCallback(
    (
      earnedScore: number,
      runTimeMs: number,
      livesLostInLevel: number,
      replayFrames?: ReplayFrame[]
    ) => {
      handleCompletionMetrics(earnedScore, runTimeMs, livesLostInLevel, false, replayFrames);
    },
    [handleCompletionMetrics]
  );

  const onBossWin = useCallback(
    (
      finalScore: number,
      runTimeMs: number,
      livesLostInLevel: number,
      replayFrames?: ReplayFrame[]
    ) => {
      handleCompletionMetrics(finalScore, runTimeMs, livesLostInLevel, true, replayFrames);
    },
    [handleCompletionMetrics]
  );

  const handleEnemyDefeated = useCallback(() => {
    updateProgressStats((prev) => ({ ...prev, enemiesKilled: prev.enemiesKilled + 1 }));
    dispatchDailyEvent({ type: 'ENEMY_DEFEATED' });
  }, [dispatchDailyEvent, updateProgressStats]);

  const handleCoinCollected = useCallback(() => {
    setCoinBalance(addCoinsToBalance(1));
    updateProgressStats((prev) => ({ ...prev, coinsCollected: prev.coinsCollected + 1 }));
    dispatchDailyEvent({ type: 'COIN_COLLECTED' });
  }, [dispatchDailyEvent, updateProgressStats]);

  const handlePowerUpCollected = useCallback(() => {
    updateProgressStats((prev) => ({ ...prev, powerUpsCollected: prev.powerUpsCollected + 1 }));
    dispatchDailyEvent({ type: 'POWERUP_COLLECTED' });
  }, [dispatchDailyEvent, updateProgressStats]);

  const handleTouchControlChange = useCallback(
    (control: 'left' | 'right' | 'jump', pressed: boolean) => {
      touchControlsRef.current[control] = pressed;
    },
    []
  );

  const handleIssueCommand = useCallback(
    (action: CommanderAction, spokenText?: string) => {
      if (action === 'PAUSE') {
        setIsPaused(true);
      } else if (action === 'RESUME') {
        setIsPaused(false);
      } else if (action === 'RESTART') {
        startGame(currentLevelIdx);
        return;
      } else {
        commandQueueRef.current = action;
        if (isPaused) {
          setIsPaused(false);
        }
      }

      if (
        spokenText &&
        voiceEnabled &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(spokenText);
          utter.rate = 1.1;
          utter.volume = 0.8;
          window.speechSynthesis.speak(utter);
        } catch {
          // Ignore speech errors
        }
      }
    },
    [currentLevelIdx, isPaused, startGame, voiceEnabled]
  );

  const currentLevel = levels[currentLevelIdx];
  const dailyCompletedCount = dailyMissions.missions.filter((m) => m.completed).length;

  const renderScreenContent = (screenState: GameState, isExitingLayer: boolean) => {
    switch (screenState) {
      case GameState.MENU:
        return (
          <Menu
            onStart={handleStartCampaign}
            onOpenWorldMap={openWorldMap}
            onOpenCustomization={openCustomization}
            levels={levels}
            unlockedLevelIds={unlockedLevelIds}
            coinBalance={coinBalance}
            equippedSkinName={equippedSkin.name}
            achievements={achievements}
            bestTimes={bestTimes}
            dailyCompletedCount={dailyCompletedCount}
            dailyTotalCount={dailyMissions.missions.length}
            loginStreak={loginStreak}
            user={firebaseUser}
            authBusy={authBusy}
            authError={authError}
            cloudSyncState={cloudSyncState}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
            onOpenAchievements={() => openModal('achievements')}
            onOpenDailyMissions={() => openModal('daily')}
            onOpenLeaderboard={() => openLeaderboard()}
          />
        );

      case GameState.CUSTOMIZATION:
        return (
          <CharacterCustomization
            skins={PLAYER_SKINS}
            unlockedSkinIds={unlockedSkinIds}
            equippedSkinId={equippedSkin.id}
            coinBalance={coinBalance}
            onUnlockAndEquip={handleUnlockAndEquipSkin}
            onEquip={handleEquipSkin}
            onBack={openMainMenu}
          />
        );

      case GameState.WORLD_MAP:
        return (
          <WorldMap
            levels={levels}
            unlockedLevelIds={unlockedLevelIds}
            levelProgress={levelProgress}
            bestTimes={bestTimes}
            initialSelectedLevelIdx={currentLevelIdx}
            onSelectLevel={startGame}
            onBackToMenu={openMainMenu}
            onOpenLeaderboard={(lvlId) => openLeaderboard(lvlId)}
          />
        );

      case GameState.PLAYING:
        return (
          <div className="w-full max-w-[820px] flex flex-col items-center gap-2">
            <HUD
              levelName={currentLevel.name}
              score={score}
              lives={lives}
              elapsedMs={elapsedMs}
              bestTimeMs={bestTimes[currentLevel.id]}
              activePowerUps={activePowerUps}
              toast={isExitingLayer ? null : activeToast}
              isPaused={isPaused}
              voiceEnabled={voiceEnabled}
              thrusterTrailEnabled={thrusterTrailEnabled}
              showTouchControls={showTouchControls}
              showCommander={showCommander}
              dailyCompletedCount={dailyCompletedCount}
              onTogglePause={() => setIsPaused((p) => !p)}
              onToggleVoice={() => setVoiceEnabled((v) => !v)}
              onToggleThrusterTrail={handleToggleThrusterTrail}
              onToggleTouchControls={() => setShowTouchControls((t) => !t)}
              onToggleCommander={() => setShowCommander((c) => !c)}
              onOpenMissions={() => openModal('daily')}
              onOpenLeaderboard={() => openLeaderboard()}
            />

            <div className="relative w-full flex justify-center">
              <GameEngine
                key={`${currentLevel.id}-${sessionKey}`}
                level={currentLevel}
                initialScore={score}
                initialLives={lives}
                isPaused={isPaused || isExitingLayer}
                voiceEnabled={voiceEnabled}
                thrusterTrailEnabled={thrusterTrailEnabled}
                hapticsEnabled={showTouchControls}
                playerSkin={equippedSkin}
                touchControlsRef={touchControlsRef}
                commandQueueRef={commandQueueRef}
                onGameOver={onGameOver}
                onLevelWin={onLevelWin}
                onBossWin={onBossWin}
                onScoreChange={setScore}
                onLivesChange={setLives}
                onTimeChange={setElapsedMs}
                onPowerUpsChange={setActivePowerUps}
                onEnemyDefeated={handleEnemyDefeated}
                onCoinCollected={handleCoinCollected}
                onPowerUpCollected={handlePowerUpCollected}
                onTacticalHintChange={setTacticalHint}
                onDirectiveChange={setActiveDirectiveLabel}
              />

              {isPaused && !isExitingLayer && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm rounded-xl">
                  <div className="bg-slate-900 border-2 border-cyan-500/60 rounded-2xl p-6 text-center space-y-4 shadow-2xl max-w-xs w-full mx-4">
                    <div className="text-xl font-black text-cyan-300">MISSION PAUSED</div>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setIsPaused(false)}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                      >
                        RESUME
                      </button>
                      <button
                        type="button"
                        onClick={openWorldMap}
                        className="w-full py-2.5 rounded-xl bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-500/50 text-xs font-bold text-cyan-200"
                      >
                        WORLD MAP
                      </button>
                      <button
                        type="button"
                        onClick={() => openLeaderboard()}
                        className="w-full py-2.5 rounded-xl bg-indigo-950/75 hover:bg-indigo-900 border border-indigo-400/50 text-xs font-bold text-indigo-200"
                      >
                        GLOBAL LEADERBOARD
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal('daily')}
                        className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-xs font-bold text-amber-200"
                      >
                        DAILY MISSIONS ({dailyCompletedCount}/3)
                      </button>
                      <button
                        type="button"
                        onClick={() => startGame(currentLevelIdx)}
                        className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200"
                      >
                        RESTART SECTOR
                      </button>
                      <button
                        type="button"
                        onClick={openMainMenu}
                        className="w-full py-2.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-xs font-bold text-rose-200"
                      >
                        MAIN MENU
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {showCommander && (
              <CommanderPanel
                tacticalHint={tacticalHint}
                activeDirectiveLabel={activeDirectiveLabel}
                onIssueCommand={handleIssueCommand}
              />
            )}

            {showTouchControls && <TouchControls onControlChange={handleTouchControlChange} />}
          </div>
        );

      case GameState.REPLAY: {
        if (!lastReplay) return null;
        const replayLevel = levels.find((l) => l.id === lastReplay.levelId) ?? currentLevel;
        const replaySkin = PLAYER_SKINS.find((s) => s.id === lastReplay.skinId) ?? equippedSkin;
        const totalFrames = Math.max(1, replayProgress.totalFrames || lastReplay.frames.length);
        const progressPct = Math.min(100, Math.round((replayProgress.currentFrame / totalFrames) * 100));

        return (
          <div className="w-full max-w-[820px] flex flex-col items-center gap-2.5">
            {/* Replay Viewer Header */}
            <div className="w-full max-w-[800px] bg-slate-900/90 border border-cyan-500/40 rounded-2xl px-4 py-3 shadow-xl backdrop-blur-md space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-md bg-cyan-500/15 border border-cyan-400/50 text-cyan-300 text-[10px] font-bold tracking-wider uppercase whitespace-nowrap">
                    {replayProgress.finished ? 'REPLAY COMPLETE' : 'REPLAY PLAYBACK'}
                  </span>
                  <div>
                    <div className="text-xs sm:text-sm font-black text-white">
                      Sector 0{replayLevel.id}: {replayLevel.name}
                    </div>
                    <div className="text-[10px] font-sans text-slate-400">
                      Skin: <span className="text-cyan-300 font-semibold">{replaySkin.name}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-sans">
                  <div>
                    <span className="text-slate-400 mr-1.5">Time:</span>
                    <span className="font-bold text-emerald-300 tabular-nums">
                      {formatTimeMs(replayElapsedMs)} / {formatTimeMs(lastReplay.durationMs)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 mr-1.5">Score:</span>
                    <span className="font-bold text-white tabular-nums">{replayScore}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 mr-1.5">Lives:</span>
                    <span className="font-bold text-rose-300 tabular-nums">{replayLives}</span>
                  </div>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700/80">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="relative w-full flex justify-center">
              <GameEngine
                key={`replay-${replayLevel.id}-${replaySessionKey}`}
                level={replayLevel}
                initialScore={lastReplay.initialScore}
                initialLives={lastReplay.initialLives}
                isPaused={replayPaused || isExitingLayer}
                voiceEnabled={false}
                thrusterTrailEnabled={thrusterTrailEnabled}
                hapticsEnabled={false}
                playerSkin={replaySkin}
                replayData={lastReplay}
                replaySpeed={replaySpeed}
                touchControlsRef={touchControlsRef}
                commandQueueRef={commandQueueRef}
                onGameOver={() => {}}
                onLevelWin={() => {}}
                onScoreChange={setReplayScore}
                onLivesChange={setReplayLives}
                onTimeChange={setReplayElapsedMs}
                onReplayProgress={setReplayProgress}
              />
            </div>

            {/* Replay Controls */}
            <div className="w-full max-w-[800px] bg-slate-900/90 border border-slate-700/90 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-xl">
              <div className="flex flex-wrap items-center gap-2">
                {!replayProgress.finished ? (
                  <button
                    type="button"
                    onClick={() => setReplayPaused((p) => !p)}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white whitespace-nowrap"
                  >
                    {replayPaused ? '▶ RESUME' : '❚❚ PAUSE'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={restartReplay}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white whitespace-nowrap"
                  >
                    ↻ WATCH AGAIN
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setReplaySpeed((s) => (s === 1 ? 2 : 1))}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap ${
                    replaySpeed === 2
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'
                  }`}
                >
                  SPEED: {replaySpeed}X
                </button>

                {!replayProgress.finished && (
                  <button
                    type="button"
                    onClick={restartReplay}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 whitespace-nowrap"
                  >
                    ↺ RESTART
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] font-sans text-slate-400 tabular-nums hidden sm:inline">
                  Frame {replayProgress.currentFrame} / {totalFrames}
                </span>
                <button
                  type="button"
                  onClick={exitReplay}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-400/40 text-xs font-bold text-cyan-200 whitespace-nowrap"
                >
                  ← BACK TO RESULTS
                </button>
              </div>
            </div>
          </div>
        );
      }

      case GameState.GAME_OVER:
        return (
          <GameOver
            score={score}
            levelName={currentLevel.name}
            onRetry={() => startGame(currentLevelIdx)}
            onOpenWorldMap={openWorldMap}
            onMainMenu={openMainMenu}
          />
        );

      case GameState.LEVEL_COMPLETE:
        return (
          <LevelComplete
            score={score}
            completionTimeMs={lastRunResult.completionTimeMs}
            bestTimeMs={lastRunResult.bestTimeMs}
            isNewBestTime={lastRunResult.isNewBestTime}
            isPerfectRun={lastRunResult.isPerfectRun}
            newlyUnlockedLevelName={lastRunResult.newlyUnlockedLevelName}
            canWatchReplay={Boolean(lastReplay && lastReplay.frames.length > 0)}
            onWatchReplay={startReplay}
            onNextLevel={nextLevel}
            isFinalLevel={currentLevelIdx === levels.length - 1}
            onRestart={() => startGame(0)}
            onOpenWorldMap={openWorldMap}
            onOpenLeaderboard={() => openLeaderboard()}
          />
        );

      case GameState.VICTORY:
        return (
          <div className="w-full max-w-lg mx-4 bg-slate-900/95 backdrop-blur-xl p-8 sm:p-10 rounded-3xl border-4 border-yellow-500/50 text-center shadow-[0_0_60px_rgba(234,179,8,0.25)]">
            <div className="flex flex-wrap justify-center gap-2 mb-3">
              {lastRunResult.isNewBestTime && (
                <span className="px-3 py-1 rounded-lg bg-yellow-400/20 border border-yellow-400 text-yellow-300 text-[10px] font-bold">
                  ★ NEW BEST TIME!
                </span>
              )}
              {lastRunResult.isPerfectRun && (
                <span className="px-3 py-1 rounded-lg bg-cyan-400/20 border border-cyan-400 text-cyan-300 text-[10px] font-bold">
                  PERFECT LEVEL RUN
                </span>
              )}
            </div>

            <div className="text-xs text-purple-400 uppercase tracking-[0.35em] mb-2 font-bold">
              Omega Sentinel Destroyed
            </div>
            <h1 className="text-4xl sm:text-6xl font-black text-yellow-400 mb-2 italic">VICTORY!</h1>
            <p className="text-slate-300 text-xs sm:text-sm mb-6 font-sans">
              Nebula Core liberated. All sectors secured.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              <div className="bg-slate-800/80 p-4 rounded-2xl border border-yellow-500/30">
                <div className="text-slate-400 text-[10px] uppercase mb-1">Score</div>
                <div className="text-xl font-black text-white tabular-nums">{score}</div>
              </div>
              <div className="bg-slate-800/80 p-4 rounded-2xl border border-yellow-500/30">
                <div className="text-slate-400 text-[10px] uppercase mb-1">Time</div>
                <div className="text-xl font-black text-emerald-300 tabular-nums">
                  {formatTimeMs(lastRunResult.completionTimeMs)}
                </div>
              </div>
              <div className="bg-slate-800/80 p-4 rounded-2xl border border-yellow-500/30">
                <div className="text-slate-400 text-[10px] uppercase mb-1">Best Time</div>
                <div className="text-xl font-black text-yellow-300 tabular-nums">
                  {lastRunResult.bestTimeMs !== undefined
                    ? formatTimeMs(lastRunResult.bestTimeMs)
                    : formatTimeMs(lastRunResult.completionTimeMs)}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => startGame(0)}
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-xl text-base sm:text-lg font-bold border-b-8 border-blue-800 active:border-b-0 active:translate-y-2 transition-all shadow-xl whitespace-nowrap"
              >
                PLAY AGAIN
              </button>
              {lastReplay && lastReplay.frames.length > 0 && (
                <button
                  type="button"
                  onClick={startReplay}
                  className="w-full py-3 bg-cyan-950/85 hover:bg-cyan-900 rounded-xl text-xs font-bold border border-cyan-400/50 text-cyan-200 whitespace-nowrap"
                >
                  ▶ WATCH RUN REPLAY
                </button>
              )}
              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <button
                  type="button"
                  onClick={openWorldMap}
                  className="flex-1 px-4 py-3 bg-emerald-950/80 hover:bg-emerald-900 rounded-xl text-xs font-bold border border-emerald-400/50 text-emerald-200 whitespace-nowrap"
                >
                  WORLD MAP
                </button>
                <button
                  type="button"
                  onClick={() => openLeaderboard()}
                  className="flex-1 px-4 py-3 bg-indigo-950/80 hover:bg-indigo-900 rounded-xl text-xs font-bold border border-indigo-400/50 text-indigo-200 whitespace-nowrap"
                >
                  GLOBAL RANKS
                </button>
                <button
                  type="button"
                  onClick={() => openModal('achievements')}
                  className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold border border-amber-500/50 text-amber-300 whitespace-nowrap"
                >
                  TROPHIES ({achievements.filter((a) => a.unlocked).length}/{achievements.length})
                </button>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const renderLayers: Array<{ state: GameState; isExiting: boolean }> =
    exitingState && exitingState !== gameState
      ? [
          { state: exitingState, isExiting: true },
          { state: gameState, isExiting: false },
        ]
      : [{ state: gameState, isExiting: false }];

  return (
    <div className="relative w-full h-[100dvh] flex flex-col items-center justify-start sm:justify-center bg-slate-950 text-white overflow-y-auto overflow-x-hidden p-2 sm:p-4">
      <OfflineIndicator />

      <div className="relative w-full min-h-full flex items-center justify-center">
        {renderLayers.map(({ state, isExiting }) => (
          <div
            key={state}
            aria-hidden={isExiting || undefined}
            className={
              isExiting
                ? 'absolute inset-0 z-10 flex items-center justify-center pointer-events-none overflow-hidden nr-crossfade-out'
                : 'relative z-20 w-full flex flex-col items-center justify-center nr-crossfade-in'
            }
          >
            {renderScreenContent(state, isExiting)}
          </div>
        ))}
      </div>

      {showAchievementsModal && (
        <AchievementsModal
          achievements={achievements}
          bestTimes={bestTimes}
          levels={levels}
          dailyMissions={dailyMissions}
          loginStreak={loginStreak}
          initialTab={modalInitialTab}
          onClose={() => setShowAchievementsModal(false)}
        />
      )}

      {showLeaderboardModal && (
        <GlobalLeaderboardModal
          levels={levels}
          initialLevelId={leaderboardLevelId}
          user={firebaseUser}
          onClose={() => setShowLeaderboardModal(false)}
        />
      )}
    </div>
  );
};

export default App;
