import * as THREE from 'three';
import { GirlMaterialLibrary } from './materials';
import { GirlHeadwearStyle } from './types';

export interface GirlRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  pupilL: THREE.Group;
  pupilR: THREE.Group;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  mouth: THREE.Mesh;
  leftHairTail: THREE.Group;
  rightHairTail: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  beretGroup: THREE.Group;
  headphonesGroup: THREE.Group;
  beanieGroup: THREE.Group;
  setHeadwear: (style: GirlHeadwearStyle) => void;
  dispose: () => void;
}

function tagInteractable(obj: THREE.Object3D, part: string) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData.interactPart = part;
      child.layers.enable(1);
    }
  });
}

function createStylizedGirlHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 52, 44);
  const pos = geo.attributes.position;
  const tmp = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    const nx = tmp.x;
    const ny = tmp.y;
    const nz = tmp.z;

    let x = nx * 0.114;
    let y = ny * 0.126;
    let z = nz * 0.114;

    if (nz < -0.15) {
      z -= 0.007 * (-nz);
    }

    for (const sx of [-1, 1]) {
      const dx = (nx - sx * 0.36) / 0.24;
      const dy = (ny - 0.05) / 0.16;
      const socket = Math.exp(-(dx * dx + dy * dy));
      if (nz > 0.45) {
        z -= 0.01 * socket;
      }
    }

    // Sweet rosy animated cheeks
    for (const sx of [-1, 1]) {
      const dx = (nx - sx * 0.48) / 0.28;
      const dy = (ny + 0.17) / 0.2;
      const cheek = Math.exp(-(dx * dx + dy * dy));
      if (nz > 0.2) {
        z += 0.011 * cheek;
        x += sx * 0.006 * cheek;
      }
    }

    // Soft child jawline & rounded chin
    if (ny < -0.1) {
      const t = Math.min(1, (-ny - 0.1) / 0.86);
      x *= 1 - t * 0.32;
      z *= 1 - t * 0.14;

      const chinMask =
        Math.exp(-Math.pow(nx / 0.28, 2)) * Math.exp(-Math.pow((ny + 0.7) / 0.22, 2));
      if (nz > 0.35) {
        z += 0.011 * chinMask;
        y -= 0.004 * chinMask;
      }

      if (ny < -0.72 && nz < 0.38) {
        y += 0.013 * Math.min(1, (-ny - 0.72) / 0.28);
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createStrappySandal(
  materials: GirlMaterialLibrary,
  isLeft: boolean,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const shoe = new THREE.Group();
  const s = isLeft ? 1 : -1;

  // Contoured white/cream sole (bottom sits flush at y = -0.07)
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.036, -0.052);
  soleShape.bezierCurveTo(-0.042, -0.005, -0.04, 0.068, -0.032, 0.112);
  soleShape.bezierCurveTo(-0.018, 0.136, 0.018, 0.136, 0.032, 0.112);
  soleShape.bezierCurveTo(0.04, 0.068, 0.042, -0.005, 0.036, -0.052);
  soleShape.bezierCurveTo(0.026, -0.072, -0.026, -0.072, -0.036, -0.052);

  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 16,
  });
  soleGeo.rotateX(-Math.PI / 2);
  geometries.push(soleGeo);
  const soleMesh = new THREE.Mesh(soleGeo, materials.rubberSole);
  soleMesh.position.y = -0.066; // bottom = -0.070
  shoe.add(soleMesh);

  // Footbed & bare foot top + cute sculpted toes
  const footGeo = new THREE.CapsuleGeometry(0.027, 0.068, 8, 14);
  footGeo.rotateX(Math.PI / 2);
  footGeo.scale(1.06, 0.65, 1.08);
  geometries.push(footGeo);
  const footMesh = new THREE.Mesh(footGeo, materials.skin);
  footMesh.position.set(0, -0.038, 0.026);
  shoe.add(footMesh);

  const toeGeo = new THREE.SphereGeometry(0.0075, 8, 8);
  geometries.push(toeGeo);
  for (let i = 0; i < 4; i++) {
    const toe = new THREE.Mesh(toeGeo, materials.skin);
    const tx = (i - 1.5) * 0.012 * s;
    toe.position.set(tx, -0.043, 0.098 - i * 0.002);
    shoe.add(toe);
  }

  // Pink heel cup + ankle strap + front foot strap + brass buckle
  const heelGeo = new THREE.CylinderGeometry(0.034, 0.035, 0.04, 16, 1, false, Math.PI * 0.55, Math.PI * 0.9);
  const ankleStrapGeo = new THREE.TorusGeometry(0.033, 0.0055, 8, 20);
  ankleStrapGeo.rotateX(Math.PI / 2);
  const toeStrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.034, -0.046, 0.062),
    new THREE.Vector3(0, -0.022, 0.068),
    new THREE.Vector3(0.034, -0.046, 0.062),
  ]);
  const toeStrapGeo = new THREE.TubeGeometry(toeStrapCurve, 12, 0.006, 8, false);
  const buckleGeo = new THREE.BoxGeometry(0.007, 0.011, 0.011);
  geometries.push(heelGeo, ankleStrapGeo, toeStrapGeo, buckleGeo);

  const heelCup = new THREE.Mesh(heelGeo, materials.sneakerMain);
  heelCup.position.set(0, -0.032, -0.012);
  shoe.add(heelCup);

  const ankleStrap = new THREE.Mesh(ankleStrapGeo, materials.sneakerMain);
  ankleStrap.position.set(0, -0.014, -0.006);
  shoe.add(ankleStrap);

  shoe.add(new THREE.Mesh(toeStrapGeo, materials.sneakerMain));

  const buckle = new THREE.Mesh(buckleGeo, materials.brass);
  buckle.position.set(s * 0.034, -0.014, -0.006);
  shoe.add(buckle);

  return shoe;
}

