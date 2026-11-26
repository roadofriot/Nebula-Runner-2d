import React, { useState } from 'react';
import { usePWAInstall } from './usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white border-b-4 border-emerald-800 active:border-b-0 active:translate-y-1 transition-all shadow-lg"
      >
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        <span>INSTALL MOBILE APP</span>
      </button>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowGuide(true)}
        className="flex items-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-xs font-bold text-cyan-300 border border-cyan-500/40 transition-colors"
      >
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
        <span>{isIOS ? 'INSTALL ON iOS' : 'MOBILE APP GUIDE'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-cyan-500/40 p-6 shadow-2xl text-left space-y-4">
            <h3 className="text-base font-bold text-cyan-300">Install as Mobile App (PWA)</h3>
            {isIOS ? (
              <p className="text-xs leading-relaxed text-slate-300 font-sans">
                1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                3. Launch Nebula Runner full-screen with touch controls &amp; offline support.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-slate-300 font-sans">
                1. Open this app in Chrome or Edge on Android / Desktop.<br />
                2. Tap the browser menu (<strong>⋮</strong>) and choose <strong>Install App</strong> or <strong>Add to Home Screen</strong>.<br />
                3. Runs offline in standalone mobile app mode with on-screen touch controls.
              </p>
            )}
            <button
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-cyan-600 hover:bg-cyan-500 py-3 text-xs font-bold text-white"
            >
              GOT IT
            </button>
          </div>
        </div>
      )}
    </>
  );
};
