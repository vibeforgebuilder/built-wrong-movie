import * as THREE from 'three';
import { SceneType } from '../types/storyboard';

export interface ParableUpdateArgs {
  sceneType: SceneType;
  progress: number;
  elapsedSeconds: number;
  heat: number; // 0..1
  buckle: number; // 0..2.2
  trackMode: 'gapped' | 'continuous' | 'split';
}

export interface ParableSceneController {
  root: THREE.Group;
  update: (args: ParableUpdateArgs) => void;
  dispose: () => void;
}

const _cool = new THREE.Color('#4a6fa5');
const _warm = new THREE.Color('#ff4d6d');
const _hot = new THREE.Color('#ff9e00');
const _workColor = new THREE.Color();

function lerpHeatColor(heat: number, out: THREE.Color) {
  const h = Math.min(1, Math.max(0, heat));
  if (h < 0.55) {
    out.copy(_cool).lerp(_warm, h / 0.55);
  } else {
    out.copy(_warm).lerp(_hot, (h - 0.55) / 0.45);
  }
}

export function buildParableScenes(): ParableSceneController {
  const root = new THREE.Group();

  const groups: Record<Exclude<SceneType, 'railroad'>, THREE.Group> = {
    arch_bridge: new THREE.Group(),
    wind_tower: new THREE.Group(),
    crack_plate: new THREE.Group(),
    porous_pavement: new THREE.Group(),
    golf_ball: new THREE.Group(),
    seismic_wall: new THREE.Group(),
    zigzag_trail: new THREE.Group(),
    bumpy_wing: new THREE.Group(),
    wire_cable: new THREE.Group(),
    roof_thermal: new THREE.Group(),
    steam_pipe: new THREE.Group(),
    hollow_tube: new THREE.Group(),
    tuned_damper: new THREE.Group(),
    sawtooth_roof: new THREE.Group(),
    spiral_chimney: new THREE.Group(),
    gravel_runway: new THREE.Group(),
    corrugated_iron: new THREE.Group(),
    grooved_tire: new THREE.Group(),
    lockstep_bridge: new THREE.Group(),
    bulbous_bow: new THREE.Group(),
    staggered_exit: new THREE.Group(),
    air_cavity_wall: new THREE.Group(),
    flexible_wing: new THREE.Group(),
    porous_seawall: new THREE.Group(),
    offset_wheels: new THREE.Group(),
    tapered_nozzle: new THREE.Group(),
    loose_collar: new THREE.Group(),
    curved_dam: new THREE.Group(),
    perforated_windbreak: new THREE.Group(),
    counter_flywheel: new THREE.Group(),
    meander_canal: new THREE.Group(),
    chevron_nozzle: new THREE.Group(),
    catenary_chain: new THREE.Group(),
    twisted_cable: new THREE.Group(),
    slotted_spoiler: new THREE.Group(),
    ballast_track: new THREE.Group(),
    staggered_bolts: new THREE.Group(),
    venturi_throat: new THREE.Group(),
    sloped_armor: new THREE.Group(),
    step_terraces: new THREE.Group(),
    crumple_zone: new THREE.Group(),
    counterweight_lift: new THREE.Group(),
    vented_parachute: new THREE.Group(),
    oval_tunnel: new THREE.Group(),
    winglet_tip: new THREE.Group(),
    gravel_escape_ramp: new THREE.Group(),
    isogrid_panel: new THREE.Group(),
    stepped_spillway: new THREE.Group(),
    cam_trip_hammer: new THREE.Group(),
    glass_microspheres: new THREE.Group(),
  };

  Object.values(groups).forEach((g) => {
    g.visible = false;
    root.add(g);
  });

  const updaters: Array<(args: ParableUpdateArgs) => void> = [];

  // Shared materials
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, metalness: 0.08 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.25 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.16,
    metalness: 0.3,
    transparent: true,
    opacity: 0.88,
  });

  // =========================================================================
  // 1. ARCH BRIDGE vs STRAIGHT BRIDGE
  // =========================================================================
  {
    const g = groups.arch_bridge;
    const river = new THREE.Mesh(new THREE.BoxGeometry(10, 1.2, 14), waterMat);
    river.position.set(0, -1.2, 0);
    g.add(river);

    // Canyon banks (framed cleanly outside the river span)
    const bankL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.0, 12), new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.9 }));
    bankL.position.set(-4.1, -0.5, 0);
    const bankR = bankL.clone();
    bankR.position.set(4.1, -0.5, 0);
    g.add(bankL, bankR);

    // Arch Bridge (z = +1.15)
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0.25, 1.15);
    const archMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45, metalness: 0.25 });
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.6;
      const y = 0.85 * Math.cos((i / 5) * (Math.PI / 2));
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.95), archMat);
      block.position.set(x, y, 0);
      block.rotation.z = -Math.sin((i / 5) * (Math.PI / 2)) * 0.32;
      archGroup.add(block);
    }
    const archDeck = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 1.05), stoneMat);
    archDeck.position.set(0, 1.04, 0);
    archGroup.add(archDeck);
    g.add(archGroup);

    // Straight Beam Bridge (z = -1.15)
    const straightGroup = new THREE.Group();
    straightGroup.position.set(0, 0.9, -1.15);
    const beamMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.35, metalness: 0.65 });
    const leftBeam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.26, 0.98), beamMat);
    leftBeam.position.set(-1.45, 0, 0);
    const rightBeam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.26, 0.98), beamMat);
    rightBeam.position.set(1.45, 0, 0);
    straightGroup.add(leftBeam, rightBeam);
    g.add(straightGroup);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'arch_bridge') return;
      river.position.y = -1.2 + Math.sin(elapsedSeconds * 3.5) * 0.12 + heat * 0.65;
      lerpHeatColor(heat, _workColor);
      beamMat.color.copy(_workColor);
      beamMat.emissive.copy(_workColor);
      beamMat.emissiveIntensity = heat * 0.55;

      const fail = Math.max(0, (buckle - 0.2) * Math.min(1, progress * 1.8));
      leftBeam.rotation.z = -fail * 0.28;
      leftBeam.position.y = -fail * 0.45;
      rightBeam.rotation.z = fail * 0.28;
      rightBeam.position.y = -fail * 0.45;
    });
  }

  // =========================================================================
  // 2. WIND TOWER (Tapered Twisted vs Flat Box)
  // =========================================================================
  {
    const g = groups.wind_tower;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 8), darkSlateMat);
    plinth.position.set(0, -0.2, 0);
    g.add(plinth);

    // Tapered/Twisted Tower (x = -1.35)
    const twistedTower = new THREE.Group();
    twistedTower.position.set(-1.35, 0, 0);
    const twistedMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.6 });
    for (let i = 0; i < 10; i++) {
      const scale = 1 - i * 0.045;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(1.32 * scale, 0.5, 1.32 * scale), twistedMat);
      tier.position.set(0, 0.25 + i * 0.5, 0);
      tier.rotation.y = i * 0.14;
      twistedTower.add(tier);
    }
    g.add(twistedTower);

    // Flat Box Tower (x = +1.35)
    const boxTower = new THREE.Group();
    boxTower.position.set(1.35, 0, 0);
    const boxMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.28, metalness: 0.65 });
    const boxSegments: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.5, 1.36), boxMat);
      seg.position.set(0, 0.25 + i * 0.5, 0);
      boxTower.add(seg);
      boxSegments.push(seg);
    }
    g.add(boxTower);

    // Vortex Rings around Box Tower
    const vortexMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.6 });
    const vortices: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.06, 8, 20), vortexMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(2.05, 1.4 + i * 1.05, 0);
      g.add(ring);
      vortices.push(ring);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'wind_tower') return;
      lerpHeatColor(heat, _workColor);
      boxMat.color.copy(_workColor);
      boxMat.emissive.copy(_workColor);
      boxMat.emissiveIntensity = heat * 0.45;

      const sway = Math.sin(elapsedSeconds * 7.5) * buckle * 0.38;
      boxSegments.forEach((seg, idx) => {
        const ratio = (idx + 1) / boxSegments.length;
        seg.position.x = sway * ratio * ratio;
        seg.rotation.z = -sway * ratio * 0.14;
      });
      vortices.forEach((v, idx) => {
        v.visible = heat > 0.45;
        v.position.x = 2.1 + ((elapsedSeconds * 3 + idx * 0.7) % 1.8);
        v.rotation.z = elapsedSeconds * 4;
      });
    });
  }

  // =========================================================================
  // 3. TINY HOLES STOP GIANT CRACKS (Steel Plate)
  // =========================================================================
  {
    const g = groups.crack_plate;
    const base = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 6), darkSlateMat);
    base.position.set(0, -0.15, 0);
    g.add(base);

    // Stop-hole plate (left, x = -1.6)
    const safeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.25 });
    const safePlate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 0.24), safeMat);
    safePlate.position.set(-1.6, 1.3, 0);
    const stopHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.28, 20),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0ea5e9, emissiveIntensity: 0.45 }),
    );
    stopHole.rotation.x = Math.PI / 2;
    stopHole.position.set(-1.6, 1.3, 0);
    g.add(safePlate, stopHole);

    // Sharp crack plate (right, x = +1.6) splitting into upper/lower
    const crackMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.8, roughness: 0.25 });
    const crackTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 0.24), crackMat);
    crackTop.position.set(1.6, 1.9, 0);
    const crackBot = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 0.24), crackMat);
    crackBot.position.set(1.6, 0.7, 0);
    const tipGlow = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.6, 4),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xff4d6d, emissiveIntensity: 0.9 }),
    );
    tipGlow.rotation.z = -Math.PI / 2;
    tipGlow.position.set(1.6, 1.3, 0.16);
    g.add(crackTop, crackBot, tipGlow);

    updaters.push(({ sceneType, heat, buckle, progress }) => {
      if (sceneType !== 'crack_plate') return;
      lerpHeatColor(heat, _workColor);
      crackMat.color.copy(_workColor);
      crackMat.emissive.copy(_workColor);
      crackMat.emissiveIntensity = heat * 0.5;

      const split = Math.max(0, (buckle - 0.15) * Math.min(1, progress * 1.6));
      crackTop.position.y = 1.9 + split * 0.35;
      crackTop.rotation.z = -split * 0.14;
      crackBot.position.y = 0.7 - split * 0.25;
      crackBot.rotation.z = split * 0.14;
    });
  }

  // =========================================================================
  // 4. POROUS CONCRETE vs SOLID STONE
  // =========================================================================
  {
    const g = groups.porous_pavement;
    // Gravel reservoir under porous left side
    const gravelBed = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.8, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 }),
    );
    gravelBed.position.set(-1.7, 0.1, 0);
    const porousSlab = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.38, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 }),
    );
    porousSlab.position.set(-1.7, 0.7, 0);

    // Sealed right slab + rising flood pool
    const solidSlab = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.18, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25 }),
    );
    solidSlab.position.set(1.7, 0.3, 0);

    const floodPool = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.05, 5.2),
      waterMat,
    );
    floodPool.position.set(1.7, 0.92, 0);

    // Falling rain drops
    const rainMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const drops: THREE.Mesh[] = [];
    for (let i = 0; i < 28; i++) {
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 6), rainMat);
      drop.position.set(-2.8 + (i % 7) * 0.92, 1.5 + Math.floor(i / 7) * 0.8, ((i * 13) % 5) - 2);
      g.add(drop);
      drops.push(drop);
    }

    g.add(gravelBed, porousSlab, solidSlab, floodPool);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'porous_pavement') return;
      const floodHeight = Math.max(0.04, heat * 0.72 + buckle * 0.25);
      floodPool.scale.y = floodHeight * 12;
      floodPool.position.y = 0.89 + (floodHeight * 0.6) / 2;

      drops.forEach((d, idx) => {
        d.visible = heat > 0.12;
        const speed = 3.5 + heat * 4;
        const y = 3.8 - ((elapsedSeconds * speed + idx * 0.45) % 3.6);
        d.position.y = d.position.x < 0 ? y : Math.max(1.0, y);
      });
    });
  }

  // =========================================================================
  // 5. ROUGH GOLF BALLS vs SMOOTH SPHERE
  // =========================================================================
  {
    const g = groups.golf_ball;
    const fairway = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.4, 18),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 }),
    );
    fairway.position.set(0, -0.2, 0);
    g.add(fairway);

    // Dimpled ball (left, x = -1.4)
    const dimpledBall = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.42, 1),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, flatShading: true }),
    );
    const dimpleSheath = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    dimpledBall.add(dimpleSheath);
    g.add(dimpledBall);

    // Smooth ball (right, x = +1.4) with red wake
    const smoothBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.08, metalness: 0.1 }),
    );
    const wakeCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.35, 14),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.55, transparent: true, opacity: 0.65 }),
    );
    wakeCone.rotation.x = -Math.PI / 2;
    wakeCone.position.set(0, 0, 0.85);
    smoothBall.add(wakeCone);
    g.add(smoothBall);

    updaters.push(({ sceneType, progress, heat, buckle }) => {
      if (sceneType !== 'golf_ball') return;
      const flight = Math.min(1, progress + (heat > 0.5 ? 0.1 : 0));
      // Dimpled ball flies high & far (-z)
      dimpledBall.position.set(-1.3, 0.65 + Math.sin(flight * Math.PI) * 2.4, 3.5 - flight * 8.5);
      dimpledBall.rotation.x = -flight * 10;
      // Smooth ball stalls & drops early
      const smoothDrop = Math.max(0.45, 0.65 + Math.sin(flight * Math.PI) * (1.2 - buckle * 0.35));
      smoothBall.position.set(1.3, smoothDrop, 3.5 - flight * 4.4);
      wakeCone.visible = heat > 0.25;
    });
  }

  // =========================================================================
  // 6. LOOSE BRICKS vs SOLID MORTAR (Seismic Wall)
  // =========================================================================
  {
    const g = groups.seismic_wall;
    const shakeSlab = new THREE.Mesh(new THREE.BoxGeometry(9, 0.4, 6), darkSlateMat);
    shakeSlab.position.set(0, -0.2, 0);
    g.add(shakeSlab);

    // Flexible base-isolated wall (x = -1.6)
    const flexWall = new THREE.Group();
    flexWall.position.set(-1.6, 0, 0);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    const padL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.25, 14), padMat);
    padL.position.set(-0.7, 0.12, 0);
    const padR = padL.clone();
    padR.position.set(0.7, 0.12, 0);
    const flexBrickMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78 });
    const flexBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 0.45), flexBrickMat);
    flexBody.position.set(0, 1.35, 0);
    flexWall.add(padL, padR, flexBody);
    g.add(flexWall);

    // Rigid mortared wall (x = +1.6) built in 2 diagonal halves
    const rigidWall = new THREE.Group();
    rigidWall.position.set(1.6, 0, 0);
    const rigidMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.75 });
    const rigidL = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.2, 0.45), rigidMat);
    rigidL.position.set(-0.52, 1.1, 0);
    const rigidR = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.2, 0.45), rigidMat);
    rigidR.position.set(0.52, 1.1, 0);
    rigidWall.add(rigidL, rigidR);
    g.add(rigidWall);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'seismic_wall') return;
      lerpHeatColor(heat, _workColor);
      rigidMat.color.copy(_workColor);
      rigidMat.emissive.copy(_workColor);
      rigidMat.emissiveIntensity = heat * 0.45;

      const quakeX = Math.sin(elapsedSeconds * 24) * heat * 0.22;
      shakeSlab.position.x = quakeX;
      flexBody.position.x = -quakeX * 0.5;
      rigidWall.position.x = 1.6 + quakeX;

      const collapse = Math.max(0, (buckle - 0.3) * Math.min(1, progress * 1.8));
      rigidL.rotation.z = collapse * 0.42;
      rigidL.position.x = -0.52 - collapse * 0.4;
      rigidR.rotation.z = -collapse * 0.45;
      rigidR.position.x = 0.52 + collapse * 0.45;
    });
  }

  // =========================================================================
  // 7. ZIGZAG PATHS vs STRAIGHT TRAILS
  // =========================================================================
  {
    const g = groups.zigzag_trail;
    const slope = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.6, 9),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 }),
    );
    slope.rotation.x = 0.48;
    slope.position.set(0, 1.2, 0);
    g.add(slope);

    // Switchback trail segments (left)
    const zigMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 });
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.45), zigMat);
      seg.position.set(-1.8, 0.35 + i * 0.78, 2.2 - i * 1.45);
      seg.rotation.y = i % 2 === 0 ? 0.35 : -0.35;
      g.add(seg);
    }

    // Straight steep trail (right) + eroding gully stream
    const straightPath = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.14, 7.6),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 }),
    );
    straightPath.rotation.x = 0.48;
    straightPath.position.set(1.8, 1.5, 0);
    const gullyWater = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.16, 7.6),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.4 }),
    );
    gullyWater.rotation.x = 0.48;
    gullyWater.position.set(1.8, 1.54, 0);
    g.add(straightPath, gullyWater);

    updaters.push(({ sceneType, heat, buckle }) => {
      if (sceneType !== 'zigzag_trail') return;
      gullyWater.visible = heat > 0.3;
      gullyWater.scale.x = 0.6 + buckle * 0.85;
      straightPath.position.y = 1.5 - buckle * 0.16;
    });
  }

  // =========================================================================
  // 8. BUMPY WINGS LIFT HEAVY PLANES (Tubercles vs Smooth Airfoil)
  // =========================================================================
  {
    const g = groups.bumpy_wing;
    const stand = new THREE.Mesh(new THREE.BoxGeometry(8, 0.3, 6), darkSlateMat);
    stand.position.set(0, -0.3, 0);
    g.add(stand);

    // Bumpy Tubercle Wing (left, x = -1.6)
    const bumpyWing = new THREE.Group();
    bumpyWing.position.set(-1.6, 1.4, 0);
    const wingMatBlue = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.55 });
    const bumpyDeck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.4), wingMatBlue);
    bumpyWing.add(bumpyDeck);
    for (let i = -2; i <= 2; i++) {
      const bump = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), wingMatBlue);
      bump.position.set(i * 0.42, 0, 0.72);
      bumpyWing.add(bump);
    }
    const cleanStream = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.06, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    cleanStream.position.set(0, 0.22, -0.2);
    bumpyWing.add(cleanStream);
    g.add(bumpyWing);

    // Smooth Wing (right, x = +1.6)
    const smoothWing = new THREE.Group();
    smoothWing.position.set(1.6, 1.4, 0);
    const wingMatRival = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.25, metalness: 0.65 });
    const smoothDeck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.4), wingMatRival);
    smoothWing.add(smoothDeck);
    const stallStream = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.08, 1.8),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    );
    stallStream.position.set(0, 0.45, -0.4);
    smoothWing.add(stallStream);
    g.add(smoothWing);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'bumpy_wing') return;
      const aoa = -(0.08 + heat * 0.42);
      bumpyWing.rotation.x = aoa;
      smoothWing.rotation.x = aoa;
      lerpHeatColor(heat, _workColor);
      wingMatRival.color.copy(_workColor);
      stallStream.position.y = 0.24 + buckle * 0.55;
      stallStream.rotation.x = buckle * 0.42 + Math.sin(elapsedSeconds * 14) * buckle * 0.1;
    });
  }

  // =========================================================================
  // 9. THIN CABLES HOLD HEAVY BRIDGES
  // =========================================================================
  {
    const g = groups.wire_cable;
    const gantryTop = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 2), darkSlateMat);
    gantryTop.position.set(0, 3.4, 0);
    const gantryBot = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 2), darkSlateMat);
    gantryBot.position.set(0, -0.2, 0);
    g.add(gantryTop, gantryBot);

    // Multi-strand Wire Cable Bundle (left, x = -1.5)
    const wireGroup = new THREE.Group();
    wireGroup.position.set(-1.5, 1.6, 0);
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.22 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.3, 10), wireMat);
      strand.position.set(Math.cos(ang) * 0.16, 0, Math.sin(ang) * 0.16);
      wireGroup.add(strand);
    }
    g.add(wireGroup);

    // Solid Forged Bar (right, x = +1.5)
    const solidMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.78, roughness: 0.28 });
    const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.65, 16), solidMat);
    barTop.position.set(1.5, 2.45, 0);
    const barBot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.65, 16), solidMat);
    barBot.position.set(1.5, 0.75, 0);
    g.add(barTop, barBot);

    updaters.push(({ sceneType, heat, buckle, progress }) => {
      if (sceneType !== 'wire_cable') return;
      lerpHeatColor(heat, _workColor);
      solidMat.color.copy(_workColor);
      solidMat.emissive.copy(_workColor);
      solidMat.emissiveIntensity = heat * 0.55;

      const snap = Math.max(0, (buckle - 0.25) * Math.min(1, progress * 1.8));
      barTop.position.y = 2.45 + snap * 0.22;
      barTop.rotation.z = -snap * 0.24;
      barBot.position.y = 0.75 - snap * 0.22;
      barBot.rotation.z = snap * 0.24;
    });
  }

  // =========================================================================
  // 10. DARK ROOFS vs WHITE ROOFS
  // =========================================================================
  {
    const g = groups.roof_thermal;
    const ground = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 7), darkSlateMat);
    ground.position.set(0, -0.15, 0);
    g.add(ground);

    // White Roof Warehouse (left, x = -1.7)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    const whiteHouse = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 3.0), wallMat);
    whiteHouse.position.set(-1.7, 0.7, 0);
    const whiteRoof = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.2, 3.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.1 }),
    );
    whiteRoof.position.set(-1.7, 1.5, 0);
    g.add(whiteHouse, whiteRoof);

    // Dark Roof Warehouse (right, x = +1.7)
    const darkHouseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
    const darkHouse = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 3.0), darkHouseMat);
    darkHouse.position.set(1.7, 0.7, 0);
    const darkRoofMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    const darkRoof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 3.2), darkRoofMat);
    darkRoof.position.set(1.7, 1.5, 0);
    g.add(darkHouse, darkRoof);

    // Overhead Solar Orb
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
    );
    sunOrb.position.set(0, 3.8, -1.5);
    g.add(sunOrb);

    updaters.push(({ sceneType, heat }) => {
      if (sceneType !== 'roof_thermal') return;
      lerpHeatColor(heat, _workColor);
      darkRoofMat.emissive.copy(_workColor);
      darkRoofMat.emissiveIntensity = heat * 0.72;
      darkHouseMat.emissive.setHex(0xef4444);
      darkHouseMat.emissiveIntensity = Math.max(0, heat - 0.5) * 0.45;
      sunOrb.scale.setScalar(0.75 + heat * 0.55);
    });
  }

  // =========================================================================
  // 11. BENT PIPES (U-Expansion Loop) vs STRAIGHT STEAM LINE
  // =========================================================================
  {
    const g = groups.steam_pipe;
    const yard = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    yard.position.set(0, -0.15, 0);
    g.add(yard);

    // Compact pipe support stanchions & flanged anchor collars (unobstructed view)
    const anchorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.35 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.65 });
    for (const ax of [-1.35, 1.35]) {
      for (const az of [-2.35, 2.35]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.96, 0.28), anchorMat);
        post.position.set(ax, 0.48, az);
        const flange = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.52, 0.16), collarMat);
        flange.position.set(ax, 1.1, az);
        g.add(post, flange);
      }
    }

    // Looped Pipe (left, x = -1.35)
    const loopGroup = new THREE.Group();
    loopGroup.position.set(-1.35, 1.1, 0);
    const loopMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.78, roughness: 0.25 });
    const pipeRunIn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.75, 14), loopMat);
    pipeRunIn.rotation.x = Math.PI / 2;
    pipeRunIn.position.set(0, 0, 1.55);
    const pipeRunOut = pipeRunIn.clone();
    pipeRunOut.position.set(0, 0, -1.55);

    const uBendGroup = new THREE.Group();
    const uLegF = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.15, 14), loopMat);
    uLegF.rotation.z = Math.PI / 2;
    uLegF.position.set(-0.55, 0, 0.68);
    const uLegB = uLegF.clone();
    uLegB.position.set(-0.55, 0, -0.68);
    const uBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.5, 14), loopMat);
    uBridge.rotation.x = Math.PI / 2;
    uBridge.position.set(-1.12, 0, 0);
    uBendGroup.add(uLegF, uLegB, uBridge);
    loopGroup.add(pipeRunIn, pipeRunOut, uBendGroup);
    g.add(loopGroup);

    // Straight Pipe (right, x = +1.35) + shearing bolts
    const straightMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.78, roughness: 0.25 });
    const straightPipeA = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.38, 14), straightMat);
    straightPipeA.rotation.x = Math.PI / 2;
    straightPipeA.position.set(1.35, 1.1, 1.16);
    const straightPipeB = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.38, 14), straightMat);
    straightPipeB.rotation.x = Math.PI / 2;
    straightPipeB.position.set(1.35, 1.1, -1.16);

    const boltMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 });
    const boltL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 8), boltMat);
    boltL.position.set(1.05, 1.1, 2.42);
    const boltR = boltL.clone();
    boltR.position.set(1.65, 1.1, 2.42);
    g.add(straightPipeA, straightPipeB, boltL, boltR);

    updaters.push(({ sceneType, heat, buckle, progress }) => {
      if (sceneType !== 'steam_pipe') return;
      lerpHeatColor(heat, _workColor);
      straightMat.color.copy(_workColor);
      straightMat.emissive.copy(_workColor);
      straightMat.emissiveIntensity = heat * 0.6;
      loopMat.emissive.setHex(0x38bdf8);
      loopMat.emissiveIntensity = heat * 0.25;

      // U-loop flexes sideways smoothly as thermal expansion grows
      uBendGroup.position.x = -heat * 0.35;
      uLegF.position.z = 0.68 - heat * 0.14;
      uLegB.position.z = -0.68 + heat * 0.14;

      const snap = Math.max(0, (buckle - 0.2) * Math.min(1, progress * 1.8));
      straightPipeA.position.x = 1.35 + snap * 0.42;
      straightPipeA.rotation.y = -snap * 0.28;
      straightPipeB.position.x = 1.35 - snap * 0.38;
      straightPipeB.rotation.y = snap * 0.26;
      boltL.position.set(1.05 - snap * 0.5, 1.1 - snap * 0.65, 2.42 + snap * 0.4);
      boltL.rotation.z = snap * 1.8;
      boltR.position.set(1.65 + snap * 0.55, 1.1 - snap * 0.7, 2.42 + snap * 0.35);
      boltR.rotation.z = -snap * 2.1;
    });
  }

  // =========================================================================
  // 12. HOLLOW TUBES vs SOLID STEEL RODS (Bending Stiffness)
  // =========================================================================
  {
    const g = groups.hollow_tube;
    const base = new THREE.Mesh(new THREE.BoxGeometry(9, 0.35, 6), darkSlateMat);
    base.position.set(0, -0.17, 0);
    g.add(base);

    const anchorTower = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 0.9), stoneMat);
    anchorTower.position.set(0, 1.1, -2.0);
    g.add(anchorTower);

    // Wide Hollow Tube Boom (left, x = -1.35)
    const hollowGroup = new THREE.Group();
    hollowGroup.position.set(-1.35, 1.9, -1.6);
    const hollowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.75,
      roughness: 0.25,
      side: THREE.DoubleSide,
    });
    const hollowShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 3.6, 20, 1, true),
      hollowMat,
    );
    hollowShell.rotation.x = Math.PI / 2;
    hollowShell.position.set(0, 0, 1.8);
    const hollowRim = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.46, 24),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide }),
    );
    hollowRim.position.set(0, 0, 3.6);
    const leftHook = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.55, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 }),
    );
    leftHook.position.set(0, -0.85, 3.3);
    hollowGroup.add(hollowShell, hollowRim, leftHook);
    g.add(hollowGroup);

    // Dense Solid Bar Boom (right, x = +1.35) with cross-section stress rings
    const solidGroup = new THREE.Group();
    solidGroup.position.set(1.35, 1.9, -1.6);
    const solidMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.8, roughness: 0.25 });
    const solidSegments: THREE.Mesh[] = [];
    const stressRings: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.62, 14), solidMat);
      seg.rotation.x = Math.PI / 2;
      seg.position.set(0, 0, 0.3 + i * 0.6);
      solidGroup.add(seg);
      solidSegments.push(seg);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.035, 8, 18),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
      );
      ring.position.set(0, 0, 0.3 + i * 0.6);
      solidGroup.add(ring);
      stressRings.push(ring);
    }
    const rightHook = leftHook.clone();
    rightHook.position.set(0, -0.85, 3.3);
    solidGroup.add(rightHook);
    g.add(solidGroup);

    updaters.push(({ sceneType, heat, buckle }) => {
      if (sceneType !== 'hollow_tube') return;
      lerpHeatColor(heat, _workColor);
      solidMat.color.copy(_workColor);
      solidMat.emissive.copy(_workColor);
      solidMat.emissiveIntensity = heat * 0.55;

      // Hollow boom flexes minimally; solid boom droops dramatically
      hollowGroup.rotation.x = heat * 0.04;
      const droop = heat * 0.28 + buckle * 0.32;
      solidSegments.forEach((seg, i) => {
        const t = (i + 1) / solidSegments.length;
        seg.position.y = -droop * t * t * 1.45;
        seg.rotation.x = Math.PI / 2 + droop * t * 0.72;
        stressRings[i].visible = heat > 0.35;
        stressRings[i].position.y = seg.position.y;
      });
      rightHook.position.y = -0.85 - droop * 1.45;
    });
  }

  // =========================================================================
  // 13. HANGING WEIGHTS STEADY SKYSCRAPERS (Tuned Mass Damper)
  // =========================================================================
  {
    const g = groups.tuned_damper;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 8), darkSlateMat);
    plinth.position.set(0, -0.17, 0);
    g.add(plinth);

    // Left Tower with Tuned Mass Damper (x = -1.35)
    const dampedTower = new THREE.Group();
    dampedTower.position.set(-1.35, 0, 0);
    const dampedGlass = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.18,
      metalness: 0.45,
      transparent: true,
      opacity: 0.42,
    });
    const dampedLower = new THREE.Mesh(new THREE.BoxGeometry(1.42, 3.1, 1.42), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }));
    dampedLower.position.set(0, 1.55, 0);
    const dampedTopAtrium = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.0, 1.36), dampedGlass);
    dampedTopAtrium.position.set(0, 4.1, 0);

    const pendulumPivot = new THREE.Group();
    pendulumPivot.position.set(0, 4.95, 0);
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.25, 8),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, metalness: 0.8 }),
    );
    cable.position.set(0, -0.62, 0);
    const damperSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.75, roughness: 0.2 }),
    );
    damperSphere.position.set(0, -1.25, 0);
    pendulumPivot.add(cable, damperSphere);
    dampedTower.add(dampedLower, dampedTopAtrium, pendulumPivot);
    g.add(dampedTower);

    // Right Unbraced Tower (x = +1.35)
    const wildTower = new THREE.Group();
    wildTower.position.set(1.35, 0, 0);
    const wildMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.28, metalness: 0.6 });
    const wildSegs: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.5, 1.42), wildMat);
      seg.position.set(0, 0.25 + i * 0.5, 0);
      wildTower.add(seg);
      wildSegs.push(seg);
    }
    g.add(wildTower);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'tuned_damper') return;
      lerpHeatColor(heat, _workColor);
      wildMat.color.copy(_workColor);
      wildMat.emissive.copy(_workColor);
      wildMat.emissiveIntensity = heat * 0.45;

      const phase = elapsedSeconds * 6.5;
      const sway = Math.sin(phase) * (0.1 + buckle * 0.42);
      // Tuned tower stays nearly upright; 700-ton sphere swings out of phase!
      dampedTower.rotation.z = -sway * 0.05;
      pendulumPivot.rotation.z = sway * 0.78;

      wildSegs.forEach((seg, idx) => {
        const r = (idx + 1) / wildSegs.length;
        seg.position.x = sway * r * r * 1.45;
        seg.rotation.z = -sway * r * 0.16;
      });
    });
  }

  // =========================================================================
  // 14. SAWTOOTH ROOFS vs FLAT SKYLIGHTS
  // =========================================================================
  {
    const g = groups.sawtooth_roof;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 7), darkSlateMat);
    floor.position.set(0, -0.15, 0);
    g.add(floor);

    // Sawtooth North-Light Mill (left, x = -1.45)
    const coolWallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
    const coolBay = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 3.2), coolWallMat);
    coolBay.position.set(-1.45, 0.75, 0);
    g.add(coolBay);
    const sawMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.25 });
    for (let i = 0; i < 3; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.85, 3), sawMat);
      tooth.rotation.y = Math.PI / 2;
      tooth.position.set(-1.45, 1.85, -1.0 + i * 1.0);
      g.add(tooth);
    }

    // Flat South Skylight Factory (right, x = +1.45)
    const hotBayMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
    const hotBay = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 3.2), hotBayMat);
    hotBay.position.set(1.45, 0.75, 0);
    const skylightMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.2,
      roughness: 0.15,
    });
    const flatSkylight = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 3.25), skylightMat);
    flatSkylight.position.set(1.45, 1.56, 0);
    g.add(hotBay, flatSkylight);

    // High Noon Sun Beam
    const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    sunOrb.position.set(1.2, 4.0, 0);
    const heatBeam = new THREE.Mesh(
      new THREE.ConeGeometry(1.35, 2.8, 16),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.28 }),
    );
    heatBeam.position.set(1.45, 2.7, 0);
    g.add(sunOrb, heatBeam);

    updaters.push(({ sceneType, heat, buckle }) => {
      if (sceneType !== 'sawtooth_roof') return;
      lerpHeatColor(heat, _workColor);
      hotBayMat.emissive.copy(_workColor);
      hotBayMat.emissiveIntensity = heat * 0.65;
      skylightMat.emissive.copy(_workColor);
      skylightMat.emissiveIntensity = 0.2 + heat * 0.75;
      heatBeam.visible = heat > 0.25;
      flatSkylight.position.y = 1.56 - buckle * 0.12;
      flatSkylight.rotation.z = buckle * 0.08;
    });
  }

  // =========================================================================
  // 15. SPLIT-TAIL / SPIRAL STRAKE CHIMNEYS vs SMOOTH SMOKESTACK
  // =========================================================================
  {
    const g = groups.spiral_chimney;
    const base = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.35, 6.5), darkSlateMat);
    base.position.set(0, -0.17, 0);
    g.add(base);

    // Spiral Strake Chimney (left, x = -1.35)
    const spiralGroup = new THREE.Group();
    spiralGroup.position.set(-1.35, 0, 0);
    const spiralBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.58, 4.8, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55 }),
    );
    spiralBody.position.set(0, 2.4, 0);
    spiralGroup.add(spiralBody);
    const finMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 });
    for (let i = 0; i < 14; i++) {
      const ang = i * 0.65;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), finMat);
      fin.position.set(Math.cos(ang) * 0.52, 0.55 + i * 0.31, Math.sin(ang) * 0.52);
      fin.rotation.y = -ang;
      spiralGroup.add(fin);
    }
    g.add(spiralGroup);

    // Smooth Cylinder Smokestack (right, x = +1.35) + Kármán Vortex Street
    const smoothStack = new THREE.Group();
    smoothStack.position.set(1.35, 0, 0);
    const smoothMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.55 });
    const stackSegs: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56 - i * 0.02, 0.58 - i * 0.02, 0.6, 18),
        smoothMat,
      );
      seg.position.set(0, 0.3 + i * 0.6, 0);
      smoothStack.add(seg);
      stackSegs.push(seg);
    }
    g.add(smoothStack);

    // Alternating Kármán vortex street rings
    const karmanRings: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.06, 8, 18),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf43f5e : 0xfb7185 }),
      );
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      karmanRings.push(ring);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'spiral_chimney') return;
      lerpHeatColor(heat, _workColor);
      smoothMat.color.copy(_workColor);
      smoothMat.emissive.copy(_workColor);
      smoothMat.emissiveIntensity = heat * 0.48;

      const osc = Math.sin(elapsedSeconds * 8) * (0.05 + buckle * 0.32);
      stackSegs.forEach((seg, idx) => {
        const r = (idx + 1) / stackSegs.length;
        seg.position.x = osc * r * r;
        seg.rotation.z = -osc * r * 0.14;
      });
      karmanRings.forEach((ring, i) => {
        ring.visible = heat > 0.32;
        const side = i % 2 === 0 ? -0.45 : 0.45;
        const drift = ((elapsedSeconds * 2.5 + i * 0.5) % 2.4);
        ring.position.set(1.35 + side + drift * 0.4, 1.2 + i * 0.62, -drift * 0.7);
      });
    });
  }

  // =========================================================================
  // 16. LOOSE GRAVEL / EMAS ARRESTOR BED vs PAVED RUNWAY
  // =========================================================================
  {
    const g = groups.gravel_runway;
    // Left Runway + Crushable Gravel/Foam Pit (x = -1.35)
    const pavedLeft = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.25, 4.5),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }),
    );
    pavedLeft.position.set(-1.35, 0, 1.6);
    const gravelPit = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.42, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.95 }),
    );
    gravelPit.position.set(-1.35, 0.08, -2.7);

    // Right Wet Concrete Runway (x = +1.35)
    const wetRunway = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.25, 8.7),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.12, metalness: 0.45 }),
    );
    wetRunway.position.set(1.35, 0, -0.5);
    g.add(pavedLeft, gravelPit, wetRunway);

    // Simplified Jet Models
    const makeJet = (colorHex: number) => {
      const jet = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.6, 12), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35 }));
      body.rotation.x = Math.PI / 2;
      const wings = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.48), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
      wings.position.set(0, 0.02, 0.1);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.32), new THREE.MeshStandardMaterial({ color: colorHex }));
      tail.position.set(0, 0.26, 0.65);
      jet.add(body, wings, tail);
      return jet;
    };

    const safeJet = makeJet(0x38bdf8);
    const skidJet = makeJet(0xef4444);
    g.add(safeJet, skidJet);

    updaters.push(({ sceneType, progress, heat, buckle }) => {
      if (sceneType !== 'gravel_runway') return;
      const roll = Math.min(1, progress * 0.95 + heat * 0.2);
      // Safe jet decelerates gently and sinks slightly into arrestor pit
      const safeZ = 3.2 - Math.min(4.7, roll * 5.2);
      const inPit = safeZ < -0.6;
      safeJet.position.set(-1.35, inPit ? 0.22 : 0.34, safeZ);
      safeJet.rotation.x = inPit ? -0.06 : 0;

      // Skid jet rockets off the wet concrete cliff
      const skidZ = 3.2 - roll * (5.2 + buckle * 1.4);
      const offCliff = skidZ < -4.7;
      skidJet.position.set(1.35, offCliff ? 0.34 - Math.pow(-4.7 - skidZ, 1.4) * 0.45 : 0.34, skidZ);
      skidJet.rotation.x = offCliff ? -0.45 : 0;
    });
  }

  // =========================================================================
  // 17. WAVY CORRUGATED IRON vs FLAT METAL SHEETS
  // =========================================================================
  {
    const g = groups.corrugated_iron;
    const rafters = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.3, 4.4), darkSlateMat);
    rafters.position.set(0, 0.2, 0);
    g.add(rafters);

    // Procedural Wavy Corrugated Sheet (left, x = -1.4)
    const corrGeo = new THREE.PlaneGeometry(2.3, 3.6, 28, 8);
    corrGeo.rotateX(-Math.PI / 2);
    const pos = corrGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      pos.setY(i, Math.sin(vx * 11) * 0.16);
    }
    corrGeo.computeVertexNormals();
    const corrSheet = new THREE.Mesh(
      corrGeo,
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.72, roughness: 0.28, side: THREE.DoubleSide }),
    );
    corrSheet.position.set(-1.4, 1.45, 0);

    // Flat Sheet (right, x = +1.4) built with 16x4 segments for bending under snow
    const flatGeo = new THREE.PlaneGeometry(2.3, 3.6, 16, 4);
    flatGeo.rotateX(-Math.PI / 2);
    const flatBaseY = new Float32Array(flatGeo.attributes.position.count);
    const flatMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.72, roughness: 0.28, side: THREE.DoubleSide });
    const flatSheet = new THREE.Mesh(flatGeo, flatMat);
    flatSheet.position.set(1.4, 1.45, 0);

    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
    const snowL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 3.2), snowMat);
    snowL.position.set(-1.4, 1.78, 0);
    const snowR = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 3.2), snowMat);
    snowR.position.set(1.4, 1.78, 0);
    g.add(corrSheet, flatSheet, snowL, snowR);

    updaters.push(({ sceneType, heat, buckle }) => {
      if (sceneType !== 'corrugated_iron') return;
      lerpHeatColor(heat, _workColor);
      flatMat.color.copy(_workColor);
      flatMat.emissive.copy(_workColor);
      flatMat.emissiveIntensity = heat * 0.45;

      const snowScale = 0.25 + heat * 1.35;
      snowL.scale.y = snowScale;
      snowL.position.y = 1.62 + snowScale * 0.16;

      const sag = heat * 0.35 + buckle * 0.55;
      const fPos = flatGeo.attributes.position;
      for (let i = 0; i < fPos.count; i++) {
        const nx = fPos.getX(i) / 1.15; // -1..1
        const fold = (1 - nx * nx) * sag;
        fPos.setY(i, flatBaseY[i] - fold);
      }
      fPos.needsUpdate = true;
      flatGeo.computeVertexNormals();

      snowR.scale.y = snowScale;
      snowR.position.y = 1.62 + snowScale * 0.16 - sag * 0.75;
    });
  }

  // =========================================================================
  // 18. GROOVED TIRES vs SMOOTH RACING SLICKS IN RAIN
  // =========================================================================
  {
    const g = groups.grooved_tire;
    const road = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.3, 8), darkSlateMat);
    road.position.set(0, -0.15, 0);
    g.add(road);
    const rainFilm = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, 7), waterMat);
    rainFilm.position.set(0, 0.04, 0);
    g.add(rainFilm);

    // Grooved Tire (left, x = -1.35)
    const groovedWheel = new THREE.Group();
    groovedWheel.position.set(-1.35, 0.85, 0);
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const groovedBody = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.78, 22), rubberMat);
    groovedBody.rotation.z = Math.PI / 2;
    groovedWheel.add(groovedBody);
    for (let i = -1; i <= 1; i++) {
      const groove = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.045, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      groove.rotation.y = Math.PI / 2;
      groove.position.x = i * 0.22;
      groovedWheel.add(groove);
    }
    g.add(groovedWheel);

    // Smooth Racing Slick (right, x = +1.35) + Hydroplane Wedge
    const slickGroup = new THREE.Group();
    slickGroup.position.set(1.35, 0.85, 0);
    const slickMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18 });
    const slickBody = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.88, 24), slickMat);
    slickBody.rotation.z = Math.PI / 2;
    const waterWedge = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.16, 1.4),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.72 }),
    );
    waterWedge.position.set(0, -0.82, 0.2);
    slickGroup.add(slickBody, waterWedge);
    g.add(slickGroup);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'grooved_tire') return;
      rainFilm.scale.y = 0.25 + heat * 1.75;
      groovedWheel.rotation.x = -elapsedSeconds * 5;
      slickBody.rotation.x = -elapsedSeconds * (5 - buckle * 1.8);
      waterWedge.visible = heat > 0.35;
      slickGroup.position.y = 0.85 + heat * 0.14 + buckle * 0.12;
      slickGroup.rotation.y = Math.sin(elapsedSeconds * 4) * buckle * 0.32;
    });
  }

  // =========================================================================
  // 19. STEPPING OUT OF SYNC SAVES FOOTBRIDGES (Lockstep Resonance)
  // =========================================================================
  {
    const g = groups.lockstep_bridge;
    const canyonFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 10), waterMat);
    canyonFloor.position.set(0, -1.2, 0);
    g.add(canyonFloor);

    // Left Out-of-Step Bridge (x = -1.35)
    const safeBridge = new THREE.Group();
    safeBridge.position.set(-1.35, 0.8, 0);
    const safeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.16, 7.2),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 }),
    );
    safeBridge.add(safeDeck);
    const safeWalkers: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const w = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.14, 0.35, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24 }),
      );
      w.position.set((i % 2 === 0 ? -0.3 : 0.3), 0.36, -2.2 + i * 0.85);
      safeBridge.add(w);
      safeWalkers.push(w);
    }
    g.add(safeBridge);

    // Right Lockstep Marching Bridge (x = +1.35)
    const lockBridge = new THREE.Group();
    lockBridge.position.set(1.35, 0.8, 0);
    const lockMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.5 });
    const lockDeck = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 7.2), lockMat);
    lockBridge.add(lockDeck);
    const lockSoldiers: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.14, 0.35, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e }),
      );
      s.position.set((i % 2 === 0 ? -0.3 : 0.3), 0.36, -2.2 + i * 0.85);
      lockBridge.add(s);
      lockSoldiers.push(s);
    }
    g.add(lockBridge);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'lockstep_bridge') return;
      lerpHeatColor(heat, _workColor);
      lockMat.color.copy(_workColor);
      lockMat.emissive.copy(_workColor);
      lockMat.emissiveIntensity = heat * 0.45;

      // Out-of-step walkers have staggered phases -> zero lateral sway
      safeWalkers.forEach((w, i) => {
        w.position.y = 0.36 + Math.abs(Math.sin(elapsedSeconds * 5 + i * 1.7)) * 0.14;
      });
      safeBridge.position.x = -1.35;

      // Lockstep soldiers stomp in unison -> huge lateral resonance sway!
      const stompPhase = elapsedSeconds * 9.42; // ~3 steps/sec
      const sway = Math.sin(stompPhase * 0.5) * (0.04 + buckle * 0.44);
      lockBridge.position.x = 1.35 + sway;
      lockBridge.rotation.z = -sway * 0.28;
      lockSoldiers.forEach((s) => {
        s.position.y = 0.36 + Math.abs(Math.sin(stompPhase)) * 0.2;
      });
    });
  }

  // =========================================================================
  // 20. BULBOUS SHIP BOWS vs SHARP KNIFE EDGES (Wave Interference)
  // =========================================================================
  {
    const g = groups.bulbous_bow;
    const seaGeo = new THREE.PlaneGeometry(10, 9, 28, 24);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.18,
      metalness: 0.35,
      flatShading: true,
    });
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.position.set(0, 0.2, 0);
    g.add(seaMesh);

    // Bulbous Bow Hull (left, x = -1.35)
    const bulbShip = new THREE.Group();
    bulbShip.position.set(-1.35, 0.5, 0);
    const bulbHull = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.9, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }),
    );
    const bulbNose = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.3 }),
    );
    bulbNose.position.set(0, -0.35, 1.95);
    bulbShip.add(bulbHull, bulbNose);
    g.add(bulbShip);

    // Sharp Knife-Edge Hull (right, x = +1.35)
    const knifeShip = new THREE.Group();
    knifeShip.position.set(1.35, 0.5, 0);
    const knifeMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.4 });
    const knifeHull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 3.6), knifeMat);
    const knifeEdge = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 4), knifeMat);
    knifeEdge.rotation.x = Math.PI / 2;
    knifeEdge.position.set(0, 0, 2.2);
    knifeShip.add(knifeHull, knifeEdge);
    g.add(knifeShip);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'bulbous_bow') return;
      lerpHeatColor(heat, _workColor);
      knifeMat.color.copy(_workColor);

      // Wave interference vertex displacement: quiet on left (-x), huge turbulent bow wave on right (+x)
      const sPos = seaGeo.attributes.position;
      for (let i = 0; i < sPos.count; i++) {
        const vx = sPos.getX(i);
        const vz = sPos.getZ(i);
        const onRight = vx > 0 ? Math.min(1, vx / 1.1) : 0;
        const onLeft = vx < 0 ? Math.min(1, -vx / 1.1) : 0;
        const bulbCalmWave = Math.sin(vz * 2.4 - elapsedSeconds * 5) * 0.05 * onLeft;
        const knifeDragWave =
          Math.sin(vz * 3.0 - elapsedSeconds * 7) * (0.14 + heat * 0.25 + buckle * 0.18) * onRight;
        sPos.setY(i, bulbCalmWave + knifeDragWave);
      }
      sPos.needsUpdate = true;
      seaGeo.computeVertexNormals();

      knifeShip.rotation.x = -(heat * 0.06 + buckle * 0.05);
      bulbShip.position.y = 0.5 + Math.sin(elapsedSeconds * 3) * 0.03;
    });
  }

  // =========================================================================
  // 21. STAGGERED DOORS vs WIDE-OPEN HALLS (Crowd Arch-Jamming)
  // =========================================================================
  {
    const g = groups.staggered_exit;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    floor.position.set(0, -0.15, 0);
    g.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
    const jamWallMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.65 });

    // Left Exit w/ Staggered Pillar (x = -1.35)
    const leftDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.5, 2.2), wallMat);
    leftDoorL.position.set(-2.22, 0.75, 0.8);
    const leftDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.5, 2.2), wallMat);
    leftDoorR.position.set(-0.48, 0.75, 0.8);
    const breakerPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 1.65, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.4, roughness: 0.35 }),
    );
    breakerPillar.position.set(-1.35, 0.82, 0.45);
    g.add(leftDoorL, leftDoorR, breakerPillar);

    // Right Wide-Open Hall Exit (x = +1.35)
    const rightDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.5, 2.2), jamWallMat);
    rightDoorL.position.set(0.48, 0.75, 0.8);
    const rightDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.5, 2.2), jamWallMat);
    rightDoorR.position.set(2.22, 0.75, 0.8);
    g.add(rightDoorL, rightDoorR);

    const flowAgents: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 10),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xfbbf24, roughness: 0.4 }),
      );
      g.add(m);
      flowAgents.push(m);
    }

    const jamAgents: THREE.Mesh[] = [];
    const jamMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), jamMat);
      g.add(m);
      jamAgents.push(m);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'staggered_exit') return;
      lerpHeatColor(heat, _workColor);
      jamWallMat.color.copy(_workColor);
      jamWallMat.emissive.copy(_workColor);
      jamWallMat.emissiveIntensity = heat * 0.45;
      jamMat.color.copy(_workColor);

      const speed = 1.2 + heat * 1.4;
      flowAgents.forEach((a, i) => {
        const lane = i % 2 === 0 ? -1 : 1;
        const z = (((elapsedSeconds * speed + i * 0.42) % 4.8) - 2.3);
        const bypass = Math.exp(-Math.pow(z - 0.45, 2) * 2.2) * 0.48 * lane;
        a.position.set(-1.35 + lane * 0.16 + bypass, 0.22, z);
      });

      const jammed = buckle > 0.15 || heat > 0.55;
      jamAgents.forEach((a, i) => {
        if (!jammed) {
          const z = (((elapsedSeconds * speed + i * 0.42) % 4.8) - 2.3);
          const col = (i % 3) - 1;
          a.position.set(1.35 + col * 0.32, 0.22, z);
        } else {
          // Wedge into a jammed compression arch behind the exit throat
          const row = Math.floor(i / 4);
          const col = (i % 4) - 1.5;
          const archZ = 0.55 - row * 0.36 + Math.cos(col * 0.7) * 0.22;
          const jitter = Math.sin(elapsedSeconds * 24 + i * 2.1) * 0.04;
          a.position.set(1.35 + col * 0.34 + jitter, 0.22, archZ + jitter);
        }
      });
    });
  }

  // =========================================================================
  // 22. THIN AIR GAPS vs THICK INSULATION WALLS (Radiant vs Conduction)
  // =========================================================================
  {
    const g = groups.air_cavity_wall;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 7), darkSlateMat);
    slab.position.set(0, -0.15, 0);
    g.add(slab);

    // Overhead scorching sun lamp
    const heatSun = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
    );
    heatSun.position.set(0, 3.9, 1.2);
    g.add(heatSun);

    // Left: Double thin wall + silver radiant foil cavity (x = -1.35)
    const foilOuter = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.0, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.12 }),
    );
    foilOuter.position.set(-1.35, 1.0, 0.55);
    const foilInner = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.0, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.15 }),
    );
    foilInner.position.set(-1.35, 1.0, 0.05);
    const leftIce = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.3, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.18, emissive: 0x0284c7, emissiveIntensity: 0.35 }),
    );
    leftIce.position.set(-1.35, 0.65, -0.85);
    g.add(foilOuter, foilInner, leftIce);

    // Right: Thick solid conductive wall (x = +1.35)
    const solidWallMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.85 });
    const solidWall = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.0, 1.05), solidWallMat);
    solidWall.position.set(1.35, 1.0, 0.45);
    const rightIce = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.3, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.18 }),
    );
    rightIce.position.set(1.35, 0.65, -0.85);
    const meltPuddle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 0.06, 18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }),
    );
    meltPuddle.position.set(1.35, 0.03, -0.85);
    g.add(solidWall, rightIce, meltPuddle);

    // Radiant heat rays bouncing off foil vs soaking into thick wall
    const bounceRays: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.45, 8),
        new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      );
      g.add(r);
      bounceRays.push(r);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'air_cavity_wall') return;
      lerpHeatColor(heat, _workColor);
      solidWallMat.color.copy(_workColor);
      solidWallMat.emissive.copy(_workColor);
      solidWallMat.emissiveIntensity = heat * 0.55;
      heatSun.scale.setScalar(0.8 + heat * 0.55);

      const melt = Math.min(0.75, heat * 0.55 + buckle * 0.15);
      const iceScale = Math.max(0.22, 1 - melt);
      rightIce.scale.set(1 + melt * 0.15, iceScale, 1 + melt * 0.15);
      rightIce.position.y = 0.65 * iceScale;
      meltPuddle.scale.setScalar(0.4 + melt * 1.1);

      bounceRays.forEach((ray, i) => {
        const phase = (elapsedSeconds * 1.8 + i * 0.25) % 1;
        const incoming = phase < 0.5;
        const t = incoming ? phase * 2 : (phase - 0.5) * 2;
        if (incoming) {
          ray.position.set(-1.35 + (i - 1.5) * 0.28, 3.2 - t * 1.9, 1.2 - t * 0.55);
          ray.rotation.x = Math.PI * 0.82;
        } else {
          ray.position.set(-1.35 + (i - 1.5) * 0.28, 1.3 + t * 1.9, 0.65 + t * 1.1);
          ray.rotation.x = -Math.PI * 0.22;
        }
      });
    });
  }

  // =========================================================================
  // 23. FLEXIBLE WINGS vs RIGID METAL SPARS (Turbulence Gusts)
  // =========================================================================
  {
    const g = groups.flexible_wing;
    const skyFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    skyFloor.position.set(0, -1.2, 0);
    g.add(skyFloor);

    // Left: Flexible Wing Craft (x = -1.35)
    const flexPlane = new THREE.Group();
    flexPlane.position.set(-1.35, 1.0, 0);
    const flexBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 2.2, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.45, roughness: 0.35 }),
    );
    flexBody.rotation.x = Math.PI / 2;
    flexPlane.add(flexBody);

    const flexSegMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, metalness: 0.35, roughness: 0.4 });
    const flexWings: Array<{ side: -1 | 1; inner: THREE.Group; outer: THREE.Group }> = [];
    for (const side of [-1, 1] as const) {
      const inner = new THREE.Group();
      inner.position.set(side * 0.16, 0.04, 0);
      const innerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.55), flexSegMat);
      innerMesh.position.x = side * 0.24;
      inner.add(innerMesh);

      const outer = new THREE.Group();
      outer.position.set(side * 0.48, 0, 0);
      const outerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.42), flexSegMat);
      outerMesh.position.x = side * 0.23;
      outer.add(outerMesh);
      inner.add(outer);

      flexPlane.add(inner);
      flexWings.push({ side, inner, outer });
    }
    g.add(flexPlane);

    // Right: Rigid Wing Craft (x = +1.35)
    const rigidPlane = new THREE.Group();
    rigidPlane.position.set(1.35, 1.0, 0);
    const rigidMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.65, roughness: 0.3 });
    const rigidBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 2.2, 12), rigidMat);
    rigidBody.rotation.x = Math.PI / 2;
    rigidPlane.add(rigidBody);

    const rigidWingL = new THREE.Group();
    rigidWingL.position.set(-0.16, 0.04, 0);
    const rwMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.07, 0.52), rigidMat);
    rwMeshL.position.x = -0.47;
    rigidWingL.add(rwMeshL);

    const rigidWingR = new THREE.Group();
    rigidWingR.position.set(0.16, 0.04, 0);
    const rwMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.07, 0.52), rigidMat);
    rwMeshR.position.x = 0.47;
    rigidWingR.add(rwMeshR);

    rigidPlane.add(rigidWingL, rigidWingR);
    g.add(rigidPlane);

    // Gust streaks
    const windStreaks: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.06, 1.1),
        new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 }),
      );
      s.position.set(((i % 4) - 1.5) * 1.1, 0.5 + (i % 3) * 0.6, 0);
      g.add(s);
      windStreaks.push(s);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'flexible_wing') return;
      lerpHeatColor(heat, _workColor);
      rigidMat.color.copy(_workColor);
      rigidMat.emissive.copy(_workColor);
      rigidMat.emissiveIntensity = heat * 0.55;

      const gust = Math.sin(elapsedSeconds * 5.2) * (0.12 + heat * 0.4);
      flexPlane.position.y = 1.0 + Math.sin(elapsedSeconds * 3.1) * 0.08;
      flexWings.forEach(({ side, inner, outer }) => {
        const upAngle = Math.max(-0.08, 0.14 + heat * 0.25 + gust * 0.35);
        inner.rotation.z = side * upAngle * 0.7;
        outer.rotation.z = side * upAngle * 1.1;
      });

      const snap = Math.max(0, (buckle - 0.18) * Math.min(1, progress * 1.7));
      rigidPlane.position.y = 1.0 - snap * 0.35 + (snap === 0 ? gust * 0.28 : 0);
      rigidWingR.rotation.z = -snap * 0.75;
      rigidWingL.rotation.z = snap * 0.55;
      rigidPlane.rotation.z = snap * 0.24;

      windStreaks.forEach((s, i) => {
        s.position.z = (((elapsedSeconds * (5 + heat * 6) + i * 0.9) % 6) - 3);
      });
    });
  }

  // =========================================================================
  // 24. POROUS SEAWALLS vs VERTICAL CONCRETE WALLS (Wave Dissipation)
  // =========================================================================
  {
    const g = groups.porous_seawall;
    const seaBed = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 8), darkSlateMat);
    seaBed.position.set(0, -0.2, 0);
    g.add(seaBed);

    // Left: Stepped Riprap Armor Blocks (x = -1.35)
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col <= 1; col++) {
        const block = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.34, 0),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.75 }),
        );
        block.position.set(-1.35 + col * 0.54, 0.26 + row * 0.34, 0.55 - row * 0.38);
        block.rotation.set(row * 0.6, col * 0.8, 0);
        g.add(block);
      }
    }

    // Right: Vertical Concrete Seawall (x = +1.35)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.7 });
    const concreteWall = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.85, 0.42), wallMat);
    concreteWall.position.set(1.35, 0.92, -0.2);
    g.add(concreteWall);

    // Incoming Storm Wave
    const wave = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.85, 1.4),
      waterMat,
    );
    wave.position.set(0, 0.42, 2.0);
    g.add(wave);

    // Violent upward splash plume on vertical wall
    const sprayPlume = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 2.4, 12),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.78 }),
    );
    sprayPlume.position.set(1.35, 1.6, 0.05);
    g.add(sprayPlume);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'porous_seawall') return;
      lerpHeatColor(heat, _workColor);
      wallMat.color.copy(_workColor);
      wallMat.emissive.copy(_workColor);
      wallMat.emissiveIntensity = heat * 0.35;

      const surgeCycle = (elapsedSeconds * (0.9 + heat * 0.8)) % 1;
      const wz = 2.4 - surgeCycle * 2.1;
      wave.position.z = wz;
      wave.scale.y = 0.55 + heat * 1.15;
      wave.position.y = (0.85 * wave.scale.y) / 2;

      const hit = Math.max(0, 1 - Math.abs(wz - 0.35) * 1.6);
      sprayPlume.visible = hit > 0.05;
      sprayPlume.scale.set(0.7 + heat * 0.5, 0.25 + hit * (0.6 + heat * 1.15), 0.7 + heat * 0.5);
      sprayPlume.position.y = 0.9 + sprayPlume.scale.y * 1.0;

      // Scour tilt on vertical concrete wall
      concreteWall.rotation.x = buckle * 0.22;
    });
  }

  // =========================================================================
  // 25. OFFSET WHEELS vs ALIGNED AXLES ON ROUGH TERRAIN (High-Centering)
  // =========================================================================
  {
    const g = groups.offset_wheels;
    const terrain = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    terrain.position.set(0, -0.15, 0);
    g.add(terrain);

    // Transverse deep ruts across both tracks at z = -0.85 and z = +0.85
    for (const rz of [-0.85, 0.85]) {
      const rut = new THREE.Mesh(
        new THREE.BoxGeometry(6.4, 0.14, 0.65),
        new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.95 }),
      );
      rut.position.set(0, 0.02, rz);
      g.add(rut);
    }
    const rockRidge = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.42, 0.72),
      stoneMat,
    );
    rockRidge.position.set(0, 0.2, 0);
    g.add(rockRidge);

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6, roughness: 0.3 });

    // Left Staggered / Offset Rover (x = -1.35)
    const offsetRover = new THREE.Group();
    offsetRover.position.set(-1.35, 0.72, 0);
    const offsetChassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.28, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }),
    );
    offsetRover.add(offsetChassis);
    const offsetWheels: THREE.Mesh[] = [];
    // Diagonal staggered wheel z positions avoid simultaneous rut drop!
    const offsetPos: Array<[number, number]> = [
      [-0.65, 1.15],
      [0.65, 0.42],
      [-0.65, -0.42],
      [0.65, -1.15],
    ];
    offsetPos.forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, -0.32, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 12), rimMat);
      hub.rotation.z = Math.PI / 2;
      w.add(hub);
      offsetRover.add(w);
      offsetWheels.push(w);
    });
    g.add(offsetRover);

    // Right Aligned-Axle Cart (x = +1.35)
    const alignedCart = new THREE.Group();
    alignedCart.position.set(1.35, 0.72, 0);
    const alignedMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.4 });
    const alignedChassis = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 2.0), alignedMat);
    alignedCart.add(alignedChassis);
    const alignedWheels: THREE.Mesh[] = [];
    // Both front & rear axles aligned to z = ±0.85 -> match rut spacing!
    for (const [wx, wz] of [
      [-0.65, 0.85],
      [0.65, 0.85],
      [-0.65, -0.85],
      [0.65, -0.85],
    ]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, -0.32, wz);
      alignedCart.add(w);
      alignedWheels.push(w);
    }
    g.add(alignedCart);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'offset_wheels') return;
      lerpHeatColor(heat, _workColor);
      alignedMat.color.copy(_workColor);
      alignedMat.emissive.copy(_workColor);
      alignedMat.emissiveIntensity = heat * 0.55;

      // Offset rover glides across ruts cleanly
      offsetRover.position.z = Math.sin(elapsedSeconds * 1.4) * 0.85;
      offsetRover.position.y = 0.74 + Math.abs(Math.sin(elapsedSeconds * 2.8)) * 0.05;
      offsetWheels.forEach((w) => {
        w.rotation.x = elapsedSeconds * 4.5;
      });

      // Aligned cart drops into both ruts & belly-scrapes on the center ridge!
      const stuck = buckle > 0.12 || heat > 0.55;
      if (!stuck) {
        alignedCart.position.z = Math.sin(elapsedSeconds * 1.4) * 0.85;
        alignedCart.position.y = 0.72;
      } else {
        alignedCart.position.z = Math.sin(elapsedSeconds * 18) * 0.03;
        alignedCart.position.y = 0.52 - Math.min(0.16, buckle * 0.08);
        alignedCart.rotation.x = 0.14;
      }
      alignedWheels.forEach((w) => {
        w.rotation.x = elapsedSeconds * (stuck ? 9 : 4.5);
      });
    });
  }

  // =========================================================================
  // 26. TAPERED NOZZLES vs WIDE-OPEN PIPES (Jet Velocity)
  // =========================================================================
  {
    const g = groups.tapered_nozzle;
    const street = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    street.position.set(0, -0.15, 0);
    g.add(street);

    // Tall Burning Facade behind at z = -1.6
    const facade = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.4, 0.45), stoneMat);
    facade.position.set(0, 2.2, -1.7);
    g.add(facade);

    const winCoolMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 });
    const winHotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf43f5e, emissiveIntensity: 0.7 });
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.14), winCoolMat);
    winL.position.set(-1.35, 3.15, -1.42);
    const winR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.14), winHotMat);
    winR.position.set(1.35, 3.15, -1.42);
    g.add(winL, winR);

    // Left Converging Brass Nozzle (x = -1.35)
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });
    const leftNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.28, 0.75, 16), brassMat);
    leftNozzle.position.set(-1.35, 0.45, 1.35);
    leftNozzle.rotation.x = -0.78;
    g.add(leftNozzle);

    // Right Wide-Open Pipe (x = +1.35)
    const pipeMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.65, roughness: 0.3 });
    const rightPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.75, 16), pipeMat);
    rightPipe.position.set(1.35, 0.45, 1.35);
    rightPipe.rotation.x = -0.78;
    g.add(rightPipe);

    // Water jet beads
    const fastJetBeads: THREE.Mesh[] = [];
    const slowJetBeads: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const b1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      const b2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.75 }),
      );
      g.add(b1, b2);
      fastJetBeads.push(b1);
      slowJetBeads.push(b2);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat }) => {
      if (sceneType !== 'tapered_nozzle') return;
      lerpHeatColor(heat, _workColor);
      pipeMat.color.copy(_workColor);
      winHotMat.emissiveIntensity = 0.4 + heat * 0.9;
      winCoolMat.emissiveIntensity = Math.max(0.15, 0.65 - heat * 0.3);

      const reach = 0.55 + heat * 0.45;
      fastJetBeads.forEach((b, i) => {
        const t = (elapsedSeconds * (1.5 + heat * 1.2) + i * 0.1) % 1;
        const z = 1.2 - t * (2.6 * reach);
        const y = 0.62 + t * (2.75 * reach) + Math.sin(t * Math.PI) * 0.65;
        b.position.set(-1.35, y, z);
      });

      slowJetBeads.forEach((b, i) => {
        const t = (elapsedSeconds * (0.85 + heat * 0.4) + i * 0.1) % 1;
        const z = 1.2 - t * (1.25 + heat * 0.35);
        const y = Math.max(0.1, 0.62 + Math.sin(t * Math.PI) * (0.65 + heat * 0.35) - t * t * 0.55);
        b.position.set(1.35, y, z);
      });
    });
  }

  // =========================================================================
  // 27. LOOSE STACK RINGS vs WELDED SLEEVES (Clearance Fit Expansion)
  // =========================================================================
  {
    const g = groups.loose_collar;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 7), darkSlateMat);
    bench.position.set(0, -0.15, 0);
    g.add(bench);

    const shaftMatL = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.78, roughness: 0.25 });
    const shaftMatR = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.78, roughness: 0.25 });

    // Left: Controlled Clearance Ring (x = -1.35)
    const leftShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.8, 20), shaftMatL);
    leftShaft.rotation.x = Math.PI / 2;
    leftShaft.position.set(-1.35, 1.25, 0);
    const looseCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.12, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 }),
    );
    looseCollar.position.set(-1.35, 1.25, 0.85);
    g.add(leftShaft, looseCollar);

    // Right: Tight Welded Sleeve (x = +1.35) split into 2 halves to crack apart
    const rightShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.8, 20), shaftMatR);
    rightShaft.rotation.x = Math.PI / 2;
    rightShaft.position.set(1.35, 1.25, 0);
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.35 });
    const sleeveTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.6, 18, 1, false, -Math.PI / 2, Math.PI),
      sleeveMat,
    );
    sleeveTop.rotation.x = Math.PI / 2;
    sleeveTop.position.set(1.35, 1.25, 0.85);
    const sleeveBot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.6, 18, 1, false, Math.PI / 2, Math.PI),
      sleeveMat,
    );
    sleeveBot.rotation.x = Math.PI / 2;
    sleeveBot.position.set(1.35, 1.25, 0.85);
    g.add(rightShaft, sleeveTop, sleeveBot);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'loose_collar') return;
      lerpHeatColor(heat, _workColor);
      shaftMatR.color.copy(_workColor);
      shaftMatR.emissive.copy(_workColor);
      shaftMatR.emissiveIntensity = heat * 0.55;
      sleeveMat.emissive.copy(_workColor);
      sleeveMat.emissiveIntensity = heat * 0.5;

      // Left shaft expands slightly into its clearance gap and keeps spinning fast
      const expand = 1 + heat * 0.16;
      leftShaft.scale.set(expand, 1, expand);
      leftShaft.rotation.y = elapsedSeconds * 6;
      looseCollar.rotation.z = elapsedSeconds * 3;

      // Right shaft expands with zero clearance -> cracks sleeve & seizes!
      rightShaft.scale.set(expand, 1, expand);
      const crack = Math.max(0, (buckle - 0.15) * Math.min(1, progress * 1.7));
      sleeveTop.position.y = 1.25 + crack * 0.42;
      sleeveTop.rotation.z = crack * 0.25;
      sleeveBot.position.y = 1.25 - crack * 0.35;
      sleeveBot.rotation.z = -crack * 0.22;
      rightShaft.rotation.y = crack > 0.1 ? Math.sin(elapsedSeconds * 35) * 0.05 : elapsedSeconds * 6;
    });
  }

  // =========================================================================
  // 28. CURVED DAMS vs STRAIGHT GRAVITY WALLS (Gorge Hydrostatic Thrust)
  // =========================================================================
  {
    const g = groups.curved_dam;
    const valleyFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 8), darkSlateMat);
    valleyFloor.position.set(0, -0.17, 0);
    g.add(valleyFloor);

    // Canyon walls + central rock pier separating the two test gorges
    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.9 });
    const cliffL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.1, 4.2), cliffMat);
    cliffL.position.set(-2.95, 1.4, 0);
    const cliffMid = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.0, 4.2), cliffMat);
    cliffMid.position.set(0, 1.35, 0);
    const cliffR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.1, 4.2), cliffMat);
    cliffR.position.set(2.95, 1.4, 0);
    g.add(cliffL, cliffMid, cliffR);

    // Rising Reservoir Water behind dams (z < 0)
    const reservoir = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 2.8), waterMat);
    reservoir.position.set(0, 0.7, -1.65);
    g.add(reservoir);

    // Left: Thin Curved Arch Dam convex upstream (-z)
    const archMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55 });
    for (let i = -2; i <= 2; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.4, 0.26), archMat);
      const t = i / 2;
      seg.position.set(-1.35 + i * 0.42, 1.2, -0.25 - (1 - t * t) * 0.45);
      seg.rotation.y = -t * 0.48;
      g.add(seg);
    }

    // Right: Straight Gravity Wall (splits & yields forward at high reservoir head)
    const straightDamMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.65 });
    const damL = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.4, 0.52), straightDamMat);
    damL.position.set(0.85, 1.2, 0.15);
    const damR = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.4, 0.52), straightDamMat);
    damR.position.set(1.88, 1.2, 0.15);
    g.add(damL, damR);

    const breachSurge = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 2.2), waterMat);
    breachSurge.position.set(1.35, 0.45, 1.2);
    g.add(breachSurge);

    updaters.push(({ sceneType, heat, buckle, progress }) => {
      if (sceneType !== 'curved_dam') return;
      lerpHeatColor(heat, _workColor);
      straightDamMat.color.copy(_workColor);
      straightDamMat.emissive.copy(_workColor);
      straightDamMat.emissiveIntensity = heat * 0.4;

      reservoir.scale.y = 0.35 + heat * 0.82;
      reservoir.position.y = (2.2 * reservoir.scale.y) / 2;

      const burst = Math.max(0, (buckle - 0.18) * Math.min(1, progress * 1.7));
      damL.position.z = 0.15 + burst * 0.55;
      damL.rotation.y = -burst * 0.36;
      damR.position.z = 0.15 + burst * 0.62;
      damR.rotation.y = burst * 0.38;
      breachSurge.visible = burst > 0.08;
      breachSurge.scale.set(0.6 + burst * 0.6, 0.4 + burst * 0.7, 0.4 + burst * 0.8);
    });
  }

  // =========================================================================
  // 29. PERFORATED SCREENS vs SOLID SHIELDS IN WIND (Leeward Eddies)
  // =========================================================================
  {
    const g = groups.perforated_windbreak;
    const yard = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    yard.position.set(0, -0.15, 0);
    g.add(yard);

    // Left: Slatted / Perforated Windbreak Screen (x = -1.35, z = -0.6)
    const slatMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 });
    for (let k = 0; k < 5; k++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.2, 0.1), slatMat);
      slat.position.set(-1.35, 0.35 + k * 0.36, -0.6);
      g.add(slat);
    }

    // Right: Solid Board Windbreak (x = +1.35, z = -0.6)
    const solidFenceMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.65 });
    const solidFence = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.95, 0.14), solidFenceMat);
    solidFence.position.set(1.35, 0.98, -0.6);
    g.add(solidFence);

    // Protected Solar Panels / Saplings behind fences (z = +1.15)
    const panelLeft = new THREE.Group();
    panelLeft.position.set(-1.35, 0.05, 1.15);
    const solarL = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.85, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.6, roughness: 0.25 }),
    );
    solarL.position.y = 0.55;
    solarL.rotation.x = -0.35;
    panelLeft.add(solarL);

    const panelRight = new THREE.Group();
    panelRight.position.set(1.35, 0.05, 1.15);
    const solarRMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.6, roughness: 0.25 });
    const solarR = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.85, 0.1), solarRMat);
    solarR.position.y = 0.55;
    solarR.rotation.x = -0.35;
    panelRight.add(solarR);
    g.add(panelLeft, panelRight);

    // Swirling leeward vortex behind solid fence + smooth air ribbons through screen
    const eddyRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.08, 10, 20),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.78 }),
    );
    eddyRing.position.set(1.35, 1.15, 0.45);
    eddyRing.rotation.y = Math.PI / 2;
    g.add(eddyRing);

    const smoothStreams: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const st = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.06, 0.8),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.6 }),
      );
      g.add(st);
      smoothStreams.push(st);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'perforated_windbreak') return;
      lerpHeatColor(heat, _workColor);
      solidFenceMat.color.copy(_workColor);
      solarRMat.emissive.copy(_workColor);
      solarRMat.emissiveIntensity = heat * 0.4;

      smoothStreams.forEach((st, i) => {
        st.position.set(-1.35 + (i - 1.5) * 0.4, 0.5 + (i % 2) * 0.5, (((elapsedSeconds * 2.5 + i * 0.8) % 3.4) - 1.6));
      });

      panelLeft.rotation.x = Math.sin(elapsedSeconds * 3) * 0.03;

      // Violent down-draft eddy slams right panel flat!
      eddyRing.visible = heat > 0.35;
      eddyRing.rotation.x = elapsedSeconds * (5 + heat * 6);
      eddyRing.scale.setScalar(0.65 + heat * 0.55);
      panelRight.rotation.x = Math.min(1.05, heat * 0.4 + buckle * 0.45) + Math.sin(elapsedSeconds * 16) * buckle * 0.06;
    });
  }

  // =========================================================================
  // 30. COUNTER-ROTATING GEARS vs SINGLE FLYWHEEL (Gyroscopic Torque)
  // =========================================================================
  {
    const g = groups.counter_flywheel;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    deck.position.set(0, -0.35, 0);
    g.add(deck);

    // Left: Counter-Rotating Twin Flywheels (x = -1.35)
    const twinRig = new THREE.Group();
    twinRig.position.set(-1.35, 1.35, 0);
    const twinFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.16, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5, roughness: 0.35 }),
    );
    const rotorTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.16, 20),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, metalness: 0.85, roughness: 0.2 }),
    );
    rotorTop.position.y = 0.28;
    const spokeTop = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.18, 0.12), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    rotorTop.add(spokeTop);

    const rotorBot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.16, 20),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 }),
    );
    rotorBot.position.y = -0.28;
    const spokeBot = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.18, 0.12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    rotorBot.add(spokeBot);

    twinRig.add(twinFrame, rotorTop, rotorBot);
    g.add(twinRig);

    // Right: Single Unbalanced Heavy Flywheel (x = +1.35)
    const singleRig = new THREE.Group();
    singleRig.position.set(1.35, 1.35, 0);
    const singleMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.6, roughness: 0.3 });
    const singleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.8), singleMat);
    const singleRotor = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.32, 20), singleMat);
    singleRotor.position.y = 0.25;
    const singleSpoke = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.34, 0.14), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    singleRotor.add(singleSpoke);
    singleRig.add(singleFrame, singleRotor);
    g.add(singleRig);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'counter_flywheel') return;
      lerpHeatColor(heat, _workColor);
      singleMat.color.copy(_workColor);
      singleMat.emissive.copy(_workColor);
      singleMat.emissiveIntensity = heat * 0.45;

      const spinSpeed = 4 + heat * 14;
      rotorTop.rotation.y = elapsedSeconds * spinSpeed;
      rotorBot.rotation.y = -elapsedSeconds * spinSpeed; // opposing spin cancels torque!
      singleRotor.rotation.y = elapsedSeconds * spinSpeed;

      // Both rigs steer smoothly in yaw (Y)
      const yawTurn = Math.sin(elapsedSeconds * 1.6) * 0.45;
      twinRig.rotation.y = yawTurn;
      twinRig.rotation.z = 0;
      twinRig.rotation.x = 0;

      // Single flywheel resists steering with violent gyroscopic pitch/roll!
      const yawRate = Math.cos(elapsedSeconds * 1.6);
      singleRig.rotation.y = yawTurn * (1 - buckle * 0.25);
      const gyroKick = yawRate * (0.12 + heat * 0.38 + buckle * 0.28);
      singleRig.rotation.z = gyroKick;
      singleRig.rotation.x = Math.sin(elapsedSeconds * 3.2) * (heat * 0.25 + buckle * 0.22);
    });
  }

  // =========================================================================
  // 31. S-SHAPED MEANDERS vs STRAIGHT CANALS (Flood Scour & Levee Breach)
  // =========================================================================
  {
    const g = groups.meander_canal;
    const valley = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x1f3a2e, roughness: 0.9 }),
    );
    valley.position.set(0, -0.15, 0);
    g.add(valley);

    // Left: Gentle S-shaped meandering channel (x around -1.35)
    for (let i = 0; i < 12; i++) {
      const z = -2.2 + i * 0.4;
      const sx = -1.35 + Math.sin(i * 0.65) * 0.48;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.54), waterMat);
      seg.position.set(sx, 0.05, z);
      seg.rotation.y = Math.cos(i * 0.65) * 0.45;
      g.add(seg);
    }
    const meanderBeads: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
      );
      g.add(b);
      meanderBeads.push(b);
    }

    // Right: Straight canal + earthen levees that breach under flood speed
    const straightWater = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 5.2), waterMat);
    straightWater.position.set(1.35, 0.06, 0);
    g.add(straightWater);

    const leveeMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.85 });
    const leveeL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.45, 5.2), leveeMat);
    leveeL.position.set(0.85, 0.22, 0);
    const leveeR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.45, 5.2), leveeMat);
    leveeR.position.set(1.85, 0.22, 0);
    const floodSpill = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.1, 3.6),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }),
    );
    floodSpill.position.set(1.35, 0.04, 0.4);
    g.add(leveeL, leveeR, floodSpill);

    const raceBeads: THREE.Mesh[] = [];
    const raceMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), raceMat);
      g.add(b);
      raceBeads.push(b);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'meander_canal') return;
      lerpHeatColor(heat, _workColor);
      leveeMat.color.copy(_workColor);
      raceMat.color.copy(_workColor);

      meanderBeads.forEach((b, i) => {
        const t = (elapsedSeconds * (0.35 + heat * 0.25) + i * 0.125) % 1;
        const z = -2.2 + t * 4.4;
        const sx = -1.35 + Math.sin(t * 11 * 0.65) * 0.48;
        b.position.set(sx, 0.15, z);
      });

      raceBeads.forEach((b, i) => {
        const t = (elapsedSeconds * (0.75 + heat * 1.1) + i * 0.125) % 1;
        b.position.set(1.35 + (i % 2 === 0 ? -0.14 : 0.14), 0.16, -2.3 + t * 4.6);
      });

      const breach = Math.max(0, (buckle - 0.15) * Math.min(1, progress * 1.7));
      leveeL.position.x = 0.85 - breach * 0.42;
      leveeL.rotation.z = breach * 0.55;
      leveeR.position.x = 1.85 + breach * 0.42;
      leveeR.rotation.z = -breach * 0.55;
      floodSpill.visible = breach > 0.08;
      floodSpill.scale.set(0.6 + breach * 0.5, 1, 0.6 + breach * 0.4);
    });
  }

  // =========================================================================
  // 32. JAGGED CHEVRON SAW-EDGES vs SMOOTH JET EXHAUSTS (Acoustic Mixing)
  // =========================================================================
  {
    const g = groups.chevron_nozzle;
    const tarmac = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    tarmac.position.set(0, -0.35, 0);
    g.add(tarmac);

    // Left: Chevron Saw-Tooth Jet Nacelle (x = -1.35)
    const chevGroup = new THREE.Group();
    chevGroup.position.set(-1.35, 1.3, -0.7);
    const chevBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.72, 2.2, 20),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.72, roughness: 0.28 }),
    );
    chevBody.rotation.x = Math.PI / 2;
    chevGroup.add(chevBody);
    for (let k = 0; k < 8; k++) {
      const angle = (k / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.42, 4),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 }),
      );
      tooth.position.set(Math.cos(angle) * 0.58, Math.sin(angle) * 0.58, 1.2);
      tooth.rotation.x = Math.PI / 2;
      chevGroup.add(tooth);
    }
    g.add(chevGroup);

    // Right: Smooth Circular Jet Nacelle (x = +1.35)
    const smoothGroup = new THREE.Group();
    smoothGroup.position.set(1.35, 1.3, -0.7);
    const smoothMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.72, roughness: 0.28 });
    const smoothBody = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.72, 2.2, 20), smoothMat);
    smoothBody.rotation.x = Math.PI / 2;
    smoothGroup.add(smoothBody);
    g.add(smoothGroup);

    // Color-coded mixing beads (left mixes smoothly from amber -> cool cyan; right stays violent red)
    const chevParticles: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat);
      g.add(mesh);
      chevParticles.push({ mesh, mat });
    }

    const shockRings: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.075, 10, 20),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.8 }),
      );
      g.add(ring);
      shockRings.push(ring);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'chevron_nozzle') return;
      lerpHeatColor(heat, _workColor);
      smoothMat.color.copy(_workColor);
      smoothMat.emissive.copy(_workColor);
      smoothMat.emissiveIntensity = heat * 0.4;

      const jetSpeed = 1.4 + heat * 1.8;
      chevParticles.forEach((p, i) => {
        const t = (elapsedSeconds * jetSpeed + i / 12) % 1;
        const spread = 0.25 + t * 0.35;
        const angle = i * 1.1 + elapsedSeconds * 2;
        p.mesh.position.set(
          -1.35 + Math.cos(angle) * spread,
          1.3 + Math.sin(angle) * spread,
          0.5 + t * 2.5,
        );
        // Smooth thermal mixing: warm core fades to cool cyan
        p.mat.color.setHex(t < 0.32 ? 0xfbbf24 : 0x38bdf8);
      });

      shockRings.forEach((ring, i) => {
        const t = (elapsedSeconds * jetSpeed + i * 0.25) % 1;
        ring.position.set(1.35, 1.3, 0.55 + t * 2.4);
        const sc = 0.75 + t * (0.45 + heat * 0.85 + buckle * 0.25);
        ring.scale.setScalar(sc);
        ring.visible = heat > 0.2;
      });
    });
  }

  // =========================================================================
  // 33. HANGING CHAINS vs SOLID ANCHOR RODS (Catenary Shock Absorber)
  // =========================================================================
  {
    const g = groups.catenary_chain;
    const seabed = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }),
    );
    seabed.position.set(0, -1.35, 0);
    g.add(seabed);

    const surface = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.14, 7),
      new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.45 }),
    );
    surface.position.set(0, 1.35, 0);
    g.add(surface);

    // Left Ship + Heavy Catenary Chain (x = -1.35)
    const shipL = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.55, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }),
    );
    shipL.position.set(-1.35, 1.55, 0.4);
    const anchorL = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.35, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.4 }),
    );
    anchorL.position.set(-1.35, -1.05, -0.7);
    g.add(shipL, anchorL);

    const chainLinks: THREE.Mesh[] = [];
    const linkMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });
    for (let i = 0; i < 10; i++) {
      const link = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), linkMat);
      g.add(link);
      chainLinks.push(link);
    }

    // Right Ship + Taut Straight Rod (x = +1.35)
    const shipRMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.4 });
    const shipR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 1.8), shipRMat);
    shipR.position.set(1.35, 1.55, 0.4);
    const anchorR = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.35, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 }),
    );
    anchorR.position.set(1.35, -1.05, -0.7);
    const rodMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
    const rodTop = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 10), rodMat);
    const rodBot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 10), rodMat);
    g.add(shipR, anchorR, rodTop, rodBot);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'catenary_chain') return;
      lerpHeatColor(heat, _workColor);
      shipRMat.color.copy(_workColor);
      rodMat.emissive.copy(_workColor);
      rodMat.emissiveIntensity = heat * 0.6;

      const heave = Math.sin(elapsedSeconds * 3.0) * (0.1 + heat * 0.48);
      shipL.position.y = 1.55 + heave;
      shipL.rotation.x = heave * 0.2;

      // Graceful catenary sag between shipL and anchorL
      chainLinks.forEach((link, i) => {
        const t = i / (chainLinks.length - 1);
        const sag = Math.sin(t * Math.PI) * (0.75 - Math.max(0, heave) * 0.55);
        const ly = THREE.MathUtils.lerp(shipL.position.y - 0.25, -1.0, t) - sag;
        const lz = THREE.MathUtils.lerp(0.25, -0.7, t);
        link.position.set(-1.35, Math.max(-1.08, ly), lz);
      });

      const snap = Math.max(0, (buckle - 0.16) * Math.min(1, progress * 1.7));
      shipR.position.y = 1.55 + heave + snap * 0.35;
      shipR.position.z = 0.4 + snap * 0.65;
      shipR.rotation.x = heave * 0.25 - snap * 0.28;

      rodTop.position.set(1.35, 0.72 + heave * 0.5 + snap * 0.5, 0.05 + snap * 0.45);
      rodTop.rotation.x = 0.42 + snap * 0.45;
      rodBot.position.set(1.35, -0.42 - snap * 0.2, -0.35 - snap * 0.15);
      rodBot.rotation.x = 0.42 - snap * 0.55;
      anchorR.position.y = -1.05 + snap * 0.25;
      anchorR.rotation.z = snap * 0.5;
    });
  }

  // =========================================================================
  // 34. TWISTED CABLES vs STRAIGHT STEEL STRANDS (Sheave Bending Share)
  // =========================================================================
  {
    const g = groups.twisted_cable;
    const rigBase = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 7), darkSlateMat);
    rigBase.position.set(0, -0.15, 0);
    g.add(rigBase);

    const sheaveMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 });
    const pulleyL = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.14, 12, 24), sheaveMat);
    pulleyL.position.set(-1.35, 2.25, 0);
    const pulleyR = pulleyL.clone();
    pulleyR.position.set(1.35, 2.25, 0);
    g.add(pulleyL, pulleyR);

    // Left: Helically Twisted Strands + Balanced Load Block (x = -1.35)
    const twistStrands: THREE.Mesh[] = [];
    for (let s = 0; s < 3; s++) {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 2.1, 10),
        new THREE.MeshStandardMaterial({ color: s === 0 ? 0xfbbf24 : 0x38bdf8, metalness: 0.8, roughness: 0.25 }),
      );
      g.add(m);
      twistStrands.push(m);
    }
    const weightL = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.72, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 }),
    );
    weightL.position.set(-1.35, 0.65, 0);
    g.add(weightL);

    // Right: Straight Parallel Flat Wires + Failing Outer Wire (x = +1.35)
    const straightMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.75, roughness: 0.28 });
    const innerWireA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), straightMat);
    innerWireA.position.set(1.2, 1.35, 0);
    const innerWireB = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), straightMat);
    innerWireB.position.set(1.35, 1.35, 0);
    const outerWireTop = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.05, 8), straightMat);
    outerWireTop.position.set(1.52, 1.85, 0);
    const outerWireBot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.05, 8), straightMat);
    outerWireBot.position.set(1.52, 0.85, 0);
    const weightR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.85), straightMat);
    weightR.position.set(1.35, 0.65, 0);
    g.add(innerWireA, innerWireB, outerWireTop, outerWireBot, weightR);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'twisted_cable') return;
      lerpHeatColor(heat, _workColor);
      straightMat.color.copy(_workColor);
      straightMat.emissive.copy(_workColor);
      straightMat.emissiveIntensity = heat * 0.5;

      const lift = Math.sin(elapsedSeconds * 1.8) * 0.16;
      pulleyL.rotation.z = elapsedSeconds * 2;
      pulleyR.rotation.z = elapsedSeconds * 2;

      weightL.position.y = 0.68 + lift;
      twistStrands.forEach((m, s) => {
        const a = elapsedSeconds * 3.5 + (s * Math.PI * 2) / 3;
        m.position.set(-1.35 + Math.cos(a) * 0.12, 1.48 + lift * 0.5, Math.sin(a) * 0.12);
        m.rotation.z = Math.sin(a) * 0.16;
      });

      const snap = Math.max(0, (buckle - 0.18) * Math.min(1, progress * 1.7));
      weightR.position.y = 0.68 + lift - snap * 0.42;
      weightR.rotation.z = -snap * 0.3;
      outerWireTop.position.set(1.54 + snap * 0.35, 1.9 + snap * 0.25, 0);
      outerWireTop.rotation.z = -snap * 0.7;
      outerWireBot.position.set(1.54 + snap * 0.25, 0.72 - snap * 0.3, 0);
      outerWireBot.rotation.z = snap * 0.55;
    });
  }

  // =========================================================================
  // 35. SLOTTED SPOILERS vs SOLID WINGS ON RACE CARS (Boundary Layer Energy)
  // =========================================================================
  {
    const g = groups.slotted_spoiler;
    const track = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    track.position.set(0, -0.15, 0);
    g.add(track);

    // Left: Multi-element Slotted Race Wing (x = -1.35)
    const slottedGroup = new THREE.Group();
    slottedGroup.position.set(-1.35, 1.35, 0);
    const slotMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.55, roughness: 0.3 });
    const mainBlade = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.75), slotMat);
    mainBlade.rotation.x = 0.22;
    const flapBlade = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.55), new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 }));
    flapBlade.position.set(0, 0.32, 0.42);
    flapBlade.rotation.x = 0.52;
    slottedGroup.add(mainBlade, flapBlade);
    g.add(slottedGroup);

    // Right: Thick Single Solid Wing (x = +1.35)
    const solidWingMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.55, roughness: 0.3 });
    const solidSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.25), solidWingMat);
    solidSpoiler.position.set(1.35, 1.42, 0.1);
    solidSpoiler.rotation.x = 0.46;
    g.add(solidSpoiler);

    // Flow beads: attached cyan under slotted wing vs stalled red wake behind solid wing
    const attachedFlow: THREE.Mesh[] = [];
    const stallFlow: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const a = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      g.add(a, s);
      attachedFlow.push(a);
      stallFlow.push(s);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle }) => {
      if (sceneType !== 'slotted_spoiler') return;
      lerpHeatColor(heat, _workColor);
      solidWingMat.color.copy(_workColor);
      solidWingMat.emissive.copy(_workColor);
      solidWingMat.emissiveIntensity = heat * 0.45;

      const speed = 1.6 + heat * 1.4;
      attachedFlow.forEach((b, i) => {
        const t = (elapsedSeconds * speed + i * 0.125) % 1;
        const z = -1.3 + t * 2.8;
        const y = 1.25 + (t < 0.5 ? 0.22 : 0.28 - (t - 0.5) * 0.35);
        b.position.set(-1.35 + ((i % 3) - 1) * 0.4, y, z);
      });

      const stalled = heat > 0.55 || buckle > 0.15;
      solidSpoiler.position.y = 1.42 + (stalled ? Math.sin(elapsedSeconds * 16) * 0.06 + 0.25 : 0);
      stallFlow.forEach((b, i) => {
        const t = (elapsedSeconds * speed + i * 0.125) % 1;
        const z = -1.3 + t * 2.8;
        const swirl = stalled && t > 0.45 ? Math.sin(elapsedSeconds * 12 + i) * (0.45 + buckle * 0.2) : 0;
        b.position.set(1.35 + ((i % 3) - 1) * 0.4, 1.35 + swirl + (stalled && t > 0.45 ? 0.45 : 0), z);
      });
    });
  }

  // =========================================================================
  // 36. LOOSE BALLAST STONES vs CONCRETE TRACK BEDS (Impact Cushioning)
  // =========================================================================
  {
    const g = groups.ballast_track;
    const subBase = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    subBase.position.set(0, -0.15, 0);
    g.add(subBase);

    // Left: Crushed Angular Ballast Stones + Rail (x = -1.35)
    const ballastGroup = new THREE.Group();
    ballastGroup.position.set(-1.35, 0.22, 0);
    for (let i = 0; i < 14; i++) {
      const stone = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x64748b : 0x38bdf8, roughness: 0.9 }),
      );
      stone.position.set(((i % 3) - 1) * 0.45, 0.05, -2.0 + Math.floor(i / 3) * 0.9);
      ballastGroup.add(stone);
    }
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 4.8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7 }));
    leftRail.position.y = 0.32;
    ballastGroup.add(leftRail);
    g.add(ballastGroup);

    // Right: Rigid Concrete Track Slab (splits in half when pounded)
    const slabMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.7 });
    const slabL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 4.8), slabMat);
    slabL.position.set(0.9, 0.21, 0);
    const slabR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 4.8), slabMat);
    slabR.position.set(1.8, 0.21, 0);
    g.add(slabL, slabR);

    // Heavy rolling freight wheelsets
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });
    const axleL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 16), wheelMat);
    axleL.rotation.z = Math.PI / 2;
    axleL.position.set(-1.35, 1.0, 0);
    const axleR = axleL.clone();
    axleR.position.set(1.35, 1.0, 0);
    g.add(axleL, axleR);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'ballast_track') return;
      lerpHeatColor(heat, _workColor);
      slabMat.color.copy(_workColor);
      slabMat.emissive.copy(_workColor);
      slabMat.emissiveIntensity = heat * 0.5;

      const zTravel = Math.sin(elapsedSeconds * 2.2) * 1.45;
      axleL.position.z = zTravel;
      axleL.rotation.x = zTravel * 2;
      axleR.position.z = zTravel;
      axleR.rotation.x = zTravel * 2;

      const crack = Math.max(0, (buckle - 0.16) * Math.min(1, progress * 1.7));
      slabL.position.x = 0.9 - crack * 0.24;
      slabL.rotation.z = crack * 0.22;
      slabR.position.x = 1.8 + crack * 0.24;
      slabR.rotation.z = -crack * 0.22;
      axleR.position.y = 1.0 - crack * 0.18 + Math.sin(elapsedSeconds * 28) * crack * 0.08;
    });
  }

  // =========================================================================
  // 37. STAGGERED BOLTS vs SINGLE-ROW RIVETS (Tear Line Concentration)
  // =========================================================================
  {
    const g = groups.staggered_bolts;
    const table = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 7), darkSlateMat);
    table.position.set(0, -0.15, 0);
    g.add(table);

    const boltMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 });

    // Left: Steel plate with zigzag staggered bolts (x = -1.35)
    const stagPlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.55, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.65, roughness: 0.3 }),
    );
    stagPlate.position.set(-1.35, 1.45, 0);
    g.add(stagPlate);
    for (let i = 0; i < 6; i++) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.32, 12), boltMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(-1.95 + i * 0.24, 1.45 + (i % 2 === 0 ? 0.38 : -0.38), 0);
      g.add(bolt);
    }

    // Right: Steel plate punched with a neat horizontal line of rivets (rips apart!)
    const rivetMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.65, roughness: 0.3 });
    const plateTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.25, 0.22), rivetMat);
    plateTop.position.set(1.35, 2.1, 0);
    const plateBot = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.25, 0.22), rivetMat);
    plateBot.position.set(1.35, 0.8, 0);
    g.add(plateTop, plateBot);
    for (let i = 0; i < 5; i++) {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 12), boltMat);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(0.75 + i * 0.3, 1.45, 0);
      g.add(hole);
    }

    updaters.push(({ sceneType, heat, buckle, progress }) => {
      if (sceneType !== 'staggered_bolts') return;
      lerpHeatColor(heat, _workColor);
      rivetMat.color.copy(_workColor);
      rivetMat.emissive.copy(_workColor);
      rivetMat.emissiveIntensity = heat * 0.5;

      const tear = Math.max(0, (buckle - 0.16) * Math.min(1, progress * 1.7));
      plateTop.position.y = 2.1 + tear * 0.45;
      plateTop.rotation.z = -tear * 0.15;
      plateBot.position.y = 0.8 - tear * 0.22;
      plateBot.rotation.z = tear * 0.12;
    });
  }

  // =========================================================================
  // 38. NARROW THROAT PIPES (Venturi Effect Suction vs Wide Pipe)
  // =========================================================================
  {
    const g = groups.venturi_throat;
    const stand = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 7), darkSlateMat);
    stand.position.set(0, -0.15, 0);
    g.add(stand);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.34,
      roughness: 0.15,
    });

    // Left: Venturi Pinched Waist Pipe (x = -1.35, horizontal along z? Actually vertical/diagonal or facing +x/+z!
    // Orient along Z slightly angled or vertical along Y? Horizontal along Z in 3/4 view is super clear if spaced cleanly!)
    // Actually vertical along Y? No, horizontal at y = 1.65 along Z, with side suction riser below!
    const venturiIn = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.2, 1.3, 16), glassMat);
    venturiIn.rotation.x = Math.PI / 2;
    venturiIn.position.set(-1.35, 1.85, -0.65);
    const venturiOut = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.45, 1.3, 16), glassMat);
    venturiOut.rotation.x = Math.PI / 2;
    venturiOut.position.set(-1.35, 1.85, 0.65);
    const suctionTubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.4, 12), glassMat);
    suctionTubeL.position.set(-1.35, 1.05, 0);
    const tankL = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.5, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 }),
    );
    tankL.position.set(-1.35, 0.25, 0);
    g.add(venturiIn, venturiOut, suctionTubeL, tankL);

    // Right: Wide Uniform Pipe (x = +1.35)
    const widePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 2.6, 16), glassMat);
    widePipe.rotation.x = Math.PI / 2;
    widePipe.position.set(1.35, 1.85, 0);
    const suctionTubeR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.4, 12), glassMat);
    suctionTubeR.position.set(1.35, 1.05, 0);
    const tankR = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.5, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 }),
    );
    tankR.position.set(1.35, 0.25, 0);
    g.add(widePipe, suctionTubeR, tankR);

    // Color-coded flow particles (red high static pressure -> cyan fast Venturi waist)
    const vParticles: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), mat);
      g.add(mesh);
      vParticles.push({ mesh, mat });
    }
    const drawDrops: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const d = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x34d399 }),
      );
      g.add(d);
      drawDrops.push(d);
    }

    const wideParticles: THREE.Mesh[] = [];
    const widePMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), widePMat);
      g.add(m);
      wideParticles.push(m);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat }) => {
      if (sceneType !== 'venturi_throat') return;
      lerpHeatColor(heat, _workColor);
      widePMat.color.copy(_workColor);

      const flow = 0.8 + heat * 1.4;
      vParticles.forEach((p, i) => {
        const t = (elapsedSeconds * flow + i * 0.1) % 1;
        const z = -1.25 + t * 2.5;
        const inWaist = Math.abs(z) < 0.42;
        p.mesh.position.set(-1.35, 1.85, z);
        p.mat.color.setHex(inWaist ? 0x38bdf8 : 0xf97316);
      });

      drawDrops.forEach((d, i) => {
        const t = (elapsedSeconds * (0.6 + heat * 1.2) + i * 0.25) % 1;
        d.position.set(-1.35, 0.4 + t * 1.45, 0);
        d.visible = heat > 0.25;
      });

      wideParticles.forEach((m, i) => {
        const t = (elapsedSeconds * (flow * 0.45) + i * 0.125) % 1;
        m.position.set(1.35 + ((i % 2) - 0.5) * 0.2, 1.85, -1.25 + t * 2.5);
      });
    });
  }

  // =========================================================================
  // 39. ANGLED ARMOR PLATES vs THICK VERTICAL WALLS (Deflection vs Punch)
  // =========================================================================
  {
    const g = groups.sloped_armor;
    const rangeFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    rangeFloor.position.set(0, -0.15, 0);
    g.add(rangeFloor);

    // Left: Thinner 60-degree Sloped Plate (x = -1.35)
    const slopedPlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 2.2, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.78, roughness: 0.25 }),
    );
    slopedPlate.position.set(-1.35, 1.05, 0);
    slopedPlate.rotation.x = -Math.PI / 3;
    g.add(slopedPlate);

    // Right: Thick Vertical Plate (splits/breaches on impact!)
    const vertMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.72, roughness: 0.3 });
    const vertTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.05, 0.48), vertMat);
    vertTop.position.set(1.35, 1.68, 0);
    const vertBot = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.05, 0.48), vertMat);
    vertBot.position.set(1.35, 0.55, 0);
    g.add(vertTop, vertBot);

    const shellL = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.48, 10),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
    );
    shellL.rotation.x = -Math.PI / 2;
    const shellR = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.48, 10),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    );
    shellR.rotation.x = -Math.PI / 2;
    g.add(shellL, shellR);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'sloped_armor') return;
      lerpHeatColor(heat, _workColor);
      vertMat.color.copy(_workColor);
      vertMat.emissive.copy(_workColor);
      vertMat.emissiveIntensity = heat * 0.45;

      const cycle = (elapsedSeconds * (0.9 + heat * 0.6)) % 1;
      if (cycle < 0.5) {
        const t = cycle * 2;
        shellL.position.set(-1.35, 1.15, 2.3 - t * 2.1);
        shellL.rotation.x = -Math.PI / 2;
        shellR.position.set(1.35, 1.12, 2.3 - t * 2.1);
      } else {
        const t = (cycle - 0.5) * 2;
        // Left shell ricochets sharply skyward!
        shellL.position.set(-1.35, 1.15 + t * 2.3, 0.2 + t * 0.5);
        shellL.rotation.x = -0.35;
        // Right shell punches straight through!
        shellR.position.set(1.35, 1.12, 0.2 - t * 2.4);
      }

      const breach = Math.max(0, (buckle - 0.16) * Math.min(1, progress * 1.7));
      vertTop.position.y = 1.68 + breach * 0.28;
      vertTop.rotation.x = -breach * 0.25;
      vertBot.position.y = 0.55 - breach * 0.14;
      vertBot.rotation.x = breach * 0.2;
    });
  }

  // =========================================================================
  // 40. STEP-DOWN TERRACES vs SMOOTH STEEP HILLS (Monsoon Soil Loss)
  // =========================================================================
  {
    const g = groups.step_terraces;
    const base = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    base.position.set(0, -0.15, 0);
    g.add(base);

    // Left: Flat Stair-Stepped Crop Terraces (x = -1.35)
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.75 });
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.45, 0.9), greenMat);
      step.position.set(-1.35, 0.25 + s * 0.44, 1.55 - s * 0.75);
      const pool = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.06, 0.42),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      pool.position.set(-1.35, 0.5 + s * 0.44, 1.55 - s * 0.75);
      g.add(step, pool);
    }

    // Right: Steep Bare Slope + Eroding Soil Slab (x = +1.35)
    const bareSlopeMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.85 });
    const bareRock = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.4, 3.9), bareSlopeMat);
    bareRock.position.set(1.35, 1.1, 0.1);
    bareRock.rotation.x = 0.58;
    const soilSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.24, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }),
    );
    soilSlab.position.set(1.35, 1.32, 0.2);
    soilSlab.rotation.x = 0.58;
    g.add(bareRock, soilSlab);

    const rainDrops: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const r = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
      );
      g.add(r);
      rainDrops.push(r);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'step_terraces') return;
      lerpHeatColor(heat, _workColor);
      bareSlopeMat.color.copy(_workColor);

      const slide = Math.max(0, (buckle - 0.15) * Math.min(1, progress * 1.7));
      soilSlab.position.y = 1.32 - slide * 0.95;
      soilSlab.position.z = 0.2 + slide * 1.4;

      rainDrops.forEach((r, i) => {
        const t = (elapsedSeconds * (1.8 + heat * 1.5) + i * 0.1) % 1;
        r.position.set(-2.1 + (i % 5) * 1.05, 3.8 - t * 3.4, -0.5 + (i % 2) * 1.2);
      });
    });
  }

  // =========================================================================
  // 41. CRUMPLE ZONES vs RIGID STEEL CAR FRAMES (Impact Time Extension)
  // =========================================================================
  {
    const g = groups.crumple_zone;
    const road = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    road.position.set(0, -0.15, 0);
    g.add(road);

    // Side-profile crash barriers on the right (x = +1.75) for unmistakable accordion folding!
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const wallTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 1.4), wallMat);
    wallTop.position.set(1.75, 2.25, 0);
    const wallBot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 1.4), wallMat);
    wallBot.position.set(1.75, 0.65, 0);
    g.add(wallTop, wallBot);

    // Top Lane: Accordion Crumple-Zone Car (y = 2.15, driving +X into wall)
    const cabinL = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.66, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.4 }),
    );
    cabinL.position.set(-0.65, 2.15, 0);
    const cabRoofL = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.36, 0.84),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25 }),
    );
    cabRoofL.position.set(-0.75, 2.65, 0);
    g.add(cabinL, cabRoofL);

    const pleats: THREE.Mesh[] = [];
    const pleatMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, metalness: 0.6, roughness: 0.3 });
    for (let p = 0; p < 4; p++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.42 + (p % 2) * 0.16, 0.82),
        pleatMat,
      );
      box.position.set(0.15 + p * 0.26, 2.08, 0);
      g.add(box);
      pleats.push(box);
    }

    // Bottom Lane: Rigid Solid-Iron Car (y = 0.55, driving +X into wall)
    const rigidMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.72, roughness: 0.28 });
    const rigidGroup = new THREE.Group();
    rigidGroup.position.set(-0.05, 0.55, 0);
    const rigidChassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 0.95), rigidMat);
    const rigidTop = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.36, 0.84), rigidMat);
    rigidTop.position.set(-0.45, 0.48, 0);
    rigidGroup.add(rigidChassis, rigidTop);
    g.add(rigidGroup);

    const gSpikeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.08, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    );
    gSpikeRing.position.set(0.35, 0.85, 0.55);
    g.add(gSpikeRing);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'crumple_zone') return;
      lerpHeatColor(heat, _workColor);
      rigidMat.color.copy(_workColor);
      rigidMat.emissive.copy(_workColor);
      rigidMat.emissiveIntensity = heat * 0.45;

      const impact = Math.min(1, heat * 0.3 + Math.max(0, buckle - 0.12) * Math.min(1, progress * 1.8));
      const crunch = Math.min(0.85, impact * 0.68);

      // Top accordion folds flat against x = +1.54 while cyan cabin stays level
      pleats.forEach((box, idx) => {
        const xStart = 0.15 + idx * 0.26;
        const xEnd = 1.05 + idx * 0.12;
        box.position.x = xStart + (xEnd - xStart) * crunch;
        box.scale.x = 1 - crunch * 0.55;
      });
      cabinL.position.x = -0.65 + crunch * 0.85;
      cabRoofL.position.x = -0.75 + crunch * 0.85;

      // Bottom rigid car slams wall (x = 1.54 - 1.1 = 0.44), then rebounds & jolts skyward
      const bounce = Math.max(0, buckle - 0.15) * Math.min(1, progress * 1.7);
      rigidGroup.position.x = -0.05 + Math.min(0.45, impact * 0.48) - bounce * 0.35;
      rigidGroup.position.y = 0.55 + bounce * 0.28;
      rigidGroup.rotation.z = bounce * 0.24 + Math.sin(elapsedSeconds * 28) * bounce * 0.05;

      gSpikeRing.visible = bounce > 0.08;
      const ringPulse = 0.85 + Math.sin(elapsedSeconds * 16) * 0.2;
      gSpikeRing.scale.setScalar(ringPulse);
    });
  }

  // =========================================================================
  // 42. COUNTERWEIGHTS vs BIGGER ELEVATOR MOTORS (Balanced Load)
  // =========================================================================
  {
    const g = groups.counterweight_lift;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    floor.position.set(0, -0.15, 0);
    g.add(floor);

    // Left: Counterweight Balanced Sheave (x = -1.35)
    const pulleyL = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.08, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.25 }),
    );
    pulleyL.position.set(-1.35, 3.05, 0);
    const smallMotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.38, 14),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.5, roughness: 0.3 }),
    );
    smallMotor.rotation.x = Math.PI / 2;
    smallMotor.position.set(-1.35, 3.05, -0.25);

    const cabL = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.85, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }),
    );
    cabL.position.set(-1.78, 1.5, 0);
    const cwBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.78, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.65, roughness: 0.35 }),
    );
    cwBlock.position.set(-0.92, 1.5, 0);

    const cableMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    const cableL1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), cableMat);
    cableL1.position.set(-1.78, 2.2, 0);
    const cableL2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), cableMat);
    cableL2.position.set(-0.92, 2.2, 0);
    g.add(pulleyL, smallMotor, cabL, cwBlock, cableL1, cableL2);

    // Right: Oversized Brute-Force Winch (NO counterweight, x = +1.35)
    const winchMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.7, roughness: 0.28 });
    const bigWinch = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.75, 18), winchMat);
    bigWinch.rotation.z = Math.PI / 2;
    bigWinch.position.set(1.35, 3.05, 0);

    const cabR = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.88, 0.74),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }),
    );
    cabR.position.set(1.35, 1.45, 0);
    const cableR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 6), cableMat);
    cableR.position.set(1.35, 2.25, 0);
    g.add(bigWinch, cabR, cableR);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'counterweight_lift') return;
      lerpHeatColor(heat, _workColor);
      winchMat.color.copy(_workColor);
      winchMat.emissive.copy(_workColor);
      winchMat.emissiveIntensity = heat * 0.65;

      const osc = Math.sin(elapsedSeconds * (1.1 + heat * 0.9)) * 0.72;
      cabL.position.y = 1.5 + osc;
      cwBlock.position.y = 1.5 - osc;
      pulleyL.rotation.z = osc * 1.4;
      smallMotor.rotation.y = osc * 1.4;

      const overload = Math.max(0, (buckle - 0.14) * Math.min(1, progress * 1.7));
      if (overload > 0.08) {
        cabR.position.y = Math.max(0.52, 1.45 - overload * 0.88);
        cabR.rotation.z = Math.sin(elapsedSeconds * 24) * 0.12 * overload;
        bigWinch.position.x = 1.35 + Math.sin(elapsedSeconds * 35) * 0.04;
      } else {
        cabR.position.y = 1.45 + osc * 0.45;
        cabR.rotation.z = 0;
        bigWinch.position.x = 1.35;
        bigWinch.rotation.x += 0.02;
      }
    });
  }

  // =========================================================================
  // 43. VENT HOLES vs SOLID PARACHUTE CANOPIES (Apex Bleed Stability)
  // =========================================================================
  {
    const g = groups.vented_parachute;
    const dropGround = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    dropGround.position.set(0, -0.15, 0);
    g.add(dropGround);

    // Left: Apex-Vented Parachute (x = -1.35) — open top annulus ring!
    const chuteL = new THREE.Group();
    chuteL.position.set(-1.35, 2.1, 0);
    const canopyRingMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45, side: THREE.DoubleSide });
    const ventedDome = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 1.05, 0.68, 18, 1, true), canopyRingMat);
    ventedDome.position.y = 0.35;
    const ventRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.05, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
    );
    ventRim.rotation.x = Math.PI / 2;
    ventRim.position.y = 0.7;
    const jumperL = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.48, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }),
    );
    jumperL.position.y = -0.95;
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    for (const sx of [-0.65, 0.65]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 6), lineMat);
      cord.position.set(sx * 0.55, -0.35, 0);
      cord.rotation.z = sx * 0.45;
      chuteL.add(cord);
    }
    chuteL.add(ventedDome, ventRim, jumperL);
    g.add(chuteL);

    // Smooth upward apex air beads
    const ventBeads: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
      );
      g.add(b);
      ventBeads.push(b);
    }

    // Right: Solid Sealed Dome Parachute (x = +1.35)
    const chuteR = new THREE.Group();
    chuteR.position.set(1.35, 2.1, 0);
    const solidMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.45, side: THREE.DoubleSide });
    const sealedDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.02, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      solidMat,
    );
    sealedDome.position.y = -0.05;
    const jumperR = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.48, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xfacc15 }),
    );
    jumperR.position.y = -0.95;
    for (const sx of [-0.65, 0.65]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 6), lineMat);
      cord.position.set(sx * 0.55, -0.35, 0);
      cord.rotation.z = sx * 0.45;
      chuteR.add(cord);
    }
    chuteR.add(sealedDome, jumperR);
    g.add(chuteR);

    // Side-spilling eddy spheres
    const spillBeads: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
      );
      g.add(s);
      spillBeads.push(s);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'vented_parachute') return;
      lerpHeatColor(heat, _workColor);
      solidMat.color.copy(_workColor);

      const bob = Math.sin(elapsedSeconds * 1.8) * 0.08;
      chuteL.position.y = 2.1 + bob;
      chuteL.rotation.z = Math.sin(elapsedSeconds * 1.4) * 0.03;

      ventBeads.forEach((b, i) => {
        const t = (elapsedSeconds * (0.9 + heat * 1.1) + i * 0.2) % 1;
        b.position.set(-1.35, 2.2 + t * 1.45, 0);
      });

      const swing = Math.max(0.08, heat * 0.28 + Math.max(0, buckle - 0.1) * Math.min(1, progress * 1.7) * 0.35);
      chuteR.rotation.z = Math.sin(elapsedSeconds * (2.6 + heat * 2.2)) * Math.min(0.62, swing);
      chuteR.position.y = 2.0 + Math.cos(elapsedSeconds * 2.6) * 0.14;

      spillBeads.forEach((s, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const t = (elapsedSeconds * (1.2 + heat * 1.4) + i * 0.16) % 1;
        s.position.set(1.35 + side * (0.85 + t * 0.75), 1.9 + t * 0.95, 0);
        s.visible = heat > 0.22;
      });
    });
  }

  // =========================================================================
  // 44. OVAL TUNNELS vs FLAT-CEILING MINES (Arch Load Ring vs Midspan Snap)
  // =========================================================================
  {
    const g = groups.oval_tunnel;
    const mineFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    mineFloor.position.set(0, -0.15, 0);
    g.add(mineFloor);

    // Left: Smooth Oval Arch Bore (x = -1.35)
    const ovalMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45, metalness: 0.2 });
    const ovalRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.2, 12, 26), ovalMat);
    ovalRing.scale.set(0.92, 1.18, 2.4);
    ovalRing.position.set(-1.35, 1.15, 0);
    const rockTopL = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.48, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 }),
    );
    rockTopL.position.set(-1.35, 2.65, 0);
    g.add(ovalRing, rockTopL);

    // Right: Flat-Ceiling Rectangular Timber Mine (x = +1.35)
    const beamMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.65 });
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.8, 1.4), beamMat);
    postL.position.set(0.55, 0.9, 0);
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.8, 1.4), beamMat);
    postR.position.set(2.15, 0.9, 0);
    const roofBeamL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 1.4), beamMat);
    roofBeamL.position.set(0.92, 1.88, 0);
    const roofBeamR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 1.4), beamMat);
    roofBeamR.position.set(1.78, 1.88, 0);
    const rockTopR = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.48, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 }),
    );
    rockTopR.position.set(1.35, 2.35, 0);
    g.add(postL, postR, roofBeamL, roofBeamR, rockTopR);

    updaters.push(({ sceneType, heat, buckle, progress }) => {
      if (sceneType !== 'oval_tunnel') return;
      lerpHeatColor(heat, _workColor);
      beamMat.color.copy(_workColor);

      const snap = Math.max(0, (buckle - 0.14) * Math.min(1, progress * 1.75));
      roofBeamL.rotation.z = -snap * 0.42;
      roofBeamL.position.y = 1.88 - snap * 0.36;
      roofBeamR.rotation.z = snap * 0.42;
      roofBeamR.position.y = 1.88 - snap * 0.36;
      rockTopR.position.y = 2.35 - snap * 0.45;
    });
  }

  // =========================================================================
  // 45. SPLIT-TIP WINGLETS vs LONGER AIRPLANE WINGS (Tip Vortex Drag)
  // =========================================================================
  {
    const g = groups.winglet_tip;
    const skyBase = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 8), darkSlateMat);
    skyBase.position.set(0, -0.12, 0);
    g.add(skyBase);

    // Left: Wing + Upturned Split Winglet Fin (x = -0.95)
    const wingLMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.55, roughness: 0.3 });
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.72), wingLMat);
    wingL.position.set(-0.95, 1.35, 0);
    const finUp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.56), wingLMat);
    finUp.position.set(-1.58, 1.66, 0);
    finUp.rotation.z = 0.25;
    const finDown = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.34, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.5 }),
    );
    finDown.position.set(-1.55, 1.15, 0);
    finDown.rotation.z = -0.3;
    g.add(wingL, finUp, finDown);

    const calmTrail: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
      );
      g.add(m);
      calmTrail.push(m);
    }

    // Right: Long Flat Wing Without Winglet (x = +0.95)
    const wingRMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.55, roughness: 0.3 });
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, 0.72), wingRMat);
    wingR.position.set(0.95, 1.35, 0);
    g.add(wingR);

    const vortexRings: THREE.Mesh[] = [];
    const vortexMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let i = 0; i < 5; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.24 + i * 0.06, 0.042, 8, 20), vortexMat);
      g.add(r);
      vortexRings.push(r);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'winglet_tip') return;
      lerpHeatColor(heat, _workColor);
      wingRMat.color.copy(_workColor);
      vortexMat.color.copy(_workColor);

      calmTrail.forEach((m, i) => {
        const t = (elapsedSeconds * (1.1 + heat) + i * 0.16) % 1;
        m.position.set(-1.66, 1.92 - t * 0.08, 0.25 + t * 1.4);
      });

      const dragSeverity = 0.25 + heat * 0.55 + Math.max(0, buckle - 0.15) * Math.min(1, progress * 1.6) * 0.35;
      vortexRings.forEach((r, i) => {
        const t = (elapsedSeconds * (1.0 + heat * 1.2) + i * 0.2) % 1;
        r.position.set(1.72, 1.35 + Math.sin(t * 6) * 0.1, 0.2 + t * 1.55);
        r.rotation.z = elapsedSeconds * 8 * (i % 2 === 0 ? 1 : -1);
        r.scale.setScalar((0.52 + t * 0.72) * Math.min(1.25, dragSeverity));
      });
    });
  }

  // =========================================================================
  // 46. LOOSE GRAVEL TRAPS vs STEEP CONCRETE ESCAPE RAMPS (Sinkage Stop)
  // =========================================================================
  {
    const g = groups.gravel_escape_ramp;
    const base = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    base.position.set(0, -0.15, 0);
    g.add(base);

    // Left: Uphill Loose Pea-Gravel Bed (x = -1.35)
    const gravelRamp = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.36, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.95 }),
    );
    gravelRamp.position.set(-1.35, 0.72, 0);
    gravelRamp.rotation.x = 0.34;
    g.add(gravelRamp);

    for (let i = 0; i < 14; i++) {
      const p = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0x7dd3fc, roughness: 0.9 }),
      );
      const z = -1.2 + (i % 7) * 0.4;
      p.position.set(-1.85 + (i % 3) * 0.48, 0.92 - z * 0.35, z);
      g.add(p);
    }

    const truckL = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.65, 1.25),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.3 }),
    );
    truckL.rotation.x = 0.34;
    g.add(truckL);

    // Right: Smooth Paved Escape Ramp (x = +1.35)
    const pavedMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.35 });
    const pavedRamp = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 3.6), pavedMat);
    pavedRamp.position.set(1.35, 0.72, 0);
    pavedRamp.rotation.x = 0.34;
    g.add(pavedRamp);

    const truckR = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.65, 1.25),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }),
    );
    truckR.rotation.x = 0.34;
    g.add(truckR);

    updaters.push(({ sceneType, heat, buckle, progress }) => {
      if (sceneType !== 'gravel_escape_ramp') return;
      lerpHeatColor(heat, _workColor);
      pavedMat.color.copy(_workColor);

      // Left truck climbs high into gravel & sinks axle-deep and stops safely
      const climbL = Math.min(1, progress * 1.4);
      const zL = 0.8 - climbL * 1.25;
      truckL.position.set(-1.35, 1.15 - zL * 0.35 - Math.min(0.16, heat * 0.16), zL);

      // Right truck climbs partway, then rolls backward down the steep paved ramp!
      const rollback = Math.max(0, (buckle - 0.14) * Math.min(1, progress * 1.75));
      const zR = rollback > 0.08 ? -0.25 + rollback * 1.35 : 0.75 - Math.min(0.9, progress * 1.2);
      truckR.position.set(1.35, 1.18 - zR * 0.35 + rollback * 0.12, zR);
      truckR.rotation.z = rollback * 0.24;
    });
  }

  // =========================================================================
  // 47. WAFFLE-GRID PANELS vs THICK SOLID ROCKET TANKS (Isogrid Lift)
  // =========================================================================
  {
    const g = groups.isogrid_panel;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    pad.position.set(0, -0.15, 0);
    g.add(pad);

    // Left: Lightweight Isogrid Waffle Panel (x = -1.35)
    const isoGroup = new THREE.Group();
    isoGroup.position.set(-1.35, 1.1, 0);
    const thinSkin = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.1, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5, roughness: 0.35 }),
    );
    isoGroup.add(thinSkin);
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, metalness: 0.7, roughness: 0.25 });
    for (let r = -2; r <= 2; r++) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.18), ribMat);
      hBar.position.y = r * 0.42;
      isoGroup.add(hBar);
    }
    for (const ang of [-0.62, 0.62]) {
      for (let d = -1; d <= 1; d++) {
        const dBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.05, 0.18), ribMat);
        dBar.position.x = d * 0.44;
        dBar.rotation.z = ang;
        isoGroup.add(dBar);
      }
    }
    const flameL = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.85, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    flameL.rotation.x = Math.PI;
    flameL.position.y = -1.42;
    isoGroup.add(flameL);
    g.add(isoGroup);

    // Right: Heavy Solid Tank Wall (x = +1.35) — too heavy + buckles!
    const solidTankMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.72, roughness: 0.3 });
    const tankTop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.02, 0.42), solidTankMat);
    tankTop.position.set(1.35, 1.62, 0);
    const tankBot = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.02, 0.42), solidTankMat);
    tankBot.position.set(1.35, 0.55, 0);
    g.add(tankTop, tankBot);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'isogrid_panel') return;
      lerpHeatColor(heat, _workColor);
      solidTankMat.color.copy(_workColor);
      solidTankMat.emissive.copy(_workColor);
      solidTankMat.emissiveIntensity = heat * 0.45;

      const lift = Math.min(1, heat * 0.4 + Math.max(0, buckle - 0.1) * Math.min(1, progress * 1.4));
      isoGroup.position.y = 1.15 + lift * 1.25;
      flameL.scale.y = 0.6 + heat * 0.8 + Math.sin(elapsedSeconds * 30) * 0.15;

      const crush = Math.max(0, (buckle - 0.16) * Math.min(1, progress * 1.7));
      tankTop.rotation.z = -crush * 0.28;
      tankTop.position.x = 1.35 + crush * 0.25;
      tankTop.position.y = 1.62 - crush * 0.15;
      tankBot.rotation.z = crush * 0.24;
    });
  }

  // =========================================================================
  // 48. STEP-NOTCHED SPILLWAYS vs SMOOTH DAM CHUTES (Energy Bleed Foam)
  // =========================================================================
  {
    const g = groups.stepped_spillway;
    const riverBed = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    riverBed.position.set(0, -0.15, 0);
    g.add(riverBed);

    // Left: 6 Stair-Notched Spillway Steps (x = -1.35)
    const stepMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 });
    for (let s = 0; s < 6; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 0.55), stepMat);
      step.position.set(-1.35, 2.25 - s * 0.4, -1.1 + s * 0.42);
      g.add(step);
    }

    const foamBeads: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const f = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xe0f2fe : 0x7dd3fc }),
      );
      g.add(f);
      foamBeads.push(f);
    }

    // Right: Smooth Concrete Chute (x = +1.35) + Scoured Bedrock
    const chuteMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', roughness: 0.2 });
    const smoothSlide = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 3.05), chuteMat);
    smoothSlide.position.set(1.35, 1.25, -0.05);
    smoothSlide.rotation.x = 0.72;
    const rockL = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.45, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 }),
    );
    rockL.position.set(0.92, 0.22, 1.35);
    const rockR = rockL.clone();
    rockR.position.set(1.78, 0.22, 1.35);
    g.add(smoothSlide, rockL, rockR);

    const jetBeads: THREE.Mesh[] = [];
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let i = 0; i < 6; i++) {
      const j = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.38), jetMat);
      g.add(j);
      jetBeads.push(j);
    }

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'stepped_spillway') return;
      lerpHeatColor(heat, _workColor);
      chuteMat.color.copy(_workColor);
      jetMat.color.copy(_workColor);

      const flow = 0.75 + heat * 1.1;
      foamBeads.forEach((f, i) => {
        const t = (elapsedSeconds * flow * 0.75 + i * 0.125) % 1;
        const hop = Math.abs(Math.sin(t * Math.PI * 6)) * 0.16;
        f.position.set(-1.35 + ((i % 3) - 1) * 0.45, 2.5 - t * 2.25 + hop, -1.1 + t * 2.25);
      });

      jetBeads.forEach((j, i) => {
        const t = (elapsedSeconds * flow * 1.85 + i * 0.16) % 1;
        j.position.set(1.35 + ((i % 2) - 0.5) * 0.38, 2.5 - t * 2.25, -1.1 + t * 2.35);
        j.rotation.x = 0.72;
      });

      const scour = Math.max(0, (buckle - 0.15) * Math.min(1, progress * 1.75));
      rockL.position.x = 0.92 - scour * 0.38;
      rockL.rotation.z = scour * 0.45;
      rockR.position.x = 1.78 + scour * 0.38;
      rockR.rotation.z = -scour * 0.45;
    });
  }

  // =========================================================================
  // 49. OFF-CENTER CAM LOBES vs ROUND WHEELS (Trip-Hammer Forge)
  // =========================================================================
  {
    const g = groups.cam_trip_hammer;
    const forgeFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), darkSlateMat);
    forgeFloor.position.set(0, -0.15, 0);
    g.add(forgeFloor);

    // Left: Spinning Cam Lobe + Pivoting Trip-Hammer (inward margin)
    const camAxle = new THREE.Group();
    camAxle.position.set(-1.55, 1.05, 0);
    const camLobe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 0.35, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.75, roughness: 0.25 }),
    );
    camLobe.rotation.x = Math.PI / 2;
    camLobe.position.set(0.22, 0, 0);
    camLobe.scale.set(1.3, 1, 0.85);
    camAxle.add(camLobe);

    const hammerL = new THREE.Group();
    hammerL.position.set(-1.05, 1.55, 0);
    const beamL = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.18, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, metalness: 0.55 }),
    );
    const headL = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.46, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.8, roughness: 0.2 }),
    );
    headL.position.set(0.6, -0.18, 0);
    hammerL.add(beamL, headL);
    const anvilL = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.65, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7 }),
    );
    anvilL.position.set(-0.45, 0.32, 0);
    g.add(camAxle, hammerL, anvilL);

    // Right: Round Wheel + Fragile Crank Linkage
    const wheelRMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.7, roughness: 0.3 });
    const roundWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.28, 20), wheelRMat);
    roundWheel.rotation.x = Math.PI / 2;
    roundWheel.position.set(0.7, 0.95, 0);

    const linkRod = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.1, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6 }),
    );
    linkRod.position.set(1.0, 1.32, 0);

    const hammerR = new THREE.Group();
    hammerR.position.set(1.3, 1.65, 0);
    const beamR = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.18, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.5 }),
    );
    const headR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.38), wheelRMat);
    headR.position.set(0.5, -0.18, 0);
    hammerR.add(beamR, headR);
    const anvilR = anvilL.clone();
    anvilR.position.set(1.8, 0.32, 0);
    g.add(roundWheel, linkRod, hammerR, anvilR);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'cam_trip_hammer') return;
      lerpHeatColor(heat, _workColor);
      wheelRMat.color.copy(_workColor);
      wheelRMat.emissive.copy(_workColor);
      wheelRMat.emissiveIntensity = heat * 0.55;

      const spin = elapsedSeconds * (2.6 + heat * 2.2);
      camAxle.rotation.z = spin;
      // Sharp cam lift & fast drop onto anvil!
      const phase = (spin % (Math.PI * 2)) / (Math.PI * 2);
      const liftAngle = phase < 0.72 ? (phase / 0.72) * 0.45 : (1 - (phase - 0.72) / 0.28) * 0.45;
      hammerL.rotation.z = -0.32 + liftAngle;

      const jammed = Math.max(0, (buckle - 0.15) * Math.min(1, progress * 1.7));
      if (jammed > 0.08) {
        linkRod.rotation.z = 0.65 * jammed;
        linkRod.position.y = 1.15;
        hammerR.rotation.z = Math.sin(elapsedSeconds * 30) * 0.04;
      } else {
        roundWheel.rotation.y = spin;
        const crankLift = Math.sin(spin) * 0.22;
        linkRod.rotation.z = crankLift * 0.4;
        hammerR.rotation.z = crankLift;
      }
    });
  }

  // =========================================================================
  // 50. HOLLOW GLASS MICROSPHERES vs STEEL HULLS (6,000m Implosion)
  // =========================================================================
  {
    const g = groups.glass_microspheres;
    const seaFloor = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }),
    );
    seaFloor.position.set(0, -0.15, 0);
    g.add(seaFloor);

    // Left: Syntactic Foam Matrix Packed with Tiny Hollow Glass Microspheres (x = -1.35)
    const foamFrame = new THREE.Group();
    foamFrame.position.set(-1.35, 1.55, 0);
    const matrixBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.45, 1.1),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.32,
        roughness: 0.2,
      }),
    );
    foamFrame.add(matrixBox);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.3,
    });
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = 0; iz <= 1; iz++) {
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), beadMat);
          bead.position.set(ix * 0.42, iy * 0.42, (iz - 0.5) * 0.42);
          foamFrame.add(bead);
        }
      }
    }
    g.add(foamFrame);

    // Right: Large Hollow Steel Tank Hull (x = +1.35) — implodes at depth!
    const hullMat = new THREE.MeshStandardMaterial({ color: '#4a6fa5', metalness: 0.78, roughness: 0.25 });
    const tankHull = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.65, 20), hullMat);
    tankHull.position.set(1.35, 1.45, 0);
    const crushRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.06, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    );
    crushRing.rotation.x = Math.PI / 2;
    crushRing.position.set(1.35, 1.45, 0);
    g.add(tankHull, crushRing);

    updaters.push(({ sceneType, elapsedSeconds, heat, buckle, progress }) => {
      if (sceneType !== 'glass_microspheres') return;
      lerpHeatColor(heat, _workColor);
      hullMat.color.copy(_workColor);
      hullMat.emissive.copy(_workColor);
      hullMat.emissiveIntensity = heat * 0.45;

      foamFrame.position.y = 1.55 + heat * 0.35 + Math.sin(elapsedSeconds * 1.8) * 0.1;

      const implode = Math.max(0, (buckle - 0.15) * Math.min(1, progress * 1.8));
      const pinch = Math.max(0.26, 1 - implode * 0.72);
      tankHull.scale.set(pinch, 1 - implode * 0.18, pinch);
      tankHull.position.y = 1.45 - implode * 0.42;
      tankHull.rotation.z = implode * 0.25;

      crushRing.visible = heat > 0.28;
      crushRing.scale.setScalar(1.25 - heat * 0.42);
    });
  }

  return {
    root,
    update: (args) => {
      const targetKey = args.sceneType === 'railroad' ? null : args.sceneType;
      (Object.keys(groups) as Array<Exclude<SceneType, 'railroad'>>).forEach((key) => {
        groups[key].visible = key === targetKey;
      });
      if (!targetKey) return;
      updaters.forEach((fn) => fn(args));
    },
    dispose: () => {
      stoneMat.dispose();
      darkSlateMat.dispose();
      waterMat.dispose();
    },
  };
}
