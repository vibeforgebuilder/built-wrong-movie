import JSZip from 'jszip';
import { StoryboardProject, VoiceClipMap } from '../types/storyboard';

export interface GeneratedRepoFile {
  path: string;
  language: 'json' | 'tsx' | 'ts' | 'md' | 'yml' | 'mjs';
  content: string;
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateRemotionRepoFiles(
  project: StoryboardProject,
  voiceClips: VoiceClipMap = {},
): GeneratedRepoFile[] {
  const totalFrames = project.shots.reduce(
    (sum, s) => sum + Math.max(1, s.durationFrames),
    0,
  );

  const packageJson = JSON.stringify(
    {
      name: project.id,
      version: '1.0.0',
      private: true,
      type: 'module',
      description: `${project.title} — 2D-on-3D Video-as-Code Remotion + React Three Fiber project`,
      scripts: {
        dev: 'remotion studio',
        tts: 'node scripts/generate-tts.mjs',
        build: `remotion render src/index.ts MainComposition out/${project.id}.mp4 --width=${project.width} --height=${project.height} --gl=angle`,
        'upload:youtube': 'node scripts/upload-youtube.mjs',
      },
      dependencies: {
        '@react-three/drei': '^10.0.0',
        '@react-three/fiber': '^9.0.0',
        '@remotion/captions': '^4.0.0',
        '@remotion/cli': '^4.0.0',
        '@remotion/three': '^4.0.0',
        'msedge-tts': '^2.1.1',
        react: '^19.0.0',
        'react-dom': '^19.0.0',
        remotion: '^4.0.0',
        three: '^0.187.0',
      },
      devDependencies: {
        '@types/react': '^19.0.0',
        '@types/three': '^0.187.0',
        typescript: '^5.8.0',
      },
    },
    null,
    2,
  );

  const tsconfigJson = JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'react-jsx',
        strict: true,
        resolveJsonModule: true,
        esModuleInterop: true,
        skipLibCheck: true,
      },
      include: ['src'],
    },
    null,
    2,
  );

  let cursor = 0;
  const storyboardJsonObj = project.shots.map((shot) => {
    const entry = {
      id: shot.id,
      title: shot.title,
      sceneType: project.sceneType ?? 'railroad',
      startFrame: cursor,
      durationFrames: shot.durationFrames,
      timeMarker: shot.timeMarker,
      trackMode: shot.trackMode,
      temperatureF: shot.temperatureF,
      gapWidthMm: shot.gapWidthMm,
      metricLabel: project.metricLabel ?? 'Rail Temp',
      metricValue: shot.metricValue ?? shot.temperatureF,
      metricUnit: project.metricUnit ?? '°F',
      railHeat: shot.railHeat,
      buckleAmplitude: shot.buckleAmplitude,
      character: shot.character,
      insertProp: shot.insertProp,
      trainMode: shot.trainMode,
      transition: shot.transition,
      camera: {
        from: [shot.cameraFrom.x, shot.cameraFrom.y, shot.cameraFrom.z],
        to: [shot.cameraTo.x, shot.cameraTo.y, shot.cameraTo.z],
        lookAtFrom: [shot.lookAtFrom.x, shot.lookAtFrom.y, shot.lookAtFrom.z],
        lookAtTo: [shot.lookAtTo.x, shot.lookAtTo.y, shot.lookAtTo.z],
      },
      caption: shot.caption,
      narration: shot.narration,
    };
    cursor += shot.durationFrames;
    return entry;
  });

  const storyboardJson = JSON.stringify(storyboardJsonObj, null, 2);

  const audioManifestObj: Record<
    string,
    { file: string; voiceName: string; style: string }
  > = {};
  for (const shot of project.shots) {
    const clip = voiceClips[shot.id];
    if (clip?.audioBase64) {
      const ext = clip.mimeType === 'audio/wav' ? 'wav' : 'mp3';
      audioManifestObj[shot.id] = {
        file: `audio/${shot.id}.${ext}`,
        voiceName: clip.voiceName,
        style: clip.style,
      };
    }
  }
  const audioManifestJson = JSON.stringify(audioManifestObj, null, 2);

  const indexTs = `import { registerRoot } from 'remotion';
import { RemotionRoot } from './Root';

registerRoot(RemotionRoot);
`;

  const rootTsx = `import React from 'react';
import { Composition } from 'remotion';
import { MainComposition } from './MainComposition';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MainComposition"
        component={MainComposition}
        durationInFrames={${totalFrames}}
        fps={${project.fps}}
        width={${project.width}}
        height={${project.height}}
      />
    </>
  );
};
`;

  const mainCompositionTsx = `import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useVideoConfig,
} from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import storyboard from './data/storyboard.json';
import audioManifest from './data/audio-manifest.json';
import { CanyonTrackScene } from './scenes/CanyonTrackScene';
import { KineticCaptions } from './components/KineticCaptions';

const manifestMap = audioManifest as Record<
  string,
  { file: string; voiceName?: string } | undefined
>;

export const MainComposition: React.FC = () => {
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: '#1a1412' }}>
      {storyboard.map((shot) => {
        const audioEntry = manifestMap[shot.id];
        return (
          <Sequence
            key={shot.id}
            from={shot.startFrame}
            durationInFrames={shot.durationFrames}
          >
            <ThreeCanvas width={width} height={height} shadows>
              <CanyonTrackScene shot={shot} />
            </ThreeCanvas>
            <KineticCaptions
              caption={shot.caption}
              timeMarker={shot.timeMarker}
              durationFrames={shot.durationFrames}
              railHeat={shot.railHeat}
            />
            {audioEntry?.file ? (
              <Audio src={staticFile(audioEntry.file)} volume={0.95} />
            ) : null}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
`;

  const canyonTrackSceneTsx = `import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame, spring, useVideoConfig } from 'remotion';
import { CharacterBillboard } from '../components/CharacterBillboard';

interface ShotData {
  id: string;
  gapWidthMm: number;
  railHeat: number;
  buckleAmplitude: number;
  trackMode: string;
  character: string;
  camera: {
    from: number[];
    to: number[];
  };
}

export const CanyonTrackScene: React.FC<{ shot: ShotData }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const railColor = useMemo(() => {
    const cool = new THREE.Color('#4a6fa5');
    const warm = new THREE.Color('#ff4d6d');
    const hot = new THREE.Color('#ff9e00');
    return shot.railHeat < 0.55
      ? cool.clone().lerp(warm, shot.railHeat / 0.55)
      : warm.clone().lerp(hot, (shot.railHeat - 0.55) / 0.45);
  }, [shot.railHeat]);

  const snapProgress = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 180 },
  });

  const segments = Array.from({ length: 24 }, (_, i) => i - 12);
  const gapScale = shot.trackMode === 'continuous' ? 0 : shot.gapWidthMm * 0.015;

  return (
    <group>
      <ambientLight intensity={0.45} />
      <directionalLight position={[12, 18, 10]} intensity={1.8} castShadow />

      {/* Canyon Gravel Ballast Bed */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[6, 80]} />
        <meshStandardMaterial color="#5c5346" roughness={0.92} />
      </mesh>

      {/* Segmented Steel Rails with Expansion Gaps & Sinusoidal Snake Buckle */}
      {segments.map((idx) => {
        const zPos = idx * (1.8 + gapScale);
        const snakeOffset =
          shot.buckleAmplitude *
          snapProgress *
          Math.sin(idx * 0.65) *
          Math.exp(-Math.abs(idx) * 0.14);

        return (
          <group key={idx} position={[snakeOffset, 0.12, zPos]}>
            <mesh position={[-0.7, 0, 0]} castShadow>
              <boxGeometry args={[0.12, 0.18, 1.76]} />
              <meshStandardMaterial
                color={railColor}
                emissive={railColor}
                emissiveIntensity={shot.railHeat * 0.65}
                metalness={0.75}
                roughness={0.28}
              />
            </mesh>
            <mesh position={[0.7, 0, 0]} castShadow>
              <boxGeometry args={[0.12, 0.18, 1.76]} />
              <meshStandardMaterial
                color={railColor}
                emissive={railColor}
                emissiveIntensity={shot.railHeat * 0.65}
                metalness={0.75}
                roughness={0.28}
              />
            </mesh>
          </group>
        );
      })}

      {/* 2D-on-3D Vector Cutout Character Billboard */}
      {shot.character !== 'none' && (
        <CharacterBillboard
          characterId={shot.character}
          position={[-1.6, 1.35, 0.4]}
        />
      )}
    </group>
  );
};
`;

  const characterBillboardTsx = `import React from 'react';
import { Billboard, useTexture } from '@react-three/drei';

export const CharacterBillboard: React.FC<{
  characterId: string;
  position: [number, number, number];
  scale?: number;
}> = ({ characterId, position, scale = 1.9 }) => {
  const spritePath = \`/sprites/\${characterId}.png\`;
  const texture = useTexture(spritePath);

  return (
    <Billboard position={position} follow lockX={false} lockY={false}>
      <mesh>
        <planeGeometry args={[scale, scale * 1.35]} />
        <meshBasicMaterial map={texture} transparent alphaTest={0.1} />
      </mesh>
    </Billboard>
  );
};
`;

  const kineticCaptionsTsx = `import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

export const KineticCaptions: React.FC<{
  caption: string;
  timeMarker: string;
  durationFrames: number;
  railHeat: number;
}> = ({ caption, timeMarker, durationFrames, railHeat }) => {
  const frame = useCurrentFrame();
  const words = caption.split(/\\s+/);
  const activeIdx = Math.min(
    words.length - 1,
    Math.floor((frame / Math.max(1, durationFrames)) * words.length)
  );

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '84px 48px 140px',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.85)',
          color: railHeat > 0.75 ? '#fbbf24' : '#f8fafc',
          padding: '10px 24px',
          borderRadius: 999,
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: '0.02em',
        }}
      >
        {timeMarker}
      </div>

      <div
        style={{
          textAlign: 'center',
          fontSize: 64,
          fontWeight: 800,
          lineHeight: 1.15,
          color: '#ffffff',
          textShadow: '0 6px 24px rgba(0,0,0,0.85)',
        }}
      >
        {words.map((word, idx) => (
          <span
            key={idx}
            style={{
              color: idx === activeIdx ? '#fbbf24' : '#ffffff',
              marginRight: 16,
              display: 'inline-block',
            }}
          >
            {word}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
`;

  const generateTtsMjs = `import fs from 'node:fs/promises';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const VOICE_NAME = process.env.TTS_VOICE_NAME || 'Andrew';
const VOICE_STYLE =
  process.env.TTS_VOICE_STYLE || 'Clear, engaging, natural documentary narrator';
const FORCE_REGENERATE = process.env.FORCE_TTS === 'true';

const VOICE_MAP = {
  Andrew: 'en-US-AndrewNeural',
  Aria: 'en-US-AriaNeural',
  Brian: 'en-US-BrianNeural',
  Ava: 'en-US-AvaNeural',
  Ryan: 'en-GB-RyanNeural',
};

const STORYBOARD_PATH = path.resolve('src/data/storyboard.json');
const MANIFEST_PATH = path.resolve('src/data/audio-manifest.json');
const AUDIO_DIR = path.resolve('public/audio');

function escapeXml(input) {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function synthesizeShot(text) {
  const neuralVoice = VOICE_MAP[VOICE_NAME] || VOICE_MAP.Andrew;
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(neuralVoice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeXml(text), { rate: '+3%' });
    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  } finally {
    tts.close();
  }
}

async function main() {
  const storyboard = JSON.parse(await fs.readFile(STORYBOARD_PATH, 'utf8'));
  let manifest = {};
  try {
    manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  } catch {
    manifest = {};
  }

  await fs.mkdir(AUDIO_DIR, { recursive: true });

  for (const shot of storyboard) {
    const existingFile = manifest[shot.id]?.file;
    const relAudio = existingFile || \`audio/\${shot.id}.mp3\`;
    const absAudio = path.resolve('public', relAudio);

    let exists = false;
    try {
      await fs.access(absAudio);
      exists = true;
    } catch {
      exists = false;
    }

    if (exists && manifest[shot.id] && !FORCE_REGENERATE) {
      console.log(\`Skipping \${shot.id} (audio already cached)\`);
      continue;
    }

    const transcript = (shot.narration || shot.caption || '').trim();
    if (!transcript) continue;

    console.log(\`Synthesizing \${shot.id} directly with neural voice "\${VOICE_NAME}"...\`);
    const audioBytes = await synthesizeShot(transcript);
    await fs.writeFile(absAudio, audioBytes);

    manifest[shot.id] = {
      file: relAudio,
      voiceName: VOICE_NAME,
      style: VOICE_STYLE,
    };
  }

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\\n');
  console.log('Updated src/data/audio-manifest.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
`;

  const uploadYoutubeMjs = `import fs from 'node:fs/promises';
import path from 'node:path';

const VIDEO_FILE = path.resolve(process.env.VIDEO_FILE || 'out/${project.id}.mp4');
const CLIENT_ID = process.env.YOUTUBE_CLIENT_ID;
const CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.YOUTUBE_REFRESH_TOKEN;
const PRIVACY_STATUS = process.env.YOUTUBE_PRIVACY_STATUS || 'unlisted';

async function getAccessToken() {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    refresh_token: REFRESH_TOKEN,
    grant_type: 'refresh_token',
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!res.ok) {
    throw new Error(\`OAuth token exchange failed (\${res.status}): \${await res.text()}\`);
  }
  const json = await res.json();
  if (!json.access_token) {
    throw new Error('OAuth response did not include access_token.');
  }
  return json.access_token;
}

async function main() {
  if (!CLIENT_ID || !CLIENT_SECRET || !REFRESH_TOKEN) {
    throw new Error(
      'Missing YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, or YOUTUBE_REFRESH_TOKEN environment secrets.',
    );
  }

  const videoBuffer = await fs.readFile(VIDEO_FILE);
  const storyboard = JSON.parse(
    await fs.readFile(path.resolve('src/data/storyboard.json'), 'utf8'),
  );

  const rawTitle = ${JSON.stringify(project.title)} + ' #Shorts';
  const title = rawTitle.slice(0, 100);
  const summaryLines = storyboard.map(
    (s, idx) => \`\${idx + 1}. \${s.timeMarker} — \${s.narration || s.caption}\`,
  );
  const description = [
    ${JSON.stringify(project.subtitle)},
    '',
    'Transcript & Shot Breakdown:',
    ...summaryLines,
    '',
    '#Shorts #Engineering #Physics #VideoAsCode',
  ]
    .join('\\n')
    .slice(0, 4900);

  const accessToken = await getAccessToken();

  const initRes = await fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: \`Bearer \${accessToken}\`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(videoBuffer.byteLength),
        'X-Upload-Content-Type': 'video/mp4',
      },
      body: JSON.stringify({
        snippet: {
          title,
          description,
          categoryId: '28',
          tags: ['Shorts', 'Engineering', 'Physics', 'Animation'],
        },
        status: {
          privacyStatus: PRIVACY_STATUS,
          selfDeclaredMadeForKids: false,
        },
      }),
    },
  );

  if (!initRes.ok) {
    throw new Error(\`YouTube upload init failed (\${initRes.status}): \${await initRes.text()}\`);
  }

  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) {
    throw new Error('YouTube upload init response missing resumable upload Location header.');
  }

  const uploadRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      Authorization: \`Bearer \${accessToken}\`,
      'Content-Type': 'video/mp4',
      'Content-Length': String(videoBuffer.byteLength),
    },
    body: videoBuffer,
  });

  if (!uploadRes.ok) {
    throw new Error(\`YouTube video upload failed (\${uploadRes.status}): \${await uploadRes.text()}\`);
  }

  const uploaded = await uploadRes.json();
  console.log(\`Published YouTube Short: https://youtube.com/shorts/\${uploaded.id}\`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
`;

  const githubWorkflowYml = `name: Render & Publish YouTube Short

on:
  workflow_dispatch:
    inputs:
      privacy_status:
        description: YouTube video visibility
        type: choice
        default: unlisted
        options:
          - unlisted
          - private
          - public
      voice_name:
        description: Direct human neural voice actor (no API key required)
        type: choice
        default: Andrew
        options:
          - Andrew
          - Aria
          - Brian
          - Ava
          - Ryan
      generate_tts:
        description: Synthesize missing voiceovers directly before rendering
        type: boolean
        default: true
      upload_to_youtube:
        description: Upload rendered 9:16 MP4 to YouTube Shorts
        type: boolean
        default: true
  push:
    branches:
      - main

jobs:
  render-and-publish:
    runs-on: ubuntu-latest
    permissions:
      contents: read

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install Chromium & WebGL system libraries for Remotion ThreeCanvas
        run: |
          sudo apt-get update
          sudo apt-get install -y --no-install-recommends \\
            ffmpeg \\
            libnss3 \\
            libatk1.0-0 \\
            libatk-bridge2.0-0 \\
            libcups2 \\
            libdrm2 \\
            libxkbcommon0 \\
            libxcomposite1 \\
            libxdamage1 \\
            libxfixes3 \\
            libxrandr2 \\
            libgbm1 \\
            libpango-1.0-0 \\
            libcairo2 \\
            libasound2t64 || sudo apt-get install -y --no-install-recommends libasound2

      - name: Install Node dependencies
        run: npm ci

      - name: Generate human neural voiceovers directly (no API key required)
        if: \${{ github.event.inputs.generate_tts != 'false' }}
        env:
          TTS_VOICE_NAME: \${{ github.event.inputs.voice_name || 'Andrew' }}
        run: node scripts/generate-tts.mjs

      - name: Render 9:16 vertical MP4 via Remotion
        run: npm run build

      - name: Upload rendered MP4 build artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${project.id}-mp4
          path: out/${project.id}.mp4

      - name: Publish rendered MP4 to YouTube Shorts
        if: \${{ (github.event_name == 'workflow_dispatch' && github.event.inputs.upload_to_youtube == 'true') || (github.event_name == 'push' && secrets.YOUTUBE_REFRESH_TOKEN != '') }}
        env:
          VIDEO_FILE: out/${project.id}.mp4
          YOUTUBE_CLIENT_ID: \${{ secrets.YOUTUBE_CLIENT_ID }}
          YOUTUBE_CLIENT_SECRET: \${{ secrets.YOUTUBE_CLIENT_SECRET }}
          YOUTUBE_REFRESH_TOKEN: \${{ secrets.YOUTUBE_REFRESH_TOKEN }}
          YOUTUBE_PRIVACY_STATUS: \${{ github.event.inputs.privacy_status || 'unlisted' }}
        run: node scripts/upload-youtube.mjs
`;

  const readmeMd = `# ${project.title} — Remotion + React Three Fiber + YouTube Shorts CI

Generated by **RailCut Studio** (${project.width}x${project.height} @ ${project.fps}fps, ${totalFrames} frames).

## Quick Start

\`\`\`bash
npm install
npm run dev     # Opens Remotion Studio preview
npm run tts     # Generates missing human voiceovers directly (no API key needed)
npm run build   # Renders 9:16 vertical MP4 to out/${project.id}.mp4
\`\`\`

## Automated YouTube Shorts GitHub Action

This repository includes \`.github/workflows/render-and-upload-youtube.yml\` which:
1. Installs headless Chromium + FFmpeg + WebGL dependencies on \`ubuntu-latest\`.
2. Synthesizes missing human narration clips directly via \`scripts/generate-tts.mjs\` (zero API key required).
3. Renders \`out/${project.id}.mp4\` (${project.width}x${project.height}, 9:16 vertical) with baked human voiceover audio.
4. Uploads the MP4 to YouTube Shorts via \`scripts/upload-youtube.mjs\`.

### Required GitHub Repository Secrets (YouTube Upload Only)
Add these under **GitHub Repo → Settings → Secrets and variables → Actions**:
- \`YOUTUBE_CLIENT_ID\` — Google Cloud OAuth 2.0 Client ID (YouTube Data API v3 enabled)
- \`YOUTUBE_CLIENT_SECRET\` — Google Cloud OAuth 2.0 Client Secret
- \`YOUTUBE_REFRESH_TOKEN\` — OAuth refresh token authorized with \`https://www.googleapis.com/auth/youtube.upload\`

Then run **Actions → Render & Publish YouTube Short → Run workflow** (choose \`unlisted\`, \`private\`, or \`public\`).

## Architecture
- \`src/data/storyboard.json\`: Declarative shot list driving camera swoops, thermal stress color gradients, expansion gaps, and sinusoidal rail buckling.
- \`src/data/audio-manifest.json\`: Maps each shot ID to its \`public/audio/<shotId>.mp3\` human voiceover track.
- \`src/scenes/CanyonTrackScene.tsx\`: 3D canyon gravel bed, segmented steel rails, and thermal shader mapping.
- \`src/components/CharacterBillboard.tsx\`: Camera-facing 2D paper-cutout vector sprites inside 3D space.
- \`src/components/KineticCaptions.tsx\`: Word-synced vertical short-form captions.
`;

  return [
    { path: 'src/data/storyboard.json', language: 'json', content: storyboardJson },
    { path: 'src/data/audio-manifest.json', language: 'json', content: audioManifestJson },
    { path: 'src/index.ts', language: 'ts', content: indexTs },
    { path: 'src/Root.tsx', language: 'tsx', content: rootTsx },
    { path: 'src/MainComposition.tsx', language: 'tsx', content: mainCompositionTsx },
    { path: 'src/scenes/CanyonTrackScene.tsx', language: 'tsx', content: canyonTrackSceneTsx },
    { path: 'src/components/CharacterBillboard.tsx', language: 'tsx', content: characterBillboardTsx },
    { path: 'src/components/KineticCaptions.tsx', language: 'tsx', content: kineticCaptionsTsx },
    { path: 'scripts/generate-tts.mjs', language: 'mjs', content: generateTtsMjs },
    { path: 'scripts/upload-youtube.mjs', language: 'mjs', content: uploadYoutubeMjs },
    {
      path: '.github/workflows/render-and-upload-youtube.yml',
      language: 'yml',
      content: githubWorkflowYml,
    },
    { path: 'package.json', language: 'json', content: packageJson },
    { path: 'tsconfig.json', language: 'json', content: tsconfigJson },
    { path: 'README.md', language: 'md', content: readmeMd },
  ];
}

export async function exportRepoAsZip(
  project: StoryboardProject,
  voiceClips: VoiceClipMap = {},
): Promise<Blob> {
  const zip = new JSZip();
  const files = generateRemotionRepoFiles(project, voiceClips);
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  for (const shot of project.shots) {
    const clip = voiceClips[shot.id];
    if (clip?.audioBase64) {
      const ext = clip.mimeType === 'audio/wav' ? 'wav' : 'mp3';
      zip.file(
        `public/audio/${shot.id}.${ext}`,
        decodeBase64ToBytes(clip.audioBase64),
      );
    }
  }
  return zip.generateAsync({ type: 'blob' });
}

