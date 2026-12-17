import { CityId, LightingPreset, VehicleKind, WeaponId } from './game';

export type StoryActId =
  | 'chapter1'
  | 'chapter2'
  | 'chapter3'
  | 'chapter4'
  | 'chapter5'
  | 'chapter6'
  | 'epilogue';

export type StoryCharacterId =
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
  | 'dk_bansal';

export type StoryMissionId =
  | 'm1_rain_over_worli'
  | 'm2_ghost_in_lanes'
  | 'm3_kaali_peeli'
  | 'm4_linking_road'
  | 'm5_dabbawala_drop'
  | 'm6_eastern_freeway'
  | 'm7_signal_lost'
  | 'm8_shakti_mills'
  | 'm9_port_lockdown'
  | 'm10_eye_of_storm'
  | 'm11_nariman_finale'
  | 'ch2_m1_ecu_intercept'
  | 'ch2_m2_highway_ledger'
  | 'ch3_m1_backwater_swap'
  | 'ch3_m2_tariff_ledger'
  | 'ch4_m1_coastal_cipher'
  | 'ch4_m2_data_vault'
  | 'ch5_m1_madras_turbo'
  | 'ch5_m2_shipping_chokepoint'
  | 'ch6_m1_ring_road_convoy'
  | 'ch6_m2_command_hub_finale'
  | 'post_sealink_trial'
  | 'post_turf_defense'
  | 'post_courier_contract'
  | 'post_sg_drift'
  | 'post_backwater_haul'
  | 'post_capital_convoy';

export interface StoryChapterInfo {
  act: Exclude<StoryActId, 'epilogue'>;
  chapterNumber: number;
  cityId: CityId;
  cityLabel: string;
  arcTitle: string;
  subtitle: string;
  protagonist: string;
  boss: string;
  journalist: string;
  crew: string;
  connectionPoint: string;
  handoffNext: string;
  unlockPerk: string;
  firstMissionId: StoryMissionId;
  finaleMissionId: StoryMissionId;
}

export const STORY_CHAPTERS: StoryChapterInfo[] = [
  {
    act: 'chapter1',
    chapterNumber: 1,
    cityId: 'mumbai',
    cityLabel: 'Mumbai',
    arcTitle: 'MUMBAI: MAXIMUM CITY',
    subtitle: 'The Port Key',
    protagonist: 'Rohan "Rony" Sawant',
    boss: 'Vikram Rathore (Aegis West Port Logistics)',
    journalist: 'Meera Deshmukh',
    crew: 'Sea Link Outlaws',
    connectionPoint:
      'Rony’s Sea Link ambush uncovers Aegis Horizon’s port-clearance encryption key—proving how cargo manifests are faked across western and southern harbors.',
    handoffNext:
      'Meera Deshmukh traces the encrypted logistics ledger to freight routes running north into Ahmedabad and south toward Kochi.',
    unlockPerk: '+8% Vehicle Acceleration & Sea Link Handling Blueprint',
    firstMissionId: 'm1_rain_over_worli',
    finaleMissionId: 'm11_nariman_finale',
  },
  {
    act: 'chapter2',
    chapterNumber: 2,
    cityId: 'ahmedabad',
    cityLabel: 'Ahmedabad',
    arcTitle: 'AHMEDABAD: SABARMATI DRIFT',
    subtitle: 'The Highway Ledger',
    protagonist: 'Aarav Patel',
    boss: 'Jayesh "J.K." Modi (Aegis Freight & Toll Division)',
    journalist: 'Kavya Shah',
    crew: 'SG Night Crew',
    connectionPoint:
      'Aarav’s prototype ECU and freight heist uncover how Aegis Horizon routes altered cargo trucks across SG Highway and industrial belts to dodge inspections.',
    handoffNext:
      'Kavya Shah decodes a transfer manifest pointing straight south to Kochi’s backwater smuggling lanes and Thiruvananthapuram’s coastal data links.',
    unlockPerk: 'SG Highway Nitro ECU (+10% Vehicle Top Speed & +15% Mission Cash)',
    firstMissionId: 'ch2_m1_ecu_intercept',
    finaleMissionId: 'ch2_m2_highway_ledger',
  },
  {
    act: 'chapter3',
    chapterNumber: 3,
    cityId: 'kochi',
    cityLabel: 'Kochi',
    arcTitle: 'KOCHI: BACKWATER OUTLAWS',
    subtitle: 'The Backwater Relay',
    protagonist: 'Nikhil Menon',
    boss: 'Mathew "Matt" Thomas (Aegis Maritime Smuggling)',
    journalist: 'Ananya Nair',
    crew: 'Canal Runners',
    connectionPoint:
      'Nikhil’s harbor and canal operations expose how Aegis Horizon swaps flagged containers between offshore ships and local backwater boats before they reach major ports.',
    handoffNext:
      'Ananya Nair links the shipping manifest to Thiruvananthapuram’s coastal stretch and Chennai’s port tariff network.',
    unlockPerk: 'Canal Runners Armory Cache (+Full Ammo Reserve on Mission Start)',
    firstMissionId: 'ch3_m1_backwater_swap',
    finaleMissionId: 'ch3_m2_tariff_ledger',
  },
  {
    act: 'chapter4',
    chapterNumber: 4,
    cityId: 'thiruvananthapuram',
    cityLabel: 'Thiruvananthapuram',
    arcTitle: 'THIRUVANANTHAPURAM: COASTAL CIPHER',
    subtitle: 'The Data Vault',
    protagonist: 'Arjun Varma',
    boss: 'Pradeep "P.K." Nair (Aegis Surveillance & Land Vaults)',
    journalist: 'Meenakshi "Meenu" Menon',
    crew: 'Coastline Riders',
    connectionPoint:
      'Arjun’s coastal run and server extraction recover the encryption keys protecting Aegis Horizon’s regional surveillance and land-acquisition files.',
    handoffNext:
      'Meenu Menon routes the decrypted files up the east coast to Chennai and north to New Delhi where policy contracts are signed.',
    unlockPerk: 'Coastal Cipher Kevlar (+25 Max Armor Capacity across All Cities)',
    firstMissionId: 'ch4_m1_coastal_cipher',
    finaleMissionId: 'ch4_m2_data_vault',
  },
  {
    act: 'chapter5',
    chapterNumber: 5,
    cityId: 'chennai',
    cityLabel: 'Chennai',
    arcTitle: 'CHENNAI: MADRAS TURBO',
    subtitle: 'The Shipping Chokepoint',
    protagonist: 'Karthik Sundaram',
    boss: 'Sundaramurthy "Suri" Reddy (Aegis East-Coast Terminals)',
    journalist: 'Divya Natarajan',
    crew: 'Marina Drift Crew',
    connectionPoint:
      'Karthik’s port terminal raid and convoy takedown sever Aegis Horizon’s east-coast shipping pipeline and expose how transport contracts are rigged.',
    handoffNext:
      'Divya Natarajan hands the complete east-and-west logistics trail to Rhea Kapoor in New Delhi, pinpointing the central command hub behind the tenders.',
    unlockPerk: 'Marina Syndicate Cut (+25% Street Cash on Combat & Convoy Drops)',
    firstMissionId: 'ch5_m1_madras_turbo',
    finaleMissionId: 'ch5_m2_shipping_chokepoint',
  },
  {
    act: 'chapter6',
    chapterNumber: 6,
    cityId: 'delhi',
    cityLabel: 'New Delhi',
    arcTitle: 'NEW DELHI: CAPITAL HEAT',
    subtitle: 'The Command Hub',
    protagonist: 'Kabir Verma',
    boss: 'Devendra "D.K." Bansal (Aegis Horizon National Command)',
    journalist: 'Rhea Kapoor',
    crew: 'Ring Road Syndicate',
    connectionPoint:
      'Kabir uses every piece of evidence gathered in Mumbai, Ahmedabad, Kochi, Thiruvananthapuram, and Chennai to expose Aegis Horizon’s central operations in the capital.',
    handoffNext:
      'Grand Payoff: All six cities sync intel to collapse Aegis Horizon nationwide, unlocking cross-city high-roller contracts across India.',
    unlockPerk: 'Master Fixer Status + All Cross-City Convoy Contracts Unlocked',
    firstMissionId: 'ch6_m1_ring_road_convoy',
    finaleMissionId: 'ch6_m2_command_hub_finale',
  },
];

export interface CutsceneFrame {
  speaker: string;
  role: string;
  characterId: StoryCharacterId;
  line: string;
  cameraOffset: [number, number, number];
  lookOffset: [number, number, number];
}

