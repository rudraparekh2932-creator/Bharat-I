import type { StoryHudState } from './story';

export type GamePhase = 'title' | 'playing' | 'paused' | 'wasted';

export type CityId = 'mumbai' | 'ahmedabad' | 'kochi' | 'delhi' | 'chennai' | 'thiruvananthapuram';

export interface CityConfig {
  id: CityId;
  name: string;
  subtitle: string;
  landmarkLabel: string;
  airportName: string;
  airportCode: string;
  policeName: string;
  hospitalName: string;
  radioStation: string;
  waterLabel: string;
  waterColorHex: number;
  waterMapColor: string;
  groundMapColor: string;
  accentHex: string;
}

export const CITY_CONFIGS: Record<CityId, CityConfig> = {
  mumbai: {
    id: 'mumbai',
    name: 'Mumbai',
    subtitle: 'Worli Koliwada to Bandra–Worli Sea Link & Marine Drive',
    landmarkLabel: 'Maximum City · Sea Link & Gateway Harbor',
    airportName: 'CSMIA Mumbai Airport',
    airportCode: 'BOM',
    policeName: 'Mumbai Police',
    hospitalName: 'Lilavati Hospital',
    radioStation: 'MUMBAI FM 98.3 · DESI BEATS',
    waterLabel: 'Arabian Sea',
    waterColorHex: 0x1c3d4c,
    waterMapColor: '#152b38',
    groundMapColor: '#1b2027',
    accentHex: '#e6b347',
  },
  ahmedabad: {
    id: 'ahmedabad',
    name: 'Ahmedabad',
    subtitle: 'Manek Chowk to Sabarmati Riverfront',
    landmarkLabel: 'Teen Darwaza & Adalaj Stepwell',
    airportName: 'SVPI Ahmedabad Airport',
    airportCode: 'AMD',
    policeName: 'Ahmedabad Police',
    hospitalName: 'Civil Hospital Asarwa',
    radioStation: 'AMDAVAD FM 93.5 · GARBA BEATS',
    waterLabel: 'Sabarmati River',
    waterColorHex: 0x224c57,
    waterMapColor: '#183640',
    groundMapColor: '#262119',
    accentHex: '#f59e0b',
  },
  kochi: {
    id: 'kochi',
    name: 'Kochi',
    subtitle: 'Fort Kochi to MG Road Harbour',
    landmarkLabel: 'Backwater Canal & Fishing Nets',
    airportName: 'Cochin Int’l Airport',
    airportCode: 'COK',
    policeName: 'Kerala Police',
    hospitalName: 'Aster Medcity Kochi',
    radioStation: 'KOCHI FM 91.9 · MALABAR GROOVE',
    waterLabel: 'Kochi Backwaters',
    waterColorHex: 0x174b4a,
    waterMapColor: '#123837',
    groundMapColor: '#18241d',
    accentHex: '#34d399',
  },
  delhi: {
    id: 'delhi',
    name: 'New Delhi',
    subtitle: 'Connaught Place to Kartavya Path',
    landmarkLabel: 'Connaught Circle & India Gate',
    airportName: 'IGI New Delhi Airport',
    airportCode: 'DEL',
    policeName: 'Delhi Police',
    hospitalName: 'AIIMS New Delhi',
    radioStation: 'DELHI FM 104.0 · CAPITAL HEAT',
    waterLabel: 'Yamuna River',
    waterColorHex: 0x26414f,
    waterMapColor: '#1a2f3b',
    groundMapColor: '#241d1a',
    accentHex: '#fb923c',
  },
  chennai: {
    id: 'chennai',
    name: 'Chennai',
    subtitle: 'T. Nagar Bazaar to Marina Beach',
    landmarkLabel: 'Indo-Saracenic Palace & Marina',
    airportName: 'Chennai Int’l Airport',
    airportCode: 'MAA',
    policeName: 'Chennai Police',
    hospitalName: 'Apollo Hospital Greams',
    radioStation: 'CHENNAI FM 98.9 · KUTHUTALK',
    waterLabel: 'Bay of Bengal',
    waterColorHex: 0x164a5e,
    waterMapColor: '#113747',
    groundMapColor: '#211f1b',
    accentHex: '#f472b6',
  },
  thiruvananthapuram: {
    id: 'thiruvananthapuram',
    name: 'Thiruvananthapuram',
    subtitle: 'MG Road to Kovalam Lighthouse Coast',
    landmarkLabel: 'Sacred Pond & Golden Gopuram',
    airportName: 'Trivandrum Int’l Airport',
    airportCode: 'TRV',
    policeName: 'Kerala Police',
    hospitalName: 'KIMS Health Trivandrum',
    radioStation: 'TRIVANDRUM FM 92.7 · MALAYALAM CLASSICS',
    waterLabel: 'Arabian Sea · Kovalam',
    waterColorHex: 0x144d47,
    waterMapColor: '#0f3834',
    groundMapColor: '#162418',
    accentHex: '#2dd4bf',
  },
};

