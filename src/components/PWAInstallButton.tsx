import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { FragButton, OutlinedFragText } from './FragPrimitives';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (compact) {
      return (
        <button
          type="button"
          onClick={install}
          title="Install FRAGGO App"
          className="h-9 px-2.5 rounded-lg bg-[#FFD426] border-2 border-[#0A142B] flex items-center gap-1.5 text-[#061028] font-display font-black italic text-sm uppercase hover:brightness-110 active:scale-95 transition cursor-pointer"
        >
          <Download className="w-4 h-4 stroke-[2.5]" />
          <span className="hidden sm:inline">Install</span>
        </button>
      );
    }

    return (
      <div className="rounded-xl bg-[#061028] border border-[#FFD426]/40 p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#FFD426]/15 border border-[#FFD426]/40 flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4 text-[#FFD426]" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm text-white truncate">Install Mobile App</div>
            <div className="text-[11px] text-white/60 truncate">Fullscreen play & offline assets</div>
          </div>
        </div>
        <FragButton size="sm" variant="gold" onClick={install}>
          Install
        </FragButton>
      </div>
    );
  }

  if (isIOS) {
    return (
      <>
        {compact ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            title="Install on iPhone / iPad"
            className="h-9 px-2.5 rounded-lg bg-[#061028]/90 border-2 border-[#FFD426]/70 flex items-center gap-1.5 text-[#FFD426] font-display font-black italic text-xs uppercase hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Get App</span>
          </button>
        ) : (
          <div className="rounded-xl bg-[#061028] border border-[#FFD426]/40 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#FFD426]/15 border border-[#FFD426]/40 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4 text-[#FFD426]" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm text-white truncate">Install on iPhone / iPad</div>
                <div className="text-[11px] text-white/60 truncate">Add FRAGGO to Home Screen</div>
              </div>
            </div>
            <FragButton size="sm" variant="gold" onClick={() => setShowIOSGuide(true)}>
              Guide
            </FragButton>
          </div>
        )}

        {showIOSGuide && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#0B1E44] border-2 border-[#FFD426] p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <OutlinedFragText className="text-xl text-[#FFD426]">Install FRAGGO</OutlinedFragText>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-8 h-8 rounded-lg bg-[#061028] border border-white/15 flex items-center justify-center text-white/80 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-xs text-white/85 list-decimal list-inside">
                <li>Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to launch FRAGGO fullscreen like an app.</li>
              </ol>
              <div className="mt-4">
                <FragButton size="sm" variant="gold" onClick={() => setShowIOSGuide(false)} className="w-full">
                  Got It
                </FragButton>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
