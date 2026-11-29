import { useState } from 'react';
import { Camera, Check, Download, Loader2, Music, Play, X } from 'lucide-react';

interface MusicStudioModalProps {
  open: boolean;
  onClose: () => void;
  onCaptureSceneFrame: () => string | null;
  onUseAsSoundtrack: (audioUrl: string, label: string) => void;
}

const MUSIC_PRESETS = [
  {
    label: 'Morning Courtyard',
    prompt: 'Warm sunlit acoustic guitar, gentle pizzicato strings, soft flutes, cheerful park morning atmosphere, instrumental.',
  },
  {
    label: 'Golden Hour Breeze',
    prompt: 'Nostalgic indie acoustic piano, warm Rhodes chords, soft brushed percussion, golden sunset mood, instrumental.',
  },
  {
    label: 'Playful Park Dash',
    prompt: 'Upbeat playful marimba, acoustic bass, crisp tambourine and cheerful whistling melody for a park adventure game.',
  },
  {
    label: 'Twilight Lullaby',
    prompt: 'Calm celestial harp, warm mellow cello pad, gentle chimes under evening lantern light, instrumental.',
  },
];

export function MusicStudioModal({
  open,
  onClose,
  onCaptureSceneFrame,
  onUseAsSoundtrack,
}: MusicStudioModalProps) {
  const [model, setModel] = useState<'lyria-3-clip-preview' | 'lyria-3-pro-preview'>(
    'lyria-3-clip-preview',
  );
  const [prompt, setPrompt] = useState(MUSIC_PRESETS[0].prompt);
  const [inspireFromScene, setInspireFromScene] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [lyrics, setLyrics] = useState<string>('');
  const [applied, setApplied] = useState(false);

  if (!open) return null;

  const handleGenerate = async () => {
    if (prompt.trim().length < 3) {
      setError('Please describe the music mood or instruments.');
      return;
    }

    setLoading(true);
    setError(null);
    setApplied(false);

    try {
      let imageBase64: string | undefined;
      let imageMimeType: string | undefined;

      if (inspireFromScene) {
        const snap = onCaptureSceneFrame();
        if (snap) {
          imageBase64 = snap;
          imageMimeType = 'image/png';
        }
      }

      const res = await fetch('/api/music/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          model,
          imageBase64,
          imageMimeType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      if (!data.audioBase64) {
        throw new Error('No audio track returned.');
      }

      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      const nextUrl = URL.createObjectURL(blob);

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      setAudioUrl(nextUrl);
      setLyrics(data.lyrics || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Music generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToScene = () => {
    if (!audioUrl) return;
    const label =
      model === 'lyria-3-clip-preview' ? 'AI Clip Track' : 'AI Pro Track';
    onUseAsSoundtrack(audioUrl, label);
    setApplied(true);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AI Music Studio"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-slate-900 text-slate-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Music className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold leading-tight">
                AI Music Generator
              </h2>
              <p className="text-xs text-slate-400">
                Compose a 30s clip or full-length soundtrack for Leo &amp; Maya&apos;s park
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Music Studio"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-300">
              Track Length &amp; Model
            </span>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setModel('lyria-3-clip-preview')}
                className={`min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  model === 'lyria-3-clip-preview'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Short Clip · Up to 30s
              </button>
              <button
                type="button"
                onClick={() => setModel('lyria-3-pro-preview')}
                className={`min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  model === 'lyria-3-pro-preview'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Full Track · Lyria Pro
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="music-prompt" className="mb-1.5 block text-xs font-medium text-slate-300">
              Musical Prompt
            </label>
            <textarea
              id="music-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full rounded-xl border border-white/12 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              placeholder="Describe instruments, tempo, and mood..."
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {MUSIC_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setPrompt(preset.prompt)}
                  className="rounded-md bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={inspireFromScene}
              onChange={(e) => setInspireFromScene(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-slate-950 text-amber-500 focus:ring-amber-400"
            />
            <Camera className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>Match current 3D scene lighting &amp; mood</span>
          </label>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Composing Soundtrack...</span>
              </>
            ) : (
              <>
                <Music className="h-4 w-4" aria-hidden="true" />
                <span>Generate Music</span>
              </>
            )}
          </button>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
              <p className="font-semibold text-rose-100">Music Generation Notice</p>
              <p className="mt-1 text-xs leading-relaxed text-rose-200/90">{error}</p>
              <p className="mt-2 text-[11px] text-rose-200/75">
                AI music generation requires a billing-enabled GEMINI_API_KEY configured in Settings &gt; Secrets.
              </p>
            </div>
          )}

          {audioUrl && (
            <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-slate-950 p-4">
              <audio src={audioUrl} controls className="w-full" />

              {lyrics && (
                <div className="max-h-28 overflow-y-auto rounded-lg bg-slate-900 p-3 text-xs whitespace-pre-wrap text-slate-300">
                  {lyrics}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleApplyToScene}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  {applied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Active Park Soundtrack</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Use as Park Soundtrack</span>
                    </>
                  )}
                </button>
                <a
                  href={audioUrl}
                  download="leo-maya-soundtrack.wav"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download WAV</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
