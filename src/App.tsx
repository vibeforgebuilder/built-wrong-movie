import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  LogOut,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Upload,
  Volume2,
  VolumeX,
  Youtube,
} from 'lucide-react';
import { MOVIE_CATALOG } from './data/movieCatalog';
import {
  StoryboardProject,
  StoryboardShot,
  ThermalLabState,
  TtsVoiceName,
  VoiceClipMap,
} from './types/storyboard';
import {
  evaluateTimelineAtFrame,
  getShotStartFrames,
  getTotalFrames,
} from './utils/thermalPhysics';
import { exportRepoAsZip } from './utils/remotionGenerator';
import { soundEngine } from './utils/soundEngine';
import {
  connectYouTubeAccount,
  disconnectYouTubeAccount,
  getYouTubeAccessToken,
  initYouTubeAuth,
  uploadVideoToYouTube,
  YouTubeChannelInfo,
} from './utils/youtubeAuth';
import { recordMovieToVideoBlob } from './utils/browserVideoPublisher';
import { StageViewport } from './components/StageViewport';
import { MovieLibraryPanel } from './components/MovieLibraryPanel';
import { StoryboardPanel } from './components/StoryboardPanel';
import { ThermalLabPanel } from './components/ThermalLabPanel';
import { RepoCodePanel } from './components/RepoCodePanel';
import { AiDirectorPanel } from './components/AiDirectorPanel';
import { YouTubePublishModal } from './components/YouTubePublishModal';

type ActiveTab = 'movies' | 'storyboard' | 'thermal' | 'code' | 'ai';

