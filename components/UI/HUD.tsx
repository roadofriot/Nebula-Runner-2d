import React from 'react';
import { ActivePowerUps, HUDToast } from '../../types';
import { POWERUP_INVINCIBILITY_DURATION, POWERUP_SPEED_DURATION } from '../../constants';
import { formatTimeMs } from '../../utils/gameProgress';

interface HUDProps {
  levelName: string;
  score: number;
  lives: number;
  elapsedMs: number;
  bestTimeMs?: number;
  activePowerUps?: ActivePowerUps;
  toast?: HUDToast | null;
  isPaused: boolean;
  voiceEnabled: boolean;
  thrusterTrailEnabled: boolean;
  showTouchControls: boolean;
  showCommander: boolean;
  dailyCompletedCount?: number;
  onTogglePause: () => void;
  onToggleVoice: () => void;
  onToggleThrusterTrail: () => void;
  onToggleTouchControls: () => void;
  onToggleCommander: () => void;
  onOpenMissions?: () => void;
  onOpenLeaderboard?: () => void;
}

const HUD: React.FC<HUDProps> = ({
  levelName,
  score,
  lives,
  elapsedMs,
  bestTimeMs,
  activePowerUps,
  toast,
  isPaused,
  voiceEnabled,
  thrusterTrailEnabled,
  showTouchControls,
  showCommander,
  dailyCompletedCount = 0,
  onTogglePause,
  onToggleVoice,
  onToggleThrusterTrail,
  onToggleTouchControls,
  onToggleCommander,
  onOpenMissions,
  onOpenLeaderboard,
}) => {
  const speedMs = activePowerUps?.speedRemainingMs ?? 0;
  const invMs = activePowerUps?.invincibilityRemainingMs ?? 0;
  const isDailyToast = toast?.kind === 'daily';
  const isStreakToast = toast?.kind === 'streak';

  return (
    <div className="relative w-full max-w-[800px] flex flex-col gap-2 z-20">
      {/* Achievement / Daily Mission / Login Streak Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 max-w-xs bg-slate-900/95 border-2 rounded-2xl px-4 py-3 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 ${
            isDailyToast
              ? 'border-cyan-400 shadow-[0_0_25px_rgba(34,211,238,0.35)]'
              : isStreakToast
                ? 'border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.35)]'
                : 'border-yellow-400 shadow-[0_0_25px_rgba(250,204,21,0.35)]'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center text-base shrink-0 ${
              isDailyToast
                ? 'bg-cyan-400/20 border-cyan-400/60 text-cyan-300'
                : isStreakToast
                  ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                  : 'bg-yellow-400/20 border-yellow-400/60 text-yellow-300'
            }`}
          >
            {isDailyToast ? '◈' : isStreakToast ? '✦' : '★'}
          </div>
          <div className="min-w-0">
            <div
              className={`text-[9px] font-bold tracking-wider uppercase ${
                isDailyToast
                  ? 'text-cyan-300'
                  : isStreakToast
                    ? 'text-amber-300'
                    : 'text-yellow-400'
              }`}
            >
              {isDailyToast
                ? 'Daily Mission Complete'
                : isStreakToast
                  ? 'Login Streak Bonus'
                  : 'Achievement Unlocked'}
            </div>
            <div className="text-xs font-bold text-white truncate">{toast.title}</div>
            <div className="text-[10px] text-slate-300 font-sans truncate">
              {toast.badgeLabel ? `Badge Earned: ${toast.badgeLabel}` : toast.description}
            </div>
          </div>
        </div>
      )}

      {/* Main Standard HUD Container */}
      <div className="bg-slate-900/90 border border-slate-700/90 rounded-2xl px-3 py-2.5 sm:px-5 sm:py-3 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-slate-400 text-[9px] uppercase tracking-wider">Sector</div>
          <div className="text-sm sm:text-lg font-black text-white truncate">{levelName}</div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Timer + Best Time */}
          <div className="bg-slate-800/90 px-3 py-1.5 rounded-xl border border-slate-700 text-center">
            <div className="text-[9px] text-emerald-400 font-bold uppercase">Time</div>
            <div className="text-xs sm:text-sm font-black text-white tabular-nums">
              {formatTimeMs(elapsedMs)}
            </div>
            {bestTimeMs !== undefined && (
              <div className="text-[8px] text-slate-400 font-sans">
                Best {formatTimeMs(bestTimeMs)}
              </div>
            )}
          </div>

          {/* Score */}
          <div className="bg-slate-800/90 px-3 py-1.5 rounded-xl border border-slate-700 text-center">
            <div className="text-[9px] text-blue-400 font-bold uppercase">Score</div>
            <div className="text-xs sm:text-sm font-black text-white tabular-nums">
              {score.toString().padStart(6, '0')}
            </div>
          </div>

          {/* Lives */}
          <div className="bg-slate-800/90 px-3 py-1.5 rounded-xl border border-slate-700 text-center">
            <div className="text-[9px] text-red-400 font-bold uppercase mb-1">Lives</div>
            <div className="flex space-x-1.5 justify-center">
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${
                    i < lives ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Standard Control Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePause}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[9px] font-bold text-slate-200"
          >
            {isPaused ? 'RESUME' : 'PAUSE'}
          </button>
          <button
            type="button"
            onClick={onToggleVoice}
            className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-bold ${
              voiceEnabled
                ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-800 border-slate-600 text-slate-400'
            }`}
          >
            {voiceEnabled ? 'VOICE ON' : 'VOICE OFF'}
          </button>
          <button
            type="button"
            onClick={onToggleThrusterTrail}
            aria-label="Toggle Thruster Particle Trail"
            title="Thruster Particle Trail (disable to improve performance on low-end mobile devices)"
            className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-bold transition-colors ${
              thrusterTrailEnabled
                ? 'bg-sky-950/70 border-sky-400/60 text-sky-300'
                : 'bg-slate-800 border-slate-600 text-slate-400'
            }`}
          >
            {thrusterTrailEnabled ? 'TRAIL ON' : 'TRAIL OFF'}
          </button>
          <button
            type="button"
            onClick={onToggleCommander}
            className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-bold ${
              showCommander
                ? 'bg-cyan-950/70 border-cyan-500/50 text-cyan-300'
                : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
          >
            CMD
          </button>
          <button
            type="button"
            onClick={onToggleTouchControls}
            className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-bold ${
              showTouchControls
                ? 'bg-blue-950/70 border-blue-500/50 text-blue-300'
                : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
          >
            PAD
          </button>
          {onOpenMissions && (
            <button
              type="button"
              onClick={onOpenMissions}
              className="px-2.5 py-1.5 rounded-lg bg-amber-950/60 hover:bg-amber-900/70 border border-amber-500/50 text-[9px] font-bold text-amber-300"
            >
              DAILY {dailyCompletedCount}/3
            </button>
          )}
          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-950/70 hover:bg-indigo-900/80 border border-indigo-400/50 text-[9px] font-bold text-indigo-200"
            >
              RANKS
            </button>
          )}
        </div>
      </div>

      {/* Active Power-Up Timers */}
      {(speedMs > 0 || invMs > 0) && (
        <div className="flex flex-wrap gap-2">
          {speedMs > 0 && (
            <div className="bg-slate-900/90 border border-cyan-500/60 px-3 py-1.5 rounded-xl min-w-[165px] shadow-[0_0_15px_rgba(6,182,212,0.25)]">
              <div className="flex justify-between items-center text-[9px] text-cyan-300 font-bold mb-1">
                <span>SPEED BOOST</span>
                <span>{(speedMs / 1000).toFixed(1)}s</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all duration-100"
                  style={{ width: `${Math.min(100, (speedMs / POWERUP_SPEED_DURATION) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {invMs > 0 && (
            <div className="bg-slate-900/90 border border-purple-500/60 px-3 py-1.5 rounded-xl min-w-[165px] shadow-[0_0_15px_rgba(192,132,252,0.25)]">
              <div className="flex justify-between items-center text-[9px] text-purple-300 font-bold mb-1">
                <span>INVINCIBLE</span>
                <span>{(invMs / 1000).toFixed(1)}s</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-400 to-yellow-300 transition-all duration-100"
                  style={{
                    width: `${Math.min(100, (invMs / POWERUP_INVINCIBILITY_DURATION) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default HUD;
