import React from 'react';
import { StoryboardProject, ThermalLabState, TrackMode } from '../types/storyboard';
import {
  BASELINE_TEMP_F,
  STEEL_ALPHA_PER_C,
  computeThermalVisualState,
  railHeatToHex,
} from '../utils/thermalPhysics';

interface ThermalLabPanelProps {
  project: StoryboardProject;
  thermalLab: ThermalLabState;
  currentTrackMode: TrackMode;
  onChangeThermalLab: (patch: Partial<ThermalLabState>) => void;
}

export const ThermalLabPanel: React.FC<ThermalLabPanelProps> = ({
  project,
  thermalLab,
  currentTrackMode,
  onChangeThermalLab,
}) => {
  const isRailroad = (project.sceneType ?? 'railroad') === 'railroad';

  if (!isRailroad) {
    const min = project.metricMin ?? 0;
    const max = project.metricMax ?? 100;
    const label = project.metricLabel ?? 'Stress Load';
    const unit = project.metricUnit ?? '';
    const value =
      thermalLab.customMetricValue !== undefined
        ? Math.min(max, Math.max(min, thermalLab.customMetricValue))
        : Math.round((min + max) / 2);

    const norm = Math.min(1, Math.max(0, (value - min) / Math.max(1e-5, max - min)));
    const heatHex = railHeatToHex(norm);
    const buckled = norm > 0.62;

    const presets = [
      { label: `Calm Baseline (${Math.round(min + (max - min) * 0.12)} ${unit})`, val: Math.round(min + (max - min) * 0.12) },
      { label: `Rising Stress (${Math.round(min + (max - min) * 0.55)} ${unit})`, val: Math.round(min + (max - min) * 0.55) },
      { label: `Critical Climax (${Math.round(min + (max - min) * 0.94)} ${unit})`, val: Math.round(min + (max - min) * 0.94) },
    ];

    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-100">
              {project.title} — Physics Lab
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Override {label.toLowerCase()} directly on the 3D stage to inspect the threshold failure
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onChangeThermalLab({
                enabled: !thermalLab.enabled,
                customMetricValue: value,
              })
            }
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              thermalLab.enabled
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'border border-white/15 bg-[#161B22] text-slate-200 hover:bg-[#1D2430]'
            }`}
          >
            {thermalLab.enabled ? 'Live 3D Override: Active' : 'Enable Live 3D Override'}
          </button>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#161B22] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-200">
            <label htmlFor="parable-metric-slider">{label}</label>
            <span className="font-mono-code text-sm font-bold text-amber-400 tabular-nums">
              {value} {unit}
            </span>
          </div>
          <input
            id="parable-metric-slider"
            type="range"
            min={min}
            max={max}
            step={max - min <= 5 ? 0.05 : 1}
            value={value}
            onChange={(e) =>
              onChangeThermalLab({
                enabled: true,
                customMetricValue: Number(e.target.value),
              })
            }
            className="mt-3 w-full accent-amber-500"
          />
          <div className="mt-2 flex justify-between text-[11px] text-slate-400 tabular-nums">
            <span>{min} {unit} (Calm)</span>
            <span>{Math.round(min + (max - min) * 0.62)} {unit} (Threshold)</span>
            <span>{max} {unit} (Peak)</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onChangeThermalLab({ enabled: true, customMetricValue: preset.val })
              }
              className="rounded-lg border border-white/10 bg-[#161B22] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-300 whitespace-nowrap shrink-0"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-white/10 bg-[#161B22] p-4">
            <p className="text-xs font-semibold text-sky-400">
              Contrarian / Engineered Design
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {project.subtitle}
            </p>
            <p className="mt-3 font-mono-code text-xs font-semibold text-emerald-400 tabular-nums">
              Status: Holding Stable
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#161B22] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-rose-400">
                Conventional / Rigid Rival
              </p>
              <span
                className="h-3 w-8 rounded-sm border border-white/20"
                style={{ backgroundColor: heatHex }}
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 font-mono-code text-xs text-slate-200 tabular-nums">
              Normalized Stress: {Math.round(norm * 100)}%
            </p>
            <p
              className={`mt-2 font-mono-code text-xs font-semibold tabular-nums ${
                buckled ? 'text-rose-400' : 'text-slate-300'
              }`}
            >
              {buckled ? 'CRITICAL THRESHOLD EXCEEDED' : 'Within Elastic Margin'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const gappedState = computeThermalVisualState(
    thermalLab.temperatureF,
    thermalLab.initialGapMm,
    'gapped',
  );
  const continuousState = computeThermalVisualState(
    thermalLab.temperatureF,
    0,
    'continuous',
  );

  const heatHex = railHeatToHex(continuousState.railHeat);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-100">
            Interactive Thermal Expansion Lab
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Drive the 3D canyon rails directly using steel expansion physics (α = {STEEL_ALPHA_PER_C} /°C)
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChangeThermalLab({ enabled: !thermalLab.enabled })}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            thermalLab.enabled
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'border border-white/15 bg-[#161B22] text-slate-200 hover:bg-[#1D2430]'
          }`}
        >
          {thermalLab.enabled
            ? 'Live 3D Override: Active'
            : 'Enable Live 3D Override'}
        </button>
      </div>

      {/* Interactive Physics Sliders */}
      <div className="grid grid-cols-1 gap-4 rounded-lg border border-white/10 bg-[#161B22] p-5 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-200">
            <label htmlFor="lab-temp-slider">Ambient Rail Temperature</label>
            <span className="font-mono-code text-sm font-bold text-amber-400 tabular-nums">
              {thermalLab.temperatureF}°F
            </span>
          </div>
          <input
            id="lab-temp-slider"
            type="range"
            min={45}
            max={115}
            step={1}
            value={thermalLab.temperatureF}
            onChange={(e) =>
              onChangeThermalLab({
                enabled: true,
                temperatureF: Number(e.target.value),
              })
            }
            className="mt-3 w-full accent-amber-500"
          />
          <div className="mt-2 flex justify-between text-[11px] text-slate-400">
            <span>55°F Spring</span>
            <span>82°F May (Coin)</span>
            <span>96°F July (Paper)</span>
            <span>112°F Sun Kink</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-200">
            <label htmlFor="lab-gap-slider">Engineer&apos;s Initial Gap (at {BASELINE_TEMP_F}°F)</label>
            <span className="font-mono-code text-sm font-bold text-sky-400 tabular-nums">
              {thermalLab.initialGapMm.toFixed(1)} mm
            </span>
          </div>
          <input
            id="lab-gap-slider"
            type="range"
            min={0}
            max={12}
            step={0.2}
            value={thermalLab.initialGapMm}
            onChange={(e) =>
              onChangeThermalLab({
                enabled: true,
                initialGapMm: Number(e.target.value),
              })
            }
            className="mt-3 w-full accent-sky-400"
          />
          <div className="mt-2 flex justify-between text-[11px] text-slate-400">
            <span>0 mm (Welded)</span>
            <span>4.5 mm (Standard)</span>
            <span>12 mm (Finger-Wide)</span>
          </div>
        </div>
      </div>

      {/* Quick Seasonal Presets */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Spring Construction (55°F)', temp: 55 },
          { label: 'May Coin Gap (82°F)', temp: 82 },
          { label: 'July Paper Gap (96°F)', temp: 96 },
          { label: 'Peak Sun Kink (112°F)', temp: 112 },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() =>
              onChangeThermalLab({ enabled: true, temperatureF: preset.temp })
            }
            className="rounded-lg border border-white/10 bg-[#161B22] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-300 whitespace-nowrap shrink-0"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Side-by-Side Comparison: Clickety-Clack Line vs Seamless Rival Line */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-[#161B22] p-4">
          <p className="text-xs font-semibold text-sky-400">
            Clickety-Clack Line (Gapped 39 ft Rails)
          </p>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-400">Thermal Expansion (ΔL)</dt>
              <dd className="font-mono-code font-semibold text-white tabular-nums">
                +{gappedState.expansionMm.toFixed(2)} mm
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Remaining Joint Gap</dt>
              <dd className="font-mono-code font-semibold text-white tabular-nums">
                {gappedState.remainingGapMm.toFixed(2)} mm
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Locked Compressive Stress</dt>
              <dd className="font-mono-code font-semibold text-emerald-400 tabular-nums">
                {gappedState.stressMPa} MPa (Safe)
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#161B22] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-rose-400">
              Rival Seamless Line (0 mm Gap)
            </p>
            <span
              className="h-3 w-8 rounded-sm border border-white/20"
              style={{ backgroundColor: heatHex }}
              aria-hidden="true"
            />
          </div>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-400">Constrained Expansion</dt>
              <dd className="font-mono-code font-semibold text-white tabular-nums">
                +{continuousState.expansionMm.toFixed(2)} mm trapped
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Compressive Axial Stress</dt>
              <dd className="font-mono-code font-semibold text-amber-300 tabular-nums">
                {continuousState.stressMPa} MPa
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Lateral Snake Buckle</dt>
              <dd
                className={`font-mono-code font-semibold tabular-nums ${
                  continuousState.buckleAmplitude > 0.2
                    ? 'text-rose-400'
                    : 'text-slate-200'
                }`}
              >
                {continuousState.buckleAmplitude > 0.2
                  ? `${continuousState.buckleAmplitude.toFixed(2)} m (BUCKLED)`
                  : '0.00 m (Holding)'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-slate-400">
        Active 3D stage track mode is currently <span className="font-semibold text-slate-200">{currentTrackMode}</span>. Jump to Shot 3 or Shot 11 in the Storyboard to compare both lines side by side as you drag the temperature slider.
      </p>
    </div>
  );
};
