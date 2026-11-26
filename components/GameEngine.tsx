
import React, { useEffect, useRef, useCallback } from 'react';
import {
  Player,
  LevelData,
  Vector2D,
  Enemy,
  Coin,
  PowerUp,
  PowerUpType,
  ActivePowerUps,
  Checkpoint,
  CommanderAction,
  WeatherKind,
  PlayerSkin,
  ReplayData,
  ReplayFrame
} from '../types';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  GRAVITY,
  PLAYER_SPEED,
  SPEED_BOOST_MULTIPLIER,
  JUMP_FORCE,
  FRICTION,
  DAMAGE_IFRAMES_DURATION,
  ENEMY_DEFEAT_SCORE,
  POWERUP_COLLECT_SCORE,
  CHECKPOINT_SCORE,
  BOSS_HIT_SCORE,
  BOSS_DEFEAT_SCORE,
  SHAKE_DAMAGE,
  SHAKE_ENEMY_DEFEAT,
  SHAKE_BOSS_HIT,
  SHAKE_BOSS_SLAM,
  WEATHER_CYCLE_DURATION_MS,
  PLAYER_SKINS,
  COLORS
} from '../constants';
import { BossEnemy } from './BossEnemy';
import { triggerHaptic } from '../utils/haptics';
import { drawPlayerSprite } from '../utils/playerRenderer';

export { BossEnemy };

type SoundEffect =
  | 'jump'
  | 'coin'
  | 'powerup'
  | 'checkpoint'
  | 'enemyDefeat'
  | 'damage'
  | 'bossHit'
  | 'bossSlam'
  | 'bossDefeat';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  drag: number;
  gravity: number;
}

interface ExplosionRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface TrailGhost {
  x: number;
  y: number;
  alpha: number;
  facing: 'left' | 'right';
}

interface ThrusterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  coreColor: string;
  life: number;
  maxLife: number;
}

interface ThrusterRibbonPoint {
  x: number;
  y: number;
  alpha: number;
  color: string;
}

interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  color: string;
  life: number;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  length: number;
  angle: number;
  spin: number;
  alpha: number;
  color: string;
  kind: WeatherKind;
}

interface GameEngineProps {
  level: LevelData;
  initialScore: number;
  initialLives: number;
  isPaused: boolean;
  voiceEnabled: boolean;
  thrusterTrailEnabled: boolean;
  hapticsEnabled: boolean;
  playerSkin?: PlayerSkin;
  replayData?: ReplayData;
  replaySpeed?: 1 | 2;
  touchControlsRef: React.MutableRefObject<{ left: boolean; right: boolean; jump: boolean }>;
  commandQueueRef: React.MutableRefObject<CommanderAction | null>;
  onGameOver: (score: number) => void;
  onLevelWin: (score: number, elapsedMs: number, livesLostInLevel: number, replayFrames?: ReplayFrame[]) => void;
  onBossWin?: (score: number, elapsedMs: number, livesLostInLevel: number, replayFrames?: ReplayFrame[]) => void;
  onScoreChange: (score: number) => void;
  onLivesChange: (lives: number) => void;
  onTimeChange?: (elapsedMs: number) => void;
  onPowerUpsChange?: (powerUps: ActivePowerUps) => void;
  onEnemyDefeated?: () => void;
  onCoinCollected?: () => void;
  onPowerUpCollected?: () => void;
  onTacticalHintChange?: (hint: string) => void;
  onDirectiveChange?: (label: string | null) => void;
  onReplayProgress?: (progress: { currentFrame: number; totalFrames: number; finished: boolean; elapsedMs: number }) => void;
  onReplayFinished?: () => void;
}

