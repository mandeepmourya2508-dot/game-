import { PointerEvent, useEffect, useRef, useState } from 'react';
import {
  Film,
  Gamepad2,
  Heart,
  MapPin,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { AppMode, GameHudState } from '../scene/types';
import { PWAInstallButton } from './PWAInstallButton';

interface GameHudOverlayProps {
  mode: AppMode;
  hud: GameHudState;
  sfxMuted: boolean;
  isLightSky: boolean;
  onStartGame: () => void;
  onResumeGame: () => void;
  onPauseGame: () => void;
  onEnterShowcase: () => void;
  onReturnTitle: () => void;
  onToggleSfxMute: () => void;
  onOpenVideoStudio: () => void;
  onOpenMusicStudio: () => void;
  onOpenParkMap: () => void;
  onTouchMove: (dx: number, dz: number) => void;
  onTouchJump: () => void;
  onTouchJumpRelease: () => void;
  onTouchDash: () => void;
}

function VirtualAnalogStick({
  onMove,
}: {
  onMove: (dx: number, dz: number) => void;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const maxRadius = 34;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onMove(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetStick();
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="Virtual movement joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="pointer-events-auto relative flex h-28 w-28 touch-none items-center justify-center rounded-full border border-white/15 bg-slate-900/85 shadow-xl"
    >
      <div className="pointer-events-none h-20 w-20 rounded-full border border-white/10" />
      <div
        className="pointer-events-none absolute h-11 w-11 rounded-full border border-amber-300/60 bg-amber-500/90 shadow-md"
        style={{
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
        }}
      />
    </div>
  );
}

export function GameHudOverlay({
  mode,
  hud,
  sfxMuted,
  isLightSky,
  onStartGame,
  onResumeGame,
  onPauseGame,
  onEnterShowcase,
  onReturnTitle,
  onToggleSfxMute,
  onOpenVideoStudio,
  onOpenMusicStudio,
  onOpenParkMap,
  onTouchMove,
  onTouchJump,
  onTouchJumpRelease,
  onTouchDash,
}: GameHudOverlayProps) {
  const [showTouchPad, setShowTouchPad] = useState(false);

  useEffect(() => {
    const isTouchPrimary =
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth < 768;
    setShowTouchPad(isTouchPrimary);
  }, []);

  if (mode === 'title') {
    return (
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7 select-none">
        {/* Top Row: Calm upper sky lockup + quick Studio tools & Install */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div
            className={`pointer-events-auto rounded-2xl border px-5 py-3.5 ${
              isLightSky
                ? 'border-slate-900/10 bg-white/92 text-slate-900 shadow-sm'
                : 'border-white/12 bg-slate-950/90 text-slate-100 shadow-md'
            }`}
          >
            <div className="flex items-center gap-3">
              <svg
                width="34"
                height="34"
                viewBox="0 0 36 36"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <circle cx="18" cy="18" r="17" fill="#F59E0B" fillOpacity="0.18" />
                <path
                  d="M18 6.5L21.1 13.1L28.4 14.1L23.1 19.2L24.4 26.4L18 23L11.6 26.4L12.9 19.2L7.6 14.1L14.9 13.1L18 6.5Z"
                  fill="#F59E0B"
                  stroke="#B45309"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
              <div>
                <h1 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                  Leo &amp; Maya · Park Studio
                </h1>
                <p
                  className={`text-xs ${
                    isLightSky ? 'text-slate-600' : 'text-slate-400'
                  }`}
                >
                  Cross-platform 3D game for Android, Windows &amp; iOS
                </p>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onOpenVideoStudio}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/12 bg-slate-900/92 px-3.5 py-2 text-xs font-medium text-slate-100 shadow-md transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Film className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>Animate Video</span>
            </button>
            <button
              type="button"
              onClick={onOpenMusicStudio}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/12 bg-slate-900/92 px-3.5 py-2 text-xs font-medium text-slate-100 shadow-md transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Music className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>AI Music</span>
            </button>
            <button
              type="button"
              onClick={onOpenParkMap}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/12 bg-slate-900/92 px-3.5 py-2 text-xs font-medium text-slate-100 shadow-md transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>Real Parks Map</span>
            </button>
          </div>
        </div>

        {/* Bottom Center Focal Action Dock (85%+ viewport stays open for Leo & Maya) */}
        <div className="pointer-events-auto mx-auto flex max-w-xl flex-col items-center gap-2.5 rounded-2xl border border-white/12 bg-slate-900/92 px-5 py-4 text-center text-slate-100 shadow-xl">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartGame}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-sm transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Gamepad2 className="h-4 w-4" aria-hidden="true" />
              <span>Play Park Dash</span>
            </button>

            <button
              type="button"
              onClick={onEnterShowcase}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>3D Showcase</span>
            </button>
          </div>

          <p className="text-xs text-slate-400">
            WASD / Stick Move · Hold Space / Jump Long Glide (2x Air) · Shift Dash
            {hud.bestScore > 0 ? ` · Best: ${hud.bestScore.toLocaleString()}` : ''}
          </p>
        </div>
      </div>
    );
  }

  if (mode === 'showcase') {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      {/* Top Minimal Playing HUD */}
      <div className="flex items-start justify-between gap-2 p-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-5">
        {/* Hearts & Wave */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/12 bg-slate-900/92 px-3.5 py-2 text-slate-100 shadow-md">
          <div className="flex items-center gap-1" aria-label={`${hud.hearts} of ${hud.maxHearts} hearts`}>
            {Array.from({ length: hud.maxHearts }).map((_, idx) => (
              <Heart
                key={idx}
                className={`h-4 w-4 ${
                  idx < hud.hearts
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-slate-600'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
          <span className="h-4 w-px bg-white/15" aria-hidden="true" />
          <span className="text-xs font-medium text-slate-300 tabular-nums whitespace-nowrap">
            Wave {hud.wave}
          </span>
        </div>

        {/* Center Score & Star Goal */}
        <div className="pointer-events-auto flex items-center gap-4 rounded-xl border border-white/12 bg-slate-900/92 px-4 py-2 text-slate-100 shadow-md">
          <div className="text-center">
            <div className="text-[11px] text-slate-400">Score</div>
            <div className="font-mono text-base font-bold leading-tight tabular-nums text-amber-400">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <span className="h-6 w-px bg-white/15" aria-hidden="true" />
          <div className="text-center">
            <div className="text-[11px] text-slate-400">Stars</div>
            <div className="font-mono text-base font-bold leading-tight tabular-nums">
              {hud.starsCollected}/{hud.targetStars}
            </div>
          </div>
          {hud.combo > 1 && (
            <>
              <span className="h-6 w-px bg-white/15" aria-hidden="true" />
              <div className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                {hud.combo}x
              </div>
            </>
          )}
        </div>

        {/* Top-Right Controls: Dash Meter + Touch Pad Toggle + SFX Mute + Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-xl border border-white/12 bg-slate-900/92 px-3 py-2 text-xs text-slate-200 shadow-md sm:flex">
            <Zap
              className={`h-3.5 w-3.5 ${
                hud.dashReadyRatio >= 0.99 ? 'text-amber-400' : 'text-slate-500'
              }`}
              aria-hidden="true"
            />
            <span className="w-14 overflow-hidden rounded-sm bg-slate-800 h-1.5">
              <span
                className="block h-full bg-amber-400 transition-transform"
                style={{ transform: `scaleX(${hud.dashReadyRatio})`, transformOrigin: 'left' }}
              />
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowTouchPad((v) => !v)}
            aria-label={showTouchPad ? 'Hide on-screen controls' : 'Show on-screen controls'}
            title="Toggle on-screen touch controls"
            className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border px-2.5 text-xs font-medium shadow-md transition-colors ${
              showTouchPad
                ? 'border-amber-400/50 bg-slate-800 text-amber-300'
                : 'border-white/12 bg-slate-900/92 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleSfxMute}
            aria-label={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/12 bg-slate-900/92 text-slate-100 shadow-md transition-colors hover:bg-slate-800"
          >
            {sfxMuted ? (
              <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onPauseGame}
            aria-label="Pause game"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/12 bg-slate-900/92 px-3 py-2 text-xs font-medium text-slate-100 shadow-md transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pause</span>
          </button>
        </div>
      </div>

      {/* Cross-Platform Multi-Touch Analog Stick + Action Pad (Android, iOS, iPadOS & Windows Touch) */}
      {mode === 'playing' && showTouchPad && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 pb-[env(safe-area-inset-bottom)] flex items-end justify-between px-5 sm:px-8">
          <VirtualAnalogStick onMove={onTouchMove} />

          <div className="pointer-events-auto flex items-end gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onTouchDash();
              }}
              className="flex h-14 w-14 touch-none items-center justify-center rounded-full border border-white/20 bg-slate-800/92 text-xs font-semibold text-amber-300 shadow-lg active:bg-amber-500 active:text-slate-950"
            >
              Dash
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onTouchJump();
              }}
              onPointerUp={onTouchJumpRelease}
              onPointerLeave={onTouchJumpRelease}
              onPointerCancel={onTouchJumpRelease}
              className="flex h-16 w-16 touch-none items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-slate-950 shadow-xl active:bg-amber-400"
            >
              Jump
            </button>
          </div>
        </div>
      )}

      {/* Pause / Victory / Game Over Modal (no backdrop-filter over WebGL) */}
      {(mode === 'paused' || mode === 'victory' || mode === 'gameover') && (
        <div className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-slate-950/82 p-5">
          <div className="w-full max-w-md rounded-2xl border border-white/12 bg-slate-900 p-6 text-slate-100 shadow-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {mode === 'paused'
                ? 'Game Paused'
                : mode === 'victory'
                  ? 'Park Dash Complete!'
                  : 'Out of Hearts'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              {mode === 'paused'
                ? 'Take a breather or jump back into the cobblestone courtyard.'
                : mode === 'victory'
                  ? 'Leo and Maya collected all 20 stars across the park!'
                  : 'Watch for the red ground rings before the garden logs roll.'}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-white/10 bg-slate-950/60 p-3.5 text-center">
              <div>
                <div className="text-[11px] text-slate-400">Score</div>
                <div className="mt-0.5 font-mono text-base font-bold text-amber-400 tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Stars</div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums">
                  {hud.starsCollected}/{hud.targetStars}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Best</div>
                <div className="mt-0.5 font-mono text-base font-bold text-emerald-400 tabular-nums">
                  {hud.bestScore.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              {mode === 'paused' ? (
                <button
                  type="button"
                  onClick={onResumeGame}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Resume Game</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartGame}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Play Again</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onEnterShowcase}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-white/12 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
                >
                  3D Showcase
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-white/12 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
                >
                  Title Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
