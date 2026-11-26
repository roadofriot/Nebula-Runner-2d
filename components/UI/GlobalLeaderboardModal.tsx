import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { LeaderboardRecord, LevelData } from '../../types';
import { signInWithGoogle, signOutUser } from '../../firebase';
import { formatTimeMs } from '../../utils/gameProgress';
import { subscribeLevelLeaderboard } from '../../utils/leaderboardService';

interface GlobalLeaderboardModalProps {
  levels: LevelData[];
  initialLevelId?: number;
  user: User | null;
  onClose: () => void;
}

export const GlobalLeaderboardModal: React.FC<GlobalLeaderboardModalProps> = ({
  levels,
  initialLevelId,
  user,
  onClose,
}) => {
  const [selectedLevelId, setSelectedLevelId] = useState<number>(
    initialLevelId ?? levels[0]?.id ?? 1
  );
  const [entries, setEntries] = useState<LeaderboardRecord[]>([]);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [userEntry, setUserEntry] = useState<LeaderboardRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);
    const unsubscribe = subscribeLevelLeaderboard(
      selectedLevelId,
      user?.uid ?? null,
      ({ entries: nextEntries, userRank: nextRank, userEntry: nextUserEntry }) => {
        setEntries(nextEntries);
        setUserRank(nextRank);
        setUserEntry(nextUserEntry);
        setLoading(false);
      },
      (err) => {
        setErrorMsg(
          err.message.includes('offline')
            ? 'Offline: connect to view live global rankings.'
            : 'Unable to load global rankings right now.'
        );
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [selectedLevelId, user?.uid]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch {
      setErrorMsg('Google sign-in was cancelled or blocked by popup settings.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[86vh] overflow-y-auto rounded-3xl bg-slate-900 border-2 border-cyan-500/40 p-5 sm:p-7 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-cyan-300">GLOBAL LEADERBOARD</h2>
            <p className="text-xs text-slate-400 font-sans mt-1">
              Live fastest-completion rankings synced across players
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white"
          >
            CLOSE
          </button>
        </div>

        {/* Pilot Auth Card */}
        <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {user ? (
            <>
              <div className="min-w-0">
                <div className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">
                  Ranked Pilot Online
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate">
                  {user.displayName || 'Nebula Pilot'}
                </div>
                <div className="text-[11px] text-slate-400 font-sans">
                  {userRank !== null && userEntry
                    ? `Current Sector Rank: #${userRank} of ${entries.length} (${formatTimeMs(userEntry.bestTimeMs)})`
                    : 'Clear this sector while signed in to post your global rank.'}
                </div>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignOut}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-200 disabled:opacity-50"
              >
                SIGN OUT
              </button>
            </>
          ) : (
            <>
              <div className="min-w-0">
                <div className="text-[10px] text-amber-300 font-bold uppercase">
                  Sign In To Compete Globally
                </div>
                <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                  Sign in with Google to publish your fastest level times and claim a global rank.
                </p>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignIn}
                className="shrink-0 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-[10px] font-bold text-white border-b-4 border-blue-800 active:border-b-0 active:translate-y-1 transition-all disabled:opacity-50"
              >
                {authBusy ? 'CONNECTING...' : 'SIGN IN WITH GOOGLE'}
              </button>
            </>
          )}
        </div>

        {/* Sector Selector Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {levels.map((lvl) => {
            const active = lvl.id === selectedLevelId;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setSelectedLevelId(lvl.id)}
                className={`px-3 py-2.5 rounded-xl text-left border transition-colors ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-slate-800/70 hover:bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-bold truncate">
                  {lvl.id}. {lvl.name}
                </div>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-950/60 border border-rose-500/50 px-4 py-3 text-xs text-rose-200 font-sans">
            {errorMsg}
          </div>
        )}

        {/* Leaderboard Table */}
        {loading ? (
          <div className="py-10 text-center text-xs text-slate-400 font-sans">
            Syncing live sector leaderboard...
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-2xl bg-slate-800/40 border border-slate-700/70 p-8 text-center space-y-2">
            <div className="text-xs font-bold text-slate-300">NO RECORDS YET FOR THIS SECTOR</div>
            <p className="text-xs text-slate-400 font-sans">
              Be the first pilot to complete Sector {selectedLevelId} and claim Rank #1!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {entries.slice(0, 25).map((entry) => {
              const isMe = user?.uid === entry.uid;
              const rankColor =
                entry.rank === 1
                  ? 'text-yellow-300 border-yellow-400/70 bg-yellow-500/10'
                  : entry.rank === 2
                    ? 'text-slate-200 border-slate-400/60 bg-slate-400/10'
                    : entry.rank === 3
                      ? 'text-amber-400 border-amber-500/60 bg-amber-500/10'
                      : 'text-slate-400 border-slate-700 bg-slate-800/60';

              return (
                <div
                  key={entry.id}
                  className={`rounded-2xl px-4 py-3 border flex items-center justify-between gap-3 ${
                    isMe
                      ? 'bg-cyan-950/45 border-cyan-400/80 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
                      : 'bg-slate-800/60 border-slate-700/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-8 rounded-xl border flex items-center justify-center text-xs font-black shrink-0 ${rankColor}`}
                    >
                      #{entry.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white truncate">
                          {entry.displayName}
                        </span>
                        {isMe && (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/25 border border-cyan-400/50 text-[8px] font-bold text-cyan-300">
                            YOU
                          </span>
                        )}
                        {entry.isPerfectRun && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[8px] font-bold text-emerald-300">
                            PERFECT
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-sans">
                        Score: {entry.score.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-emerald-300 tabular-nums">
                      {formatTimeMs(entry.bestTimeMs)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
