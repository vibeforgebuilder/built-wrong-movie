import * as THREE from 'three';

/**
 * Builds a composite 10-part 19th-century steam locomotive + passenger car group
 * with calibrated roughness variation (>= 0.25 between matte boiler, brass trim,
 * and polished steel wheels). Pivoted at bottom-center (rail top y = 0).
 */
export function buildLocomotiveGroup(liveryHex: number): THREE.Group {
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e242b,
    roughness: 0.72,
    metalness: 0.35,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    color: liveryHex,
    roughness: 0.32,
    metalness: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.18,
    metalness: 0.88,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.24,
    metalness: 0.85,
  });

  // 1. Chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 2.55), ironMat);
  chassis.position.set(0, 0.24, 0);
  chassis.castShadow = true;
  group.add(chassis);

  // 2. Cylindrical boiler
  const boiler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 1.55, 20),
    ironMat,
  );
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 0.64, 0.35);
  boiler.castShadow = true;
  group.add(boiler);

  // 3. Brass boiler bands
  [0.85, 0.2, -0.35].forEach((zBand) => {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.368, 0.022, 8, 24),
      brassMat,
    );
    band.position.set(0, 0.64, zBand);
    group.add(band);
  });

  // 4. Engineer Cab (primary colored silhouette)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 0.82), liveryMat);
  cab.position.set(0, 0.74, -0.78);
  cab.castShadow = true;
  group.add(cab);

  // 5. Cab Roof overhang
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 0.96), ironMat);
  roof.position.set(0, 1.16, -0.78);
  group.add(roof);

  // 6. Flared 19th-century smokestack
  const stack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.09, 0.52, 14),
    ironMat,
  );
  stack.position.set(0, 1.15, 0.88);
  stack.castShadow = true;
  group.add(stack);

  // 7. Brass steam dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 12),
    brassMat,
  );
  dome.position.set(0, 0.98, 0.25);
  group.add(dome);

  // 8. Cowcatcher wedge
  const cowcatcher = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.48, 4),
    liveryMat,
  );
  cowcatcher.rotation.x = Math.PI / 2;
  cowcatcher.rotation.y = Math.PI / 4;
  cowcatcher.position.set(0, 0.2, 1.38);
  group.add(cowcatcher);

  // 9. Brass headlamp
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12),
    brassMat,
  );
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 0.88, 1.18);
  group.add(lamp);

  // 10. 6 Flanged driving wheels
  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.07, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  [-0.78, 0.08, 0.78].forEach((zW) => {
    [-0.48, 0.48].forEach((xW) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(xW, 0.22, zW);
      wheel.castShadow = true;
      group.add(wheel);
    });
  });

  // Trailing passenger car coupled behind
  const carGroup = new THREE.Group();
  carGroup.position.set(0, 0, -2.55);

  const carBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.78, 1.95),
    liveryMat,
  );
  carBody.position.set(0, 0.64, 0);
  carBody.castShadow = true;
  carGroup.add(carBody);

  const carRoof = new THREE.Mesh(
    new THREE.BoxGeometry(1.04, 0.1, 2.08),
    ironMat,
  );
  carRoof.position.set(0, 1.08, 0);
  carGroup.add(carRoof);

  [-0.65, 0.65].forEach((zW) => {
    [-0.46, 0.46].forEach((xW) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(xW, 0.22, zW);
      carGroup.add(w);
    });
  });

  group.add(carGroup);
  return group;
}

/**
 * Builds the Red Mesa Canyon gorge, tiered sandstone cliffs, canyon river,
 * and composite steel trestle bridge spanning the gap.
 */
