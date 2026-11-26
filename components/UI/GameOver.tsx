import React from 'react';

interface GameOverProps {
  score: number;
  levelName?: string;
  onRetry: () => void;
  onOpenWorldMap?: () => void;
  onMainMenu?: () => void;
}

const GameOver: React.FC<GameOverProps> = ({
  score,
  levelName,
  onRetry,
  onOpenWorldMap,
  onMainMenu,
}) => {
  return (
    <div className="w-full max-w-md mx-4 bg-slate-900/95 backdrop-blur-xl p-8 sm:p-10 rounded-3xl border-4 border-red-900/60 text-center shadow-[0_0_50px_rgba(239,68,68,0.2)]">
      <h2 className="text-3xl sm:text-5xl font-black text-red-500 mb-2 italic">MISSION FAILED</h2>
      <p className="text-slate-400 mb-6 sm:mb-8 text-xs uppercase tracking-[0.28em]">
        {levelName ? `Signal Lost · ${levelName}` : 'Signal Lost'}
      </p>

      <div className="bg-slate-800 p-5 sm:p-6 rounded-2xl mb-6 sm:mb-8 border border-slate-700">
        <div className="text-slate-400 text-xs uppercase mb-1">Final Data Collected</div>
        <div className="text-3xl sm:text-4xl font-bold text-white tabular-nums">{score}</div>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={onRetry}
          className="w-full py-4 sm:py-5 bg-red-600 hover:bg-red-500 rounded-xl text-lg sm:text-xl font-bold border-b-8 border-red-800 active:border-b-0 active:translate-y-2 transition-all shadow-xl whitespace-nowrap"
        >
          RETRY SECTOR
        </button>

        {(onOpenWorldMap || onMainMenu) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {onOpenWorldMap && (
              <button
                type="button"
                onClick={onOpenWorldMap}
                className="py-3 px-4 bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 rounded-xl text-xs font-bold text-cyan-300 transition-colors whitespace-nowrap"
              >
                WORLD MAP
              </button>
            )}
            {onMainMenu && (
              <button
                type="button"
                onClick={onMainMenu}
                className="py-3 px-4 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl text-xs font-bold text-slate-200 transition-colors whitespace-nowrap"
              >
                MAIN MENU
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GameOver;
