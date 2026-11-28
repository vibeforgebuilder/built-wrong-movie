import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateThermalExpansionMm,
  calculateRemainingGapMm,
  calculateCompressiveStressMPa,
  computeThermalVisualState,
  evaluateTimelineAtFrame,
  getTotalFrames,
  railHeatToHex,
} from './thermalPhysics';
import { DEFAULT_RAILROAD_PROJECT } from '../data/railroadStoryboard';

test('linear thermal expansion increases proportionally with temperature', () => {
  const atBaseline = calculateThermalExpansionMm(55);
  assert.equal(atBaseline, 0);

  // 112°F - 55°F = 57°F = 31.667°C; 12e-6 * (39 * 304.8) * 31.667 ≈ 4.517 mm
  const atPeak = calculateThermalExpansionMm(112);
  assert.ok(atPeak > 4.4 && atPeak < 4.7, `Expected ~4.52mm, got ${atPeak}`);
});

test('remaining expansion gap shrinks cleanly and clamps at zero', () => {
  const initialGap = 4.0;
  const mayGap = calculateRemainingGapMm(initialGap, 82);
  assert.ok(mayGap < initialGap && mayGap > 1.5, `Expected shrunk gap, got ${mayGap}`);

  const peakGap = calculateRemainingGapMm(initialGap, 115);
  assert.equal(peakGap, 0);
});

test('continuous track builds high compressive stress while gapped track stays relieved', () => {
  const continuousStress = calculateCompressiveStressMPa(0, 112);
  const gappedStress = calculateCompressiveStressMPa(6, 112);
  assert.ok(continuousStress > 70, `Expected > 70 MPa, got ${continuousStress}`);
  assert.equal(gappedStress, 0);
});

test('computeThermalVisualState triggers snake buckle only when continuous track exceeds threshold', () => {
  const gappedHot = computeThermalVisualState(112, 6, 'gapped');
  assert.equal(gappedHot.buckleAmplitude, 0);

  const continuousCool = computeThermalVisualState(60, 0, 'continuous');
  assert.equal(continuousCool.buckleAmplitude, 0);

  const continuousHot = computeThermalVisualState(112, 0, 'continuous');
  assert.ok(continuousHot.buckleAmplitude > 1.0, `Expected buckle > 1.0, got ${continuousHot.buckleAmplitude}`);
  assert.ok(continuousHot.railHeat > 0.85);
});

test('railHeatToHex transitions from cool steel blue to magenta to hot amber', () => {
  assert.equal(railHeatToHex(0), '#4A6FA5');
  assert.equal(railHeatToHex(1), '#FF9E00');
  const mid = railHeatToHex(0.55);
  assert.equal(mid, '#FF4D6D');
});

test('evaluateTimelineAtFrame resolves shots, captions, and whip-pan blur accurately', () => {
  const total = getTotalFrames(DEFAULT_RAILROAD_PROJECT);
  assert.equal(total, 1020);

  const first = evaluateTimelineAtFrame(DEFAULT_RAILROAD_PROJECT, 0);
  assert.equal(first.shotIndex, 0);
  assert.equal(first.shot.id, 'shot_01_engineers_choice');
  assert.equal(first.highlightedWordIndex, 0);

  // Shot 2 starts at frame 90 and uses whip_pan
  const second = evaluateTimelineAtFrame(DEFAULT_RAILROAD_PROJECT, 91);
  assert.equal(second.shotIndex, 1);
  assert.equal(second.shot.character, 'boss_purple');
  assert.ok(second.whipBlurAmount > 0.5);

  // Clamping beyond end
  const last = evaluateTimelineAtFrame(DEFAULT_RAILROAD_PROJECT, 99999);
  assert.equal(last.shotIndex, DEFAULT_RAILROAD_PROJECT.shots.length - 1);
  assert.equal(last.frame, total - 1);
});
