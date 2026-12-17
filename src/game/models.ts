import * as THREE from 'three';
import { VehicleKind, WeaponId } from '../types/game';
import { ProceduralTexturePack } from './textures';

export interface VehicleVisuals {
  root: THREE.Group;
  chassis: THREE.Group;
  wheels: THREE.Mesh[];
  frontSteerPivots: THREE.Group[];
  mainRotor?: THREE.Group;
  tailRotor?: THREE.Group;
  propeller?: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  brakelightMat: THREE.MeshStandardMaterial;
  policeLightRed?: THREE.MeshStandardMaterial;
  policeLightBlue?: THREE.MeshStandardMaterial;
  contactShadow: THREE.Mesh;
}

export type CharacterPreset =
  | 'rony'
  | 'meera'
  | 'kabir'
  | 'rathore'
  | 'nair'
  | 'aarav'
  | 'kavya'
  | 'jk_modi'
  | 'nikhil'
  | 'ananya'
  | 'matt_thomas'
  | 'arjun'
  | 'meenu'
  | 'pk_nair'
  | 'karthik'
  | 'divya'
  | 'suri_reddy'
  | 'kabir_verma'
  | 'rhea'
  | 'dk_bansal'
  | 'mercenary'
  | 'pedestrian'
  | 'police';

export interface CharacterVisuals {
  root: THREE.Group;
  torso: THREE.Mesh;
  shirtMat: THREE.MeshStandardMaterial;
  head: THREE.Group;
  riderHelmet?: THREE.Group;
  deliveryPack?: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftShinPivot: THREE.Group;
  rightShinPivot: THREE.Group;
  weaponAnchor: THREE.Group;
  weaponMeshes: Record<WeaponId, THREE.Group>;
  contactShadow: THREE.Mesh;
  disposeMaterials: () => void;
}

/**
 * Extrudes a 2D side silhouette (shapeX = forward +Z, shapeY = height +Y)
 * symmetrically along world X so vehicles have smooth curved fenders, sloped hoods, and beveled edges.
 */
function extrudeSideProfile(
  shape: THREE.Shape,
  width: number,
  bevelSize = 0.05,
  bevelThickness = 0.06,
): THREE.ExtrudeGeometry {
  const depth = Math.max(0.04, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

interface ModelAssetPool {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  wheels: Map<string, { tireGeo: THREE.BufferGeometry; rimGeo: THREE.BufferGeometry; hubGeo: THREE.BufferGeometry }>;
  tireMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  contactShadowGeo: THREE.PlaneGeometry;
  contactShadowMat: THREE.MeshBasicMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  playerSkinMat: THREE.MeshPhysicalMaterial;
  npcSkinMats: THREE.MeshPhysicalMaterial[];
  hairMats: THREE.MeshStandardMaterial[];
  pantsMats: THREE.MeshStandardMaterial[];
  policePantsMat: THREE.MeshStandardMaterial;
  playerPantsMat: THREE.MeshStandardMaterial;
  eyeWhiteMat: THREE.MeshStandardMaterial;
  irisMat: THREE.MeshStandardMaterial;
  mouthMat: THREE.MeshStandardMaterial;
  sunglassMat: THREE.MeshStandardMaterial;
  turbanMats: THREE.MeshStandardMaterial[];
  bagMats: THREE.MeshStandardMaterial[];
  hatStrawMat: THREE.MeshStandardMaterial;
  hatRibbonMat: THREE.MeshStandardMaterial;
  badgeGoldMat: THREE.MeshStandardMaterial;
  collarWhiteMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  soleMat: THREE.MeshStandardMaterial;
  gunMetal: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  trimPlasticMat: THREE.MeshStandardMaterial;
  policeCapMat: THREE.MeshStandardMaterial;
  lathiMat: THREE.MeshStandardMaterial;
  ferruleMat: THREE.MeshStandardMaterial;
  rpgTubeMat: THREE.MeshStandardMaterial;
  rpgWarheadMat: THREE.MeshStandardMaterial;
  charGeos: {
    torso: THREE.LatheGeometry;
    pelvis: THREE.CylinderGeometry;
    belt: THREE.CylinderGeometry;
    neck: THREE.CylinderGeometry;
    skull: THREE.SphereGeometry;
    jaw: THREE.SphereGeometry;
    ear: THREE.SphereGeometry;
    eyeWhite: THREE.SphereGeometry;
    eyeIris: THREE.SphereGeometry;
    brow: THREE.BoxGeometry;
    noseBridge: THREE.BoxGeometry;
    noseTip: THREE.SphereGeometry;
    mouth: THREE.CapsuleGeometry;
    mustache: THREE.CapsuleGeometry;
    beard: THREE.SphereGeometry;
    sunglassLens: THREE.BoxGeometry;
    sunglassBridge: THREE.BoxGeometry;
    capCrown: THREE.CylinderGeometry;
    visor: THREE.CylinderGeometry;
    hair: THREE.SphereGeometry;
    hairParted: THREE.SphereGeometry;
    hairBun: THREE.SphereGeometry;
    turbanBase: THREE.SphereGeometry;
    turbanFold: THREE.CylinderGeometry;
    hatBrim: THREE.CylinderGeometry;
    hatCrown: THREE.CylinderGeometry;
    collarTrim: THREE.CylinderGeometry;
    kurtaSkirt: THREE.CylinderGeometry;
    tiePlate: THREE.BoxGeometry;
    lanyardCard: THREE.BoxGeometry;
    tacticalVest: THREE.BoxGeometry;
    slingBag: THREE.BoxGeometry;
    backpack: THREE.BoxGeometry;
    badgePlate: THREE.BoxGeometry;
    shoulder: THREE.SphereGeometry;
    upperArm: THREE.CylinderGeometry;
    elbow: THREE.SphereGeometry;
    forearm: THREE.CylinderGeometry;
    handPalm: THREE.BoxGeometry;
    handThumb: THREE.CapsuleGeometry;
    thigh: THREE.CylinderGeometry;
    knee: THREE.SphereGeometry;
    calf: THREE.LatheGeometry;
    shoeBody: THREE.CapsuleGeometry;
    shoeSole: THREE.BoxGeometry;
    lathiStick: THREE.CylinderGeometry;
    ferrule: THREE.CylinderGeometry;
    pSlide: THREE.CapsuleGeometry;
    pGrip: THREE.CapsuleGeometry;
    akReceiver: THREE.CapsuleGeometry;
    akBarrel: THREE.CylinderGeometry;
    akStock: THREE.CapsuleGeometry;
    akMag: THREE.TubeGeometry;
    rpgTube: THREE.CylinderGeometry;
    rpgFlare: THREE.CylinderGeometry;
    rpgWarhead: THREE.ConeGeometry;
  };
}

const modelPools = new WeakMap<ProceduralTexturePack, ModelAssetPool>();

function getModelPool(textures: ProceduralTexturePack, isSoftwareGl: boolean): ModelAssetPool {
  const existing = modelPools.get(textures);
  if (existing) return existing;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  contactShadowGeo.rotateX(-Math.PI / 2);

  const akMagCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, 0.16),
    new THREE.Vector3(0, -0.08, 0.18),
    new THREE.Vector3(0, -0.16, 0.24),
  ]);

  const makeSkinMat = (hex: number) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.56,
        metalness: 0.0,
        clearcoat: 0.06,
        clearcoatRoughness: 0.65,
        sheen: 0.45,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(0xffc9ad),
      }),
    );

  // Anatomical sculpted torso (broad upper chest/shoulders tapering smoothly into waist)
  const torsoProfile = [
    new THREE.Vector2(0.01, -0.28),
    new THREE.Vector2(0.148, -0.27),
    new THREE.Vector2(0.144, -0.14),
    new THREE.Vector2(0.162, 0.02),
    new THREE.Vector2(0.194, 0.18),
    new THREE.Vector2(0.182, 0.27),
    new THREE.Vector2(0.075, 0.3),
    new THREE.Vector2(0.01, 0.31),
  ];

  // Sculpted calf/shin profile
  const calfProfile = [
    new THREE.Vector2(0.036, -0.34),
    new THREE.Vector2(0.044, -0.22),
    new THREE.Vector2(0.065, -0.09),
    new THREE.Vector2(0.068, -0.02),
    new THREE.Vector2(0.062, 0.0),
  ];

  const pool: ModelAssetPool = {
    geometries,
    materials,
    wheels: new Map(),
    tireMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x191a1e,
        roughness: 0.86,
        metalness: 0.06,
      }),
    ),
    rimMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd8dfe8,
        roughness: 0.16,
        metalness: 0.92,
        envMapIntensity: 1.6,
      }),
    ),
    contactShadowGeo,
    contactShadowMat: trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    ),
    glassMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0e141c,
        roughness: 0.04,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 1.0,
        envMapIntensity: 2.0,
        transparent: true,
        opacity: isSoftwareGl ? 0.78 : 0.88,
      }),
    ),
    chromeMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6ebf2,
        roughness: 0.11,
        metalness: 0.96,
        envMapIntensity: 1.85,
      }),
    ),
    trimMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1b1d22,
        roughness: 0.74,
        metalness: 0.18,
      }),
    ),
    playerSkinMat: makeSkinMat(0xa5714e),
    npcSkinMats: [
      makeSkinMat(0xb98562),
      makeSkinMat(0xa26d4b),
      makeSkinMat(0x89573a),
      makeSkinMat(0x6f4329),
    ],
    hairMats: [
      trackMat(new THREE.MeshStandardMaterial({ color: 0x161413, roughness: 0.86 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x2b2019, roughness: 0.85 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x4b4744, roughness: 0.88 })),
    ],
    pantsMats: [
      trackMat(new THREE.MeshStandardMaterial({ color: 0x252d3a, roughness: 0.82 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.82 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x6f634c, roughness: 0.84 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x394536, roughness: 0.84 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xbaa882, roughness: 0.85 })),
    ],
    policePantsMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x9c8252, roughness: 0.8 })),
    playerPantsMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2530, roughness: 0.82 })),
    eyeWhiteMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35 })),
    irisMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x171210, roughness: 0.2 })),
    mouthMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x733a30, roughness: 0.62 })),
    sunglassMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.14, metalness: 0.75 })),
    turbanMats: [
      trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.74 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.72 })),
    ],
    bagMats: [
      trackMat(new THREE.MeshStandardMaterial({ color: 0x734525, roughness: 0.76 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x434d37, roughness: 0.82 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x253244, roughness: 0.8 })),
    ],
    hatStrawMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xd6b87c, roughness: 0.88 })),
    hatRibbonMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 })),
    badgeGoldMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.88, roughness: 0.24 })),
    collarWhiteMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.75 })),
    shoeMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.56 })),
    soleMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xdcd7cc, roughness: 0.82 })),
    gunMetal: trackMat(new THREE.MeshStandardMaterial({ color: 0x22252b, metalness: 0.85, roughness: 0.28 })),
    woodMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x6b3e22, roughness: 0.74 })),
    trimPlasticMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.85 })),
    policeCapMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x223868, roughness: 0.58 })),
    lathiMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x9c7238, roughness: 0.72 })),
    ferruleMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a438, metalness: 0.85, roughness: 0.28 })),
    rpgTubeMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4d34, roughness: 0.62, metalness: 0.25 })),
    rpgWarheadMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x4b5e42, roughness: 0.5 })),
    charGeos: {
      torso: trackGeo(new THREE.LatheGeometry(torsoProfile, 16)),
      pelvis: trackGeo(new THREE.CylinderGeometry(0.16, 0.155, 0.14, 12)),
      belt: trackGeo(new THREE.CylinderGeometry(0.172, 0.172, 0.055, 12)),
      neck: trackGeo(new THREE.CylinderGeometry(0.052, 0.064, 0.11, 10)),
      skull: trackGeo(new THREE.SphereGeometry(0.128, 16, 14)),
      jaw: trackGeo(new THREE.SphereGeometry(0.095, 12, 10)),
      ear: trackGeo(new THREE.SphereGeometry(0.026, 8, 6)),
      eyeWhite: trackGeo(new THREE.SphereGeometry(0.017, 8, 6)),
      eyeIris: trackGeo(new THREE.SphereGeometry(0.01, 8, 6)),
      brow: trackGeo(new THREE.BoxGeometry(0.036, 0.009, 0.012)),
      noseBridge: trackGeo(new THREE.BoxGeometry(0.018, 0.034, 0.022)),
      noseTip: trackGeo(new THREE.SphereGeometry(0.013, 8, 6)),
      mouth: trackGeo(new THREE.CapsuleGeometry(0.006, 0.028, 4, 6)),
      mustache: trackGeo(new THREE.CapsuleGeometry(0.009, 0.044, 4, 6)),
      beard: trackGeo(new THREE.SphereGeometry(0.115, 12, 8, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44)),
      sunglassLens: trackGeo(new THREE.BoxGeometry(0.048, 0.026, 0.014)),
      sunglassBridge: trackGeo(new THREE.BoxGeometry(0.126, 0.008, 0.012)),
      capCrown: trackGeo(new THREE.CylinderGeometry(0.152, 0.132, 0.09, 14)),
      visor: trackGeo(new THREE.CylinderGeometry(0.138, 0.138, 0.022, 12, 1, false, -0.8, 1.6)),
      hair: trackGeo(new THREE.SphereGeometry(0.134, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairParted: trackGeo(new THREE.SphereGeometry(0.138, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.66)),
      hairBun: trackGeo(new THREE.SphereGeometry(0.068, 10, 8)),
      turbanBase: trackGeo(new THREE.SphereGeometry(0.158, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      turbanFold: trackGeo(new THREE.CylinderGeometry(0.15, 0.162, 0.09, 14)),
      hatBrim: trackGeo(new THREE.CylinderGeometry(0.24, 0.25, 0.016, 16)),
      hatCrown: trackGeo(new THREE.CylinderGeometry(0.132, 0.146, 0.095, 14)),
      collarTrim: trackGeo(new THREE.CylinderGeometry(0.088, 0.118, 0.05, 12)),
      kurtaSkirt: trackGeo(new THREE.CylinderGeometry(0.17, 0.205, 0.26, 12)),
      tiePlate: trackGeo(new THREE.BoxGeometry(0.042, 0.24, 0.018)),
      lanyardCard: trackGeo(new THREE.BoxGeometry(0.055, 0.075, 0.015)),
      tacticalVest: trackGeo(new THREE.BoxGeometry(0.39, 0.42, 0.28)),
      slingBag: trackGeo(new THREE.BoxGeometry(0.08, 0.2, 0.18)),
      backpack: trackGeo(new THREE.BoxGeometry(0.25, 0.34, 0.14)),
      badgePlate: trackGeo(new THREE.BoxGeometry(0.036, 0.036, 0.012)),
      shoulder: trackGeo(new THREE.SphereGeometry(0.066, 10, 8)),
      upperArm: trackGeo(new THREE.CylinderGeometry(0.058, 0.048, 0.24, 10)),
      elbow: trackGeo(new THREE.SphereGeometry(0.048, 8, 6)),
      forearm: trackGeo(new THREE.CylinderGeometry(0.047, 0.035, 0.22, 10)),
      handPalm: trackGeo(new THREE.BoxGeometry(0.042, 0.078, 0.062)),
      handThumb: trackGeo(new THREE.CapsuleGeometry(0.012, 0.028, 4, 6)),
      thigh: trackGeo(new THREE.CylinderGeometry(0.084, 0.064, 0.38, 12)),
      knee: trackGeo(new THREE.SphereGeometry(0.064, 10, 8)),
      calf: trackGeo(new THREE.LatheGeometry(calfProfile, 12)),
      shoeBody: trackGeo(new THREE.CapsuleGeometry(0.052, 0.125, 6, 10)),
      shoeSole: trackGeo(new THREE.BoxGeometry(0.098, 0.028, 0.23)),
      lathiStick: trackGeo(new THREE.CylinderGeometry(0.02, 0.026, 0.92, 8)),
      ferrule: trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8)),
      pSlide: trackGeo(new THREE.CapsuleGeometry(0.026, 0.2, 4, 8)),
      pGrip: trackGeo(new THREE.CapsuleGeometry(0.022, 0.09, 4, 6)),
      akReceiver: trackGeo(new THREE.CapsuleGeometry(0.034, 0.28, 4, 8)),
      akBarrel: trackGeo(new THREE.CylinderGeometry(0.014, 0.016, 0.36, 8)),
      akStock: trackGeo(new THREE.CapsuleGeometry(0.028, 0.18, 4, 6)),
      akMag: trackGeo(new THREE.TubeGeometry(akMagCurve, 8, 0.022, 6, false)),
      rpgTube: trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.95, 12)),
      rpgFlare: trackGeo(new THREE.CylinderGeometry(0.072, 0.05, 0.12, 12)),
      rpgWarhead: trackGeo(new THREE.ConeGeometry(0.075, 0.22, 12)),
    },
  };

  modelPools.set(textures, pool);
  return pool;
}