export const CITY_ORDER: CityId[] = [
  'mumbai',
  'ahmedabad',
  'kochi',
  'delhi',
  'chennai',
  'thiruvananthapuram',
];

export type CheatId = 'kavach' | 'paisa50' | 'chetak' | 'cleanup' | 'garuda';

export interface CheatSpec {
  id: CheatId;
  code: string;
  title: string;
  description: string;
  toggleable: boolean;
}

export const CHEAT_SPECS: CheatSpec[] = [
  {
    id: 'kavach',
    code: 'KAVACH',
    title: 'Kavach Invincibility',
    description: 'Toggles God Mode invincibility & restores full 100 Health, 100 Armor, and vehicle HP.',
    toggleable: true,
  },
  {
    id: 'paisa50',
    code: 'PAISA50',
    title: 'Bazaar Fortune (+₹50,000)',
    description: 'Adds ₹50,000 Cash, +250 Bharat Coins & refills all weapon magazines and ammo reserves.',
    toggleable: false,
  },
  {
    id: 'chetak',
    code: 'CHETAK',
    title: 'Chetak Hyper-Speed',
    description: 'Toggles 1.65× sprint with infinite stamina & 1.5× top speed and acceleration for all vehicles.',
    toggleable: true,
  },
  {
    id: 'cleanup',
    code: 'CLEANUP',
    title: 'Zero Wanted Immunity',
    description: 'Toggles immunity: clears all Wanted Stars and prevents police heat from rising.',
    toggleable: true,
  },
  {
    id: 'garuda',
    code: 'GARUDA',
    title: 'Garuda Chopper Drop',
    description: 'Air-drops a flyable Garuda Utility Chopper ahead and repairs your current vehicle.',
    toggleable: false,
  },
];

export type WeaponId = 'lathi' | 'pistol' | 'ak47' | 'rpg';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  damage: number;
  fireRate: number; // shots per second
  magSize: number;
  reloadTime: number;
  range: number;
  spread: number;
  automatic: boolean;
  isMelee?: boolean;
  isExplosive?: boolean;
}

export const WEAPON_SPECS: Record<WeaponId, WeaponSpec> = {
  lathi: {
    id: 'lathi',
    name: 'Bamboo Lathi',
    shortName: 'LATHI',
    damage: 42,
    fireRate: 2.2,
    magSize: 0,
    reloadTime: 0,
    range: 2.7,
    spread: 0,
    automatic: false,
    isMelee: true,
  },
  pistol: {
    id: 'pistol',
    name: 'Desi 9mm Pistol',
    shortName: '9MM',
    damage: 34,
    fireRate: 4.5,
    magSize: 12,
    reloadTime: 1.15,
    range: 75,
    spread: 0.015,
    automatic: false,
  },
  ak47: {
    id: 'ak47',
    name: 'AK-47 Assault',
    shortName: 'AK-47',
    damage: 28,
    fireRate: 9.5,
    magSize: 30,
    reloadTime: 1.6,
    range: 95,
    spread: 0.032,
    automatic: true,
  },
  rpg: {
    id: 'rpg',
    name: 'RPG-7 Launcher',
    shortName: 'RPG-7',
    damage: 180,
    fireRate: 0.75,
    magSize: 1,
    reloadTime: 1.9,
    range: 130,
    spread: 0.006,
    automatic: false,
    isExplosive: true,
  },
};

