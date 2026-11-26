import { PlayerSkin } from './types';

export const GRAVITY = 0.6;
export const FRICTION = 0.8;
export const PLAYER_WIDTH = 32;
export const PLAYER_HEIGHT = 48;
export const PLAYER_SPEED = 5;
export const SPEED_BOOST_MULTIPLIER = 1.65;
export const JUMP_FORCE = -14;
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const POWERUP_SPEED_DURATION = 7000;
export const POWERUP_INVINCIBILITY_DURATION = 6000;
export const DAMAGE_IFRAMES_DURATION = 1500;

export const ENEMY_DEFEAT_SCORE = 50;
export const POWERUP_COLLECT_SCORE = 25;
export const CHECKPOINT_SCORE = 20;
export const BOSS_HIT_SCORE = 100;
export const BOSS_DEFEAT_SCORE = 500;

export const SHAKE_DAMAGE = { intensity: 12, duration: 22 };
export const SHAKE_ENEMY_DEFEAT = { intensity: 7, duration: 14 };
export const SHAKE_BOSS_HIT = { intensity: 10, duration: 18 };
export const SHAKE_BOSS_SLAM = { intensity: 8, duration: 14 };

export const WEATHER_CYCLE_DURATION_MS = 18000;

export const COLORS = {
  PLAYER: '#3b82f6',
  PLATFORM: '#475569',
  ENEMY: '#ef4444',
  ENEMY_FLYING: '#06b6d4',
  ENEMY_CHARGER: '#f97316',
  ENEMY_TURRET: '#a855f7',
  COIN: '#fbbf24',
  GOAL: '#10b981',
  POWERUP_SPEED: '#06b6d4',
  POWERUP_INVINCIBILITY: '#c084fc',
  CHECKPOINT_INACTIVE: '#94a3b8',
  CHECKPOINT_ACTIVE: '#22c55e',
  BOSS_STAGE_1: '#f43f5e',
  BOSS_STAGE_2: '#f97316',
  BOSS_STAGE_3: '#a855f7',
  BACKGROUND: '#0f172a',
  TEXT: '#ffffff'
};

export const PLAYER_SKINS: PlayerSkin[] = [
  {
    id: 'cobalt',
    name: 'Cobalt Vanguard',
    description: 'Standard-issue orbital explorer frame with ion-blue armor.',
    cost: 0,
    bodyColor: '#3b82f6',
    topBevelColor: '#93c5fd',
    sideBevelColor: '#1e3a8a',
    visorColor: '#ffffff',
    accentColor: '#60a5fa',
    thrusterColor: '#38bdf8',
    thrusterCore: '#e0f2fe',
    motif: 'standard',
  },
  {
    id: 'emerald',
    name: 'Emerald Recon',
    description: 'Stealth scout plating with high-contrast gold optics and chest trim.',
    cost: 5,
    bodyColor: '#10b981',
    topBevelColor: '#6ee7b7',
    sideBevelColor: '#065f46',
    visorColor: '#fef08a',
    accentColor: '#34d399',
    thrusterColor: '#10b981',
    thrusterCore: '#d1fae5',
    motif: 'stripe',
  },
  {
    id: 'crimson',
    name: 'Crimson Striker',
    description: 'Reinforced assault chassis topped with an aerodynamic dorsal crest.',
    cost: 12,
    bodyColor: '#ef4444',
    topBevelColor: '#fca5a5',
    sideBevelColor: '#7f1d1d',
    visorColor: '#fde047',
    accentColor: '#fb923c',
    thrusterColor: '#f97316',
    thrusterCore: '#fef08a',
    motif: 'crest',
  },
  {
    id: 'solar',
    name: 'Solar Sovereign',
    description: 'Gilded plasma-alloy frame crowned for elite sector speedrunners.',
    cost: 20,
    bodyColor: '#f59e0b',
    topBevelColor: '#fde68a',
    sideBevelColor: '#92400e',
    visorColor: '#67e8f9',
    accentColor: '#fef08a',
    thrusterColor: '#facc15',
    thrusterCore: '#ffffff',
    motif: 'crown',
  },
  {
    id: 'phantom',
    name: 'Phantom Void',
    description: 'Deep-space interceptor fitted with dual sensor horns and plasma optics.',
    cost: 30,
    bodyColor: '#7c3aed',
    topBevelColor: '#c4b5fd',
    sideBevelColor: '#3b0764',
    visorColor: '#f0abfc',
    accentColor: '#a78bfa',
    thrusterColor: '#c084fc',
    thrusterCore: '#fae8ff',
    motif: 'horns',
  },
  {
    id: 'cyber',
    name: 'Cryo Cybernetic',
    description: 'Experimental frost-core exosuit with panoramic scanner visor and fin.',
    cost: 45,
    bodyColor: '#06b6d4',
    topBevelColor: '#e0f2fe',
    sideBevelColor: '#155e75',
    visorColor: '#fb7185',
    accentColor: '#f8fafc',
    thrusterColor: '#22d3ee',
    thrusterCore: '#f0f9ff',
    motif: 'cyber',
  },
];

