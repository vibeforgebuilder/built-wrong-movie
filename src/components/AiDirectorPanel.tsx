import React, { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { AI_STORY_PRESETS } from '../data/railroadStoryboard';
import { StoryboardProject } from '../types/storyboard';

interface AiDirectorPanelProps {
  onLoadGeneratedProject: (project: StoryboardProject) => void;
}

export const AiDirectorPanel: React.FC<AiDirectorPanelProps> = ({
  onLoadGeneratedProject,
}) => {
  const [topicPrompt, setTopicPrompt] = useState(AI_STORY_PRESETS[0].prompt);
  const [shotCount, setShotCount] = useState(8);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicPrompt.trim()) {
      setErrorMsg('Please enter an engineering or science story prompt.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setStatusMessage(null);

    try {
      const response = await fetch('/api/generate-storyboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: topicPrompt.trim(),
          shotCount,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || `Request failed (${response.status})`);
      }

      if (!payload.project || !Array.isArray(payload.project.shots)) {
        throw new Error('Server returned an invalid storyboard payload.');
      }

      onLoadGeneratedProject(payload.project);
      setStatusMessage(
        `Loaded "${payload.project.title}" (${payload.project.shots.length} shots) into the 3D stage and Remotion exporter.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to generate storyboard.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="border-b border-white/10 pb-4">
        <h2 className="font-display text-lg font-bold text-slate-100">
          AI Video-as-Code Director
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Generate a structured 2D-on-3D shot list, camera swoops, thermal states, and Remotion code from any engineering concept
        </p>
      </div>

      {/* Quick Presets */}
      <div>
        <p className="mb-2 text-xs font-medium text-slate-300">
          Example Storyboard Briefs
        </p>
        <div className="flex flex-wrap gap-2">
          {AI_STORY_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setTopicPrompt(preset.prompt)}
              className="rounded-lg border border-white/10 bg-[#161B22] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-300 whitespace-nowrap shrink-0"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleGenerate} className="space-y-4">
        <div>
          <label
            htmlFor="ai-director-prompt"
            className="block text-xs font-medium text-slate-300"
          >
            Short-Form Narrative Prompt (9:16 Parable)
          </label>
          <textarea
            id="ai-director-prompt"
            rows={4}
            value={topicPrompt}
            onChange={(e) => setTopicPrompt(e.target.value)}
            placeholder="Describe the engineering conflict, rival comparison, and visual climax..."
            className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] p-3 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="w-48">
            <label
              htmlFor="ai-shot-count"
              className="block text-xs font-medium text-slate-300"
            >
              Target Micro-Cuts
            </label>
            <select
              id="ai-shot-count"
              value={shotCount}
              onChange={(e) => setShotCount(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E1116] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
            >
              <option value={6}>6 Shots (~18s)</option>
              <option value={8}>8 Shots (~24s)</option>
              <option value={11}>11 Shots (~34s)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Generating Storyboard...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Generate Storyboard & Code
              </>
            )}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200"
        >
          <p className="font-semibold text-rose-300">Generation Error</p>
          <p className="mt-1">{errorMsg}</p>
        </div>
      )}

      {statusMessage && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
          {statusMessage}
        </div>
      )}
    </div>
  );
};
