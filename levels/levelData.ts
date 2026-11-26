import { LevelData, PowerUpType } from '../types';
import {
  COLORS,
  POWERUP_SPEED_DURATION,
  POWERUP_INVINCIBILITY_DURATION
} from '../constants';

export const levels: LevelData[] = [
  {
    id: 1,
    name: "The First Step",
    width: 2000,
    height: 600,
    playerStart: { x: 100, y: 400 },
    weatherCycle: ['rain', 'debris', 'clear'],
    platforms: [
      { id: 'p1', pos: { x: 0, y: 550 }, width: 800, height: 50, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p2', pos: { x: 300, y: 400 }, width: 200, height: 30, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p3', pos: { x: 600, y: 300 }, width: 200, height: 30, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p4', pos: { x: 900, y: 500 }, width: 400, height: 100, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p5', pos: { x: 1400, y: 400 }, width: 300, height: 30, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p6', pos: { x: 1800, y: 550 }, width: 200, height: 50, color: COLORS.PLATFORM, type: 'static' },
    ],
    enemies: [
      { id: 'e1', variant: 'patrol', pos: { x: 1050, y: 468 }, width: 32, height: 32, color: COLORS.ENEMY, vel: { x: 2, y: 0 }, patrolRange: 140, startPos: { x: 1050, y: 468 } },
      { id: 'e2', variant: 'patrol', pos: { x: 420, y: 518 }, width: 32, height: 32, color: COLORS.ENEMY, vel: { x: -1.5, y: 0 }, patrolRange: 180, startPos: { x: 420, y: 518 } },
      { id: 'e3', variant: 'flying', pos: { x: 560, y: 225 }, width: 34, height: 28, color: COLORS.ENEMY_FLYING, vel: { x: 1.8, y: 0 }, patrolRange: 130, hoverAmplitude: 26, startPos: { x: 560, y: 225 } },
      { id: 'e4', variant: 'charger', pos: { x: 1580, y: 368 }, width: 36, height: 32, color: COLORS.ENEMY_CHARGER, vel: { x: -1.6, y: 0 }, patrolRange: 105, startPos: { x: 1580, y: 368 } },
    ],
    coins: [
      { id: 'c1', pos: { x: 350, y: 350 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
      { id: 'c2', pos: { x: 650, y: 250 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
      { id: 'c3', pos: { x: 1100, y: 450 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
      { id: 'c4', pos: { x: 1550, y: 350 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
    ],
    powerUps: [
      { id: 'pu1', pos: { x: 210, y: 510 }, width: 24, height: 24, color: COLORS.POWERUP_SPEED, type: PowerUpType.SPEED, collected: false, duration: POWERUP_SPEED_DURATION },
      { id: 'pu2', pos: { x: 700, y: 260 }, width: 24, height: 24, color: COLORS.POWERUP_INVINCIBILITY, type: PowerUpType.INVINCIBILITY, collected: false, duration: POWERUP_INVINCIBILITY_DURATION },
      { id: 'pu3', pos: { x: 1480, y: 360 }, width: 24, height: 24, color: COLORS.POWERUP_SPEED, type: PowerUpType.SPEED, collected: false, duration: POWERUP_SPEED_DURATION },
    ],
    checkpoints: [
      { id: 'cp1', pos: { x: 740, y: 494 }, width: 28, height: 56, color: COLORS.CHECKPOINT_INACTIVE, activated: false },
      { id: 'cp2', pos: { x: 1425, y: 344 }, width: 28, height: 56, color: COLORS.CHECKPOINT_INACTIVE, activated: false },
    ],
    goal: { id: 'goal', pos: { x: 1900, y: 450 }, width: 50, height: 100, color: COLORS.GOAL }
  },
  {
    id: 2,
    name: "Sky High",
    width: 2500,
    height: 800,
    playerStart: { x: 100, y: 700 },
    weatherCycle: ['snow', 'rain', 'storm'],
    platforms: [
      { id: 'p1', pos: { x: 0, y: 750 }, width: 400, height: 50, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p2', pos: { x: 500, y: 650 }, width: 150, height: 20, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p3', pos: { x: 750, y: 550 }, width: 150, height: 20, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p4', pos: { x: 1000, y: 450 }, width: 200, height: 20, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p5', pos: { x: 1300, y: 550 }, width: 200, height: 20, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p6', pos: { x: 1600, y: 400 }, width: 200, height: 20, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p7', pos: { x: 1900, y: 300 }, width: 300, height: 20, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p8', pos: { x: 2300, y: 200 }, width: 200, height: 600, color: COLORS.PLATFORM, type: 'static' },
    ],
    enemies: [
      { id: 'e1', variant: 'patrol', pos: { x: 1080, y: 418 }, width: 32, height: 32, color: COLORS.ENEMY, vel: { x: 1.4, y: 0 }, patrolRange: 75, startPos: { x: 1080, y: 418 } },
      { id: 'e2', variant: 'charger', pos: { x: 2020, y: 268 }, width: 36, height: 32, color: COLORS.ENEMY_CHARGER, vel: { x: 1.8, y: 0 }, patrolRange: 110, startPos: { x: 2020, y: 268 } },
      { id: 'e3', variant: 'turret', pos: { x: 1452, y: 518 }, width: 34, height: 32, color: COLORS.ENEMY_TURRET, vel: { x: 0, y: 0 }, patrolRange: 0, fireInterval: 130, startPos: { x: 1452, y: 518 } },
      { id: 'e4', variant: 'flying', pos: { x: 1790, y: 280 }, width: 34, height: 28, color: COLORS.ENEMY_FLYING, vel: { x: 2.0, y: 0 }, patrolRange: 115, hoverAmplitude: 32, startPos: { x: 1790, y: 280 } },
    ],
    coins: [
      { id: 'c1', pos: { x: 550, y: 600 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
      { id: 'c2', pos: { x: 800, y: 500 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
      { id: 'c3', pos: { x: 1050, y: 400 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
      { id: 'c4', pos: { x: 2100, y: 250 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
    ],
    powerUps: [
      { id: 'pu1', pos: { x: 560, y: 610 }, width: 24, height: 24, color: COLORS.POWERUP_SPEED, type: PowerUpType.SPEED, collected: false, duration: POWERUP_SPEED_DURATION },
      { id: 'pu2', pos: { x: 810, y: 510 }, width: 24, height: 24, color: COLORS.POWERUP_INVINCIBILITY, type: PowerUpType.INVINCIBILITY, collected: false, duration: POWERUP_INVINCIBILITY_DURATION },
      { id: 'pu3', pos: { x: 1680, y: 360 }, width: 24, height: 24, color: COLORS.POWERUP_INVINCIBILITY, type: PowerUpType.INVINCIBILITY, collected: false, duration: POWERUP_INVINCIBILITY_DURATION },
    ],
    checkpoints: [
      { id: 'cp1', pos: { x: 1360, y: 494 }, width: 28, height: 56, color: COLORS.CHECKPOINT_INACTIVE, activated: false },
      { id: 'cp2', pos: { x: 1750, y: 344 }, width: 28, height: 56, color: COLORS.CHECKPOINT_INACTIVE, activated: false },
    ],
    goal: { id: 'goal', pos: { x: 2400, y: 100 }, width: 50, height: 100, color: COLORS.GOAL }
  },
  {
    id: 3,
    name: "Nebula Core",
    width: 1400,
    height: 600,
    playerStart: { x: 80, y: 450 },
    weatherCycle: ['debris', 'storm'],
    platforms: [
      { id: 'p1', pos: { x: 0, y: 550 }, width: 1400, height: 50, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p2', pos: { x: 240, y: 430 }, width: 150, height: 24, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p3', pos: { x: 560, y: 420 }, width: 160, height: 24, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p4', pos: { x: 840, y: 310 }, width: 180, height: 24, color: COLORS.PLATFORM, type: 'static' },
      { id: 'p5', pos: { x: 1120, y: 420 }, width: 160, height: 24, color: COLORS.PLATFORM, type: 'static' },
    ],
    enemies: [
      { id: 'e1', variant: 'charger', pos: { x: 310, y: 518 }, width: 36, height: 32, color: COLORS.ENEMY_CHARGER, vel: { x: 1.8, y: 0 }, patrolRange: 100, startPos: { x: 310, y: 518 } },
      { id: 'e2', variant: 'turret', pos: { x: 345, y: 398 }, width: 34, height: 32, color: COLORS.ENEMY_TURRET, vel: { x: 0, y: 0 }, patrolRange: 0, fireInterval: 120, startPos: { x: 345, y: 398 } },
      { id: 'e3', variant: 'flying', pos: { x: 760, y: 215 }, width: 34, height: 28, color: COLORS.ENEMY_FLYING, vel: { x: 2.1, y: 0 }, patrolRange: 135, hoverAmplitude: 24, startPos: { x: 760, y: 215 } },
    ],
    coins: [
      { id: 'c1', pos: { x: 275, y: 390 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
      { id: 'c2', pos: { x: 335, y: 390 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
      { id: 'c3', pos: { x: 890, y: 270 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
      { id: 'c4', pos: { x: 1190, y: 380 }, width: 20, height: 20, color: COLORS.COIN, collected: false },
    ],
    powerUps: [
      { id: 'pu1', pos: { x: 628, y: 380 }, width: 24, height: 24, color: COLORS.POWERUP_SPEED, type: PowerUpType.SPEED, collected: false, duration: POWERUP_SPEED_DURATION },
      { id: 'pu2', pos: { x: 920, y: 266 }, width: 24, height: 24, color: COLORS.POWERUP_INVINCIBILITY, type: PowerUpType.INVINCIBILITY, collected: false, duration: POWERUP_INVINCIBILITY_DURATION },
    ],
    checkpoints: [
      { id: 'cp1', pos: { x: 475, y: 494 }, width: 28, height: 56, color: COLORS.CHECKPOINT_INACTIVE, activated: false },
    ],
    goal: { id: 'goal', pos: { x: 1330, y: 450 }, width: 50, height: 100, color: COLORS.GOAL },
    boss: {
      id: 'boss-omega',
      name: 'OMEGA SENTINEL',
      pos: { x: 1180, y: 478 },
      width: 72,
      height: 72,
      maxHealth: 6,
      arenaMinX: 500,
      arenaMaxX: 1370,
      activationX: 520
    }
  }
];
