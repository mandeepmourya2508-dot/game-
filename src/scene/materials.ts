import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import {
  GIRL_OUTFIT_PALETTES,
  GirlOutfitTheme,
  OUTFIT_PALETTES,
  OutfitTheme,
} from './types';

export interface BoyMaterialLibrary {
  skin: THREE.MeshPhysicalMaterial;
  skinShadowed: THREE.MeshStandardMaterial;
  lip: THREE.MeshPhysicalMaterial;
  mouthInner: THREE.MeshStandardMaterial;
  teeth: THREE.MeshStandardMaterial;
  hair: THREE.MeshPhysicalMaterial;
  sclera: THREE.MeshPhysicalMaterial;
  iris: THREE.MeshStandardMaterial;
  pupil: THREE.MeshPhysicalMaterial;
  jacket: THREE.MeshStandardMaterial;
  jacketTrim: THREE.MeshStandardMaterial;
  shirt: THREE.MeshStandardMaterial;
  pants: THREE.MeshStandardMaterial;
  beltLeather: THREE.MeshStandardMaterial;
  socks: THREE.MeshStandardMaterial;
  sneakerMain: THREE.MeshStandardMaterial;
  sneakerAccent: THREE.MeshStandardMaterial;
  rubberSole: THREE.MeshStandardMaterial;
  backpack: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  capPrimary: THREE.MeshStandardMaterial;
  capAccent: THREE.MeshStandardMaterial;
  headphoneShell: THREE.MeshPhysicalMaterial;
  headphonePad: THREE.MeshStandardMaterial;
  headphoneMetal: THREE.MeshStandardMaterial;
  applyOutfit: (theme: OutfitTheme) => void;
  dispose: () => void;
}