export type VehicleKind =
  | 'taxi'
  | 'auto'
  | 'suv'
  | 'bullet'
  | 'police'
  | 'plane'
  | 'helicopter'
  | 'boat';

export type VehicleDomain = 'land' | 'air' | 'water';

export interface VehicleConfig {
  kind: VehicleKind;
  domain: VehicleDomain;
  displayName: string;
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  brakeDecel: number;
  turnRate: number;
  grip: number;
  driftGrip: number;
  mass: number;
  maxHp: number;
  halfWidth: number;
  halfLength: number;
  height: number;
  suspensionStiffness: number;
  rollFactor: number;
  pitchFactor: number;
  seatOffset: [number, number, number];
}

export const VEHICLE_CONFIGS: Record<VehicleKind, VehicleConfig> = {
  taxi: {
    kind: 'taxi',
    domain: 'land',
    displayName: 'Kaali-Peeli Taxi',
    maxSpeed: 29,
    reverseSpeed: 11,
    accel: 17,
    brakeDecel: 28,
    turnRate: 2.45,
    grip: 7.5,
    driftGrip: 2.4,
    mass: 1350,
    maxHp: 180,
    halfWidth: 0.96,
    halfLength: 2.15,
    height: 1.48,
    suspensionStiffness: 18,
    rollFactor: 0.085,
    pitchFactor: 0.055,
    seatOffset: [-0.4, 0.65, 0.1],
  },
  auto: {
    kind: 'auto',
    domain: 'land',
    displayName: 'Bajaj Auto-Rickshaw',
    maxSpeed: 23,
    reverseSpeed: 9,
    accel: 19,
    brakeDecel: 26,
    turnRate: 3.3,
    grip: 8.5,
    driftGrip: 3.0,
    mass: 520,
    maxHp: 120,
    halfWidth: 0.74,
    halfLength: 1.42,
    height: 1.65,
    suspensionStiffness: 22,
    rollFactor: 0.13,
    pitchFactor: 0.075,
    seatOffset: [0, 0.68, 0.25],
  },
  suv: {
    kind: 'suv',
    domain: 'land',
    displayName: 'Desi Scorpio SUV',
    maxSpeed: 33,
    reverseSpeed: 13,
    accel: 19,
    brakeDecel: 30,
    turnRate: 2.2,
    grip: 7.0,
    driftGrip: 2.2,
    mass: 2100,
    maxHp: 280,
    halfWidth: 1.06,
    halfLength: 2.35,
    height: 1.82,
    suspensionStiffness: 16,
    rollFactor: 0.095,
    pitchFactor: 0.05,
    seatOffset: [-0.45, 0.95, 0.15],
  },
  bullet: {
    kind: 'bullet',
    domain: 'land',
    displayName: 'Royal Bullet 350',
    maxSpeed: 36,
    reverseSpeed: 7,
    accel: 25,
    brakeDecel: 32,
    turnRate: 3.1,
    grip: 9.2,
    driftGrip: 4.0,
    mass: 240,
    maxHp: 105,
    halfWidth: 0.42,
    halfLength: 1.15,
    height: 1.1,
    suspensionStiffness: 24,
    rollFactor: 0.28,
    pitchFactor: 0.07,
    seatOffset: [0, 0.72, -0.05],
  },
  police: {
    kind: 'police',
    domain: 'land',
    displayName: 'Police Bolero',
    maxSpeed: 35,
    reverseSpeed: 14,
    accel: 21,
    brakeDecel: 32,
    turnRate: 2.4,
    grip: 7.8,
    driftGrip: 2.5,
    mass: 2050,
    maxHp: 250,
    halfWidth: 1.04,
    halfLength: 2.32,
    height: 1.82,
    suspensionStiffness: 17,
    rollFactor: 0.09,
    pitchFactor: 0.05,
    seatOffset: [-0.42, 0.95, 0.15],
  },
  plane: {
    kind: 'plane',
    domain: 'air',
    displayName: 'Pushpak Air Cruiser',
    maxSpeed: 56,
    reverseSpeed: 7,
    accel: 19,
    brakeDecel: 22,
    turnRate: 1.55,
    grip: 3.6,
    driftGrip: 2.8,
    mass: 1650,
    maxHp: 320,
    halfWidth: 1.85,
    halfLength: 3.4,
    height: 2.4,
    suspensionStiffness: 15,
    rollFactor: 0.44,
    pitchFactor: 0.28,
    seatOffset: [0, 1.15, 0.3],
  },
  helicopter: {
    kind: 'helicopter',
    domain: 'air',
    displayName: 'Garuda Utility Chopper',
    maxSpeed: 40,
    reverseSpeed: 18,
    accel: 21,
    brakeDecel: 24,
    turnRate: 2.25,
    grip: 3.8,
    driftGrip: 3.0,
    mass: 2200,
    maxHp: 340,
    halfWidth: 1.45,
    halfLength: 3.2,
    height: 2.7,
    suspensionStiffness: 16,
    rollFactor: 0.26,
    pitchFactor: 0.22,
    seatOffset: [0, 1.05, 0.75],
  },
  boat: {
    kind: 'boat',
    domain: 'water',
    displayName: 'Colaba Speedboat',
    maxSpeed: 34,
    reverseSpeed: 10,
    accel: 18,
    brakeDecel: 18,
    turnRate: 2.3,
    grip: 3.4,
    driftGrip: 2.0,
    mass: 1450,
    maxHp: 260,
    halfWidth: 1.15,
    halfLength: 2.75,
    height: 1.45,
    suspensionStiffness: 12,
    rollFactor: 0.22,
    pitchFactor: 0.12,
    seatOffset: [0, 0.85, -0.15],
  },
};

