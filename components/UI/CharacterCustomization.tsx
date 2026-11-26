import React, { useEffect, useRef, useState } from 'react';
import { PlayerSkin } from '../../types';
import { drawPlayerSprite } from '../../utils/playerRenderer';

interface CharacterCustomizationProps {
  skins: PlayerSkin[];
  unlockedSkinIds: string[];
  equippedSkinId: string;
  coinBalance: number;
  onUnlockAndEquip: (skin: PlayerSkin) => void;
  onEquip: (skinId: string) => void;
  onBack: () => void;
}

export const CharacterCustomization: React.FC<CharacterCustomizationProps> = ({
  skins,
  unlockedSkinIds,
  equippedSkinId,
  coinBalance,
  onUnlockAndEquip,
  onEquip,
  onBack,
}) => {
  const [selectedId, setSelectedId] = useState<string>(equippedSkinId);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const selectedSkin = skins.find((s) => s.id === selectedId) ?? skins[0];
  const isUnlocked = unlockedSkinIds.includes(selectedSkin.id);
  const isEquipped = equippedSkinId === selectedSkin.id;
  const canAfford = coinBalance >= selectedSkin.cost;

  // Live animated 2.5D canvas preview of the selected character skin
  useEffect(() => {
    let rafId = 0;
    const renderPreview = (now: number) => {
      const canvas = previewCanvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        // Deep space hangar backdrop
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#020617');
        bgGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Subtle star dots
        ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
        for (let i = 0; i < 18; i++) {
          const sx = ((i * 53 + now * 0.015) % (w + 10)) - 5;
          const sy = (i * 37) % (h - 50);
          ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1.5, i % 3 === 0 ? 2 : 1.5);
        }

        // Plinth platform
        const plinthX = w / 2 - 58;
        const plinthY = h - 42;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(plinthX, plinthY);
        ctx.lineTo(plinthX + 12, plinthY - 10);
        ctx.lineTo(plinthX + 128, plinthY - 10);
        ctx.lineTo(plinthX + 116, plinthY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(plinthX, plinthY, 116, 16);
        ctx.fillStyle = selectedSkin.thrusterColor;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(plinthX + 8, plinthY + 2, 100, 3);
        ctx.globalAlpha = 1;

        // Animated thruster glow & bobbing
        const bobY = Math.sin(now * 0.004) * 5;
        const spriteW = 48;
        const spriteH = 72;
        const sx = w / 2 - spriteW / 2;
        const sy = plinthY - spriteH - 12 + bobY;

        // Ground shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
        ctx.beginPath();
        ctx.ellipse(w / 2, plinthY - 4, 24, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Thruster exhaust cone
        ctx.save();
        const nozzleX = facing === 'right' ? sx + 10 : sx + spriteW - 10;
        const nozzleY = sy + spriteH - 4;
        ctx.globalAlpha = 0.6 + Math.sin(now * 0.025) * 0.25;
        ctx.fillStyle = selectedSkin.thrusterColor;
        ctx.beginPath();
        ctx.arc(nozzleX, nozzleY + 6, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = selectedSkin.thrusterCore;
        ctx.beginPath();
        ctx.arc(nozzleX, nozzleY + 5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawPlayerSprite({
          ctx,
          x: sx,
          y: sy,
          width: spriteW,
          height: spriteH,
          facing,
          skin: selectedSkin,
          now,
        });
      }
      rafId = requestAnimationFrame(renderPreview);
    };

    rafId = requestAnimationFrame(renderPreview);
    return () => cancelAnimationFrame(rafId);
  }, [facing, selectedSkin]);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 sm:gap-5 py-3 px-1">
      {/* Header Bar */}
      <div className="bg-slate-900/90 border border-slate-700/90 rounded-2xl px-4 py-3.5 sm:px-6 sm:py-4 backdrop-blur-md shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-amber-300 tracking-tight">
            Pilot Hangar &amp; Skins
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-sans mt-1 tabular-nums">
            <span>
              Coin Bank: <strong className="text-amber-300">{coinBalance} Coins</strong>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              {unlockedSkinIds.length} of {skins.length} Unlocked
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          Back to Menu
        </button>
      </div>

      {/* Main Hangar Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-4 sm:gap-5 items-stretch">
        {/* Live Preview & Equip / Purchase Card */}
        <div className="bg-slate-900/90 border border-slate-700/90 rounded-2xl p-4 sm:p-5 backdrop-blur-md shadow-2xl flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
              <canvas
                ref={previewCanvasRef}
                width={280}
                height={190}
                className="block w-full h-auto"
              />
              <button
                type="button"
                onClick={() => setFacing((f) => (f === 'right' ? 'left' : 'right'))}
                className="absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-slate-600 text-[10px] font-sans font-semibold text-slate-200 whitespace-nowrap"
              >
                Turn {facing === 'right' ? 'Left' : 'Right'}
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs font-sans">
                <span className="text-slate-400">Chassis Frame</span>
                <span
                  className={`font-semibold ${
                    isEquipped
                      ? 'text-emerald-300'
                      : isUnlocked
                        ? 'text-cyan-300'
                        : 'text-amber-300'
                  }`}
                >
                  {isEquipped ? 'Equipped' : isUnlocked ? 'Unlocked' : `${selectedSkin.cost} Coins`}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-white">{selectedSkin.name}</h2>
              <p className="text-xs font-sans text-slate-300 leading-relaxed">
                {selectedSkin.description}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-800">
            {isEquipped ? (
              <button
                type="button"
                disabled
                className="w-full py-3.5 px-4 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-xs font-bold text-emerald-300 cursor-default whitespace-nowrap"
              >
                ✓ Currently Equipped
              </button>
            ) : isUnlocked ? (
              <button
                type="button"
                onClick={() => onEquip(selectedSkin.id)}
                className="w-full py-3.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 border-b-4 border-cyan-800 active:border-b-0 active:translate-y-1 text-xs font-bold text-white transition-all whitespace-nowrap"
              >
                Equip {selectedSkin.name}
              </button>
            ) : canAfford ? (
              <button
                type="button"
                onClick={() => onUnlockAndEquip(selectedSkin)}
                className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-4 border-amber-700 active:border-b-0 active:translate-y-1 text-xs font-bold text-slate-950 transition-all whitespace-nowrap tabular-nums"
              >
                Unlock &amp; Equip ({selectedSkin.cost} Coins)
              </button>
            ) : (
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-400 cursor-not-allowed whitespace-nowrap tabular-nums"
                >
                  Need {selectedSkin.cost - coinBalance} More Coins
                </button>
                <p className="text-[11px] font-sans text-slate-400 text-center">
                  Collect energy coins during sector runs to unlock this frame.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Skin Catalog Grid */}
        <div className="bg-slate-900/90 border border-slate-700/90 rounded-2xl p-4 sm:p-5 backdrop-blur-md shadow-2xl flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 text-xs font-sans text-slate-400">
            <span>Available Exosuit Skins</span>
            <span>Select a card to inspect or equip</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {skins.map((skin) => {
              const unlocked = unlockedSkinIds.includes(skin.id);
              const equipped = equippedSkinId === skin.id;
              const selected = selectedId === skin.id;

              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => setSelectedId(skin.id)}
                  aria-pressed={selected}
                  className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    selected
                      ? 'bg-slate-800 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.16)]'
                      : equipped
                        ? 'bg-emerald-950/35 border-emerald-500/50 hover:border-emerald-400'
                        : 'bg-slate-800/70 border-slate-700/80 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Mini 3D Swatch Block */}
                      <div
                        className="w-8 h-10 rounded-md shrink-0 relative border border-white/20 shadow-inner"
                        style={{
                          backgroundColor: skin.bodyColor,
                          boxShadow: `inset 0 4px 0 ${skin.topBevelColor}, inset -4px 0 0 ${skin.sideBevelColor}`,
                        }}
                      >
                        <div
                          className="absolute right-1 top-2.5 w-3.5 h-2 rounded-xs"
                          style={{ backgroundColor: skin.visorColor }}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{skin.name}</div>
                        <div className="text-[11px] font-sans text-slate-400 capitalize mt-0.5">
                          {skin.motif} frame
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-sans font-semibold whitespace-nowrap shrink-0 tabular-nums ${
                        equipped
                          ? 'text-emerald-300'
                          : unlocked
                            ? 'text-cyan-300'
                            : coinBalance >= skin.cost
                              ? 'text-amber-300'
                              : 'text-slate-400'
                      }`}
                    >
                      {equipped ? '✓ Equipped' : unlocked ? 'Owned' : `${skin.cost} Coins`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
