import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ALLOWED_ACHIEVEMENT_IDS,
  ALLOWED_DAILY_MISSION_KEYS,
  ALLOWED_LEVEL_IDS,
  ALLOWED_SKIN_IDS,
  CloudUserProgressPayload,
} from './gameProgress';

const USER_PROGRESS_COLLECTION = 'userProgress';

function sanitizeDisplayName(rawName?: string | null): string {
  const cleaned = (rawName ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Nebula Pilot';
  return cleaned.slice(0, 40);
}

function clampInt(value: unknown, min: number, max: number, fallback = min): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function sanitizeLevelIntMap(
  input: Record<string, number> | undefined,
  min: number,
  max: number
): Record<string, number> {
  const out: Record<string, number> = {};
  if (!input) return out;
  for (const lvlId of ALLOWED_LEVEL_IDS) {
    const key = String(lvlId);
    if (key in input && typeof input[key] === 'number' && Number.isFinite(input[key])) {
      out[key] = clampInt(input[key], min, max);
    }
  }
  return out;
}

const DAILY_MISSION_MAX: Record<string, number> = {
  coins_50: 50,
  coins_16: 16,
  lvl1_under_60: 1,
  lvl2_under_75: 1,
  defeat_8_enemies: 8,
  collect_4_powerups: 4,
  perfect_sector: 1,
  slay_boss: 1,
};

function sanitizeDailyProgress(input: Record<string, number> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!input) return out;
  for (const key of ALLOWED_DAILY_MISSION_KEYS) {
    if (key in input && typeof input[key] === 'number' && Number.isFinite(input[key])) {
      out[key] = clampInt(input[key], 0, DAILY_MISSION_MAX[key] ?? 100);
    }
  }
  return out;
}

function sanitizePayload(
  uid: string,
  displayName: string | null,
  raw: CloudUserProgressPayload
): Record<string, unknown> {
  const unlockedSkinIds = Array.from(
    new Set(
      ['cobalt', ...(raw.unlockedSkinIds ?? [])].filter((id) =>
        (ALLOWED_SKIN_IDS as readonly string[]).includes(id)
      )
    )
  ).slice(0, 6);

  const equippedSkinId = unlockedSkinIds.includes(raw.equippedSkinId)
    ? raw.equippedSkinId
    : 'cobalt';

  const unlockedLevelIds = Array.from(
    new Set(
      [1, ...(raw.unlockedLevelIds ?? [])].filter((id) =>
        (ALLOWED_LEVEL_IDS as readonly number[]).includes(id)
      )
    )
  )
    .sort((a, b) => a - b)
    .slice(0, 3);

  const perfectLevelIds = Array.from(
    new Set(
      (raw.perfectLevelIds ?? []).filter((id) =>
        (ALLOWED_LEVEL_IDS as readonly number[]).includes(id)
      )
    )
  )
    .sort((a, b) => a - b)
    .slice(0, 3);

  const unlockedAchievementIds = Array.from(
    new Set(
      (raw.unlockedAchievementIds ?? []).filter((id) => ALLOWED_ACHIEVEMENT_IDS.includes(id))
    )
  ).slice(0, 8);

  const earnedBadgeKeys = Array.from(
    new Set(
      (raw.earnedBadgeKeys ?? []).filter((k) => ALLOWED_DAILY_MISSION_KEYS.includes(k))
    )
  ).slice(0, 8);

  const rawDateKey = /^\d{4}-\d{2}-\d{2}$/.test(raw.dailyDateKey)
    ? raw.dailyDateKey
    : new Date().toISOString().slice(0, 10);

  const rawStreakDate =
    raw.loginStreak?.lastActiveDateKey && /^\d{4}-\d{2}-\d{2}$/.test(raw.loginStreak.lastActiveDateKey)
      ? raw.loginStreak.lastActiveDateKey
      : '';

  return {
    uid,
    displayName: sanitizeDisplayName(displayName),
    coinBalance: clampInt(raw.coinBalance, 0, 10000000, 0),
    unlockedSkinIds,
    equippedSkinId,
    unlockedLevelIds,
    bestTimes: sanitizeLevelIntMap(raw.bestTimes, 1000, 3600000),
    levelBestScores: sanitizeLevelIntMap(raw.levelBestScores, 0, 1000000),
    levelCompletedCounts: sanitizeLevelIntMap(raw.levelCompletedCounts, 0, 100000),
    perfectLevelIds,
    stats: {
      enemiesKilled: clampInt(raw.stats?.enemiesKilled, 0, 10000000, 0),
      coinsCollected: clampInt(raw.stats?.coinsCollected, 0, 10000000, 0),
      powerUpsCollected: clampInt(raw.stats?.powerUpsCollected, 0, 10000000, 0),
      bossesDefeated: clampInt(raw.stats?.bossesDefeated, 0, 1000000, 0),
      perfectLevels: clampInt(raw.stats?.perfectLevels, 0, 1000000, 0),
    },
    unlockedAchievementIds,
    loginStreak: {
      currentStreak: clampInt(raw.loginStreak?.currentStreak, 0, 36500, 0),
      longestStreak: clampInt(raw.loginStreak?.longestStreak, 0, 36500, 0),
      lastActiveDateKey: rawStreakDate,
      todayBonusCoins: clampInt(raw.loginStreak?.todayBonusCoins, 0, 1000, 0),
      totalBonusCoins: clampInt(raw.loginStreak?.totalBonusCoins, 0, 10000000, 0),
    },
    dailyDateKey: rawDateKey,
    dailyProgress: sanitizeDailyProgress(raw.dailyProgress),
    earnedBadgeKeys,
  };
}

