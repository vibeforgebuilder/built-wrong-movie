import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CharacterId,
  EvaluatedTimelineFrame,
  SceneType,
  StoryboardProject,
  StoryboardShot,
  ThermalLabState,
} from '../types/storyboard';
import {
  computeThermalVisualState,
  railHeatToHex,
} from '../utils/thermalPhysics';
import {
  createCanyonRockTexture,
  createCharacterTexture,
  createContactShadowTexture,
  createGravelTextures,
  createNewspaperTexture,
} from '../three/proceduralSprites';
import {
  buildCanyonEnvironment,
  buildLocomotiveGroup,
  buildMacroProps,
} from '../three/railroadModels';
import { buildParableScenes } from '../three/parableScenes';

interface StageViewportProps {
  project: StoryboardProject;
  evaluation: EvaluatedTimelineFrame;
  isPlaying: boolean;
  thermalLab: ThermalLabState;
  zenMode: boolean;
  onToggleZenMode: () => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _railColorCool = new THREE.Color('#4a6fa5');
const _railColorWarm = new THREE.Color('#ff4d6d');
const _railColorHot = new THREE.Color('#ff9e00');
const _tempColor = new THREE.Color();
const _dummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const StageViewport: React.FC<StageViewportProps> = ({
  project,
  evaluation,
  isPlaying,
  thermalLab,
  zenMode,
  onCanvasReady,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const sceneType: SceneType = project.sceneType ?? 'railroad';

  const evalRef = useRef<EvaluatedTimelineFrame>(evaluation);
  const projectRef = useRef<StoryboardProject>(project);
  const playingRef = useRef<boolean>(isPlaying);
  const thermalLabRef = useRef<ThermalLabState>(thermalLab);
  const requestRenderRef = useRef<(() => void) | null>(null);

  evalRef.current = evaluation;
  projectRef.current = project;
  playingRef.current = isPlaying;
  thermalLabRef.current = thermalLab;

  const activeShot: StoryboardShot = evaluation.shot;

  // Compute display physics values
  let displayHeat = activeShot.railHeat;
  let displayBuckle = activeShot.buckleAmplitude;
  let displayMetricText = `${activeShot.temperatureF}°F · Gap ${activeShot.gapWidthMm.toFixed(1)} mm`;
  let displayStressText = `${
    activeShot.trackMode === 'gapped' ? 0 : Math.round(activeShot.railHeat * 82)
  } MPa`;

  if (sceneType === 'railroad') {
    const eff = thermalLab.enabled
      ? computeThermalVisualState(
          thermalLab.temperatureF,
          thermalLab.initialGapMm,
          activeShot.trackMode,
        )
      : {
          remainingGapMm: activeShot.gapWidthMm,
          stressMPa:
            activeShot.trackMode === 'gapped'
              ? 0
              : Math.round(activeShot.railHeat * 82),
          railHeat: activeShot.railHeat,
          buckleAmplitude: activeShot.buckleAmplitude,
        };
    displayHeat = eff.railHeat;
    displayBuckle = eff.buckleAmplitude;
    const tempF = thermalLab.enabled
      ? thermalLab.temperatureF
      : activeShot.temperatureF;
    displayMetricText = `${tempF}°F · Gap ${eff.remainingGapMm.toFixed(1)} mm`;
    displayStressText = `${eff.stressMPa} MPa`;
  } else {
    const min = project.metricMin ?? 0;
    const max = project.metricMax ?? 100;
    const currentMetric =
      thermalLab.enabled && thermalLab.customMetricValue !== undefined
        ? thermalLab.customMetricValue
        : activeShot.metricValue ?? min;
    const norm = Math.min(1, Math.max(0, (currentMetric - min) / Math.max(1e-5, max - min)));
    if (thermalLab.enabled) {
      displayHeat = norm;
      displayBuckle = norm > 0.62 ? ((norm - 0.62) / 0.38) * 1.95 : 0;
    }
    displayMetricText = `${project.metricLabel ?? 'Load'}: ${currentMetric} ${
      project.metricUnit ?? ''
    }`;
    displayStressText = `${Math.round(displayHeat * 100)}% Stress`;
  }

  const displayHeatHex = railHeatToHex(displayHeat);

  // Mount Three.js scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    onCanvasReady?.(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
      requestRenderRef.current?.();
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1c2536');
    scene.fog = new THREE.FogExp2('#242838', 0.017);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160);
    camera.position.set(2.5, 2.0, 6.5);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x7c4a2d, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    keyLight.position.set(12, 20, 10);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -14;
      keyLight.shadow.camera.right = 14;
      keyLight.shadow.camera.top = 14;
      keyLight.shadow.camera.bottom = -14;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfda4af, 0.65);
    rimLight.position.set(-10, 8, -14);
    scene.add(rimLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const gravelTex = createGravelTextures(maxAniso);
    const rockTex = createCanyonRockTexture(maxAniso);
    const newspaperTex = createNewspaperTexture();
    const shadowTex = createContactShadowTexture();

    // Group 1: Railroad Canyon Scene
    const railroadGroup = new THREE.Group();
    scene.add(railroadGroup);

    const canyonGroup = buildCanyonEnvironment(rockTex);
    railroadGroup.add(canyonGroup);

    const ballastMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gravelTex.map,
      bumpMap: gravelTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.92,
      metalness: 0.04,
    });

    const primaryBallast = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.22, 42),
      ballastMat,
    );
    primaryBallast.position.set(0, -0.11, 0);
    primaryBallast.receiveShadow = true;
    railroadGroup.add(primaryBallast);

    const rivalBallast = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.22, 42),
      ballastMat,
    );
    rivalBallast.position.set(2.9, -0.11, 0);
    rivalBallast.receiveShadow = true;
    railroadGroup.add(rivalBallast);

    const tieGeo = new THREE.BoxGeometry(1.85, 0.09, 0.24);
    const tieMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      roughness: 0.88,
      metalness: 0.05,
    });
    const tieCount = 44;
    const primaryTies = new THREE.InstancedMesh(tieGeo, tieMat, tieCount);
    const rivalTies = new THREE.InstancedMesh(tieGeo, tieMat, tieCount);
    primaryTies.receiveShadow = true;
    rivalTies.receiveShadow = true;
    for (let i = 0; i < tieCount; i++) {
      _dummy.position.set(0, 0.03, (i - tieCount / 2) * 0.92);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      primaryTies.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(2.9, 0.03, (i - tieCount / 2) * 0.92);
      _dummy.updateMatrix();
      rivalTies.setMatrixAt(i, _dummy.matrix);
    }
    primaryTies.computeBoundingSphere();
    rivalTies.computeBoundingSphere();
    railroadGroup.add(primaryTies, rivalTies);

    const SEGMENT_COUNT = 22;
    const RAIL_SEG_LEN = 1.75;
    const railGeo = new THREE.BoxGeometry(0.11, 0.14, RAIL_SEG_LEN);

    const gappedRailMat = new THREE.MeshStandardMaterial({
      color: '#4a6fa5',
      emissive: '#000000',
      emissiveIntensity: 0.1,
      metalness: 0.82,
      roughness: 0.26,
    });

    const continuousRailMat = new THREE.MeshStandardMaterial({
      color: '#4a6fa5',
      emissive: '#000000',
      emissiveIntensity: 0.1,
      metalness: 0.82,
      roughness: 0.26,
    });

    const gappedSegments: THREE.Group[] = [];
    const continuousSegments: THREE.Group[] = [];

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const gGroup = new THREE.Group();
      const gL = new THREE.Mesh(railGeo, gappedRailMat);
      gL.position.set(-0.56, 0.14, 0);
      gL.castShadow = true;
      const gR = new THREE.Mesh(railGeo, gappedRailMat);
      gR.position.set(0.56, 0.14, 0);
      gR.castShadow = true;
      gGroup.add(gL, gR);
      railroadGroup.add(gGroup);
      gappedSegments.push(gGroup);

      const cGroup = new THREE.Group();
      const cL = new THREE.Mesh(railGeo, continuousRailMat);
      cL.position.set(-0.56, 0.14, 0);
      cL.castShadow = true;
      const cR = new THREE.Mesh(railGeo, continuousRailMat);
      cR.position.set(0.56, 0.14, 0);
      cR.castShadow = true;
      cGroup.add(cL, cR);
      railroadGroup.add(cGroup);
      continuousSegments.push(cGroup);
    }

    const gappedTrain = buildLocomotiveGroup(0x2563eb);
    const rivalTrain = buildLocomotiveGroup(0xdc2626);
    railroadGroup.add(gappedTrain, rivalTrain);

    // Group 2: 10 Additional Engineering Parable Scenes
    const parableController = buildParableScenes();
    scene.add(parableController.root);

    // Shared 2D-on-3D Character Billboards (used across ALL 11 movies!)
    const charTextures: Record<Exclude<CharacterId, 'none'>, THREE.CanvasTexture> = {
      engineer: createCharacterTexture('engineer'),
      boss_purple: createCharacterTexture('boss_purple'),
      rival_mogul: createCharacterTexture('rival_mogul'),
    };
    const charMat = new THREE.MeshBasicMaterial({
      map: charTextures.engineer,
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
    });
    const charBillboard = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.32), charMat);
    charBillboard.position.set(-1.08, 1.18, 0.45);
    scene.add(charBillboard);

    const charShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 1.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      }),
    );
    charShadow.rotation.x = -Math.PI / 2;
    charShadow.position.set(-1.08, 0.025, 0.45);
    scene.add(charShadow);

    // Shared Macro Insert Props & Explosion Particles
    const props = buildMacroProps(newspaperTex);
    scene.add(
      props.calipers,
      props.coin,
      props.paper,
      props.newspaper,
      props.stressArrows,
    );

    const PARTICLE_COUNT = 32;
    const particleGeo = new THREE.DodecahedronGeometry(0.22, 0);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.65,
      roughness: 0.6,
    });
    const explosionParticles = new THREE.InstancedMesh(
      particleGeo,
      particleMat,
      PARTICLE_COUNT,
    );
    explosionParticles.frustumCulled = false;
    scene.add(explosionParticles);

    const particleSeeds = Array.from({ length: PARTICLE_COUNT }, (_, idx) => {
      const angle = (idx / PARTICLE_COUNT) * Math.PI * 2;
      const speed = 2.2 + ((idx * 37) % 10) * 0.35;
      const up = 2.5 + ((idx * 19) % 7) * 0.65;
      return { angle, speed, up };
    });

    const syncSceneToState = (elapsedSeconds: number) => {
      const ev = evalRef.current;
      const proj = projectRef.current;
      const shot = ev.shot;
      const lab = thermalLabRef.current;
      const p = ev.localProgress;
      const currentSceneType: SceneType = proj.sceneType ?? 'railroad';

      // Update Camera
      _camPos.set(ev.cameraPosition.x, ev.cameraPosition.y, ev.cameraPosition.z);
      _camTarget.set(ev.cameraTarget.x, ev.cameraTarget.y, ev.cameraTarget.z);

      if (shot.insertProp === 'explosion' && p > 0.32 && p < 0.85) {
        const trauma = 1 - Math.abs(p - 0.55) / 0.35;
        const shake = Math.max(0, trauma) * 0.16;
        _camPos.x += Math.sin(elapsedSeconds * 48) * shake;
        _camPos.y += Math.cos(elapsedSeconds * 54) * shake;
      }

      camera.position.copy(_camPos);
      camera.lookAt(_camTarget);

      // Toggle Railroad vs Other 10 Parables
      const isRailroad = currentSceneType === 'railroad';
      railroadGroup.visible = isRailroad;

      if (isRailroad) {
        parableController.update({
          sceneType: 'railroad',
          progress: p,
          elapsedSeconds,
          heat: shot.railHeat,
          buckle: shot.buckleAmplitude,
          trackMode: shot.trackMode,
        });

        const thermal = lab.enabled
          ? computeThermalVisualState(lab.temperatureF, lab.initialGapMm, shot.trackMode)
          : {
              remainingGapMm: shot.gapWidthMm,
              railHeat: shot.railHeat,
              buckleAmplitude: shot.buckleAmplitude,
            };

        const h = Math.min(1, Math.max(0, thermal.railHeat));
        if (h < 0.55) {
          _tempColor.copy(_railColorCool).lerp(_railColorWarm, h / 0.55);
        } else {
          _tempColor.copy(_railColorWarm).lerp(_railColorHot, (h - 0.55) / 0.45);
        }

        const gappedHeat = Math.min(0.65, h * 0.55);
        gappedRailMat.color.copy(_tempColor);
        gappedRailMat.emissive.copy(_tempColor);
        gappedRailMat.emissiveIntensity = gappedHeat * 0.32;

        continuousRailMat.color.copy(_tempColor);
        continuousRailMat.emissive.copy(_tempColor);
        continuousRailMat.emissiveIntensity = h * 0.72;

        const isSplit = shot.trackMode === 'split';
        const showGapped = shot.trackMode === 'gapped' || isSplit;
        const showContinuous = shot.trackMode === 'continuous' || isSplit;

        primaryBallast.visible = showGapped || showContinuous;
        primaryTies.visible = showGapped || showContinuous;
        rivalBallast.visible = isSplit;
        rivalTies.visible = isSplit;

        const laneOffsetX = isSplit ? 2.9 : 0;
        const gappedLaneX = isSplit ? -0.45 : 0;
        primaryBallast.position.x = gappedLaneX;
        primaryTies.position.x = gappedLaneX;

        const visualGap = Math.min(0.28, thermal.remainingGapMm * 0.018);

        for (let i = 0; i < SEGMENT_COUNT; i++) {
          const segOffset = i - SEGMENT_COUNT / 2 + 0.5;
          const sign = segOffset >= 0 ? 1 : -1;

          const gSeg = gappedSegments[i];
          gSeg.visible = showGapped;
          gSeg.position.set(
            gappedLaneX,
            0,
            segOffset * (RAIL_SEG_LEN + visualGap) + sign * visualGap * 0.65,
          );

          const cSeg = continuousSegments[i];
          cSeg.visible = showContinuous;
          const buckleProgress =
            shot.buckleAmplitude > 0 && !lab.enabled ? Math.min(1, p * 2.1) : 1;
          const snakeX =
            thermal.buckleAmplitude *
            buckleProgress *
            Math.sin(segOffset * 0.78) *
            Math.exp(-Math.abs(segOffset) * 0.16);

          cSeg.position.set(laneOffsetX + snakeX, 0, segOffset * RAIL_SEG_LEN);
          cSeg.rotation.y =
            thermal.buckleAmplitude > 0.05
              ? Math.cos(segOffset * 0.78) * thermal.buckleAmplitude * 0.16 * buckleProgress
              : 0;
        }

        // Trains & Derailment Kinematics
        gappedTrain.visible = false;
        rivalTrain.visible = false;

        if (shot.trainMode === 'both_racing') {
          gappedTrain.visible = true;
          rivalTrain.visible = true;
          gappedTrain.position.set(gappedLaneX, 0.21, -11 + p * 16);
          gappedTrain.rotation.set(0, 0, 0);
          rivalTrain.position.set(laneOffsetX, 0.21, -10 + p * 23);
          rivalTrain.rotation.set(0, 0, 0);
        } else if (shot.trainMode === 'rival_gliding') {
          rivalTrain.visible = true;
          rivalTrain.position.set(laneOffsetX, 0.21, -9 + p * 18);
          rivalTrain.rotation.set(0, 0, 0);
        } else if (shot.trainMode === 'gapped_clacking') {
          gappedTrain.visible = true;
          const zT = -8 + p * 16;
          const clackHop = Math.abs(Math.sin(zT * 1.8)) < 0.22 ? 0.09 : 0;
          gappedTrain.position.set(gappedLaneX, 0.21 + clackHop, zT);
          gappedTrain.rotation.set(clackHop * 0.25, 0, 0);
        } else if (shot.trainMode === 'gapped_smooth') {
          gappedTrain.visible = true;
          gappedTrain.position.set(gappedLaneX, 0.21, -8 + p * 17);
          gappedTrain.rotation.set(0, 0, 0);
        } else if (shot.trainMode === 'rival_derail') {
          rivalTrain.visible = true;
          const zPos = -8 + p * 13;
          if (p < 0.38) {
            rivalTrain.position.set(laneOffsetX, 0.21, zPos);
            rivalTrain.rotation.set(0, 0, 0);
          } else {
            const derailT = (p - 0.38) / 0.62;
            rivalTrain.position.set(
              laneOffsetX + derailT * 2.8,
              0.21 + Math.sin(derailT * Math.PI) * 1.6 - derailT * derailT * 2.2,
              zPos * 0.7,
            );
            rivalTrain.rotation.set(derailT * 1.1, derailT * 1.8, -derailT * 2.4);
          }
        }
      } else {
        // Compute Parable Heat & Buckle (allowing Physics Lab override)
        const min = proj.metricMin ?? 0;
        const max = proj.metricMax ?? 100;
        const val =
          lab.enabled && lab.customMetricValue !== undefined
            ? lab.customMetricValue
            : shot.metricValue ?? min;
        const norm = Math.min(1, Math.max(0, (val - min) / Math.max(1e-5, max - min)));
        const heat = lab.enabled ? norm : shot.railHeat;
        const buckle = lab.enabled
          ? norm > 0.62
            ? ((norm - 0.62) / 0.38) * 1.95
            : 0
          : shot.buckleAmplitude;

        parableController.update({
          sceneType: currentSceneType,
          progress: p,
          elapsedSeconds,
          heat,
          buckle,
          trackMode: shot.trackMode,
        });
      }

      // 2D-on-3D Character Billboard
      if (shot.character === 'none') {
        charBillboard.visible = false;
        charShadow.visible = false;
      } else {
        charBillboard.visible = true;
        charShadow.visible = true;
        if (charMat.map !== charTextures[shot.character]) {
          charMat.map = charTextures[shot.character];
          charMat.needsUpdate = true;
        }
        const bob =
          shot.character === 'boss_purple'
            ? Math.abs(Math.sin(elapsedSeconds * 16)) * 0.14
            : Math.sin(elapsedSeconds * 3.5) * 0.04;
        const bx = isRailroad
          ? shot.trackMode === 'split'
            ? -1.55
            : -1.08
          : -1.55;
        const bz = isRailroad ? 0.45 : 2.1;
        const by = currentSceneType === 'zigzag_trail' ? 1.45 : 1.18;
        charBillboard.position.set(bx, by + bob, bz);
        charBillboard.lookAt(camera.position.x, charBillboard.position.y, camera.position.z);
        charShadow.position.set(bx, by - 1.155, bz);
      }

      // Macro Insert Props
      props.calipers.visible = isRailroad && shot.insertProp === 'calipers';
      props.calipers.position.set(0.56, 0.02 + Math.sin(p * Math.PI) * 0.06, 0);

      props.coin.visible = isRailroad && shot.insertProp === 'coin';
      props.coin.position.set(0.56, 0.08 - p * 0.04, 0);

      props.paper.visible = isRailroad && shot.insertProp === 'paper';
      props.paper.position.set(0.56, 0.08 - p * 0.03, 0);

      props.newspaper.visible = shot.insertProp === 'newspaper';
      props.newspaper.rotation.y = (1 - Math.min(1, p * 2.2)) * Math.PI * 2 + 0.2;
      props.newspaper.rotation.z = Math.sin(elapsedSeconds * 2.5) * 0.05;

      props.stressArrows.visible = shot.insertProp === 'stress_arrows';
      const pulse = 0.88 + Math.sin(elapsedSeconds * 9) * 0.14;
      props.stressArrows.scale.set(pulse, pulse, pulse);
      props.stressArrows.position.set(isRailroad ? 0.56 : 1.4, isRailroad ? 0 : 0.85, 0);

      // Explosion Particle Burst
      if (shot.insertProp === 'explosion' && p > 0.35) {
        explosionParticles.visible = true;
        const ep = (p - 0.35) / 0.65;
        const expX = isRailroad ? (shot.trackMode === 'split' ? 2.9 : 0) : 1.5;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const seed = particleSeeds[i];
          const r = ep * seed.speed * 1.8;
          const y = 0.5 + ep * seed.up - 2.6 * ep * ep;
          const sc = Math.max(0.01, (1 - ep * 0.65) * 1.3);
          _dummy.position.set(
            expX + Math.cos(seed.angle) * r,
            Math.max(-0.5, y),
            Math.sin(seed.angle) * r,
          );
          _dummy.rotation.set(ep * 4 + i, ep * 3, 0);
          _dummy.scale.set(sc, sc, sc);
          _dummy.updateMatrix();
          explosionParticles.setMatrixAt(i, _dummy.matrix);
        }
        explosionParticles.instanceMatrix.needsUpdate = true;
      } else {
        explosionParticles.visible = false;
      }
    };

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    const startMs = performance.now();

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        syncSceneToState((performance.now() - startMs) / 1000);
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (playingRef.current || renderDirty) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      Object.values(charTextures).forEach((t) => t.dispose());
      parableController.dispose();
      gravelTex.map.dispose();
      gravelTex.bumpMap.dispose();
      rockTex.dispose();
      newspaperTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      onCanvasReady?.(null);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onCanvasReady]);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [project, evaluation, isPlaying, thermalLab]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#141923] shadow-2xl ${
        zenMode ? 'max-w-[440px] aspect-[9/16]' : 'max-w-[380px] aspect-[9/16]'
      }`}
      data-testid="stage-viewport"
      data-frame={evaluation.frame}
      data-shot-id={activeShot.id}
      data-scene-type={sceneType}
    >
      <div ref={mountRef} className="w-full h-full" />

      {webglUnavailable && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 p-6 text-center">
          <p className="font-display text-lg font-bold text-slate-100">
            3D WebGL Context Paused
          </p>
          <p className="mt-2 text-sm text-slate-400">
            {activeShot.caption}
          </p>
        </div>
      )}

      {evaluation.whipBlurAmount > 0 && (
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-amber-500/20 via-white/15 to-transparent"
          style={{ opacity: evaluation.whipBlurAmount * 0.65 }}
        />
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 bg-gradient-to-b from-black/75 via-black/35 to-transparent p-4">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-slate-300">
            {activeShot.timeMarker}
          </p>
          <p className="mt-0.5 font-mono-code text-xs font-semibold text-white tabular-nums">
            {displayMetricText}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-medium text-slate-300">
            {displayBuckle > 0.35
              ? 'CRITICAL FAILURE'
              : displayHeat > 0.6
                ? 'HIGH STRESS'
                : 'PHYSICS STATE'}
          </p>
          <div className="mt-1 flex items-center justify-end gap-1.5">
            <span
              className="inline-block h-2.5 w-8 rounded-sm border border-white/25"
              style={{ backgroundColor: displayHeatHex }}
            />
            <span className="font-mono-code text-xs text-slate-100 tabular-nums">
              {displayStressText}
            </span>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-5 pt-12 pb-6 text-center">
        <p
          className="font-display text-xl leading-tight font-extrabold tracking-tight text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]"
          data-testid="kinetic-caption"
        >
          {evaluation.activeCaptionWords.map((word, idx) => (
            <span
              key={`${activeShot.id}-${idx}`}
              className={`mr-1.5 inline-block transition-transform duration-150 ${
                idx === evaluation.highlightedWordIndex
                  ? 'scale-105 text-amber-400'
                  : 'text-white'
              }`}
            >
              {word}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
};