function createChildGirlHand(
  materials: GirlMaterialLibrary,
  isLeft: boolean,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const hand = new THREE.Group();
  const s = isLeft ? 1 : -1;

  const palmGeo = new THREE.SphereGeometry(0.024, 14, 12);
  palmGeo.scale(0.9, 1.12, 0.58);
  geometries.push(palmGeo);

  const palm = new THREE.Mesh(palmGeo, materials.skin);
  palm.position.y = -0.023;
  hand.add(palm);

  const thumbGeo = new THREE.CapsuleGeometry(0.0068, 0.022, 6, 8);
  geometries.push(thumbGeo);
  const thumb = new THREE.Mesh(thumbGeo, materials.skin);
  thumb.position.set(-s * 0.02, -0.022, 0.01);
  thumb.rotation.z = -s * 0.54;
  thumb.rotation.x = 0.25;
  hand.add(thumb);

  const fingerX = [-0.014, -0.0045, 0.0045, 0.014];
  const fingerL = [0.024, 0.028, 0.025, 0.019];
  const fingerR = [0.0056, 0.0058, 0.0054, 0.0046];

  for (let i = 0; i < 4; i++) {
    const fGeo = new THREE.CapsuleGeometry(fingerR[i], fingerL[i], 6, 8);
    geometries.push(fGeo);
    const finger = new THREE.Mesh(fGeo, materials.skin);
    finger.position.set(fingerX[i] * s, -0.048 - fingerL[i] * 0.3, 0.004);
    finger.rotation.x = 0.22;
    hand.add(finger);
  }

  return hand;
}

