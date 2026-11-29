import * as THREE from 'three';

export interface ProceduralTextureSet {
  skinMap: THREE.CanvasTexture;
  girlSkinMap: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  irisMap: THREE.CanvasTexture;
  girlIrisMap: THREE.CanvasTexture;
  hairMap: THREE.CanvasTexture;
  hairBump: THREE.CanvasTexture;
  stripedTeeMap: THREE.CanvasTexture;
  floralDressMap: THREE.CanvasTexture;
  beachBallMap: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  denimMap: THREE.CanvasTexture;
  flagstoneMap: THREE.CanvasTexture;
  flagstoneBump: THREE.CanvasTexture;
  mapleWoodMap: THREE.CanvasTexture;
  gripTapeMap: THREE.CanvasTexture;
  soccerMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function paintChildSkin(
  ctx: CanvasRenderingContext2D,
  baseHex: string,
  blushRgba: string,
  withFreckles: boolean,
) {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Soft warm forehead/cheek luminosity
  const glow = ctx.createRadialGradient(256, 190, 18, 256, 190, 160);
  glow.addColorStop(0, 'rgba(255, 232, 214, 0.34)');
  glow.addColorStop(1, 'rgba(255, 232, 214, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(80, 30, 352, 280);

  // Warm rosy animated cheeks
  for (const cx of [184, 328]) {
    const cheek = ctx.createRadialGradient(cx, 286, 6, cx, 286, 56);
    cheek.addColorStop(0, blushRgba);
    cheek.addColorStop(1, 'rgba(235, 118, 108, 0)');
    ctx.fillStyle = cheek;
    ctx.fillRect(cx - 64, 222, 128, 128);
  }

  // Cute rosy nose bridge warmth
  const noseWarm = ctx.createRadialGradient(256, 266, 2, 256, 266, 36);
  noseWarm.addColorStop(0, 'rgba(236, 134, 114, 0.36)');
  noseWarm.addColorStop(1, 'rgba(236, 134, 114, 0)');
  ctx.fillStyle = noseWarm;
  ctx.fillRect(208, 224, 96, 96);

  if (withFreckles) {
    ctx.fillStyle = 'rgba(166, 92, 62, 0.42)';
    const spots = [
      [212, 274, 2.0],
      [224, 281, 1.7],
      [201, 283, 1.8],
      [218, 290, 1.4],
      [300, 274, 2.0],
      [288, 281, 1.7],
      [311, 283, 1.8],
      [294, 290, 1.4],
      [248, 266, 1.5],
      [264, 266, 1.5],
      [256, 261, 1.4],
    ];
    for (const [fx, fy, fr] of spots) {
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintWarmIris(
  ctx: CanvasRenderingContext2D,
  outerLimbal: string,
  midTone: string,
  innerTone: string,
  fiberColor: string,
) {
  ctx.fillStyle = outerLimbal;
  ctx.fillRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 122);
  grad.addColorStop(0, '#140b06');
  grad.addColorStop(0.24, innerTone);
  grad.addColorStop(0.62, midTone);
  grad.addColorStop(0.87, outerLimbal);
  grad.addColorStop(1, '#140c08');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 84; i++) {
    const a = (i / 84) * Math.PI * 2;
    const r0 = 32 + (i % 3) * 6;
    const r1 = 98 + (i % 4) * 5;
    ctx.strokeStyle = fiberColor;
    ctx.lineWidth = i % 2 === 0 ? 1.3 : 0.8;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    ctx.lineTo(128 + Math.cos(a + 0.04) * r1, 128 + Math.sin(a + 0.04) * r1);
    ctx.stroke();
  }
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Warm Animated Child Skin Maps
  const [skinCanvas, skinCtx] = makeCanvas(512, 512);
  paintChildSkin(skinCtx, '#f0c4a6', 'rgba(232, 126, 114, 0.38)', true);
  const skinMap = finalizeTexture(skinCanvas, true, maxAnisotropy);

  const [gSkinCanvas, gSkinCtx] = makeCanvas(512, 512);
  paintChildSkin(gSkinCtx, '#f4cbb0', 'rgba(238, 130, 128, 0.42)', false);
  const girlSkinMap = finalizeTexture(gSkinCanvas, true, maxAnisotropy);

  // 1b. Fine Skin Soft Texture Bump (linear data)
  const [sbCanvas, sbCtx] = makeCanvas(256, 256);
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 256, 256);
  let pSeed = 919;
  const pRand = () => {
    pSeed = (pSeed * 16807) % 2147483647;
    return (pSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 3200; i++) {
    const x = pRand() * 256;
    const y = pRand() * 256;
    const v = 118 + Math.floor(pRand() * 20);
    sbCtx.fillStyle = `rgb(${v},${v},${v})`;
    sbCtx.fillRect(x, y, 1.4, 1.4);
  }
  const skinBump = finalizeTexture(sbCanvas, false, maxAnisotropy, 3, 3);

  // 2. Warm Expressive Brown Iris Maps (matching reference boy & girl)
  const [irisCanvas, irisCtx] = makeCanvas(256, 256);
  paintWarmIris(irisCtx, '#24130a', '#6b3e1f', '#9c6334', 'rgba(225, 174, 112, 0.3)');
  const irisMap = finalizeTexture(irisCanvas, true, maxAnisotropy);

  const [gIrisCanvas, gIrisCtx] = makeCanvas(256, 256);
  paintWarmIris(gIrisCtx, '#29170d', '#744825', '#a8703b', 'rgba(232, 185, 122, 0.32)');
  const girlIrisMap = finalizeTexture(gIrisCanvas, true, maxAnisotropy);

  // 2b. Directional Hair Strand Color & Bump Maps
  const [hairCanvas, hairCtx] = makeCanvas(256, 256);
  const [hairBCanvas, hairBCtx] = makeCanvas(256, 256);
  hairCtx.fillStyle = '#e6ddd4';
  hairCtx.fillRect(0, 0, 256, 256);
  hairBCtx.fillStyle = '#808080';
  hairBCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = pRand() * 256;
    const shade = 195 + Math.floor(pRand() * 60);
    const bShade = 84 + Math.floor(pRand() * 100);
    hairCtx.strokeStyle = `rgb(${shade},${shade - 5},${shade - 8})`;
    hairCtx.lineWidth = 0.8 + pRand() * 1.1;
    hairCtx.beginPath();
    hairCtx.moveTo(x, 0);
    hairCtx.bezierCurveTo(x + (pRand() - 0.5) * 8, 90, x + (pRand() - 0.5) * 8, 170, x, 256);
    hairCtx.stroke();

    hairBCtx.strokeStyle = `rgb(${bShade},${bShade},${bShade})`;
    hairBCtx.lineWidth = 1.0;
    hairBCtx.beginPath();
    hairBCtx.moveTo(x, 0);
    hairBCtx.lineTo(x + (pRand() - 0.5) * 5, 256);
    hairBCtx.stroke();
  }
  const hairMap = finalizeTexture(hairCanvas, true, maxAnisotropy, 2, 2);
  const hairBump = finalizeTexture(hairBCanvas, false, maxAnisotropy, 2, 2);

  // 2c. Boy Horizontal Striped Cotton Tee Map (neutral grey-blue + cream so material color tints cleanly)
  const [teeCanvas, teeCtx] = makeCanvas(512, 512);
  teeCtx.fillStyle = '#f6f3ec';
  teeCtx.fillRect(0, 0, 512, 512);
  const stripeH = 32;
  for (let y = 0; y < 512; y += stripeH * 2) {
    teeCtx.fillStyle = '#8aa1b8';
    teeCtx.fillRect(0, y, 512, stripeH);
    // Soft knit edge
    teeCtx.fillStyle = 'rgba(255,255,255,0.12)';
    teeCtx.fillRect(0, y, 512, 2);
  }
  const stripedTeeMap = finalizeTexture(teeCanvas, true, maxAnisotropy, 1, 1);

  // 2d. Girl Floral Sundress Map (cream linen with pink, coral, yellow & sage flowers)
  const [flCanvas, flCtx] = makeCanvas(512, 512);
  flCtx.fillStyle = '#faf5ea';
  flCtx.fillRect(0, 0, 512, 512);

  let fSeed = 777;
  const fRand = () => {
    fSeed = (fSeed * 16807) % 2147483647;
    return (fSeed - 1) / 2147483646;
  };

  // Delicate sage leaves & stems
  for (let i = 0; i < 110; i++) {
    const lx = fRand() * 512;
    const ly = fRand() * 512;
    const ang = fRand() * Math.PI * 2;
    flCtx.save();
    flCtx.translate(lx, ly);
    flCtx.rotate(ang);
    flCtx.fillStyle = fRand() > 0.5 ? '#7ea372' : '#96b888';
    flCtx.beginPath();
    flCtx.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2);
    flCtx.fill();
    flCtx.restore();
  }

  // Cheerful floral blossoms (pink, coral, yellow, lavender)
  const bloomColors = ['#e87483', '#f0948a', '#f2c95e', '#d6829b'];
  for (let i = 0; i < 68; i++) {
    const fx = 18 + fRand() * 476;
    const fy = 18 + fRand() * 476;
    const petals = 5 + (i % 2);
    const rad = 8 + fRand() * 6;
    const petalCol = bloomColors[i % bloomColors.length];

    for (let p = 0; p < petals; p++) {
      const a = (p / petals) * Math.PI * 2 + fRand() * 0.2;
      flCtx.fillStyle = petalCol;
      flCtx.beginPath();
      flCtx.ellipse(
        fx + Math.cos(a) * rad * 0.65,
        fy + Math.sin(a) * rad * 0.65,
        rad * 0.48,
        rad * 0.34,
        a,
        0,
        Math.PI * 2,
      );
      flCtx.fill();
    }
    flCtx.fillStyle = '#f6d564';
    flCtx.beginPath();
    flCtx.arc(fx, fy, rad * 0.3, 0, Math.PI * 2);
    flCtx.fill();
  }
  const floralDressMap = finalizeTexture(flCanvas, true, maxAnisotropy, 2, 2);

  // 2e. Pastel Rainbow Beach Ball Map
  const [bbCanvas, bbCtx] = makeCanvas(512, 256);
  const bbColors = ['#f06d78', '#f6c85f', '#72c288', '#68a6de', '#b882d6', '#f4f0e8'];
  const panelW = 512 / bbColors.length;
  for (let i = 0; i < bbColors.length; i++) {
    bbCtx.fillStyle = bbColors[i];
    bbCtx.fillRect(i * panelW, 0, panelW + 1, 256);
  }
  bbCtx.fillStyle = '#faf7f0';
  bbCtx.fillRect(0, 0, 512, 26);
  bbCtx.fillRect(0, 230, 512, 26);
  const beachBallMap = finalizeTexture(bbCanvas, true, maxAnisotropy);

  // 3. Cotton / knit fabric bump map (linear data)
  const [fabCanvas, fabCtx] = makeCanvas(256, 256);
  fabCtx.fillStyle = '#808080';
  fabCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    for (let x = 0; x < 256; x += 3) {
      const alt = ((x + y) / 3) % 2 === 0;
      const shade = alt ? 146 : 110;
      fabCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      fabCtx.fillRect(x, y, 2, 2);
    }
  }
  const fabricBump = finalizeTexture(fabCanvas, false, maxAnisotropy, 7, 7);

