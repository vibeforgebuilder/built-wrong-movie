import React from 'react';
import {
  Download,
  Mic,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  CameraTransitionType,
  CharacterId,
  InsertPropId,
  StoryboardProject,
  StoryboardShot,
  TrackMode,
  TrainMotionMode,
  TtsVoiceName,
  VoiceClipMap,
} from '../types/storyboard';
import { getShotStartFrames, railHeatToHex } from '../utils/thermalPhysics';

const VOICE_OPTIONS: { id: TtsVoiceName; label: string }[] = [
  { id: 'Andrew', label: 'Andrew — Warm Narrator' },
  { id: 'Aria', label: 'Aria — Energetic Shorts Host' },
  { id: 'Brian', label: 'Brian — Deep Engineer' },
  { id: 'Ava', label: 'Ava — Crisp Storyteller' },
  { id: 'Ryan', label: 'Ryan — British Documentary' },
];

const STYLE_PRESETS = [
  'Clear, engaging, natural documentary narrator',
  'Fast-paced, energetic YouTube Shorts storyteller',
  'Calm, warm, authoritative engineering professor',
  'Dramatic, suspenseful historical narrator',
];

interface StoryboardPanelProps {
  project: StoryboardProject;
  movies: StoryboardProject[];
  currentFrame: number;
  selectedShotIndex: number;
  voiceClips: VoiceClipMap;
  selectedVoice: TtsVoiceName;
  voiceStyle: string;
  generatingShotId: string | null;
  batchVoiceProgress: { current: number; total: number } | null;
  voiceError: string | null;
  onSelectMovie: (movieId: string) => void;
  onSelectShotFrame: (startFrame: number) => void;
  onUpdateShot: (shotId: string, patch: Partial<StoryboardShot>) => void;
  onAddShot: () => void;
  onDeleteShot: (shotId: string) => void;
  onResetDefault: () => void;
  onChangeVoice: (voice: TtsVoiceName) => void;
  onChangeVoiceStyle: (style: string) => void;
  onGenerateShotVoice: (shot: StoryboardShot) => void;
  onGenerateAllVoices: () => void;
  onPreviewVoiceClip: (shotId: string) => void;
}

