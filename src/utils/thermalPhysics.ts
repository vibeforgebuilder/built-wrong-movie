import {
  CameraVector3,
  EvaluatedTimelineFrame,
  SharedSceneParameters,
  StoryboardProject,
  StoryboardShot,
} from '../types/storyboard';

/**
 * Coefficient of linear thermal expansion for carbon rail steel:
 * alpha ≈ 12 × 10^-6 per °C
 */
export const STEEL_ALPHA_PER_C = 12e-6;
export const BASELINE_TEMP_F = 55;
export const STANDARD_RAIL_LENGTH_FEET = 39;

export function fahrenheitToCelsius(tempF: number): number {
  return ((tempF - 32) * 5) / 9;
}

/**
 * Calculates linear expansion ΔL in millimeters for a steel rail segment.
 * ΔL = α · L0 · ΔT
 */
export function calculateThermalExpansionMm(
  temperatureF: number,
  railLengthFeet = STANDARD_RAIL_LENGTH_FEET,
  baselineTempF = BASELINE_TEMP_F,
): number {
  const lengthMm = railLengthFeet * 304.8;
  const deltaC = fahrenheitToCelsius(temperatureF) - fahrenheitToCelsius(baselineTempF);
  return STEEL_ALPHA_PER_C * lengthMm * deltaC;
}

/**
 * Computes remaining expansion gap width (mm) given initial construction gap and temperature.
 * Note: For visual dramatic clarity in the 3D scene, we apply a clean thermal scaling
 * helper while preserving exact physical ΔL values for engineering readouts.
 */
export function calculateRemainingGapMm(
  initialGapMm: number,
  temperatureF: number,
  railLengthFeet = STANDARD_RAIL_LENGTH_FEET,
  baselineTempF = BASELINE_TEMP_F,
): number {
  const expansionMm = calculateThermalExpansionMm(
    temperatureF,
    railLengthFeet,
    baselineTempF,
  );
  return Math.max(0, Number((initialGapMm - expansionMm).toFixed(2)));
}

/**
 * Computes locked-in compressive stress (MPa) when expansion exceeds the available gap.
 * E_steel ≈ 200,000 MPa; σ = E · ε_constrained
 */
export function calculateCompressiveStressMPa(
  initialGapMm: number,
  temperatureF: number,
  railLengthFeet = STANDARD_RAIL_LENGTH_FEET,
  baselineTempF = BASELINE_TEMP_F,
): number {
  const lengthMm = railLengthFeet * 304.8;
  const expansionMm = calculateThermalExpansionMm(
    temperatureF,
    railLengthFeet,
    baselineTempF,
  );
  const constrainedMm = Math.max(0, expansionMm - initialGapMm);
  if (constrainedMm <= 0) return 0;
  const strain = constrainedMm / lengthMm;
  const youngsModulusMPa = 200_000;
  return Number((youngsModulusMPa * strain).toFixed(1));
}

/**
 * Maps temperature (°F) and track continuity into visual thermal stress [0..1]
 * and lateral sun-kink buckle amplitude (meters) for the 3D simulation.
 */
export function computeThermalVisualState(
  temperatureF: number,
  initialGapMm: number,
  trackMode: 'gapped' | 'continuous' | 'split',
): {
  remainingGapMm: number;
  expansionMm: number;
  stressMPa: number;
  railHeat: number;
  buckleAmplitude: number;
} {
  const expansionMm = calculateThermalExpansionMm(temperatureF);
  const remainingGapMm = calculateRemainingGapMm(initialGapMm, temperatureF);
  const continuousStressMPa = calculateCompressiveStressMPa(0, temperatureF);
  const gappedStressMPa = calculateCompressiveStressMPa(initialGapMm, temperatureF);

  const stressMPa =
    trackMode === 'gapped' ? gappedStressMPa : continuousStressMPa;

  // Normalize heat color visually from 55°F (0.08 cool steel) to 112°F (1.0 hot amber/pink)
  const tempNorm = Math.min(1, Math.max(0, (temperatureF - 50) / 62));
  const stressBoost = trackMode === 'gapped' ? 0 : Math.min(0.25, continuousStressMPa / 180);
  const railHeat = Math.min(1, Number((tempNorm * 0.85 + stressBoost).toFixed(3)));

  // Critical sun-kink threshold around ~56 MPa (~96°F on unanchored continuous track laid at 55°F)
  let buckleAmplitude = 0;
  if (trackMode !== 'gapped' && continuousStressMPa > 56) {
    const excess = Math.min(1, (continuousStressMPa - 56) / 18);
    buckleAmplitude = Number((Math.pow(excess, 1.35) * 2.1).toFixed(3));
  }

  return {
    remainingGapMm,
    expansionMm: Number(expansionMm.toFixed(2)),
    stressMPa,
    railHeat,
    buckleAmplitude,
  };
}

export function getTotalFrames(project: StoryboardProject): number {
  return project.shots.reduce((sum, shot) => sum + Math.max(1, shot.durationFrames), 0);
}

