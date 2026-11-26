import React from 'react';
import { User } from 'firebase/auth';
import { Achievement, BestTimesMap, LevelData, LoginStreakState } from '../../types';
import { PWAInstallButton } from '../PWA/PWAInstallButton';
import { LoginStreakCard } from './LoginStreakCard';

interface MenuProps {
  onStart: () => void;
  onOpenWorldMap?: () => void;
  onOpenCustomization?: () => void;
  levels?: LevelData[];
  unlockedLevelIds?: number[];
  coinBalance?: number;
  equippedSkinName?: string;
  achievements?: Achievement[];
  bestTimes?: BestTimesMap;
  dailyCompletedCount?: number;
  dailyTotalCount?: number;
  loginStreak?: LoginStreakState;
  user?: User | null;
  authBusy?: boolean;
  authError?: string | null;
  cloudSyncState?: 'idle' | 'syncing' | 'saved' | 'error';
  onSignIn?: () => void;
  onSignOut?: () => void;
  onOpenAchievements?: () => void;
  onOpenDailyMissions?: () => void;
  onOpenLeaderboard?: () => void;
}

const Menu: React.FC<MenuProps> = ({
  onStart,
  onOpenWorldMap,
  onOpenCustomization,
  levels = [],
  unlockedLevelIds = [1],
  coinBalance = 0,
  equippedSkinName = 'Cobalt Vanguard',
  achievements = [],
  bestTimes = {},
  dailyCompletedCount = 0,
  dailyTotalCount = 3,
  loginStreak,
  user,
  authBusy = false,
  authError = null,
  cloudSyncState = 'idle',
  onSignIn,
  onSignOut,
  onOpenAchievements,
  onOpenDailyMissions,
  onOpenLeaderboard,
}) => {
  const unlockedAchCount = achievements.filter((a) => a.unlocked).length;
  const clearedSectorsCount = levels.filter((lvl) => bestTimes[lvl.id] !== undefined).length;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center space-y-6 sm:space-y-8 py-4">
      <div className="text-center space-y-2 sm:space-y-3">
        <div className="inline-block px-3 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-[10px] text-cyan-300 font-bold tracking-widest uppercase">
          3D Depth Edition · Mobile Haptics &amp; Global Ranks
        </div>
        <h1 className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-300 to-emerald-400 drop-shadow-lg italic">
          NEBULA RUNNER
        </h1>
        <p className="text-slate-400 tracking-widest text-[10px] sm:text-xs uppercase font-semibold">
          2.5D Action Platformer · Tactical Voice &amp; Command Engine
        </p>
      </div>

      {/* Standard Info Container Grid */}
      <div className="w-full bg-slate-900/85 p-5 sm:p-7 rounded-2xl border border-slate-700/90 backdrop-blur-md shadow-2xl space-y-5">
        {/* Google Login & Cloud Save Panel */}
        <div className="rounded-2xl bg-slate-950/75 border border-slate-700/80 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {user ? (
            <>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">
                    Google Cloud Save Active
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[9px] font-bold border ${
                      cloudSyncState === 'syncing'
                        ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                        : cloudSyncState === 'error'
                          ? 'bg-rose-500/15 border-rose-400/50 text-rose-300'
                          : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                    }`}
                  >
                    {cloudSyncState === 'syncing'
                      ? 'Syncing...'
                      : cloudSyncState === 'error'
                        ? 'Local Backup'
                        : 'Progress Saved'}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                  {user.displayName || 'Nebula Pilot'}
                </div>
                <div className="text-[11px] text-slate-400 font-sans truncate">
                  Coins, skins, sector unlocks, streaks, and records synced to your Google account.
                </div>
              </div>
              {onSignOut && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignOut}
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-200 disabled:opacity-50 whitespace-nowrap"
                >
                  {authBusy ? 'WORKING...' : 'SIGN OUT'}
                </button>
              )}
            </>
          ) : (
            <>
              <div className="min-w-0">
                <div className="text-[10px] text-cyan-300 font-bold uppercase tracking-wider">
                  Google Cloud Save &amp; Ranked Play
                </div>
                <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                  Sign in with Google to save your coins, skins, achievements, login streak, and global ranks.
                </p>
              </div>
              {onSignIn && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignIn}
                  className="shrink-0 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-[11px] font-bold text-white border-b-4 border-blue-800 active:border-b-0 active:translate-y-1 transition-all disabled:opacity-50 whitespace-nowrap"
                >
                  {authBusy ? 'SIGNING IN...' : 'SIGN IN WITH GOOGLE'}
                </button>
              )}
            </>
          )}
        </div>

        {authError && (
          <div className="rounded-xl bg-rose-950/70 border border-rose-500/50 px-3.5 py-2 text-xs text-rose-200 font-sans">
            {authError}
          </div>
        )}

        {/* Daily Login Streak Progress Bar */}
        {loginStreak && (
          <LoginStreakCard
            streak={loginStreak}
            compact
            onOpenDailyMissions={onOpenDailyMissions}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-800/70 rounded-xl p-4 border border-slate-700/80 space-y-2.5">
            <h3 className="text-blue-400 text-xs font-bold tracking-wider">CONTROLS</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex flex-col">
                <span className="text-slate-400 text-[10px] mb-1">Desktop Move</span>
                <span className="bg-slate-700 px-2.5 py-1 rounded text-white text-[10px] text-center">
                  W A S D / ARROWS
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-slate-400 text-[10px] mb-1">Jump / Stomp</span>
                <span className="bg-slate-700 px-2.5 py-1 rounded text-white text-[10px] text-center">
                  SPACE
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 font-sans">
              Mobile Touch Pad (with haptic vibration) + Voice/Text Commands in-game.
            </p>
          </div>

          <div className="bg-slate-800/70 rounded-xl p-4 border border-slate-700/80 space-y-2.5">
            <h3 className="text-emerald-400 text-xs font-bold tracking-wider">POWER-UPS &amp; COMMANDS</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-center gap-1.5 bg-slate-900/70 px-2.5 py-2 rounded-lg border border-cyan-500/30">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4]" />
                <span className="text-cyan-300 text-[10px]">Speed</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 bg-slate-900/70 px-2.5 py-2 rounded-lg border border-purple-500/30">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400 shadow-[0_0_8px_#c084fc]" />
                <span className="text-purple-300 text-[10px]">Shield</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 font-sans">
              {user
                ? `Signed in as ${user.displayName || 'Nebula Pilot'} for cloud save & rankings.`
                : 'Sign in above or in Global Ranks to compete for fastest times.'}
            </p>
          </div>
        </div>

        {/* Primary Action Bar */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onStart}
            className="flex-1 min-w-[180px] px-6 py-4 bg-blue-600 hover:bg-blue-500 rounded-xl text-base sm:text-lg font-bold border-b-8 border-blue-800 active:border-b-0 active:translate-y-2 transition-all shadow-xl whitespace-nowrap"
          >
            START MISSION
          </button>

          {onOpenWorldMap && (
            <button
              type="button"
              onClick={onOpenWorldMap}
              className="flex-1 min-w-[180px] px-6 py-4 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-base sm:text-lg font-bold border-b-8 border-emerald-800 active:border-b-0 active:translate-y-2 transition-all shadow-xl whitespace-nowrap"
            >
              WORLD MAP
            </button>
          )}
        </div>

        {/* Secondary Actions */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2.5">
          {onOpenCustomization && (
            <button
              type="button"
              onClick={onOpenCustomization}
              className="px-4 py-3 rounded-xl bg-amber-950/70 hover:bg-amber-900/80 border border-amber-400/60 text-[11px] font-bold text-amber-200 transition-colors whitespace-nowrap tabular-nums"
            >
              CUSTOMIZE ({coinBalance} Coins)
            </button>
          )}

          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="px-4 py-3 rounded-xl bg-indigo-950/75 hover:bg-indigo-900/80 border border-indigo-400/50 text-[11px] font-bold text-indigo-200 transition-colors whitespace-nowrap"
            >
              GLOBAL RANKS
            </button>
          )}

          {onOpenAchievements && (
            <button
              type="button"
              onClick={onOpenAchievements}
              className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/50 text-[11px] font-bold text-amber-300 transition-colors whitespace-nowrap"
            >
              ACHIEVEMENTS ({unlockedAchCount}/{achievements.length || 8})
            </button>
          )}

          {onOpenDailyMissions && (
            <button
              type="button"
              onClick={onOpenDailyMissions}
              className="px-4 py-3 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-500/50 text-[11px] font-bold text-cyan-300 transition-colors whitespace-nowrap"
            >
              DAILY MISSIONS ({dailyCompletedCount}/{dailyTotalCount})
            </button>
          )}

          <div className="flex justify-center">
            <PWAInstallButton />
          </div>
        </div>

        {/* Campaign Unlock Progress Bar */}
        {levels.length > 0 && (
          <div className="border-t border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[10px] text-slate-400 font-bold tracking-wider uppercase">
                Campaign &amp; Hangar Status
              </div>
              <div className="text-xs font-sans text-slate-200 tabular-nums">
                {unlockedLevelIds.length}/{levels.length} Unlocked
                <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
                {clearedSectorsCount}/{levels.length} Cleared
                <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
                Skin: <strong className="text-amber-300">{equippedSkinName}</strong>
              </div>
            </div>
            {onOpenWorldMap && (
              <button
                type="button"
                onClick={onOpenWorldMap}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-xs font-bold text-cyan-300 transition-colors whitespace-nowrap shrink-0"
              >
                Select Sector on Map →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Menu;
