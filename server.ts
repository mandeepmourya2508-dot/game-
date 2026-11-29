import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_ASPECT_RATIOS = new Set(['16:9', '9:16']);
const ALLOWED_DURATIONS = new Set(['5s', '8s', '10s']);
const ALLOWED_MUSIC_MODELS = new Set(['lyria-3-clip-preview', 'lyria-3-pro-preview']);
const MAX_BASE64_CHARS = 12_000_000;

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured. Select a billing-enabled API key in Settings > Secrets.'),
      { status: 500 },
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function cleanBase64(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  const commaIdx = trimmed.indexOf('base64,');
  return commaIdx >= 0 ? trimmed.slice(commaIdx + 7) : trimmed;
}

function extractApiError(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const rec = err as { status?: number; code?: number; message?: string };
    const status =
      typeof rec.status === 'number' && rec.status >= 400 && rec.status < 600
        ? rec.status
        : typeof rec.code === 'number' && rec.code >= 400 && rec.code < 600
          ? rec.code
          : 500;
    const message =
      typeof rec.message === 'string' && rec.message.trim().length > 0
        ? rec.message
        : 'Upstream Gemini API request failed.';
    return { status, message };
  }
  return { status: 500, message: 'Unexpected server error.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/video/generate', async (req: Request, res: Response) => {
    try {
      const { prompt, aspectRatio, duration, imageBase64, imageMimeType } = req.body ?? {};

      if (typeof prompt !== 'string' || prompt.trim().length < 3 || prompt.length > 1000) {
        res.status(400).json({ error: 'Prompt must be between 3 and 1000 characters.' });
        return;
      }

      const safeAspect = ALLOWED_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : '16:9';
      const safeDuration = ALLOWED_DURATIONS.has(duration) ? duration : '8s';

      let cleanImg = '';
      let safeMime = 'image/png';
      if (imageBase64 !== undefined && imageBase64 !== null && imageBase64 !== '') {
        cleanImg = cleanBase64(imageBase64);
        if (!cleanImg || cleanImg.length > MAX_BASE64_CHARS) {
          res.status(400).json({ error: 'Image payload is invalid or exceeds 9 MB.' });
          return;
        }
        if (typeof imageMimeType !== 'string' || !ALLOWED_IMAGE_MIMES.has(imageMimeType)) {
          res.status(400).json({ error: 'Image must be PNG, JPEG, or WebP.' });
          return;
        }
        safeMime = imageMimeType;
      }

      const ai = getGenAIClient();
      const interactionInput = cleanImg
        ? [
            {
              type: 'image' as const,
              mime_type: safeMime,
              data: cleanImg,
            },
            {
              type: 'text' as const,
              text: prompt.trim(),
            },
          ]
        : prompt.trim();

      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: interactionInput,
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: safeAspect,
            duration: safeDuration,
            resolution: '720p',
          },
        },
        { timeout: 300000 },
      );

      const videoPart = interaction.output_video;
      if (!videoPart || (!videoPart.data && !videoPart.uri)) {
        res.status(502).json({ error: 'Video model completed without returning video output.' });
        return;
      }

      res.json({
        videoBase64: videoPart.data ?? null,
        videoUri: videoPart.uri ?? null,
        mimeType: videoPart.mime_type || 'video/mp4',
        aspectRatio: safeAspect,
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/music/generate', async (req: Request, res: Response) => {
    try {
      const { prompt, model, imageBase64, imageMimeType } = req.body ?? {};

      if (typeof prompt !== 'string' || prompt.trim().length < 3 || prompt.length > 1000) {
        res.status(400).json({ error: 'Prompt must be between 3 and 1000 characters.' });
        return;
      }

      const safeModel = ALLOWED_MUSIC_MODELS.has(model) ? model : 'lyria-3-clip-preview';

      let cleanImg = '';
      let safeMime = 'image/png';
      if (imageBase64 !== undefined && imageBase64 !== null && imageBase64 !== '') {
        cleanImg = cleanBase64(imageBase64);
        if (!cleanImg || cleanImg.length > MAX_BASE64_CHARS) {
          res.status(400).json({ error: 'Image payload is invalid or exceeds 9 MB.' });
          return;
        }
        if (typeof imageMimeType !== 'string' || !ALLOWED_IMAGE_MIMES.has(imageMimeType)) {
          res.status(400).json({ error: 'Image must be PNG, JPEG, or WebP.' });
          return;
        }
        safeMime = imageMimeType;
      }

      const ai = getGenAIClient();
      const contents = cleanImg
        ? {
            parts: [
              { text: prompt.trim() },
              { inlineData: { data: cleanImg, mimeType: safeMime } },
            ],
          }
        : prompt.trim();

      const stream = await ai.models.generateContentStream({
        model: safeModel,
        contents,
      });

      let audioBase64 = '';
      let lyrics = '';
      let mimeType = 'audio/wav';

      for await (const chunk of stream) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;

        for (const part of parts) {
          if (part.inlineData?.data) {
            if (!audioBase64 && part.inlineData.mimeType) {
              mimeType = part.inlineData.mimeType;
            }
            audioBase64 += part.inlineData.data;
          }
          if (part.text && !lyrics) {
            lyrics = part.text;
          }
        }
      }

      if (!audioBase64) {
        res.status(502).json({ error: 'Music model completed without returning audio output.' });
        return;
      }

      res.json({
        audioBase64,
        mimeType,
        lyrics,
        model: safeModel,
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