export function createBoyMaterials(
  textures: ProceduralTextureSet,
  initialOutfit: OutfitTheme,
): BoyMaterialLibrary {
  const palette = OUTFIT_PALETTES[initialOutfit];

  const skin = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.skinMap,
    bumpMap: textures.skinBump,
    bumpScale: 0.0009,
    roughness: 0.46,
    metalness: 0.0,
    sheen: 0.42,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xf7aa92),
    clearcoat: 0.06,
    clearcoatRoughness: 0.5,
  });

  const skinShadowed = new THREE.MeshStandardMaterial({
    color: 0xe3b18f,
    bumpMap: textures.skinBump,
    bumpScale: 0.0008,
    roughness: 0.52,
    metalness: 0.0,
  });

  const lip = new THREE.MeshPhysicalMaterial({
    color: 0xd4766c,
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.38,
  });

  const mouthInner = new THREE.MeshStandardMaterial({
    color: 0x6b2226,
    roughness: 0.72,
    metalness: 0.0,
  });

  const teeth = new THREE.MeshStandardMaterial({
    color: 0xfbf9f4,
    roughness: 0.25,
    metalness: 0.0,
  });

  const hair = new THREE.MeshPhysicalMaterial({
    color: 0x5c3620,
    map: textures.hairMap,
    bumpMap: textures.hairBump,
    bumpScale: 0.006,
    roughness: 0.54,
    metalness: 0.04,
    sheen: 0.42,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(0x96603e),
  });

  const sclera = new THREE.MeshPhysicalMaterial({
    color: 0xfaf8f2,
    roughness: 0.09,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  const iris = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.irisMap,
    roughness: 0.14,
    metalness: 0.04,
  });

  const pupil = new THREE.MeshPhysicalMaterial({
    color: 0x0b0c0f,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });

  const jacket = new THREE.MeshStandardMaterial({
    color: palette.jacket,
    bumpMap: textures.fabricBump,
    bumpScale: 0.004,
    roughness: 0.84,
    metalness: 0.02,
  });

  const jacketTrim = new THREE.MeshStandardMaterial({
    color: palette.jacketTrim,
    bumpMap: textures.fabricBump,
    bumpScale: 0.004,
    roughness: 0.88,
    metalness: 0.0,
  });

  const shirt = new THREE.MeshStandardMaterial({
    color: palette.shirt,
    map: textures.stripedTeeMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.004,
    roughness: 0.88,
    metalness: 0.0,
  });

  const pants = new THREE.MeshStandardMaterial({
    color: palette.pants,
    map: textures.denimMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.005,
    roughness: 0.86,
    metalness: 0.02,
  });

  const beltLeather = new THREE.MeshStandardMaterial({
    color: 0x4b3324,
    roughness: 0.48,
    metalness: 0.05,
  });

  const socks = new THREE.MeshStandardMaterial({
    color: 0xf5f2ea,
    bumpMap: textures.fabricBump,
    bumpScale: 0.005,
    roughness: 0.92,
    metalness: 0.0,
  });

  const sneakerMain = new THREE.MeshStandardMaterial({
    color: palette.sneakerMain,
    bumpMap: textures.fabricBump,
    bumpScale: 0.004,
    roughness: 0.76,
    metalness: 0.02,
  });

  const sneakerAccent = new THREE.MeshStandardMaterial({
    color: palette.sneakerAccent,
    roughness: 0.48,
    metalness: 0.02,
  });

  const rubberSole = new THREE.MeshStandardMaterial({
    color: 0xf3efe6,
    roughness: 0.7,
    metalness: 0.0,
  });

  const backpack = new THREE.MeshStandardMaterial({
    color: palette.backpack,
    bumpMap: textures.fabricBump,
    bumpScale: 0.005,
    roughness: 0.82,
    metalness: 0.04,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    roughness: 0.24,
    metalness: 0.88,
  });

  const capPrimary = new THREE.MeshStandardMaterial({
    color: palette.capPrimary,
    bumpMap: textures.fabricBump,
    bumpScale: 0.004,
    roughness: 0.84,
    metalness: 0.02,
  });

  const capAccent = new THREE.MeshStandardMaterial({
    color: palette.capAccent,
    roughness: 0.72,
    metalness: 0.04,
  });

  const headphoneShell = new THREE.MeshPhysicalMaterial({
    color: 0x262c36,
    roughness: 0.28,
    metalness: 0.15,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
  });

  const headphonePad = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.82,
    metalness: 0.02,
  });

  const headphoneMetal = new THREE.MeshStandardMaterial({
    color: 0xc2c8d1,
    roughness: 0.2,
    metalness: 0.92,
  });

  const allMaterials: THREE.Material[] = [
    skin,
    skinShadowed,
    lip,
    mouthInner,
    teeth,
    hair,
    sclera,
    iris,
    pupil,
    jacket,
    jacketTrim,
    shirt,
    pants,
    beltLeather,
    socks,
    sneakerMain,
    sneakerAccent,
    rubberSole,
    backpack,
    brass,
    capPrimary,
    capAccent,
    headphoneShell,
    headphonePad,
    headphoneMetal,
  ];

  return {
    skin,
    skinShadowed,
    lip,
    mouthInner,
    teeth,
    hair,
    sclera,
    iris,
    pupil,
    jacket,
    jacketTrim,
    shirt,
    pants,
    beltLeather,
    socks,
    sneakerMain,
    sneakerAccent,
    rubberSole,
    backpack,
    brass,
    capPrimary,
    capAccent,
    headphoneShell,
    headphonePad,
    headphoneMetal,
    applyOutfit: (theme: OutfitTheme) => {
      const p = OUTFIT_PALETTES[theme];
      jacket.color.setHex(p.jacket);
      jacketTrim.color.setHex(p.jacketTrim);
      shirt.color.setHex(p.shirt);
      pants.color.setHex(p.pants);
      sneakerMain.color.setHex(p.sneakerMain);
      sneakerAccent.color.setHex(p.sneakerAccent);
      backpack.color.setHex(p.backpack);
      capPrimary.color.setHex(p.capPrimary);
      capAccent.color.setHex(p.capAccent);
    },
    dispose: () => {
      for (const mat of allMaterials) {
        mat.dispose();
      }
    },
  };
}