export interface StoryCutsceneSpec {
  id: string;
  cityId: CityId;
  cityLabel: string;
  slateTitle: string;
  locationLabel: string;
  lighting: LightingPreset;
  weatherRain?: boolean;
  anchor: { x: number; z: number; yaw: number };
  frames: CutsceneFrame[];
}

export interface StoryMissionSpec {
  id: StoryMissionId;
  chapterNumber: number;
  cityId: CityId;
  numberLabel: string;
  act: StoryActId;
  actLabel: string;
  title: string;
  estMinutes: number;
  district: string;
  summary: string;
  rewardCash: number;
  rewardCoins: number;
  isPostGame?: boolean;
  lighting: LightingPreset;
  startPos: { x: number; z: number; yaw: number };
  startVehicle?: VehicleKind;
  recommendedWeapon?: WeaponId;
  introCutscene: StoryCutsceneSpec;
  outroCutscene: StoryCutsceneSpec;
}

export interface StoryHudState {
  storyModeActive: boolean;
  activeMissionId: StoryMissionId | null;
  activeChapterNumber: number | null;
  missionTitle: string;
  missionActLabel: string;
  objectiveText: string;
  stageIndex: number;
  stageTotal: number;
  progressPct: number | null;
  timerSec: number | null;
  speedLimitKmh: number | null;
  suspicionPct: number | null;
  completedMissionIds: StoryMissionId[];
  completedChapterNumbers: number[];
  campaignCompleted: boolean;
  cutscene: {
    active: boolean;
    cityLabel: string;
    slateTitle: string;
    locationLabel: string;
    speaker: string;
    role: string;
    characterId: StoryCharacterId;
    line: string;
    frameIndex: number;
    frameTotal: number;
    isOutro: boolean;
  } | null;
  missionResult: {
    status: 'completed' | 'failed';
    missionId: StoryMissionId;
    cityId: CityId;
    title: string;
    subtitle: string;
    rewardCash: number;
    rewardCoins: number;
    handoffNotice?: string;
  } | null;
}

