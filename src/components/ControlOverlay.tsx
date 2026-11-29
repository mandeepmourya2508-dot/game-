import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Film,
  Gamepad2,
  MapPin,
  Music,
  Palette,
  Pause,
  Play,
  RotateCw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SOUNDSCAPE_LABELS } from '../audio/AmbientAudioEngine';
import {
  BoyAction,
  BoySceneState,
  CameraPreset,
  CharacterStyleTarget,
  GIRL_OUTFIT_PALETTES,
  GirlHeadwearStyle,
  GirlOutfitTheme,
  HeadwearStyle,
  OUTFIT_PALETTES,
  OutfitTheme,
  TimeOfDay,
} from '../scene/types';

type DockTab = 'actions' | 'style' | 'scene' | 'camera';

interface ControlOverlayProps {
  state: BoySceneState;
  collapsed: boolean;
  feedbackText: string | null;
  aiTrackLabel?: string | null;
  onToggleCollapse: () => void;
  onChangeAction: (action: BoyAction) => void;
  onChangeStyleTarget: (target: CharacterStyleTarget) => void;
  onChangeOutfit: (outfit: OutfitTheme) => void;
  onChangeHeadwear: (headwear: HeadwearStyle) => void;
  onChangeGirlOutfit: (outfit: GirlOutfitTheme) => void;
  onChangeGirlHeadwear: (wear: GirlHeadwearStyle) => void;
  onChangeTimeOfDay: (tod: TimeOfDay) => void;
  onChangeCameraPreset: (preset: CameraPreset) => void;
  onToggleAutoRotate: () => void;
  onToggleAudio: () => void;
  onStartGame: () => void;
  onOpenVideoStudio: () => void;
  onOpenMusicStudio: () => void;
  onOpenParkMap: () => void;
}

const ACTION_OPTIONS: Array<{ id: BoyAction; label: string }> = [
  { id: 'idle', label: 'Stand' },
  { id: 'wave', label: 'Wave' },
  { id: 'walk', label: 'Walk' },
  { id: 'jump', label: 'Jump' },
  { id: 'skate', label: 'Skate' },
];

const BOY_HEADWEAR_OPTIONS: Array<{ id: HeadwearStyle; label: string }> = [
  { id: 'none', label: 'Hair' },
  { id: 'cap', label: 'Cap' },
  { id: 'headphones', label: 'Headphones' },
  { id: 'beanie', label: 'Beanie' },
];

const GIRL_HEADWEAR_OPTIONS: Array<{ id: GirlHeadwearStyle; label: string }> = [
  { id: 'none', label: 'Braids' },
  { id: 'beret', label: 'Beret' },
  { id: 'headphones', label: 'Headphones' },
  { id: 'beanie', label: 'Beanie' },
];

const TIME_OPTIONS: Array<{ id: TimeOfDay; label: string }> = [
  { id: 'morning', label: 'Morning' },
  { id: 'golden', label: 'Golden Hour' },
  { id: 'twilight', label: 'Twilight' },
];

const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'full', label: 'Full Body' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'side', label: 'Profile' },
  { id: 'low', label: 'Low Angle' },
];