export default function App() {
  const [project, setProject] = useState<StoryboardProject>(MOVIE_CATALOG[0]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('storyboard');
  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [exportingZip, setExportingZip] = useState<boolean>(false);
  const [voiceClipsByProject, setVoiceClipsByProject] = useState<
    Record<string, VoiceClipMap>
  >({});
  const [selectedVoice, setSelectedVoice] = useState<TtsVoiceName>('Andrew');
  const [voiceStyle, setVoiceStyle] = useState<string>(
    'Clear, engaging, natural documentary narrator',
  );
  const [generatingShotId, setGeneratingShotId] = useState<string | null>(null);
  const [batchVoiceProgress, setBatchVoiceProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const publishAbortRef = useRef<AbortController | null>(null);
  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement | null) => {
    stageCanvasRef.current = canvas;
  }, []);

  const [ytConnected, setYtConnected] = useState<boolean>(false);
  const [ytChannel, setYtChannel] = useState<YouTubeChannelInfo | null>(null);
  const [ytConnecting, setYtConnecting] = useState<boolean>(false);
  const [publishModalOpen, setPublishModalOpen] = useState<boolean>(false);
  const [publishingPhase, setPublishingPhase] = useState<
    'idle' | 'recording' | 'uploading' | 'done'
  >('idle');
  const [publishProgressPct, setPublishProgressPct] = useState<number>(0);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);

  const [thermalLab, setThermalLab] = useState<ThermalLabState>({
    enabled: false,
    temperatureF: 82,
    initialGapMm: 4.5,
    railLengthFeet: 39,
  });

  const currentVoiceClips = useMemo(
    () => voiceClipsByProject[project.id] ?? {},
    [voiceClipsByProject, project.id],
  );

  const totalFrames = useMemo(() => getTotalFrames(project), [project]);
  const shotStarts = useMemo(
    () => getShotStartFrames(project.shots),
    [project.shots],
  );
  const evaluation = useMemo(
    () => evaluateTimelineAtFrame(project, currentFrame),
    [project, currentFrame],
  );

  // Playback timer at project FPS (30fps)
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = 1000 / project.fps;
    const timer = window.setInterval(() => {
      setCurrentFrame((prev) => (prev + 1 >= totalFrames ? 0 : prev + 1));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, project.fps, totalFrames]);

  // Trigger procedural Web Audio SFX & SpeechSynthesis on shot transitions & key beats
  const lastShotIdRef = useRef<string>('');
  const lastClackBucketRef = useRef<number>(-1);
  const boomTriggeredRef = useRef<string>('');

  useEffect(() => {
    soundEngine.setMuted(!sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    return initYouTubeAuth(
      () => {
        setYtConnected(true);
      },
      () => {
        setYtConnected(false);
        setYtChannel(null);
      },
    );
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      soundEngine.stopNarration();
      return;
    }

    if (!voiceEnabled) {
      soundEngine.stopNarration();
    }

    const shot = evaluation.shot;
    if (lastShotIdRef.current !== shot.id) {
      lastShotIdRef.current = shot.id;
      boomTriggeredRef.current = '';

      if (shot.transition === 'whip_pan') {
        soundEngine.playWhipPan();
      }
      if (shot.character === 'boss_purple') {
        soundEngine.playSteamWhistle();
      }
      if (shot.insertProp === 'stress_arrows') {
        soundEngine.playMetalGroan();
      }
      if (voiceEnabled) {
        const clip = currentVoiceClips[shot.id];
        if (clip?.audioBase64) {
          soundEngine.playVoiceClip(clip.audioBase64, true, false, clip.mimeType);
        } else {
          soundEngine.speakNarration(shot.narration, true);
        }
      }
    }

    // Rhythmic clickety-clack over gapped joints
    if (shot.trainMode === 'gapped_clacking') {
      const bucket = Math.floor(evaluation.localFrame / 18);
      if (bucket !== lastClackBucketRef.current) {
        lastClackBucketRef.current = bucket;
        soundEngine.playClicketyClack();
      }
    }

    // Synchronized snare-drum cadence for lockstep footbridge resonance
    if (project.sceneType === 'lockstep_bridge' && shot.railHeat >= 0.4) {
      const stepBucket = Math.floor(evaluation.localFrame / 10);
      if (stepBucket !== lastClackBucketRef.current) {
        lastClackBucketRef.current = stepBucket;
        soundEngine.playSnareStep(stepBucket % 2 === 0);
      }
    }

    // Derailment explosion beat at 36% into climax shot
    if (
      shot.insertProp === 'explosion' &&
      evaluation.localProgress >= 0.36 &&
      boomTriggeredRef.current !== shot.id
    ) {
      boomTriggeredRef.current = shot.id;
      soundEngine.playExplosion();
    }
  }, [
    isPlaying,
    project.sceneType,
    evaluation.shot,
    evaluation.localFrame,
    evaluation.localProgress,
    voiceEnabled,
    currentVoiceClips,
  ]);

  const handleUpdateShot = useCallback(
    (shotId: string, patch: Partial<StoryboardShot>) => {
      setProject((prev) => ({
        ...prev,
        shots: prev.shots.map((sh) =>
          sh.id === shotId ? { ...sh, ...patch } : sh,
        ),
      }));
    },
    [],
  );

  const handleAddShot = useCallback(() => {
    setProject((prev) => {
      const nextNum = prev.shots.length + 1;
      const newShot: StoryboardShot = {
        id: `shot_${String(nextNum).padStart(2, '0')}_custom`,
        title: `${String(nextNum).padStart(2, '0')}. Custom Canyon Cut`,
        durationFrames: 90,
        timeMarker: 'Summer · 98°F',
        caption: 'Thermal stress builds silently inside continuous steel',
        narration: 'Thermal stress builds inside continuous steel rails.',
        trackMode: 'continuous',
        temperatureF: 98,
        gapWidthMm: 0,
        railHeat: 0.78,
        buckleAmplitude: 0.4,
        character: 'engineer',
        insertProp: 'stress_arrows',
        trainMode: 'none',
        transition: 'swoop',
        cameraFrom: { x: 2.2, y: 1.8, z: 5.4 },
        cameraTo: { x: 0.8, y: 0.9, z: 2.6 },
        lookAtFrom: { x: 0, y: 0.25, z: 0 },
        lookAtTo: { x: 0, y: 0.25, z: 0 },
      };
      const updated = { ...prev, shots: [...prev.shots, newShot] };
      const newStart = getShotStartFrames(updated.shots)[updated.shots.length - 1];
      setCurrentFrame(newStart);
      return updated;
    });
  }, []);

  const handleDeleteShot = useCallback(
    (shotId: string) => {
      setProject((prev) => {
        if (prev.shots.length <= 1) return prev;
        const filtered = prev.shots.filter((sh) => sh.id !== shotId);
        return { ...prev, shots: filtered };
      });
      setCurrentFrame(0);
    },
    [],
  );

  const handleSelectMovie = useCallback(
    (movie: StoryboardProject, autoPlay = false) => {
      setProject(movie);
      setThermalLab({
        enabled: false,
        temperatureF: 82,
        initialGapMm: 4.5,
        railLengthFeet: 39,
        customMetricValue:
          movie.metricMin !== undefined && movie.metricMax !== undefined
            ? Math.round((movie.metricMin + movie.metricMax) / 2)
            : undefined,
      });
      setCurrentFrame(0);
      setIsPlaying(autoPlay);
      if (autoPlay) {
        setActiveTab('storyboard');
      }
    },
    [],
  );

  const handleResetDefault = useCallback(() => {
    const original =
      MOVIE_CATALOG.find((m) => m.id === project.id) ?? MOVIE_CATALOG[0];
    setProject(original);
    setThermalLab((prev) => ({ ...prev, enabled: false }));
    setCurrentFrame(0);
    setIsPlaying(false);
  }, [project.id]);

  const handleStepShot = (delta: -1 | 1) => {
    setIsPlaying(false);
    const nextIdx = Math.min(
      project.shots.length - 1,
      Math.max(0, evaluation.shotIndex + delta),
    );
    setCurrentFrame(shotStarts[nextIdx] ?? 0);
  };

  const synthesizeShotVoice = useCallback(
    async (
      projectId: string,
      shot: StoryboardShot,
      voice: TtsVoiceName,
      style: string,
    ) => {
      const text = (shot.narration || shot.caption || '').trim();
      if (!text) {
        throw new Error('Shot transcript is empty.');
      }

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceName: voice, style }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error || `Failed to generate human voice (HTTP ${res.status}).`,
        );
      }
      if (!data.audioBase64) {
        throw new Error('Server returned empty audio payload.');
      }

      const mimeType: 'audio/mpeg' | 'audio/wav' =
        data.mimeType === 'audio/wav' ? 'audio/wav' : 'audio/mpeg';

      setVoiceClipsByProject((prev) => ({
        ...prev,
        [projectId]: {
          ...(prev[projectId] ?? {}),
          [shot.id]: {
            shotId: shot.id,
            voiceName: voice,
            style,
            narrationText: text,
            audioBase64: data.audioBase64,
            mimeType,
          },
        },
      }));

      return { audioBase64: data.audioBase64 as string, mimeType };
    },
    [],
  );

  const handleGenerateShotVoice = useCallback(
    async (shot: StoryboardShot) => {
      setVoiceError(null);
      setGeneratingShotId(shot.id);
      try {
        const { audioBase64, mimeType } = await synthesizeShotVoice(
          project.id,
          shot,
          selectedVoice,
          voiceStyle,
        );
        setVoiceEnabled(true);
        soundEngine.playVoiceClip(audioBase64, true, true, mimeType);
      } catch (err) {
        setVoiceError(
          err instanceof Error ? err.message : 'Failed to synthesize shot voice.',
        );
      } finally {
        setGeneratingShotId(null);
      }
    },
    [project.id, selectedVoice, voiceStyle, synthesizeShotVoice],
  );

  const handleGenerateAllVoices = useCallback(async () => {
    setVoiceError(null);
    const total = project.shots.length;
    setBatchVoiceProgress({ current: 0, total });
    try {
      for (let i = 0; i < project.shots.length; i++) {
        const shot = project.shots[i];
        setBatchVoiceProgress({ current: i + 1, total });
        await synthesizeShotVoice(project.id, shot, selectedVoice, voiceStyle);
      }
      setVoiceEnabled(true);
    } catch (err) {
      setVoiceError(
        err instanceof Error
          ? err.message
          : 'Failed during batch movie voice generation.',
      );
    } finally {
      setBatchVoiceProgress(null);
    }
  }, [project.id, project.shots, selectedVoice, voiceStyle, synthesizeShotVoice]);

  const handlePreviewVoiceClip = useCallback(
    (shotId: string) => {
      const clip = currentVoiceClips[shotId];
      if (clip?.audioBase64) {
        soundEngine.playVoiceClip(clip.audioBase64, true, true, clip.mimeType);
      }
    },
    [currentVoiceClips],
  );

  const handleExportRepo = async () => {
    setExportingZip(true);
    try {
      const blob = await exportRepoAsZip(project, currentVoiceClips);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${project.id}-remotion-repo.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setExportingZip(false);
    }
  };

  const handleConnectYouTube = useCallback(async () => {
    setPublishError(null);
    setYtConnecting(true);
    try {
      const { channel } = await connectYouTubeAccount();
      setYtConnected(true);
      setYtChannel(channel);
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? err.message
          : 'Could not connect YouTube account.',
      );
    } finally {
      setYtConnecting(false);
    }
  }, []);

  const handleDisconnectYouTube = useCallback(async () => {
    await disconnectYouTubeAccount();
    setYtConnected(false);
    setYtChannel(null);
  }, []);

  const handleOpenPublishModal = useCallback(() => {
    setPublishError(null);
    setPublishedUrl(null);
    setPublishProgressPct(0);
    setPublishingPhase('idle');
    setPublishModalOpen(true);
  }, []);

  const handleConfirmPublish = useCallback(
    async (opts: {
      title: string;
      description: string;
      privacyStatus: 'unlisted' | 'private' | 'public';
    }) => {
      const token = getYouTubeAccessToken();
      if (!token) {
        setYtConnected(false);
        setPublishError(
          'YouTube permission expired. Click Connect YouTube to sign in again.',
        );
        return;
      }
      const sourceCanvas = stageCanvasRef.current;
      if (!sourceCanvas) {
        setPublishError('3D preview canvas is not ready yet.');
        return;
      }

      setIsPlaying(false);
      setPublishError(null);
      setPublishedUrl(null);
      setPublishProgressPct(0);
      setPublishingPhase('recording');

      const controller = new AbortController();
      publishAbortRef.current = controller;

      try {
        const videoBlob = await recordMovieToVideoBlob({
          project,
          sourceCanvas,
          voiceClips: currentVoiceClips,
          getEvaluationAtFrame: (f) => evaluateTimelineAtFrame(project, f),
          onFrameStep: (f) => setCurrentFrame(f),
          onProgress: (pct) => setPublishProgressPct(pct),
          signal: controller.signal,
        });

        setPublishingPhase('uploading');
        setPublishProgressPct(5);

        const uploaded = await uploadVideoToYouTube({
          accessToken: token,
          videoBlob,
          title: opts.title,
          description: opts.description,
          privacyStatus: opts.privacyStatus,
          onProgress: (pct) => setPublishProgressPct(pct),
        });

        setPublishedUrl(uploaded.url);
        setPublishingPhase('done');
      } catch (err) {
        setPublishError(
          err instanceof Error ? err.message : 'YouTube upload failed.',
        );
        setPublishingPhase('idle');
      } finally {
        publishAbortRef.current = null;
      }
    },
    [project, currentVoiceClips],
  );

  const currentSec = (currentFrame / project.fps).toFixed(1);
  const totalSec = (totalFrames / project.fps).toFixed(1);

  return (
    <div
      className="min-h-screen bg-[#0E1116] text-slate-100"
      data-state={isPlaying ? 'playing' : 'paused'}
    >
      {/* Top Bar Contract: Zone 1 Brand Wordmark · Zone 2 4 Nav Links · Zone 3 Primary CTA */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/10 bg-[#0E1116]/95 px-4 py-3.5 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('storyboard');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          RailCut Studio
        </a>

        <nav
          aria-label="Workspace Sections"
          className="hidden lg:flex items-center gap-5 text-sm font-medium"
        >
          {(
            [
              { id: 'movies', label: `Movies (${MOVIE_CATALOG.length})` },
              { id: 'storyboard', label: 'Storyboard' },
              { id: 'thermal', label: 'Physics Lab' },
              { id: 'code', label: 'Repo & Code' },
              { id: 'ai', label: 'AI Director' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {ytConnected ? (
            <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-xs text-emerald-300">
              <Youtube className="h-3.5 w-3.5 text-rose-400 shrink-0" aria-hidden="true" />
              <span className="max-w-[120px] truncate font-medium">
                {ytChannel?.title ?? 'YouTube Linked'}
              </span>
              <button
                type="button"
                onClick={handleDisconnectYouTube}
                title="Disconnect YouTube"
                aria-label="Disconnect YouTube"
                className="ml-0.5 rounded p-0.5 text-emerald-300/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleConnectYouTube}
              disabled={ytConnecting}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300/30 bg-white px-3 py-2 text-xs font-semibold text-slate-900 shadow-sm transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Youtube className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
              {ytConnecting ? 'Connecting...' : 'Connect YouTube'}
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenPublishModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Publish Short
          </button>

          <button
            type="button"
            onClick={handleExportRepo}
            disabled={exportingZip}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {exportingZip ? 'Exporting...' : 'Export Remotion Repo'}
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {publishError && !publishModalOpen && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
          >
            <span>{publishError}</span>
            <button
              type="button"
              onClick={() => setPublishError(null)}
              className="rounded px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-white/10"
            >
              Dismiss
            </button>
          </div>
        )}
        <div
          className={`grid grid-cols-1 gap-6 ${
            zenMode ? 'lg:grid-cols-1' : 'lg:grid-cols-12'
          }`}
        >
          {/* Left Column: 9:16 Vertical 2D-on-3D Video Stage + Compact Transport */}
          <section
            aria-label="9:16 Video Preview Stage"
            className={`flex flex-col items-center ${
              zenMode ? 'lg:col-span-12' : 'lg:col-span-5 xl:col-span-4'
            }`}
          >
            <StageViewport
              project={project}
              evaluation={evaluation}
              isPlaying={isPlaying}
              thermalLab={thermalLab}
              zenMode={zenMode}
              onToggleZenMode={() => setZenMode((z) => !z)}
              onCanvasReady={handleCanvasReady}
            />

            {/* Transport & Scrubber Bar */}
            <div
              className={`mt-3 w-full rounded-xl border border-white/10 bg-[#161B22] p-3 ${
                zenMode ? 'max-w-[440px]' : 'max-w-[380px]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px] text-slate-400">
                <span className="truncate font-medium text-slate-300">
                  {evaluation.shot.title}
                </span>
                <span className="font-mono-code text-slate-300 tabular-nums whitespace-nowrap shrink-0">
                  {currentSec}s / {totalSec}s
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="frame-scrubber" className="sr-only">
                  Timeline Frame Scrubber
                </label>
                <input
                  id="frame-scrubber"
                  type="range"
                  min={0}
                  max={Math.max(0, totalFrames - 1)}
                  value={currentFrame}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setCurrentFrame(Number(e.target.value));
                  }}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStepShot(-1)}
                    aria-label="Previous Shot"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0E1116] text-slate-300 transition-colors hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Pause Video' : 'Play Video'}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Play
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStepShot(1)}
                    aria-label="Next Shot"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0E1116] text-slate-300 transition-colors hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSfxEnabled((s) => !s)}
                    aria-label={sfxEnabled ? 'Mute Sound Effects' : 'Unmute Sound Effects'}
                    title={sfxEnabled ? 'SFX On' : 'SFX Muted'}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                      sfxEnabled
                        ? 'border-white/15 bg-[#1D2430] text-slate-100'
                        : 'border-white/8 bg-[#0E1116] text-slate-500'
                    }`}
                  >
                    {sfxEnabled ? (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setVoiceEnabled((v) => !v)}
                    className={`h-9 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      voiceEnabled
                        ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                        : 'border-white/10 bg-[#0E1116] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Voice
                  </button>

                  <button
                    type="button"
                    onClick={() => setZenMode((z) => !z)}
                    aria-label={zenMode ? 'Exit Cinema Focus' : 'Cinema Focus'}
                    title={zenMode ? 'Show Studio Panels' : 'Cinema Focus'}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0E1116] text-slate-300 transition-colors hover:text-white"
                  >
                    {zenMode ? (
                      <Minimize2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column: Active Studio Workspace */}
          {!zenMode && (
            <section
              aria-label="Video-as-Code Workspace"
              className="rounded-xl border border-white/10 bg-[#12171F] p-5 lg:col-span-7 xl:col-span-8"
            >
              {/* Mobile Workspace Tab Switcher (visible below lg where header nav collapses) */}
              <div className="mb-4 flex items-center gap-1.5 overflow-x-auto rounded-lg bg-[#0E1116] p-1 lg:hidden">
                {(
                  [
                    { id: 'movies', label: `Movies (${MOVIE_CATALOG.length})` },
                    { id: 'storyboard', label: 'Storyboard' },
                    { id: 'thermal', label: 'Physics Lab' },
                    { id: 'code', label: 'Repo & Code' },
                    { id: 'ai', label: 'AI Director' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex-1 rounded-md px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      activeTab === item.id
                        ? 'bg-[#1D2430] text-amber-400'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {activeTab === 'movies' && (
                <MovieLibraryPanel
                  movies={MOVIE_CATALOG}
                  activeProjectId={project.id}
                  onSelectMovie={handleSelectMovie}
                />
              )}

              {activeTab === 'storyboard' && (
                <StoryboardPanel
                  project={project}
                  movies={MOVIE_CATALOG}
                  currentFrame={currentFrame}
                  selectedShotIndex={evaluation.shotIndex}
                  voiceClips={currentVoiceClips}
                  selectedVoice={selectedVoice}
                  voiceStyle={voiceStyle}
                  generatingShotId={generatingShotId}
                  batchVoiceProgress={batchVoiceProgress}
                  voiceError={voiceError}
                  onSelectMovie={(movieId) => {
                    const found = MOVIE_CATALOG.find((m) => m.id === movieId);
                    if (found) handleSelectMovie(found, false);
                  }}
                  onSelectShotFrame={(startFrame) => {
                    setIsPlaying(false);
                    setCurrentFrame(startFrame);
                  }}
                  onUpdateShot={handleUpdateShot}
                  onAddShot={handleAddShot}
                  onDeleteShot={handleDeleteShot}
                  onResetDefault={handleResetDefault}
                  onChangeVoice={setSelectedVoice}
                  onChangeVoiceStyle={setVoiceStyle}
                  onGenerateShotVoice={handleGenerateShotVoice}
                  onGenerateAllVoices={handleGenerateAllVoices}
                  onPreviewVoiceClip={handlePreviewVoiceClip}
                />
              )}

              {activeTab === 'thermal' && (
                <ThermalLabPanel
                  project={project}
                  thermalLab={thermalLab}
                  currentTrackMode={evaluation.shot.trackMode}
                  onChangeThermalLab={(patch) =>
                    setThermalLab((prev) => ({ ...prev, ...patch }))
                  }
                />
              )}

              {activeTab === 'code' && (
                <RepoCodePanel
                  project={project}
                  voiceClips={currentVoiceClips}
                />
              )}

              {activeTab === 'ai' && (
                <AiDirectorPanel
                  onLoadGeneratedProject={(generated) => {
                    setProject(generated);
                    setThermalLab((prev) => ({ ...prev, enabled: false }));
                    setCurrentFrame(0);
                    setIsPlaying(false);
                    setActiveTab('storyboard');
                  }}
                />
              )}
            </section>
          )}
        </div>
      </main>

      <YouTubePublishModal
        open={publishModalOpen}
        project={project}
        voiceClips={currentVoiceClips}
        isConnected={ytConnected}
        channel={ytChannel}
        connecting={ytConnecting}
        publishingPhase={publishingPhase}
        progressPct={publishProgressPct}
        publishedUrl={publishedUrl}
        publishError={publishError}
        batchVoiceProgress={batchVoiceProgress}
        onClose={() => {
          if (
            publishingPhase !== 'recording' &&
            publishingPhase !== 'uploading'
          ) {
            setPublishModalOpen(false);
          }
        }}
        onConnectYouTube={handleConnectYouTube}
        onGenerateVoices={handleGenerateAllVoices}
        onConfirmPublish={handleConfirmPublish}
      />
    </div>
  );
}