  // 4. Subtle twill chino / cotton weave map
  const [denimCanvas, denimCtx] = makeCanvas(256, 256);
  denimCtx.fillStyle = '#eaecf0';
  denimCtx.fillRect(0, 0, 256, 256);
  denimCtx.strokeStyle = 'rgba(130, 138, 150, 0.16)';
  denimCtx.lineWidth = 1.1;
  for (let i = -256; i < 512; i += 5) {
    denimCtx.beginPath();
    denimCtx.moveTo(i, 0);
    denimCtx.lineTo(i + 256, 256);
    denimCtx.stroke();
  }
  const denimMap = finalizeTexture(denimCanvas, true, maxAnisotropy, 4, 4);

  // 5. Warm Sunlit Cobblestone Path color + bump
  const [flagCanvas, flagCtx] = makeCanvas(512, 512);
  const [flagBCanvas, flagBCtx] = makeCanvas(512, 512);
  flagCtx.fillStyle = '#737668';
  flagCtx.fillRect(0, 0, 512, 512);
  flagBCtx.fillStyle = '#363636';
  flagBCtx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 8;
  const cw = 512 / cols;
  const ch = 512 / rows;
  const stoneColors = ['#c2bab0', '#b5ada1', '#ccc5b8', '#a8a296', '#bdb6a8', '#9ea192'];
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offset = (r % 2) * (cw * 0.48);
      const px = (c * cw + offset) % 512;
      const py = r * ch;
      const pad = 4;
      const w = cw - pad * 2;
      const h = ch - pad * 2;
      const col = stoneColors[Math.floor(rand() * stoneColors.length)];
      const drawStone = (ox: number) => {
        flagCtx.fillStyle = col;
        flagCtx.beginPath();
        flagCtx.roundRect(px + pad + ox, py + pad, w, h, 10);
        flagCtx.fill();

        flagBCtx.fillStyle = '#d4d4d4';
        flagBCtx.beginPath();
        flagBCtx.roundRect(px + pad + ox, py + pad, w, h, 10);
        flagBCtx.fill();
      };
      drawStone(0);
      if (px + cw > 512) drawStone(-512);
    }
  }
  for (let i = 0; i < 2200; i++) {
    const sx = rand() * 512;
    const sy = rand() * 512;
    flagCtx.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.09)' : 'rgba(65,62,48,0.1)';
    flagCtx.fillRect(sx, sy, 2, 2);
  }
  const flagstoneMap = finalizeTexture(flagCanvas, true, maxAnisotropy, 3, 3);
  const flagstoneBump = finalizeTexture(flagBCanvas, false, maxAnisotropy, 3, 3);

  // 6. Maple skateboard deck wood grain
  const [woodCanvas, woodCtx] = makeCanvas(256, 512);
  woodCtx.fillStyle = '#d6a46c';
  woodCtx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 42; i++) {
    const x = (i / 42) * 256;
    woodCtx.strokeStyle = i % 2 === 0 ? 'rgba(148, 92, 42, 0.24)' : 'rgba(244, 206, 152, 0.22)';
    woodCtx.lineWidth = 2 + (i % 3);
    woodCtx.beginPath();
    woodCtx.moveTo(x, 0);
    woodCtx.bezierCurveTo(x + 8, 160, x - 8, 340, x, 512);
    woodCtx.stroke();
  }
  woodCtx.fillStyle = '#d1493b';
  woodCtx.fillRect(0, 210, 256, 26);
  woodCtx.fillStyle = '#f2c14e';
  woodCtx.fillRect(0, 240, 256, 18);
  woodCtx.fillStyle = '#2d5488';
  woodCtx.fillRect(0, 262, 256, 22);
  const mapleWoodMap = finalizeTexture(woodCanvas, true, maxAnisotropy);

  // 7. Skateboard grip tape grit
  const [gripCanvas, gripCtx] = makeCanvas(256, 256);
  gripCtx.fillStyle = '#1f2226';
  gripCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const gx = rand() * 256;
    const gy = rand() * 256;
    const g = 25 + Math.floor(rand() * 48);
    gripCtx.fillStyle = `rgb(${g},${g},${g})`;
    gripCtx.fillRect(gx, gy, 1.5, 1.5);
  }
  const gripTapeMap = finalizeTexture(gripCanvas, true, maxAnisotropy, 2, 4);

  // 8. Classic soccer ball panel texture
  const [socCanvas, socCtx] = makeCanvas(512, 256);
  socCtx.fillStyle = '#f4f2ec';
  socCtx.fillRect(0, 0, 512, 256);
  socCtx.fillStyle = '#232830';
  const hexPositions = [
    [64, 64],
    [192, 64],
    [320, 64],
    [448, 64],
    [128, 176],
    [256, 176],
    [384, 176],
    [0, 176],
    [512, 176],
  ];
  for (const [cx, cy] of hexPositions) {
    socCtx.beginPath();
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(ang) * 26;
      const py = cy + Math.sin(ang) * 26;
      if (k === 0) socCtx.moveTo(px, py);
      else socCtx.lineTo(px, py);
    }
    socCtx.closePath();
    socCtx.fill();
  }
  socCtx.strokeStyle = 'rgba(60, 65, 72, 0.35)';
  socCtx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    socCtx.beginPath();
    socCtx.moveTo(x, 0);
    socCtx.lineTo(x + 32, 128);
    socCtx.lineTo(x, 256);
    socCtx.stroke();
  }
  const soccerMap = finalizeTexture(socCanvas, true, maxAnisotropy);

  // 9. Soft radial contact shadow
  const [shadCanvas, shadCtx] = makeCanvas(256, 256);
  const shadGrad = shadCtx.createRadialGradient(128, 128, 12, 128, 128, 122);
  shadGrad.addColorStop(0, 'rgba(18, 22, 28, 0.72)');
  shadGrad.addColorStop(0.55, 'rgba(18, 22, 28, 0.32)');
  shadGrad.addColorStop(1, 'rgba(18, 22, 28, 0)');
  shadCtx.fillStyle = shadGrad;
  shadCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = finalizeTexture(shadCanvas, true, maxAnisotropy);

  return {
    skinMap,
    girlSkinMap,
    skinBump,
    irisMap,
    girlIrisMap,
    hairMap,
    hairBump,
    stripedTeeMap,
    floralDressMap,
    beachBallMap,
    fabricBump,
    denimMap,
    flagstoneMap,
    flagstoneBump,
    mapleWoodMap,
    gripTapeMap,
    soccerMap,
    contactShadowMap,
    dispose: () => {
      skinMap.dispose();
      girlSkinMap.dispose();
      skinBump.dispose();
      irisMap.dispose();
      girlIrisMap.dispose();
      hairMap.dispose();
      hairBump.dispose();
      stripedTeeMap.dispose();
      floralDressMap.dispose();
      beachBallMap.dispose();
      fabricBump.dispose();
      denimMap.dispose();
      flagstoneMap.dispose();
      flagstoneBump.dispose();
      mapleWoodMap.dispose();
      gripTapeMap.dispose();
      soccerMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
