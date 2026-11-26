import React from 'react';
import { triggerHaptic } from '../../utils/haptics';

interface TouchControlsProps {
  onControlChange: (control: 'left' | 'right' | 'jump', pressed: boolean) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({ onControlChange }) => {
  const bindButton = (control: 'left' | 'right' | 'jump') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      triggerHaptic(control === 'jump' ? 'jump' : 'touch');
      onControlChange(control, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onControlChange(control, false);
    },
    onPointerCancel: () => onControlChange(control, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="w-full max-w-[800px] flex items-center justify-between px-3 py-2 select-none touch-none">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Move Left"
          {...bindButton('left')}
          className="w-16 h-14 sm:w-20 sm:h-16 rounded-2xl bg-slate-800/90 active:bg-blue-600 border-2 border-slate-600 active:border-blue-400 text-white text-xl font-bold flex items-center justify-center shadow-lg touch-none select-none transition-colors"
        >
          ◀
        </button>
        <button
          type="button"
          aria-label="Move Right"
          {...bindButton('right')}
          className="w-16 h-14 sm:w-20 sm:h-16 rounded-2xl bg-slate-800/90 active:bg-blue-600 border-2 border-slate-600 active:border-blue-400 text-white text-xl font-bold flex items-center justify-center shadow-lg touch-none select-none transition-colors"
        >
          ▶
        </button>
      </div>

      <button
        type="button"
        aria-label="Jump"
        {...bindButton('jump')}
        className="w-24 h-14 sm:w-28 sm:h-16 rounded-2xl bg-emerald-600/90 active:bg-emerald-400 border-2 border-emerald-400 text-white text-xs sm:text-sm font-bold flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)] touch-none select-none transition-colors"
      >
        JUMP ▲
      </button>
    </div>
  );
};
