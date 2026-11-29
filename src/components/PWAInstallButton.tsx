import { useState } from 'react';
import { Download, Monitor, Smartphone, TabletSmartphone, X } from 'lucide-react';
import { ClientPlatform, usePWAInstall } from '../hooks/usePWAInstall';

const PLATFORM_TABS: { id: ClientPlatform; label: string }[] = [
  { id: 'android', label: 'Android' },
  { id: 'windows', label: 'Windows' },
  { id: 'ios', label: 'iOS' },
];

export function PWAInstallButton() {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState<ClientPlatform>(
    platform === 'other' ? 'android' : platform,
  );

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setSelectedTab(platform === 'other' ? 'android' : platform);
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-md transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>

      {guideOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Park Dash on Android, Windows, and iOS"
            className="w-full max-w-md rounded-2xl border border-white/12 bg-slate-900 p-5 text-slate-100 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight">
                  Install Park Dash App
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Play fullscreen and offline on Android, Windows, or iPhone/iPad
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close install guide"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-950 p-1">
              {PLATFORM_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedTab(tab.id)}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    selectedTab === tab.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-slate-950/70 p-4 text-xs leading-relaxed text-slate-300">
              {selectedTab === 'android' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-emerald-400">
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                    <span>Android (Chrome / Edge)</span>
                  </div>
                  <p>
                    1. Open the app URL directly in <strong>Chrome</strong> (outside an embedded preview).
                  </p>
                  <p>
                    2. Tap the browser menu (<strong>⋮</strong>) and choose{' '}
                    <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </p>
                  <p className="text-slate-400">
                    Includes a smooth virtual analog thumbstick, hold-Jump glide, and Dash buttons for portrait or landscape play.
                  </p>
                </div>
              )}

              {selectedTab === 'windows' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-sky-400">
                    <Monitor className="h-4 w-4" aria-hidden="true" />
                    <span>Windows 10 / 11 (Edge / Chrome)</span>
                  </div>
                  <p>
                    1. Click the <strong>Install</strong> icon on the right side of the browser address bar (or open <strong>⋯ → Apps → Install this site as an app</strong>).
                  </p>
                  <p>
                    2. Pin <strong>Park Dash</strong> to your Start Menu or Taskbar for native-window play with WASD / Arrows + Space + Shift.
                  </p>
                </div>
              )}

              {selectedTab === 'ios' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-amber-400">
                    <TabletSmartphone className="h-4 w-4" aria-hidden="true" />
                    <span>iOS / iPadOS (Safari)</span>
                  </div>
                  <p>
                    1. Open the app directly in <strong>Safari</strong> on iPhone or iPad.
                  </p>
                  <p>
                    2. Tap the <strong>Share</strong> button in Safari&apos;s toolbar, scroll down, and tap{' '}
                    <strong>Add to Home Screen</strong>.
                  </p>
                  <p className="text-slate-400">
                    Launches full-screen without Safari bars with multi-touch joystick and hold-to-glide controls.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="mt-4 min-h-[42px] w-full rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
