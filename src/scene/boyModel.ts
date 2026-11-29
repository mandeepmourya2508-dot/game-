import * as THREE from 'three';
import { BoyMaterialLibrary } from './materials';
import { HeadwearStyle } from './types';

export interface BoyRig {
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
  hairFrontLocks: THREE.Group;
  capGroup: THREE.Group;
  headphonesGroup: THREE.Group;
  beanieGroup: THREE.Group;
  setHeadwear: (style: HeadwearStyle) => void;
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

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createStylizedBoyHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 52, 44);
  const pos = geo.attributes.position;
  const tmp = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    const nx = tmp.x;
    const ny = tmp.y;
    const nz = tmp.z;

    // Animated child cranium: rounded, full rosy cheeks, soft chin
    let x = nx * 0.118;
    let y = ny * 0.132;
    let z = nz * 0.118;

    // Back of cranium fullness
    if (nz < -0.15) {
      z -= 0.008 * (-nz);
    }

    // Soft orbital eye recesses
    for (const sx of [-1, 1]) {
      const dx = (nx - sx * 0.36) / 0.24;
      const dy = (ny - 0.05) / 0.16;
      const socket = Math.exp(-(dx * dx + dy * dy));
      if (nz > 0.45) {
        z -= 0.011 * socket;
      }
    }

    // Plump rosy animated cheeks
    for (const sx of [-1, 1]) {
      const dx = (nx - sx * 0.48) / 0.28;
      const dy = (ny + 0.18) / 0.2;
      const cheek = Math.exp(-(dx * dx + dy * dy));
      if (nz > 0.2) {
        z += 0.011 * cheek;
        x += sx * 0.007 * cheek;
      }
    }

    // Soft rounded child jawline & chin
    if (ny < -0.12) {
      const t = Math.min(1, (-ny - 0.12) / 0.84);
      x *= 1 - t * 0.28;
      z *= 1 - t * 0.12;

      const chinMask =
        Math.exp(-Math.pow(nx / 0.3, 2)) * Math.exp(-Math.pow((ny + 0.7) / 0.22, 2));
      if (nz > 0.35) {
        z += 0.012 * chinMask;
        y -= 0.004 * chinMask;
      }

      if (ny < -0.72 && nz < 0.38) {
        y += 0.014 * Math.min(1, (-ny - 0.72) / 0.28);
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createCanvasSneaker(
  materials: BoyMaterialLibrary,
  isLeft: boolean,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const shoe = new THREE.Group();
  const s = isLeft ? 1 : -1;

  // Rubber sole (bottom sits flush at y = -0.07)
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.042, -0.056);
  soleShape.bezierCurveTo(-0.048, -0.005, -0.046, 0.072, -0.036, 0.118);
  soleShape.bezierCurveTo(-0.02, 0.144, 0.02, 0.144, 0.036, 0.118);
  soleShape.bezierCurveTo(0.046, 0.072, 0.048, -0.005, 0.042, -0.056);
  soleShape.bezierCurveTo(0.03, -0.076, -0.03, -0.076, -0.042, -0.056);

  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 16,
  });
  soleGeo.rotateX(-Math.PI / 2);
  geometries.push(soleGeo);
  const soleMesh = new THREE.Mesh(soleGeo, materials.rubberSole);
  soleMesh.position.y = -0.066; // bottom including 0.004 bevel = -0.070
  shoe.add(soleMesh);

  // Canvas upper
  const upperGeo = new THREE.CapsuleGeometry(0.039, 0.082, 10, 18);
  upperGeo.rotateX(Math.PI / 2);
  upperGeo.scale(1.0, 0.78, 1.12);
  geometries.push(upperGeo);
  const upperMesh = new THREE.Mesh(upperGeo, materials.sneakerMain);
  upperMesh.position.set(0, -0.032, 0.02);
  shoe.add(upperMesh);

  // Ankle collar
  const collarGeo = new THREE.CylinderGeometry(0.039, 0.041, 0.036, 18);
  geometries.push(collarGeo);
  const collarMesh = new THREE.Mesh(collarGeo, materials.sneakerMain);
  collarMesh.position.set(0, -0.012, -0.014);
  shoe.add(collarMesh);

  // Classic white rubber toe cap
  const toeGeo = new THREE.SphereGeometry(0.039, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
  toeGeo.scale(1.0, 0.64, 1.06);
  geometries.push(toeGeo);
  const toeMesh = new THREE.Mesh(toeGeo, materials.rubberSole);
  toeMesh.position.set(0, -0.039, 0.094);
  shoe.add(toeMesh);

  // Tongue & crisp white laces
  const tongueGeo = new THREE.BoxGeometry(0.042, 0.04, 0.011);
  geometries.push(tongueGeo);
  const tongueMesh = new THREE.Mesh(tongueGeo, materials.sneakerMain);
  tongueMesh.position.set(0, -0.01, 0.022);
  tongueMesh.rotation.x = -0.55;
  shoe.add(tongueMesh);

  for (let i = 0; i < 4; i++) {
    const zPos = 0.034 + i * 0.015;
    const yPos = -0.018 - i * 0.0055;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.024, yPos, zPos),
      new THREE.Vector3(0, yPos + 0.0055, zPos + 0.003),
      new THREE.Vector3(0.024, yPos, zPos),
    ]);
    const laceGeo = new THREE.TubeGeometry(curve, 10, 0.0032, 6, false);
    geometries.push(laceGeo);
    shoe.add(new THREE.Mesh(laceGeo, materials.sneakerAccent));
  }

  // Side accent trim
  const stripeGeo = new THREE.BoxGeometry(0.007, 0.01, 0.068);
  geometries.push(stripeGeo);
  const stripe = new THREE.Mesh(stripeGeo, materials.sneakerAccent);
  stripe.position.set(s * 0.038, -0.032, 0.014);
  stripe.rotation.x = -0.12;
  shoe.add(stripe);

  return shoe;
}