const GameEngine: React.FC<GameEngineProps> = ({
  level,
  initialScore,
  initialLives,
  isPaused,
  voiceEnabled,
  thrusterTrailEnabled,
  hapticsEnabled,
  playerSkin = PLAYER_SKINS[0],
  replayData,
  replaySpeed = 1,
  touchControlsRef,
  commandQueueRef,
  onGameOver,
  onLevelWin,
  onBossWin,
  onScoreChange,
  onLivesChange,
  onTimeChange,
  onPowerUpsChange,
  onEnemyDefeated,
  onCoinCollected,
  onPowerUpCollected,
  onTacticalHintChange,
  onDirectiveChange,
  onReplayProgress,
  onReplayFinished
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isPausedRef = useRef<boolean>(isPaused);
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  const thrusterTrailEnabledRef = useRef<boolean>(thrusterTrailEnabled);
  const hapticsEnabledRef = useRef<boolean>(hapticsEnabled);
  const playerSkinRef = useRef<PlayerSkin>(playerSkin);
  const replayDataRef = useRef<ReplayData | undefined>(replayData);
  const replaySpeedRef = useRef<1 | 2>(replaySpeed);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
    if (!voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [voiceEnabled]);

  useEffect(() => {
    thrusterTrailEnabledRef.current = thrusterTrailEnabled;
    if (!thrusterTrailEnabled) {
      thrusterTrailRef.current = [];
      thrusterRibbonRef.current = [];
      trailRef.current = [];
    }
  }, [thrusterTrailEnabled]);

  useEffect(() => {
    hapticsEnabledRef.current = hapticsEnabled;
  }, [hapticsEnabled]);

  useEffect(() => {
    playerSkinRef.current = playerSkin;
  }, [playerSkin]);

  useEffect(() => {
    replayDataRef.current = replayData;
  }, [replayData]);

  useEffect(() => {
    replaySpeedRef.current = replaySpeed;
  }, [replaySpeed]);

  const playerRef = useRef<Player>({
    id: 'player',
    pos: { ...level.playerStart },
    vel: { x: 0, y: 0 },
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    color: COLORS.PLAYER,
    speed: PLAYER_SPEED,
    jumpForce: JUMP_FORCE,
    isOnGround: false,
    score: initialScore,
    lives: initialLives,
    facing: 'right'
  });

  const enemiesRef = useRef<Enemy[]>(
    level.enemies.map(e => ({
      ...e,
      variant: e.variant ?? 'patrol',
      aiState: 'patrol',
      aiTimer: e.variant === 'turret' ? e.fireInterval ?? 120 : 0,
      facing: e.vel.x >= 0 ? 'right' : 'left',
      pos: { ...e.pos },
      vel: { ...e.vel },
      startPos: { ...e.pos },
      defeated: false
    }))
  );
  const enemyProjectilesRef = useRef<EnemyProjectile[]>([]);
  const coinsRef = useRef<Coin[]>(
    level.coins.map(c => ({ ...c, pos: { ...c.pos }, collected: false }))
  );
  const powerUpsRef = useRef<PowerUp[]>(
    level.powerUps.map(p => ({ ...p, pos: { ...p.pos }, collected: false }))
  );
  const checkpointsRef = useRef<Checkpoint[]>(
    level.checkpoints.map(cp => ({ ...cp, pos: { ...cp.pos }, activated: false }))
  );
  const bossRef = useRef<BossEnemy | null>(level.boss ? new BossEnemy(level.boss) : null);
  const respawnPosRef = useRef<Vector2D>({ ...level.playerStart });
  const activeCheckpointIdRef = useRef<string | null>(null);
  const cameraRef = useRef<Vector2D>({ x: 0, y: 0 });

  // Screen shake & hit flash state
  const shakeRef = useRef<{ intensity: number; duration: number; maxDuration: number }>({
    intensity: 0,
    duration: 0,
    maxDuration: 1
  });
  const damageFlashRef = useRef<number>(0);

  // Power-up and invincibility frame timers (deterministic simulation clock timestamps in ms)
  const timersRef = useRef<{
    speedUntil: number;
    invincibleUntil: number;
    damageImmuneUntil: number;
  }>({
    speedUntil: -1,
    invincibleUntil: -1,
    damageImmuneUntil: -1
  });

  const particlesRef = useRef<Particle[]>([]);
  const ringsRef = useRef<ExplosionRing[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const trailRef = useRef<TrailGhost[]>([]);
  const thrusterTrailRef = useRef<ThrusterParticle[]>([]);
  const thrusterRibbonRef = useRef<ThrusterRibbonPoint[]>([]);
  const weatherParticlesRef = useRef<WeatherParticle[]>([]);
  const weatherIndexRef = useRef<number>(0);
  const weatherTimerMsRef = useRef<number>(0);
  const weatherFlashRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const lastSyncedHudRef = useRef<{ speedBucket: number; invBucket: number; timeBucket: number }>({
    speedBucket: 0,
    invBucket: 0,
    timeBucket: 0
  });
  const simTimeMsRef = useRef<number>(0);
  const elapsedMsRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(performance.now());
  const livesLostInLevelRef = useRef<number>(0);
  const directiveRef = useRef<'LEFT' | 'RIGHT' | 'SEEK_POWERUP' | null>(null);
  const jumpBufferRef = useRef<number>(-1);
  const lastHintRef = useRef<string>('');
  const recordedFramesRef = useRef<ReplayFrame[]>([]);
  const replayCursorRef = useRef<number>(0);
  const replayFinishedRef = useRef<boolean>(false);

  const speakVoice = useCallback((text: string, interrupt = false) => {
    if (!voiceEnabledRef.current) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (interrupt) {
        window.speechSynthesis.cancel();
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.08;
      utter.pitch = 1.02;
      utter.volume = 0.85;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors
    }
  }, []);

  // Reset level entities when level changes
  useEffect(() => {
    playerRef.current = {
      ...playerRef.current,
      pos: { ...level.playerStart },
      vel: { x: 0, y: 0 },
      isOnGround: false,
      score: initialScore,
      lives: initialLives,
      facing: 'right'
    };
    enemiesRef.current = level.enemies.map(e => ({
      ...e,
      variant: e.variant ?? 'patrol',
      aiState: 'patrol',
      aiTimer: e.variant === 'turret' ? e.fireInterval ?? 120 : 0,
      facing: e.vel.x >= 0 ? 'right' : 'left',
      pos: { ...e.pos },
      vel: { ...e.vel },
      startPos: { ...e.pos },
      defeated: false
    }));
    enemyProjectilesRef.current = [];
    coinsRef.current = level.coins.map(c => ({
      ...c,
      pos: { ...c.pos },
      collected: false
    }));
    powerUpsRef.current = level.powerUps.map(p => ({
      ...p,
      pos: { ...p.pos },
      collected: false
    }));
    checkpointsRef.current = level.checkpoints.map(cp => ({
      ...cp,
      pos: { ...cp.pos },
      activated: false
    }));
    bossRef.current = level.boss ? new BossEnemy(level.boss) : null;
    respawnPosRef.current = { ...level.playerStart };
    activeCheckpointIdRef.current = null;
    cameraRef.current = { x: 0, y: 0 };
    shakeRef.current = { intensity: 0, duration: 0, maxDuration: 1 };
    damageFlashRef.current = 0;
    timersRef.current = { speedUntil: -1, invincibleUntil: -1, damageImmuneUntil: -1 };
    particlesRef.current = [];
    ringsRef.current = [];
    floatingTextsRef.current = [];
    trailRef.current = [];
    thrusterTrailRef.current = [];
    thrusterRibbonRef.current = [];
    weatherParticlesRef.current = [];
    weatherIndexRef.current = 0;
    weatherTimerMsRef.current = 0;
    weatherFlashRef.current = 0;
    frameCountRef.current = 0;
    simTimeMsRef.current = 0;
    elapsedMsRef.current = 0;
    lastFrameTimeRef.current = performance.now();
    livesLostInLevelRef.current = 0;
    directiveRef.current = null;
    jumpBufferRef.current = -1;
    lastHintRef.current = '';
    recordedFramesRef.current = [];
    replayCursorRef.current = 0;
    replayFinishedRef.current = false;
    lastSyncedHudRef.current = { speedBucket: 0, invBucket: 0, timeBucket: 0 };
    onPowerUpsChange?.({ speedRemainingMs: 0, invincibilityRemainingMs: 0 });
    onTimeChange?.(0);
    onDirectiveChange?.(null);
    if (replayData) {
      onReplayProgress?.({
        currentFrame: 0,
        totalFrames: replayData.frames.length,
        finished: false,
        elapsedMs: 0,
      });
    } else {
      speakVoice(
        level.boss
          ? `Entering ${level.name}. Prepare to face ${level.boss.name}.`
          : `Sector ${level.id}: ${level.name}. Mission begin.`,
        true
      );
    }
  }, [level, replayData]);

  // Web Audio API Sound Effects Synthesizer
  const getAudioContext = useCallback((): AudioContext | null => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          audioCtxRef.current = new AudioCtx();
        }
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const playSound = useCallback(
    (type: SoundEffect) => {
      const ctx = getAudioContext();
      if (!ctx) return;

      const t = ctx.currentTime;

      const playTone = (
        oscType: OscillatorType,
        startFreq: number,
        endFreq: number,
        startTime: number,
        duration: number,
        peakGain = 0.12
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = oscType;
        osc.frequency.setValueAtTime(Math.max(20, startFreq), startTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.02);
      };

      switch (type) {
        case 'jump':
          playTone('square', 210, 520, t, 0.13, 0.09);
          break;
        case 'coin':
          playTone('square', 987.77, 987.77, t, 0.06, 0.08);
          playTone('square', 1318.51, 1318.51, t + 0.06, 0.12, 0.09);
          break;
        case 'powerup':
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            playTone('triangle', freq, freq * 1.03, t + i * 0.06, 0.11, 0.13);
          });
          break;
        case 'checkpoint':
          [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
            playTone('sine', freq, freq, t + i * 0.055, 0.14, 0.12);
          });
          break;
        case 'enemyDefeat':
          playTone('sawtooth', 320, 75, t, 0.16, 0.12);
          playTone('square', 480, 180, t + 0.02, 0.1, 0.07);
          break;
        case 'damage':
          playTone('sawtooth', 220, 58, t, 0.28, 0.15);
          playTone('square', 150, 45, t + 0.04, 0.24, 0.11);
          break;
        case 'bossHit':
          playTone('sawtooth', 190, 52, t, 0.22, 0.16);
          playTone('square', 540, 260, t, 0.14, 0.1);
          break;
        case 'bossSlam':
          playTone('triangle', 120, 34, t, 0.24, 0.2);
          break;
        case 'bossDefeat':
          playTone('sawtooth', 180, 36, t, 0.45, 0.18);
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            playTone('square', freq, freq, t + 0.25 + i * 0.11, 0.24, 0.11);
          });
          break;
      }
    },
    [getAudioContext]
  );

  // Close AudioContext on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Handle Key Events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      getAudioContext();
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [getAudioContext]);

  const triggerShake = (intensity: number, duration: number) => {
    const current = shakeRef.current;
    if (current.duration <= 0 || intensity >= current.intensity) {
      shakeRef.current = { intensity, duration, maxDuration: duration };
    }
  };

  const spawnParticles = (x: number, y: number, color: string, count: number) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 2 + Math.random() * 4;
      const maxLife = 16 + Math.floor(Math.random() * 12);
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 3 + Math.random() * 3,
        color,
        life: maxLife,
        maxLife,
        drag: 0.97,
        gravity: 0.14
      });
    }
  };

  const spawnExplosion = (
    x: number,
    y: number,
    palette: string[],
    count: number,
    ringColor: string,
    maxRingRadius = 44
  ) => {
    // Expanding shockwave ring
    ringsRef.current.push({
      x,
      y,
      radius: 4,
      maxRadius: maxRingRadius,
      color: ringColor,
      life: 16,
      maxLife: 16
    });

    // Multi-layered sparks and shards
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const isFastSpark = i % 2 === 0;
      const speed = isFastSpark ? 3.5 + Math.random() * 5 : 1.5 + Math.random() * 3;
      const maxLife = isFastSpark ? 18 + Math.floor(Math.random() * 10) : 24 + Math.floor(Math.random() * 14);
      const color = palette[i % palette.length];
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isFastSpark ? 0.8 : 2.2),
        size: isFastSpark ? 2.5 + Math.random() * 2.5 : 4 + Math.random() * 4,
        color,
        life: maxLife,
        maxLife,
        drag: isFastSpark ? 0.94 : 0.97,
        gravity: isFastSpark ? 0.06 : 0.18
      });
    }
  };

  const spawnFloatingText = (x: number, y: number, text: string, color: string) => {
    floatingTextsRef.current.push({
      x,
      y,
      text,
      color,
      life: 42,
      maxLife: 42
    });
  };

  const rectIntersect = (
    r1: { pos: Vector2D; width: number; height: number },
    r2: { pos: Vector2D; width: number; height: number }
  ) => {
    return !(
      r2.pos.x >= r1.pos.x + r1.width ||
      r2.pos.x + r2.width <= r1.pos.x ||
      r2.pos.y >= r1.pos.y + r1.height ||
      r2.pos.y + r2.height <= r1.pos.y
    );
  };

  const render = (now: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const camX = cameraRef.current.x;
    const camY = cameraRef.current.y;

    // Clear full canvas BEFORE applying shake transform so borders never show gaps
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();
    if (shakeRef.current.duration > 0) {
      const progress = shakeRef.current.duration / shakeRef.current.maxDuration;
      const magnitude = shakeRef.current.intensity * progress;
      const offsetX = (Math.random() * 2 - 1) * magnitude;
      const offsetY = (Math.random() * 2 - 1) * magnitude;
      ctx.translate(offsetX, offsetY);
    }

    // 3D Deep Space Perspective Backdrop & Horizon Grid
    const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    skyGrad.addColorStop(0, '#060918');
    skyGrad.addColorStop(0.55, '#0f172a');
    skyGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 3D Perspective Grid Floor (Receding to horizon)
    const horizonY = CANVAS_HEIGHT * 0.62;
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    const vanishX = CANVAS_WIDTH / 2 - (camX * 0.08) % 60;
    for (let i = -12; i <= 12; i++) {
      ctx.beginPath();
      ctx.moveTo(vanishX + i * 24, horizonY);
      ctx.lineTo(vanishX + i * 135, CANVAS_HEIGHT + 20);
      ctx.stroke();
    }
    for (let row = 0; row < 7; row++) {
      const t = Math.pow((row + 1) / 7, 1.7);
      const gy = horizonY + t * (CANVAS_HEIGHT - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(CANVAS_WIDTH, gy);
      ctx.stroke();
    }
    ctx.restore();

    // 3D Distant Monoliths (Parallax depth pillars)
    for (let i = 0; i < 10; i++) {
      const mx = ((i * 290) - camX * 0.22) % (CANVAS_WIDTH + 320);
      const drawX = mx < -100 ? mx + CANVAS_WIDTH + 320 : mx;
      const mh = 110 + (i % 3) * 55;
      const my = horizonY - mh + 35;
      ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.fillRect(drawX, my, 44, mh);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
      ctx.fillRect(drawX + 44, my - 8, 12, mh);
    }

    // Parallax Depth Stars
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 65; i++) {
      const x = ((i * 1234) % (level.width * 2)) - camX * 0.4;
      const y = ((i * 5678) % level.height) - camY * 0.3;
      if (x >= -10 && x <= CANVAS_WIDTH + 10 && y >= -10 && y <= CANVAS_HEIGHT + 10) {
        ctx.globalAlpha = i % 3 === 0 ? 0.85 : 0.4;
        const starSize = i % 4 === 0 ? 3 : 2;
        ctx.fillRect(x, y, starSize, starSize);
      }
    }
    ctx.globalAlpha = 1;

    // 3D Extruded Platforms
    const depthX = 10;
    const depthY = 8;
    level.platforms.forEach(p => {
      const px = p.pos.x - camX;
      const py = p.pos.y - camY;

      // Drop shadow beneath platform
      ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
      ctx.fillRect(px + 6, py + p.height + 4, p.width, 8);

      // Top 3D bevel face
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + depthX, py - depthY);
      ctx.lineTo(px + p.width + depthX, py - depthY);
      ctx.lineTo(px + p.width, py);
      ctx.closePath();
      ctx.fill();

      // Right 3D side face
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(px + p.width, py);
      ctx.lineTo(px + p.width + depthX, py - depthY);
      ctx.lineTo(px + p.width + depthX, py + p.height - depthY);
      ctx.lineTo(px + p.width, py + p.height);
      ctx.closePath();
      ctx.fill();

      // Front face
      ctx.fillStyle = COLORS.PLATFORM;
      ctx.fillRect(px, py, p.width, p.height);

      // Specular neon rim
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px, py, p.width, p.height);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(px, py, p.width, 3);
    });

    // 3D Goal Portal (only active on non-boss levels; boss level wins upon defeating the boss)
    if (!level.boss) {
      const gx = level.goal.pos.x - camX;
      const gy = level.goal.pos.y - camY;
      ctx.save();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.fillRect(gx - 6, gy - 6, level.goal.width + 12, level.goal.height + 12);
      // 3D side
      ctx.fillStyle = '#047857';
      ctx.beginPath();
      ctx.moveTo(gx + level.goal.width, gy);
      ctx.lineTo(gx + level.goal.width + 10, gy - 8);
      ctx.lineTo(gx + level.goal.width + 10, gy + level.goal.height - 8);
      ctx.lineTo(gx + level.goal.width, gy + level.goal.height);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.GOAL;
      ctx.fillRect(gx, gy, level.goal.width, level.goal.height);
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 3;
      ctx.strokeRect(gx, gy, level.goal.width, level.goal.height);
      ctx.restore();
    }

    // Arena containment barrier when Boss is active
    if (level.boss && bossRef.current?.active && bossRef.current.state !== 'DEFEATED') {
      const barrierX = level.boss.arenaMinX - 40 - camX;
      ctx.save();
      ctx.globalAlpha = 0.45 + Math.sin(now * 0.015) * 0.2;
      ctx.fillStyle = bossRef.current.getStageColor();
      ctx.fillRect(barrierX - 2, 0, 4, CANVAS_HEIGHT);
      ctx.restore();
    }

    // Checkpoints
    checkpointsRef.current.forEach((cp, idx) => {
      const x = cp.pos.x - camX;
      const y = cp.pos.y - camY;
      const isCurrentSpawn = activeCheckpointIdRef.current === cp.id;
      const flagColor = cp.activated ? COLORS.CHECKPOINT_ACTIVE : COLORS.CHECKPOINT_INACTIVE;

      ctx.save();
      if (cp.activated) {
        const glowAlpha = isCurrentSpawn ? 0.25 + Math.sin(now * 0.008 + idx) * 0.1 : 0.15;
        ctx.globalAlpha = glowAlpha;
        ctx.fillStyle = COLORS.CHECKPOINT_ACTIVE;
        ctx.beginPath();
        ctx.arc(x + 6, y + 14, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Base pedestal
      ctx.fillStyle = '#475569';
      ctx.fillRect(x, y + cp.height - 8, 16, 8);

      // Flag pole
      ctx.fillStyle = cp.activated ? '#e2e8f0' : '#94a3b8';
      ctx.fillRect(x + 6, y + 4, 4, cp.height - 12);

      // Pole finial orb
      ctx.fillStyle = cp.activated ? '#4ade80' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(x + 8, y + 4, 4, 0, Math.PI * 2);
      ctx.fill();

      // Waving pennant flag
      const wave = cp.activated ? Math.sin(now * 0.01 + idx) * 3 : 0;
      ctx.fillStyle = flagColor;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 7);
      ctx.lineTo(x + cp.width + 4, y + 14 + wave);
      ctx.lineTo(x + 10, y + 23);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = cp.activated ? '#dcfce7' : '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });

    // 3D Rotating Coins
    coinsRef.current.forEach((c, idx) => {
      if (!c.collected) {
        const cx = c.pos.x - camX + c.width / 2;
        const cy = c.pos.y - camY + c.height / 2 + Math.sin(now * 0.005 + idx) * 2.5;
        const spin = Math.max(0.28, Math.abs(Math.cos(now * 0.005 + idx)));
        const r = c.width / 2;

        ctx.save();
        // Coin 3D edge thickness
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.ellipse(cx + 2, cy, r * spin, r, 0, 0, Math.PI * 2);
        ctx.fill();

        // Coin front face
        ctx.fillStyle = COLORS.COIN;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * spin, r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    });

    // 3D Shaded Power-Ups
    powerUpsRef.current.forEach((pu, idx) => {
      if (pu.collected) return;
      const bobY = Math.sin(now * 0.006 + idx * 1.5) * 4;
      const cx = pu.pos.x - camX + pu.width / 2;
      const cy = pu.pos.y - camY + pu.height / 2 + bobY;
      const radius = pu.width / 2;

      ctx.save();
      // 3D Orbiting Ring
      const pulse = 1 + Math.sin(now * 0.008 + idx) * 0.15;
      ctx.strokeStyle = pu.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * 1.55 * pulse, radius * 0.55, Math.sin(now * 0.003 + idx) * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (pu.type === PowerUpType.SPEED) {
        const grad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, radius);
        grad.addColorStop(0, '#a5f3fc');
        grad.addColorStop(1, COLORS.POWERUP_SPEED);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cffafe';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx + 2, cy - 7);
        ctx.lineTo(cx - 5, cy + 1);
        ctx.lineTo(cx, cy + 1);
        ctx.lineTo(cx - 2, cy + 7);
        ctx.lineTo(cx + 5, cy - 1);
        ctx.lineTo(cx, cy - 1);
        ctx.closePath();
        ctx.fill();
      } else {
        const grad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, radius);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(1, COLORS.POWERUP_INVINCIBILITY);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 7);
        ctx.lineTo(cx + 2.5, cy - 2.5);
        ctx.lineTo(cx + 7, cy);
        ctx.lineTo(cx + 2.5, cy + 2.5);
        ctx.lineTo(cx, cy + 7);
        ctx.lineTo(cx - 2.5, cy + 2.5);
        ctx.lineTo(cx - 7, cy);
        ctx.lineTo(cx - 2.5, cy - 2.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });

    // 3D Extruded Enemies (Patrol, Flying Drone, Charger, Stationary Turret)
    const pCenterForEnemies = playerRef.current.pos.x + playerRef.current.width / 2;
    const pCenterYForEnemies = playerRef.current.pos.y + playerRef.current.height / 2;
    enemiesRef.current.forEach((e, idx) => {
      if (e.defeated) return;
      const ex = e.pos.x - camX;
      const ey = e.pos.y - camY;
      const variant = e.variant ?? 'patrol';

      if (variant === 'flying') {
        // Hover Drone: winged 3D hull + spinning thruster + glowing sensor eye
        const wingFlap = Math.sin(now * 0.025 + idx) * 4;
        ctx.save();
        // Thruster exhaust cone
        ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
        ctx.beginPath();
        ctx.moveTo(ex + e.width * 0.3, ey + e.height);
        ctx.lineTo(ex + e.width * 0.7, ey + e.height);
        ctx.lineTo(ex + e.width * 0.5, ey + e.height + 9 + Math.sin(now * 0.05) * 3);
        ctx.closePath();
        ctx.fill();

        // Wings
        ctx.fillStyle = '#0891b2';
        ctx.fillRect(ex - 7, ey + 7 + wingFlap * 0.4, 9, 6);
        ctx.fillRect(ex + e.width - 2, ey + 7 - wingFlap * 0.4, 9, 6);

        // 3D Top bevel
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.moveTo(ex + 4, ey);
        ctx.lineTo(ex + 10, ey - 5);
        ctx.lineTo(ex + e.width + 2, ey - 5);
        ctx.lineTo(ex + e.width - 4, ey);
        ctx.closePath();
        ctx.fill();

        // Drone Chassis
        ctx.fillStyle = COLORS.ENEMY_FLYING;
        ctx.fillRect(ex, ey, e.width, e.height);
        ctx.strokeStyle = '#cffafe';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ex, ey, e.width, e.height);

        // Sensor core eye
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(ex + 7, ey + 8, e.width - 14, 10);
        const eyeShift = pCenterForEnemies >= e.pos.x + e.width / 2 ? 3 : -3;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ex + e.width / 2 - 4 + eyeShift, ey + 10, 8, 6);
        ctx.restore();
      } else if (variant === 'charger') {
        // Charging Ground Unit: armored orange/crimson hull + front ram horns + windup telegraph
        const isWindup = e.aiState === 'windup';
        const isCharging = e.aiState === 'charge';
        const facingRight = (e.facing ?? (e.vel.x >= 0 ? 'right' : 'left')) === 'right';
        ctx.save();
        if (isWindup) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(ex - 4, ey - 4, e.width + 8, e.height + 8);
        }
        // Top bevel
        ctx.fillStyle = '#fdba74';
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + 6, ey - 5);
        ctx.lineTo(ex + e.width + 6, ey - 5);
        ctx.lineTo(ex + e.width, ey);
        ctx.closePath();
        ctx.fill();
        // Side bevel
        ctx.fillStyle = '#9a3412';
        ctx.beginPath();
        ctx.moveTo(ex + e.width, ey);
        ctx.lineTo(ex + e.width + 6, ey - 5);
        ctx.lineTo(ex + e.width + 6, ey + e.height - 5);
        ctx.lineTo(ex + e.width, ey + e.height);
        ctx.closePath();
        ctx.fill();
        // Main armored body
        ctx.fillStyle = isCharging ? '#ef4444' : COLORS.ENEMY_CHARGER;
        ctx.fillRect(ex, ey, e.width, e.height);
        // Front ramming bumper / horns
        ctx.fillStyle = '#fef08a';
        if (facingRight) {
          ctx.fillRect(ex + e.width - 2, ey + 6, 6, 6);
          ctx.fillRect(ex + e.width - 2, ey + e.height - 12, 6, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex + e.width - 14, ey + 8, 8, 6);
        } else {
          ctx.fillRect(ex - 4, ey + 6, 6, 6);
          ctx.fillRect(ex - 4, ey + e.height - 12, 6, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex + 6, ey + 8, 8, 6);
        }
        ctx.restore();
      } else if (variant === 'turret') {
        // Stationary Plasma Turret: 3D base + aiming cannon barrel + charge telegraph
        const cx = ex + e.width / 2;
        const cy = ey + e.height * 0.45;
        const aimAngle = Math.atan2(
          pCenterYForEnemies - (e.pos.y + e.height * 0.45),
          pCenterForEnemies - (e.pos.x + e.width / 2)
        );
        const isAboutToFire = (e.aiTimer ?? 99) <= 22;

        ctx.save();
        // Pedestal base
        ctx.fillStyle = '#334155';
        ctx.fillRect(ex + 2, ey + e.height - 10, e.width - 4, 10);
        // Body top bevel
        ctx.fillStyle = '#d8b4fe';
        ctx.beginPath();
        ctx.moveTo(ex + 4, ey + 4);
        ctx.lineTo(ex + 9, ey - 1);
        ctx.lineTo(ex + e.width + 1, ey - 1);
        ctx.lineTo(ex + e.width - 4, ey + 4);
        ctx.closePath();
        ctx.fill();
        // Main turret housing
        ctx.fillStyle = COLORS.ENEMY_TURRET;
        ctx.fillRect(ex + 4, ey + 4, e.width - 8, e.height - 12);
        // Rotating barrel
        ctx.translate(cx, cy);
        ctx.rotate(aimAngle);
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(0, -4, 20, 8);
        ctx.fillStyle = isAboutToFire ? '#fde047' : '#e879f9';
        ctx.fillRect(14, -3, 6, 6);
        ctx.restore();
      } else {
        // Classic Patrol Bot
        ctx.fillStyle = '#fca5a5';
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + 6, ey - 5);
        ctx.lineTo(ex + e.width + 6, ey - 5);
        ctx.lineTo(ex + e.width, ey);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.moveTo(ex + e.width, ey);
        ctx.lineTo(ex + e.width + 6, ey - 5);
        ctx.lineTo(ex + e.width + 6, ey + e.height - 5);
        ctx.lineTo(ex + e.width, ey + e.height);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = COLORS.ENEMY;
        ctx.fillRect(ex, ey, e.width, e.height);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex + 4, ey + 8, 6, 6);
        ctx.fillRect(ex + e.width - 10, ey + 8, 6, 6);
      }
    });

    // Stationary Turret Projectiles
    enemyProjectilesRef.current.forEach(proj => {
      const prx = proj.x - camX + proj.width / 2;
      const pry = proj.y - camY + proj.height / 2;
      ctx.save();
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.arc(prx, pry, proj.width / 2 + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(prx, pry, proj.width / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Dynamic Thruster Particle Trail & Speed Boost Ghost Trail (Canvas API)
    if (thrusterTrailEnabledRef.current) {
      // Tapered energy ribbon wake
      const ribbon = thrusterRibbonRef.current;
      if (ribbon.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < ribbon.length; i++) {
          const prevPt = ribbon[i - 1];
          const currPt = ribbon[i];
          const ratio = i / ribbon.length;
          ctx.globalAlpha = currPt.alpha * 0.45 * ratio;
          ctx.strokeStyle = currPt.color;
          ctx.lineWidth = 2 + ratio * 7;
          ctx.beginPath();
          ctx.moveTo(prevPt.x - camX, prevPt.y - camY);
          ctx.lineTo(currPt.x - camX, currPt.y - camY);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Thruster plasma exhaust particles
      if (thrusterTrailRef.current.length > 0) {
        ctx.save();
        for (const tp of thrusterTrailRef.current) {
          const tAlpha = Math.max(0, tp.life / tp.maxLife);
          const tx = tp.x - camX;
          const ty = tp.y - camY;
          const curRadius = Math.max(1.2, tp.radius * (0.4 + 0.6 * tAlpha));

          ctx.globalAlpha = tAlpha * 0.55;
          ctx.fillStyle = tp.color;
          ctx.beginPath();
          ctx.arc(tx, ty, curRadius * 1.45, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = tAlpha * 0.9;
          ctx.fillStyle = tp.coreColor;
          ctx.beginPath();
          ctx.arc(tx, ty, curRadius * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Speed boost motion afterimages
      trailRef.current.forEach(ghost => {
        ctx.save();
        ctx.globalAlpha = ghost.alpha * 0.45;
        ctx.fillStyle = playerSkinRef.current.thrusterColor;
        ctx.fillRect(ghost.x - camX, ghost.y - camY, PLAYER_WIDTH, PLAYER_HEIGHT);
        ctx.restore();
      });
    }

    // 3D Extruded Player + Ground Shadow (dynamic skin sprite)
    const player = playerRef.current;
    const px = player.pos.x - camX;
    const py = player.pos.y - camY;
    const hasSpeedBoost = now < timersRef.current.speedUntil;
    const hasPowerUpInvincibility = now < timersRef.current.invincibleUntil;
    const hasDamageIFrames = now < timersRef.current.damageImmuneUntil;

    // Ground shadow cast onto nearest platform underneath player
    let shadowY: number | null = null;
    for (const plat of level.platforms) {
      if (
        player.pos.x + player.width > plat.pos.x &&
        player.pos.x < plat.pos.x + plat.width &&
        plat.pos.y >= player.pos.y + player.height - 2
      ) {
        if (shadowY === null || plat.pos.y < shadowY) {
          shadowY = plat.pos.y;
        }
      }
    }
    if (shadowY !== null) {
      const dist = Math.max(0, shadowY - (player.pos.y + player.height));
      const scale = Math.max(0.35, 1 - dist / 260);
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
      ctx.beginPath();
      ctx.ellipse(
        px + player.width / 2,
        shadowY - camY - 2,
        (player.width * 0.55) * scale,
        5 * scale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    drawPlayerSprite({
      ctx,
      x: px,
      y: py,
      width: player.width,
      height: player.height,
      facing: player.facing,
      skin: playerSkinRef.current,
      now,
      hasSpeedBoost,
      hasPowerUpInvincibility,
      hasDamageIFrames,
    });

    // Explosion Shockwave Rings
    ringsRef.current.forEach(ring => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, (ring.life / ring.maxLife) * 0.85);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 3 * (ring.life / ring.maxLife) + 1;
      ctx.beginPath();
      ctx.arc(ring.x - camX, ring.y - camY, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Particles
    particlesRef.current.forEach(pt => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - camX - pt.size / 2, pt.y - camY - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    });

    // Boss Enemy
    if (bossRef.current) {
      bossRef.current.render(ctx, camX, camY, now, player.pos.x + player.width / 2);
    }

    // Floating Popup Texts
    floatingTextsRef.current.forEach(ft => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(ft.text, ft.x - camX + 1, ft.y - camY + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x - camX, ft.y - camY);
      ctx.restore();
    });

    ctx.restore();

    // Dynamic Weather Particles (screen-space overlay)
    if (weatherParticlesRef.current.length > 0) {
      ctx.save();
      for (const wp of weatherParticlesRef.current) {
        ctx.globalAlpha = wp.alpha;
        if (wp.kind === 'rain' || wp.kind === 'storm') {
          ctx.strokeStyle = wp.color;
          ctx.lineWidth = wp.kind === 'storm' ? 1.8 : 1.3;
          ctx.beginPath();
          ctx.moveTo(wp.x, wp.y);
          ctx.lineTo(wp.x + wp.vx * 1.1, wp.y + wp.length);
          ctx.stroke();
        } else if (wp.kind === 'debris') {
          ctx.save();
          ctx.translate(wp.x, wp.y);
          ctx.rotate(wp.angle);
          ctx.fillStyle = wp.color;
          ctx.fillRect(-wp.size / 2, -wp.size / 2, wp.size, wp.size * 0.75);
          ctx.restore();
        } else if (wp.kind === 'snow') {
          ctx.fillStyle = wp.color;
          ctx.beginPath();
          ctx.arc(wp.x, wp.y, wp.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Subtle Storm Lightning Flash
    if (weatherFlashRef.current > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(186, 230, 253, ${weatherFlashRef.current})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }

    // Subtle Canvas Weather Badge (top-left)
    const weatherCycle: WeatherKind[] = level.weatherCycle?.length
      ? level.weatherCycle
      : ['rain', 'debris', 'clear'];
    const currentWeather = weatherCycle[weatherIndexRef.current % weatherCycle.length];
    const weatherLabelMap: Record<WeatherKind, string> = {
      clear: 'CLEAR SKY',
      rain: 'ION RAIN',
      debris: 'SPACE DEBRIS',
      snow: 'CRYO DRIFT',
      storm: 'ION STORM',
    };
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(10, 10, 152, 22);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, 152, 22);
    ctx.font = 'bold 8px "Press Start 2P", monospace';
    ctx.fillStyle = currentWeather === 'storm' ? '#fde047' : '#7dd3fc';
    ctx.textAlign = 'left';
    ctx.fillText(`WX: ${weatherLabelMap[currentWeather]}`, 18, 25);
    ctx.restore();

    // Replay Viewer Badge (top-right)
    if (replayDataRef.current) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(CANVAS_WIDTH - 178, 10, 168, 22);
      ctx.strokeStyle = replayFinishedRef.current
        ? 'rgba(52, 211, 153, 0.7)'
        : 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(CANVAS_WIDTH - 178, 10, 168, 22);
      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.fillStyle = replayFinishedRef.current ? '#6ee7b7' : '#fde047';
      ctx.textAlign = 'right';
      ctx.fillText(
        replayFinishedRef.current
          ? 'REPLAY COMPLETE'
          : `REPLAY · ${replaySpeedRef.current}X`,
        CANVAS_WIDTH - 18,
        25
      );
      ctx.restore();
    }

    // Boss Health Bar (rendered outside shake transform at bottom of canvas)
    if (bossRef.current) {
      bossRef.current.renderHealthBar(ctx);
    }

    // Damage screen vignette flash
    if (damageFlashRef.current > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${damageFlashRef.current * 0.28})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }
  };

  const stepSimulation = useCallback(
    (
      dt: number,
      moveLeft: boolean,
      moveRight: boolean,
      triggerJump: boolean,
      isReplay: boolean
    ): 'CONTINUE' | 'ENDED' => {
      simTimeMsRef.current += dt;
      const now = simTimeMsRef.current;
      elapsedMsRef.current += dt;
      frameCountRef.current += 1;
      const player = playerRef.current;

      const hasSpeedBoost = now < timersRef.current.speedUntil;
      const hasPowerUpInvincibility = now < timersRef.current.invincibleUntil;
      const isInvincible = hasPowerUpInvincibility || now < timersRef.current.damageImmuneUntil;
      const activeSpeed = hasSpeedBoost ? PLAYER_SPEED * SPEED_BOOST_MULTIPLIER : PLAYER_SPEED;

      // 1. Inputs
      if (moveLeft) {
        player.vel.x = -activeSpeed;
        player.facing = 'left';
      } else if (moveRight) {
        player.vel.x = activeSpeed;
        player.facing = 'right';
      } else {
        player.vel.x *= FRICTION;
      }

      if (triggerJump && player.isOnGround) {
        player.vel.y = player.jumpForce;
        player.isOnGround = false;
        jumpBufferRef.current = -1;
        playSound('jump');
        if (!isReplay) {
          triggerHaptic('jump', hapticsEnabledRef.current);
        }
      }

      // 2. Gravity
      player.vel.y += GRAVITY;

      // 3. Movement & Collisions (Vertical first)
      const prevBottom = player.pos.y + player.height;
      player.pos.y += player.vel.y;
      player.isOnGround = false;

      for (const plat of level.platforms) {
        if (rectIntersect(player, plat)) {
          if (player.vel.y > 0) {
            player.pos.y = plat.pos.y - player.height;
            player.vel.y = 0;
            player.isOnGround = true;
          } else if (player.vel.y < 0) {
            player.pos.y = plat.pos.y + plat.height;
            player.vel.y = 0;
          }
        }
      }

      // 4. Movement & Collisions (Horizontal)
      player.pos.x += player.vel.x;
      for (const plat of level.platforms) {
        if (rectIntersect(player, plat)) {
          if (player.vel.x > 0) {
            player.pos.x = plat.pos.x - player.width;
            player.vel.x = 0;
          } else if (player.vel.x < 0) {
            player.pos.x = plat.pos.x + plat.width;
            player.vel.x = 0;
          }
        }
      }

      // Dynamic Thruster Particle Trail & Speed boost motion trail update
      if (thrusterTrailEnabledRef.current) {
        const skin = playerSkinRef.current;
        const speedMag = Math.hypot(player.vel.x, player.vel.y);
        const exhaustColor = hasPowerUpInvincibility
          ? '#c084fc'
          : hasSpeedBoost
            ? '#22d3ee'
            : skin.thrusterColor;
        const exhaustCore = hasPowerUpInvincibility
          ? '#fde047'
          : hasSpeedBoost
            ? '#a7f3d0'
            : skin.thrusterCore;

      if (speedMag > 0.75) {
        const nozzleX =
          player.facing === 'right' ? player.pos.x + 5 : player.pos.x + player.width - 5;
        const nozzleY = player.isOnGround
          ? player.pos.y + player.height * 0.72
          : player.pos.y + player.height - 4;

        thrusterRibbonRef.current.push({
          x: nozzleX,
          y: nozzleY,
          alpha: 0.95,
          color: exhaustColor
        });
        if (thrusterRibbonRef.current.length > 14) {
          thrusterRibbonRef.current.shift();
        }

        const emitCount = !player.isOnGround || hasSpeedBoost ? 2 : 1;
        for (let i = 0; i < emitCount; i++) {
          if (thrusterTrailRef.current.length >= 90) {
            thrusterTrailRef.current.shift();
          }
          const maxLife = 12 + Math.floor(Math.random() * 10);
          thrusterTrailRef.current.push({
            x: nozzleX + (Math.random() - 0.5) * 6,
            y: nozzleY + (Math.random() - 0.5) * 6,
            vx: -player.vel.x * 0.25 + (Math.random() - 0.5) * 1.1,
            vy: (!player.isOnGround && player.vel.y < 0 ? 1.4 : -player.vel.y * 0.12) + (Math.random() - 0.5) * 0.9,
            radius: hasSpeedBoost ? 4.8 : 3.6 + Math.random() * 1.6,
            color: exhaustColor,
            coreColor: exhaustCore,
            life: maxLife,
            maxLife
          });
        }
      }

      thrusterRibbonRef.current = thrusterRibbonRef.current
        .map(pt => ({ ...pt, alpha: pt.alpha - 0.08 }))
        .filter(pt => pt.alpha > 0.05);

      thrusterTrailRef.current = thrusterTrailRef.current
        .map(tp => ({
          ...tp,
          x: tp.x + tp.vx,
          y: tp.y + tp.vy,
          vx: tp.vx * 0.94,
          vy: tp.vy * 0.94,
          life: tp.life - 1
        }))
        .filter(tp => tp.life > 0);

      if (hasSpeedBoost && Math.abs(player.vel.x) > 1.5 && frameCountRef.current % 2 === 0) {
        trailRef.current.push({
          x: player.pos.x,
          y: player.pos.y,
          alpha: 0.9,
          facing: player.facing
        });
      }
      trailRef.current = trailRef.current
        .map(g => ({ ...g, alpha: g.alpha - 0.12 }))
        .filter(g => g.alpha > 0.05);
    } else if (
      thrusterTrailRef.current.length > 0 ||
      thrusterRibbonRef.current.length > 0 ||
      trailRef.current.length > 0
    ) {
      thrusterTrailRef.current = [];
      thrusterRibbonRef.current = [];
      trailRef.current = [];
    }

    // Level Boundaries (plus Boss Arena left containment once active)
    const minPlayerX =
      level.boss && bossRef.current?.active && bossRef.current.state !== 'DEFEATED'
        ? level.boss.arenaMinX - 40
        : 0;
    if (player.pos.x < minPlayerX) player.pos.x = minPlayerX;
    if (player.pos.x > level.width - player.width) player.pos.x = level.width - player.width;
    if (player.pos.y > level.height) {
      // Fell off map
      player.lives -= 1;
      livesLostInLevelRef.current += 1;
      onLivesChange(player.lives);
      playSound('damage');
      if (!isReplay) {
        triggerHaptic('damage', hapticsEnabledRef.current);
        speakVoice('Life lost!');
      }
      triggerShake(SHAKE_DAMAGE.intensity, SHAKE_DAMAGE.duration);
      damageFlashRef.current = 1;
      if (player.lives <= 0) {
        onPowerUpsChange?.({ speedRemainingMs: 0, invincibilityRemainingMs: 0 });
        if (!isReplay) {
          speakVoice('Mission failed!', true);
          onGameOver(player.score);
        }
        return 'ENDED';
      } else {
        player.pos = { ...respawnPosRef.current };
        player.vel = { x: 0, y: 0 };
        timersRef.current.damageImmuneUntil = now + DAMAGE_IFRAMES_DURATION;
        spawnParticles(
          player.pos.x + player.width / 2,
          player.pos.y + player.height / 2,
          '#60a5fa',
          12
        );
      }
    }

    // 5. Enemies update & combat/damage
    const playerCenterX = player.pos.x + player.width / 2;
    const playerCenterY = player.pos.y + player.height / 2;

    for (let idx = 0; idx < enemiesRef.current.length; idx++) {
      const enemy = enemiesRef.current[idx];
      if (enemy.defeated) continue;

      const variant = enemy.variant ?? 'patrol';
      const exCenter = enemy.pos.x + enemy.width / 2;
      const eyCenter = enemy.pos.y + enemy.height / 2;
      const dxToPlayer = playerCenterX - exCenter;
      const dyToPlayer = playerCenterY - eyCenter;
      const distToPlayer = Math.hypot(dxToPlayer, dyToPlayer);

      if (variant === 'flying') {
        enemy.pos.x += enemy.vel.x;
        if (enemy.pos.x > enemy.startPos.x + enemy.patrolRange) {
          enemy.pos.x = enemy.startPos.x + enemy.patrolRange;
          enemy.vel.x = -Math.abs(enemy.vel.x);
        } else if (enemy.pos.x < enemy.startPos.x - enemy.patrolRange) {
          enemy.pos.x = enemy.startPos.x - enemy.patrolRange;
          enemy.vel.x = Math.abs(enemy.vel.x);
        }
        enemy.facing = enemy.vel.x >= 0 ? 'right' : 'left';

        const amp = enemy.hoverAmplitude ?? 18;
        const baseHoverY = enemy.startPos.y + Math.sin(now * 0.0045 + idx) * amp;
        const swoopOffset =
          distToPlayer < 220
            ? Math.max(-24, Math.min(28, dyToPlayer * 0.18))
            : 0;
        const targetY = Math.max(
          enemy.startPos.y - amp - 24,
          Math.min(enemy.startPos.y + amp + 28, baseHoverY + swoopOffset)
        );
        enemy.pos.y += (targetY - enemy.pos.y) * 0.09;
      } else if (variant === 'charger') {
        const state = enemy.aiState ?? 'patrol';
        const timer = (enemy.aiTimer ?? 0) - 1;
        const minX = enemy.startPos.x - enemy.patrolRange;
        const maxX = enemy.startPos.x + enemy.patrolRange;

        if (state === 'patrol') {
          const baseSpeed = Math.max(1.6, Math.abs(enemy.vel.x) || 2);
          const dir = enemy.vel.x >= 0 ? 1 : -1;
          enemy.vel.x = dir * baseSpeed;
          enemy.pos.x += enemy.vel.x;
          if (enemy.pos.x >= maxX) {
            enemy.pos.x = maxX;
            enemy.vel.x = -baseSpeed;
          } else if (enemy.pos.x <= minX) {
            enemy.pos.x = minX;
            enemy.vel.x = baseSpeed;
          }
          enemy.facing = enemy.vel.x >= 0 ? 'right' : 'left';

          if (Math.abs(dxToPlayer) < 260 && Math.abs(dyToPlayer) < 64) {
            enemy.aiState = 'windup';
            enemy.aiTimer = 28;
            enemy.facing = dxToPlayer >= 0 ? 'right' : 'left';
          }
        } else if (state === 'windup') {
          enemy.facing = dxToPlayer >= 0 ? 'right' : 'left';
          enemy.aiTimer = timer;
          if (timer <= 0) {
            enemy.aiState = 'charge';
            enemy.aiTimer = 42;
            const chargeDir = enemy.facing === 'right' ? 1 : -1;
            enemy.vel.x = chargeDir * 5.6;
          }
        } else if (state === 'charge') {
          enemy.pos.x += enemy.vel.x;
          enemy.facing = enemy.vel.x >= 0 ? 'right' : 'left';
          enemy.aiTimer = timer;

          if (frameCountRef.current % 4 === 0) {
            spawnParticles(
              enemy.pos.x + (enemy.facing === 'right' ? 4 : enemy.width - 4),
              enemy.pos.y + enemy.height - 4,
              '#fb923c',
              2
            );
          }

          if (enemy.pos.x >= maxX) {
            enemy.pos.x = maxX;
            enemy.aiState = 'cooldown';
            enemy.aiTimer = 40;
            enemy.vel.x = -2;
          } else if (enemy.pos.x <= minX) {
            enemy.pos.x = minX;
            enemy.aiState = 'cooldown';
            enemy.aiTimer = 40;
            enemy.vel.x = 2;
          } else if (timer <= 0) {
            enemy.aiState = 'cooldown';
            enemy.aiTimer = 40;
            enemy.vel.x = enemy.facing === 'right' ? 2 : -2;
          }
        } else {
          // cooldown
          enemy.aiTimer = timer;
          if (timer <= 0) {
            enemy.aiState = 'patrol';
            enemy.aiTimer = 0;
          }
        }
      } else if (variant === 'turret') {
        enemy.vel.x = 0;
        enemy.facing = dxToPlayer >= 0 ? 'right' : 'left';
        const nextFire = (enemy.aiTimer ?? 45) - 1;
        if (distToPlayer <= 400) {
          if (nextFire <= 0) {
            const barrelX = exCenter;
            const barrelY = enemy.pos.y + enemy.height * 0.45;
            const aimDx = playerCenterX - barrelX;
            const aimDy = playerCenterY - barrelY;
            const aimLen = Math.hypot(aimDx, aimDy) || 1;
            const projSpeed = 5.4;
            enemyProjectilesRef.current.push({
              x: barrelX - 5,
              y: barrelY - 5,
              vx: (aimDx / aimLen) * projSpeed,
              vy: (aimDy / aimLen) * projSpeed,
              width: 10,
              height: 10,
              color: '#e879f9',
              life: 140,
            });
            spawnParticles(barrelX, barrelY, '#e879f9', 4);
            enemy.aiTimer = enemy.fireInterval ?? 125;
          } else {
            enemy.aiTimer = nextFire;
          }
        } else {
          // Wait briefly once player enters firing radius so shots feel fair
          enemy.aiTimer = Math.max(18, nextFire);
        }
      } else {
        // Standard horizontal patrol
        enemy.pos.x += enemy.vel.x;
        if (enemy.pos.x > enemy.startPos.x + enemy.patrolRange) {
          enemy.pos.x = enemy.startPos.x + enemy.patrolRange;
          enemy.vel.x = -Math.abs(enemy.vel.x);
        } else if (enemy.pos.x < enemy.startPos.x - enemy.patrolRange) {
          enemy.pos.x = enemy.startPos.x - enemy.patrolRange;
          enemy.vel.x = Math.abs(enemy.vel.x);
        }
        enemy.facing = enemy.vel.x >= 0 ? 'right' : 'left';
      }

      if (rectIntersect(player, enemy)) {
        const isStomp =
          prevBottom <= enemy.pos.y + enemy.height * 0.65 &&
          (player.vel.y > 0 || player.pos.y + player.height > prevBottom);

        if (isStomp || hasPowerUpInvincibility) {
          // Enemy defeated!
          enemy.defeated = true;
          if (isStomp) {
            player.vel.y = JUMP_FORCE * 0.72;
          }
          player.score += ENEMY_DEFEAT_SCORE;
          onScoreChange(player.score);
          if (!isReplay) onEnemyDefeated?.();
          playSound('enemyDefeat');
          triggerShake(SHAKE_ENEMY_DEFEAT.intensity, SHAKE_ENEMY_DEFEAT.duration);
          const ex = enemy.pos.x + enemy.width / 2;
          const ey = enemy.pos.y + enemy.height / 2;
          const explosionAccent =
            variant === 'flying'
              ? COLORS.ENEMY_FLYING
              : variant === 'charger'
                ? COLORS.ENEMY_CHARGER
                : variant === 'turret'
                  ? COLORS.ENEMY_TURRET
                  : COLORS.ENEMY;
          spawnExplosion(
            ex,
            ey,
            [explosionAccent, '#f97316', '#fde047', '#ffffff'],
            24,
            '#fb923c',
            48
          );
          spawnFloatingText(ex, ey - 12, `+${ENEMY_DEFEAT_SCORE}`, '#fde047');
        } else if (!isInvincible) {
          // Player takes damage and respawns at last reached checkpoint
          player.lives -= 1;
          livesLostInLevelRef.current += 1;
          onLivesChange(player.lives);
          playSound('damage');
          if (!isReplay) triggerHaptic('damage', hapticsEnabledRef.current);
          triggerShake(SHAKE_DAMAGE.intensity, SHAKE_DAMAGE.duration);
          damageFlashRef.current = 1;
          spawnExplosion(
            player.pos.x + player.width / 2,
            player.pos.y + player.height / 2,
            ['#ef4444', '#fca5a5', '#ffffff'],
            18,
            '#ef4444',
            36
          );

          if (player.lives <= 0) {
            onPowerUpsChange?.({ speedRemainingMs: 0, invincibilityRemainingMs: 0 });
            if (!isReplay) {
              speakVoice('Mission failed!', true);
              onGameOver(player.score);
            }
            return 'ENDED';
          } else {
            player.pos = { ...respawnPosRef.current };
            player.vel = { x: 0, y: 0 };
            timersRef.current.damageImmuneUntil = now + DAMAGE_IFRAMES_DURATION;
            spawnParticles(
              player.pos.x + player.width / 2,
              player.pos.y + player.height / 2,
              '#60a5fa',
              12
            );
          }
        }
      }
    }

    // 5a. Enemy Turret Projectiles update & collision
    if (enemyProjectilesRef.current.length > 0) {
      const remainingProjectiles: EnemyProjectile[] = [];
      for (const proj of enemyProjectilesRef.current) {
        proj.x += proj.vx;
        proj.y += proj.vy;
        proj.life -= 1;
        if (proj.life <= 0) continue;

        const projBox = {
          pos: { x: proj.x, y: proj.y },
          width: proj.width,
          height: proj.height,
        };

        let hitWall = false;
        for (const plat of level.platforms) {
          if (rectIntersect(projBox, plat)) {
            hitWall = true;
            spawnParticles(proj.x + proj.width / 2, proj.y + proj.height / 2, proj.color, 5);
            break;
          }
        }
        if (hitWall) continue;

        if (!isInvincible && rectIntersect(player, projBox)) {
          player.lives -= 1;
          livesLostInLevelRef.current += 1;
          onLivesChange(player.lives);
          playSound('damage');
          if (!isReplay) triggerHaptic('damage', hapticsEnabledRef.current);
          triggerShake(SHAKE_DAMAGE.intensity, SHAKE_DAMAGE.duration);
          damageFlashRef.current = 1;
          spawnExplosion(
            player.pos.x + player.width / 2,
            player.pos.y + player.height / 2,
            ['#e879f9', '#ef4444', '#ffffff'],
            18,
            '#e879f9',
            36
          );

          if (player.lives <= 0) {
            onPowerUpsChange?.({ speedRemainingMs: 0, invincibilityRemainingMs: 0 });
            if (!isReplay) {
              speakVoice('Mission failed!', true);
              onGameOver(player.score);
            }
            return 'ENDED';
          } else {
            player.pos = { ...respawnPosRef.current };
            player.vel = { x: 0, y: 0 };
            timersRef.current.damageImmuneUntil = now + DAMAGE_IFRAMES_DURATION;
            spawnParticles(
              player.pos.x + player.width / 2,
              player.pos.y + player.height / 2,
              '#60a5fa',
              12
            );
          }
          continue;
        }

        remainingProjectiles.push(proj);
      }
      enemyProjectilesRef.current = remainingProjectiles;
    }

    // 5b. Boss Enemy update, attacks, & unique win condition
    if (bossRef.current) {
      const boss = bossRef.current;
      const wasActive = boss.active;
      const bossEvents = boss.update(
        player.pos.x + player.width / 2,
        player.pos.y + player.height / 2
      );

      if (!wasActive && boss.active && !isReplay) {
        speakVoice(`Warning! ${boss.name} activated!`, true);
        spawnFloatingText(
          boss.pos.x + boss.width / 2,
          boss.pos.y - 18,
          `${boss.name}!`,
          COLORS.BOSS_STAGE_1
        );
      }

      if (bossEvents.slamImpact) {
        playSound('bossSlam');
        triggerShake(SHAKE_BOSS_SLAM.intensity, SHAKE_BOSS_SLAM.duration);
        spawnExplosion(
          bossEvents.slamImpact.x,
          bossEvents.slamImpact.y - 6,
          ['#f97316', '#fde047', '#ffffff'],
          16,
          '#fde047',
          56
        );
      }

      if (bossEvents.defeatExplosionTick) {
        triggerShake(SHAKE_ENEMY_DEFEAT.intensity, SHAKE_ENEMY_DEFEAT.duration);
        spawnExplosion(
          bossEvents.defeatExplosionTick.x,
          bossEvents.defeatExplosionTick.y,
          ['#fde047', '#f97316', '#a855f7', '#ffffff'],
          18,
          '#fde047',
          52
        );
      }

      if (bossEvents.defeatCompleted) {
        player.score += BOSS_DEFEAT_SCORE;
        onScoreChange(player.score);
        onPowerUpsChange?.({ speedRemainingMs: 0, invincibilityRemainingMs: 0 });
        if (!isReplay) {
          speakVoice('Omega Sentinel destroyed! Victory!', true);
          if (onBossWin) {
            onBossWin(
              player.score,
              elapsedMsRef.current,
              livesLostInLevelRef.current,
              recordedFramesRef.current
            );
          } else {
            onLevelWin(
              player.score,
              elapsedMsRef.current,
              livesLostInLevelRef.current,
              recordedFramesRef.current
            );
          }
        }
        return 'ENDED';
      }

      // Boss body collision
      if (boss.active && boss.state !== 'DEFEATED' && rectIntersect(player, boss)) {
        const isStomp =
          prevBottom <= boss.pos.y + boss.height * 0.48 &&
          (player.vel.y > 0 || player.pos.y + player.height > prevBottom);

        if (isStomp || hasPowerUpInvincibility) {
          const hitResult = boss.takeDamage(1, now);
          if (hitResult.damaged) {
            player.vel.y = JUMP_FORCE * 0.92;
            if (!isStomp) {
              const pCenter = player.pos.x + player.width / 2;
              const bCenter = boss.pos.x + boss.width / 2;
              player.vel.x = pCenter < bCenter ? -8 : 8;
            }
            player.score += BOSS_HIT_SCORE;
            onScoreChange(player.score);
            triggerShake(SHAKE_BOSS_HIT.intensity, SHAKE_BOSS_HIT.duration);
            const bx = boss.pos.x + boss.width / 2;
            const by = boss.pos.y + boss.height / 2;

            if (hitResult.defeated) {
              playSound('bossDefeat');
              if (!isReplay) onEnemyDefeated?.();
              spawnExplosion(
                bx,
                by,
                ['#fde047', '#f43f5e', '#a855f7', '#ffffff'],
                36,
                '#fde047',
                72
              );
              spawnFloatingText(bx, boss.pos.y - 16, 'BOSS DEFEATED!', '#fde047');
            } else {
              playSound('bossHit');
              if (hitResult.stageChanged && !isReplay) {
                speakVoice(`Boss phase ${boss.stage}!`, true);
              }
              spawnExplosion(
                bx,
                by,
                [boss.getStageColor(), '#fde047', '#ffffff'],
                22,
                boss.getStageColor(),
                48
              );
              spawnFloatingText(
                bx,
                boss.pos.y - 14,
                hitResult.stageChanged ? `PHASE ${boss.stage}!` : `+${BOSS_HIT_SCORE}`,
                hitResult.stageChanged ? '#f97316' : '#fde047'
              );
            }
          }
        } else if (!isInvincible && !boss.isInvulnerableAt(now)) {
          player.lives -= 1;
          livesLostInLevelRef.current += 1;
          onLivesChange(player.lives);
          playSound('damage');
          if (!isReplay) triggerHaptic('damage', hapticsEnabledRef.current);
          triggerShake(SHAKE_DAMAGE.intensity, SHAKE_DAMAGE.duration);
          damageFlashRef.current = 1;
          spawnExplosion(
            player.pos.x + player.width / 2,
            player.pos.y + player.height / 2,
            ['#ef4444', '#fca5a5', '#ffffff'],
            18,
            '#ef4444',
            36
          );
          if (player.lives <= 0) {
            onPowerUpsChange?.({ speedRemainingMs: 0, invincibilityRemainingMs: 0 });
            if (!isReplay) {
              speakVoice('Mission failed!', true);
              onGameOver(player.score);
            }
            return 'ENDED';
          } else {
            player.pos = { ...respawnPosRef.current };
            player.vel = { x: 0, y: 0 };
            timersRef.current.damageImmuneUntil = now + DAMAGE_IFRAMES_DURATION;
          }
        }
      }

      // Boss projectiles collision
      if (boss.active && boss.state !== 'DEFEATED' && !isInvincible) {
        for (const proj of boss.projectiles) {
          const projRect = { pos: { x: proj.x, y: proj.y }, width: proj.width, height: proj.height };
          if (rectIntersect(player, projRect)) {
            player.lives -= 1;
            livesLostInLevelRef.current += 1;
            onLivesChange(player.lives);
            playSound('damage');
            if (!isReplay) triggerHaptic('damage', hapticsEnabledRef.current);
            triggerShake(SHAKE_DAMAGE.intensity, SHAKE_DAMAGE.duration);
            damageFlashRef.current = 1;
            spawnExplosion(
              player.pos.x + player.width / 2,
              player.pos.y + player.height / 2,
              ['#ef4444', '#fde047', '#ffffff'],
              18,
              '#ef4444',
              36
            );
            if (player.lives <= 0) {
              onPowerUpsChange?.({ speedRemainingMs: 0, invincibilityRemainingMs: 0 });
              if (!isReplay) {
                speakVoice('Mission failed!', true);
                onGameOver(player.score);
              }
              return 'ENDED';
            } else {
              player.pos = { ...respawnPosRef.current };
              player.vel = { x: 0, y: 0 };
              timersRef.current.damageImmuneUntil = now + DAMAGE_IFRAMES_DURATION;
              break;
            }
          }
        }
      }
    }

    // 6. Coins collection
    for (const coin of coinsRef.current) {
      if (!coin.collected && rectIntersect(player, coin)) {
        coin.collected = true;
        player.score += 10;
        onScoreChange(player.score);
        if (!isReplay) onCoinCollected?.();
        playSound('coin');
        spawnParticles(
          coin.pos.x + coin.width / 2,
          coin.pos.y + coin.height / 2,
          COLORS.COIN,
          10
        );
      }
    }

    // 7. Power-Ups collection
    for (const pu of powerUpsRef.current) {
      if (!pu.collected && rectIntersect(player, pu)) {
        pu.collected = true;
        player.score += POWERUP_COLLECT_SCORE;
        onScoreChange(player.score);
        if (!isReplay) onPowerUpCollected?.();
        playSound('powerup');
        if (!isReplay) triggerHaptic('powerup', hapticsEnabledRef.current);
        const px = pu.pos.x + pu.width / 2;
        const py = pu.pos.y + pu.height / 2;

        if (pu.type === PowerUpType.SPEED) {
          timersRef.current.speedUntil = now + pu.duration;
          if (!isReplay) speakVoice('Speed boost activated.');
          spawnExplosion(
            px,
            py,
            [COLORS.POWERUP_SPEED, '#67e8f9', '#ffffff', '#38bdf8'],
            24,
            '#22d3ee',
            46
          );
          spawnFloatingText(px, py - 14, 'SPEED UP!', '#67e8f9');
        } else if (pu.type === PowerUpType.INVINCIBILITY) {
          timersRef.current.invincibleUntil = now + pu.duration;
          if (!isReplay) speakVoice('Invincibility shield online.');
          spawnExplosion(
            px,
            py,
            [COLORS.POWERUP_INVINCIBILITY, '#fde047', '#ffffff', '#e879f9'],
            26,
            '#fde047',
            50
          );
          spawnFloatingText(px, py - 14, 'INVINCIBLE!', '#fde047');
        }
      }
    }

    // 8. Checkpoints activation
    for (const cp of checkpointsRef.current) {
      if (!cp.activated && rectIntersect(player, cp)) {
        cp.activated = true;
        activeCheckpointIdRef.current = cp.id;
        respawnPosRef.current = {
          x: cp.pos.x + (cp.width - PLAYER_WIDTH) / 2,
          y: cp.pos.y + cp.height - PLAYER_HEIGHT
        };
        player.score += CHECKPOINT_SCORE;
        onScoreChange(player.score);
        playSound('checkpoint');
        if (!isReplay) speakVoice('Checkpoint saved.');
        const cx = cp.pos.x + cp.width / 2;
        const cy = cp.pos.y + 16;
        spawnExplosion(
          cx,
          cy,
          [COLORS.CHECKPOINT_ACTIVE, '#86efac', '#ffffff'],
          18,
          COLORS.CHECKPOINT_ACTIVE,
          38
        );
        spawnFloatingText(cx, cp.pos.y - 10, 'CHECKPOINT!', '#4ade80');
      }
    }

    // 9. Particles, Rings, Floating Text & Screen Shake decay
    particlesRef.current = particlesRef.current
      .map(pt => ({
        ...pt,
        x: pt.x + pt.vx,
        y: pt.y + pt.vy,
        vx: pt.vx * pt.drag,
        vy: pt.vy * pt.drag + pt.gravity,
        life: pt.life - 1
      }))
      .filter(pt => pt.life > 0);

    ringsRef.current = ringsRef.current
      .map(ring => ({
        ...ring,
        radius: ring.radius + (ring.maxRadius - ring.radius) * 0.24,
        life: ring.life - 1
      }))
      .filter(ring => ring.life > 0);

    floatingTextsRef.current = floatingTextsRef.current
      .map(ft => ({
        ...ft,
        y: ft.y - 0.85,
        life: ft.life - 1
      }))
      .filter(ft => ft.life > 0);

    if (shakeRef.current.duration > 0) {
      shakeRef.current.duration -= 1;
    }
    if (damageFlashRef.current > 0) {
      damageFlashRef.current = Math.max(0, damageFlashRef.current - 0.08);
    }

    // 9b. Dynamic Per-Level Weather Cycle & Particle Simulation
    const weatherCycle: WeatherKind[] = level.weatherCycle?.length
      ? level.weatherCycle
      : ['rain', 'debris', 'clear'];
    weatherTimerMsRef.current += dt;
    if (weatherTimerMsRef.current >= WEATHER_CYCLE_DURATION_MS) {
      weatherTimerMsRef.current = 0;
      weatherIndexRef.current = (weatherIndexRef.current + 1) % weatherCycle.length;
    }
    const activeWeather = weatherCycle[weatherIndexRef.current % weatherCycle.length];
    const maxWeatherParticles = thrusterTrailEnabledRef.current ? 70 : 35;

    if (activeWeather === 'storm' && Math.random() < 0.006) {
      weatherFlashRef.current = 0.22;
    }
    if (weatherFlashRef.current > 0) {
      weatherFlashRef.current = Math.max(0, weatherFlashRef.current - 0.025);
    }

    if (activeWeather !== 'clear' && weatherParticlesRef.current.length < maxWeatherParticles) {
      const spawnCount = activeWeather === 'rain' || activeWeather === 'storm' ? 3 : 1;
      for (let i = 0; i < spawnCount; i++) {
        if (weatherParticlesRef.current.length >= maxWeatherParticles) break;
        if (activeWeather === 'rain' || activeWeather === 'storm') {
          const isStorm = activeWeather === 'storm';
          weatherParticlesRef.current.push({
            x: Math.random() * (CANVAS_WIDTH + 120) - 40,
            y: -18,
            vx: isStorm ? -3.4 - Math.random() * 1.4 : -1.6 - Math.random() * 0.8,
            vy: isStorm ? 9.5 + Math.random() * 3.5 : 7.2 + Math.random() * 2.5,
            size: 1.5,
            length: isStorm ? 16 + Math.random() * 8 : 11 + Math.random() * 6,
            angle: 0,
            spin: 0,
            alpha: isStorm ? 0.42 + Math.random() * 0.25 : 0.28 + Math.random() * 0.22,
            color: isStorm ? '#93c5fd' : '#38bdf8',
            kind: activeWeather,
          });
        } else if (activeWeather === 'debris') {
          const palette = ['#94a3b8', '#64748b', '#38bdf8', '#c084fc'];
          weatherParticlesRef.current.push({
            x: CANVAS_WIDTH + 20,
            y: Math.random() * CANVAS_HEIGHT,
            vx: -(1.8 + Math.random() * 2.6),
            vy: (Math.random() - 0.5) * 0.9,
            size: 3 + Math.random() * 5,
            length: 0,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.08,
            alpha: 0.35 + Math.random() * 0.35,
            color: palette[Math.floor(Math.random() * palette.length)],
            kind: 'debris',
          });
        } else if (activeWeather === 'snow') {
          weatherParticlesRef.current.push({
            x: Math.random() * (CANVAS_WIDTH + 60) - 30,
            y: -12,
            vx: -0.4 + Math.random() * 0.8,
            vy: 1.1 + Math.random() * 1.3,
            size: 2.2 + Math.random() * 2.8,
            length: 0,
            angle: Math.random() * Math.PI * 2,
            spin: 0.03,
            alpha: 0.45 + Math.random() * 0.35,
            color: '#e0f2fe',
            kind: 'snow',
          });
        }
      }
    }

    if (weatherParticlesRef.current.length > 0) {
      weatherParticlesRef.current = weatherParticlesRef.current
        .map(wp => ({
          ...wp,
          x:
            wp.x +
            wp.vx +
            (wp.kind === 'snow' ? Math.sin(frameCountRef.current * 0.04 + wp.angle) * 0.35 : 0),
          y: wp.y + wp.vy,
          angle: wp.angle + wp.spin,
          alpha: activeWeather === 'clear' ? wp.alpha - 0.03 : wp.alpha,
        }))
        .filter(
          wp =>
            wp.alpha > 0.02 &&
            wp.x >= -60 &&
            wp.x <= CANVAS_WIDTH + 60 &&
            wp.y >= -40 &&
            wp.y <= CANVAS_HEIGHT + 30
        );
    }

    // 10. Sync active power-ups & timer to HUD (throttled to 100ms buckets)
    const speedRem = Math.max(0, timersRef.current.speedUntil - now);
    const invRem = Math.max(0, timersRef.current.invincibleUntil - now);
    const speedBucket = Math.ceil(speedRem / 100);
    const invBucket = Math.ceil(invRem / 100);
    const timeBucket = Math.floor(elapsedMsRef.current / 100);
    if (
      speedBucket !== lastSyncedHudRef.current.speedBucket ||
      invBucket !== lastSyncedHudRef.current.invBucket
    ) {
      lastSyncedHudRef.current.speedBucket = speedBucket;
      lastSyncedHudRef.current.invBucket = invBucket;
      onPowerUpsChange?.({
        speedRemainingMs: speedRem,
        invincibilityRemainingMs: invRem
      });
    }
    if (timeBucket !== lastSyncedHudRef.current.timeBucket) {
      lastSyncedHudRef.current.timeBucket = timeBucket;
      onTimeChange?.(elapsedMsRef.current);
    }

    // Contextual Tactical Hint sync
    let hint = 'Advance right, stomp enemies from above, and reach the green warp portal.';
    if (bossRef.current) {
      if (!bossRef.current.active) {
        hint = 'Cross the checkpoint ahead to engage Omega Sentinel in the arena.';
      } else if (bossRef.current.stage === 1) {
        hint = 'Use upper platforms to dodge ground dashes, then stomp Omega Sentinel from above!';
      } else if (bossRef.current.stage === 2) {
        hint = 'Boss Phase 2: Dodge the 3-way orb volley and jump over floor shockwaves!';
      } else {
        hint = 'Boss Phase 3 Overdrive: Watch for twin dashes and grab Invincibility on the top platform!';
      }
    } else if (hasPowerUpInvincibility) {
      hint = 'Invincibility active! Dash directly through patrol drones to destroy them.';
    } else if (hasSpeedBoost) {
      hint = 'Speed Boost active! Use your momentum to clear wide platform gaps.';
    }
    if (hint !== lastHintRef.current) {
      lastHintRef.current = hint;
      onTacticalHintChange?.(hint);
    }

    // 11. Goal detection (standard levels only; boss level wins on boss defeat)
    if (!level.boss && rectIntersect(player, level.goal)) {
      onPowerUpsChange?.({ speedRemainingMs: 0, invincibilityRemainingMs: 0 });
      if (!isReplay) {
        speakVoice('Level cleared!', true);
        onLevelWin(
          player.score,
          elapsedMsRef.current,
          livesLostInLevelRef.current,
          recordedFramesRef.current
        );
      }
      return 'ENDED';
    }

    // 12. Camera system (Horizontal & Vertical clamped)
    cameraRef.current.x = player.pos.x - CANVAS_WIDTH / 2;
    if (cameraRef.current.x < 0) cameraRef.current.x = 0;
    if (cameraRef.current.x > level.width - CANVAS_WIDTH) {
      cameraRef.current.x = Math.max(0, level.width - CANVAS_WIDTH);
    }

    cameraRef.current.y = player.pos.y - CANVAS_HEIGHT / 2;
    if (cameraRef.current.y < 0) cameraRef.current.y = 0;
    if (cameraRef.current.y > level.height - CANVAS_HEIGHT) {
      cameraRef.current.y = Math.max(0, level.height - CANVAS_HEIGHT);
    }

    return 'CONTINUE';
  },
  [
    level,
    onGameOver,
    onLevelWin,
    onBossWin,
    onScoreChange,
    onLivesChange,
    onTimeChange,
    onPowerUpsChange,
    onEnemyDefeated,
    onCoinCollected,
    onPowerUpCollected,
    onTacticalHintChange,
    playSound,
    speakVoice
  ]);

  const update = useCallback(() => {
    const wallNow = performance.now();
    const rawDt = Math.min(50, Math.max(0, wallNow - lastFrameTimeRef.current));
    lastFrameTimeRef.current = wallNow;
    const dt = rawDt > 0 ? rawDt : 16.67;

    if (isPausedRef.current) {
      render(simTimeMsRef.current);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.font = 'bold 24px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(
          replayDataRef.current ? 'REPLAY PAUSED' : 'PAUSED',
          CANVAS_WIDTH / 2,
          CANVAS_HEIGHT / 2
        );
        ctx.restore();
      }
      requestRef.current = requestAnimationFrame(update);
      return;
    }

    const activeReplay = replayDataRef.current;

    if (activeReplay) {
      if (!replayFinishedRef.current) {
        const steps = replaySpeedRef.current === 2 ? 2 : 1;
        for (let s = 0; s < steps; s++) {
          if (replayCursorRef.current >= activeReplay.frames.length) {
            replayFinishedRef.current = true;
            onReplayProgress?.({
              currentFrame: activeReplay.frames.length,
              totalFrames: activeReplay.frames.length,
              finished: true,
              elapsedMs: elapsedMsRef.current,
            });
            onReplayFinished?.();
            break;
          }
          const frame = activeReplay.frames[replayCursorRef.current];
          replayCursorRef.current += 1;
          const status = stepSimulation(frame.dt, frame.left, frame.right, frame.jump, true);
          if (status === 'ENDED' || replayCursorRef.current >= activeReplay.frames.length) {
            replayFinishedRef.current = true;
            onReplayProgress?.({
              currentFrame: replayCursorRef.current,
              totalFrames: activeReplay.frames.length,
              finished: true,
              elapsedMs: elapsedMsRef.current,
            });
            onReplayFinished?.();
            break;
          }
        }
        if (!replayFinishedRef.current && frameCountRef.current % 3 === 0) {
          onReplayProgress?.({
            currentFrame: replayCursorRef.current,
            totalFrames: activeReplay.frames.length,
            finished: false,
            elapsedMs: elapsedMsRef.current,
          });
        }
      }

      render(simTimeMsRef.current);
      requestRef.current = requestAnimationFrame(update);
      return;
    }

    // Live Play: resolve Commander + Manual Input & record deterministic frame
    const simNow = simTimeMsRef.current + dt;
    const player = playerRef.current;

    if (commandQueueRef.current) {
      const cmd = commandQueueRef.current;
      commandQueueRef.current = null;
      if (cmd === 'MOVE_LEFT') {
        directiveRef.current = 'LEFT';
        onDirectiveChange?.('MOVE LEFT');
      } else if (cmd === 'MOVE_RIGHT') {
        directiveRef.current = 'RIGHT';
        onDirectiveChange?.('MOVE RIGHT');
      } else if (cmd === 'SEEK_POWERUP') {
        directiveRef.current = 'SEEK_POWERUP';
        onDirectiveChange?.('SEEK POWER-UP');
      } else if (cmd === 'JUMP') {
        jumpBufferRef.current = simNow + 220;
      } else if (cmd === 'STOP') {
        directiveRef.current = null;
        onDirectiveChange?.(null);
      }
    }

    const touch = touchControlsRef.current;
    const keyLeft = keysRef.current['ArrowLeft'] || keysRef.current['KeyA'] || touch.left;
    const keyRight = keysRef.current['ArrowRight'] || keysRef.current['KeyD'] || touch.right;
    const keyJump =
      keysRef.current['ArrowUp'] ||
      keysRef.current['KeyW'] ||
      keysRef.current['Space'] ||
      touch.jump ||
      simNow < jumpBufferRef.current;

    if (keyLeft || keyRight) {
      if (directiveRef.current) {
        directiveRef.current = null;
        onDirectiveChange?.(null);
      }
    }

    let autoLeft = false;
    let autoRight = false;
    let autoJump = false;

    if (directiveRef.current === 'LEFT') {
      autoLeft = true;
    } else if (directiveRef.current === 'RIGHT') {
      autoRight = true;
    } else if (directiveRef.current === 'SEEK_POWERUP') {
      const targetPu = powerUpsRef.current
        .filter(pu => !pu.collected)
        .sort(
          (a, b) =>
            Math.hypot(a.pos.x - player.pos.x, a.pos.y - player.pos.y) -
            Math.hypot(b.pos.x - player.pos.x, b.pos.y - player.pos.y)
        )[0];

      if (targetPu) {
        if (targetPu.pos.x < player.pos.x - 10) autoLeft = true;
        else if (targetPu.pos.x > player.pos.x + 10) autoRight = true;
        if (targetPu.pos.y < player.pos.y - 24 && player.isOnGround) autoJump = true;
      } else {
        directiveRef.current = null;
        onDirectiveChange?.(null);
      }
    }

    const finalLeft = Boolean(keyLeft || autoLeft);
    const finalRight = Boolean(keyRight || autoRight);
    const finalJump = Boolean(keyJump || autoJump);

    recordedFramesRef.current.push({
      left: finalLeft,
      right: finalRight,
      jump: finalJump,
      dt,
    });

    const stepResult = stepSimulation(dt, finalLeft, finalRight, finalJump, false);
    if (stepResult === 'ENDED') {
      return;
    }

    render(simTimeMsRef.current);
    requestRef.current = requestAnimationFrame(update);
  }, [
    stepSimulation,
    onDirectiveChange,
    onReplayProgress,
    onReplayFinished,
    touchControlsRef,
    commandQueueRef
  ]);

  useEffect(() => {
    lastFrameTimeRef.current = performance.now();
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current !== null) cancelAnimationFrame(requestRef.current);
    };
  }, [update]);

  return (
    <div className="w-full max-w-[800px] border-4 border-slate-700/90 rounded-2xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.75)] bg-black ring-1 ring-cyan-500/20">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="block w-full h-auto aspect-[4/3] max-h-[60vh] object-contain"
      />
    </div>
  );
};

export default GameEngine;
