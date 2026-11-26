import React, { useState } from 'react';
import { Achievement, BestTimesMap, DailyMissionsState, LevelData, LoginStreakState } from '../../types';
import { formatTimeMs } from '../../utils/gameProgress';
import { LoginStreakCard } from './LoginStreakCard';

interface AchievementsModalProps {
  achievements: Achievement[];
  bestTimes: BestTimesMap;
  levels: LevelData[];
  dailyMissions: DailyMissionsState;
  loginStreak?: LoginStreakState;
  initialTab?: 'achievements' | 'daily';
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  achievements,
  bestTimes,
  levels,
  dailyMissions,
  loginStreak,
  initialTab = 'achievements',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'achievements' | 'daily'>(initialTab);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const dailyDoneCount = dailyMissions.missions.filter((m) => m.completed).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-slate-900 border-2 border-slate-700 p-5 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-yellow-400">
              {activeTab === 'achievements' ? 'ACHIEVEMENTS & RECORDS' : 'DAILY MISSIONS'}
            </h2>
            <p className="text-xs text-slate-400 font-sans mt-1">
              {activeTab === 'achievements'
                ? `${unlockedCount} of ${achievements.length} milestones unlocked`
                : `${dailyDoneCount} of ${dailyMissions.missions.length} tasks completed (${dailyMissions.dateKey})`}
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

        {/* Standard Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 bg-slate-950/70 p-1.5 rounded-2xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('achievements')}
            className={`py-2.5 px-3 rounded-xl text-[10px] sm:text-xs font-bold transition-colors ${
              activeTab === 'achievements'
                ? 'bg-amber-500/20 border border-amber-400/60 text-yellow-300 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            ACHIEVEMENTS ({unlockedCount}/{achievements.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('daily')}
            className={`py-2.5 px-3 rounded-xl text-[10px] sm:text-xs font-bold transition-colors ${
              activeTab === 'daily'
                ? 'bg-cyan-500/20 border border-cyan-400/60 text-cyan-300 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            DAILY MISSIONS ({dailyDoneCount}/{dailyMissions.missions.length})
          </button>
        </div>

        {activeTab === 'achievements' ? (
          <>
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-cyan-400 tracking-wider">FASTEST LEVEL TIMES</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {levels.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="rounded-xl bg-slate-800/70 border border-slate-700 p-3 flex flex-col gap-1"
                  >
                    <span className="text-[10px] text-slate-400 truncate">
                      {lvl.id}. {lvl.name}
                    </span>
                    <span className="text-sm font-bold text-emerald-300">
                      {bestTimes[lvl.id] !== undefined ? formatTimeMs(bestTimes[lvl.id]) : '--:--.-'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-amber-400 tracking-wider">MILESTONES</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {achievements.map((ach) => {
                  const pct = Math.min(100, Math.round((ach.progress / ach.target) * 100));
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-2xl p-4 border transition-colors ${
                        ach.unlocked
                          ? 'bg-amber-950/30 border-amber-500/60 shadow-[0_0_15px_rgba(245,158,11,0.12)]'
                          : 'bg-slate-800/50 border-slate-700/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span
                          className={`text-xs font-bold ${
                            ach.unlocked ? 'text-yellow-300' : 'text-slate-200'
                          }`}
                        >
                          {ach.title}
                        </span>
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded font-bold shrink-0 ${
                            ach.unlocked
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-slate-700 text-slate-400'
                          }`}
                        >
                          {ach.unlocked ? 'UNLOCKED' : `${ach.progress}/${ach.target}`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 font-sans mb-2">{ach.description}</p>
                      <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            ach.unlocked ? 'bg-yellow-400' : 'bg-blue-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-5">
            {loginStreak && <LoginStreakCard streak={loginStreak} />}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-cyan-400 tracking-wider">TODAY&apos;S 3 TASKS</h3>
                <span className="text-[10px] text-slate-400 font-sans">Refreshes daily</span>
              </div>

              <div className="space-y-3">
                {dailyMissions.missions.map((mission) => {
                  const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
                  return (
                    <div
                      key={mission.id}
                      className={`rounded-2xl p-4 border transition-colors ${
                        mission.completed
                          ? 'bg-cyan-950/30 border-cyan-400/60 shadow-[0_0_18px_rgba(34,211,238,0.14)]'
                          : 'bg-slate-800/60 border-slate-700/80'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <div
                            className={`text-xs sm:text-sm font-bold ${
                              mission.completed ? 'text-cyan-200' : 'text-white'
                            }`}
                          >
                            {mission.title}
                          </div>
                          <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                            {mission.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border"
                            style={{
                              borderColor: mission.completed ? mission.badgeColor : '#475569',
                              color: mission.completed ? mission.badgeColor : '#94a3b8',
                              backgroundColor: mission.completed
                                ? 'rgba(15, 23, 42, 0.85)'
                                : 'rgba(15, 23, 42, 0.5)',
                            }}
                          >
                            <span>{mission.badgeIcon}</span>
                            <span>{mission.badgeName}</span>
                          </span>

                          <span
                            className={`text-[9px] px-2 py-1 rounded-lg font-bold ${
                              mission.completed
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            {mission.completed ? 'BADGE CLAIMED' : `${mission.progress}/${mission.target}`}
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            mission.completed ? 'bg-emerald-400' : 'bg-cyan-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Unique Daily Badges Showcase */}
            <div className="space-y-2.5 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-amber-400 tracking-wider">
                  EARNED DAILY BADGES ({dailyMissions.earnedBadges.length})
                </h3>
              </div>

              {dailyMissions.earnedBadges.length === 0 ? (
                <div className="rounded-2xl bg-slate-800/40 border border-slate-700/60 p-4 text-center text-xs text-slate-400 font-sans">
                  Complete any Daily Mission to unlock its unique collector badge.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dailyMissions.earnedBadges.map((badge) => (
                    <div
                      key={badge.id}
                      className="rounded-xl bg-slate-800/75 border p-3 flex items-center gap-3"
                      style={{ borderColor: badge.color }}
                    >
                      <div
                        className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-base shrink-0 border"
                        style={{ borderColor: badge.color, color: badge.color }}
                      >
                        {badge.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate" style={{ color: badge.color }}>
                          {badge.name}
                        </div>
                        <div className="text-[10px] text-slate-400 font-sans truncate">
                          {badge.missionTitle}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
