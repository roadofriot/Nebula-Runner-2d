import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { LeaderboardRecord } from '../types';

const LEADERBOARD_COLLECTION = 'leaderboardEntries';

function sanitizeDisplayName(rawName?: string | null): string {
  const cleaned = (rawName ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Nebula Pilot';
  return cleaned.slice(0, 40);
}

export function subscribeLevelLeaderboard(
  levelId: number,
  currentUid: string | null,
  onData: (result: {
    entries: LeaderboardRecord[];
    userRank: number | null;
    userEntry: LeaderboardRecord | null;
  }) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, LEADERBOARD_COLLECTION), where('levelId', '==', levelId));

  return onSnapshot(
    q,
    (snapshot) => {
      const records: LeaderboardRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          uid: String(d.uid ?? ''),
          displayName: String(d.displayName ?? 'Nebula Pilot'),
          levelId: Number(d.levelId ?? levelId),
          bestTimeMs: Number(d.bestTimeMs ?? 0),
          score: Number(d.score ?? 0),
          isPerfectRun: Boolean(d.isPerfectRun),
        };
      });

      records.sort((a, b) => {
        if (a.bestTimeMs !== b.bestTimeMs) return a.bestTimeMs - b.bestTimeMs;
        return b.score - a.score;
      });

      let userRank: number | null = null;
      let userEntry: LeaderboardRecord | null = null;

      const ranked = records.map((entry, idx) => {
        const rank = idx + 1;
        const withRank = { ...entry, rank };
        if (currentUid && entry.uid === currentUid) {
          userRank = rank;
          userEntry = withRank;
        }
        return withRank;
      });

      onData({
        entries: ranked,
        userRank,
        userEntry,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, LEADERBOARD_COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function submitLeaderboardRecord(params: {
  levelId: number;
  timeMs: number;
  score: number;
  isPerfectRun: boolean;
}): Promise<{ submitted: boolean; improved: boolean }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return { submitted: false, improved: false };
  }

  const levelId = Math.max(1, Math.min(3, Math.trunc(params.levelId)));
  const bestTimeMs = Math.max(1000, Math.min(3600000, Math.round(params.timeMs)));
  const score = Math.max(0, Math.min(1000000, Math.round(params.score)));
  const displayName = sanitizeDisplayName(user.displayName);
  const entryId = `${levelId}_${user.uid}`;
  const docPath = `${LEADERBOARD_COLLECTION}/${entryId}`;
  const docRef = doc(db, LEADERBOARD_COLLECTION, entryId);

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(docRef, {
        uid: user.uid,
        displayName,
        levelId,
        bestTimeMs,
        score,
        isPerfectRun: Boolean(params.isPerfectRun),
        updatedAt: serverTimestamp(),
      });
      return { submitted: true, improved: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }

  const prev = existingSnap.data();
  const prevBest = Number(prev.bestTimeMs ?? Number.MAX_SAFE_INTEGER);
  const prevScore = Number(prev.score ?? 0);
  const isFaster = bestTimeMs < prevBest || (bestTimeMs === prevBest && score > prevScore);

  if (!isFaster) {
    return { submitted: false, improved: false };
  }

  try {
    await updateDoc(docRef, {
      displayName,
      bestTimeMs,
      score,
      isPerfectRun: Boolean(params.isPerfectRun),
      updatedAt: serverTimestamp(),
    });
    return { submitted: true, improved: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}