export async function loadCloudUserProgress(
  uid: string
): Promise<CloudUserProgressPayload | null> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) {
    return null;
  }

  const docPath = `${USER_PROGRESS_COLLECTION}/${uid}`;
  const docRef = doc(db, USER_PROGRESS_COLLECTION, uid);

  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!snap.exists()) {
    return null;
  }

  const d = snap.data();
  return {
    coinBalance: Number(d.coinBalance ?? 0),
    unlockedSkinIds: Array.isArray(d.unlockedSkinIds) ? d.unlockedSkinIds.map(String) : ['cobalt'],
    equippedSkinId: String(d.equippedSkinId ?? 'cobalt'),
    unlockedLevelIds: Array.isArray(d.unlockedLevelIds) ? d.unlockedLevelIds.map(Number) : [1],
    bestTimes: (d.bestTimes as Record<string, number>) ?? {},
    levelBestScores: (d.levelBestScores as Record<string, number>) ?? {},
    levelCompletedCounts: (d.levelCompletedCounts as Record<string, number>) ?? {},
    perfectLevelIds: Array.isArray(d.perfectLevelIds) ? d.perfectLevelIds.map(Number) : [],
    stats: {
      enemiesKilled: Number(d.stats?.enemiesKilled ?? 0),
      coinsCollected: Number(d.stats?.coinsCollected ?? 0),
      powerUpsCollected: Number(d.stats?.powerUpsCollected ?? 0),
      bossesDefeated: Number(d.stats?.bossesDefeated ?? 0),
      perfectLevels: Number(d.stats?.perfectLevels ?? 0),
    },
    unlockedAchievementIds: Array.isArray(d.unlockedAchievementIds)
      ? d.unlockedAchievementIds.map(String)
      : [],
    loginStreak: {
      currentStreak: Number(d.loginStreak?.currentStreak ?? 0),
      longestStreak: Number(d.loginStreak?.longestStreak ?? 0),
      lastActiveDateKey: String(d.loginStreak?.lastActiveDateKey ?? ''),
      todayBonusCoins: Number(d.loginStreak?.todayBonusCoins ?? 0),
      totalBonusCoins: Number(d.loginStreak?.totalBonusCoins ?? 0),
    },
    dailyDateKey: String(d.dailyDateKey ?? ''),
    dailyProgress: (d.dailyProgress as Record<string, number>) ?? {},
    earnedBadgeKeys: Array.isArray(d.earnedBadgeKeys) ? d.earnedBadgeKeys.map(String) : [],
  };
}

export async function saveCloudUserProgress(
  snapshot: CloudUserProgressPayload
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return false;
  }

  const docPath = `${USER_PROGRESS_COLLECTION}/${user.uid}`;
  const docRef = doc(db, USER_PROGRESS_COLLECTION, user.uid);
  const sanitized = sanitizePayload(user.uid, user.displayName, snapshot);

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(docRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }

  const { uid: _omitUid, ...updatableFields } = sanitized;
  void _omitUid;

  try {
    await updateDoc(docRef, {
      ...updatableFields,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}
