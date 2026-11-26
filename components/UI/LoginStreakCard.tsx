import React from 'react';
import { LoginStreakState } from '../../types';
import {
  getNextStreakBonus,
  STREAK_MILESTONE_DAYS,
  STREAK_REWARD_SCHEDULE,
} from '../../utils/gameProgress';

interface LoginStreakCardProps {
  streak: LoginStreakState;
  compact?: boolean;
  onOpenDailyMissions?: () => void;
}

export const LoginStreakCard: React.FC<LoginStreakCardProps> = ({
  streak,
  compact = false,
  onOpenDailyMissions,
}) => {
  const current = Math.max(0, streak.currentStreak);
  const milestoneCurrent = Math.min(STREAK_MILESTONE_DAYS, current);
  const progressPct = Math.round((milestoneCurrent / STREAK_MILESTONE_DAYS) * 100);
  const nextBonus = getNextStreakBonus(current);
  const maxTierReached = current >= STREAK_MILESTONE_DAYS;

  return (
    <div className="w-full rounded-2xl bg-slate-800/75 border border-amber-500/40 p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-300 text-base font-black shrink-0">
            ✦
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] sm:text-xs font-black text-amber-300 tracking-wider uppercase">
                Login Streak
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-[9px] font-bold text-emerald-300 whitespace-nowrap tabular-nums">
                {streak.todayBonusCoins > 0
                  ? `Claimed Today: +${streak.todayBonusCoins} Coins`
                  : 'Checked In'}
              </span>
            </div>
            <div className="text-xs font-sans text-slate-300 mt-0.5 tabular-nums">
              <strong className="text-white">{current}</strong> consecutive{' '}
              {current === 1 ? 'day' : 'days'}
              <span aria-hidden="true" className="mx-1.5 text-slate-600">
                ·
              </span>
              Best: <strong className="text-slate-100">{streak.longestStreak}</strong>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">
                ·
              </span>
              Tomorrow: <strong className="text-amber-300">+{nextBonus} Coins</strong>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right font-sans">
            <div className="text-[10px] text-slate-400">7-Day Tier</div>
            <div className="text-xs font-bold text-amber-300 tabular-nums">
              {maxTierReached ? 'MAX TIER (7/7)' : `${milestoneCurrent}/${STREAK_MILESTONE_DAYS} Days`}
            </div>
          </div>
          {compact && onOpenDailyMissions && (
            <button
              type="button"
              onClick={onOpenDailyMissions}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-cyan-300 whitespace-nowrap transition-colors"
            >
              Missions →
            </button>
          )}
        </div>
      </div>

      {/* Continuous 7-Day Progress Bar */}
      <div className="space-y-2">
        <div
          className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-700/80 overflow-hidden"
          role="progressbar"
          aria-valuenow={milestoneCurrent}
          aria-valuemin={0}
          aria-valuemax={STREAK_MILESTONE_DAYS}
          aria-label="Login streak milestone progress"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* 7-Day Bonus Ladder */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {STREAK_REWARD_SCHEDULE.map((coins, idx) => {
            const dayNum = idx + 1;
            const reached = current >= dayNum;
            const isCurrentDay =
              (current >= STREAK_MILESTONE_DAYS && dayNum === STREAK_MILESTONE_DAYS) ||
              current === dayNum;
            return (
              <div
                key={dayNum}
                className={`rounded-lg px-1 py-1.5 text-center border text-[9px] sm:text-[10px] font-sans transition-colors ${
                  isCurrentDay
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                    : reached
                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-900/70 border-slate-700/80 text-slate-400'
                }`}
              >
                <div className="font-bold">D{dayNum === 7 && current > 7 ? '7+' : dayNum}</div>
                <div className="tabular-nums text-[8px] sm:text-[9px]">
                  {reached ? `✓ +${coins}` : `+${coins}`}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-700/60 text-[11px] font-sans text-slate-400 tabular-nums">
          <span>Return on consecutive days to boost your daily coin payout up to +20 coins/day.</span>
          <span className="text-amber-300 font-semibold">
            Total Streak Bonus: {streak.totalBonusCoins} Coins
          </span>
        </div>
      )}
    </div>
  );
};
