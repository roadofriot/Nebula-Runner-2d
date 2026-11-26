import { BossConfig, Vector2D } from '../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from '../constants';

export type BossActionState =
  | 'IDLE'
  | 'PATROL'
  | 'TELEGRAPH_DASH'
  | 'DASH'
  | 'HOVER_VOLLEY'
  | 'TELEGRAPH_SLAM'
  | 'SLAM'
  | 'RECOVER'
  | 'DEFEATED';

export interface BossProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  color: string;
  kind: 'orb' | 'shockwave';
}

export interface BossUpdateEvents {
  slamImpact?: { x: number; y: number };
  stageChanged?: number;
  defeatExplosionTick?: { x: number; y: number };
  defeatCompleted?: boolean;
}

export class BossEnemy {
  public id: string;
  public name: string;
  public pos: Vector2D;
  public vel: Vector2D;
  public width: number;
  public height: number;
  public health: number;
  public maxHealth: number;
  public stage: 1 | 2 | 3 = 1;
  public state: BossActionState = 'IDLE';
  public active = false;
  public projectiles: BossProjectile[] = [];

  private groundY: number;
  private arenaMinX: number;
  private arenaMaxX: number;
  private activationX: number;
  private stateTimer = 0;
  private attackCycle = 0;
  private dashesRemaining = 0;
  private dashDir = -1;
  private hurtUntil = -1;
  private defeatTimer = 0;
  private hoverTargetX = 0;
  private volleyFired = false;

  constructor(config: BossConfig) {
    this.id = config.id;
    this.name = config.name;
    this.pos = { ...config.pos };
    this.vel = { x: -2.2, y: 0 };
    this.width = config.width;
    this.height = config.height;
    this.maxHealth = config.maxHealth;
    this.health = config.maxHealth;
    this.groundY = config.pos.y;
    this.arenaMinX = config.arenaMinX;
    this.arenaMaxX = config.arenaMaxX;
    this.activationX = config.activationX;
  }

  public get isInvulnerable(): boolean {
    return performance.now() < this.hurtUntil || this.state === 'DEFEATED';
  }

  public isInvulnerableAt(now: number): boolean {
    return now < this.hurtUntil || this.state === 'DEFEATED';
  }

  public getStageColor(): string {
    if (this.stage === 1) return COLORS.BOSS_STAGE_1;
    if (this.stage === 2) return COLORS.BOSS_STAGE_2;
    return COLORS.BOSS_STAGE_3;
  }

  private computeStage(hp: number): 1 | 2 | 3 {
    const ratio = hp / this.maxHealth;
    if (ratio > 0.66) return 1;
    if (ratio > 0.33) return 2;
    return 3;
  }

  public takeDamage(amount: number, now: number): { damaged: boolean; defeated: boolean; stageChanged: boolean } {
    if (!this.active || this.state === 'DEFEATED' || now < this.hurtUntil) {
      return { damaged: false, defeated: false, stageChanged: false };
    }

    const prevStage = this.stage;
    this.health = Math.max(0, this.health - amount);
    this.hurtUntil = now + 750;

    if (this.health <= 0) {
      this.state = 'DEFEATED';
      this.defeatTimer = 0;
      this.vel = { x: 0, y: 0 };
      this.projectiles = [];
      return { damaged: true, defeated: true, stageChanged: false };
    }

    this.stage = this.computeStage(this.health);
    const stageChanged = this.stage !== prevStage;
    if (stageChanged) {
      // Transition immediately into aerial hover barrage when entering a new stage
      this.enterHoverVolley();
    }

    return { damaged: true, defeated: false, stageChanged };
  }

  private enterHoverVolley() {
    this.state = 'HOVER_VOLLEY';
    this.stateTimer = this.stage === 3 ? 65 : 85;
    this.volleyFired = false;
    this.hoverTargetX = (this.arenaMinX + this.arenaMaxX - this.width) / 2;
  }

  private enterTelegraphDash(playerCenterX: number) {
    this.state = 'TELEGRAPH_DASH';
    this.stateTimer = this.stage === 3 ? 26 : 38;
    const bossCenterX = this.pos.x + this.width / 2;
    this.dashDir = playerCenterX >= bossCenterX ? 1 : -1;
    this.vel.x = 0;
  }

  private enterTelegraphSlam(playerCenterX: number) {
    this.state = 'TELEGRAPH_SLAM';
    this.stateTimer = this.stage === 3 ? 24 : 34;
    this.hoverTargetX = Math.max(
      this.arenaMinX,
      Math.min(this.arenaMaxX - this.width, playerCenterX - this.width / 2)
    );
  }

