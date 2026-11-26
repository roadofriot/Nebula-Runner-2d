import React, { useMemo, useState } from 'react';
import { BestTimesMap, EnemyVariant, LevelData, WeatherKind } from '../../types';
import { formatTimeMs, LevelProgressMap } from '../../utils/gameProgress';

interface WorldMapProps {
  levels: LevelData[];
  unlockedLevelIds: number[];
  levelProgress: LevelProgressMap;
  bestTimes: BestTimesMap;
  initialSelectedLevelIdx?: number;
  onSelectLevel: (levelIdx: number) => void;
  onBackToMenu: () => void;
  onOpenLeaderboard?: (levelId: number) => void;
}

const WEATHER_NAMES: Record<WeatherKind, string> = {
  clear: 'Clear Sky',
  rain: 'Ion Rain',
  debris: 'Space Debris',
  snow: 'Cryo Drift',
  storm: 'Ion Storm',
};

const ENEMY_LABELS: Record<EnemyVariant, string> = {
  patrol: 'Patrol Bot',
  flying: 'Flying Drone',
  charger: 'Charger Unit',
  turret: 'Plasma Turret',
};

export const WorldMap: React.FC<WorldMapProps> = ({
  levels,
  unlockedLevelIds,
  levelProgress,
  bestTimes,
  initialSelectedLevelIdx = 0,
  onSelectLevel,
  onBackToMenu,
  onOpenLeaderboard,
}) => {
  const defaultIdx = useMemo(() => {
    if (
      initialSelectedLevelIdx >= 0 &&
      initialSelectedLevelIdx < levels.length &&
      unlockedLevelIds.includes(levels[initialSelectedLevelIdx].id)
    ) {
      return initialSelectedLevelIdx;
    }
    // Default focus on highest unlocked un-cleared sector, or last unlocked
    const nextTargetIdx = levels.findIndex(
      (lvl) => unlockedLevelIds.includes(lvl.id) && !levelProgress[lvl.id]?.completedCount && bestTimes[lvl.id] === undefined
    );
    if (nextTargetIdx !== -1) return nextTargetIdx;
    const highestUnlockedIdx = [...levels]
      .reverse()
      .findIndex((lvl) => unlockedLevelIds.includes(lvl.id));
    return highestUnlockedIdx !== -1 ? levels.length - 1 - highestUnlockedIdx : 0;
  }, [bestTimes, initialSelectedLevelIdx, levelProgress, levels, unlockedLevelIds]);

  const [selectedIdx, setSelectedIdx] = useState<number>(defaultIdx);

  const clearedCount = levels.filter(
    (lvl) => (levelProgress[lvl.id]?.completedCount ?? 0) > 0 || bestTimes[lvl.id] !== undefined
  ).length;
  const perfectCount = levels.filter((lvl) => levelProgress[lvl.id]?.perfectClear).length;
  const progressPct = Math.round((clearedCount / Math.max(1, levels.length)) * 100);

  const selectedLevel = levels[selectedIdx] ?? levels[0];
  const isSelectedUnlocked = unlockedLevelIds.includes(selectedLevel.id);
  const selectedProg = levelProgress[selectedLevel.id];
  const selectedBestTime = selectedProg?.bestTimeMs ?? bestTimes[selectedLevel.id];
  const isSelectedCleared = (selectedProg?.completedCount ?? 0) > 0 || selectedBestTime !== undefined;
  const prevLevel = selectedIdx > 0 ? levels[selectedIdx - 1] : null;

  const enemySummary = useMemo(() => {
    const counts = new Map<EnemyVariant, number>();
    selectedLevel.enemies.forEach((e) => {
      const v: EnemyVariant = e.variant ?? 'patrol';
      counts.set(v, (counts.get(v) ?? 0) + 1);
    });
    const parts = Array.from(counts.entries()).map(
      ([variant, count]) => `${count} ${ENEMY_LABELS[variant]}${count > 1 ? 's' : ''}`
    );
    if (selectedLevel.boss) {
      parts.push(`Boss: ${selectedLevel.boss.name}`);
    }
    return parts.join(' · ');
  }, [selectedLevel]);

  const weatherSummary = useMemo(() => {
    const cycle = selectedLevel.weatherCycle?.length
      ? selectedLevel.weatherCycle
      : (['rain', 'debris', 'clear'] as WeatherKind[]);
    return cycle.map((w) => WEATHER_NAMES[w]).join(' · ');
  }, [selectedLevel]);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 sm:gap-5 py-3 px-1">
      {/* Header Bar */}
      <div className="bg-slate-900/90 border border-slate-700/90 rounded-2xl px-4 py-3.5 sm:px-6 sm:py-4 backdrop-blur-md shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-cyan-300 tracking-tight">
            Sector World Map
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-sans mt-1 tabular-nums">
            <span>{clearedCount} of {levels.length} Cleared</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{unlockedLevelIds.length} Unlocked</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{perfectCount} Perfect</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-emerald-300 font-semibold">{progressPct}% Campaign</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToMenu}
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          Back to Menu
        </button>
      </div>

      {/* Interactive Orbital Route Map */}
      <div className="relative bg-slate-900/85 border border-slate-700/90 rounded-2xl p-4 sm:p-6 backdrop-blur-md shadow-2xl overflow-hidden">
        {/* Subtle Star Chart Grid & Route Lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(rgba(56, 189, 248, 0.35) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Desktop Orbital Route SVG Connector */}
        <svg
          aria-hidden="true"
          viewBox="0 0 900 180"
          preserveAspectRatio="none"
          className="hidden md:block pointer-events-none absolute inset-x-10 top-12 w-[calc(100%-5rem)] h-36 z-0"
        >
          {levels.slice(0, -1).map((lvl, idx) => {
            const nextLvl = levels[idx + 1];
            const nextUnlocked = unlockedLevelIds.includes(nextLvl.id);
            const x1 = 135 + idx * 315;
            const y1 = idx % 2 === 0 ? 96 : 62;
            const x2 = 135 + (idx + 1) * 315;
            const y2 = (idx + 1) % 2 === 0 ? 96 : 62;
            const cx = (x1 + x2) / 2;
            const cy = idx % 2 === 0 ? 34 : 132;

            return (
              <path
                key={lvl.id}
                d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                fill="none"
                stroke={nextUnlocked ? '#22d3ee' : '#475569'}
                strokeWidth={nextUnlocked ? 3.5 : 2.5}
                strokeDasharray={nextUnlocked ? undefined : '8 8'}
                strokeOpacity={nextUnlocked ? 0.75 : 0.45}
              />
            );
          })}
        </svg>

        {/* Sector Nodes */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch">
          {levels.map((lvl, idx) => {
            const unlocked = unlockedLevelIds.includes(lvl.id);
            const prog = levelProgress[lvl.id];
            const bestTime = prog?.bestTimeMs ?? bestTimes[lvl.id];
            const cleared = (prog?.completedCount ?? 0) > 0 || bestTime !== undefined;
            const isSelected = idx === selectedIdx;

            const statusLabel = !unlocked
              ? 'Locked'
              : cleared
                ? 'Cleared'
                : 'Ready';

            const statusIcon = !unlocked ? '🔒' : cleared ? '✓' : '▶';

            return (
              <div
                key={lvl.id}
                className={`flex flex-col ${idx === 1 ? 'md:-translate-y-2' : 'md:translate-y-2'}`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  onDoubleClick={() => {
                    if (unlocked) onSelectLevel(idx);
                  }}
                  aria-pressed={isSelected}
                  className={`group relative w-full h-full min-h-[156px] rounded-2xl p-4 sm:p-5 text-left border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 flex flex-col justify-between gap-3 ${
                    !unlocked
                      ? isSelected
                        ? 'bg-slate-900/95 border-slate-500 text-slate-300'
                        : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:border-slate-700'
                      : isSelected
                        ? cleared
                          ? 'bg-emerald-950/55 border-emerald-400 text-white shadow-[0_0_24px_rgba(16,185,129,0.22)]'
                          : 'bg-cyan-950/55 border-cyan-400 text-white shadow-[0_0_24px_rgba(34,211,238,0.22)]'
                        : cleared
                          ? 'bg-slate-800/80 border-emerald-600/50 text-slate-100 hover:border-emerald-400/80'
                          : 'bg-slate-800/85 border-cyan-500/45 text-slate-100 hover:border-cyan-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-sans font-semibold text-slate-400 tabular-nums">
                        Sector 0{lvl.id} {lvl.boss ? '· Boss Zone' : ''}
                      </div>
                      <h2 className="text-sm sm:text-base font-black mt-0.5 text-white">
                        {lvl.name}
                      </h2>
                    </div>

                    <span
                      className={`text-xs font-sans font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 ${
                        !unlocked
                          ? 'text-slate-400'
                          : cleared
                            ? 'text-emerald-300'
                            : 'text-cyan-300'
                      }`}
                    >
                      <span aria-hidden="true">{statusIcon}</span>
                      <span>{statusLabel}</span>
                    </span>
                  </div>

                  {/* Weather & Progress Metrics */}
                  <div className="space-y-1.5 font-sans">
                    <div className="text-xs text-slate-300 truncate">
                      {(lvl.weatherCycle ?? ['rain', 'debris'])
                        .map((w) => WEATHER_NAMES[w])
                        .join(' / ')}
                    </div>
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-700/60 tabular-nums">
                      <span className="text-slate-400">
                        Best:{' '}
                        <strong className={bestTime !== undefined ? 'text-emerald-300' : 'text-slate-500'}>
                          {bestTime !== undefined ? formatTimeMs(bestTime) : '--:--.-'}
                        </strong>
                      </span>
                      {prog?.perfectClear ? (
                        <span className="text-amber-300 font-semibold">★ Perfect</span>
                      ) : (
                        <span className="text-slate-400">
                          {lvl.coins.length} Coins
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Sector Briefing & Launch Panel */}
      <div className="bg-slate-900/90 border border-slate-700/90 rounded-2xl p-4 sm:p-6 backdrop-blur-md shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-sans text-slate-400 tabular-nums">
            <span>Sector 0{selectedLevel.id} Briefing</span>
            <span aria-hidden="true">·</span>
            <span>{isSelectedUnlocked ? (isSelectedCleared ? 'Completed' : 'Unlocked') : 'Locked'}</span>
            {selectedProg?.perfectClear && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300 font-semibold">★ Perfect Clear Recorded</span>
              </>
            )}
          </div>

          <h3 className="text-lg sm:text-xl font-black text-white">
            {selectedLevel.name}
          </h3>

          <div className="space-y-1 text-xs sm:text-sm font-sans text-slate-300">
            <div>
              <span className="text-slate-400">Hostiles: </span>
              <span>{enemySummary}</span>
            </div>
            <div>
              <span className="text-slate-400">Weather Cycle: </span>
              <span>{weatherSummary}</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums text-xs text-slate-300 pt-1">
              <span>
                Best Time:{' '}
                <strong className="text-emerald-300">
                  {selectedBestTime !== undefined ? formatTimeMs(selectedBestTime) : '--:--.-'}
                </strong>
              </span>
              <span>
                Best Score:{' '}
                <strong className="text-blue-300">
                  {selectedProg?.bestScore !== undefined ? selectedProg.bestScore : '---'}
                </strong>
              </span>
              <span>
                Pickups:{' '}
                <strong className="text-slate-100">
                  {selectedLevel.coins.length} Coins · {selectedLevel.powerUps.length} Power-Ups
                </strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0 md:min-w-[210px]">
          {isSelectedUnlocked ? (
            <button
              type="button"
              onClick={() => onSelectLevel(selectedIdx)}
              className="w-full py-3.5 px-6 bg-blue-600 hover:bg-blue-500 rounded-xl text-sm font-bold text-white border-b-4 border-blue-800 active:border-b-0 active:translate-y-1 transition-all shadow-lg whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Play Sector 0{selectedLevel.id}
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-3.5 px-5 bg-slate-800 rounded-xl text-xs font-bold text-slate-400 border border-slate-700 cursor-not-allowed whitespace-nowrap shrink-0"
            >
              {prevLevel ? `Clear ${prevLevel.name} to Unlock` : 'Sector Locked'}
            </button>
          )}

          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={() => onOpenLeaderboard(selectedLevel.id)}
              className="w-full py-2.5 px-5 bg-indigo-950/80 hover:bg-indigo-900/90 border border-indigo-400/50 rounded-xl text-xs font-bold text-indigo-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              Sector Ranks
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
