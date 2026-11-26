import React from 'react';
import { formatTimeMs } from '../../utils/gameProgress';

interface LevelCompleteProps {
  score: number;
  completionTimeMs: number;
  bestTimeMs?: number;
  isNewBestTime: boolean;
  isPerfectRun: boolean;
  newlyUnlockedLevelName?: string | null;
  canWatchReplay?: boolean;
  onWatchReplay?: () => void;
  onNextLevel: () => void;
  isFinalLevel: boolean;
  onRestart: () => void;
  onOpenWorldMap?: () => void;
  onOpenLeaderboard?: () => void;
}

const LevelComplete: React.FC<LevelCompleteProps> = ({
  score,
  completionTimeMs,
  bestTimeMs,
  isNewBestTime,
  isPerfectRun,
  newlyUnlockedLevelName,
  canWatchReplay = false,
  onWatchReplay,
  onNextLevel,
  isFinalLevel,
  onRestart,
  onOpenWorldMap,
  onOpenLeaderboard,
}) => {
  return (
    <div className="w-full max-w-lg mx-4 bg-slate-900/95 backdrop-blur-xl p-8 sm:p-10 rounded-3xl border-4 border-emerald-900/60 text-center shadow-[0_0_50px_rgba(16,185,129,0.2)]">
      <div className="flex flex-wrap justify-center gap-2 mb-4">
        {isNewBestTime && (
          <span className="px-3 py-1 rounded-lg bg-yellow-400/20 border border-yellow-400 text-yellow-300 text-[10px] font-bold">
            ★ NEW BEST TIME!
          </span>
        )}
        {isPerfectRun && (
          <span className="px-3 py-1 rounded-lg bg-cyan-400/20 border border-cyan-400 text-cyan-300 text-[10px] font-bold">
            PERFECT LEVEL RUN
          </span>
        )}
      </div>

      <h2 className="text-4xl sm:text-5xl font-black text-emerald-400 mb-2 italic">LEVEL CLEARED</h2>
      <p className="text-slate-400 mb-4 text-xs uppercase tracking-[0.35em]">Sector Secured</p>

      {newlyUnlockedLevelName && (
        <div className="mb-6 px-4 py-2.5 rounded-xl bg-cyan-950/70 border border-cyan-400/50 text-xs font-sans font-semibold text-cyan-200">
          New Sector Unlocked on World Map: <strong className="text-white">{newlyUnlockedLevelName}</strong>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div className="bg-slate-800/60 p-4 rounded-2xl border border-emerald-800/30">
          <div className="text-slate-400 text-[10px] mb-1">SCORE</div>
          <div className="text-xl font-bold text-white tabular-nums">{score}</div>
        </div>
        <div className="bg-slate-800/60 p-4 rounded-2xl border border-emerald-800/30">
          <div className="text-slate-400 text-[10px] mb-1">TIME</div>
          <div className="text-xl font-bold text-emerald-300 tabular-nums">
            {formatTimeMs(completionTimeMs)}
          </div>
        </div>
        <div className="bg-slate-800/60 p-4 rounded-2xl border border-emerald-800/30">
          <div className="text-slate-400 text-[10px] mb-1">BEST TIME</div>
          <div className="text-xl font-bold text-yellow-300 tabular-nums">
            {bestTimeMs !== undefined ? formatTimeMs(bestTimeMs) : formatTimeMs(completionTimeMs)}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {isFinalLevel ? (
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-4 sm:py-5 bg-blue-600 hover:bg-blue-500 rounded-xl text-lg sm:text-xl font-bold border-b-8 border-blue-800 active:border-b-0 active:translate-y-2 transition-all shadow-xl whitespace-nowrap"
          >
            FINISH CAMPAIGN
          </button>
        ) : (
          <button
            type="button"
            onClick={onNextLevel}
            className="w-full py-4 sm:py-5 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-lg sm:text-xl font-bold border-b-8 border-emerald-800 active:border-b-0 active:translate-y-2 transition-all shadow-xl whitespace-nowrap"
          >
            NEXT LEVEL
          </button>
        )}

        {canWatchReplay && onWatchReplay && (
          <button
            type="button"
            onClick={onWatchReplay}
            className="w-full py-3.5 bg-amber-950/75 hover:bg-amber-900/80 rounded-xl text-xs font-bold border border-amber-400/60 text-amber-200 transition-colors whitespace-nowrap"
          >
            ▶ WATCH RUN REPLAY
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {onOpenWorldMap && (
            <button
              type="button"
              onClick={onOpenWorldMap}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold border border-cyan-500/50 text-cyan-200 transition-colors whitespace-nowrap"
            >
              WORLD MAP
            </button>
          )}

          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="w-full py-3 bg-indigo-950/75 hover:bg-indigo-900/80 rounded-xl text-xs font-bold border border-indigo-400/50 text-indigo-200 transition-colors whitespace-nowrap"
            >
              GLOBAL LEADERBOARD
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default LevelComplete;
