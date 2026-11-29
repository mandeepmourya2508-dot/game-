export type BoyAction = 'idle' | 'wave' | 'walk' | 'jump' | 'skate';

export type OutfitTheme = 'varsity' | 'ocean' | 'forest' | 'mustard';

export type GirlOutfitTheme = 'coral' | 'lavender' | 'sage' | 'sky';

export type HeadwearStyle = 'none' | 'cap' | 'headphones' | 'beanie';

export type GirlHeadwearStyle = 'none' | 'beret' | 'headphones' | 'beanie';

export type CharacterStyleTarget = 'boy' | 'girl';

export type TimeOfDay = 'morning' | 'golden' | 'twilight';

export type CameraPreset = 'full' | 'portrait' | 'side' | 'low';

export interface OutfitPalette {
  id: OutfitTheme;
  label: string;
  swatch: string;
  jacket: number;
  jacketTrim: number;
  shirt: number;
  pants: number;
  sneakerMain: number;
  sneakerAccent: number;
  backpack: number;
  capPrimary: number;
  capAccent: number;
}

export interface GirlOutfitPalette {
  id: GirlOutfitTheme;
  label: string;
  swatch: string;
  cardigan: number;
  cardiganTrim: number;
  blouse: number;
  skirt: number;
  leggings: number;
  sneakerMain: number;
  sneakerAccent: number;
  bag: number;
  hairAccent: number;
  beretPrimary: number;
}

export const OUTFIT_PALETTES: Record<OutfitTheme, OutfitPalette> = {
  varsity: {
    id: 'varsity',
    label: 'Sky Stripe',
    swatch: '#6b8fae',
    jacket: 0x6b8fae,
    jacketTrim: 0xf5f1e8,
    shirt: 0xffffff,
    pants: 0xb19066,
    sneakerMain: 0x5c7ca1,
    sneakerAccent: 0xf6f3ec,
    backpack: 0x565b61,
    capPrimary: 0x5c7ca1,
    capAccent: 0xf5f1e8,
  },
  ocean: {
    id: 'ocean',
    label: 'Coastal Mint',
    swatch: '#4a9b8e',
    jacket: 0x4a9b8e,
    jacketTrim: 0xf2f7f5,
    shirt: 0xdff2ec,
    pants: 0x6f7f94,
    sneakerMain: 0x3b7d72,
    sneakerAccent: 0xf6f8f7,
    backpack: 0xd47f45,
    capPrimary: 0x4a9b8e,
    capAccent: 0xf2c14e,
  },
  forest: {
    id: 'forest',
    label: 'Meadow Olive',
    swatch: '#577d54',
    jacket: 0x577d54,
    jacketTrim: 0xeee9dc,
    shirt: 0xe6efe2,
    pants: 0x8f795b,
    sneakerMain: 0x4d6f4a,
    sneakerAccent: 0xf6f3eb,
    backpack: 0x8c553b,
    capPrimary: 0x577d54,
    capAccent: 0xe6b54c,
  },
  mustard: {
    id: 'mustard',
    label: 'Sunny Amber',
    swatch: '#d99338',
    jacket: 0xd99338,
    jacketTrim: 0xf9f5eb,
    shirt: 0xfaf0dc,
    pants: 0x4e5f73,
    sneakerMain: 0xc97f28,
    sneakerAccent: 0xfaf8f2,
    backpack: 0x45566b,
    capPrimary: 0x394b61,
    capAccent: 0xe39634,
  },
};

export const GIRL_OUTFIT_PALETTES: Record<GirlOutfitTheme, GirlOutfitPalette> = {
  coral: {
    id: 'coral',
    label: 'Rose & Floral',
    swatch: '#e57c88',
    cardigan: 0xe57c88,
    cardiganTrim: 0xf8cbd0,
    blouse: 0xffffff,
    skirt: 0xffffff,
    leggings: 0xfaf5eb,
    sneakerMain: 0xe68c96,
    sneakerAccent: 0xfaf6f0,
    bag: 0xc48b5a,
    hairAccent: 0xef7d8a,
    beretPrimary: 0xdf6f7d,
  },
  lavender: {
    id: 'lavender',
    label: 'Lavender Blossom',
    swatch: '#9380be',
    cardigan: 0x9380be,
    cardiganTrim: 0xe5def5,
    blouse: 0xf7f4fc,
    skirt: 0xf7f4fc,
    leggings: 0xf4effa,
    sneakerMain: 0x8672b3,
    sneakerAccent: 0xf8f6fb,
    bag: 0xd98d4a,
    hairAccent: 0x8c76bf,
    beretPrimary: 0x7e6aa8,
  },
  sage: {
    id: 'sage',
    label: 'Sage Garden',
    swatch: '#6ca07d',
    cardigan: 0x6ca07d,
    cardiganTrim: 0xe5f0e7,
    blouse: 0xfaf8f0,
    skirt: 0xfaf8f0,
    leggings: 0xf4f2e8,
    sneakerMain: 0x639473,
    sneakerAccent: 0xf9f6ef,
    bag: 0xc26c48,
    hairAccent: 0x6ca07d,
    beretPrimary: 0x5c8c6c,
  },
  sky: {
    id: 'sky',
    label: 'Sky Daisy',
    swatch: '#639bcb',
    cardigan: 0x639bcb,
    cardiganTrim: 0xe8f1fa,
    blouse: 0xf8fafd,
    skirt: 0xf8fafd,
    leggings: 0xf2f6fa,
    sneakerMain: 0x5a8fbe,
    sneakerAccent: 0xf7f9fc,
    bag: 0xc47d44,
    hairAccent: 0x639bcb,
    beretPrimary: 0x5288b8,
  },
};

export interface BoySceneState {
  action: BoyAction;
  styleTarget: CharacterStyleTarget;
  outfit: OutfitTheme;
  headwear: HeadwearStyle;
  girlOutfit: GirlOutfitTheme;
  girlHeadwear: GirlHeadwearStyle;
  timeOfDay: TimeOfDay;
  cameraPreset: CameraPreset;
  autoRotate: boolean;
  audioPlaying: boolean;
}

export type AppMode =
  | 'title'
  | 'showcase'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'gameover';

export type GameSoundEvent =
  | 'collect'
  | 'bonus'
  | 'jump'
  | 'dash'
  | 'hit'
  | 'victory'
  | 'gameover';

export interface GameHudState {
  score: number;
  bestScore: number;
  hearts: number;
  maxHearts: number;
  starsCollected: number;
  targetStars: number;
  combo: number;
  wave: number;
  dashReadyRatio: number;
}

