import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface SkateboardProp {
  group: THREE.Group;
  wheelFL: THREE.Mesh;
  wheelFR: THREE.Mesh;
  wheelRL: THREE.Mesh;
  wheelRR: THREE.Mesh;
  contactShadow: THREE.Mesh;
}

export interface SoccerBallProp {
  group: THREE.Group;
  mesh: THREE.Mesh;
  contactShadow: THREE.Mesh;
}

export interface CourtyardEnvironment {
  group: THREE.Group;
  boyContactShadow: THREE.Mesh;
  girlContactShadow: THREE.Mesh;
  skateboard: SkateboardProp;
  soccerBall: SoccerBallProp;
  lanternBulbMat: THREE.MeshStandardMaterial;
  lanternLight: THREE.PointLight;
  dispose: () => void;
}

// Smooth ground height function: flat flagstone patio in center (r <= 3.6m), gentle park meadow slopes outside
export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r <= 3.8) return 0;
  const blend = THREE.MathUtils.smoothstep(r, 3.8, 10.5);
  const hills =
    Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.65 +
    Math.sin(x * 0.06 + 1.2) * 0.45;
  return blend * (0.28 + hills);
}

export function buildCourtyardEnvironment(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): CourtyardEnvironment {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Extended Meadow Terrain (goes far into horizon fog, zero boxy indoor wall)
  const terrainGeo = new THREE.PlaneGeometry(96, 96, 72, 72);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  const colors = new Float32Array(tPos.count * 3);
  const cInner = new THREE.Color(0x7ca158);
  const cOuter = new THREE.Color(0x5b8244);
  const cTmp = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const y = groundHeightAt(x, z);
    tPos.setY(i, y - 0.025); // Slightly below patio surface so patio never Z-fights

    const r = Math.hypot(x, z);
    const mix = THREE.MathUtils.clamp((r - 3.5) / 22, 0, 1);
    cTmp.copy(cInner).lerp(cOuter, mix);
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  geometries.push(terrainGeo);

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
  });
  materials.push(terrainMat);
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // 2. Central Flagstone Circular Patio (sits cleanly at y = 0)
  const patioGeo = new THREE.CylinderGeometry(3.25, 3.35, 0.05, 48);
  geometries.push(patioGeo);
  const patioMat = new THREE.MeshStandardMaterial({
    map: textures.flagstoneMap,
    bumpMap: textures.flagstoneBump,
    bumpScale: 0.015,
    roughness: 0.86,
    metalness: 0.02,
  });
  materials.push(patioMat);
  const patio = new THREE.Mesh(patioGeo, patioMat);
  patio.position.y = -0.025; // Top surface at exact y = 0.00
  patio.receiveShadow = true;
  group.add(patio);

  // Stone border curbing ring around patio
  const curbGeo = new THREE.TorusGeometry(3.32, 0.075, 10, 56);
  curbGeo.rotateX(Math.PI / 2);
  geometries.push(curbGeo);
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xa6a298,
    roughness: 0.88,
    metalness: 0.02,
  });
  materials.push(curbMat);
  const curb = new THREE.Mesh(curbGeo, curbMat);
  curb.position.y = 0.01;
  curb.receiveShadow = true;
  curb.castShadow = true;
  group.add(curb);

  // 3. Soft Radial Contact Shadow Planes for Leo & Maya (offset +0.004 to prevent Z-fighting)
  const shadowGeo = new THREE.PlaneGeometry(0.84, 0.84);
  shadowGeo.rotateX(-Math.PI / 2);
  geometries.push(shadowGeo);
  const boyShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const girlShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  materials.push(boyShadowMat, girlShadowMat);

  const boyContactShadow = new THREE.Mesh(shadowGeo, boyShadowMat);
  boyContactShadow.position.set(-0.25, 0.004, 0.04);
  boyContactShadow.renderOrder = 1;
  group.add(boyContactShadow);

  const girlContactShadow = new THREE.Mesh(shadowGeo, girlShadowMat);
  girlContactShadow.position.set(0.25, 0.004, 0.03);
  girlContactShadow.renderOrder = 1;
  group.add(girlContactShadow);

  // 4. Composite Skateboard Prop (layered maple deck + grip tape + aluminum trucks + urethane wheels)
  const skateGroup = new THREE.Group();
  skateGroup.position.set(-1.14, 0.0, 0.56);
  skateGroup.rotation.y = 0.52;
  group.add(skateGroup);

  const deckShape = new THREE.Shape();
  deckShape.moveTo(-0.095, -0.32);
  deckShape.bezierCurveTo(-0.105, -0.15, -0.105, 0.15, -0.095, 0.32);
  deckShape.bezierCurveTo(-0.08, 0.42, 0.08, 0.42, 0.095, 0.32);
  deckShape.bezierCurveTo(0.105, 0.15, 0.105, -0.15, 0.095, -0.32);
  deckShape.bezierCurveTo(0.08, -0.42, -0.08, -0.42, -0.095, -0.32);

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  deckGeo.rotateX(-Math.PI / 2);
  geometries.push(deckGeo);

  const mapleMat = new THREE.MeshStandardMaterial({
    map: textures.mapleWoodMap,
    roughness: 0.52,
    metalness: 0.04,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    map: textures.gripTapeMap,
    roughness: 0.96,
    metalness: 0.0,
  });
  const truckMat = new THREE.MeshStandardMaterial({
    color: 0xbcc3cc,
    roughness: 0.25,
    metalness: 0.88,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0xe68437,
    roughness: 0.44,
    metalness: 0.04,
  });
  materials.push(mapleMat, gripMat, truckMat, wheelMat);

  const deckMesh = new THREE.Mesh(deckGeo, mapleMat);
  deckMesh.position.y = 0.072;
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  deckMesh.userData.interactPart = 'skateboard';
  deckMesh.layers.enable(1);
  skateGroup.add(deckMesh);

  const gripGeo = new THREE.PlaneGeometry(0.185, 0.72);
  gripGeo.rotateX(-Math.PI / 2);
  geometries.push(gripGeo);
  const gripMesh = new THREE.Mesh(gripGeo, gripMat);
  gripMesh.position.y = 0.09;
  gripMesh.receiveShadow = true;
  gripMesh.userData.interactPart = 'skateboard';
  gripMesh.layers.enable(1);
  skateGroup.add(gripMesh);

  const axleGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.19, 10);
  axleGeo.rotateZ(Math.PI / 2);
  const hangerGeo = new THREE.BoxGeometry(0.055, 0.036, 0.048);
  const wheelGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.026, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  geometries.push(axleGeo, hangerGeo, wheelGeo);

  const buildTruckAndWheels = (zPos: number) => {
    const axle = new THREE.Mesh(axleGeo, truckMat);
    axle.position.set(0, 0.028, zPos);
    axle.castShadow = true;
    skateGroup.add(axle);

    const hanger = new THREE.Mesh(hangerGeo, truckMat);
    hanger.position.set(0, 0.052, zPos);
    skateGroup.add(hanger);

    const wL = new THREE.Mesh(wheelGeo, wheelMat);
    wL.position.set(0.092, 0.028, zPos);
    wL.castShadow = true;
    wL.userData.interactPart = 'skateboard';
    wL.layers.enable(1);
    skateGroup.add(wL);

    const wR = new THREE.Mesh(wheelGeo, wheelMat);
    wR.position.set(-0.092, 0.028, zPos);
    wR.castShadow = true;
    wR.userData.interactPart = 'skateboard';
    wR.layers.enable(1);
    skateGroup.add(wR);

    return { wL, wR };
  };

  const frontTruck = buildTruckAndWheels(0.22);
  const rearTruck = buildTruckAndWheels(-0.22);

  const skateShadowGeo = new THREE.PlaneGeometry(0.55, 1.05);
  skateShadowGeo.rotateX(-Math.PI / 2);
  geometries.push(skateShadowGeo);
  const skateShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  materials.push(skateShadowMat);
  const skateShadow = new THREE.Mesh(skateShadowGeo, skateShadowMat);
  skateShadow.position.y = 0.003;
  skateGroup.add(skateShadow);

  // 5. Interactive Classic Soccer Ball (radius 0.135m, resting flush on y=0)
  const ballGroup = new THREE.Group();
  ballGroup.position.set(1.12, 0, 0.62);
  group.add(ballGroup);

  const ballGeo = new THREE.SphereGeometry(0.135, 24, 20);
  geometries.push(ballGeo);
  const ballMat = new THREE.MeshStandardMaterial({
    map: textures.soccerMap,
    roughness: 0.45,
    metalness: 0.04,
  });
  materials.push(ballMat);
  const ballMesh = new THREE.Mesh(ballGeo, ballMat);
  ballMesh.position.y = 0.135;
  ballMesh.castShadow = true;
  ballMesh.receiveShadow = true;
  ballMesh.userData.interactPart = 'ball';
  ballMesh.layers.enable(1);
  ballGroup.add(ballMesh);

  const ballShadowGeo = new THREE.PlaneGeometry(0.45, 0.45);
  ballShadowGeo.rotateX(-Math.PI / 2);
  geometries.push(ballShadowGeo);
  const ballShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });
  materials.push(ballShadowMat);
  const ballShadow = new THREE.Mesh(ballShadowGeo, ballShadowMat);
  ballShadow.position.y = 0.003;
  ballGroup.add(ballShadow);

  // 6. Wooden Garden Bench (composite multi-part bench along patio edge)
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-1.65, 0, -1.75);
  benchGroup.rotation.y = 0.62;
  group.add(benchGroup);

  const benchWoodMat = new THREE.MeshStandardMaterial({
    color: 0xa46d42,
    roughness: 0.78,
    metalness: 0.02,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2a3038,
    roughness: 0.42,
    metalness: 0.78,
  });
  materials.push(benchWoodMat, ironMat);

  const plankGeo = new THREE.BoxGeometry(1.38, 0.045, 0.14);
  const legGeo = new THREE.BoxGeometry(0.06, 0.42, 0.46);
  const armRestGeo = new THREE.BoxGeometry(0.055, 0.04, 0.48);
  const backSupportGeo = new THREE.BoxGeometry(0.05, 0.42, 0.05);
  geometries.push(plankGeo, legGeo, armRestGeo, backSupportGeo);

  for (const sx of [-0.56, 0.56]) {
    const leg = new THREE.Mesh(legGeo, ironMat);
    leg.position.set(sx, 0.21, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    benchGroup.add(leg);

    const arm = new THREE.Mesh(armRestGeo, ironMat);
    arm.position.set(sx, 0.56, -0.02);
    benchGroup.add(arm);

    const backSup = new THREE.Mesh(backSupportGeo, ironMat);
    backSup.position.set(sx, 0.62, -0.22);
    backSup.rotation.x = -0.15;
    benchGroup.add(backSup);
  }

  for (let i = 0; i < 3; i++) {
    const seatPlank = new THREE.Mesh(plankGeo, benchWoodMat);
    seatPlank.position.set(0, 0.43, -0.14 + i * 0.15);
    seatPlank.castShadow = true;
    seatPlank.receiveShadow = true;
    benchGroup.add(seatPlank);
  }
  for (let i = 0; i < 2; i++) {
    const backPlank = new THREE.Mesh(plankGeo, benchWoodMat);
    backPlank.position.set(0, 0.62 + i * 0.16, -0.21 - i * 0.025);
    backPlank.rotation.x = 1.42;
    backPlank.castShadow = true;
    benchGroup.add(backPlank);
  }

  // 7. Park Lantern Post (glows warmly in Twilight mode)
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(2.35, 0, -1.65);
  group.add(lanternGroup);

  const postBaseGeo = new THREE.CylinderGeometry(0.09, 0.14, 0.4, 14);
  const postPoleGeo = new THREE.CylinderGeometry(0.042, 0.055, 2.0, 14);
  const lampCapGeo = new THREE.ConeGeometry(0.22, 0.16, 6);
  const lampBulbGeo = new THREE.CylinderGeometry(0.12, 0.09, 0.22, 6);
  geometries.push(postBaseGeo, postPoleGeo, lampCapGeo, lampBulbGeo);

  const postBase = new THREE.Mesh(postBaseGeo, ironMat);
  postBase.position.y = 0.2;
  postBase.castShadow = true;
  lanternGroup.add(postBase);

  const postPole = new THREE.Mesh(postPoleGeo, ironMat);
  postPole.position.y = 1.35;
  postPole.castShadow = true;
  lanternGroup.add(postPole);

  const lanternBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffb347,
    emissiveIntensity: 0.15,
    roughness: 0.25,
    metalness: 0.05,
  });
  materials.push(lanternBulbMat);

  const lampBulb = new THREE.Mesh(lampBulbGeo, lanternBulbMat);
  lampBulb.position.y = 2.44;
  lanternGroup.add(lampBulb);

  const lampCap = new THREE.Mesh(lampCapGeo, ironMat);
  lampCap.position.y = 2.6;
  lanternGroup.add(lampCap);

  const lanternLight = new THREE.PointLight(0xffb55a, 0, 11, 2);
  lanternLight.position.set(2.35, 2.42, -1.65);
  group.add(lanternLight);

  // 8. Stylized Perimeter Trees (3–6 part composite trees grounded at groundHeightAt(x, z))
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b36, roughness: 0.9 });
  const leafMatA = new THREE.MeshStandardMaterial({ color: 0x4d7c46, roughness: 0.86 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: 0x5c8f4d, roughness: 0.84 });
  materials.push(barkMat, leafMatA, leafMatB);

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 1.8, 12);
  const branchGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.9, 8);
  const crownGeo = new THREE.DodecahedronGeometry(0.95, 1);
  geometries.push(trunkGeo, branchGeo, crownGeo);

  const treeCoords: Array<[number, number, number, number]> = [
    [-6.2, -5.8, 1.15, 0.4],
    [6.4, -6.5, 1.3, 1.2],
    [-8.5, 3.2, 1.05, 2.1],
    [8.2, 4.4, 1.22, 0.8],
    [0.8, -9.2, 1.4, 1.9],
    [-11.5, -1.5, 1.25, 2.7],
    [11.0, -2.5, 1.35, 0.2],
  ];

  for (const [tx, tz, sc, rot] of treeCoords) {
    const ty = groundHeightAt(tx, tz) - 0.02;
    const tree = new THREE.Group();
    tree.position.set(tx, ty, tz);
    tree.scale.setScalar(sc);
    tree.rotation.y = rot;

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.position.y = 0.9;
    trunk.castShadow = !isSoftwareGl;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const branchL = new THREE.Mesh(branchGeo, barkMat);
    branchL.position.set(0.28, 1.55, 0);
    branchL.rotation.z = -0.65;
    tree.add(branchL);

    const c1 = new THREE.Mesh(crownGeo, leafMatA);
    c1.position.set(0, 2.25, 0);
    c1.scale.set(1.1, 0.92, 1.05);
    c1.castShadow = !isSoftwareGl;
    tree.add(c1);

    const c2 = new THREE.Mesh(crownGeo, leafMatB);
    c2.position.set(0.55, 1.95, 0.22);
    c2.scale.set(0.76, 0.72, 0.76);
    tree.add(c2);

    const c3 = new THREE.Mesh(crownGeo, leafMatA);
    c3.position.set(-0.48, 2.05, -0.24);
    c3.scale.set(0.8, 0.74, 0.8);
    tree.add(c3);

    group.add(tree);
  }

  // 9. InstancedMesh Meadow Grass Tufts & Perimeter Rocks (with computeBoundingSphere + setColorAt)
  const grassCount = 260;
  const bladeGeo = new THREE.ConeGeometry(0.055, 0.34, 5);
  bladeGeo.translate(0, 0.17, 0);
  geometries.push(bladeGeo);
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
  });
  materials.push(bladeMat);

  const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
  const dummy = new THREE.Object3D();
  const grassPalette = [0x6f9e4c, 0x7cad53, 0x5f8b41, 0x8bb65a];
  const colorTmp = new THREE.Color();

  let gSeed = 1337;
  const gRand = () => {
    gSeed = (gSeed * 16807) % 2147483647;
    return (gSeed - 1) / 2147483646;
  };

  for (let i = 0; i < grassCount; i++) {
    const angle = gRand() * Math.PI * 2;
    const radius = 3.7 + gRand() * 14.5;
    const gx = Math.cos(angle) * radius;
    const gz = Math.sin(angle) * radius;
    const gy = groundHeightAt(gx, gz) - 0.03;

    dummy.position.set(gx, gy, gz);
    dummy.rotation.set((gRand() - 0.5) * 0.25, gRand() * Math.PI * 2, (gRand() - 0.5) * 0.25);
    const s = 0.85 + gRand() * 0.3;
    dummy.scale.set(s, s * (0.8 + gRand() * 0.5), s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);

    colorTmp.setHex(grassPalette[i % grassPalette.length]);
    grassInst.setColorAt(i, colorTmp);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  grassInst.receiveShadow = true;
  group.add(grassInst);

  // Instanced Perimeter Garden Stones
  const stoneCount = 34;
  const rockGeo = new THREE.DodecahedronGeometry(0.24, 1);
  rockGeo.scale(1.2, 0.72, 1.0);
  geometries.push(rockGeo);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.02,
  });
  materials.push(rockMat);
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, stoneCount);
  const rockPalette = [0x8b8a82, 0x9b988e, 0x7a7972];

  for (let i = 0; i < stoneCount; i++) {
    const angle = (i / stoneCount) * Math.PI * 2 + gRand() * 0.14;
    const radius = 3.55 + gRand() * 4.5;
    const rx = Math.cos(angle) * radius;
    const rz = Math.sin(angle) * radius;
    const ry = groundHeightAt(rx, rz) + 0.04;

    dummy.position.set(rx, ry, rz);
    dummy.rotation.set(gRand() * 0.4, gRand() * Math.PI * 2, gRand() * 0.4);
    dummy.scale.setScalar(0.85 + gRand() * 0.35);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);

    colorTmp.setHex(rockPalette[i % rockPalette.length]);
    rockInst.setColorAt(i, colorTmp);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  rockInst.receiveShadow = true;
  rockInst.castShadow = !isSoftwareGl;
  group.add(rockInst);

  // 10. Colorful Wildflower Borders along the Cobblestone Walkway Edge
  const flowerCount = 150;
  const stemGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.18, 6);
  stemGeo.translate(0, 0.09, 0);
  const blossomGeo = new THREE.DodecahedronGeometry(0.058, 0);
  blossomGeo.scale(1.15, 0.52, 1.15);
  geometries.push(stemGeo, blossomGeo);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c8c42, roughness: 0.88 });
  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.65,
    metalness: 0.0,
  });
  materials.push(stemMat, blossomMat);

  const stemInst = new THREE.InstancedMesh(stemGeo, stemMat, flowerCount);
  const blossomInst = new THREE.InstancedMesh(blossomGeo, blossomMat, flowerCount);
  const flowerColors = [0xf48ca0, 0xf7d460, 0xfaf6ee, 0xf09d78, 0xc39be0, 0x8cb8e8];

  for (let i = 0; i < flowerCount; i++) {
    const angle = (i / flowerCount) * Math.PI * 2 + (gRand() - 0.5) * 0.14;
    const radius = 3.42 + gRand() * 0.72;
    const fx = Math.cos(angle) * radius;
    const fz = Math.sin(angle) * radius;
    const fy = groundHeightAt(fx, fz) - 0.01;
    const hScale = 0.75 + gRand() * 0.65;

    dummy.position.set(fx, fy, fz);
    dummy.rotation.set((gRand() - 0.5) * 0.28, gRand() * Math.PI * 2, (gRand() - 0.5) * 0.28);
    dummy.scale.set(1, hScale, 1);
    dummy.updateMatrix();
    stemInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(fx, fy + 0.18 * hScale, fz);
    const bScale = 0.78 + gRand() * 0.55;
    dummy.scale.setScalar(bScale);
    dummy.updateMatrix();
    blossomInst.setMatrixAt(i, dummy.matrix);

    colorTmp.setHex(flowerColors[i % flowerColors.length]);
    blossomInst.setColorAt(i, colorTmp);
  }
  stemInst.instanceMatrix.needsUpdate = true;
  blossomInst.instanceMatrix.needsUpdate = true;
  if (blossomInst.instanceColor) blossomInst.instanceColor.needsUpdate = true;
  stemInst.computeBoundingSphere();
  blossomInst.computeBoundingSphere();
  group.add(stemInst, blossomInst);

  // 11. Distant Sunlit Park Playground Silhouette (matches background atmosphere)
  const playGroup = new THREE.Group();
  const playY = groundHeightAt(-4.6, -5.6) - 0.03;
  playGroup.position.set(-4.6, playY, -5.6);
  playGroup.rotation.y = 0.45;
  group.add(playGroup);

  const playWoodMat = new THREE.MeshStandardMaterial({ color: 0xb58656, roughness: 0.85 });
  const playTealMat = new THREE.MeshStandardMaterial({ color: 0x5aa8a4, roughness: 0.55 });
  const playSlideMat = new THREE.MeshStandardMaterial({ color: 0xdedbd4, roughness: 0.35 });
  materials.push(playWoodMat, playTealMat, playSlideMat);

  const postGeo = new THREE.BoxGeometry(0.11, 1.85, 0.11);
  const deckPlayGeo = new THREE.BoxGeometry(1.1, 0.08, 1.1);
  const roofGeo = new THREE.ConeGeometry(0.95, 0.65, 4);
  roofGeo.rotateY(Math.PI / 4);
  const slideGeo = new THREE.BoxGeometry(0.46, 0.06, 1.65);
  geometries.push(postGeo, deckPlayGeo, roofGeo, slideGeo);

  for (const [px, pz] of [
    [-0.48, -0.48],
    [0.48, -0.48],
    [-0.48, 0.48],
    [0.48, 0.48],
  ]) {
    const post = new THREE.Mesh(postGeo, playWoodMat);
    post.position.set(px, 0.92, pz);
    post.castShadow = !isSoftwareGl;
    playGroup.add(post);
  }

  const playDeck = new THREE.Mesh(deckPlayGeo, playWoodMat);
  playDeck.position.y = 0.95;
  playGroup.add(playDeck);

  const playRoof = new THREE.Mesh(roofGeo, playTealMat);
  playRoof.position.y = 2.15;
  playRoof.castShadow = !isSoftwareGl;
  playGroup.add(playRoof);

  const slide = new THREE.Mesh(slideGeo, playSlideMat);
  slide.position.set(0, 0.48, 1.15);
  slide.rotation.x = 0.58;
  playGroup.add(slide);

  return {
    group,
    boyContactShadow,
    girlContactShadow,
    skateboard: {
      group: skateGroup,
      wheelFL: frontTruck.wL,
      wheelFR: frontTruck.wR,
      wheelRL: rearTruck.wL,
      wheelRR: rearTruck.wR,
      contactShadow: skateShadow,
    },
    soccerBall: {
      group: ballGroup,
      mesh: ballMesh,
      contactShadow: ballShadow,
    },
    lanternBulbMat,
    lanternLight,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
