import React from 'react';
import { Film, Play } from 'lucide-react';
import { StoryboardProject } from '../types/storyboard';

interface MovieLibraryPanelProps {
  movies: StoryboardProject[];
  activeProjectId: string;
  onSelectMovie: (movie: StoryboardProject, autoPlay?: boolean) => void;
}

export const MovieLibraryPanel: React.FC<MovieLibraryPanelProps> = ({
  movies,
  activeProjectId,
  onSelectMovie,
}) => {
  return (
    <div className="flex flex-col gap-5">
      <div className="border-b border-white/10 pb-4">
        <h2 className="font-display text-lg font-bold text-slate-100">
          Video-as-Code Movie Library
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          {movies.length} complete 2D-on-3D engineering parables · Click any movie to load its 3D scene, storyboard shots, and Remotion repo
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {movies.map((movie, idx) => {
          const isActive = movie.id === activeProjectId;
          const totalSec = (
            movie.shots.reduce((s, sh) => s + sh.durationFrames, 0) / movie.fps
          ).toFixed(0);
          const metricRange =
            movie.metricMin !== undefined &&
            movie.metricMax !== undefined &&
            movie.metricUnit
              ? `${movie.metricMin}–${movie.metricMax} ${movie.metricUnit}`
              : 'Dynamic Physics';

          return (
            <div
              key={movie.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
                isActive
                  ? 'border-amber-500/60 bg-[#1A212E]'
                  : 'border-white/8 bg-[#161B22] hover:border-white/20'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-mono-code text-[11px] font-medium text-amber-400 tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {movie.shots.length} shots · {totalSec}s
                  </p>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {movie.metricLabel || 'Physics'}: {metricRange}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-sm font-bold text-white">
                  {movie.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {movie.subtitle}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-3">
                <span className="text-[11px] text-slate-400">
                  {isActive ? 'Loaded in 3D Stage' : 'Ready to load'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectMovie(movie, false)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border border-amber-400/40 bg-amber-500/15 text-amber-300'
                        : 'border border-white/10 bg-[#0E1116] text-slate-200 hover:bg-[#1D2430]'
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" aria-hidden="true" />
                    {isActive ? 'Selected' : 'Load'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectMovie(movie, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Play
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
