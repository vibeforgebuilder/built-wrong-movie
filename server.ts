import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'railcut-studio' });
  });

  app.post('/api/generate-storyboard', async (req, res) => {
    const { prompt, shotCount = 8 } = req.body ?? {};
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'A storyboard prompt is required.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to generate new AI storyboards.',
      });
    }

    const clampedShots = Math.min(12, Math.max(4, Number(shotCount) || 8));

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a ${clampedShots}-shot 9:16 vertical animated short storyboard in the 2D-on-3D engineering parable style for: "${prompt.trim()}".`,
        config: {
          systemInstruction:
            'You are a Video-as-Code director for 9:16 vertical engineering shorts. Output concise, punchy captions (6-12 words each), dynamic camera coordinates within [-7..7] for x/y and [-6..15] for z looking near [0,0.4,0], escalating thermal railHeat (0..1) and buckleAmplitude (0..2.2) for climax shots, and use valid enum options.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              shots: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    durationFrames: { type: Type.INTEGER },
                    timeMarker: { type: Type.STRING },
                    caption: { type: Type.STRING },
                    narration: { type: Type.STRING },
                    trackMode: {
                      type: Type.STRING,
                      enum: ['gapped', 'continuous', 'split'],
                    },
                    temperatureF: { type: Type.NUMBER },
                    gapWidthMm: { type: Type.NUMBER },
                    railHeat: { type: Type.NUMBER },
                    buckleAmplitude: { type: Type.NUMBER },
                    character: {
                      type: Type.STRING,
                      enum: ['none', 'engineer', 'boss_purple', 'rival_mogul'],
                    },
                    insertProp: {
                      type: Type.STRING,
                      enum: [
                        'none',
                        'calipers',
                        'coin',
                        'paper',
                        'newspaper',
                        'stress_arrows',
                        'explosion',
                      ],
                    },
                    trainMode: {
                      type: Type.STRING,
                      enum: [
                        'none',
                        'both_racing',
                        'rival_gliding',
                        'gapped_clacking',
                        'gapped_smooth',
                        'rival_derail',
                      ],
                    },
                    transition: {
                      type: Type.STRING,
                      enum: ['cut', 'swoop', 'whip_pan'],
                    },
                    cameraFrom: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        z: { type: Type.NUMBER },
                      },
                      required: ['x', 'y', 'z'],
                    },
                    cameraTo: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        z: { type: Type.NUMBER },
                      },
                      required: ['x', 'y', 'z'],
                    },
                    lookAtFrom: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        z: { type: Type.NUMBER },
                      },
                      required: ['x', 'y', 'z'],
                    },
                    lookAtTo: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        z: { type: Type.NUMBER },
                      },
                      required: ['x', 'y', 'z'],
                    },
                  },
                  required: [
                    'id',
                    'title',
                    'durationFrames',
                    'timeMarker',
                    'caption',
                    'narration',
                    'trackMode',
                    'temperatureF',
                    'gapWidthMm',
                    'railHeat',
                    'buckleAmplitude',
                    'character',
                    'insertProp',
                    'trainMode',
                    'transition',
                    'cameraFrom',
                    'cameraTo',
                    'lookAtFrom',
                    'lookAtTo',
                  ],
                },
              },
            },
            required: ['title', 'subtitle', 'shots'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (!Array.isArray(parsed.shots) || parsed.shots.length === 0) {
        return res.status(502).json({
          error: 'Model returned an empty storyboard. Please try refining your prompt.',
        });
      }

      const projectId = String(parsed.title || 'ai-video-short')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'ai-video-short';

      return res.json({
        project: {
          id: projectId,
          title: parsed.title || 'AI Generated Engineering Short',
          subtitle: parsed.subtitle || '2D-on-3D Video-as-Code Storyboard',
          fps: 30,
          width: 1080,
          height: 1920,
          shots: parsed.shots,
        },
      });
    } catch (error) {
      console.error('Gemini storyboard generation error:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to generate storyboard.';
      return res.status(500).json({ error: message });
    }
  });

  const EDGE_VOICE_MAP: Record<string, string> = {
    Andrew: 'en-US-AndrewNeural',
    Aria: 'en-US-AriaNeural',
    Brian: 'en-US-BrianNeural',
    Ava: 'en-US-AvaNeural',
    Ryan: 'en-GB-RyanNeural',
    Kore: 'en-US-AvaNeural',
    Puck: 'en-US-AriaNeural',
    Charon: 'en-US-BrianNeural',
    Fenrir: 'en-GB-RyanNeural',
    Zephyr: 'en-US-AndrewNeural',
  };

  function resolveProsody(style: string): { rate: string; pitch: string } {
    const lower = style.toLowerCase();
    if (lower.includes('fast') || lower.includes('energetic')) {
      return { rate: '+10%', pitch: '+3Hz' };
    }
    if (lower.includes('dramatic') || lower.includes('suspense')) {
      return { rate: '-6%', pitch: '-4Hz' };
    }
    if (lower.includes('calm') || lower.includes('professor')) {
      return { rate: '-4%', pitch: '-2Hz' };
    }
    return { rate: '+3%', pitch: '+0Hz' };
  }

  function escapeXml(input: string): string {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  app.post('/api/tts', async (req, res) => {
    const { text, voiceName = 'Andrew', style = '' } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Transcript text is required.' });
    }
    const trimmedText = text.trim();
    if (trimmedText.length > 2500) {
      return res.status(400).json({
        error: 'Transcript text must be 2500 characters or fewer per shot.',
      });
    }

    if (typeof voiceName !== 'string' || !EDGE_VOICE_MAP[voiceName]) {
      return res.status(400).json({
        error:
          'Invalid voiceName. Choose Andrew, Aria, Brian, Ava, or Ryan.',
      });
    }

    const neuralVoice = EDGE_VOICE_MAP[voiceName];
    const prosody = resolveProsody(typeof style === 'string' ? style : '');
    const tts = new MsEdgeTTS();

    try {
      await tts.setMetadata(
        neuralVoice,
        OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3,
      );
      const { audioStream } = tts.toStream(escapeXml(trimmedText), prosody);
      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const audioBuffer = Buffer.concat(chunks);
      if (audioBuffer.byteLength === 0) {
        return res.status(502).json({
          error: 'Voice synthesis returned an empty audio stream.',
        });
      }

      return res.json({
        audioBase64: audioBuffer.toString('base64'),
        mimeType: 'audio/mpeg',
        voiceName,
      });
    } catch (error) {
      console.error('Direct neural TTS generation error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to generate human voiceover.';
      return res.status(500).json({ error: message });
    } finally {
      try {
        tts.close();
      } catch {
        // Ignore socket cleanup errors
      }
    }
  });


  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RailCut Studio server listening on http://localhost:${PORT}`);
  });
}

startServer();