export function getShotStartFrames(shots: StoryboardShot[]): number[] {
  const starts: number[] = [];
  let cursor = 0;
  for (const shot of shots) {
    starts.push(cursor);
    cursor += Math.max(1, shot.durationFrames);
  }
  return starts;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / Math.max(1e-6, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}

export function lerpVec3(a: CameraVector3, b: CameraVector3, t: number): CameraVector3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

/**
 * Interpolates between two RGB hex colors (#rrggbb) for thermal rail visualization.
 */
export function railHeatToHex(railHeat: number): string {
  const h = Math.min(1, Math.max(0, railHeat));
  const lerpChannel = (c1: number, c2: number, t: number) =>
    Math.round(c1 + (c2 - c1) * t);

  // Cool steel blue (#4A6FA5) -> Thermal magenta-pink (#FF4D6D) -> Peak amber-orange (#FF9E00)
  const cool = [0x4a, 0x6f, 0xa5];
  const warm = [0xff, 0x4d, 0x6d];
  const hot = [0xff, 0x9e, 0x00];

  const [r, g, b] =
    h < 0.55
      ? [
          lerpChannel(cool[0], warm[0], h / 0.55),
          lerpChannel(cool[1], warm[1], h / 0.55),
          lerpChannel(cool[2], warm[2], h / 0.55),
        ]
      : [
          lerpChannel(warm[0], hot[0], (h - 0.55) / 0.45),
          lerpChannel(warm[1], hot[1], (h - 0.55) / 0.45),
          lerpChannel(warm[2], hot[2], (h - 0.55) / 0.45),
        ];

  return (
    '#' +
    [r, g, b]
      .map((val) => val.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Evaluates exact shot, camera interpolation, whip-pan blur, and kinetic caption
 * word highlight for any frame index in the storyboard.
 */
export function evaluateTimelineAtFrame(
  project: StoryboardProject,
  rawFrame: number,
): EvaluatedTimelineFrame {
  const totalFrames = Math.max(1, getTotalFrames(project));
  const frame = Math.min(totalFrames - 1, Math.max(0, Math.floor(rawFrame)));

  let cursor = 0;
  let activeIndex = 0;
  let shotStart = 0;

  for (let i = 0; i < project.shots.length; i++) {
    const dur = Math.max(1, project.shots[i].durationFrames);
    if (frame < cursor + dur || i === project.shots.length - 1) {
      activeIndex = i;
      shotStart = cursor;
      break;
    }
    cursor += dur;
  }

  const shot = project.shots[activeIndex];
  const dur = Math.max(1, shot.durationFrames);
  const localFrame = frame - shotStart;
  const localProgress = Math.min(1, Math.max(0, localFrame / Math.max(1, dur - 1)));

  // Camera easing depending on transition style
  const easedProgress =
    shot.transition === 'whip_pan'
      ? easeOutCubic(Math.min(1, localProgress * 1.15))
      : smoothstep(0, 1, localProgress);

  const cameraPosition = lerpVec3(shot.cameraFrom, shot.cameraTo, easedProgress);
  const cameraTarget = lerpVec3(shot.lookAtFrom, shot.lookAtTo, easedProgress);

  // Whip-pan blur spikes in the first 10 frames of a whip_pan shot
  const whipBlurAmount =
    shot.transition === 'whip_pan' && localFrame < 10
      ? Number((1 - localFrame / 10).toFixed(2))
      : 0;

  const words = shot.caption.trim().split(/\s+/).filter(Boolean);
  const highlightedWordIndex =
    words.length === 0
      ? -1
      : Math.min(words.length - 1, Math.floor(localProgress * words.length));

  return {
    frame,
    totalFrames,
    shot,
    shotIndex: activeIndex,
    shotStartFrame: shotStart,
    localFrame,
    localProgress,
    activeCaptionWords: words,
    highlightedWordIndex,
    cameraPosition,
    cameraTarget,
    whipBlurAmount,
  };
}

/**
 * Shared parameter dictionary (`stressLevel`, `flowSpeed`, `eventTriggerFrame`)
 * normalized across all Video-as-Code engineering parables.
 */
export function deriveSharedSceneParameters(
  project: StoryboardProject,
  shot: StoryboardShot,
): SharedSceneParameters {
  const min = project.metricMin ?? 0;
  const max = project.metricMax ?? 100;
  const val = shot.metricValue ?? min;
  const metricNorm = Math.min(1, Math.max(0, (val - min) / Math.max(1e-5, max - min)));
  const stressLevel = Math.min(1, Math.max(0, Math.max(shot.railHeat, metricNorm)));
  const flowSpeed = Number((0.45 + stressLevel * 1.35).toFixed(2));
  const eventTriggerFrame = Math.round(shot.durationFrames * 0.36);

  return {
    stressLevel,
    flowSpeed,
    eventTriggerFrame,
  };
}
