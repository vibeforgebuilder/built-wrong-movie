import {
  EvaluatedTimelineFrame,
  StoryboardProject,
  VoiceClipMap,
} from '../types/storyboard';
import { getShotStartFrames, railHeatToHex } from './thermalPhysics';

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawCompositeFrame(params: {
  ctx: CanvasRenderingContext2D;
  sourceCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  project: StoryboardProject;
  evaluation: EvaluatedTimelineFrame;
}) {
  const { ctx, sourceCanvas, width, height, project, evaluation } = params;
  const shot = evaluation.shot;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#141923';
  ctx.fillRect(0, 0, width, height);

  if (sourceCanvas.width > 0 && sourceCanvas.height > 0) {
    ctx.drawImage(sourceCanvas, 0, 0, width, height);
  }

  // Top gradient overlay
  const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.16);
  topGrad.addColorStop(0, 'rgba(0,0,0,0.78)');
  topGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, height * 0.16);

  // Top HUD text
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 20px Inter, system-ui, sans-serif';
  ctx.fillText(shot.timeMarker, 28, 26);

  const metricText =
    project.sceneType && project.sceneType !== 'railroad'
      ? `${project.metricLabel ?? 'Load'}: ${shot.metricValue ?? project.metricMin ?? 0} ${project.metricUnit ?? ''}`
      : `${shot.temperatureF}°F · Gap ${shot.gapWidthMm.toFixed(1)} mm`;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px ui-monospace, monospace';
  ctx.fillText(metricText, 28, 54);

  // Right stress badge
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 18px Inter, system-ui, sans-serif';
  const statusLabel =
    shot.buckleAmplitude > 0.35
      ? 'CRITICAL FAILURE'
      : shot.railHeat > 0.6
        ? 'HIGH STRESS'
        : 'PHYSICS STATE';
  ctx.fillText(statusLabel, width - 28, 26);

  ctx.fillStyle = railHeatToHex(shot.railHeat);
  drawRoundedRect(ctx, width - 160, 56, 48, 16, 4);
  ctx.fill();

  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 20px ui-monospace, monospace';
  const stressVal =
    project.sceneType && project.sceneType !== 'railroad'
      ? `${Math.round(shot.railHeat * 100)}% Stress`
      : `${shot.trackMode === 'gapped' ? 0 : Math.round(shot.railHeat * 82)} MPa`;
  ctx.fillText(stressVal, width - 28, 52);

  // Bottom gradient overlay
  const botGrad = ctx.createLinearGradient(0, height * 0.72, 0, height);
  botGrad.addColorStop(0, 'rgba(0,0,0,0)');
  botGrad.addColorStop(1, 'rgba(0,0,0,0.88)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, height * 0.72, width, height * 0.28);

  // Word-highlighted kinetic captions
  const words = evaluation.activeCaptionWords;
  const maxWidth = width - 72;
  ctx.font = '800 38px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const lines: { word: string; idx: number; w: number }[][] = [[]];
  let lineWidth = 0;
  const spaceW = 12;

  words.forEach((word, idx) => {
    const w = ctx.measureText(word).width;
    if (lineWidth > 0 && lineWidth + spaceW + w > maxWidth) {
      lines.push([{ word, idx, w }]);
      lineWidth = w;
    } else {
      lines[lines.length - 1].push({ word, idx, w });
      lineWidth += (lineWidth > 0 ? spaceW : 0) + w;
    }
  });

  const lineHeight = 48;
  const startY = height - 48 - (lines.length - 1) * lineHeight;

  lines.forEach((line, lineIdx) => {
    const totalLineW =
      line.reduce((sum, item) => sum + item.w, 0) +
      Math.max(0, line.length - 1) * spaceW;
    let x = (width - totalLineW) / 2;
    const y = startY + lineIdx * lineHeight;

    for (const item of line) {
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 12;
      ctx.fillStyle =
        item.idx === evaluation.highlightedWordIndex ? '#fbbf24' : '#ffffff';
      ctx.fillText(item.word, x, y);
      x += item.w + spaceW;
    }
  });
  ctx.shadowBlur = 0;
}