  private fireOrb(targetX: number, targetY: number, speed: number, angleOffset = 0) {
    const startX = this.pos.x + this.width / 2;
    const startY = this.pos.y + this.height * 0.45;
    const baseAngle = Math.atan2(targetY - startY, targetX - startX) + angleOffset;
    this.projectiles.push({
      x: startX - 7,
      y: startY - 7,
      vx: Math.cos(baseAngle) * speed,
      vy: Math.sin(baseAngle) * speed,
      width: 14,
      height: 14,
      color: this.stage === 3 ? '#e879f9' : '#fb923c',
      kind: 'orb'
    });
  }

  private spawnGroundShockwaves() {
    const floorY = this.groundY + this.height - 18;
    const centerX = this.pos.x + this.width / 2;
    const waveSpeed = this.stage === 3 ? 7.5 : 5.8;
    this.projectiles.push(
      {
        x: centerX - 18,
        y: floorY,
        vx: -waveSpeed,
        vy: 0,
        width: 22,
        height: 18,
        color: '#fde047',
        kind: 'shockwave'
      },
      {
        x: centerX - 4,
        y: floorY,
        vx: waveSpeed,
        vy: 0,
        width: 22,
        height: 18,
        color: '#fde047',
        kind: 'shockwave'
      }
    );
  }

  public update(playerCenterX: number, playerCenterY: number): BossUpdateEvents {
    const events: BossUpdateEvents = {};

    if (!this.active) {
      if (playerCenterX >= this.activationX) {
        this.active = true;
        this.state = 'PATROL';
        this.stateTimer = 85;
      }
      return events;
    }

    if (this.state === 'DEFEATED') {
      this.defeatTimer += 1;
      if (this.defeatTimer % 10 === 1) {
        events.defeatExplosionTick = {
          x: this.pos.x + Math.random() * this.width,
          y: this.pos.y + Math.random() * this.height
        };
      }
      if (this.defeatTimer >= 85) {
        events.defeatCompleted = true;
      }
      return events;
    }

    this.stateTimer -= 1;

    switch (this.state) {
      case 'PATROL': {
        const patrolSpeed = this.stage === 1 ? 2.4 : this.stage === 2 ? 3.2 : 4.0;
        if (Math.abs(this.vel.x) < 0.5) {
          this.vel.x = playerCenterX >= this.pos.x + this.width / 2 ? patrolSpeed : -patrolSpeed;
        } else {
          this.vel.x = Math.sign(this.vel.x) * patrolSpeed;
        }

        this.pos.x += this.vel.x;
        if (this.pos.x <= this.arenaMinX) {
          this.pos.x = this.arenaMinX;
          this.vel.x = patrolSpeed;
        } else if (this.pos.x >= this.arenaMaxX - this.width) {
          this.pos.x = this.arenaMaxX - this.width;
          this.vel.x = -patrolSpeed;
        }

        // Periodic aimed orb during patrol
        if (this.stateTimer === 45) {
          this.fireOrb(playerCenterX, playerCenterY, this.stage === 3 ? 6.5 : 5.0);
        }

        if (this.stateTimer <= 0) {
          this.attackCycle += 1;
          if (this.stage === 1) {
            this.dashesRemaining = 1;
            this.enterTelegraphDash(playerCenterX);
          } else if (this.stage === 2) {
            if (this.attackCycle % 2 === 1) {
              this.enterHoverVolley();
            } else {
              this.dashesRemaining = 1;
              this.enterTelegraphDash(playerCenterX);
            }
          } else {
            // Stage 3: Twin dash or aerial hover slam
            if (this.attackCycle % 2 === 1) {
              this.dashesRemaining = 2;
              this.enterTelegraphDash(playerCenterX);
            } else {
              this.enterHoverVolley();
            }
          }
        }
        break;
      }

      case 'TELEGRAPH_DASH': {
        if (this.stateTimer <= 0) {
          this.state = 'DASH';
          this.stateTimer = 42;
          const dashSpeed = this.stage === 1 ? 9.5 : this.stage === 2 ? 11.2 : 12.8;
          this.vel.x = this.dashDir * dashSpeed;
        }
        break;
      }

      case 'DASH': {
        this.pos.x += this.vel.x;
        let hitWall = false;
        if (this.pos.x <= this.arenaMinX) {
          this.pos.x = this.arenaMinX;
          hitWall = true;
        } else if (this.pos.x >= this.arenaMaxX - this.width) {
          this.pos.x = this.arenaMaxX - this.width;
          hitWall = true;
        }

        if (hitWall || this.stateTimer <= 0) {
          this.vel.x = 0;
          this.dashesRemaining -= 1;
          if (this.dashesRemaining > 0) {
            this.enterTelegraphDash(playerCenterX);
          } else {
            this.state = 'RECOVER';
            this.stateTimer = this.stage === 3 ? 32 : 48;
          }
        }
        break;
      }

      case 'HOVER_VOLLEY': {
        const hoverY = this.groundY - 195;
        this.pos.y += (hoverY - this.pos.y) * 0.1;
        this.pos.x += (this.hoverTargetX - this.pos.x) * 0.06;

        if (!this.volleyFired && this.stateTimer <= (this.stage === 3 ? 36 : 46)) {
          this.volleyFired = true;
          const orbSpeed = this.stage === 3 ? 6.2 : 5.2;
          if (this.stage >= 3) {
            // 5-way fan volley
            [-0.48, -0.24, 0, 0.24, 0.48].forEach(offset =>
              this.fireOrb(playerCenterX, playerCenterY, orbSpeed, offset)
            );
          } else {
            // 3-way spread volley
            [-0.28, 0, 0.28].forEach(offset =>
              this.fireOrb(playerCenterX, playerCenterY, orbSpeed, offset)
            );
          }
        }

        if (this.stateTimer <= 0) {
          this.enterTelegraphSlam(playerCenterX);
        }
        break;
      }

      case 'TELEGRAPH_SLAM': {
        const hoverY = this.groundY - 210;
        this.pos.y += (hoverY - this.pos.y) * 0.15;
        this.pos.x += (this.hoverTargetX - this.pos.x) * 0.18;
        if (this.stateTimer <= 0) {
          this.state = 'SLAM';
          this.vel.y = this.stage === 3 ? 18 : 15;
        }
        break;
      }

      case 'SLAM': {
        this.pos.y += this.vel.y;
        if (this.pos.y >= this.groundY) {
          this.pos.y = this.groundY;
          this.vel.y = 0;
          this.spawnGroundShockwaves();
          events.slamImpact = {
            x: this.pos.x + this.width / 2,
            y: this.groundY + this.height
          };
          this.state = 'RECOVER';
          this.stateTimer = this.stage === 3 ? 38 : 52;
        }
        break;
      }

      case 'RECOVER': {
        // Gently ensure grounded
        if (this.pos.y < this.groundY) {
          this.pos.y = Math.min(this.groundY, this.pos.y + 8);
        }
        if (this.stateTimer <= 0) {
          this.state = 'PATROL';
          this.stateTimer = this.stage === 3 ? 55 : 75;
        }
        break;
      }
    }

    // Update boss projectiles
    this.projectiles = this.projectiles
      .map(p => ({
        ...p,
        x: p.x + p.vx,
        y: p.y + p.vy
      }))
      .filter(
        p =>
          p.x + p.width >= this.arenaMinX - 80 &&
          p.x <= this.arenaMaxX + 80 &&
          p.y >= -60 &&
          p.y <= this.groundY + this.height + 60
      );

    return events;
  }

