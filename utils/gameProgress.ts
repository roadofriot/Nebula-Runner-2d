import {
  Achievement,
  BestTimesMap,
  DailyBadgeReward,
  DailyMission,
  DailyMissionsState,
  GameStats,
  LoginStreakState,
} from '../types';

const STATS_KEY = 'nebula_runner_stats_v1';
const ACHIEVEMENTS_KEY = 'nebula_runner_achievements_v1';
const BEST_TIMES_KEY = 'nebula_runner_best_times_v1';
const DAILY_MISSIONS_KEY = 'nebula_runner_daily_missions_v1';
const LOGIN_STREAK_KEY = 'nebula_runner_login_streak_v1';
const THRUSTER_TRAIL_KEY = 'nebula_runner_thruster_trail_v1';
const UNLOCKED_LEVELS_KEY = 'nebula_runner_unlocked_levels_v1';
const LEVEL_PROGRESS_KEY = 'nebula_runner_level_progress_v1';
const COIN_BALANCE_KEY = 'nebula_runner_coin_balance_v1';
const UNLOCKED_SKINS_KEY = 'nebula_runner_unlocked_skins_v1';
const EQUIPPED_SKIN_KEY = 'nebula_runner_equipped_skin_v1';

export function loadCoinBalance(): number {
  try {
    const raw = localStorage.getItem(COIN_BALANCE_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
    }
    // Seed initial wallet from historical collected coins for returning players
    const stats = loadStats();
    const initial = Math.max(0, stats.coinsCollected || 0);
    localStorage.setItem(COIN_BALANCE_KEY, String(initial));
    return initial;
  } catch {
    return 0;
  }
}

export function saveCoinBalance(amount: number): number {
  const safe = Math.max(0, Math.floor(amount));
  try {
    localStorage.setItem(COIN_BALANCE_KEY, String(safe));
  } catch {
    // Ignore storage errors
  }
  return safe;
}

export function addCoinsToBalance(delta: number): number {
  const current = loadCoinBalance();
  return saveCoinBalance(current + Math.max(0, Math.floor(delta)));
}

export function loadUnlockedSkins(): string[] {
  const set = new Set<string>(['cobalt']);
  try {
    const raw = localStorage.getItem(UNLOCKED_SKINS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((id) => {
          if (typeof id === 'string') set.add(id);
        });
      }
    }
  } catch {
    // Ignore storage errors
  }
  return Array.from(set);
}

export function saveUnlockedSkins(skinIds: string[]): void {
  try {
    const unique = Array.from(new Set(['cobalt', ...skinIds]));
    localStorage.setItem(UNLOCKED_SKINS_KEY, JSON.stringify(unique));
  } catch {
    // Ignore storage errors
  }
}

export function loadEquippedSkinId(): string {
  try {
    const raw = localStorage.getItem(EQUIPPED_SKIN_KEY);
    return raw && raw.length > 0 ? raw : 'cobalt';
  } catch {
    return 'cobalt';
  }
}

export function saveEquippedSkinId(skinId: string): void {
  try {
    localStorage.setItem(EQUIPPED_SKIN_KEY, skinId);
  } catch {
    // Ignore storage errors
  }
}

export function purchaseAndEquipSkin(
  skinId: string,
  cost: number
): { success: boolean; coinBalance: number; unlockedSkins: string[]; equippedSkinId: string } {
  const currentUnlocked = loadUnlockedSkins();
  const currentBalance = loadCoinBalance();

  if (currentUnlocked.includes(skinId)) {
    saveEquippedSkinId(skinId);
    return {
      success: true,
      coinBalance: currentBalance,
      unlockedSkins: currentUnlocked,
      equippedSkinId: skinId,
    };
  }

  if (currentBalance < cost) {
    return {
      success: false,
      coinBalance: currentBalance,
      unlockedSkins: currentUnlocked,
      equippedSkinId: loadEquippedSkinId(),
    };
  }

  const nextBalance = saveCoinBalance(currentBalance - cost);
  const nextUnlocked = Array.from(new Set([...currentUnlocked, skinId]));
  saveUnlockedSkins(nextUnlocked);
  saveEquippedSkinId(skinId);
  return {
    success: true,
    coinBalance: nextBalance,
    unlockedSkins: nextUnlocked,
    equippedSkinId: skinId,
  };
}

export interface LevelProgressEntry {
  bestTimeMs?: number;
  bestScore?: number;
  perfectClear?: boolean;
  completedCount: number;
}

export type LevelProgressMap = Record<number, LevelProgressEntry>;

