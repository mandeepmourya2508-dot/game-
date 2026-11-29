import { ChangeEvent, useState } from 'react';
import { Camera, Download, Film, ImagePlus, Loader2, X } from 'lucide-react';

interface VideoStudioModalProps {
  open: boolean;
  onClose: () => void;
  onCaptureSceneFrame: () => string | null;
}

const PROMPT_PRESETS = [
  'The children wave happily and smile while warm morning sunlight filters through gently swaying park trees and flower petals drift along the cobblestone path.',
  'Cinematic slow dolly-in as birds flutter past the park lantern and leaves shimmer in golden hour light.',
  'Playful dynamic camera orbit as the kids hop joyfully beside the garden flowers and wooden bench.',
];

export function VideoStudioModal({
  open,
  onClose,
  onCaptureSceneFrame,
}: VideoStudioModalProps) {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/png');
  const [prompt, setPrompt] = useState(PROMPT_PRESETS[0]);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [duration, setDuration] = useState<'5s' | '8s' | '10s'>('8s');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image must be under 8 MB.');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setImageMimeType(file.type);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCapture3D = () => {
    const shot = onCaptureSceneFrame();
    if (shot) {
      setImageDataUrl(shot);
      setImageMimeType('image/png');
      setError(null);
    }
  };

  const handleUseReferencePhoto = async () => {
    try {
      const res = await fetch('/assets/aistudio/Gemini_Generated_Image_iz14criz14criz14_68707e69.png');
      if (!res.ok) throw new Error('Reference artwork not found.');
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImageDataUrl(reader.result);
          setImageMimeType(blob.type || 'image/png');
          setError(null);
        }
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reference image.');
    }
  };

  const handleGenerate = async () => {
    if (prompt.trim().length < 3) {
      setError('Please describe the video motion.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          aspectRatio,
          duration,
          imageBase64: imageDataUrl ?? undefined,
          imageMimeType: imageDataUrl ? imageMimeType : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      if (data.videoBase64) {
        setVideoSrc(`data:${data.mimeType || 'video/mp4'};base64,${data.videoBase64}`);
      } else if (data.videoUri) {
        setVideoSrc(data.videoUri);
      } else {
        throw new Error('No video stream was returned.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Animate Image to Video Studio"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-slate-900 text-slate-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Film className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold leading-tight">
                Animate Image to Video
              </h2>
              <p className="text-xs text-slate-400">
                Upload a photo or snapshot the 3D scene to render a 16:9 or 9:16 video clip
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Video Studio"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-5 overflow-y-auto p-5 md:grid-cols-2">
          {/* Left Column: Image Source & Settings */}
          <div className="flex flex-col gap-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">Source Frame (Optional)</span>
                {imageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setImageDataUrl(null)}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Clear Frame
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700">
                  <ImagePlus className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleCapture3D}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/12 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
                >
                  <Camera className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>Snapshot 3D Scene</span>
                </button>

                <button
                  type="button"
                  onClick={handleUseReferencePhoto}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/12 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
                >
                  <span>Park Artwork</span>
                </button>
              </div>

              {imageDataUrl && (
                <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-slate-950">
                  <img
                    src={imageDataUrl}
                    alt="Selected video starting frame"
                    className="h-40 w-full object-contain"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="video-motion-prompt" className="mb-1.5 block text-xs font-medium text-slate-300">
                Motion Prompt
              </label>
              <textarea
                id="video-motion-prompt"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                placeholder="Describe how the camera and characters should move..."
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PROMPT_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPrompt(preset)}
                    className="rounded-md bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
                  >
                    Preset {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-300">
                  Aspect Ratio
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950 p-1">
                  {(['16:9', '9:16'] as const).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setAspectRatio(ar)}
                      className={`min-h-[34px] rounded-md text-xs font-medium transition-colors ${
                        aspectRatio === ar
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {ar}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-300">
                  Duration
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950 p-1">
                  {(['5s', '8s', '10s'] as const).map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setDuration(dur)}
                      className={`min-h-[34px] rounded-md text-xs font-medium transition-colors ${
                        duration === dur
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {dur}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Generating Video...</span>
                </>
              ) : (
                <>
                  <Film className="h-4 w-4" aria-hidden="true" />
                  <span>Generate Video</span>
                </>
              )}
            </button>
          </div>

          {/* Right Column: Output Video Preview & Error Feedback */}
          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-slate-950 p-4">
            {error ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
                <p className="font-semibold text-rose-100">Video Generation Notice</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-200/90">{error}</p>
                <p className="mt-2 text-[11px] text-rose-200/75">
                  Video generation requires a billing-enabled GEMINI_API_KEY configured in Settings &gt; Secrets.
                </p>
              </div>
            ) : videoSrc ? (
              <div className="flex flex-col gap-3">
                <video
                  src={videoSrc}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="max-h-[360px] w-full rounded-lg bg-black object-contain"
                />
                <a
                  href={videoSrc}
                  download="leo-maya-park-animation.mp4"
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-white/12 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download MP4</span>
                </a>
              </div>
            ) : (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center text-slate-400">
                <Film className="mb-2 h-8 w-8 text-slate-600" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-300">Video Preview Ready</p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Choose a frame or prompt on the left and click Generate Video to render an animated clip.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