  public render(ctx: CanvasRenderingContext2D, camX: number, camY: number, now: number, playerCenterX: number) {
    const x = this.pos.x - camX;
    const y = this.pos.y - camY;
    const stageColor = this.getStageColor();
    const isHurtFlash = now < this.hurtUntil && Math.floor(now / 55) % 2 === 0;

    ctx.save();

    if (this.state === 'DEFEATED') {
      ctx.globalAlpha = Math.max(0.2, 1 - this.defeatTimer / 90);
    }

    // 3D Floor Shadow projected onto boss ground plane
    const bossFloorY = this.groundY + this.height - camY;
    const heightAboveFloor = Math.max(0, this.groundY - this.pos.y);
    const shadowScale = Math.max(0.45, 1 - heightAboveFloor / 320);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
    ctx.beginPath();
    ctx.ellipse(
      x + this.width / 2,
      bossFloorY + 4,
      (this.width * 0.56) * shadowScale,
      9 * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Hover / Dash / Slam thrusters
    if (this.state === 'HOVER_VOLLEY' || this.state === 'TELEGRAPH_SLAM' || this.state === 'SLAM') {
      ctx.fillStyle = '#38bdf8';
      const flameH = 12 + Math.sin(now * 0.04) * 5;
      ctx.fillRect(x + 12, y + this.height - 2, 12, flameH);
      ctx.fillRect(x + this.width - 24, y + this.height - 2, 12, flameH);
    }

    // Telegraph aura before Dash or Slam
    if (this.state === 'TELEGRAPH_DASH' || this.state === 'TELEGRAPH_SLAM') {
      const pulse = 5 + Math.sin(now * 0.05) * 3;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.strokeRect(x - pulse, y - pulse, this.width + pulse * 2, this.height + pulse * 2);
    }

    // Stage 2 / 3 outer aura
    if (this.stage >= 2 && this.state !== 'DEFEATED') {
      ctx.globalAlpha = 0.22 + Math.sin(now * 0.012) * 0.08;
      ctx.fillStyle = stageColor;
      ctx.fillRect(x - 6, y - 6, this.width + 12, this.height + 12);
      ctx.globalAlpha = 1;
    }

    // 3D Extruded Top & Side Chassis Depth
    const bossDepth = 12;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + bossDepth, y - bossDepth * 0.7);
    ctx.lineTo(x + this.width + bossDepth, y - bossDepth * 0.7);
    ctx.lineTo(x + this.width, y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(x + this.width, y);
    ctx.lineTo(x + this.width + bossDepth, y - bossDepth * 0.7);
    ctx.lineTo(x + this.width + bossDepth, y + this.height - bossDepth * 0.7);
    ctx.lineTo(x + this.width, y + this.height);
    ctx.closePath();
    ctx.fill();

    // Main Boss Chassis
    ctx.fillStyle = isHurtFlash ? '#ffffff' : '#1e293b';
    ctx.fillRect(x, y, this.width, this.height);
    ctx.strokeStyle = isHurtFlash ? '#fde047' : stageColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, this.width, this.height);

    // Shoulder armor plates
    ctx.fillStyle = isHurtFlash ? '#f8fafc' : stageColor;
    ctx.fillRect(x + 4, y + 4, 16, 12);
    ctx.fillRect(x + this.width - 20, y + 4, 16, 12);

    // Glowing Reactor Core
    const corePulse = 9 + Math.sin(now * (0.01 * this.stage)) * 2.5;
    ctx.fillStyle = isHurtFlash ? '#ffffff' : stageColor;
    ctx.beginPath();
    ctx.arc(x + this.width / 2, y + this.height * 0.62, corePulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x + this.width / 2, y + this.height * 0.62, corePulse * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Eye Visor tracking player
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 12, y + 20, this.width - 24, 12);
    const lookOffset = playerCenterX >= this.pos.x + this.width / 2 ? 6 : -6;
    ctx.fillStyle = this.state === 'TELEGRAPH_DASH' || this.state === 'TELEGRAPH_SLAM' ? '#fde047' : '#f43f5e';
    ctx.fillRect(x + this.width / 2 - 8 + lookOffset, y + 22, 16, 8);

    ctx.restore();

    // Render Projectiles
    this.projectiles.forEach(p => {
      const px = p.x - camX;
      const py = p.y - camY;
      ctx.save();
      if (p.kind === 'orb') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px + p.width / 2, py + p.height / 2, p.width / 2 + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px + p.width / 2, py + p.height / 2, p.width / 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Ground shockwave
        ctx.fillStyle = '#f97316';
        ctx.fillRect(px, py, p.width, p.height);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(px + 3, py + 3, p.width - 6, p.height - 6);
      }
      ctx.restore();
    });
  }

  public renderHealthBar(ctx: CanvasRenderingContext2D) {
    if (!this.active || this.state === 'DEFEATED') return;

    const barWidth = 420;
    const barHeight = 16;
    const startX = (CANVAS_WIDTH - barWidth) / 2;
    const startY = CANVAS_HEIGHT - 44;
    const stageColor = this.getStageColor();

    ctx.save();
    // Backdrop panel
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(startX - 16, startY - 26, barWidth + 32, barHeight + 36);
    ctx.strokeStyle = stageColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(startX - 16, startY - 26, barWidth + 32, barHeight + 36);

    // Boss Name & Phase Label
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(this.name, startX, startY - 8);

    ctx.textAlign = 'right';
    ctx.fillStyle = stageColor;
    ctx.fillText(`PHASE ${this.stage}/3`, startX + barWidth, startY - 8);

    // Segmented HP Bar
    const segmentGap = 4;
    const segmentWidth = (barWidth - segmentGap * (this.maxHealth - 1)) / this.maxHealth;
    for (let i = 0; i < this.maxHealth; i++) {
      const sx = startX + i * (segmentWidth + segmentGap);
      ctx.fillStyle = i < this.health ? stageColor : '#1e293b';
      ctx.fillRect(sx, startY, segmentWidth, barHeight);
      if (i < this.health) {
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(sx, startY, segmentWidth, 4);
      }
    }
    ctx.restore();
  }
}