export function disposeModelPool(textures: ProceduralTexturePack): void {
  const pool = modelPools.get(textures);
  if (!pool) return;
  pool.geometries.forEach((g) => g.dispose());
  pool.materials.forEach((m) => m.dispose());
  modelPools.delete(textures);
}

function createWheel(radius: number, width: number, pool: ModelAssetPool): THREE.Mesh {
  const key = `${radius.toFixed(3)}_${width.toFixed(3)}`;
  let cached = pool.wheels.get(key);
  if (!cached) {
    const rInner = radius * 0.56;
    const hw = width * 0.5;
    const pts = [
      new THREE.Vector2(rInner, -hw * 0.88),
      new THREE.Vector2(radius * 0.92, -hw),
      new THREE.Vector2(radius, -hw * 0.68),
      new THREE.Vector2(radius, hw * 0.68),
      new THREE.Vector2(radius * 0.92, hw),
      new THREE.Vector2(rInner, hw * 0.88),
    ];
    const tireGeo = new THREE.LatheGeometry(pts, 20);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(rInner, rInner, width * 0.86, 14);
    rimGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.SphereGeometry(radius * 0.24, 10, 6);
    pool.geometries.push(tireGeo, rimGeo, hubGeo);
    cached = { tireGeo, rimGeo, hubGeo };
    pool.wheels.set(key, cached);
  }

  const mesh = new THREE.Mesh(cached.tireGeo, pool.tireMat);
  const rim = new THREE.Mesh(cached.rimGeo, pool.rimMat);
  mesh.add(rim);

  const hubCap = new THREE.Mesh(cached.hubGeo, pool.rimMat);
  hubCap.scale.set(0.45, 1, 1);
  hubCap.position.x = width * 0.42;
  const hubCapL = hubCap.clone();
  hubCapL.position.x = -width * 0.42;
  mesh.add(hubCap, hubCapL);

  return mesh;
}

function makeContactShadow(
  w: number,
  d: number,
  pool: ModelAssetPool,
): THREE.Mesh {
  const m = new THREE.Mesh(pool.contactShadowGeo, pool.contactShadowMat);
  m.scale.set(w, 1, d);
  m.position.y = 0.025;
  return m;
}

