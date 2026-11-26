
export enum GameState {
  MENU = 'MENU',
  WORLD_MAP = 'WORLD_MAP',
  CUSTOMIZATION = 'CUSTOMIZATION',
  PLAYING = 'PLAYING',
  REPLAY = 'REPLAY',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE',
  VICTORY = 'VICTORY'
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  pos: Vector2D;
  width: number;
  height: number;
  color: string;
}

export interface Player extends Entity {
  vel: Vector2D;
  speed: number;
  jumpForce: number;
  isOnGround: boolean;
  score: number;
  lives: number;
  facing: 'left' | 'right';
}

export interface Platform extends Entity {
  type: 'static' | 'moving';
  movingRange?: number;
  startPos?: Vector2D;
}

export enum PowerUpType {
  SPEED = 'SPEED',
  INVINCIBILITY = 'INVINCIBILITY'
}

export interface PowerUp extends Entity {
  type: PowerUpType;
  collected: boolean;
  duration: number;
}

export interface ActivePowerUps {
  speedRemainingMs: number;
  invincibilityRemainingMs: number;
}

export type EnemyVariant = 'patrol' | 'flying' | 'charger' | 'turret';

export type WeatherKind = 'clear' | 'rain' | 'debris' | 'snow' | 'storm';

export interface Enemy extends Entity {
  vel: Vector2D;
  patrolRange: number;
  startPos: Vector2D;
  defeated?: boolean;
  variant?: EnemyVariant;
  aiState?: 'patrol' | 'windup' | 'charge' | 'cooldown';
  aiTimer?: number;
  facing?: 'left' | 'right';
  hoverAmplitude?: number;
  fireInterval?: number;
}

export interface Coin extends Entity {
  collected: boolean;
}

export interface Checkpoint extends Entity {
  activated: boolean;
}

export interface Goal extends Entity {}

export interface BossConfig {
  id: string;
  name: string;
  pos: Vector2D;
  width: number;
  height: number;
  maxHealth: number;
  arenaMinX: number;
  arenaMaxX: number;
  activationX: number;
}

export interface LevelData {
  id: number;
  name: string;
  width: number;
  height: number;
  playerStart: Vector2D;
  platforms: Platform[];
  enemies: Enemy[];
  coins: Coin[];
  powerUps: PowerUp[];
  checkpoints: Checkpoint[];
  goal: Goal;
  boss?: BossConfig;
  weatherCycle?: WeatherKind[];
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  unlocked: boolean;
  unlockedAt?: number;
}

export interface GameStats {
  enemiesKilled: number;
  coinsCollected: number;
  powerUpsCollected: number;
  bossesDefeated: number;
  perfectLevels: number;
}

export type BestTimesMap = Record<number, number>;

export type CommanderAction =
  | 'MOVE_LEFT'
  | 'MOVE_RIGHT'
  | 'JUMP'
  | 'STOP'
  | 'SEEK_POWERUP'
  | 'PAUSE'
  | 'RESUME'
  | 'RESTART';

export type DailyMissionKind =
  | 'COLLECT_COINS'
  | 'DEFEAT_ENEMIES'
  | 'COLLECT_POWERUPS'
  | 'COMPLETE_LEVEL_FAST'
  | 'PERFECT_LEVEL'
  | 'DEFEAT_BOSS';

export interface DailyMission {
  id: string;
  kind: DailyMissionKind;
  title: string;
  description: string;
  target: number;
  progress: number;
  completed: boolean;
  completedAt?: number;
  badgeName: string;
  badgeIcon: string;
  badgeColor: string;
  levelId?: number;
  maxTimeMs?: number;
}

export interface DailyBadgeReward {
  id: string;
  name: string;
  icon: string;
  color: string;
  earnedAt: number;
  missionTitle: string;
}

export interface DailyMissionsState {
  dateKey: string;
  missions: DailyMission[];
  earnedBadges: DailyBadgeReward[];
  totalMissionsCompleted?: number;
}

export interface LoginStreakState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDateKey: string;
  todayBonusCoins: number;
  totalBonusCoins: number;
}

export interface HUDToast {
  kind: 'achievement' | 'daily' | 'streak';
  title: string;
  description: string;
  badgeLabel?: string;
}

export interface LeaderboardRecord {
  id: string;
  uid: string;
  displayName: string;
  levelId: number;
  bestTimeMs: number;
  score: number;
  isPerfectRun: boolean;
  rank?: number;
}

export interface DailyPerformerRecord {
  id: string;
  uid: string;
  displayName: string;
  totalMissionsCompleted: number;
  badgesEarnedCount: number;
  currentStreak: number;
  rank?: number;
}

export type PlayerSkinMotif = 'standard' | 'stripe' | 'crest' | 'crown' | 'horns' | 'cyber';

export interface PlayerSkin {
  id: string;
  name: string;
  description: string;
  cost: number;
  bodyColor: string;
  topBevelColor: string;
  sideBevelColor: string;
  visorColor: string;
  accentColor: string;
  thrusterColor: string;
  thrusterCore: string;
  motif: PlayerSkinMotif;
}

export interface ReplayFrame {
  left: boolean;
  right: boolean;
  jump: boolean;
  dt: number;
}

export interface ReplayData {
  levelId: number;
  levelName: string;
  skinId: string;
  initialScore: number;
  initialLives: number;
  durationMs: number;
  finalScore: number;
  returnState: GameState.LEVEL_COMPLETE | GameState.VICTORY;
  frames: ReplayFrame[];
}