export type LightingPreset = 'dusk' | 'noon' | 'night';

export type GraphicsQuality = 'auto' | 'eco' | 'high';

export type ShopKind = 'gun' | 'car' | 'paan' | 'bank';

export interface ShopZone {
  kind: ShopKind;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  interactX: number;
  interactZ: number;
  interactRadius: number;
  spawnX?: number;
  spawnZ?: number;
  spawnYaw?: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  type: 'vehicle' | 'police' | 'pedestrian' | 'pickup' | 'enemy' | 'shop' | 'airport' | 'waypoint' | 'story';
  kind?: VehicleKind;
  shopKind?: ShopKind;
  yaw?: number;
  isTraffic?: boolean;
}

export interface BuildingFootprint {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
}

export interface BeachZone {
  x: number;
  zStart: number;
  zEnd: number;
  halfW: number;
  name: string;
}

export interface NpcSpeechBubble {
  id: number;
  speaker: string;
  text: string;
  tone: 'casual' | 'panic' | 'police' | 'reply';
  screenX: number;
  screenY: number;
  opacity: number;
}

export interface RoadSegment {
  x: number;
  z: number;
  w: number;
  d: number;
  kind?: 'road' | 'apron' | 'runway' | 'dock' | 'helipad' | 'beach' | 'plaza' | 'pond' | 'lawn';
}

export interface WeaponInventoryItem {
  mag: number;
  reserve: number;
}

export type StoreCategory = 'all' | 'passes' | 'currency' | 'drops';