export function buildVehicleModel(
  kind: VehicleKind,
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean,
): VehicleVisuals {
  const pool = getModelPool(textures, isSoftwareGl);
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const wheels: THREE.Mesh[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: 0xffe4a3,
    emissiveIntensity: 3.1,
    roughness: 0.1,
  });
  const brakelightMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0xff2626,
    emissiveIntensity: 1.35,
    roughness: 0.16,
  });
  const glassMat = pool.glassMat;
  const chromeMat = pool.chromeMat;
  const trimMat = pool.trimMat;

  let policeLightRed: THREE.MeshStandardMaterial | undefined;
  let policeLightBlue: THREE.MeshStandardMaterial | undefined;

  if (kind === 'auto') {
    // Classic Indian Bajaj 3-Wheeler Auto-Rickshaw with curved cowl & arched canopy
    const lowerMat = new THREE.MeshPhysicalMaterial({
      color: 0x18191d,
      roughness: 0.26,
      metalness: 0.34,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.65,
    });
    const yellowMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6a817,
      roughness: 0.22,
      metalness: 0.22,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.65,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xd89f1b,
      roughness: 0.84,
      metalness: 0.03,
    });

    // Sculpted side-profile lower body (curved nose + sloped front deck + rear passenger tub)
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-1.14, 0.28);
    hullShape.lineTo(0.88, 0.24);
    hullShape.quadraticCurveTo(1.18, 0.26, 1.18, 0.56);
    hullShape.quadraticCurveTo(1.16, 0.86, 0.78, 0.94);
    hullShape.lineTo(0.32, 0.52);
    hullShape.lineTo(-0.34, 0.52);
    hullShape.lineTo(-0.46, 0.96);
    hullShape.lineTo(-1.12, 0.94);
    hullShape.quadraticCurveTo(-1.2, 0.62, -1.14, 0.28);

    const hullMesh = new THREE.Mesh(extrudeSideProfile(hullShape, 1.32, 0.05, 0.06), lowerMat);
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    chassis.add(hullMesh);

    // Classic yellow beltline trim & front cowl fairing
    const cowlShape = new THREE.Shape();
    cowlShape.moveTo(0.54, 0.56);
    cowlShape.lineTo(1.12, 0.54);
    cowlShape.quadraticCurveTo(1.18, 0.84, 0.76, 0.96);
    cowlShape.lineTo(0.56, 0.86);
    cowlShape.closePath();
    const cowlMesh = new THREE.Mesh(extrudeSideProfile(cowlShape, 1.18, 0.04, 0.05), yellowMat);
    cowlMesh.castShadow = true;
    chassis.add(cowlMesh);

    const sideBand = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11, 0.78, 4, 8),
      yellowMat,
    );
    sideBand.rotation.x = Math.PI / 2;
    sideBand.scale.set(1.0, 1.0, 0.9);
    sideBand.position.set(0.62, 0.84, -0.78);
    const sideBandL = sideBand.clone();
    sideBandL.position.x = -0.62;
    chassis.add(sideBand, sideBandL);

    // Curved windshield & chrome surround
    const wsFrame = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.64, 0.72, 16, 1, true, -0.58, 1.16),
      glassMat,
    );
    wsFrame.position.set(0, 1.24, 0.35);
    wsFrame.rotation.x = -0.18;
    wsFrame.scale.set(0.95, 1.0, 1.05);
    chassis.add(wsFrame);

    // Arched rounded canvas roof + soft back drape
    const canopyShape = new THREE.Shape();
    canopyShape.moveTo(-1.14, 0.94);
    canopyShape.lineTo(-1.14, 1.48);
    canopyShape.quadraticCurveTo(-0.55, 1.69, 0.1, 1.66);
    canopyShape.quadraticCurveTo(0.68, 1.62, 0.84, 1.5);
    canopyShape.lineTo(0.76, 1.42);
    canopyShape.quadraticCurveTo(0.1, 1.54, -1.04, 1.46);
    canopyShape.lineTo(-1.04, 0.94);
    canopyShape.closePath();

    const canopyMesh = new THREE.Mesh(extrudeSideProfile(canopyShape, 1.32, 0.04, 0.06), canopyMat);
    canopyMesh.castShadow = true;
    chassis.add(canopyMesh);

    // Tubular roll-cage pillars
    [
      [-0.6, -1.08, 0.68, 1.25],
      [0.6, -1.08, 0.68, 1.25],
      [-0.54, 0.74, 0.62, 1.23],
      [0.54, 0.74, 0.62, 1.23],
    ].forEach(([px, pz, h, cy]) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, h, 8), trimMat);
      pillar.position.set(px, cy, pz);
      chassis.add(pillar);
    });

    // Curved front fender over wheel
    const fender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14, 1, false, -0.7, 1.4),
      yellowMat,
    );
    fender.rotation.z = Math.PI / 2;
    fender.position.set(0, 0.26, 1.02);
    chassis.add(fender);

    // Round chrome headlight bezel + lens
    const hlHousing = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), chromeMat);
    hlHousing.scale.set(1, 1, 0.65);
    hlHousing.position.set(0, 0.74, 1.16);
    const hlLens = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), headlightMat);
    hlLens.scale.set(1, 1, 0.45);
    hlLens.position.set(0, 0.74, 1.21);
    chassis.add(hlHousing, hlLens);

    [-0.5, 0.5].forEach((tx) => {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.1, 4, 8), brakelightMat);
      tail.rotation.z = Math.PI / 2;
      tail.position.set(tx, 0.66, -1.16);
      chassis.add(tail);
    });

    const fPivot = new THREE.Group();
    fPivot.position.set(0, 0.24, 1.02);
    const fWheel = createWheel(0.24, 0.15, pool);
    fPivot.add(fWheel);
    root.add(fPivot);
    frontSteerPivots.push(fPivot);
    wheels.push(fWheel);

    [-0.64, 0.64].forEach((wx) => {
      const rWheel = createWheel(0.24, 0.18, pool);
      rWheel.position.set(wx, 0.24, -0.78);
      root.add(rWheel);
      wheels.push(rWheel);
    });

    const contactShadow = makeContactShadow(1.85, 3.0, pool);
    root.add(contactShadow);
    return { root, chassis, wheels, frontSteerPivots, headlightMat, brakelightMat, contactShadow };
  }

  if (kind === 'bullet') {
    // Royal Bullet 350 Indian Cruiser Motorcycle with Lathe teardrop tank & TubeGeometry exhaust
    const tankMat = new THREE.MeshPhysicalMaterial({
      color: 0x16181c,
      roughness: 0.14,
      metalness: 0.62,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.85,
    });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x62371f, roughness: 0.82 });

    // Cylindrical finned engine + crankcase
    const crankCase = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, 0.26, 6, 12),
      chromeMat,
    );
    crankCase.rotation.x = Math.PI / 2;
    crankCase.position.set(0, 0.4, 0.04);
    crankCase.castShadow = true;
    chassis.add(crankCase);

    const cylBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.28, 12), trimMat);
    cylBlock.position.set(0, 0.58, 0.1);
    cylBlock.rotation.x = 0.15;
    chassis.add(cylBlock);

    // Sculpted Teardrop Tank via LatheGeometry
    const tankPts = [
      new THREE.Vector2(0.01, -0.32),
      new THREE.Vector2(0.1, -0.26),
      new THREE.Vector2(0.14, -0.08),
      new THREE.Vector2(0.175, 0.14),
      new THREE.Vector2(0.15, 0.27),
      new THREE.Vector2(0.01, 0.32),
    ];
    const tankGeo = new THREE.LatheGeometry(tankPts, 18);
    tankGeo.rotateX(Math.PI / 2);
    const tank = new THREE.Mesh(tankGeo, tankMat);
    tank.scale.set(1.05, 0.78, 1.0);
    tank.position.set(0, 0.8, 0.24);
    tank.castShadow = true;
    chassis.add(tank);

    // Contoured leather saddle
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.46, 6, 12), seatMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.15, 0.58, 1.0);
    seat.position.set(0, 0.73, -0.34);
    chassis.add(seat);

    // Curved Chrome Exhaust Pipe via TubeGeometry
    const exhaustCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.12, 0.56, 0.24),
      new THREE.Vector3(0.21, 0.36, 0.08),
      new THREE.Vector3(0.21, 0.31, -0.45),
      new THREE.Vector3(0.21, 0.35, -0.92),
    ]);
    const exhaust = new THREE.Mesh(
      new THREE.TubeGeometry(exhaustCurve, 14, 0.042, 10, false),
      chromeMat,
    );
    chassis.add(exhaust);

    // Twin front forks + curved swept handlebars
    [-0.1, 0.1].forEach((fx) => {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.74, 8), chromeMat);
      fork.position.set(fx, 0.64, 0.74);
      fork.rotation.x = -0.34;
      chassis.add(fork);
    });

    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.36, 0.96, 0.52),
      new THREE.Vector3(-0.18, 0.98, 0.62),
      new THREE.Vector3(0, 0.97, 0.63),
      new THREE.Vector3(0.18, 0.98, 0.62),
      new THREE.Vector3(0.36, 0.96, 0.52),
    ]);
    const handlebar = new THREE.Mesh(new THREE.TubeGeometry(barCurve, 14, 0.022, 8, false), chromeMat);
    chassis.add(handlebar);

    // Curved Fenders
    const fFender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.37, 0.37, 0.14, 14, 1, true, -0.8, 1.6),
      tankMat,
    );
    fFender.rotation.z = Math.PI / 2;
    fFender.position.set(0, 0.34, 0.84);
    const rFender = fFender.clone();
    rFender.position.set(0, 0.34, -0.78);
    chassis.add(fFender, rFender);

    // Chrome Casquette Headlight
    const hlBack = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), chromeMat);
    hlBack.position.set(0, 0.85, 0.8);
    const hlFront = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 12), headlightMat);
    hlFront.scale.set(1, 1, 0.45);
    hlFront.position.set(0, 0.85, 0.87);
    chassis.add(hlBack, hlFront);

    const taillight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), brakelightMat);
    taillight.position.set(0, 0.72, -0.88);
    chassis.add(taillight);

    const fPivot = new THREE.Group();
    fPivot.position.set(0, 0.33, 0.84);
    const fWheel = createWheel(0.33, 0.11, pool);
    fPivot.add(fWheel);
    root.add(fPivot);
    frontSteerPivots.push(fPivot);
    wheels.push(fWheel);

    const rWheel = createWheel(0.33, 0.13, pool);
    rWheel.position.set(0, 0.33, -0.78);
    root.add(rWheel);
    wheels.push(rWheel);

    const contactShadow = makeContactShadow(1.1, 2.5, pool);
    root.add(contactShadow);
    return { root, chassis, wheels, frontSteerPivots, headlightMat, brakelightMat, contactShadow };
  }

  if (kind === 'plane') {
    // Pushpak Air Cruiser — Flyable Single-Engine Propeller Aircraft (+Z nose)
    const fuselageMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1efe8,
      roughness: 0.22,
      metalness: 0.28,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.75,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      roughness: 0.24,
      metalness: 0.35,
      clearcoat: 0.9,
      envMapIntensity: 1.6,
    });

    const fusePts = [
      new THREE.Vector2(0.01, -3.45),
      new THREE.Vector2(0.22, -2.8),
      new THREE.Vector2(0.45, -1.4),
      new THREE.Vector2(0.68, 0.3),
      new THREE.Vector2(0.66, 1.85),
      new THREE.Vector2(0.5, 2.75),
      new THREE.Vector2(0.18, 3.15),
    ];
    const fuseGeo = new THREE.LatheGeometry(fusePts, 18);
    fuseGeo.rotateX(Math.PI / 2);
    const fuselage = new THREE.Mesh(fuseGeo, fuselageMat);
    fuselage.scale.set(0.95, 1.08, 1.0);
    fuselage.position.set(0, 1.08, 0);
    fuselage.castShadow = true;
    fuselage.receiveShadow = true;
    chassis.add(fuselage);

    // Cabin dorsal canopy + tinted windshield
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.6, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      glassMat,
    );
    canopy.scale.set(0.95, 0.85, 2.1);
    canopy.position.set(0, 1.44, 0.45);
    chassis.add(canopy);

    // High-mounted swept wings (ExtrudeGeometry: rotateX(-PI/2) => z' = -y)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0.2, -0.78);
    wingShape.lineTo(4.65, -0.35);
    wingShape.lineTo(4.65, 0.48);
    wingShape.lineTo(0.2, 0.52);
    wingShape.closePath();
    const rWingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    rWingGeo.rotateX(-Math.PI / 2);
    const rWing = new THREE.Mesh(rWingGeo, fuselageMat);
    rWing.position.set(0, 1.62, 0.35);
    rWing.castShadow = true;
    const lWing = rWing.clone();
    lWing.scale.x = -1;
    chassis.add(rWing, lWing);

    // Saffron wingtips & diagonal wing struts
    [-4.65, 4.65].forEach((wx) => {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.92), accentMat);
      tip.position.set(wx, 1.68, 0.3);
      chassis.add(tip);

      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wx * 0.14, 0.82, 0.42),
        new THREE.Vector3(wx * 0.52, 1.62, 0.35),
      ]);
      chassis.add(new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 6, 0.028, 6, false), trimMat));
    });

    // Tail fin & horizontal stabilizers
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.85, 0);
    finShape.lineTo(0.15, 0);
    finShape.lineTo(-0.45, 1.28);
    finShape.lineTo(-1.02, 1.28);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.08, bevelEnabled: false });
    finGeo.translate(0, 0, -0.04);
    finGeo.rotateY(-Math.PI / 2);
    const fin = new THREE.Mesh(finGeo, accentMat);
    fin.position.set(0, 1.28, -2.55);
    fin.castShadow = true;
    chassis.add(fin);

    const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 0.65), fuselageMat);
    hStab.position.set(0, 1.32, -2.95);
    chassis.add(hStab);

    // Nose Spinner + Spinning 2-Blade Propeller
    const propeller = new THREE.Group();
    propeller.position.set(0, 1.08, 3.16);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 12), accentMat);
    spinner.rotation.x = Math.PI / 2;
    spinner.position.z = 0.12;
    const bladeGeo = new THREE.BoxGeometry(0.14, 1.85, 0.03);
    const blade = new THREE.Mesh(bladeGeo, trimMat);
    const tipTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.035), accentMat);
    tipTop.position.y = 0.85;
    const tipBot = tipTop.clone();
    tipBot.position.y = -0.85;
    propeller.add(spinner, blade, tipTop, tipBot);
    chassis.add(propeller);

    // Nose Landing Light + Tail Strobe
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), headlightMat);
    hl.position.set(0, 0.85, 2.95);
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), brakelightMat);
    tl.position.set(0, 2.58, -3.28);
    chassis.add(hl, tl);

    // Tricycle Landing Gear
    const nosePivot = new THREE.Group();
    nosePivot.position.set(0, 0.24, 2.05);
    const nw = createWheel(0.24, 0.14, pool);
    nosePivot.add(nw);
    const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), chromeMat);
    noseStrut.position.set(0, 0.56, 2.05);
    root.add(nosePivot, noseStrut);
    frontSteerPivots.push(nosePivot);
    wheels.push(nw);

    [-1.08, 1.08].forEach((wx) => {
      const mw = createWheel(0.28, 0.16, pool);
      mw.position.set(wx, 0.28, 0.15);
      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wx * 0.42, 0.72, 0.15),
        new THREE.Vector3(wx, 0.28, 0.15),
      ]);
      const strut = new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 6, 0.04, 8, false), trimMat);
      root.add(mw, strut);
      wheels.push(mw);
    });

    const contactShadow = makeContactShadow(4.5, 6.2, pool);
    root.add(contactShadow);
    return {
      root,
      chassis,
      wheels,
      frontSteerPivots,
      propeller,
      headlightMat,
      brakelightMat,
      contactShadow,
    };
  }

  if (kind === 'helicopter') {
    // Garuda Utility Chopper — Flyable Twin-Turbine Helicopter (+Z nose)
    const hullMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.22,
      metalness: 0.46,
      clearcoat: 0.92,
      envMapIntensity: 1.75,
    });
    const stripeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6a817,
      roughness: 0.24,
      metalness: 0.3,
      clearcoat: 0.9,
      envMapIntensity: 1.6,
    });

    // Sculpted teardrop fuselage pod
    const podShape = new THREE.Shape();
    podShape.moveTo(-1.35, 0.58);
    podShape.lineTo(1.25, 0.56);
    podShape.quadraticCurveTo(2.15, 0.62, 2.25, 1.05);
    podShape.quadraticCurveTo(2.1, 1.75, 0.95, 2.02);
    podShape.lineTo(-1.15, 2.02);
    podShape.quadraticCurveTo(-1.55, 1.4, -1.35, 0.58);

    const podMesh = new THREE.Mesh(extrudeSideProfile(podShape, 1.56, 0.08, 0.1), hullMat);
    podMesh.castShadow = true;
    podMesh.receiveShadow = true;
    chassis.add(podMesh);

    // Bubble wrap-around cockpit windshield
    const bubbleGlass = new THREE.Mesh(
      new THREE.SphereGeometry(0.84, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      glassMat,
    );
    bubbleGlass.scale.set(0.88, 0.9, 1.25);
    bubbleGlass.position.set(0, 1.18, 1.28);
    chassis.add(bubbleGlass);

    // Gold rescue stripe & twin roof turbine housings
    const sideBand = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 2.35), stripeMat);
    sideBand.position.set(0, 0.96, 0.05);
    chassis.add(sideBand);

    [-0.3, 0.3].forEach((tx) => {
      const turb = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.55, 12), hullMat);
      turb.rotation.x = Math.PI / 2;
      turb.position.set(tx, 2.08, -0.2);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.3, 10), chromeMat);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(tx, 2.08, -1.04);
      chassis.add(turb, exhaust);
    });

    // Tapered Tail Boom + Vertical Fin + Anti-collision Beacon
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.95, 12), hullMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 1.48, -2.55);
    boom.castShadow = true;
    chassis.add(boom);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.62), stripeMat);
    tailFin.position.set(0, 1.82, -3.88);
    tailFin.rotation.x = -0.32;
    chassis.add(tailFin);

    // Tubular Landing Skids
    [-0.86, 0.86].forEach((sx) => {
      const skidCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.08, -1.35),
        new THREE.Vector3(sx, 0.08, 1.35),
        new THREE.Vector3(sx, 0.28, 1.68),
      ]);
      const skid = new THREE.Mesh(new THREE.TubeGeometry(skidCurve, 14, 0.055, 8, false), chromeMat);
      chassis.add(skid);
      for (const sz of [-0.65, 0.72]) {
        const legCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx * 0.68, 0.65, sz),
          new THREE.Vector3(sx, 0.08, sz),
        ]);
        chassis.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 6, 0.045, 8, false), trimMat));
      }
    });

    // Spinning 4-Blade Main Rotor
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 10), chromeMat);
    mast.position.set(0, 2.34, 0.05);
    chassis.add(mast);

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 2.56, 0.05);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12), trimMat);
    mainRotor.add(hub);
    for (let b = 0; b < 4; b++) {
      const arm = new THREE.Group();
      arm.rotation.y = (b * Math.PI) / 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 3.05), trimMat);
      blade.position.z = 1.62;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.035, 0.24), stripeMat);
      tip.position.z = 3.04;
      arm.add(blade, tip);
      mainRotor.add(arm);
    }
    chassis.add(mainRotor);

    // Spinning Tail Rotor
    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.18, 1.88, -3.95);
    const tBlade1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.92, 0.09), trimMat);
    const tBlade2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.92), trimMat);
    tailRotor.add(tBlade1, tBlade2);
    chassis.add(tailRotor);

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), headlightMat);
    hl.position.set(0, 0.72, 2.2);
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), brakelightMat);
    tl.position.set(0, 2.34, -3.98);
    chassis.add(hl, tl);

    const contactShadow = makeContactShadow(2.8, 5.2, pool);
    root.add(contactShadow);
    return {
      root,
      chassis,
      wheels,
      frontSteerPivots,
      mainRotor,
      tailRotor,
      headlightMat,
      brakelightMat,
      contactShadow,
    };
  }

  if (kind === 'boat') {
    // Colaba Speedboat — Sleek Fiberglass V-Hull Offshore Motorboat (+Z bow)
    const hullMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f2eb,
      roughness: 0.16,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.9,
    });
    const accentHullMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f2942,
      roughness: 0.2,
      metalness: 0.35,
      clearcoat: 0.95,
      envMapIntensity: 1.8,
    });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0xc27b38, roughness: 0.72 });

    // Sculpted side-profile deep-V speedboat hull
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-2.55, 0.08);
    hullShape.lineTo(1.15, 0.02);
    hullShape.quadraticCurveTo(2.25, 0.12, 2.75, 0.85);
    hullShape.lineTo(1.35, 0.96);
    hullShape.lineTo(-2.55, 0.82);
    hullShape.closePath();

    const hull = new THREE.Mesh(extrudeSideProfile(hullShape, 2.05, 0.07, 0.09), hullMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    chassis.add(hull);

    // Tapered bow prow & dark navy hull trim band
    const bowCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.65, 4), accentHullMat);
    bowCone.rotation.x = Math.PI / 2;
    bowCone.rotation.z = Math.PI / 4;
    bowCone.scale.set(1.12, 0.56, 1.0);
    bowCone.position.set(0, 0.55, 2.48);
    bowCone.castShadow = true;
    chassis.add(bowCone);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.22, 4.4), accentHullMat);
    stripe.position.set(0, 0.58, -0.2);
    chassis.add(stripe);

    // Cockpit deck recess, captain seat, rear sunpad & helm wheel
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 2.65), seatMat);
    deck.position.set(0, 0.82, -0.55);
    chassis.add(deck);

    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.65), hullMat);
    consoleBox.position.set(0, 1.06, 0.45);
    chassis.add(consoleBox);

    const windshield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.96, 0.46, 14, 1, true, -0.95, 1.9),
      glassMat,
    );
    windshield.position.set(0, 1.18, 0.42);
    windshield.rotation.x = -0.38;
    chassis.add(windshield);

    // Chrome bow grab-rail
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.75, 0.96, 0.95),
      new THREE.Vector3(-0.48, 1.05, 2.05),
      new THREE.Vector3(0, 1.08, 2.55),
      new THREE.Vector3(0.48, 1.05, 2.05),
      new THREE.Vector3(0.75, 0.96, 0.95),
    ]);
    chassis.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 14, 0.025, 8, false), chromeMat));

    // Rear Outboard Marine Engine + Stern Propeller
    const outboard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.54), trimMat);
    outboard.position.set(0, 0.65, -2.72);
    const engineCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.46), accentHullMat);
    engineCap.position.set(0, 1.06, -2.72);
    chassis.add(outboard, engineCap);

    const propeller = new THREE.Group();
    propeller.position.set(0, 0.18, -3.02);
    const pBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.03), chromeMat);
    const pBlade2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.03), chromeMat);
    propeller.add(pBlade, pBlade2);
    chassis.add(propeller);

    // Bow spotlight + stern light
    [-0.42, 0.42].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), headlightMat);
      hl.position.set(lx, 0.88, 2.15);
      chassis.add(hl);
    });
    const sternLight = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), brakelightMat);
    sternLight.position.set(0, 1.15, -2.55);
    chassis.add(sternLight);

    const contactShadow = makeContactShadow(2.4, 5.4, pool);
    root.add(contactShadow);
    return {
      root,
      chassis,
      wheels,
      frontSteerPivots,
      propeller,
      headlightMat,
      brakelightMat,
      contactShadow,
    };
  }

  // 4-Wheeled Vehicles: Sculpted Kaali-Peeli Taxi, Desi SUV, or Mumbai Police Bolero
  const isSuv = kind === 'suv' || kind === 'police';
  const isPolice = kind === 'police';
  const bodyColor = kind === 'taxi' ? 0x16171a : isPolice ? 0xf0ede6 : 0x3a231c;
  const roofColor = kind === 'taxi' ? 0xe5aa18 : isPolice ? 0x193159 : 0x2a1a14;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.2,
    metalness: 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.8,
  });
  const roofMat = new THREE.MeshPhysicalMaterial({
    color: roofColor,
    roughness: 0.22,
    metalness: 0.34,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.65,
  });

  const bodyW = isSuv ? 1.98 : 1.82;
  const bodyL = isSuv ? 4.45 : 4.15;
  const halfL = bodyL * 0.5;

  // Sculpted Side-Profile Hull with sloped hood, curved nose, and tapered rear
  const hullShape = new THREE.Shape();
  if (isSuv) {
    hullShape.moveTo(-halfL + 0.08, 0.34);
    hullShape.lineTo(halfL - 0.1, 0.34);
    hullShape.quadraticCurveTo(halfL + 0.04, 0.45, halfL - 0.04, 0.88);
    hullShape.quadraticCurveTo(halfL - 0.12, 1.02, 0.72, 1.06);
    hullShape.lineTo(-halfL + 0.16, 1.08);
    hullShape.quadraticCurveTo(-halfL - 0.04, 1.04, -halfL + 0.08, 0.34);
  } else {
    // Classic Premier Padmini sedan notchback silhouette
    hullShape.moveTo(-halfL + 0.1, 0.28);
    hullShape.lineTo(halfL - 0.1, 0.28);
    hullShape.quadraticCurveTo(halfL + 0.05, 0.45, halfL - 0.06, 0.78);
    hullShape.quadraticCurveTo(halfL - 0.18, 0.88, 0.72, 0.92);
    hullShape.lineTo(-0.98, 0.92);
    hullShape.lineTo(-halfL + 0.12, 0.86);
    hullShape.quadraticCurveTo(-halfL - 0.04, 0.68, -halfL + 0.1, 0.28);
  }

  const lowerHull = new THREE.Mesh(
    extrudeSideProfile(hullShape, bodyW, 0.06, 0.08),
    paintMat,
  );
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;
  chassis.add(lowerHull);

  // Sloped Greenhouse Roofline (smooth A-pillars and C-pillars)
  const cabShape = new THREE.Shape();
  if (isSuv) {
    cabShape.moveTo(-halfL + 0.24, 1.04);
    cabShape.lineTo(0.84, 1.02);
    cabShape.lineTo(0.42, 1.72);
    cabShape.quadraticCurveTo(-0.55, 1.78, -halfL + 0.36, 1.71);
    cabShape.closePath();
  } else {
    cabShape.moveTo(-1.42, 0.88);
    cabShape.lineTo(0.86, 0.88);
    cabShape.lineTo(0.36, 1.46);
    cabShape.quadraticCurveTo(-0.32, 1.52, -0.96, 1.45);
    cabShape.closePath();
  }
  const cabin = new THREE.Mesh(
    extrudeSideProfile(cabShape, bodyW - 0.2, 0.04, 0.06),
    roofMat,
  );
  cabin.castShadow = true;
  chassis.add(cabin);

  // Recessed Sloped Tinted Glass Band
  const glassShape = new THREE.Shape();
  if (isSuv) {
    glassShape.moveTo(-halfL + 0.26, 1.08);
    glassShape.lineTo(0.86, 1.06);
    glassShape.lineTo(0.46, 1.63);
    glassShape.lineTo(-halfL + 0.38, 1.63);
    glassShape.closePath();
  } else {
    glassShape.moveTo(-1.35, 0.92);
    glassShape.lineTo(0.88, 0.92);
    glassShape.lineTo(0.4, 1.38);
    glassShape.lineTo(-0.94, 1.38);
    glassShape.closePath();
  }
  const glassBand = new THREE.Mesh(
    extrudeSideProfile(glassShape, bodyW - 0.14, 0.02, 0.03),
    glassMat,
  );
  chassis.add(glassBand);

  // Flared Wheel Arch Fenders
  const wheelR = isSuv ? 0.38 : 0.31;
  const frontZ = bodyL * 0.33;
  const rearZ = -bodyL * 0.33;
  [-bodyW * 0.48, bodyW * 0.48].forEach((fx) => {
    [frontZ, rearZ].forEach((fz) => {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(wheelR + 0.09, 0.055, 8, 16, Math.PI),
        trimMat,
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(fx, wheelR + 0.04, fz);
      chassis.add(arch);
    });
  });

  // Rounded Capsule Bumpers & Slatted Chrome Grille
  const frontBumper = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.1, bodyW - 0.08, 6, 12),
    trimMat,
  );
  frontBumper.rotation.z = Math.PI / 2;
  frontBumper.position.set(0, 0.36, halfL + 0.02);
  chassis.add(frontBumper);

  const rearBumper = frontBumper.clone();
  rearBumper.position.set(0, 0.36, -halfL - 0.02);
  chassis.add(rearBumper);

  const grille = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, bodyW * 0.44, 6, 10),
    chromeMat,
  );
  grille.rotation.z = Math.PI / 2;
  grille.scale.set(1, 1, 0.4);
  grille.position.set(0, isSuv ? 0.72 : 0.6, halfL - 0.02);
  chassis.add(grille);

  // Side Wing Mirrors
  [-bodyW * 0.54, bodyW * 0.54].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), trimMat);
    mirror.scale.set(1.2, 0.75, 0.9);
    mirror.position.set(mx, isSuv ? 1.12 : 0.96, 0.55);
    chassis.add(mirror);
  });

  // Police Bullbar & Lightbar OR Taxi Roof Rack OR SUV Tubular Bullbar
  if (isPolice) {
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xc2934b, roughness: 0.38 });
    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.01, 0.2, bodyL * 0.72), stripeMat);
    sideStripe.position.set(0, 0.68, -0.08);
    chassis.add(sideStripe);

    const lightbarBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.0, 6, 10), trimMat);
    lightbarBase.rotation.z = Math.PI / 2;
    lightbarBase.position.set(0, 1.78, 0.14);
    chassis.add(lightbarBase);

    policeLightRed = new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xff1111,
      emissiveIntensity: 2.2,
    });
    policeLightBlue = new THREE.MeshStandardMaterial({
      color: 0x2266ff,
      emissive: 0x1155ff,
      emissiveIntensity: 2.2,
    });
    const redBeacon = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 6, 10), policeLightRed);
    redBeacon.rotation.z = Math.PI / 2;
    redBeacon.position.set(-0.32, 1.83, 0.14);
    chassis.add(redBeacon);

    const blueBeacon = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.32, 6, 10), policeLightBlue);
    blueBeacon.rotation.z = Math.PI / 2;
    blueBeacon.position.set(0.32, 1.83, 0.14);
    chassis.add(blueBeacon);
  } else if (kind === 'taxi') {
    const rackCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.56, 1.5, -0.82),
        new THREE.Vector3(0.56, 1.5, -0.82),
        new THREE.Vector3(0.56, 1.5, 0.36),
        new THREE.Vector3(-0.56, 1.5, 0.36),
      ],
      true,
    );
    const rack = new THREE.Mesh(new THREE.TubeGeometry(rackCurve, 24, 0.024, 8, true), chromeMat);
    chassis.add(rack);

    const taxiSign = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.075, 0.34, 6, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffe484,
        emissive: 0xffaa00,
        emissiveIntensity: 0.9,
      }),
    );
    taxiSign.rotation.z = Math.PI / 2;
    taxiSign.position.set(0, 1.54, 0.32);
    chassis.add(taxiSign);
  } else {
    // Tubular chrome bullbar on Desi SUV
    const bullCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 0.38, halfL + 0.08),
      new THREE.Vector3(-0.58, 0.8, halfL + 0.14),
      new THREE.Vector3(0.58, 0.8, halfL + 0.14),
      new THREE.Vector3(0.62, 0.38, halfL + 0.08),
    ]);
    const bullbar = new THREE.Mesh(new THREE.TubeGeometry(bullCurve, 16, 0.032, 8, false), chromeMat);
    chassis.add(bullbar);
  }

  // Round/Beveled Headlights & Taillights
  [-bodyW * 0.34, bodyW * 0.34].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), headlightMat);
    hl.scale.set(1.25, 0.9, 0.45);
    hl.position.set(lx, isSuv ? 0.72 : 0.6, halfL - 0.01);
    chassis.add(hl);

    const tl = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 8), brakelightMat);
    tl.rotation.z = Math.PI / 2;
    tl.scale.set(1, 1, 0.45);
    tl.position.set(lx, isSuv ? 0.72 : 0.6, -halfL + 0.02);
    chassis.add(tl);
  });

  // 4 Wheels
  const wheelW = isSuv ? 0.24 : 0.2;
  const trackX = bodyW * 0.5 - 0.02;

  [-trackX, trackX].forEach((wx) => {
    const fPivot = new THREE.Group();
    fPivot.position.set(wx, wheelR, frontZ);
    const fw = createWheel(wheelR, wheelW, pool);
    fPivot.add(fw);
    root.add(fPivot);
    frontSteerPivots.push(fPivot);
    wheels.push(fw);

    const rw = createWheel(wheelR, wheelW, pool);
    rw.position.set(wx, wheelR, rearZ);
    root.add(rw);
    wheels.push(rw);
  });

  const contactShadow = makeContactShadow(bodyW + 0.8, bodyL + 0.8, pool);
  root.add(contactShadow);

  return {
    root,
    chassis,
    wheels,
    frontSteerPivots,
    headlightMat,
    brakelightMat,
    policeLightRed,
    policeLightBlue,
    contactShadow,
  };
}

