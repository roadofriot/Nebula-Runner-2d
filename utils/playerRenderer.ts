import { PlayerSkin } from '../types';
import { COLORS } from '../constants';

interface DrawPlayerSpriteOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  width: number;
  height: number;
  facing: 'left' | 'right';
  skin: PlayerSkin;
  now: number;
  hasSpeedBoost?: boolean;
  hasPowerUpInvincibility?: boolean;
  hasDamageIFrames?: boolean;
}

export function drawPlayerSprite({
  ctx,
  x,
  y,
  width,
  height,
  facing,
  skin,
  now,
  hasSpeedBoost = false,
  hasPowerUpInvincibility = false,
  hasDamageIFrames = false,
}: DrawPlayerSpriteOptions): void {
  ctx.save();

  if (hasDamageIFrames && !hasPowerUpInvincibility) {
    ctx.globalAlpha = Math.floor(now / 70) % 2 === 0 ? 0.35 : 0.95;
  }

  if (hasPowerUpInvincibility) {
    const auraPulse = 4 + Math.sin(now * 0.02) * 3;
    ctx.strokeStyle = Math.floor(now / 90) % 2 === 0 ? '#fde047' : COLORS.POWERUP_INVINCIBILITY;
    ctx.lineWidth = 3;
    ctx.strokeRect(
      x - auraPulse,
      y - auraPulse,
      width + auraPulse * 2,
      height + auraPulse * 2
    );
  } else if (hasSpeedBoost) {
    ctx.strokeStyle = COLORS.POWERUP_SPEED;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, width + 4, height + 4);
  }

  const baseColor = hasPowerUpInvincibility
    ? Math.floor(now / 80) % 2 === 0
      ? '#a855f7'
      : '#facc15'
    : hasSpeedBoost
      ? '#0ea5e9'
      : skin.bodyColor;

  // Motif behind / above chassis
  if (skin.motif === 'crest') {
    ctx.fillStyle = skin.accentColor;
    ctx.beginPath();
    if (facing === 'right') {
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x - 4, y - 10);
      ctx.lineTo(x + 18, y - 4);
      ctx.lineTo(x + 22, y);
    } else {
      ctx.moveTo(x + width - 4, y);
      ctx.lineTo(x + width + 4, y - 10);
      ctx.lineTo(x + width - 18, y - 4);
      ctx.lineTo(x + width - 22, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (skin.motif === 'crown') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 1);
    ctx.lineTo(x + 8, y - 10);
    ctx.lineTo(x + 14, y - 4);
    ctx.lineTo(x + 18, y - 12);
    ctx.lineTo(x + 22, y - 4);
    ctx.lineTo(x + 28, y - 10);
    ctx.lineTo(x + 29, y - 1);
    ctx.closePath();
    ctx.fill();
  } else if (skin.motif === 'horns') {
    ctx.fillStyle = skin.accentColor;
    ctx.fillRect(x + 5, y - 10, 4, 10);
    ctx.fillRect(x + width - 9, y - 10, 4, 10);
    ctx.fillStyle = skin.visorColor;
    ctx.fillRect(x + 5, y - 12, 4, 3);
    ctx.fillRect(x + width - 9, y - 12, 4, 3);
  } else if (skin.motif === 'cyber') {
    // Side jetpack fin
    ctx.fillStyle = skin.sideBevelColor;
    const finX = facing === 'right' ? x - 6 : x + width;
    ctx.fillRect(finX, y + 12, 6, 22);
    ctx.fillStyle = skin.thrusterColor;
    ctx.fillRect(finX + 1, y + 32, 4, 5);
  }

  // 3D Top Bevel
  ctx.fillStyle = skin.topBevelColor;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 7, y - 6);
  ctx.lineTo(x + width + 7, y - 6);
  ctx.lineTo(x + width, y);
  ctx.closePath();
  ctx.fill();

  // 3D Side Bevel
  ctx.fillStyle = skin.sideBevelColor;
  ctx.beginPath();
  ctx.moveTo(x + width, y);
  ctx.lineTo(x + width + 7, y - 6);
  ctx.lineTo(x + width + 7, y + height - 6);
  ctx.lineTo(x + width, y + height);
  ctx.closePath();
  ctx.fill();

  // Front body
  ctx.fillStyle = baseColor;
  ctx.fillRect(x, y, width, height);

  // Chest detail motif
  if (skin.motif === 'stripe') {
    ctx.fillStyle = skin.accentColor;
    ctx.fillRect(x, y + 26, width, 6);
    ctx.fillStyle = skin.visorColor;
    ctx.fillRect(x + 6, y + 28, width - 12, 2);
  } else if (skin.motif === 'crown' || skin.motif === 'crest') {
    ctx.fillStyle = skin.accentColor;
    ctx.fillRect(x + 6, y + 25, width - 12, 5);
  } else if (skin.motif === 'cyber') {
    ctx.fillStyle = skin.accentColor;
    ctx.fillRect(x + 4, y + 24, width - 8, 3);
    ctx.fillStyle = skin.topBevelColor;
    ctx.fillRect(x + 4, y + 31, width - 8, 3);
  }

  // Visor / Eyes
  ctx.fillStyle = skin.visorColor;
  if (skin.motif === 'cyber') {
    // Sleek wrap-around panoramic visor
    if (facing === 'right') {
      ctx.fillRect(x + 12, y + 9, 18, 7);
    } else {
      ctx.fillRect(x + 2, y + 9, 18, 7);
    }
  } else if (facing === 'right') {
    ctx.fillRect(x + 18, y + 10, 10, 8);
  } else {
    ctx.fillRect(x + 4, y + 10, 10, 8);
  }

  ctx.restore();
}