function createChildHand(
  materials: BoyMaterialLibrary,
  isLeft: boolean,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const hand = new THREE.Group();
  const s = isLeft ? 1 : -1;

  const palmGeo = new THREE.SphereGeometry(0.026, 14, 12);
  palmGeo.scale(0.92, 1.15, 0.6);
  geometries.push(palmGeo);

  const palm = new THREE.Mesh(palmGeo, materials.skin);
  palm.position.y = -0.025;
  hand.add(palm);

  const thumbGeo = new THREE.CapsuleGeometry(0.0075, 0.024, 6, 8);
  geometries.push(thumbGeo);
  const thumb = new THREE.Mesh(thumbGeo, materials.skin);
  thumb.position.set(-s * 0.022, -0.024, 0.011);
  thumb.rotation.z = -s * 0.56;
  thumb.rotation.x = 0.25;
  hand.add(thumb);

  const fingerX = [-0.015, -0.005, 0.005, 0.015];
  const fingerL = [0.026, 0.03, 0.027, 0.021];
  const fingerR = [0.0062, 0.0064, 0.006, 0.0052];

  for (let i = 0; i < 4; i++) {
    const fGeo = new THREE.CapsuleGeometry(fingerR[i], fingerL[i], 6, 8);
    geometries.push(fGeo);
    const finger = new THREE.Mesh(fGeo, materials.skin);
    finger.position.set(fingerX[i] * s, -0.052 - fingerL[i] * 0.3, 0.004);
    finger.rotation.x = 0.22;
    hand.add(finger);
  }

  return hand;
}