export function buildCharacterModel(
  role: 'player' | 'pedestrian' | 'police',
  textures: ProceduralTexturePack,
  shirtHex?: number,
  isSoftwareGl = false,
  isBeachGoer = false,
  preset?: CharacterPreset,
): CharacterVisuals {
  const pool = getModelPool(textures, isSoftwareGl);
  const g = pool.charGeos;
  const root = new THREE.Group();

  const effectivePreset: CharacterPreset =
    preset ?? (role === 'player' ? 'rony' : role === 'police' ? 'police' : 'pedestrian');

  const isJournalist =
    effectivePreset === 'meera' ||
    effectivePreset === 'kavya' ||
    effectivePreset === 'ananya' ||
    effectivePreset === 'meenu' ||
    effectivePreset === 'divya' ||
    effectivePreset === 'rhea';

  const isBoss =
    effectivePreset === 'rathore' ||
    effectivePreset === 'jk_modi' ||
    effectivePreset === 'matt_thomas' ||
    effectivePreset === 'pk_nair' ||
    effectivePreset === 'suri_reddy' ||
    effectivePreset === 'dk_bansal';

  const isLeadRacer =
    effectivePreset === 'rony' ||
    effectivePreset === 'kabir' ||
    effectivePreset === 'aarav' ||
    effectivePreset === 'nikhil' ||
    effectivePreset === 'arjun' ||
    effectivePreset === 'karthik' ||
    effectivePreset === 'kabir_verma';

  const isPoliceLook = effectivePreset === 'police' || effectivePreset === 'nair';
  const isFemaleLook =
    isJournalist ||
    effectivePreset === 'nair' ||
    (effectivePreset === 'pedestrian' && Math.random() < 0.42);

  const skinMat = isLeadRacer
    ? pool.playerSkinMat
    : isJournalist || effectivePreset === 'nair'
      ? pool.npcSkinMats[0]
      : isBoss
        ? pool.npcSkinMats[1]
        : pool.npcSkinMats[Math.floor(Math.random() * pool.npcSkinMats.length)];

  const presetShirtHex: Partial<Record<CharacterPreset, number>> = {
    rony: 0x262932, // Mumbai courier charcoal jacket
    aarav: 0xb45309, // Ahmedabad SG Night Crew amber jacket
    nikhil: 0x0e7490, // Kochi Canal Runners sea-cyan jacket
    arjun: 0x15803d, // Thiruvananthapuram Coastline Riders forest jacket
    karthik: 0xbe185d, // Chennai Marina Drift crimson-magenta jacket
    kabir_verma: 0x1d4ed8, // New Delhi Ring Road Syndicate cobalt jacket
    kabir: 0x991b1b, // Sea Link Outlaws crimson motorsport jacket
    meera: 0x0f766e, // Investigative press teal blazer
    kavya: 0x4338ca, // Investigative press indigo blazer
    ananya: 0x047857, // Investigative press emerald blazer
    meenu: 0x7c2d12, // Investigative press terracotta blazer
    divya: 0x6d28d9, // Investigative press plum blazer
    rhea: 0x0369a1, // Investigative press slate-sky blazer
    rathore: 0x1e2430, // Aegis executive slate suit
    jk_modi: 0x44403c, // Aegis executive warm stone suit
    matt_thomas: 0x1e3a5f, // Aegis executive maritime navy suit
    pk_nair: 0x3b1d2a, // Aegis executive burgundy suit
    suri_reddy: 0x292524, // Aegis executive espresso suit
    dk_bansal: 0x111827, // Aegis National Chief obsidian suit
    nair: 0xb0925c, // Crime Branch khaki officer tunic
    mercenary: 0x2a313a, // Tactical syndicate slate shirt
  };

  const shirtColor =
    shirtHex ??
    presetShirtHex[effectivePreset] ??
    (role === 'police' ? 0xb89c68 : 0x456982);

  const pantsMat =
    effectivePreset === 'rony' || effectivePreset === 'kabir_verma'
      ? pool.playerPantsMat
      : isPoliceLook
        ? pool.policePantsMat
        : isBoss || effectivePreset === 'mercenary'
          ? pool.pantsMats[0]
          : isJournalist
            ? pool.pantsMats[1]
            : isBeachGoer
              ? pool.pantsMats[Math.random() < 0.65 ? 4 : 2]
              : pool.pantsMats[Math.floor(Math.random() * 4)];

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.68 });
  const hairMat = isBoss
    ? pool.hairMats[2]
    : isLeadRacer || isJournalist || effectivePreset === 'nair'
      ? pool.hairMats[0]
      : pool.hairMats[Math.floor(Math.random() * (isPoliceLook ? 2 : pool.hairMats.length))];
  const shoeMat = pool.shoeMat;

  const heightScale =
    effectivePreset === 'pedestrian'
      ? 0.94 + Math.random() * 0.11
      : isFemaleLook
        ? 0.96
        : isBoss
          ? 1.03
          : 1.0;
  const buildScale =
    effectivePreset === 'pedestrian'
      ? (isFemaleLook ? 0.89 : 0.96) + Math.random() * 0.08
      : isFemaleLook
        ? 0.92
        : effectivePreset === 'mercenary'
          ? 1.04
          : 1.0;
  root.scale.set(buildScale, heightScale, buildScale);

  // Sculpted Anatomical Lathe Torso + Hip Pelvis Connector
  const torso = new THREE.Mesh(g.torso, shirtMat);
  torso.scale.set(isFemaleLook ? 0.98 : 1.12, 1.0, isFemaleLook ? 0.62 : 0.7);
  torso.position.set(0, 1.12, 0);
  torso.castShadow = !isSoftwareGl;
  root.add(torso);

  const pelvis = new THREE.Mesh(g.pelvis, pantsMat);
  pelvis.scale.set(1.06, 1.0, 0.72);
  pelvis.position.set(0, 0.8, 0);
  root.add(pelvis);

  // Preset & Pedestrian Outfit Accessories
  if (isPoliceLook) {
    const badge = new THREE.Mesh(g.badgePlate, pool.badgeGoldMat);
    badge.position.set(0.095, 1.24, 0.132);
    const buckle = new THREE.Mesh(g.badgePlate, pool.badgeGoldMat);
    buckle.position.set(0, 0.86, 0.135);
    root.add(badge, buckle);
    if (effectivePreset === 'nair') {
      const rankL = new THREE.Mesh(g.badgePlate, pool.badgeGoldMat);
      rankL.scale.set(0.65, 0.4, 0.8);
      rankL.position.set(-0.14, 1.38, 0.02);
      const rankR = rankL.clone();
      rankR.position.x = 0.14;
      root.add(rankL, rankR);
    }
  } else if (isBoss) {
    const tie = new THREE.Mesh(g.tiePlate, pool.hatRibbonMat);
    tie.position.set(0, 1.18, 0.128);
    const collar = new THREE.Mesh(g.collarTrim, pool.collarWhiteMat);
    collar.position.set(0, 1.4, 0.01);
    root.add(tie, collar);
  } else if (isJournalist) {
    const pressCard = new THREE.Mesh(g.lanyardCard, pool.collarWhiteMat);
    pressCard.position.set(0.07, 1.16, 0.135);
    const pressBadge = new THREE.Mesh(g.badgePlate, pool.badgeGoldMat);
    pressBadge.position.set(0.07, 1.17, 0.142);
    const collar = new THREE.Mesh(g.collarTrim, pool.collarWhiteMat);
    collar.position.set(0, 1.4, 0.01);
    root.add(pressCard, pressBadge, collar);
  } else if (isLeadRacer) {
    const teeCollar = new THREE.Mesh(g.collarTrim, pool.collarWhiteMat);
    teeCollar.position.set(0, 1.4, 0.012);
    const buckle = new THREE.Mesh(g.badgePlate, pool.badgeGoldMat);
    buckle.position.set(0, 0.86, 0.135);
    root.add(teeCollar, buckle);
  } else if (effectivePreset === 'mercenary') {
    const vest = new THREE.Mesh(g.tacticalVest, pool.trimPlasticMat);
    vest.scale.set(1.0, 1.0, 0.86);
    vest.position.set(0, 1.14, 0.01);
    root.add(vest);
  } else if (effectivePreset === 'pedestrian') {
    const roll = Math.random();
    if (isFemaleLook && roll < 0.48) {
      const kurta = new THREE.Mesh(g.kurtaSkirt, shirtMat);
      kurta.scale.set(1.06, 1.0, 0.72);
      kurta.position.set(0, 0.74, 0);
      root.add(kurta);
    } else if (roll < 0.55) {
      const collar = new THREE.Mesh(g.collarTrim, pool.collarWhiteMat);
      collar.position.set(0, 1.4, 0.01);
      root.add(collar);
    }

    if (!isBeachGoer && Math.random() < 0.28) {
      const bagMat = pool.bagMats[Math.floor(Math.random() * pool.bagMats.length)];
      if (Math.random() < 0.55) {
        const pack = new THREE.Mesh(g.backpack, bagMat);
        pack.position.set(0, 1.14, -0.175);
        root.add(pack);
      } else {
        const sling = new THREE.Mesh(g.slingBag, bagMat);
        sling.position.set(-0.21, 0.9, 0.02);
        root.add(sling);
      }
    }
  }

  // Courier Delivery Backpack & Yellow Rider Helmet (shown automatically while riding Royal Bullet)
  let deliveryPack: THREE.Group | undefined;
  let riderHelmet: THREE.Group | undefined;
  if (role === 'player') {
    const packGeo = new THREE.BoxGeometry(0.46, 0.44, 0.36);
    const lidGeo = new THREE.BoxGeometry(0.48, 0.08, 0.38);
    const strapGeo = new THREE.BoxGeometry(0.055, 0.38, 0.04);
    const packLogoMat = new THREE.MeshStandardMaterial({
      map: textures.deliveryBoxMap,
      roughness: 0.42,
      metalness: 0.08,
    });
    const packBodyMat = new THREE.MeshStandardMaterial({
      color: 0x18191e,
      roughness: 0.65,
      metalness: 0.12,
    });
    const packLidMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0x5c4204,
      emissiveIntensity: 0.35,
      roughness: 0.38,
    });
    pool.geometries.push(packGeo, lidGeo, strapGeo);
    pool.materials.push(packLogoMat, packBodyMat, packLidMat);

    deliveryPack = new THREE.Group();
    const packBody = new THREE.Mesh(packGeo, [
      packBodyMat,
      packBodyMat,
      packLidMat,
      packBodyMat,
      packBodyMat,
      packLogoMat,
    ]);
    const packLid = new THREE.Mesh(lidGeo, packLidMat);
    packLid.position.y = 0.21;
    const strapL = new THREE.Mesh(strapGeo, packLidMat);
    strapL.position.set(-0.14, 0, 0.2);
    const strapR = new THREE.Mesh(strapGeo, packLidMat);
    strapR.position.set(0.14, 0, 0.2);
    packBody.castShadow = !isSoftwareGl;
    deliveryPack.add(packBody, packLid, strapL, strapR);
    deliveryPack.position.set(0, 1.18, -0.27);
    deliveryPack.rotation.x = 0.1;
    deliveryPack.visible = false;
    root.add(deliveryPack);
  }

  // Belt trim
  const belt = new THREE.Mesh(g.belt, shoeMat);
  belt.scale.set(1.08, 1, 0.72);
  belt.position.set(0, 0.86, 0);
  root.add(belt);

  // Sculpted Anatomical Head Group (Cranium + Jawline + Ears + Contoured Nose + Sculpted Lips)
  const head = new THREE.Group();
  head.position.set(0, 1.55, 0);
  const neck = new THREE.Mesh(g.neck, skinMat);
  neck.position.y = -0.1;
  const skull = new THREE.Mesh(g.skull, skinMat);
  skull.scale.set(0.88, 1.0, 0.98);
  skull.position.y = 0.015;
  skull.castShadow = !isSoftwareGl;
  const jaw = new THREE.Mesh(g.jaw, skinMat);
  jaw.scale.set(0.84, 0.9, 0.96);
  jaw.position.set(0, -0.055, 0.025);
  head.add(neck, skull, jaw);

  // Sculpted Left & Right Ears
  for (const ex of [-0.114, 0.114]) {
    const ear = new THREE.Mesh(g.ear, skinMat);
    ear.scale.set(0.42, 1.15, 0.72);
    ear.position.set(ex, 0.002, -0.006);
    head.add(ear);
  }

  // Eyes & Brows facing +Z
  for (const ex of [-0.042, 0.042]) {
    const sclera = new THREE.Mesh(g.eyeWhite, pool.eyeWhiteMat);
    sclera.position.set(ex, 0.022, 0.112);
    const iris = new THREE.Mesh(g.eyeIris, pool.irisMat);
    iris.position.set(ex, 0.022, 0.123);
    const brow = new THREE.Mesh(g.brow, hairMat);
    brow.position.set(ex, 0.046, 0.116);
    brow.rotation.z = ex < 0 ? 0.07 : -0.07;
    head.add(sclera, iris, brow);
  }

  // Contoured Nose Bridge + Rounded Tip & Sculpted Lips
  const noseBridge = new THREE.Mesh(g.noseBridge, skinMat);
  noseBridge.position.set(0, 0.008, 0.119);
  noseBridge.rotation.x = -0.22;
  const noseTip = new THREE.Mesh(g.noseTip, skinMat);
  noseTip.position.set(0, -0.006, 0.13);
  const mouth = new THREE.Mesh(g.mouth, pool.mouthMat);
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.05, 0.112);
  head.add(noseBridge, noseTip, mouth);

  // Sunglasses
  const wearsShades =
    effectivePreset === 'kabir' ||
    effectivePreset === 'karthik' ||
    effectivePreset === 'dk_bansal' ||
    effectivePreset === 'mercenary' ||
    (isBeachGoer && Math.random() < 0.45) ||
    (effectivePreset === 'police' && Math.random() < 0.3) ||
    (effectivePreset === 'pedestrian' && Math.random() < 0.14);
  if (wearsShades) {
    const lensL = new THREE.Mesh(g.sunglassLens, pool.sunglassMat);
    lensL.position.set(-0.042, 0.024, 0.132);
    const lensR = new THREE.Mesh(g.sunglassLens, pool.sunglassMat);
    lensR.position.set(0.042, 0.024, 0.132);
    const bridge = new THREE.Mesh(g.sunglassBridge, pool.sunglassMat);
    bridge.position.set(0, 0.028, 0.132);
    head.add(lensL, lensR, bridge);
  }

  // Facial hair for Rony, Kabir, Bosses, police & male pedestrians
  const hasMustache =
    effectivePreset === 'kabir' ||
    effectivePreset === 'suri_reddy' ||
    isBoss ||
    (effectivePreset === 'police' && Math.random() < 0.72) ||
    (effectivePreset === 'pedestrian' && !isFemaleLook && Math.random() < 0.5);
  const hasBeard =
    isLeadRacer ||
    isBoss ||
    (effectivePreset === 'pedestrian' && !isFemaleLook && Math.random() < 0.36);

  if (hasMustache) {
    const mustache = new THREE.Mesh(g.mustache, hairMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, -0.032, 0.118);
    head.add(mustache);
  }
  if (hasBeard) {
    const beard = new THREE.Mesh(g.beard, hairMat);
    beard.scale.set(0.86, 1.0, 0.94);
    beard.position.set(0, -0.025, 0.015);
    head.add(beard);
  }

  if (isPoliceLook) {
    const capCrown = new THREE.Mesh(g.capCrown, pool.policeCapMat);
    capCrown.position.y = 0.115;
    const capBadge = new THREE.Mesh(g.badgePlate, pool.badgeGoldMat);
    capBadge.position.set(0, 0.12, 0.136);
    const visor = new THREE.Mesh(g.visor, shoeMat);
    visor.position.set(0, 0.075, 0.056);
    visor.rotation.x = 0.14;
    head.add(capCrown, capBadge, visor);
  } else if (effectivePreset === 'pedestrian' && !isFemaleLook && !isBeachGoer && Math.random() < 0.13) {
    const tMat = pool.turbanMats[Math.floor(Math.random() * pool.turbanMats.length)];
    const tBase = new THREE.Mesh(g.turbanBase, tMat);
    tBase.position.set(0, 0.05, -0.01);
    const tFold = new THREE.Mesh(g.turbanFold, tMat);
    tFold.position.set(0, 0.08, 0);
    tFold.rotation.z = 0.09;
    head.add(tBase, tFold);
  } else {
    const hair = new THREE.Mesh(isFemaleLook ? g.hairParted : g.hair, hairMat);
    hair.scale.set(0.94, 1.04, 1.02);
    hair.position.set(0, 0.02, -0.008);
    hair.rotation.x = -0.18;
    head.add(hair);

    if (isJournalist || (effectivePreset === 'pedestrian' && isFemaleLook && !isBeachGoer && Math.random() < 0.72)) {
      const bun = new THREE.Mesh(g.hairBun, hairMat);
      bun.position.set(0, 0.01, -0.145);
      head.add(bun);
    } else if (isBeachGoer && Math.random() < 0.38) {
      const brim = new THREE.Mesh(g.hatBrim, pool.hatStrawMat);
      brim.position.set(0, 0.09, 0.01);
      const crown = new THREE.Mesh(g.hatCrown, pool.hatStrawMat);
      crown.position.set(0, 0.135, 0.01);
      const ribbon = new THREE.Mesh(g.visor, pool.hatRibbonMat);
      ribbon.scale.set(1.08, 1.2, 1.08);
      ribbon.position.set(0, 0.105, 0.01);
      head.add(brim, crown, ribbon);
    }

    if (role === 'player') {
      const helmetShellGeo = new THREE.SphereGeometry(0.168, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68);
      const helmetBrimGeo = new THREE.CylinderGeometry(0.168, 0.172, 0.04, 14, 1, false, -0.7, 1.4);
      const helmetMat = new THREE.MeshPhysicalMaterial({
        color: 0xeab308,
        roughness: 0.2,
        metalness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
      });
      pool.geometries.push(helmetShellGeo, helmetBrimGeo);
      pool.materials.push(helmetMat);

      riderHelmet = new THREE.Group();
      const shell = new THREE.Mesh(helmetShellGeo, helmetMat);
      shell.scale.set(0.98, 1.02, 1.08);
      shell.position.set(0, 0.025, -0.01);
      shell.castShadow = !isSoftwareGl;
      const brim = new THREE.Mesh(helmetBrimGeo, shoeMat);
      brim.position.set(0, 0.04, 0.06);
      brim.rotation.x = 0.15;
      riderHelmet.add(shell, brim);
      riderHelmet.visible = false;
      head.add(riderHelmet);
    }
  }
  root.add(head);

  // Articulated Upper Arms + Elbows + Forearms + Sculpted Hands (Palm + Thumb)
  const buildArm = (sideX: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(sideX, 1.37, 0);
    const shoulder = new THREE.Mesh(g.shoulder, shirtMat);
    const upperArm = new THREE.Mesh(g.upperArm, shirtMat);
    upperArm.position.y = -0.12;
    const elbow = new THREE.Mesh(g.elbow, shirtMat);
    elbow.position.y = -0.24;

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.24, 0);
    const forearmMat = effectivePreset === 'pedestrian' && Math.random() < 0.45 ? skinMat : shirtMat;
    const forearm = new THREE.Mesh(g.forearm, forearmMat);
    forearm.position.y = -0.11;

    const palm = new THREE.Mesh(g.handPalm, skinMat);
    palm.position.set(0, -0.23, 0.008);
    const thumb = new THREE.Mesh(g.handThumb, skinMat);
    thumb.position.set(sideX < 0 ? 0.022 : -0.022, -0.22, 0.032);
    thumb.rotation.x = 0.4;
    forearmPivot.add(forearm, palm, thumb);

    armPivot.add(shoulder, upperArm, elbow, forearmPivot);
    root.add(armPivot);
    return { armPivot, forearmPivot };
  };

  const leftArm = buildArm(-0.24);
  const rightArm = buildArm(0.24);
  const leftArmPivot = leftArm.armPivot;
  const rightArmPivot = rightArm.armPivot;
  const leftForearmPivot = leftArm.forearmPivot;
  const rightForearmPivot = rightArm.forearmPivot;

  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0, -0.23, 0.08);
  rightForearmPivot.add(weaponAnchor);

  // Sculpted Weapon Meshes (shared geometries & materials)
  const lathiGroup = new THREE.Group();
  const lathiStick = new THREE.Mesh(g.lathiStick, pool.lathiMat);
  lathiStick.rotation.x = Math.PI / 2.2;
  lathiStick.position.set(0, 0, 0.32);
  const ferrule = new THREE.Mesh(g.ferrule, pool.ferruleMat);
  ferrule.rotation.x = Math.PI / 2.2;
  ferrule.position.set(0, -0.06, 0.72);
  lathiGroup.add(lathiStick, ferrule);

  const pistolGroup = new THREE.Group();
  const pSlide = new THREE.Mesh(g.pSlide, pool.gunMetal);
  pSlide.rotation.x = Math.PI / 2;
  pSlide.position.set(0, 0.03, 0.1);
  const pGrip = new THREE.Mesh(g.pGrip, pool.trimPlasticMat);
  pGrip.position.set(0, -0.04, 0.02);
  pGrip.rotation.x = 0.18;
  pistolGroup.add(pSlide, pGrip);

  const akGroup = new THREE.Group();
  const akReceiver = new THREE.Mesh(g.akReceiver, pool.gunMetal);
  akReceiver.rotation.x = Math.PI / 2;
  akReceiver.position.set(0, 0.02, 0.1);
  const akBarrel = new THREE.Mesh(g.akBarrel, pool.gunMetal);
  akBarrel.rotation.x = Math.PI / 2;
  akBarrel.position.set(0, 0.028, 0.34);
  const akStock = new THREE.Mesh(g.akStock, pool.woodMat);
  akStock.rotation.x = Math.PI / 2;
  akStock.position.set(0, 0.005, -0.14);
  const akMag = new THREE.Mesh(g.akMag, pool.gunMetal);
  akGroup.add(akReceiver, akBarrel, akStock, akMag);

  const rpgGroup = new THREE.Group();
  const rpgTube = new THREE.Mesh(g.rpgTube, pool.rpgTubeMat);
  rpgTube.rotation.x = Math.PI / 2;
  rpgTube.position.set(0, 0.06, 0.22);
  const rpgFlare = new THREE.Mesh(g.rpgFlare, pool.gunMetal);
  rpgFlare.rotation.x = Math.PI / 2;
  rpgFlare.position.set(0, 0.06, -0.28);
  const rpgWarhead = new THREE.Mesh(g.rpgWarhead, pool.rpgWarheadMat);
  rpgWarhead.rotation.x = Math.PI / 2;
  rpgWarhead.position.set(0, 0.06, 0.76);
  rpgGroup.add(rpgTube, rpgFlare, rpgWarhead);

  const weaponMeshes: Record<WeaponId, THREE.Group> = {
    lathi: lathiGroup,
    pistol: pistolGroup,
    ak47: akGroup,
    rpg: rpgGroup,
  };
  Object.values(weaponMeshes).forEach((w) => {
    w.visible = false;
    weaponAnchor.add(w);
  });

  // Articulated Thigh + Knee + Sculpted Calf/Shin + Detailed Sneaker/Boot
  const buildLeg = (sideX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sideX, 0.82, 0);
    const thigh = new THREE.Mesh(g.thigh, pantsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = role === 'player' && !isSoftwareGl;
    const knee = new THREE.Mesh(g.knee, pantsMat);
    knee.position.y = -0.38;

    const shinPivot = new THREE.Group();
    shinPivot.position.set(0, -0.38, 0);
    const calf = new THREE.Mesh(g.calf, pantsMat);
    calf.castShadow = role === 'player' && !isSoftwareGl;

    const shoeBody = new THREE.Mesh(g.shoeBody, shoeMat);
    shoeBody.rotation.x = Math.PI / 2;
    shoeBody.scale.set(1.06, 1.0, 0.72);
    shoeBody.position.set(0, -0.37, 0.045);

    const sole = new THREE.Mesh(g.shoeSole, pool.soleMat);
    sole.position.set(0, -0.405, 0.045);

    shinPivot.add(calf, shoeBody, sole);
    legPivot.add(thigh, knee, shinPivot);
    root.add(legPivot);
    return { legPivot, shinPivot };
  };

  const leftLeg = buildLeg(-0.105);
  const rightLeg = buildLeg(0.105);
  const leftLegPivot = leftLeg.legPivot;
  const rightLegPivot = rightLeg.legPivot;
  const leftShinPivot = leftLeg.shinPivot;
  const rightShinPivot = rightLeg.shinPivot;

  const contactShadow = makeContactShadow(0.92, 0.92, pool);
  root.add(contactShadow);

  return {
    root,
    torso,
    shirtMat,
    head,
    riderHelmet,
    deliveryPack,
    leftArmPivot,
    rightArmPivot,
    leftForearmPivot,
    rightForearmPivot,
    leftLegPivot,
    rightLegPivot,
    leftShinPivot,
    rightShinPivot,
    weaponAnchor,
    weaponMeshes,
    contactShadow,
    disposeMaterials: () => {
      shirtMat.dispose();
    },
  };
}