export function loadUnlockedLevelIds(validLevelIds: number[]): number[] {
  const firstId = validLevelIds[0] ?? 1;
  const set = new Set<number>([firstId]);
  try {
    const raw = localStorage.getItem(UNLOCKED_LEVELS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((id) => {
          if (typeof id === 'number' && validLevelIds.includes(id)) {
            set.add(id);
          }
        });
      }
    }
    // Also honor legacy bestTimes so returning players retain unlocked progression
    const bestTimes = loadBestTimes();
    validLevelIds.forEach((id, idx) => {
      if (bestTimes[id] !== undefined) {
        set.add(id);
        if (idx + 1 < validLevelIds.length) {
          set.add(validLevelIds[idx + 1]);
        }
      }
    });
  } catch {
    // Keep default [firstId]
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function unlockLevelId(levelId: number, validLevelIds: number[]): {
  unlockedIds: number[];
  newlyUnlocked: boolean;
} {
  const current = loadUnlockedLevelIds(validLevelIds);
  if (!validLevelIds.includes(levelId) || current.includes(levelId)) {
    return { unlockedIds: current, newlyUnlocked: false };
  }
  const updated = Array.from(new Set([...current, levelId])).sort((a, b) => a - b);
  try {
    localStorage.setItem(UNLOCKED_LEVELS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return { unlockedIds: updated, newlyUnlocked: true };
}

export function loadLevelProgress(): LevelProgressMap {
  let map: LevelProgressMap = {};
  try {
    const raw = localStorage.getItem(LEVEL_PROGRESS_KEY);
    if (raw) {
      map = JSON.parse(raw) as LevelProgressMap;
    }
    // Backfill from bestTimes if progress entry doesn't exist yet
    const bestTimes = loadBestTimes();
    Object.entries(bestTimes).forEach(([k, timeMs]) => {
      const id = Number(k);
      if (!Number.isNaN(id) && typeof timeMs === 'number') {
        if (!map[id]) {
          map[id] = { bestTimeMs: timeMs, completedCount: 1 };
        } else if (map[id].bestTimeMs === undefined || timeMs < map[id].bestTimeMs!) {
          map[id] = { ...map[id], bestTimeMs: timeMs };
        }
      }
    });
  } catch {
    map = {};
  }
  return map;
}

export function recordLevelProgress(
  levelId: number,
  score: number,
  timeMs: number,
  isPerfect: boolean
): LevelProgressMap {
  const current = loadLevelProgress();
  const prev = current[levelId];
  const updatedEntry: LevelProgressEntry = {
    bestTimeMs: prev?.bestTimeMs !== undefined ? Math.min(prev.bestTimeMs, timeMs) : timeMs,
    bestScore: prev?.bestScore !== undefined ? Math.max(prev.bestScore, score) : score,
    perfectClear: Boolean(prev?.perfectClear || isPerfect),
    completedCount: (prev?.completedCount ?? 0) + 1,
  };
  const next: LevelProgressMap = { ...current, [levelId]: updatedEntry };
  try {
    localStorage.setItem(LEVEL_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  target: number;
  getProgress: (stats: GameStats, extra?: { levelTimeMs?: number; isPerfectRun?: boolean; bossDefeated?: boolean }) => number;
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first_strike',
    title: 'First Strike',
    description: 'Defeat your first enemy',
    target: 1,
    getProgress: (s) => s.enemiesKilled,
  },
  {
    id: 'drone_hunter',
    title: 'Drone Hunter',
    description: 'Defeat 10 enemies',
    target: 10,
    getProgress: (s) => s.enemiesKilled,
  },
  {
    id: 'kill_50_enemies',
    title: 'Kill 50 Enemies',
    description: 'Eliminate 50 enemies across missions',
    target: 50,
    getProgress: (s) => s.enemiesKilled,
  },
  {
    id: 'perfect_level_run',
    title: 'Perfect Level Run',
    description: 'Complete any level without losing a life',
    target: 1,
    getProgress: (s, extra) => (extra?.isPerfectRun ? Math.max(1, s.perfectLevels) : s.perfectLevels),
  },
  {
    id: 'star_hoarder',
    title: 'Star Hoarder',
    description: 'Collect 25 energy coins',
    target: 25,
    getProgress: (s) => s.coinsCollected,
  },
  {
    id: 'power_collector',
    title: 'Overcharged',
    description: 'Collect 5 power-ups',
    target: 5,
    getProgress: (s) => s.powerUpsCollected,
  },
  {
    id: 'speedrunner',
    title: 'Nebula Speedrunner',
    description: 'Clear a level in under 30 seconds',
    target: 1,
    getProgress: (_s, extra) => (extra?.levelTimeMs !== undefined && extra.levelTimeMs <= 30000 ? 1 : 0),
  },
  {
    id: 'sentinel_crusher',
    title: 'Sentinel Crusher',
    description: 'Defeat the Omega Sentinel Boss',
    target: 1,
    getProgress: (s, extra) => (extra?.bossDefeated ? Math.max(1, s.bossesDefeated) : s.bossesDefeated),
  },
];

const DEFAULT_STATS: GameStats = {
  enemiesKilled: 0,
  coinsCollected: 0,
  powerUpsCollected: 0,
  bossesDefeated: 0,
  perfectLevels: 0,
};

export function loadStats(): GameStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveStats(stats: GameStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAchievements(): Achievement[] {
  const stats = loadStats();
  let savedMap: Record<string, { unlocked: boolean; unlockedAt?: number; progress: number }> = {};
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
    if (raw) savedMap = JSON.parse(raw);
  } catch {
    savedMap = {};
  }

  return ACHIEVEMENT_DEFINITIONS.map((def) => {
    const saved = savedMap[def.id];
    const computedProgress = Math.min(def.target, Math.max(saved?.progress ?? 0, def.getProgress(stats)));
    const unlocked = Boolean(saved?.unlocked || computedProgress >= def.target);
    return {
      id: def.id,
      title: def.title,
      description: def.description,
      target: def.target,
      progress: unlocked ? def.target : computedProgress,
      unlocked,
      unlockedAt: saved?.unlockedAt,
    };
  });
}

export function saveAchievements(list: Achievement[]): void {
  try {
    const map: Record<string, { unlocked: boolean; unlockedAt?: number; progress: number }> = {};
    list.forEach((a) => {
      map[a.id] = { unlocked: a.unlocked, unlockedAt: a.unlockedAt, progress: a.progress };
    });
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function evaluateAchievements(
  prevList: Achievement[],
  stats: GameStats,
  extra?: { levelTimeMs?: number; isPerfectRun?: boolean; bossDefeated?: boolean }
): { updated: Achievement[]; newlyUnlocked: Achievement[] } {
  const newlyUnlocked: Achievement[] = [];
  const now = Date.now();

  const updated = ACHIEVEMENT_DEFINITIONS.map((def) => {
    const existing = prevList.find((a) => a.id === def.id);
    const wasUnlocked = existing?.unlocked ?? false;
    const rawProg = def.getProgress(stats, extra);
    const progress = wasUnlocked ? def.target : Math.min(def.target, Math.max(existing?.progress ?? 0, rawProg));
    const unlocked = wasUnlocked || progress >= def.target;

    const item: Achievement = {
      id: def.id,
      title: def.title,
      description: def.description,
      target: def.target,
      progress: unlocked ? def.target : progress,
      unlocked,
      unlockedAt: wasUnlocked ? existing?.unlockedAt : unlocked ? now : undefined,
    };

    if (!wasUnlocked && unlocked) {
      newlyUnlocked.push(item);
    }
    return item;
  });

  saveAchievements(updated);
  return { updated, newlyUnlocked };
}

export function loadBestTimes(): BestTimesMap {
  try {
    const raw = localStorage.getItem(BEST_TIMES_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function recordLevelBestTime(
  levelId: number,
  elapsedMs: number
): { bestTimes: BestTimesMap; isNewBestTime: boolean; previousBestMs?: number } {
  const current = loadBestTimes();
  const previousBestMs = current[levelId];
  const isNewBestTime = previousBestMs === undefined || elapsedMs < previousBestMs;

  if (isNewBestTime) {
    const updated = { ...current, [levelId]: elapsedMs };
    try {
      localStorage.setItem(BEST_TIMES_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
    return { bestTimes: updated, isNewBestTime: true, previousBestMs };
  }

  return { bestTimes: current, isNewBestTime: false, previousBestMs };
}

export function formatTimeMs(ms: number): string {
  const safe = Math.max(0, ms);
  const totalSeconds = Math.floor(safe / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((safe % 1000) / 100);
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${tenths}`;
}

export function loadThrusterTrailPref(): boolean {
  try {
    const raw = localStorage.getItem(THRUSTER_TRAIL_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveThrusterTrailPref(enabled: boolean): void {
  try {
    localStorage.setItem(THRUSTER_TRAIL_KEY, String(enabled));
  } catch {
    // Ignore storage errors
  }
}

interface DailyMissionTemplate {
  key: string;
  kind: DailyMission['kind'];
  title: string;
  description: string;
  target: number;
  badgeName: string;
  badgeIcon: string;
  badgeColor: string;
  levelId?: number;
  maxTimeMs?: number;
}

const DAILY_MISSION_POOL: DailyMissionTemplate[] = [
  {
    key: 'coins_50',
    kind: 'COLLECT_COINS',
    title: 'Collect 50 Coins',
    description: 'Gather 50 energy coins across any missions today',
    target: 50,
    badgeName: 'Nebula Prospector',
    badgeIcon: '◈',
    badgeColor: '#facc15',
  },
  {
    key: 'coins_16',
    kind: 'COLLECT_COINS',
    title: 'Collect 16 Coins',
    description: 'Sweep 16 energy coins during today’s runs',
    target: 16,
    badgeName: 'Starlight Collector',
    badgeIcon: '✦',
    badgeColor: '#fde047',
  },
  {
    key: 'lvl1_under_60',
    kind: 'COMPLETE_LEVEL_FAST',
    title: 'Complete Level 1 in under 60s',
    description: 'Finish Sector 1 (The First Step) faster than 01:00.0',
    target: 1,
    badgeName: 'Warp Sprinter',
    badgeIcon: '⚡',
    badgeColor: '#38bdf8',
    levelId: 1,
    maxTimeMs: 60000,
  },
  {
    key: 'lvl2_under_75',
    kind: 'COMPLETE_LEVEL_FAST',
    title: 'Complete Level 2 in under 75s',
    description: 'Clear Sector 2 (Sky High) in under 75 seconds',
    target: 1,
    badgeName: 'Skyline Dasher',
    badgeIcon: '▲',
    badgeColor: '#34d399',
    levelId: 2,
    maxTimeMs: 75000,
  },
  {
    key: 'defeat_8_enemies',
    kind: 'DEFEAT_ENEMIES',
    title: 'Defeat 8 Enemies',
    description: 'Stomp or smash 8 patrol drones today',
    target: 8,
    badgeName: 'Drone Breaker',
    badgeIcon: '❖',
    badgeColor: '#fb7185',
  },
  {
    key: 'collect_4_powerups',
    kind: 'COLLECT_POWERUPS',
    title: 'Collect 4 Power-Ups',
    description: 'Grab 4 Speed or Invincibility cores today',
    target: 4,
    badgeName: 'Overdrive Core',
    badgeIcon: '★',
    badgeColor: '#c084fc',
  },
  {
    key: 'perfect_sector',
    kind: 'PERFECT_LEVEL',
    title: 'Flawless Sector Run',
    description: 'Complete any sector without losing a life',
    target: 1,
    badgeName: 'Untouchable Ace',
    badgeIcon: '❂',
    badgeColor: '#22d3ee',
  },
  {
    key: 'slay_boss',
    kind: 'DEFEAT_BOSS',
    title: 'Defeat Omega Sentinel',
    description: 'Conquer Sector 3 and destroy the Boss',
    target: 1,
    badgeName: 'Sentinel Slayer',
    badgeIcon: '♛',
    badgeColor: '#f97316',
  },
];

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDailyMissionsForDate(dateKey: string): DailyMission[] {
  const rng = mulberry32(hashString(`nebula_daily_${dateKey}`));
  const pool = [...DAILY_MISSION_POOL];

  // Fisher-Yates deterministic shuffle for the given calendar day
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Pick 3 tasks with distinct kinds so today's mission list feels varied
  const selected: DailyMissionTemplate[] = [];
  const seenKinds = new Set<DailyMission['kind']>();

  for (const tpl of pool) {
    if (!seenKinds.has(tpl.kind)) {
      selected.push(tpl);
      seenKinds.add(tpl.kind);
      if (selected.length === 3) break;
    }
  }

  return selected.map((tpl) => ({
    id: `${dateKey}_${tpl.key}`,
    kind: tpl.kind,
    title: tpl.title,
    description: tpl.description,
    target: tpl.target,
    progress: 0,
    completed: false,
    badgeName: tpl.badgeName,
    badgeIcon: tpl.badgeIcon,
    badgeColor: tpl.badgeColor,
    levelId: tpl.levelId,
    maxTimeMs: tpl.maxTimeMs,
  }));
}

export function saveDailyMissions(state: DailyMissionsState): void {
  try {
    localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function loadDailyMissions(): DailyMissionsState {
  const today = getTodayDateKey();
  let existingEarnedBadges: DailyBadgeReward[] = [];

  try {
    const raw = localStorage.getItem(DAILY_MISSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyMissionsState;
      if (Array.isArray(parsed.earnedBadges)) {
        existingEarnedBadges = parsed.earnedBadges;
      }
      if (parsed.dateKey === today && Array.isArray(parsed.missions) && parsed.missions.length === 3) {
        return {
          dateKey: today,
          missions: parsed.missions,
          earnedBadges: existingEarnedBadges,
        };
      }
    }
  } catch {
    // Fall through to fresh daily generation
  }

  const fresh: DailyMissionsState = {
    dateKey: today,
    missions: generateDailyMissionsForDate(today),
    earnedBadges: existingEarnedBadges,
  };
  saveDailyMissions(fresh);
  return fresh;
}

export type DailyMissionEvent =
  | { type: 'COIN_COLLECTED' }
  | { type: 'ENEMY_DEFEATED' }
  | { type: 'POWERUP_COLLECTED' }
  | { type: 'LEVEL_COMPLETED'; levelId: number; elapsedMs: number; isPerfectRun: boolean; isBoss: boolean };

export function applyDailyMissionEvent(
  prevState: DailyMissionsState,
  event: DailyMissionEvent
): { state: DailyMissionsState; newlyCompleted: DailyMission[] } {
  const today = getTodayDateKey();
  const baseState: DailyMissionsState =
    prevState.dateKey === today
      ? prevState
      : {
          dateKey: today,
          missions: generateDailyMissionsForDate(today),
          earnedBadges: prevState.earnedBadges,
        };

  const newlyCompleted: DailyMission[] = [];
  const now = Date.now();
  const updatedBadges = [...baseState.earnedBadges];

  const updatedMissions = baseState.missions.map((m) => {
    if (m.completed) return m;

    let nextProgress = m.progress;
    if (event.type === 'COIN_COLLECTED' && m.kind === 'COLLECT_COINS') {
      nextProgress += 1;
    } else if (event.type === 'ENEMY_DEFEATED' && m.kind === 'DEFEAT_ENEMIES') {
      nextProgress += 1;
    } else if (event.type === 'POWERUP_COLLECTED' && m.kind === 'COLLECT_POWERUPS') {
      nextProgress += 1;
    } else if (event.type === 'LEVEL_COMPLETED') {
      if (
        m.kind === 'COMPLETE_LEVEL_FAST' &&
        m.levelId === event.levelId &&
        m.maxTimeMs !== undefined &&
        event.elapsedMs <= m.maxTimeMs
      ) {
        nextProgress = m.target;
      } else if (m.kind === 'PERFECT_LEVEL' && event.isPerfectRun) {
        nextProgress = m.target;
      } else if (m.kind === 'DEFEAT_BOSS' && event.isBoss) {
        nextProgress = m.target;
      }
    }

    const clamped = Math.min(m.target, nextProgress);
    const completed = clamped >= m.target;

    if (!completed && clamped === m.progress) return m;

    const updated: DailyMission = {
      ...m,
      progress: clamped,
      completed,
      completedAt: completed ? now : undefined,
    };

    if (completed) {
      newlyCompleted.push(updated);
      if (!updatedBadges.some((b) => b.name === updated.badgeName)) {
        updatedBadges.push({
          id: updated.id,
          name: updated.badgeName,
          icon: updated.badgeIcon,
          color: updated.badgeColor,
          earnedAt: now,
          missionTitle: updated.title,
        });
      }
    }
    return updated;
  });

  const nextState: DailyMissionsState = {
    dateKey: today,
    missions: updatedMissions,
    earnedBadges: updatedBadges,
  };
  saveDailyMissions(nextState);
  return { state: nextState, newlyCompleted };
}

export const STREAK_MILESTONE_DAYS = 7;
export const STREAK_REWARD_SCHEDULE = [2, 4, 6, 8, 10, 12, 20] as const;

export function getStreakBonusForDay(streakDay: number): number {
  const safeDay = Math.max(1, Math.floor(streakDay));
  const idx = Math.min(STREAK_REWARD_SCHEDULE.length - 1, safeDay - 1);
  return STREAK_REWARD_SCHEDULE[idx];
}

export function getNextStreakBonus(currentStreak: number): number {
  return getStreakBonusForDay(Math.max(0, Math.floor(currentStreak)) + 1);
}

function parseDateKeyUtcMs(dateKey: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function getCalendarDayDiff(fromKey: string, toKey: string): number | null {
  const fromMs = parseDateKeyUtcMs(fromKey);
  const toMs = parseDateKeyUtcMs(toKey);
  if (fromMs === null || toMs === null) return null;
  return Math.round((toMs - fromMs) / 86400000);
}

const DEFAULT_LOGIN_STREAK: LoginStreakState = {
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDateKey: '',
  todayBonusCoins: 0,
  totalBonusCoins: 0,
};

export function loadLoginStreak(): LoginStreakState {
  try {
    const raw = localStorage.getItem(LOGIN_STREAK_KEY);
    if (!raw) return { ...DEFAULT_LOGIN_STREAK };
    const parsed = JSON.parse(raw) as Partial<LoginStreakState>;
    return {
      currentStreak: Math.max(0, Math.floor(Number(parsed.currentStreak) || 0)),
      longestStreak: Math.max(0, Math.floor(Number(parsed.longestStreak) || 0)),
      lastActiveDateKey: typeof parsed.lastActiveDateKey === 'string' ? parsed.lastActiveDateKey : '',
      todayBonusCoins: Math.max(0, Math.floor(Number(parsed.todayBonusCoins) || 0)),
      totalBonusCoins: Math.max(0, Math.floor(Number(parsed.totalBonusCoins) || 0)),
    };
  } catch {
    return { ...DEFAULT_LOGIN_STREAK };
  }
}

export function saveLoginStreak(state: LoginStreakState): void {
  try {
    localStorage.setItem(LOGIN_STREAK_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function syncLoginStreakOnVisit(): {
  state: LoginStreakState;
  awardedNow: number;
  newCoinBalance: number;
} {
  const today = getTodayDateKey();
  const prev = loadLoginStreak();

  if (prev.lastActiveDateKey === today && prev.currentStreak >= 1) {
    return {
      state: prev,
      awardedNow: 0,
      newCoinBalance: loadCoinBalance(),
    };
  }

  const diff = prev.lastActiveDateKey ? getCalendarDayDiff(prev.lastActiveDateKey, today) : null;
  const nextStreak = diff === 1 ? Math.max(1, prev.currentStreak + 1) : 1;
  const awardedNow = getStreakBonusForDay(nextStreak);
  const newCoinBalance = addCoinsToBalance(awardedNow);

  const nextState: LoginStreakState = {
    currentStreak: nextStreak,
    longestStreak: Math.max(prev.longestStreak, nextStreak),
    lastActiveDateKey: today,
    todayBonusCoins: awardedNow,
    totalBonusCoins: prev.totalBonusCoins + awardedNow,
  };
  saveLoginStreak(nextState);
  return {
    state: nextState,
    awardedNow,
    newCoinBalance,
  };
}

export const ALLOWED_SKIN_IDS = ['cobalt', 'emerald', 'crimson', 'solar', 'phantom', 'cyber'] as const;
export const ALLOWED_LEVEL_IDS = [1, 2, 3] as const;
export const ALLOWED_ACHIEVEMENT_IDS = ACHIEVEMENT_DEFINITIONS.map((a) => a.id);
export const ALLOWED_DAILY_MISSION_KEYS = DAILY_MISSION_POOL.map((m) => m.key);

export interface CloudUserProgressPayload {
  coinBalance: number;
  unlockedSkinIds: string[];
  equippedSkinId: string;
  unlockedLevelIds: number[];
  bestTimes: Record<string, number>;
  levelBestScores: Record<string, number>;
  levelCompletedCounts: Record<string, number>;
  perfectLevelIds: number[];
  stats: GameStats;
  unlockedAchievementIds: string[];
  loginStreak: LoginStreakState;
  dailyDateKey: string;
  dailyProgress: Record<string, number>;
  earnedBadgeKeys: string[];
}

function getMissionTemplateKey(mission: DailyMission): string | null {
  for (const tpl of DAILY_MISSION_POOL) {
    if (mission.id.endsWith(`_${tpl.key}`) || mission.badgeName === tpl.badgeName) {
      return tpl.key;
    }
  }
  return null;
}

export function buildUserProgressSnapshot(): CloudUserProgressPayload {
  const coinBalance = loadCoinBalance();
  const unlockedSkinIds = loadUnlockedSkins().filter((id) =>
    (ALLOWED_SKIN_IDS as readonly string[]).includes(id)
  );
  const rawEquipped = loadEquippedSkinId();
  const equippedSkinId = unlockedSkinIds.includes(rawEquipped) ? rawEquipped : 'cobalt';

  const unlockedLevelIds = loadUnlockedLevelIds([...ALLOWED_LEVEL_IDS]);
  const rawBestTimes = loadBestTimes();
  const rawLevelProgress = loadLevelProgress();

  const bestTimes: Record<string, number> = {};
  const levelBestScores: Record<string, number> = {};
  const levelCompletedCounts: Record<string, number> = {};
  const perfectLevelIds: number[] = [];

  for (const lvlId of ALLOWED_LEVEL_IDS) {
    const key = String(lvlId);
    const bt = rawLevelProgress[lvlId]?.bestTimeMs ?? rawBestTimes[lvlId];
    if (typeof bt === 'number' && Number.isFinite(bt)) {
      bestTimes[key] = Math.max(1000, Math.min(3600000, Math.round(bt)));
    }
    const bs = rawLevelProgress[lvlId]?.bestScore;
    if (typeof bs === 'number' && Number.isFinite(bs)) {
      levelBestScores[key] = Math.max(0, Math.min(1000000, Math.round(bs)));
    }
    const cc = rawLevelProgress[lvlId]?.completedCount;
    if (typeof cc === 'number' && Number.isFinite(cc) && cc > 0) {
      levelCompletedCounts[key] = Math.max(0, Math.min(100000, Math.round(cc)));
    }
    if (rawLevelProgress[lvlId]?.perfectClear) {
      perfectLevelIds.push(lvlId);
    }
  }

  const stats = loadStats();
  const achievements = loadAchievements();
  const unlockedAchievementIds = achievements.filter((a) => a.unlocked).map((a) => a.id);

  const loginStreak = loadLoginStreak();
  const daily = loadDailyMissions();
  const dailyProgress: Record<string, number> = {};
  daily.missions.forEach((m) => {
    const k = getMissionTemplateKey(m);
    if (k) {
      dailyProgress[k] = Math.max(0, Math.min(m.target, Math.floor(m.progress)));
    }
  });

  const earnedBadgeKeysSet = new Set<string>();
  daily.earnedBadges.forEach((b) => {
    const tpl = DAILY_MISSION_POOL.find((t) => t.badgeName === b.name);
    if (tpl) earnedBadgeKeysSet.add(tpl.key);
  });

  return {
    coinBalance,
    unlockedSkinIds: unlockedSkinIds.length > 0 ? unlockedSkinIds : ['cobalt'],
    equippedSkinId,
    unlockedLevelIds: unlockedLevelIds.length > 0 ? unlockedLevelIds : [1],
    bestTimes,
    levelBestScores,
    levelCompletedCounts,
    perfectLevelIds,
    stats,
    unlockedAchievementIds,
    loginStreak,
    dailyDateKey: daily.dateKey,
    dailyProgress,
    earnedBadgeKeys: Array.from(earnedBadgeKeysSet),
  };
}

export function mergeAndApplyCloudProgress(cloud: CloudUserProgressPayload): {
  coinBalance: number;
  unlockedSkinIds: string[];
  equippedSkinId: string;
  unlockedLevelIds: number[];
  bestTimes: BestTimesMap;
  levelProgress: LevelProgressMap;
  stats: GameStats;
  achievements: Achievement[];
  dailyMissions: DailyMissionsState;
  loginStreak: LoginStreakState;
  streakAwardedNow: number;
} {
  const localStats = loadStats();
  const mergedStats: GameStats = {
    enemiesKilled: Math.max(localStats.enemiesKilled, cloud.stats?.enemiesKilled ?? 0),
    coinsCollected: Math.max(localStats.coinsCollected, cloud.stats?.coinsCollected ?? 0),
    powerUpsCollected: Math.max(localStats.powerUpsCollected, cloud.stats?.powerUpsCollected ?? 0),
    bossesDefeated: Math.max(localStats.bossesDefeated, cloud.stats?.bossesDefeated ?? 0),
    perfectLevels: Math.max(localStats.perfectLevels, cloud.stats?.perfectLevels ?? 0),
  };
  saveStats(mergedStats);

  // Merge unlocked skins & equipped skin
  const localSkins = loadUnlockedSkins();
  const mergedSkins = Array.from(
    new Set(
      ['cobalt', ...localSkins, ...(cloud.unlockedSkinIds ?? [])].filter((id) =>
        (ALLOWED_SKIN_IDS as readonly string[]).includes(id)
      )
    )
  );
  saveUnlockedSkins(mergedSkins);

  const localEquipped = loadEquippedSkinId();
  const mergedEquipped =
    localEquipped !== 'cobalt' && mergedSkins.includes(localEquipped)
      ? localEquipped
      : mergedSkins.includes(cloud.equippedSkinId)
        ? cloud.equippedSkinId
        : mergedSkins.includes(localEquipped)
          ? localEquipped
          : 'cobalt';
  saveEquippedSkinId(mergedEquipped);

  // Merge unlocked levels
  const localUnlockedLvls = loadUnlockedLevelIds([...ALLOWED_LEVEL_IDS]);
  const mergedUnlockedLvls = Array.from(
    new Set(
      [1, ...localUnlockedLvls, ...(cloud.unlockedLevelIds ?? [])].filter((id) =>
        (ALLOWED_LEVEL_IDS as readonly number[]).includes(id)
      )
    )
  ).sort((a, b) => a - b);
  try {
    localStorage.setItem(UNLOCKED_LEVELS_KEY, JSON.stringify(mergedUnlockedLvls));
  } catch {
    // Ignore storage errors
  }

  // Merge best times & level progress
  const localBestTimes = loadBestTimes();
  const localLevelProgress = loadLevelProgress();
  const mergedBestTimes: BestTimesMap = { ...localBestTimes };
  const mergedLevelProgress: LevelProgressMap = { ...localLevelProgress };

  for (const lvlId of ALLOWED_LEVEL_IDS) {
    const key = String(lvlId);
    const localTime = localLevelProgress[lvlId]?.bestTimeMs ?? localBestTimes[lvlId];
    const cloudTime = cloud.bestTimes?.[key];
    const minTime =
      typeof localTime === 'number' && typeof cloudTime === 'number'
        ? Math.min(localTime, cloudTime)
        : typeof cloudTime === 'number'
          ? cloudTime
          : localTime;

    if (typeof minTime === 'number') {
      mergedBestTimes[lvlId] = minTime;
    }

    const localScore = localLevelProgress[lvlId]?.bestScore;
    const cloudScore = cloud.levelBestScores?.[key];
    const maxScore =
      typeof localScore === 'number' && typeof cloudScore === 'number'
        ? Math.max(localScore, cloudScore)
        : typeof cloudScore === 'number'
          ? cloudScore
          : localScore;

    const maxCount = Math.max(
      localLevelProgress[lvlId]?.completedCount ?? 0,
      cloud.levelCompletedCounts?.[key] ?? 0
    );
    const isPerfect =
      Boolean(localLevelProgress[lvlId]?.perfectClear) ||
      Boolean(cloud.perfectLevelIds?.includes(lvlId));

    if (minTime !== undefined || maxScore !== undefined || maxCount > 0 || isPerfect) {
      mergedLevelProgress[lvlId] = {
        bestTimeMs: minTime,
        bestScore: maxScore,
        perfectClear: isPerfect,
        completedCount: Math.max(maxCount, minTime !== undefined ? 1 : 0),
      };
    }
  }

  try {
    localStorage.setItem(BEST_TIMES_KEY, JSON.stringify(mergedBestTimes));
    localStorage.setItem(LEVEL_PROGRESS_KEY, JSON.stringify(mergedLevelProgress));
  } catch {
    // Ignore storage errors
  }

  // Merge achievements
  const localAchievements = loadAchievements();
  const cloudAchSet = new Set(cloud.unlockedAchievementIds ?? []);
  const seededAchievements: Achievement[] = localAchievements.map((a) => {
    const unlocked = a.unlocked || cloudAchSet.has(a.id);
    return {
      ...a,
      unlocked,
      progress: unlocked ? a.target : a.progress,
    };
  });
  const { updated: mergedAchievements } = evaluateAchievements(seededAchievements, mergedStats);

  // Merge daily missions & earned badges
  const today = getTodayDateKey();
  const localDaily = loadDailyMissions();
  const cloudProgressMap = cloud.dailyDateKey === today ? cloud.dailyProgress ?? {} : {};

  const now = Date.now();
  const mergedMissions = localDaily.missions.map((m) => {
    const k = getMissionTemplateKey(m);
    const cloudProg = k && typeof cloudProgressMap[k] === 'number' ? cloudProgressMap[k] : 0;
    const progress = Math.min(m.target, Math.max(m.progress, cloudProg));
    const completed = m.completed || progress >= m.target;
    return {
      ...m,
      progress: completed ? m.target : progress,
      completed,
      completedAt: m.completedAt ?? (completed ? now : undefined),
    };
  });

  const badgeByName = new Map<string, DailyBadgeReward>();
  localDaily.earnedBadges.forEach((b) => badgeByName.set(b.name, b));
  (cloud.earnedBadgeKeys ?? []).forEach((k) => {
    const tpl = DAILY_MISSION_POOL.find((t) => t.key === k);
    if (tpl && !badgeByName.has(tpl.badgeName)) {
      badgeByName.set(tpl.badgeName, {
        id: `${today}_${tpl.key}`,
        name: tpl.badgeName,
        icon: tpl.badgeIcon,
        color: tpl.badgeColor,
        earnedAt: now,
        missionTitle: tpl.title,
      });
    }
  });
  mergedMissions.forEach((m) => {
    if (m.completed && !badgeByName.has(m.badgeName)) {
      badgeByName.set(m.badgeName, {
        id: m.id,
        name: m.badgeName,
        icon: m.badgeIcon,
        color: m.badgeColor,
        earnedAt: now,
        missionTitle: m.title,
      });
    }
  });

  const mergedDaily: DailyMissionsState = {
    dateKey: today,
    missions: mergedMissions,
    earnedBadges: Array.from(badgeByName.values()),
  };
  saveDailyMissions(mergedDaily);

  // Merge coin balance before checking login streak
  const localCoins = loadCoinBalance();
  const mergedBaseCoins = saveCoinBalance(Math.max(localCoins, cloud.coinBalance ?? 0));

  // Merge login streak keeping the higher/more-recent consecutive record
  const localStreak = loadLoginStreak();
  const cloudStreak = cloud.loginStreak ?? DEFAULT_LOGIN_STREAK;
  const pickCloud =
    (cloudStreak.lastActiveDateKey || '') > (localStreak.lastActiveDateKey || '') ||
    (cloudStreak.lastActiveDateKey === localStreak.lastActiveDateKey &&
      cloudStreak.currentStreak > localStreak.currentStreak);

  const chosenBaseStreak: LoginStreakState = {
    currentStreak: pickCloud ? cloudStreak.currentStreak : localStreak.currentStreak,
    longestStreak: Math.max(localStreak.longestStreak, cloudStreak.longestStreak ?? 0),
    lastActiveDateKey: pickCloud ? cloudStreak.lastActiveDateKey : localStreak.lastActiveDateKey,
    todayBonusCoins: pickCloud ? cloudStreak.todayBonusCoins : localStreak.todayBonusCoins,
    totalBonusCoins: Math.max(localStreak.totalBonusCoins, cloudStreak.totalBonusCoins ?? 0),
  };
  saveLoginStreak(chosenBaseStreak);

  const streakCheck = syncLoginStreakOnVisit();
  const finalCoinBalance = streakCheck.awardedNow > 0 ? streakCheck.newCoinBalance : mergedBaseCoins;

  return {
    coinBalance: finalCoinBalance,
    unlockedSkinIds: mergedSkins,
    equippedSkinId: mergedEquipped,
    unlockedLevelIds: mergedUnlockedLvls,
    bestTimes: mergedBestTimes,
    levelProgress: mergedLevelProgress,
    stats: mergedStats,
    achievements: mergedAchievements,
    dailyMissions: mergedDaily,
    loginStreak: streakCheck.state,
    streakAwardedNow: streakCheck.awardedNow,
  };
}