export function ControlOverlay({
  state,
  collapsed,
  feedbackText,
  aiTrackLabel,
  onToggleCollapse,
  onChangeAction,
  onChangeStyleTarget,
  onChangeOutfit,
  onChangeHeadwear,
  onChangeGirlOutfit,
  onChangeGirlHeadwear,
  onChangeTimeOfDay,
  onChangeCameraPreset,
  onToggleAutoRotate,
  onToggleAudio,
  onStartGame,
  onOpenVideoStudio,
  onOpenMusicStudio,
  onOpenParkMap,
}: ControlOverlayProps) {
  const [activeTab, setActiveTab] = useState<DockTab>('actions');
  const isLightSky = state.timeOfDay !== 'twilight';
  const soundscapeName = aiTrackLabel ?? SOUNDSCAPE_LABELS[state.timeOfDay];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      {/* Minimal Top-Left Title & Hint */}
      <header
        className={`pointer-events-auto fixed top-5 left-5 rounded-xl border px-4 py-2.5 transition-colors duration-200 ${
          isLightSky
            ? 'border-slate-900/10 bg-white/88 text-slate-900 shadow-sm'
            : 'border-white/12 bg-slate-950/88 text-slate-100 shadow-md'
        }`}
      >
        <h1 className="font-display text-lg font-semibold leading-tight tracking-tight">
          Leo &amp; Maya
        </h1>
        <p
          className={`mt-0.5 text-xs whitespace-nowrap ${
            isLightSky ? 'text-slate-600' : 'text-slate-400'
          }`}
        >
          {feedbackText ?? 'Drag to orbit · Click characters or props'}
        </p>
      </header>

      {/* Top-Right Studio Toolbar & Ambient Soundscape Play/Pause Control */}
      <div className="pointer-events-auto fixed top-5 right-5 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onStartGame}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-sm transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
        >
          <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Play Game</span>
        </button>

        <button
          type="button"
          onClick={onOpenVideoStudio}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            isLightSky
              ? 'border-slate-900/10 bg-white/90 text-slate-900 shadow-sm hover:bg-white'
              : 'border-white/12 bg-slate-950/90 text-slate-100 shadow-md hover:bg-slate-900'
          }`}
        >
          <Film className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
          <span className="hidden md:inline">Video</span>
        </button>

        <button
          type="button"
          onClick={onOpenMusicStudio}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            isLightSky
              ? 'border-slate-900/10 bg-white/90 text-slate-900 shadow-sm hover:bg-white'
              : 'border-white/12 bg-slate-950/90 text-slate-100 shadow-md hover:bg-slate-900'
          }`}
        >
          <Music className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
          <span className="hidden md:inline">Music</span>
        </button>

        <button
          type="button"
          onClick={onOpenParkMap}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            isLightSky
              ? 'border-slate-900/10 bg-white/90 text-slate-900 shadow-sm hover:bg-white'
              : 'border-white/12 bg-slate-950/90 text-slate-100 shadow-md hover:bg-slate-900'
          }`}
        >
          <MapPin className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          <span className="hidden md:inline">Parks</span>
        </button>

        <button
          type="button"
          onClick={onToggleAudio}
          aria-pressed={state.audioPlaying}
          aria-label={
            state.audioPlaying
              ? `Pause ${soundscapeName} audio`
              : `Play ${soundscapeName} audio`
          }
          className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 ${
            isLightSky
              ? 'border-slate-900/10 bg-white/90 text-slate-900 shadow-sm hover:bg-white'
              : 'border-white/12 bg-slate-950/90 text-slate-100 shadow-md hover:bg-slate-900'
          }`}
        >
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
              state.audioPlaying
                ? 'bg-amber-500 text-slate-950'
                : isLightSky
                  ? 'bg-slate-900/8 text-slate-700'
                  : 'bg-white/10 text-slate-200'
            }`}
          >
            {state.audioPlaying ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[0.5px]" aria-hidden="true" />
            )}
          </span>
          <span className="hidden flex-col sm:flex">
            <span className="text-xs font-semibold leading-tight">
              {state.audioPlaying ? 'Sound On' : 'Ambient Sound'}
            </span>
            <span
              className={`max-w-[130px] truncate text-[11px] leading-tight ${
                isLightSky ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              {soundscapeName}
            </span>
          </span>
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock */}
      <div
        className={`pointer-events-none fixed bottom-4 left-1/2 flex w-[94vw] max-w-[780px] -translate-x-1/2 flex-col items-center transition-transform duration-300 ease-out ${
          collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Show Controls' : 'Hide Controls'}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md border border-white/12 bg-slate-900/95 px-3.5 py-1.5 text-xs font-medium text-slate-200 shadow-md transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
        >
          {collapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        <section
          aria-label="Character and scene controls"
          className="pointer-events-auto w-full rounded-2xl border border-white/12 bg-slate-900/94 p-3 text-slate-100 shadow-xl"
        >
          {/* Tab Strip */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
            <div className="flex items-center gap-1" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'actions'}
                onClick={() => setActiveTab('actions')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  activeTab === 'actions'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Actions</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'style'}
                onClick={() => setActiveTab('style')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  activeTab === 'style'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Style</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'scene'}
                onClick={() => setActiveTab('scene')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  activeTab === 'scene'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Scene</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'camera'}
                onClick={() => setActiveTab('camera')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  activeTab === 'camera'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Camera</span>
              </button>
            </div>

            <span className="hidden text-xs text-slate-400 sm:inline">
              Press H to toggle
            </span>
          </div>

          {/* Active Tab Content */}
          {activeTab === 'actions' && (
            <div className="flex flex-wrap items-center gap-2">
              {ACTION_OPTIONS.map((opt) => {
                const active = state.action === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeAction(opt.id)}
                    className={`min-h-[40px] flex-1 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'bg-slate-100 text-slate-950'
                        : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'style' && (
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              {/* Character Switcher */}
              <div className="flex items-center gap-1 rounded-lg bg-slate-800/90 p-1">
                <button
                  type="button"
                  onClick={() => onChangeStyleTarget('boy')}
                  className={`min-h-[32px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    state.styleTarget === 'boy'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Leo
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStyleTarget('girl')}
                  className={`min-h-[32px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    state.styleTarget === 'girl'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Maya
                </button>
              </div>

              {/* Outfit Swatches */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
                  Outfit
                </span>
                {state.styleTarget === 'boy' ? (
                  <div className="flex items-center gap-1.5">
                    {(Object.keys(OUTFIT_PALETTES) as OutfitTheme[]).map((key) => {
                      const p = OUTFIT_PALETTES[key];
                      const active = state.outfit === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onChangeOutfit(key)}
                          title={p.label}
                          aria-label={`Leo ${p.label}`}
                          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-transform whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                            active
                              ? 'scale-105 border-white bg-slate-800'
                              : 'border-white/10 bg-slate-800/60 hover:border-white/30'
                          }`}
                        >
                          <span
                            className="h-5 w-5 rounded-md"
                            style={{ backgroundColor: p.swatch }}
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    {(Object.keys(GIRL_OUTFIT_PALETTES) as GirlOutfitTheme[]).map((key) => {
                      const p = GIRL_OUTFIT_PALETTES[key];
                      const active = state.girlOutfit === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onChangeGirlOutfit(key)}
                          title={p.label}
                          aria-label={`Maya ${p.label}`}
                          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-transform whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                            active
                              ? 'scale-105 border-white bg-slate-800'
                              : 'border-white/10 bg-slate-800/60 hover:border-white/30'
                          }`}
                        >
                          <span
                            className="h-5 w-5 rounded-md"
                            style={{ backgroundColor: p.swatch }}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Headwear Selector */}
              <div className="flex flex-wrap items-center gap-1.5">
                {state.styleTarget === 'boy'
                  ? BOY_HEADWEAR_OPTIONS.map((opt) => {
                      const active = state.headwear === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeHeadwear(opt.id)}
                          className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                            active
                              ? 'bg-slate-100 text-slate-950'
                              : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })
                  : GIRL_HEADWEAR_OPTIONS.map((opt) => {
                      const active = state.girlHeadwear === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeGirlHeadwear(opt.id)}
                          className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                            active
                              ? 'bg-slate-100 text-slate-950'
                              : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
              </div>
            </div>
          )}

          {activeTab === 'scene' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                {TIME_OPTIONS.map((opt) => {
                  const active = state.timeOfDay === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeTimeOfDay(opt.id)}
                      className={`min-h-[40px] flex-1 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                        active
                          ? 'bg-slate-100 text-slate-950'
                          : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleAudio}
                  aria-pressed={state.audioPlaying}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    state.audioPlaying
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {state.audioPlaying ? (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{state.audioPlaying ? 'Pause Sound' : 'Play Sound'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleAutoRotate}
                  aria-pressed={state.autoRotate}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    state.autoRotate
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Auto-Orbit</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'camera' && (
            <div className="flex flex-wrap items-center gap-2">
              {CAMERA_OPTIONS.map((opt) => {
                const active = state.cameraPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeCameraPreset(opt.id)}
                    className={`min-h-[40px] flex-1 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'bg-slate-100 text-slate-950'
                        : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
