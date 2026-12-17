import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BuildingFootprint,
  CHEAT_SPECS,
  CheatId,
  CITY_CONFIGS,
  CityId,
  GamePhase,
  GraphicsQuality,
  HudSnapshot,
  LightingPreset,
  MinimapBlip,
  NpcSpeechBubble,
  ShopKind,
  STORE_PACKS,
  StorePackId,
  StoreReceipt,
  VEHICLE_CONFIGS,
  VehicleConfig,
  VehicleKind,
  WEAPON_SPECS,
  WeaponId,
  WeaponInventoryItem,
} from '../types/game';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import { ProceduralAudio } from './audio';
import {
  buildCharacterModel,
  buildVehicleModel,
  CharacterPreset,
  CharacterVisuals,
  disposeModelPool,
  VehicleVisuals,
} from './models';
import { buildIndianCity, CityBuildResult, DestructiblePropSpec } from './city';
import {
  STORY_CHAPTERS,
  STORY_MISSIONS,
  StoryCharacterId,
  StoryCutsceneSpec,
  StoryHudState,
  StoryMissionId,
  StoryMissionSpec,
} from '../types/story';

// Custom GTA 6 India Golden-Olive Atmospheric Haze + Filmic Grade + Speed Chromatic Vignette Shader
const GTAIVGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    vignetteDarkness: { value: 0.44 },
    amberTint: { value: new THREE.Color(1.08, 0.99, 0.82) },
    uHazeColor: { value: new THREE.Color(0xa68d45) },
    uHazeStrength: { value: 0.24 },
    uSpeedFactor: { value: 0.0 },
    desaturate: { value: 0.16 },
    uTime: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float vignetteDarkness;
    uniform vec3 amberTint;
    uniform vec3 uHazeColor;
    uniform float uHazeStrength;
    uniform float uSpeedFactor;
    uniform float desaturate;
    uniform float uTime;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      vec3 col;
      if (uSpeedFactor > 0.02) {
        vec2 chromaOffset = centered * (uSpeedFactor * dist * 0.0065);
        col.r = texture2D(tDiffuse, vUv - chromaOffset).r;
        col.g = texture2D(tDiffuse, vUv).g;
        col.b = texture2D(tDiffuse, vUv + chromaOffset).b;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }

      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, vec3(luma), desaturate);
      col *= amberTint;

      // Street-corridor golden monsoon atmospheric scattering veil (leaves upper twilight sky cool)
      float streetBand = smoothstep(0.95, 0.18, vUv.y);
      float mistWave = 0.88 + 0.12 * sin(vUv.x * 4.5 + uTime * 0.45);
      col = mix(col, max(col, uHazeColor * 0.84) + uHazeColor * 0.14, streetBand * uHazeStrength * mistWave);

      // Filmic S-curve contrast without crushing foreground blacks
      col = col * 0.14 + smoothstep(0.0, 1.0, col) * 0.91;
      float grain = (hash12(vUv * 950.0 + fract(uTime) * 37.0) - 0.5) * 0.014;
      col += grain;
      float vig = smoothstep(0.34, 0.90, dist);
      col *= mix(1.0, 1.0 - vignetteDarkness, vig);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

// Procedural Atmospheric Sky Dome Shader (Dual-Layer Monsoon Clouds, Solar Mie Scatter, Crescent Moon & Stars)
const SkyDomeShader = {
  uniforms: {
    uZenithColor: { value: new THREE.Color(0x3b4d63) },
    uHorizonColor: { value: new THREE.Color(0xb88b5a) },
    uSunColor: { value: new THREE.Color(0xffe0a3) },
    uSunDir: { value: new THREE.Vector3(0.65, 0.38, 0.52).normalize() },
    uSunIntensity: { value: 1.0 },
    uTime: { value: 0 },
    uNightFactor: { value: 0.0 },
  },
  vertexShader: `
    varying vec3 vWorldDir;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldDir = normalize(position);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 uZenithColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uSunColor;
    uniform vec3 uSunDir;
    uniform float uSunIntensity;
    uniform float uTime;
    uniform float uNightFactor;
    varying vec3 vWorldDir;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    #ifndef CLOUD_OCTAVES
    #define CLOUD_OCTAVES 4
    #endif

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < CLOUD_OCTAVES; i++) {
        v += a * noise(p);
        p *= 2.05;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 dir = normalize(vWorldDir);
      float h = clamp(dir.y, 0.0, 1.0);
      vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.52));

      vec3 sunD = normalize(uSunDir);
      float sunDot = max(dot(dir, sunD), 0.0);
      float mieGlow = pow(sunDot, 3.2) * 0.24 * (1.0 - h * 0.6) * uSunIntensity;
      float halo = pow(sunDot, 9.0) * 0.48 * uSunIntensity;
      float disc = smoothstep(0.9965, 0.9992, sunDot) * 1.55 * uSunIntensity;
      sky += uSunColor * (mieGlow + halo + disc);

      // Drifting dual-layer monsoon clouds with warm silver-gold solar rim
      if (dir.y > 0.02) {
        vec2 cloudUv = dir.xz / (dir.y + 0.28) * 1.35 + vec2(uTime * 0.012, uTime * 0.006);
        float c = fbm(cloudUv);
        float cirrus = fbm(cloudUv * 2.1 - vec2(uTime * 0.008, uTime * 0.004));
        float cloudDensity = mix(c, cirrus, 0.3);
        float cloudMask = smoothstep(0.45, 0.78, cloudDensity) * smoothstep(0.02, 0.22, dir.y);
        vec3 cloudBase = mix(uHorizonColor * 0.76, uZenithColor * 0.62, h);
        vec3 cloudLit = mix(cloudBase, uSunColor * 1.18, pow(sunDot, 2.8) * 0.78 + 0.16);
        sky = mix(sky, cloudLit, cloudMask * 0.72);
      }

      // Crescent moon & crisp twinkling night stars above horizon
      if (uNightFactor > 0.05 && dir.y > 0.08) {
        vec3 moonDir = normalize(vec3(-0.38, 0.56, 0.72));
        float moonDot = dot(dir, moonDir);
        float moonDisc = smoothstep(0.9985, 0.9991, moonDot);
        float moonCut = smoothstep(0.9982, 0.9989, dot(dir, normalize(moonDir + vec3(0.016, 0.009, 0.0))));
        float crescent = clamp(moonDisc - moonCut, 0.0, 1.0);
        sky += vec3(0.92, 0.96, 1.0) * crescent * uNightFactor * 1.4;

        vec2 starUv = floor((dir.xz / (dir.y + 0.35)) * 180.0);
        float s = hash(starUv);
        if (s > 0.9932) {
          float twinkle = 0.6 + 0.4 * sin(uTime * 2.5 + s * 60.0);
          sky += vec3(0.85, 0.92, 1.0) * twinkle * uNightFactor * smoothstep(0.1, 0.45, dir.y) * 0.88;
        }
      }

      gl_FragColor = vec4(sky, 1.0);
    }
  `,
};

interface VehicleEntity {
  id: number;
  kind: VehicleKind;
  cfg: VehicleConfig;
  visuals: VehicleVisuals;
  x: number;
  y: number;
  z: number;
  vy: number;
  vx: number;
  vz: number;
  yaw: number;
  steerAngle: number;
  wheelSpin: number;
  hp: number;
  destroyed: boolean;
  explodeTimer: number;
  suspOffset: number;
  suspVel: number;
  rollAngle: number;
  pitchAngle: number;
  rotorSpeed: number;
  aiDriver: 'none' | 'traffic' | 'police';
  aiTargetX: number;
  aiTargetZ: number;
  aiTimer: number;
  aiStuckTimer: number;
  aiReverseTimer: number;
  lastHitByPlayer: boolean;
  isStoryTarget?: boolean;
}

interface NpcEntity {
  id: number;
  role: 'pedestrian' | 'police';
  preset?: CharacterPreset;
  isStoryHostile?: boolean;
  displayName: string;
  isBeachGoer: boolean;
  voicePitch: number;
  visuals: CharacterVisuals;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  despawnTimer: number;
  walkPhase: number;
  fireCooldown: number;
  wanderAngle: number;
  wanderTimer: number;
  hitFlash: number;
  strafeDir: number;
  aiRepathTimer: number;
  lastSeenX: number;
  lastSeenZ: number;
  hasSeenPlayer: boolean;
  speechText: string | null;
  speechTimer: number;
  speechCooldown: number;
  speechTone: NpcSpeechBubble['tone'];
  talkPauseTimer: number;
  socialPartnerId: number | null;
  socialTimer: number;
  dodgeTimer: number;
  gazeBeachTimer: number;
}

interface Projectile {
  kind: 'rocket';
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  ownerIsPlayer: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
  scale1: number;
  gravity: number;
}

interface Tracer {
  line: THREE.Line;
  life: number;
}

interface PickupEntity {
  id: number;
  kind: 'cash' | 'health' | 'armor' | 'ammo';
  amount: number;
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
}

// Reusable math temporaries (zero per-frame GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _xAxis = new THREE.Vector3(1, 0, 0);
const _chassisQuat = new THREE.Quaternion();
const _riderLeanQuat = new THREE.Quaternion();
const _cursorNear = new THREE.Vector3();
const _cursorFar = new THREE.Vector3();
const _dustDummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function detectMobileOrTablet(): boolean {
  try {
    const hasTouch =
      navigator.maxTouchPoints > 0 ||
      window.matchMedia?.('(pointer: coarse)').matches === true;
    const isIpadOs = /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
    const shortSide = Math.min(window.innerWidth, window.innerHeight);
    if (isIpadOs || /Android|iPhone|iPad|iPod|Tablet|Mobile/i.test(navigator.userAgent)) return true;
    if (hasTouch && shortSide <= 1280) return true;
    if (hasTouch) {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (gl) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        if (/Mali|Adreno|PowerVR|Apple GPU|Immortal/i.test(gpu)) return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

function detectBudgetTabletOrPhone(isMobileTier: boolean): boolean {
  if (!isMobileTier) return false;
  try {
    const cores = navigator.hardwareConcurrency || 8;
    const mem = (navigator as { deviceMemory?: number }).deviceMemory;
    if (typeof mem === 'number' && mem <= 4) return true;
    if (cores <= 6 && /Android/i.test(navigator.userAgent)) return true;
    const gl = document.createElement('canvas').getContext('webgl2');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      // Mid-range & budget mobile/tablet GPUs (Mali-G5x/G6x/T, Adreno 5xx/61x/62x/63x, PowerVR, IMG)
      if (/Mali-G[3456]|Mali-T|Adreno \(TM\) [345]|Adreno \(TM\) 6[0-3]|PowerVR|Immortal|Imagination/i.test(gpu)) {
        return true;
      }
      // Generic Android tablets without flagship Adreno 7xx/8xx or Apple Silicon default to Eco smooth mode
      if (/Android/i.test(navigator.userAgent) && !/Adreno \(TM\) [78]/i.test(gpu)) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

function loadSavedGraphicsQuality(): GraphicsQuality {
  try {
    const saved = localStorage.getItem('bharat_gfx_quality');
    if (saved === 'auto' || saved === 'eco' || saved === 'high') return saved;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

interface PersistedStoreState {
  bharatCoins: number;
  vipUnlocked: boolean;
  ownedStorePacks: StorePackId[];
  storeReceipts: StoreReceipt[];
  redeemedSessionIds: string[];
}

function loadSavedStoreState(): PersistedStoreState {
  const fallback: PersistedStoreState = {
    bharatCoins: 100,
    vipUnlocked: false,
    ownedStorePacks: [],
    storeReceipts: [],
    redeemedSessionIds: [],
  };
  try {
    const raw = localStorage.getItem('bharat_store_state_v1');
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedStoreState>;
    const validIds = new Set(STORE_PACKS.map((p) => p.id));
    return {
      bharatCoins:
        typeof parsed.bharatCoins === 'number' && Number.isFinite(parsed.bharatCoins) && parsed.bharatCoins >= 0
          ? Math.floor(parsed.bharatCoins)
          : 100,
      vipUnlocked: Boolean(parsed.vipUnlocked),
      ownedStorePacks: Array.isArray(parsed.ownedStorePacks)
        ? parsed.ownedStorePacks.filter((id): id is StorePackId => typeof id === 'string' && validIds.has(id as StorePackId))
        : [],
      storeReceipts: Array.isArray(parsed.storeReceipts)
        ? parsed.storeReceipts.slice(0, 12).filter(
            (r): r is StoreReceipt =>
              Boolean(r && typeof r.orderId === 'string' && typeof r.title === 'string'),
          )
        : [],
      redeemedSessionIds: Array.isArray(parsed.redeemedSessionIds)
        ? parsed.redeemedSessionIds.filter((s): s is string => typeof s === 'string').slice(-32)
        : [],
    };
  } catch {
    return fallback;
  }
}

function saveStoreState(state: PersistedStoreState): void {
  try {
    localStorage.setItem('bharat_store_state_v1', JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

interface PersistedStoryProgress {
  completedMissionIds: StoryMissionId[];
  campaignCompleted: boolean;
}

function loadSavedStoryProgress(): PersistedStoryProgress {
  const fallback: PersistedStoryProgress = { completedMissionIds: [], campaignCompleted: false };
  try {
    const raw = localStorage.getItem('bharat_story_progress_v1');
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedStoryProgress>;
    const validIds = new Set(STORY_MISSIONS.map((m) => m.id));
    const completedMissionIds = Array.isArray(parsed.completedMissionIds)
      ? parsed.completedMissionIds.filter(
          (id): id is StoryMissionId => typeof id === 'string' && validIds.has(id as StoryMissionId),
        )
      : [];
    return {
      completedMissionIds,
      campaignCompleted: completedMissionIds.includes('ch6_m2_command_hub_finale'),
    };
  } catch {
    return fallback;
  }
}

function saveStoryProgress(state: PersistedStoryProgress): void {
  try {
    localStorage.setItem('bharat_story_progress_v1', JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

interface CityAtmospherePalette {
  fogHex: number;
  fogDensity: number;
  zenithHex: number;
  horizonHex: number;
  groundHex: number;
  sunHex: number;
  sunLightHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  dustHex: number;
  hazeHex: number;
  rainIntensity: number;
  rainOpacity: number;
  exposure: number;
}

function getCityAtmosphere(cityId: CityId, preset: LightingPreset): CityAtmospherePalette {
  const palettes: Record<CityId, Record<LightingPreset, CityAtmospherePalette>> = {
    mumbai: {
      dusk: {
        fogHex: 0x9b8342,
        fogDensity: 0.0031,
        zenithHex: 0x243b5c,
        horizonHex: 0xb49348,
        groundHex: 0x2d2418,
        sunHex: 0xffe194,
        sunLightHex: 0xffd082,
        hemiSkyHex: 0x6d92ba,
        hemiGroundHex: 0x473922,
        dustHex: 0xd4b663,
        hazeHex: 0xa68d45,
        rainIntensity: 0.55,
        rainOpacity: 0.17,
        exposure: 1.14,
      },
      noon: {
        fogHex: 0xa6b5be,
        fogDensity: 0.0015,
        zenithHex: 0x4f7ba8,
        horizonHex: 0xc4ccd1,
        groundHex: 0x4a4339,
        sunHex: 0xfff5de,
        sunLightHex: 0xfff2dc,
        hemiSkyHex: 0xa8c8e8,
        hemiGroundHex: 0x5c5346,
        dustHex: 0xc4ccd1,
        hazeHex: 0xb8c4cc,
        rainIntensity: 0.0,
        rainOpacity: 0.0,
        exposure: 1.06,
      },
      night: {
        fogHex: 0x161d29,
        fogDensity: 0.0028,
        zenithHex: 0x0b101a,
        horizonHex: 0x232d3d,
        groundHex: 0x101520,
        sunHex: 0xa9c4e6,
        sunLightHex: 0x88aadd,
        hemiSkyHex: 0x3a5273,
        hemiGroundHex: 0x1c1714,
        dustHex: 0x364a66,
        hazeHex: 0x182233,
        rainIntensity: 1.0,
        rainOpacity: 0.34,
        exposure: 1.26,
      },
    },
    ahmedabad: {
      dusk: {
        fogHex: 0xb87444,
        fogDensity: 0.0026,
        zenithHex: 0x38284e,
        horizonHex: 0xd9874c,
        groundHex: 0x3b2618,
        sunHex: 0xffb978,
        sunLightHex: 0xffb469,
        hemiSkyHex: 0x8a6d9c,
        hemiGroundHex: 0x5c3c24,
        dustHex: 0xe09f5e,
        hazeHex: 0xc77e48,
        rainIntensity: 0.08,
        rainOpacity: 0.0,
        exposure: 1.16,
      },
      noon: {
        fogHex: 0xd4be9c,
        fogDensity: 0.0014,
        zenithHex: 0x3d75b5,
        horizonHex: 0xe0cca8,
        groundHex: 0x5c4936,
        sunHex: 0xfff0cc,
        sunLightHex: 0xffe8ba,
        hemiSkyHex: 0xa8c9eb,
        hemiGroundHex: 0x7a6246,
        dustHex: 0xe0cca8,
        hazeHex: 0xd9c39e,
        rainIntensity: 0.0,
        rainOpacity: 0.0,
        exposure: 1.08,
      },
      night: {
        fogHex: 0x1c1624,
        fogDensity: 0.0024,
        zenithHex: 0x0e0a1a,
        horizonHex: 0x2e233d,
        groundHex: 0x16111e,
        sunHex: 0xd6beff,
        sunLightHex: 0x9c8cd9,
        hemiSkyHex: 0x4c3f6e,
        hemiGroundHex: 0x241a18,
        dustHex: 0x473659,
        hazeHex: 0x241b30,
        rainIntensity: 0.0,
        rainOpacity: 0.0,
        exposure: 1.24,
      },
    },
    kochi: {
      dusk: {
        fogHex: 0x587d76,
        fogDensity: 0.0034,
        zenithHex: 0x1b3a4a,
        horizonHex: 0x689c8a,
        groundHex: 0x1c2c24,
        sunHex: 0xffdca8,
        sunLightHex: 0xffd28f,
        hemiSkyHex: 0x5f9ea0,
        hemiGroundHex: 0x2a3b2e,
        dustHex: 0x8cb8a8,
        hazeHex: 0x5c857b,
        rainIntensity: 0.85,
        rainOpacity: 0.22,
        exposure: 1.14,
      },
      noon: {
        fogHex: 0x9bc2c2,
        fogDensity: 0.0017,
        zenithHex: 0x2f7596,
        horizonHex: 0xb7dbdb,
        groundHex: 0x324538,
        sunHex: 0xfff8e6,
        sunLightHex: 0xfff2d6,
        hemiSkyHex: 0x91d1d9,
        hemiGroundHex: 0x3b523e,
        dustHex: 0xb7dbdb,
        hazeHex: 0xa8cfcf,
        rainIntensity: 0.0,
        rainOpacity: 0.0,
        exposure: 1.06,
      },
      night: {
        fogHex: 0x0e1f24,
        fogDensity: 0.0031,
        zenithHex: 0x061014,
        horizonHex: 0x16323a,
        groundHex: 0x0b171b,
        sunHex: 0x8ce0e0,
        sunLightHex: 0x6ec2c4,
        hemiSkyHex: 0x285663,
        hemiGroundHex: 0x12211d,
        dustHex: 0x2a4f54,
        hazeHex: 0x12282e,
        rainIntensity: 1.0,
        rainOpacity: 0.36,
        exposure: 1.28,
      },
    },
    delhi: {
      dusk: {
        fogHex: 0xa86452,
        fogDensity: 0.0033,
        zenithHex: 0x2b2542,
        horizonHex: 0xc7775c,
        groundHex: 0x30211d,
        sunHex: 0xffa870,
        sunLightHex: 0xff9e66,
        hemiSkyHex: 0x7e6d94,
        hemiGroundHex: 0x4d3028,
        dustHex: 0xd18a6b,
        hazeHex: 0xb06a56,
        rainIntensity: 0.2,
        rainOpacity: 0.0,
        exposure: 1.16,
      },
      noon: {
        fogHex: 0xc7b9ab,
        fogDensity: 0.0019,
        zenithHex: 0x4b7499,
        horizonHex: 0xd6cabe,
        groundHex: 0x4f4338,
        sunHex: 0xfff2d9,
        sunLightHex: 0xffebd1,
        hemiSkyHex: 0x9fb8cf,
        hemiGroundHex: 0x665649,
        dustHex: 0xd6cabe,
        hazeHex: 0xcfc1b4,
        rainIntensity: 0.0,
        rainOpacity: 0.0,
        exposure: 1.06,
      },
      night: {
        fogHex: 0x1a151c,
        fogDensity: 0.0029,
        zenithHex: 0x0c0912,
        horizonHex: 0x2b202e,
        groundHex: 0x141016,
        sunHex: 0xc9b4e3,
        sunLightHex: 0x9487b8,
        hemiSkyHex: 0x463959,
        hemiGroundHex: 0x211717,
        dustHex: 0x45354a,
        hazeHex: 0x211824,
        rainIntensity: 0.25,
        rainOpacity: 0.08,
        exposure: 1.26,
      },
    },
    chennai: {
      dusk: {
        fogHex: 0xa67c68,
        fogDensity: 0.0028,
        zenithHex: 0x22426e,
        horizonHex: 0xd68c6e,
        groundHex: 0x2f2520,
        sunHex: 0xffcf91,
        sunLightHex: 0xffc57d,
        hemiSkyHex: 0x719cc9,
        hemiGroundHex: 0x4d3a30,
        dustHex: 0xdeb08c,
        hazeHex: 0xb8866e,
        rainIntensity: 0.35,
        rainOpacity: 0.1,
        exposure: 1.15,
      },
      noon: {
        fogHex: 0xa2c6db,
        fogDensity: 0.0014,
        zenithHex: 0x2774b8,
        horizonHex: 0xbde0f2,
        groundHex: 0x474036,
        sunHex: 0xfff9eb,
        sunLightHex: 0xfff4db,
        hemiSkyHex: 0x8fd0ff,
        hemiGroundHex: 0x594f42,
        dustHex: 0xbde0f2,
        hazeHex: 0xb3d6eb,
        rainIntensity: 0.0,
        rainOpacity: 0.0,
        exposure: 1.05,
      },
      night: {
        fogHex: 0x111a2b,
        fogDensity: 0.0026,
        zenithHex: 0x080d1a,
        horizonHex: 0x1c2b47,
        groundHex: 0x0e1421,
        sunHex: 0x9bc4f5,
        sunLightHex: 0x78a8e8,
        hemiSkyHex: 0x32507d,
        hemiGroundHex: 0x171a21,
        dustHex: 0x2b4061,
        hazeHex: 0x162238,
        rainIntensity: 0.55,
        rainOpacity: 0.18,
        exposure: 1.27,
      },
    },
    thiruvananthapuram: {
      dusk: {
        fogHex: 0x788c52,
        fogDensity: 0.0031,
        zenithHex: 0x1c3d3b,
        horizonHex: 0xa8a656,
        groundHex: 0x232c19,
        sunHex: 0xffe38f,
        sunLightHex: 0xffd97d,
        hemiSkyHex: 0x689c8a,
        hemiGroundHex: 0x364224,
        dustHex: 0xbec76f,
        hazeHex: 0x879958,
        rainIntensity: 0.7,
        rainOpacity: 0.18,
        exposure: 1.15,
      },
      noon: {
        fogHex: 0xa3c7ad,
        fogDensity: 0.0016,
        zenithHex: 0x2d787a,
        horizonHex: 0xbee0c8,
        groundHex: 0x2f422d,
        sunHex: 0xfff7e0,
        sunLightHex: 0xfff0cc,
        hemiSkyHex: 0x8ed4c4,
        hemiGroundHex: 0x3b5438,
        dustHex: 0xbee0c8,
        hazeHex: 0xb2d4bc,
        rainIntensity: 0.0,
        rainOpacity: 0.0,
        exposure: 1.06,
      },
      night: {
        fogHex: 0x0f1f1c,
        fogDensity: 0.0028,
        zenithHex: 0x06100f,
        horizonHex: 0x19332d,
        groundHex: 0x0c1714,
        sunHex: 0x9be3cc,
        sunLightHex: 0x73bfa8,
        hemiSkyHex: 0x29594e,
        hemiGroundHex: 0x142117,
        dustHex: 0x25473e,
        hazeHex: 0x142924,
        rainIntensity: 0.9,
        rainOpacity: 0.3,
        exposure: 1.26,
      },
    },
  };
  return palettes[cityId][preset];
}

export class BombayGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onPhaseChange: (phase: GamePhase) => void;

  private isSoftwareGl: boolean;
  private isMobileTier: boolean;
  private isBudgetGpu: boolean;
  private graphicsQuality: GraphicsQuality = 'auto';
  private useComposer = true;
  private readonly maxPedestrians: number;
  private npcRecycleCooldown = 0;
  private baseDpr = 1;
  private minDpr = 1;
  private currentDpr = 1;
  private perfSumMs = 0;
  private perfFrames = 0;
  private lowFpsStrikes = 0;
  private highFpsStrikes = 0;
  private throttledShadows = false;
  private shadowFrameToggle = 0;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private skyDome: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private gradePass: ShaderPass | null = null;
  private streetLampLights: THREE.PointLight[] = [];
  private shopAccentLights: THREE.PointLight[] = [];
  private topLampIndices: number[] = [];
  private topLampDists: number[] = [];
  private topShopIndices: number[] = [];
  private topShopDists: number[] = [];
  private policeSirenLight: THREE.PointLight;
  private rainLines: THREE.LineSegments | null = null;
  private rainMat: THREE.LineBasicMaterial | null = null;
  private rainPositions: Float32Array | null = null;
  private rainCount = 0;
  private dustInstMesh: THREE.InstancedMesh | null = null;
  private dustMat: THREE.MeshBasicMaterial | null = null;
  private dustPuffs: { x: number; y: number; z: number; vx: number; vz: number; scale: number; phase: number }[] = [];
  private headlightSpot: THREE.SpotLight;
  private headlightTarget: THREE.Object3D;
  private headlightBeamMesh: THREE.Mesh;
  private headlightBeamMeshR: THREE.Mesh;
  private headlightBeamMat: THREE.MeshBasicMaterial;
  private muzzleLight: THREE.PointLight;
  private muzzleLightLife = 0;
  private lightingPreset: LightingPreset = 'dusk';
  private cityId: CityId = 'mumbai';

  private textures: ProceduralTexturePack;
  private city: CityBuildResult;
  public audio: ProceduralAudio;

  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hitstopTimer = 0;
  private hudThrottle = 0;
  private disposed = false;

  // Game State
  private phase: GamePhase = 'title';
  private health = 100;
  private maxHealth = 100;
  private armor = 50;
  private maxArmor = 100;
  private stamina = 100;
  private maxStamina = 100;
  private isSprinting = false;
  private staminaExhausted = false;
  private money = 2500;
  private bankBalance = 5000;
  private bankLoan = 0;
  private bankHeistCooldown = 0;
  private bankInterestTimer = 45;
  private bankNotice: string | null = null;
  private bankNoticeTimer = 0;
  private kills = 0;
  private static readonly WANTED_COOLDOWN_SEC = 8;
  private wantedLevel = 0;
  private wantedHeat = 0;
  private wantedDecayTimer = 0;
  private startGraceTimer = 0;
  private hitMarkerAlpha = 0;
  private damageFlashAlpha = 0;
  private nearbyShop: ShopKind | null = null;
  private activeShop: ShopKind | null = null;
  private mapOpen = false;
  private storeOpen = false;
  private bharatCoins = 100;
  private vipUnlocked = false;
  private ownedStorePacks: StorePackId[] = [];
  private storeNotice: string | null = null;
  private storeNoticeTimer = 0;
  private storeReceipts: StoreReceipt[] = [];
  private lastStoreReceipt: StoreReceipt | null = null;
  private redeemedSessionIds: string[] = [];
  private waypoint: { x: number; z: number; label: string } | null = null;

  // Cheat Codes & Spatial Building Hash Grid
  private activeCheats = new Set<CheatId>();
  private cheatNotice: string | null = null;
  private cheatNoticeTimer = 0;
  private cheatKeyBuffer = '';
  private buildingGrid = new Map<string, BuildingFootprint[]>();
  private readonly buildingGridCellSize = 80;
  private buildingQueryScratch: BuildingFootprint[] = [];

  // Story Mode State ("Mumbai: Maximum City")
  private completedMissionIds: StoryMissionId[] = [];
  private campaignCompleted = false;
  private storyMission: {
    spec: StoryMissionSpec;
    stageIndex: number;
    stageTotal: number;
    objectiveText: string;
    progressPct: number | null;
    timerSec: number | null;
    speedLimitKmh: number | null;
    suspicionPct: number | null;
    stageElapsed: number;
    checkpointIndex: number;
    targetPoint: { x: number; z: number; radius: number } | null;
    targetVehicleId: number | null;
    waveIndex: number;
  } | null = null;
  private storyCutscene: {
    spec: StoryCutsceneSpec;
    mission: StoryMissionSpec;
    isOutro: boolean;
    frameIndex: number;
    frameElapsed: number;
    actorsGroup: THREE.Group;
    actors: {
      charId: StoryCharacterId;
      visuals: CharacterVisuals;
      baseX: number;
      baseZ: number;
      baseYaw: number;
    }[];
  } | null = null;
  private storyResult: StoryHudState['missionResult'] = null;
  private storyBeaconGroup: THREE.Group | null = null;
  private storyBeaconBeam: THREE.Mesh | null = null;
  private storyBeaconRing: THREE.Mesh | null = null;
  private storyProps: {
    id: number;
    kind: 'relay' | 'fuel';
    x: number;
    y: number;
    z: number;
    hp: number;
    maxHp: number;
    radius: number;
    mesh: THREE.Group;
    destroyed: boolean;
  }[] = [];
  private stormFlashTimer = 2.8;
  private stormFlashIntensity = 0;

  // Player On-Foot State
  private playerVisuals: CharacterVisuals;
  private playerX = -8;
  private playerY = 0;
  private playerZ = 18;
  private playerVx = 0;
  private playerVy = 0;
  private playerVz = 0;
  private playerYaw = Math.PI;
  private playerWalkPhase = 0;
  private playerGrounded = true;
  private meleeSwingTimer = 0;

  // Weapons
  private activeWeapon: WeaponId = 'pistol';
  private inventory: Record<WeaponId, WeaponInventoryItem> = {
    lathi: { mag: 0, reserve: 0 },
    pistol: { mag: 12, reserve: 72 },
    ak47: { mag: 30, reserve: 150 },
    rpg: { mag: 1, reserve: 6 },
  };
  private fireCooldown = 0;
  private reloadTimer = 0;
  private isReloading = false;
  private recoilKick = 0;

  // Vehicle State
  private vehicles: VehicleEntity[] = [];
  private activeVehicle: VehicleEntity | null = null;
  private nextEntityId = 1;

  // NPCs, Projectiles, Particles, Pickups
  private npcs: NpcEntity[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private tracers: Tracer[] = [];
  private pickups: PickupEntity[] = [];
  private policeSpawnTimer = 0;

  // Camera & Pointer / Touch State
  private camYaw = Math.PI;
  private camPitch = 0.24;
  private camPos = new THREE.Vector3(-8, 4, 26);
  private camLook = new THREE.Vector3(-8, 1.5, 18);
  private camShake = 0;
  private isAiming = false;
  private aimToggle = false;
  private pointerLocked = false;
  private freeCursorMode = true;
  private hasCursorPos = false;
  private mouseNdcX = 0;
  private mouseNdcY = 0;
  private isMouseDownLeft = false;
  private isMouseDownRight = false;
  private prevMouseX = 0;
  private prevMouseY = 0;
  private activeLookTouchId: number | null = null;
  private prevTouchX = 0;
  private prevTouchY = 0;
  private touchStartTime = 0;
  private touchMovedDist = 0;
  private touchTapNdcX = 0;
  private touchTapNdcY = 0;
  private touchHoldActive = false;
  private touchHoldFiredOnce = false;
  private wheelDeltaAcc = 0;
  private lastWheelSwitchMs = 0;

  // Input State (Keyboard + Mobile Virtual Touch)
  private heldKeys = new Set<string>();
  private justPressed = new Set<string>();
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualDriveThrottle = 0;
  private virtualDriveSteer = 0;
  private virtualHandbrake = false;
  private virtualClimb = 0;
  private virtualFire = false;
  private virtualAim = false;
  private virtualSprint = false;
  private gamepadSprint = false;
  private prevGamepadButtons: boolean[] = [];

  // Shared Particle Geo/Mats
  private particleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  private fireMat = new THREE.MeshBasicMaterial({ color: 0xff8c24 });
  private smokeMat = new THREE.MeshStandardMaterial({ color: 0x3a3b3f, roughness: 0.95 });
  private sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe07a });
  private bloodMat = new THREE.MeshBasicMaterial({ color: 0x991616 });

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    onPhaseChange: (phase: GamePhase) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onPhaseChange = onPhaseChange;

    this.isSoftwareGl = detectSoftwareGl();
    this.isMobileTier = !this.isSoftwareGl && detectMobileOrTablet();
    this.isBudgetGpu = !this.isSoftwareGl && detectBudgetTabletOrPhone(this.isMobileTier);
    this.graphicsQuality = loadSavedGraphicsQuality();
    const savedStore = loadSavedStoreState();
    this.bharatCoins = savedStore.bharatCoins;
    this.vipUnlocked = savedStore.vipUnlocked;
    this.ownedStorePacks = savedStore.ownedStorePacks;
    this.storeReceipts = savedStore.storeReceipts;
    this.redeemedSessionIds = savedStore.redeemedSessionIds;
    const savedStory = loadSavedStoryProgress();
    this.completedMissionIds = savedStory.completedMissionIds;
    this.campaignCompleted = savedStory.campaignCompleted;
    this.syncChapterPerks();
    this.armor = this.vipUnlocked ? this.maxArmor : 50;
    if (this.vipUnlocked) {
      this.inventory.pistol.reserve = 96;
      this.inventory.ak47.reserve = 210;
      this.inventory.rpg.reserve = 8;
    }
    const effectiveTier = this.getEffectiveGraphicsTier();
    const isEco = effectiveTier === 'eco';
    this.useComposer = !this.isSoftwareGl && !isEco;
    this.maxPedestrians = isEco ? 14 : this.isMobileTier ? 18 : 22;
    this.audio = new ProceduralAudio();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const rawDpr = window.devicePixelRatio || 1;
    this.baseDpr = this.isSoftwareGl
      ? 1
      : isEco
        ? Math.min(rawDpr, 1.05)
        : this.isMobileTier
          ? Math.min(rawDpr, 1.35)
          : Math.min(rawDpr, 2);
    this.minDpr = isEco ? 0.72 : this.isMobileTier ? 0.82 : 1.0;
    this.currentDpr = this.baseDpr;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isMobileTier,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !isEco;
    this.renderer.shadowMap.type = this.isMobileTier ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    if (effectiveTier === 'balanced') {
      this.throttledShadows = true;
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & GTA IV Golden-Amber Haze Atmosphere + Procedural Sky Dome
    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x9e8161);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0x9e8161, 0.0072);

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.25, isEco ? 720 : 1320);

    const skyGeo = new THREE.SphereGeometry(1100, isEco ? 16 : 24, isEco ? 10 : 16);
    this.skyMat = new THREE.ShaderMaterial({
      defines: { CLOUD_OCTAVES: isEco ? 2 : this.isMobileTier ? 3 : 4 },
      uniforms: THREE.UniformsUtils.clone(SkyDomeShader.uniforms),
      vertexShader: SkyDomeShader.vertexShader,
      fragmentShader: SkyDomeShader.fragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyDome);

    // Dynamic Sky-Driven PMREM IBL will be generated inside applyLightingPreset()

    // 3-Point Warm-Amber Sun + Cool Slate Sky/Bounce + Rim Rig
    this.hemiLight = new THREE.HemisphereLight(0x7c9cbe, 0x453528, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffcb8c, 2.35);
    this.sunLight.position.set(62, 40, 48);
    this.sunLight.castShadow = !this.isSoftwareGl && !isEco;
    const shadowSize = this.isMobileTier ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.radius = this.isMobileTier ? 1.5 : 2.4;
    const d = this.isMobileTier ? 42 : 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 165;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0xd99252, isEco ? 0 : 0.45);
    this.fillLight.position.set(-45, 22, 55);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0x6386b0, isEco ? 0 : 0.65);
    this.rimLight.position.set(-50, 35, -45);
    this.scene.add(this.rimLight);

    // Pooled Dynamic Sodium Streetlamp PointLights (2 on eco/tablet, 3 on balanced, 6 on desktop)
    const lampPoolCount = isEco ? 2 : this.isMobileTier ? 3 : 6;
    for (let i = 0; i < lampPoolCount; i++) {
      const pl = new THREE.PointLight(0xff9f40, 15, 28, 1.65);
      pl.position.set(0, 6.0, 0);
      this.scene.add(pl);
      this.streetLampLights.push(pl);
    }

    // Dynamic Shopfront Neon/Warm Accent Lights (0 on eco, 1 on balanced, 2 on desktop)
    const shopPoolCount = isEco ? 0 : this.isMobileTier ? 1 : 2;
    for (let i = 0; i < shopPoolCount; i++) {
      const sl = new THREE.PointLight(0xf59e0b, 0, 16, 1.7);
      sl.position.set(0, 3.6, 0);
      this.scene.add(sl);
      this.shopAccentLights.push(sl);
    }

    // Flashing Red/Blue Police Siren PointLight
    this.policeSirenLight = new THREE.PointLight(0xff2222, 0, 24, 1.6);
    this.scene.add(this.policeSirenLight);

    // Active Vehicle Headlight SpotLight + Volumetric Haze Beam Cone
    this.headlightTarget = new THREE.Object3D();
    this.scene.add(this.headlightTarget);
    this.headlightSpot = new THREE.SpotLight(0xfff1d0, 0, 44, Math.PI / 4.8, 0.55, 1.3);
    this.headlightSpot.target = this.headlightTarget;
    this.scene.add(this.headlightSpot);

    const beamGeo = new THREE.CylinderGeometry(0.18, 2.3, 16, 10, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, 8);
    this.headlightBeamMat = new THREE.MeshBasicMaterial({
      color: 0xffe29a,
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.headlightBeamMesh = new THREE.Mesh(beamGeo, this.headlightBeamMat);
    this.headlightBeamMesh.visible = false;
    this.scene.add(this.headlightBeamMesh);

    this.headlightBeamMeshR = new THREE.Mesh(beamGeo, this.headlightBeamMat);
    this.headlightBeamMeshR.visible = false;
    this.scene.add(this.headlightBeamMeshR);

    this.muzzleLight = new THREE.PointLight(0xffb44c, 0, 12);
    this.scene.add(this.muzzleLight);

    // Monsoon Rain Streaks (Single Draw Call LineSegments)
    this.rainCount = this.isSoftwareGl ? 100 : isEco ? 110 : this.isMobileTier ? 200 : 420;
    this.rainPositions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const rx = (Math.random() - 0.5) * 56;
      const ry = Math.random() * 22;
      const rz = (Math.random() - 0.5) * 56;
      const idx = i * 6;
      this.rainPositions[idx] = rx;
      this.rainPositions[idx + 1] = ry;
      this.rainPositions[idx + 2] = rz;
      this.rainPositions[idx + 3] = rx - 0.14;
      this.rainPositions[idx + 4] = ry - 0.88;
      this.rainPositions[idx + 5] = rz - 0.08;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xc2d4e8,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // HDR Post-Processing Pipeline (skipped on Eco/Budget tablets for 2x+ FPS)
    if (this.useComposer) {
      this.ensureComposer(width, height);
    }

    // Build Textures, City, Player, Vehicles, NPCs, Pickups
    this.textures = createProceduralTextures(
      this.renderer,
      isEco ? 2 : this.isMobileTier ? 4 : 8,
      this.cityId,
      isEco || this.isMobileTier,
    );

    // Low-Altitude Volumetric Golden Dust Clouds (Single Draw Call InstancedMesh)
    const dustCount = this.isSoftwareGl ? 0 : isEco ? 10 : this.isMobileTier ? 16 : 30;
    if (dustCount > 0) {
      const dustGeo = new THREE.PlaneGeometry(11.5, 6.2);
      this.dustMat = new THREE.MeshBasicMaterial({
        map: this.textures.dustCloudMap,
        color: 0xd4b663,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      });
      this.dustInstMesh = new THREE.InstancedMesh(dustGeo, this.dustMat, dustCount);
      this.dustInstMesh.frustumCulled = false;
      for (let i = 0; i < dustCount; i++) {
        this.dustPuffs.push({
          x: (Math.random() - 0.5) * 76,
          y: 1.4 + Math.random() * 4.2,
          z: (Math.random() - 0.5) * 76,
          vx: 0.6 + Math.random() * 0.9,
          vz: -0.4 + (Math.random() - 0.5) * 0.8,
          scale: 0.85 + Math.random() * 0.95,
          phase: Math.random() * Math.PI * 2,
        });
      }
      this.scene.add(this.dustInstMesh);
    }

    this.city = buildIndianCity(this.textures, this.cityId, this.isSoftwareGl, isEco);
    this.scene.add(this.city.group);
    this.playerX = this.city.defaultSpawn.x;
    this.playerY = 0;
    this.playerZ = this.city.defaultSpawn.z;
    this.playerYaw = this.city.defaultSpawn.yaw;
    this.camYaw = this.city.defaultSpawn.yaw;
    this.camPos.set(this.playerX, 4, this.playerZ + 8);
    this.camLook.set(this.playerX, 1.5, this.playerZ);
    this.applyLightingPreset(this.lightingPreset);

    this.playerVisuals = buildCharacterModel('player', this.textures, undefined, this.isSoftwareGl);
    this.playerVisuals.root.position.set(this.playerX, 0, this.playerZ);
    this.playerVisuals.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerVisuals.root);
    this.syncPlayerWeaponVisual();

    this.rebuildBuildingSpatialGrid();
    this.populateWorld();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.pushHudSnapshot();
    this.tick();
  }

  private populateWorld(): void {
    const rx = this.city.coreRoadCoordsX;
    const rz = this.city.coreRoadCoordsZ;
    const allRx = this.city.roadCoordsX;
    const allRz = this.city.roadCoordsZ;
    const sp = this.city.defaultSpawn;
    const center = this.city.centerPos;

    // Distinct per-city vehicle fleet personality
    const fleetByCity: Record<
      CityId,
      { hero1: VehicleKind; hero2: VehicleKind; extra: [VehicleKind, number, number, number, boolean][] }
    > = {
      mumbai: {
        hero1: 'taxi',
        hero2: 'bullet',
        extra: [
          ['taxi', rx[2] + 3, 12, 0, true],
          ['suv', rx[1] - 3, -10, 0, false],
          ['taxi', rx[1] - 3, 45, 0, true],
        ],
      },
      ahmedabad: {
        hero1: 'auto',
        hero2: 'bullet',
        extra: [
          ['auto', rx[1] + 3.2, 8, Math.PI, true],
          ['auto', rx[2] - 3.2, -16, 0, true],
          ['bullet', center.x - 16, rz[2] - 4, Math.PI / 2, false],
        ],
      },
      kochi: {
        hero1: 'auto',
        hero2: 'taxi',
        extra: [
          ['auto', rx[2] + 3.2, -10, 0, true],
          ['bullet', rx[1] - 3.2, 16, Math.PI, true],
          ['boat', -8.0, 129.0, 0, false],
        ],
      },
      delhi: {
        hero1: 'suv',
        hero2: 'auto',
        extra: [
          ['suv', rx[2] + 3.2, 18, 0, true],
          ['police', rx[1] - 3.2, -14, Math.PI, true],
          ['suv', center.x + 22, center.z + 10, 0, false],
        ],
      },
      chennai: {
        hero1: 'taxi',
        hero2: 'bullet',
        extra: [
          ['taxi', rx[2] + 3.2, 14, 0, true],
          ['auto', rx[1] - 3.2, -18, Math.PI, true],
          ['suv', rx[1] + 3.2, 54, 0, true],
        ],
      },
      thiruvananthapuram: {
        hero1: 'bullet',
        hero2: 'auto',
        extra: [
          ['auto', rx[2] + 3.2, -12, Math.PI, true],
          ['taxi', rx[1] - 3.2, 12, 0, true],
          ['boat', 12.0, 129.0, 0, false],
        ],
      },
    };
    const cityFleet = fleetByCity[this.cityId];

    // Spawn iconic Indian vehicles tailored to each city's road grid & spawn
    const rawVehicleSpawns: [VehicleKind, number, number, number, boolean][] = [
      [cityFleet.hero1, sp.x + 4.8, sp.z + 7.5, Math.PI, false],
      [cityFleet.hero2, sp.x - 4.8, sp.z + 8.5, Math.PI / 2, false],
      ...cityFleet.extra,
      ['auto', rx[2] - 3.2, rz[1] - 12, Math.PI, true],
      ['auto', (rx[0] + rx[1]) * 0.5, rz[2] + 3.2, Math.PI / 2, true],
      ['suv', (rx[2] + rx[3]) * 0.5, rz[1] - 3.2, -Math.PI / 2, true],
      ['bullet', rx[2] - 12, rz[1] + 7, 0, false],
      ['police', rx[2] + 3.2, (rz[0] + rz[1]) * 0.5, Math.PI, true],
      ['taxi', rx[1] + 3.2, rz[3] - 3.2, Math.PI / 2, true],
      ['taxi', 115, 16, 0, false],
      ['bullet', 115, -22, Math.PI, false],
      ['suv', 176, -42, Math.PI / 2, false],
      // Planes (Airport Runway 09 & South Apron)
      ['plane', 204, -78, 0, false],
      ['plane', 166, 86, Math.PI, false],
      // Helicopters (Airport Helipad & Marine Waterfront Helipad)
      ['helicopter', 154, -76, 0, false],
      ['helicopter', 106, 106, -Math.PI * 0.75, false],
      // Speedboats (Moored along West & East Waterfront Boat Docks)
      ['boat', -50.6, 130, 0, false],
      ['boat', 59.4, 130, 0, false],
      // Outer Multi-Km Metro Traffic & Highway Fleet
      ['taxi', allRx[1] + 3.2, allRz[2], 0, true],
      ['auto', allRx[2] - 3.2, allRz[1], Math.PI / 2, true],
      ['suv', allRx[allRx.length - 2] + 3.2, allRz[3], 0, true],
      ['taxi', allRx[allRx.length - 3] - 3.2, allRz[2], -Math.PI / 2, true],
      ['bullet', allRx[1] - 3.2, allRz[0] + 24, 0, true],
      ['suv', allRx[2] + 3.2, allRz[4], Math.PI, true],
      ['auto', allRx[allRx.length - 2] - 3.2, -320, Math.PI, true],
      ['taxi', allRx[3] + 3.2, -520, Math.PI / 2, true],
    ];

    rawVehicleSpawns.forEach(([kind, vx, vz, yaw, isTraffic], idx) => {
      const cfg = VEHICLE_CONFIGS[kind];
      let finalX = vx;
      let finalZ = vz;
      if (cfg.domain === 'land' && this.isPointBlockedByBuilding(finalX, finalZ, 2.3)) {
        const safe = this.resolveCircleWorldCollision(finalX, finalZ, 2.3, false, 0, false);
        finalX = safe.x;
        finalZ = safe.z;
        if (this.isPointBlockedByBuilding(finalX, finalZ, 1.8)) {
          finalX = rx[idx % 2 === 0 ? 1 : 2] + (idx % 2 === 0 ? 3.2 : -3.2);
          finalZ = rz[2] + 3.2;
        }
      }
      this.spawnVehicle(kind, finalX, finalZ, yaw, isTraffic ? 'traffic' : 'none');
    });

    // Spawn Indian street pedestrians safely on each city's sidewalks & waterfront promenade
    const shirtColors = [0xd65f3e, 0x3b729c, 0xded4ba, 0x3a7a57, 0xb8862d, 0x7a4268];
    const pedCoords: [number, number][] = [
      [sp.x - 9, sp.z - 4],
      [center.x - 16, center.z - 12],
      [rx[2] - 9, rz[2] - 12],
      [rx[2] - 9, rz[1] + 10],
      [rx[1] - 9, center.z + 10],
      [rx[2] + 9, center.z - 14],
      [center.x - 15, rz[2] + 9],
      [center.x + 16, rz[2] + 9],
      [rx[1] - 9, rz[1] - 9],
      [rx[2] + 9, rz[2] + 9],
      [(rx[0] + rx[1]) * 0.5, center.z + 14],
      [(rx[2] + rx[3]) * 0.5, center.z - 14],
      [-12, 114], [18, 114], [48, 114], [-48, 114],
    ];
    pedCoords.forEach(([px, pz], idx) => {
      const safe = this.resolveCircleWorldCollision(px, pz, 0.75, false, 0, false);
      this.spawnNpc('pedestrian', safe.x, safe.z, shirtColors[idx % shirtColors.length], false);
    });

    // Spawn Beachgoers strolling along each city's golden beaches
    const beachColors = [0xf59e0b, 0x38bdf8, 0xf43f5e, 0x2dd4bf, 0xfde047, 0xfb923c];
    let beachIdx = 0;
    for (const b of this.city.beaches) {
      const count = b.halfW >= 35 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const frac = (i + 1) / (count + 1) - 0.5;
        const bx = b.x + frac * b.halfW * 1.4;
        const bz = THREE.MathUtils.clamp(
          b.zStart + 2.8 + (i % 2) * 3.8,
          b.zStart + 2.4,
          b.zEnd - 3.2,
        );
        this.spawnNpc(
          'pedestrian',
          bx,
          bz,
          beachColors[beachIdx % beachColors.length],
          true,
        );
        beachIdx++;
      }
    }

    // Spawn Pickups safely around alleys, roads, Marine Drive & main city beach
    const mainBeach = this.city.beaches[0];
    const pickupSpawns: [PickupEntity['kind'], number, number, number][] = [
      ['cash', 1500, sp.x - 6.5, sp.z - 8.5],
      ['ammo', 30, rx[1] + 9.5, rz[1] + 8.5],
      ['health', 45, sp.x + 6.5, sp.z - 2.5],
      ['armor', 50, rx[1] - 9.0, rz[1] - 9.0],
      ['cash', 2500, rx[2] + 9.5, rz[1] - 9.5],
      ['ammo', 30, rx[2] + 9.0, rz[2] + 9.0],
      ['health', 50, 0, 114],
      ...(mainBeach
        ? ([
            ['cash', 1800, mainBeach.x + mainBeach.halfW * 0.35, mainBeach.zEnd - 4.2],
            ['health', 45, mainBeach.x - mainBeach.halfW * 0.35, mainBeach.zStart + 4.5],
          ] as [PickupEntity['kind'], number, number, number][])
        : []),
    ];
    pickupSpawns.forEach(([kind, amt, px, pz]) => {
      const safe = this.resolveCircleWorldCollision(px, pz, 0.9, false, 0, true);
      this.spawnPickup(kind, amt, safe.x, safe.z);
    });
  }

  private spawnVehicle(
    kind: VehicleKind,
    x: number,
    z: number,
    yaw: number,
    aiDriver: VehicleEntity['aiDriver'],
  ): VehicleEntity {
    const cfg = VEHICLE_CONFIGS[kind];
    const visuals = buildVehicleModel(kind, this.textures, this.isSoftwareGl);
    const startY = cfg.domain === 'water' ? -0.25 : 0;
    visuals.root.position.set(x, startY, z);
    visuals.root.rotation.y = yaw;
    this.scene.add(visuals.root);

    const v: VehicleEntity = {
      id: this.nextEntityId++,
      kind,
      cfg,
      visuals,
      x,
      y: startY,
      z,
      vy: 0,
      vx: 0,
      vz: 0,
      yaw,
      steerAngle: 0,
      wheelSpin: 0,
      hp: cfg.maxHp,
      destroyed: false,
      explodeTimer: 0,
      suspOffset: 0,
      suspVel: 0,
      rollAngle: 0,
      pitchAngle: 0,
      rotorSpeed: 0,
      aiDriver,
      aiTargetX: x + Math.sin(yaw) * 40,
      aiTargetZ: z + Math.cos(yaw) * 40,
      aiTimer: 0,
      aiStuckTimer: 0,
      aiReverseTimer: 0,
      lastHitByPlayer: false,
    };
    this.vehicles.push(v);
    return v;
  }

  private pickNpcDisplayName(role: 'pedestrian' | 'police', isBeachGoer: boolean): string {
    if (role === 'police') {
      const ranks = ['Constable Pawar', 'Inspector Deshmukh', 'SI Rathore', 'Hawaldar Nair', 'Officer Murugan'];
      return ranks[Math.floor(Math.random() * ranks.length)];
    }
    const cityNames: Record<CityId, string[]> = {
      mumbai: ['Raju', 'Priya', 'Sameer', 'Neha', 'Vikram', 'Asha', 'Rohan'],
      ahmedabad: ['Jignesh', 'Kajal', 'Harsh', 'Pooja', 'Devang', 'Ritu', 'Ketan'],
      kochi: ['Arjun', 'Meera', 'Sreejith', 'Anjali', 'Nikhil', 'Divya', 'Jose'],
      delhi: ['Rohit', 'Simran', 'Karan', 'Tanya', 'Amit', 'Shreya', 'Gaurav'],
      chennai: ['Karthik', 'Nandini', 'Surya', 'Kavya', 'Praveen', 'Deepa', 'Bala'],
      thiruvananthapuram: ['Vishnu', 'Lakshmi', 'Anand', 'Revathi', 'Gokul', 'Athira', 'Manoj'],
    };
    const pool = cityNames[this.cityId];
    const base = pool[Math.floor(Math.random() * pool.length)];
    return isBeachGoer ? `${base} (Beach)` : base;
  }

  private spawnNpc(
    role: 'pedestrian' | 'police',
    x: number,
    z: number,
    shirtHex?: number,
    isBeachGoer = false,
    preset?: CharacterPreset,
    isStoryHostile = false,
  ): NpcEntity {
    const safePos = this.resolveCircleWorldCollision(x, z, 0.55, false, 0, isBeachGoer);
    const startY = this.getBeachFloorY(safePos.x, safePos.z) ?? 0;
    const visuals = buildCharacterModel(
      role,
      this.textures,
      shirtHex,
      this.isSoftwareGl,
      isBeachGoer,
      preset ?? (isStoryHostile ? 'mercenary' : undefined),
    );
    visuals.root.position.set(safePos.x, startY, safePos.z);
    if (isStoryHostile) {
      visuals.weaponMeshes.ak47.visible = true;
    } else if (role === 'police') {
      visuals.weaponMeshes.pistol.visible = true;
    }
    this.scene.add(visuals.root);

    // Align initial street wander heading cleanly with nearest sidewalk corridor
    const sidewalkAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    const initialWander =
      sidewalkAngles[Math.floor(Math.random() * sidewalkAngles.length)] + (Math.random() - 0.5) * 0.2;

    const npc: NpcEntity = {
      id: this.nextEntityId++,
      role,
      preset: preset ?? (isStoryHostile ? 'mercenary' : undefined),
      isStoryHostile,
      displayName: isStoryHostile ? 'Syndicate Enforcer' : this.pickNpcDisplayName(role, isBeachGoer),
      isBeachGoer,
      voicePitch: 0.88 + Math.random() * 0.34,
      visuals,
      x: safePos.x,
      y: startY,
      z: safePos.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: initialWander,
      hp: isStoryHostile ? 90 : role === 'police' ? 95 : 55,
      maxHp: isStoryHostile ? 90 : role === 'police' ? 95 : 55,
      alive: true,
      despawnTimer: 0,
      walkPhase: Math.random() * 6,
      fireCooldown: 0.6 + Math.random() * 0.8,
      wanderAngle: initialWander,
      wanderTimer: 2.5 + Math.random() * 4.5,
      hitFlash: 0,
      strafeDir: Math.random() > 0.5 ? 1 : -1,
      aiRepathTimer: 1.4 + Math.random() * 1.6,
      lastSeenX: safePos.x,
      lastSeenZ: safePos.z,
      hasSeenPlayer: false,
      speechText: null,
      speechTimer: 0,
      speechCooldown: 2.0 + Math.random() * 5.0,
      speechTone: 'casual',
      talkPauseTimer: 0,
      socialPartnerId: null,
      socialTimer: 0,
      dodgeTimer: 0,
      gazeBeachTimer: 0,
    };
    this.npcs.push(npc);
    return npc;
  }

  private spawnPickup(kind: PickupEntity['kind'], amount: number, x: number, z: number): void {
    const g = new THREE.Group();
    const color =
      kind === 'cash' ? 0x3ba856 : kind === 'health' ? 0xd93838 : kind === 'armor' ? 0x3b82f6 : 0xeab308;
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    const box = new THREE.Mesh(
      kind === 'cash'
        ? new THREE.BoxGeometry(0.55, 0.22, 0.32)
        : new THREE.BoxGeometry(0.48, 0.48, 0.48),
      mat,
    );
    box.position.y = 0.55;
    g.add(box);
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.pickups.push({
      id: this.nextEntityId++,
      kind,
      amount,
      mesh: g,
      x,
      z,
      collected: false,
    });
  }

  // Public Controls for React UI
  public startGame(): void {
    this.audio.init();
    this.storyMission = null;
    this.storyCutscene = null;
    this.storyResult = null;
    this.clearStoryEntities();
    if (this.phase === 'wasted') {
      this.resetPlayerState();
    }
    this.wantedLevel = 0;
    this.wantedHeat = 0;
    this.wantedDecayTimer = 0;
    this.policeSpawnTimer = 0;
    this.startGraceTimer = 0.65;
    for (const v of this.vehicles) {
      v.lastHitByPlayer = false;
      if (v.aiDriver === 'police') {
        v.aiDriver = 'traffic';
      }
    }
    this.clearAllInputs();
    this.isMouseDownLeft = false;
    this.activeLookTouchId = null;
    this.touchHoldActive = false;
    this.touchHoldFiredOnce = false;
    this.audio.updateSiren(0, this.elapsed);
    this.mapOpen = false;
    this.storeOpen = false;
    this.phase = 'playing';
    this.onPhaseChange('playing');
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.pushHudSnapshot();
  }

  public resumeGame(): void {
    this.audio.init();
    this.mapOpen = false;
    this.storeOpen = false;
    this.phase = 'playing';
    this.onPhaseChange('playing');
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.pushHudSnapshot();
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.activeShop = null;
    this.mapOpen = false;
    this.storeOpen = false;
    this.clearAllInputs();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.audio.stopSpeech();
    this.audio.updateEngine(false, 0);
    this.audio.updateSiren(0, this.elapsed);
    this.onPhaseChange('paused');
    this.pushHudSnapshot();
  }

  public goToMainMenu(): void {
    if (this.phase === 'title') return;
    this.storyMission = null;
    this.storyCutscene = null;
    this.storyResult = null;
    this.clearStoryEntities();
    if (this.phase === 'wasted') {
      this.resetPlayerState();
    }
    this.wantedLevel = 0;
    this.wantedHeat = 0;
    this.wantedDecayTimer = 0;
    this.isSprinting = false;
    this.phase = 'title';
    this.activeShop = null;
    this.mapOpen = false;
    this.storeOpen = false;
    this.clearAllInputs();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.audio.stopSpeech();
    this.audio.updateEngine(false, 0);
    this.audio.updateSiren(0, this.elapsed);
    this.onPhaseChange('title');
    this.pushHudSnapshot();
  }

  public toggleMapMenu(): void {
    if (this.phase !== 'playing' || this.activeShop || this.storeOpen) return;
    this.mapOpen = !this.mapOpen;
    this.clearAllInputs();
    if (this.mapOpen) {
      this.audio.stopSpeech();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    }
    this.audio.updateEngine(false, 0);
    this.pushHudSnapshot();
  }

  public closeMapMenu(): void {
    if (!this.mapOpen) return;
    this.mapOpen = false;
    this.clearAllInputs();
    this.pushHudSnapshot();
  }

  public openStore(): void {
    if (this.phase === 'wasted') return;
    this.audio.init();
    this.activeShop = null;
    this.mapOpen = false;
    this.storeOpen = true;
    this.storeNotice = null;
    this.clearAllInputs();
    this.audio.stopSpeech();
    this.audio.updateEngine(false, 0);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.pushHudSnapshot();
  }

  public closeStore(): void {
    if (!this.storeOpen) return;
    this.storeOpen = false;
    this.clearAllInputs();
    this.pushHudSnapshot();
  }

  private persistStore(): void {
    saveStoreState({
      bharatCoins: this.bharatCoins,
      vipUnlocked: this.vipUnlocked,
      ownedStorePacks: this.ownedStorePacks,
      storeReceipts: this.storeReceipts,
      redeemedSessionIds: this.redeemedSessionIds,
    });
  }

  private grantStorePackRewards(
    packId: StorePackId,
    method: StoreReceipt['method'],
    paidLabel: string,
    customOrderId?: string,
  ): StoreReceipt | null {
    const pack = STORE_PACKS.find((p) => p.id === packId);
    if (!pack) return null;

    this.audio.init();
    const grantedParts: string[] = [];

    if (pack.cashBonus && pack.cashBonus > 0) {
      this.money += pack.cashBonus;
      grantedParts.push(`+₹${pack.cashBonus.toLocaleString('en-IN')}`);
    }
    if (pack.coinsBonus && pack.coinsBonus > 0) {
      this.bharatCoins += pack.coinsBonus;
      grantedParts.push(`+${pack.coinsBonus} Coins`);
    }

    if (pack.id === 'vip_gold_pass') {
      this.vipUnlocked = true;
      this.armor = this.maxArmor;
      this.stamina = this.maxStamina;
      this.staminaExhausted = false;
      grantedParts.push('Gold VIP Active');
    } else if (pack.id === 'starter_mumbai') {
      this.armor = this.maxArmor;
      this.health = this.maxHealth;
      this.inventory.pistol.reserve += 60;
      this.inventory.ak47.reserve += 120;
      this.inventory.rpg.reserve += 4;
      grantedParts.push('Armor + Max Ammo');
    } else if (pack.id === 'drop_armory') {
      this.health = this.maxHealth;
      this.armor = this.maxArmor;
      this.stamina = this.maxStamina;
      this.staminaExhausted = false;
      this.inventory.pistol.reserve += 60;
      this.inventory.ak47.reserve += 120;
      this.inventory.rpg.reserve += 6;
      grantedParts.push('Full Armor & Ammo');
    } else if (pack.id === 'drop_bribe') {
      this.wantedLevel = 0;
      this.wantedHeat = 0;
      this.wantedDecayTimer = 0;
      this.policeSpawnTimer = 0;
      this.health = this.maxHealth;
      for (const n of this.npcs) {
        if (n.role === 'police' && n.alive) {
          n.alive = false;
          n.despawnTimer = 0.25;
        }
      }
      for (const v of this.vehicles) {
        if (v.aiDriver === 'police') {
          v.aiDriver = 'traffic';
        }
      }
      this.audio.updateSiren(0, this.elapsed);
      grantedParts.push('0★ Wanted Cleared');
    } else if (pack.vehicleDrop) {
      const baseX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
      const baseZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
      const sideYaw = this.playerYaw + Math.PI * 0.45;
      const tryX = baseX + Math.sin(sideYaw) * 5.2;
      const tryZ = Math.min(110, baseZ + Math.cos(sideYaw) * 5.2);
      const safe = this.resolveCircleWorldCollision(tryX, tryZ, 2.4, false, 0, false);
      const dropX = safe.z > 113 ? this.city.defaultSpawn.x : safe.x;
      const dropZ = safe.z > 113 ? this.city.defaultSpawn.z : safe.z;

      for (const v of this.vehicles) {
        if (v !== this.activeVehicle && Math.hypot(v.x - dropX, v.z - dropZ) < 3.4) {
          v.x += 4.2;
          v.z -= 2.4;
          v.vx = 0;
          v.vz = 0;
          v.visuals.root.position.set(v.x, v.y, v.z);
        }
      }

      const spawned = this.spawnVehicle(pack.vehicleDrop, dropX, dropZ, this.playerYaw, 'none');
      this.audio.playIndianHorn(spawned.kind);
      grantedParts.push(`${spawned.cfg.displayName} Delivered`);
    }

    if (pack.oneTime && !this.ownedStorePacks.includes(pack.id)) {
      this.ownedStorePacks = [...this.ownedStorePacks, pack.id];
    }

    const orderNum = Math.floor(100000 + Math.random() * 899999);
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const receipt: StoreReceipt = {
      orderId: customOrderId ?? `BH-${orderNum}`,
      packId: pack.id,
      title: pack.title,
      method,
      paidLabel,
      summary: grantedParts.join(' · '),
      timestamp,
    };

    this.lastStoreReceipt = receipt;
    this.storeReceipts = [receipt, ...this.storeReceipts].slice(0, 10);
    this.storeNotice = `Order #${receipt.orderId} Confirmed — ${receipt.summary}`;
    this.storeNoticeTimer = 6.0;
    this.persistStore();
    this.audio.playPickup();
    this.pushHudSnapshot();
    return receipt;
  }

  public purchaseStorePack(
    packId: StorePackId,
    method: 'sandbox_iap' | 'bharat_coins' = 'sandbox_iap',
  ): StoreReceipt | null {
    if (this.phase === 'wasted') return null;
    const pack = STORE_PACKS.find((p) => p.id === packId);
    if (!pack) return null;

    if (pack.oneTime && this.ownedStorePacks.includes(pack.id)) {
      this.storeNotice = `${pack.title} is already owned on this profile.`;
      this.storeNoticeTimer = 4.0;
      this.pushHudSnapshot();
      return null;
    }

    if (method === 'bharat_coins') {
      if (!pack.coinCost || this.bharatCoins < pack.coinCost) {
        this.storeNotice = `Need ${pack.coinCost ?? 0} Bharat Coins to redeem ${pack.title}.`;
        this.storeNoticeTimer = 4.0;
        this.pushHudSnapshot();
        return null;
      }
      this.bharatCoins -= pack.coinCost;
    }

    const paidLabel =
      method === 'bharat_coins'
        ? `${pack.coinCost ?? 0} Bharat Coins`
        : `₹${pack.priceInr} (${pack.priceUsdLabel}) · Sandbox`;
    return this.grantStorePackRewards(packId, method, paidLabel);
  }

  public creditVerifiedCardPurchase(
    packId: StorePackId,
    sessionId: string,
    amountPaidInr: number,
  ): StoreReceipt | null {
    if (!sessionId || this.redeemedSessionIds.includes(sessionId)) {
      this.storeNotice = 'This card checkout session has already been credited.';
      this.storeNoticeTimer = 4.5;
      this.pushHudSnapshot();
      return null;
    }
    const pack = STORE_PACKS.find((p) => p.id === packId);
    if (!pack) return null;

    if (pack.oneTime && this.ownedStorePacks.includes(pack.id)) {
      this.redeemedSessionIds = [...this.redeemedSessionIds, sessionId].slice(-32);
      this.persistStore();
      this.storeNotice = `${pack.title} is already active on this profile.`;
      this.storeNoticeTimer = 4.5;
      this.pushHudSnapshot();
      return null;
    }

    this.redeemedSessionIds = [...this.redeemedSessionIds, sessionId].slice(-32);
    const shortId = sessionId.slice(-8).toUpperCase();
    return this.grantStorePackRewards(
      packId,
      'stripe_card',
      `₹${amountPaidInr.toLocaleString('en-IN')} · Card (Stripe)`,
      `CARD-${shortId}`,
    );
  }

  public setWaypoint(x: number, z: number, label = 'GPS Waypoint'): void {
    this.waypoint = { x, z, label };
    this.audio.playPickup();
    this.pushHudSnapshot();
  }

  public clearWaypoint(): void {
    this.waypoint = null;
    this.pushHudSnapshot();
  }

  public fastTravelTo(x: number, z: number): boolean {
    if (this.phase !== 'playing' || this.wantedLevel > 0) return false;
    if (this.activeVehicle) {
      this.activeVehicle = null;
      this.resetPlayerRiderPose();
    }
    const safe = this.resolveCircleWorldCollision(x, z, 0.55, true, 0, true);
    this.playerX = safe.x;
    this.playerZ = safe.z;
    this.playerY = this.getDockFloorY(safe.x, safe.z) ?? this.getBeachFloorY(safe.x, safe.z) ?? 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.camPos.set(
      this.playerX - Math.sin(this.camYaw) * 5,
      3.5,
      this.playerZ - Math.cos(this.camYaw) * 5,
    );
    this.camLook.set(this.playerX, 1.5, this.playerZ);
    this.mapOpen = false;
    this.clearAllInputs();
    this.audio.playPickup();
    this.pushHudSnapshot();
    return true;
  }

  public togglePointerLock(): void {
    if (this.phase !== 'playing' || this.activeShop || this.mapOpen || this.storeOpen) return;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.freeCursorMode = true;
      document.exitPointerLock();
    } else {
      this.freeCursorMode = false;
      this.requestPointerLockSafe();
    }
    this.pushHudSnapshot();
  }

  private clearAllInputs(): void {
    this.heldKeys.clear();
    this.isMouseDownLeft = false;
    this.isMouseDownRight = false;
    this.aimToggle = false;
    this.virtualAim = false;
    this.virtualFire = false;
    this.virtualSprint = false;
    this.gamepadSprint = false;
    this.isSprinting = false;
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualDriveThrottle = 0;
    this.virtualDriveSteer = 0;
    this.virtualHandbrake = false;
    this.virtualClimb = 0;
    this.activeLookTouchId = null;
    this.touchMovedDist = 0;
    this.touchHoldActive = false;
    this.touchHoldFiredOnce = false;
    this.isAiming = false;
    this.prevGamepadButtons = [];
  }

  // Mobile Touch & Cross-Platform Input API
  public setVirtualMove(x: number, y: number): void {
    this.virtualMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setVirtualSprint(sprinting: boolean): void {
    this.virtualSprint = sprinting;
  }

  public setVirtualDrive(throttle: number, steerLeftPlus: number, handbrake: boolean): void {
    this.virtualDriveThrottle = THREE.MathUtils.clamp(throttle, -1, 1);
    this.virtualDriveSteer = THREE.MathUtils.clamp(steerLeftPlus, -1, 1);
    this.virtualHandbrake = handbrake;
  }

  public setVirtualClimb(climb: number): void {
    this.virtualClimb = THREE.MathUtils.clamp(climb, -1, 1);
  }

  public setVirtualFire(firing: boolean): void {
    if (this.phase !== 'playing' || this.activeShop || this.mapOpen || this.storeOpen || this.activeVehicle) {
      this.virtualFire = false;
      return;
    }
    this.audio.init();
    this.hasCursorPos = false;
    this.virtualFire = firing;
    if (firing) {
      this.tryFireWeapon();
    }
  }

  public addLookDelta(dx: number, dy: number, isTouch = true): void {
    if (this.phase !== 'playing' || this.activeShop || this.storeOpen) return;
    const sens = isTouch ? (this.isAiming ? 0.0032 : 0.0052) : this.isAiming ? 0.0018 : 0.0028;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, -0.35, 0.72);
  }

  public toggleAimZoom(): void {
    if (this.phase !== 'playing' || this.activeShop || this.storeOpen || this.activeVehicle) return;
    this.aimToggle = !this.aimToggle;
    this.isAiming = this.isMouseDownRight || this.virtualAim || this.aimToggle;
    this.pushHudSnapshot();
  }

  public triggerJump(): void {
    if (this.phase !== 'playing' || this.activeShop || this.storeOpen || this.activeVehicle) return;
    this.jumpBufferTimer = 0.16;
  }

  public triggerReload(): void {
    if (this.phase !== 'playing' || this.activeShop || this.storeOpen || this.activeVehicle) return;
    this.startReload();
  }

  public triggerHorn(): void {
    if (this.phase !== 'playing' || this.storeOpen || !this.activeVehicle) return;
    this.audio.init();
    this.audio.playIndianHorn(this.activeVehicle.kind);
    this.reactNpcsToHorn(this.activeVehicle.x, this.activeVehicle.z);
  }

  public triggerInteract(): void {
    if (this.phase !== 'playing' || this.storeOpen) return;
    this.audio.init();
    if (this.activeShop) {
      this.closeShop();
      return;
    }
    if (this.activeVehicle) {
      this.handleVehicleEnterExit();
      return;
    }
    if (this.nearbyShop && this.health > 0) {
      this.activeShop = this.nearbyShop;
      this.audio.stopSpeech();
      this.clearAllInputs();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.pushHudSnapshot();
      return;
    }
    const nearVeh = this.findNearestEnterableVehicle();
    const nearNpc = this.findNearbyTalkNpc(4.2);
    if (nearNpc && !nearVeh) {
      this.talkToNearestNpc(4.2);
      return;
    }
    this.handleVehicleEnterExit();
  }

  public cycleWeapon(): void {
    if (this.phase !== 'playing' || this.activeVehicle || this.activeShop || this.storeOpen) return;
    const order: WeaponId[] = ['lathi', 'pistol', 'ak47', 'rpg'];
    const idx = order.indexOf(this.activeWeapon);
    this.selectWeapon(order[(idx + 1) % order.length]);
  }

  public closeShop(): void {
    if (!this.activeShop) return;
    this.activeShop = null;
    this.heldKeys.clear();
    this.pushHudSnapshot();
  }

  public buyGunShopItem(
    itemId: 'ammo_pistol' | 'ammo_ak47' | 'ammo_rpg' | 'armor' | 'full_pack',
  ): void {
    if (this.phase !== 'playing' || this.health <= 0 || this.activeShop !== 'gun') return;
    if (itemId === 'ammo_pistol') {
      if (this.money < 250) return;
      this.money -= 250;
      this.inventory.pistol.reserve += 36;
    } else if (itemId === 'ammo_ak47') {
      if (this.money < 500) return;
      this.money -= 500;
      this.inventory.ak47.reserve += 60;
    } else if (itemId === 'ammo_rpg') {
      if (this.money < 900) return;
      this.money -= 900;
      this.inventory.rpg.reserve += 3;
    } else if (itemId === 'armor') {
      if (this.money < 650 || this.armor >= this.maxArmor) return;
      this.money -= 650;
      this.armor = this.maxArmor;
    } else if (itemId === 'full_pack') {
      if (this.money < 1400) return;
      this.money -= 1400;
      this.armor = this.maxArmor;
      this.inventory.pistol.reserve += 36;
      this.inventory.ak47.reserve += 90;
      this.inventory.rpg.reserve += 4;
    }
    this.audio.playPickup();
    this.pushHudSnapshot();
  }

  public buyCarShopItem(itemId: 'auto' | 'bullet' | 'taxi' | 'suv' | 'repair'): void {
    if (this.phase !== 'playing' || this.health <= 0 || this.activeShop !== 'car') return;
    if (itemId === 'repair') {
      const target = this.findNearestRepairableVehicle(25);
      if (!target || target.hp >= target.cfg.maxHp || this.money < 400) return;
      this.money -= 400;
      target.hp = target.cfg.maxHp;
      target.destroyed = false;
      this.audio.playPickup();
      this.audio.playIndianHorn(target.kind);
      this.pushHudSnapshot();
      return;
    }

    const prices: Record<'auto' | 'bullet' | 'taxi' | 'suv', number> = {
      auto: 1200,
      bullet: 1800,
      taxi: 2200,
      suv: 3500,
    };
    const cost = prices[itemId];
    if (this.money < cost) return;

    const carShop = this.city.shops.find((s) => s.kind === 'car');
    const spawnX = carShop?.spawnX ?? -2.0;
    const spawnZ = carShop?.spawnZ ?? 2.2;
    const spawnYaw = carShop?.spawnYaw ?? Math.PI;

    // Clear space on the showroom delivery pad if an older vehicle is parked there
    for (const v of this.vehicles) {
      const dist = Math.hypot(v.x - spawnX, v.z - spawnZ);
      if (dist < 3.6) {
        v.x -= 4.2;
        v.z -= 2.5;
        v.vx = 0;
        v.vz = 0;
        v.visuals.root.position.set(v.x, v.y, v.z);
      }
    }

    this.money -= cost;
    const bought = this.spawnVehicle(itemId, spawnX, spawnZ, spawnYaw, 'none');
    this.activeVehicle = bought;
    if (bought.kind === 'bullet') {
      this.syncMotorcycleRider(1, true);
    } else {
      this.playerVisuals.root.visible = false;
    }
    this.isReloading = false;
    this.activeShop = null;
    this.heldKeys.clear();
    this.audio.playPickup();
    this.audio.playIndianHorn(bought.kind);
    this.pushHudSnapshot();
  }

  public buyPaanHealItem(itemId: 'meetha' | 'banarasi' | 'combo'): void {
    // Paan Shop is strictly for HEALING while alive (health > 0), NEVER for reviving!
    if (this.phase !== 'playing' || this.health <= 0 || this.activeShop !== 'paan') return;
    if (this.health >= this.maxHealth) return;

    const menu: Record<'meetha' | 'banarasi' | 'combo', { cost: number; heal: number }> = {
      meetha: { cost: 150, heal: 35 },
      banarasi: { cost: 300, heal: 70 },
      combo: { cost: 450, heal: 100 },
    };
    const entry = menu[itemId];
    if (this.money < entry.cost) return;

    this.money -= entry.cost;
    this.health = Math.min(this.maxHealth, this.health + entry.heal);
    this.audio.playPickup();
    this.pushHudSnapshot();
  }

  private setBankToast(msg: string, duration = 4.5): void {
    this.bankNotice = msg;
    this.bankNoticeTimer = duration;
  }

  public performBankAction(
    action:
      | 'deposit_1k'
      | 'deposit_5k'
      | 'deposit_all'
      | 'withdraw_1k'
      | 'withdraw_5k'
      | 'withdraw_all'
      | 'loan_5k'
      | 'repay_loan'
      | 'rob_vault',
  ): void {
    if (this.phase !== 'playing' || this.health <= 0 || this.activeShop !== 'bank') return;

    if (action === 'deposit_1k' || action === 'deposit_5k' || action === 'deposit_all') {
      const req = action === 'deposit_1k' ? 1000 : action === 'deposit_5k' ? 5000 : this.money;
      if (req <= 0 || this.money < req) return;
      this.money -= req;
      this.bankBalance += req;
      this.audio.playPickup();
      this.setBankToast(`Deposited ₹${req.toLocaleString('en-IN')} into Vault Account.`);
      this.pushHudSnapshot();
      return;
    }

    if (action === 'withdraw_1k' || action === 'withdraw_5k' || action === 'withdraw_all') {
      const req = action === 'withdraw_1k' ? 1000 : action === 'withdraw_5k' ? 5000 : this.bankBalance;
      if (req <= 0 || this.bankBalance < req) return;
      this.bankBalance -= req;
      this.money += req;
      this.audio.playPickup();
      this.setBankToast(`Withdrew ₹${req.toLocaleString('en-IN')} cash to pocket.`);
      this.pushHudSnapshot();
      return;
    }

    if (action === 'loan_5k') {
      if (this.bankLoan > 0) return;
      this.bankLoan = 5000;
      this.money += 5000;
      this.audio.playPickup();
      this.setBankToast('Emergency ₹5,000 street loan credited to pocket.');
      this.pushHudSnapshot();
      return;
    }

    if (action === 'repay_loan') {
      if (this.bankLoan <= 0 || this.money + this.bankBalance < this.bankLoan) return;
      const fromPocket = Math.min(this.money, this.bankLoan);
      const fromBank = this.bankLoan - fromPocket;
      this.money -= fromPocket;
      this.bankBalance -= fromBank;
      const paid = this.bankLoan;
      this.bankLoan = 0;
      this.audio.playPickup();
      this.setBankToast(`Loan repaid in full (₹${paid.toLocaleString('en-IN')}).`);
      this.pushHudSnapshot();
      return;
    }

    if (action === 'rob_vault') {
      if (this.bankHeistCooldown > 0) return;
      const loot = 12000 + Math.floor(Math.random() * 10001);
      this.money += loot;
      this.bankHeistCooldown = 60;
      this.addWantedHeat(400);
      this.wantedLevel = Math.max(4, this.wantedLevel);

      let nearestBank = this.city.shops.find((s) => s.kind === 'bank') ?? null;
      let nearestDist = Infinity;
      for (const s of this.city.shops) {
        if (s.kind !== 'bank') continue;
        const d = Math.hypot(s.interactX - this.playerX, s.interactZ - this.playerZ);
        if (d < nearestDist) {
          nearestDist = d;
          nearestBank = s;
        }
      }
      const bx = nearestBank?.x ?? this.playerX;
      const bz = nearestBank?.z ?? this.playerZ;
      this.audio.playExplosion();
      this.camShake = Math.min(0.95, this.camShake + 0.55);
      this.spawnParticles(bx - 7.0, 2.6, bz, 22, 'fire');
      this.spawnParticles(bx - 7.0, 3.0, bz, 16, 'smoke');

      // Immediate police lockdown outside bank branch
      const roadZ = this.findNearestRoadCoord((nearestBank?.interactZ ?? this.playerZ) + 8, 'z');
      const blocked = this.vehicles.some((ov) => Math.hypot(ov.x - bx, ov.z - roadZ) < 6);
      if (!blocked) {
        const cruiser = this.spawnVehicle('police', bx, roadZ, Math.PI, 'police');
        cruiser.aiTargetX = this.playerX;
        cruiser.aiTargetZ = this.playerZ;
      }
      this.spawnNpc('police', bx - 8.5, roadZ - 3.5);
      this.spawnNpc('police', bx + 8.5, roadZ - 3.5);

      this.activeShop = null;
      this.heldKeys.clear();
      this.setBankToast(`VAULT BREACHED! +₹${loot.toLocaleString('en-IN')} looted — Evade 4-Star Police!`, 6.5);
      this.pushHudSnapshot();
    }
  }

  public restartGame(): void {
    if (this.storyMission) {
      this.retryStoryMission();
      return;
    }
    this.audio.init();
    this.resetPlayerState();
    this.storeOpen = false;
    this.startGraceTimer = 0.65;
    this.phase = 'playing';
    this.onPhaseChange('playing');
    this.pushHudSnapshot();
  }

  public selectWeapon(id: WeaponId): void {
    this.activeWeapon = id;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.syncPlayerWeaponVisual();
    this.pushHudSnapshot();
  }

  public toggleMute(): boolean {
    this.audio.init();
    this.audio.setMuted(!this.audio.muted);
    this.pushHudSnapshot();
    return this.audio.muted;
  }

  public toggleRadio(): boolean {
    const on = this.audio.toggleRadio();
    this.pushHudSnapshot();
    return on;
  }

  public getEffectiveGraphicsTier(): 'eco' | 'balanced' | 'high' {
    if (this.isSoftwareGl) return 'eco';
    if (this.graphicsQuality === 'eco') return 'eco';
    if (this.graphicsQuality === 'high') return 'high';
    if (this.isBudgetGpu) return 'eco';
    if (this.isMobileTier) return 'balanced';
    return 'high';
  }

  private ensureComposer(width: number, height: number): void {
    if (this.composer || this.isSoftwareGl) return;
    const pr = this.renderer.getPixelRatio();
    const composerTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(width * pr)),
      Math.max(1, Math.floor(height * pr)),
      { type: THREE.HalfFloatType, samples: this.isMobileTier ? 0 : 4 },
    );
    this.composer = new EffectComposer(this.renderer, composerTarget);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    const bloomW = this.isMobileTier ? Math.max(1, Math.floor(width * 0.5)) : width;
    const bloomH = this.isMobileTier ? Math.max(1, Math.floor(height * 0.5)) : height;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(bloomW, bloomH),
      this.isMobileTier ? 0.46 : 0.56,
      0.72,
      0.66,
    );
    this.composer.addPass(this.bloomPass);
    this.gradePass = new ShaderPass(GTAIVGradeShader);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(new OutputPass());
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    if (this.graphicsQuality === quality || this.disposed) return;
    this.graphicsQuality = quality;
    try {
      localStorage.setItem('bharat_gfx_quality', quality);
    } catch {
      // ignore storage errors
    }

    const tier = this.getEffectiveGraphicsTier();
    const isEco = tier === 'eco';
    const rawDpr = window.devicePixelRatio || 1;
    this.baseDpr = this.isSoftwareGl
      ? 1
      : isEco
        ? Math.min(rawDpr, 1.05)
        : tier === 'balanced'
          ? Math.min(rawDpr, 1.35)
          : Math.min(rawDpr, 2);
    this.minDpr = isEco ? 0.72 : this.isMobileTier ? 0.82 : 1.0;
    this.currentDpr = this.baseDpr;
    this.renderer.setPixelRatio(this.currentDpr);

    this.useComposer = !this.isSoftwareGl && !isEco;
    if (this.useComposer && !this.composer) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.ensureComposer(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = this.useComposer;
    }

    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !isEco;
    this.sunLight.castShadow = !this.isSoftwareGl && !isEco;
    this.throttledShadows = tier === 'balanced';
    this.renderer.shadowMap.autoUpdate = tier === 'high';
    if (this.renderer.shadowMap.enabled) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    this.perfSumMs = 0;
    this.perfFrames = 0;
    this.lowFpsStrikes = 0;
    this.highFpsStrikes = 0;

    this.applyLightingPreset(this.lightingPreset);
    this.onResize();
    this.pushHudSnapshot();
  }

  public cycleLightingPreset(): LightingPreset {
    const order: LightingPreset[] = ['dusk', 'noon', 'night'];
    const next = order[(order.indexOf(this.lightingPreset) + 1) % order.length];
    this.applyLightingPreset(next);
    this.pushHudSnapshot();
    return next;
  }

  public switchCity(nextCityId: CityId): void {
    // Support all 6 cities in Free Play & Cross-City Story; switching mid-mission clears active story state cleanly
    if (this.cityId === nextCityId || this.disposed) return;
    this.cityId = nextCityId;

    if (this.storyMission || this.storyCutscene || this.storyResult) {
      this.clearStoryEntities();
      this.storyMission = null;
      this.storyCutscene = null;
      this.storyResult = null;
    }

    // Reset transient entities & active vehicle before disposing old city assets
    this.activeVehicle = null;
    this.activeShop = null;
    this.nearbyShop = null;
    this.mapOpen = false;
    this.storeOpen = false;
    this.waypoint = null;
    this.wantedLevel = 0;
    this.wantedHeat = 0;
    this.wantedDecayTimer = 0;
    this.policeSpawnTimer = 0;
    this.startGraceTimer = 0.65;
    this.audio.stopSpeech();
    this.audio.updateEngine(false, 0);
    this.audio.updateSiren(0, this.elapsed);

    const disposeObjectTree = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else {
            mat?.dispose();
          }
        }
      });
    };

    for (const v of this.vehicles) {
      this.scene.remove(v.visuals.root);
      disposeObjectTree(v.visuals.root);
    }
    this.vehicles = [];

    for (const n of this.npcs) {
      this.scene.remove(n.visuals.root);
      n.visuals.disposeMaterials();
      disposeObjectTree(n.visuals.root);
    }
    this.npcs = [];

    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      disposeObjectTree(p.mesh);
    }
    this.projectiles = [];

    for (const pt of this.particles) {
      this.scene.remove(pt.mesh);
    }
    this.particles = [];

    for (const tr of this.tracers) {
      this.scene.remove(tr.line);
      tr.line.geometry.dispose();
      (tr.line.material as THREE.Material).dispose();
    }
    this.tracers = [];

    for (const pk of this.pickups) {
      this.scene.remove(pk.mesh);
      disposeObjectTree(pk.mesh);
    }
    this.pickups = [];

    this.scene.remove(this.playerVisuals.root);
    this.playerVisuals.disposeMaterials();
    disposeObjectTree(this.playerVisuals.root);

    this.scene.remove(this.city.group);
    this.city.dispose();
    disposeModelPool(this.textures);
    this.textures.dispose();

    // Rebuild textures, landmarks, roads, shops, player, and world spawns for the new city
    const isEco = this.getEffectiveGraphicsTier() === 'eco';
    this.textures = createProceduralTextures(
      this.renderer,
      isEco ? 2 : this.isMobileTier ? 4 : 8,
      this.cityId,
      isEco || this.isMobileTier,
    );
    if (this.dustMat) {
      this.dustMat.map = this.textures.dustCloudMap;
      this.dustMat.needsUpdate = true;
    }
    this.city = buildIndianCity(this.textures, this.cityId, this.isSoftwareGl, isEco);
    this.scene.add(this.city.group);
    this.applyLightingPreset(this.lightingPreset);

    this.playerX = this.city.defaultSpawn.x;
    this.playerY = 0;
    this.playerZ = this.city.defaultSpawn.z;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.playerYaw = this.city.defaultSpawn.yaw;
    this.camYaw = this.city.defaultSpawn.yaw;
    this.camPitch = 0.24;
    this.camShake = 0;
    this.camPos.set(this.playerX, 4, this.playerZ + 8);
    this.camLook.set(this.playerX, 1.5, this.playerZ);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.hitstopTimer = 0;
    this.damageFlashAlpha = 0;
    this.hitMarkerAlpha = 0;
    this.recoilKick = 0;
    this.fireCooldown = 0;
    this.meleeSwingTimer = 0;
    this.policeSpawnTimer = 0;
    this.muzzleLight.intensity = 0;
    this.muzzleLightLife = 0;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.clearAllInputs();
    this.playerVisuals = buildCharacterModel('player', this.textures, undefined, this.isSoftwareGl);
    this.playerVisuals.root.position.set(this.playerX, 0, this.playerZ);
    this.playerVisuals.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerVisuals.root);
    this.resetPlayerRiderPose();
    this.syncPlayerWeaponVisual();

    this.rebuildBuildingSpatialGrid();
    this.populateWorld();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.pushHudSnapshot();
  }

  public activateCheat(rawCodeOrId: string): {
    ok: boolean;
    title: string;
    active: boolean;
    message: string;
  } {
    const clean = rawCodeOrId.trim().toUpperCase();
    const spec = CHEAT_SPECS.find(
      (c) => c.code === clean || c.id.toUpperCase() === clean,
    );
    if (!spec) {
      return {
        ok: false,
        title: 'Invalid Code',
        active: false,
        message: 'Unknown code. Try KAVACH, PAISA50, CHETAK, CLEANUP, or GARUDA.',
      };
    }

    this.audio.init();
    this.audio.playPickup();

    if (spec.id === 'kavach') {
      const next = !this.activeCheats.has('kavach');
      if (next) {
        this.activeCheats.add('kavach');
        this.health = this.maxHealth;
        this.armor = this.maxArmor;
        this.stamina = this.maxStamina;
        this.staminaExhausted = false;
        if (this.activeVehicle) {
          this.activeVehicle.hp = this.activeVehicle.cfg.maxHp;
        }
        this.cheatNotice = 'CHEAT KAVACH: Invincibility & Full Armor ON';
      } else {
        this.activeCheats.delete('kavach');
        this.cheatNotice = 'CHEAT KAVACH: Invincibility OFF';
      }
      this.cheatNoticeTimer = 4.5;
      this.pushHudSnapshot();
      return { ok: true, title: spec.title, active: next, message: this.cheatNotice };
    }

    if (spec.id === 'paisa50') {
      this.money += 50000;
      this.bharatCoins += 250;
      this.inventory.pistol.mag = 12;
      this.inventory.pistol.reserve = 120;
      this.inventory.ak47.mag = 30;
      this.inventory.ak47.reserve = 240;
      this.inventory.rpg.mag = 1;
      this.inventory.rpg.reserve = 12;
      this.cheatNotice = 'CHEAT PAISA50: +₹50,000, +250 BC & Full Ammo!';
      this.cheatNoticeTimer = 4.5;
      this.pushHudSnapshot();
      return { ok: true, title: spec.title, active: true, message: this.cheatNotice };
    }

    if (spec.id === 'chetak') {
      const next = !this.activeCheats.has('chetak');
      if (next) {
        this.activeCheats.add('chetak');
        this.stamina = this.maxStamina;
        this.staminaExhausted = false;
        this.cheatNotice = 'CHEAT CHETAK: Turbo Speed & Unlimited Stamina ON';
      } else {
        this.activeCheats.delete('chetak');
        this.cheatNotice = 'CHEAT CHETAK: Turbo Speed OFF';
      }
      this.cheatNoticeTimer = 4.5;
      this.pushHudSnapshot();
      return { ok: true, title: spec.title, active: next, message: this.cheatNotice };
    }

    if (spec.id === 'cleanup') {
      const next = !this.activeCheats.has('cleanup');
      if (next) {
        this.activeCheats.add('cleanup');
        this.wantedLevel = 0;
        this.wantedHeat = 0;
        this.wantedDecayTimer = 0;
        this.policeSpawnTimer = 0;
        for (const v of this.vehicles) {
          if (v.aiDriver === 'police') v.aiDriver = 'traffic';
        }
        this.audio.updateSiren(0, this.elapsed);
        this.cheatNotice = 'CHEAT CLEANUP: Zero Wanted Heat ON';
      } else {
        this.activeCheats.delete('cleanup');
        this.cheatNotice = 'CHEAT CLEANUP: Standard Police Heat Restored';
      }
      this.cheatNoticeTimer = 4.5;
      this.pushHudSnapshot();
      return { ok: true, title: spec.title, active: next, message: this.cheatNotice };
    }

    // spec.id === 'garuda' — Instant Garuda Helicopter drop + vehicle repair
    const baseX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const baseZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    const spawnDist = 8.5;
    let hx = baseX + Math.sin(this.playerYaw) * spawnDist;
    let hz = baseZ + Math.cos(this.playerYaw) * spawnDist;
    const safe = this.resolveCircleWorldCollision(hx, hz, 3.2, true, 0.8, true);
    hx = safe.x;
    hz = safe.z;
    this.spawnVehicle('helicopter', hx, hz, this.playerYaw + Math.PI * 0.5, 'none');
    if (this.activeVehicle && !this.activeVehicle.destroyed) {
      this.activeVehicle.hp = this.activeVehicle.cfg.maxHp;
    }
    this.cheatNotice = 'CHEAT GARUDA: Garuda Chopper Deployed Ahead!';
    this.cheatNoticeTimer = 4.5;
    this.pushHudSnapshot();
    return { ok: true, title: spec.title, active: true, message: this.cheatNotice };
  }

  private rebuildEnvironmentMap(preset: LightingPreset): void {
    const atmo = getCityAtmosphere(this.cityId, preset);
    const envScene = new THREE.Scene();
    const zenith = new THREE.Color(atmo.zenithHex);
    const horizon = new THREE.Color(atmo.horizonHex);
    const ground = new THREE.Color(atmo.groundHex);
    const sunColor = new THREE.Color(atmo.sunHex);
    const sunDir =
      preset === 'dusk'
        ? new THREE.Vector3(0.65, 0.34, 0.52).normalize()
        : preset === 'noon'
          ? new THREE.Vector3(0.35, 0.84, 0.42).normalize()
          : new THREE.Vector3(-0.4, 0.62, 0.65).normalize();

    const envGeo = new THREE.SphereGeometry(20, 24, 16);
    const envMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uZenith: { value: zenith },
        uHorizon: { value: horizon },
        uGround: { value: ground },
        uSunColor: { value: sunColor },
        uSunDir: { value: sunDir },
        uSunPower: { value: preset === 'night' ? 0.65 : 1.25 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uSunPower;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 col = d.y >= 0.0
            ? mix(uHorizon, uZenith, pow(d.y, 0.48))
            : mix(uHorizon, uGround, pow(-d.y, 0.5));
          float sd = max(dot(d, normalize(uSunDir)), 0.0);
          col += uSunColor * (pow(sd, 10.0) * 0.58 + smoothstep(0.99, 0.998, sd) * 1.9) * uSunPower;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(envGeo, envMat));

    const tempGeos: THREE.BufferGeometry[] = [envGeo];
    const tempMats: THREE.Material[] = [envMat];

    // Street sodium, oncoming headlight & taillight horizontal specular streaks for wet monsoon puddles
    if (preset !== 'noon') {
      const stripGeo = new THREE.PlaneGeometry(4.4, 0.85);
      tempGeos.push(stripGeo);
      const neonSpecs: [number, number, number, number, number][] = [
        [0xffe8b3, 14, 1.4, 2, 0],
        [0xff9e38, -14, 2.0, 0, Math.PI],
        [0xff3636, 4, 1.1, 14, Math.PI / 2],
        [0xffc64b, -4, 1.8, -14, -Math.PI / 2],
        [0xffe8b3, 11, 1.3, -10, 0.6],
        [0x38bdf8, -11, 2.4, 10, -2.4],
      ];
      const mult = preset === 'night' ? 2.6 : 1.75;
      for (const [hex, sx, sy, sz, rotY] of neonSpecs) {
        const sMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(hex).multiplyScalar(mult),
          side: THREE.DoubleSide,
        });
        tempMats.push(sMat);
        const strip = new THREE.Mesh(stripGeo, sMat);
        strip.position.set(sx, sy, sz);
        strip.rotation.y = rotY;
        strip.lookAt(0, sy, 0);
        envScene.add(strip);
      }
    }

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const nextEnv = pmrem.fromScene(envScene, 0.03);
    pmrem.dispose();
    tempGeos.forEach((g) => g.dispose());
    tempMats.forEach((m) => m.dispose());

    this.envRenderTarget?.dispose();
    this.envRenderTarget = nextEnv;
    this.scene.environment = nextEnv.texture;
  }

  private applyLightingPreset(preset: LightingPreset): void {
    this.lightingPreset = preset;
    this.rebuildEnvironmentMap(preset);
    if (this.throttledShadows) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    const atmo = getCityAtmosphere(this.cityId, preset);
    const isEco = this.getEffectiveGraphicsTier() === 'eco';
    const hemiBoost = isEco ? 0.24 : 0;

    const fogCol = new THREE.Color(atmo.fogHex);
    this.scene.background = fogCol;
    (this.scene.fog as THREE.FogExp2).color.copy(fogCol);
    (this.scene.fog as THREE.FogExp2).density = atmo.fogDensity;
    this.skyMat.uniforms.uZenithColor.value.setHex(atmo.zenithHex);
    this.skyMat.uniforms.uHorizonColor.value.setHex(atmo.horizonHex);
    this.skyMat.uniforms.uSunColor.value.setHex(atmo.sunHex);
    this.hemiLight.color.setHex(atmo.hemiSkyHex);
    this.hemiLight.groundColor.setHex(atmo.hemiGroundHex);
    this.sunLight.color.setHex(atmo.sunLightHex);
    this.renderer.toneMappingExposure = atmo.exposure;
    this.city.waterUniforms.uRainIntensity.value = atmo.rainIntensity;

    if (preset === 'dusk') {
      this.skyMat.uniforms.uSunDir.value.set(0.65, 0.34, 0.52).normalize();
      this.skyMat.uniforms.uSunIntensity.value = 1.2;
      this.skyMat.uniforms.uNightFactor.value = 0.0;
      this.hemiLight.intensity = 0.92 + hemiBoost;
      this.sunLight.intensity = 2.55;
      this.fillLight.intensity = isEco ? 0 : 0.54;
      this.rimLight.intensity = isEco ? 0 : 0.78;
      this.city.bulbMat.emissiveIntensity = 2.8;
      this.city.lampHaloMat.opacity = 0.56;
      this.city.signMaterials.forEach((m) => (m.emissiveIntensity = 0.75));
      this.city.facadeMaterials.forEach((m) => (m.emissiveIntensity = 1.15));
      this.streetLampLights.forEach((l, idx) => (l.intensity = isEco && idx >= 2 ? 0 : 18));
      if (this.rainMat && this.rainLines) {
        this.rainLines.visible = !isEco && atmo.rainOpacity > 0.01;
        this.rainMat.opacity = atmo.rainOpacity;
      }
      if (this.dustInstMesh && this.dustMat) {
        this.dustInstMesh.visible = !isEco;
        this.dustMat.color.setHex(atmo.dustHex);
        this.dustMat.opacity = 0.16;
      }
      if (this.bloomPass) {
        this.bloomPass.strength = this.isMobileTier ? 0.46 : 0.56;
        this.bloomPass.radius = 0.72;
        this.bloomPass.threshold = 0.66;
      }
      if (this.gradePass) {
        this.gradePass.uniforms.amberTint.value.setRGB(1.06, 0.99, 0.86);
        this.gradePass.uniforms.uHazeColor.value.setHex(atmo.hazeHex);
        this.gradePass.uniforms.uHazeStrength.value = 0.24;
        this.gradePass.uniforms.desaturate.value = 0.14;
      }
    } else if (preset === 'noon') {
      this.skyMat.uniforms.uSunDir.value.set(0.35, 0.84, 0.42).normalize();
      this.skyMat.uniforms.uSunIntensity.value = 1.12;
      this.skyMat.uniforms.uNightFactor.value = 0.0;
      this.hemiLight.intensity = 0.95 + hemiBoost;
      this.sunLight.intensity = 2.7;
      this.fillLight.intensity = isEco ? 0 : 0.35;
      this.rimLight.intensity = isEco ? 0 : 0.55;
      this.city.bulbMat.emissiveIntensity = 0.35;
      this.city.lampHaloMat.opacity = 0.0;
      this.city.signMaterials.forEach((m) => (m.emissiveIntensity = 0.2));
      this.city.facadeMaterials.forEach((m) => (m.emissiveIntensity = 0.06));
      this.streetLampLights.forEach((l) => (l.intensity = 0));
      if (this.rainMat && this.rainLines) {
        this.rainLines.visible = false;
      }
      if (this.dustInstMesh) {
        this.dustInstMesh.visible = false;
      }
      if (this.bloomPass) {
        this.bloomPass.strength = 0.26;
        this.bloomPass.radius = 0.45;
        this.bloomPass.threshold = 0.85;
      }
      if (this.gradePass) {
        this.gradePass.uniforms.amberTint.value.setRGB(1.02, 1.01, 0.97);
        this.gradePass.uniforms.uHazeColor.value.setHex(atmo.hazeHex);
        this.gradePass.uniforms.uHazeStrength.value = 0.06;
        this.gradePass.uniforms.desaturate.value = 0.12;
      }
    } else {
      // City-tinted Night Atmosphere
      this.skyMat.uniforms.uSunDir.value.set(-0.4, 0.62, 0.65).normalize();
      this.skyMat.uniforms.uSunIntensity.value = 0.58;
      this.skyMat.uniforms.uNightFactor.value = 1.0;
      this.hemiLight.intensity = 0.6 + hemiBoost;
      this.sunLight.intensity = 0.78;
      this.fillLight.intensity = isEco ? 0 : 0.2;
      this.rimLight.intensity = isEco ? 0 : 0.5;
      this.city.bulbMat.emissiveIntensity = 3.5;
      this.city.lampHaloMat.opacity = 0.78;
      this.city.signMaterials.forEach((m) => (m.emissiveIntensity = 1.25));
      this.city.facadeMaterials.forEach((m) => (m.emissiveIntensity = 2.05));
      this.streetLampLights.forEach((l, idx) => (l.intensity = isEco && idx >= 2 ? 0 : 28));
      if (this.rainMat && this.rainLines) {
        this.rainLines.visible = atmo.rainOpacity > 0.01;
        this.rainMat.opacity = isEco ? atmo.rainOpacity * 0.7 : atmo.rainOpacity;
      }
      if (this.dustInstMesh && this.dustMat) {
        this.dustInstMesh.visible = !isEco;
        this.dustMat.color.setHex(atmo.dustHex);
        this.dustMat.opacity = 0.08;
      }
      if (this.bloomPass) {
        this.bloomPass.strength = this.isMobileTier ? 0.52 : 0.62;
        this.bloomPass.radius = 0.68;
        this.bloomPass.threshold = 0.64;
      }
      if (this.gradePass) {
        this.gradePass.uniforms.amberTint.value.setRGB(0.95, 0.99, 1.08);
        this.gradePass.uniforms.uHazeColor.value.setHex(atmo.hazeHex);
        this.gradePass.uniforms.uHazeStrength.value = 0.14;
        this.gradePass.uniforms.desaturate.value = 0.15;
      }
    }
  }

  private resetPlayerState(): void {
    this.health = 100;
    this.armor = this.vipUnlocked ? this.maxArmor : 50;
    this.stamina = 100;
    this.isSprinting = false;
    this.staminaExhausted = false;
    this.wantedLevel = 0;
    this.wantedHeat = 0;
    this.wantedDecayTimer = 0;
    this.policeSpawnTimer = 0;
    this.activeVehicle = null;
    this.playerX = this.city.defaultSpawn.x;
    this.playerY = 0;
    this.playerZ = this.city.defaultSpawn.z;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.playerYaw = this.city.defaultSpawn.yaw;
    this.camYaw = this.city.defaultSpawn.yaw;
    this.resetPlayerRiderPose();
    this.inventory = {
      lathi: { mag: 0, reserve: 0 },
      pistol: { mag: 12, reserve: this.vipUnlocked ? 96 : 72 },
      ak47: { mag: 30, reserve: this.vipUnlocked ? 210 : 150 },
      rpg: { mag: 1, reserve: this.vipUnlocked ? 8 : 6 },
    };
    this.isReloading = false;
    this.reloadTimer = 0;
    this.damageFlashAlpha = 0;
    this.hitMarkerAlpha = 0;
    this.nearbyShop = null;
    this.activeShop = null;
    this.storeOpen = false;
    this.clearAllInputs();
    this.camShake = 0;
    // Clear active police and restore damaged city vehicles
    for (const n of this.npcs) {
      if (n.role === 'police') {
        n.alive = false;
        n.despawnTimer = 0.01;
      }
    }
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      v.lastHitByPlayer = false;
      if (v.aiDriver === 'police') {
        this.scene.remove(v.visuals.root);
        this.vehicles.splice(i, 1);
      } else if (v.destroyed) {
        v.destroyed = false;
        v.hp = v.cfg.maxHp;
      }
    }
  }

  private requestPointerLockSafe(): void {
    try {
      const promise = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    } catch {
      // Fallback drag-look works if iframe blocks pointer lock
    }
  }

  private syncPlayerWeaponVisual(): void {
    (Object.keys(this.playerVisuals.weaponMeshes) as WeaponId[]).forEach((k) => {
      this.playerVisuals.weaponMeshes[k].visible = k === this.activeWeapon;
    });
  }

  // Event Binding
  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    ) {
      return;
    }
    if (this.storyCutscene) {
      if (!e.repeat && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.advanceCutscene();
      } else if (!e.repeat && e.code === 'Escape') {
        e.preventDefault();
        this.skipCutscene();
      }
      return;
    }
    if (this.storyResult && e.code === 'Escape') {
      this.dismissMissionResult();
      return;
    }
    if (e.code === 'Escape') {
      if (this.storeOpen) {
        this.closeStore();
        return;
      }
      if (this.phase === 'playing' && this.mapOpen) {
        this.closeMapMenu();
        return;
      }
      if (this.phase === 'playing' && this.activeShop) {
        this.closeShop();
        return;
      }
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      return;
    }
    if ((e.code === 'Enter' || e.code === 'Space') && this.phase === 'title') {
      if (this.storeOpen || target instanceof HTMLButtonElement) return;
      e.preventDefault();
      this.startGame();
      return;
    }
    if (this.phase !== 'playing' || this.storeOpen || this.storyResult) return;

    if (!e.repeat && (e.code === 'Tab' || e.code === 'KeyG') && !this.activeShop) {
      e.preventDefault();
      this.toggleMapMenu();
      return;
    }

    if (this.mapOpen) return;

    if (!e.repeat && e.code === 'KeyE') {
      if (this.activeShop) {
        this.closeShop();
      } else if (!this.activeVehicle && this.nearbyShop && this.health > 0) {
        this.activeShop = this.nearbyShop;
        this.audio.stopSpeech();
        this.clearAllInputs();
        if (document.pointerLockElement === this.renderer.domElement) {
          document.exitPointerLock();
        }
        this.pushHudSnapshot();
      } else if (!this.activeVehicle && this.health > 0) {
        this.talkToNearestNpc(4.2);
      }
      return;
    }

    if (this.activeShop) return;

    if (!e.repeat) {
      if (e.key.length === 1 && /^[a-z0-9]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        this.cheatKeyBuffer = (this.cheatKeyBuffer + e.key.toUpperCase()).slice(-12);
        const matchedCheat = CHEAT_SPECS.find((c) => this.cheatKeyBuffer.endsWith(c.code));
        if (matchedCheat) {
          this.cheatKeyBuffer = '';
          this.activateCheat(matchedCheat.code);
        }
      }
      this.justPressed.add(e.code);
      if (e.code === 'Space') this.jumpBufferTimer = 0.14;
      if (e.code === 'Digit1') this.selectWeapon('lathi');
      if (e.code === 'Digit2') this.selectWeapon('pistol');
      if (e.code === 'Digit3') this.selectWeapon('ak47');
      if (e.code === 'Digit4') this.selectWeapon('rpg');
      if (e.code === 'KeyC' && !this.activeVehicle) this.toggleAimZoom();
      if (e.code === 'KeyT' && !this.activeVehicle) this.talkToNearestNpc(6.5);
      if (e.code === 'KeyM') this.toggleRadio();
      if (e.code === 'KeyL') this.cycleLightingPreset();
      if (e.code === 'KeyF') this.handleVehicleEnterExit();
      if (e.code === 'KeyR') this.startReload();
      if (e.code === 'KeyH' && this.activeVehicle) {
        this.triggerHorn();
      }
    }
    this.heldKeys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = (): void => {
    this.clearAllInputs();
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing' || this.activeShop || this.mapOpen || this.storeOpen) return;
    if (e.target !== this.renderer.domElement) return;
    this.audio.init();
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.mouseNdcX = (e.clientX / w) * 2 - 1;
    this.mouseNdcY = -(e.clientY / h) * 2 + 1;
    this.hasCursorPos = true;

    if (!this.freeCursorMode && !this.pointerLocked) {
      this.requestPointerLockSafe();
    }
    if (e.button === 0) {
      this.isMouseDownLeft = true;
      if (!this.activeVehicle) {
        this.tryFireWeapon();
      }
    } else if (e.button === 2) {
      this.isMouseDownRight = true;
      if (!this.activeVehicle) {
        this.isAiming = true;
      }
    }
    this.prevMouseX = e.clientX;
    this.prevMouseY = e.clientY;
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.isMouseDownLeft = false;
    if (e.button === 2) {
      this.isMouseDownRight = false;
      this.isAiming = this.virtualAim || this.aimToggle;
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.mouseNdcX = (e.clientX / w) * 2 - 1;
    this.mouseNdcY = -(e.clientY / h) * 2 + 1;
    this.hasCursorPos = true;

    if (this.phase !== 'playing' || this.activeShop || this.mapOpen || this.storeOpen) return;
    let dx = 0;
    let dy = 0;
    if (this.pointerLocked) {
      dx = e.movementX;
      dy = e.movementY;
    } else if (this.isMouseDownRight || (this.isMouseDownLeft && Boolean(this.activeVehicle))) {
      dx = e.clientX - this.prevMouseX;
      dy = e.clientY - this.prevMouseY;
    }
    this.prevMouseX = e.clientX;
    this.prevMouseY = e.clientY;

    if (dx !== 0 || dy !== 0) {
      const sens = this.isAiming ? 0.0018 : 0.0028;
      this.camYaw -= dx * sens;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, -0.35, 0.72);
    }
  };

  private onTouchStart = (e: TouchEvent): void => {
    if (
      this.phase !== 'playing' ||
      this.activeShop ||
      this.mapOpen ||
      this.storeOpen ||
      this.storyCutscene ||
      this.storyResult
    ) {
      return;
    }
    if (e.target !== this.renderer.domElement) return;
    this.audio.init();
    this.hasCursorPos = false;
    e.preventDefault();
    if (this.activeLookTouchId !== null) {
      let stillActive = false;
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === this.activeLookTouchId) {
          stillActive = true;
          break;
        }
      }
      if (!stillActive) {
        this.activeLookTouchId = null;
        this.touchHoldActive = false;
        this.touchHoldFiredOnce = false;
      }
    }
    if (this.activeLookTouchId === null && e.changedTouches.length > 0) {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.target === this.renderer.domElement) {
          this.activeLookTouchId = t.identifier;
          this.prevTouchX = t.clientX;
          this.prevTouchY = t.clientY;
          this.touchStartTime = performance.now();
          this.touchMovedDist = 0;
          this.touchHoldActive = false;
          this.touchHoldFiredOnce = false;
          const rect = this.renderer.domElement.getBoundingClientRect();
          const rw = rect.width || window.innerWidth;
          const rh = rect.height || window.innerHeight;
          this.touchTapNdcX = ((t.clientX - rect.left) / rw) * 2 - 1;
          this.touchTapNdcY = -((t.clientY - rect.top) / rh) * 2 + 1;
          break;
        }
      }
    }
  };

  private onTouchMove = (e: TouchEvent): void => {
    if (
      this.phase !== 'playing' ||
      this.activeShop ||
      this.mapOpen ||
      this.storeOpen ||
      this.storyCutscene ||
      this.storyResult
    ) {
      return;
    }
    if (this.activeLookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.activeLookTouchId) {
        e.preventDefault();
        const dx = t.clientX - this.prevTouchX;
        const dy = t.clientY - this.prevTouchY;
        this.prevTouchX = t.clientX;
        this.prevTouchY = t.clientY;
        this.touchMovedDist += Math.hypot(dx, dy);
        if (this.touchMovedDist > 12) {
          this.touchHoldActive = false;
        }
        if (this.touchMovedDist > 6) {
          this.addLookDelta(dx, dy, true);
        }
        break;
      }
    }
  };

  private onTouchEnd = (e: TouchEvent): void => {
    if (this.activeLookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.activeLookTouchId) {
        if (
          e.type !== 'touchcancel' &&
          this.phase === 'playing' &&
          !this.activeVehicle &&
          !this.activeShop &&
          !this.mapOpen &&
          !this.storeOpen &&
          !this.touchHoldActive &&
          !this.touchHoldFiredOnce &&
          this.touchMovedDist < 14 &&
          performance.now() - this.touchStartTime < 350
        ) {
          this.tryFireWeapon({ x: this.touchTapNdcX, y: this.touchTapNdcY });
        }
        this.activeLookTouchId = null;
        this.touchHoldActive = false;
        this.touchHoldFiredOnce = false;
        break;
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing' || this.activeVehicle || this.activeShop || this.storeOpen) return;
    // Debounce Mac trackpad & smooth mouse wheel scroll so 1 flick changes 1 weapon
    const now = performance.now();
    this.wheelDeltaAcc += e.deltaY;
    if (Math.abs(this.wheelDeltaAcc) < 24 || now - this.lastWheelSwitchMs < 140) return;
    const dir = this.wheelDeltaAcc > 0 ? 1 : -1;
    this.wheelDeltaAcc = 0;
    this.lastWheelSwitchMs = now;
    const order: WeaponId[] = ['lathi', 'pistol', 'ak47', 'rpg'];
    const idx = order.indexOf(this.activeWeapon);
    const next = (idx + dir + order.length) % order.length;
    this.selectWeapon(order[next]);
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (e.target === this.renderer.domElement) e.preventDefault();
  };

  private onWebGLContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private onWebGLContextRestored = (): void => {
    this.lastTime = performance.now();
    this.tick();
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.pushHudSnapshot();
  };

  private orientationResizeTimer: number | null = null;
  private containerObserver: ResizeObserver | null = null;

  private onOrientationResize = (): void => {
    this.onResize();
    if (this.orientationResizeTimer !== null) {
      window.clearTimeout(this.orientationResizeTimer);
    }
    this.orientationResizeTimer = window.setTimeout(() => {
      this.orientationResizeTimer = null;
      if (!this.disposed) this.onResize();
    }, 150);
  };

  private onResize = (): void => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
      if (this.isMobileTier && this.bloomPass) {
        this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
      }
    }
    if (this.throttledShadows) {
      this.renderer.shadowMap.needsUpdate = true;
    }
  };

  // Universal Gamepad & Controller API (Xbox, PlayStation, Bluetooth & Steam Deck)
  private pollGamepad(dt: number): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const gamepads = navigator.getGamepads();
    if (!gamepads) return;

    let pad: Gamepad | null = null;
    for (let i = 0; i < gamepads.length; i++) {
      const g = gamepads[i];
      if (g && g.connected) {
        pad = g;
        break;
      }
    }
    if (!pad) {
      this.gamepadSprint = false;
      return;
    }

    const b = pad.buttons;
    const a = pad.axes;
    const isPressed = (idx: number) => Boolean(b[idx] && (b[idx].pressed || b[idx].value > 0.4));
    const isJustPressed = (idx: number) => isPressed(idx) && !this.prevGamepadButtons[idx];

    // Start / Options (button 9): Pause / Menu
    if (isJustPressed(9) && !this.storeOpen) {
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      else if (this.phase === 'title') this.startGame();
    }

    if (this.storeOpen) {
      if (isJustPressed(1)) {
        this.closeStore();
      }
      this.prevGamepadButtons = Array.from(b, (btn) => Boolean(btn && (btn.pressed || btn.value > 0.4)));
      return;
    }

    if (this.phase !== 'playing') {
      this.prevGamepadButtons = Array.from(b, (btn) => Boolean(btn && (btn.pressed || btn.value > 0.4)));
      return;
    }

    // Back / Select (button 8) or Touchpad (button 16): Map toggle
    if (isJustPressed(8) || isJustPressed(16)) {
      this.toggleMapMenu();
    }

    if (this.mapOpen || this.activeShop) {
      if (isJustPressed(1)) {
        if (this.mapOpen) this.closeMapMenu();
        if (this.activeShop) this.closeShop();
      }
      this.prevGamepadButtons = Array.from(b, (btn) => Boolean(btn && (btn.pressed || btn.value > 0.4)));
      return;
    }

    const deadzone = 0.16;
    const applyDeadzone = (val: number) => {
      if (Math.abs(val) <= deadzone) return 0;
      return (val - Math.sign(val) * deadzone) / (1 - deadzone);
    };

    const stickLX = applyDeadzone(a[0] ?? 0);
    const stickLY = applyDeadzone(a[1] ?? 0);
    const stickRX = applyDeadzone(a[2] ?? 0);
    const stickRY = applyDeadzone(a[3] ?? 0);

    // Right stick camera orbit
    if (Math.abs(stickRX) > 0.04) this.camYaw -= stickRX * 2.8 * dt;
    if (Math.abs(stickRY) > 0.04) this.camPitch = THREE.MathUtils.clamp(this.camPitch - stickRY * 2.2 * dt, -0.65, 0.75);

    if (this.activeVehicle) {
      this.gamepadSprint = false;
      // Steer: Left Stick X or D-Pad Left/Right (14/15)
      let steer = stickLX;
      if (isPressed(14)) steer -= 1;
      if (isPressed(15)) steer += 1;
      if (Math.abs(steer) > 0.05) {
        this.virtualDriveSteer = THREE.MathUtils.clamp(steer, -1, 1);
      }

      // Gas / Brake: RT (button 7) or A (button 0) to accelerate; LT (button 6) or X (button 2) to reverse
      const rtVal = b[7]?.value ?? (isPressed(7) ? 1 : 0);
      const ltVal = b[6]?.value ?? (isPressed(6) ? 1 : 0);
      if (rtVal > 0.1 || isPressed(0)) {
        this.virtualDriveThrottle = Math.max(rtVal, isPressed(0) ? 1 : 0);
      } else if (ltVal > 0.1 || isPressed(2)) {
        this.virtualDriveThrottle = -Math.max(ltVal, isPressed(2) ? 1 : 0);
      } else if (Math.abs(stickLY) > 0.1) {
        this.virtualDriveThrottle = THREE.MathUtils.clamp(-stickLY, -1, 1);
      }

      // Handbrake: B button (button 1)
      if (isPressed(1)) this.virtualHandbrake = true;

      // Vertical climb / descent for aircraft / boats
      if (isPressed(5)) this.virtualClimb = 1; // RB
      else if (isPressed(4)) this.virtualClimb = -1; // LB

      // Horn: L3 (button 10) or R3 (button 11)
      if (isJustPressed(10) || isJustPressed(11)) {
        this.triggerHorn();
      }

      // Exit Vehicle: Y (button 3)
      if (isJustPressed(3)) {
        this.handleVehicleEnterExit();
      }
    } else {
      // On Foot: Left Stick + D-Pad
      let mx = stickLX;
      let my = -stickLY;
      if (isPressed(12)) my += 1; // D-pad Up
      if (isPressed(13)) my -= 1; // D-pad Down
      if (isPressed(14)) mx -= 1; // D-pad Left
      if (isPressed(15)) mx += 1; // D-pad Right
      if (Math.abs(mx) > 0.05 || Math.abs(my) > 0.05) {
        this.virtualMoveX = THREE.MathUtils.clamp(mx, -1, 1);
        this.virtualMoveY = THREE.MathUtils.clamp(my, -1, 1);
      }

      // Aim: LT (button 6)
      const ltAim = (b[6]?.value ?? 0) > 0.2 || isPressed(6);
      if (ltAim) {
        this.isAiming = true;
      }

      // Sprint: A button (button 0) or Left Stick Click L3 (button 10)
      this.gamepadSprint = isPressed(0) || isPressed(10);

      // Fire: RT (button 7)
      const rtFire = (b[7]?.value ?? 0) > 0.2 || isPressed(7);
      if (rtFire) {
        this.tryFireWeapon();
        this.virtualFire = true;
      }

      // Jump / Climb: B (button 1)
      if (isJustPressed(1)) {
        this.jumpBufferTimer = 0.18;
      }

      // Board Vehicle / Shop: Y (button 3)
      if (isJustPressed(3)) {
        if (this.nearbyShop) {
          this.activeShop = this.nearbyShop;
          this.clearAllInputs();
          this.pushHudSnapshot();
        } else {
          this.handleVehicleEnterExit();
        }
      }

      // Reload: X (button 2)
      if (isJustPressed(2)) {
        this.startReload();
      }

      // Weapon Cycle: LB / RB (buttons 4, 5)
      const weapons: WeaponId[] = ['lathi', 'pistol', 'ak47', 'rpg'];
      if (isJustPressed(4)) {
        const curIdx = weapons.indexOf(this.activeWeapon);
        this.selectWeapon(weapons[(curIdx - 1 + weapons.length) % weapons.length]);
      }
      if (isJustPressed(5)) {
        const curIdx = weapons.indexOf(this.activeWeapon);
        this.selectWeapon(weapons[(curIdx + 1) % weapons.length]);
      }

      // Talk to NPC: D-Pad Up (button 12)
      if (isJustPressed(12)) {
        this.talkToNearestNpc(5.5);
      }
    }

    this.prevGamepadButtons = Array.from(b, (btn) => Boolean(btn && (btn.pressed || btn.value > 0.4)));
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onOrientationResize);
    window.visualViewport?.addEventListener('resize', this.onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.containerObserver = new ResizeObserver(() => this.onResize());
      this.containerObserver.observe(this.container);
    }
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStart, { passive: false });
    window.addEventListener('touchmove', this.onTouchMove, { passive: false });
    window.addEventListener('touchend', this.onTouchEnd);
    window.addEventListener('touchcancel', this.onTouchEnd);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onWebGLContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onWebGLContextRestored);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onOrientationResize);
    window.visualViewport?.removeEventListener('resize', this.onResize);
    this.containerObserver?.disconnect();
    this.containerObserver = null;
    if (this.orientationResizeTimer !== null) {
      window.clearTimeout(this.orientationResizeTimer);
      this.orientationResizeTimer = null;
    }
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('touchstart', this.onTouchStart);
    window.removeEventListener('touchmove', this.onTouchMove);
    window.removeEventListener('touchend', this.onTouchEnd);
    window.removeEventListener('touchcancel', this.onTouchEnd);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onWebGLContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onWebGLContextRestored);
  }

  // Main Simulation Tick
  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.renderFrame();
      this.scheduleNextFrame();
      return;
    }

    this.elapsed += dt;

    // Poll Universal Gamepads & Controllers
    this.pollGamepad(dt);

    // Animate Arabian Sea swells, sky clouds/stars, wet road ripples & golden haze film grain
    this.textures.waterNormal.offset.x = (this.elapsed * 0.025) % 1;
    this.skyMat.uniforms.uTime.value = this.elapsed;
    this.city.waterUniforms.uTime.value = this.elapsed;
    if (this.gradePass) {
      this.gradePass.uniforms.uTime.value = this.elapsed;
      const spd = this.activeVehicle
        ? Math.hypot(this.activeVehicle.vx, this.activeVehicle.vz)
        : Math.hypot(this.playerVx, this.playerVz);
      this.gradePass.uniforms.uSpeedFactor.value = THREE.MathUtils.clamp((spd - 8) / 28, 0, 1);
    }

    // Animate Airport Airliner Takeoff/Flyover Circuit
    this.stepAirportFlyover();

    if (this.phase === 'title') {
      // Live atmospheric camera orbit over the active city's signature plaza
      const angle = this.elapsed * 0.14;
      const cx = this.city.centerPos.x;
      const cz = this.city.centerPos.z;
      this.camera.position.set(cx + Math.cos(angle) * 32, 13.5, cz + Math.sin(angle) * 32 + 4);
      this.camera.lookAt(cx, 3.2, cz);
      this.skyDome.position.copy(this.camera.position);
      this.stepRain(dt, cx, cz);
      this.stepDustClouds(dt, cx, cz);
      this.updateDynamicStreetAndVehicleLights(cx, cz);
      this.stepVehicles(dt);
      this.stepNpcs(dt);
      this.audio.updateEngine(false, 0);
      this.audio.updateSiren(0, this.elapsed);
    } else if (this.phase === 'playing' && this.storyCutscene) {
      this.stepCutscene(dt);
    } else if (this.phase === 'playing' && !this.mapOpen && !this.storeOpen && !this.storyResult) {
      this.stepGameplay(dt);
      if (!this.isSoftwareGl) {
        this.stepPerformanceGovernor(rawDt);
      }
    }

    this.justPressed.clear();
    this.renderFrame();
    this.scheduleNextFrame();
  };

  private stepAirportFlyover(): void {
    const plane = this.city.flyoverPlane;
    const t = this.elapsed * 0.14;
    const cx = 204;
    const cz = -208;
    const rx = 140;
    const rz = 340;
    const px = cx + Math.cos(t) * rx;
    const pz = cz + Math.sin(t) * rz;
    const py = 12 + (1 - Math.cos(t)) * 34;

    const dtLook = 0.05;
    const nx = cx + Math.cos(t + dtLook) * rx;
    const nz = cz + Math.sin(t + dtLook) * rz;
    const ny = 12 + (1 - Math.cos(t + dtLook)) * 34;

    plane.position.set(px, py, pz);
    plane.lookAt(nx, ny, nz);
    plane.rotateZ(-Math.sin(t) * 0.28);
  }

  private stepPerformanceGovernor(rawDt: number): void {
    if (rawDt <= 0 || rawDt >= 0.14) return;
    this.perfSumMs += rawDt * 1000;
    this.perfFrames++;
    if (this.perfFrames < 30) return;

    const avgMs = this.perfSumMs / this.perfFrames;
    this.perfSumMs = 0;
    this.perfFrames = 0;

    if (avgMs > 25) {
      this.highFpsStrikes = 0;
      this.lowFpsStrikes++;
      if (this.currentDpr > this.minDpr + 0.02) {
        this.currentDpr = Math.max(this.minDpr, Math.round((this.currentDpr - 0.15) * 20) / 20);
        this.renderer.setPixelRatio(this.currentDpr);
        this.onResize();
      } else if (this.renderer.shadowMap.enabled && !this.throttledShadows) {
        this.throttledShadows = true;
        this.renderer.shadowMap.autoUpdate = false;
        this.renderer.shadowMap.needsUpdate = true;
      } else if (this.useComposer && this.bloomPass && this.bloomPass.enabled) {
        this.bloomPass.enabled = false;
      } else if (this.useComposer && this.isMobileTier && this.lowFpsStrikes >= 2) {
        // Bypass post-processing composer completely on struggling tablets/phones
        this.useComposer = false;
      } else if (this.renderer.shadowMap.enabled && this.isMobileTier && this.lowFpsStrikes >= 3) {
        this.renderer.shadowMap.enabled = false;
        this.sunLight.castShadow = false;
      }
    } else if (avgMs < 15.5 && this.graphicsQuality !== 'eco') {
      this.lowFpsStrikes = 0;
      this.highFpsStrikes++;
      if (this.highFpsStrikes >= 4) {
        this.highFpsStrikes = 0;
        if (!this.useComposer && this.composer && this.graphicsQuality === 'high') {
          this.useComposer = true;
        } else if (this.useComposer && this.bloomPass && !this.bloomPass.enabled) {
          this.bloomPass.enabled = true;
        } else if (this.currentDpr < this.baseDpr - 0.02) {
          this.currentDpr = Math.min(this.baseDpr, Math.round((this.currentDpr + 0.1) * 20) / 20);
          this.renderer.setPixelRatio(this.currentDpr);
          this.onResize();
        }
      }
    } else {
      this.lowFpsStrikes = 0;
      this.highFpsStrikes = 0;
    }
  }

  private stepRain(dt: number, focusX: number, focusZ: number): void {
    if (!this.rainLines || !this.rainPositions || !this.rainLines.visible) return;
    const pos = this.rainPositions;
    const speedY = this.lightingPreset === 'night' ? 32 : 24;
    const windX = -3.8;
    const windZ = -2.2;
    for (let i = 0; i < this.rainCount; i++) {
      const idx = i * 6;
      pos[idx] += windX * dt;
      pos[idx + 1] -= speedY * dt;
      pos[idx + 2] += windZ * dt;

      if (pos[idx + 1] < 0) {
        pos[idx] = focusX + (Math.random() - 0.5) * 56;
        pos[idx + 1] = 18 + Math.random() * 6;
        pos[idx + 2] = focusZ + (Math.random() - 0.5) * 56;
      } else {
        if (pos[idx] < focusX - 28) pos[idx] += 56;
        else if (pos[idx] > focusX + 28) pos[idx] -= 56;
        if (pos[idx + 2] < focusZ - 28) pos[idx + 2] += 56;
        else if (pos[idx + 2] > focusZ + 28) pos[idx + 2] -= 56;
      }

      pos[idx + 3] = pos[idx] - 0.14;
      pos[idx + 4] = pos[idx + 1] - 0.88;
      pos[idx + 5] = pos[idx + 2] - 0.08;
    }
    (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  private stepDustClouds(dt: number, focusX: number, focusZ: number): void {
    if (!this.dustInstMesh || !this.dustInstMesh.visible || this.dustPuffs.length === 0) return;
    const camX = this.camera.position.x;
    const camZ = this.camera.position.z;
    for (let i = 0; i < this.dustPuffs.length; i++) {
      const p = this.dustPuffs[i];
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      if (p.x < focusX - 38) p.x += 76;
      else if (p.x > focusX + 38) p.x -= 76;
      if (p.z < focusZ - 38) p.z += 76;
      else if (p.z > focusZ + 38) p.z -= 76;

      const bobY = p.y + Math.sin(this.elapsed * 0.65 + p.phase) * 0.32;
      _dustDummy.position.set(p.x, bobY, p.z);
      _dustDummy.rotation.set(0, Math.atan2(camX - p.x, camZ - p.z), 0);
      _dustDummy.scale.set(p.scale, p.scale * 0.85, 1);
      _dustDummy.updateMatrix();
      this.dustInstMesh.setMatrixAt(i, _dustDummy.matrix);
    }
    this.dustInstMesh.instanceMatrix.needsUpdate = true;
  }

  private renderFrame(): void {
    if (this.throttledShadows && this.renderer.shadowMap.enabled) {
      this.shadowFrameToggle = (this.shadowFrameToggle + 1) % 3;
      if (this.shadowFrameToggle === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    if (this.isSoftwareGl || !this.composer || !this.useComposer) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  private scheduleNextFrame(): void {
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepGameplay(dt: number): void {
    // Camera keyboard orbit assist (Q/E or Left/Right arrow) if needed
    if (this.heldKeys.has('ArrowLeft')) this.camYaw += 2.1 * dt;
    if (this.heldKeys.has('ArrowRight')) this.camYaw -= 2.1 * dt;

    // Bank cooldowns, notices & periodic +2% compound vault interest
    if (this.bankHeistCooldown > 0) {
      this.bankHeistCooldown = Math.max(0, this.bankHeistCooldown - dt);
    }
    if (this.bankNoticeTimer > 0) {
      this.bankNoticeTimer -= dt;
      if (this.bankNoticeTimer <= 0) {
        this.bankNotice = null;
      }
    }
    this.bankInterestTimer -= dt;
    if (this.bankInterestTimer <= 0) {
      this.bankInterestTimer = 45;
      if (this.bankBalance > 0) {
        const interest = Math.max(10, Math.round(this.bankBalance * 0.02));
        this.bankBalance += interest;
        this.setBankToast(`+₹${interest.toLocaleString('en-IN')} Vault Interest (+2%)`, 3.5);
      }
    }

    // Start input grace & Weapon cooldowns & reload
    if (this.startGraceTimer > 0) this.startGraceTimer = Math.max(0, this.startGraceTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.recoilKick > 0) this.recoilKick = Math.max(0, this.recoilKick - dt * 6);
    if (this.meleeSwingTimer > 0) this.meleeSwingTimer = Math.max(0, this.meleeSwingTimer - dt);
    if (this.hitMarkerAlpha > 0) this.hitMarkerAlpha = Math.max(0, this.hitMarkerAlpha - dt * 3.5);
    if (this.damageFlashAlpha > 0) this.damageFlashAlpha = Math.max(0, this.damageFlashAlpha - dt * 2.2);

    if (this.muzzleLightLife > 0) {
      this.muzzleLightLife -= dt;
      if (this.muzzleLightLife <= 0) this.muzzleLight.intensity = 0;
    }

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.finishReload();
      }
    }

    if (this.storeNoticeTimer > 0) {
      this.storeNoticeTimer -= dt;
      if (this.storeNoticeTimer <= 0) {
        this.storeNotice = null;
      }
    }

    if (this.cheatNoticeTimer > 0) {
      this.cheatNoticeTimer -= dt;
      if (this.cheatNoticeTimer <= 0) {
        this.cheatNotice = null;
      }
    }

    if (this.activeCheats.has('kavach')) {
      this.health = this.maxHealth;
      this.armor = this.maxArmor;
      this.stamina = this.maxStamina;
      this.staminaExhausted = false;
    }

    if (
      !this.activeVehicle &&
      !this.activeShop &&
      !this.storeOpen &&
      ((this.isMouseDownLeft && WEAPON_SPECS[this.activeWeapon].automatic) || this.virtualFire)
    ) {
      this.tryFireWeapon();
    } else if (
      this.activeLookTouchId !== null &&
      !this.activeVehicle &&
      !this.activeShop &&
      !this.mapOpen &&
      !this.storeOpen &&
      this.touchMovedDist < 12 &&
      performance.now() - this.touchStartTime >= 170
    ) {
      this.touchHoldActive = true;
      if (WEAPON_SPECS[this.activeWeapon].automatic || !this.touchHoldFiredOnce) {
        this.touchHoldFiredOnce = true;
        this.tryFireWeapon({ x: this.touchTapNdcX, y: this.touchTapNdcY });
      }
    }

    // Step Player or Active Vehicle
    if (this.activeVehicle) {
      this.isSprinting = false;
      const vipRegenMult = this.vipUnlocked ? 2 : 1;
      this.stamina = Math.min(this.maxStamina, this.stamina + 24 * vipRegenMult * dt);
      if (this.staminaExhausted && this.stamina >= 25) {
        this.staminaExhausted = false;
      }
      this.stepPlayerDriving(dt);
      this.nearbyShop = null;
    } else {
      this.stepPlayerOnFoot(dt);
      this.nearbyShop = this.findNearbyShop();
      this.audio.updateEngine(false, 0);
    }

    // Step World Simulations
    this.stepVehicles(dt);
    if (this.activeVehicle?.kind === 'bullet') {
      this.syncMotorcycleRider(dt);
    }
    this.stepNpcs(dt);
    this.stepDestructibles(dt);
    this.stepProjectiles(dt);
    this.stepParticlesAndTracers(dt);
    this.stepPickups(dt);
    this.stepStoryMission(dt);
    this.stepWantedAndPolice(dt);
    this.updateCamera(dt);

    // Move shadow-casting directional light slightly ahead of camera view so shadows stay razor sharp
    const focusX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const focusZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    const shadowTargetX = focusX + Math.sin(this.camYaw) * 12;
    const shadowTargetZ = focusZ + Math.cos(this.camYaw) * 12;
    const sunOffsetX = this.lightingPreset === 'noon' ? 35 : 62;
    const sunHeight = this.lightingPreset === 'noon' ? 88 : 40;
    const sunOffsetZ = this.lightingPreset === 'noon' ? 42 : 48;
    this.sunLight.position.set(shadowTargetX + sunOffsetX, sunHeight, shadowTargetZ + sunOffsetZ);
    this.sunLight.target.position.set(shadowTargetX, 0, shadowTargetZ);
    this.sunLight.target.updateMatrixWorld();
    this.skyDome.position.copy(this.camera.position);
    this.stepRain(dt, focusX, focusZ);
    this.stepDustClouds(dt, focusX, focusZ);
    this.updateDynamicStreetAndVehicleLights(focusX, focusZ);

    // Monsoon storm lightning flashes during Mission 10 ("Eye of the Storm")
    if (this.storyMission?.spec.id === 'm10_eye_of_storm') {
      this.stormFlashTimer -= dt;
      if (this.stormFlashTimer <= 0) {
        this.stormFlashTimer = 3.2 + Math.random() * 4.5;
        this.stormFlashIntensity = 1.0;
      }
      if (this.stormFlashIntensity > 0) {
        this.stormFlashIntensity = Math.max(0, this.stormFlashIntensity - dt * 3.8);
        this.sunLight.intensity = 0.78 + this.stormFlashIntensity * 2.4;
        this.hemiLight.intensity = 0.65 + this.stormFlashIntensity * 1.15;
      } else {
        this.sunLight.intensity = 0.78;
        this.hemiLight.intensity = 0.65;
      }
    }

    // Audio siren
    this.audio.updateSiren(this.wantedLevel, this.elapsed);

    // Throttled HUD sync (~13Hz on eco/tablet, ~25Hz on desktop)
    this.hudThrottle += dt;
    const hudInterval =
      this.getEffectiveGraphicsTier() === 'eco' ? 0.075 : this.isMobileTier ? 0.062 : 0.036;
    if (this.hudThrottle >= hudInterval) {
      this.hudThrottle = 0;
      this.pushHudSnapshot();
    }
  }

  private updateDynamicStreetAndVehicleLights(focusX: number, focusZ: number): void {
    // Snap pooled sodium streetlamp PointLights to the nearest poles around focus
    const lampCount = this.streetLampLights.length;
    if (this.lightingPreset !== 'noon' && lampCount > 0) {
      const lamps = this.city.lampCoords;
      if (this.topLampIndices.length !== lampCount) {
        this.topLampIndices = new Array<number>(lampCount).fill(-1);
        this.topLampDists = new Array<number>(lampCount).fill(Infinity);
      } else {
        this.topLampIndices.fill(-1);
        this.topLampDists.fill(Infinity);
      }
      const topIndices = this.topLampIndices;
      const topDists = this.topLampDists;
      for (let i = 0; i < lamps.length; i++) {
        const dx = lamps[i].x - focusX;
        const dz = lamps[i].z - focusZ;
        const d2 = dx * dx + dz * dz;
        for (let slot = 0; slot < lampCount; slot++) {
          if (d2 < topDists[slot]) {
            for (let s = lampCount - 1; s > slot; s--) {
              topDists[s] = topDists[s - 1];
              topIndices[s] = topIndices[s - 1];
            }
            topDists[slot] = d2;
            topIndices[slot] = i;
            break;
          }
        }
      }
      for (let slot = 0; slot < lampCount; slot++) {
        const idx = topIndices[slot];
        if (idx >= 0) {
          this.streetLampLights[slot].position.set(lamps[idx].x, 5.8, lamps[idx].z);
        }
      }
    }

    // Snap Shopfront Accent Lights to the closest featured shops
    const shopCount = this.shopAccentLights.length;
    if (this.lightingPreset === 'noon' || shopCount === 0) {
      this.shopAccentLights.forEach((l) => (l.intensity = 0));
    } else {
      const shops = this.city.shops;
      if (this.topShopIndices.length !== shopCount) {
        this.topShopIndices = new Array<number>(shopCount).fill(-1);
        this.topShopDists = new Array<number>(shopCount).fill(Infinity);
      } else {
        this.topShopIndices.fill(-1);
        this.topShopDists.fill(Infinity);
      }
      const shopIdx = this.topShopIndices;
      const shopDist = this.topShopDists;
      for (let i = 0; i < shops.length; i++) {
        const d2 = (shops[i].interactX - focusX) ** 2 + (shops[i].interactZ - focusZ) ** 2;
        for (let slot = 0; slot < shopCount; slot++) {
          if (d2 < shopDist[slot]) {
            for (let s = shopCount - 1; s > slot; s--) {
              shopDist[s] = shopDist[s - 1];
              shopIdx[s] = shopIdx[s - 1];
            }
            shopDist[slot] = d2;
            shopIdx[slot] = i;
            break;
          }
        }
      }
      const shopIntensity = this.lightingPreset === 'night' ? 14 : 6.5;
      for (let slot = 0; slot < shopCount; slot++) {
        const idx = shopIdx[slot];
        if (idx >= 0) {
          const s = shops[idx];
          const hex =
            s.kind === 'gun'
              ? 0xf59e0b
              : s.kind === 'car'
                ? 0x38bdf8
                : s.kind === 'bank'
                  ? 0xfacc15
                  : 0x4ade80;
          this.shopAccentLights[slot].color.setHex(hex);
          this.shopAccentLights[slot].position.set(s.interactX, 3.6, s.interactZ);
          this.shopAccentLights[slot].intensity = shopIntensity;
        } else {
          this.shopAccentLights[slot].intensity = 0;
        }
      }
    }

    // Flashing Red/Blue Police Siren Light from nearest active police cruiser
    let nearestSiren: VehicleEntity | null = null;
    let nearestSirenD2 = 42 * 42;
    for (const v of this.vehicles) {
      if (v.destroyed || v.kind !== 'police') continue;
      if (v.aiDriver !== 'police' && v !== this.activeVehicle) continue;
      const d2 = (v.x - focusX) ** 2 + (v.z - focusZ) ** 2;
      if (d2 < nearestSirenD2) {
        nearestSirenD2 = d2;
        nearestSiren = v;
      }
    }
    if (nearestSiren && this.lightingPreset !== 'noon') {
      const flash = Math.floor(this.elapsed * 9) % 2 === 0;
      this.policeSirenLight.color.setHex(flash ? 0xff2626 : 0x2277ff);
      this.policeSirenLight.position.set(nearestSiren.x, nearestSiren.y + 2.35, nearestSiren.z);
      this.policeSirenLight.intensity = this.lightingPreset === 'night' ? 22 : 11;
    } else {
      this.policeSirenLight.intensity = 0;
    }

    // Active Vehicle Headlight SpotLight + Twin/Single Volumetric Haze Beam Cones
    if (this.activeVehicle && !this.activeVehicle.destroyed) {
      const v = this.activeVehicle;
      const fwdX = Math.sin(v.yaw);
      const fwdZ = Math.cos(v.yaw);
      const rightX = Math.cos(v.yaw);
      const rightZ = -Math.sin(v.yaw);
      const hlX = v.x + fwdX * (v.cfg.halfLength * 0.9);
      const hlY = v.y + 0.85;
      const hlZ = v.z + fwdZ * (v.cfg.halfLength * 0.9);
      this.headlightSpot.position.set(hlX, hlY, hlZ);
      this.headlightTarget.position.set(v.x + fwdX * 18, Math.max(0.1, v.y + 0.1), v.z + fwdZ * 18);
      this.headlightTarget.updateMatrixWorld();
      this.headlightSpot.intensity =
        this.lightingPreset === 'night' ? 54 : this.lightingPreset === 'dusk' ? 24 : 0;

      if (this.lightingPreset !== 'noon') {
        const isTwin = v.kind === 'taxi' || v.kind === 'suv' || v.kind === 'police';
        this.headlightBeamMat.opacity = this.lightingPreset === 'night' ? 0.13 : 0.10;
        if (isTwin) {
          const offset = v.cfg.halfWidth * 0.62;
          this.headlightBeamMesh.visible = true;
          this.headlightBeamMesh.position.set(hlX - rightX * offset, hlY, hlZ - rightZ * offset);
          this.headlightBeamMesh.rotation.set(0.06, v.yaw, 0);
          this.headlightBeamMeshR.visible = true;
          this.headlightBeamMeshR.position.set(hlX + rightX * offset, hlY, hlZ + rightZ * offset);
          this.headlightBeamMeshR.rotation.set(0.06, v.yaw, 0);
        } else {
          this.headlightBeamMesh.visible = true;
          this.headlightBeamMesh.position.set(hlX, hlY, hlZ);
          this.headlightBeamMesh.rotation.set(0.06, v.yaw, 0);
          this.headlightBeamMeshR.visible = false;
        }
      } else {
        this.headlightBeamMesh.visible = false;
        this.headlightBeamMeshR.visible = false;
      }
    } else {
      this.headlightSpot.intensity = 0;
      this.headlightBeamMesh.visible = false;
      this.headlightBeamMeshR.visible = false;
    }
  }

  private getDockFloorY(x: number, z: number): number | null {
    for (const dock of this.city.docks) {
      if (Math.abs(x - dock.x) <= dock.halfW + 0.15 && z >= dock.zStart && z <= dock.zEnd + 0.15) {
        if (z < 118.2) {
          const t = THREE.MathUtils.clamp((z - 116.5) / 1.7, 0, 1);
          return t * 0.52;
        }
        return 0.52;
      }
    }
    return null;
  }

  private getBeachFloorY(x: number, z: number): number | null {
    for (const b of this.city.beaches) {
      if (Math.abs(x - b.x) <= b.halfW + 0.15 && z >= b.zStart && z <= b.zEnd + 1.8) {
        if (z <= b.zEnd - 2.0) {
          return 0.14;
        }
        const t = THREE.MathUtils.clamp((z - (b.zEnd - 2.0)) / 3.8, 0, 1);
        return THREE.MathUtils.lerp(0.14, -0.35, t);
      }
    }
    return null;
  }

  private stepPlayerOnFoot(dt: number): void {
    const fX = Math.sin(this.camYaw);
    const fZ = Math.cos(this.camYaw);
    const rX = -Math.cos(this.camYaw);
    const rZ = Math.sin(this.camYaw);

    let moveF = 0;
    let moveR = 0;
    if (!this.activeShop && !this.mapOpen) {
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) moveF += 1;
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) moveF -= 1;
      if (this.heldKeys.has('KeyA')) moveR -= 1;
      if (this.heldKeys.has('KeyD')) moveR += 1;
      moveF += this.virtualMoveY;
      moveR += this.virtualMoveX;
    }

    const dockY = this.getDockFloorY(this.playerX, this.playerZ);
    const beachY = this.getBeachFloorY(this.playerX, this.playerZ);
    const onBeachDry = beachY !== null && beachY > -0.18;
    const inWater = this.playerZ > 118.2 && dockY === null && !onBeachDry && this.playerY < 1.0;

    const rawLen = Math.hypot(moveF, moveR);
    const len = rawLen > 1 ? rawLen : 1;
    const wantsSprint =
      !this.activeShop &&
      !this.mapOpen &&
      !this.storeOpen &&
      rawLen > 0.1 &&
      !this.isAiming &&
      !inWater &&
      (this.heldKeys.has('ShiftLeft') ||
        this.heldKeys.has('ShiftRight') ||
        this.virtualSprint ||
        this.gamepadSprint);

    const turboCheat = this.activeCheats.has('chetak');
    if (turboCheat) {
      this.stamina = this.maxStamina;
      this.staminaExhausted = false;
      this.isSprinting = wantsSprint;
    } else if (wantsSprint && !this.staminaExhausted && this.stamina > 0) {
      this.isSprinting = true;
      this.stamina = Math.max(0, this.stamina - 22 * dt);
      if (this.stamina <= 0.01) {
        this.stamina = 0;
        this.staminaExhausted = true;
        this.isSprinting = false;
      }
    } else {
      this.isSprinting = false;
      const vipRegenMult = this.vipUnlocked ? 2 : 1;
      const regenRate = (rawLen > 0.04 ? 14 : 24) * vipRegenMult;
      this.stamina = Math.min(this.maxStamina, this.stamina + regenRate * dt);
      if (this.staminaExhausted && this.stamina >= 25) {
        this.staminaExhausted = false;
      }
    }

    const sprinting = this.isSprinting;
    const footMult = turboCheat ? 1.65 : 1;
    const speed =
      (inWater ? 4.4 : this.isAiming ? 3.8 : sprinting ? 9.6 : 5.4) *
      footMult *
      Math.min(1, rawLen);

    if (rawLen > 0.04) {
      const dirX = (fX * moveF + rX * moveR) / len;
      const dirZ = (fZ * moveF + rZ * moveR) / len;
      this.playerVx = THREE.MathUtils.damp(this.playerVx, dirX * speed, 14, dt);
      this.playerVz = THREE.MathUtils.damp(this.playerVz, dirZ * speed, 14, dt);
      if (!this.isAiming) {
        const targetYaw = Math.atan2(dirX, dirZ);
        this.playerYaw = this.dampAngle(this.playerYaw, targetYaw, 14, dt);
      }
      this.playerWalkPhase += dt * (inWater ? 6.5 : sprinting ? 14.5 : 8.5);
    } else {
      this.playerVx = THREE.MathUtils.damp(this.playerVx, 0, 14, dt);
      this.playerVz = THREE.MathUtils.damp(this.playerVz, 0, 14, dt);
    }

    if (this.isAiming && !inWater) {
      this.playerYaw = this.dampAngle(this.playerYaw, this.camYaw, 18, dt);
    }

    if (inWater) {
      // Smooth swim depth & easy step-out onto seawall/dock
      this.playerVy = 0;
      this.playerGrounded = false;
      this.playerX += this.playerVx * dt;
      this.playerZ += this.playerVz * dt;
      this.playerY = THREE.MathUtils.damp(
        this.playerY,
        -0.52 + Math.sin(this.elapsed * 3.0) * 0.06,
        8,
        dt,
      );
      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = 0;
      }
    } else {
      // Coyote time + Jump buffering
      if (this.playerGrounded) this.coyoteTimer = 0.12;
      else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.playerVy = 7.4;
        this.playerGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
      }

      this.playerVy -= 20 * dt;
      // High-altitude parachute glide when exiting mid-air helicopters/planes
      if (this.playerY > 3.2 && this.playerVy < -4.5) {
        this.playerVy = -4.5;
      }
      this.playerX += this.playerVx * dt;
      this.playerZ += this.playerVz * dt;
      this.playerY += this.playerVy * dt;

      const floorY =
        this.getDockFloorY(this.playerX, this.playerZ) ??
        this.getBeachFloorY(this.playerX, this.playerZ) ??
        (this.playerZ > 118.2 ? -0.52 : 0);
      if (this.playerY <= floorY) {
        this.playerY = floorY;
        this.playerVy = 0;
        this.playerGrounded = floorY >= -0.15;
      }
    }

    // Collide player with buildings & extended coastal/sea bounds
    const resolved = this.resolveCircleWorldCollision(this.playerX, this.playerZ, 0.48, true, this.playerY);
    this.playerX = resolved.x;
    this.playerZ = resolved.z;

    // Animate articulated player limbs (swim stroke vs walk/run/parachute)
    const horizSpeed = Math.hypot(this.playerVx, this.playerVz);
    if (inWater) {
      const stroke = Math.sin(this.playerWalkPhase);
      this.playerVisuals.leftArmPivot.rotation.x = -1.35 + stroke * 0.65;
      this.playerVisuals.rightArmPivot.rotation.x = -1.35 - stroke * 0.65;
      this.playerVisuals.leftForearmPivot.rotation.x = -0.35;
      this.playerVisuals.rightForearmPivot.rotation.x = -0.35;
      this.playerVisuals.leftLegPivot.rotation.x = stroke * 0.45;
      this.playerVisuals.rightLegPivot.rotation.x = -stroke * 0.45;
      this.playerVisuals.leftShinPivot.rotation.x = 0.25;
      this.playerVisuals.rightShinPivot.rotation.x = 0.25;
    } else if (this.playerY > 3.2 && !this.playerGrounded) {
      this.playerVisuals.leftArmPivot.rotation.x = -2.4;
      this.playerVisuals.rightArmPivot.rotation.x = -2.4;
      this.playerVisuals.leftForearmPivot.rotation.x = -0.2;
      this.playerVisuals.rightForearmPivot.rotation.x = -0.2;
      this.playerVisuals.leftLegPivot.rotation.x = 0.2;
      this.playerVisuals.rightLegPivot.rotation.x = -0.2;
      this.playerVisuals.leftShinPivot.rotation.x = 0.3;
      this.playerVisuals.rightShinPivot.rotation.x = 0.3;
    } else {
      const swingAmp = sprinting ? 0.88 : 0.58;
      const swing = horizSpeed > 0.35 ? Math.sin(this.playerWalkPhase) * swingAmp : 0;
      const leftKneeBend = horizSpeed > 0.35 ? Math.max(0.08, -Math.cos(this.playerWalkPhase) * (sprinting ? 0.92 : 0.52)) : 0.04;
      const rightKneeBend = horizSpeed > 0.35 ? Math.max(0.08, Math.cos(this.playerWalkPhase) * (sprinting ? 0.92 : 0.52)) : 0.04;

      this.playerVisuals.leftLegPivot.rotation.x = swing;
      this.playerVisuals.rightLegPivot.rotation.x = -swing;
      this.playerVisuals.leftShinPivot.rotation.x = leftKneeBend;
      this.playerVisuals.rightShinPivot.rotation.x = rightKneeBend;

      this.playerVisuals.leftArmPivot.rotation.x = -swing * (sprinting ? 0.88 : 0.65);
      this.playerVisuals.leftForearmPivot.rotation.x = horizSpeed > 0.35 ? (sprinting ? -0.95 : -0.45) : -0.18;

      if (this.meleeSwingTimer > 0) {
        this.playerVisuals.rightArmPivot.rotation.x = -1.6 + Math.sin(this.meleeSwingTimer * 24) * 1.1;
        this.playerVisuals.rightForearmPivot.rotation.x = -0.35;
      } else if (this.activeWeapon !== 'lathi' && (this.isAiming || this.fireCooldown > 0)) {
        this.playerVisuals.rightArmPivot.rotation.x = -Math.PI * 0.44;
        this.playerVisuals.rightForearmPivot.rotation.x = -0.22;
      } else {
        this.playerVisuals.rightArmPivot.rotation.x = swing * (sprinting ? 0.88 : 0.65);
        this.playerVisuals.rightForearmPivot.rotation.x =
          this.activeWeapon === 'ak47' || this.activeWeapon === 'rpg' ? -0.58 : horizSpeed > 0.35 ? -0.42 : -0.16;
      }
    }

    (Object.keys(this.playerVisuals.weaponMeshes) as WeaponId[]).forEach((k) => {
      this.playerVisuals.weaponMeshes[k].visible = !inWater && k === this.activeWeapon;
    });
    this.playerVisuals.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerVisuals.root.rotation.order = 'YXZ';
    this.playerVisuals.root.rotation.y = this.playerYaw;
    this.playerVisuals.root.rotation.x = THREE.MathUtils.damp(
      this.playerVisuals.root.rotation.x,
      sprinting && this.playerGrounded ? 0.13 : 0,
      12,
      dt,
    );
    this.playerVisuals.contactShadow.visible = !inWater && this.playerY < 1.2;
    this.playerVisuals.contactShadow.position.y = Math.max(0.025, 0.025 - this.playerY);
  }

  private resetPlayerRiderPose(): void {
    this.playerVisuals.root.visible = true;
    this.playerVisuals.contactShadow.visible = true;
    if (this.playerVisuals.riderHelmet) this.playerVisuals.riderHelmet.visible = false;
    if (this.playerVisuals.deliveryPack) this.playerVisuals.deliveryPack.visible = false;
    this.playerVisuals.shirtMat.color.setHex(0x262932);
    this.playerVisuals.root.rotation.order = 'YXZ';
    this.playerVisuals.root.rotation.set(0, this.playerYaw, 0);
    this.playerVisuals.head.rotation.set(0, 0, 0);
    this.playerVisuals.leftArmPivot.rotation.set(0, 0, 0);
    this.playerVisuals.rightArmPivot.rotation.set(0, 0, 0);
    this.playerVisuals.leftForearmPivot.rotation.set(-0.18, 0, 0);
    this.playerVisuals.rightForearmPivot.rotation.set(-0.18, 0, 0);
    this.playerVisuals.leftLegPivot.rotation.set(0, 0, 0);
    this.playerVisuals.rightLegPivot.rotation.set(0, 0, 0);
    this.playerVisuals.leftShinPivot.rotation.set(0, 0, 0);
    this.playerVisuals.rightShinPivot.rotation.set(0, 0, 0);
    this.syncPlayerWeaponVisual();
  }

  private syncMotorcycleRider(dt: number, snapImmediate = false): void {
    const v = this.activeVehicle;
    if (!v || v.kind !== 'bullet') return;

    this.playerVisuals.root.visible = true;
    this.playerVisuals.contactShadow.visible = false;
    if (this.playerVisuals.riderHelmet) this.playerVisuals.riderHelmet.visible = true;
    if (this.playerVisuals.deliveryPack) this.playerVisuals.deliveryPack.visible = true;
    this.playerVisuals.shirtMat.color.setHex(0xe8ad1c);
    (Object.keys(this.playerVisuals.weaponMeshes) as WeaponId[]).forEach((k) => {
      this.playerVisuals.weaponMeshes[k].visible = false;
    });

    v.visuals.root.updateMatrixWorld(true);
    _v1.set(0, -0.05, -0.18).applyMatrix4(v.visuals.chassis.matrixWorld);
    this.playerVisuals.root.position.copy(_v1);

    v.visuals.chassis.getWorldQuaternion(_chassisQuat);
    _riderLeanQuat.setFromAxisAngle(_xAxis, 0.24);
    this.playerVisuals.root.quaternion.copy(_chassisQuat).multiply(_riderLeanQuat);

    const speed = Math.hypot(v.vx, v.vz);
    const parked = speed < 1.35;
    const targetLeftLegX = parked ? -0.44 : -0.98;
    const targetLeftLegZ = parked ? -0.34 : -0.26;

    if (snapImmediate) {
      this.playerVisuals.leftLegPivot.rotation.set(targetLeftLegX, 0, targetLeftLegZ);
    } else {
      this.playerVisuals.leftLegPivot.rotation.x = THREE.MathUtils.damp(
        this.playerVisuals.leftLegPivot.rotation.x,
        targetLeftLegX,
        10,
        dt,
      );
      this.playerVisuals.leftLegPivot.rotation.z = THREE.MathUtils.damp(
        this.playerVisuals.leftLegPivot.rotation.z,
        targetLeftLegZ,
        10,
        dt,
      );
    }
    this.playerVisuals.rightLegPivot.rotation.set(-0.98, 0, 0.26);
    this.playerVisuals.leftShinPivot.rotation.set(parked ? 0.35 : 1.05, 0, 0);
    this.playerVisuals.rightShinPivot.rotation.set(1.05, 0, 0);
    this.playerVisuals.leftArmPivot.rotation.set(-1.12, 0, -0.16);
    this.playerVisuals.rightArmPivot.rotation.set(-1.12, 0, 0.16);
    this.playerVisuals.leftForearmPivot.rotation.set(-0.38, 0, 0);
    this.playerVisuals.rightForearmPivot.rotation.set(-0.38, 0, 0);
    this.playerVisuals.head.rotation.set(-0.18, v.steerAngle * 0.45, 0);
  }

  private handleVehicleEnterExit(): void {
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      if (v.cfg.domain === 'water') {
        // Step onto nearby dock if moored, else promenade or swim beside boat
        let steppedOnDock = false;
        for (const dock of this.city.docks) {
          if (Math.abs(v.x - dock.x) <= dock.halfW + 4.5 && v.z <= dock.zEnd + 4.5) {
            this.playerX = THREE.MathUtils.clamp(v.x, dock.x - dock.halfW + 0.8, dock.x + dock.halfW - 0.8);
            this.playerZ = THREE.MathUtils.clamp(v.z, dock.zStart + 1.2, dock.zEnd - 1.2);
            this.playerY = 0.52;
            this.playerGrounded = true;
            steppedOnDock = true;
            break;
          }
        }
        if (!steppedOnDock) {
          let steppedOnBeach = false;
          for (const b of this.city.beaches) {
            if (Math.abs(v.x - b.x) <= b.halfW + 1.5 && v.z <= b.zEnd + 7.5) {
              this.playerX = THREE.MathUtils.clamp(v.x, b.x - b.halfW + 0.8, b.x + b.halfW - 0.8);
              this.playerZ = THREE.MathUtils.clamp(b.zEnd - 3.2, b.zStart + 1.2, b.zEnd - 2.4);
              this.playerY = 0.14;
              this.playerGrounded = true;
              steppedOnBeach = true;
              break;
            }
          }
          if (!steppedOnBeach) {
            if (v.z <= 125.5) {
              this.playerX = v.x;
              this.playerZ = 115.5;
              this.playerY = 0;
              this.playerGrounded = true;
            } else {
              const sideX = Math.cos(v.yaw) * (v.cfg.halfWidth + 1.1);
              const sideZ = -Math.sin(v.yaw) * (v.cfg.halfWidth + 1.1);
              this.playerX = v.x + sideX;
              this.playerZ = v.z + sideZ;
              this.playerY = -0.5;
              this.playerGrounded = false;
            }
          }
        }
        this.playerVy = 0;
      } else {
        // Land or Air exit
        const sideX = Math.cos(v.yaw) * (v.cfg.halfWidth + 1.0);
        const sideZ = -Math.sin(v.yaw) * (v.cfg.halfWidth + 1.0);
        this.playerX = v.x + sideX;
        this.playerZ = v.z + sideZ;
        if (v.cfg.domain === 'air' && v.y > 1.8) {
          this.playerY = v.y;
          this.playerVy = -1.5;
          this.playerGrounded = false;
        } else {
          const groundFloor = this.getBeachFloorY(this.playerX, this.playerZ) ?? 0;
          this.playerY = Math.max(groundFloor, v.y);
          this.playerVy = 0;
          this.playerGrounded = this.playerY <= groundFloor + 0.12;
        }
      }
      this.playerVx = v.vx * 0.35;
      this.playerVz = v.vz * 0.35;
      this.activeVehicle = null;
      this.resetPlayerRiderPose();
      this.audio.updateEngine(false, 0);
      this.pushHudSnapshot();
      return;
    }

    const best = this.findNearestEnterableVehicle();
    if (best) {
      if (best.aiDriver !== 'none') {
        if (best.kind === 'police') this.addWantedHeat(45);
        else this.addWantedHeat(15);
        best.aiDriver = 'none';
      }
      this.activeVehicle = best;
      this.aimToggle = false;
      this.virtualAim = false;
      this.virtualFire = false;
      this.virtualSprint = false;
      this.gamepadSprint = false;
      this.isSprinting = false;
      this.isAiming = false;
      if (best.kind === 'bullet') {
        this.syncMotorcycleRider(1, true);
      } else {
        this.playerVisuals.root.visible = false;
      }
      this.isReloading = false;
      this.audio.playIndianHorn(best.kind);
      this.pushHudSnapshot();
    }
  }

  private stepPlayerDriving(dt: number): void {
    const v = this.activeVehicle!;
    if (v.destroyed) {
      this.handleVehicleEnterExit();
      return;
    }
    const kbThrottle =
      (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp') ? 1 : 0) -
      (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown') ? 1 : 0);
    const kbSteer =
      (this.heldKeys.has('KeyA') ? 1 : 0) - (this.heldKeys.has('KeyD') ? 1 : 0);
    const throttle = THREE.MathUtils.clamp(kbThrottle + this.virtualDriveThrottle, -1, 1);
    const steerInput = THREE.MathUtils.clamp(kbSteer + this.virtualDriveSteer, -1, 1);
    const handbrake = this.heldKeys.has('Space') || this.virtualHandbrake;
    const kbClimb =
      (this.heldKeys.has('Space') ? 1 : 0) -
      (this.heldKeys.has('ShiftLeft') ||
      this.heldKeys.has('ShiftRight') ||
      this.heldKeys.has('KeyQ') ||
      this.heldKeys.has('KeyC')
        ? 1
        : 0);
    const climbInput = THREE.MathUtils.clamp(kbClimb + this.virtualClimb, -1, 1);

    if (v.cfg.domain === 'air') {
      this.applyAirVehicleControls(v, throttle, steerInput, climbInput, dt);
    } else if (v.cfg.domain === 'water') {
      this.applyBoatControls(v, throttle, steerInput, dt);
    } else {
      this.applyVehicleControls(v, throttle, steerInput, handbrake, dt);
    }
    this.playerX = v.x;
    this.playerY = v.y;
    this.playerZ = v.z;
    const speedAbs = Math.hypot(v.vx, v.vz, v.vy * 0.5);
    this.audio.updateEngine(true, speedAbs, v.kind);
  }

  private applyAirVehicleControls(
    v: VehicleEntity,
    throttle: number,
    steerInput: number,
    climbInput: number,
    dt: number,
  ): void {
    const cfg = v.cfg;
    const isPlayerVeh = v === this.activeVehicle;
    const speedMult = (isPlayerVeh && this.activeCheats.has('chetak') ? 1.5 : 1) * (isPlayerVeh ? this.getStoryVehicleSpeedMult() : 1);
    const accelMult = (isPlayerVeh && this.activeCheats.has('chetak') ? 1.5 : 1) * (isPlayerVeh ? this.getStoryVehicleAccelMult() : 1);
    const maxSpd = cfg.maxSpeed * speedMult;
    const accel = cfg.accel * accelMult;
    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);
    const rightX = Math.cos(v.yaw);
    const rightZ = -Math.sin(v.yaw);

    let vForward = v.vx * fwdX + v.vz * fwdZ;
    let vLateral = v.vx * rightX + v.vz * rightZ;

    if (v.kind === 'helicopter') {
      v.rotorSpeed = THREE.MathUtils.damp(v.rotorSpeed, 28, 3.2, dt);

      if (throttle > 0) {
        vForward += accel * throttle * dt;
      } else if (throttle < 0) {
        vForward += accel * 0.85 * throttle * dt;
      } else {
        vForward = THREE.MathUtils.damp(vForward, 0, 1.8, dt);
      }
      vForward = THREE.MathUtils.clamp(vForward, -cfg.reverseSpeed, maxSpd);

      v.yaw += steerInput * cfg.turnRate * dt;
      vLateral = THREE.MathUtils.damp(vLateral, 0, cfg.grip, dt);

      let targetVy = 0;
      if (climbInput > 0) {
        targetVy = 14.5 * climbInput;
      } else if (climbInput < 0) {
        targetVy = 12.5 * climbInput;
      } else if (throttle > 0.25 && v.y < 3.2) {
        // Gentle auto-hover lift on throttle from ground
        targetVy = 4.2;
      }
      v.vy = THREE.MathUtils.damp(v.vy, targetVy, 5.5, dt);

      v.pitchAngle = THREE.MathUtils.damp(v.pitchAngle, throttle * cfg.pitchFactor, 6, dt);
      v.rollAngle = THREE.MathUtils.damp(v.rollAngle, -steerInput * cfg.rollFactor, 6, dt);
    } else {
      // Pushpak Air Cruiser (Fixed-Wing Plane)
      if (throttle > 0) {
        vForward += accel * throttle * dt;
      } else if (throttle < 0) {
        vForward -= cfg.brakeDecel * dt;
      } else if (v.y > 0.5) {
        // Maintain gentle glide cruise airspeed aloft
        vForward = THREE.MathUtils.damp(vForward, 26, 0.45, dt);
      } else {
        vForward = THREE.MathUtils.damp(vForward, 0, 1.1, dt);
      }
      const minPlaneSpd = v.y > 0.5 ? 14 : -cfg.reverseSpeed;
      vForward = THREE.MathUtils.clamp(vForward, minPlaneSpd, maxSpd);

      v.rotorSpeed = THREE.MathUtils.damp(
        v.rotorSpeed,
        24 + Math.max(0, vForward) * 0.65,
        4.5,
        dt,
      );

      const steerScale = v.y > 0.5 ? 0.95 : Math.min(1, Math.abs(vForward) / 6.0);
      const dirSign = vForward >= -0.2 ? 1 : -1;
      v.yaw += steerInput * cfg.turnRate * steerScale * dirSign * dt;
      vLateral = THREE.MathUtils.damp(vLateral, 0, cfg.grip, dt);

      const airSpeed = Math.max(0, vForward);
      let targetVy = 0;
      if (climbInput > 0) {
        if (airSpeed > 15) {
          targetVy = 15.5 * Math.min(1, (airSpeed - 12) / 14);
        } else if (v.y > 0.5) {
          targetVy = -2.5;
        }
      } else if (climbInput < 0) {
        targetVy = v.y > 0.2 ? -14.0 : 0;
      } else if (v.y < 0.25 && airSpeed > 28 && throttle > 0.3) {
        // Automatic liftoff once fast enough down the runway
        targetVy = 4.6;
      } else if (v.y > 0.25 && airSpeed < 13) {
        targetVy = -5.2;
      }
      v.vy = THREE.MathUtils.damp(v.vy, targetVy, 4.2, dt);

      const speedRatio = Math.min(1, airSpeed / 18);
      const targetPitch = THREE.MathUtils.clamp(-v.vy * 0.028, -0.38, 0.34);
      const targetRoll = -steerInput * cfg.rollFactor * speedRatio;
      v.pitchAngle = THREE.MathUtils.damp(v.pitchAngle, targetPitch, 6, dt);
      v.rollAngle = THREE.MathUtils.damp(v.rollAngle, targetRoll, 6, dt);
      v.wheelSpin += v.y < 0.25 ? vForward * dt * 2.4 : 0;
    }

    const newFwdX = Math.sin(v.yaw);
    const newFwdZ = Math.cos(v.yaw);
    const newRightX = Math.cos(v.yaw);
    const newRightZ = -Math.sin(v.yaw);
    v.vx = newFwdX * vForward + newRightX * vLateral;
    v.vz = newFwdZ * vForward + newRightZ * vLateral;
  }

  private applyBoatControls(
    v: VehicleEntity,
    throttle: number,
    steerInput: number,
    dt: number,
  ): void {
    const cfg = v.cfg;
    const isPlayerVeh = v === this.activeVehicle;
    const speedMult = (isPlayerVeh && this.activeCheats.has('chetak') ? 1.5 : 1) * (isPlayerVeh ? this.getStoryVehicleSpeedMult() : 1);
    const accelMult = (isPlayerVeh && this.activeCheats.has('chetak') ? 1.5 : 1) * (isPlayerVeh ? this.getStoryVehicleAccelMult() : 1);
    const maxSpd = cfg.maxSpeed * speedMult;
    const accel = cfg.accel * accelMult;
    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);
    const rightX = Math.cos(v.yaw);
    const rightZ = -Math.sin(v.yaw);

    let vForward = v.vx * fwdX + v.vz * fwdZ;
    let vLateral = v.vx * rightX + v.vz * rightZ;

    if (throttle > 0) {
      vForward += accel * throttle * dt;
    } else if (throttle < 0) {
      if (vForward > 0.8) vForward -= cfg.brakeDecel * dt;
      else vForward += accel * 0.7 * throttle * dt;
    } else {
      vForward = THREE.MathUtils.damp(vForward, 0, 1.35, dt);
    }
    vForward = THREE.MathUtils.clamp(vForward, -cfg.reverseSpeed, maxSpd);

    const speedRatio = Math.min(1, Math.abs(vForward) / 5.5 + 0.22);
    const dirSign = vForward >= -0.2 ? 1 : -1;
    v.yaw += steerInput * cfg.turnRate * speedRatio * dirSign * dt;
    vLateral = THREE.MathUtils.damp(vLateral, 0, cfg.grip, dt);

    const newFwdX = Math.sin(v.yaw);
    const newFwdZ = Math.cos(v.yaw);
    const newRightX = Math.cos(v.yaw);
    const newRightZ = -Math.sin(v.yaw);
    v.vx = newFwdX * vForward + newRightX * vLateral;
    v.vz = newFwdZ * vForward + newRightZ * vLateral;

    v.pitchAngle = THREE.MathUtils.damp(v.pitchAngle, -throttle * cfg.pitchFactor, 6, dt);
    v.rollAngle = THREE.MathUtils.damp(v.rollAngle, -steerInput * cfg.rollFactor * speedRatio, 6, dt);
  }

  private applyVehicleControls(
    v: VehicleEntity,
    throttle: number,
    steerInput: number,
    handbrake: boolean,
    dt: number,
  ): void {
    const cfg = v.cfg;
    const isPlayerVeh = v === this.activeVehicle;
    const speedMult = (isPlayerVeh && this.activeCheats.has('chetak') ? 1.5 : 1) * (isPlayerVeh ? this.getStoryVehicleSpeedMult() : 1);
    const accelMult = (isPlayerVeh && this.activeCheats.has('chetak') ? 1.5 : 1) * (isPlayerVeh ? this.getStoryVehicleAccelMult() : 1);
    const maxSpd = cfg.maxSpeed * speedMult;
    const accel = cfg.accel * accelMult;
    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);
    const rightX = Math.cos(v.yaw);
    const rightZ = -Math.sin(v.yaw);

    let vForward = v.vx * fwdX + v.vz * fwdZ;
    let vLateral = v.vx * rightX + v.vz * rightZ;

    // Acceleration / Braking
    if (throttle > 0) {
      vForward += accel * throttle * dt;
    } else if (throttle < 0) {
      if (vForward > 0.8) vForward -= cfg.brakeDecel * dt;
      else vForward += accel * 0.7 * throttle * dt;
    } else {
      vForward = THREE.MathUtils.damp(vForward, 0, 1.6, dt);
    }

    if (handbrake) {
      vForward = THREE.MathUtils.damp(vForward, 0, 3.2, dt);
    }

    vForward = THREE.MathUtils.clamp(vForward, -cfg.reverseSpeed, maxSpd);

    // Steering scales smoothly with forward speed
    const speedRatio = Math.min(1, Math.abs(vForward) / 8.0);
    const dirSign = vForward >= -0.2 ? 1 : -1;
    const targetSteer = steerInput * 0.42;
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, targetSteer, 12, dt);
    v.yaw += steerInput * cfg.turnRate * speedRatio * dirSign * dt;

    // Lateral tire grip (GTA IV weighty body slide)
    const activeGrip = handbrake ? cfg.driftGrip : cfg.grip;
    const prevLat = vLateral;
    vLateral = THREE.MathUtils.damp(vLateral, 0, activeGrip, dt);

    if (v === this.activeVehicle && Math.abs(prevLat) > 5.5 && Math.abs(vForward) > 8) {
      if (Math.random() < 0.32) {
        this.audio.playScreech();
        this.spawnParticles(v.x - fwdX * 1.4, 0.15, v.z - fwdZ * 1.4, 1, 'smoke');
      }
    }

    // Reconstruct world velocity
    const newFwdX = Math.sin(v.yaw);
    const newFwdZ = Math.cos(v.yaw);
    const newRightX = Math.cos(v.yaw);
    const newRightZ = -Math.sin(v.yaw);
    v.vx = newFwdX * vForward + newRightX * vLateral;
    v.vz = newFwdZ * vForward + newRightZ * vLateral;

    // Brake light glow
    v.visuals.brakelightMat.emissiveIntensity =
      throttle < 0 || handbrake ? 2.4 : 0.65;

    // Suspension pitch & roll spring physics
    const targetPitch = -throttle * cfg.pitchFactor;
    const targetRoll =
      v.kind === 'bullet'
        ? -steerInput * cfg.rollFactor * speedRatio
        : steerInput * cfg.rollFactor * speedRatio * (Math.abs(vForward) / cfg.maxSpeed + 0.3);
    v.pitchAngle = THREE.MathUtils.damp(v.pitchAngle, targetPitch, 8, dt);
    v.rollAngle = THREE.MathUtils.damp(v.rollAngle, targetRoll, 9, dt);
    v.wheelSpin += vForward * dt * 2.6;
  }

  private stepVehicles(dt: number): void {
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];

      // AI Driver logic (Traffic or Police pursuit)
      if (v.aiDriver === 'traffic' && !v.destroyed) {
        this.stepTrafficAi(v, dt);
      } else if (v.aiDriver === 'police' && !v.destroyed) {
        this.stepPoliceVehicleAi(v, dt);
      } else if (v !== this.activeVehicle) {
        const dampRate = v.cfg.domain === 'air' ? 2.0 : 4.5;
        v.vx = THREE.MathUtils.damp(v.vx, 0, dampRate, dt);
        v.vz = THREE.MathUtils.damp(v.vz, 0, dampRate, dt);
        if (v.cfg.domain === 'air') {
          v.rotorSpeed = THREE.MathUtils.damp(v.rotorSpeed, 0, 1.5, dt);
          if (v.y > 0) {
            v.vy = Math.max(-7.5, v.vy - 9 * dt);
          }
          v.pitchAngle = THREE.MathUtils.damp(v.pitchAngle, 0, 4, dt);
          v.rollAngle = THREE.MathUtils.damp(v.rollAngle, 0, 4, dt);
        }
      }

      // Integrate horizontal position
      v.x += v.vx * dt;
      v.z += v.vz * dt;

      if (v.cfg.domain === 'water') {
        // Gentle sea wave bobbing + boat wake spray
        const targetWaveY = -0.25 + Math.sin(this.elapsed * 2.2 + v.x * 0.09) * 0.09;
        v.y = THREE.MathUtils.damp(v.y, targetWaveY, 8, dt);
        v.vy = 0;
        const boatSpd = Math.hypot(v.vx, v.vz);
        if (boatSpd > 5.0 && Math.random() < 0.45) {
          this.spawnParticles(
            v.x - Math.sin(v.yaw) * 2.5,
            0.12,
            v.z - Math.cos(v.yaw) * 2.5,
            1,
            'smoke',
          );
        }
        if (v.visuals.propeller) {
          v.visuals.propeller.rotation.z += boatSpd * dt * 2.6;
        }
      } else if (v.cfg.domain === 'air') {
        v.y = THREE.MathUtils.clamp(v.y + v.vy * dt, 0, 150);
        if (v.y <= 0) {
          v.y = 0;
          if (v.vy < 0) v.vy = 0;
          // Heavy friction if plane/chopper sets down on ocean water
          if (v.z > 119) {
            v.vx = THREE.MathUtils.damp(v.vx, 0, 5, dt);
            v.vz = THREE.MathUtils.damp(v.vz, 0, 5, dt);
          }
        }
        if (v.visuals.mainRotor) {
          v.visuals.mainRotor.rotation.y += v.rotorSpeed * dt;
        }
        if (v.visuals.tailRotor) {
          v.visuals.tailRotor.rotation.x += v.rotorSpeed * 1.9 * dt;
        }
        if (v.visuals.propeller) {
          v.visuals.propeller.rotation.z += v.rotorSpeed * dt;
        }
      } else {
        // Speed breaker bump impulse (land vehicles only)
        for (const sb of this.city.speedBreakers) {
          if (Math.abs(v.x - sb.x) < sb.halfW + 0.5 && Math.abs(v.z - sb.z) < sb.halfD + 0.5) {
            const spd = Math.hypot(v.vx, v.vz);
            if (spd > 5 && v.y <= 0.05) {
              v.vy = Math.min(3.2, spd * 0.14);
              v.suspVel = -4.0;
            }
          }
        }

        // Vertical & Suspension Spring (supports beach sand height)
        const landFloorY = this.getBeachFloorY(v.x, v.z) ?? 0;
        v.vy -= 22 * dt;
        v.y += v.vy * dt;
        if (v.y < landFloorY) {
          if (v.vy < -2.2) v.suspVel += v.vy * 0.45;
          v.y = landFloorY;
          v.vy = 0;
        }
        const springForce = -v.cfg.suspensionStiffness * v.suspOffset - 7.5 * v.suspVel;
        v.suspVel += springForce * dt;
        v.suspOffset = THREE.MathUtils.clamp(v.suspOffset + v.suspVel * dt, -0.18, 0.18);
      }

      // Domain-Aware World & Building Collision
      const colRadius = v.cfg.halfWidth + 0.35;
      const beforeVx = v.vx;
      const beforeVz = v.vz;
      if (v.cfg.domain === 'water') {
        let hitWaterEdge = false;
        let wnx = 0;
        let wnz = 0;
        if (v.z < 123.5) { v.z = 123.5; hitWaterEdge = true; wnz = 1; }
        if (v.z > 760) { v.z = 760; hitWaterEdge = true; wnz = -1; }
        if (v.x < this.city.worldMinX + 6) { v.x = this.city.worldMinX + 6; hitWaterEdge = true; wnx = 1; }
        if (v.x > this.city.worldMaxX - 6) { v.x = this.city.worldMaxX - 6; hitWaterEdge = true; wnx = -1; }

        // Bounce cleanly off wooden boat docks
        for (const dock of this.city.docks) {
          const halfW = dock.halfW + colRadius;
          if (v.z < dock.zEnd + colRadius && v.z > dock.zStart - colRadius && Math.abs(v.x - dock.x) < halfW) {
            const dx = v.x - dock.x;
            if (v.z > dock.zEnd - 1.2 && Math.abs(dx) < dock.halfW) {
              v.z = dock.zEnd + colRadius;
              wnz = 1;
            } else {
              const s = dx >= 0 ? 1 : -1;
              v.x = dock.x + s * halfW;
              wnx = s;
            }
            hitWaterEdge = true;
          }
        }
        // Bounce cleanly off sandy beaches so boats never drive into sunbathers
        for (const b of this.city.beaches) {
          const halfW = b.halfW + colRadius;
          if (v.z < b.zEnd + colRadius && v.z > b.zStart - colRadius && Math.abs(v.x - b.x) < halfW) {
            const dx = v.x - b.x;
            if (v.z > b.zEnd - 1.4 || Math.abs(dx) < b.halfW - 1.2) {
              v.z = b.zEnd + colRadius;
              wnz = 1;
            } else {
              const s = dx >= 0 ? 1 : -1;
              v.x = b.x + s * halfW;
              wnx = s;
            }
            hitWaterEdge = true;
          }
        }
        if (this.cityId === 'ahmedabad' && Math.abs(v.x) < 4.5 + colRadius && v.z < 150) {
          const s = v.x >= 0 ? 1 : -1;
          v.x = s * (4.5 + colRadius);
          wnx = s;
          hitWaterEdge = true;
        }
        if (hitWaterEdge) {
          const impactSpeed = Math.hypot(beforeVx, beforeVz);
          v.vx = wnx !== 0 ? -beforeVx * 0.35 : v.vx * 0.82;
          v.vz = wnz !== 0 ? -beforeVz * 0.35 : v.vz * 0.82;
          if (impactSpeed > 7) this.onVehicleImpact(v, impactSpeed);
        }
      } else {
        const allowAirSea = v.cfg.domain === 'air' && v.y > 0.6;
        const allowBeaches = v === this.activeVehicle && v.cfg.domain === 'land';
        const res = this.resolveCircleWorldCollision(
          v.x,
          v.z,
          colRadius,
          allowAirSea,
          v.y,
          allowBeaches,
        );
        if (res.hit) {
          v.x = res.x;
          v.z = res.z;
          const impactSpeed = Math.hypot(beforeVx, beforeVz);
          v.vx = res.nx !== 0 ? -beforeVx * 0.35 : v.vx * 0.75;
          v.vz = res.nz !== 0 ? -beforeVz * 0.35 : v.vz * 0.75;
          if (impactSpeed > 7) {
            this.onVehicleImpact(v, impactSpeed);
          }
        }
      }

      // Vehicle-to-Vehicle Collisions (skip if separated vertically by altitude)
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const o = this.vehicles[j];
        if (Math.abs(o.y - v.y) > 2.8) continue;
        const dx = o.x - v.x;
        const dz = o.z - v.z;
        const dist = Math.hypot(dx, dz);
        const minDist = v.cfg.halfWidth + o.cfg.halfWidth + 0.55;
        if (dist > 0.001 && dist < minDist) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (minDist - dist) * 0.5;
          v.x -= nx * overlap;
          v.z -= nz * overlap;
          o.x += nx * overlap;
          o.z += nz * overlap;

          const relVx = v.vx - o.vx;
          const relVz = v.vz - o.vz;
          const relNormal = relVx * nx + relVz * nz;
          if (relNormal > 0) {
            const totalMass = v.cfg.mass + o.cfg.mass;
            const impulse = (1.35 * relNormal) / totalMass;
            v.vx -= impulse * o.cfg.mass * nx;
            v.vz -= impulse * o.cfg.mass * nz;
            o.vx += impulse * v.cfg.mass * nx;
            o.vz += impulse * v.cfg.mass * nz;
            if (relNormal > 6.5) {
              this.onVehicleImpact(v, relNormal * 0.7);
              this.onVehicleImpact(o, relNormal * 0.7);
              const playerInV = v === this.activeVehicle && o.kind === 'police';
              const playerInO = o === this.activeVehicle && v.kind === 'police';
              if ((playerInV || playerInO) && relNormal > 8.5) {
                const playerCar = this.activeVehicle;
                const playerSpeed = playerCar ? Math.hypot(playerCar.vx, playerCar.vz) : 0;
                if (this.wantedLevel === 0 || playerSpeed > 8.5) {
                  this.addWantedHeat(18);
                }
              }
            }
          }
        }
      }

      // Damaged Smoke & Burnout
      if (!v.destroyed && v.hp < v.cfg.maxHp * 0.35 && Math.random() < 0.28) {
        this.spawnParticles(v.x, v.y + 1.1, v.z, 1, 'smoke');
      }
      if (v.hp <= 0 && !v.destroyed) {
        v.destroyed = true;
        this.triggerExplosion(v.x, v.y + 0.8, v.z, 9.5, 110, v === this.activeVehicle || v.lastHitByPlayer);
      }

      // Sync 3D Visuals
      v.visuals.root.position.set(v.x, v.y, v.z);
      v.visuals.root.rotation.y = v.yaw;
      v.visuals.chassis.position.y = v.suspOffset;
      v.visuals.chassis.rotation.x = v.pitchAngle;
      v.visuals.chassis.rotation.z = v.rollAngle;
      if (v.visuals.contactShadow) {
        v.visuals.contactShadow.visible = v.y < 1.2 && v.cfg.domain !== 'water';
      }

      for (const fp of v.visuals.frontSteerPivots) {
        fp.rotation.y = v.steerAngle;
      }
      for (const w of v.visuals.wheels) {
        w.rotation.x = v.wheelSpin;
      }

      // Police flashing lightbar
      if (v.visuals.policeLightRed && v.visuals.policeLightBlue) {
        const flash = Math.floor(this.elapsed * 9) % 2 === 0;
        const activeSirens = v.aiDriver === 'police' || v === this.activeVehicle;
        v.visuals.policeLightRed.emissiveIntensity = activeSirens && flash ? 3.5 : 0.2;
        v.visuals.policeLightBlue.emissiveIntensity = activeSirens && !flash ? 3.5 : 0.2;
      }
    }
  }

  private stepTrafficAi(v: VehicleEntity, dt: number): void {
    const targetX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const targetZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    const rx = this.city.roadCoordsX;
    const rz = this.city.roadCoordsZ;

    // Recycle ambient traffic across the multi-kilometer city around the active player
    if (!v.isStoryTarget && Math.hypot(targetX - v.x, targetZ - v.z) > 340) {
      const candX = rx[Math.floor(Math.random() * rx.length)];
      const candZ = rz[Math.floor(Math.random() * rz.length)];
      const onX = Math.random() > 0.5;
      const offset = (Math.random() > 0.5 ? 1 : -1) * (95 + Math.random() * 105);
      const spawnX = THREE.MathUtils.clamp(
        onX ? targetX + offset : candX + (Math.random() > 0.5 ? 3.2 : -3.2),
        this.city.worldMinX + 20,
        this.city.worldMaxX - 20,
      );
      const spawnZ = THREE.MathUtils.clamp(
        onX ? candZ + (Math.random() > 0.5 ? 3.2 : -3.2) : targetZ + offset,
        this.city.worldMinZ + 20,
        108,
      );
      const inAirport = spawnX > 114 && spawnX < 256 && spawnZ > -555;
      if (
        !inAirport &&
        !this.isPointBlockedByBuilding(spawnX, spawnZ, 2.5) &&
        !this.vehicles.some((ov) => ov !== v && Math.hypot(ov.x - spawnX, ov.z - spawnZ) < 12)
      ) {
        v.x = spawnX;
        v.z = spawnZ;
        v.vx = 0;
        v.vz = 0;
        v.aiTargetX = spawnX + (onX ? Math.sign(offset) * 80 : 0);
        v.aiTargetZ = spawnZ + (onX ? 0 : Math.sign(offset) * 80);
        return;
      }
    }

    const dx = v.aiTargetX - v.x;
    const dz = v.aiTargetZ - v.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 6) {
      // Pick next intersection road lane along active city's X/Z street axes
      const axisX = Math.random() > 0.5;
      if (axisX) {
        v.aiTargetX = rx[Math.floor(Math.random() * rx.length)] + (Math.random() > 0.5 ? 3.2 : -3.2);
        v.aiTargetZ = v.z;
      } else {
        v.aiTargetZ = rz[Math.floor(Math.random() * rz.length)] + (Math.random() > 0.5 ? 3.2 : -3.2);
        v.aiTargetX = v.x;
      }
    }

    const desiredYaw = Math.atan2(dx, dz);
    const diff = this.normalizeAngle(desiredYaw - v.yaw);
    const steer = THREE.MathUtils.clamp(diff * 1.4, -1, 1);

    // Slow down if player or another vehicle is directly ahead
    const playerDist = Math.hypot(targetX - v.x, targetZ - v.z);
    const throttle = playerDist < 9 ? 0 : 0.45;
    this.applyVehicleControls(v, throttle, steer, false, dt);
  }

  private stepPoliceVehicleAi(v: VehicleEntity, dt: number): void {
    if (this.wantedLevel <= 0) {
      v.aiDriver = 'traffic';
      v.aiStuckTimer = 0;
      v.aiReverseTimer = 0;
      return;
    }

    const targetX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const targetZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    const targetVx = this.activeVehicle ? this.activeVehicle.vx : this.playerVx;
    const targetVz = this.activeVehicle ? this.activeVehicle.vz : this.playerVz;

    const dxRaw = targetX - v.x;
    const dzRaw = targetZ - v.z;
    const dist = Math.hypot(dxRaw, dzRaw);

    if (this.activeShop) {
      // Hold perimeter outside shop while player is browsing
      const holdThrottle = dist > 16 ? 0.45 : -0.2;
      const desiredYaw = Math.atan2(dxRaw, dzRaw);
      const steer = THREE.MathUtils.clamp(this.normalizeAngle(desiredYaw - v.yaw) * 1.4, -1, 1);
      this.applyVehicleControls(v, holdThrottle, steer, false, dt);
      return;
    }

    // Predictive intercept point based on player velocity
    const leadTime = Math.min(1.3, dist / 26);
    const interceptX = THREE.MathUtils.clamp(
      targetX + targetVx * leadTime,
      this.city.worldMinX + 12,
      this.city.worldMaxX - 12,
    );
    const interceptZ = THREE.MathUtils.clamp(
      targetZ + targetVz * leadTime,
      this.city.worldMinZ + 12,
      108,
    );

    // Road-grid routing when city blocks obstruct direct line-of-sight
    let navX = interceptX;
    let navZ = interceptZ;
    const hasLos = dist < 44 && this.hasLineOfSight(v.x, v.z, targetX, targetZ);
    if (!hasLos && dist > 18) {
      const nearRoadX = this.findNearestRoadCoord(v.x, 'x');
      const nearRoadZ = this.findNearestRoadCoord(v.z, 'z');
      const targetRoadX = this.findNearestRoadCoord(interceptX, 'x');
      const targetRoadZ = this.findNearestRoadCoord(interceptZ, 'z');

      const onRoadX = Math.abs(v.x - nearRoadX) < 7.5;
      const onRoadZ = Math.abs(v.z - nearRoadZ) < 7.5;

      if (onRoadX && (!onRoadZ || Math.abs(v.z - targetRoadZ) > 10)) {
        // Drive along current North-South avenue toward cross-street
        navX = nearRoadX;
        navZ = nearRoadX === targetRoadX ? interceptZ : targetRoadZ;
      } else if (onRoadZ) {
        // Drive along current East-West avenue toward target's avenue
        navX = nearRoadZ === targetRoadZ ? interceptX : targetRoadX;
        navZ = nearRoadZ;
      } else {
        // Snap back onto nearest clear street axis
        if (Math.abs(v.x - nearRoadX) < Math.abs(v.z - nearRoadZ)) {
          navX = nearRoadX;
          navZ = v.z + Math.sign(interceptZ - v.z || 1) * 14;
        } else {
          navX = v.x + Math.sign(interceptX - v.x || 1) * 14;
          navZ = nearRoadZ;
        }
      }
    }

    const dx = navX - v.x;
    const dz = navZ - v.z;
    let desiredYaw = Math.atan2(dx, dz);

    // Forward obstacle whiskers so cruisers steer cleanly around corners & walls
    const speed = Math.hypot(v.vx, v.vz);
    const probeDist = 5.5 + Math.min(5.0, speed * 0.35);
    const frontBlocked = this.isPointBlockedByBuilding(
      v.x + Math.sin(v.yaw) * probeDist,
      v.z + Math.cos(v.yaw) * probeDist,
      1.6,
    );
    if (frontBlocked) {
      const leftAngle = v.yaw + 0.55;
      const rightAngle = v.yaw - 0.55;
      const leftBlocked = this.isPointBlockedByBuilding(
        v.x + Math.sin(leftAngle) * probeDist,
        v.z + Math.cos(leftAngle) * probeDist,
        1.5,
      );
      const rightBlocked = this.isPointBlockedByBuilding(
        v.x + Math.sin(rightAngle) * probeDist,
        v.z + Math.cos(rightAngle) * probeDist,
        1.5,
      );
      if (!leftBlocked && rightBlocked) desiredYaw = leftAngle;
      else if (!rightBlocked && leftBlocked) desiredYaw = rightAngle;
      else desiredYaw = v.yaw + (this.normalizeAngle(desiredYaw - v.yaw) >= 0 ? 0.95 : -0.95);
    }

    // Automatic unstuck reverse-and-turn maneuver if pinned against a wall or wreck
    if (v.aiReverseTimer > 0) {
      v.aiReverseTimer -= dt;
      const diffRev = this.normalizeAngle(desiredYaw - v.yaw);
      const revSteer = diffRev >= 0 ? -0.9 : 0.9;
      this.applyVehicleControls(v, -0.85, revSteer, false, dt);
      return;
    }

    if (speed < 1.8 && dist > 12) {
      v.aiStuckTimer += dt;
      if (v.aiStuckTimer > 1.05) {
        v.aiReverseTimer = 0.95;
        v.aiStuckTimer = 0;
        return;
      }
    } else {
      v.aiStuckTimer = Math.max(0, v.aiStuckTimer - dt * 1.5);
    }

    const diff = this.normalizeAngle(desiredYaw - v.yaw);
    const steer = THREE.MathUtils.clamp(diff * 1.85, -1, 1);
    const cornerBrake = Math.abs(diff) > 1.05 ? 0.45 : Math.min(1, 0.78 + this.wantedLevel * 0.06);
    const throttle = dist > 13 ? cornerBrake : dist > 6.5 ? 0.4 : -0.25;
    this.applyVehicleControls(v, throttle, steer, Math.abs(diff) > 1.35 && speed > 10, dt);

    // Deploy tactical officer on foot when intercepting close to player
    v.aiTimer += dt;
    const maxOfficers = Math.min(6, this.wantedLevel + 2);
    if (dist < 17 && v.aiTimer > 5.5 && this.npcs.filter((n) => n.role === 'police' && n.alive).length < maxOfficers) {
      v.aiTimer = 0;
      const sideX = v.x + Math.cos(v.yaw) * 2.4;
      const sideZ = v.z - Math.sin(v.yaw) * 2.4;
      this.spawnNpc('police', sideX, sideZ);
    }
  }

  private onVehicleImpact(v: VehicleEntity, speed: number): void {
    v.hp -= speed * 2.1;
    v.suspVel -= Math.min(3.5, speed * 0.25);
    if (v === this.activeVehicle) {
      this.audio.playCrash(speed / 25);
      this.camShake = Math.min(0.65, this.camShake + speed * 0.025);
      if (speed > 18) this.hitstopTimer = 0.035;
    }
    this.spawnParticles(v.x, v.y + 0.7, v.z, 5, 'spark');
  }

  private stepNpcs(dt: number): void {
    const targetX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const targetZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    const isEco = this.getEffectiveGraphicsTier() === 'eco';

    let activeAmbientBubbles = 0;
    let aliveStreetPeds = 0;
    for (const npc of this.npcs) {
      if (npc.alive) {
        if (npc.speechTimer > 0) activeAmbientBubbles++;
        if (npc.role === 'pedestrian' && !npc.isBeachGoer) aliveStreetPeds++;
      }
    }

    // Periodically maintain healthy street pedestrian density around the player without bloating entity count
    this.npcRecycleCooldown -= dt;
    if (this.npcRecycleCooldown <= 0 && aliveStreetPeds < this.maxPedestrians) {
      this.npcRecycleCooldown = 2.4;
      const shirtColors = [0xd65f3e, 0x3b729c, 0xded4ba, 0x3a7a57, 0xb8862d, 0x7a4268, 0xc2546a, 0x2f6f78];
      const ang = Math.random() * Math.PI * 2;
      const dist = 28 + Math.random() * 24;
      const sx = THREE.MathUtils.clamp(
        targetX + Math.sin(ang) * dist,
        this.city.worldMinX + 12,
        this.city.worldMaxX - 12,
      );
      const sz = THREE.MathUtils.clamp(
        targetZ + Math.cos(ang) * dist,
        this.city.worldMinZ + 12,
        114,
      );
      if (!(sx > 114 && sx < 254 && sz > -555)) {
        this.spawnNpc(
          'pedestrian',
          sx,
          sz,
          shirtColors[Math.floor(Math.random() * shirtColors.length)],
          false,
        );
      }
    }

    const roadCoordsX = this.city.roadCoordsX;
    const roadCoordsZ = this.city.roadCoordsZ;
    const sidewalkAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const n = this.npcs[i];
      if (!n.alive) {
        n.speechText = null;
        n.speechTimer = 0;
        n.despawnTimer -= dt;
        // Ragdoll tip-over animation
        n.visuals.root.rotation.x = THREE.MathUtils.damp(n.visuals.root.rotation.x, -Math.PI / 2, 10, dt);
        n.visuals.root.position.y = Math.max(0.16, n.y + 0.16);
        if (n.despawnTimer <= 0) {
          this.scene.remove(n.visuals.root);
          n.visuals.disposeMaterials();
          this.npcs.splice(i, 1);
        }
        continue;
      }

      if (n.speechTimer > 0) {
        n.speechTimer = Math.max(0, n.speechTimer - dt);
        if (n.speechTimer === 0) n.speechText = null;
      }
      if (n.speechCooldown > 0) {
        n.speechCooldown = Math.max(0, n.speechCooldown - dt);
      }
      if (n.talkPauseTimer > 0) {
        n.talkPauseTimer = Math.max(0, n.talkPauseTimer - dt);
      }
      if (n.socialTimer > 0) {
        n.socialTimer = Math.max(0, n.socialTimer - dt);
        if (n.socialTimer === 0) n.socialPartnerId = null;
      }
      if (n.dodgeTimer > 0) {
        n.dodgeTimer = Math.max(0, n.dodgeTimer - dt);
      }
      if (n.gazeBeachTimer > 0) {
        n.gazeBeachTimer = Math.max(0, n.gazeBeachTimer - dt);
      }

      if (n.hitFlash > 0) {
        n.hitFlash -= dt;
        (n.visuals.torso.material as THREE.MeshStandardMaterial).emissive.setHex(
          n.hitFlash > 0 ? 0x661111 : 0x000000,
        );
      }

      const distToFocus = Math.hypot(targetX - n.x, targetZ - n.z);

      // Recycle far-away street pedestrians back toward the active neighborhood; cull far animation updates on tablets
      if (n.role === 'pedestrian' && !n.isBeachGoer && !n.isStoryHostile && distToFocus > 86) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 32 + Math.random() * 24;
        const rx = THREE.MathUtils.clamp(
          targetX + Math.sin(ang) * dist,
          this.city.worldMinX + 12,
          this.city.worldMaxX - 12,
        );
        const rz = THREE.MathUtils.clamp(
          targetZ + Math.cos(ang) * dist,
          this.city.worldMinZ + 12,
          114,
        );
        if (!(rx > 114 && rx < 254 && rz > -555)) {
          const safe = this.resolveCircleWorldCollision(rx, rz, 0.55, false, 0, false);
          n.x = safe.x;
          n.z = safe.z;
          n.vx = 0;
          n.vz = 0;
          n.socialPartnerId = null;
          n.socialTimer = 0;
          n.visuals.root.position.set(n.x, n.y, n.z);
        }
        continue;
      }
      if (n.role === 'pedestrian' && !n.isStoryHostile && distToFocus > (isEco ? 58 : 74)) {
        continue;
      }

      const npcFloorY = this.getBeachFloorY(n.x, n.z) ?? 0;

      if (n.role === 'pedestrian' && !n.isStoryHostile) {
        const fleeing = this.wantedLevel > 0 && distToFocus < 18;
        if (fleeing || n.dodgeTimer > 0) {
          n.socialPartnerId = null;
          n.socialTimer = 0;
          n.gazeBeachTimer = 0;
        }

        // Oncoming vehicle dodge reflex (pedestrians sidestep & hop out of fast car paths!)
        if (n.dodgeTimer <= 0 && distToFocus < 54) {
          for (let vi = 0; vi < this.vehicles.length; vi++) {
            const v = this.vehicles[vi];
            if (v.destroyed || v.cfg.domain !== 'land') continue;
            const vSpd = Math.hypot(v.vx, v.vz);
            if (vSpd < 4.2) continue;
            const toPedX = n.x - v.x;
            const toPedZ = n.z - v.z;
            const dCar = Math.hypot(toPedX, toPedZ);
            if (dCar > 13.5 || dCar < 0.2) continue;
            const nvx = v.vx / vSpd;
            const nvz = v.vz / vSpd;
            const ahead = toPedX * nvx + toPedZ * nvz;
            if (ahead > 0.5 && ahead < 13.0) {
              const cross = toPedX * nvz - toPedZ * nvx;
              if (Math.abs(cross) < v.cfg.halfWidth + 1.55) {
                const sideSign = cross >= 0 ? 1 : -1;
                n.wanderAngle = Math.atan2(nvz * sideSign, -nvx * sideSign);
                n.dodgeTimer = 0.85;
                if (n.y <= npcFloorY + 0.05) {
                  n.vy = 2.5;
                }
                if (n.speechCooldown <= 0 && distToFocus < 16) {
                  this.triggerNpcSpeech(
                    n,
                    this.generateNpcDialogue(n, 'horn'),
                    'panic',
                    2.6,
                    distToFocus < 11,
                  );
                }
                break;
              }
            }
          }
        }

        // Social 2-person street/beach conversation pairing
        let partner: NpcEntity | null = null;
        if (n.socialPartnerId !== null && n.socialTimer > 0) {
          partner = this.npcs.find((other) => other.id === n.socialPartnerId && other.alive) ?? null;
          if (!partner) {
            n.socialPartnerId = null;
            n.socialTimer = 0;
          }
        } else if (
          !fleeing &&
          n.dodgeTimer <= 0 &&
          n.talkPauseTimer <= 0 &&
          n.gazeBeachTimer <= 0 &&
          Math.random() < dt * 0.14
        ) {
          for (let j = 0; j < this.npcs.length; j++) {
            const other = this.npcs[j];
            if (
              other === n ||
              !other.alive ||
              other.role !== 'pedestrian' ||
              other.socialTimer > 0 ||
              other.dodgeTimer > 0 ||
              other.talkPauseTimer > 0
            ) {
              continue;
            }
            const sd = Math.hypot(other.x - n.x, other.z - n.z);
            if (sd > 0.9 && sd < 2.2) {
              const dur = 3.2 + Math.random() * 2.2;
              n.socialPartnerId = other.id;
              n.socialTimer = dur;
              other.socialPartnerId = n.id;
              other.socialTimer = dur;
              partner = other;
              if (
                this.phase === 'playing' &&
                !this.mapOpen &&
                !this.activeShop &&
                n.speechCooldown <= 0 &&
                distToFocus < 15 &&
                activeAmbientBubbles < 2
              ) {
                this.triggerNpcSpeech(
                  n,
                  this.generateNpcDialogue(n, 'ambient'),
                  'casual',
                  3.4,
                  distToFocus < 9,
                );
                activeAmbientBubbles++;
              }
              break;
            }
          }
        }

        if (n.talkPauseTimer > 0 && !fleeing) {
          // Pause stroll and face player politely during conversation
          n.vx = THREE.MathUtils.damp(n.vx, 0, 12, dt);
          n.vz = THREE.MathUtils.damp(n.vz, 0, 12, dt);
          n.yaw = this.dampAngle(n.yaw, Math.atan2(targetX - n.x, targetZ - n.z), 10, dt);
        } else if (partner && !fleeing && n.dodgeTimer <= 0) {
          // Face conversation partner comfortably ~1.35m apart
          n.vx = THREE.MathUtils.damp(n.vx, 0, 11, dt);
          n.vz = THREE.MathUtils.damp(n.vz, 0, 11, dt);
          n.yaw = this.dampAngle(n.yaw, Math.atan2(partner.x - n.x, partner.z - n.z), 9, dt);
        } else if (n.gazeBeachTimer > 0 && !fleeing && n.dodgeTimer <= 0) {
          // Relax on the shoreline watching the waves roll in (+Z ocean)
          n.vx = THREE.MathUtils.damp(n.vx, 0, 10, dt);
          n.vz = THREE.MathUtils.damp(n.vz, 0, 10, dt);
          n.yaw = this.dampAngle(n.yaw, 0.08 * Math.sin(n.id), 7, dt);
        } else {
          n.wanderTimer -= dt;
          if (n.wanderTimer <= 0) {
            if (n.isBeachGoer) {
              if (n.z >= 129.0 && Math.random() < 0.45) {
                n.gazeBeachTimer = 3.0 + Math.random() * 3.0;
              }
              n.wanderAngle += (Math.random() - 0.5) * 2.1;
            } else {
              // Prefer walking naturally along city sidewalks parallel to grid avenues
              if (Math.random() < 0.65) {
                n.wanderAngle =
                  sidewalkAngles[Math.floor(Math.random() * sidewalkAngles.length)] +
                  (Math.random() - 0.5) * 0.18;
              } else {
                n.wanderAngle += (Math.random() - 0.5) * 1.9;
              }
            }
            n.wanderTimer = 2.6 + Math.random() * 4.2;
          }

          // Gently steer wandering street pedestrians out of active asphalt lanes onto sidewalks
          if (!n.isBeachGoer && !fleeing && n.dodgeTimer <= 0) {
            let steered = false;
            for (let ri = 0; ri < roadCoordsX.length; ri++) {
              const rx = roadCoordsX[ri];
              const dxRoad = n.x - rx;
              const nearCrossZ = roadCoordsZ.some((rz) => Math.abs(n.z - rz) < 10.5);
              if (Math.abs(dxRoad) < 6.4 && !nearCrossZ) {
                n.wanderAngle = this.dampAngle(
                  n.wanderAngle,
                  dxRoad >= 0 ? Math.PI * 0.35 : -Math.PI * 0.35,
                  4,
                  dt,
                );
                steered = true;
                break;
              }
            }
            if (!steered) {
              for (let ri = 0; ri < roadCoordsZ.length; ri++) {
                const rz = roadCoordsZ[ri];
                const dzRoad = n.z - rz;
                const nearCrossX = roadCoordsX.some((rx) => Math.abs(n.x - rx) < 10.5);
                if (Math.abs(dzRoad) < 6.4 && !nearCrossX) {
                  n.wanderAngle = this.dampAngle(
                    n.wanderAngle,
                    dzRoad >= 0 ? 0.2 : Math.PI - 0.2,
                    4,
                    dt,
                  );
                  break;
                }
              }
            }
          }

          if (fleeing) {
            n.wanderAngle = Math.atan2(n.x - targetX, n.z - targetZ);
            if (n.speechCooldown <= 0 && distToFocus < 16) {
              this.triggerNpcSpeech(
                n,
                this.generateNpcDialogue(n, 'panic'),
                'panic',
                3.0,
                distToFocus < 10,
              );
            }
          }
          const spd = fleeing || n.dodgeTimer > 0 ? 4.65 : n.isBeachGoer ? 1.45 : 1.78;
          n.vx = THREE.MathUtils.damp(n.vx, Math.sin(n.wanderAngle) * spd, 8, dt);
          n.vz = THREE.MathUtils.damp(n.vz, Math.cos(n.wanderAngle) * spd, 8, dt);
          n.yaw = this.dampAngle(n.yaw, n.wanderAngle, 8.5, dt);
        }

        // Periodic ambient street / beach chatter
        if (
          this.phase === 'playing' &&
          !this.mapOpen &&
          !this.activeShop &&
          n.speechCooldown <= 0 &&
          n.speechTimer <= 0 &&
          distToFocus < 13 &&
          activeAmbientBubbles < 2 &&
          Math.random() < dt * 0.42
        ) {
          this.triggerNpcSpeech(
            n,
            this.generateNpcDialogue(n, 'ambient'),
            'casual',
            3.5,
            distToFocus < 8.5,
          );
          activeAmbientBubbles++;
        }
      } else if (!n.isStoryHostile && this.wantedLevel <= 0) {
        // Off-alert police patrol calmly when wanted level drops to zero
        n.hasSeenPlayer = false;
        n.wanderTimer -= dt;
        if (n.wanderTimer <= 0) {
          n.wanderAngle += (Math.random() - 0.5) * 2.0;
          n.wanderTimer = 3.0 + Math.random() * 4;
        }
        n.vx = THREE.MathUtils.damp(n.vx, Math.sin(n.wanderAngle) * 1.4, 8, dt);
        n.vz = THREE.MathUtils.damp(n.vz, Math.cos(n.wanderAngle) * 1.4, 8, dt);
        n.yaw = this.dampAngle(n.yaw, n.wanderAngle, 8, dt);
      } else {
        // Tactical Police & Syndicate Enforcer AI: Line-of-Sight, Corner Navigation, Flanking & Separation
        const dx = targetX - n.x;
        const dz = targetZ - n.z;
        const dist = Math.hypot(dx, dz);
        const angleToPlayer = Math.atan2(dx, dz);
        const hasLos = dist < 44 && this.hasLineOfSight(n.x, n.z, targetX, targetZ);

        if (hasLos || dist < 14) {
          n.lastSeenX = targetX;
          n.lastSeenZ = targetZ;
          n.hasSeenPlayer = true;
        }

        n.aiRepathTimer -= dt;
        if (n.aiRepathTimer <= 0) {
          n.strafeDir = Math.random() > 0.5 ? 1 : -1;
          n.aiRepathTimer = 1.6 + Math.random() * 1.8;
        }

        const goalX = hasLos || !n.hasSeenPlayer ? targetX : n.lastSeenX;
        const goalZ = hasLos || !n.hasSeenPlayer ? targetZ : n.lastSeenZ;
        const angleToGoal = Math.atan2(goalX - n.x, goalZ - n.z);

        let moveAngle = angleToGoal;
        let moveSpeed = 0;

        if (!hasLos || dist > 16.5) {
          moveSpeed = 5.1 + Math.min(1.2, (n.isStoryHostile ? 2 : this.wantedLevel) * 0.24);
          const offsets = [0, 0.78 * n.strafeDir, -0.78 * n.strafeDir, 1.45 * n.strafeDir, -1.45 * n.strafeDir];
          for (const off of offsets) {
            const candidate = angleToGoal + off;
            if (
              !this.isPointBlockedByBuilding(
                n.x + Math.sin(candidate) * 2.1,
                n.z + Math.cos(candidate) * 2.1,
                0.65,
              )
            ) {
              moveAngle = candidate;
              break;
            }
          }
        } else if (dist < 5.8) {
          moveSpeed = 3.2;
          moveAngle = angleToPlayer + Math.PI + n.strafeDir * 0.35;
          if (
            this.isPointBlockedByBuilding(
              n.x + Math.sin(moveAngle) * 1.6,
              n.z + Math.cos(moveAngle) * 1.6,
              0.6,
            )
          ) {
            n.strafeDir *= -1;
            moveAngle = angleToPlayer + n.strafeDir * 1.3;
          }
        } else {
          moveSpeed = 3.0;
          moveAngle = angleToPlayer + n.strafeDir * 1.32;
          if (
            this.isPointBlockedByBuilding(
              n.x + Math.sin(moveAngle) * 1.8,
              n.z + Math.cos(moveAngle) * 1.8,
              0.6,
            )
          ) {
            n.strafeDir *= -1;
            moveAngle = angleToPlayer + n.strafeDir * 1.32;
          }
        }

        let sepX = 0;
        let sepZ = 0;
        for (let j = 0; j < this.npcs.length; j++) {
          const other = this.npcs[j];
          if (other === n || !other.alive || (other.role !== 'police' && !other.isStoryHostile)) continue;
          const sx = n.x - other.x;
          const sz = n.z - other.z;
          const sd = Math.hypot(sx, sz);
          if (sd > 0.01 && sd < 2.2) {
            const push = (2.2 - sd) * 1.6;
            sepX += (sx / sd) * push;
            sepZ += (sz / sd) * push;
          }
        }

        const desiredVx = Math.sin(moveAngle) * moveSpeed + sepX;
        const desiredVz = Math.cos(moveAngle) * moveSpeed + sepZ;
        n.vx = THREE.MathUtils.damp(n.vx, desiredVx, 9, dt);
        n.vz = THREE.MathUtils.damp(n.vz, desiredVz, 9, dt);
        n.yaw = this.dampAngle(n.yaw, hasLos ? angleToPlayer : moveAngle, 11, dt);

        if (hasLos && dist < 24 && n.speechCooldown <= 0 && activeAmbientBubbles < 2) {
          this.triggerNpcSpeech(
            n,
            n.isStoryHostile
              ? 'Rathore wants Sawant stopped! Lock this street down!'
              : this.generateNpcDialogue(n, 'police'),
            n.isStoryHostile ? 'panic' : 'police',
            3.2,
            dist < 16,
          );
          activeAmbientBubbles++;
        }

        n.fireCooldown -= dt;
        if (this.phase === 'playing' && !this.activeShop && hasLos && dist < 36 && n.fireCooldown <= 0) {
          const level = n.isStoryHostile ? 2 : this.wantedLevel;
          n.fireCooldown = Math.max(0.42, 1.3 - level * 0.14);
          this.npcShootAtPlayer(n);
        }
      }

      // Gravity + integrate (supporting beach sand elevation)
      n.vy -= 20 * dt;
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.z += n.vz * dt;
      if (n.y < npcFloorY) {
        n.y = npcFloorY;
        n.vy = 0;
      }

      const res = this.resolveCircleWorldCollision(n.x, n.z, 0.42, false, 0, n.isBeachGoer);
      n.x = res.x;
      n.z = res.z;
      if (res.hit) {
        if (n.role === 'pedestrian' && !n.isStoryHostile) n.wanderAngle += Math.PI * 0.75;
        else n.strafeDir *= -1;
      }

      // Vehicle vs NPC collision!
      for (const v of this.vehicles) {
        const vSpd = Math.hypot(v.vx, v.vz);
        if (vSpd < 2.2) continue;
        const dist = Math.hypot(n.x - v.x, n.z - v.z);
        if (dist < v.cfg.halfWidth + 0.6) {
          n.vx += v.vx * 1.1;
          n.vz += v.vz * 1.1;
          n.vy = Math.min(6, vSpd * 0.35);
          this.damageNpc(n, vSpd * 5, v === this.activeVehicle);
        }
      }

      // Natural walk stride, panic raise, social/talk gestures, elbow/knee joint articulation, breathing & head tracking
      const hSpd = Math.hypot(n.vx, n.vz);
      n.walkPhase += dt * (hSpd * 2.15);
      const swing = hSpd > 0.3 ? Math.sin(n.walkPhase) * Math.min(0.72, 0.38 + hSpd * 0.08) : 0;
      n.visuals.leftLegPivot.rotation.x = swing;
      n.visuals.rightLegPivot.rotation.x = -swing;
      n.visuals.leftShinPivot.rotation.x =
        hSpd > 0.3 ? Math.max(0.05, Math.sin(n.walkPhase + 0.7) * 0.55) : 0.04;
      n.visuals.rightShinPivot.rotation.x =
        hSpd > 0.3 ? Math.max(0.05, Math.sin(n.walkPhase + Math.PI + 0.7) * 0.55) : 0.04;

      const isPanicked =
        n.role === 'pedestrian' &&
        !n.isStoryHostile &&
        ((this.wantedLevel > 0 && distToFocus < 18) || n.dodgeTimer > 0);
      if (n.role === 'police' || n.isStoryHostile) {
        n.visuals.leftArmPivot.rotation.x = -swing * 0.55;
        n.visuals.rightArmPivot.rotation.x = -Math.PI * 0.42;
        n.visuals.leftForearmPivot.rotation.x = hSpd > 0.3 ? -0.45 : -0.22;
        n.visuals.rightForearmPivot.rotation.x = -0.34;
      } else if (isPanicked) {
        const flail = Math.sin(this.elapsed * 14 + n.id) * 0.28;
        n.visuals.leftArmPivot.rotation.x = -1.15 + flail;
        n.visuals.rightArmPivot.rotation.x = -1.15 - flail;
        n.visuals.leftForearmPivot.rotation.x = -0.58;
        n.visuals.rightForearmPivot.rotation.x = -0.58;
      } else if ((n.talkPauseTimer > 0 || n.socialTimer > 0) && n.speechTimer > 0) {
        n.visuals.leftArmPivot.rotation.x = -0.32 + Math.cos(this.elapsed * 5.2 + n.id) * 0.14;
        n.visuals.rightArmPivot.rotation.x = -0.78 + Math.sin(this.elapsed * 6.5 + n.id) * 0.24;
        n.visuals.leftForearmPivot.rotation.x = -0.55;
        n.visuals.rightForearmPivot.rotation.x = -0.68 + Math.sin(this.elapsed * 6.5 + n.id) * 0.22;
      } else {
        n.visuals.leftArmPivot.rotation.x = -swing * 0.58;
        n.visuals.rightArmPivot.rotation.x = swing * 0.58;
        n.visuals.leftForearmPivot.rotation.x = hSpd > 0.3 ? -0.36 : -0.18;
        n.visuals.rightForearmPivot.rotation.x = hSpd > 0.3 ? -0.36 : -0.18;
      }

      // Subtle breathing & torso sway
      if (hSpd <= 0.3) {
        n.visuals.torso.scale.y = 1 + Math.sin(this.elapsed * 2.5 + n.id) * 0.014;
        n.visuals.torso.rotation.y = Math.sin(this.elapsed * 1.1 + n.id) * 0.04;
      } else {
        n.visuals.torso.scale.y = 1;
        n.visuals.torso.rotation.y = Math.sin(n.walkPhase) * 0.06;
      }

      // Natural head look-at (glance toward player within 7.5m, or natural ambient glance)
      let desiredHeadYaw = Math.sin(this.elapsed * 0.85 + n.id) * 0.16;
      if (distToFocus < 7.5 && !isPanicked && n.socialTimer <= 0) {
        const relAngle = Math.atan2(targetX - n.x, targetZ - n.z) - n.yaw;
        const wrapped = Math.atan2(Math.sin(relAngle), Math.cos(relAngle));
        desiredHeadYaw = THREE.MathUtils.clamp(wrapped, -0.65, 0.65);
      }
      n.visuals.head.rotation.y = THREE.MathUtils.damp(n.visuals.head.rotation.y, desiredHeadYaw, 7, dt);

      const strideBob = hSpd > 0.35 ? Math.abs(Math.sin(n.walkPhase)) * 0.032 : 0;
      n.visuals.root.position.set(n.x, n.y + strideBob, n.z);
      n.visuals.root.rotation.y = n.yaw;
    }
  }

  private npcShootAtPlayer(n: NpcEntity): void {
    const startX = n.x;
    const startY = n.y + 1.35;
    const startZ = n.z;
    const baseTargetX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const baseTargetZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    const leadVx = this.activeVehicle ? this.activeVehicle.vx : this.playerVx;
    const leadVz = this.activeVehicle ? this.activeVehicle.vz : this.playerVz;
    const rawDist = Math.hypot(baseTargetX - startX, baseTargetZ - startZ);
    const leadTime = Math.min(0.32, rawDist / 95);
    const spreadScale = Math.max(1.1, 2.5 - this.wantedLevel * 0.25);

    const targetX = baseTargetX + leadVx * leadTime + (Math.random() - 0.5) * spreadScale;
    const targetY = (this.activeVehicle ? 0.9 : this.playerY + 1.1) + (Math.random() - 0.5) * 0.65;
    const targetZ = baseTargetZ + leadVz * leadTime + (Math.random() - 0.5) * spreadScale;

    const dx = targetX - startX;
    const dy = targetY - startY;
    const dz = targetZ - startZ;
    const dist = Math.hypot(dx, dy, dz) || 1;
    this.spawnTracer(startX, startY, startZ, targetX, targetY, targetZ, 0xffaa44);
    this.audio.playWeapon('pistol');

    // Accuracy scales slightly with wanted level
    const hitChance = Math.min(0.52, 0.28 + this.wantedLevel * 0.045);
    if (dist < 35 && Math.random() < hitChance) {
      if (this.activeVehicle) {
        this.activeVehicle.hp -= 9;
      } else {
        this.damagePlayer(8 + this.wantedLevel * 2);
      }
    }
  }

  private damageNpc(n: NpcEntity, dmg: number, byPlayer: boolean): void {
    if (!n.alive) return;
    n.hp -= dmg;
    n.hitFlash = 0.14;
    this.spawnParticles(n.x, n.y + 1.1, n.z, 4, 'blood');
    if (byPlayer) {
      this.hitMarkerAlpha = 1;
      if (!n.isStoryHostile) {
        this.addWantedHeat(n.role === 'police' ? 35 : 22);
      }
    }
    if (n.hp <= 0) {
      n.alive = false;
      n.despawnTimer = 6.0;
      if (byPlayer) {
        this.kills++;
        const baseReward = n.isStoryHostile ? 500 : n.role === 'police' ? 600 : 250;
        const vipBonus = this.vipUnlocked ? 0.25 : 0;
        const ch5Bonus = this.completedMissionIds.includes('ch5_m2_shipping_chokepoint') ? 0.25 : 0;
        this.money += Math.round(baseReward * (1 + vipBonus + ch5Bonus));
        this.spawnPickup(Math.random() > 0.35 ? 'cash' : 'ammo', 400, n.x, n.z);
      }
    }
  }

  private damagePlayer(dmg: number): void {
    if (this.phase !== 'playing' || this.activeCheats.has('kavach')) return;
    this.damageFlashAlpha = 0.9;
    this.camShake = Math.min(0.45, this.camShake + 0.14);
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, dmg * 0.65);
      this.armor -= absorbed;
      this.health -= dmg - absorbed;
    } else {
      this.health -= dmg;
    }
    if (this.health <= 0) {
      this.health = 0;
      const hospitalFee = Math.min(1500, Math.round(this.money * 0.15));
      if (hospitalFee > 0) {
        this.money -= hospitalFee;
        this.setBankToast(
          `Hospital fee ₹${hospitalFee.toLocaleString('en-IN')} charged — Bank Vault ₹${this.bankBalance.toLocaleString('en-IN')} kept safe!`,
          5.0,
        );
      }
      this.phase = 'wasted';
      this.activeShop = null;
      this.nearbyShop = null;
      this.storeOpen = false;
      this.clearAllInputs();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.audio.stopSpeech();
      this.audio.updateEngine(false, 0);
      this.audio.updateSiren(0, this.elapsed);
      this.onPhaseChange('wasted');
      this.pushHudSnapshot();
    }
  }

  private stepDestructibles(dt: number): void {
    for (const p of this.city.destructibles) {
      // Check vehicle impact
      for (const v of this.vehicles) {
        const vSpd = Math.hypot(v.vx, v.vz);
        if (vSpd < 1.2) continue;
        const dx = p.x - v.x;
        const dz = p.z - v.z;
        const dist = Math.hypot(dx, dz);
        if (dist < v.cfg.halfWidth + p.radius + 0.35) {
          const nx = dist > 0.01 ? dx / dist : 1;
          const nz = dist > 0.01 ? dz / dist : 0;
          p.vx += v.vx * 1.35 + nx * 4;
          p.vz += v.vz * 1.35 + nz * 4;
          p.vy = Math.max(p.vy, Math.min(8.5, vSpd * 0.45));
          p.vrx = (Math.random() - 0.5) * 9;
          p.vry = (Math.random() - 0.5) * 9;
          p.vrz = (Math.random() - 0.5) * 9;
          p.settled = false;
          v.vx *= 0.92;
          v.vz *= 0.92;
          if (v === this.activeVehicle && vSpd > 5) {
            this.audio.playCrash(0.25);
          }
        }
      }

      if (p.settled) continue;

      p.vy -= 22 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      p.rz += p.vrz * dt;

      if (p.y <= 0) {
        p.y = 0;
        if (p.vy < -2.2) {
          p.vy = -p.vy * 0.38;
        } else {
          p.vy = 0;
        }
        p.vx *= 0.85;
        p.vz *= 0.85;
        p.vrx *= 0.82;
        p.vry *= 0.82;
        p.vrz *= 0.82;
        if (Math.hypot(p.vx, p.vz) < 0.15 && Math.abs(p.vy) < 0.15) {
          p.vx = p.vz = p.vrx = p.vry = p.vrz = 0;
          p.settled = true;
        }
      }

      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.set(p.rx, p.ry, p.rz);
    }
  }

  private startReload(): void {
    if (this.isReloading || this.activeVehicle) return;
    const spec = WEAPON_SPECS[this.activeWeapon];
    if (spec.magSize === 0) return;
    const inv = this.inventory[this.activeWeapon];
    if (inv.mag >= spec.magSize || inv.reserve <= 0) return;
    this.isReloading = true;
    this.reloadTimer = spec.reloadTime;
    this.pushHudSnapshot();
  }

  private finishReload(): void {
    const spec = WEAPON_SPECS[this.activeWeapon];
    const inv = this.inventory[this.activeWeapon];
    const needed = spec.magSize - inv.mag;
    const take = Math.min(needed, inv.reserve);
    inv.mag += take;
    inv.reserve -= take;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.pushHudSnapshot();
  }

  private tryFireWeapon(overrideNdc?: { x: number; y: number }): void {
    if (
      this.fireCooldown > 0 ||
      this.isReloading ||
      this.phase !== 'playing' ||
      this.startGraceTimer > 0 ||
      this.storyCutscene ||
      this.storyResult
    ) {
      return;
    }
    const dockY = this.getDockFloorY(this.playerX, this.playerZ);
    const beachY = this.getBeachFloorY(this.playerX, this.playerZ);
    const onDryBeach = beachY !== null && beachY > -0.18;
    if (this.playerZ > 118.2 && dockY === null && !onDryBeach && this.playerY < 1.0) return;

    const spec = WEAPON_SPECS[this.activeWeapon];
    const inv = this.inventory[this.activeWeapon];

    if (spec.magSize > 0) {
      if (inv.mag <= 0) {
        this.startReload();
        return;
      }
      inv.mag--;
      if (inv.mag === 0 && inv.reserve > 0) {
        this.startReload();
      }
    }

    this.fireCooldown = 1 / spec.fireRate;
    this.audio.playWeapon(this.activeWeapon);

    const usePointRaycast =
      Boolean(overrideNdc) || (!this.pointerLocked && this.freeCursorMode && this.hasCursorPos);

    // Free-cursor or tap-anywhere 3D raycast aim; otherwise center camera ray
    if (usePointRaycast) {
      const ndcX = overrideNdc ? overrideNdc.x : this.mouseNdcX;
      const ndcY = overrideNdc ? overrideNdc.y : this.mouseNdcY;
      _cursorNear.set(ndcX, ndcY, 0.25).unproject(this.camera);
      _cursorFar.set(ndcX, ndcY, 0.95).unproject(this.camera);
      _v1.copy(_cursorFar).sub(_cursorNear).normalize();

      let cursorT = 65;
      if (_v1.y < -0.02) {
        const groundT = (0.8 - _cursorNear.y) / _v1.y;
        if (groundT > 1.2 && groundT < cursorT) cursorT = groundT;
      }
      for (const n of this.npcs) {
        if (!n.alive) continue;
        const t = this.raySphereDist(
          _cursorNear.x, _cursorNear.y, _cursorNear.z,
          _v1.x, _v1.y, _v1.z,
          n.x, n.y + 1.0, n.z,
          0.9,
        );
        if (t !== null && t > 1.0 && t < cursorT) cursorT = t;
      }
      for (const v of this.vehicles) {
        const t = this.raySphereDist(
          _cursorNear.x, _cursorNear.y, _cursorNear.z,
          _v1.x, _v1.y, _v1.z,
          v.x, v.y + 0.9, v.z,
          v.cfg.halfLength * 0.9,
        );
        if (t !== null && t > 1.0 && t < cursorT) cursorT = t;
      }
      for (const prop of this.storyProps) {
        if (prop.destroyed) continue;
        const t = this.raySphereDist(
          _cursorNear.x, _cursorNear.y, _cursorNear.z,
          _v1.x, _v1.y, _v1.z,
          prop.x, prop.y + 1.0, prop.z,
          prop.radius + 0.35,
        );
        if (t !== null && t > 1.0 && t < cursorT) cursorT = t;
      }
      for (const b of this.queryBuildingsInBox(
        Math.min(_cursorNear.x, _cursorNear.x + _v1.x * cursorT) - 2,
        Math.max(_cursorNear.x, _cursorNear.x + _v1.x * cursorT) + 2,
        Math.min(_cursorNear.z, _cursorNear.z + _v1.z * cursorT) - 2,
        Math.max(_cursorNear.z, _cursorNear.z + _v1.z * cursorT) + 2,
      )) {
        const t = this.rayBoxDist(
          _cursorNear.x, _cursorNear.y, _cursorNear.z,
          _v1.x, _v1.y, _v1.z,
          b,
        );
        if (t !== null && t > 1.0 && t < cursorT) cursorT = t;
      }
      _v2.copy(_cursorNear).addScaledVector(_v1, cursorT);
      const roughDx = _v2.x - this.playerX;
      const roughDz = _v2.z - this.playerZ;
      if (Math.hypot(roughDx, roughDz) > 1.1) {
        this.playerYaw = Math.atan2(roughDx, roughDz);
      } else {
        this.playerYaw = this.camYaw;
      }
    } else {
      this.playerYaw = this.camYaw;
    }

    if (this.activeWeapon === 'lathi') {
      this.meleeSwingTimer = 0.25;
      const fwdX = Math.sin(this.playerYaw);
      const fwdZ = Math.cos(this.playerYaw);
      for (const n of this.npcs) {
        if (!n.alive) continue;
        const dx = n.x - this.playerX;
        const dz = n.z - this.playerZ;
        const dist = Math.hypot(dx, dz);
        if (dist < spec.range) {
          n.vx += fwdX * 8;
          n.vz += fwdZ * 8;
          n.vy = 2.5;
          this.damageNpc(n, spec.damage, true);
        }
      }
      for (const prop of this.storyProps) {
        if (prop.destroyed) continue;
        const dist = Math.hypot(prop.x - this.playerX, prop.z - this.playerZ);
        if (dist < spec.range + prop.radius) {
          this.damageStoryProp(prop, spec.damage);
        }
      }
      this.pushHudSnapshot();
      return;
    }

    this.recoilKick = Math.min(1, this.recoilKick + (this.activeWeapon === 'ak47' ? 0.26 : 0.45));
    this.camShake = Math.min(0.28, this.camShake + (this.activeWeapon === 'rpg' ? 0.2 : 0.045));

    // Muzzle world origin
    const muzX = this.playerX + Math.sin(this.playerYaw) * 0.7;
    const muzY = this.playerY + 1.35;
    const muzZ = this.playerZ + Math.cos(this.playerYaw) * 0.7;
    this.muzzleLight.position.set(muzX, muzY, muzZ);
    this.muzzleLight.intensity = 4.5;
    this.muzzleLightLife = 0.06;

    if (usePointRaycast) {
      _rayDir.set(_v2.x - muzX, _v2.y - muzY, _v2.z - muzZ);
      if (_rayDir.lengthSq() < 0.05) {
        _rayDir.set(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
      } else {
        _rayDir.normalize();
      }
    } else {
      _rayDir.set(
        Math.sin(this.camYaw) * Math.cos(this.camPitch),
        -Math.sin(this.camPitch),
        Math.cos(this.camYaw) * Math.cos(this.camPitch),
      );
    }
    _rayDir.x += (Math.random() - 0.5) * spec.spread;
    _rayDir.y += (Math.random() - 0.5) * spec.spread;
    _rayDir.z += (Math.random() - 0.5) * spec.spread;
    _rayDir.normalize();

    if (this.activeWeapon === 'rpg') {
      this.spawnRocket(muzX, muzY, muzZ, _rayDir.x * 42, _rayDir.y * 42, _rayDir.z * 42);
      this.addWantedHeat(30);
      this.pushHudSnapshot();
      return;
    }

    // Raycast against NPCs, Vehicles, and Buildings
    _rayOrigin.set(this.camera.position.x, this.camera.position.y, this.camera.position.z);
    // Start hit check from player muzzle along camera aim ray
    const endX = muzX + _rayDir.x * spec.range;
    const endY = muzY + _rayDir.y * spec.range;
    const endZ = muzZ + _rayDir.z * spec.range;

    let bestT = spec.range;
    let hitNpc: NpcEntity | null = null;
    let hitVehicle: VehicleEntity | null = null;
    let hitStoryProp: (typeof this.storyProps)[number] | null = null;

    // NPC sphere intersection
    for (const n of this.npcs) {
      if (!n.alive) continue;
      const t = this.raySphereDist(muzX, muzY, muzZ, _rayDir.x, _rayDir.y, _rayDir.z, n.x, n.y + 1.0, n.z, 0.75);
      if (t !== null && t < bestT) {
        bestT = t;
        hitNpc = n;
        hitVehicle = null;
        hitStoryProp = null;
      }
    }

    // Story Prop (Relay / Fuel Depot) sphere intersection
    for (const prop of this.storyProps) {
      if (prop.destroyed) continue;
      const t = this.raySphereDist(
        muzX,
        muzY,
        muzZ,
        _rayDir.x,
        _rayDir.y,
        _rayDir.z,
        prop.x,
        prop.y + 1.0,
        prop.z,
        prop.radius + 0.35,
      );
      if (t !== null && t < bestT) {
        bestT = t;
        hitStoryProp = prop;
        hitNpc = null;
        hitVehicle = null;
      }
    }

    // Vehicle sphere intersection
    for (const v of this.vehicles) {
      const t = this.raySphereDist(
        muzX,
        muzY,
        muzZ,
        _rayDir.x,
        _rayDir.y,
        _rayDir.z,
        v.x,
        v.y + 0.9,
        v.z,
        v.cfg.halfLength * 0.85,
      );
      if (t !== null && t < bestT) {
        bestT = t;
        hitVehicle = v;
        hitNpc = null;
        hitStoryProp = null;
      }
    }

    // Building AABB intersection clamp (spatial hash)
    for (const b of this.queryBuildingsInBox(
      Math.min(muzX, muzX + _rayDir.x * bestT) - 2,
      Math.max(muzX, muzX + _rayDir.x * bestT) + 2,
      Math.min(muzZ, muzZ + _rayDir.z * bestT) - 2,
      Math.max(muzZ, muzZ + _rayDir.z * bestT) + 2,
    )) {
      const t = this.rayBoxDist(muzX, muzY, muzZ, _rayDir.x, _rayDir.y, _rayDir.z, b);
      if (t !== null && t < bestT) {
        bestT = t;
        hitNpc = null;
        hitVehicle = null;
        hitStoryProp = null;
      }
    }

    const hitX = muzX + _rayDir.x * bestT;
    const hitY = muzY + _rayDir.y * bestT;
    const hitZ = muzZ + _rayDir.z * bestT;

    this.spawnTracer(muzX, muzY, muzZ, hitX, hitY, hitZ, 0xffe49e);

    if (hitNpc) {
      this.damageNpc(hitNpc, spec.damage, true);
    } else if (hitStoryProp) {
      this.damageStoryProp(hitStoryProp, spec.damage);
      this.spawnParticles(hitX, hitY, hitZ, 5, 'spark');
    } else if (hitVehicle) {
      hitVehicle.hp -= spec.damage * 0.85;
      hitVehicle.lastHitByPlayer = true;
      this.hitMarkerAlpha = 0.8;
      this.spawnParticles(hitX, hitY, hitZ, 4, 'spark');
      if (!hitVehicle.isStoryTarget) {
        if (hitVehicle.kind === 'police') this.addWantedHeat(20);
        else this.addWantedHeat(10);
      }
    } else if (bestT < spec.range) {
      this.spawnParticles(hitX, hitY, hitZ, 3, 'spark');
    } else {
      void endX;
      void endY;
      void endZ;
    }

    // Firing a gun panics nearby civilians; only draws wanted heat if police witness it or player is already wanted
    const hasWitness = this.npcs.some(
      (n) => n.alive && Math.hypot(n.x - this.playerX, n.z - this.playerZ) < 34,
    );
    if (hasWitness) {
      const policeWitness = this.npcs.some(
        (n) => n.alive && n.role === 'police' && Math.hypot(n.x - this.playerX, n.z - this.playerZ) < 34,
      );
      if (policeWitness || this.wantedLevel > 0) {
        this.addWantedHeat(4, false);
      }
      this.reactNpcsToDanger(this.playerX, this.playerZ, 22);
    }
    this.pushHudSnapshot();
  }

  private spawnRocket(x: number, y: number, z: number, vx: number, vy: number, vz: number): void {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: 0x3f4e37, roughness: 0.5 }),
    );
    body.rotation.x = Math.PI / 2;
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffaa33 }),
    );
    glow.position.z = -0.24;
    g.add(body, glow);
    g.position.set(x, y, z);
    g.lookAt(x + vx, y + vy, z + vz);
    this.scene.add(g);

    this.projectiles.push({
      kind: 'rocket',
      mesh: g,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      life: 4.0,
      ownerIsPlayer: true,
    });
  }

  private stepProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      if (Math.random() < 0.8) {
        this.spawnParticles(p.x, p.y, p.z, 1, 'smoke');
      }

      let explode = p.life <= 0 || p.y <= 0.15;
      if (!explode) {
        for (const b of this.queryBuildingsInBox(p.x - 1, p.x + 1, p.z - 1, p.z + 1)) {
          if (
            Math.abs(p.x - b.x) < b.w * 0.5 &&
            Math.abs(p.z - b.z) < b.d * 0.5 &&
            p.y < b.h
          ) {
            explode = true;
            break;
          }
        }
      }
      if (!explode) {
        for (const v of this.vehicles) {
          if (Math.hypot(p.x - v.x, p.z - v.z) < v.cfg.halfLength && p.y < v.cfg.height + 0.5) {
            explode = true;
            break;
          }
        }
      }
      if (!explode) {
        for (const prop of this.storyProps) {
          if (!prop.destroyed && Math.hypot(p.x - prop.x, p.z - prop.z) < prop.radius + 0.6 && p.y < 3.6) {
            explode = true;
            break;
          }
        }
      }

      if (explode) {
        this.triggerExplosion(p.x, Math.max(0.4, p.y), p.z, 11.5, 160, p.ownerIsPlayer);
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private triggerExplosion(
    ex: number,
    ey: number,
    ez: number,
    radius: number,
    maxDamage: number,
    byPlayer = false,
  ): void {
    this.audio.playExplosion();
    this.camShake = Math.min(0.95, this.camShake + 0.55);
    this.hitstopTimer = 0.045;
    this.spawnParticles(ex, ey, ez, 24, 'fire');
    this.spawnParticles(ex, ey + 0.6, ez, 18, 'smoke');

    // Blast Vehicles
    for (const v of this.vehicles) {
      const dx = v.x - ex;
      const dz = v.z - ez;
      const dist = Math.hypot(dx, dz);
      if (dist < radius && dist > 0.01) {
        const falloff = 1 - dist / radius;
        const push = (28 * falloff * 1000) / v.cfg.mass;
        v.vx += (dx / dist) * push;
        v.vz += (dz / dist) * push;
        v.vy += 6.5 * falloff;
        v.hp -= maxDamage * falloff;
        if (byPlayer) v.lastHitByPlayer = true;
      }
    }

    // Blast NPCs
    for (const n of this.npcs) {
      if (!n.alive) continue;
      const dx = n.x - ex;
      const dz = n.z - ez;
      const dist = Math.hypot(dx, dz);
      if (dist < radius) {
        const falloff = 1 - dist / radius;
        const nx = dist > 0.01 ? dx / dist : 1;
        const nz = dist > 0.01 ? dz / dist : 0;
        n.vx += nx * 18 * falloff;
        n.vz += nz * 18 * falloff;
        n.vy += 8 * falloff;
        this.damageNpc(n, maxDamage * falloff, byPlayer);
      } else if (dist < 26) {
        this.reactNpcsToDanger(ex, ez, 26);
      }
    }

    // Blast Destructible Props
    for (const prop of this.city.destructibles) {
      const dx = prop.x - ex;
      const dz = prop.z - ez;
      const dist = Math.hypot(dx, dz);
      if (dist < radius) {
        const falloff = 1 - dist / radius;
        const nx = dist > 0.01 ? dx / dist : 1;
        const nz = dist > 0.01 ? dz / dist : 0;
        prop.vx += nx * 22 * falloff;
        prop.vz += nz * 22 * falloff;
        prop.vy += 12 * falloff;
        prop.vrx = (Math.random() - 0.5) * 14;
        prop.vry = (Math.random() - 0.5) * 14;
        prop.vrz = (Math.random() - 0.5) * 14;
        prop.settled = false;
      }
    }

    // Blast Story Objective Props (Signal Relays & Fuel Depots)
    for (const prop of this.storyProps) {
      if (prop.destroyed) continue;
      const dist = Math.hypot(prop.x - ex, prop.z - ez);
      if (dist < radius + prop.radius) {
        const falloff = Math.max(0.25, 1 - dist / (radius + prop.radius));
        this.damageStoryProp(prop, maxDamage * falloff);
      }
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    kind: 'fire' | 'smoke' | 'spark' | 'blood',
  ): void {
    const mat =
      kind === 'fire'
        ? this.fireMat
        : kind === 'smoke'
          ? this.smokeMat
          : kind === 'spark'
            ? this.sparkMat
            : this.bloodMat;

    for (let i = 0; i < count; i++) {
      if (this.particles.length > 140) break;
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      const speed = kind === 'fire' ? 10 : kind === 'spark' ? 9 : 3.5;
      this.particles.push({
        mesh,
        x,
        y,
        z,
        vx: (Math.random() - 0.5) * speed,
        vy: Math.random() * speed * 0.8 + (kind === 'smoke' ? 2.2 : 1.0),
        vz: (Math.random() - 0.5) * speed,
        life: kind === 'smoke' ? 1.1 : 0.45,
        maxLife: kind === 'smoke' ? 1.1 : 0.45,
        scale0: kind === 'fire' ? 2.4 : kind === 'smoke' ? 1.4 : 0.45,
        scale1: kind === 'smoke' ? 3.8 : 0.1,
        gravity: kind === 'smoke' ? -1.5 : 16,
      });
    }
  }

  private spawnTracer(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    colorHex: number,
  ): void {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3(x1, y1, z1),
    ]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.07 });
  }

  private stepParticlesAndTracers(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      const t = 1 - p.life / p.maxLife;
      const sc = THREE.MathUtils.lerp(p.scale0, p.scale1, t);
      p.mesh.scale.setScalar(sc);
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        (tr.line.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }
  }

  private stepPickups(dt: number): void {
    const px = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.playerZ;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.mesh.rotation.y += dt * 2.2;
      pk.mesh.position.y = Math.sin(this.elapsed * 3 + pk.id) * 0.14;

      if (Math.hypot(pk.x - px, pk.z - pz) < 2.0) {
        if (pk.kind === 'cash') this.money += pk.amount;
        else if (pk.kind === 'health') this.health = Math.min(this.maxHealth, this.health + pk.amount);
        else if (pk.kind === 'armor') this.armor = Math.min(this.maxArmor, this.armor + pk.amount);
        else if (pk.kind === 'ammo') {
          this.inventory.pistol.reserve += 24;
          this.inventory.ak47.reserve += 60;
          this.inventory.rpg.reserve += 2;
        }
        this.audio.playPickup();
        this.scene.remove(pk.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  private addWantedHeat(amount: number, fullReset = true): void {
    if (this.phase !== 'playing' || this.activeCheats.has('cleanup')) return;
    this.wantedHeat = Math.min(500, this.wantedHeat + amount);
    this.wantedDecayTimer = fullReset
      ? BombayGameEngine.WANTED_COOLDOWN_SEC
      : Math.max(this.wantedDecayTimer, 3.5);
    const newLevel = Math.min(5, Math.ceil(this.wantedHeat / 95));
    if (newLevel > this.wantedLevel) {
      this.wantedLevel = newLevel;
    }
  }

  private stepWantedAndPolice(dt: number): void {
    if (this.wantedLevel <= 0) {
      this.wantedHeat = 0;
      this.wantedDecayTimer = 0;
      return;
    }

    const focusX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const focusZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;

    let policeClose = false;
    for (const n of this.npcs) {
      if (n.role !== 'police' || !n.alive) continue;
      const d = Math.hypot(n.x - focusX, n.z - focusZ);
      if (d < 16 || (d < 36 && this.hasLineOfSight(n.x, n.z, focusX, focusZ))) {
        policeClose = true;
        break;
      }
    }
    if (!policeClose) {
      for (const v of this.vehicles) {
        if (v.aiDriver !== 'police' || v.destroyed) continue;
        const d = Math.hypot(v.x - focusX, v.z - focusZ);
        if (d < 20 || (d < 38 && this.hasLineOfSight(v.x, v.z, focusX, focusZ))) {
          policeClose = true;
          break;
        }
      }
    }

    // Cooldown ticks down continuously and accelerates when evading close police
    const timerRate = policeClose ? 0.55 : this.activeVehicle ? 1.65 : 1.2;
    this.wantedDecayTimer = Math.max(0, this.wantedDecayTimer - dt * timerRate);

    if (this.wantedDecayTimer <= 0) {
      const heatDecayRate = policeClose ? 22 : 34;
      this.wantedHeat = Math.max(0, this.wantedHeat - dt * heatDecayRate);
      this.wantedLevel = this.wantedHeat <= 0.5 ? 0 : Math.min(5, Math.ceil(this.wantedHeat / 95));

      if (this.wantedLevel <= 0) {
        this.wantedHeat = 0;
        this.wantedDecayTimer = 0;
        for (const v of this.vehicles) {
          if (v.aiDriver === 'police') {
            v.aiDriver = 'traffic';
          }
        }
        return;
      }
    }

    // Pause spawning backup while player is actively cooling down / evading
    if (this.wantedDecayTimer <= 2.5) {
      return;
    }

    // Spawn Mumbai Police units up to star cap
    this.policeSpawnTimer -= dt;
    if (this.policeSpawnTimer <= 0) {
      this.policeSpawnTimer = Math.max(3.5, 9 - this.wantedLevel * 1.1);
      const activePoliceFoot = this.npcs.filter((n) => n.role === 'police' && n.alive).length;
      const activePoliceCars = this.vehicles.filter((v) => v.aiDriver === 'police' && !v.destroyed).length;

      if (activePoliceCars < Math.min(3, this.wantedLevel)) {
        // Spawn police Bolero on a nearby clear road lane across the multi-km grid
        const angle = Math.random() * Math.PI * 2;
        const sz = THREE.MathUtils.clamp(
          focusZ + Math.sin(angle) * 52,
          this.city.worldMinZ + 16,
          104,
        );
        const nearRoads = this.city.roadCoordsX.filter((rx) => Math.abs(rx - focusX) < 170);
        const pool = nearRoads.length > 0 ? nearRoads : this.city.roadCoordsX;
        const snapRoad = pool[Math.floor(Math.random() * pool.length)];
        const blocked =
          this.isPointBlockedByBuilding(snapRoad, sz, 2.2) ||
          this.vehicles.some((ov) => Math.hypot(ov.x - snapRoad, ov.z - sz) < 7);
        if (!blocked) {
          const v = this.spawnVehicle('police', snapRoad, sz, Math.atan2(focusX - snapRoad, focusZ - sz), 'police');
          v.aiTargetX = focusX;
          v.aiTargetZ = focusZ;
        }
      }

      if (activePoliceFoot < this.wantedLevel + 1) {
        const angle = Math.random() * Math.PI * 2;
        const sx = THREE.MathUtils.clamp(
          focusX + Math.cos(angle) * 28,
          this.city.worldMinX + 12,
          this.city.worldMaxX - 12,
        );
        const sz = THREE.MathUtils.clamp(
          focusZ + Math.sin(angle) * 28,
          this.city.worldMinZ + 12,
          108,
        );
        this.spawnNpc('police', sx, sz);
      }
    }
  }

  private updateCamera(dt: number): void {
    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 1.8);

    const v = this.activeVehicle;
    const kind = v?.kind;
    const isBike = kind === 'bullet';
    const isPlane = kind === 'plane';
    const isHeli = kind === 'helicopter';
    const isBoat = kind === 'boat';

    const targetX = v ? v.x : this.playerX;
    const targetY = v
      ? v.y + (isPlane ? 2.2 : isHeli ? 2.0 : isBoat ? 1.55 : isBike ? 1.38 : 1.45)
      : this.playerY + 1.55;
    const targetZ = v ? v.z : this.playerZ;

    const vehSpd = v ? Math.hypot(v.vx, v.vz) : 0;
    const dist = v
      ? isPlane
        ? 11.8 + Math.min(3.2, vehSpd * 0.06)
        : isHeli
          ? 10.6 + Math.min(2.6, vehSpd * 0.065)
          : isBoat
            ? 9.0 + Math.min(2.4, vehSpd * 0.07)
            : isBike
              ? 5.3 + Math.min(1.6, vehSpd * 0.055)
              : 7.2 + Math.min(2.2, vehSpd * 0.08)
      : this.isAiming
        ? 2.6
        : 4.5;

    // Over-the-shoulder right offset when on foot
    const shoulder = v ? 0 : this.isAiming ? 0.65 : 0.42;
    const rightX = -Math.cos(this.camYaw) * shoulder;
    const rightZ = Math.sin(this.camYaw) * shoulder;

    const extraY = v ? (isPlane ? 2.0 : isHeli ? 1.8 : isBoat ? 1.4 : 1.2) : 0.45;
    const desiredX =
      targetX + rightX - Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist;
    const desiredY =
      Math.max(0.85, targetY + Math.sin(this.camPitch) * dist + extraY);
    const desiredZ =
      targetZ + rightZ - Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist;

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 14, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 14, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 14, dt);

    const lookAhead = v ? (isPlane || isHeli ? 6.8 : 4.2) : 8.0;
    const desiredLookX = targetX + rightX + Math.sin(this.camYaw) * lookAhead;
    const desiredLookY = targetY - Math.sin(this.camPitch) * lookAhead * 0.65;
    const desiredLookZ = targetZ + rightZ + Math.cos(this.camYaw) * lookAhead;

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, desiredLookX, 18, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, desiredLookY, 18, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, desiredLookZ, 18, dt);

    const shakeX = (Math.random() - 0.5) * this.camShake;
    const shakeY = (Math.random() - 0.5) * this.camShake;
    this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
    this.camera.lookAt(this.camLook);

    const targetFov =
      this.isAiming && !v ? 46 : v?.cfg.domain === 'air' ? 72 : v ? 66 : this.isSprinting ? 66 : 60;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 12, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  // Spatial Building Hash & Geometry Collision Helpers
  private rebuildBuildingSpatialGrid(): void {
    this.buildingGrid.clear();
    const cell = this.buildingGridCellSize;
    for (const b of this.city.buildings) {
      const cx0 = Math.floor((b.x - b.w * 0.5) / cell);
      const cx1 = Math.floor((b.x + b.w * 0.5) / cell);
      const cz0 = Math.floor((b.z - b.d * 0.5) / cell);
      const cz1 = Math.floor((b.z + b.d * 0.5) / cell);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const key = `${cx},${cz}`;
          let arr = this.buildingGrid.get(key);
          if (!arr) {
            arr = [];
            this.buildingGrid.set(key, arr);
          }
          arr.push(b);
        }
      }
    }
  }

  private queryBuildingsInBox(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
  ): BuildingFootprint[] {
    const cell = this.buildingGridCellSize;
    const cx0 = Math.floor(minX / cell);
    const cx1 = Math.floor(maxX / cell);
    const cz0 = Math.floor(minZ / cell);
    const cz1 = Math.floor(maxZ / cell);
    if (cx0 === cx1 && cz0 === cz1) {
      return this.buildingGrid.get(`${cx0},${cz0}`) ?? [];
    }
    const out = this.buildingQueryScratch;
    out.length = 0;
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const bucket = this.buildingGrid.get(`${cx},${cz}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const b = bucket[i];
          if (out.indexOf(b) === -1) {
            out.push(b);
          }
        }
      }
    }
    return out;
  }

  private resolveCircleWorldCollision(
    x: number,
    z: number,
    radius: number,
    allowWater = false,
    heightY = 0,
    allowBeaches = false,
  ): { x: number; z: number; hit: boolean; nx: number; nz: number } {
    let rx = x;
    let rz = z;
    let hit = false;
    let nx = 0;
    let nz = 0;

    // Multi-kilometer city world bounds (Sea wall at z = 117.5 on land; beaches & ocean extend south)
    let maxZ = allowWater ? 755.0 - radius : 117.0 - radius;
    const minZ = this.city.worldMinZ + 4 + radius;
    const maxX = this.city.worldMaxX - 4 - radius;
    const minX = this.city.worldMinX + 4 + radius;

    if (!allowWater && allowBeaches && this.city.beaches.length > 0) {
      let activeBeach = null;
      for (const b of this.city.beaches) {
        if (Math.abs(rx - b.x) <= b.halfW - radius) {
          activeBeach = b;
          break;
        }
      }
      if (!activeBeach && rz > 117.0 - radius) {
        for (const b of this.city.beaches) {
          if (Math.abs(rx - b.x) <= b.halfW + 3.5) {
            activeBeach = b;
            break;
          }
        }
      }
      if (activeBeach) {
        maxZ = activeBeach.zEnd - 2.2 - radius;
        if (rz > 117.0 - radius) {
          const bMinX = activeBeach.x - activeBeach.halfW + radius;
          const bMaxX = activeBeach.x + activeBeach.halfW - radius;
          if (rx < bMinX) { rx = bMinX; hit = true; nx = 1; }
          if (rx > bMaxX) { rx = bMaxX; hit = true; nx = -1; }
        }
      }
    }

    if (rx > maxX) { rx = maxX; hit = true; nx = -1; }
    if (rx < minX) { rx = minX; hit = true; nx = 1; }
    if (rz > maxZ) { rz = maxZ; hit = true; nz = -1; }
    if (rz < minZ) { rz = minZ; hit = true; nz = 1; }

    const candidates = this.queryBuildingsInBox(
      rx - radius - 2,
      rx + radius + 2,
      rz - radius - 2,
      rz + radius + 2,
    );
    for (const b of candidates) {
      if (heightY > b.h - 0.35) continue;
      const halfW = b.w * 0.5;
      const halfD = b.d * 0.5;
      const closestX = THREE.MathUtils.clamp(rx, b.x - halfW, b.x + halfW);
      const closestZ = THREE.MathUtils.clamp(rz, b.z - halfD, b.z + halfD);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          const pnx = dx / dist;
          const pnz = dz / dist;
          rx += pnx * push;
          rz += pnz * push;
          nx = pnx;
          nz = pnz;
        } else {
          // Inside box center fallback
          const penX = halfW + radius - Math.abs(rx - b.x);
          const penZ = halfD + radius - Math.abs(rz - b.z);
          if (penX < penZ) {
            const sx = rx >= b.x ? 1 : -1;
            rx = b.x + sx * (halfW + radius);
            nx = sx;
          } else {
            const sz = rz >= b.z ? 1 : -1;
            rz = b.z + sz * (halfD + radius);
            nz = sz;
          }
        }
      }
    }
    return { x: rx, z: rz, hit, nx, nz };
  }

  private raySphereDist(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    cx: number, cy: number, cz: number,
    r: number,
  ): number | null {
    const fx = ox - cx;
    const fy = oy - cy;
    const fz = oz - cz;
    const b = 2 * (fx * dx + fy * dy + fz * dz);
    const c = fx * fx + fy * fy + fz * fz - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) * 0.5;
    return t > 0 ? t : null;
  }

  private rayBoxDist(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    b: BuildingFootprint,
  ): number | null {
    const minX = b.x - b.w * 0.5;
    const maxX = b.x + b.w * 0.5;
    const minZ = b.z - b.d * 0.5;
    const maxZ = b.z + b.d * 0.5;

    const invX = dx !== 0 ? 1 / dx : 1e9;
    const invY = dy !== 0 ? 1 / dy : 1e9;
    const invZ = dz !== 0 ? 1 / dz : 1e9;

    const t1 = (minX - ox) * invX;
    const t2 = (maxX - ox) * invX;
    const t3 = (0 - oy) * invY;
    const t4 = (b.h - oy) * invY;
    const t5 = (minZ - oz) * invZ;
    const t6 = (maxZ - oz) * invZ;

    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));
    if (tmax < 0 || tmin > tmax) return null;
    return tmin > 0 ? tmin : tmax;
  }

  private isPointBlockedByBuilding(x: number, z: number, pad = 0.6): boolean {
    if (
      x > this.city.worldMaxX - pad - 4 ||
      x < this.city.worldMinX + pad + 4 ||
      z > 117 - pad ||
      z < this.city.worldMinZ + pad + 4
    ) {
      return true;
    }
    const candidates = this.queryBuildingsInBox(x - pad - 2, x + pad + 2, z - pad - 2, z + pad + 2);
    for (const b of candidates) {
      if (Math.abs(x - b.x) < b.w * 0.5 + pad && Math.abs(z - b.z) < b.d * 0.5 + pad) {
        return true;
      }
    }
    return false;
  }

  private hasLineOfSight(x0: number, z0: number, x1: number, z1: number): boolean {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.8) return true;
    const nx = dx / dist;
    const nz = dz / dist;
    const candidates = this.queryBuildingsInBox(
      Math.min(x0, x1) - 2,
      Math.max(x0, x1) + 2,
      Math.min(z0, z1) - 2,
      Math.max(z0, z1) + 2,
    );
    for (const b of candidates) {
      const t = this.rayBoxDist(x0, 1.2, z0, nx, 0, nz, b);
      if (t !== null && t < dist - 0.6) {
        return false;
      }
    }
    return true;
  }

  private findNearestRoadCoord(val: number, axis: 'x' | 'z' = 'x'): number {
    const rc = axis === 'z' ? this.city.roadCoordsZ : this.city.roadCoordsX;
    let best = rc[0] ?? 0;
    let bestDiff = Math.abs(val - best);
    for (let i = 1; i < rc.length; i++) {
      const d = Math.abs(val - rc[i]);
      if (d < bestDiff) {
        bestDiff = d;
        best = rc[i];
      }
    }
    return best;
  }

  private normalizeAngle(a: number): number {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  private dampAngle(current: number, target: number, lambda: number, dt: number): number {
    const diff = this.normalizeAngle(target - current);
    return current + diff * (1 - Math.exp(-lambda * dt));
  }

  private getDistrictName(x: number, z: number): string {
    for (const b of this.city.beaches) {
      if (Math.abs(x - b.x) <= b.halfW + 0.5 && z >= b.zStart - 1.5 && z <= b.zEnd + 1.5) {
        return b.name;
      }
    }
    const c = CITY_CONFIGS[this.cityId];
    if (z > 122) {
      return x < 0 ? `${c.waterLabel} · West Channel` : `${c.waterLabel} · Harbor Waters`;
    }
    if (x > 110 && x <= 258 && z > -555) {
      return `${c.airportName} (${c.airportCode})`;
    }

    if (this.cityId === 'mumbai') {
      if (z < -620) return x < 0 ? 'Borivali · Sanjay Gandhi Corridor' : 'Thane · Eastern Express';
      if (x > 265) return z > -220 ? 'Navi Mumbai · Vashi' : 'Powai · BKC East';
      if (x < -220) return z > -220 ? 'Juhu · Versova Coast' : 'Andheri West · Link Road';
      if (z > 98 && x < 25) return 'Bandra–Worli Sea Link';
      if (z > 82 && x >= 25) return 'Nariman Point · Marine Drive';
      if (x < -58 && z > 35) return 'Worli Koliwada';
      if (x < -45 && z < -35) return 'Dharavi Lanes';
      if (x < -25 && z >= -35 && z <= 35) return 'Lower Parel · Shakti Mills';
      if (x > 45 && z > 50) return 'Mazgaon Docks';
      if (x > 55 && z >= -5 && z <= 50) return 'Ballard Estate · Fort';
      if (x > 55 && z < -5) return 'Sewri Warehouses';
      if (z < -45) return 'Bandra Linking Road';
      if (Math.abs(x) < 35 && Math.abs(z) < 35) return 'Bazaar Chowk · CSMT';
      return 'South Mumbai Corridor';
    }

    if (this.cityId === 'ahmedabad') {
      if (z < -620) return x > 100 ? 'GIFT City · Gandhinagar Hwy' : 'Chandkheda · Motera';
      if (x > 265) return 'Naroda · Eastern Ring Rd';
      if (x < -220) return 'SG Highway · Prahlad Nagar';
      if (z < -200) return 'Navrangpura · Ashram Road';
      if (z > 65) return 'Sabarmati Riverfront Promenade';
      if (Math.abs(x) < 42 && Math.abs(z) < 42) return 'Manek Chowk · Lal Darwaza';
      return 'Sabarmati Heritage Core';
    }

    if (this.cityId === 'kochi') {
      if (z < -620) return 'Aluva · Edappally Bypass';
      if (x > 265) return 'Kakkanad · Infopark IT Corridor';
      if (x < -220) return 'Vypeen · Willingdon Island';
      if (z < -200) return 'MG Road · Ernakulam';
      if (z > 65) return 'Fort Kochi · Chinese Fishing Nets';
      if (Math.abs(x) < 42 && Math.abs(z) < 42) return 'Ernakulam Marine Drive';
      return 'Kochi Backwater Grid';
    }

    if (this.cityId === 'delhi') {
      if (z < -620) return x < 0 ? 'Rohini · Outer Ring Road' : 'Civil Lines · North Ridge';
      if (x > 265) return 'Noida Link · Mayur Vihar';
      if (x < -220) return 'Dwarka · Dhaula Kuan';
      if (z < -200) return 'Karol Bagh · Paharganj';
      if (z > 65) return 'Yamuna Ghat · Ring Road';
      if (Math.abs(x) < 45 && Math.abs(z) < 45) return 'India Gate · Kartavya Path';
      return 'Connaught Place · Central Delhi';
    }

    if (this.cityId === 'chennai') {
      if (z < -620) return 'Anna Nagar · Koyambedu';
      if (x > 265) return 'OMR IT Expressway · Adyar';
      if (x < -220) return 'Guindy · Porur Junction';
      if (z < -200) return 'T. Nagar · Anna Salai';
      if (z > 65) return 'Marina Beach Promenade';
      if (Math.abs(x) < 42 && Math.abs(z) < 42) return 'Mylapore · Lighthouse Circle';
      return 'Central Chennai · Royapettah';
    }

    if (z < -620) return 'Technopark · Kazhakootam';
    if (x > 265) return 'Pattom · Poojappura';
    if (x < -220) return 'Vizhinjam · Coastal Highway';
    if (z < -200) return 'Kowdiar · Museum Avenue';
    if (z > 65) return 'Kovalam Crescent Coast';
    if (Math.abs(x) < 42 && Math.abs(z) < 42) return 'East Fort · Secretariat Square';
    return 'Thiruvananthapuram Metro';
  }

  private findNearbyShop(): ShopKind | null {
    if (this.activeVehicle || this.phase !== 'playing' || this.health <= 0) return null;
    let best: ShopKind | null = null;
    let bestDist = Infinity;
    for (const s of this.city.shops) {
      const d = Math.hypot(s.interactX - this.playerX, s.interactZ - this.playerZ);
      if (d <= s.interactRadius && d < bestDist) {
        bestDist = d;
        best = s.kind;
      }
    }
    return best;
  }

  private findNearestRepairableVehicle(maxDist: number): VehicleEntity | null {
    let best: VehicleEntity | null = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      if (v.destroyed || v.hp >= v.cfg.maxHp) continue;
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private triggerNpcSpeech(
    n: NpcEntity,
    text: string,
    tone: NpcSpeechBubble['tone'],
    duration = 3.8,
    speakAloud = false,
  ): void {
    if (!n.alive) return;
    n.speechText = text;
    n.speechTimer = duration;
    n.speechCooldown = tone === 'reply' ? 2.5 : tone === 'panic' ? 4.5 : 8.5 + Math.random() * 6;
    n.speechTone = tone;
    if (speakAloud && this.phase === 'playing' && !this.mapOpen && !this.activeShop) {
      this.audio.speakNpcLine(text, n.role, n.voicePitch, tone === 'reply');
    }
  }

  private generateNpcDialogue(
    n: NpcEntity,
    context: 'ambient' | 'reply' | 'panic' | 'horn' | 'police',
  ): string {
    const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];

    if (context === 'police') {
      return pick([
        'Freeze right there! Drop your weapon!',
        `${CITY_CONFIGS[this.cityId].policeName}! Stop running!`,
        'Control, suspect spotted! Move in!',
        'Hands up or we open fire!',
      ]);
    }
    if (context === 'panic') {
      return pick([
        'Arre baap re! Run!',
        'Bhago bhago! Take cover!',
        'Somebody call the police!',
        'Hey Bhagwan, watch out!',
      ]);
    }
    if (context === 'horn') {
      return pick([
        'Arre bhai, horn kyun baja raha hai!',
        'Side de raha hoon, relax yaar!',
        'Dekh ke chala bhai, road tera akela nahi hai!',
        'Oye! Watch where you are driving!',
      ]);
    }

    if (context === 'reply') {
      if (n.role === 'police') {
        if (this.wantedLevel > 0) {
          return 'Step back! Active police alert in this sector!';
        }
        return pick([
          `All quiet on ${this.getDistrictName(n.x, n.z)}. Keep it clean.`,
          `Need the vault? The Bank is just off the main avenue.`,
          'Drive safe and watch out for the speed breakers.',
        ]);
      }

      if (n.isBeachGoer) {
        const beachName = this.city.beaches[0]?.name ?? 'the beach';
        return pick([
          `Nothing beats the sea breeze at ${beachName}!`,
          'Want some bhelpuri or coconut water? Best sunset spot in town!',
          'Speedboats are moored at the wooden docks just down the promenade.',
          this.lightingPreset === 'night'
            ? 'Careful near the tide at night, waves get high!'
            : 'Watch the waves roll in—people play beach volleyball all evening here.',
        ]);
      }

      if (this.health < 45) {
        return 'Boss, you look hurt! Grab a Banarasi Paan at the Paan Stall to heal up!';
      }
      if (this.wantedLevel > 0) {
        return 'Police sirens are everywhere—lay low or speed off the main road!';
      }

      const cityReplies: Record<CityId, string[]> = {
        mumbai: [
          'Namaste boss! Juhu Beach is straight south past Marine Drive!',
          'Cutting chai and vada pav taste best before the monsoon rain hits!',
          'Need quick cash? City Bank branch is open, just don’t rob the vault unless you’re ready!',
        ],
        ahmedabad: [
          'Kem chho! Evening breeze on Sabarmati Riverfront beats the afternoon heat!',
          'Manek Chowk lights up at night—great fafda-jalebi nearby.',
          'Check out the sandy river beaches near the Atal footbridge!',
        ],
        kochi: [
          'Namaskaram! The Chinese Fishing Nets look stunning at dusk.',
          'Head to Fort Kochi Beach or take a boat out into the backwaters!',
          'COK Airport is straight east if you want to fly a plane!',
        ],
        delhi: [
          'Namaste ji! India Gate and Kartavya Path look grand right now.',
          'Take a stroll down to Yamuna Ghat Beach or hop over to Connaught Place!',
          'Watch out for Delhi Police Boleros near the central roundabout.',
        ],
        chennai: [
          'Vanakkam! Marina Beach Promenade is right south past the lighthouse!',
          'Filter coffee and hot bajji on Marina sand—nothing better!',
          'Chennai Airport MAA is east down Anna Salai if you fancy flying.',
        ],
        thiruvananthapuram: [
          'Namaskaram to Kerala’s capital! Kovalam Crescent Beach is right along the coast!',
          'East Fort Gopuram looks royal in this light, doesn’t it?',
          'Walk down to Kovalam Beach or take a speedboat from the dock!',
        ],
      };
      return pick(cityReplies[this.cityId]);
    }

    // Ambient chatter
    if (n.isBeachGoer) {
      return pick([
        'Oh, this sea breeze feels amazing!',
        'Anyone up for beach volleyball?',
        'Look at those waves rolling onto the sand!',
        'Thanda nariyal pani, anybody?',
        'Best coastline in the city right here!',
      ]);
    }
    if (this.lightingPreset === 'night') {
      return pick([
        'Neon lights reflecting off wet roads—classic night vibe.',
        'Getting late, better catch an auto home soon.',
        'Monsoon drizzle makes the traffic crazy tonight.',
      ]);
    }
    const ambientPool: Record<CityId, string[]> = {
      mumbai: ['Boss, one cutting chai please!', 'Marine Drive breeze is solid today.', 'Traffic at Bazaar Chowk never sleeps!'],
      ahmedabad: ['Kem chho bhai, Sabarmati looks peaceful!', 'Afternoon heat is real, need cold lassi!', 'Manek Chowk crowd picks up soon.'],
      kochi: ['Fresh catch coming in by the fishing nets!', 'Ferry to Vypeen leaves on the hour.', 'Backwater breeze smells like monsoon rain.'],
      delhi: ['Bhai, Connaught Place traffic is wild!', 'India Gate looks golden this evening.', 'Hot kulhad chai before the metro!'],
      chennai: ['Vanakkam! Marina Beach sundal is ready!', 'Bay of Bengal breeze feels cool today!', 'Check out the lighthouse near the cove!'],
      thiruvananthapuram: ['Kovalam waves look calm today!', 'East Fort market is bustling as usual.', 'Trivandrum sunsets never disappoint!'],
    };
    return pick(ambientPool[this.cityId]);
  }

  private reactNpcsToHorn(hx: number, hz: number): void {
    let spokeOnce = false;
    for (const n of this.npcs) {
      if (!n.alive || n.role !== 'pedestrian') continue;
      const d = Math.hypot(n.x - hx, n.z - hz);
      if (d < 14 && n.speechCooldown <= 0) {
        this.triggerNpcSpeech(
          n,
          this.generateNpcDialogue(n, 'horn'),
          'casual',
          3.0,
          !spokeOnce && d < 10,
        );
        spokeOnce = true;
      }
    }
  }

  private reactNpcsToDanger(dx: number, dz: number, radius: number): void {
    let spokeOnce = false;
    for (const n of this.npcs) {
      if (!n.alive || n.role !== 'pedestrian') continue;
      const d = Math.hypot(n.x - dx, n.z - dz);
      if (d < radius && n.speechCooldown <= 0) {
        n.wanderAngle = Math.atan2(n.x - dx, n.z - dz);
        this.triggerNpcSpeech(
          n,
          this.generateNpcDialogue(n, 'panic'),
          'panic',
          3.2,
          !spokeOnce && d < 14,
        );
        spokeOnce = true;
      }
    }
  }

  private findNearbyTalkNpc(maxDist = 4.2): NpcEntity | null {
    if (this.activeVehicle || this.phase !== 'playing' || this.health <= 0) return null;
    let best: NpcEntity | null = null;
    let bestD = maxDist;
    for (const n of this.npcs) {
      if (!n.alive) continue;
      const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
      if (d < bestD && Math.abs(n.y - this.playerY) < 3.0) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  public talkToNearestNpc(maxDist = 6.5): boolean {
    if (this.phase !== 'playing' || this.activeVehicle || this.activeShop || this.mapOpen || this.health <= 0) {
      return false;
    }
    const npc = this.findNearbyTalkNpc(maxDist);
    if (!npc) return false;
    this.audio.init();
    npc.yaw = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
    npc.talkPauseTimer = 2.8;
    const tone: NpcSpeechBubble['tone'] =
      npc.role === 'police' && this.wantedLevel > 0 ? 'police' : 'reply';
    this.triggerNpcSpeech(
      npc,
      this.generateNpcDialogue(npc, 'reply'),
      tone,
      4.4,
      true,
    );
    this.pushHudSnapshot();
    return true;
  }

  private findNearestEnterableVehicle(): VehicleEntity | null {
    let best: VehicleEntity | null = null;
    let bestD = Infinity;
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      const limit = v.cfg.domain === 'land' ? 3.8 : 5.4;
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < limit && d < bestD && Math.abs(v.y - this.playerY) < 4.5) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private getInteractPrompt(): string | null {
    if (this.activeShop || this.mapOpen || this.storeOpen || this.storyCutscene || this.storyResult) {
      return null;
    }
    if (this.activeVehicle) {
      if (this.activeVehicle.cfg.domain === 'air') {
        return '[W/S] Thrust · [A/D] Steer · [Space/Shift] Climb/Descend · [F] Exit';
      }
      if (this.activeVehicle.cfg.domain === 'water') {
        return '[W/S] Throttle · [A/D] Steer · [H] Horn · [F] Exit Boat';
      }
      return '[F] Exit Vehicle · [H] Horn · [Space] Drift';
    }
    if (this.nearbyShop) {
      let nearName = this.city.shops.find((s) => s.kind === this.nearbyShop)?.name ?? 'Shop';
      if (this.nearbyShop === 'bank') {
        let bestD = Infinity;
        for (const s of this.city.shops) {
          if (s.kind !== 'bank') continue;
          const d = Math.hypot(s.interactX - this.playerX, s.interactZ - this.playerZ);
          if (d < bestD) {
            bestD = d;
            nearName = s.name;
          }
        }
        return `[E] Enter ${nearName} (Vault · Loans · Rob)`;
      }
      if (this.nearbyShop === 'gun') return `[E] Enter ${nearName} (Weapons & Armor)`;
      if (this.nearbyShop === 'car') return `[E] Enter ${nearName} (Cars & Repair)`;
      if (this.nearbyShop === 'paan') return `[E] ${nearName} · Heal HP (Alive Only)`;
    }

    const nearVeh = this.findNearestEnterableVehicle();
    const nearNpc = this.findNearbyTalkNpc(4.2);
    if (nearVeh) {
      const verb =
        nearVeh.cfg.domain === 'air' ? 'Fly' : nearVeh.cfg.domain === 'water' ? 'Board' : 'Drive';
      return nearNpc
        ? `[F] ${verb} ${nearVeh.cfg.displayName} · [T] Talk`
        : `[F] ${verb} ${nearVeh.cfg.displayName}`;
    }
    if (nearNpc) {
      return `[E] / [T] Talk to ${nearNpc.displayName}`;
    }
    return null;
  }

  private pushHudSnapshot(): void {
    const blips: MinimapBlip[] = [];
    if (this.waypoint) {
      blips.push({
        x: this.waypoint.x,
        z: this.waypoint.z,
        type: 'waypoint',
      });
    }
    blips.push({
      x: this.city.airportCoords.x,
      z: this.city.airportCoords.z,
      type: 'airport',
    });
    for (const s of this.city.shops) {
      blips.push({
        x: s.interactX,
        z: s.interactZ,
        type: 'shop',
        shopKind: s.kind,
      });
    }
    for (const v of this.vehicles) {
      if (v.destroyed || v === this.activeVehicle) continue;
      blips.push({
        x: v.x,
        z: v.z,
        type: v.kind === 'police' || v.aiDriver === 'police' ? 'police' : 'vehicle',
        kind: v.kind,
        yaw: v.yaw,
        isTraffic: v.aiDriver === 'traffic',
      });
    }
    if (this.storyMission?.targetPoint) {
      blips.push({
        x: this.storyMission.targetPoint.x,
        z: this.storyMission.targetPoint.z,
        type: 'story',
      });
    }
    for (const prop of this.storyProps) {
      if (!prop.destroyed) {
        blips.push({ x: prop.x, z: prop.z, type: 'story' });
      }
    }
    for (const n of this.npcs) {
      if (!n.alive) continue;
      blips.push({
        x: n.x,
        z: n.z,
        type: n.isStoryHostile ? 'enemy' : n.role === 'police' ? 'police' : 'pedestrian',
        yaw: n.yaw,
      });
    }
    for (const pk of this.pickups) {
      blips.push({ x: pk.x, z: pk.z, type: 'pickup' });
    }

    // Project active nearby NPC speech bubbles to normalized screen % (max 3 closest, never behind camera)
    const npcBubbles: NpcSpeechBubble[] = [];
    if (this.phase === 'playing' && !this.mapOpen && !this.activeShop && !this.storeOpen) {
      const camX = this.camera.position.x;
      const camZ = this.camera.position.z;
      const candidates: { dist: number; bubble: NpcSpeechBubble }[] = [];
      for (const n of this.npcs) {
        if (!n.alive || !n.speechText || n.speechTimer <= 0) continue;
        const dist = Math.hypot(n.x - camX, n.z - camZ);
        if (dist > 26) continue;
        _v1.set(n.x, n.y + 2.28, n.z).project(this.camera);
        if (_v1.z < -1 || _v1.z > 1) continue;
        if (Math.abs(_v1.x) > 0.94 || Math.abs(_v1.y) > 0.92) continue;
        const fadeOut = Math.min(1, n.speechTimer / 0.6);
        const distAlpha = THREE.MathUtils.clamp(1.25 - dist / 28, 0.4, 1);
        candidates.push({
          dist,
          bubble: {
            id: n.id,
            speaker: n.displayName,
            text: n.speechText,
            tone: n.speechTone,
            screenX: (_v1.x * 0.5 + 0.5) * 100,
            screenY: (-_v1.y * 0.5 + 0.5) * 100,
            opacity: Number((fadeOut * distAlpha).toFixed(2)),
          },
        });
      }
      candidates.sort((a, b) => a.dist - b.dist);
      for (let i = 0; i < Math.min(3, candidates.length); i++) {
        npcBubbles.push(candidates[i].bubble);
      }
    }

    const px = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const py = this.activeVehicle ? this.activeVehicle.y : this.playerY;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    const speedMs = this.activeVehicle
      ? Math.hypot(this.activeVehicle.vx, this.activeVehicle.vz)
      : Math.hypot(this.playerVx, this.playerVz);

    const timeLabels: Record<LightingPreset, string> = {
      dusk: '17:42 · MONSOON DUSK',
      noon: '13:15 · HEAT HAZE',
      night: '22:30 · NEON RAIN',
    };

    this.onHudUpdate({
      phase: this.phase,
      cityId: this.cityId,
      cityName: CITY_CONFIGS[this.cityId].name,
      health: this.health > 0 ? Math.max(1, Math.round(this.health)) : 0,
      maxHealth: this.maxHealth,
      armor: this.armor > 0 ? Math.max(1, Math.round(this.armor)) : 0,
      maxArmor: this.maxArmor,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      isSprinting: this.isSprinting,
      staminaExhausted: this.staminaExhausted,
      money: this.money,
      bankBalance: this.bankBalance,
      bankLoan: this.bankLoan,
      bankHeistCooldownSec: Math.ceil(this.bankHeistCooldown),
      bankNotice: this.bankNotice,
      bharatCoins: this.bharatCoins,
      vipUnlocked: this.vipUnlocked,
      ownedStorePacks: this.ownedStorePacks,
      storeOpen: this.storeOpen,
      storeNotice: this.storeNotice,
      lastStoreReceipt: this.lastStoreReceipt,
      storeReceipts: this.storeReceipts,
      wantedLevel: this.wantedLevel,
      wantedCooldownPct:
        this.wantedLevel > 0
          ? Math.max(0, Math.min(1, this.wantedDecayTimer / BombayGameEngine.WANTED_COOLDOWN_SEC))
          : 0,
      activeWeapon: this.activeWeapon,
      inventory: {
        lathi: { ...this.inventory.lathi },
        pistol: { ...this.inventory.pistol },
        ak47: { ...this.inventory.ak47 },
        rpg: { ...this.inventory.rpg },
      },
      reloading: this.isReloading,
      isAiming: this.isAiming,
      inVehicle: Boolean(this.activeVehicle),
      vehicleKind: this.activeVehicle?.kind ?? null,
      vehicleDomain: this.activeVehicle?.cfg.domain ?? null,
      vehicleName: this.activeVehicle ? this.activeVehicle.cfg.displayName : '',
      vehicleHpPct: this.activeVehicle
        ? Math.max(0, this.activeVehicle.hp / this.activeVehicle.cfg.maxHp)
        : 1,
      speedKmh: Math.round(speedMs * 3.6),
      altitudeM: Math.max(0, Math.round(py)),
      district: this.getDistrictName(px, pz),
      interactPrompt: this.getInteractPrompt(),
      nearbyShop: this.nearbyShop,
      activeShop: this.activeShop,
      mapOpen: this.mapOpen,
      waypoint: this.waypoint,
      radioOn: this.audio.radioOn,
      radioStation: CITY_CONFIGS[this.cityId].radioStation,
      muted: this.audio.muted,
      pointerLocked: this.pointerLocked,
      kills: this.kills,
      timeOfDayLabel: timeLabels[this.lightingPreset],
      lightingPreset: this.lightingPreset,
      graphicsQuality: this.graphicsQuality,
      effectiveGraphicsTier: this.getEffectiveGraphicsTier(),
      playerX: px,
      playerZ: pz,
      playerYaw: this.camYaw,
      blips,
      buildings: this.city.buildings,
      roads: this.city.roads,
      beaches: this.city.beaches,
      shops: this.city.shops,
      npcBubbles,
      airportCoords: this.city.airportCoords,
      worldMinX: this.city.worldMinX,
      worldMinZ: this.city.worldMinZ,
      worldHalfSize: this.city.worldHalfSize,
      worldMaxX: this.city.worldMaxX,
      activeCheats: Array.from(this.activeCheats),
      cheatNotice: this.cheatNotice,
      crosshairSpread:
        WEAPON_SPECS[this.activeWeapon].spread * 350 +
        this.recoilKick * 14 +
        (this.isAiming ? -4 : 0),
      hitMarkerAlpha: this.hitMarkerAlpha,
      damageFlashAlpha: this.damageFlashAlpha,
      story: this.buildStoryHudState(),
    });
  }

  // =========================================================================
  // AEGIS HORIZON — 6-CITY CONNECTED STORY SAGA & 3D CUTSCENE DIRECTOR
  // =========================================================================

  private getCompletedChapterNumbers(): number[] {
    return STORY_CHAPTERS.filter((ch) =>
      this.completedMissionIds.includes(ch.finaleMissionId),
    ).map((ch) => ch.chapterNumber);
  }

  private syncChapterPerks(): void {
    this.maxArmor = this.completedMissionIds.includes('ch4_m2_data_vault') ? 125 : 100;
  }

  private getStoryVehicleAccelMult(): number {
    return this.completedMissionIds.includes('m11_nariman_finale') ? 1.08 : 1;
  }

  private getStoryVehicleSpeedMult(): number {
    return this.completedMissionIds.includes('ch2_m2_highway_ledger') ? 1.1 : 1;
  }

  private getCutsceneVoicePitch(characterId: StoryCharacterId): number {
    if (
      characterId === 'meera' ||
      characterId === 'nair' ||
      characterId === 'kavya' ||
      characterId === 'ananya' ||
      characterId === 'meenu' ||
      characterId === 'divya' ||
      characterId === 'rhea'
    ) {
      return 1.12;
    }
    return 0.94;
  }

  public startCampaignFromMenu(): void {
    const nextMission =
      STORY_MISSIONS.find((m) => !m.isPostGame && !this.completedMissionIds.includes(m.id)) ??
      STORY_MISSIONS[0];
    this.startStoryMission(nextMission.id);
  }

  public startStoryMission(missionId: StoryMissionId): void {
    const spec = STORY_MISSIONS.find((m) => m.id === missionId);
    if (!spec || this.disposed) return;

    // Auto-switch 3D city to match the chapter/contract location
    if (this.cityId !== spec.cityId) {
      this.switchCity(spec.cityId);
    }

    this.audio.init();
    this.clearStoryEntities();
    this.storyResult = null;
    this.syncChapterPerks();
    this.resetPlayerState();
    this.storeOpen = false;
    this.mapOpen = false;
    this.activeShop = null;
    this.waypoint = null;
    this.startGraceTimer = 0.7;

    if (spec.recommendedWeapon) {
      this.activeWeapon = spec.recommendedWeapon;
      this.syncPlayerWeaponVisual();
    }

    this.storyMission = {
      spec,
      stageIndex: 0,
      stageTotal: this.getMissionStageTotal(spec.id),
      objectiveText: spec.summary,
      progressPct: null,
      timerSec: null,
      speedLimitKmh: null,
      suspicionPct: null,
      stageElapsed: 0,
      checkpointIndex: 0,
      targetPoint: null,
      targetVehicleId: null,
      waveIndex: 0,
    };

    this.phase = 'playing';
    this.onPhaseChange('playing');
    this.beginCutscene(spec.introCutscene, spec, false);
  }

  private getMissionStageTotal(id: StoryMissionId): number {
    if (
      id === 'm6_eastern_freeway' ||
      id === 'm11_nariman_finale' ||
      id === 'ch2_m1_ecu_intercept' ||
      id === 'ch5_m2_shipping_chokepoint' ||
      id === 'ch6_m1_ring_road_convoy' ||
      id === 'ch6_m2_command_hub_finale'
    ) {
      return 3;
    }
    if (
      id === 'm1_rain_over_worli' ||
      id === 'm2_ghost_in_lanes' ||
      id === 'm3_kaali_peeli' ||
      id === 'm5_dabbawala_drop' ||
      id === 'm8_shakti_mills' ||
      id === 'm9_port_lockdown' ||
      id === 'ch2_m2_highway_ledger' ||
      id === 'ch3_m1_backwater_swap' ||
      id === 'ch3_m2_tariff_ledger' ||
      id === 'ch4_m1_coastal_cipher' ||
      id === 'ch4_m2_data_vault' ||
      id === 'ch5_m1_madras_turbo' ||
      id === 'post_courier_contract' ||
      id === 'post_backwater_haul' ||
      id === 'post_capital_convoy'
    ) {
      return 2;
    }
    return 1;
  }

  private getStoryActorOffsets(chars: StoryCharacterId[]): { charId: StoryCharacterId; dx: number; dz: number; yaw: number }[] {
    if (chars.length <= 1) {
      return [{ charId: chars[0] ?? 'rony', dx: 0, dz: 0, yaw: 0 }];
    }
    if (chars.length === 2) {
      return [
        { charId: chars[0], dx: -0.95, dz: 0, yaw: 0.42 },
        { charId: chars[1], dx: 0.95, dz: 0.15, yaw: -0.42 },
      ];
    }
    return chars.slice(0, 3).map((c, idx) => ({
      charId: c,
      dx: (idx - 1) * 1.25,
      dz: idx === 1 ? -0.35 : 0.2,
      yaw: idx === 0 ? 0.35 : idx === 2 ? -0.35 : 0,
    }));
  }

  private beginCutscene(spec: StoryCutsceneSpec, mission: StoryMissionSpec, isOutro: boolean): void {
    this.clearCutsceneActors();
    this.clearAllInputs();
    this.activeShop = null;
    this.mapOpen = false;
    this.storeOpen = false;
    this.audio.stopSpeech();
    this.audio.updateEngine(false, 0);
    this.audio.updateSiren(0, this.elapsed);
    this.applyLightingPreset(spec.lighting);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }

    this.playerVisuals.root.visible = false;

    const actorsGroup = new THREE.Group();
    const uniqueChars: StoryCharacterId[] = [];
    for (const f of spec.frames) {
      if (!uniqueChars.includes(f.characterId)) {
        uniqueChars.push(f.characterId);
      }
    }
    if (uniqueChars.length === 0) uniqueChars.push('rony');

    const placements = this.getStoryActorOffsets(uniqueChars);
    const cosY = Math.cos(spec.anchor.yaw);
    const sinY = Math.sin(spec.anchor.yaw);

    const actors = placements.map((p) => {
      const visuals = buildCharacterModel('pedestrian', this.textures, undefined, this.isSoftwareGl, false, p.charId);
      const wx = spec.anchor.x + p.dx * cosY + p.dz * sinY;
      const wz = spec.anchor.z - p.dx * sinY + p.dz * cosY;
      const wy = this.getBeachFloorY(wx, wz) ?? 0;
      const worldYaw = spec.anchor.yaw + p.yaw;
      visuals.root.position.set(wx, wy, wz);
      visuals.root.rotation.y = worldYaw;
      actorsGroup.add(visuals.root);
      return {
        charId: p.charId,
        visuals,
        baseX: wx,
        baseZ: wz,
        baseYaw: worldYaw,
      };
    });

    this.scene.add(actorsGroup);
    this.storyCutscene = {
      spec,
      mission,
      isOutro,
      frameIndex: 0,
      frameElapsed: 0,
      actorsGroup,
      actors,
    };

    const firstFrame = spec.frames[0];
    if (firstFrame) {
      this.audio.speakNpcLine(firstFrame.line, 'pedestrian', this.getCutsceneVoicePitch(firstFrame.characterId), true);
    }
    this.pushHudSnapshot();
  }

  private stepCutscene(dt: number): void {
    const cs = this.storyCutscene;
    if (!cs) return;
    cs.frameElapsed += dt;
    const frame = cs.spec.frames[cs.frameIndex] ?? cs.spec.frames[0];
    if (!frame) return;

    const focusActor = cs.actors.find((a) => a.charId === frame.characterId) ?? cs.actors[0];
    const ax = focusActor ? focusActor.baseX : cs.spec.anchor.x;
    const az = focusActor ? focusActor.baseZ : cs.spec.anchor.z;

    const drift = Math.sin(cs.frameElapsed * 0.45) * 0.25;
    const targetCamX = ax + frame.cameraOffset[0] + drift;
    const targetCamY = frame.cameraOffset[1];
    const targetCamZ = az + frame.cameraOffset[2];
    const targetLookX = ax + frame.lookOffset[0];
    const targetLookY = frame.lookOffset[1];
    const targetLookZ = az + frame.lookOffset[2];

    const lerpAmt = 1 - Math.exp(-5.5 * dt);
    this.camPos.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), lerpAmt);
    this.camLook.lerp(new THREE.Vector3(targetLookX, targetLookY, targetLookZ), lerpAmt);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    for (const actor of cs.actors) {
      const speaking = actor.charId === frame.characterId;
      const bob = Math.sin(this.elapsed * 2.2 + actor.baseX) * 0.015;
      actor.visuals.torso.scale.y = 1 + bob;
      actor.visuals.leftArmPivot.rotation.x = speaking ? -0.35 + Math.sin(this.elapsed * 4.8) * 0.14 : -0.06;
      actor.visuals.rightArmPivot.rotation.x = speaking ? -0.68 + Math.cos(this.elapsed * 5.6) * 0.2 : -0.06;
      actor.visuals.leftForearmPivot.rotation.x = speaking ? -0.58 : -0.18;
      actor.visuals.rightForearmPivot.rotation.x = speaking ? -0.75 + Math.sin(this.elapsed * 5.6) * 0.18 : -0.18;
      actor.visuals.head.rotation.y = speaking ? Math.sin(this.elapsed * 1.9) * 0.12 : 0;
    }

    this.skyDome.position.copy(this.camera.position);
    this.stepRain(dt, ax, az);
    this.stepDustClouds(dt, ax, az);
    this.updateDynamicStreetAndVehicleLights(ax, az);
  }

  public advanceCutscene(): void {
    const cs = this.storyCutscene;
    if (!cs) return;
    this.audio.stopSpeech();
    if (cs.frameIndex + 1 < cs.spec.frames.length) {
      cs.frameIndex++;
      cs.frameElapsed = 0;
      const f = cs.spec.frames[cs.frameIndex];
      if (f) {
        this.audio.speakNpcLine(f.line, 'pedestrian', this.getCutsceneVoicePitch(f.characterId), true);
      }
      this.pushHudSnapshot();
      return;
    }
    this.finishCutscene();
  }

  public skipCutscene(): void {
    if (!this.storyCutscene) return;
    this.audio.stopSpeech();
    this.finishCutscene();
  }

  private finishCutscene(): void {
    const cs = this.storyCutscene;
    if (!cs) return;
    const { mission, isOutro } = cs;
    this.clearCutsceneActors();
    this.storyCutscene = null;
    this.playerVisuals.root.visible = true;

    if (isOutro) {
      this.finalizeMissionRewards(mission);
    } else {
      this.launchMissionGameplay(mission);
    }
  }

  private launchMissionGameplay(spec: StoryMissionSpec): void {
    this.clearStoryEntities();
    this.applyLightingPreset(spec.lighting);

    const safeStart = this.resolveCircleWorldCollision(spec.startPos.x, spec.startPos.z, 0.7, true, 0, true);
    this.playerX = safeStart.x;
    this.playerZ = safeStart.z;
    this.playerY = this.getDockFloorY(safeStart.x, safeStart.z) ?? this.getBeachFloorY(safeStart.x, safeStart.z) ?? 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.playerYaw = spec.startPos.yaw;
    this.camYaw = spec.startPos.yaw;
    this.camPitch = 0.24;
    this.syncChapterPerks();
    this.health = this.maxHealth;
    this.armor = Math.max(
      this.armor,
      this.vipUnlocked || this.maxArmor > 100 ? this.maxArmor : 75,
    );
    this.stamina = this.maxStamina;
    this.wantedLevel = 0;
    this.wantedHeat = 0;

    if (this.completedMissionIds.includes('ch3_m2_tariff_ledger')) {
      this.inventory.pistol.reserve = Math.max(this.inventory.pistol.reserve, 96);
      this.inventory.ak47.reserve = Math.max(this.inventory.ak47.reserve, 210);
      this.inventory.rpg.reserve = Math.max(this.inventory.rpg.reserve, 8);
    }

    if (spec.recommendedWeapon) {
      this.activeWeapon = spec.recommendedWeapon;
      this.inventory[spec.recommendedWeapon].reserve = Math.max(
        this.inventory[spec.recommendedWeapon].reserve,
        spec.recommendedWeapon === 'rpg' ? 8 : 180,
      );
      this.syncPlayerWeaponVisual();
    }

    if (spec.startVehicle) {
      const veh = this.spawnVehicle(spec.startVehicle, safeStart.x, safeStart.z, spec.startPos.yaw, 'none');
      veh.isStoryTarget = false;
      this.activeVehicle = veh;
      if (veh.kind === 'bullet') {
        this.syncMotorcycleRider(1, true);
      } else {
        this.playerVisuals.root.visible = false;
      }
    }

    const st = this.storyMission;
    if (!st) return;
    st.stageIndex = 0;
    st.stageElapsed = 0;
    st.checkpointIndex = 0;
    st.waveIndex = 0;

    switch (spec.id) {
      case 'm1_rain_over_worli': {
        st.objectiveText = 'Drive onto the Bandra–Worli Sea Link';
        st.timerSec = 80;
        st.targetPoint = { x: -20, z: 108, radius: 11 };
        this.spawnVehicle('suv', 18, 108, -Math.PI * 0.5, 'none');
        this.spawnVehicle('suv', 44, 108, -Math.PI * 0.5, 'none');
        this.spawnNpc('pedestrian', 18, 102, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', 44, 102, undefined, false, 'mercenary', true);
        break;
      }
      case 'm2_ghost_in_lanes': {
        st.objectiveText = 'Slip past patrols into Dharavi Lanes';
        st.timerSec = 95;
        st.targetPoint = { x: -55, z: -55, radius: 9 };
        this.spawnNpc('police', -22, -26);
        this.spawnNpc('police', -36, -34);
        break;
      }
      case 'm3_kaali_peeli': {
        st.objectiveText = 'Drive smoothly (<= 58 km/h) while Meera clones the phone';
        st.speedLimitKmh = 58;
        st.suspicionPct = 0;
        st.progressPct = 0;
        st.targetPoint = { x: -30, z: 30, radius: 10 };
        break;
      }
      case 'm4_linking_road': {
        st.objectiveText = 'Pass Bandra Checkpoint 1 / 6';
        st.timerSec = 100;
        st.progressPct = 0;
        st.targetPoint = { x: -30, z: -30, radius: 11 };
        break;
      }
      case 'm5_dabbawala_drop': {
        st.objectiveText = 'Deliver tiffin hardware through Dadar checkpoint 1 / 2';
        st.timerSec = 90;
        st.targetPoint = { x: -30, z: -28, radius: 10 };
        this.spawnNpc('pedestrian', 26, -24, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', 32, -20, undefined, false, 'mercenary', true);
        break;
      }
      case 'm6_eastern_freeway': {
        st.objectiveText = 'Intercept Rathore’s armored payroll convoy';
        st.targetPoint = { x: -28, z: 58, radius: 13 };
        const convoy = this.spawnVehicle('suv', -28, 58, Math.PI * 0.5, 'none');
        convoy.isStoryTarget = true;
        convoy.hp = 240;
        st.targetVehicleId = convoy.id;
        this.spawnNpc('pedestrian', -33, 55, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -23, 55, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -28, 63, undefined, false, 'mercenary', true);
        break;
      }
      case 'm7_signal_lost': {
        st.objectiveText = 'Destroy all 3 Lower Parel signal relays (0 / 3)';
        st.timerSec = 125;
        st.progressPct = 0;
        this.spawnStoryProp('relay', -58, -22);
        this.spawnStoryProp('relay', -26, -48);
        this.spawnStoryProp('relay', -84, -46);
        this.spawnNpc('pedestrian', -55, -26, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -24, -52, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -80, -48, undefined, false, 'mercenary', true);
        st.targetPoint = { x: -58, z: -22, radius: 9 };
        break;
      }
      case 'm8_shakti_mills': {
        st.objectiveText = 'Eliminate Rathore’s tactical ambush squad (0 / 6)';
        st.progressPct = 0;
        st.targetPoint = { x: -56, z: -56, radius: 14 };
        const offsets = [
          [-16, -12],
          [16, -12],
          [-14, 14],
          [15, 13],
          [0, -18],
          [0, 18],
        ];
        for (const [dx, dz] of offsets) {
          this.spawnNpc('pedestrian', -56 + dx, -56 + dz, undefined, false, 'mercenary', true);
        }
        this.spawnVehicle('bullet', -72, -40, Math.PI, 'none');
        break;
      }
      case 'm9_port_lockdown': {
        st.objectiveText = 'Destroy 3 contraband fuel depots at Mazgaon Docks (0 / 3)';
        st.progressPct = 0;
        this.spawnStoryProp('fuel', 44, 96);
        this.spawnStoryProp('fuel', 64, 102);
        this.spawnStoryProp('fuel', 56, 86);
        this.spawnNpc('pedestrian', 48, 92, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', 60, 96, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', 52, 82, undefined, false, 'mercenary', true);
        this.spawnVehicle('boat', 55, 128, 0, 'none');
        st.targetPoint = { x: 44, z: 96, radius: 9 };
        break;
      }
      case 'm10_eye_of_storm': {
        st.objectiveText = 'Defend Worli relay station while Meera uploads expose (0%)';
        st.progressPct = 0;
        st.targetPoint = { x: -88, z: 60, radius: 14 };
        this.spawnNpc('pedestrian', -74, 54, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -72, 66, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -88, 44, undefined, false, 'mercenary', true);
        break;
      }
      case 'm11_nariman_finale': {
        st.objectiveText = 'Phase 1 · Clear Rathore’s Nariman Point guards (0 / 5)';
        st.progressPct = 0;
        st.targetPoint = { x: 82, z: 82, radius: 14 };
        const guardPts = [
          [72, 76],
          [92, 76],
          [74, 90],
          [90, 90],
          [82, 68],
        ];
        for (const [gx, gz] of guardPts) {
          this.spawnNpc('pedestrian', gx, gz, undefined, false, 'mercenary', true);
        }
        this.spawnVehicle('boat', 59.4, 130, 0, 'none');
        break;
      }
      case 'post_sealink_trial': {
        st.objectiveText = 'Sea Link Time Trial · Checkpoint 1 / 5';
        st.timerSec = 70;
        st.progressPct = 0;
        st.targetPoint = { x: -35, z: 108, radius: 11 };
        break;
      }
      case 'post_turf_defense': {
        st.objectiveText = 'Clear Syndicate Enforcers around Bazaar Chowk (0 / 6)';
        st.progressPct = 0;
        st.targetPoint = { x: 0, z: 0, radius: 16 };
        const pts = [
          [-18, -14],
          [18, -14],
          [-20, 14],
          [20, 14],
          [0, -22],
          [0, 22],
        ];
        for (const [ex, ez] of pts) {
          this.spawnNpc('pedestrian', ex, ez, undefined, false, 'mercenary', true);
        }
        break;
      }
      case 'post_courier_contract': {
        st.objectiveText = 'Pick up express press drive at Marine Drive';
        st.timerSec = 95;
        st.targetPoint = { x: 10, z: 108, radius: 10 };
        break;
      }
      case 'ch2_m1_ecu_intercept': {
        st.objectiveText = 'Intercept J.K. Modi’s freight convoy on SG Highway';
        st.targetPoint = { x: 40, z: 38, radius: 13 };
        const convoy = this.spawnVehicle('suv', 40, 38, Math.PI * 0.5, 'none');
        convoy.isStoryTarget = true;
        convoy.hp = 240;
        st.targetVehicleId = convoy.id;
        this.spawnNpc('pedestrian', 35, 34, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', 45, 34, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', 40, 44, undefined, false, 'mercenary', true);
        break;
      }
      case 'ch2_m2_highway_ledger': {
        st.objectiveText = 'SG Night Crew Circuit · Checkpoint 1 / 4';
        st.timerSec = 135;
        st.progressPct = 0;
        st.targetPoint = { x: -40, z: -28, radius: 11 };
        break;
      }
      case 'ch3_m1_backwater_swap': {
        st.objectiveText = 'Destroy 3 contraband harbor depots at Fort Kochi Pier (0 / 3)';
        st.progressPct = 0;
        this.spawnStoryProp('fuel', -48, 94);
        this.spawnStoryProp('fuel', -62, 98);
        this.spawnStoryProp('fuel', -54, 108);
        this.spawnNpc('pedestrian', -45, 90, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -64, 92, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -55, 102, undefined, false, 'mercenary', true);
        this.spawnVehicle('boat', -55, 128, 0, 'none');
        st.targetPoint = { x: -48, z: 94, radius: 9 };
        break;
      }
      case 'ch3_m2_tariff_ledger': {
        st.objectiveText = 'Phase 1 · Clear Matt Thomas’s dockside strike force (0 / 5)';
        st.progressPct = 0;
        st.targetPoint = { x: 26, z: 28, radius: 14 };
        const guards = [
          [16, 22],
          [36, 22],
          [16, 36],
          [36, 36],
          [26, 14],
        ];
        for (const [gx, gz] of guards) {
          this.spawnNpc('pedestrian', gx, gz, undefined, false, 'mercenary', true);
        }
        break;
      }
      case 'ch4_m1_coastal_cipher': {
        st.objectiveText = 'Coastline Riders Run · Checkpoint 1 / 4';
        st.timerSec = 135;
        st.progressPct = 0;
        st.targetPoint = { x: -34, z: 90, radius: 11 };
        break;
      }
      case 'ch4_m2_data_vault': {
        st.objectiveText = 'Phase 1 · Eliminate P.K. Nair’s Data Vault guards (0 / 5)';
        st.progressPct = 0;
        st.targetPoint = { x: -34, z: -34, radius: 14 };
        const guards = [
          [-44, -26],
          [-24, -26],
          [-44, -42],
          [-24, -42],
          [-34, -18],
        ];
        for (const [gx, gz] of guards) {
          this.spawnNpc('pedestrian', gx, gz, undefined, false, 'mercenary', true);
        }
        break;
      }
      case 'ch5_m1_madras_turbo': {
        st.objectiveText = 'Marina Drift Circuit · Checkpoint 1 / 4';
        st.timerSec = 130;
        st.progressPct = 0;
        st.targetPoint = { x: -26, z: 92, radius: 11 };
        break;
      }
      case 'ch5_m2_shipping_chokepoint': {
        st.objectiveText = 'Intercept Suri Reddy’s armored tender SUV on Anna Salai';
        st.targetPoint = { x: -26, z: -28, radius: 13 };
        const convoy = this.spawnVehicle('suv', -26, -28, Math.PI * 0.5, 'none');
        convoy.isStoryTarget = true;
        convoy.hp = 260;
        st.targetVehicleId = convoy.id;
        this.spawnNpc('pedestrian', -31, -32, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -21, -32, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', -26, -20, undefined, false, 'mercenary', true);
        break;
      }
      case 'ch6_m1_ring_road_convoy': {
        st.objectiveText = 'Destroy 3 Aegis command relays on Ring Road (0 / 3)';
        st.timerSec = 145;
        st.progressPct = 0;
        this.spawnStoryProp('relay', -38, -38);
        this.spawnStoryProp('relay', 38, -38);
        this.spawnStoryProp('relay', 38, 38);
        this.spawnNpc('pedestrian', -42, -34, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', 34, -42, undefined, false, 'mercenary', true);
        this.spawnNpc('pedestrian', 42, 34, undefined, false, 'mercenary', true);
        st.targetPoint = { x: -38, z: -38, radius: 9 };
        break;
      }
      case 'ch6_m2_command_hub_finale': {
        st.objectiveText = 'Phase 1 · Clear D.K. Bansal’s Kartavya Path guard (0 / 6)';
        st.progressPct = 0;
        st.targetPoint = { x: 38, z: 38, radius: 15 };
        const guards = [
          [26, 34],
          [48, 34],
          [28, 46],
          [48, 46],
          [38, 22],
          [38, 54],
        ];
        for (const [gx, gz] of guards) {
          this.spawnNpc('pedestrian', gx, gz, undefined, false, 'mercenary', true);
        }
        break;
      }
      case 'post_sg_drift': {
        st.objectiveText = 'SG Highway Midnight Sprint · Checkpoint 1 / 5';
        st.timerSec = 75;
        st.progressPct = 0;
        st.targetPoint = { x: 40, z: 92, radius: 11 };
        break;
      }
      case 'post_backwater_haul': {
        st.objectiveText = 'Clear Aegis Maritime holdouts at Fort Kochi Quay (0 / 5)';
        st.progressPct = 0;
        st.targetPoint = { x: -22, z: 28, radius: 14 };
        const pts = [
          [-32, 22],
          [-12, 22],
          [-32, 36],
          [-12, 36],
          [-22, 14],
        ];
        for (const [ex, ez] of pts) {
          this.spawnNpc('pedestrian', ex, ez, undefined, false, 'mercenary', true);
        }
        break;
      }
      case 'post_capital_convoy': {
        st.objectiveText = 'Sweep Aegis enforcers at Connaught Circle South (0 / 5)';
        st.progressPct = 0;
        st.targetPoint = { x: -38, z: 38, radius: 14 };
        const pts = [
          [-48, 32],
          [-28, 32],
          [-48, 46],
          [-28, 46],
          [-38, 24],
        ];
        for (const [ex, ez] of pts) {
          this.spawnNpc('pedestrian', ex, ez, undefined, false, 'mercenary', true);
        }
        break;
      }
    }

    this.syncStoryBeacon(st.targetPoint);
    this.camPos.set(
      this.playerX - Math.sin(this.camYaw) * 6,
      this.playerY + 3.5,
      this.playerZ - Math.cos(this.camYaw) * 6,
    );
    this.camLook.set(this.playerX, this.playerY + 1.4, this.playerZ);
    this.pushHudSnapshot();
  }

  private stepStoryMission(dt: number): void {
    const st = this.storyMission;
    if (!st || this.storyCutscene || this.storyResult || this.phase !== 'playing') return;

    st.stageElapsed += dt;
    if (st.timerSec !== null) {
      st.timerSec -= dt;
      if (st.timerSec <= 0) {
        st.timerSec = 0;
        this.failStoryMission('Time ran out before you could complete the objective.');
        return;
      }
    }

    const px = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    const speedKmh = this.activeVehicle
      ? Math.round(Math.hypot(this.activeVehicle.vx, this.activeVehicle.vz) * 3.6)
      : Math.round(Math.hypot(this.playerVx, this.playerVz) * 3.6);

    const aliveHostiles = this.npcs.filter((n) => n.alive && n.isStoryHostile).length;

    switch (st.spec.id) {
      case 'm1_rain_over_worli': {
        if (st.stageIndex === 0 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          st.stageIndex = 1;
          st.objectiveText = 'Break through the ambush and reach Ballard Estate';
          st.targetPoint = { x: 82, z: 30, radius: 11 };
          this.audio.playPickup();
        } else if (st.stageIndex === 1 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'm2_ghost_in_lanes': {
        if (st.stageIndex === 0 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          st.stageIndex = 1;
          st.objectiveText = 'Reach Meera Deshmukh’s print shop in Dharavi';
          st.targetPoint = { x: -82, z: -72, radius: 9 };
          this.audio.playPickup();
        } else if (st.stageIndex === 1 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'm3_kaali_peeli': {
        if (st.stageIndex === 0) {
          const checkpoints = [
            { x: -30, z: 30, radius: 10 },
            { x: 0, z: -30, radius: 10 },
            { x: 30, z: -30, radius: 10 },
          ];
          if (st.speedLimitKmh && speedKmh > st.speedLimitKmh) {
            st.suspicionPct = Math.min(100, (st.suspicionPct ?? 0) + dt * 26);
          } else {
            st.suspicionPct = Math.max(0, (st.suspicionPct ?? 0) - dt * 11);
          }
          if ((st.suspicionPct ?? 0) >= 100) {
            this.failStoryMission('Driving too fast blew your Kaali-Peeli cover!');
            return;
          }
          if (this.activeVehicle?.kind === 'taxi' && speedKmh >= 8 && speedKmh <= 58) {
            st.progressPct = Math.min(99, (st.progressPct ?? 0) + dt * 5.2);
          }
          const cp = checkpoints[st.checkpointIndex];
          if (cp && Math.hypot(px - cp.x, pz - cp.z) <= cp.radius) {
            st.checkpointIndex++;
            st.progressPct = Math.min(100, Math.max(st.progressPct ?? 0, Math.round((st.checkpointIndex / checkpoints.length) * 100)));
            this.audio.playPickup();
            if (st.checkpointIndex >= checkpoints.length) {
              st.stageIndex = 1;
              st.speedLimitKmh = null;
              st.suspicionPct = null;
              st.progressPct = null;
              st.objectiveText = 'Phone cloned! Lose Rathore’s tails and reach Fort side street';
              st.targetPoint = { x: -30, z: 30, radius: 10 };
              st.timerSec = 65;
              this.spawnNpc('pedestrian', 18, -18, undefined, false, 'mercenary', true);
              this.spawnNpc('pedestrian', -12, 8, undefined, false, 'mercenary', true);
            } else {
              st.targetPoint = checkpoints[st.checkpointIndex];
            }
          }
        } else if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'm4_linking_road': {
        const racePts = [
          { x: -30, z: -30, radius: 11 },
          { x: 30, z: -30, radius: 11 },
          { x: 82, z: 0, radius: 11 },
          { x: 30, z: 58, radius: 11 },
          { x: -30, z: 58, radius: 11 },
          { x: -30, z: 90, radius: 11 },
        ];
        const cp = racePts[st.checkpointIndex];
        if (cp && Math.hypot(px - cp.x, pz - cp.z) <= cp.radius) {
          st.checkpointIndex++;
          st.progressPct = Math.round((st.checkpointIndex / racePts.length) * 100);
          this.audio.playPickup();
          if (st.checkpointIndex >= racePts.length) {
            this.completeStoryMission();
            return;
          }
          st.objectiveText = `Pass Bandra Checkpoint ${st.checkpointIndex + 1} / ${racePts.length}`;
          st.targetPoint = racePts[st.checkpointIndex];
        }
        break;
      }
      case 'm5_dabbawala_drop': {
        if (st.stageIndex === 0) {
          const pts = [
            { x: -30, z: -28, radius: 10 },
            { x: 28, z: -28, radius: 10 },
          ];
          const cp = pts[st.checkpointIndex];
          if (cp && Math.hypot(px - cp.x, pz - cp.z) <= cp.radius) {
            st.checkpointIndex++;
            this.audio.playPickup();
            if (st.checkpointIndex >= pts.length) {
              st.stageIndex = 1;
              st.objectiveText = 'Deliver steel tiffin hardware to Fort Heritage Precinct';
              st.targetPoint = { x: 82, z: 48, radius: 10 };
            } else {
              st.objectiveText = 'Deliver tiffin hardware through Dadar checkpoint 2 / 2';
              st.targetPoint = pts[st.checkpointIndex];
            }
          }
        } else if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'm6_eastern_freeway': {
        if (st.stageIndex === 0) {
          if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
            st.stageIndex = 1;
            st.objectiveText = `Eliminate convoy escorts (${3 - aliveHostiles} / 3)`;
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 1) {
          st.objectiveText = `Eliminate convoy escorts (${Math.max(0, 3 - aliveHostiles)} / 3)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 2;
            st.objectiveText = 'Haul the payroll to Sewri Warehouse Yard & evade 3★ alert';
            st.targetPoint = { x: 82, z: -30, radius: 11 };
            this.wantedLevel = 3;
            this.wantedHeat = 220;
            this.wantedDecayTimer = BombayGameEngine.WANTED_COOLDOWN_SEC;
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 2 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.wantedLevel = 0;
          this.wantedHeat = 0;
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'm7_signal_lost': {
        const remaining = this.storyProps.filter((p) => !p.destroyed);
        const doneCount = 3 - remaining.length;
        st.progressPct = Math.round((doneCount / 3) * 100);
        st.objectiveText = `Destroy all 3 Lower Parel signal relays (${doneCount} / 3)`;
        if (remaining.length === 0) {
          this.completeStoryMission();
          return;
        }
        st.targetPoint = { x: remaining[0].x, z: remaining[0].z, radius: 9 };
        break;
      }
      case 'm8_shakti_mills': {
        if (st.stageIndex === 0) {
          const cleared = Math.max(0, 6 - aliveHostiles);
          st.progressPct = Math.round((cleared / 6) * 100);
          st.objectiveText = `Eliminate Rathore’s tactical ambush squad (${cleared} / 6)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 1;
            st.progressPct = null;
            st.timerSec = 65;
            st.objectiveText = 'Break out on the getaway bike through the drainage exit';
            st.targetPoint = { x: -90, z: 0, radius: 10 };
            this.audio.playPickup();
          }
        } else if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'm9_port_lockdown': {
        if (st.stageIndex === 0) {
          const remaining = this.storyProps.filter((p) => !p.destroyed);
          const doneCount = 3 - remaining.length;
          st.progressPct = Math.round((doneCount / 3) * 100);
          st.objectiveText = `Destroy contraband fuel depots at Mazgaon Docks (${doneCount} / 3)`;
          if (remaining.length === 0) {
            st.stageIndex = 1;
            st.progressPct = null;
            st.objectiveText = 'Board the harbor speedboat and escape into Mumbai Harbor';
            st.targetPoint = { x: 15, z: 168, radius: 16 };
            this.audio.playPickup();
          } else {
            st.targetPoint = { x: remaining[0].x, z: remaining[0].z, radius: 9 };
          }
        } else if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'm10_eye_of_storm': {
        const nearTower = Math.hypot(px - -88, pz - 60) <= 36;
        if (nearTower) {
          st.progressPct = Math.min(100, (st.progressPct ?? 0) + dt * 2.1);
        }
        const pct = Math.round(st.progressPct ?? 0);
        st.objectiveText = nearTower
          ? `Defend Worli relay station while Meera uploads expose (${pct}%)`
          : `Return to Worli relay station to keep upload alive (${pct}%)`;
        if (st.waveIndex === 0 && pct >= 48) {
          st.waveIndex = 1;
          this.spawnNpc('pedestrian', -72, 58, undefined, false, 'mercenary', true);
          this.spawnNpc('pedestrian', -88, 42, undefined, false, 'mercenary', true);
          this.spawnNpc('pedestrian', -74, 72, undefined, false, 'mercenary', true);
        }
        if (pct >= 100) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'm11_nariman_finale': {
        if (st.stageIndex === 0) {
          const cleared = Math.max(0, 5 - aliveHostiles);
          st.progressPct = Math.round((cleared / 5) * 100);
          st.objectiveText = `Phase 1 · Clear Rathore’s Nariman Point guards (${cleared} / 5)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 1;
            st.progressPct = null;
            st.objectiveText = 'Phase 2 · Board the harbor speedboat and reach Rathore’s yacht';
            st.targetPoint = { x: -10, z: 168, radius: 16 };
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 1) {
          if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
            st.stageIndex = 2;
            st.objectiveText = 'Phase 3 · Dawn on the Sea Link: Force Rathore’s armored SUV into Inspector Nair’s blockade';
            this.applyLightingPreset('noon');
            const playerCar = this.spawnVehicle('taxi', -95, 108, Math.PI * 0.5, 'none');
            this.activeVehicle = playerCar;
            this.playerVisuals.root.visible = false;
            this.playerX = playerCar.x;
            this.playerZ = playerCar.z;
            this.playerY = 0;

            const rathoreSuv = this.spawnVehicle('suv', -60, 108, Math.PI * 0.5, 'none');
            rathoreSuv.isStoryTarget = true;
            rathoreSuv.hp = 260;
            st.targetVehicleId = rathoreSuv.id;

            this.spawnVehicle('police', 78, 105, -Math.PI * 0.5, 'none');
            this.spawnVehicle('police', 78, 111, -Math.PI * 0.5, 'none');
            st.targetPoint = { x: 70, z: 108, radius: 14 };
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 2) {
          const rathoreSuv = this.vehicles.find((v) => v.id === st.targetVehicleId);
          if (rathoreSuv && !rathoreSuv.destroyed) {
            if (rathoreSuv.x < 68) {
              rathoreSuv.vx = 13.5;
              rathoreSuv.vz = THREE.MathUtils.clamp((108 - rathoreSuv.z) * 1.5, -4, 4);
              rathoreSuv.x += rathoreSuv.vx * dt;
              rathoreSuv.z += rathoreSuv.vz * dt;
              rathoreSuv.yaw = Math.PI * 0.5;
              rathoreSuv.visuals.root.position.set(rathoreSuv.x, rathoreSuv.y, rathoreSuv.z);
              rathoreSuv.visuals.root.rotation.y = rathoreSuv.yaw;
            }
            const distToRathore = Math.hypot(px - rathoreSuv.x, pz - rathoreSuv.z);
            const atBlockade = Math.hypot(px - 70, pz - 108) <= 14;
            if (rathoreSuv.hp < rathoreSuv.cfg.maxHp * 0.45 || (atBlockade && distToRathore < 24)) {
              this.completeStoryMission();
              return;
            }
          } else if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
            this.completeStoryMission();
            return;
          }
        }
        break;
      }
      case 'post_sealink_trial': {
        const trialPts = [
          { x: -35, z: 108, radius: 11 },
          { x: 20, z: 108, radius: 11 },
          { x: 75, z: 108, radius: 11 },
          { x: 92, z: 65, radius: 11 },
          { x: 90, z: 108, radius: 11 },
        ];
        const cp = trialPts[st.checkpointIndex];
        if (cp && Math.hypot(px - cp.x, pz - cp.z) <= cp.radius) {
          st.checkpointIndex++;
          st.progressPct = Math.round((st.checkpointIndex / trialPts.length) * 100);
          this.audio.playPickup();
          if (st.checkpointIndex >= trialPts.length) {
            this.completeStoryMission();
            return;
          }
          st.objectiveText = `Sea Link Time Trial · Checkpoint ${st.checkpointIndex + 1} / ${trialPts.length}`;
          st.targetPoint = trialPts[st.checkpointIndex];
        }
        break;
      }
      case 'post_turf_defense': {
        const cleared = Math.max(0, 6 - aliveHostiles);
        st.progressPct = Math.round((cleared / 6) * 100);
        st.objectiveText = `Clear Syndicate Enforcers around Bazaar Chowk (${cleared} / 6)`;
        if (aliveHostiles === 0) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'post_courier_contract': {
        if (st.stageIndex === 0 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          st.stageIndex = 1;
          st.objectiveText = 'Deliver press drive to CSMIA Mumbai Airport Cargo Gate';
          st.targetPoint = { x: 146, z: 0, radius: 13 };
          this.audio.playPickup();
        } else if (st.stageIndex === 1 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'ch2_m1_ecu_intercept': {
        if (st.stageIndex === 0) {
          if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
            st.stageIndex = 1;
            st.objectiveText = `Neutralize J.K. Modi’s freight escorts (${Math.max(0, 3 - aliveHostiles)} / 3)`;
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 1) {
          st.objectiveText = `Neutralize J.K. Modi’s freight escorts (${Math.max(0, 3 - aliveHostiles)} / 3)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 2;
            st.objectiveText = 'Deliver recovered prototype ECU to Sabarmati Riverfront';
            st.targetPoint = { x: 40, z: 92, radius: 11 };
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 2 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'ch2_m2_highway_ledger': {
        if (st.stageIndex === 0) {
          const pts = [
            { x: -40, z: -28, radius: 11 },
            { x: 40, z: -28, radius: 11 },
            { x: 94, z: 38, radius: 11 },
            { x: 40, z: 92, radius: 11 },
          ];
          const cp = pts[st.checkpointIndex];
          if (cp && Math.hypot(px - cp.x, pz - cp.z) <= cp.radius) {
            st.checkpointIndex++;
            st.progressPct = Math.round((st.checkpointIndex / pts.length) * 100);
            this.audio.playPickup();
            if (st.checkpointIndex >= pts.length) {
              st.stageIndex = 1;
              st.progressPct = 0;
              st.timerSec = 95;
              this.spawnStoryProp('relay', 34, 86);
              this.spawnStoryProp('relay', 46, 86);
              this.spawnStoryProp('relay', -34, 86);
              this.spawnNpc('pedestrian', 38, 82, undefined, false, 'mercenary', true);
              this.spawnNpc('pedestrian', -38, 82, undefined, false, 'mercenary', true);
              st.objectiveText = 'Destroy 3 Aegis toll-bypass relays along Riverfront (0 / 3)';
              st.targetPoint = { x: 34, z: 86, radius: 9 };
            } else {
              st.objectiveText = `SG Night Crew Circuit · Checkpoint ${st.checkpointIndex + 1} / ${pts.length}`;
              st.targetPoint = pts[st.checkpointIndex];
            }
          }
        } else {
          const remaining = this.storyProps.filter((p) => !p.destroyed);
          const doneCount = 3 - remaining.length;
          st.progressPct = Math.round((doneCount / 3) * 100);
          st.objectiveText = `Destroy 3 Aegis toll-bypass relays along Riverfront (${doneCount} / 3)`;
          if (remaining.length === 0) {
            this.completeStoryMission();
            return;
          }
          st.targetPoint = { x: remaining[0].x, z: remaining[0].z, radius: 9 };
        }
        break;
      }
      case 'ch3_m1_backwater_swap': {
        if (st.stageIndex === 0) {
          const remaining = this.storyProps.filter((p) => !p.destroyed);
          const doneCount = 3 - remaining.length;
          st.progressPct = Math.round((doneCount / 3) * 100);
          st.objectiveText = `Destroy contraband harbor depots at Fort Kochi Pier (${doneCount} / 3)`;
          if (remaining.length === 0) {
            st.stageIndex = 1;
            st.progressPct = null;
            st.objectiveText = 'Board the Canal Runners boat and intercept the backwater barge';
            st.targetPoint = { x: 20, z: 168, radius: 16 };
            this.audio.playPickup();
          } else {
            st.targetPoint = { x: remaining[0].x, z: remaining[0].z, radius: 9 };
          }
        } else if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'ch3_m2_tariff_ledger': {
        if (st.stageIndex === 0) {
          const cleared = Math.max(0, 5 - aliveHostiles);
          st.progressPct = Math.round((cleared / 5) * 100);
          st.objectiveText = `Phase 1 · Clear Matt Thomas’s dockside strike force (${cleared} / 5)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 1;
            st.progressPct = 0;
            st.objectiveText = 'Phase 2 · Guard Ananya’s port-tariff archive upload (0%)';
            st.targetPoint = { x: 26, z: 28, radius: 14 };
            this.spawnNpc('pedestrian', 14, 24, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', 38, 24, undefined, false, 'mercenary', true);
            this.audio.playPickup();
          }
        } else {
          const nearHub = Math.hypot(px - 26, pz - 28) <= 36;
          if (nearHub) {
            st.progressPct = Math.min(100, (st.progressPct ?? 0) + dt * 2.4);
          }
          const pct = Math.round(st.progressPct ?? 0);
          st.objectiveText = nearHub
            ? `Phase 2 · Guard Ananya’s port-tariff upload (${pct}%)`
            : `Return to Fort Kochi Hub to keep tariff upload alive (${pct}%)`;
          if (st.waveIndex === 0 && pct >= 48) {
            st.waveIndex = 1;
            this.spawnNpc('pedestrian', 26, 44, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', 12, 34, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', 40, 34, undefined, false, 'mercenary', true);
          }
          if (pct >= 100) {
            this.completeStoryMission();
            return;
          }
        }
        break;
      }
      case 'ch4_m1_coastal_cipher': {
        if (st.stageIndex === 0) {
          const pts = [
            { x: -34, z: 90, radius: 11 },
            { x: 24, z: 90, radius: 11 },
            { x: 90, z: 28, radius: 11 },
            { x: 24, z: -34, radius: 11 },
          ];
          const cp = pts[st.checkpointIndex];
          if (cp && Math.hypot(px - cp.x, pz - cp.z) <= cp.radius) {
            st.checkpointIndex++;
            st.progressPct = Math.round((st.checkpointIndex / pts.length) * 100);
            this.audio.playPickup();
            if (st.checkpointIndex >= pts.length) {
              st.stageIndex = 1;
              st.progressPct = 0;
              st.timerSec = 95;
              this.spawnStoryProp('relay', 18, -30);
              this.spawnStoryProp('relay', 30, -30);
              this.spawnStoryProp('relay', 24, -40);
              this.spawnNpc('pedestrian', 16, -26, undefined, false, 'mercenary', true);
              this.spawnNpc('pedestrian', 32, -26, undefined, false, 'mercenary', true);
              this.spawnNpc('pedestrian', 24, -44, undefined, false, 'mercenary', true);
              st.objectiveText = 'Destroy 3 Vizhinjam encryption relays (0 / 3)';
              st.targetPoint = { x: 18, z: -30, radius: 9 };
            } else {
              st.objectiveText = `Coastline Riders Run · Checkpoint ${st.checkpointIndex + 1} / ${pts.length}`;
              st.targetPoint = pts[st.checkpointIndex];
            }
          }
        } else {
          const remaining = this.storyProps.filter((p) => !p.destroyed);
          const doneCount = 3 - remaining.length;
          st.progressPct = Math.round((doneCount / 3) * 100);
          st.objectiveText = `Destroy 3 Vizhinjam encryption relays (${doneCount} / 3)`;
          if (remaining.length === 0) {
            this.completeStoryMission();
            return;
          }
          st.targetPoint = { x: remaining[0].x, z: remaining[0].z, radius: 9 };
        }
        break;
      }
      case 'ch4_m2_data_vault': {
        if (st.stageIndex === 0) {
          const cleared = Math.max(0, 5 - aliveHostiles);
          st.progressPct = Math.round((cleared / 5) * 100);
          st.objectiveText = `Phase 1 · Eliminate P.K. Nair’s Data Vault guards (${cleared} / 5)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 1;
            st.progressPct = 0;
            st.objectiveText = 'Phase 2 · Guard Meenu’s master decryption link (0%)';
            st.targetPoint = { x: -34, z: -34, radius: 14 };
            this.spawnNpc('pedestrian', -48, -34, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', -20, -34, undefined, false, 'mercenary', true);
            this.audio.playPickup();
          }
        } else {
          const nearVault = Math.hypot(px - -34, pz - -34) <= 36;
          if (nearVault) {
            st.progressPct = Math.min(100, (st.progressPct ?? 0) + dt * 2.4);
          }
          const pct = Math.round(st.progressPct ?? 0);
          st.objectiveText = nearVault
            ? `Phase 2 · Guard Meenu’s master decryption link (${pct}%)`
            : `Return to Kowdiar Vault to protect decryption (${pct}%)`;
          if (st.waveIndex === 0 && pct >= 50) {
            st.waveIndex = 1;
            this.spawnNpc('pedestrian', -34, -18, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', -46, -44, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', -22, -44, undefined, false, 'mercenary', true);
          }
          if (pct >= 100) {
            this.completeStoryMission();
            return;
          }
        }
        break;
      }
      case 'ch5_m1_madras_turbo': {
        if (st.stageIndex === 0) {
          const pts = [
            { x: -26, z: 92, radius: 11 },
            { x: 36, z: 92, radius: 11 },
            { x: 92, z: 42, radius: 11 },
            { x: 55, z: 92, radius: 11 },
          ];
          const cp = pts[st.checkpointIndex];
          if (cp && Math.hypot(px - cp.x, pz - cp.z) <= cp.radius) {
            st.checkpointIndex++;
            st.progressPct = Math.round((st.checkpointIndex / pts.length) * 100);
            this.audio.playPickup();
            if (st.checkpointIndex >= pts.length) {
              st.stageIndex = 1;
              st.progressPct = 0;
              st.timerSec = 95;
              this.spawnStoryProp('fuel', 46, 96);
              this.spawnStoryProp('fuel', 64, 96);
              this.spawnStoryProp('fuel', 55, 108);
              this.spawnNpc('pedestrian', 44, 90, undefined, false, 'mercenary', true);
              this.spawnNpc('pedestrian', 66, 90, undefined, false, 'mercenary', true);
              this.spawnNpc('pedestrian', 55, 102, undefined, false, 'mercenary', true);
              st.objectiveText = 'Destroy 3 Chennai port pipeline depots (0 / 3)';
              st.targetPoint = { x: 46, z: 96, radius: 9 };
            } else {
              st.objectiveText = `Marina Drift Circuit · Checkpoint ${st.checkpointIndex + 1} / ${pts.length}`;
              st.targetPoint = pts[st.checkpointIndex];
            }
          }
        } else {
          const remaining = this.storyProps.filter((p) => !p.destroyed);
          const doneCount = 3 - remaining.length;
          st.progressPct = Math.round((doneCount / 3) * 100);
          st.objectiveText = `Destroy 3 Chennai port pipeline depots (${doneCount} / 3)`;
          if (remaining.length === 0) {
            this.completeStoryMission();
            return;
          }
          st.targetPoint = { x: remaining[0].x, z: remaining[0].z, radius: 9 };
        }
        break;
      }
      case 'ch5_m2_shipping_chokepoint': {
        if (st.stageIndex === 0) {
          if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
            st.stageIndex = 1;
            st.objectiveText = `Neutralize Suri Reddy’s tender guards (${Math.max(0, 3 - aliveHostiles)} / 3)`;
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 1) {
          st.objectiveText = `Neutralize Suri Reddy’s tender guards (${Math.max(0, 3 - aliveHostiles)} / 3)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 2;
            st.objectiveText = 'Deliver rigged tender dossier to Divya at Marina Lighthouse';
            st.targetPoint = { x: 36, z: 92, radius: 11 };
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 2 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'ch6_m1_ring_road_convoy': {
        if (st.stageIndex === 0) {
          const remaining = this.storyProps.filter((p) => !p.destroyed);
          const doneCount = 3 - remaining.length;
          st.progressPct = Math.round((doneCount / 3) * 100);
          st.objectiveText = `Destroy 3 Aegis command relays on Ring Road (${doneCount} / 3)`;
          if (remaining.length === 0) {
            st.stageIndex = 1;
            st.progressPct = null;
            st.timerSec = 100;
            const courier = this.spawnVehicle('suv', -38, 38, Math.PI * 0.5, 'none');
            courier.isStoryTarget = true;
            courier.hp = 250;
            st.targetVehicleId = courier.id;
            this.spawnNpc('pedestrian', -44, 34, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', -32, 34, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', -38, 44, undefined, false, 'mercenary', true);
            st.objectiveText = 'Eliminate Bansal’s Ring Road courier squad (0 / 3)';
            st.targetPoint = { x: -38, z: 38, radius: 13 };
            this.audio.playPickup();
          } else {
            st.targetPoint = { x: remaining[0].x, z: remaining[0].z, radius: 9 };
          }
        } else if (st.stageIndex === 1) {
          const cleared = Math.max(0, 3 - aliveHostiles);
          st.objectiveText = `Eliminate Bansal’s Ring Road courier squad (${cleared} / 3)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 2;
            st.objectiveText = 'Deliver master courier drive to Yamuna Ghat & evade 3★ alert';
            st.targetPoint = { x: 92, z: 38, radius: 11 };
            this.wantedLevel = 3;
            this.wantedHeat = 220;
            this.wantedDecayTimer = BombayGameEngine.WANTED_COOLDOWN_SEC;
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 2 && st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.wantedLevel = 0;
          this.wantedHeat = 0;
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'ch6_m2_command_hub_finale': {
        if (st.stageIndex === 0) {
          const cleared = Math.max(0, 6 - aliveHostiles);
          st.progressPct = Math.round((cleared / 6) * 100);
          st.objectiveText = `Phase 1 · Clear D.K. Bansal’s Kartavya Path guard (${cleared} / 6)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 1;
            st.progressPct = 0;
            st.objectiveText = 'Phase 2 · Defend Rhea’s 6-city expose broadcast (0%)';
            st.targetPoint = { x: 0, z: 38, radius: 15 };
            this.spawnNpc('pedestrian', -14, 34, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', 14, 34, undefined, false, 'mercenary', true);
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 1) {
          const nearTower = Math.hypot(px - 0, pz - 38) <= 36;
          if (nearTower) {
            st.progressPct = Math.min(100, (st.progressPct ?? 0) + dt * 2.2);
          }
          const pct = Math.round(st.progressPct ?? 0);
          st.objectiveText = nearTower
            ? `Phase 2 · Defend Rhea’s 6-city expose broadcast (${pct}%)`
            : `Return to Kartavya broadcast tower (${pct}%)`;
          if (st.waveIndex === 0 && pct >= 50) {
            st.waveIndex = 1;
            this.spawnNpc('pedestrian', 0, 54, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', -16, 46, undefined, false, 'mercenary', true);
            this.spawnNpc('pedestrian', 16, 46, undefined, false, 'mercenary', true);
          }
          if (pct >= 100) {
            st.stageIndex = 2;
            st.progressPct = null;
            st.objectiveText = 'Phase 3 · Ring Road Showdown: Trap D.K. Bansal’s armored escape SUV at the blockade';
            this.applyLightingPreset('noon');
            const playerCar = this.spawnVehicle('suv', -90, 92, Math.PI * 0.5, 'none');
            this.activeVehicle = playerCar;
            this.playerVisuals.root.visible = false;
            this.playerX = playerCar.x;
            this.playerZ = playerCar.z;
            this.playerY = 0;

            const bansalSuv = this.spawnVehicle('suv', -56, 92, Math.PI * 0.5, 'none');
            bansalSuv.isStoryTarget = true;
            bansalSuv.hp = 290;
            st.targetVehicleId = bansalSuv.id;

            this.spawnVehicle('police', 80, 89, -Math.PI * 0.5, 'none');
            this.spawnVehicle('police', 80, 95, -Math.PI * 0.5, 'none');
            st.targetPoint = { x: 72, z: 92, radius: 14 };
            this.audio.playPickup();
          }
        } else if (st.stageIndex === 2) {
          const bansalSuv = this.vehicles.find((v) => v.id === st.targetVehicleId);
          if (bansalSuv && !bansalSuv.destroyed) {
            if (bansalSuv.x < 70) {
              bansalSuv.vx = 13.8;
              bansalSuv.vz = THREE.MathUtils.clamp((92 - bansalSuv.z) * 1.5, -4, 4);
              bansalSuv.x += bansalSuv.vx * dt;
              bansalSuv.z += bansalSuv.vz * dt;
              bansalSuv.yaw = Math.PI * 0.5;
              bansalSuv.visuals.root.position.set(bansalSuv.x, bansalSuv.y, bansalSuv.z);
              bansalSuv.visuals.root.rotation.y = bansalSuv.yaw;
            }
            const distToBansal = Math.hypot(px - bansalSuv.x, pz - bansalSuv.z);
            const atBlockade = Math.hypot(px - 72, pz - 92) <= 14;
            if (bansalSuv.hp < bansalSuv.cfg.maxHp * 0.45 || (atBlockade && distToBansal < 24)) {
              this.completeStoryMission();
              return;
            }
          } else if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
            this.completeStoryMission();
            return;
          }
        }
        break;
      }
      case 'post_sg_drift': {
        const sgPts = [
          { x: 40, z: 92, radius: 11 },
          { x: 94, z: 38, radius: 11 },
          { x: 40, z: -28, radius: 11 },
          { x: -40, z: -28, radius: 11 },
          { x: -40, z: 92, radius: 11 },
        ];
        const cp = sgPts[st.checkpointIndex];
        if (cp && Math.hypot(px - cp.x, pz - cp.z) <= cp.radius) {
          st.checkpointIndex++;
          st.progressPct = Math.round((st.checkpointIndex / sgPts.length) * 100);
          this.audio.playPickup();
          if (st.checkpointIndex >= sgPts.length) {
            this.completeStoryMission();
            return;
          }
          st.objectiveText = `SG Highway Midnight Sprint · Checkpoint ${st.checkpointIndex + 1} / ${sgPts.length}`;
          st.targetPoint = sgPts[st.checkpointIndex];
        }
        break;
      }
      case 'post_backwater_haul': {
        if (st.stageIndex === 0) {
          const cleared = Math.max(0, 5 - aliveHostiles);
          st.progressPct = Math.round((cleared / 5) * 100);
          st.objectiveText = `Clear Aegis Maritime holdouts at Fort Kochi Quay (${cleared} / 5)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 1;
            st.progressPct = null;
            st.timerSec = 70;
            st.objectiveText = 'Deliver cleared shipping packet to Fort Kochi Pier Depot';
            st.targetPoint = { x: 26, z: 28, radius: 11 };
            this.audio.playPickup();
          }
        } else if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
      case 'post_capital_convoy': {
        if (st.stageIndex === 0) {
          const cleared = Math.max(0, 5 - aliveHostiles);
          st.progressPct = Math.round((cleared / 5) * 100);
          st.objectiveText = `Sweep Aegis enforcers at Connaught Circle South (${cleared} / 5)`;
          if (aliveHostiles === 0) {
            st.stageIndex = 1;
            st.progressPct = null;
            st.timerSec = 105;
            st.objectiveText = 'Deliver 6-city audit packet to IGI Airport Terminal Gate';
            st.targetPoint = { x: 146, z: 0, radius: 13 };
            this.audio.playPickup();
          }
        } else if (st.targetPoint && Math.hypot(px - st.targetPoint.x, pz - st.targetPoint.z) <= st.targetPoint.radius) {
          this.completeStoryMission();
          return;
        }
        break;
      }
    }

    this.syncStoryBeacon(st.targetPoint);
  }

  private completeStoryMission(): void {
    const st = this.storyMission;
    if (!st) return;
    const spec = st.spec;
    this.clearStoryEntities();
    this.storyMission = null;
    this.beginCutscene(spec.outroCutscene, spec, true);
  }

  private finalizeMissionRewards(spec: StoryMissionSpec): void {
    const hadCh2Bonus = this.completedMissionIds.includes('ch2_m2_highway_ledger');
    const cashAward = Math.round(spec.rewardCash * (hadCh2Bonus ? 1.15 : 1));
    this.money += cashAward;
    this.bharatCoins += spec.rewardCoins;
    this.persistStore();

    if (!this.completedMissionIds.includes(spec.id)) {
      this.completedMissionIds = [...this.completedMissionIds, spec.id];
    }
    this.syncChapterPerks();
    if (spec.id === 'ch6_m2_command_hub_finale') {
      this.campaignCompleted = true;
    }
    saveStoryProgress({
      completedMissionIds: this.completedMissionIds,
      campaignCompleted: this.campaignCompleted,
    });

    const clearedChapter = STORY_CHAPTERS.find((ch) => ch.finaleMissionId === spec.id);
    const cityLabel = CITY_CONFIGS[spec.cityId]?.name ?? 'Mumbai';
    const handoffNotice = clearedChapter
      ? `${clearedChapter.handoffNext} (Perk Unlocked: ${clearedChapter.unlockPerk})`
      : undefined;

    this.storyResult = {
      status: 'completed',
      missionId: spec.id,
      cityId: spec.cityId,
      title: `${spec.title} Completed`,
      subtitle:
        spec.id === 'ch6_m2_command_hub_finale'
          ? 'Aegis Horizon has collapsed nationwide across all 6 cities! Master Fixer & all cross-city contracts are unlocked.'
          : clearedChapter
            ? `Chapter ${clearedChapter.chapterNumber} (${cityLabel}) cleared! Evidence is syncing to the next regional bureau.`
            : `${spec.actLabel} · Payout credited to your ${cityLabel} wallet.`,
      rewardCash: cashAward,
      rewardCoins: spec.rewardCoins,
      handoffNotice,
    };
    this.clearAllInputs();
    this.audio.playPickup();
    this.pushHudSnapshot();
  }

  private failStoryMission(reason: string): void {
    const st = this.storyMission;
    if (!st) return;
    const spec = st.spec;
    this.clearStoryEntities();
    this.storyMission = null;
    this.storyResult = {
      status: 'failed',
      missionId: spec.id,
      cityId: spec.cityId,
      title: `${spec.title} Failed`,
      subtitle: reason,
      rewardCash: 0,
      rewardCoins: 0,
    };
    this.clearAllInputs();
    this.audio.updateEngine(false, 0);
    this.audio.updateSiren(0, this.elapsed);
    this.pushHudSnapshot();
  }

  public retryStoryMission(): void {
    const targetId = this.storyResult?.missionId ?? this.storyMission?.spec.id;
    this.storyResult = null;
    if (targetId) {
      this.startStoryMission(targetId);
    }
  }

  public continueNextStoryMission(): void {
    const currentId = this.storyResult?.missionId;
    this.storyResult = null;
    if (!currentId) {
      this.exitStoryMode();
      return;
    }
    const idx = STORY_MISSIONS.findIndex((m) => m.id === currentId);
    const next = idx >= 0 && idx + 1 < STORY_MISSIONS.length ? STORY_MISSIONS[idx + 1] : null;
    if (next) {
      this.startStoryMission(next.id);
    } else {
      this.exitStoryMode();
    }
  }

  public dismissMissionResult(): void {
    this.storyResult = null;
    this.clearAllInputs();
    this.pushHudSnapshot();
  }

  public exitStoryMode(): void {
    this.clearStoryEntities();
    this.storyMission = null;
    this.storyCutscene = null;
    this.storyResult = null;
    this.playerVisuals.root.visible = !this.activeVehicle || this.activeVehicle.kind === 'bullet';
    this.pushHudSnapshot();
  }

  private spawnStoryProp(kind: 'relay' | 'fuel', x: number, z: number): void {
    const safe = this.resolveCircleWorldCollision(x, z, 1.1, false, 0, false);
    const g = new THREE.Group();
    if (kind === 'relay') {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.65, 2.2, 10),
        new THREE.MeshStandardMaterial({ color: 0x2a313b, roughness: 0.45, metalness: 0.6 }),
      );
      base.position.y = 1.1;
      const dish = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.8 }),
      );
      dish.position.y = 2.45;
      g.add(base, dish);
    } else {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 2.1, 12),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.35 }),
      );
      tank.position.y = 1.05;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 0.88, 0.3, 12),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.35 }),
      );
      band.position.y = 1.15;
      g.add(tank, band);
    }
    g.position.set(safe.x, 0, safe.z);
    this.scene.add(g);
    this.storyProps.push({
      id: this.nextEntityId++,
      kind,
      x: safe.x,
      y: 0,
      z: safe.z,
      hp: 90,
      maxHp: 90,
      radius: 1.05,
      mesh: g,
      destroyed: false,
    });
  }

  private damageStoryProp(prop: (typeof this.storyProps)[number], dmg: number): void {
    if (prop.destroyed) return;
    prop.hp -= dmg;
    this.hitMarkerAlpha = 0.85;
    if (prop.hp <= 0) {
      prop.destroyed = true;
      prop.mesh.visible = false;
      this.audio.playExplosion();
      this.camShake = Math.min(0.85, this.camShake + 0.45);
      this.spawnParticles(prop.x, prop.y + 1.1, prop.z, 20, 'fire');
      this.spawnParticles(prop.x, prop.y + 1.4, prop.z, 14, 'smoke');
    }
  }

  private syncStoryBeacon(target: { x: number; z: number; radius: number } | null): void {
    if (!target) {
      if (this.storyBeaconGroup) {
        this.storyBeaconGroup.visible = false;
      }
      return;
    }
    if (!this.storyBeaconGroup) {
      const grp = new THREE.Group();
      const ringGeo = new THREE.RingGeometry(Math.max(1.5, target.radius * 0.45), Math.max(2.1, target.radius * 0.55), 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.14;

      const beamGeo = new THREE.CylinderGeometry(0.45, 0.9, 32, 12, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 16;

      grp.add(ring, beam);
      this.scene.add(grp);
      this.storyBeaconGroup = grp;
      this.storyBeaconRing = ring;
      this.storyBeaconBeam = beam;
    }
    this.storyBeaconGroup.visible = true;
    const by = this.getBeachFloorY(target.x, target.z) ?? 0;
    this.storyBeaconGroup.position.set(target.x, by, target.z);
    if (this.storyBeaconRing) {
      const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.08;
      this.storyBeaconRing.scale.set(pulse, 1, pulse);
    }
    if (this.storyBeaconBeam) {
      this.storyBeaconBeam.rotation.y = this.elapsed * 1.2;
    }
  }

  private clearCutsceneActors(): void {
    if (!this.storyCutscene) return;
    const grp = this.storyCutscene.actorsGroup;
    for (const a of this.storyCutscene.actors) {
      a.visuals.disposeMaterials();
    }
    grp.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry?.dispose();
        const m = obj.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m?.dispose();
      }
    });
    this.scene.remove(grp);
    this.storyCutscene = null;
  }

  private clearStoryEntities(): void {
    this.clearCutsceneActors();
    for (const prop of this.storyProps) {
      prop.mesh.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m?.dispose();
        }
      });
      this.scene.remove(prop.mesh);
    }
    this.storyProps = [];

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.isStoryTarget && v !== this.activeVehicle) {
        this.scene.remove(v.visuals.root);
        this.vehicles.splice(i, 1);
      }
    }

    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const n = this.npcs[i];
      if (n.isStoryHostile) {
        this.scene.remove(n.visuals.root);
        n.visuals.disposeMaterials();
        this.npcs.splice(i, 1);
      }
    }

    if (this.storyBeaconGroup) {
      this.storyBeaconGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m?.dispose();
        }
      });
      this.scene.remove(this.storyBeaconGroup);
      this.storyBeaconGroup = null;
      this.storyBeaconBeam = null;
      this.storyBeaconRing = null;
    }
  }

  private buildStoryHudState(): StoryHudState {
    const cs = this.storyCutscene;
    const activeFrame = cs ? cs.spec.frames[cs.frameIndex] : null;
    return {
      storyModeActive: Boolean(this.storyMission || cs || this.storyResult),
      activeMissionId: this.storyMission?.spec.id ?? cs?.mission.id ?? null,
      activeChapterNumber:
        this.storyMission?.spec.chapterNumber ?? cs?.mission.chapterNumber ?? null,
      missionTitle: this.storyMission?.spec.title ?? cs?.mission.title ?? '',
      missionActLabel: this.storyMission?.spec.actLabel ?? cs?.mission.actLabel ?? '',
      objectiveText: this.storyMission?.objectiveText ?? '',
      stageIndex: this.storyMission?.stageIndex ?? 0,
      stageTotal: this.storyMission?.stageTotal ?? 1,
      progressPct: this.storyMission?.progressPct ?? null,
      timerSec: this.storyMission?.timerSec ?? null,
      speedLimitKmh: this.storyMission?.speedLimitKmh ?? null,
      suspicionPct: this.storyMission?.suspicionPct ?? null,
      completedMissionIds: this.completedMissionIds,
      completedChapterNumbers: this.getCompletedChapterNumbers(),
      campaignCompleted: this.campaignCompleted,
      cutscene: cs && activeFrame
        ? {
            active: true,
            cityLabel: cs.spec.cityLabel,
            slateTitle: cs.spec.slateTitle,
            locationLabel: cs.spec.locationLabel,
            speaker: activeFrame.speaker,
            role: activeFrame.role,
            characterId: activeFrame.characterId,
            line: activeFrame.line,
            frameIndex: cs.frameIndex,
            frameTotal: cs.spec.frames.length,
            isOutro: cs.isOutro,
          }
        : null,
      missionResult: this.storyResult,
    };
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.audio.dispose();
    this.clearStoryEntities();
    for (const n of this.npcs) {
      n.visuals.disposeMaterials();
    }
    this.playerVisuals.disposeMaterials();
    this.city.dispose();
    disposeModelPool(this.textures);
    this.textures.dispose();
    this.skyDome.geometry.dispose();
    this.skyMat.dispose();
    this.envRenderTarget?.dispose();
    this.rainLines?.geometry.dispose();
    this.rainMat?.dispose();
    this.dustInstMesh?.geometry.dispose();
    this.dustMat?.dispose();
    this.headlightBeamMesh.geometry.dispose();
    this.headlightBeamMat.dispose();
    // headlightBeamMeshR shares geometry and material with headlightBeamMesh
    this.particleGeo.dispose();
    this.fireMat.dispose();
    this.smokeMat.dispose();
    this.sparkMat.dispose();
    this.bloodMat.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