export type StorePackId =
  | 'vip_gold_pass'
  | 'starter_mumbai'
  | 'cash_pocket'
  | 'cash_vault'
  | 'cash_kingpin'
  | 'drop_armory'
  | 'drop_bribe'
  | 'drop_bullet'
  | 'drop_suv'
  | 'drop_chopper';

export interface StorePack {
  id: StorePackId;
  category: Exclude<StoreCategory, 'all'>;
  title: string;
  subtitle: string;
  priceInr: number;
  priceUsdLabel: string;
  coinCost?: number;
  oneTime?: boolean;
  featured?: boolean;
  tag?: string;
  cashBonus?: number;
  coinsBonus?: number;
  vehicleDrop?: 'bullet' | 'suv' | 'helicopter';
  highlights: string[];
}

export interface StoreReceipt {
  orderId: string;
  packId: StorePackId;
  title: string;
  method: 'sandbox_iap' | 'bharat_coins' | 'stripe_card';
  paidLabel: string;
  summary: string;
  timestamp: string;
}

export const STORE_PACKS: StorePack[] = [
  {
    id: 'vip_gold_pass',
    category: 'passes',
    title: 'Bharat Gold VIP Pass',
    subtitle: 'Permanent Account Upgrade',
    priceInr: 299,
    priceUsdLabel: '$3.49',
    oneTime: true,
    featured: true,
    tag: 'Permanent Pass',
    cashBonus: 50000,
    coinsBonus: 150,
    highlights: [
      '2× Stamina Regeneration Rate',
      '+25% Bonus Cash on Takedowns',
      'Full 100 Armor & Extra Ammo on Respawn',
      '₹50,000 Cash + 150 Coins Sign-On Bonus',
    ],
  },
  {
    id: 'starter_mumbai',
    category: 'passes',
    title: 'Streets of Bharat Starter Pack',
    subtitle: 'One-Time Launch Bundle',
    priceInr: 89,
    priceUsdLabel: '$0.99',
    oneTime: true,
    tag: 'Best Value',
    cashBonus: 25000,
    coinsBonus: 150,
    highlights: [
      '₹25,000 Street Cash',
      '150 Bharat Coins',
      'Full 100 Armor & Tactical Ammo Pack',
    ],
  },
  {
    id: 'cash_pocket',
    category: 'currency',
    title: 'Bazaar Cash Pouch',
    subtitle: 'Instant Cash & Coin Top-Up',
    priceInr: 49,
    priceUsdLabel: '$0.59',
    cashBonus: 15000,
    coinsBonus: 60,
    highlights: [
      '₹15,000 Street Cash',
      '60 Bharat Coins',
    ],
  },
  {
    id: 'cash_vault',
    category: 'currency',
    title: 'Marine Drive Vault Chest',
    subtitle: 'Mid-Tier Treasury Bundle',
    priceInr: 149,
    priceUsdLabel: '$1.79',
    tag: 'Popular',
    cashBonus: 65000,
    coinsBonus: 220,
    highlights: [
      '₹65,000 Street Cash',
      '220 Bharat Coins',
    ],
  },
  {
    id: 'cash_kingpin',
    category: 'currency',
    title: 'Kingpin Treasury Crate',
    subtitle: 'High-Roller City Fortune',
    priceInr: 449,
    priceUsdLabel: '$4.99',
    tag: 'Max Fortune',
    cashBonus: 250000,
    coinsBonus: 750,
    highlights: [
      '₹2,50,000 Street Cash',
      '750 Bharat Coins',
    ],
  },
  {
    id: 'drop_armory',
    category: 'drops',
    title: 'Kingpin Armory Drop',
    subtitle: 'Full Combat Refill',
    priceInr: 59,
    priceUsdLabel: '$0.69',
    coinCost: 80,
    highlights: [
      '100 Health, 100 Armor & 100% Stamina',
      '+60 Pistol, +120 AK-47 & +6 RPG Rounds',
    ],
  },
  {
    id: 'drop_bribe',
    category: 'drops',
    title: 'Commissioner Clean Slate',
    subtitle: 'Instant Police Clearance',
    priceInr: 39,
    priceUsdLabel: '$0.49',
    coinCost: 50,
    highlights: [
      'Clears All 5 Wanted Stars Immediately',
      'Restores 100 Health',
    ],
  },
  {
    id: 'drop_bullet',
    category: 'drops',
    title: 'Royal Bullet 350 Drop',
    subtitle: 'Instant Motorcycle Delivery',
    priceInr: 69,
    priceUsdLabel: '$0.79',
    coinCost: 90,
    vehicleDrop: 'bullet',
    highlights: [
      'Drops a Royal Bullet 350 Beside You',
      '100% Vehicle Durability',
    ],
  },
  {
    id: 'drop_suv',
    category: 'drops',
    title: 'Desi Scorpio SUV Drop',
    subtitle: 'Instant SUV Delivery',
    priceInr: 99,
    priceUsdLabel: '$1.19',
    coinCost: 130,
    vehicleDrop: 'suv',
    highlights: [
      'Drops a Desi Scorpio SUV Beside You',
      'High-Durability Street Cruiser',
    ],
  },
  {
    id: 'drop_chopper',
    category: 'drops',
    title: 'Garuda Chopper Air-Drop',
    subtitle: 'Instant Helicopter Delivery',
    priceInr: 179,
    priceUsdLabel: '$1.99',
    coinCost: 240,
    vehicleDrop: 'helicopter',
    highlights: [
      'Drops a Garuda Utility Chopper Nearby',
      'Ready for Immediate Liftoff',
    ],
  },
];