export function buildCanyonEnvironment(rockTex: THREE.CanvasTexture): THREE.Group {
  const canyon = new THREE.Group();

  const cliffMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rockTex,
    roughness: 0.88,
    metalness: 0.04,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xa65336,
    roughness: 0.92,
    metalness: 0.02,
  });

  // Left & Right Canyon Mesa Walls (tiered silhouette landmarks)
  const cliffCoords: Array<[number, number, number, number, number, number]> = [
    [-16, -6, -8, 18, 14, 24],
    [-22, -3, 12, 20, 18, 28],
    [16, -6, -6, 18, 15, 26],
    [22, -2, 14, 20, 19, 24],
    [-14, -7, -28, 22, 16, 20],
    [15, -7, -28, 22, 17, 20],
  ];

  cliffCoords.forEach(([x, y, z, w, h, d]) => {
    const mesa = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cliffMat);
    mesa.position.set(x, y, z);
    mesa.receiveShadow = true;
    canyon.add(mesa);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.86, 1.4, d * 0.86),
      rimMat,
    );
    cap.position.set(x, y + h / 2 + 0.65, z);
    canyon.add(cap);
  });

  // Deep Canyon Gorge Floor & River Ribbon
  const gorgeFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ color: 0x3b2319, roughness: 0.95 }),
  );
  gorgeFloor.rotation.x = -Math.PI / 2;
  gorgeFloor.position.set(0, -11.5, 0);
  canyon.add(gorgeFloor);

  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 120),
    new THREE.MeshStandardMaterial({
      color: 0x1d4e68,
      roughness: 0.18,
      metalness: 0.35,
    }),
  );
  river.rotation.x = -Math.PI / 2;
  river.rotation.z = Math.PI / 2;
  river.position.set(0, -11.45, 0);
  canyon.add(river);

  // Steel Trestle Bridge Piers underneath the track bed
  const steelDark = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.6,
  });

  [-14, -7, 0, 7, 14].forEach((zPier) => {
    const pierGroup = new THREE.Group();
    pierGroup.position.set(0, -0.25, zPier);

    [-1.6, 1.6].forEach((xLeg) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 11.4, 0.28), steelDark);
      leg.position.set(xLeg, -5.7, 0);
      leg.rotation.z = xLeg > 0 ? 0.08 : -0.08;
      pierGroup.add(leg);
    });

    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 0.32), steelDark);
    crossBeam.position.set(0, -0.2, 0);
    pierGroup.add(crossBeam);

    const lowerBrace = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.22), steelDark);
    lowerBrace.position.set(0, -5.2, 0);
    pierGroup.add(lowerBrace);

    canyon.add(pierGroup);
  });

  return canyon;
}

/**
 * Builds composite macro insert props for the rail joint close-up shots:
 * steel calipers, silver coin, folded white paper sheet, and thermal stress arrows.
 */
export function buildMacroProps(newspaperTex: THREE.CanvasTexture): {
  calipers: THREE.Group;
  coin: THREE.Group;
  paper: THREE.Group;
  newspaper: THREE.Mesh;
  stressArrows: THREE.Group;
} {
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.9,
  });

  // 1. Steel Calipers
  const calipers = new THREE.Group();
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.06), chromeMat);
  spine.position.set(0, 0.42, 0);
  const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.05), chromeMat);
  jawL.position.set(-0.22, 0.24, 0);
  const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.05), chromeMat);
  jawR.position.set(0.22, 0.24, 0);
  calipers.add(spine, jawL, jawR);

  // 2. Vintage Silver Coin slotted upright in the May gap
  const coin = new THREE.Group();
  const coinDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.045, 24),
    new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );
  coinDisc.rotation.z = Math.PI / 2;
  coinDisc.rotation.y = Math.PI / 2;
  coinDisc.position.set(0, 0.32, 0);
  const coinRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.018, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3, metalness: 0.85 }),
  );
  coinRim.position.set(0, 0.32, 0);
  coin.add(coinDisc, coinRim);

  // 3. Folded White Paper Sheet pinched in the July gap
  const paper = new THREE.Group();
  const sheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.55, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }),
  );
  sheet.position.set(0, 0.36, 0);
  sheet.rotation.z = 0.08;
  paper.add(sheet);

  // 4. Spinning Red Mesa Herald Newspaper
  const newspaper = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 1.8, 0.04),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: newspaperTex,
      roughness: 0.78,
    }),
  );
  newspaper.position.set(0, 1.35, 0.6);

  // 5. Thermal Stress Opposing Force Arrows
  const stressArrows = new THREE.Group();
  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.5,
    roughness: 0.3,
  });
  [-1, 1].forEach((dir) => {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 10), arrowMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0.55, dir * 0.75);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 12), arrowMat);
    tip.rotation.x = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    tip.position.set(0, 0.55, dir * 0.3);
    stressArrows.add(shaft, tip);
  });

  return { calipers, coin, paper, newspaper, stressArrows };
}
