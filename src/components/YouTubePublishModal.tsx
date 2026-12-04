import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mic,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import { StoryboardProject, VoiceClipMap } from '../types/storyboard';
import { YouTubeChannelInfo } from '../utils/youtubeAuth';

interface YouTubePublishModalProps {
  open: boolean;
  project: StoryboardProject;
  voiceClips: VoiceClipMap;
  isConnected: boolean;
  channel: YouTubeChannelInfo | null;
  connecting: boolean;
  publishingPhase: 'idle' | 'recording' | 'uploading' | 'done';
  progressPct: number;
  publishedUrl: string | null;
  publishError: string | null;
  batchVoiceProgress: { current: number; total: number } | null;
  onClose: () => void;
  onConnectYouTube: () => void;
  onGenerateVoices: () => void;
  onConfirmPublish: (opts: {
    title: string;
    description: string;
    privacyStatus: 'unlisted' | 'private' | 'public';
  }) => void;
}

export const YouTubePublishModal: React.FC<YouTubePublishModalProps> = ({
  open,
  project,
  voiceClips,
  isConnected,
  channel,
  connecting,
  publishingPhase,
  progressPct,
  publishedUrl,
  publishError,
  batchVoiceProgress,
  onClose,
  onConnectYouTube,
  onGenerateVoices,
  onConfirmPublish,
}) => {
  const [title, setTitle] = useState(`${project.title} #Shorts`);
  const [description, setDescription] = useState('');
  const [privacyStatus, setPrivacyStatus] = useState<
    'unlisted' | 'private' | 'public'
  >('unlisted');

  useEffect(() => {
    if (!open) return;
    setTitle(`${project.title} #Shorts`.slice(0, 100));
    const lines = project.shots.map(
      (s, idx) => `${idx + 1}. ${s.timeMarker} — ${s.narration || s.caption}`,
    );
    setDescription(
      [
        project.subtitle,
        '',
        'Transcript:',
        ...lines,
        '',
        '#Shorts #Engineering #Physics',
      ].join('\n'),
    );
  }, [open, project]);

  if (!open) return null;

  const readyClipsCount = project.shots.filter(
    (s) => Boolean(voiceClips[s.id]?.audioBase64),
  ).length;
  const isBusy =
    publishingPhase === 'recording' || publishingPhase === 'uploading';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="yt-publish-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-white/15 bg-[#12171F] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2">
            <Youtube className="h-5 w-5 text-rose-500" aria-hidden="true" />
            <h2
              id="yt-publish-title"
              className="font-display text-base font-bold text-white"
            >
              Publish Short to YouTube
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close publish dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Channel Connection Status */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#161B22] p-3">
            {isConnected ? (
              <div className="flex min-w-0 items-center gap-2.5">
                {channel?.thumbnailUrl ? (
                  <img
                    src={channel.thumbnailUrl}
                    alt={channel.title}
                    className="h-8 w-8 rounded-full border border-white/15 object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
                    <Youtube className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {channel?.title ?? 'YouTube Account Connected'}
                  </p>
                  <p className="truncate text-[11px] text-emerald-400">
                    {channel?.handle
                      ? `${channel.handle} · Ready to upload`
                      : 'Ready to upload Shorts'}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-100">
                    No YouTube channel connected
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Sign in once with Google to publish directly
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConnectYouTube}
                  disabled={connecting}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Youtube
                    className="h-3.5 w-3.5 text-rose-600"
                    aria-hidden="true"
                  />
                  {connecting ? 'Connecting...' : 'Connect YouTube'}
                </button>
              </>
            )}
          </div>

          {/* Voiceover Readiness Check */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#161B22] p-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-100">
                Human Voiceover Track
              </p>
              <p className="font-mono-code text-[11px] text-slate-400 tabular-nums">
                {readyClipsCount}/{project.shots.length} shots voiced
              </p>
            </div>
            {readyClipsCount < project.shots.length && (
              <button
                type="button"
                onClick={onGenerateVoices}
                disabled={Boolean(batchVoiceProgress) || isBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                {batchVoiceProgress
                  ? `Voicing ${batchVoiceProgress.current}/${batchVoiceProgress.total}...`
                  : 'Generate Voiceovers'}
              </button>
            )}
          </div>

          {/* Video Metadata */}
          <div>
            <label
              htmlFor="yt-video-title"
              className="block text-xs font-medium text-slate-300"
            >
              YouTube Short Title
            </label>
            <input
              id="yt-video-title"
              type="text"
              maxLength={100}
              value={title}
              disabled={isBusy}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="yt-privacy-select"
                className="block text-xs font-medium text-slate-300"
              >
                Visibility
              </label>
              <select
                id="yt-privacy-select"
                value={privacyStatus}
                disabled={isBusy}
                onChange={(e) =>
                  setPrivacyStatus(
                    e.target.value as 'unlisted' | 'private' | 'public',
                  )
                }
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="unlisted">Unlisted (Recommended)</option>
                <option value="private">Private</option>
                <option value="public">Public</option>
              </select>
            </div>
            <div>
              <span className="block text-xs font-medium text-slate-300">
                Format
              </span>
              <p className="mt-1.5 rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 font-mono-code text-xs text-slate-300">
                9:16 Vertical Short · {project.fps}fps
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="yt-video-desc"
              className="block text-xs font-medium text-slate-300"
            >
              Description
            </label>
            <textarea
              id="yt-video-desc"
              rows={3}
              value={description}
              disabled={isBusy}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full resize-none rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {/* Progress or Confirmation Notice */}
          {isBusy && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="flex items-center justify-between text-xs font-medium text-amber-200">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  {publishingPhase === 'recording'
                    ? 'Rendering 9:16 video + mixing voiceover...'
                    : 'Uploading video to YouTube...'}
                </span>
                <span className="font-mono-code tabular-nums">{progressPct}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/40">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {publishedUrl && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Uploaded to YouTube!</span>
              </div>
              <a
                href={publishedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-200 underline hover:text-white"
              >
                Watch Short
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          )}

          {publishError && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {publishError}
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="rounded-lg border border-white/15 bg-[#161B22] px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-[#1D2430] hover:text-white disabled:opacity-50"
          >
            {publishedUrl ? 'Close' : 'Cancel'}
          </button>
          {!publishedUrl && (
            <button
              type="button"
              onClick={() =>
                onConfirmPublish({
                  title: title.trim() || `${project.title} #Shorts`,
                  description,
                  privacyStatus,
                })
              }
              disabled={!isConnected || isBusy || !title.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Confirm & Publish to YouTube
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