export const STORY_MISSIONS: StoryMissionSpec[] = [
  // =========================================================================
  // CHAPTER 1: MUMBAI (MUMBAI: MAXIMUM CITY) — THE PORT KEY
  // =========================================================================
  {
    id: 'm1_rain_over_worli',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 01',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Rain Over Worli',
    estMinutes: 15,
    district: 'Worli Koliwada → Bandra–Worli Sea Link → Ballard Estate',
    summary:
      'Drive from Worli onto the Sea Link waterfront, survive Vikram Rathore’s Aegis Horizon SUV ambush and Kabir’s outriders, and reach Ballard Estate to uncover the port-clearance drives.',
    rewardCash: 4500,
    rewardCoins: 20,
    lighting: 'dusk',
    startPos: { x: -86, z: 86, yaw: Math.PI * 0.5 },
    startVehicle: 'taxi',
    introCutscene: {
      id: 'm1_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'CHAPTER 1 · RAIN OVER WORLI',
      locationLabel: 'Worli Koliwada Sea-Facing Garage',
      lighting: 'dusk',
      weatherRain: true,
      anchor: { x: -86, z: 86, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Monsoon’s tearing up Worli tonight. One clean run across the Sea Link to Ballard Estate and the garage rent is covered.',
          cameraOffset: [-2.8, 1.85, 4.2],
          lookOffset: [0, 1.25, 0],
        },
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'Don’t get comfortable on the bridge, Sawant. Rathore’s Aegis Horizon boys paid double to make sure that trunk never opens.',
          cameraOffset: [3.2, 1.95, 3.6],
          lookOffset: [0.4, 1.3, -0.5],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Ambush on both ends? Good thing I tuned the twin-turbo before the storm hit. Let’s punch through.',
          cameraOffset: [-1.4, 1.5, 2.7],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm1_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'BALLARD ESTATE · THE PORT KEY',
      locationLabel: 'Ballard Estate Back Alley',
      lighting: 'night',
      weatherRain: true,
      anchor: { x: 82, z: 30, yaw: -Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Encrypted port-clearance drives! Shipping codes tied to Vizhinjam and Cochin Port, SG Highway toll bypasses in Ahmedabad, and Delhi tender keys.',
          cameraOffset: [2.4, 1.7, 3.1],
          lookOffset: [0, 1.2, 0],
        },
        {
          speaker: 'Vikram Rathore',
          role: 'Aegis Horizon Regional Boss (Mumbai)',
          characterId: 'rathore',
          line: '(Intercepted Radio) Lock down Worli. Frame the Sawant kid on every channel before the journalists link our six-city hubs.',
          cameraOffset: [-2.6, 2.1, 3.8],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
  },
  {
    id: 'm2_ghost_in_lanes',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 02',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Ghost in the Lanes',
    estMinutes: 12,
    district: 'Crawford Market → Dharavi Lanes',
    summary:
      'Framed by Aegis Horizon spin, slip past Crime Branch patrols through Dharavi’s narrow lanes and reach investigative journalist Meera Deshmukh.',
    rewardCash: 5000,
    rewardCoins: 20,
    lighting: 'night',
    startPos: { x: 30, z: -30, yaw: Math.PI },
    recommendedWeapon: 'lathi',
    introCutscene: {
      id: 'm2_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'CH 1 · GHOST IN THE LANES',
      locationLabel: 'Crawford Market Overpass',
      lighting: 'night',
      weatherRain: true,
      anchor: { x: 30, z: -30, yaw: Math.PI },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'Rony, Rathore’s PR spin already put your face on breaking news. Stay off the main roads—Crime Branch SUVs can’t fit inside Dharavi’s inner lanes.',
          cameraOffset: [2.3, 1.65, 2.8],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'On my way to your print shop. Keep Kavya in Ahmedabad and Ananya in Kochi on standby until I slip past this cordon.',
          cameraOffset: [-2.1, 1.55, 2.6],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm2_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'DHARAVI PRINT SHOP',
      locationLabel: 'Meera’s Underground Press',
      lighting: 'night',
      anchor: { x: -82, z: -72, yaw: 0 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'These port drives prove Aegis Horizon isn’t just taking Worli—they control shell terminals from Gujarat to Kerala. Next, we clone the zoning official’s phone.',
          cameraOffset: [2.1, 1.6, 2.5],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm3_kaali_peeli',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 03',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Kaali-Peeli Undercover',
    estMinutes: 15,
    district: 'CSMT Station → Bazaar Chowk',
    summary:
      'Drive a classic Kaali-Peeli taxi at a calm, unsuspicious pace while Meera clones a corrupt zoning official’s phone—then shake off two tailing Aegis Horizon sedans.',
    rewardCash: 6000,
    rewardCoins: 25,
    lighting: 'noon',
    startPos: { x: 28, z: 32, yaw: -Math.PI * 0.5 },
    startVehicle: 'taxi',
    introCutscene: {
      id: 'm3_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'KAALI-PEELI UNDERCOVER',
      locationLabel: 'Outside CSMT Station',
      lighting: 'noon',
      anchor: { x: 28, z: 32, yaw: -Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'Keep the Kaali-Peeli below 58 km/h while my receiver clones his phone. Drive like a regular cabbie until the sync hits 100%.',
          cameraOffset: [2.7, 1.8, 3.6],
          lookOffset: [0, 1.2, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Copy that. Smooth throttle—and if Rathore’s tails spot us, I’ll lose them in Bazaar Chowk.',
          cameraOffset: [-2.4, 1.65, 3.2],
          lookOffset: [0, 1.2, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm3_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'CLONE COMPLETE',
      locationLabel: 'Fort Side Street',
      lighting: 'dusk',
      anchor: { x: -30, z: 30, yaw: 0 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'Got the zoning ledgers—and we see routing pings from J.K. Modi in Ahmedabad too. Time to gear up.',
          cameraOffset: [2.2, 1.6, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm4_linking_road',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 04',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Midnight on Linking Road',
    estMinutes: 13,
    district: 'Bandra Linking Road Circuit',
    summary:
      'Enter Kabir’s midnight pink-slip street race across Bandra avenues to earn the Sea Link Outlaws’ loyalty and unlock your safehouse garage.',
    rewardCash: 8000,
    rewardCoins: 30,
    lighting: 'night',
    startPos: { x: -30, z: -86, yaw: 0 },
    startVehicle: 'suv',
    introCutscene: {
      id: 'm4_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'MIDNIGHT ON LINKING ROAD',
      locationLabel: 'Bandra West Start Line',
      lighting: 'night',
      anchor: { x: -30, z: -86, yaw: 0 },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'You survived the Sea Link, Rony. Beat my crew’s time through six Bandra checkpoints and the Sea Link Outlaws will back your run.',
          cameraOffset: [2.8, 1.75, 3.8],
          lookOffset: [0, 1.25, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Name the checkpoints, Kabir. Nobody takes corners in Bandra rain faster than me.',
          cameraOffset: [-2.6, 1.65, 3.4],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm4_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'SEA LINK OUTLAWS ALLIANCE',
      locationLabel: 'Bandra Promenade Finish',
      lighting: 'night',
      anchor: { x: -30, z: 90, yaw: Math.PI },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'Clean run! Rathore stiffed my riders too—and SG Night Crew up in Ahmedabad says J.K. Modi runs the exact same playbook.',
          cameraOffset: [2.5, 1.7, 3.1],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm5_dabbawala_drop',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 05',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Dabbawala Drop',
    estMinutes: 12,
    district: 'Lower Parel → Dadar → Fort',
    summary:
      'Disguise encrypted hardware inside steel tiffin boxes and ride a Royal Bullet 350 past roadblocks and Aegis Horizon scouts to Fort.',
    rewardCash: 7500,
    rewardCoins: 25,
    lighting: 'noon',
    startPos: { x: -84, z: -28, yaw: Math.PI * 0.5 },
    startVehicle: 'bullet',
    recommendedWeapon: 'pistol',
    introCutscene: {
      id: 'm5_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'DABBAWALA DROP',
      locationLabel: 'Dadar Tiffin Sorting Hub',
      lighting: 'noon',
      anchor: { x: -84, z: -28, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'Checkpoints sealed every bridge into South Mumbai—except the Dabbawala tiffin network. Get that hardware inside the steel dabba to Fort.',
          cameraOffset: [2.3, 1.6, 2.9],
          lookOffset: [0, 1.25, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Two wheels, steel tiffins, zero delays. I’ll thread every blockade before noon.',
          cameraOffset: [-2.2, 1.6, 2.8],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm5_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'FORT ARCHIVE DELIVERED',
      locationLabel: 'Fort Heritage Precinct',
      lighting: 'noon',
      anchor: { x: 82, z: 48, yaw: 0 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'Right on time. Stay sharp—Rathore just cleared demolition crews for Worli Koliwada.',
          cameraOffset: [2.2, 1.6, 2.7],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm6_eastern_freeway',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 06',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Eastern Freeway Hijack',
    estMinutes: 18,
    district: 'Eastern Freeway → Sewri Warehouse District',
    summary:
      'Multi-stage convoy heist with Kabir: intercept Rathore’s armored payroll squad, neutralize escorts, and haul the eviction payout to Sewri.',
    rewardCash: 15000,
    rewardCoins: 40,
    lighting: 'dusk',
    startPos: { x: 90, z: -82, yaw: 0 },
    startVehicle: 'suv',
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'm6_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'EASTERN FREEWAY HIJACK',
      locationLabel: 'Eastern Freeway Approach',
      lighting: 'dusk',
      anchor: { x: 90, z: -82, yaw: 0 },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'Rathore’s armored payroll convoy is rolling south with the eviction payout. Box it in, drop the escorts, and grab the vault!',
          cameraOffset: [2.9, 1.85, 3.8],
          lookOffset: [0, 1.25, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Then we shake the police heat straight into Sewri warehouses. Let’s bankrupt his eviction crew.',
          cameraOffset: [-2.4, 1.7, 3.2],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm6_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'SEWRI PAYROLL SECURED',
      locationLabel: 'Sewri Warehouse Yard',
      lighting: 'night',
      anchor: { x: 82, z: -30, yaw: Math.PI },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'Fifteen grand locked in Sewri—and Worli Koliwada gets to breathe another day!',
          cameraOffset: [2.5, 1.7, 3.2],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm7_signal_lost',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 07',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Signal Lost',
    estMinutes: 12,
    district: 'Dockside Diner → Lower Parel Relays',
    summary:
      'Warned by Inspector Devika Nair, race across Lower Parel and destroy three Aegis Horizon surveillance signal relays before drones lock your safehouse.',
    rewardCash: 9000,
    rewardCoins: 30,
    lighting: 'dusk',
    startPos: { x: -30, z: 75, yaw: Math.PI },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'm7_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'SIGNAL LOST',
      locationLabel: 'Colaba Dockside Diner',
      lighting: 'dusk',
      anchor: { x: -30, z: 75, yaw: Math.PI },
      frames: [
        {
          speaker: 'Inspector Devika Nair',
          role: 'Mumbai Crime Branch',
          characterId: 'nair',
          line: 'Don’t reach for your sidearm, Sawant. Rathore’s Aegis Horizon mercenaries brought military surveillance relays into Lower Parel.',
          cameraOffset: [2.2, 1.65, 2.7],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Why warn me, Inspector?',
          cameraOffset: [-2.0, 1.6, 2.5],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Inspector Devika Nair',
          role: 'Mumbai Crime Branch',
          characterId: 'nair',
          line: 'Because my badge serves the public, not Aegis Horizon. Smash those three relays before they triangulate your safehouse.',
          cameraOffset: [2.4, 1.7, 3.0],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm7_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'SURVEILLANCE GRID DARK',
      locationLabel: 'Lower Parel Skyline',
      lighting: 'night',
      anchor: { x: -30, z: -30, yaw: 0 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'All three relays down—wait. My burner’s pinging. Someone leaked Shakti Mills!',
          cameraOffset: [-2.2, 1.65, 2.9],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
  },
  {
    id: 'm8_shakti_mills',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 08',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Siege at Shakti Mills',
    estMinutes: 18,
    district: 'Lower Parel Textile Mill Compound',
    summary:
      'Survive an ambush by Rathore’s tactical mercenaries at the old textile mill, eliminate the strike squad, and break out on your getaway bike.',
    rewardCash: 12000,
    rewardCoins: 35,
    lighting: 'night',
    startPos: { x: -56, z: -56, yaw: 0 },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'm8_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'SIEGE AT SHAKTI MILLS',
      locationLabel: 'Abandoned Textile Mill, Lower Parel',
      lighting: 'night',
      weatherRain: true,
      anchor: { x: -56, z: -56, yaw: 0 },
      frames: [
        {
          speaker: 'Vikram Rathore',
          role: 'Aegis Horizon Regional Boss (Mumbai)',
          characterId: 'rathore',
          line: 'Surround the mill! Recover those port-clearance encryption keys tonight!',
          cameraOffset: [2.8, 1.9, 3.4],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'They’re pouring through the mill gates. Drop the squad and grab the dirt bike by the alley!',
          cameraOffset: [-2.2, 1.6, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm8_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'OUT OF THE TRAP',
      locationLabel: 'Drainage Underpass Exit',
      lighting: 'night',
      anchor: { x: -90, z: 0, yaw: Math.PI },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'You made it out alive! Time to hit Aegis Horizon’s dock hub at Mazgaon Docks.',
          cameraOffset: [2.4, 1.65, 3.0],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm9_port_lockdown',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 09',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Port Lockdown',
    estMinutes: 15,
    district: 'Mazgaon Docks → Mumbai Harbor',
    summary:
      'Infiltrate Mazgaon Docks, destroy three contraband fuel depots, and escape aboard a Colaba Speedboat across Mumbai Harbor.',
    rewardCash: 14000,
    rewardCoins: 40,
    lighting: 'dusk',
    startPos: { x: 55, z: 102, yaw: 0 },
    recommendedWeapon: 'rpg',
    introCutscene: {
      id: 'm9_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'PORT LOCKDOWN',
      locationLabel: 'Mazgaon Docks Container Pier',
      lighting: 'dusk',
      weatherRain: true,
      anchor: { x: 55, z: 102, yaw: 0 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Blow Rathore’s three dock depots and peel out on the harbor speedboat before security locks the pier.',
          cameraOffset: [-2.5, 1.75, 3.2],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm9_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'HARBOR BREAKOUT',
      locationLabel: 'Mumbai Harbor Waters',
      lighting: 'night',
      anchor: { x: 55, z: 128, yaw: 0 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'Rathore’s west-coast shipping fleet is crippled—get to the Worli broadcast tower so we can broadcast the port evidence live!',
          cameraOffset: [2.4, 1.7, 3.1],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm10_eye_of_storm',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · MISSION 10',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Eye of the Storm',
    estMinutes: 15,
    district: 'Worli Broadcast Relay Station',
    summary:
      'During a monsoon blackout, defend the Worli broadcast tower against waves of mercenaries until Meera’s live expose reaches 100%.',
    rewardCash: 16000,
    rewardCoins: 45,
    lighting: 'night',
    startPos: { x: -88, z: 60, yaw: Math.PI * 0.5 },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'm10_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'EYE OF THE STORM',
      locationLabel: 'Worli Coastal Relay Tower',
      lighting: 'night',
      weatherRain: true,
      anchor: { x: -88, z: 60, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'Grid’s dark across Mumbai, Rony! Hold off Rathore’s squads while I push his financial crimes live to every screen!',
          cameraOffset: [2.4, 1.7, 3.1],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Start the upload, Meera. Nobody touches that relay tower.',
          cameraOffset: [-2.2, 1.6, 2.8],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm10_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'EXPOSED LIVE ACROSS INDIA',
      locationLabel: 'Worli Broadcast Station',
      lighting: 'night',
      anchor: { x: -88, z: 60, yaw: 0 },
      frames: [
        {
          speaker: 'Inspector Devika Nair',
          role: 'Mumbai Crime Branch',
          characterId: 'nair',
          line: 'The broadcast hit every network. Arrest warrants just cleared—Rathore is running for his yacht at Nariman Point!',
          cameraOffset: [2.5, 1.7, 3.2],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
  },
  {
    id: 'm11_nariman_finale',
    chapterNumber: 1,
    cityId: 'mumbai',
    numberLabel: 'CH 1 · FINALE',
    act: 'chapter1',
    actLabel: 'CH 1 · MUMBAI · THE PORT KEY',
    title: 'Nariman Point & Yacht Finale',
    estMinutes: 25,
    district: 'Nariman Point → Arabian Sea → Bandra–Worli Sea Link',
    summary:
      'Three-part Mumbai finale: clear Rathore’s Nariman Point command plaza, pursue his yacht across the Arabian Sea, and box in his armored escape SUV on the Sea Link.',
    rewardCash: 35000,
    rewardCoins: 100,
    lighting: 'dusk',
    startPos: { x: 82, z: 82, yaw: -Math.PI * 0.75 },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'm11_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'NARIMAN POINT & YACHT FINALE',
      locationLabel: 'Nariman Point Skyline Command',
      lighting: 'dusk',
      anchor: { x: 82, z: 82, yaw: -Math.PI * 0.75 },
      frames: [
        {
          speaker: 'Inspector Devika Nair',
          role: 'Mumbai Crime Branch',
          characterId: 'nair',
          line: 'Crime Branch is sealing Marine Drive. Clear Rathore’s Nariman Point guard, take the harbor speedboat to his yacht, and drive him into my Sea Link blockade!',
          cameraOffset: [2.6, 1.8, 3.4],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Vikram Rathore',
          role: 'Aegis Horizon Regional Boss (Mumbai)',
          characterId: 'rathore',
          line: 'You fell right into our shadow network, courier—Mumbai is just one branch of Aegis Horizon!',
          cameraOffset: [-2.8, 1.9, 3.6],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm11_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'HANDOFF TO AHMEDABAD & KOCHI',
      locationLabel: 'Worli Koliwada Waterfront Dawn',
      lighting: 'noon',
      anchor: { x: -86, z: 108, yaw: Math.PI },
      frames: [
        {
          speaker: 'Inspector Devika Nair',
          role: 'Mumbai Crime Branch',
          characterId: 'nair',
          line: 'Vikram Rathore is in Crime Branch custody and Worli Koliwada is saved—but he wasn’t working alone.',
          cameraOffset: [2.6, 1.7, 3.2],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'I’ve traced the encrypted port ledger north into Ahmedabad and south toward Kochi. Kavya Shah and the SG Night Crew are picking up the trail right now!',
          cameraOffset: [-2.4, 1.65, 3.0],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Fixer',
          characterId: 'rony',
          line: 'Send the keys to Aarav in Ahmedabad. Our Mumbai crew has the harbor locked—time to burn Aegis Horizon across the map.',
          cameraOffset: [0.6, 1.75, 3.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },

  // =========================================================================
  // CHAPTER 2: AHMEDABAD (AHMEDABAD: SABARMATI DRIFT) — THE HIGHWAY LEDGER
  // =========================================================================
  {
    id: 'ch2_m1_ecu_intercept',
    chapterNumber: 2,
    cityId: 'ahmedabad',
    numberLabel: 'CH 2 · MISSION 01',
    act: 'chapter2',
    actLabel: 'CH 2 · AHMEDABAD · THE HIGHWAY LEDGER',
    title: 'SG Highway ECU Intercept',
    estMinutes: 14,
    district: 'Manek Chowk → SG Highway → Sabarmati Riverfront',
    summary:
      'Aarav Patel & SG Night Crew box in J.K. Modi’s freight convoy, neutralize his highway escorts, and recover the altered cargo ECU along Sabarmati Riverfront.',
    rewardCash: 16000,
    rewardCoins: 45,
    lighting: 'dusk',
    startPos: { x: -94, z: 38, yaw: Math.PI * 0.5 },
    startVehicle: 'suv',
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'ch2_m1_intro',
      cityId: 'ahmedabad',
      cityLabel: 'Ahmedabad',
      slateTitle: 'CHAPTER 2 · SABARMATI DRIFT',
      locationLabel: 'Teen Darwaza Old City Meet',
      lighting: 'dusk',
      anchor: { x: -40, z: 38, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Kavya Shah',
          role: 'Investigative Press Ring (Ahmedabad)',
          characterId: 'kavya',
          line: 'Meera’s Mumbai port keys just pinged our server. Jayesh "J.K." Modi is routing altered cargo trucks down SG Highway with wiped weighbridge logs.',
          cameraOffset: [2.4, 1.7, 3.1],
          lookOffset: [0, 1.3, 0],
        },
        {
          speaker: 'Aarav Patel',
          role: 'SG Night Crew Driver',
          characterId: 'aarav',
          line: 'Let’s hit his freight convoy before it clears Sabarmati. If we grab that prototype ECU, we have Modi’s entire highway ledger.',
          cameraOffset: [-2.4, 1.65, 3.0],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch2_m1_outro',
      cityId: 'ahmedabad',
      cityLabel: 'Ahmedabad',
      slateTitle: 'PROTOTYPE ECU CAPTURED',
      locationLabel: 'Sabarmati Riverfront Promenade',
      lighting: 'night',
      anchor: { x: 40, z: 92, yaw: 0 },
      frames: [
        {
          speaker: 'Kavya Shah',
          role: 'Investigative Press Ring (Ahmedabad)',
          characterId: 'kavya',
          line: 'This ECU spoofs every toll gate from Ahmedabad to Delhi! One more push—Modi’s toll relays are still broadcasting.',
          cameraOffset: [2.2, 1.6, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'ch2_m2_highway_ledger',
    chapterNumber: 2,
    cityId: 'ahmedabad',
    numberLabel: 'CH 2 · FINALE',
    act: 'chapter2',
    actLabel: 'CH 2 · AHMEDABAD · THE HIGHWAY LEDGER',
    title: 'Sabarmati Freight & Toll Raid',
    estMinutes: 18,
    district: 'SG Highway Circuit → Riverfront Command',
    summary:
      'Race the SG Night Crew midnight circuit, smash 3 Aegis toll-bypass relays, and defeat J.K. Modi’s armored escort to trace transfers south to Kochi.',
    rewardCash: 28000,
    rewardCoins: 70,
    lighting: 'night',
    startPos: { x: -40, z: -90, yaw: 0 },
    startVehicle: 'bullet',
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'ch2_m2_intro',
      cityId: 'ahmedabad',
      cityLabel: 'Ahmedabad',
      slateTitle: 'SABARMATI FREIGHT & TOLL RAID',
      locationLabel: 'SG Highway Industrial Belt',
      lighting: 'night',
      anchor: { x: -40, z: -90, yaw: 0 },
      frames: [
        {
          speaker: 'Jayesh "J.K." Modi',
          role: 'Aegis Horizon Regional Boss (Ahmedabad)',
          characterId: 'jk_modi',
          line: 'Those SG Night Crew racers think they can touch my corridor? Arm the toll checkpoints and run them off the riverfront!',
          cameraOffset: [2.7, 1.8, 3.4],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Aarav Patel',
          role: 'SG Night Crew Driver',
          characterId: 'aarav',
          line: 'Run the checkpoints flat-out, shatter his three toll relays, and finish Modi’s highway ring for good.',
          cameraOffset: [-2.3, 1.65, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch2_m2_outro',
      cityId: 'ahmedabad',
      cityLabel: 'Ahmedabad',
      slateTitle: 'HANDOFF TO KOCHI & TRIVANDRUM',
      locationLabel: 'Sabarmati East Riverfront',
      lighting: 'noon',
      anchor: { x: 40, z: 92, yaw: Math.PI },
      frames: [
        {
          speaker: 'Kavya Shah',
          role: 'Investigative Press Ring (Ahmedabad)',
          characterId: 'kavya',
          line: 'Modi’s fleet is grounded and his transfer manifest is decoded—it points straight south to Kochi’s backwater smuggling lanes and Thiruvananthapuram’s data links!',
          cameraOffset: [2.4, 1.65, 3.1],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Aarav Patel',
          role: 'SG Night Crew Driver',
          characterId: 'aarav',
          line: 'Sending the decrypted transfer codes to Ananya Nair and Nikhil Menon in Kochi. Your turn on the water, Canal Runners!',
          cameraOffset: [-2.2, 1.6, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },

  // =========================================================================
  // CHAPTER 3: KOCHI (KOCHI: BACKWATER OUTLAWS) — THE BACKWATER RELAY
  // =========================================================================
  {
    id: 'ch3_m1_backwater_swap',
    chapterNumber: 3,
    cityId: 'kochi',
    numberLabel: 'CH 3 · MISSION 01',
    act: 'chapter3',
    actLabel: 'CH 3 · KOCHI · THE BACKWATER RELAY',
    title: 'Backwater Container Swap',
    estMinutes: 15,
    district: 'Fort Kochi Pier → Kochi Backwaters',
    summary:
      'Infiltrate Cochin’s harbor pier, destroy 3 flagged contraband depots before Matt Thomas swaps offshore containers, and intercept the getaway boat across the backwaters.',
    rewardCash: 18000,
    rewardCoins: 50,
    lighting: 'dusk',
    startPos: { x: -55, z: 88, yaw: 0 },
    recommendedWeapon: 'rpg',
    introCutscene: {
      id: 'ch3_m1_intro',
      cityId: 'kochi',
      cityLabel: 'Kochi',
      slateTitle: 'CHAPTER 3 · BACKWATER OUTLAWS',
      locationLabel: 'Fort Kochi Chinese Nets & Pier',
      lighting: 'dusk',
      anchor: { x: -55, z: 88, yaw: 0 },
      frames: [
        {
          speaker: 'Ananya Nair',
          role: 'Investigative Press Ring (Kochi)',
          characterId: 'ananya',
          line: 'Kavya’s Gujarat manifest just verified our hunch: Matt Thomas swaps flagged containers onto local backwater barges before ships even enter Cochin Port.',
          cameraOffset: [2.4, 1.65, 3.0],
          lookOffset: [0, 1.3, 0],
        },
        {
          speaker: 'Nikhil Menon',
          role: 'Canal Runners Pilot',
          characterId: 'nikhil',
          line: 'No offshore swaps tonight. I’ll blow their pier depots and cut off their canal barge in the backwaters.',
          cameraOffset: [-2.3, 1.6, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch3_m1_outro',
      cityId: 'kochi',
      cityLabel: 'Kochi',
      slateTitle: 'BACKWATER BARGE INTERCEPTED',
      locationLabel: 'Vypeen & Fort Kochi Channel',
      lighting: 'night',
      anchor: { x: 55, z: 128, yaw: 0 },
      frames: [
        {
          speaker: 'Nikhil Menon',
          role: 'Canal Runners Pilot',
          characterId: 'nikhil',
          line: 'Manifest numbers match the Mumbai Port Key down to the digit! Now let’s lock down Matt Thomas’s tariff server in Fort Kochi.',
          cameraOffset: [-2.2, 1.65, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'ch3_m2_tariff_ledger',
    chapterNumber: 3,
    cityId: 'kochi',
    numberLabel: 'CH 3 · FINALE',
    act: 'chapter3',
    actLabel: 'CH 3 · KOCHI · THE BACKWATER RELAY',
    title: 'Cochin Harbour Ledger Takedown',
    estMinutes: 18,
    district: 'MG Road Harbour → Fort Kochi Plaza',
    summary:
      'Clear Matt Thomas’s dockside strike force and defend Ananya Nair’s port-tariff archive upload to 100% to uncover coastal routes to Thiruvananthapuram and Chennai.',
    rewardCash: 30000,
    rewardCoins: 75,
    lighting: 'night',
    startPos: { x: 26, z: 28, yaw: Math.PI },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'ch3_m2_intro',
      cityId: 'kochi',
      cityLabel: 'Kochi',
      slateTitle: 'HARBOUR LEDGER TAKEDOWN',
      locationLabel: 'MG Road Waterfront Hub',
      lighting: 'night',
      weatherRain: true,
      anchor: { x: 26, z: 28, yaw: Math.PI },
      frames: [
        {
          speaker: 'Mathew "Matt" Thomas',
          role: 'Aegis Horizon Regional Boss (Kochi)',
          characterId: 'matt_thomas',
          line: 'Sink those Canal Runners and burn the tariff office before that journalist syncs our southern manifests!',
          cameraOffset: [2.7, 1.8, 3.4],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Ananya Nair',
          role: 'Investigative Press Ring (Kochi)',
          characterId: 'ananya',
          line: 'Nikhil, hold off Thomas’s squad around Fort Kochi while I pull the Vizhinjam and Chennai port tariff tables!',
          cameraOffset: [-2.2, 1.65, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch3_m2_outro',
      cityId: 'kochi',
      cityLabel: 'Kochi',
      slateTitle: 'HANDOFF TO THIRUVANANTHAPURAM',
      locationLabel: 'Fort Kochi Basilica Terrace',
      lighting: 'noon',
      anchor: { x: 26, z: 28, yaw: 0 },
      frames: [
        {
          speaker: 'Ananya Nair',
          role: 'Investigative Press Ring (Kochi)',
          characterId: 'ananya',
          line: 'Got it! Kochi’s backwater swaps feed directly into Thiruvananthapuram’s coastal data vault and Chennai’s port tariff network.',
          cameraOffset: [2.3, 1.65, 3.0],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Nikhil Menon',
          role: 'Canal Runners Pilot',
          characterId: 'nikhil',
          line: 'Routing our shipping logs down the coast to Arjun Varma and Meenu Menon. Crack that data vault wide open!',
          cameraOffset: [-2.2, 1.6, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },

  // =========================================================================
  // CHAPTER 4: THIRUVANANTHAPURAM (COASTAL CIPHER) — THE DATA VAULT
  // =========================================================================
  {
    id: 'ch4_m1_coastal_cipher',
    chapterNumber: 4,
    cityId: 'thiruvananthapuram',
    numberLabel: 'CH 4 · MISSION 01',
    act: 'chapter4',
    actLabel: 'CH 4 · THIRUVANANTHAPURAM · THE DATA VAULT',
    title: 'Vizhinjam Coastal Cipher Run',
    estMinutes: 14,
    district: 'Kovalam Coast → MG Road → Vizhinjam Relays',
    summary:
      'Ride a Royal Bullet 350 with the Coastline Riders across 5 coastal checkpoints and destroy 3 Aegis Horizon encryption relays guarding P.K. Nair’s network.',
    rewardCash: 20000,
    rewardCoins: 55,
    lighting: 'dusk',
    startPos: { x: -90, z: 90, yaw: Math.PI * 0.5 },
    startVehicle: 'bullet',
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'ch4_m1_intro',
      cityId: 'thiruvananthapuram',
      cityLabel: 'Thiruvananthapuram',
      slateTitle: 'CHAPTER 4 · COASTAL CIPHER',
      locationLabel: 'Kovalam Lighthouse Overlook',
      lighting: 'dusk',
      anchor: { x: -34, z: 90, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Meenakshi "Meenu" Menon',
          role: 'Investigative Press Ring (Trivandrum)',
          characterId: 'meenu',
          line: 'Arjun, Ananya’s Kochi tariff data unlocked the outer layer—but P.K. Nair locked Aegis Horizon’s land-grab and surveillance keys behind three coastal relay towers.',
          cameraOffset: [2.4, 1.7, 3.0],
          lookOffset: [0, 1.3, 0],
        },
        {
          speaker: 'Arjun Varma',
          role: 'Coastline Riders Lead',
          characterId: 'arjun',
          line: 'Coastline Riders know every bend between Kovalam and MG Road. I’ll burn through the checkpoints and knock all three cipher relays offline.',
          cameraOffset: [-2.3, 1.65, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch4_m1_outro',
      cityId: 'thiruvananthapuram',
      cityLabel: 'Thiruvananthapuram',
      slateTitle: 'CIPHER RELAYS SHATTERED',
      locationLabel: 'Vizhinjam Ridge',
      lighting: 'night',
      anchor: { x: 24, z: -34, yaw: 0 },
      frames: [
        {
          speaker: 'Meenakshi "Meenu" Menon',
          role: 'Investigative Press Ring (Trivandrum)',
          characterId: 'meenu',
          line: 'Their coastal jammer just collapsed! P.K. Nair’s main Data Vault in Kowdiar is exposed—let’s extract the master cipher keys.',
          cameraOffset: [2.2, 1.6, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'ch4_m2_data_vault',
    chapterNumber: 4,
    cityId: 'thiruvananthapuram',
    numberLabel: 'CH 4 · FINALE',
    act: 'chapter4',
    actLabel: 'CH 4 · THIRUVANANTHAPURAM · THE DATA VAULT',
    title: 'Kowdiar Data Vault Extraction',
    estMinutes: 18,
    district: 'Kowdiar Square → Padmatheertham District',
    summary:
      'Storm P.K. Nair’s server vault, eliminate his tactical squad, and guard Meenu Menon’s decryption link to recover Aegis Horizon’s national encryption keys.',
    rewardCash: 32000,
    rewardCoins: 80,
    lighting: 'night',
    startPos: { x: -34, z: -34, yaw: 0 },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'ch4_m2_intro',
      cityId: 'thiruvananthapuram',
      cityLabel: 'Thiruvananthapuram',
      slateTitle: 'THE DATA VAULT EXTRACTION',
      locationLabel: 'Kowdiar Data Vault Gate',
      lighting: 'night',
      anchor: { x: -34, z: -34, yaw: 0 },
      frames: [
        {
          speaker: 'Pradeep "P.K." Nair',
          role: 'Aegis Horizon Regional Boss (Trivandrum)',
          characterId: 'pk_nair',
          line: 'Protect the server core at all costs! If those surveillance and land-deed keys leak east to Chennai, Bansal will lock down the whole peninsula!',
          cameraOffset: [2.8, 1.85, 3.5],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Arjun Varma',
          role: 'Coastline Riders Lead',
          characterId: 'arjun',
          line: 'Start the decryption, Meenu. I’ll clear Nair’s squad and keep the vault perimeter clean.',
          cameraOffset: [-2.2, 1.65, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch4_m2_outro',
      cityId: 'thiruvananthapuram',
      cityLabel: 'Thiruvananthapuram',
      slateTitle: 'HANDOFF TO CHENNAI & NEW DELHI',
      locationLabel: 'Padmanabhaswamy Heritage Plaza',
      lighting: 'noon',
      anchor: { x: 24, z: 28, yaw: Math.PI },
      frames: [
        {
          speaker: 'Meenakshi "Meenu" Menon',
          role: 'Investigative Press Ring (Trivandrum)',
          characterId: 'meenu',
          line: 'Master cipher keys secured! I’m routing the decrypted land and tariff files straight up the east coast to Divya Natarajan in Chennai and north to New Delhi.',
          cameraOffset: [2.4, 1.65, 3.1],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Arjun Varma',
          role: 'Coastline Riders Lead',
          characterId: 'arjun',
          line: 'Tell Karthik and the Marina Drift Crew to hit Suri Reddy’s port terminal hard—the clock’s ticking on Aegis Horizon.',
          cameraOffset: [-2.2, 1.6, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },

  // =========================================================================
  // CHAPTER 5: CHENNAI (CHENNAI: MADRAS TURBO) — THE SHIPPING CHOKEPOINT
  // =========================================================================
  {
    id: 'ch5_m1_madras_turbo',
    chapterNumber: 5,
    cityId: 'chennai',
    numberLabel: 'CH 5 · MISSION 01',
    act: 'chapter5',
    actLabel: 'CH 5 · CHENNAI · THE SHIPPING CHOKEPOINT',
    title: 'Madras Port Terminal Raid',
    estMinutes: 15,
    district: 'Marina Beach → Anna Salai → Chennai Port Dock',
    summary:
      'Tear through Marina Beach’s high-speed checkpoints with the Marina Drift Crew, then blow 3 east-coast tariff pipeline depots at the harbor.',
    rewardCash: 22000,
    rewardCoins: 60,
    lighting: 'dusk',
    startPos: { x: -92, z: 92, yaw: Math.PI * 0.5 },
    startVehicle: 'suv',
    recommendedWeapon: 'rpg',
    introCutscene: {
      id: 'ch5_m1_intro',
      cityId: 'chennai',
      cityLabel: 'Chennai',
      slateTitle: 'CHAPTER 5 · MADRAS TURBO',
      locationLabel: 'Marina Beach Promenade',
      lighting: 'dusk',
      anchor: { x: -26, z: 92, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Divya Natarajan',
          role: 'Investigative Press Ring (Chennai)',
          characterId: 'divya',
          line: 'Karthik, Meenu’s Kerala decryption just lit up our monitors. Suri Reddy is choking east-coast freight right through Chennai’s port terminal.',
          cameraOffset: [2.4, 1.7, 3.0],
          lookOffset: [0, 1.3, 0],
        },
        {
          speaker: 'Karthik Sundaram',
          role: 'Marina Drift Crew',
          characterId: 'karthik',
          line: 'Marina Drift Crew owns Anna Salai after sundown. We blast through the beach circuit and wreck Reddy’s three dock depots tonight.',
          cameraOffset: [-2.4, 1.65, 3.0],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch5_m1_outro',
      cityId: 'chennai',
      cityLabel: 'Chennai',
      slateTitle: 'EAST-COAST PIPELINE CRIPPLED',
      locationLabel: 'Chennai Harbor Pier',
      lighting: 'night',
      anchor: { x: 55, z: 105, yaw: 0 },
      frames: [
        {
          speaker: 'Karthik Sundaram',
          role: 'Marina Drift Crew',
          characterId: 'karthik',
          line: 'Terminal depots are ash—now Suri Reddy is moving his rigged transport contract convoy down Anna Salai!',
          cameraOffset: [-2.2, 1.65, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'ch5_m2_shipping_chokepoint',
    chapterNumber: 5,
    cityId: 'chennai',
    numberLabel: 'CH 5 · FINALE',
    act: 'chapter5',
    actLabel: 'CH 5 · CHENNAI · THE SHIPPING CHOKEPOINT',
    title: 'Anna Salai Tender Convoy',
    estMinutes: 18,
    district: 'Anna Salai Corridor → Lighthouse Cove',
    summary:
      'Intercept Suri Reddy’s armored east-coast convoy, neutralize his mercenaries, and deliver the rigged tender dossier to Divya Natarajan for Rhea Kapoor in New Delhi.',
    rewardCash: 36000,
    rewardCoins: 85,
    lighting: 'night',
    startPos: { x: 92, z: -28, yaw: Math.PI },
    startVehicle: 'suv',
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'ch5_m2_intro',
      cityId: 'chennai',
      cityLabel: 'Chennai',
      slateTitle: 'THE SHIPPING CHOKEPOINT',
      locationLabel: 'T. Nagar Overpass',
      lighting: 'night',
      anchor: { x: 36, z: -28, yaw: Math.PI },
      frames: [
        {
          speaker: 'Sundaramurthy "Suri" Reddy',
          role: 'Aegis Horizon Regional Boss (Chennai)',
          characterId: 'suri_reddy',
          line: 'Keep that tender convoy moving to the airport apron! Nobody in Chennai touches Aegis Horizon contracts!',
          cameraOffset: [2.8, 1.85, 3.5],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Karthik Sundaram',
          role: 'Marina Drift Crew',
          characterId: 'karthik',
          line: 'Box in Reddy’s armored SUV, clear his guard detail, and deliver those rigged tender files straight to Divya at Marina.',
          cameraOffset: [-2.3, 1.65, 3.0],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch5_m2_outro',
      cityId: 'chennai',
      cityLabel: 'Chennai',
      slateTitle: 'HANDOFF TO NEW DELHI COMMAND',
      locationLabel: 'Marina Lighthouse Promenade',
      lighting: 'noon',
      anchor: { x: 36, z: 92, yaw: Math.PI },
      frames: [
        {
          speaker: 'Divya Natarajan',
          role: 'Investigative Press Ring (Chennai)',
          characterId: 'divya',
          line: 'Both east-and-west logistics trails are complete! I’m transmitting everything to Rhea Kapoor in New Delhi—pinpointing D.K. Bansal’s central command hub.',
          cameraOffset: [2.4, 1.65, 3.1],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Karthik Sundaram',
          role: 'Marina Drift Crew',
          characterId: 'karthik',
          line: 'Five cities down, one head left to cut off. Kabir Verma and the Ring Road Syndicate—take Aegis Horizon down in the capital!',
          cameraOffset: [-2.2, 1.6, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },

  // =========================================================================
  // CHAPTER 6: NEW DELHI (NEW DELHI: CAPITAL HEAT) — THE COMMAND HUB
  // =========================================================================
  {
    id: 'ch6_m1_ring_road_convoy',
    chapterNumber: 6,
    cityId: 'delhi',
    numberLabel: 'CH 6 · MISSION 01',
    act: 'chapter6',
    actLabel: 'CH 6 · NEW DELHI · THE COMMAND HUB',
    title: 'Ring Road Decoy Convoy',
    estMinutes: 16,
    district: 'Connaught Place → Ring Road Syndicate Hub',
    summary:
      'Team up with the Ring Road Syndicate to knock out 3 Aegis Horizon encrypted command relays, box in D.K. Bansal’s courier SUV, and shake off a 3-star capital pursuit.',
    rewardCash: 28000,
    rewardCoins: 75,
    lighting: 'dusk',
    startPos: { x: -92, z: -38, yaw: Math.PI * 0.5 },
    startVehicle: 'suv',
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'ch6_m1_intro',
      cityId: 'delhi',
      cityLabel: 'New Delhi',
      slateTitle: 'CHAPTER 6 · CAPITAL HEAT',
      locationLabel: 'Connaught Place Outer Ring',
      lighting: 'dusk',
      anchor: { x: -38, z: -38, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Rhea Kapoor',
          role: 'Investigative Press Ring (New Delhi)',
          characterId: 'rhea',
          line: 'Kabir, every file from Meera, Kavya, Ananya, Meenu, and Divya just synced. Devendra "D.K." Bansal signed every rigged tender right here from New Delhi.',
          cameraOffset: [2.5, 1.7, 3.1],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Kabir Verma',
          role: 'Ring Road Syndicate',
          characterId: 'kabir_verma',
          line: 'Bansal’s wiping his servers via three Ring Road relays before sunrise. We crush those relays and hijack his courier SUV before he vanishes.',
          cameraOffset: [-2.4, 1.65, 3.0],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch6_m1_outro',
      cityId: 'delhi',
      cityLabel: 'New Delhi',
      slateTitle: 'COMMAND SERVERS PINPOINTED',
      locationLabel: 'Yamuna Ghat Safehouse',
      lighting: 'night',
      anchor: { x: 92, z: 38, yaw: 0 },
      frames: [
        {
          speaker: 'Rhea Kapoor',
          role: 'Investigative Press Ring (New Delhi)',
          characterId: 'rhea',
          line: 'The courier drive gave us the master access token! One final assault on Kartavya Path will broadcast all six cities’ evidence nationwide.',
          cameraOffset: [2.3, 1.65, 2.9],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
  },
  {
    id: 'ch6_m2_command_hub_finale',
    chapterNumber: 6,
    cityId: 'delhi',
    numberLabel: 'CH 6 · GRAND FINALE',
    act: 'chapter6',
    actLabel: 'CH 6 · GRAND FINALE · CAPITAL HEAT',
    title: 'Kartavya Path Command Finale',
    estMinutes: 25,
    district: 'Kartavya Path → India Gate → Ring Road Blockade',
    summary:
      'Grand six-city finale: clear D.K. Bansal’s Kartavya Path tactical guard, defend Rhea Kapoor’s national six-city expose broadcast to 100%, and stop Bansal’s armored escape SUV.',
    rewardCash: 50000,
    rewardCoins: 200,
    lighting: 'night',
    startPos: { x: 38, z: 38, yaw: -Math.PI * 0.75 },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'ch6_m2_intro',
      cityId: 'delhi',
      cityLabel: 'New Delhi',
      slateTitle: 'GRAND FINALE · THE COMMAND HUB',
      locationLabel: 'Kartavya Path Command Plaza',
      lighting: 'night',
      anchor: { x: 38, z: 38, yaw: -Math.PI * 0.75 },
      frames: [
        {
          speaker: 'Devendra "D.K." Bansal',
          role: 'Aegis Horizon National Chief (New Delhi)',
          characterId: 'dk_bansal',
          line: 'Five regional bosses failed, yet you think a street crew from the Ring Road can bring down Aegis Horizon? Fire at will!',
          cameraOffset: [2.8, 1.9, 3.6],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Rhea Kapoor',
          role: 'Investigative Press Ring (New Delhi)',
          characterId: 'rhea',
          line: 'Kabir, clear Bansal’s command guard, hold the broadcast tower until all six city dossiers finish uploading, then trap his escape SUV!',
          cameraOffset: [-2.4, 1.7, 3.1],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'ch6_m2_outro',
      cityId: 'delhi',
      cityLabel: 'New Delhi',
      slateTitle: 'AEGIS HORIZON COLLAPSES · 6 CITIES UNITED',
      locationLabel: 'India Gate Dawn Memorial',
      lighting: 'noon',
      anchor: { x: 0, z: 38, yaw: Math.PI },
      frames: [
        {
          speaker: 'Rhea Kapoor',
          role: 'Investigative Press Ring (New Delhi)',
          characterId: 'rhea',
          line: 'The six-city expose just aired everywhere—from Worli Koliwada and SG Highway to Fort Kochi, Kovalam, Marina, and Parliament Street!',
          cameraOffset: [2.6, 1.7, 3.2],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'Warrants just hit every Aegis Horizon boardroom nationwide. Rony, Aarav, Nikhil, Arjun, Karthik, Kabir—every single crew delivered.',
          cameraOffset: [-2.4, 1.65, 3.0],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Kabir Verma',
          role: 'Ring Road Syndicate',
          characterId: 'kabir_verma',
          line: 'Aegis Horizon is history. The highways, ports, and skylines across all six cities are ours—let the cross-city contracts roll!',
          cameraOffset: [0.6, 1.75, 3.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },

  // =========================================================================
  // EPILOGUE · POST-GAME & CROSS-CITY CONTRACTS (ALL 6 CITIES CONNECTED)
  // =========================================================================
  {
    id: 'post_sealink_trial',
    chapterNumber: 7,
    cityId: 'mumbai',
    numberLabel: 'CONTRACT 01',
    act: 'epilogue',
    actLabel: 'EPILOGUE · CROSS-CITY CONTRACTS',
    title: 'Sea Link Time Trials (Mumbai)',
    estMinutes: 5,
    isPostGame: true,
    district: 'Waterfront Sea Link Express',
    summary:
      'Clock a blistering midnight sprint across Mumbai’s waterfront promenade and coastal flyovers with the Sea Link Outlaws.',
    rewardCash: 8000,
    rewardCoins: 25,
    lighting: 'night',
    startPos: { x: -90, z: 108, yaw: Math.PI * 0.5 },
    startVehicle: 'suv',
    introCutscene: {
      id: 'post1_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'SEA LINK TIME TRIALS',
      locationLabel: 'Worli Coastal Start Gate',
      lighting: 'night',
      anchor: { x: -90, z: 108, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'Midnight tarmac is clear. Hit every coastal checkpoint before the clock runs dry for an Outlaws payout.',
          cameraOffset: [2.5, 1.7, 3.4],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'post1_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'TRACK RECORD SET',
      locationLabel: 'Colaba Finish Gate',
      lighting: 'night',
      anchor: { x: 90, z: 108, yaw: -Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'New Mumbai street record! Purse wired straight to your pocket.',
          cameraOffset: [2.3, 1.6, 3.0],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
  },
  {
    id: 'post_turf_defense',
    chapterNumber: 7,
    cityId: 'mumbai',
    numberLabel: 'CONTRACT 02',
    act: 'epilogue',
    actLabel: 'EPILOGUE · CROSS-CITY CONTRACTS',
    title: 'Mumbai Turf Defense',
    estMinutes: 6,
    isPostGame: true,
    district: 'Worli · Dharavi · Bazaar Chowk',
    summary:
      'Eliminate Aegis Horizon syndicate remnants trying to muscle back into Worli and Bazaar Chowk.',
    rewardCash: 10000,
    rewardCoins: 30,
    lighting: 'dusk',
    startPos: { x: -12, z: 16, yaw: Math.PI },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'post2_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'MUMBAI TURF DEFENSE',
      locationLabel: 'Bazaar Chowk Hub',
      lighting: 'dusk',
      anchor: { x: -12, z: 16, yaw: Math.PI },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Fixer',
          characterId: 'rony',
          line: 'Aegis stragglers are shaking down shopkeepers around Bazaar Chowk. Clear them out before they dig in.',
          cameraOffset: [-2.2, 1.6, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'post2_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'TURF SECURED',
      locationLabel: 'Bazaar Chowk',
      lighting: 'dusk',
      anchor: { x: 0, z: 0, yaw: 0 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Fixer',
          characterId: 'rony',
          line: 'Streets are safe and business is booming again.',
          cameraOffset: [2.0, 1.6, 2.7],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'post_courier_contract',
    chapterNumber: 7,
    cityId: 'mumbai',
    numberLabel: 'CONTRACT 03',
    act: 'epilogue',
    actLabel: 'EPILOGUE · CROSS-CITY CONTRACTS',
    title: 'Kaali-Peeli & Courier Run (Mumbai)',
    estMinutes: 5,
    isPostGame: true,
    district: 'CSMT → Marine Drive → CSMIA Airport',
    summary:
      'Pick up an express inter-city press drive in a Kaali-Peeli taxi and deliver it cleanly to CSMIA Terminal.',
    rewardCash: 6500,
    rewardCoins: 20,
    lighting: 'noon',
    startPos: { x: 30, z: 30, yaw: Math.PI * 0.5 },
    startVehicle: 'taxi',
    introCutscene: {
      id: 'post3_intro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'EXPRESS COURIER CONTRACT',
      locationLabel: 'CSMT Taxi Stand',
      lighting: 'noon',
      anchor: { x: 30, z: 30, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Press Ring (Mumbai)',
          characterId: 'meera',
          line: 'High-priority press drive needs to hit CSMIA Cargo Gate for the Ahmedabad & Delhi wire. Keep the cab intact!',
          cameraOffset: [2.4, 1.7, 3.0],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'post3_outro',
      cityId: 'mumbai',
      cityLabel: 'Mumbai',
      slateTitle: 'CONTRACT DELIVERED',
      locationLabel: 'CSMIA Cargo Apron',
      lighting: 'noon',
      anchor: { x: 146, z: 0, yaw: -Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Fixer',
          characterId: 'rony',
          line: 'Parcel delivered ahead of schedule. Keep the cross-city contracts rolling.',
          cameraOffset: [-2.2, 1.6, 2.9],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
  },
  {
    id: 'post_sg_drift',
    chapterNumber: 7,
    cityId: 'ahmedabad',
    numberLabel: 'CONTRACT 04',
    act: 'epilogue',
    actLabel: 'EPILOGUE · CROSS-CITY CONTRACTS',
    title: 'SG Highway Midnight Sprint (Ahmedabad)',
    estMinutes: 5,
    isPostGame: true,
    district: 'SG Highway → Sabarmati Riverfront',
    summary:
      'Race Aarav’s tuned SG Night Crew circuit through 5 checkpoints across Ahmedabad for a high-payout relay bonus.',
    rewardCash: 12000,
    rewardCoins: 35,
    lighting: 'night',
    startPos: { x: -40, z: 92, yaw: Math.PI * 0.5 },
    startVehicle: 'suv',
    introCutscene: {
      id: 'post_sg_intro',
      cityId: 'ahmedabad',
      cityLabel: 'Ahmedabad',
      slateTitle: 'SG HIGHWAY MIDNIGHT SPRINT',
      locationLabel: 'Sabarmati North Gate',
      lighting: 'night',
      anchor: { x: -40, z: 92, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Aarav Patel',
          role: 'SG Night Crew Driver',
          characterId: 'aarav',
          line: 'Highway’s wide open since J.K. Modi went down. Beat the SG Night Crew clock across five gates for a clean cash purse!',
          cameraOffset: [2.4, 1.7, 3.2],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'post_sg_outro',
      cityId: 'ahmedabad',
      cityLabel: 'Ahmedabad',
      slateTitle: 'SG SPRINT CLEARED',
      locationLabel: 'Sabarmati Riverfront',
      lighting: 'night',
      anchor: { x: 40, z: 92, yaw: -Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Aarav Patel',
          role: 'SG Night Crew Driver',
          characterId: 'aarav',
          line: 'Blistering pace! Purse deposited into your pocket.',
          cameraOffset: [2.2, 1.6, 2.9],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
  },
  {
    id: 'post_backwater_haul',
    chapterNumber: 7,
    cityId: 'kochi',
    numberLabel: 'CONTRACT 05',
    act: 'epilogue',
    actLabel: 'EPILOGUE · CROSS-CITY CONTRACTS',
    title: 'Canal Runners Harbor Sweep (Kochi)',
    estMinutes: 6,
    isPostGame: true,
    district: 'Fort Kochi → MG Road Pier',
    summary:
      'Clear Aegis Maritime holdouts along Fort Kochi Pier and run a harbor courier delivery for the Canal Runners.',
    rewardCash: 14000,
    rewardCoins: 40,
    lighting: 'dusk',
    startPos: { x: -22, z: 28, yaw: 0 },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'post_kochi_intro',
      cityId: 'kochi',
      cityLabel: 'Kochi',
      slateTitle: 'CANAL RUNNERS HARBOR SWEEP',
      locationLabel: 'Fort Kochi Quay',
      lighting: 'dusk',
      anchor: { x: -22, z: 28, yaw: 0 },
      frames: [
        {
          speaker: 'Nikhil Menon',
          role: 'Canal Runners Pilot',
          characterId: 'nikhil',
          line: 'Stray Aegis smugglers are trying to reclaim the backwater docks. Sweep the quay and keep the Kochi–Chennai shipping corridor clean.',
          cameraOffset: [-2.3, 1.65, 2.9],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'post_kochi_outro',
      cityId: 'kochi',
      cityLabel: 'Kochi',
      slateTitle: 'COCHIN QUAY CLEAR',
      locationLabel: 'Fort Kochi Pier',
      lighting: 'dusk',
      anchor: { x: 26, z: 28, yaw: 0 },
      frames: [
        {
          speaker: 'Ananya Nair',
          role: 'Investigative Press Ring (Kochi)',
          characterId: 'ananya',
          line: 'Backwaters are clear and the Canal Runners transferred your contract payout.',
          cameraOffset: [2.2, 1.6, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'post_capital_convoy',
    chapterNumber: 7,
    cityId: 'delhi',
    numberLabel: 'CONTRACT 06',
    act: 'epilogue',
    actLabel: 'EPILOGUE · CROSS-CITY CONTRACTS',
    title: 'Capital Ring Road Sweep (New Delhi)',
    estMinutes: 7,
    isPostGame: true,
    district: 'Connaught Place → IGI Airport Gate',
    summary:
      'Shut down Aegis Horizon holdout enforcers around Connaught Place and run the secured dossier to IGI Airport Terminal.',
    rewardCash: 18000,
    rewardCoins: 50,
    lighting: 'noon',
    startPos: { x: -38, z: 38, yaw: Math.PI * 0.5 },
    startVehicle: 'suv',
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'post_del_intro',
      cityId: 'delhi',
      cityLabel: 'New Delhi',
      slateTitle: 'CAPITAL RING ROAD SWEEP',
      locationLabel: 'Connaught Circle South',
      lighting: 'noon',
      anchor: { x: -38, z: 38, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Kabir Verma',
          role: 'Ring Road Syndicate',
          characterId: 'kabir_verma',
          line: 'Bansal’s last mercenaries are holding out near Connaught Place. Wipe the squad and deliver our six-city audit packet to IGI Cargo!',
          cameraOffset: [-2.4, 1.65, 3.0],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'post_del_outro',
      cityId: 'delhi',
      cityLabel: 'New Delhi',
      slateTitle: 'CROSS-CITY NETWORK SECURED',
      locationLabel: 'IGI Airport Apron',
      lighting: 'noon',
      anchor: { x: 146, z: 0, yaw: -Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Rhea Kapoor',
          role: 'Investigative Press Ring (New Delhi)',
          characterId: 'rhea',
          line: 'Audit packet airborne across all six bureaus. Top-tier payout cleared!',
          cameraOffset: [2.2, 1.65, 2.9],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
  },
];