export const StoryboardPanel: React.FC<StoryboardPanelProps> = ({
  project,
  movies,
  currentFrame,
  selectedShotIndex,
  voiceClips,
  selectedVoice,
  voiceStyle,
  generatingShotId,
  batchVoiceProgress,
  voiceError,
  onSelectMovie,
  onSelectShotFrame,
  onUpdateShot,
  onAddShot,
  onDeleteShot,
  onResetDefault,
  onChangeVoice,
  onChangeVoiceStyle,
  onGenerateShotVoice,
  onGenerateAllVoices,
  onPreviewVoiceClip,
}) => {
  const startFrames = getShotStartFrames(project.shots);
  const totalFrames = project.shots.reduce((s, sh) => s + sh.durationFrames, 0);
  const activeShot = project.shots[selectedShotIndex] ?? project.shots[0];
  const readyClipsCount = project.shots.filter(
    (s) => Boolean(voiceClips[s.id]?.audioBase64),
  ).length;
  const activeClip = activeShot ? voiceClips[activeShot.id] : undefined;
  const activeClipMatchesScript =
    Boolean(activeClip) &&
    activeClip?.narrationText.trim() === activeShot?.narration.trim();

  const handleDownloadShotAudio = (shot: StoryboardShot) => {
    const clip = voiceClips[shot.id];
    if (!clip?.audioBase64) return;
    const ext = clip.mimeType === 'audio/wav' ? 'wav' : 'mp3';
    const link = document.createElement('a');
    link.href = `data:${clip.mimeType};base64,${clip.audioBase64}`;
    link.download = `${project.id}-${shot.id}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-lg font-bold text-slate-100">
              {project.title}
            </h2>
            <label htmlFor="active-movie-select" className="sr-only">
              Select Movie
            </label>
            <select
              id="active-movie-select"
              value={project.id}
              onChange={(e) => onSelectMovie(e.target.value)}
              className="max-w-[230px] truncate rounded-lg border border-white/15 bg-[#161B22] px-2.5 py-1.5 text-xs font-medium text-amber-300 focus:border-amber-400 focus:outline-none"
            >
              {movies.map((m, i) => (
                <option key={m.id} value={m.id}>
                  {String(i + 1).padStart(2, '0')}. {m.title}
                </option>
              ))}
              {!movies.some((m) => m.id === project.id) && (
                <option value={project.id}>{project.title}</option>
              )}
            </select>
          </div>
          <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
            {project.shots.length} shots · {(totalFrames / project.fps).toFixed(1)}s total · {project.width}×{project.height} @ {project.fps}fps
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetDefault}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#161B22] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-[#1D2430] hover:text-white whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Shot List
          </button>
          <button
            type="button"
            onClick={onAddShot}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Shot
          </button>
        </div>
      </div>

      {/* Horizontal Timeline Track Scrubber */}
      <div className="rounded-lg border border-white/10 bg-[#161B22] p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
          <span>Timeline Sequence</span>
          <span className="font-mono-code tabular-nums">
            Frame {currentFrame} / {Math.max(0, totalFrames - 1)}
          </span>
        </div>
        <div className="flex h-10 w-full gap-1 overflow-x-auto rounded-md bg-[#0E1116] p-1">
          {project.shots.map((shot, idx) => {
            const widthPct = Math.max(
              5,
              (shot.durationFrames / Math.max(1, totalFrames)) * 100,
            );
            const isSelected = idx === selectedShotIndex;
            const heatColor = railHeatToHex(shot.railHeat);
            return (
              <button
                key={shot.id}
                type="button"
                onClick={() => onSelectShotFrame(startFrames[idx])}
                style={{ width: `${widthPct}%` }}
                title={shot.title}
                className={`group relative flex min-w-[44px] flex-col justify-between overflow-hidden rounded px-2 py-1 text-left transition-all ${
                  isSelected
                    ? 'bg-[#263042] ring-1 ring-amber-400 text-white'
                    : 'bg-[#1A212C] text-slate-300 hover:bg-[#222B3A]'
                }`}
              >
                <span className="truncate text-[10px] font-semibold">
                  {idx + 1}. {shot.title.replace(/^\d+\.\s*/, '')}
                </span>
                <span
                  className="h-1 w-full rounded-full"
                  style={{ backgroundColor: heatColor }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Human Voiceover Studio Bar */}
      <div className="rounded-lg border border-white/10 bg-[#161B22] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
              <Mic className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>Human Voiceover</span>
            </div>
            <span className="font-mono-code text-[11px] text-slate-400 tabular-nums">
              {readyClipsCount}/{project.shots.length} voice clips ready · No API key needed
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="tts-voice-select" className="sr-only">
              Human Voice Actor
            </label>
            <select
              id="tts-voice-select"
              value={selectedVoice}
              onChange={(e) => onChangeVoice(e.target.value as TtsVoiceName)}
              className="rounded-lg border border-white/15 bg-[#0E1116] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>

            <label htmlFor="tts-style-select" className="sr-only">
              Voice Delivery Style
            </label>
            <select
              id="tts-style-select"
              value={voiceStyle}
              onChange={(e) => onChangeVoiceStyle(e.target.value)}
              className="max-w-[220px] truncate rounded-lg border border-white/15 bg-[#0E1116] px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
            >
              {STYLE_PRESETS.map((preset) => (
                <option key={preset} value={preset}>
                  {preset}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onGenerateAllVoices}
              disabled={Boolean(batchVoiceProgress) || Boolean(generatingShotId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              {batchVoiceProgress
                ? `Voicing ${batchVoiceProgress.current}/${batchVoiceProgress.total}...`
                : 'Generate Full Movie Voice'}
            </button>
          </div>
        </div>
        {voiceError && (
          <p className="mt-2.5 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {voiceError}
          </p>
        )}
      </div>

      {/* Split Shot Selector + Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Shot List */}
        <div className="max-h-[450px] space-y-1.5 overflow-y-auto pr-1 lg:col-span-5">
          {project.shots.map((shot, idx) => {
            const isSelected = idx === selectedShotIndex;
            const hasVoice = Boolean(voiceClips[shot.id]?.audioBase64);
            return (
              <button
                key={shot.id}
                type="button"
                onClick={() => onSelectShotFrame(startFrames[idx])}
                className={`flex w-full items-start justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-amber-500/60 bg-[#1D2430] text-white'
                    : 'border-white/8 bg-[#161B22] text-slate-300 hover:border-white/20 hover:bg-[#1A202B]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-xs font-semibold text-slate-100">
                      {shot.title}
                    </p>
                    {hasVoice && (
                      <Volume2
                        className="h-3 w-3 shrink-0 text-emerald-400"
                        aria-label="Human voiceover ready"
                      />
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">
                    {shot.timeMarker} · {(shot.durationFrames / project.fps).toFixed(1)}s · {shot.temperatureF}°F
                  </p>
                </div>
                <span
                  className="mt-1 h-3 w-3 shrink-0 rounded-sm border border-white/20"
                  style={{ backgroundColor: railHeatToHex(shot.railHeat) }}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Selected Shot Property Editor */}
        {activeShot && (
          <div className="space-y-4 rounded-lg border border-white/10 bg-[#161B22] p-4 lg:col-span-7">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <h3 className="truncate font-display text-sm font-bold text-white">
                {activeShot.title}
              </h3>
              {project.shots.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteShot(activeShot.id)}
                  aria-label={`Delete ${activeShot.title}`}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-rose-400 transition-colors hover:bg-rose-500/10 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="shot-caption-input"
                className="block text-xs font-medium text-slate-300"
              >
                Center-Screen Caption
              </label>
              <input
                id="shot-caption-input"
                type="text"
                value={activeShot.caption}
                onChange={(e) =>
                  onUpdateShot(activeShot.id, { caption: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="shot-narration-input"
                  className="block text-xs font-medium text-slate-300"
                >
                  Transcript (Human Voiceover Script)
                </label>
                <div className="flex items-center gap-1.5">
                  {activeClip?.audioBase64 && (
                    <>
                      <button
                        type="button"
                        onClick={() => onPreviewVoiceClip(activeShot.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 whitespace-nowrap"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        Play ({activeClip.voiceName})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadShotAudio(activeShot)}
                        aria-label="Download shot audio"
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0E1116] px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:text-white whitespace-nowrap"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        .{activeClip.mimeType === 'audio/wav' ? 'wav' : 'mp3'}
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onGenerateShotVoice(activeShot)}
                    disabled={
                      generatingShotId === activeShot.id ||
                      Boolean(batchVoiceProgress)
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 disabled:opacity-60 whitespace-nowrap"
                  >
                    <Mic className="h-3 w-3" aria-hidden="true" />
                    {generatingShotId === activeShot.id
                      ? 'Synthesizing...'
                      : activeClip && !activeClipMatchesScript
                        ? 'Re-voice Shot'
                        : 'Voice This Shot'}
                  </button>
                </div>
              </div>
              <textarea
                id="shot-narration-input"
                rows={2}
                value={activeShot.narration}
                onChange={(e) =>
                  onUpdateShot(activeShot.id, { narration: e.target.value })
                }
                className="mt-1.5 w-full resize-none rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs leading-relaxed text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="shot-time-marker"
                  className="block text-xs font-medium text-slate-300"
                >
                  Time / Era Marker
                </label>
                <input
                  id="shot-time-marker"
                  type="text"
                  value={activeShot.timeMarker}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, { timeMarker: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="shot-duration"
                  className="block text-xs font-medium text-slate-300"
                >
                  Duration (Frames @ {project.fps}fps)
                </label>
                <input
                  id="shot-duration"
                  type="number"
                  min={30}
                  max={240}
                  step={15}
                  value={activeShot.durationFrames}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      durationFrames: Math.max(
                        30,
                        Math.min(240, Number(e.target.value) || 60),
                      ),
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 font-mono-code text-xs text-white tabular-nums focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="shot-track-mode"
                  className="block text-xs font-medium text-slate-300"
                >
                  Track Configuration
                </label>
                <select
                  id="shot-track-mode"
                  value={activeShot.trackMode}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      trackMode: e.target.value as TrackMode,
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="gapped">Gapped Line (Clickety-Clack)</option>
                  <option value="continuous">Seamless Rival Line</option>
                  <option value="split">Parallel Split Comparison</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="shot-character"
                  className="block text-xs font-medium text-slate-300"
                >
                  2D-on-3D Character Billboard
                </label>
                <select
                  id="shot-character"
                  value={activeShot.character}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      character: e.target.value as CharacterId,
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="none">None</option>
                  <option value="engineer">Young Engineer (Striped Cap)</option>
                  <option value="boss_purple">Angry Boss (Purple + Ear Steam)</option>
                  <option value="rival_mogul">Rival Mogul (Bowler Hat)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="shot-prop"
                  className="block text-xs font-medium text-slate-300"
                >
                  Mechanical Insert Prop
                </label>
                <select
                  id="shot-prop"
                  value={activeShot.insertProp}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      insertProp: e.target.value as InsertPropId,
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="none">None</option>
                  <option value="calipers">Steel Calipers</option>
                  <option value="coin">Silver Coin (May Gap)</option>
                  <option value="paper">Paper Sheet (July Gap)</option>
                  <option value="newspaper">Red Mesa Herald Newspaper</option>
                  <option value="stress_arrows">Compression Stress Arrows</option>
                  <option value="explosion">Derailment Explosion</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="shot-train-mode"
                  className="block text-xs font-medium text-slate-300"
                >
                  Locomotive Action
                </label>
                <select
                  id="shot-train-mode"
                  value={activeShot.trainMode}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      trainMode: e.target.value as TrainMotionMode,
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="none">Stationary / No Train</option>
                  <option value="both_racing">Both Trains Racing</option>
                  <option value="rival_gliding">Rival Gliding Smoothly</option>
                  <option value="gapped_clacking">Gapped Train Clacking</option>
                  <option value="gapped_smooth">Gapped Train Smooth (Hot Day)</option>
                  <option value="rival_derail">Rival Derailment on Kink</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
              <div>
                <div className="flex justify-between text-xs text-slate-300">
                  <label htmlFor="shot-gap">Gap Width</label>
                  <span className="font-mono-code tabular-nums">
                    {activeShot.gapWidthMm.toFixed(1)} mm
                  </span>
                </div>
                <input
                  id="shot-gap"
                  type="range"
                  min={0}
                  max={16}
                  step={0.2}
                  value={activeShot.gapWidthMm}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      gapWidthMm: Number(e.target.value),
                    })
                  }
                  className="mt-1.5 w-full accent-amber-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300">
                  <label htmlFor="shot-heat">Thermal Glow</label>
                  <span className="font-mono-code tabular-nums">
                    {Math.round(activeShot.railHeat * 100)}%
                  </span>
                </div>
                <input
                  id="shot-heat"
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={activeShot.railHeat}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      railHeat: Number(e.target.value),
                    })
                  }
                  className="mt-1.5 w-full accent-amber-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300">
                  <label htmlFor="shot-buckle">Snake Buckle</label>
                  <span className="font-mono-code tabular-nums">
                    {activeShot.buckleAmplitude.toFixed(1)} m
                  </span>
                </div>
                <input
                  id="shot-buckle"
                  type="range"
                  min={0}
                  max={2.4}
                  step={0.1}
                  value={activeShot.buckleAmplitude}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      buckleAmplitude: Number(e.target.value),
                    })
                  }
                  className="mt-1.5 w-full accent-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="shot-transition"
                  className="block text-xs font-medium text-slate-300"
                >
                  Camera Motion Cut
                </label>
                <select
                  id="shot-transition"
                  value={activeShot.transition}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      transition: e.target.value as CameraTransitionType,
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="swoop">Smooth Camera Swoop</option>
                  <option value="whip_pan">Whip-Pan Motion Cut</option>
                  <option value="cut">Hard Micro-Cut</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="shot-temp"
                  className="block text-xs font-medium text-slate-300"
                >
                  Ambient Temperature (°F)
                </label>
                <input
                  id="shot-temp"
                  type="number"
                  min={35}
                  max={120}
                  value={activeShot.temperatureF}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, {
                      temperatureF: Number(e.target.value) || 70,
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 font-mono-code text-xs text-white tabular-nums focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