export function buildBoyModel(materials: BoyMaterialLibrary): BoyRig {
  const geometries: THREE.BufferGeometry[] = [];
  const root = new THREE.Group();
  root.name = 'BoyRoot';

  // --- HIPS / KHAKI CARGO SHORTS (y = 0.48 -> exact grounded height ~1.16m) ---
  const hips = new THREE.Group();
  hips.position.set(0, 0.48, 0);
  root.add(hips);

  const pelvisGeo = new THREE.CylinderGeometry(0.098, 0.112, 0.11, 24);
  pelvisGeo.scale(1.12, 1, 0.84);
  geometries.push(pelvisGeo);
  const pelvis = new THREE.Mesh(pelvisGeo, materials.pants);
  pelvis.position.y = 0.012;
  hips.add(pelvis);

  // Subtle belt waistband & front button
  const waistGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.024, 24);
  waistGeo.scale(1.12, 1, 0.84);
  const buttonGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12);
  buttonGeo.rotateX(Math.PI / 2);
  geometries.push(waistGeo, buttonGeo);
  const waist = new THREE.Mesh(waistGeo, materials.pants);
  waist.position.y = 0.06;
  hips.add(waist);

  const flyBtn = new THREE.Mesh(buttonGeo, materials.brass);
  flyBtn.position.set(0, 0.058, 0.085);
  hips.add(flyBtn);

  // --- TORSO (Horizontal Striped T-Shirt) ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.03, 0);
  hips.add(torso);

  const torsoProfile = [
    new THREE.Vector2(0.0, 0.025),
    new THREE.Vector2(0.102, 0.03),
    new THREE.Vector2(0.104, 0.11),
    new THREE.Vector2(0.116, 0.21),
    new THREE.Vector2(0.118, 0.27),
    new THREE.Vector2(0.098, 0.305),
    new THREE.Vector2(0.056, 0.32),
    new THREE.Vector2(0.0, 0.322),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 28);
  torsoGeo.scale(1.12, 1.0, 0.82);
  geometries.push(torsoGeo);
  torso.add(new THREE.Mesh(torsoGeo, materials.shirt));

  // Cream crew-neck ribbing
  const collarGeo = new THREE.TorusGeometry(0.056, 0.011, 10, 24);
  collarGeo.rotateX(Math.PI / 2 + 0.14);
  collarGeo.scale(1.06, 1, 0.94);
  geometries.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, materials.jacketTrim);
  collar.position.set(0, 0.318, 0.004);
  torso.add(collar);

  // --- CHARCOAL GREY BACKPACK ---
  const backpackGroup = new THREE.Group();
  backpackGroup.position.set(0, 0.18, -0.098);
  torso.add(backpackGroup);

  const packShape = createRoundedRectShape(0.175, 0.23, 0.035);
  const packGeo = new THREE.ExtrudeGeometry(packShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  packGeo.translate(0, 0, -0.068);
  geometries.push(packGeo);
  backpackGroup.add(new THREE.Mesh(packGeo, materials.backpack));

  const frontPocketShape = createRoundedRectShape(0.13, 0.095, 0.02);
  const frontPocketGeo = new THREE.ExtrudeGeometry(frontPocketShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  frontPocketGeo.translate(0, 0, -0.024);
  geometries.push(frontPocketGeo);
  const frontPocket = new THREE.Mesh(frontPocketGeo, materials.backpack);
  frontPocket.position.set(0, -0.045, -0.078);
  backpackGroup.add(frontPocket);

  // Curved backpack straps over striped shirt shoulders
  for (const sx of [-1, 1]) {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.062, 0.095, 0.002),
      new THREE.Vector3(sx * 0.092, 0.135, 0.055),
      new THREE.Vector3(sx * 0.098, 0.03, 0.165),
      new THREE.Vector3(sx * 0.088, -0.08, 0.145),
      new THREE.Vector3(sx * 0.075, -0.105, 0.025),
    ]);
    const strapGeo = new THREE.TubeGeometry(strapCurve, 22, 0.012, 8, false);
    strapGeo.scale(1.18, 1, 0.52);
    geometries.push(strapGeo);
    backpackGroup.add(new THREE.Mesh(strapGeo, materials.backpack));
  }

  // --- NECK & EXPRESSIVE ANIMATED CHILD HEAD ---
  const neck = new THREE.Group();
  neck.position.set(0, 0.312, 0.004);
  torso.add(neck);

  const neckGeo = new THREE.CylinderGeometry(0.038, 0.044, 0.065, 20);
  geometries.push(neckGeo);
  const neckMesh = new THREE.Mesh(neckGeo, materials.skinShadowed);
  neckMesh.position.y = 0.028;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.055, 0.004);
  neck.add(head);

  const headGeo = createStylizedBoyHeadGeometry();
  geometries.push(headGeo);
  const headMesh = new THREE.Mesh(headGeo, materials.skin);
  headMesh.position.set(0, 0.132, 0);
  headMesh.rotation.y = -Math.PI / 2; // center uv seam at back so freckles & rosy cheeks sit on front
  head.add(headMesh);

  // Cute ears
  const earGeo = new THREE.SphereGeometry(0.026, 14, 12);
  earGeo.scale(0.48, 1.15, 0.72);
  const innerEarGeo = new THREE.SphereGeometry(0.015, 10, 10);
  innerEarGeo.scale(0.45, 0.9, 0.45);
  geometries.push(earGeo, innerEarGeo);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, materials.skin);
    ear.position.set(sx * 0.118, 0.125, -0.005);
    ear.rotation.z = -sx * 0.16;
    ear.rotation.y = sx * 0.22;
    head.add(ear);

    const innerEar = new THREE.Mesh(innerEarGeo, materials.skinShadowed);
    innerEar.position.set(sx * 0.122, 0.125, -0.001);
    head.add(innerEar);
  }

  // Cute upturned button nose
  const noseGeo = new THREE.SphereGeometry(0.016, 16, 14);
  noseGeo.scale(1.06, 0.85, 1.12);
  geometries.push(noseGeo);
  const noseTip = new THREE.Mesh(noseGeo, materials.skin);
  noseTip.position.set(0, 0.118, 0.123);
  head.add(noseTip);

  // Big Expressive Animated Eyes with Warm Brown Iris & Catchlight
  const scleraGeo = new THREE.SphereGeometry(0.0245, 22, 18);
  scleraGeo.scale(1.0, 1.06, 0.84);
  const irisGeo = new THREE.SphereGeometry(0.0145, 18, 14);
  irisGeo.scale(1.0, 1.04, 0.54);
  const pupilGeo = new THREE.SphereGeometry(0.0072, 12, 10);
  pupilGeo.scale(1, 1, 0.5);
  const catchlightGeo = new THREE.SphereGeometry(0.0036, 8, 8);
  const eyelidGeo = new THREE.SphereGeometry(0.0262, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
  eyelidGeo.scale(1.03, 1.05, 0.92);
  const upperRimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.022, 0.005, 0.008),
    new THREE.Vector3(0, 0.016, 0.018),
    new THREE.Vector3(0.022, 0.005, 0.008),
  ]);
  const upperRimGeo = new THREE.TubeGeometry(upperRimCurve, 12, 0.0026, 6, false);

  geometries.push(scleraGeo, irisGeo, pupilGeo, catchlightGeo, eyelidGeo, upperRimGeo);

  const makeEye = (sx: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(sx * 0.044, 0.145, 0.098);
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

    eyeGroup.add(new THREE.Mesh(upperRimGeo, materials.hair));

    return { irisGroup, eyelid };
  };

  const leftEye = makeEye(1);
  const rightEye = makeEye(-1);

  // Expressive Curved Eyebrows
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.022, -0.003, -0.002),
    new THREE.Vector3(-0.003, 0.005, 0.004),
    new THREE.Vector3(0.022, -0.002, -0.002),
  ]);
  const browGeo = new THREE.TubeGeometry(browCurve, 12, 0.005, 8, false);
  geometries.push(browGeo);

  const browL = new THREE.Mesh(browGeo, materials.hair);
  browL.position.set(0.044, 0.188, 0.105);
  browL.rotation.y = 0.18;
  head.add(browL);

  const browR = new THREE.Mesh(browGeo, materials.hair);
  browR.position.set(-0.044, 0.188, 0.105);
  browR.rotation.y = -0.18;
  head.add(browR);

  // Joyful Open Grin (Curved rosy lips + subtle dark mouth cavity + bright upper teeth)
  const mouthCavityGeo = new THREE.SphereGeometry(0.028, 16, 12);
  mouthCavityGeo.scale(1.2, 0.65, 0.55);
  const teethGeo = new THREE.CylinderGeometry(0.026, 0.024, 0.011, 16, 1, false, -Math.PI * 0.38, Math.PI * 0.76);
  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.036, 0.008, -0.01),
    new THREE.Vector3(-0.016, 0.003, 0.002),
    new THREE.Vector3(0, 0.002, 0.005),
    new THREE.Vector3(0.016, 0.003, 0.002),
    new THREE.Vector3(0.036, 0.008, -0.01),
  ]);
  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.034, 0.006, -0.009),
    new THREE.Vector3(-0.014, -0.015, 0.001),
    new THREE.Vector3(0.014, -0.015, 0.001),
    new THREE.Vector3(0.034, 0.006, -0.009),
  ]);
  const upperLipGeo = new THREE.TubeGeometry(upperLipCurve, 18, 0.0044, 8, false);
  const lowerLipGeo = new THREE.TubeGeometry(lowerLipCurve, 18, 0.005, 8, false);
  geometries.push(mouthCavityGeo, teethGeo, upperLipGeo, lowerLipGeo);

  const mouthCavity = new THREE.Mesh(mouthCavityGeo, materials.mouthInner);
  mouthCavity.position.set(0, 0.077, 0.104);
  head.add(mouthCavity);

  const upperTeeth = new THREE.Mesh(teethGeo, materials.teeth);
  upperTeeth.position.set(0, 0.08, 0.092);
  head.add(upperTeeth);

  const mouth = new THREE.Mesh(upperLipGeo, materials.lip);
  mouth.position.set(0, 0.083, 0.112);
  head.add(mouth);

  const lowerLip = new THREE.Mesh(lowerLipGeo, materials.lip);
  lowerLip.position.set(0, 0.079, 0.11);
  head.add(lowerLip);

  // --- TOUSLED MESSY CHESTNUT HAIR (matching reference boy!) ---
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  const hairCapGeo = new THREE.SphereGeometry(0.129, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62);
  hairCapGeo.scale(0.98, 1.08, 1.04);
  const hairBackGeo = new THREE.SphereGeometry(0.122, 24, 18);
  hairBackGeo.scale(0.98, 0.96, 1.02);
  geometries.push(hairCapGeo, hairBackGeo);

  const hairCap = new THREE.Mesh(hairCapGeo, materials.hair);
  hairCap.position.set(0, 0.146, -0.01);
  hairCap.rotation.x = -0.3;
  hairGroup.add(hairCap);

  const hairBack = new THREE.Mesh(hairBackGeo, materials.hair);
  hairBack.position.set(0, 0.14, -0.022);
  hairGroup.add(hairBack);

  const hairFrontLocks = new THREE.Group();
  hairGroup.add(hairFrontLocks);

  // Swept messy crown & forehead tufts
  const tuftSpecs: Array<[number[], number[], number[], number]> = [
    [[-0.02, 0.25, -0.02], [-0.045, 0.275, 0.04], [-0.075, 0.242, 0.09], 0.024],
    [[0.0, 0.26, -0.01], [0.02, 0.295, 0.045], [0.055, 0.255, 0.098], 0.026],
    [[0.03, 0.25, -0.02], [0.075, 0.275, 0.03], [0.105, 0.228, 0.068], 0.022],
    [[-0.05, 0.24, -0.01], [-0.092, 0.248, 0.03], [-0.114, 0.204, 0.055], 0.02],
    [[0.01, 0.268, 0.01], [0.01, 0.292, 0.06], [-0.022, 0.265, 0.106], 0.022],
    [[0.045, 0.23, 0.04], [0.085, 0.228, 0.06], [0.112, 0.185, 0.045], 0.018],
    [[-0.045, 0.23, 0.04], [-0.085, 0.225, 0.06], [-0.112, 0.18, 0.042], 0.018],
    [[0.0, 0.26, -0.05], [0.025, 0.29, -0.08], [0.045, 0.255, -0.115], 0.022],
  ];
  for (const [p0, p1, p2, rad] of tuftSpecs) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...p0),
      new THREE.Vector3(...p1),
      new THREE.Vector3(...p2),
    ]);
    const lockGeo = new THREE.TubeGeometry(curve, 14, rad, 8, false);
    geometries.push(lockGeo);
    hairFrontLocks.add(new THREE.Mesh(lockGeo, materials.hair));
  }

  // Soft sideburns framing ears
  const sideburnGeo = new THREE.CapsuleGeometry(0.013, 0.032, 6, 8);
  geometries.push(sideburnGeo);
  for (const sx of [-1, 1]) {
    const sb = new THREE.Mesh(sideburnGeo, materials.hair);
    sb.position.set(sx * 0.112, 0.155, 0.018);
    sb.rotation.x = 0.18;
    hairGroup.add(sb);
  }

  // --- OPTIONAL HEADWEAR (proportioned to animated head) ---
  // 1. Baseball Cap
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.185, -0.008);
  capGroup.rotation.x = -0.15;
  head.add(capGroup);

  const capDomeGeo = new THREE.SphereGeometry(0.132, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
  capDomeGeo.scale(0.98, 0.94, 1.06);
  const capButtonGeo = new THREE.SphereGeometry(0.012, 10, 8);
  capButtonGeo.scale(1, 0.65, 1);
  geometries.push(capDomeGeo, capButtonGeo);
  capGroup.add(new THREE.Mesh(capDomeGeo, materials.capPrimary));
  const capButton = new THREE.Mesh(capButtonGeo, materials.capAccent);
  capButton.position.y = 0.124;
  capGroup.add(capButton);

  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.105, 0);
  brimShape.bezierCurveTo(-0.1, 0.115, -0.056, 0.158, 0, 0.162);
  brimShape.bezierCurveTo(0.056, 0.158, 0.1, 0.115, 0.105, 0);
  brimShape.bezierCurveTo(0.048, 0.028, -0.048, 0.028, -0.105, 0);
  const brimGeo = new THREE.ExtrudeGeometry(brimShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  brimGeo.rotateX(Math.PI / 2 + 0.08);
  geometries.push(brimGeo);
  const brimMesh = new THREE.Mesh(brimGeo, materials.capAccent);
  brimMesh.position.set(0, 0.006, 0.082);
  capGroup.add(brimMesh);

  // 2. Over-Ear Headphones
  const headphonesGroup = new THREE.Group();
  headphonesGroup.position.set(0, 0.135, -0.006);
  head.add(headphonesGroup);

  const bandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.128, 0.005, 0),
    new THREE.Vector3(-0.115, 0.12, 0),
    new THREE.Vector3(0, 0.165, 0),
    new THREE.Vector3(0.115, 0.12, 0),
    new THREE.Vector3(0.128, 0.005, 0),
  ]);
  const bandGeo = new THREE.TubeGeometry(bandCurve, 28, 0.012, 10, false);
  bandGeo.scale(1, 1, 1.3);
  const earcupGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.025, 22);
  earcupGeo.rotateZ(Math.PI / 2);
  const cushionGeo = new THREE.TorusGeometry(0.033, 0.011, 12, 22);
  cushionGeo.rotateY(Math.PI / 2);
  const yokeGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.026, 10);
  geometries.push(bandGeo, earcupGeo, cushionGeo, yokeGeo);

  headphonesGroup.add(new THREE.Mesh(bandGeo, materials.headphoneShell));
  for (const sx of [-1, 1]) {
    const cup = new THREE.Mesh(earcupGeo, materials.headphoneShell);
    cup.position.set(sx * 0.136, -0.006, -0.005);
    headphonesGroup.add(cup);

    const cushion = new THREE.Mesh(cushionGeo, materials.headphonePad);
    cushion.position.set(sx * 0.124, -0.006, -0.005);
    headphonesGroup.add(cushion);

    const yoke = new THREE.Mesh(yokeGeo, materials.headphoneMetal);
    yoke.position.set(sx * 0.132, 0.018, -0.005);
    headphonesGroup.add(yoke);
  }

  // 3. Cozy Beanie
  const beanieGroup = new THREE.Group();
  beanieGroup.position.set(0, 0.175, -0.01);
  beanieGroup.rotation.x = -0.18;
  head.add(beanieGroup);

  const beanieProfile = [
    new THREE.Vector2(0.134, -0.008),
    new THREE.Vector2(0.137, 0.028),
    new THREE.Vector2(0.122, 0.085),
    new THREE.Vector2(0.078, 0.138),
    new THREE.Vector2(0.0, 0.154),
  ];
  const beanieGeo = new THREE.LatheGeometry(beanieProfile, 28);
  beanieGeo.scale(0.98, 1, 1.06);
  const cuffGeo = new THREE.TorusGeometry(0.13, 0.016, 12, 28);
  cuffGeo.rotateX(Math.PI / 2);
  cuffGeo.scale(0.98, 1.06, 1.0);
  const pomGeo = new THREE.SphereGeometry(0.026, 14, 12);
  geometries.push(beanieGeo, cuffGeo, pomGeo);

  beanieGroup.add(new THREE.Mesh(beanieGeo, materials.capPrimary));
  const beanieCuff = new THREE.Mesh(cuffGeo, materials.capAccent);
  beanieCuff.position.y = 0.01;
  beanieGroup.add(beanieCuff);
  const pom = new THREE.Mesh(pomGeo, materials.capAccent);
  pom.position.set(0, 0.168, -0.006);
  beanieGroup.add(pom);

  // --- SHORT-SLEEVE ARMS & EXPRESSIVE HANDS ---
  const buildArm = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.136, 0.275, 0);
    torso.add(shoulder);

    // Striped tee short sleeve
    const sleeveCapGeo = new THREE.SphereGeometry(0.044, 16, 14);
    const sleeveGeo = new THREE.CylinderGeometry(0.039, 0.042, 0.095, 18);
    const upperArmGeo = new THREE.CapsuleGeometry(0.027, 0.075, 8, 14);
    const elbowJointGeo = new THREE.SphereGeometry(0.026, 12, 10);
    const forearmGeo = new THREE.CapsuleGeometry(0.025, 0.125, 8, 14);
    geometries.push(sleeveCapGeo, sleeveGeo, upperArmGeo, elbowJointGeo, forearmGeo);

    shoulder.add(new THREE.Mesh(sleeveCapGeo, materials.shirt));

    const sleeve = new THREE.Mesh(sleeveGeo, materials.shirt);
    sleeve.position.y = -0.042;
    shoulder.add(sleeve);

    const upperSkin = new THREE.Mesh(upperArmGeo, materials.skin);
    upperSkin.position.y = -0.11;
    shoulder.add(upperSkin);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.165, 0);
    shoulder.add(elbow);

    elbow.add(new THREE.Mesh(elbowJointGeo, materials.skin));

    const forearm = new THREE.Mesh(forearmGeo, materials.skin);
    forearm.position.y = -0.075;
    elbow.add(forearm);

    const hand = createChildHand(materials, isLeft, geometries);
    hand.position.y = -0.15;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(true);
  const rightArm = buildArm(false);

  // --- KHAKI CARGO SHORTS, BARE KNEES, CREW SOCKS & CANVAS SNEAKERS ---
  // Hips y=0.48 -> hip -0.02 (0.46) -> knee -0.18 (0.28) -> ankle -0.21 (0.07) -> sole bottom -0.07 (0.00)
  const buildLeg = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(sx * 0.068, -0.02, 0);
    hips.add(hip);

    // Khaki shorts leg + stitched cargo pocket
    const shortLegGeo = new THREE.CylinderGeometry(0.062, 0.066, 0.14, 18);
    const shortCuffGeo = new THREE.TorusGeometry(0.064, 0.007, 8, 18);
    shortCuffGeo.rotateX(Math.PI / 2);
    const cargoPocketGeo = new THREE.BoxGeometry(0.018, 0.064, 0.056);
    const thighSkinGeo = new THREE.CapsuleGeometry(0.036, 0.045, 8, 14);
    const kneeCapGeo = new THREE.SphereGeometry(0.036, 14, 12);
    const shinSkinGeo = new THREE.CapsuleGeometry(0.033, 0.125, 8, 14);
    const sockGeo = new THREE.CylinderGeometry(0.034, 0.032, 0.055, 16);
    geometries.push(
      shortLegGeo,
      shortCuffGeo,
      cargoPocketGeo,
      thighSkinGeo,
      kneeCapGeo,
      shinSkinGeo,
      sockGeo,
    );

    const shortLeg = new THREE.Mesh(shortLegGeo, materials.pants);
    shortLeg.position.y = -0.065;
    hip.add(shortLeg);

    const shortCuff = new THREE.Mesh(shortCuffGeo, materials.pants);
    shortCuff.position.y = -0.135;
    hip.add(shortCuff);

    const cargoPocket = new THREE.Mesh(cargoPocketGeo, materials.pants);
    cargoPocket.position.set(sx * 0.06, -0.078, 0.004);
    hip.add(cargoPocket);

    const thighSkin = new THREE.Mesh(thighSkinGeo, materials.skin);
    thighSkin.position.y = -0.155;
    hip.add(thighSkin);

    const knee = new THREE.Group();
    knee.position.set(0, -0.18, 0);
    hip.add(knee);

    knee.add(new THREE.Mesh(kneeCapGeo, materials.skin));

    const shinSkin = new THREE.Mesh(shinSkinGeo, materials.skin);
    shinSkin.position.y = -0.085;
    knee.add(shinSkin);

    const sock = new THREE.Mesh(sockGeo, materials.socks);
    sock.position.y = -0.182;
    knee.add(sock);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.21, 0);
    knee.add(ankle);

    ankle.add(createCanvasSneaker(materials, isLeft, geometries));

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(true);
  const rightLeg = buildLeg(false);

  tagInteractable(root, 'boy');

  const setHeadwear = (style: HeadwearStyle) => {
    capGroup.visible = style === 'cap';
    headphonesGroup.visible = style === 'headphones';
    beanieGroup.visible = style === 'beanie';
    hairFrontLocks.scale.set(
      1,
      style === 'cap' || style === 'beanie' ? 0.56 : 1,
      style === 'cap' || style === 'beanie' ? 0.72 : 1,
    );
    hairFrontLocks.position.y = style === 'cap' || style === 'beanie' ? 0.095 : 0;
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
    hairFrontLocks,
    capGroup,
    headphonesGroup,
    beanieGroup,
    setHeadwear,
    dispose: () => {
      for (const g of geometries) g.dispose();
    },
  };
}