export async function recordMovieToVideoBlob(params: {
  project: StoryboardProject;
  sourceCanvas: HTMLCanvasElement;
  voiceClips: VoiceClipMap;
  getEvaluationAtFrame: (frame: number) => EvaluatedTimelineFrame;
  onFrameStep: (frame: number) => void;
  onProgress: (pct: number) => void;
  signal?: AbortSignal;
}): Promise<Blob> {
  const {
    project,
    sourceCanvas,
    voiceClips,
    getEvaluationAtFrame,
    onFrameStep,
    onProgress,
    signal,
  } = params;

  const width = 720;
  const height = 1280;
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D compositor canvas for recording.');
  }

  const totalFrames = project.shots.reduce(
    (sum, s) => sum + Math.max(1, s.durationFrames),
    0,
  );
  const fps = project.fps || 30;
  const totalDurationMs = (totalFrames / fps) * 1000;

  // Prepare mixed audio track from generated human voiceover clips
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  let audioCtx: AudioContext | null = null;
  let dest: MediaStreamAudioDestinationNode | null = null;
  const scheduledSources: AudioBufferSourceNode[] = [];

  if (AudioCtx) {
    audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    dest = audioCtx.createMediaStreamDestination();
    const starts = getShotStartFrames(project.shots);

    for (let i = 0; i < project.shots.length; i++) {
      const shot = project.shots[i];
      const clip = voiceClips[shot.id];
      if (!clip?.audioBase64) continue;
      try {
        const buffer = await audioCtx.decodeAudioData(
          base64ToArrayBuffer(clip.audioBase64),
        );
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(dest);
        const offsetSec = (starts[i] ?? 0) / fps;
        source.start(audioCtx.currentTime + offsetSec + 0.05);
        scheduledSources.push(source);
      } catch {
        // Skip invalid audio buffer gracefully
      }
    }
  }

  const videoStream = offscreen.captureStream(fps);
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
  if (dest) {
    tracks.push(...dest.stream.getAudioTracks());
  }
  const combinedStream = new MediaStream(tracks);

  const mimeCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const selectedMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

  const recorder = new MediaRecorder(
    combinedStream,
    selectedMime
      ? { mimeType: selectedMime, videoBitsPerSecond: 4_500_000 }
      : undefined,
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  return new Promise<Blob>((resolve, reject) => {
    let rafId = 0;
    let finished = false;
    const startTime = performance.now();

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      scheduledSources.forEach((s) => {
        try {
          s.stop();
        } catch {
          // ignore
        }
      });
      tracks.forEach((t) => t.stop());
      audioCtx?.close().catch(() => {});
    };

    if (signal) {
      signal.addEventListener('abort', () => {
        if (finished) return;
        finished = true;
        try {
          recorder.stop();
        } catch {
          // ignore
        }
        cleanup();
        reject(new Error('Recording canceled.'));
      });
    }

    recorder.onerror = () => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error('Browser video recording failed.'));
    };

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      cleanup();
      resolve(new Blob(chunks, { type: recorder.mimeType || 'video/webm' }));
    };

    onFrameStep(0);
    recorder.start(250);

    const tick = () => {
      if (finished) return;
      const elapsed = performance.now() - startTime;
      const frame = Math.min(
        totalFrames - 1,
        Math.floor((elapsed / 1000) * fps),
      );
      onFrameStep(frame);
      const ev = getEvaluationAtFrame(frame);
      drawCompositeFrame({
        ctx,
        sourceCanvas,
        width,
        height,
        project,
        evaluation: ev,
      });

      onProgress(Math.min(99, Math.round((elapsed / totalDurationMs) * 100)));

      if (elapsed >= totalDurationMs) {
        onProgress(100);
        recorder.stop();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}