export function buildAircraftModel(
  liveryHex: number,
  textures: ProceduralTexturePack,
  isSoftwareGl = false,
  withGear = true,
): THREE.Group {
  const pool = getModelPool(textures, isSoftwareGl);
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    pool.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    pool.materials.push(m);
    return m;
  };

  const group = new THREE.Group();

  const fuselageMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f5f7,
      roughness: 0.16,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.8,
    }),
  );
  const liveryMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: liveryHex,
      roughness: 0.2,
      metalness: 0.35,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.7,
    }),
  );
  const wingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d6de,
      roughness: 0.35,
      metalness: 0.55,
      envMapIntensity: 1.4,
    }),
  );
  const darkMetal = pool.trimMat;

  // Sculpted Fuselage (Lathe profile oriented along +Z forward)
  const fusePts = [
    new THREE.Vector2(0.01, -9.2),
    new THREE.Vector2(0.42, -7.8),
    new THREE.Vector2(1.05, -5.2),
    new THREE.Vector2(1.38, -2.5),
    new THREE.Vector2(1.42, 4.8),
    new THREE.Vector2(1.22, 6.8),
    new THREE.Vector2(0.75, 8.2),
    new THREE.Vector2(0.28, 9.0),
    new THREE.Vector2(0.01, 9.25),
  ];
  const fuseGeo = trackGeo(new THREE.LatheGeometry(fusePts, 20));
  fuseGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuseGeo, fuselageMat);
  fuselage.position.y = 2.25;
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  group.add(fuselage);

  // Livery belly stripe + cockpit visor glass
  const stripe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.435, 1.435, 9.6, 18, 1, true)),
    liveryMat,
  );
  stripe.rotation.x = Math.PI / 2;
  stripe.scale.set(1, 1, 0.24);
  stripe.position.set(0, 2.05, 0.8);
  group.add(stripe);

  const cockpitGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.98, 1.12, 0.52, 14, 1, true, -0.85, 1.7)),
    pool.glassMat,
  );
  cockpitGlass.position.set(0, 2.58, 7.25);
  cockpitGlass.rotation.x = -0.34;
  group.add(cockpitGlass);

  // Swept Main Wings (ExtrudeGeometry; rotateX(-PI/2) maps +Y -> -Z so negative Y is forward)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.8, -2.2);
  wingShape.lineTo(8.8, 1.2);
  wingShape.lineTo(8.8, 2.5);
  wingShape.lineTo(0.8, 1.6);
  wingShape.closePath();
  const rightWingGeo = trackGeo(
    new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
  );
  rightWingGeo.rotateX(-Math.PI / 2);

  const rightWing = new THREE.Mesh(rightWingGeo, wingMat);
  rightWing.position.set(0, 1.85, 0.2);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  group.add(rightWing);

  const leftWing = rightWing.clone();
  leftWing.scale.x = -1;
  group.add(leftWing);

  // Upturned Winglets
  [-8.75, 8.75].forEach((wx) => {
    const winglet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.95, 1.1)), liveryMat);
    winglet.position.set(wx, 2.35, -1.7);
    winglet.rotation.z = wx > 0 ? -0.22 : 0.22;
    group.add(winglet);
  });

  // Twin Under-Wing Turbofan Engines
  [-3.8, 3.8].forEach((ex) => {
    const nacelle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.62, 0.56, 2.5, 16)),
      fuselageMat,
    );
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(ex, 1.32, 0.85);
    nacelle.castShadow = true;

    const intakeRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.58, 0.07, 8, 16)),
      pool.chromeMat,
    );
    intakeRim.position.set(ex, 1.32, 2.1);

    const fan = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.52, 14)),
      darkMetal,
    );
    fan.position.set(ex, 1.32, 2.02);

    const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.65, 1.5)), wingMat);
    pylon.position.set(ex, 1.65, 0.7);
    group.add(nacelle, intakeRim, fan, pylon);
  });

  // Swept Vertical Tail Fin + Horizontal Stabilizers
  const finShape = new THREE.Shape();
  finShape.moveTo(-2.4, 0);
  finShape.lineTo(0.2, 0);
  finShape.lineTo(-1.3, 3.6);
  finShape.lineTo(-2.6, 3.6);
  finShape.closePath();
  const finGeo = trackGeo(
    new THREE.ExtrudeGeometry(finShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  finGeo.translate(0, 0, -0.11);
  finGeo.rotateY(-Math.PI / 2);
  const fin = new THREE.Mesh(finGeo, liveryMat);
  fin.position.set(0, 2.7, -6.2);
  fin.castShadow = true;
  group.add(fin);

  const stabShape = new THREE.Shape();
  stabShape.moveTo(0.3, -0.7);
  stabShape.lineTo(3.4, 0.8);
  stabShape.lineTo(3.4, 1.55);
  stabShape.lineTo(0.3, 0.9);
  stabShape.closePath();
  const stabGeo = trackGeo(
    new THREE.ExtrudeGeometry(stabShape, { depth: 0.14, bevelEnabled: false }),
  );
  stabGeo.rotateX(-Math.PI / 2);
  const rStab = new THREE.Mesh(stabGeo, wingMat);
  rStab.position.set(0, 2.55, -7.2);
  const lStab = rStab.clone();
  lStab.scale.x = -1;
  group.add(rStab, lStab);

  // Tricycle Landing Gear + Contact Shadow (for parked jets)
  if (withGear) {
    const strutMat = pool.chromeMat;
    const gearSpecs: [number, number, number][] = [
      [0, 6.2, 0.34],
      [-2.1, -0.6, 0.44],
      [2.1, -0.6, 0.44],
    ];
    for (const [gx, gz, wr] of gearSpecs) {
      const strut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.35, 8)), strutMat);
      strut.position.set(gx, 0.85, gz);
      const wheel = createWheel(wr, 0.22, pool);
      wheel.position.set(gx, wr, gz);
      group.add(strut, wheel);
    }
    const shadow = makeContactShadow(16, 19, pool);
    group.add(shadow);
  }

  return group;
}
