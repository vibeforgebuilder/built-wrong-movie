import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Youtube } from 'lucide-react';
import { StoryboardProject, VoiceClipMap } from '../types/storyboard';
import {
  exportRepoAsZip,
  generateRemotionRepoFiles,
} from '../utils/remotionGenerator';

interface RepoCodePanelProps {
  project: StoryboardProject;
  voiceClips?: VoiceClipMap;
}

export const RepoCodePanel: React.FC<RepoCodePanelProps> = ({
  project,
  voiceClips = {},
}) => {
  const files = useMemo(
    () => generateRemotionRepoFiles(project, voiceClips),
    [project, voiceClips],
  );
  const [selectedPath, setSelectedPath] = useState<string>(
    'src/data/storyboard.json',
  );
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];
  const readyWavCount = project.shots.filter(
    (s) => Boolean(voiceClips[s.id]?.audioBase64),
  ).length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in headless mode
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      const blob = await exportRepoAsZip(project, voiceClips);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${project.id}-remotion-repo.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-100">
            Remotion + GitHub Actions YouTube Repo
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Video-as-Code project with YouTube Shorts CI workflow ·{' '}
            <span className="font-mono-code text-slate-300 tabular-nums">
              {readyWavCount}/{project.shots.length} voice clips bundled
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSelectedPath('.github/workflows/render-and-upload-youtube.yml')
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeFile.path ===
              '.github/workflows/render-and-upload-youtube.yml'
                ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                : 'border-white/10 bg-[#161B22] text-slate-200 hover:bg-[#1D2430]'
            }`}
          >
            <Youtube className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
            YouTube CI Workflow
          </button>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {downloading ? 'Packaging ZIP...' : 'Download Repo (.zip)'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* File Tree */}
        <div className="max-h-[470px] space-y-1 overflow-y-auto rounded-lg border border-white/10 bg-[#161B22] p-2.5 lg:col-span-4">
          <p className="px-2 py-1 text-[11px] font-semibold text-slate-400">
            Project Files ({files.length})
          </p>
          {files.map((file) => {
            const active = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left font-mono-code text-xs transition-colors ${
                  active
                    ? 'bg-[#263042] text-amber-300'
                    : 'text-slate-300 hover:bg-[#1D2430] hover:text-white'
                }`}
              >
                <FileCode2
                  className="h-3.5 w-3.5 shrink-0 opacity-75"
                  aria-hidden="true"
                />
                <span className="truncate">{file.path}</span>
              </button>
            );
          })}
        </div>

        {/* Code Viewer */}
        <div className="flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#0B0E13] lg:col-span-8">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#161B22] px-4 py-2.5">
            <span className="truncate font-mono-code text-xs font-medium text-slate-200">
              {activeFile.path}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#1D2430] px-2.5 py-1 text-xs text-slate-200 transition-colors hover:bg-[#273142] whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-emerald-400"
                    aria-hidden="true"
                  />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy File
                </>
              )}
            </button>
          </div>
          <pre className="max-h-[430px] overflow-auto p-4 font-mono-code text-xs leading-relaxed text-slate-200">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};

