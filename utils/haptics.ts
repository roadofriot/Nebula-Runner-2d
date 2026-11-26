export type HapticEvent = 'touch' | 'jump' | 'powerup' | 'damage';

const HAPTIC_PATTERNS: Record<HapticEvent, number | number[]> = {
  touch: 10,
  jump: 18,
  powerup: [16, 26, 22],
  damage: [42, 32, 60],
};

let lastJumpHapticAt = 0;

export function isVibrationSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function triggerHaptic(event: HapticEvent, enabled = true): void {
  if (!enabled || !isVibrationSupported()) return;

  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (event === 'jump') {
    // Prevent duplicate jump vibrations when TouchControls pointerdown & GameEngine jump fire together
    if (now - lastJumpHapticAt < 85) return;
    lastJumpHapticAt = now;
  }

  try {
    navigator.vibrate(HAPTIC_PATTERNS[event]);
  } catch {
    // Ignore browsers blocking vibration before user gesture
  }
}