export function buildGirlModel(materials: GirlMaterialLibrary): GirlRig {
  const geometries: THREE.BufferGeometry[] = [];
  const root = new THREE.Group();
  root.name = 'GirlRoot';

  // --- HIPS & PLEATED FLORAL SUNDRESS SKIRT (y = 0.46 -> total height ~1.12m) ---
  const hips = new THREE.Group();
  hips.position.set(0, 0.46, 0);
  root.add(hips);

  const pelvisGeo = new THREE.SphereGeometry(0.088, 20, 14);
  pelvisGeo.scale(1.06, 0.8, 0.84);
  geometries.push(pelvisGeo);
  hips.add(new THREE.Mesh(pelvisGeo, materials.leggings));

  // Flared pleated floral sundress skirt
  const skirtProfile = [
    new THREE.Vector2(0.086, 0.05),
    new THREE.Vector2(0.104, 0.01),
    new THREE.Vector2(0.145, -0.095),
    new THREE.Vector2(0.18, -0.21),
    new THREE.Vector2(0.172, -0.218),
    new THREE.Vector2(0.135, -0.105),
  ];
  const skirtGeo = new THREE.LatheGeometry(skirtProfile, 48);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.04) {
      const ang = Math.atan2(z, x);
      const flareFactor = THREE.MathUtils.clamp((0.05 - y) / 0.26, 0, 1);
      const pleat = Math.sin(ang * 14) * 0.012 * flareFactor;
      const nr = r + pleat;
      sPos.setX(i, Math.cos(ang) * nr);
      sPos.setZ(i, Math.sin(ang) * nr * 0.88);
    }
  }
  skirtGeo.computeVertexNormals();
  geometries.push(skirtGeo);
  hips.add(new THREE.Mesh(skirtGeo, materials.skirt));

  // --- TORSO (Floral Sundress Bodice + Open-Front Pink Knit Cardigan) ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.03, 0);
  hips.add(torso);

  // Floral sundress bodice inside
  const bodiceProfile = [
    new THREE.Vector2(0.0, 0.015),
    new THREE.Vector2(0.092, 0.02),
    new THREE.Vector2(0.094, 0.11),
    new THREE.Vector2(0.102, 0.2),
    new THREE.Vector2(0.098, 0.255),
    new THREE.Vector2(0.072, 0.278),
    new THREE.Vector2(0.052, 0.295),
    new THREE.Vector2(0.0, 0.298),
  ];
  const bodiceGeo = new THREE.LatheGeometry(bodiceProfile, 26);
  bodiceGeo.scale(1.08, 1.0, 0.8);
  geometries.push(bodiceGeo);
  torso.add(new THREE.Mesh(bodiceGeo, materials.blouse));

  // Open-front pink knit cardigan wrapping sides & back, leaving floral front visible!
  const cardiganGeo = new THREE.CylinderGeometry(
    0.108,
    0.105,
    0.25,
    28,
    1,
    false,
    Math.PI * 0.22,
    Math.PI * 1.56,
  );
  cardiganGeo.scale(1.1, 1.0, 0.84);
  geometries.push(cardiganGeo);
  const cardiganShell = new THREE.Mesh(cardiganGeo, materials.cardigan);
  cardiganShell.position.y = 0.155;
  torso.add(cardiganShell);

  // Knit cardigan front trim edges (left and right lapels)
  const lapelGeo = new THREE.BoxGeometry(0.02, 0.245, 0.022);
  geometries.push(lapelGeo);
  for (const sx of [-1, 1]) {
    const lapel = new THREE.Mesh(lapelGeo, materials.cardigan);
    lapel.position.set(sx * 0.058, 0.155, 0.076);
    lapel.rotation.y = sx * 0.38;
    torso.add(lapel);
  }

  // --- NECK & EXPRESSIVE ANIMATED GIRL HEAD ---
  const neck = new THREE.Group();
  neck.position.set(0, 0.29, 0.004);
  torso.add(neck);

  const neckGeo = new THREE.CylinderGeometry(0.035, 0.04, 0.06, 20);
  geometries.push(neckGeo);
  const neckMesh = new THREE.Mesh(neckGeo, materials.skinShadowed);
  neckMesh.position.y = 0.026;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.052, 0.004);
  neck.add(head);

  const headGeo = createStylizedGirlHeadGeometry();
  geometries.push(headGeo);
  const headMesh = new THREE.Mesh(headGeo, materials.skin);
  headMesh.position.set(0, 0.128, 0);
  headMesh.rotation.y = -Math.PI / 2;
  head.add(headMesh);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.023, 14, 12);
  earGeo.scale(0.46, 1.12, 0.7);
  geometries.push(earGeo);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, materials.skin);
    ear.position.set(sx * 0.114, 0.12, -0.005);
    ear.rotation.z = -sx * 0.14;
    ear.rotation.y = sx * 0.22;
    head.add(ear);
  }

  // Cute upturned button nose
  const noseGeo = new THREE.SphereGeometry(0.014, 16, 14);
  noseGeo.scale(1.04, 0.84, 1.1);
  geometries.push(noseGeo);
  const noseTip = new THREE.Mesh(noseGeo, materials.skin);
  noseTip.position.set(0, 0.112, 0.118);
  head.add(noseTip);

  // Big Expressive Warm Brown Eyes with Curved Lashes & Catchlights
  const scleraGeo = new THREE.SphereGeometry(0.0245, 22, 18);
  scleraGeo.scale(1.02, 1.08, 0.84);
  const irisGeo = new THREE.SphereGeometry(0.0145, 18, 14);
  irisGeo.scale(1.0, 1.04, 0.54);
  const pupilGeo = new THREE.SphereGeometry(0.0072, 12, 10);
  pupilGeo.scale(1, 1, 0.5);
  const catchlightGeo = new THREE.SphereGeometry(0.0036, 8, 8);
  const eyelidGeo = new THREE.SphereGeometry(0.0262, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
  eyelidGeo.scale(1.03, 1.05, 0.92);

  const lashCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.022, 0.005, 0.008),
    new THREE.Vector3(0, 0.0165, 0.0185),
    new THREE.Vector3(0.024, 0.008, 0.007),
  ]);
  const lashGeo = new THREE.TubeGeometry(lashCurve, 12, 0.0028, 6, false);

  geometries.push(scleraGeo, irisGeo, pupilGeo, catchlightGeo, eyelidGeo, lashGeo);

  const makeEye = (sx: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(sx * 0.042, 0.138, 0.094);
    eyeGroup.rotation.y = sx * 0.16;
    head.add(eyeGroup);

    eyeGroup.add(new THREE.Mesh(scleraGeo, materials.sclera));

    const irisGroup = new THREE.Group();
    irisGroup.position.set(0, 0, 0.014);
    eyeGroup.add(irisGroup);

    const irisMesh = new THREE.Mesh(irisGeo, materials.iris);
    irisMesh.rotation.y = -Math.PI / 2;
    irisGroup.add(irisMesh);

    const pupilMesh = new THREE.Mesh(pupilGeo, materials.pupil);
    pupilMesh.position.set(0, 0, 0.0068);
    irisGroup.add(pupilMesh);

    const catchlight = new THREE.Mesh(catchlightGeo, materials.sclera);
    catchlight.position.set(0.0046, 0.0052, 0.0096);
    irisGroup.add(catchlight);

    const eyelid = new THREE.Mesh(eyelidGeo, materials.skin);
    eyelid.rotation.x = -Math.PI * 0.42;
    eyeGroup.add(eyelid);

    const lash = new THREE.Mesh(lashGeo, materials.pupil);
    if (sx < 0) lash.scale.x = -1;
    eyeGroup.add(lash);

    return { irisGroup, eyelid };
  };

  const leftEye = makeEye(1);
  const rightEye = makeEye(-1);

  // Expressive Arched Blonde-Brown Eyebrows
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, -0.003, -0.002),
    new THREE.Vector3(-0.002, 0.0055, 0.004),
    new THREE.Vector3(0.02, -0.002, -0.002),
  ]);
  const browGeo = new THREE.TubeGeometry(browCurve, 12, 0.0042, 8, false);
  geometries.push(browGeo);

  const browL = new THREE.Mesh(browGeo, materials.hair);
  browL.position.set(0.042, 0.18, 0.101);
  browL.rotation.y = 0.18;
  head.add(browL);

  const browR = new THREE.Mesh(browGeo, materials.hair);
  browR.position.set(-0.042, 0.18, 0.101);
  browR.rotation.y = -0.18;
  head.add(browR);

  // Joyful Open Grin (Curved rosy lips + mouth cavity + bright upper teeth)
  const mouthCavityGeo = new THREE.SphereGeometry(0.026, 16, 12);
  mouthCavityGeo.scale(1.18, 0.62, 0.55);
  const teethGeo = new THREE.CylinderGeometry(0.024, 0.022, 0.01, 16, 1, false, -Math.PI * 0.38, Math.PI * 0.76);
  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.033, 0.007, -0.01),
    new THREE.Vector3(-0.014, 0.003, 0.002),
    new THREE.Vector3(0, 0.002, 0.005),
    new THREE.Vector3(0.014, 0.003, 0.002),
    new THREE.Vector3(0.033, 0.007, -0.01),
  ]);
  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.031, 0.005, -0.009),
    new THREE.Vector3(-0.013, -0.014, 0.001),
    new THREE.Vector3(0.013, -0.014, 0.001),
    new THREE.Vector3(0.031, 0.005, -0.009),
  ]);
  const upperLipGeo = new THREE.TubeGeometry(upperLipCurve, 18, 0.0042, 8, false);
  const lowerLipGeo = new THREE.TubeGeometry(lowerLipCurve, 18, 0.0048, 8, false);
  geometries.push(mouthCavityGeo, teethGeo, upperLipGeo, lowerLipGeo);

  const mouthCavity = new THREE.Mesh(mouthCavityGeo, materials.mouthInner);
  mouthCavity.position.set(0, 0.072, 0.1);
  head.add(mouthCavity);

  const upperTeeth = new THREE.Mesh(teethGeo, materials.teeth);
  upperTeeth.position.set(0, 0.075, 0.089);
  head.add(upperTeeth);

  const mouth = new THREE.Mesh(upperLipGeo, materials.lip);
  mouth.position.set(0, 0.078, 0.108);
  head.add(mouth);

  const lowerLip = new THREE.Mesh(lowerLipGeo, materials.lip);
  lowerLip.position.set(0, 0.074, 0.106);
  head.add(lowerLip);

  // --- GOLDEN BLONDE HAIR WITH CENTER PART, CROWN BRAID BEADS & DUAL BRAIDED PIGTAILS ---
  const hairCapGeo = new THREE.SphereGeometry(0.123, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.64);
  hairCapGeo.scale(0.98, 1.07, 1.04);
  const hairBackGeo = new THREE.SphereGeometry(0.118, 24, 18);
  hairBackGeo.scale(0.98, 0.96, 1.02);
  geometries.push(hairCapGeo, hairBackGeo);

  const hairCap = new THREE.Mesh(hairCapGeo, materials.hair);
  hairCap.position.set(0, 0.14, -0.008);
  hairCap.rotation.x = -0.26;
  head.add(hairCap);

  const hairBack = new THREE.Mesh(hairBackGeo, materials.hair);
  hairBack.position.set(0, 0.132, -0.02);
  head.add(hairBack);

  // Center-parted front sweeping bangs + crown braid ridges
  const bangSpecs: Array<[number[], number[], number[], number]> = [
    [[0.002, 0.252, 0.02], [-0.062, 0.228, 0.062], [-0.112, 0.145, 0.032], 0.024],
    [[-0.002, 0.252, 0.02], [0.062, 0.228, 0.062], [0.112, 0.145, 0.032], 0.024],
    [[0.015, 0.242, 0.035], [0.078, 0.21, 0.058], [0.118, 0.12, 0.015], 0.018],
    [[-0.015, 0.242, 0.035], [-0.078, 0.21, 0.058], [-0.118, 0.12, 0.015], 0.018],
  ];
  for (const [p0, p1, p2, rad] of bangSpecs) {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...p0),
      new THREE.Vector3(...p1),
      new THREE.Vector3(...p2),
    ]);
    const g = new THREE.TubeGeometry(c, 14, rad, 8, false);
    geometries.push(g);
    head.add(new THREE.Mesh(g, materials.hair));
  }

  // Colorful little beads nestled along the top crown braids (just like the reference!)
  const beadGeo = new THREE.SphereGeometry(0.0095, 10, 10);
  geometries.push(beadGeo);
  const beadPlacements: Array<[number, number, number, THREE.Material]> = [
    [-0.048, 0.245, 0.045, materials.beadPink],
    [-0.088, 0.218, 0.026, materials.beadYellow],
    [-0.11, 0.184, 0.008, materials.beadTeal],
    [0.048, 0.245, 0.045, materials.beadYellow],
    [0.088, 0.218, 0.026, materials.beadTeal],
    [0.11, 0.184, 0.008, materials.beadPink],
  ];
  for (const [bx, by, bz, bMat] of beadPlacements) {
    const bead = new THREE.Mesh(beadGeo, bMat);
    bead.position.set(bx, by, bz);
    head.add(bead);
  }

  // Dual Braided Pigtails resting forward over shoulders!
  const braidLinkGeo = new THREE.SphereGeometry(0.021, 12, 10);
  braidLinkGeo.scale(1.05, 0.92, 0.9);
  const hairTieGeo = new THREE.TorusGeometry(0.017, 0.0065, 10, 16);
  const tailTipGeo = new THREE.ConeGeometry(0.016, 0.048, 12);
  geometries.push(braidLinkGeo, hairTieGeo, tailTipGeo);

  const buildBraidedPigtail = (sx: number) => {
    const tailPivot = new THREE.Group();
    tailPivot.position.set(sx * 0.108, 0.128, -0.018);
    head.add(tailPivot);

    // Alternating left-right overlapping braid links descending forward over shoulder
    const segments = 9;
    for (let i = 0; i < segments; i++) {
      const t = i / (segments - 1);
      const y = -i * 0.025;
      const z = Math.sin(t * Math.PI * 0.7) * 0.056;
      const x = sx * (0.015 + Math.sin(t * Math.PI * 0.5) * 0.016) + (i % 2 === 0 ? 0.008 : -0.008);
      const link = new THREE.Mesh(braidLinkGeo, materials.hair);
      const sc = 1.0 - t * 0.24;
      link.scale.setScalar(sc);
      link.position.set(x, y, z);
      tailPivot.add(link);
    }

    // Bright pink/teal hair tie near the bottom of each braid
    const tie = new THREE.Mesh(hairTieGeo, sx > 0 ? materials.beadTeal : materials.beadPink);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(sx * 0.028, -0.215, 0.044);
    tailPivot.add(tie);

    // Tapered fluffy tassel tip
    const tip = new THREE.Mesh(tailTipGeo, materials.hair);
    tip.rotation.x = Math.PI;
    tip.position.set(sx * 0.028, -0.242, 0.044);
    tailPivot.add(tip);

    return tailPivot;
  };

  const leftHairTail = buildBraidedPigtail(1);
  const rightHairTail = buildBraidedPigtail(-1);

  // --- OPTIONAL HEADWEAR (proportioned to animated head) ---
  // 1. Artist Beret
  const beretGroup = new THREE.Group();
  beretGroup.position.set(0.015, 0.22, -0.008);
  beretGroup.rotation.z = -0.18;
  beretGroup.rotation.x = -0.1;
  head.add(beretGroup);

  const beretProfile = [
    new THREE.Vector2(0.11, -0.006),
    new THREE.Vector2(0.148, 0.018),
    new THREE.Vector2(0.154, 0.044),
    new THREE.Vector2(0.105, 0.068),
    new THREE.Vector2(0.0, 0.074),
  ];
  const beretGeo = new THREE.LatheGeometry(beretProfile, 28);
  beretGeo.scale(1.0, 1, 1.08);
  const stemGeo = new THREE.CylinderGeometry(0.006, 0.007, 0.025, 8);
  geometries.push(beretGeo, stemGeo);

  beretGroup.add(new THREE.Mesh(beretGeo, materials.beretPrimary));
  const beretStem = new THREE.Mesh(stemGeo, materials.beretPrimary);
  beretStem.position.y = 0.08;
  beretStem.rotation.z = 0.15;
  beretGroup.add(beretStem);

  // 2. Cream & Gold Headphones
  const headphonesGroup = new THREE.Group();
  headphonesGroup.position.set(0, 0.132, -0.006);
  head.add(headphonesGroup);

  const bandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.124, 0.005, 0),
    new THREE.Vector3(-0.112, 0.115, 0),
    new THREE.Vector3(0, 0.16, 0),
    new THREE.Vector3(0.112, 0.115, 0),
    new THREE.Vector3(0.124, 0.005, 0),
  ]);
  const bandGeo = new THREE.TubeGeometry(bandCurve, 28, 0.011, 10, false);
  bandGeo.scale(1, 1, 1.3);
  const earcupGeo = new THREE.CylinderGeometry(0.04, 0.036, 0.024, 22);
  earcupGeo.rotateZ(Math.PI / 2);
  const cushionGeo = new THREE.TorusGeometry(0.031, 0.01, 12, 22);
  cushionGeo.rotateY(Math.PI / 2);
  const yokeGeo = new THREE.CylinderGeometry(0.0048, 0.0048, 0.024, 10);
  geometries.push(bandGeo, earcupGeo, cushionGeo, yokeGeo);

  headphonesGroup.add(new THREE.Mesh(bandGeo, materials.headphoneShell));
  for (const sx of [-1, 1]) {
    const cup = new THREE.Mesh(earcupGeo, materials.headphoneShell);
    cup.position.set(sx * 0.132, -0.006, -0.005);
    headphonesGroup.add(cup);

    const cushion = new THREE.Mesh(cushionGeo, materials.headphonePad);
    cushion.position.set(sx * 0.12, -0.006, -0.005);
    headphonesGroup.add(cushion);

    const yoke = new THREE.Mesh(yokeGeo, materials.headphoneMetal);
    yoke.position.set(sx * 0.128, 0.018, -0.005);
    headphonesGroup.add(yoke);
  }

  // 3. Cozy Beanie
  const beanieGroup = new THREE.Group();
  beanieGroup.position.set(0, 0.17, -0.01);
  beanieGroup.rotation.x = -0.18;
  head.add(beanieGroup);

  const beanieProfile = [
    new THREE.Vector2(0.128, -0.007),
    new THREE.Vector2(0.132, 0.026),
    new THREE.Vector2(0.118, 0.08),
    new THREE.Vector2(0.075, 0.132),
    new THREE.Vector2(0.0, 0.146),
  ];
  const beanieGeo = new THREE.LatheGeometry(beanieProfile, 28);
  beanieGeo.scale(0.98, 1, 1.06);
  const cuffGeo = new THREE.TorusGeometry(0.124, 0.015, 12, 28);
  cuffGeo.rotateX(Math.PI / 2);
  cuffGeo.scale(0.98, 1.06, 1.0);
  const pomGeo = new THREE.SphereGeometry(0.024, 14, 12);
  geometries.push(beanieGeo, cuffGeo, pomGeo);

  beanieGroup.add(new THREE.Mesh(beanieGeo, materials.beretPrimary));
  const beanieCuff = new THREE.Mesh(cuffGeo, materials.cardiganTrim);
  beanieCuff.position.y = 0.01;
  beanieGroup.add(beanieCuff);
  const pom = new THREE.Mesh(pomGeo, materials.cardiganTrim);
  pom.position.set(0, 0.16, -0.006);
  beanieGroup.add(pom);

  // --- PINK CARDIGAN ARMS (3/4 sleeves + bare forearms + bracelet + dangling pastel beach ball!) ---
  const buildArm = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.124, 0.258, 0);
    torso.add(shoulder);

    const capSGeo = new THREE.SphereGeometry(0.036, 14, 12);
    const upperSleeveGeo = new THREE.CapsuleGeometry(0.031, 0.11, 8, 14);
    const elbowJointGeo = new THREE.SphereGeometry(0.028, 12, 10);
    const lowerSleeveGeo = new THREE.CylinderGeometry(0.029, 0.031, 0.055, 14);
    const cuffGeo = new THREE.TorusGeometry(0.031, 0.0065, 8, 16);
    cuffGeo.rotateX(Math.PI / 2);
    const forearmSkinGeo = new THREE.CapsuleGeometry(0.022, 0.075, 8, 14);
    geometries.push(capSGeo, upperSleeveGeo, elbowJointGeo, lowerSleeveGeo, cuffGeo, forearmSkinGeo);

    shoulder.add(new THREE.Mesh(capSGeo, materials.cardigan));

    const upperSleeve = new THREE.Mesh(upperSleeveGeo, materials.cardigan);
    upperSleeve.position.y = -0.07;
    shoulder.add(upperSleeve);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.155, 0);
    shoulder.add(elbow);

    elbow.add(new THREE.Mesh(elbowJointGeo, materials.cardigan));

    const lowerSleeve = new THREE.Mesh(lowerSleeveGeo, materials.cardigan);
    lowerSleeve.position.y = -0.026;
    elbow.add(lowerSleeve);

    const sleeveCuff = new THREE.Mesh(cuffGeo, materials.cardiganTrim);
    sleeveCuff.position.y = -0.055;
    elbow.add(sleeveCuff);

    const forearmSkin = new THREE.Mesh(forearmSkinGeo, materials.skin);
    forearmSkin.position.y = -0.095;
    elbow.add(forearmSkin);

    const hand = createChildGirlHand(materials, isLeft, geometries);
    hand.position.y = -0.145;
    elbow.add(hand);

    // Left arm extras: beaded pastel bracelet + cute hanging pastel beach ball!
    if (isLeft) {
      const bracBeadGeo = new THREE.SphereGeometry(0.0046, 8, 8);
      geometries.push(bracBeadGeo);
      const mats = [materials.beadPink, materials.beadTeal, materials.beadYellow];
      for (let b = 0; b < 8; b++) {
        const ang = (b / 8) * Math.PI * 2;
        const bead = new THREE.Mesh(bracBeadGeo, mats[b % mats.length]);
        bead.position.set(Math.cos(ang) * 0.025, -0.138, Math.sin(ang) * 0.025);
        elbow.add(bead);
      }

      // Thin string & lightweight pastel rainbow beach ball dangling by her left hand
      const cordGeo = new THREE.CylinderGeometry(0.0018, 0.0018, 0.14, 6);
      const ballGeo = new THREE.SphereGeometry(0.088, 24, 18);
      geometries.push(cordGeo, ballGeo);

      const cord = new THREE.Mesh(cordGeo, materials.rubberSole);
      cord.position.set(0.015, -0.24, 0.01);
      cord.rotation.z = 0.08;
      elbow.add(cord);

      const beachBall = new THREE.Mesh(ballGeo, materials.beachBall);
      beachBall.position.set(0.022, -0.35, 0.012);
      beachBall.rotation.set(0.3, 0.5, 0.15);
      elbow.add(beachBall);
    }

    return { shoulder, elbow };
  };

  const leftArm = buildArm(true);
  const rightArm = buildArm(false);

  // --- BARE LEGS & PINK STRAPPY SANDALS ---
  // Hips y=0.46 -> hip -0.02 (0.44) -> knee -0.17 (0.27) -> ankle -0.20 (0.07) -> sole bottom -0.07 (0.00)
  const buildLeg = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(sx * 0.062, -0.02, 0);
    hips.add(hip);

    const thighGeo = new THREE.CapsuleGeometry(0.038, 0.11, 8, 14);
    const kneeCapGeo = new THREE.SphereGeometry(0.034, 14, 12);
    const shinGeo = new THREE.CapsuleGeometry(0.03, 0.14, 8, 14);
    geometries.push(thighGeo, kneeCapGeo, shinGeo);

    const thigh = new THREE.Mesh(thighGeo, materials.skin);
    thigh.position.y = -0.085;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.17, 0);
    hip.add(knee);

    knee.add(new THREE.Mesh(kneeCapGeo, materials.skin));

    const shin = new THREE.Mesh(shinGeo, materials.skin);
    shin.position.y = -0.1;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.2, 0);
    knee.add(ankle);

    ankle.add(createStrappySandal(materials, isLeft, geometries));

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(true);
  const rightLeg = buildLeg(false);

  tagInteractable(root, 'girl');

  const setHeadwear = (style: GirlHeadwearStyle) => {
    beretGroup.visible = style === 'beret';
    headphonesGroup.visible = style === 'headphones';
    beanieGroup.visible = style === 'beanie';
  };

  setHeadwear('none');

  return {
    root,
    hips,
    torso,
    neck,
    head,
    eyelidL: leftEye.eyelid,
    eyelidR: rightEye.eyelid,
    pupilL: leftEye.irisGroup,
    pupilR: rightEye.irisGroup,
    browL,
    browR,
    mouth,
    leftHairTail,
    rightHairTail,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    beretGroup,
    headphonesGroup,
    beanieGroup,
    setHeadwear,
    dispose: () => {
      for (const g of geometries) g.dispose();
    },
  };
}
