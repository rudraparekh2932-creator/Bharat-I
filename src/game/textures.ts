import * as THREE from 'three';
import { CityId } from '../types/game';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTexturePack {
  asphaltMap: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  asphaltNormalMap: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  sidewalkNormalMap: THREE.CanvasTexture;
  crosswalkMap: THREE.CanvasTexture;
  facadeTextures: THREE.CanvasTexture[];
  facadeEmissiveTextures: THREE.CanvasTexture[];
  facadeNormalMap: THREE.CanvasTexture;
  shopSignTextures: THREE.CanvasTexture[];
  gunShopSign: THREE.CanvasTexture;
  carShopSign: THREE.CanvasTexture;
  paanShopSign: THREE.CanvasTexture;
  bankSign: THREE.CanvasTexture;
  barricadeMap: THREE.CanvasTexture;
  awningStripes: THREE.CanvasTexture[];
  waterNormal: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  lampHaloMap: THREE.CanvasTexture;
  dustCloudMap: THREE.CanvasTexture;
  yellowBannerMap: THREE.CanvasTexture;
  deliveryBoxMap: THREE.CanvasTexture;
  templeStoneMap: THREE.CanvasTexture;
  runwayMap: THREE.CanvasTexture;
  helipadMap: THREE.CanvasTexture;
  airportSignMap: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(
  renderer: THREE.WebGLRenderer,
  maxAnisoCap = 8,
  cityId: CityId = 'mumbai',
  lowMem = false,
): ProceduralTexturePack {
  const maxAniso = Math.min(maxAnisoCap, renderer.capabilities.getMaxAnisotropy());
  const allTextures: THREE.Texture[] = [];
  const texScale = lowMem ? 0.5 : 1;
  const grainScale = lowMem ? 0.45 : 1;
  const createScaledCanvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const [c, ctx] = createCanvas(
      Math.max(64, Math.round(w * texScale)),
      Math.max(64, Math.round(h * texScale)),
    );
    if (texScale !== 1) ctx.scale(texScale, texScale);
    return [c, ctx];
  };

  // 1. Gritty Monsoon Wet Asphalt + High-Contrast Puddle Roughness Map
  const [roadC, roadCtx] = createScaledCanvas(512, 512);
  roadCtx.fillStyle = '#24272b';
  roadCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < Math.round(9000 * grainScale); i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 26 + Math.floor(Math.random() * 30);
    roadCtx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
    roadCtx.fillRect(x, y, 2, 2);
  }
  // Darker wet tire wear channels & damp sheen patches
  roadCtx.fillStyle = 'rgba(10,12,15,0.42)';
  roadCtx.fillRect(92, 0, 76, 512);
  roadCtx.fillRect(344, 0, 76, 512);
  for (let i = 0; i < 18; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rad = 18 + Math.random() * 48;
    const grad = roadCtx.createRadialGradient(px, py, 2, px, py, rad);
    grad.addColorStop(0, 'rgba(9,10,13,0.48)');
    grad.addColorStop(1, 'rgba(9,10,13,0)');
    roadCtx.fillStyle = grad;
    roadCtx.beginPath();
    roadCtx.arc(px, py, rad, 0, Math.PI * 2);
    roadCtx.fill();
  }
  // Faded Indian road yellow center divider + white edge dashes
  roadCtx.fillStyle = 'rgba(218, 168, 52, 0.72)';
  roadCtx.fillRect(249, 0, 14, 512);
  roadCtx.fillStyle = 'rgba(225, 222, 210, 0.52)';
  for (let y = 16; y < 512; y += 64) {
    roadCtx.fillRect(16, y, 8, 36);
    roadCtx.fillRect(488, y, 8, 36);
  }
  const asphaltMap = configureColorTexture(roadC, maxAniso, 1, 1);
  allTextures.push(asphaltMap);

  // High-contrast monsoon roughness map (coarse damp aggregate + elongated mirror-gloss rain puddles)
  const [roughC, roughCtx] = createScaledCanvas(256, 256);
  roughCtx.fillStyle = '#bcbcbc';
  roughCtx.fillRect(0, 0, 256, 256);
  // Damp tire tracks reflect headlights cleanly down the lane
  roughCtx.fillStyle = '#484848';
  roughCtx.fillRect(42, 0, 44, 256);
  roughCtx.fillRect(170, 0, 44, 256);
  for (let i = 0; i < 32; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const r = 14 + Math.random() * 38;
    const g = roughCtx.createRadialGradient(px, py, 2, px, py, r);
    g.addColorStop(0, '#090909'); // mirror-gloss rain puddle for crisp specular streaks
    g.addColorStop(0.55, '#2b2b2b');
    g.addColorStop(1, 'rgba(188,188,188,0)');
    roughCtx.fillStyle = g;
    roughCtx.beginPath();
    roughCtx.arc(px, py, r, 0, Math.PI * 2);
    roughCtx.fill();
  }
  const asphaltRoughness = configureDataTexture(roughC, maxAniso, 1, 1);
  allTextures.push(asphaltRoughness);

  // Tangent-space normal map for gritty asphalt micro-aggregate
  const normDim = lowMem ? 128 : 256;
  const [asNormC, asNormCtx] = createCanvas(normDim, normDim);
  const asImg = asNormCtx.createImageData(normDim, normDim);
  for (let i = 0; i < asImg.data.length; i += 4) {
    asImg.data[i] = 114 + Math.floor(Math.random() * 29);
    asImg.data[i + 1] = 114 + Math.floor(Math.random() * 29);
    asImg.data[i + 2] = 248;
    asImg.data[i + 3] = 255;
  }
  asNormCtx.putImageData(asImg, 0, 0);
  const asphaltNormalMap = configureDataTexture(asNormC, maxAniso, 2, 2);
  allTextures.push(asphaltNormalMap);

  // 2. City-Specific Indian Pavement / Sandstone / Coastal Laterite Pavers + Normal Map
  const [sideC, sideCtx] = createScaledCanvas(256, 256);
  const [sideNormC, sideNormCtx] = createScaledCanvas(256, 256);
  const sideBaseByCity: Record<CityId, { bg: string; r: number; g: number; b: number; tile: number }> = {
    mumbai: { bg: '#62615d', r: 92, g: 91, b: 87, tile: 32 },
    ahmedabad: { bg: '#9c825e', r: 158, g: 129, b: 92, tile: 32 },
    kochi: { bg: '#736858', r: 112, g: 105, b: 86, tile: 32 },
    delhi: { bg: '#916354', r: 146, g: 97, b: 81, tile: 32 },
    chennai: { bg: '#8b8374', r: 142, g: 132, b: 116, tile: 32 },
    thiruvananthapuram: { bg: '#656c50', r: 98, g: 108, b: 78, tile: 32 },
  };
  const sb = sideBaseByCity[cityId];
  sideCtx.fillStyle = sb.bg;
  sideCtx.fillRect(0, 0, 256, 256);
  sideNormCtx.fillStyle = 'rgb(128,128,255)';
  sideNormCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += sb.tile) {
    for (let x = 0; x < 256; x += sb.tile) {
      const jitter = Math.floor(Math.random() * 24) - 10;
      const rr = Math.max(25, Math.min(240, sb.r + jitter));
      const gg = Math.max(25, Math.min(240, sb.g + jitter));
      const bb = Math.max(25, Math.min(240, sb.b + jitter));
      sideCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
      sideCtx.fillRect(x + 1, y + 1, sb.tile - 2, sb.tile - 2);
      // Bevel normal edges on each paver
      sideNormCtx.fillStyle = 'rgb(128,175,245)';
      sideNormCtx.fillRect(x + 1, y + 1, sb.tile - 2, 2);
      sideNormCtx.fillStyle = 'rgb(128,82,245)';
      sideNormCtx.fillRect(x + 1, y + sb.tile - 3, sb.tile - 2, 2);
      sideNormCtx.fillStyle = 'rgb(82,128,245)';
      sideNormCtx.fillRect(x + 1, y + 1, 2, sb.tile - 2);
      sideNormCtx.fillStyle = 'rgb(175,128,245)';
      sideNormCtx.fillRect(x + sb.tile - 3, y + 1, 2, sb.tile - 2);
    }
  }
  // Subtle grime & dust speckles (plus moss flecks in Kerala)
  for (let i = 0; i < Math.round(1800 * grainScale); i++) {
    sideCtx.fillStyle =
      (cityId === 'kochi' || cityId === 'thiruvananthapuram') && i % 3 === 0
        ? 'rgba(42,74,38,0.18)'
        : 'rgba(40,34,26,0.16)';
    sideCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const sidewalkMap = configureColorTexture(sideC, maxAniso, 8, 8);
  const sidewalkNormalMap = configureDataTexture(sideNormC, maxAniso, 8, 8);
  allTextures.push(sidewalkMap, sidewalkNormalMap);

  // 3. Zebra crossing
  const [crossC, crossCtx] = createCanvas(256, 256);
  crossCtx.fillStyle = '#2d2f34';
  crossCtx.fillRect(0, 0, 256, 256);
  crossCtx.fillStyle = 'rgba(232, 228, 214, 0.78)';
  for (let x = 14; x < 244; x += 40) {
    crossCtx.fillRect(x, 20, 22, 216);
  }
  const crosswalkMap = configureColorTexture(crossC, maxAniso);
  allTextures.push(crosswalkMap);

  // 4. Weathered City-Specific Indian Architecture Facade Textures
  const facadePaletteMap: Record<
    CityId,
    { base: string; grime: string; trim: string }[]
  > = {
    mumbai: [
      { base: '#b59d7a', grime: '#5b4d3c', trim: '#786349' },
      { base: '#8fa399', grime: '#45544d', trim: '#60736a' },
      { base: '#b87d65', grime: '#613c2f', trim: '#825240' },
      { base: '#a8a59b', grime: '#54534d', trim: '#727067' },
    ],
    ahmedabad: [
      { base: '#c9a477', grime: '#6e5235', trim: '#8f6944' }, // Dholpur sandstone
      { base: '#d9cbb3', grime: '#706554', trim: '#9a8a70' }, // Pol lime plaster
      { base: '#b96d50', grime: '#613324', trim: '#844834' }, // Terracotta brick
      { base: '#a99d8d', grime: '#564e44', trim: '#786d5f' }, // Sabarmati concrete
    ],
    kochi: [
      { base: '#d9d5c8', grime: '#6b675c', trim: '#948d7e' }, // Fort Kochi whitewash
      { base: '#cc9d5a', grime: '#6b4d26', trim: '#946c38' }, // Malabar ochre
      { base: '#b86c5a', grime: '#5e3127', trim: '#854638' }, // Dutch laterite
      { base: '#88ab9e', grime: '#3f574f', trim: '#5c7c70' }, // Tropical coastal sage
    ],
    delhi: [
      { base: '#d6c7b0', grime: '#6b6050', trim: '#968771' }, // Lutyens cream stucco
      { base: '#aa5745', grime: '#562920', trim: '#7c3c2f' }, // Agra/Delhi red sandstone
      { base: '#c2a37a', grime: '#635037', trim: '#8c7250' }, // Imperial buff sandstone
      { base: '#9d988f', grime: '#4e4b45', trim: '#6e6a62' }, // Connaught slate
    ],
    chennai: [
      { base: '#d9c598', grime: '#6b5c3e', trim: '#9a8458' }, // Madras lime-cream
      { base: '#c97654', grime: '#613423', trim: '#8c4c34' }, // Indo-Saracenic red brick
      { base: '#8daaa1', grime: '#425650', trim: '#5f7b72' }, // Marina coastal seafoam
      { base: '#cfa77b', grime: '#664f36', trim: '#8f6f4c' }, // Mylapore warm ochre
    ],
    thiruvananthapuram: [
      { base: '#ddd8ca', grime: '#6d695e', trim: '#9c9586' }, // Travancore limewash
      { base: '#b55b46', grime: '#5a291f', trim: '#823d2e' }, // Kerala red laterite
      { base: '#cfa15e', grime: '#664c27', trim: '#916d38' }, // East Fort sandstone ochre
      { base: '#84a895', grime: '#3d5448', trim: '#597868' }, // Kowdiar tropical sage
    ],
  };
  const facadePalettes = facadePaletteMap[cityId];
  const facadeEmissiveTextures: THREE.CanvasTexture[] = [];
  const facadeTextures = facadePalettes.map((pal, palIdx) => {
    const [fc, fctx] = createScaledCanvas(512, 512);
    const [ec, ectx] = createScaledCanvas(512, 512);
    fctx.fillStyle = pal.base;
    fctx.fillRect(0, 0, 512, 512);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 512, 512);

    // City-specific regional wall details
    if (cityId === 'mumbai' && palIdx === 3) {
      // Financial tower blue-green glass curtain facade
      fctx.fillStyle = '#244156';
      fctx.fillRect(0, 0, 512, 512);
    } else if ((cityId === 'ahmedabad' || cityId === 'delhi') && palIdx === 1) {
      // Carved sandstone masonry courses
      fctx.fillStyle = 'rgba(72, 36, 18, 0.14)';
      for (let sy = 16; sy < 512; sy += 32) {
        fctx.fillRect(0, sy, 512, 2);
      }
    }

    // Monsoon water stains streaking down
    for (let i = 0; i < 36; i++) {
      const sx = Math.random() * 512;
      const sy = Math.random() * 300;
      const sw = 8 + Math.random() * 28;
      const sh = 60 + Math.random() * 200;
      const grad = fctx.createLinearGradient(sx, sy, sx, sy + sh);
      grad.addColorStop(0, 'rgba(35,32,28,0.28)');
      grad.addColorStop(1, 'rgba(35,32,28,0)');
      fctx.fillStyle = grad;
      fctx.fillRect(sx, sy, sw, sh);
    }

    // Horizontal floor ledges
    for (let y = 0; y < 512; y += 128) {
      fctx.fillStyle = pal.trim;
      fctx.fillRect(0, y, 512, 10);
      fctx.fillStyle = 'rgba(20,18,16,0.35)';
      fctx.fillRect(0, y + 10, 512, 5);
    }

    const useArched = cityId === 'ahmedabad' || cityId === 'delhi' || cityId === 'chennai';
    const useShutters = cityId === 'kochi' || cityId === 'thiruvananthapuram';

    // Windows with city-distinct frames, arches, wooden tropical shutters & aligned apartment glow
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = 28 + col * 124;
        const wy = 24 + row * 128;
        const roll = Math.random();
        const litWarm = roll > 0.62;
        const litTv = !litWarm && roll > 0.5;
        fctx.fillStyle = useShutters ? '#4d331d' : '#2c2924';
        fctx.fillRect(wx - 4, wy - 4, 76, 82);

        if (useArched) {
          fctx.beginPath();
          fctx.arc(wx + 34, wy + 12, 34, Math.PI, 0);
          fctx.fill();
        }

        fctx.fillStyle = litWarm ? '#e9b76c' : litTv ? '#6fa8cf' : '#1b2028';
        fctx.fillRect(wx, wy, 68, 74);

        if (litWarm || litTv) {
          const eg = ectx.createLinearGradient(wx, wy, wx, wy + 74);
          if (litWarm) {
            eg.addColorStop(0, '#ffe3a8');
            eg.addColorStop(0.65, '#f4b358');
            eg.addColorStop(1, '#c97828');
          } else {
            eg.addColorStop(0, '#a6ddff');
            eg.addColorStop(0.7, '#589ad1');
            eg.addColorStop(1, '#2f5d8c');
          }
          ectx.fillStyle = eg;
          ectx.fillRect(wx, wy, 68, 74);
        }

        if (useShutters) {
          // Kerala/Malabar wooden louvre shutters flanking windows
          fctx.fillStyle = '#5c3c22';
          fctx.fillRect(wx - 11, wy, 10, 74);
          fctx.fillRect(wx + 69, wy, 10, 74);
          fctx.fillStyle = '#3d2816';
          ectx.fillStyle = '#000000';
          for (let ly = wy + 8; ly < wy + 70; ly += 10) {
            fctx.fillRect(wx, ly, 68, 3);
            ectx.fillRect(wx, ly, 68, 3);
          }
        } else {
          // Metal window bars (classic Indian grille) mask both diffuse & emissive cleanly
          fctx.fillStyle = '#333840';
          ectx.fillStyle = '#000000';
          for (let bx = wx + 14; bx < wx + 66; bx += 16) {
            fctx.fillRect(bx, wy, 3, 74);
            ectx.fillRect(bx, wy, 3, 74);
          }
          fctx.fillRect(wx, wy + 36, 68, 3);
          ectx.fillRect(wx, wy + 36, 68, 3);
        }
      }
    }
    const tex = configureColorTexture(fc, maxAniso, 1, 1);
    const emTex = configureColorTexture(ec, maxAniso, 1, 1);
    allTextures.push(tex, emTex);
    facadeEmissiveTextures.push(emTex);
    return tex;
  });

  // Architectural Facade Normal Map (recessed windows + floor ledges)
  const [fnC, fnCtx] = createScaledCanvas(512, 512);
  fnCtx.fillStyle = 'rgb(128,128,255)';
  fnCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) {
    fnCtx.fillStyle = 'rgb(128,185,235)';
    fnCtx.fillRect(0, y, 512, 6);
    fnCtx.fillStyle = 'rgb(128,70,235)';
    fnCtx.fillRect(0, y + 6, 512, 6);
  }
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 28 + col * 124;
      const wy = 24 + row * 128;
      fnCtx.fillStyle = 'rgb(128,72,235)';
      fnCtx.fillRect(wx - 4, wy - 4, 76, 5);
      fnCtx.fillStyle = 'rgb(128,184,235)';
      fnCtx.fillRect(wx - 4, wy + 73, 76, 5);
      fnCtx.fillStyle = 'rgb(72,128,235)';
      fnCtx.fillRect(wx - 4, wy - 4, 5, 82);
      fnCtx.fillStyle = 'rgb(184,128,235)';
      fnCtx.fillRect(wx + 67, wy - 4, 5, 82);
    }
  }
  const facadeNormalMap = configureDataTexture(fnC, maxAniso, 1, 1);
  allTextures.push(facadeNormalMap);

  // 5. Regional Indian Shop Signboards
  const shopDesignMap: Record<
    CityId,
    { bg: string; border: string; title: string; sub: string }[]
  > = {
    mumbai: [
      { bg: '#c93822', border: '#f0b83a', title: 'राज चाय & स्नैक्स', sub: 'SPECIAL MASALA CHAI · VADAPAV' },
      { bg: '#1e4e8a', border: '#e8e2d0', title: 'SHARMA AUTO WORKS', sub: 'रिपेयरिंग · TYRE PUNCTURE · OIL' },
      { bg: '#d48b1c', border: '#2a1c0e', title: 'बालाजी जनरल स्टोर', sub: 'COLD DRINKS · RECHARGE · PCO' },
      { bg: '#1d6644', border: '#f2c84b', title: 'BOMBAY DARBAR HOTEL', sub: 'BIRYANI · TANDOORI · FAMILY AC' },
      { bg: '#6e2544', border: '#f0c75e', title: 'सुपर मेडिकल & केमिस्ट', sub: '24 HRS OPEN · PHARMA' },
    ],
    ahmedabad: [
      { bg: '#c4451d', border: '#f4c542', title: 'માણેક ચોક નાસ્તા હાઉસ', sub: 'FAFDA · JALEBI · MASALA CHAI' },
      { bg: '#1b4f7a', border: '#f2e8cf', title: 'PATEL AUTO GARAGE', sub: 'રિપેરિંગ · SERVICING · SPARE PARTS' },
      { bg: '#d17b19', border: '#261708', title: 'અમદાવાદ કાપડ ભંડાર', sub: 'TEXTILES · COTTON · SAREES' },
      { bg: '#1c6347', border: '#f5cc53', title: 'SABARMATI DINING HALL', sub: 'GUJARATI THALI · KHAMAN · LASSI' },
      { bg: '#73263d', border: '#f0c75e', title: 'સિટી મેડિકલ સ્ટોર', sub: '24 HRS CHEMIST · PHARMA' },
    ],
    kochi: [
      { bg: '#18634a', border: '#f4d35e', title: 'MALABAR CHAI & SNACKS', sub: 'SULAIMANI TEA · PAZHAMPORI' },
      { bg: '#1e4e8a', border: '#e8e2d0', title: 'COCHIN AUTO MARINE', sub: 'TYRES · BATTERY · SERVICING' },
      { bg: '#b86820', border: '#fff5d6', title: 'JEW TOWN SPICE HOUSE', sub: 'PEPPER · CARDAMOM · AYURVEDA' },
      { bg: '#8a2b2b', border: '#f5cb5c', title: 'FORT KOCHI SEAFOOD', sub: 'KARIMEEN · APPAM · PAROTTA' },
      { bg: '#2c4870', border: '#7ee8c7', title: 'ERNAKULAM PHARMA', sub: '24 HRS CHEMIST · CARE' },
    ],
    delhi: [
      { bg: '#b83222', border: '#f2be42', title: 'चांदनी चौक चाय & चाट', sub: 'ALOO TIKKI · KULHAD CHAI' },
      { bg: '#1d497d', border: '#ede6d5', title: 'DELHI MOTORS GARAGE', sub: 'रिपेयरिंग · AC · ALIGNMENT' },
      { bg: '#c97b18', border: '#241608', title: 'कनॉट एम्पोरियम', sub: 'BOOKS · SUITS · HANDLOOM' },
      { bg: '#195c3f', border: '#f4c74e', title: 'KARIM CAPITAL DHABA', sub: 'BUTTER CHICKEN · NAAN · KEBAB' },
      { bg: '#692241', border: '#f0c75e', title: 'AIIMS CARE CHEMIST', sub: '24 HRS OPEN · PHARMA' },
    ],
    chennai: [
      { bg: '#b83524', border: '#f5cb5c', title: 'MADRAS FILTER KAAPI', sub: 'DOSA · IDLI · PONDI BAZAAR' },
      { bg: '#1a4c80', border: '#ede6d5', title: 'ANNA SALAI AUTO WORKS', sub: 'TYRE · ENGINE · SPARES' },
      { bg: '#c97c18', border: '#241608', title: 'T. NAGAR SILK EMPORIUM', sub: 'KANCHIPURAM · HANDLOOM' },
      { bg: '#185e43', border: '#f4c74e', title: 'MARINA CHETTINAD MESS', sub: 'BIRYANI · PAROTTA · MEALS' },
      { bg: '#6b2247', border: '#f0c75e', title: 'MYLAPORE CARE CHEMIST', sub: '24 HRS OPEN · PHARMA' },
    ],
    thiruvananthapuram: [
      { bg: '#166146', border: '#f4d35e', title: 'CHALAI TEA & SNACKS', sub: 'SULAIMANI · PAZHAMPORI · BONDA' },
      { bg: '#1d4a7d', border: '#ebe4d3', title: 'KOWDIAR AUTO MARINE', sub: 'SERVICING · BATTERY · TYRES' },
      { bg: '#b5631e', border: '#fff4d6', title: 'TRAVANCORE HANDLOOM', sub: 'KASAVU · SPICES · AYURVEDA' },
      { bg: '#8a2b2b', border: '#f5cb5c', title: 'KOVALAM SADYA & FISH', sub: 'KARIMEEN · APPAM · POROTTA' },
      { bg: '#2c4870', border: '#7ee8c7', title: 'STATUE CARE PHARMA', sub: '24 HRS CHEMIST · KERALA' },
    ],
  };
  const shopDesigns = shopDesignMap[cityId];
  const shopSignTextures = shopDesigns.map((d) => {
    const [sc, sctx] = createScaledCanvas(512, 160);
    sctx.fillStyle = d.bg;
    sctx.fillRect(0, 0, 512, 160);
    sctx.strokeStyle = d.border;
    sctx.lineWidth = 8;
    sctx.strokeRect(8, 8, 496, 144);
    sctx.fillStyle = '#fff8e8';
    sctx.font = 'bold 40px sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText(d.title, 256, 74, 470);
    sctx.fillStyle = d.border;
    sctx.font = 'bold 20px sans-serif';
    sctx.fillText(d.sub, 256, 118, 470);
    // Wear & grime
    sctx.fillStyle = 'rgba(20,16,12,0.18)';
    sctx.fillRect(0, 0, 512, 16);
    const tex = configureColorTexture(sc, maxAniso);
    allTextures.push(tex);
    return tex;
  });

  const makeFeaturedSign = (
    bg: string,
    border: string,
    badge: string,
    title: string,
    sub: string,
    accent: string,
  ): THREE.CanvasTexture => {
    const [sc, sctx] = createScaledCanvas(512, 180);
    sctx.fillStyle = bg;
    sctx.fillRect(0, 0, 512, 180);
    sctx.strokeStyle = border;
    sctx.lineWidth = 8;
    sctx.strokeRect(8, 8, 496, 164);

    sctx.fillStyle = accent;
    sctx.fillRect(24, 20, 464, 30);
    sctx.fillStyle = '#101215';
    sctx.font = 'bold 18px sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText(badge, 256, 41, 450);

    sctx.fillStyle = '#fff9ec';
    sctx.font = 'bold 34px sans-serif';
    sctx.fillText(title, 256, 98, 464);

    sctx.fillStyle = border;
    sctx.font = 'bold 19px sans-serif';
    sctx.fillText(sub, 256, 140, 464);

    const tex = configureColorTexture(sc, maxAniso);
    allTextures.push(tex);
    return tex;
  };

  const cityShopNames: Record<
    CityId,
    { gun: string; car: string; paan: string; bank: string; police: string }
  > = {
    mumbai: {
      gun: 'SHARMA GUN HOUSE',
      car: 'BOMBAY MOTORS',
      paan: 'BANARASI PAAN BHANDAR',
      bank: 'RESERVE BANK OF BOMBAY',
      police: 'MUMBAI POLICE',
    },
    ahmedabad: {
      gun: 'PATEL ARMS HOUSE',
      car: 'SABARMATI MOTORS',
      paan: 'AMDAVADI PAAN DARBAR',
      bank: 'SABARMATI STATE BANK',
      police: 'AHMEDABAD POLICE',
    },
    kochi: {
      gun: 'FORT ARMS COCHIN',
      car: 'MALABAR MOTORS',
      paan: 'KOCHI BETEL & PAAN',
      bank: 'TRAVANCORE COCHIN BANK',
      police: 'KERALA POLICE',
    },
    delhi: {
      gun: 'CAPITAL GUN HOUSE',
      car: 'DELHI MOTORS CP',
      paan: 'CHANDNI PAAN BHANDAR',
      bank: 'RESERVE BANK OF INDIA',
      police: 'DELHI POLICE',
    },
    chennai: {
      gun: 'MARINA ARMS & DEFENCE',
      car: 'MADRAS MOTORS ANNA SALAI',
      paan: 'MYLAPORE BETEL & PAAN',
      bank: 'MADRAS PRESIDENCY BANK',
      police: 'CHENNAI POLICE',
    },
    thiruvananthapuram: {
      gun: 'TRAVANCORE ARMS HOUSE',
      car: 'KOWDIAR MOTORS KERALA',
      paan: 'CHALAI PAAN BHANDAR',
      bank: 'STATE BANK OF TRAVANCORE',
      police: 'KERALA POLICE',
    },
  };
  const shopTitles = cityShopNames[cityId];

  const gunShopSign = makeFeaturedSign(
    '#2a1212',
    '#f59e0b',
    '★ LICENSED ARMS & AMMUNITION ★',
    shopTitles.gun,
    '9MM · AK-47 · RPG · KEVLAR VESTS',
    '#f59e0b',
  );
  const carShopSign = makeFeaturedSign(
    '#0e2236',
    '#38bdf8',
    '★ AUTHORIZED AUTO & CAR DEALER ★',
    shopTitles.car,
    'AUTO · KAALI-PEELI · BULLET · SUV · REPAIR',
    '#38bdf8',
  );
  const paanShopSign = makeFeaturedSign(
    '#0f3321',
    '#4ade80',
    '★ FRESH HEALING PAAN (ALIVE ONLY) ★',
    shopTitles.paan,
    'MEETHA · BANARASI · SPECIAL HEALTH PAAN',
    '#4ade80',
  );
  const bankSign = makeFeaturedSign(
    '#0c1b2a',
    '#facc15',
    '₹ SAFE VAULT · 24H ATM · LOANS ₹',
    shopTitles.bank,
    'DEPOSIT · WITHDRAW · +2% INTEREST · HEIST',
    '#facc15',
  );

  // 6. Regional Police Yellow/Black Barricade
  const [bc, bctx] = createCanvas(256, 128);
  bctx.fillStyle = '#eab308';
  bctx.fillRect(0, 0, 256, 128);
  bctx.fillStyle = '#18181b';
  for (let x = -64; x < 320; x += 48) {
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.lineTo(x + 24, 0);
    bctx.lineTo(x - 16, 128);
    bctx.lineTo(x - 40, 128);
    bctx.closePath();
    bctx.fill();
  }
  bctx.fillStyle = '#eab308';
  bctx.fillRect(20, 38, 216, 52);
  bctx.fillStyle = '#111827';
  bctx.font = 'bold 20px sans-serif';
  bctx.textAlign = 'center';
  bctx.fillText(shopTitles.police, 128, 72);
  const barricadeMap = configureColorTexture(bc, maxAniso);
  allTextures.push(barricadeMap);

  // 7. Tarpaulin / Awning Stripes
  const awningColors = [
    ['#1b4d89', '#e5e2d7'],
    ['#b83525', '#f1c24b'],
    ['#216b46', '#eae6dc'],
  ];
  const awningStripes = awningColors.map(([c1, c2]) => {
    const [ac, actx] = createCanvas(256, 128);
    for (let x = 0; x < 256; x += 32) {
      actx.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
      actx.fillRect(x, 0, 32, 128);
    }
    actx.fillStyle = 'rgba(30,24,18,0.22)';
    actx.fillRect(0, 0, 256, 128);
    const tex = configureColorTexture(ac, maxAniso);
    allTextures.push(tex);
    return tex;
  });

  // 8. Arabian sea ripple texture
  const [wc, wctx] = createCanvas(256, 256);
  wctx.fillStyle = '#193542';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    wctx.fillStyle = i % 2 === 0 ? 'rgba(130, 175, 190, 0.14)' : 'rgba(10, 24, 32, 0.18)';
    wctx.fillRect(Math.random() * 256, Math.random() * 256, 18 + Math.random() * 34, 2);
  }
  const waterNormal = configureColorTexture(wc, maxAniso, 16, 4);
  allTextures.push(waterNormal);

  // 9. Soft radial contact shadow
  const [csc, csctx] = createCanvas(128, 128);
  const grad = csctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.26)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  csctx.fillStyle = grad;
  csctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(csc);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  allTextures.push(contactShadowMap);

  // 10. Volumetric sodium streetlamp halo sprite
  const [hlc, hlctx] = createCanvas(256, 256);
  const hlGrad = hlctx.createRadialGradient(128, 128, 4, 128, 128, 126);
  hlGrad.addColorStop(0, 'rgba(255, 228, 175, 0.92)');
  hlGrad.addColorStop(0.25, 'rgba(255, 172, 74, 0.45)');
  hlGrad.addColorStop(0.65, 'rgba(255, 130, 32, 0.12)');
  hlGrad.addColorStop(1, 'rgba(255, 110, 20, 0)');
  hlctx.fillStyle = hlGrad;
  hlctx.fillRect(0, 0, 256, 256);
  const lampHaloMap = new THREE.CanvasTexture(hlc);
  lampHaloMap.colorSpace = THREE.SRGBColorSpace;
  allTextures.push(lampHaloMap);

  // 11. Airport Runway Texture (Threshold Piano Keys, Centerline, Edge Markings & Numbers)
  const [rwC, rwCtx] = createScaledCanvas(512, 1024);
  rwCtx.fillStyle = '#24262b';
  rwCtx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < Math.round(6000 * grainScale); i++) {
    const shade = 28 + Math.floor(Math.random() * 24);
    rwCtx.fillStyle = `rgb(${shade},${shade + 1},${shade + 3})`;
    rwCtx.fillRect(Math.random() * 512, Math.random() * 1024, 2, 3);
  }
  // Rubber skid marks in touchdown zones
  for (let i = 0; i < 42; i++) {
    rwCtx.fillStyle = 'rgba(10,11,13,0.34)';
    const rx = 180 + Math.random() * 152;
    const ry = 130 + Math.random() * 180;
    rwCtx.fillRect(rx, ry, 5, 42 + Math.random() * 50);
    rwCtx.fillRect(rx, 1024 - ry - 70, 5, 42 + Math.random() * 50);
  }
  // White runway side stripes
  rwCtx.fillStyle = 'rgba(236, 234, 224, 0.88)';
  rwCtx.fillRect(22, 16, 12, 992);
  rwCtx.fillRect(478, 16, 12, 992);
  // Piano-key thresholds (North & South)
  for (let x = 56; x <= 440; x += 48) {
    if (Math.abs(x - 248) < 28) continue;
    rwCtx.fillRect(x, 26, 24, 68);
    rwCtx.fillRect(x, 930, 24, 68);
  }
  // Runway designation numbers
  rwCtx.font = 'bold 58px sans-serif';
  rwCtx.textAlign = 'center';
  rwCtx.fillText('09', 256, 154);
  rwCtx.save();
  rwCtx.translate(256, 870);
  rwCtx.rotate(Math.PI);
  rwCtx.fillText('27', 0, 0);
  rwCtx.restore();
  // Centerline dashes
  for (let y = 190; y < 835; y += 54) {
    rwCtx.fillRect(249, y, 14, 30);
  }
  // Touchdown bars
  for (const ty of [220, 770]) {
    rwCtx.fillRect(108, ty, 36, 36);
    rwCtx.fillRect(368, ty, 36, 36);
  }
  const runwayMap = configureColorTexture(rwC, maxAniso);
  allTextures.push(runwayMap);

  // 12. Airport Helipad Circle ('H')
  const [hpC, hpCtx] = createCanvas(256, 256);
  hpCtx.fillStyle = '#363940';
  hpCtx.fillRect(0, 0, 256, 256);
  hpCtx.strokeStyle = '#eab308';
  hpCtx.lineWidth = 10;
  hpCtx.beginPath();
  hpCtx.arc(128, 128, 102, 0, Math.PI * 2);
  hpCtx.stroke();
  hpCtx.strokeStyle = 'rgba(244, 240, 230, 0.85)';
  hpCtx.lineWidth = 6;
  hpCtx.beginPath();
  hpCtx.arc(128, 128, 82, 0, Math.PI * 2);
  hpCtx.stroke();
  hpCtx.fillStyle = '#eab308';
  hpCtx.fillRect(88, 72, 18, 112);
  hpCtx.fillRect(150, 72, 18, 112);
  hpCtx.fillRect(88, 119, 80, 18);
  const helipadMap = configureColorTexture(hpC, maxAniso);
  allTextures.push(helipadMap);

  // 13. City-Specific Airport Terminal Signboard
  const airportBannerLabels: Record<CityId, { title: string; sub: string; accent: string }> = {
    mumbai: {
      title: 'CSMIA MUMBAI · BOM',
      sub: 'TERMINAL 2 · CHHATRAPATI SHIVAJI INT’L',
      accent: '#e6b347',
    },
    ahmedabad: {
      title: 'SVPI AHMEDABAD · AMD',
      sub: 'SARDAR VALLABHBHAI PATEL INT’L AIRPORT',
      accent: '#f59e0b',
    },
    kochi: {
      title: 'COCHIN AIRPORT · COK',
      sub: 'NEDUMBASSERY INT’L · KERALA TERMINAL',
      accent: '#34d399',
    },
    delhi: {
      title: 'IGI NEW DELHI · DEL',
      sub: 'TERMINAL 3 · INDIRA GANDHI INT’L',
      accent: '#fb923c',
    },
    chennai: {
      title: 'CHENNAI INT’L · MAA',
      sub: 'MEENAMBAKKAM TERMINAL · TAMIL NADU',
      accent: '#f472b6',
    },
    thiruvananthapuram: {
      title: 'TRIVANDRUM INT’L · TRV',
      sub: 'KERALA CAPITAL TERMINAL · CHACKAI',
      accent: '#2dd4bf',
    },
  };
  const ab = airportBannerLabels[cityId];
  const [apC, apCtx] = createScaledCanvas(512, 128);
  apCtx.fillStyle = '#0e1726';
  apCtx.fillRect(0, 0, 512, 128);
  apCtx.strokeStyle = ab.accent;
  apCtx.lineWidth = 6;
  apCtx.strokeRect(6, 6, 500, 116);
  apCtx.fillStyle = ab.accent;
  apCtx.font = 'bold 16px sans-serif';
  apCtx.textAlign = 'center';
  apCtx.fillText('✈ INTERNATIONAL ARRIVALS & DEPARTURES ✈', 256, 34);
  apCtx.fillStyle = '#f8fafc';
  apCtx.font = 'bold 34px sans-serif';
  apCtx.fillText(ab.title, 256, 76, 470);
  apCtx.fillStyle = '#cbd5e1';
  apCtx.font = 'bold 15px sans-serif';
  apCtx.fillText(ab.sub, 256, 104, 470);
  const airportSignMap = configureColorTexture(apC, maxAniso);
  allTextures.push(airportSignMap);

  // 14. Soft Multi-Lobed Volumetric Golden Dust / Street Haze Puff
  const [dcC, dcCtx] = createCanvas(256, 256);
  dcCtx.clearRect(0, 0, 256, 256);
  const lobes: [number, number, number, number][] = [
    [128, 128, 118, 0.34],
    [96, 118, 78, 0.22],
    [160, 134, 82, 0.22],
    [132, 96, 70, 0.18],
  ];
  for (const [lx, ly, lr, alpha] of lobes) {
    const dg = dcCtx.createRadialGradient(lx, ly, 4, lx, ly, lr);
    dg.addColorStop(0, `rgba(255, 240, 195, ${alpha})`);
    dg.addColorStop(0.45, `rgba(216, 184, 102, ${alpha * 0.55})`);
    dg.addColorStop(1, 'rgba(180, 148, 72, 0)');
    dcCtx.fillStyle = dg;
    dcCtx.beginPath();
    dcCtx.arc(lx, ly, lr, 0, Math.PI * 2);
    dcCtx.fill();
  }
  const dustCloudMap = new THREE.CanvasTexture(dcC);
  dustCloudMap.colorSpace = THREE.SRGBColorSpace;
  allTextures.push(dustCloudMap);

  // 15. Iconic Weathered Regional Overhead Street Banner
  const cityBannerSpecs: Record<
    CityId,
    { bg: string; border: string; title: string; sub: string; footer: string; titleColor: string }
  > = {
    mumbai: {
      bg: '#e5af1a',
      border: '#991b1b',
      title: 'बाजार चौक · मुंबई मार्केट',
      sub: 'ताज़ा कटिंग चाय · स्पेशल वड़ापाव · 24 HRS',
      footer: '★ BOMBAY SUPER BAZAAR · DADAR ★',
      titleColor: '#7c2d12',
    },
    ahmedabad: {
      bg: '#f59e0b',
      border: '#7c2d12',
      title: 'માણેક ચોક · અમદાવાદ',
      sub: 'ગરમા ગરમ ફાફડા-જલેબી · મસાલા ચા',
      footer: '★ MANEK CHOWK · SABARMATI BAZAAR ★',
      titleColor: '#451a03',
    },
    kochi: {
      bg: '#0f766e',
      border: '#fcd34d',
      title: 'FORT KOCHI · SPICE HARBOUR',
      sub: 'FRESH KARIMEEN · SULAIMANI CHAI · COIR',
      footer: '★ MALABAR COCHIN · HERITAGE MARKET ★',
      titleColor: '#fef9c3',
    },
    delhi: {
      bg: '#b91c1c',
      border: '#facc15',
      title: 'चांदनी चौक · दिल्ली बाजार',
      sub: 'छोले भटूरे · कुल्हड़ चाय · करोल बाग',
      footer: '★ CONNAUGHT PLACE · CAPITAL EXPRESS ★',
      titleColor: '#fef08a',
    },
    chennai: {
      bg: '#be185d',
      border: '#fde047',
      title: 'T. NAGAR · PONDY BAZAAR',
      sub: 'FILTER KAAPI · KANCHIPURAM SILKS · SUNDAL',
      footer: '★ ANNA SALAI · MARINA BAZAAR ★',
      titleColor: '#fef9c3',
    },
    thiruvananthapuram: {
      bg: '#f5eedc',
      border: '#b45309',
      title: 'EAST FORT · TRIVANDRUM',
      sub: 'KERALA KASAVU · SPICES · CHALAI BAZAAR',
      footer: '★ KERALA CAPITAL · KOWDIAR BAZAAR ★',
      titleColor: '#78350f',
    },
  };
  const cbSpec = cityBannerSpecs[cityId];
  const [ybC, ybCtx] = createScaledCanvas(512, 256);
  ybCtx.fillStyle = cbSpec.bg;
  ybCtx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 16; i++) {
    const gy = i * 16;
    ybCtx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(24, 18, 12, 0.1)';
    ybCtx.fillRect(0, gy, 512, 8);
  }
  ybCtx.strokeStyle = cbSpec.border;
  ybCtx.lineWidth = 10;
  ybCtx.strokeRect(10, 10, 492, 236);
  ybCtx.fillStyle = cbSpec.titleColor;
  ybCtx.font = 'bold 46px sans-serif';
  ybCtx.textAlign = 'center';
  ybCtx.fillText(cbSpec.title, 256, 98, 468);
  ybCtx.fillStyle = cityId === 'kochi' || cityId === 'delhi' || cityId === 'chennai' ? '#ffffff' : '#1f2937';
  ybCtx.font = 'bold 26px sans-serif';
  ybCtx.fillText(cbSpec.sub, 256, 158, 468);
  ybCtx.fillStyle = cbSpec.border;
  ybCtx.font = 'bold 22px sans-serif';
  ybCtx.fillText(cbSpec.footer, 256, 208, 468);
  const yellowBannerMap = configureColorTexture(ybC, maxAniso);
  allTextures.push(yellowBannerMap);

  // 16. Courier Delivery Backpack Box Texture (Black + Golden-Yellow Lid & Cheetah Emblem)
  const [dbC, dbCtx] = createCanvas(256, 256);
  dbCtx.fillStyle = '#141519';
  dbCtx.fillRect(0, 0, 256, 256);
  // Golden-yellow insulated courier front/top flap
  dbCtx.fillStyle = '#eab308';
  dbCtx.fillRect(18, 16, 220, 152);
  dbCtx.strokeStyle = '#18181b';
  dbCtx.lineWidth = 5;
  dbCtx.strokeRect(22, 20, 212, 144);
  // Stylized leaping courier silhouette
  dbCtx.fillStyle = '#18181b';
  dbCtx.beginPath();
  dbCtx.ellipse(128, 64, 24, 9, -0.25, 0, Math.PI * 2);
  dbCtx.fill();
  dbCtx.beginPath();
  dbCtx.arc(154, 52, 7, 0, Math.PI * 2);
  dbCtx.fill();
  dbCtx.fillRect(96, 66, 14, 5);
  dbCtx.fillRect(138, 68, 16, 5);
  // Hindi & English courier branding
  dbCtx.font = 'bold 28px sans-serif';
  dbCtx.textAlign = 'center';
  dbCtx.fillText('देसी एक्सप्रेस', 128, 114);
  dbCtx.font = 'bold 20px sans-serif';
  dbCtx.fillText('DESI DELIVERY', 128, 145);
  // Reflective safety stripes on black lower pouch
  dbCtx.fillStyle = '#eab308';
  dbCtx.fillRect(28, 198, 200, 12);
  dbCtx.fillStyle = '#cbd5e1';
  dbCtx.fillRect(28, 214, 200, 5);
  const deliveryBoxMap = configureColorTexture(dbC, maxAniso);
  allTextures.push(deliveryBoxMap);

  // 17. Carved Sandstone Temple Shikhara Facade Texture
  const [tsC, tsCtx] = createScaledCanvas(512, 512);
  tsCtx.fillStyle = '#b48b57';
  tsCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    tsCtx.fillStyle = y % 64 === 0 ? 'rgba(65, 42, 22, 0.35)' : 'rgba(245, 212, 155, 0.18)';
    tsCtx.fillRect(0, y, 512, 7);
    tsCtx.fillStyle = 'rgba(42, 26, 12, 0.24)';
    tsCtx.fillRect(0, y + 7, 512, 3);
  }
  for (let x = 24; x < 512; x += 64) {
    tsCtx.fillStyle = 'rgba(72, 46, 22, 0.3)';
    tsCtx.fillRect(x, 0, 12, 512);
    tsCtx.fillStyle = 'rgba(255, 226, 175, 0.16)';
    tsCtx.fillRect(x + 12, 0, 6, 512);
  }
  const templeStoneMap = configureColorTexture(tsC, maxAniso, 2, 2);
  allTextures.push(templeStoneMap);

  // 18. City-Specific Coastal / River Beach Sand with Gentle Ripples
  const [saC, saCtx] = createScaledCanvas(512, 512);
  const sandGrad = saCtx.createLinearGradient(0, 0, 0, 512);
  if (cityId === 'kochi' || cityId === 'thiruvananthapuram') {
    sandGrad.addColorStop(0, '#ebd5a4');
    sandGrad.addColorStop(0.68, '#dec287');
    sandGrad.addColorStop(0.88, '#c2a266');
    sandGrad.addColorStop(1, '#967948');
  } else if (cityId === 'ahmedabad' || cityId === 'delhi') {
    sandGrad.addColorStop(0, '#ccb78c');
    sandGrad.addColorStop(0.68, '#bfa678');
    sandGrad.addColorStop(0.88, '#a3895c');
    sandGrad.addColorStop(1, '#7c6541');
  } else {
    sandGrad.addColorStop(0, '#dfc189');
    sandGrad.addColorStop(0.68, '#d4b276');
    sandGrad.addColorStop(0.88, '#b89359');
    sandGrad.addColorStop(1, '#8c6d42');
  }
  saCtx.fillStyle = sandGrad;
  saCtx.fillRect(0, 0, 512, 512);
  // Subtle wind-blown beach ripples
  for (let y = 8; y < 512; y += 14) {
    saCtx.strokeStyle = y > 390 ? 'rgba(255, 245, 224, 0.14)' : 'rgba(138, 104, 56, 0.12)';
    saCtx.lineWidth = 2;
    saCtx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const wy = y + Math.sin(x * 0.05 + y * 0.08) * 2.5;
      if (x === 0) saCtx.moveTo(x, wy);
      else saCtx.lineTo(x, wy);
    }
    saCtx.stroke();
  }
  // Fine sand grains & tiny coastal shells
  for (let i = 0; i < Math.round(4500 * grainScale); i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    saCtx.fillStyle =
      i % 19 === 0
        ? 'rgba(255, 248, 232, 0.42)'
        : i % 2 === 0
          ? 'rgba(120, 90, 48, 0.16)'
          : 'rgba(245, 218, 162, 0.16)';
    saCtx.fillRect(gx, gy, i % 19 === 0 ? 3 : 2, 2);
  }
  const sandMap = configureColorTexture(saC, maxAniso, 3, 1);
  allTextures.push(sandMap);

  return {
    asphaltMap,
    asphaltRoughness,
    asphaltNormalMap,
    sidewalkMap,
    sidewalkNormalMap,
    crosswalkMap,
    facadeTextures,
    facadeEmissiveTextures,
    facadeNormalMap,
    shopSignTextures,
    gunShopSign,
    carShopSign,
    paanShopSign,
    bankSign,
    barricadeMap,
    awningStripes,
    waterNormal,
    contactShadowMap,
    lampHaloMap,
    dustCloudMap,
    yellowBannerMap,
    deliveryBoxMap,
    templeStoneMap,
    runwayMap,
    helipadMap,
    airportSignMap,
    sandMap,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
