export type SceneType =
  | 'railroad'
  | 'arch_bridge'
  | 'wind_tower'
  | 'crack_plate'
  | 'porous_pavement'
  | 'golf_ball'
  | 'seismic_wall'
  | 'zigzag_trail'
  | 'bumpy_wing'
  | 'wire_cable'
  | 'roof_thermal'
  | 'steam_pipe'
  | 'hollow_tube'
  | 'tuned_damper'
  | 'sawtooth_roof'
  | 'spiral_chimney'
  | 'gravel_runway'
  | 'corrugated_iron'
  | 'grooved_tire'
  | 'lockstep_bridge'
  | 'bulbous_bow'
  | 'staggered_exit'
  | 'air_cavity_wall'
  | 'flexible_wing'
  | 'porous_seawall'
  | 'offset_wheels'
  | 'tapered_nozzle'
  | 'loose_collar'
  | 'curved_dam'
  | 'perforated_windbreak'
  | 'counter_flywheel'
  | 'meander_canal'
  | 'chevron_nozzle'
  | 'catenary_chain'
  | 'twisted_cable'
  | 'slotted_spoiler'
  | 'ballast_track'
  | 'staggered_bolts'
  | 'venturi_throat'
  | 'sloped_armor'
  | 'step_terraces'
  | 'crumple_zone'
  | 'counterweight_lift'
  | 'vented_parachute'
  | 'oval_tunnel'
  | 'winglet_tip'
  | 'gravel_escape_ramp'
  | 'isogrid_panel'
  | 'stepped_spillway'
  | 'cam_trip_hammer'
  | 'glass_microspheres';

export interface SharedSceneParameters {
  stressLevel: number; // 0..1 normalized stress/heat/load intensity
  flowSpeed: number; // normalized velocity/cadence multiplier
  eventTriggerFrame: number; // local frame where critical threshold flips
}

export type TrackMode = 'gapped' | 'continuous' | 'split';

export type CharacterId = 'none' | 'engineer' | 'boss_purple' | 'rival_mogul';

export type InsertPropId =
  | 'none'
  | 'calipers'
  | 'coin'
  | 'paper'
  | 'newspaper'
  | 'stress_arrows'
  | 'explosion';

export type TrainMotionMode =
  | 'none'
  | 'both_racing'
  | 'rival_gliding'
  | 'gapped_clacking'
  | 'gapped_smooth'
  | 'rival_derail';

export type CameraTransitionType = 'cut' | 'swoop' | 'whip_pan';

export interface CameraVector3 {
  x: number;
  y: number;
  z: number;
}

export interface StoryboardShot {
  id: string;
  title: string;
  durationFrames: number;
  timeMarker: string;
  caption: string;
  narration: string;
  trackMode: TrackMode;
  temperatureF: number;
  gapWidthMm: number;
  railHeat: number; // 0..1 normalized visual stress / heat / pressure indicator
  buckleAmplitude: number; // 0 = intact, > 0 = structural failure / displacement
  metricValue?: number; // Domain-specific measurable "tell" value (wind mph, rainfall mm/hr, AoA deg, etc.)
  character: CharacterId;
  insertProp: InsertPropId;
  trainMode: TrainMotionMode;
  transition: CameraTransitionType;
  cameraFrom: CameraVector3;
  cameraTo: CameraVector3;
  lookAtFrom: CameraVector3;
  lookAtTo: CameraVector3;
}

export interface StoryboardProject {
  id: string;
  title: string;
  subtitle: string;
  sceneType?: SceneType;
  metricLabel?: string;
  metricUnit?: string;
  metricMin?: number;
  metricMax?: number;
  fps: number;
  width: number;
  height: number;
  shots: StoryboardShot[];
}

export interface EvaluatedTimelineFrame {
  frame: number;
  totalFrames: number;
  shot: StoryboardShot;
  shotIndex: number;
  shotStartFrame: number;
  localFrame: number;
  localProgress: number;
  activeCaptionWords: string[];
  highlightedWordIndex: number;
  cameraPosition: CameraVector3;
  cameraTarget: CameraVector3;
  whipBlurAmount: number;
}

export interface ThermalLabState {
  enabled: boolean;
  temperatureF: number;
  initialGapMm: number;
  railLengthFeet: number;
  customMetricValue?: number;
}

export type TtsVoiceName = 'Andrew' | 'Aria' | 'Brian' | 'Ava' | 'Ryan';

export interface VoiceClipEntry {
  shotId: string;
  voiceName: TtsVoiceName;
  style: string;
  narrationText: string;
  audioBase64: string;
  mimeType: 'audio/mpeg' | 'audio/wav';
}

export type VoiceClipMap = Record<string, VoiceClipEntry>;

