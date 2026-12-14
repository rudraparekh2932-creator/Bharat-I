import { LightingPreset, VehicleKind, WeaponId } from './game';

export type StoryActId = 'prologue' | 'act1' | 'act2' | 'act3' | 'epilogue';

export type StoryCharacterId = 'rony' | 'meera' | 'kabir' | 'rathore' | 'nair';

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
  | 'post_sealink_trial'
  | 'post_turf_defense'
  | 'post_courier_contract';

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
  slateTitle: string;
  locationLabel: string;
  lighting: LightingPreset;
  weatherRain?: boolean;
  anchor: { x: number; z: number; yaw: number };
  frames: CutsceneFrame[];
}

export interface StoryMissionSpec {
  id: StoryMissionId;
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
  campaignCompleted: boolean;
  cutscene: {
    active: boolean;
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
    title: string;
    subtitle: string;
    rewardCash: number;
    rewardCoins: number;
  } | null;
}

export const STORY_MISSIONS: StoryMissionSpec[] = [
  {
    id: 'm1_rain_over_worli',
    numberLabel: 'MISSION 01',
    act: 'prologue',
    actLabel: 'PROLOGUE · MONSOON RUN',
    title: 'Rain Over Worli',
    estMinutes: 15,
    district: 'Worli Koliwada → Bandra–Worli Sea Link → Ballard Estate',
    summary:
      'Drive from Worli onto the Sea Link waterfront, survive Vikram Rathore’s SUV ambush and Kabir’s outriders, and reach Ballard Estate to uncover the encrypted port-clearance drives.',
    rewardCash: 4500,
    rewardCoins: 20,
    lighting: 'dusk',
    startPos: { x: -86, z: 86, yaw: Math.PI * 0.5 },
    startVehicle: 'taxi',
    introCutscene: {
      id: 'm1_intro',
      slateTitle: 'PROLOGUE · RAIN OVER WORLI',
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
          line: 'Don’t get comfortable on the bridge, Sawant. Rathore’s boys paid double to make sure that trunk never opens.',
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
      slateTitle: 'BALLARD ESTATE · ENCRYPTED DRIVES',
      locationLabel: 'Ballard Estate Back Alley',
      lighting: 'night',
      weatherRain: true,
      anchor: { x: 82, z: 30, yaw: -Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Hidden trunk latch popped right open. These aren’t spare parts—they’re encrypted Mumbai Port Trust dockland deeds.',
          cameraOffset: [2.4, 1.7, 3.1],
          lookOffset: [0, 1.2, 0],
        },
        {
          speaker: 'Vikram Rathore',
          role: 'Corporate Syndicate Chief',
          characterId: 'rathore',
          line: '(Intercepted Radio) Lock down Worli. Frame the Sawant kid on every channel before dawn.',
          cameraOffset: [-2.6, 2.1, 3.8],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
  },
  {
    id: 'm2_ghost_in_lanes',
    numberLabel: 'MISSION 02',
    act: 'act1',
    actLabel: 'ACT I · THE UNDERGROUND HUSTLE',
    title: 'Ghost in the Lanes',
    estMinutes: 12,
    district: 'Crawford Market → Dharavi Lanes',
    summary:
      'Framed for a staged heist, slip past Crime Branch patrols through Dharavi’s narrow lanes and reach investigative journalist Meera Deshmukh.',
    rewardCash: 5000,
    rewardCoins: 20,
    lighting: 'night',
    startPos: { x: 30, z: -30, yaw: Math.PI },
    recommendedWeapon: 'lathi',
    introCutscene: {
      id: 'm2_intro',
      slateTitle: 'ACT I · GHOST IN THE LANES',
      locationLabel: 'Crawford Market Overpass',
      lighting: 'night',
      weatherRain: true,
      anchor: { x: 30, z: -30, yaw: Math.PI },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'Rony, Rathore’s PR spin already put your face on breaking news. Stay off the main roads—Crime Branch SUVs can’t fit inside Dharavi’s inner lanes.',
          cameraOffset: [2.3, 1.65, 2.8],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'On my way to your print shop. Keep the scanner quiet until I slip past the patrol cordon.',
          cameraOffset: [-2.1, 1.55, 2.6],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm2_outro',
      slateTitle: 'DHARAVI PRINT SHOP',
      locationLabel: 'Meera’s Underground Press',
      lighting: 'night',
      anchor: { x: -82, z: -72, yaw: 0 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'Those encrypted drives show shell companies buying up Worli Koliwada. To publish, I need the zoning official’s phone logs.',
          cameraOffset: [2.1, 1.6, 2.5],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm3_kaali_peeli',
    numberLabel: 'MISSION 03',
    act: 'act1',
    actLabel: 'ACT I · THE UNDERGROUND HUSTLE',
    title: 'Kaali-Peeli Undercover',
    estMinutes: 15,
    district: 'CSMT Station → Bazaar Chowk',
    summary:
      'Drive a classic Kaali-Peeli taxi at a calm, unsuspicious pace while Meera clones a corrupt zoning official’s phone—then shake off two tailing sedans.',
    rewardCash: 6000,
    rewardCoins: 25,
    lighting: 'noon',
    startPos: { x: 28, z: 32, yaw: -Math.PI * 0.5 },
    startVehicle: 'taxi',
    introCutscene: {
      id: 'm3_intro',
      slateTitle: 'KAALI-PEELI UNDERCOVER',
      locationLabel: 'Outside CSMT Station',
      lighting: 'noon',
      anchor: { x: 28, z: 32, yaw: -Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'Keep the Kaali-Peeli below 58 km/h while my receiver clones his phone. Drive like a regular Mumbai cabbie until the sync hits 100%.',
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
      slateTitle: 'CLONE COMPLETE',
      locationLabel: 'Fort Side Street',
      lighting: 'dusk',
      anchor: { x: -30, z: 30, yaw: 0 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'Got the zoning ledgers—and two black sedans left eating dust. Next, we need heavy gear and a real safehouse.',
          cameraOffset: [2.2, 1.6, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm4_linking_road',
    numberLabel: 'MISSION 04',
    act: 'act1',
    actLabel: 'ACT I · THE UNDERGROUND HUSTLE',
    title: 'Midnight on Linking Road',
    estMinutes: 13,
    district: 'Bandra Linking Road Circuit',
    summary:
      'Enter Kabir’s midnight pink-slip street race across Bandra avenues and coastal flyovers to win his respect and unlock your custom garage.',
    rewardCash: 8000,
    rewardCoins: 30,
    lighting: 'night',
    startPos: { x: -30, z: -86, yaw: 0 },
    startVehicle: 'suv',
    introCutscene: {
      id: 'm4_intro',
      slateTitle: 'MIDNIGHT ON LINKING ROAD',
      locationLabel: 'Bandra West Start Line',
      lighting: 'night',
      anchor: { x: -30, z: -86, yaw: 0 },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'You survived the Sea Link, Rony. Beat my crew’s time through all six Bandra checkpoints tonight and the Sea Link Outlaws are yours to call.',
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
      slateTitle: 'SEA LINK OUTLAWS ALLIANCE',
      locationLabel: 'Bandra Promenade Finish',
      lighting: 'night',
      anchor: { x: -30, z: 90, yaw: Math.PI },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'Clean run! Rathore stiffed my riders too. Garage bays are open, Rony—from tonight, we roll together.',
          cameraOffset: [2.5, 1.7, 3.1],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm5_dabbawala_drop',
    numberLabel: 'MISSION 05',
    act: 'act2',
    actLabel: 'ACT II · TURF, HEISTS & BETRAYAL',
    title: 'Dabbawala Drop',
    estMinutes: 12,
    district: 'Lower Parel → Dadar → Fort',
    summary:
      'Disguise encrypted hardware inside steel tiffin boxes and ride a Royal Bullet 350 past roadblocks and Rathore’s scouts to Fort.',
    rewardCash: 7500,
    rewardCoins: 25,
    lighting: 'noon',
    startPos: { x: -84, z: -28, yaw: Math.PI * 0.5 },
    startVehicle: 'bullet',
    recommendedWeapon: 'pistol',
    introCutscene: {
      id: 'm5_intro',
      slateTitle: 'ACT II · DABBAWALA DROP',
      locationLabel: 'Dadar Tiffin Sorting Hub',
      lighting: 'noon',
      anchor: { x: -84, z: -28, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'Crime Branch checkpoints sealed every bridge into South Mumbai—except the Dabbawala tiffin network. The hardware is inside that steel dabba.',
          cameraOffset: [2.3, 1.6, 2.9],
          lookOffset: [0, 1.25, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Two wheels, steel tiffins, zero delays. I’ll thread every checkpoint and clear Fort before noon.',
          cameraOffset: [-2.2, 1.6, 2.8],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm5_outro',
      slateTitle: 'FORT ARCHIVE DELIVERED',
      locationLabel: 'Fort Heritage Precinct',
      lighting: 'noon',
      anchor: { x: 82, z: 48, yaw: 0 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'Right on time like clockwork. Watch your back—Rathore just announced demolition crews for Worli Koliwada.',
          cameraOffset: [2.2, 1.6, 2.7],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm6_eastern_freeway',
    numberLabel: 'MISSION 06',
    act: 'act2',
    actLabel: 'ACT II · TURF, HEISTS & BETRAYAL',
    title: 'Eastern Freeway Hijack',
    estMinutes: 18,
    district: 'Eastern Freeway → Sewri Warehouse District',
    summary:
      'Multi-stage convoy heist with Kabir: intercept Rathore’s armored payroll squad, neutralize the escorts, and haul the eviction payout to Sewri.',
    rewardCash: 15000,
    rewardCoins: 40,
    lighting: 'dusk',
    startPos: { x: 90, z: -82, yaw: 0 },
    startVehicle: 'suv',
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'm6_intro',
      slateTitle: 'EASTERN FREEWAY HIJACK',
      locationLabel: 'Eastern Freeway Approach',
      lighting: 'dusk',
      anchor: { x: 90, z: -82, yaw: 0 },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'Rathore’s armored payroll convoy is rolling south with the cash paying his Worli demolition thugs. Box it in, drop the escorts, and grab the vault.',
          cameraOffset: [2.9, 1.85, 3.8],
          lookOffset: [0, 1.25, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Then we cut through police heat straight to the Sewri warehouses. Let’s bankrupt his eviction squad.',
          cameraOffset: [-2.4, 1.7, 3.2],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm6_outro',
      slateTitle: 'SEWRI PAYROLL SECURED',
      locationLabel: 'Sewri Warehouse Yard',
      lighting: 'night',
      anchor: { x: 82, z: -30, yaw: Math.PI },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'Fifteen grand in eviction payroll locked in Sewri—and Worli Koliwada gets to breathe another day!',
          cameraOffset: [2.5, 1.7, 3.2],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm7_signal_lost',
    numberLabel: 'MISSION 07',
    act: 'act2',
    actLabel: 'ACT II · TURF, HEISTS & BETRAYAL',
    title: 'Signal Lost',
    estMinutes: 12,
    district: 'Dockside Diner → Lower Parel Relays',
    summary:
      'Warned by Inspector Devika Nair, race across Lower Parel and destroy three surveillance signal relays before Rathore’s drones triangulate your safehouse.',
    rewardCash: 9000,
    rewardCoins: 30,
    lighting: 'dusk',
    startPos: { x: -30, z: 75, yaw: Math.PI },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'm7_intro',
      slateTitle: 'SIGNAL LOST',
      locationLabel: 'Colaba Dockside Diner',
      lighting: 'dusk',
      anchor: { x: -30, z: 75, yaw: Math.PI },
      frames: [
        {
          speaker: 'Inspector Devika Nair',
          role: 'Mumbai Crime Branch',
          characterId: 'nair',
          line: 'Don’t reach for your sidearm, Sawant. I’m not here to book you. Rathore brought military surveillance relays into Lower Parel.',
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
          line: 'Because my badge serves Mumbai, not Vikram Rathore. Smash those three relays before his drones lock your safehouse.',
          cameraOffset: [2.4, 1.7, 3.0],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm7_outro',
      slateTitle: 'SURVEILLANCE GRID DARK',
      locationLabel: 'Lower Parel Skyline',
      lighting: 'night',
      anchor: { x: -30, z: -30, yaw: 0 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'All three relays down—wait. My burner’s pinging. Someone inside already leaked Shakti Mills!',
          cameraOffset: [-2.2, 1.65, 2.9],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
  },
  {
    id: 'm8_shakti_mills',
    numberLabel: 'MISSION 08',
    act: 'act2',
    actLabel: 'ACT II · TURF, HEISTS & BETRAYAL',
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
      slateTitle: 'SIEGE AT SHAKTI MILLS',
      locationLabel: 'Abandoned Textile Mill, Lower Parel',
      lighting: 'night',
      weatherRain: true,
      anchor: { x: -56, z: -56, yaw: 0 },
      frames: [
        {
          speaker: 'Vikram Rathore',
          role: 'Corporate Syndicate Chief',
          characterId: 'rathore',
          line: 'Surround the mill! No survivors—recover those port drives tonight.',
          cameraOffset: [2.8, 1.9, 3.4],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'They’re pouring through the mill gates. Clear the squad and grab the dirt bike by the alley!',
          cameraOffset: [-2.2, 1.6, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm8_outro',
      slateTitle: 'OUT OF THE TRAP',
      locationLabel: 'Drainage Underpass Exit',
      lighting: 'night',
      anchor: { x: -90, z: 0, yaw: Math.PI },
      frames: [
        {
          speaker: 'Kabir "K9" Khan',
          role: 'Sea Link Outlaws',
          characterId: 'kabir',
          line: 'You made it out alive! Time to hit Rathore where it hurts—Mazgaon Docks.',
          cameraOffset: [2.4, 1.65, 3.0],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm9_port_lockdown',
    numberLabel: 'MISSION 09',
    act: 'act3',
    actLabel: 'ACT III · KING OF THE MAXIMUM CITY',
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
      slateTitle: 'ACT III · PORT LOCKDOWN',
      locationLabel: 'Mazgaon Docks Container Pier',
      lighting: 'dusk',
      weatherRain: true,
      anchor: { x: 55, z: 102, yaw: 0 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Courier',
          characterId: 'rony',
          line: 'Heavy coastal fog on the docks. Blow Rathore’s three fuel depots and peel out on the harbor speedboat before security locks the pier.',
          cameraOffset: [-2.5, 1.75, 3.2],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm9_outro',
      slateTitle: 'HARBOR BREAKOUT',
      locationLabel: 'Mumbai Harbor Waters',
      lighting: 'night',
      anchor: { x: 55, z: 128, yaw: 0 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'Rathore’s shipping fleet is crippled—but a cyclone just knocked out half the city grid. Get to the Worli broadcast relay!',
          cameraOffset: [2.4, 1.7, 3.1],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  {
    id: 'm10_eye_of_storm',
    numberLabel: 'MISSION 10',
    act: 'act3',
    actLabel: 'ACT III · KING OF THE MAXIMUM CITY',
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
      slateTitle: 'EYE OF THE STORM',
      locationLabel: 'Worli Coastal Relay Tower',
      lighting: 'night',
      weatherRain: true,
      anchor: { x: -88, z: 60, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'Grid’s dark across Mumbai, Rony! Keep the Worli generator running and hold off Rathore’s squads while I push his financial crimes live to every screen!',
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
    numberLabel: 'MISSION 11',
    act: 'act3',
    actLabel: 'ACT III · GRAND FINALE',
    title: 'Nariman Point & Yacht Finale',
    estMinutes: 25,
    district: 'Nariman Point → Arabian Sea → Bandra–Worli Sea Link',
    summary:
      'Three-part finale: storm Rathore’s Nariman Point command plaza, pursue his yacht across the Arabian Sea, and box in his armored escape SUV at Dawn on the Sea Link.',
    rewardCash: 35000,
    rewardCoins: 100,
    lighting: 'dusk',
    startPos: { x: 82, z: 82, yaw: -Math.PI * 0.75 },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'm11_intro',
      slateTitle: 'THE NARIMAN POINT & YACHT FINALE',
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
          role: 'Corporate Syndicate Chief',
          characterId: 'rathore',
          line: 'You think you own this city, courier? Prepare the yacht and armor the Sea Link convoy!',
          cameraOffset: [-2.8, 1.9, 3.6],
          lookOffset: [0, 1.35, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'm11_outro',
      slateTitle: 'EPILOGUE · KING OF MAXIMUM CITY',
      locationLabel: 'Worli Koliwada Waterfront Dawn',
      lighting: 'noon',
      anchor: { x: -86, z: 108, yaw: Math.PI },
      frames: [
        {
          speaker: 'Inspector Devika Nair',
          role: 'Mumbai Crime Branch',
          characterId: 'nair',
          line: 'Vikram Rathore is in Crime Branch custody, and the Worli Koliwada demolition orders are permanently canceled.',
          cameraOffset: [2.6, 1.7, 3.2],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'Front-page headline across the country—and your name is cleared across every station in Mumbai.',
          cameraOffset: [-2.4, 1.65, 3.0],
          lookOffset: [0, 1.35, 0],
        },
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Fixer',
          characterId: 'rony',
          line: 'Garage is back open, Sea Link Outlaws have the coast, and Mumbai keeps rolling. Welcome to Maximum City.',
          cameraOffset: [0.6, 1.75, 3.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
  },
  // Unlocked Post-Game Mumbai Contracts
  {
    id: 'post_sealink_trial',
    numberLabel: 'POST-GAME 01',
    act: 'epilogue',
    actLabel: 'EPILOGUE · POST-GAME SANDBOX',
    title: 'Sea Link Time Trials',
    estMinutes: 5,
    isPostGame: true,
    district: 'Waterfront Sea Link Express',
    summary: 'Clock a blistering midnight supercar sprint across Mumbai’s waterfront promenade and flyovers.',
    rewardCash: 8000,
    rewardCoins: 25,
    lighting: 'night',
    startPos: { x: -90, z: 108, yaw: Math.PI * 0.5 },
    startVehicle: 'suv',
    introCutscene: {
      id: 'post1_intro',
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
    numberLabel: 'POST-GAME 02',
    act: 'epilogue',
    actLabel: 'EPILOGUE · POST-GAME SANDBOX',
    title: 'Mumbai Turf Defense',
    estMinutes: 6,
    isPostGame: true,
    district: 'Worli · Dharavi · Bandra Routes',
    summary: 'Eliminate Rathore syndicate remnants trying to muscle back into Worli and Bazaar Chowk.',
    rewardCash: 10000,
    rewardCoins: 30,
    lighting: 'dusk',
    startPos: { x: -12, z: 16, yaw: Math.PI },
    recommendedWeapon: 'ak47',
    introCutscene: {
      id: 'post2_intro',
      slateTitle: 'MUMBAI TURF DEFENSE',
      locationLabel: 'Bazaar Chowk Hub',
      lighting: 'dusk',
      anchor: { x: -12, z: 16, yaw: Math.PI },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Fixer',
          characterId: 'rony',
          line: 'Syndicate stragglers are shaking down shopkeepers around Bazaar Chowk. Clear them out before they dig in.',
          cameraOffset: [-2.2, 1.6, 2.8],
          lookOffset: [0, 1.3, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'post2_outro',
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
    numberLabel: 'POST-GAME 03',
    act: 'epilogue',
    actLabel: 'EPILOGUE · POST-GAME SANDBOX',
    title: 'Kaali-Peeli & Courier Run',
    estMinutes: 5,
    isPostGame: true,
    district: 'CSMT → Marine Drive → Mumbai Airport',
    summary: 'Pick up an express courier parcel in a Kaali-Peeli taxi and deliver it cleanly to CSMIA Terminal.',
    rewardCash: 6500,
    rewardCoins: 20,
    lighting: 'noon',
    startPos: { x: 30, z: 30, yaw: Math.PI * 0.5 },
    startVehicle: 'taxi',
    introCutscene: {
      id: 'post3_intro',
      slateTitle: 'EXPRESS COURIER CONTRACT',
      locationLabel: 'CSMT Taxi Stand',
      lighting: 'noon',
      anchor: { x: 30, z: 30, yaw: Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Meera Deshmukh',
          role: 'Investigative Journalist',
          characterId: 'meera',
          line: 'High-priority press drive needs to hit CSMIA Cargo Gate before takeoff. Keep the cab in one piece!',
          cameraOffset: [2.4, 1.7, 3.0],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
    outroCutscene: {
      id: 'post3_outro',
      slateTitle: 'CONTRACT DELIVERED',
      locationLabel: 'CSMIA Cargo Apron',
      lighting: 'noon',
      anchor: { x: 146, z: 0, yaw: -Math.PI * 0.5 },
      frames: [
        {
          speaker: 'Rohan "Rony" Sawant',
          role: 'Mumbai Street Fixer',
          characterId: 'rony',
          line: 'Parcel delivered ahead of schedule. Keep the contracts rolling.',
          cameraOffset: [-2.2, 1.6, 2.9],
          lookOffset: [0, 1.25, 0],
        },
      ],
    },
  },
];
