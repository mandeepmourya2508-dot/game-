import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientAudioEngine } from './audio/AmbientAudioEngine';
import { ControlOverlay } from './components/ControlOverlay';
import { GameHudOverlay } from './components/GameHudOverlay';
import { MusicStudioModal } from './components/MusicStudioModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ParkExplorerModal } from './components/ParkExplorerModal';
import { VideoStudioModal } from './components/VideoStudioModal';
import { BoySceneManager } from './scene/BoySceneManager';
import {
  AppMode,
  BoyAction,
  BoySceneState,
  CameraPreset,
  CharacterStyleTarget,
  GameHudState,
  GirlHeadwearStyle,
  GirlOutfitTheme,
  HeadwearStyle,
  OutfitTheme,
  TimeOfDay,
} from './scene/types';

const INITIAL_HUD: GameHudState = {
  score: 0,
  bestScore: 0,
  hearts: 3,
  maxHearts: 3,
  starsCollected: 0,
  targetStars: 20,
  combo: 1,
  wave: 1,
  dashReadyRatio: 1,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<BoySceneManager | null>(null);
  const audioRef = useRef<AmbientAudioEngine | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const [sceneState, setSceneState] = useState<BoySceneState>({
    action: 'idle',
    styleTarget: 'boy',
    outfit: 'varsity',
    headwear: 'none',
    girlOutfit: 'coral',
    girlHeadwear: 'none',
    timeOfDay: 'morning',
    cameraPreset: 'full',
    autoRotate: false,
    audioPlaying: false,
  });

  const [appMode, setAppMode] = useState<AppMode>('title');
  const [hud, setHud] = useState<GameHudState>(INITIAL_HUD);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [aiTrackLabel, setAiTrackLabel] = useState<string | null>(null);

  const [videoOpen, setVideoOpen] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [feedbackText, setFeedbackText] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackText(msg);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackText(null);
    }, 2400);
  }, []);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const audio = new AmbientAudioEngine();
    audioRef.current = audio;

    const manager = new BoySceneManager(container, {
      onInteractFeedback: showFeedback,
      onContextLost: setContextLost,
      onGameHud: setHud,
      onGameSfx: (event, combo) => audio.playSfx(event, combo),
      onGameFinish: (outcome, finalHud) => {
        setHud(finalHud);
        setAppMode(outcome);
        managerRef.current?.setAppMode(outcome);
      },
    });
    managerRef.current = manager;

    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      audio.dispose();
      audioRef.current = null;
      manager.dispose();
      managerRef.current = null;
    };
  }, [showFeedback]);

  const applyAppMode = useCallback(
    (nextMode: AppMode) => {
      setAppMode(nextMode);
      managerRef.current?.setAppMode(nextMode, sceneState.autoRotate);
    },
    [sceneState.autoRotate],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (videoOpen) setVideoOpen(false);
        else if (musicOpen) setMusicOpen(false);
        else if (mapOpen) setMapOpen(false);
        else if (appMode === 'playing') applyAppMode('paused');
        else if (appMode === 'paused') applyAppMode('playing');
      } else if ((e.key === 'h' || e.key === 'H') && appMode === 'showcase') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appMode, applyAppMode, mapOpen, musicOpen, videoOpen]);

  const handleAction = useCallback((action: BoyAction) => {
    setSceneState((s) => ({ ...s, action }));
    managerRef.current?.setAction(action);
  }, []);

  const handleStyleTarget = useCallback((styleTarget: CharacterStyleTarget) => {
    setSceneState((s) => ({ ...s, styleTarget }));
  }, []);

  const handleOutfit = useCallback((outfit: OutfitTheme) => {
    setSceneState((s) => ({ ...s, outfit }));
    managerRef.current?.setOutfit(outfit);
  }, []);

  const handleHeadwear = useCallback((headwear: HeadwearStyle) => {
    setSceneState((s) => ({ ...s, headwear }));
    managerRef.current?.setHeadwear(headwear);
  }, []);

  const handleGirlOutfit = useCallback((girlOutfit: GirlOutfitTheme) => {
    setSceneState((s) => ({ ...s, girlOutfit }));
    managerRef.current?.setGirlOutfit(girlOutfit);
  }, []);

  const handleGirlHeadwear = useCallback((girlHeadwear: GirlHeadwearStyle) => {
    setSceneState((s) => ({ ...s, girlHeadwear }));
    managerRef.current?.setGirlHeadwear(girlHeadwear);
  }, []);

  const handleTimeOfDay = useCallback((timeOfDay: TimeOfDay) => {
    setSceneState((s) => ({ ...s, timeOfDay }));
    managerRef.current?.setTimeOfDay(timeOfDay);
    audioRef.current?.setTimeOfDay(timeOfDay);
  }, []);

  const handleCameraPreset = useCallback((cameraPreset: CameraPreset) => {
    setSceneState((s) => ({ ...s, cameraPreset }));
    managerRef.current?.setCameraPreset(cameraPreset);
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setSceneState((s) => {
      const next = !s.autoRotate;
      managerRef.current?.setAutoRotate(next);
      return { ...s, autoRotate: next };
    });
  }, []);

  const handleToggleAudio = useCallback(() => {
    const engine = audioRef.current;
    if (!engine) return;
    const next = !engine.isPlaying();
    engine.setTimeOfDay(sceneState.timeOfDay);
    setSceneState((s) => ({ ...s, audioPlaying: next }));
    void engine.setPlaying(next).then((confirmed) => {
      setSceneState((s) =>
        s.audioPlaying === confirmed ? s : { ...s, audioPlaying: confirmed },
      );
    });
  }, [sceneState.timeOfDay]);

  const handleToggleSfxMute = useCallback(() => {
    setSfxMuted((prev) => {
      const next = !prev;
      audioRef.current?.setSfxMuted(next);
      return next;
    });
  }, []);

  const handleUseAiSoundtrack = useCallback((audioUrl: string, label: string) => {
    setAiTrackLabel(label);
    setSceneState((s) => ({ ...s, audioPlaying: true }));
    void audioRef.current?.setAiTrack(audioUrl, label);
  }, []);

  const handleCaptureSceneFrame = useCallback(() => {
    return managerRef.current?.captureSnapshotDataUrl() ?? null;
  }, []);

  const isLightSky = sceneState.timeOfDay !== 'twilight';

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-slate-950">
      {mapsQuotaExceeded && (
        <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-950 underline hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Dedicated stable WebGL mount container outside React HUD state */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 h-full w-full"
        aria-label="Interactive 3D courtyard scene of Leo and Maya"
      />

      {contextLost && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/95 p-6 text-center text-slate-200">
          <div className="max-w-sm rounded-2xl border border-white/10 bg-slate-900 p-6">
            <h2 className="font-display text-lg font-semibold">
              3D View Paused
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Graphics context was interrupted and will resume automatically when available.
            </p>
          </div>
        </div>
      )}

      <GameHudOverlay
        mode={appMode}
        hud={hud}
        sfxMuted={sfxMuted}
        isLightSky={isLightSky}
        onStartGame={() => applyAppMode('playing')}
        onResumeGame={() => applyAppMode('playing')}
        onPauseGame={() => applyAppMode('paused')}
        onEnterShowcase={() => applyAppMode('showcase')}
        onReturnTitle={() => applyAppMode('title')}
        onToggleSfxMute={handleToggleSfxMute}
        onOpenVideoStudio={() => setVideoOpen(true)}
        onOpenMusicStudio={() => setMusicOpen(true)}
        onOpenParkMap={() => setMapOpen(true)}
        onTouchMove={(dx, dz) => managerRef.current?.setVirtualMove(dx, dz)}
        onTouchJump={() => managerRef.current?.triggerGameJump()}
        onTouchJumpRelease={() => managerRef.current?.releaseGameJump()}
        onTouchDash={() => managerRef.current?.triggerGameDash()}
      />

      {appMode === 'showcase' && (
        <ControlOverlay
          state={sceneState}
          collapsed={dockCollapsed}
          feedbackText={feedbackText}
          aiTrackLabel={aiTrackLabel}
          onToggleCollapse={() => setDockCollapsed((v) => !v)}
          onChangeAction={handleAction}
          onChangeStyleTarget={handleStyleTarget}
          onChangeOutfit={handleOutfit}
          onChangeHeadwear={handleHeadwear}
          onChangeGirlOutfit={handleGirlOutfit}
          onChangeGirlHeadwear={handleGirlHeadwear}
          onChangeTimeOfDay={handleTimeOfDay}
          onChangeCameraPreset={handleCameraPreset}
          onToggleAutoRotate={handleToggleAutoRotate}
          onToggleAudio={handleToggleAudio}
          onStartGame={() => applyAppMode('playing')}
          onOpenVideoStudio={() => setVideoOpen(true)}
          onOpenMusicStudio={() => setMusicOpen(true)}
          onOpenParkMap={() => setMapOpen(true)}
        />
      )}

      <VideoStudioModal
        open={videoOpen}
        onClose={() => setVideoOpen(false)}
        onCaptureSceneFrame={handleCaptureSceneFrame}
      />

      <MusicStudioModal
        open={musicOpen}
        onClose={() => setMusicOpen(false)}
        onCaptureSceneFrame={handleCaptureSceneFrame}
        onUseAsSoundtrack={handleUseAiSoundtrack}
      />

      <ParkExplorerModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
      />

      <OfflineIndicator />
    </main>
  );
}