export interface HudSnapshot {
  phase: GamePhase;
  cityId: CityId;
  cityName: string;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  stamina: number;
  maxStamina: number;
  isSprinting: boolean;
  staminaExhausted: boolean;
  money: number;
  bankBalance: number;
  bankLoan: number;
  bankHeistCooldownSec: number;
  bankNotice: string | null;
  bharatCoins: number;
  vipUnlocked: boolean;
  ownedStorePacks: StorePackId[];
  storeOpen: boolean;
  storeNotice: string | null;
  lastStoreReceipt: StoreReceipt | null;
  storeReceipts: StoreReceipt[];
  wantedLevel: number;
  wantedCooldownPct: number;
  activeWeapon: WeaponId;
  inventory: Record<WeaponId, WeaponInventoryItem>;
  reloading: boolean;
  isAiming: boolean;
  inVehicle: boolean;
  vehicleKind: VehicleKind | null;
  vehicleDomain: VehicleDomain | null;
  vehicleName: string;
  vehicleHpPct: number;
  speedKmh: number;
  altitudeM: number;
  district: string;
  interactPrompt: string | null;
  nearbyShop: ShopKind | null;
  activeShop: ShopKind | null;
  mapOpen: boolean;
  waypoint: { x: number; z: number; label: string } | null;
  radioOn: boolean;
  radioStation: string;
  muted: boolean;
  pointerLocked: boolean;
  kills: number;
  timeOfDayLabel: string;
  lightingPreset: LightingPreset;
  graphicsQuality: GraphicsQuality;
  effectiveGraphicsTier: 'eco' | 'balanced' | 'high';
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MinimapBlip[];
  buildings: BuildingFootprint[];
  roads: RoadSegment[];
  beaches: BeachZone[];
  shops: ShopZone[];
  npcBubbles: NpcSpeechBubble[];
  airportCoords: { x: number; z: number };
  worldMinX: number;
  worldMinZ: number;
  worldHalfSize: number;
  worldMaxX: number;
  crosshairSpread: number;
  hitMarkerAlpha: number;
  damageFlashAlpha: number;
  activeCheats: CheatId[];
  cheatNotice: string | null;
  story: StoryHudState;
}
