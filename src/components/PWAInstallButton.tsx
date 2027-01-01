import React, { useState } from 'react';
import { Download, Share, PlusSquare, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!canInstall && !isIOS) return null;

  const handleClick = async () => {
    if (canInstall) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Install Kitchen Cookbook on your home screen for offline use"
        className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-[#1D4B34]/25 bg-[#DCF3E5] px-3 text-xs font-semibold text-[#1D4B34] transition-colors hover:bg-[#CDECD9]"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden lg:inline">Install App</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#152B1F]/50 p-4 backdrop-blur-xs"
          onClick={() => setShowIOSGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Install on iPhone or iPad"
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#E4E7DF] bg-[#FFFFFF] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#152B1F]">
                  Install on Home Screen
                </h3>
                <p className="mt-1 text-xs text-[#4C6355]">
                  Keep all 10,800+ recipes ready offline on your counter.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4E7DF] text-[#4C6355] hover:bg-[#F6F7F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="space-y-3 text-sm text-[#152B1F]">
              <li className="flex items-start gap-3 rounded-2xl bg-[#F6F7F2] p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4B34] text-xs font-bold text-white">
                  1
                </span>
                <span className="flex-1 leading-snug">
                  Tap the <Share className="mx-1 inline h-4 w-4 text-[#1D4B34]" />{' '}
                  <strong>Share</strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-2xl bg-[#F6F7F2] p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4B34] text-xs font-bold text-white">
                  2
                </span>
                <span className="flex-1 leading-snug">
                  Scroll down and tap{' '}
                  <PlusSquare className="mx-1 inline h-4 w-4 text-[#1D4B34]" />{' '}
                  <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-2xl bg-[#F6F7F2] p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4B34] text-xs font-bold text-white">
                  3
                </span>
                <span className="flex-1 leading-snug">
                  Tap <strong>Add</strong> in the top corner to finish.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 h-11 w-full rounded-full bg-[#1D4B34] text-sm font-semibold text-white transition-colors hover:bg-[#163B28]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineBanner: React.FC = () => {
  const { isOffline } = usePWAInstall();
  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-[#1D4B34] px-4 py-1.5 text-xs font-medium text-[#DCF3E5]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#F5D380]" />
      <span>Offline mode — your saved cookbook, timers, and lists stay ready.</span>
    </div>
  );
};