export interface GirlMaterialLibrary {
  skin: THREE.MeshPhysicalMaterial;
  skinShadowed: THREE.MeshStandardMaterial;
  lip: THREE.MeshPhysicalMaterial;
  mouthInner: THREE.MeshStandardMaterial;
  teeth: THREE.MeshStandardMaterial;
  hair: THREE.MeshPhysicalMaterial;
  hairAccent: THREE.MeshStandardMaterial;
  beadPink: THREE.MeshStandardMaterial;
  beadTeal: THREE.MeshStandardMaterial;
  beadYellow: THREE.MeshStandardMaterial;
  sclera: THREE.MeshPhysicalMaterial;
  iris: THREE.MeshStandardMaterial;
  pupil: THREE.MeshPhysicalMaterial;
  cardigan: THREE.MeshStandardMaterial;
  cardiganTrim: THREE.MeshStandardMaterial;
  blouse: THREE.MeshStandardMaterial;
  skirt: THREE.MeshStandardMaterial;
  leggings: THREE.MeshStandardMaterial;
  socks: THREE.MeshStandardMaterial;
  sneakerMain: THREE.MeshStandardMaterial;
  sneakerAccent: THREE.MeshStandardMaterial;
  rubberSole: THREE.MeshStandardMaterial;
  bag: THREE.MeshStandardMaterial;
  beachBall: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshStandardMaterial;
  beretPrimary: THREE.MeshStandardMaterial;
  headphoneShell: THREE.MeshPhysicalMaterial;
  headphonePad: THREE.MeshStandardMaterial;
  headphoneMetal: THREE.MeshStandardMaterial;
  applyOutfit: (theme: GirlOutfitTheme) => void;
  dispose: () => void;
}

export function createGirlMaterials(
  textures: ProceduralTextureSet,
  initialOutfit: GirlOutfitTheme,
): GirlMaterialLibrary {
  const palette = GIRL_OUTFIT_PALETTES[initialOutfit];

  const skin = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.girlSkinMap,
    bumpMap: textures.skinBump,
    bumpScale: 0.0008,
    roughness: 0.45,
    metalness: 0.0,
    sheen: 0.44,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xfab39c),
    clearcoat: 0.06,
    clearcoatRoughness: 0.5,
  });

  const skinShadowed = new THREE.MeshStandardMaterial({
    color: 0xe6b594,
    bumpMap: textures.skinBump,
    bumpScale: 0.0007,
    roughness: 0.5,
    metalness: 0.0,
  });

  const lip = new THREE.MeshPhysicalMaterial({
    color: 0xd97378,
    roughness: 0.32,
    metalness: 0.0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.36,
  });

  const mouthInner = new THREE.MeshStandardMaterial({
    color: 0x6b2226,
    roughness: 0.72,
    metalness: 0.0,
  });

  const teeth = new THREE.MeshStandardMaterial({
    color: 0xfbf9f4,
    roughness: 0.25,
    metalness: 0.0,
  });

  const hair = new THREE.MeshPhysicalMaterial({
    color: 0xe2b665,
    map: textures.hairMap,
    bumpMap: textures.hairBump,
    bumpScale: 0.006,
    roughness: 0.48,
    metalness: 0.05,
    sheen: 0.48,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color(0xfff0b8),
  });

  const hairAccent = new THREE.MeshStandardMaterial({
    color: palette.hairAccent,
    roughness: 0.52,
    metalness: 0.04,
  });

  const beadPink = new THREE.MeshStandardMaterial({
    color: 0xf0758c,
    roughness: 0.32,
    metalness: 0.05,
  });

  const beadTeal = new THREE.MeshStandardMaterial({
    color: 0x5cc4bd,
    roughness: 0.32,
    metalness: 0.05,
  });

  const beadYellow = new THREE.MeshStandardMaterial({
    color: 0xf4cc5b,
    roughness: 0.32,
    metalness: 0.05,
  });

  const sclera = new THREE.MeshPhysicalMaterial({
    color: 0xfaf8f2,
    roughness: 0.09,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  const iris = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.girlIrisMap,
    roughness: 0.14,
    metalness: 0.04,
  });

  const pupil = new THREE.MeshPhysicalMaterial({
    color: 0x0b0c0f,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });

  const cardigan = new THREE.MeshStandardMaterial({
    color: palette.cardigan,
    bumpMap: textures.fabricBump,
    bumpScale: 0.0055,
    roughness: 0.88,
    metalness: 0.02,
  });

  const cardiganTrim = new THREE.MeshStandardMaterial({
    color: palette.cardiganTrim,
    bumpMap: textures.fabricBump,
    bumpScale: 0.005,
    roughness: 0.9,
    metalness: 0.0,
  });

  const blouse = new THREE.MeshStandardMaterial({
    color: palette.blouse,
    map: textures.floralDressMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.003,
    roughness: 0.84,
    metalness: 0.0,
  });

  const skirt = new THREE.MeshStandardMaterial({
    color: palette.skirt,
    map: textures.floralDressMap,
    bumpMap: textures.fabricBump,
    bumpScale: 0.004,
    roughness: 0.84,
    metalness: 0.0,
  });

  const leggings = new THREE.MeshStandardMaterial({
    color: palette.leggings,
    roughness: 0.86,
    metalness: 0.0,
  });

  const socks = new THREE.MeshStandardMaterial({
    color: 0xf5f2ea,
    bumpMap: textures.fabricBump,
    bumpScale: 0.005,
    roughness: 0.92,
    metalness: 0.0,
  });

  const sneakerMain = new THREE.MeshStandardMaterial({
    color: palette.sneakerMain,
    bumpMap: textures.fabricBump,
    bumpScale: 0.003,
    roughness: 0.62,
    metalness: 0.04,
  });

  const sneakerAccent = new THREE.MeshStandardMaterial({
    color: palette.sneakerAccent,
    roughness: 0.48,
    metalness: 0.04,
  });

  const rubberSole = new THREE.MeshStandardMaterial({
    color: 0xf3efe6,
    roughness: 0.72,
    metalness: 0.0,
  });

  const bag = new THREE.MeshStandardMaterial({
    color: palette.bag,
    roughness: 0.5,
    metalness: 0.05,
  });

  const beachBall = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.beachBallMap,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    roughness: 0.24,
    metalness: 0.88,
  });

  const beretPrimary = new THREE.MeshStandardMaterial({
    color: palette.beretPrimary,
    bumpMap: textures.fabricBump,
    bumpScale: 0.005,
    roughness: 0.88,
    metalness: 0.02,
  });

  const headphoneShell = new THREE.MeshPhysicalMaterial({
    color: 0xf3ece4,
    roughness: 0.26,
    metalness: 0.12,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
  });

  const headphonePad = new THREE.MeshStandardMaterial({
    color: 0x3b3539,
    roughness: 0.82,
    metalness: 0.02,
  });

  const headphoneMetal = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    roughness: 0.22,
    metalness: 0.9,
  });

  const allMaterials: THREE.Material[] = [
    skin,
    skinShadowed,
    lip,
    mouthInner,
    teeth,
    hair,
    hairAccent,
    beadPink,
    beadTeal,
    beadYellow,
    sclera,
    iris,
    pupil,
    cardigan,
    cardiganTrim,
    blouse,
    skirt,
    leggings,
    socks,
    sneakerMain,
    sneakerAccent,
    rubberSole,
    bag,
    beachBall,
    brass,
    beretPrimary,
    headphoneShell,
    headphonePad,
    headphoneMetal,
  ];

  return {
    skin,
    skinShadowed,
    lip,
    mouthInner,
    teeth,
    hair,
    hairAccent,
    beadPink,
    beadTeal,
    beadYellow,
    sclera,
    iris,
    pupil,
    cardigan,
    cardiganTrim,
    blouse,
    skirt,
    leggings,
    socks,
    sneakerMain,
    sneakerAccent,
    rubberSole,
    bag,
    beachBall,
    brass,
    beretPrimary,
    headphoneShell,
    headphonePad,
    headphoneMetal,
    applyOutfit: (theme: GirlOutfitTheme) => {
      const p = GIRL_OUTFIT_PALETTES[theme];
      cardigan.color.setHex(p.cardigan);
      cardiganTrim.color.setHex(p.cardiganTrim);
      blouse.color.setHex(p.blouse);
      skirt.color.setHex(p.skirt);
      leggings.color.setHex(p.leggings);
      sneakerMain.color.setHex(p.sneakerMain);
      sneakerAccent.color.setHex(p.sneakerAccent);
      bag.color.setHex(p.bag);
      hairAccent.color.setHex(p.hairAccent);
      beretPrimary.color.setHex(p.beretPrimary);
    },
    dispose: () => {
      for (const mat of allMaterials) {
        mat.dispose();
      }
    },
  };
}
