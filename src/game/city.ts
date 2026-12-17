import * as THREE from 'three';
import { BeachZone, BuildingFootprint, CITY_CONFIGS, CityId, RoadSegment, ShopZone } from '../types/game';
import { ProceduralTexturePack } from './textures';
import { buildAircraftModel } from './models';

export interface DestructiblePropSpec {
  id: number;
  kind: 'barricade' | 'crate' | 'chaicart' | 'bollard';
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  radius: number;
  halfHeight: number;
  mass: number;
  settled: boolean;
}

export interface SpeedBreaker {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

export interface DockZone {
  x: number;
  zStart: number;
  zEnd: number;
  halfW: number;
}

export interface CityBuildResult {
  group: THREE.Group;
  buildings: BuildingFootprint[];
  roads: RoadSegment[];
  docks: DockZone[];
  beaches: BeachZone[];
  shops: ShopZone[];
  destructibles: DestructiblePropSpec[];
  speedBreakers: SpeedBreaker[];
  lampCoords: { x: number; z: number }[];
  bulbMat: THREE.MeshStandardMaterial;
  lampHaloMat: THREE.MeshBasicMaterial;
  signMaterials: THREE.MeshStandardMaterial[];
  facadeMaterials: THREE.MeshStandardMaterial[];
  roadCoords: number[]; // North-South avenue X coordinates
  roadCoordsX: number[];
  roadCoordsZ: number[]; // East-West avenue Z coordinates
  coreRoadCoordsX: number[];
  coreRoadCoordsZ: number[];
  defaultSpawn: { x: number; z: number; yaw: number };
  centerPos: { x: number; z: number };
  worldMinX: number;
  worldMinZ: number;
  worldHalfSize: number;
  worldMaxX: number;
  airportCoords: { x: number; z: number };
  flyoverPlane: THREE.Group;
  seaWaterMesh: THREE.Mesh;
  waterUniforms: {
    uTime: { value: number };
    uRainIntensity: { value: number };
  };
  dispose: () => void;
}

export function buildIndianCity(
  textures: ProceduralTexturePack,
  cityId: CityId = 'mumbai',
  isSoftwareGl = false,
  isLowSpec = false,
): CityBuildResult {
  const cityCfg = CITY_CONFIGS[cityId];
  const group = new THREE.Group();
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

  const worldMinX = -960;
  const worldMaxX = 1120;
  const worldMinZ = -1140;
  const worldHalfSize = 1140;

  // Completely unique street grids, spawns, and central plaza coordinates per city
  const cityGridSpecs: Record<
    CityId,
    {
      rx: number[];
      rz: number[];
      spawn: { x: number; z: number; yaw: number };
      center: { x: number; z: number };
    }
  > = {
    mumbai: {
      rx: [-90, -30, 30, 90],
      rz: [-90, -30, 30, 90],
      spawn: { x: -8, z: 18, yaw: Math.PI },
      center: { x: 0, z: 0 },
    },
    ahmedabad: {
      rx: [-94, -40, 40, 94],
      rz: [-90, -28, 38, 92],
      spawn: { x: 0, z: 19, yaw: Math.PI },
      center: { x: 0, z: 5 },
    },
    kochi: {
      rx: [-92, -22, 26, 92],
      rz: [-88, -32, 28, 88],
      spawn: { x: -2, z: 14, yaw: Math.PI },
      center: { x: 2, z: -2 },
    },
    delhi: {
      rx: [-92, -38, 38, 92],
      rz: [-92, -38, 38, 92],
      spawn: { x: 0, z: 14, yaw: Math.PI },
      center: { x: 0, z: 0 },
    },
    chennai: {
      rx: [-92, -26, 36, 92],
      rz: [-92, -28, 42, 92],
      spawn: { x: 4, z: 24, yaw: Math.PI },
      center: { x: 5, z: 7 },
    },
    thiruvananthapuram: {
      rx: [-90, -34, 24, 90],
      rz: [-90, -34, 28, 90],
      spawn: { x: -5, z: 13, yaw: Math.PI },
      center: { x: -5, z: -3 },
    },
  };
  const gridSpec = cityGridSpecs[cityId];
  const coreRoadCoordsX = gridSpec.rx;
  const coreRoadCoordsZ = gridSpec.rz;
  const roadCoordsX = [-880, -680, -480, -280, ...coreRoadCoordsX, 340, 560, 780, 980];
  const roadCoordsZ = [-1060, -860, -660, -460, -260, ...coreRoadCoordsZ];
  const roadCoords = roadCoordsX;
  const roadWidth = 14;
  const buildings: BuildingFootprint[] = [];
  const roads: RoadSegment[] = [];
  const docks: DockZone[] = [];
  const beaches: BeachZone[] = [];
  const shops: ShopZone[] = [];
  const destructibles: DestructiblePropSpec[] = [];
  const speedBreakers: SpeedBreaker[] = [];
  const signMaterials: THREE.MeshStandardMaterial[] = [];

  const waterUniforms = {
    uTime: { value: 0 },
    uRainIntensity: { value: 0.45 },
  };

  // 1. Base City & Airport Pavement Ground (stops cleanly at sea wall z = 119.5 across the 2.1km metro width)
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sidewalkMap,
      ...(isLowSpec
        ? {}
        : {
            normalMap: textures.sidewalkNormalMap,
            normalScale: new THREE.Vector2(0.75, 0.75),
          }),
      roughness: 0.86,
      metalness: 0.05,
      envMapIntensity: 0.9,
    }),
  );
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2120, 1280)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(80, 0, -520);
  ground.receiveShadow = !isLowSpec;
  group.add(ground);

  // 2. Waterfront (Arabian Sea / Sabarmati River / Kochi Backwaters / Yamuna River) along South edge (z > 118)
  const seaMat = trackMat(
    isLowSpec
      ? new THREE.MeshStandardMaterial({
          map: textures.waterNormal,
          color: cityCfg.waterColorHex,
          roughness: 0.14,
          metalness: 0.3,
          envMapIntensity: 1.8,
        })
      : new THREE.MeshPhysicalMaterial({
          map: textures.waterNormal,
          color: cityCfg.waterColorHex,
          roughness: 0.08,
          metalness: 0.28,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          ior: 1.33,
          reflectivity: 0.95,
          envMapIntensity: 2.2,
        }),
  );
  seaMat.customProgramCacheKey = () => (isLowSpec ? 'arabian-sea-waves-lite-v1' : 'arabian-sea-waves-v2');
  seaMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying vec2 vSeaUv;
        varying vec3 vSeaWorldPos;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        float dwdx = 0.0176 * cos(position.x * 0.08 + uTime * 1.25) + 0.00715 * cos((position.x + position.y) * 0.055 + uTime * 0.8);
        float dwdy = -0.0238 * sin(position.y * 0.14 - uTime * 1.05) + 0.00715 * cos((position.x + position.y) * 0.055 + uTime * 0.8);
        objectNormal = normalize(vec3(-dwdx, -dwdy, 1.0));`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vSeaUv = uv;
        float seaW = sin(position.x * 0.08 + uTime * 1.25) * 0.22 + cos(position.y * 0.14 - uTime * 1.05) * 0.17 + sin((position.x + position.y) * 0.055 + uTime * 0.8) * 0.13;
        transformed.z += seaW;
        vSeaWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying vec2 vSeaUv;
        varying vec3 vSeaWorldPos;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        isLowSpec
          ? `#include <normal_fragment_maps>
        float r1 = sin(vSeaUv.x * 160.0 + uTime * 2.2) * cos(vSeaUv.y * 90.0 - uTime * 1.8);
        normal = normalize(normal + vec3(r1, -r1 * 0.7, 0.0) * 0.08);`
          : `#include <normal_fragment_maps>
        float r1 = sin(vSeaUv.x * 180.0 + uTime * 2.4) * cos(vSeaUv.y * 95.0 - uTime * 1.9);
        float r2 = cos(vSeaUv.x * 130.0 - uTime * 1.7) * sin(vSeaUv.y * 140.0 + uTime * 2.2);
        normal = normalize(normal + vec3(r1, r2, 0.0) * 0.10);`,
      );
    if (!isLowSpec) {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <clearcoat_normal_fragment_maps>',
          `#include <clearcoat_normal_fragment_maps>
          #ifdef USE_CLEARCOAT
            clearcoatNormal = normalize(clearcoatNormal + vec3(r1, r2, 0.0) * 0.12);
          #endif`,
        )
        .replace(
          '#include <opaque_fragment>',
          `vec3 seaViewDir = normalize(cameraPosition - vSeaWorldPos);
          float seaFresnel = pow(1.0 - max(seaViewDir.y, 0.0), 3.6);
          float sunSparkle = pow(max(r1 * r2, 0.0), 5.0) * 0.28;
          outgoingLight = mix(outgoingLight, outgoingLight * 1.28 + vec3(0.06, 0.09, 0.11), seaFresnel * 0.42);
          outgoingLight += vec3(0.95, 0.86, 0.68) * sunSparkle;
          #include <opaque_fragment>`,
        );
    }
  };
  const seaWaterMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2400, 720, isLowSpec ? 24 : 56, isLowSpec ? 12 : 28)),
    seaMat,
  );
  seaWaterMesh.rotation.x = -Math.PI / 2;
  seaWaterMesh.position.set(80, -0.35, 479.5);
  group.add(seaWaterMesh);

  // Define City-Specific Walkable Sandy Beaches along the Waterfront (clear of docks at ±55 and bridges/nets/lighthouses)
  if (cityId === 'mumbai') {
    beaches.push(
      { x: -84, halfW: 22, zStart: 117.5, zEnd: 133.5, name: 'Versova Sand Cove' },
      { x: 0, halfW: 46, zStart: 117.5, zEnd: 134.0, name: 'Juhu · Chowpatty Beach' },
      { x: 82, halfW: 16, zStart: 117.5, zEnd: 132.5, name: 'Colaba Cuffe Beach' },
    );
  } else if (cityId === 'ahmedabad') {
    beaches.push(
      { x: -29, halfW: 19, zStart: 117.5, zEnd: 131.5, name: 'Sabarmati West Sandbank' },
      { x: 29, halfW: 19, zStart: 117.5, zEnd: 131.5, name: 'Sabarmati East River Beach' },
    );
  } else if (cityId === 'kochi') {
    beaches.push(
      { x: -94, halfW: 13, zStart: 117.5, zEnd: 132.5, name: 'Cherai Palm Beach' },
      { x: -19, halfW: 13, zStart: 117.5, zEnd: 132.5, name: 'Fort Kochi West Cove' },
      { x: 19, halfW: 13, zStart: 117.5, zEnd: 132.5, name: 'Fort Kochi Beach' },
      { x: 92, halfW: 11, zStart: 117.5, zEnd: 131.5, name: 'Vypeen Sandbar' },
    );
  } else if (cityId === 'delhi') {
    beaches.push(
      { x: -28, halfW: 19, zStart: 117.5, zEnd: 129.5, name: 'Yamuna West Sandbar' },
      { x: 28, halfW: 19, zStart: 117.5, zEnd: 129.5, name: 'Yamuna Ghat Beach' },
    );
  } else if (cityId === 'chennai') {
    beaches.push(
      { x: -85, halfW: 23, zStart: 117.5, zEnd: 134.0, name: 'Marina South Beach' },
      { x: 0, halfW: 46, zStart: 117.5, zEnd: 134.5, name: 'Marina Beach Promenade' },
      { x: 68, halfW: 8, zStart: 117.5, zEnd: 132.5, name: 'Lighthouse Cove' },
    );
  } else {
    // Thiruvananthapuram: Kovalam Crescent & Samudra Beach (clear of Vizhinjam headland at x = -82)
    beaches.push(
      { x: 0, halfW: 45, zStart: 117.5, zEnd: 134.5, name: 'Kovalam Crescent Beach' },
      { x: 84, halfW: 20, zStart: 117.5, zEnd: 133.5, name: 'Samudra Beach Cove' },
    );
  }

  const isInsideAnyBeach = (px: number, pad = 0) =>
    beaches.some((b) => Math.abs(px - b.x) <= b.halfW + pad);

  // Marine Drive / Airport Sea Wall + Rounded Coping (open gaps for Beaches and Boat Docks)
  const seaWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x706c64, roughness: 0.9 }));
  {
    const openGaps: [number, number][] = [
      [-58.1, -51.9] as [number, number],
      [51.9, 58.1] as [number, number],
      ...beaches.map((b): [number, number] => [b.x - b.halfW, b.x + b.halfW]),
    ].sort((a, b) => a[0] - b[0]);

    const mergedGaps: [number, number][] = [];
    for (const gap of openGaps) {
      const last = mergedGaps[mergedGaps.length - 1];
      if (last && gap[0] <= last[1]) {
        last[1] = Math.max(last[1], gap[1]);
      } else {
        mergedGaps.push([gap[0], gap[1]]);
      }
    }

    let cursorX = -960;
    const segments: [number, number][] = [];
    for (const [gx0, gx1] of mergedGaps) {
      if (gx0 > cursorX + 0.4) segments.push([cursorX, gx0]);
      cursorX = Math.max(cursorX, gx1);
    }
    if (cursorX < 1120 - 0.4) segments.push([cursorX, 1120]);

    for (const [sx0, sx1] of segments) {
      const segW = sx1 - sx0;
      const segCx = (sx0 + sx1) * 0.5;
      const wallSeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(segW, 1.0, 2.2)), seaWallMat);
      wallSeg.position.set(segCx, 0.5, 119.5);
      wallSeg.castShadow = true;
      wallSeg.receiveShadow = true;
      group.add(wallSeg);

      const capSeg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.12, 1.12, segW, 12)),
        seaWallMat,
      );
      capSeg.rotation.z = Math.PI / 2;
      capSeg.scale.set(0.32, 1, 1);
      capSeg.position.set(segCx, 1.0, 119.5);
      group.add(capSeg);
    }
  }

  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitPlaneGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const batchDummy = new THREE.Object3D();
  const childDummy = new THREE.Object3D();
  const createInstancedBatch = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matrices: THREE.Matrix4[],
    castShadow = false,
    receiveShadow = false,
  ) => {
    if (matrices.length === 0) return;
    const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
    inst.castShadow = isLowSpec ? false : castShadow;
    inst.receiveShadow = isLowSpec ? false : receiveShadow;
    for (let i = 0; i < matrices.length; i++) {
      inst.setMatrixAt(i, matrices[i]);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  };

  // City-Specific Waterfront Landmarks along South Promenade (z > 118)
  if (cityId === 'mumbai') {
    // Concrete coastal tetrapods along Marine Drive sea edge (1 batched InstancedMesh)
    const tetrapodArmGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 1.4, 8));
    const tetrapodMatrices: THREE.Matrix4[] = [];
    for (let tx = -110; tx <= 110; tx += 7.5) {
      if (Math.abs(tx + 55) < 5.5 || Math.abs(tx - 55) < 5.5 || isInsideAnyBeach(tx, 1.2)) continue;
      batchDummy.position.set(tx + (tx % 2) * 0.8, 0.2, 121.8);
      batchDummy.rotation.set((tx % 3) * 0.25, tx * 0.7, 0);
      batchDummy.scale.set(1, 1, 1);
      batchDummy.updateMatrix();
      for (let a = 0; a < 4; a++) {
        childDummy.scale.set(1, 1, 1);
        if (a === 0) {
          childDummy.position.set(0, 0.55, 0);
          childDummy.rotation.set(0, 0, 0);
        } else {
          const ang = (a - 1) * ((Math.PI * 2) / 3);
          childDummy.rotation.set(0, ang, 1.9);
          childDummy.position.set(Math.cos(ang) * 0.4, -0.1, Math.sin(ang) * 0.4);
        }
        childDummy.updateMatrix();
        tetrapodMatrices.push(new THREE.Matrix4().multiplyMatrices(batchDummy.matrix, childDummy.matrix));
      }
    }
    createInstancedBatch(tetrapodArmGeo, seaWallMat, tetrapodMatrices);
  } else if (cityId === 'ahmedabad') {
    // Sabarmati Riverfront Stepped Sandstone Ghats (clear of sandbars) + Atal Truss Overlook Bridge
    const ghatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb08a5d, roughness: 0.85 }));
    const ghatMatrices: THREE.Matrix4[] = [];
    for (const [gx, gw] of [
      [-86, 46],
      [0, 16],
      [86, 46],
    ]) {
      for (let step = 0; step < 3; step++) {
        batchDummy.position.set(gx, 0.15 - step * 0.22, 121.2 + step * 1.15);
        batchDummy.rotation.set(0, 0, 0);
        batchDummy.scale.set(gw, 0.25, 1.2);
        batchDummy.updateMatrix();
        ghatMatrices.push(batchDummy.matrix.clone());
      }
    }
    // Sandstone balustrade pillars along non-beach Sabarmati promenade
    for (let bx = -108; bx <= 108; bx += 6) {
      if (isInsideAnyBeach(bx, 0.5)) continue;
      batchDummy.position.set(bx, 1.35, 119.5);
      batchDummy.rotation.set(0, 0, 0);
      batchDummy.scale.set(0.45, 0.75, 0.45);
      batchDummy.updateMatrix();
      ghatMatrices.push(batchDummy.matrix.clone());
    }
    createInstancedBatch(unitBoxGeo, ghatMat, ghatMatrices);

    // Atal-style steel pedestrian bridge truss spanning out into the Sabarmati
    const bridgeDeckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc97b36, roughness: 0.45, metalness: 0.55 }));
    const bridgeMatrices: THREE.Matrix4[] = [];
    batchDummy.position.set(0, 1.6, 134);
    batchDummy.rotation.set(0, 0, 0);
    batchDummy.scale.set(6.5, 0.4, 28);
    batchDummy.updateMatrix();
    bridgeMatrices.push(batchDummy.matrix.clone());
    for (let z = 123; z <= 145; z += 5.5) {
      for (const sx of [-3.1, 3.1]) {
        batchDummy.position.set(sx, 3.2, z);
        batchDummy.rotation.set(0.25, 0, 0);
        batchDummy.scale.set(0.32, 3.4, 0.32);
        batchDummy.updateMatrix();
        bridgeMatrices.push(batchDummy.matrix.clone());
      }
    }
    createInstancedBatch(unitBoxGeo, bridgeDeckMat, bridgeMatrices, true);
  } else if (cityId === 'kochi') {
    // Iconic Fort Kochi Chinese Fishing Nets (Cheena Vala) along the backwater edge
    const teakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.88 }));
    const netMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x9aa39a, roughness: 0.9, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
    );
    const netPoleGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 1, 7));
    const poleMatrices: THREE.Matrix4[] = [];
    const netCanopyMatrices: THREE.Matrix4[] = [];

    for (const nx of [-75, -38, 0, 38, 75]) {
      // Fulcrum A-frame posts
      for (const side of [-1.2, 1.2]) {
        batchDummy.position.set(nx + side, 2.1, 120.8);
        batchDummy.rotation.set(0.18, 0, side * -0.18);
        batchDummy.scale.set(1, 4.4, 1);
        batchDummy.updateMatrix();
        poleMatrices.push(batchDummy.matrix.clone());
      }
      // Long cantilevered boom reaching over the water
      batchDummy.position.set(nx, 3.7, 125.2);
      batchDummy.rotation.set(1.22, 0, 0);
      batchDummy.scale.set(0.95, 10.5, 0.95);
      batchDummy.updateMatrix();
      poleMatrices.push(batchDummy.matrix.clone());

      // Cross spreader arms holding the net
      batchDummy.position.set(nx, 4.4, 129.6);
      batchDummy.rotation.set(0, 0, Math.PI / 2);
      batchDummy.scale.set(0.8, 6.2, 0.8);
      batchDummy.updateMatrix();
      poleMatrices.push(batchDummy.matrix.clone());

      // Draped fishing net sheet suspended over the water
      batchDummy.position.set(nx, 2.5, 129.6);
      batchDummy.rotation.set(0.38, 0, 0);
      batchDummy.scale.set(5.8, 5.4, 1);
      batchDummy.updateMatrix();
      netCanopyMatrices.push(batchDummy.matrix.clone());
    }
    createInstancedBatch(netPoleGeo, teakMat, poleMatrices, true);
    createInstancedBatch(unitPlaneGeo, netMat, netCanopyMatrices);
  } else if (cityId === 'chennai') {
    // Chennai: Traditional wooden Kattumaram fishing boats along Marina shoreline & Iconic Lighthouse
    const woodBoatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.88 }));
    const boatMatrices: THREE.Matrix4[] = [];
    for (const bx of [-88, -22, 16, 70]) {
      batchDummy.position.set(bx, 0.26, 128.5);
      batchDummy.rotation.set(0, 0.14 * Math.sign(bx || 1), 0);
      batchDummy.scale.set(1.2, 0.42, 4.4);
      batchDummy.updateMatrix();
      boatMatrices.push(batchDummy.matrix.clone());
    }
    createInstancedBatch(unitBoxGeo, woodBoatMat, boatMatrices, true);

    // Marina Lighthouse Tower on East Promenade (clear of dock at x = 55)
    const lhGroup = new THREE.Group();
    lhGroup.position.set(82, 0, 123.5);
    const whiteTowerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.65 }));
    const redBandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc83e2b, roughness: 0.68 }));
    const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45, metalness: 0.7 }));
    const beaconGlowMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffb732, emissiveIntensity: 3.0 }),
    );
    const lhBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 2.2, 4.6)), redBandMat);
    lhBase.position.y = 1.1;
    lhBase.castShadow = true;
    const lhShaft1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.85, 5.2, 6)), whiteTowerMat);
    lhShaft1.position.y = 4.8;
    lhShaft1.castShadow = true;
    const lhBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.42, 1.56, 3.6, 6)), redBandMat);
    lhBand.position.y = 9.2;
    lhBand.castShadow = true;
    const lhShaft2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.25, 1.42, 3.6, 6)), whiteTowerMat);
    lhShaft2.position.y = 12.8;
    const lhDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.85, 1.65, 0.45, 12)), darkMetalMat);
    lhDeck.position.y = 14.8;
    const lhBeacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 1.8, 12)), beaconGlowMat);
    lhBeacon.position.y = 15.9;
    const lhCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.25, 1.2, 12)), redBandMat);
    lhCap.position.y = 17.4;
    lhGroup.add(lhBase, lhShaft1, lhBand, lhShaft2, lhDeck, lhBeacon, lhCap);
    group.add(lhGroup);
    buildings.push({ x: 82, z: 123.5, w: 4.8, d: 4.8, h: 18.0, color: '#c83e2b' });
  } else if (cityId === 'thiruvananthapuram') {
    // Thiruvananthapuram: Kovalam Laterite Headland & Candy-Striped Vizhinjam Lighthouse
    const lateriteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7d3b2d, roughness: 0.9 }));
    const headland = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.5, 1.4, 8.5)), lateriteMat);
    headland.position.set(-82, 0.45, 124.2);
    headland.receiveShadow = true;
    group.add(headland);

    const lhGroup = new THREE.Group();
    lhGroup.position.set(-82, 1.15, 124.2);
    const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf5f2e9, roughness: 0.62 }));
    const redMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd12c24, roughness: 0.65 }));
    const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 }));
    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfff5cc, emissive: 0xffc13b, emissiveIntensity: 3.1 }),
    );
    const tiers: [number, number, number, boolean][] = [
      [2.1, 1.9, 3.0, true],
      [1.9, 1.72, 2.8, false],
      [1.72, 1.56, 2.8, true],
      [1.56, 1.4, 2.8, false],
      [1.4, 1.28, 2.6, true],
    ];
    let curY = 0;
    for (const [bRad, tRad, h, isRed] of tiers) {
      const seg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(tRad, bRad, h, 14)),
        isRed ? redMat : whiteMat,
      );
      seg.position.y = curY + h * 0.5;
      seg.castShadow = true;
      lhGroup.add(seg);
      curY += h;
    }
    const gallery = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.95, 1.75, 0.48, 14)), ironMat);
    gallery.position.y = curY + 0.24;
    const beacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 1.75, 14)), beaconMat);
    beacon.position.y = curY + 1.35;
    const dome = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.25, 1.15, 14)), redMat);
    dome.position.y = curY + 2.8;
    lhGroup.add(gallery, beacon, dome);
    group.add(lhGroup);
    buildings.push({ x: -82, z: 124.2, w: 5.0, d: 5.0, h: 18.2, color: '#d12c24' });

    // Coastal basalt shoreline boulders flanking Kovalam headland & coves (clear of beach centers)
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3a3734, roughness: 0.92 }));
    const rockMatrices: THREE.Matrix4[] = [];
    for (const rx of [-94, -70, -48, 48, 108]) {
      batchDummy.position.set(rx, 0.25, 123.0);
      batchDummy.rotation.set(0.15, rx * 0.5, 0.1);
      batchDummy.scale.set(2.4, 0.95, 2.0);
      batchDummy.updateMatrix();
      rockMatrices.push(batchDummy.matrix.clone());
    }
    createInstancedBatch(unitBoxGeo, rockMat, rockMatrices, true);
  } else {
    // New Delhi: Red-Sandstone Yamuna Ghat steps (clear of sandbars) + Elevated Delhi Metro Viaduct
    const redStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x994a3a, roughness: 0.86 }));
    const ghatMatrices: THREE.Matrix4[] = [];
    for (const [gx, gw] of [
      [-86, 46],
      [0, 16],
      [86, 46],
    ]) {
      for (let step = 0; step < 3; step++) {
        batchDummy.position.set(gx, 0.15 - step * 0.22, 121.2 + step * 1.1);
        batchDummy.rotation.set(0, 0, 0);
        batchDummy.scale.set(gw, 0.25, 1.15);
        batchDummy.updateMatrix();
        ghatMatrices.push(batchDummy.matrix.clone());
      }
    }
    createInstancedBatch(unitBoxGeo, redStoneMat, ghatMatrices);

    const metroMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb7b3ab, roughness: 0.72 }));
    const metroMatrices: THREE.Matrix4[] = [];
    // Elevated Metro Viaduct deck running East-West over the Yamuna bank
    batchDummy.position.set(0, 7.6, 132);
    batchDummy.rotation.set(0, 0, 0);
    batchDummy.scale.set(260, 1.35, 5.2);
    batchDummy.updateMatrix();
    metroMatrices.push(batchDummy.matrix.clone());
    for (let mx = -110; mx <= 110; mx += 22) {
      batchDummy.position.set(mx, 3.6, 132);
      batchDummy.rotation.set(0, 0, 0);
      batchDummy.scale.set(1.8, 7.8, 2.2);
      batchDummy.updateMatrix();
      metroMatrices.push(batchDummy.matrix.clone());
    }
    createInstancedBatch(unitBoxGeo, metroMat, metroMatrices, true);
  }

  // 2B. GOLDEN WALKABLE BEACHES (Textured Sand, Surf Apron, White Foam, Striped Umbrellas, Loungers, Lifeguard Towers & Volleyball Nets)
  {
    const sandMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.sandMap,
        roughness: 0.92,
        metalness: 0.02,
      }),
    );
    const foamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf4fbff,
        transparent: true,
        opacity: 0.42,
      }),
    );
    const umbrellaPoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78502e, roughness: 0.85 }));
    const umbrellaTopMats = [
      trackMat(new THREE.MeshStandardMaterial({ map: textures.awningStripes[1], roughness: 0.78, side: THREE.DoubleSide })),
      trackMat(new THREE.MeshStandardMaterial({ map: textures.awningStripes[0], roughness: 0.78, side: THREE.DoubleSide })),
    ];
    const loungerWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a5b32, roughness: 0.86 }));
    const loungerPadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.88 }));

    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 2.5, 8));
    const umbrellaGeo = trackGeo(new THREE.ConeGeometry(1.55, 0.58, 10));
    const surfApronGeo = trackGeo(new THREE.BoxGeometry(1, 0.24, 4.4));

    const poleMatrices: THREE.Matrix4[] = [];
    const canopyBuckets: THREE.Matrix4[][] = [[], []];
    const loungerFrameMatrices: THREE.Matrix4[] = [];
    const loungerPadMatrices: THREE.Matrix4[] = [];
    const surfMatrices: THREE.Matrix4[] = [];
    const foamMatrices: THREE.Matrix4[] = [];

    let umbIndex = 0;
    for (const beach of beaches) {
      const bw = beach.halfW * 2;
      const dryDepth = Math.max(4, beach.zEnd - 2.0 - beach.zStart);
      const dryCenterZ = beach.zStart + dryDepth * 0.5;

      // Dry golden beach terrace (top at y = 0.14)
      const sandSlab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bw, 0.48, dryDepth)),
        sandMat,
      );
      sandSlab.position.set(beach.x, -0.1, dryCenterZ);
      sandSlab.receiveShadow = true;
      group.add(sandSlab);

      // Gentle sandstone/timber promenade curb step at entrance
      const curb = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bw, 0.22, 0.55)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x9c886c, roughness: 0.88 })),
      );
      curb.position.set(beach.x, 0.06, beach.zStart);
      curb.receiveShadow = true;
      group.add(curb);

      // Sloped wet shoreline apron tapering smoothly under the ocean surface
      batchDummy.position.set(beach.x, -0.12, beach.zEnd - 0.1);
      batchDummy.rotation.set(0.115, 0, 0);
      batchDummy.scale.set(bw, 1, 1);
      batchDummy.updateMatrix();
      surfMatrices.push(batchDummy.matrix.clone());

      // Shimmering white sea surf foam band along the tide line
      batchDummy.position.set(beach.x, -0.22, beach.zEnd + 0.15);
      batchDummy.rotation.set(0, 0, 0);
      batchDummy.scale.set(bw * 0.98, 0.06, 1.35);
      batchDummy.updateMatrix();
      foamMatrices.push(batchDummy.matrix.clone());

      // Register beach on Minimap & interactive City Atlas
      roads.push({
        x: beach.x,
        z: (beach.zStart + beach.zEnd) * 0.5,
        w: bw,
        d: beach.zEnd - beach.zStart,
        kind: 'beach',
      });

      // Striped Beach Umbrellas & Sun Loungers in natural coastal clusters
      const xMin = beach.x - beach.halfW + 4.5;
      const xMax = beach.x + beach.halfW - 4.5;
      for (let ux = xMin; ux <= xMax; ux += 10.5) {
        // Keep central sightline clear for volleyball net / lifeguard stand on wide beaches
        if (beach.halfW >= 32 && Math.abs(ux - beach.x) < 6.5) continue;
        const uz = beach.zStart + 3.6 + ((umbIndex % 2) * 2.4);
        const tilt = ((umbIndex % 3) - 1) * 0.07;

        batchDummy.position.set(ux, 1.32, uz);
        batchDummy.rotation.set(tilt, umbIndex * 0.8, tilt * 0.6);
        batchDummy.scale.set(1, 1, 1);
        batchDummy.updateMatrix();
        poleMatrices.push(batchDummy.matrix.clone());

        batchDummy.position.set(ux, 2.55, uz);
        batchDummy.rotation.set(tilt, umbIndex * 0.8, tilt * 0.6);
        batchDummy.scale.set(1, 1, 1);
        batchDummy.updateMatrix();
        canopyBuckets[umbIndex % 2].push(batchDummy.matrix.clone());

        // Twin wooden sun loungers facing the sea
        for (const side of [-0.95, 0.95]) {
          batchDummy.position.set(ux + side, 0.3, uz + 0.85);
          batchDummy.rotation.set(0, 0.08 * side, 0);
          batchDummy.scale.set(0.75, 0.14, 1.85);
          batchDummy.updateMatrix();
          loungerFrameMatrices.push(batchDummy.matrix.clone());

          batchDummy.position.set(ux + side, 0.4, uz + 0.85);
          batchDummy.rotation.set(0, 0.08 * side, 0);
          batchDummy.scale.set(0.68, 0.08, 1.72);
          batchDummy.updateMatrix();
          loungerPadMatrices.push(batchDummy.matrix.clone());
        }
        umbIndex++;
      }

      // Lifeguard Watchtower & Beach Volleyball Net on main/wide beaches
      if (beach.halfW >= 18) {
        const lgX = beach.x - beach.halfW + 6.5;
        const lgZ = beach.zStart + 4.2;
        const lgGroup = new THREE.Group();
        lgGroup.position.set(lgX, 0.14, lgZ);
        const whiteWood = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.72 }));
        const redAccent = trackMat(new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.65 }));

        for (const sx of [-0.95, 0.95]) {
          for (const sz of [-0.95, 0.95]) {
            const stilt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.3, 0.18)), whiteWood);
            stilt.position.set(sx, 1.15, sz);
            stilt.castShadow = true;
            lgGroup.add(stilt);
          }
        }
        const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.18, 2.4)), whiteWood);
        deck.position.y = 2.3;
        const booth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.55, 1.8)), whiteWood);
        booth.position.y = 3.15;
        booth.castShadow = true;
        const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.75, 0.85, 4)), redAccent);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 4.35;
        roof.castShadow = true;
        lgGroup.add(deck, booth, roof);
        group.add(lgGroup);
      }

      if (beach.halfW >= 32) {
        const netX = beach.x + 2.5;
        const netZ = beach.zStart + 6.2;
        const netGroup = new THREE.Group();
        netGroup.position.set(netX, 0.14, netZ);
        const netPostMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
        const netMeshMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
        );
        for (const sx of [-3.4, 3.4]) {
          const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.35, 8)), netPostMat);
          post.position.set(sx, 1.18, 0);
          netGroup.add(post);
        }
        const netCloth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 0.85)), netMeshMat);
        netCloth.position.set(0, 1.82, 0);
        const ball = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.18, 10, 10)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })),
        );
        ball.position.set(1.2, 0.18, 1.4);
        netGroup.add(netCloth, ball);
        group.add(netGroup);
      }
    }

    createInstancedBatch(surfApronGeo, sandMat, surfMatrices, false, true);
    createInstancedBatch(unitBoxGeo, foamMat, foamMatrices);
    createInstancedBatch(poleGeo, umbrellaPoleMat, poleMatrices, true);
    createInstancedBatch(umbrellaGeo, umbrellaTopMats[0], canopyBuckets[0], true);
    createInstancedBatch(umbrellaGeo, umbrellaTopMats[1], canopyBuckets[1], true);
    createInstancedBatch(unitBoxGeo, loungerWoodMat, loungerFrameMatrices, true);
    createInstancedBatch(unitBoxGeo, loungerPadMat, loungerPadMatrices);
  }

  // Distant South Bay Skyline silhouettes (1 batched InstancedMesh)
  const distantMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f343b, roughness: 0.9 }));
  const distantMatrices: THREE.Matrix4[] = [];
  for (let i = 0; i < 22; i++) {
    const bw = 12 + (i % 4) * 5;
    const bh = 18 + ((i * 7) % 28);
    batchDummy.position.set(-160 + i * 22, bh * 0.5 - 1, 240 + (i % 3) * 18);
    batchDummy.rotation.set(0, 0, 0);
    batchDummy.scale.set(bw, bh, 14);
    batchDummy.updateMatrix();
    distantMatrices.push(batchDummy.matrix.clone());
  }
  createInstancedBatch(unitBoxGeo, distantMat, distantMatrices);

  // 3. Wet Monsoon Asphalt Roads + Procedural Puddles + Rain-Ripple Clearcoat
  const attachWetRainShader = (mat: THREE.MeshStandardMaterial) => {
    mat.customProgramCacheKey = () => (isLowSpec ? 'monsoon-road-lite-v1' : 'monsoon-road-v2');
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms.uTime;
      shader.uniforms.uRainIntensity = waterUniforms.uRainIntensity;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vRoadWorldPos;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec4 roadWp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            roadWp = instanceMatrix * roadWp;
          #endif
          vRoadWorldPos = (modelMatrix * roadWp).xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform float uRainIntensity;
          varying vec3 vRoadWorldPos;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          float pudA = sin(vRoadWorldPos.x * 0.17) * cos(vRoadWorldPos.z * 0.19);
          float pudB = sin((vRoadWorldPos.x + vRoadWorldPos.z) * 0.11 + 1.3) * cos((vRoadWorldPos.x - vRoadWorldPos.z) * 0.14);
          float puddleMask = smoothstep(0.16, 0.56, (pudA * 0.58 + pudB * 0.42) * (0.35 + 0.65 * uRainIntensity));
          roughnessFactor = mix(roughnessFactor, 0.06, puddleMask * (0.45 + 0.55 * uRainIntensity));
          diffuseColor.rgb *= mix(1.0, 0.72, puddleMask * 0.62);`,
        );
      if (!isLowSpec) {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
            float rainRA = 0.0;
            float rainRB = 0.0;
            if (uRainIntensity > 0.01) {
              rainRA = sin(vRoadWorldPos.x * 4.2 + uTime * 6.5) * cos(vRoadWorldPos.z * 4.2 - uTime * 5.8);
              rainRB = cos((vRoadWorldPos.x - vRoadWorldPos.z) * 5.6 + uTime * 7.2);
              vec2 dropCell = fract(vRoadWorldPos.xz * 0.75) - 0.5;
              float dropRing = sin(length(dropCell) * 28.0 - uTime * 11.0) * exp(-length(dropCell) * 4.8) * puddleMask;
              normal = normalize(normal + vec3(rainRA + dropRing * 0.7, rainRB + dropRing * 0.7, 0.0) * (0.048 * uRainIntensity));
            }`,
          )
          .replace(
            '#include <clearcoat_normal_fragment_maps>',
            `#include <clearcoat_normal_fragment_maps>
            #ifdef USE_CLEARCOAT
              if (uRainIntensity > 0.01) {
                clearcoatNormal = normalize(clearcoatNormal + vec3(rainRA, rainRB, 0.0) * (0.072 * uRainIntensity));
              }
            #endif`,
          );
      }
    };
  };

  const roadMat = trackMat(
    isLowSpec
      ? new THREE.MeshStandardMaterial({
          map: textures.asphaltMap,
          roughnessMap: textures.asphaltRoughness,
          roughness: 0.42,
          metalness: 0.24,
          envMapIntensity: 2.0,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      : new THREE.MeshPhysicalMaterial({
          map: textures.asphaltMap,
          roughnessMap: textures.asphaltRoughness,
          normalMap: textures.asphaltNormalMap,
          normalScale: new THREE.Vector2(0.58, 0.58),
          roughness: 0.44,
          metalness: 0.24,
          clearcoat: 0.84,
          clearcoatRoughness: 0.09,
          envMapIntensity: 2.6,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
  );
  attachWetRainShader(roadMat);

  const intersectionMat = trackMat(
    isLowSpec
      ? new THREE.MeshStandardMaterial({
          color: 0x24272c,
          roughnessMap: textures.asphaltRoughness,
          roughness: 0.4,
          metalness: 0.24,
          envMapIntensity: 2.0,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0x24272c,
          roughnessMap: textures.asphaltRoughness,
          normalMap: textures.asphaltNormalMap,
          normalScale: new THREE.Vector2(0.58, 0.58),
          roughness: 0.42,
          metalness: 0.24,
          clearcoat: 0.84,
          clearcoatRoughness: 0.09,
          envMapIntensity: 2.6,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
  );
  attachWetRainShader(intersectionMat);

  // Horizontal (East-West) & Vertical (North-South) avenues across the full 2.1km metro grid (1 batched InstancedMesh)
  const coreSpanX = coreRoadCoordsX[3] - coreRoadCoordsX[0] + 60;
  const coreMidX = (coreRoadCoordsX[0] + coreRoadCoordsX[3]) * 0.5;
  const coreSpanZ = coreRoadCoordsZ[3] - coreRoadCoordsZ[0] + 58;
  const coreMidZ = (coreRoadCoordsZ[0] + coreRoadCoordsZ[3]) * 0.5;

  const roadMatrices: THREE.Matrix4[] = [];
  const pushRoadSeg = (cx: number, cz: number, w: number, d: number, yPos: number, horizontal: boolean) => {
    batchDummy.position.set(cx, yPos, cz);
    batchDummy.rotation.set(-Math.PI / 2, 0, horizontal ? Math.PI / 2 : 0);
    batchDummy.scale.set(horizontal ? d : w, horizontal ? w : d, 1);
    batchDummy.updateMatrix();
    roadMatrices.push(batchDummy.matrix.clone());
    roads.push({ x: cx, z: cz, w, d });
  };

  // North-South avenues: core downtown streets extend north to -1130; outer suburbs span -1130..112
  for (const rcx of roadCoordsX) {
    const isCoreX = rcx >= coreRoadCoordsX[0] - 2 && rcx <= coreRoadCoordsX[3] + 2;
    const zMin = -1130;
    const zMax = isCoreX ? Math.max(coreMidZ + coreSpanZ * 0.5, 112) : 112;
    pushRoadSeg(rcx, (zMin + zMax) * 0.5, roadWidth, zMax - zMin, 0.02, false);
  }

  // East-West avenues: North expressways clear the 624m runway (z <= -660) continuously; middle bands split around airport (x = 114..256)
  for (const rcz of roadCoordsZ) {
    if (rcz <= -650) {
      pushRoadSeg(80, rcz, 2060, roadWidth, 0.025, true);
    } else if (rcz < coreRoadCoordsZ[0] - 10) {
      // West Metro (-950 .. 114) and East Metro (256 .. 1110)
      pushRoadSeg((-950 + 114) * 0.5, rcz, 1064, roadWidth, 0.025, true);
      pushRoadSeg((256 + 1110) * 0.5, rcz, 854, roadWidth, 0.025, true);
    } else {
      // Core downtown segment + West & East Metro outer extensions
      pushRoadSeg(coreMidX, rcz, coreSpanX, roadWidth, 0.025, true);
      const coreLeftEdge = coreMidX - coreSpanX * 0.5;
      if (coreLeftEdge > -945) {
        pushRoadSeg((-950 + coreLeftEdge) * 0.5, rcz, coreLeftEdge + 950, roadWidth, 0.025, true);
      }
      pushRoadSeg((256 + 1110) * 0.5, rcz, 854, roadWidth, 0.025, true);
    }
  }
  createInstancedBatch(unitPlaneGeo, roadMat, roadMatrices, false, true);

  // Clean intersection squares + Zebra crossings (2 batched InstancedMeshes)
  const crossMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.crosswalkMap,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const intersectionMatrices: THREE.Matrix4[] = [];
  const crossMatrices: THREE.Matrix4[] = [];
  for (const rx of roadCoordsX) {
    for (const rz of roadCoordsZ) {
      if (rx > 114 && rx < 256 && rz > -560) continue;
      batchDummy.position.set(rx, 0.032, rz);
      batchDummy.rotation.set(-Math.PI / 2, 0, 0);
      batchDummy.scale.set(roadWidth + 0.5, roadWidth + 0.5, 1);
      batchDummy.updateMatrix();
      intersectionMatrices.push(batchDummy.matrix.clone());

      // Zebra crossings on central intersections
      if (Math.abs(rx) <= 45 && Math.abs(rz) <= 45) {
        batchDummy.position.set(rx, 0.04, rz + roadWidth * 0.5 + 1.8);
        batchDummy.rotation.set(-Math.PI / 2, 0, 0);
        batchDummy.scale.set(roadWidth - 0.6, 3.2, 1);
        batchDummy.updateMatrix();
        crossMatrices.push(batchDummy.matrix.clone());

        batchDummy.position.set(rx + roadWidth * 0.5 + 1.8, 0.04, rz);
        batchDummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
        batchDummy.scale.set(roadWidth - 0.6, 3.2, 1);
        batchDummy.updateMatrix();
        crossMatrices.push(batchDummy.matrix.clone());
      }
    }
  }
  createInstancedBatch(unitPlaneGeo, intersectionMat, intersectionMatrices, false, true);
  createInstancedBatch(unitPlaneGeo, crossMat, crossMatrices);

  // Indian Yellow-Black Speed Breakers (aligned to each city's downtown road grid)
  const speedBreakerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a11e, roughness: 0.7 }),
  );
  const breakerCoords: [number, number, boolean][] = [
    [coreRoadCoordsX[1], -2, false],
    [coreRoadCoordsX[2], 58, false],
    [0, coreRoadCoordsZ[1], true],
    [-60, coreRoadCoordsZ[2], true],
  ];
  const breakerMatrices: THREE.Matrix4[] = [];
  for (const [bx, bz, horizontal] of breakerCoords) {
    const w = horizontal ? 1.1 : roadWidth - 1.2;
    const d = horizontal ? roadWidth - 1.2 : 1.1;
    batchDummy.position.set(bx, 0.06, bz);
    batchDummy.rotation.set(0, 0, 0);
    batchDummy.scale.set(w, 0.16, d);
    batchDummy.updateMatrix();
    breakerMatrices.push(batchDummy.matrix.clone());
    speedBreakers.push({ x: bx, z: bz, halfW: w * 0.5, halfD: d * 0.5 });
  }
  createInstancedBatch(unitBoxGeo, speedBreakerMat, breakerMatrices);

  // 4. City Blocks with Distinct City Architecture, Roof Styles, Plazas & Heritage Landmarks
  const tankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.55 }));
  const rimHex =
    cityId === 'ahmedabad'
      ? 0x9c7853
      : cityId === 'kochi' || cityId === 'thiruvananthapuram'
        ? 0x9e4c36
        : cityId === 'chennai'
          ? 0xa86442
          : cityId === 'delhi'
            ? 0x914c3c
            : 0x615d55;
  const concreteRimMat = trackMat(new THREE.MeshStandardMaterial({ color: rimHex, roughness: 0.88 }));
  const tileRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cityId === 'thiruvananthapuram' ? 0x9b3e2b : 0xa94a32,
      roughness: 0.72,
    }),
  );
  const domeRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cityId === 'delhi' ? 0xc2935b : cityId === 'chennai' ? 0xd9d2c5 : 0xc99c68,
      roughness: 0.55,
      metalness: 0.18,
    }),
  );
  const lawnMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6331, roughness: 0.92 }));
  const pondWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cityCfg.waterColorHex,
      roughness: 0.14,
      metalness: 0.28,
      envMapIntensity: 1.8,
    }),
  );
  const shopDoorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f5661, roughness: 0.45, metalness: 0.6 }));
  const railMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.5, metalness: 0.65 }));
  const dishMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.45, side: THREE.DoubleSide }));

  const facadeMaterials = textures.facadeTextures.map((tex, idx) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        normalMap: textures.facadeNormalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        emissive: 0xffffff,
        emissiveMap: textures.facadeEmissiveTextures[idx],
        emissiveIntensity: 1.05,
        roughness: 0.8,
        metalness: 0.06,
        envMapIntensity: 0.9,
      }),
    ),
  );
  const facadeBuckets: THREE.Matrix4[][] = facadeMaterials.map(() => []);

  const awningMaterials = textures.awningStripes.map((tex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.85,
        side: THREE.DoubleSide,
      }),
    ),
  );
  const awningBuckets: THREE.Matrix4[][] = awningMaterials.map(() => []);

  const blockSignMaterials = textures.shopSignTextures.map((tex) => {
    const m = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0x442b16,
        emissiveMap: tex,
        emissiveIntensity: 0.5,
        roughness: 0.4,
      }),
    );
    signMaterials.push(m);
    return m;
  });
  const signBuckets: THREE.Matrix4[][] = blockSignMaterials.map(() => []);

  const concreteRimMatrices: THREE.Matrix4[] = [];
  const tiledRoofMatrices: THREE.Matrix4[] = [];
  const chhatriDomeMatrices: THREE.Matrix4[] = [];
  const railMatrices: THREE.Matrix4[] = [];
  const tankMatrices: THREE.Matrix4[] = [];
  const lidMatrices: THREE.Matrix4[] = [];
  const dishMatrices: THREE.Matrix4[] = [];
  const shutterMatrices: THREE.Matrix4[] = [];

  // City-specific Bank Branch grid block slots [col, row]
  const bankSlots: { col: number; row: number; label: string }[] =
    cityId === 'mumbai'
      ? [
          { col: 1, row: 0, label: 'Main Branch' },
          { col: 2, row: 1, label: 'Commercial Branch' },
        ]
      : cityId === 'ahmedabad'
        ? [
            { col: 0, row: 0, label: 'Main Branch' },
            { col: 2, row: 2, label: 'Riverfront Branch' },
          ]
        : cityId === 'kochi'
          ? [
              { col: 0, row: 0, label: 'Harbour Branch' },
              { col: 2, row: 0, label: 'Ernakulam Branch' },
            ]
          : cityId === 'delhi'
            ? [
                { col: 0, row: 0, label: 'North Block Branch' },
                { col: 2, row: 2, label: 'CP Circle Branch' },
              ]
            : cityId === 'chennai'
              ? [
                  { col: 0, row: 1, label: 'Mylapore Branch' },
                  { col: 2, row: 0, label: 'Anna Salai Branch' },
                ]
              : [
                  { col: 0, row: 2, label: 'East Fort Branch' },
                  { col: 2, row: 2, label: 'Kowdiar Branch' },
                ];

  const resolvedBankBranches: { x: number; z: number; branchLabel: string }[] = [];

  const isKeralaCity = cityId === 'kochi' || cityId === 'thiruvananthapuram';
  let bIndex = 0;

  for (let col = 0; col < 3; col++) {
    const bx0 = coreRoadCoordsX[col];
    const bx1 = coreRoadCoordsX[col + 1];
    const bx = (bx0 + bx1) * 0.5;
    const usableW = bx1 - bx0 - roadWidth - 6;

    for (let row = 0; row < 3; row++) {
      const bz0 = coreRoadCoordsZ[row];
      const bz1 = coreRoadCoordsZ[row + 1];
      const bz = (bz0 + bz1) * 0.5;
      const usableD = bz1 - bz0 - roadWidth - 6;

      // Reserve special city blocks for signature landmarks, lakes, or canals
      const isCenterBlock = col === 1 && row === 1;
      const isAhmedabadLake = cityId === 'ahmedabad' && col === 2 && row === 0;
      const isKochiLagoon = cityId === 'kochi' && col === 0 && row === 1;
      const isTrivandrumNapier = cityId === 'thiruvananthapuram' && col === 2 && row === 0;

      // Lush green grass lawns under blocks in Thiruvananthapuram
      if (cityId === 'thiruvananthapuram' && !isCenterBlock) {
        const lawn = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(usableW + 2, usableD + 2)), lawnMat);
        lawn.rotation.x = -Math.PI / 2;
        lawn.position.set(bx, 0.015, bz);
        lawn.receiveShadow = !isLowSpec;
        group.add(lawn);
        roads.push({ x: bx, z: bz, w: usableW + 2, d: usableD + 2, kind: 'lawn' });
      }

      if (isAhmedabadLake) {
        // Kankaria Circular Turquoise Lake & Sandstone Promenade Ring
        const lakeRad = Math.min(usableW, usableD) * 0.42;
        const rimRing = new THREE.Mesh(
          trackGeo(new THREE.RingGeometry(lakeRad - 0.5, lakeRad + 2.5, 28)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0xc29b6b, roughness: 0.85 })),
        );
        rimRing.rotation.x = -Math.PI / 2;
        rimRing.position.set(bx, 0.04, bz);
        const waterDisc = new THREE.Mesh(
          trackGeo(new THREE.CircleGeometry(lakeRad, 28)),
          pondWaterMat,
        );
        waterDisc.rotation.x = -Math.PI / 2;
        waterDisc.position.set(bx, 0.03, bz);
        const island = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(3.4, 3.8, 0.8, 12)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0xc99c68, roughness: 0.8 })),
        );
        island.position.set(bx, 0.4, bz);
        const chhatri = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 2.2, 8)), domeRoofMat);
        chhatri.position.set(bx, 1.9, bz);
        const islandDome = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.1, 1.3, 8)), domeRoofMat);
        islandDome.position.set(bx, 3.6, bz);
        group.add(rimRing, waterDisc, island, chhatri, islandDome);
        roads.push({ x: bx, z: bz, w: lakeRad * 2, d: lakeRad * 2, kind: 'pond' });
        buildings.push({ x: bx, z: bz, w: lakeRad * 1.9, d: lakeRad * 1.9, h: 1.5, color: '#1b6d75' });
        continue;
      }

      if (isKochiLagoon) {
        // Interior Fort Kochi Backwater Lagoon Basin + Arched Wooden Bridge
        const lagW = usableW * 0.82;
        const lagD = usableD * 0.78;
        const lagBasin = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(lagW, lagD)), pondWaterMat);
        lagBasin.rotation.x = -Math.PI / 2;
        lagBasin.position.set(bx, 0.035, bz);
        const stoneWall = trackMat(new THREE.MeshStandardMaterial({ color: 0x7d4c39, roughness: 0.88 }));
        const bridgeWood = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.84 }));
        const rimN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lagW + 1.2, 0.45, 0.8)), stoneWall);
        rimN.position.set(bx, 0.22, bz - lagD * 0.5);
        const rimS = rimN.clone();
        rimS.position.set(bx, 0.22, bz + lagD * 0.5);
        const bridgeDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lagW + 3, 0.35, 3.6)), bridgeWood);
        bridgeDeck.position.set(bx, 0.65, bz);
        group.add(lagBasin, rimN, rimS, bridgeDeck);
        roads.push({ x: bx, z: bz, w: lagW, d: lagD, kind: 'pond' });
        buildings.push({ x: bx, z: bz - lagD * 0.32, w: lagW, d: lagD * 0.3, h: 1.2, color: '#14524c' });
        buildings.push({ x: bx, z: bz + lagD * 0.32, w: lagW, d: lagD * 0.3, h: 1.2, color: '#14524c' });
        continue;
      }

      if (isTrivandrumNapier) {
        // Napier Museum Indo-Gothic Striped Red-Cream Heritage Pavilion in Lush Garden
        const napier = new THREE.Group();
        napier.position.set(bx, 0, bz);
        const redWall = trackMat(new THREE.MeshStandardMaterial({ color: 0xa63f32, roughness: 0.75 }));
        const creamTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xebe4d1, roughness: 0.7 }));
        const teakGable = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f301b, roughness: 0.8 }));
        const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 5.2, 12)), redWall);
        body.position.y = 2.6;
        body.castShadow = true;
        const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.4, 0.8, 12.4)), creamTrim);
        band.position.y = 3.2;
        const roof1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(11.5, 4.2, 4)), tileRoofMat);
        roof1.rotation.y = Math.PI / 4;
        roof1.position.y = 7.2;
        roof1.castShadow = true;
        const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.4, 6.2, 4)), teakGable);
        spire.rotation.y = Math.PI / 4;
        spire.position.set(0, 10.6, 0);
        napier.add(body, band, roof1, spire);
        group.add(napier);
        buildings.push({ x: bx, z: bz, w: 18.4, d: 12.4, h: 13.5, color: '#a63f32' });
        continue;
      }

      // Check if a Bank Branch is assigned to this block
      const bankSlot = bankSlots.find((s) => s.col === col && s.row === row);
      if (bankSlot) {
        const bankZ = cityId === 'delhi' && col === 0 && row === 0 ? bz + 5.5 : bz;
        resolvedBankBranches.push({ x: bx, z: bankZ, branchLabel: bankSlot.label });
        // In Delhi NW block, also add the tall Qutub-inspired Red Sandstone Victory Minar beside the bank
        if (cityId === 'delhi' && col === 0 && row === 0) {
          const minarZ = bz - 14.5;
          const minarGrp = new THREE.Group();
          minarGrp.position.set(bx, 0, minarZ);
          const redSand = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c4534, roughness: 0.82 }));
          const sandBand = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6b892, roughness: 0.76 }));
          const tiers: [number, number, number, number][] = [
            [3.2, 2.7, 7.5, 3.75],
            [2.6, 2.1, 6.8, 10.9],
            [2.0, 1.5, 6.0, 17.3],
            [1.4, 1.0, 5.2, 22.9],
          ];
          for (const [bR, tR, h, yPos] of tiers) {
            const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(tR, bR, h, 14)), redSand);
            shaft.position.y = yPos;
            shaft.castShadow = true;
            const balc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(bR + 0.35, bR + 0.1, 0.55, 14)), sandBand);
            balc.position.y = yPos + h * 0.5;
            minarGrp.add(shaft, balc);
          }
          group.add(minarGrp);
          buildings.push({ x: bx, z: minarZ, w: 6.6, d: 6.6, h: 26, color: '#9c4534' });
        }
        continue;
      }

      // Center Block gets dedicated city-specific plaza & landmarks (handled right after loop)
      if (isCenterBlock) {
        if (cityId === 'mumbai') {
          // Mumbai keeps 2 dense commercial buildings framing Bazaar Chowk
          const mumbaiCenterSubs: [number, number, number, number, number][] = [
            [-11, -11, 16, 15, 22],
            [11, 11, 15, 16, 19],
          ];
          for (const [ox, oz, w, d, h] of mumbaiCenterSubs) {
            const cx = bx + ox;
            const cz = bz + oz;
            batchDummy.position.set(cx, h * 0.5, cz);
            batchDummy.rotation.set(0, 0, 0);
            batchDummy.scale.set(w, h, d);
            batchDummy.updateMatrix();
            facadeBuckets[bIndex % facadeMaterials.length].push(batchDummy.matrix.clone());
            buildings.push({ x: cx, z: cz, w, d, h, color: '#6b655c' });
            bIndex++;
          }
        }
        continue;
      }

      // Dynamic 4-quadrant building lots sized safely inside each city's block dimensions
      const subW = Math.min(18, usableW * 0.41);
      const subD = Math.min(18, usableD * 0.41);
      const offX = usableW * 0.27;
      const offZ = usableD * 0.27;
      const quads: [number, number][] = [
        [-offX, -offZ],
        [offX, -offZ],
        [-offX, offZ],
        [offX, offZ],
      ];

      for (const [ox, oz] of quads) {
        const cx = bx + ox;
        const cz = bz + oz;

        // City-specific skyline profile & architectural heights
        let h = 12 + ((bIndex * 5) % 12);
        if (cityId === 'mumbai') {
          // Tallest Indian metropolitan skyscrapers in South & East Mumbai
          h = col >= 1 && row >= 1 ? 22 + ((bIndex * 7) % 17) : 14 + ((bIndex * 5) % 15);
        } else if (cityId === 'ahmedabad') {
          // Low warm sandstone pols, plus 2 sleek GIFT-City towers on NW edge
          h = col === 0 && row === 0 ? 25 + (bIndex % 6) : 8 + ((bIndex * 3) % 7);
        } else if (cityId === 'kochi' || cityId === 'thiruvananthapuram') {
          // Low-rise tropical Kerala terracotta heritage skyline
          h = 6.5 + ((bIndex * 3) % 6);
        } else if (cityId === 'delhi') {
          // Uniform stately Lutyens 3-4 story colonial blocks
          h = 10.5 + ((bIndex * 3) % 6.5);
        } else if (cityId === 'chennai') {
          // Medium bustling commercial blocks along Anna Salai
          h = 10 + ((bIndex * 4) % 11);
        }

        // Main building mass (Glass curtain facade #3 favored on tall Mumbai towers)
        const facadeIdx =
          cityId === 'mumbai' && h > 23 ? 3 : bIndex % facadeMaterials.length;
        batchDummy.position.set(cx, h * 0.5, cz);
        batchDummy.rotation.set(0, 0, 0);
        batchDummy.scale.set(subW, h, subD);
        batchDummy.updateMatrix();
        facadeBuckets[facadeIdx].push(batchDummy.matrix.clone());

        // Rooftop cornice molding
        batchDummy.position.set(cx, h + 0.08, cz);
        batchDummy.rotation.set(0, 0, 0);
        batchDummy.scale.set(subW + 0.65, 0.35, subD + 0.65);
        batchDummy.updateMatrix();
        concreteRimMatrices.push(batchDummy.matrix.clone());

        if (isKeralaCity) {
          // Sloped Kerala Mangalore-Tile Pyramidal Roof instead of flat concrete & Sintex tanks!
          batchDummy.position.set(cx, h + 1.65, cz);
          batchDummy.rotation.set(0, Math.PI / 4, 0);
          batchDummy.scale.set(subW * 0.78, 3.1, subD * 0.78);
          batchDummy.updateMatrix();
          tiledRoofMatrices.push(batchDummy.matrix.clone());

          if (cityId === 'thiruvananthapuram') {
            // Double-tiered Kerala Nalukettu upper roof crest
            batchDummy.position.set(cx, h + 3.05, cz);
            batchDummy.rotation.set(0, Math.PI / 4, 0);
            batchDummy.scale.set(subW * 0.42, 1.6, subD * 0.42);
            batchDummy.updateMatrix();
            tiledRoofMatrices.push(batchDummy.matrix.clone());
          }
        } else {
          // Flat roof parapet wall
          batchDummy.position.set(cx, h + 0.42, cz);
          batchDummy.rotation.set(0, 0, 0);
          batchDummy.scale.set(subW + 0.36, 0.65, subD + 0.36);
          batchDummy.updateMatrix();
          concreteRimMatrices.push(batchDummy.matrix.clone());

          if ((cityId === 'ahmedabad' || cityId === 'delhi' || cityId === 'chennai') && bIndex % 2 === 0) {
            // Ornamental sandstone chhatri / Indo-Saracenic dome pavilion on roof
            batchDummy.position.set(cx, h + 1.5, cz);
            batchDummy.rotation.set(0, 0, 0);
            batchDummy.scale.set(3.2, 2.2, 3.2);
            batchDummy.updateMatrix();
            chhatriDomeMatrices.push(batchDummy.matrix.clone());
          } else {
            // Classic Indian Rooftop Black Sintex Water Tanks + Satellite Dish
            for (let t = 0; t < 2; t++) {
              const tx = cx + (t === 0 ? -1 : 1) * (subW * 0.24);
              const tz = cz + (t === 0 ? 1 : -1) * (subD * 0.2);
              batchDummy.position.set(tx, h + 1.05, tz);
              batchDummy.rotation.set(0, 0, 0);
              batchDummy.scale.set(1, 1, 1);
              batchDummy.updateMatrix();
              tankMatrices.push(batchDummy.matrix.clone());

              batchDummy.position.set(tx, h + 1.72, tz);
              batchDummy.scale.set(1, 0.4, 1);
              batchDummy.updateMatrix();
              lidMatrices.push(batchDummy.matrix.clone());
            }
            batchDummy.position.set(cx, h + 1.15, cz);
            batchDummy.rotation.set(0.75, 0, bIndex * 0.9);
            batchDummy.scale.set(1, 1, 1);
            batchDummy.updateMatrix();
            dishMatrices.push(batchDummy.matrix.clone());
          }
        }

        // Projecting balconies with slender tubular railings
        const balFace = cz + (oz > 0 ? subD * 0.5 + 0.45 : -subD * 0.5 - 0.45);
        for (let fl = 1; fl <= Math.min(2, Math.floor((h - 4) / 4)); fl++) {
          const by = 3.2 + fl * 3.4;
          batchDummy.position.set(cx, by, balFace);
          batchDummy.rotation.set(0, 0, 0);
          batchDummy.scale.set(subW * 0.58, 0.16, 1.05);
          batchDummy.updateMatrix();
          concreteRimMatrices.push(batchDummy.matrix.clone());

          batchDummy.position.set(cx, by + 0.65, balFace + (oz > 0 ? 0.45 : -0.45));
          batchDummy.rotation.set(0, 0, Math.PI / 2);
          batchDummy.scale.set(1, subW * 0.56, 1);
          batchDummy.updateMatrix();
          railMatrices.push(batchDummy.matrix.clone());
        }

        // Ground-floor rolled steel shop shutters + arched tarpaulin awning + local signboard
        const faceSouth = oz > 0;
        const faceZ = cz + (faceSouth ? subD * 0.5 + 0.08 : -subD * 0.5 - 0.08);
        const rotY = faceSouth ? 0 : Math.PI;

        batchDummy.position.set(cx, 1.55, faceZ);
        batchDummy.rotation.set(0, 0, 0);
        batchDummy.scale.set(subW * 0.65, 3.1, 0.14);
        batchDummy.updateMatrix();
        shutterMatrices.push(batchDummy.matrix.clone());

        batchDummy.position.set(cx, 3.85, faceZ);
        batchDummy.rotation.set(0, rotY, 0);
        batchDummy.scale.set(subW * 0.68, 1.15, 0.16);
        batchDummy.updateMatrix();
        signBuckets[bIndex % blockSignMaterials.length].push(batchDummy.matrix.clone());

        batchDummy.position.set(cx, 2.35, faceZ + (faceSouth ? 0.1 : -0.1));
        batchDummy.rotation.set(0, rotY, 0);
        batchDummy.scale.set(subW * 0.72, 1, 1);
        batchDummy.updateMatrix();
        awningBuckets[bIndex % awningMaterials.length].push(batchDummy.matrix.clone());

        const mapCol =
          cityId === 'ahmedabad'
            ? '#8c6943'
            : isKeralaCity
              ? '#8c4432'
              : cityId === 'delhi'
                ? '#8a4c3e'
                : cityId === 'chennai'
                  ? '#8a664c'
                  : '#5a6069';
        buildings.push({ x: cx, z: cz, w: subW, d: subD, h, color: mapCol });
        bIndex++;
      }
    }
  }

  // 4A. COMPLETELY UNIQUE CENTRAL PLAZA LANDMARKS PER CITY
  if (cityId === 'mumbai') {
    // Mumbai: Bazaar Shrine (-10, 10) + Grand Shree Mandir Shikhara (11, -11)
    const shrineGroup = new THREE.Group();
    shrineGroup.position.set(-10, 0, 10);
    const marbleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6d6bc, roughness: 0.72 }));
    const saffronMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97324, roughness: 0.58 }));
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.85, roughness: 0.22 }),
    );
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.3, 2.55, 0.48, 8)), marbleMat);
    base.position.y = 0.24;
    const sanctum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.65, 2.5, 8)), saffronMat);
    sanctum.position.y = 1.7;
    for (let p = 0; p < 4; p++) {
      const ang = (p * Math.PI) / 2 + Math.PI / 4;
      const pil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 10)), marbleMat);
      pil.position.set(Math.cos(ang) * 1.68, 1.72, Math.sin(ang) * 1.68);
      shrineGroup.add(pil);
    }
    const shikharaPts = [
      new THREE.Vector2(1.75, 0),
      new THREE.Vector2(1.55, 0.65),
      new THREE.Vector2(1.22, 1.45),
      new THREE.Vector2(0.75, 2.25),
      new THREE.Vector2(0.32, 2.75),
      new THREE.Vector2(0.45, 2.95),
      new THREE.Vector2(0.08, 3.35),
      new THREE.Vector2(0.01, 3.6),
    ];
    const shikhara = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(shikharaPts, 16)), saffronMat);
    shikhara.position.y = 2.95;
    const kalash = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), goldMat);
    kalash.position.y = 6.05;
    shrineGroup.add(base, sanctum, shikhara, kalash);
    group.add(shrineGroup);
    buildings.push({ x: -10, z: 10, w: 4.2, d: 4.2, h: 6.2, color: '#d97324' });

    // Grand Shree Mandir Shikhara
    const templeGroup = new THREE.Group();
    templeGroup.position.set(11, 0, -11);
    const carvedStoneMat = trackMat(
      new THREE.MeshStandardMaterial({ map: textures.templeStoneMap, roughness: 0.76, metalness: 0.05 }),
    );
    const roofTierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8d6338, roughness: 0.72 }));
    const kalashGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4c44e,
        metalness: 0.88,
        roughness: 0.2,
        emissive: 0x5c3e08,
        emissiveIntensity: 0.35,
      }),
    );
    const flagMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.75, side: THREE.DoubleSide }),
    );
    const plinth1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.6, 0.7, 12.6)), roofTierMat);
    plinth1.position.y = 0.35;
    const plinth2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.0, 0.65, 11.0)), carvedStoneMat);
    plinth2.position.y = 1.02;
    const sanctumHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.8, 4.6, 8.4)), carvedStoneMat);
    sanctumHall.position.y = 3.6;
    sanctumHall.castShadow = true;
    const mandapRoof1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.65, 10.6)), roofTierMat);
    mandapRoof1.position.y = 6.1;
    const mandapRoof2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(7.2, 2.3, 4)), roofTierMat);
    mandapRoof2.rotation.y = Math.PI / 4;
    mandapRoof2.position.y = 7.55;
    const mainPts = [
      new THREE.Vector2(3.6, 0),
      new THREE.Vector2(3.4, 1.3),
      new THREE.Vector2(2.85, 2.8),
      new THREE.Vector2(2.15, 4.4),
      new THREE.Vector2(1.45, 5.8),
      new THREE.Vector2(0.82, 6.9),
      new THREE.Vector2(1.12, 7.25),
      new THREE.Vector2(0.42, 7.75),
      new THREE.Vector2(0.06, 8.3),
    ];
    const mainSpire = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(mainPts, 12)), carvedStoneMat);
    mainSpire.position.y = 7.4;
    mainSpire.castShadow = true;
    const tKalash = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 12, 10)), kalashGoldMat);
    tKalash.position.y = 15.65;
    const tPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 1.8, 6)), kalashGoldMat);
    tPole.position.y = 16.5;
    const tFlag = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.1, 0.65)), flagMat);
    tFlag.position.set(0.55, 16.95, 0);
    templeGroup.add(plinth1, plinth2, sanctumHall, mandapRoof1, mandapRoof2, mainSpire, tKalash, tPole, tFlag);
    group.add(templeGroup);
    buildings.push({ x: 11, z: -11, w: 13.8, d: 12.8, h: 16.0, color: '#b48b57' });
  } else if (cityId === 'ahmedabad') {
    // Ahmedabad: Teen Darwaza Triple Arch (-14, -4) + Adalaj Stepped Courtyard Pool (14, -6)
    const darwazaGroup = new THREE.Group();
    darwazaGroup.position.set(-14, 0, -4);
    const sandstoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc99c68, roughness: 0.78 }));
    const carvedTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b6b3e, roughness: 0.82 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.85, roughness: 0.25 }));
    for (const px of [-2.4, -0.8, 0.8, 2.4]) {
      const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 4.8, 1.8)), sandstoneMat);
      pier.position.set(px, 2.4, 0);
      pier.castShadow = true;
      darwazaGroup.add(pier);
    }
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 1.35, 2.0)), sandstoneMat);
    lintel.position.set(0, 5.4, 0);
    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 0.35, 2.4)), carvedTrimMat);
    cornice.position.set(0, 6.2, 0);
    const chhatri = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.8, 0.95, 1.2, 8)), sandstoneMat);
    chhatri.position.set(0, 6.9, 0);
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.82, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), goldMat);
    dome.position.set(0, 7.5, 0);
    darwazaGroup.add(lintel, cornice, chhatri, dome);
    group.add(darwazaGroup);
    buildings.push({ x: -14, z: -4, w: 6.2, d: 2.6, h: 7.8, color: '#c99c68' });

    // Adalaj Vav Stepped Courtyard Tank
    const vavGrp = new THREE.Group();
    vavGrp.position.set(14, 0, -6);
    const vavRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 0.6, 14)), carvedTrimMat);
    vavRim.position.y = 0.3;
    const vavWater = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11, 9.5)), pondWaterMat);
    vavWater.rotation.x = -Math.PI / 2;
    vavWater.position.y = 0.62;
    vavGrp.add(vavRim, vavWater);
    for (const px of [-6.5, 6.5]) {
      for (const pz of [-5.2, 5.2]) {
        const pavilion = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.75, 3.2, 8)), sandstoneMat);
        pavilion.position.set(px, 2.1, pz);
        const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.1, 1.0, 8)), domeRoofMat);
        cap.position.set(px, 4.1, pz);
        vavGrp.add(pavilion, cap);
      }
    }
    group.add(vavGrp);
    roads.push({ x: 14, z: -6, w: 15, d: 13, kind: 'pond' });
    buildings.push({ x: 14, z: -6, w: 15.5, d: 13.5, h: 1.8, color: '#c99c68' });
  } else if (cityId === 'kochi') {
    // Kochi: Santa Cruz Twin-Spire Basilica (-6, -14) + Fort Kochi Clock Tower (10, -14)
    const basilica = new THREE.Group();
    basilica.position.set(-6, 0, -14);
    const limeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xefebe0, roughness: 0.7 }));
    const blueTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 }));
    const nave = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 6.4, 11.2)), limeMat);
    nave.position.y = 3.2;
    nave.castShadow = true;
    const gableRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(7.2, 3.2, 4)), tileRoofMat);
    gableRoof.rotation.y = Math.PI / 4;
    gableRoof.position.y = 7.9;
    basilica.add(nave, gableRoof);
    for (const sx of [-2.9, 2.9]) {
      const spireBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 9.2, 2.1)), limeMat);
      spireBase.position.set(sx, 4.6, 5.0);
      spireBase.castShadow = true;
      const spireCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.35, 3.6, 8)), blueTrimMat);
      spireCap.position.set(sx, 11.0, 5.0);
      basilica.add(spireBase, spireCap);
    }
    group.add(basilica);
    buildings.push({ x: -6, z: -14, w: 8.8, d: 11.4, h: 12.5, color: '#e5e0d2' });

    const towerGroup = new THREE.Group();
    towerGroup.position.set(10, 0, -14);
    const dialMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: 0xd99b38, emissiveIntensity: 0.45 }),
    );
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.65, 3.6)), tileRoofMat);
    plinth.position.y = 0.325;
    const shaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 5.4, 2.6)), limeMat);
    shaft.position.y = 3.3;
    shaft.castShadow = true;
    const clockFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 2.7, 16)), dialMat);
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.y = 4.8;
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.35, 2.2, 4)), tileRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 7.1;
    towerGroup.add(plinth, shaft, clockFace, roof);
    group.add(towerGroup);
    buildings.push({ x: 10, z: -14, w: 3.6, d: 3.6, h: 8.2, color: '#a64832' });
  } else if (cityId === 'delhi') {
    // New Delhi: Circular Connaught Place Ring Road + Green Charbagh Lawns + India Gate (0, 4) + Rashtrapati Dome (0, -11)
    const cpLawn = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(19.5, 32)), lawnMat);
    cpLawn.rotation.x = -Math.PI / 2;
    cpLawn.position.set(0, 0.018, 0);
    const cpRingRoad = new THREE.Mesh(trackGeo(new THREE.RingGeometry(19.5, 27.5, 36)), roadMat);
    cpRingRoad.rotation.x = -Math.PI / 2;
    cpRingRoad.position.set(0, 0.03, 0);
    group.add(cpLawn, cpRingRoad);
    roads.push({ x: 0, z: 0, w: 54, d: 54, kind: 'plaza' });
    roads.push({ x: 0, z: 0, w: 37, d: 37, kind: 'lawn' });

    // India Gate Triumphal Arch (0, 4)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 4);
    const buffStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9a374, roughness: 0.78 }));
    const redTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f4335, roughness: 0.82 }));
    const flameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff7b1c, emissiveIntensity: 2.2 }),
    );
    const stepBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 0.5, 3.4)), redTrimMat);
    stepBase.position.y = 0.25;
    for (const sx of [-1.85, 1.85]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 5.8, 2.2)), buffStoneMat);
      leg.position.set(sx, 3.4, 0);
      leg.castShadow = true;
      gateGroup.add(leg);
    }
    const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 1.85, 2.35)), buffStoneMat);
    crown.position.set(0, 7.2, 0);
    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.1, 0.38, 2.65)), redTrimMat);
    cornice.position.set(0, 8.25, 0);
    const canopyDome = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.7, 1.7)), redTrimMat);
    canopyDome.position.set(0, 8.7, 0);
    const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.7, 10)), flameMat);
    flame.position.set(0, 1.15, 0);
    gateGroup.add(stepBase, crown, cornice, canopyDome, flame);
    group.add(gateGroup);
    buildings.push({ x: 0, z: 4, w: 6.6, d: 3.4, h: 9.0, color: '#c9a374' });

    // Rashtrapati-style Red Sandstone Copper Dome Hall (0, -11)
    const bhavan = new THREE.Group();
    bhavan.position.set(0, 0, -11);
    const copperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6b5c, roughness: 0.48, metalness: 0.45 }));
    const hallBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.5, 4.8, 8.2)), buffStoneMat);
    hallBody.position.y = 2.4;
    hallBody.castShadow = true;
    const redPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.5, 0.7, 9.2)), redTrimMat);
    redPlinth.position.y = 0.35;
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.1, 3.4, 2.6, 16)), redTrimMat);
    drum.position.y = 6.1;
    const cDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(3.05, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      copperMat,
    );
    cDome.position.y = 7.3;
    bhavan.add(redPlinth, hallBody, drum, cDome);
    group.add(bhavan);
    buildings.push({ x: 0, z: -11, w: 14.2, d: 9.0, h: 10.2, color: '#9c4534' });
  } else if (cityId === 'chennai') {
    // Chennai: Indo-Saracenic Red-Brick Clock Tower Palace (15, -6) + Dravidian Gopuram (-9, -6)
    const palace = new THREE.Group();
    palace.position.set(15, 0, -6);
    const brickMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa64133, roughness: 0.76 }));
    const creamStone = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1eadb, roughness: 0.65 }));
    const mainHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.0, 7.2, 9.6)), brickMat);
    mainHall.position.y = 3.6;
    mainHall.castShadow = true;
    const trimBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.4, 0.7, 10.0)), creamStone);
    trimBand.position.y = 4.2;
    const clockTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 15.2, 3.6)), brickMat);
    clockTower.position.set(0, 7.6, 2.4);
    clockTower.castShadow = true;
    const towerCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.9, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)), creamStone);
    towerCap.position.set(0, 15.6, 2.4);
    palace.add(mainHall, trimBand, clockTower, towerCap);
    for (const dx of [-4.6, 4.6]) {
      const sideDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)), creamStone);
      sideDome.position.set(dx, 7.5, 0);
      palace.add(sideDome);
    }
    group.add(palace);
    buildings.push({ x: 15, z: -6, w: 13.4, d: 10.0, h: 17.5, color: '#a64133' });

    // Mylapore Colorful Dravidian Gopuram (-9, -6)
    const gopuramGroup = new THREE.Group();
    gopuramGroup.position.set(-9, 0, -6);
    const graniteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8e7c68, roughness: 0.84 }));
    const ochreTierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd98736, roughness: 0.72 }));
    const coralTierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc44d3b, roughness: 0.74 }));
    const tealTierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26756b, roughness: 0.72 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.88, roughness: 0.22 }));
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 0.7, 3.4)), graniteMat);
    plinth.position.y = 0.35;
    gopuramGroup.add(plinth);
    for (const sx of [-1.85, 1.85]) {
      const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 2.8, 2.6)), graniteMat);
      pier.position.set(sx, 2.1, 0);
      gopuramGroup.add(pier);
    }
    const gopuramTiers: [number, number, number, THREE.Material][] = [
      [5.4, 2.4, 1.35, ochreTierMat],
      [4.5, 2.0, 1.25, coralTierMat],
      [3.6, 1.65, 1.2, tealTierMat],
      [2.7, 1.3, 1.15, ochreTierMat],
    ];
    let gy = 3.5;
    for (const [tw, td, th, tMat] of gopuramTiers) {
      const tier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw, th, td)), tMat);
      tier.position.y = gy + th * 0.5;
      gopuramGroup.add(tier);
      gy += th;
    }
    const salaCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 2.7, 10)), coralTierMat);
    salaCrown.rotation.z = Math.PI / 2;
    salaCrown.position.y = gy + 0.55;
    gopuramGroup.add(salaCrown);
    for (const kx of [-0.9, 0, 0.9]) {
      const kalash = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.55, 8)), goldMat);
      kalash.position.set(kx, gy + 1.35, 0);
      gopuramGroup.add(kalash);
    }
    group.add(gopuramGroup);
    buildings.push({ x: -9, z: -6, w: 6.4, d: 3.6, h: 10.2, color: '#d98736' });
  } else {
    // Thiruvananthapuram: Padmanabhaswamy Golden Gopuram (-14, -11) + Padmatheertham Sacred Temple Pond (5, -11)
    const padmaGroup = new THREE.Group();
    padmaGroup.position.set(-14, 0, -11);
    const travStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c8263, roughness: 0.82 }));
    const gildedTierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd49b38, roughness: 0.52, metalness: 0.42 }));
    const pureGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf7cf56,
        metalness: 0.9,
        roughness: 0.18,
        emissive: 0x5c3e08,
        emissiveIntensity: 0.3,
      }),
    );
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.75, 3.6)), travStoneMat);
    base.position.y = 0.375;
    padmaGroup.add(base);
    for (const sx of [-1.95, 1.95]) {
      const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 2.7, 2.7)), travStoneMat);
      pillar.position.set(sx, 2.1, 0);
      padmaGroup.add(pillar);
    }
    const eave = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 0.35, 3.4)), tileRoofMat);
    eave.position.y = 3.55;
    padmaGroup.add(eave);
    const padmaTiers: [number, number, number][] = [
      [5.4, 2.3, 1.3],
      [4.55, 1.95, 1.2],
      [3.7, 1.6, 1.15],
      [2.9, 1.3, 1.1],
      [2.15, 1.05, 1.0],
    ];
    let py = 3.7;
    for (const [tw, td, th] of padmaTiers) {
      const tier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw, th, td)), gildedTierMat);
      tier.position.y = py + th * 0.5;
      padmaGroup.add(tier);
      py += th;
    }
    const barrelRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 10)), pureGoldMat);
    barrelRoof.rotation.z = Math.PI / 2;
    barrelRoof.position.y = py + 0.45;
    padmaGroup.add(barrelRoof);
    for (const kx of [-0.75, -0.25, 0.25, 0.75]) {
      const kalasam = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.52, 8)), pureGoldMat);
      kalasam.position.set(kx, py + 1.2, 0);
      padmaGroup.add(kalasam);
    }
    group.add(padmaGroup);
    buildings.push({ x: -14, z: -11, w: 6.6, d: 3.8, h: 11.2, color: '#d49b38' });

    // Padmatheertham Sacred Temple Pond (5, -11)
    const pondGrp = new THREE.Group();
    pondGrp.position.set(5, 0, -11);
    const lateriteStepMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f4332, roughness: 0.86 }));
    const pondRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15, 0.55, 13)), lateriteStepMat);
    pondRim.position.y = 0.275;
    const pondPool = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.6, 9.6)), pondWaterMat);
    pondPool.rotation.x = -Math.PI / 2;
    pondPool.position.y = 0.57;
    const mandapam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.1, 2.6)), travStoneMat);
    mandapam.position.y = 1.4;
    const mRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.3, 1.4, 4)), tileRoofMat);
    mRoof.rotation.y = Math.PI / 4;
    mRoof.position.y = 3.1;
    pondGrp.add(pondRim, pondPool, mandapam, mRoof);
    group.add(pondGrp);
    roads.push({ x: 5, z: -11, w: 14.5, d: 12.5, kind: 'pond' });
    buildings.push({ x: 5, z: -11, w: 14.5, d: 12.5, h: 1.5, color: '#145a55' });
  }

  // Outer Perimeter Urban Skyline Buildings (North & West walls kept; East opened for International Airport!)
  const perimeterCoords: [number, number, number, number, number][] = [];
  for (let p = -120; p <= 240; p += 30) {
    perimeterCoords.push([p, -124, 24, 16, isKeralaCity ? 9 + Math.abs(p % 6) : 20 + Math.abs(p % 14)]);
  }
  for (let p = -120; p <= 120; p += 30) {
    perimeterCoords.push([-124, p, 16, 24, isKeralaCity ? 9 + Math.abs((p + 5) % 6) : 20 + Math.abs((p + 5) % 16)]);
  }
  for (const [px, pz, pw, pd, ph] of perimeterCoords) {
    batchDummy.position.set(px, ph * 0.5, pz);
    batchDummy.rotation.set(0, 0, 0);
    batchDummy.scale.set(pw, ph, pd);
    batchDummy.updateMatrix();
    facadeBuckets[bIndex % facadeMaterials.length].push(batchDummy.matrix.clone());
    if (isKeralaCity) {
      batchDummy.position.set(px, ph + 1.5, pz);
      batchDummy.rotation.set(0, Math.PI / 4, 0);
      batchDummy.scale.set(pw * 0.78, 2.8, pd * 0.78);
      batchDummy.updateMatrix();
      tiledRoofMatrices.push(batchDummy.matrix.clone());
    }
    buildings.push({ x: px, z: pz, w: pw, d: pd, h: ph, color: '#53514b' });
    bIndex++;
  }

  // 4A. EXPANDED MULTI-KILOMETER METROPOLIS DISTRICTS (Instanced High-Rises, Mid-Rises & Suburban Blocks)
  {
    const metroCols: [number, number][] = [];
    for (let i = 0; i < roadCoordsX.length - 1; i++) {
      metroCols.push([roadCoordsX[i], roadCoordsX[i + 1]]);
    }
    metroCols.push([worldMinX + 12, roadCoordsX[0]]);
    metroCols.push([roadCoordsX[roadCoordsX.length - 1], worldMaxX - 12]);

    const metroRows: [number, number][] = [];
    for (let j = 0; j < roadCoordsZ.length - 1; j++) {
      metroRows.push([roadCoordsZ[j], roadCoordsZ[j + 1]]);
    }
    metroRows.push([worldMinZ + 12, roadCoordsZ[0]]);

    const cityTowerColors: Record<CityId, string[]> = {
      mumbai: ['#4b5563', '#64748b', '#5c5952', '#3f4a59'],
      ahmedabad: ['#8c6d53', '#78624d', '#94785b', '#665b50'],
      kochi: ['#6f5e53', '#7e6656', '#615d55', '#875c48'],
      delhi: ['#7c5347', '#6c5a52', '#876355', '#554d47'],
      chennai: ['#76695d', '#5c6670', '#856e58', '#685f57'],
      thiruvananthapuram: ['#6e6052', '#7a5848', '#5e6354', '#876550'],
    };
    const outerPalette = cityTowerColors[cityId];

    for (let ci = 0; ci < metroCols.length; ci++) {
      const [x0, x1] = metroCols[ci];
      const spanW = x1 - x0;
      if (spanW < 36) continue;
      const midX = (x0 + x1) * 0.5;

      for (let ri = 0; ri < metroRows.length; ri++) {
        const [z0, z1] = metroRows[ri];
        const spanD = z1 - z0;
        if (spanD < 36) continue;
        const midZ = (z0 + z1) * 0.5;

        // Skip downtown core & international airport runway/apron corridor
        if (midX > -135 && midX < 270 && midZ > -135 && midZ < 120) continue;
        if (midX > 98 && midX < 272 && midZ > -565 && midZ < 120) continue;

        const lotOffsets: [number, number][] = [
          [-spanW * 0.24, -spanD * 0.24],
          [spanW * 0.24, -spanD * 0.24],
          [-spanW * 0.24, spanD * 0.24],
          [spanW * 0.24, spanD * 0.24],
        ];
        const maxSubW = Math.min(46, spanW * 0.34);
        const maxSubD = Math.min(46, spanD * 0.34);

        for (let li = 0; li < lotOffsets.length; li++) {
          // Leave occasional open courtyards / parks for realistic skyline breathing room
          if ((ci * 7 + ri * 11 + li * 3) % 7 === 0) continue;
          const [ox, oz] = lotOffsets[li];
          const cx = midX + ox;
          const cz = midZ + oz;

          // Keep clear of all avenues & outer perimeter bounds
          if (cx < worldMinX + 22 || cx > worldMaxX - 22 || cz < worldMinZ + 22 || cz > 92) continue;
          if (cx > 102 && cx < 268 && cz > -555) continue;

          const seed = Math.abs(ci * 31 + ri * 17 + li * 13);
          const w = Math.max(16, maxSubW * (0.68 + ((seed % 5) * 0.06)));
          const d = Math.max(16, maxSubD * (0.68 + (((seed >> 2) % 5) * 0.06)));

          // Landmark skyscrapers closer to downtown & coastal corridors; lower density toward deep suburbs
          const radial = Math.hypot(cx, cz);
          const tallFactor = radial < 580 ? 1.35 : radial < 900 ? 1.05 : 0.82;
          const baseH = isKeralaCity
            ? 12 + (seed % 16)
            : cityId === 'mumbai' || cityId === 'delhi'
              ? 20 + (seed % 42)
              : 16 + (seed % 28);
          const h = Math.round(baseH * tallFactor);

          batchDummy.position.set(cx, h * 0.5, cz);
          batchDummy.rotation.set(0, 0, 0);
          batchDummy.scale.set(w, h, d);
          batchDummy.updateMatrix();
          facadeBuckets[bIndex % facadeMaterials.length].push(batchDummy.matrix.clone());

          batchDummy.position.set(cx, h + 0.35, cz);
          batchDummy.rotation.set(0, 0, 0);
          batchDummy.scale.set(w + 0.6, 0.7, d + 0.6);
          batchDummy.updateMatrix();
          concreteRimMatrices.push(batchDummy.matrix.clone());

          if (isKeralaCity && h < 26) {
            batchDummy.position.set(cx, h + 1.8, cz);
            batchDummy.rotation.set(0, Math.PI / 4, 0);
            batchDummy.scale.set(w * 0.76, 3.2, d * 0.76);
            batchDummy.updateMatrix();
            tiledRoofMatrices.push(batchDummy.matrix.clone());
          }

          buildings.push({
            x: cx,
            z: cz,
            w,
            d,
            h,
            color: outerPalette[seed % outerPalette.length],
          });
          bIndex++;
        }
      }
    }
  }

  // Flush batched city building & architectural InstancedMeshes
  facadeBuckets.forEach((mats, i) =>
    createInstancedBatch(unitBoxGeo, facadeMaterials[i], mats, true, true),
  );
  createInstancedBatch(unitBoxGeo, concreteRimMat, concreteRimMatrices, false, true);
  createInstancedBatch(trackGeo(new THREE.ConeGeometry(1, 1, 4)), tileRoofMat, tiledRoofMatrices, true);
  createInstancedBatch(
    trackGeo(new THREE.SphereGeometry(0.6, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65)),
    domeRoofMat,
    chhatriDomeMatrices,
    true,
  );
  createInstancedBatch(
    trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1, 8)),
    railMat,
    railMatrices,
  );
  createInstancedBatch(
    trackGeo(new THREE.CylinderGeometry(0.85, 0.88, 1.45, 14)),
    tankMat,
    tankMatrices,
    true,
  );
  createInstancedBatch(
    trackGeo(new THREE.SphereGeometry(0.85, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    tankMat,
    lidMatrices,
  );
  const dishPts = [
    new THREE.Vector2(0.02, 0),
    new THREE.Vector2(0.35, 0.08),
    new THREE.Vector2(0.65, 0.28),
  ];
  createInstancedBatch(trackGeo(new THREE.LatheGeometry(dishPts, 12)), dishMat, dishMatrices);
  createInstancedBatch(unitBoxGeo, shopDoorMat, shutterMatrices);
  signBuckets.forEach((mats, i) =>
    createInstancedBatch(unitBoxGeo, blockSignMaterials[i], mats),
  );
  const unitAwningGeo = trackGeo(
    new THREE.CylinderGeometry(1.1, 1.1, 1, 12, 1, true, 0, Math.PI * 0.46),
  );
  unitAwningGeo.rotateZ(Math.PI / 2);
  awningBuckets.forEach((mats, i) =>
    createInstancedBatch(unitAwningGeo, awningMaterials[i], mats, true),
  );

  // 4B. THREE FEATURED INTERACTIVE SHOPS PER CITY (Gun Shop, Car Shop, Paan Shop)
  const makeShopGroundRing = (x: number, z: number, colorHex: number) => {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.15, 1.42, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: colorHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.88,
        }),
      ),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.055, z);

    const pad = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(1.15, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        }),
      ),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.048, z);
    group.add(ring, pad);
  };

  const shopLayouts: Record<
    CityId,
    {
      gun: { x: number; z: number; ix: number; iz: number; standalone: boolean };
      car: { x: number; z: number; ix: number; iz: number; sx: number; sz: number; standalone: boolean };
      paan: { x: number; z: number; ix: number; iz: number };
    }
  > = {
    mumbai: {
      gun: { x: -11, z: -3.3, ix: -11, iz: -1.4, standalone: false },
      car: { x: 3.35, z: 10.5, ix: 1.45, iz: 10.5, sx: -2.0, sz: 2.2, standalone: false },
      paan: { x: -17.5, z: 12.2, ix: -17.5, iz: 14.9 },
    },
    ahmedabad: {
      gun: { x: -24, z: -14.0, ix: -24, iz: -11.6, standalone: true },
      car: { x: 25, z: 16.0, ix: 22.8, iz: 16.0, sx: 15.5, sz: 16.0, standalone: true },
      paan: { x: -22, z: 20.0, ix: -22, iz: 22.8 },
    },
    kochi: {
      gun: { x: -9, z: 1.5, ix: -9, iz: 3.8, standalone: true },
      car: { x: 12.5, z: 10.5, ix: 10.4, iz: 10.5, sx: 5.5, sz: 10.5, standalone: true },
      paan: { x: -10.5, z: 14.5, ix: -10.5, iz: 17.2 },
    },
    delhi: {
      gun: { x: -24, z: -22.0, ix: -24, iz: -19.5, standalone: true },
      car: { x: 24, z: 22.0, ix: 21.8, iz: 22.0, sx: 16.5, sz: 24.5, standalone: true },
      paan: { x: -23, z: 22.0, ix: -23, iz: 24.8 },
    },
    chennai: {
      gun: { x: -9, z: 10.0, ix: -9, iz: 12.6, standalone: true },
      car: { x: 20, z: 18.0, ix: 17.8, iz: 18.0, sx: 11.5, sz: 18.0, standalone: true },
      paan: { x: -11, z: 24.0, ix: -11, iz: 26.8 },
    },
    thiruvananthapuram: {
      gun: { x: -17, z: 3.0, ix: -17, iz: 5.6, standalone: true },
      car: { x: 10, z: 9.5, ix: 7.8, iz: 9.5, sx: 2.0, sz: 9.5, standalone: true },
      paan: { x: -19, z: 13.5, ix: -19, iz: 16.2 },
    },
  };
  const sLayout = shopLayouts[cityId];

  // (1) GUN SHOP — facing +Z
  {
    const { x: gx, z: gz, ix: interactX, iz: interactZ, standalone } = sLayout.gun;
    const gunShopGroup = new THREE.Group();
    gunShopGroup.position.set(gx, 0, gz);

    const darkSteel = trackMat(new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.45, metalness: 0.7 }));
    const counterWood = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f301b, roughness: 0.72 }));
    const gunSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.gunShopSign,
        emissive: 0x552208,
        emissiveMap: textures.gunShopSign,
        emissiveIntensity: 0.85,
        roughness: 0.3,
      }),
    );
    signMaterials.push(gunSignMat);

    if (standalone) {
      const storeWallMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isKeralaCity ? 0xd9cdb8 : 0x5d574f,
          roughness: 0.78,
        }),
      );
      const backHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 5.2, 4.0)), storeWallMat);
      backHall.position.set(0, 2.6, -2.0);
      backHall.castShadow = true;
      backHall.receiveShadow = true;
      gunShopGroup.add(backHall);
      if (isKeralaCity) {
        const pitchedRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(5.6, 2.2, 4)), tileRoofMat);
        pitchedRoof.rotation.y = Math.PI / 4;
        pitchedRoof.position.set(0, 6.2, -2.0);
        gunShopGroup.add(pitchedRoof);
      } else {
        const parapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.45, 4.4)), concreteRimMat);
        parapet.position.set(0, 5.4, -2.0);
        gunShopGroup.add(parapet);
      }
      buildings.push({ x: gx, z: gz - 2.0, w: 7.0, d: 4.3, h: 5.6, color: '#785a3a' });
    }

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 3.6, 0.6)), darkSteel);
    frame.position.set(0, 1.8, 0);
    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 1.05, 0.85)), counterWood);
    counter.position.set(0, 0.52, 0.55);
    const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.9, 1.65, 0.2)), gunSignMat);
    signBoard.position.set(0, 4.3, 0.2);

    const awningGeo = trackGeo(new THREE.CylinderGeometry(1.05, 1.05, 6.8, 12, 1, true, 0, Math.PI * 0.46));
    awningGeo.rotateZ(Math.PI / 2);
    const awning = new THREE.Mesh(
      awningGeo,
      trackMat(new THREE.MeshStandardMaterial({ map: textures.awningStripes[1], roughness: 0.8, side: THREE.DoubleSide })),
    );
    awning.position.set(0, 2.55, 0.2);

    const rackBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8)), darkSteel);
    rackBar.rotation.z = Math.PI / 2;
    rackBar.position.set(0, 2.1, 0.35);

    gunShopGroup.add(frame, counter, signBoard, awning, rackBar);
    group.add(gunShopGroup);

    makeShopGroundRing(interactX, interactZ, 0xf59e0b);
    const gunNames: Record<CityId, string> = {
      mumbai: 'Sharma Gun House',
      ahmedabad: 'Patel Arms House',
      kochi: 'Fort Arms Cochin',
      delhi: 'Capital Gun House',
      chennai: 'Marina Arms & Defence',
      thiruvananthapuram: 'Travancore Arms House',
    };
    shops.push({
      kind: 'gun',
      name: gunNames[cityId],
      subtitle: 'Weapons, Ammo & Kevlar Armor',
      x: gx,
      z: gz,
      interactX,
      interactZ,
      interactRadius: 3.6,
    });
  }

  // (2) CAR SHOP — facing -X
  {
    const { x: cx, z: cz, ix: interactX, iz: interactZ, sx: spawnX, sz: spawnZ, standalone } = sLayout.car;
    const carShopGroup = new THREE.Group();
    carShopGroup.position.set(cx, 0, cz);
    carShopGroup.rotation.y = -Math.PI / 2;

    const showroomMetal = trackMat(new THREE.MeshStandardMaterial({ color: 0x162433, roughness: 0.35, metalness: 0.65 }));
    const glassShowcase = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x7bc8f6, transparent: true, opacity: 0.38, roughness: 0.1 }),
    );
    const carSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.carShopSign,
        emissive: 0x0b3558,
        emissiveMap: textures.carShopSign,
        emissiveIntensity: 0.85,
        roughness: 0.3,
      }),
    );
    signMaterials.push(carSignMat);

    if (standalone) {
      const showroomWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x293548, roughness: 0.55, metalness: 0.25 }));
      const showroomHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 5.4, 4.8)), showroomWallMat);
      showroomHall.position.set(0, 2.7, -2.4);
      showroomHall.castShadow = true;
      showroomHall.receiveShadow = true;
      carShopGroup.add(showroomHall);
      if (isKeralaCity) {
        const kRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(6.1, 2.3, 4)), tileRoofMat);
        kRoof.rotation.y = Math.PI / 4;
        kRoof.position.set(0, 6.5, -2.4);
        carShopGroup.add(kRoof);
      }
      buildings.push({ x: cx + 2.4, z: cz, w: 5.1, d: 7.4, h: 5.8, color: '#293548' });
    }

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 3.8, 0.55)), showroomMetal);
    frame.position.set(0, 1.9, 0);
    const glassBay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 2.8, 0.15)), glassShowcase);
    glassBay.position.set(0, 1.5, 0.35);
    const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.0, 0.8)), showroomMetal);
    desk.position.set(0, 0.5, 0.72);
    const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.4, 1.7, 0.22)), carSignMat);
    signBoard.position.set(0, 4.45, 0.2);

    const canopyGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 7.2, 12, 1, true, 0, Math.PI * 0.45));
    canopyGeo.rotateZ(Math.PI / 2);
    const canopy = new THREE.Mesh(
      canopyGeo,
      trackMat(new THREE.MeshStandardMaterial({ map: textures.awningStripes[0], roughness: 0.78, side: THREE.DoubleSide })),
    );
    canopy.position.set(0, 2.75, 0.25);

    carShopGroup.add(frame, glassBay, desk, signBoard, canopy);
    group.add(carShopGroup);

    makeShopGroundRing(interactX, interactZ, 0x38bdf8);

    const bayPad = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.9, 2.1, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.42,
        }),
      ),
    );
    bayPad.rotation.x = -Math.PI / 2;
    bayPad.position.set(spawnX, 0.045, spawnZ);
    group.add(bayPad);

    const carNames: Record<CityId, string> = {
      mumbai: 'Bombay Motors Showroom',
      ahmedabad: 'Sabarmati Motors',
      kochi: 'Malabar Motors Kochi',
      delhi: 'Delhi Motors CP',
      chennai: 'Madras Motors Anna Salai',
      thiruvananthapuram: 'Kowdiar Motors Kerala',
    };
    shops.push({
      kind: 'car',
      name: carNames[cityId],
      subtitle: 'Buy Indian Rides & Full Repairs',
      x: cx,
      z: cz,
      interactX,
      interactZ,
      interactRadius: 3.6,
      spawnX,
      spawnZ,
      spawnYaw: Math.PI,
    });
  }

  // (3) PAAN SHOP — Roadside Kiosk for HEALING ONLY (Never Revive!)
  {
    const { x: px, z: pz, ix: interactX, iz: interactZ } = sLayout.paan;
    const paanGroup = new THREE.Group();
    paanGroup.position.set(px, 0, pz);

    const greenBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.6 }));
    const steelCounterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 }));
    const jarGlassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.2, transparent: true, opacity: 0.78 }));
    const lanternMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0x4ade80, emissiveIntensity: 1.8 }),
    );
    const paanSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.paanShopSign,
        emissive: 0x0b3a1e,
        emissiveMap: textures.paanShopSign,
        emissiveIntensity: 0.85,
        roughness: 0.35,
      }),
    );
    signMaterials.push(paanSignMat);

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 1.05, 2.1)), greenBodyMat);
    base.position.set(0, 0.525, 0);
    base.castShadow = true;
    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.12, 1.0)), steelCounterMat);
    counter.position.set(0, 1.08, 0.65);

    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 1.65, 0.16)), greenBodyMat);
    backWall.position.set(0, 1.88, -0.96);
    [-1.42, 1.42].forEach((sx) => {
      const sidePillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.75, 10)), steelCounterMat);
      sidePillar.position.set(sx, 1.9, 0.95);
      paanGroup.add(sidePillar);
    });

    const roofGeo = trackGeo(new THREE.CylinderGeometry(1.3, 1.3, 3.3, 14, 1, false, -Math.PI * 0.35, Math.PI * 0.7));
    roofGeo.rotateZ(Math.PI / 2);
    const roof = new THREE.Mesh(
      roofGeo,
      trackMat(new THREE.MeshStandardMaterial({ map: textures.awningStripes[2], roughness: 0.78, side: THREE.DoubleSide })),
    );
    roof.position.set(0, 1.8, 0.1);
    roof.castShadow = true;

    const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.96, 0.15)), paanSignMat);
    signBoard.position.set(0, 3.25, 1.05);

    [-0.75, -0.25, 0.25, 0.75].forEach((jx) => {
      const jar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.28, 10)), jarGlassMat);
      jar.position.set(jx, 1.28, 0.68);
      paanGroup.add(jar);
    });
    const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 10)), lanternMat);
    lantern.position.set(0, 2.48, 0.95);

    paanGroup.add(base, counter, backWall, roof, signBoard, lantern);
    group.add(paanGroup);

    buildings.push({ x: px, z: pz, w: 3.0, d: 2.3, h: 3.6, color: '#14532d' });
    makeShopGroundRing(interactX, interactZ, 0x4ade80);
    const paanNames: Record<CityId, string> = {
      mumbai: 'Banarasi Paan Bhandar',
      ahmedabad: 'Amdavadi Paan Darbar',
      kochi: 'Kochi Betel & Paan',
      delhi: 'Chandni Paan Bhandar',
      chennai: 'Mylapore Betel & Paan',
      thiruvananthapuram: 'Chalai Paan Bhandar',
    };
    shops.push({
      kind: 'paan',
      name: paanNames[cityId],
      subtitle: 'Fresh Paan to Heal HP (Alive Only)',
      x: px,
      z: pz,
      interactX,
      interactZ,
      interactRadius: 3.5,
    });
  }

  // (4) TWO NEO-CLASSICAL RESERVE BANK BRANCHES (Placed cleanly in city-specific blocks)
  {
    const bankNames: Record<CityId, string> = {
      mumbai: 'Reserve Bank of Bombay',
      ahmedabad: 'Sabarmati State Bank',
      kochi: 'Travancore Cochin Bank',
      delhi: 'Reserve Bank of India',
      chennai: 'Madras Presidency Bank',
      thiruvananthapuram: 'State Bank of Travancore',
    };
    const marbleWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xddd4be, roughness: 0.62, metalness: 0.05 }));
    const granitePlinthMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b515c, roughness: 0.78 }));
    const bronzeTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc59338, roughness: 0.28, metalness: 0.85 }));
    const vaultSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.9 }));
    const bankGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x16384d,
        emissive: 0x265a44,
        emissiveIntensity: 0.45,
        roughness: 0.08,
        metalness: 0.2,
        clearcoat: 1.0,
      }),
    );
    const atmScreenMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.9 }),
    );
    const bankSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.bankSign,
        emissive: 0x4f3d12,
        emissiveMap: textures.bankSign,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      }),
    );
    signMaterials.push(bankSignMat);

    for (const branch of resolvedBankBranches) {
      const bankGrp = new THREE.Group();
      bankGrp.position.set(branch.x, 0, branch.z);

      const podium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 0.75, 14.2)), granitePlinthMat);
      podium.position.set(0, 0.375, 0);
      podium.receiveShadow = true;
      const steps = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.45, 1.3)), granitePlinthMat);
      steps.position.set(0, 0.225, 7.6);

      const hall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.8, 7.2, 12.2)), marbleWallMat);
      hall.position.set(0, 4.35, -0.4);
      hall.castShadow = true;
      hall.receiveShadow = true;

      const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.8, 0.55, 13.4)), bronzeTrimMat);
      cornice.position.set(0, 8.15, -0.4);
      cornice.castShadow = true;

      const lobbyGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 4.4, 0.35)), bankGlassMat);
      lobbyGlass.position.set(0, 2.95, 5.75);

      for (const colX of [-4.6, -2.1, 2.1, 4.6]) {
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 6.9, 12)), marbleWallMat);
        col.position.set(colX, 4.2, 6.45);
        col.castShadow = true;
        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.35, 0.95)), bronzeTrimMat);
        cap.position.set(colX, 7.72, 6.45);
        bankGrp.add(col, cap);
      }

      const pediment = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.6, 5.6, 2.2, 3)), marbleWallMat);
      pediment.rotation.set(Math.PI / 2, Math.PI / 6, 0);
      pediment.scale.set(1.15, 1, 0.42);
      pediment.position.set(0, 8.95, 6.2);
      pediment.castShadow = true;

      const domeDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.5, 1.3, 16)), marbleWallMat);
      domeDrum.position.set(0, 9.0, -0.6);
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(3.05, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        bronzeTrimMat,
      );
      dome.position.set(0, 9.6, -0.6);
      const finial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 1.2, 8)), bronzeTrimMat);
      finial.position.set(0, 12.9, -0.6);

      const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 2.1, 0.25)), bankSignMat);
      signBoard.position.set(0, 6.45, 6.85);

      const vaultFrame = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 0.35, 18)), vaultSteelMat);
      vaultFrame.rotation.z = Math.PI / 2;
      vaultFrame.position.set(-7.0, 2.75, -0.4);
      const vaultWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.65, 0.1, 8, 16)), bronzeTrimMat);
      vaultWheel.rotation.y = Math.PI / 2;
      vaultWheel.position.set(-7.22, 2.75, -0.4);

      const atmBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.1, 0.85)), granitePlinthMat);
      atmBox.position.set(5.8, 1.4, 6.2);
      const atmScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.48)), atmScreenMat);
      atmScreen.position.set(5.8, 1.55, 6.64);

      bankGrp.add(
        podium,
        steps,
        hall,
        cornice,
        lobbyGlass,
        pediment,
        domeDrum,
        dome,
        finial,
        signBoard,
        vaultFrame,
        vaultWheel,
        atmBox,
        atmScreen,
      );
      group.add(bankGrp);

      buildings.push({ x: branch.x, z: branch.z, w: 15.4, d: 14.4, h: 11.2, color: '#d8ceb8' });

      const interactX = branch.x;
      const interactZ = branch.z + 10.4;
      makeShopGroundRing(interactX, interactZ, 0xfacc15);
      shops.push({
        kind: 'bank',
        name: `${bankNames[cityId]} (${branch.branchLabel})`,
        subtitle: 'Safe Vault · +2% Interest · Loans · Heist',
        x: branch.x,
        z: branch.z,
        interactX,
        interactZ,
        interactRadius: 3.8,
      });
    }
  }

  // 5. Instanced Tropical Coconut Palms (Kochi, Chennai, Thiruvananthapuram) vs Neem/Banyan Shade Trees (Mumbai, Ahmedabad, Delhi)
  const isTreeSafe = (tx: number, tz: number) => {
    for (const rx of roadCoordsX) {
      if (Math.abs(tx - rx) < 8.1) return false;
    }
    for (const rz of roadCoordsZ) {
      if (Math.abs(tz - rz) < 8.1) return false;
    }
    if (tx > 110 && tx < 258 && tz > -555) return false;
    if (cityId === 'delhi' && Math.hypot(tx, tz) < 29.5) return false;
    for (const b of buildings) {
      if (Math.abs(tx - b.x) < b.w * 0.5 + 1.8 && Math.abs(tz - b.z) < b.d * 0.5 + 1.8) {
        return false;
      }
    }
    for (const s of shops) {
      if (Math.hypot(tx - s.interactX, tz - s.interactZ) < 3.6) return false;
    }
    return true;
  };

  const rawTreeCandidates: [number, number][] = [];
  const blockCentersX = [
    (coreRoadCoordsX[0] + coreRoadCoordsX[1]) * 0.5,
    (coreRoadCoordsX[1] + coreRoadCoordsX[2]) * 0.5,
    (coreRoadCoordsX[2] + coreRoadCoordsX[3]) * 0.5,
  ];
  const blockCentersZ = [
    (coreRoadCoordsZ[0] + coreRoadCoordsZ[1]) * 0.5,
    (coreRoadCoordsZ[1] + coreRoadCoordsZ[2]) * 0.5,
    (coreRoadCoordsZ[2] + coreRoadCoordsZ[3]) * 0.5,
  ];
  for (const bxMid of blockCentersX) {
    rawTreeCandidates.push([bxMid - 11, 113.2], [bxMid, 114.6], [bxMid + 11, 113.2]);
  }
  for (const rx of [coreRoadCoordsX[1], coreRoadCoordsX[2]]) {
    for (const bzMid of blockCentersZ) {
      rawTreeCandidates.push([rx - 9.0, bzMid], [rx + 9.0, bzMid]);
    }
  }
  if (cityId === 'delhi') {
    // Circular avenue trees framing Connaught Place outer ring
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4 + 0.2;
      rawTreeCandidates.push([Math.cos(ang) * 30.2, Math.sin(ang) * 30.2]);
    }
  }
  if (cityId === 'kochi' || cityId === 'chennai' || cityId === 'thiruvananthapuram') {
    for (const kx of [-98, -72, -44, -14, 14, 44, 72, 98]) {
      rawTreeCandidates.push([kx, 115.4]);
    }
  }
  if (cityId === 'thiruvananthapuram') {
    // Extra lush palm groves across Thiruvananthapuram's green urban blocks
    for (const bxMid of blockCentersX) {
      for (const bzMid of blockCentersZ) {
        rawTreeCandidates.push([bxMid, bzMid]);
      }
    }
  }
  // Outer metro coastal promenade & suburban boulevard trees
  for (let ox = -900; ox <= 1060; ox += 85) {
    if (ox > -125 && ox < 260) continue;
    rawTreeCandidates.push([ox, 114.2]);
  }
  for (const rx of roadCoordsX) {
    if (rx >= -100 && rx <= 100) continue;
    for (let oz = -960; oz <= 20; oz += 160) {
      rawTreeCandidates.push([rx - 9.4, oz], [rx + 9.4, oz]);
    }
  }

  const treePositions = rawTreeCandidates.filter(([tx, tz]) => isTreeSafe(tx, tz));
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  if (cityId === 'kochi' || cityId === 'chennai' || cityId === 'thiruvananthapuram') {
    // Curved Coconut Palm Trunks + 6 Arching Frond Leaves
    const palmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.25, 2.2, 0.08),
      new THREE.Vector3(0.65, 4.5, 0.14),
      new THREE.Vector3(0.95, 6.6, 0.18),
    ]);
    const palmTrunkGeo = trackGeo(new THREE.TubeGeometry(palmCurve, 10, 0.19, 8, false));
    const palmTrunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.92 }));
    const frondGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.06, 2.65));
    frondGeo.translate(0, 0, 1.25);
    const frondMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6e2c, roughness: 0.78 }));

    const palmTrunkInst = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, Math.max(1, treePositions.length));
    const frondInst = new THREE.InstancedMesh(frondGeo, frondMat, Math.max(1, treePositions.length * 6));
    palmTrunkInst.castShadow = !isLowSpec;
    frondInst.castShadow = !isLowSpec;

    treePositions.forEach(([tx, tz], i) => {
      const sc = 0.88 + ((i * 13) % 28) / 100;
      const rotY = i * 1.37;
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      palmTrunkInst.setMatrixAt(i, dummy.matrix);

      const crownX = tx + Math.cos(-rotY) * 0.95 * sc - Math.sin(-rotY) * 0.18 * sc;
      const crownZ = tz + Math.sin(-rotY) * 0.95 * sc + Math.cos(-rotY) * 0.18 * sc;
      const crownY = 6.55 * sc;
      for (let f = 0; f < 6; f++) {
        const fYaw = rotY + (f * Math.PI) / 3;
        dummy.position.set(crownX, crownY, crownZ);
        dummy.rotation.set(0.38 + (f % 2) * 0.12, fYaw, 0, 'YXZ');
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        const idx = i * 6 + f;
        frondInst.setMatrixAt(idx, dummy.matrix);
        tintColor.setHSL(0.28 + (f % 2) * 0.02, 0.48, 0.25 + ((i + f) % 3) * 0.03);
        frondInst.setColorAt(idx, tintColor);
      }
    });
    palmTrunkInst.instanceMatrix.needsUpdate = true;
    frondInst.instanceMatrix.needsUpdate = true;
    if (frondInst.instanceColor) frondInst.instanceColor.needsUpdate = true;
    palmTrunkInst.computeBoundingSphere();
    frondInst.computeBoundingSphere();
    group.add(palmTrunkInst, frondInst);
  } else {
    // Inland Banyan & Neem Shade Trees
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.34, 4.6, 12));
    trunkGeo.translate(0, 2.3, 0);
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.9 }));
    const canopyGeo = trackGeo(new THREE.SphereGeometry(1.65, 14, 12));
    const canopyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: cityId === 'ahmedabad' ? 0x566936 : 0x456333,
        roughness: 0.82,
      }),
    );

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, Math.max(1, treePositions.length));
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, Math.max(1, treePositions.length * 3));
    trunkInst.castShadow = !isLowSpec;
    canopyInst.castShadow = !isLowSpec;

    const clusterOffsets: [number, number, number, number][] = [
      [0, 5.4, 0, 1.12],
      [-0.95, 4.75, 0.55, 0.86],
      [0.95, 4.85, -0.5, 0.88],
    ];

    treePositions.forEach(([tx, tz], i) => {
      const sc = 0.85 + ((i * 17) % 30) / 100;
      const rotY = i * 1.1;
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      clusterOffsets.forEach(([ox, oy, oz, cScale], cIdx) => {
        const rx = (ox * cosR - oz * sinR) * sc;
        const rz = (ox * sinR + oz * cosR) * sc;
        dummy.position.set(tx + rx, oy * sc, tz + rz);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(sc * cScale, sc * cScale * 0.82, sc * cScale);
        dummy.updateMatrix();
        const instIdx = i * 3 + cIdx;
        canopyInst.setMatrixAt(instIdx, dummy.matrix);
        tintColor.setHSL(
          cityId === 'ahmedabad' ? 0.23 + (i % 3) * 0.02 : 0.27 + (i % 3) * 0.02,
          0.34,
          0.25 + ((i + cIdx) % 4) * 0.03,
        );
        canopyInst.setColorAt(instIdx, tintColor);
      });
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    group.add(trunkInst, canopyInst);
  }

  // 6. Instanced Curved Gooseneck Sodium-Vapor Streetlights along city-specific avenues + Waterfront + Outer Expressways
  const lampPositions: [number, number, number][] = [];
  for (const rc of [coreRoadCoordsX[1], coreRoadCoordsX[2]]) {
    for (let z = -105; z <= 105; z += 35) {
      if (coreRoadCoordsZ.some((rz) => Math.abs(z - rz) < 9.5)) continue;
      lampPositions.push([rc - 8.2, z, Math.PI / 2]);
      lampPositions.push([rc + 8.2, z, -Math.PI / 2]);
    }
  }
  for (let x = -95; x <= 95; x += 28) {
    lampPositions.push([x, 117.5, Math.PI]);
  }
  // Outer Coastal Seawall & Metro Expressways lighting (batched cleanly via InstancedMesh)
  for (let x = -900; x <= 1060; x += 72) {
    if (x >= -120 && x <= 120) continue;
    lampPositions.push([x, 117.5, Math.PI]);
  }
  for (const rc of roadCoordsX) {
    if (rc >= -100 && rc <= 100) continue;
    for (let z = -980; z <= 40; z += 140) {
      if (roadCoordsZ.some((rz) => Math.abs(z - rz) < 12)) continue;
      lampPositions.push([rc - 8.2, z, Math.PI / 2]);
    }
  }
  // Airport Terminal Forecourt & Apron Floodlights
  for (const az of [-68, -26, 26, 68]) {
    lampPositions.push([120, az, Math.PI / 2]);
    lampPositions.push([184, az, -Math.PI / 2]);
  }
  const lampCoords = lampPositions.map(([lx, lz]) => ({ x: lx, z: lz }));
  const lampCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 5.2, 0),
    new THREE.Vector3(0.22, 6.05, 0),
    new THREE.Vector3(0.85, 6.18, 0),
  ]);
  const poleGeo = trackGeo(new THREE.TubeGeometry(lampCurve, 14, 0.085, 8, false));
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.5, metalness: 0.68 }));
  const bulbGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8));
  bulbGeo.rotateZ(Math.PI / 2);
  bulbGeo.translate(0.9, 6.14, 0);
  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xff9f38,
      emissiveIntensity: 2.2,
    }),
  );
  const lampHaloGeo = trackGeo(new THREE.PlaneGeometry(5.6, 5.6));
  const lampHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.lampHaloMap,
      color: 0xffbd63,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPositions.length);
  const lampHaloInst = new THREE.InstancedMesh(lampHaloGeo, lampHaloMat, lampPositions.length * 2);
  poleInst.castShadow = !isLowSpec;
  lampPositions.forEach(([lx, lz, ry], i) => {
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);
    bulbInst.setMatrixAt(i, dummy.matrix);

    const tipX = lx + 0.9 * Math.cos(ry);
    const tipZ = lz - 0.9 * Math.sin(ry);
    dummy.position.set(tipX, 6.08, tipZ);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lampHaloInst.setMatrixAt(i * 2, dummy.matrix);
    dummy.rotation.set(0, Math.PI / 2, 0);
    dummy.updateMatrix();
    lampHaloInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  lampHaloInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  lampHaloInst.computeBoundingSphere();
  group.add(poleInst, bulbInst, lampHaloInst);

  // 6B. Weathered Overhead Regional Street Banners (aligned to each city's avenues)
  {
    const yellowBannerMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.yellowBannerMap,
        emissive: 0x6b4b08,
        emissiveMap: textures.yellowBannerMap,
        emissiveIntensity: 0.62,
        roughness: 0.72,
        side: THREE.DoubleSide,
      }),
    );
    signMaterials.push(yellowBannerMat);

    const bannerPostGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 7.6, 8));
    const cableGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1, 6));
    const bannerGeo = trackGeo(new THREE.PlaneGeometry(7.4, 2.4, 6, 1));
    const bPos = bannerGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < bPos.count; i++) {
      const x = bPos.getX(i);
      const y = bPos.getY(i);
      bPos.setZ(i, Math.sin((x + 3.7) * 0.7) * 0.18 + (y < 0 ? 0.14 : 0));
    }
    bannerGeo.computeVertexNormals();

    const overheadBanners: [number, number, number, number][] = [
      ...(cityId === 'mumbai' ? ([[0, -16.5, 0, 3.6]] as [number, number, number, number][]) : []),
      [coreRoadCoordsX[1], -15, 0, 7.9],
      [coreRoadCoordsX[1], coreRoadCoordsZ[2] + 15, 0, 7.9],
      [coreRoadCoordsX[2], -15, 0, 7.9],
      [coreRoadCoordsX[2], coreRoadCoordsZ[2] + 15, 0, 7.9],
      [coreRoadCoordsX[1] * 0.5, coreRoadCoordsZ[2], Math.PI / 2, 7.9],
      [coreRoadCoordsX[2] * 0.5, coreRoadCoordsZ[1], Math.PI / 2, 7.9],
    ];
    const halfBannerGeo = trackGeo(new THREE.PlaneGeometry(5.6, 2.2, 6, 1));
    for (const [bx, bz, rotY, spanHalf] of overheadBanners) {
      const bannerGrp = new THREE.Group();
      bannerGrp.position.set(bx, 0, bz);
      bannerGrp.rotation.y = rotY;

      for (const sx of [-spanHalf, spanHalf]) {
        const post = new THREE.Mesh(bannerPostGeo, poleMat);
        post.position.set(sx, 3.8, 0);
        bannerGrp.add(post);
      }
      const cable = new THREE.Mesh(cableGeo, poleMat);
      cable.rotation.z = Math.PI / 2;
      cable.scale.set(1, spanHalf * 2, 1);
      cable.position.set(0, 7.25, 0);
      const cloth = new THREE.Mesh(spanHalf < 5 ? halfBannerGeo : bannerGeo, yellowBannerMat);
      cloth.position.set(0, 6.05, 0);
      cloth.castShadow = true;
      bannerGrp.add(cable, cloth);
      group.add(bannerGrp);
    }

    // Sidewalk-Cantilevered Street Banner near West avenue
    {
      const sideGrp = new THREE.Group();
      sideGrp.position.set(coreRoadCoordsX[1] + 8.0, 0, coreRoadCoordsZ[2] + 16.5);
      const sidePost = new THREE.Mesh(bannerPostGeo, poleMat);
      sidePost.position.set(0, 3.8, 0);
      const arm = new THREE.Mesh(cableGeo, poleMat);
      arm.rotation.z = Math.PI / 2;
      arm.scale.set(1, 4.6, 1);
      arm.position.set(2.3, 7.1, 0);
      const sideCloth = new THREE.Mesh(halfBannerGeo, yellowBannerMat);
      sideCloth.position.set(2.3, 5.9, 0);
      sideCloth.rotation.y = 0.22;
      sideGrp.add(sidePost, arm, sideCloth);
      group.add(sideGrp);
    }
  }

  // 7. Destructible Indian Street Props (Police Barricades, Chai Tapri Carts, Crates, Bollards)
  const barricadeMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.barricadeMap, roughness: 0.6, metalness: 0.25 }),
  );
  const metalLegMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.5, metalness: 0.7 }));
  const woodCrateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a613a, roughness: 0.88 }));
  const bollardMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe87b1e, roughness: 0.45 }));

  let propId = 1;
  const spawnProp = (
    kind: DestructiblePropSpec['kind'],
    px: number,
    pz: number,
    rotY = 0,
  ) => {
    // Prevent placing props inside buildings or landmarks
    for (const b of buildings) {
      if (Math.abs(px - b.x) < b.w * 0.5 + 1.1 && Math.abs(pz - b.z) < b.d * 0.5 + 1.1) {
        return;
      }
    }
    const mesh = new THREE.Group();
    let radius = 0.8;
    let halfHeight = 0.55;
    let mass = 45;

    if (kind === 'barricade') {
      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.72, 0.12)), barricadeMat);
      board.position.y = 0.76;
      board.castShadow = true;
      const legL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.05, 0.68)), metalLegMat);
      legL.position.set(-0.85, 0.52, 0);
      const legR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.05, 0.68)), metalLegMat);
      legR.position.set(0.85, 0.52, 0);
      mesh.add(board, legL, legR);
      radius = 0.95;
      halfHeight = 0.55;
      mass = 55;
    } else if (kind === 'chaicart') {
      const cartBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.72, 0.96)), woodCrateMat);
      cartBody.position.y = 0.62;
      cartBody.castShadow = true;
      const kettle = new THREE.Mesh(
        trackGeo(new THREE.LatheGeometry([
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(0.22, 0.04),
          new THREE.Vector2(0.19, 0.26),
          new THREE.Vector2(0.11, 0.34),
          new THREE.Vector2(0.01, 0.36),
        ], 14)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xc5cbd3, metalness: 0.85, roughness: 0.25 })),
      );
      kettle.position.set(-0.35, 0.98, 0);
      const canopyUmbrella = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(1.1, 0.42, 16)),
        trackMat(new THREE.MeshStandardMaterial({ map: textures.awningStripes[0], roughness: 0.82 })),
      );
      canopyUmbrella.position.set(0, 2.05, 0);
      const umbrellaPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 8)), metalLegMat);
      umbrellaPole.position.set(0, 1.35, 0);
      const wheelL = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.045, 8, 16)), metalLegMat);
      wheelL.rotation.y = Math.PI / 2;
      wheelL.position.set(-0.88, 0.28, 0);
      const wheelR = wheelL.clone();
      wheelR.position.x = 0.88;
      mesh.add(cartBody, kettle, canopyUmbrella, umbrellaPole, wheelL, wheelR);
      radius = 0.95;
      halfHeight = 0.65;
      mass = 75;
    } else if (kind === 'crate') {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.95)), woodCrateMat);
      box.position.y = 0.475;
      box.castShadow = true;
      mesh.add(box);
      radius = 0.58;
      halfHeight = 0.48;
      mass = 35;
    } else {
      const cyl = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.15, 0.62, 6, 12)), bollardMat);
      cyl.position.y = 0.46;
      cyl.castShadow = true;
      mesh.add(cyl);
      radius = 0.26;
      halfHeight = 0.45;
      mass = 18;
    }

    mesh.position.set(px, 0, pz);
    mesh.rotation.y = rotY;
    group.add(mesh);

    destructibles.push({
      id: propId++,
      kind,
      mesh,
      x: px,
      y: 0,
      z: pz,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: rotY,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      radius,
      halfHeight,
      mass,
      settled: true,
    });
  };

  // Scatter barricades, chai carts, crates & bollards around each city's actual intersections & sidewalks
  spawnProp('barricade', coreRoadCoordsX[1] + 8.5, coreRoadCoordsZ[1] + 10.5, 0.15);
  spawnProp('barricade', coreRoadCoordsX[2] - 8.5, coreRoadCoordsZ[1] + 10.5, -0.1);
  spawnProp('barricade', coreRoadCoordsX[1] + 8.5, coreRoadCoordsZ[2] + 9.5, 0.2);
  spawnProp('barricade', coreRoadCoordsX[2] + 8.5, coreRoadCoordsZ[2] - 9.5, Math.PI / 2);
  spawnProp('chaicart', coreRoadCoordsX[1] + 8.8, gridSpec.spawn.z + 1.5, 0.4);
  spawnProp('chaicart', coreRoadCoordsX[2] - 8.8, coreRoadCoordsZ[1] + 10.0, -0.3);
  spawnProp('chaicart', coreRoadCoordsX[1] - 9.2, 20, 0);
  spawnProp('crate', coreRoadCoordsX[1] + 9.5, coreRoadCoordsZ[1] + 13.5, 0.2);
  spawnProp('crate', coreRoadCoordsX[1] + 10.7, coreRoadCoordsZ[1] + 13.2, -0.1);
  spawnProp('crate', coreRoadCoordsX[2] - 9.5, coreRoadCoordsZ[2] - 11.5, 0.4);
  spawnProp('crate', coreRoadCoordsX[2] + 9.5, coreRoadCoordsZ[1] + 11.5, 0.1);
  for (let i = -2; i <= 2; i++) {
    spawnProp('bollard', i * 5, 116.5, 0);
  }
  for (let i = 0; i < 3; i++) {
    spawnProp('bollard', coreRoadCoordsX[1] + 8.5, coreRoadCoordsZ[2] + 10.5 + i * 5, 0);
    spawnProp('bollard', coreRoadCoordsX[2] - 8.5, coreRoadCoordsZ[1] + 10.5 + i * 5, 0);
  }

  // 8. CITY INTERNATIONAL AIRPORT ZONE (East side: x = 115 .. 252, z = -530 .. 115)
  const liveryByCity: Record<CityId, number> = {
    mumbai: 0xd97706, // Saffron-gold Air Bharat
    ahmedabad: 0xea580c,
    kochi: 0x059669,
    delhi: 0xdc2626,
    chennai: 0x0284c7,
    thiruvananthapuram: 0x0d9488,
  };
  const airportLivery = liveryByCity[cityId];

  // Airport Connecting Avenues (aligned to each city's East-West avenues) into Airport Forecourt & Apron
  const connectorMatrices: THREE.Matrix4[] = [];
  for (const cz of [coreRoadCoordsZ[1], coreRoadCoordsZ[2]]) {
    batchDummy.position.set(134, 0.025, cz);
    batchDummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    batchDummy.scale.set(roadWidth, 34, 1);
    batchDummy.updateMatrix();
    connectorMatrices.push(batchDummy.matrix.clone());
    roads.push({ x: 134, z: cz, w: 34, d: roadWidth, kind: 'road' });
  }
  // Taxiways linking Apron (x=186) to Main Runway (x=204)
  for (const tz of [-460, -260, -84, -30, 30, 84]) {
    batchDummy.position.set(184, 0.028, tz);
    batchDummy.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    batchDummy.scale.set(14, 24, 1);
    batchDummy.updateMatrix();
    connectorMatrices.push(batchDummy.matrix.clone());
  }
  createInstancedBatch(unitPlaneGeo, roadMat, connectorMatrices, false, true);

  // Airport Concrete Apron & Terminal Forecourt
  const apronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b3f47,
      normalMap: textures.sidewalkNormalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.84,
      metalness: 0.08,
    }),
  );
  const apronMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(52, 208)), apronMat);
  apronMesh.rotation.x = -Math.PI / 2;
  apronMesh.position.set(164, 0.022, 0);
  apronMesh.receiveShadow = true;
  group.add(apronMesh);
  roads.push({ x: 164, z: 0, w: 52, d: 208, kind: 'apron' });

  const forecourtMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18, 92)), apronMat);
  forecourtMesh.rotation.x = -Math.PI / 2;
  forecourtMesh.position.set(117, 0.02, 0);
  forecourtMesh.receiveShadow = true;
  group.add(forecourtMesh);
  roads.push({ x: 117, z: 0, w: 18, d: 92, kind: 'apron' });

  // Main Runway 09 / 27 (x = 204, 28m wide x 624m real-scale international strip: z = -520..104)
  const runwayMat = trackMat(
    isLowSpec
      ? new THREE.MeshStandardMaterial({
          map: textures.runwayMap,
          roughness: 0.65,
          metalness: 0.14,
        })
      : new THREE.MeshPhysicalMaterial({
          map: textures.runwayMap,
          roughness: 0.65,
          metalness: 0.14,
          clearcoat: 0.35,
          clearcoatRoughness: 0.2,
        }),
  );
  const runwayMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(28, 624)), runwayMat);
  runwayMesh.rotation.x = -Math.PI / 2;
  runwayMesh.position.set(204, 0.036, -208);
  runwayMesh.receiveShadow = true;
  group.add(runwayMesh);
  roads.push({ x: 204, z: -208, w: 28, d: 624, kind: 'runway' });

  // Glowing Runway Edge Lights (White side edges, Green/Red thresholds)
  const rwWhiteMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfff3d1 }),
  );
  const rwThreshMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x4ade80 }),
  );
  const rwLightGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 6));
  const rwWhiteMatrices: THREE.Matrix4[] = [];
  const rwThreshMatrices: THREE.Matrix4[] = [];
  for (let lz = -512; lz <= 98; lz += 28) {
    for (const lx of [189.6, 218.4]) {
      batchDummy.position.set(lx, 0.16, lz);
      batchDummy.rotation.set(0, 0, 0);
      batchDummy.scale.set(1, 1, 1);
      batchDummy.updateMatrix();
      rwWhiteMatrices.push(batchDummy.matrix.clone());
    }
  }
  for (let lx = 191; lx <= 217; lx += 5.2) {
    for (const lz of [-519.5, 103.5]) {
      batchDummy.position.set(lx, 0.16, lz);
      batchDummy.rotation.set(0, 0, 0);
      batchDummy.scale.set(1, 1, 1);
      batchDummy.updateMatrix();
      rwThreshMatrices.push(batchDummy.matrix.clone());
    }
  }
  createInstancedBatch(rwLightGeo, rwWhiteMat, rwWhiteMatrices);
  createInstancedBatch(rwLightGeo, rwThreshMat, rwThreshMatrices);

  // East Airport Perimeter Blast Wall / Security Fence (x = 251)
  const fenceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.45 }));
  const eastWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 3.2, 648)), fenceMat);
  eastWall.position.set(251, 1.6, -206);
  eastWall.castShadow = true;
  eastWall.receiveShadow = true;
  group.add(eastWall);
  buildings.push({ x: 251, z: -206, w: 2.0, d: 648, h: 3.2, color: '#475569' });

  // Airport Passenger Terminal Building (x = 131, z = 0, spans z = -20..+20; clear of z=-30 & z=+30 roads!)
  {
    const tx = 131;
    const tz = 0;
    const termGroup = new THREE.Group();
    termGroup.position.set(tx, 0, tz);

    const termBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6d3cb, roughness: 0.65, metalness: 0.12 }));
    const termRoofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: cityId === 'kochi' || cityId === 'thiruvananthapuram' ? 0x9e4532 : 0x273242,
        roughness: 0.45,
        metalness: 0.5,
      }),
    );
    const termGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1a3852,
        roughness: 0.08,
        metalness: 0.25,
        clearcoat: 1.0,
        envMapIntensity: 2.0,
      }),
    );
    const apSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.airportSignMap,
        emissive: 0x223855,
        emissiveMap: textures.airportSignMap,
        emissiveIntensity: 0.95,
        roughness: 0.3,
      }),
    );
    signMaterials.push(apSignMat);

    // Main terminal hall & sweeping gullwing roof
    const mainHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.6, 8.6, 39.2)), termBodyMat);
    mainHall.position.y = 4.3;
    mainHall.castShadow = true;
    mainHall.receiveShadow = true;

    const glassCurtain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.1, 6.2, 34)), termGlassMat);
    glassCurtain.position.y = 4.5;

    const roofCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.5, 0.75, 42.5)), termRoofMat);
    roofCanopy.position.y = 9.05;
    roofCanopy.castShadow = true;

    // Departure drop-off portico overhang on West city side
    const portico = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 0.45, 24)), termRoofMat);
    portico.position.set(-8.8, 4.4, 0);
    for (const pz of [-10, 0, 10]) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 4.4, 10)), termBodyMat);
      col.position.set(-10.8, 2.2, pz);
      termGroup.add(col);
    }

    // Glowing Airport Name Banner above Terminal Entrance
    const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 2.4, 14.5)), apSignMat);
    signBoard.position.set(-7.35, 7.1, 0);
    signBoard.rotation.y = Math.PI; // face -X toward arriving city vehicles

    // Two Boarding Jetways (Aerobridges) on Airside (+X)
    for (const jz of [-10.5, 10.5]) {
      const jetway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 2.2, 2.5)), termBodyMat);
      jetway.position.set(12.2, 3.6, jz);
      jetway.castShadow = true;
      const support = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.35, 3.6, 10)), fenceMat);
      support.position.set(15.5, 1.8, jz);
      termGroup.add(jetway, support);
    }

    termGroup.add(mainHall, glassCurtain, roofCanopy, portico, signBoard);
    group.add(termGroup);
    buildings.push({ x: tx, z: tz, w: 14.5, d: 40, h: 9.5, color: '#2b394a' });
  }

  // Air Traffic Control (ATC) Tower (x = 133, z = -56)
  {
    const atcX = 133;
    const atcZ = -56;
    const atcGroup = new THREE.Group();
    atcGroup.position.set(atcX, 0, atcZ);

    const towerConcrete = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8c5bc, roughness: 0.78 }));
    const cabGlass = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x163854, roughness: 0.08, metalness: 0.3, clearcoat: 1 }),
    );
    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xff2222, emissiveIntensity: 3.0 }),
    );

    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.4, 3.8, 3.2, 8)), towerConcrete);
    base.position.y = 1.6;
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.8, 17.5, 8)), towerConcrete);
    shaft.position.y = 11.8;
    shaft.castShadow = true;
    const cabDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 2.4, 1.2, 8)), fenceMat);
    cabDeck.position.y = 20.9;
    const cab = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 3.8, 2.8, 8)), cabGlass);
    cab.position.y = 22.8;
    const cabRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 4.7, 1.1, 8)), fenceMat);
    cabRoof.position.y = 24.75;
    const radarDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.95, 14, 10)), towerConcrete);
    radarDome.position.y = 26.0;
    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), beaconMat);
    beacon.position.y = 27.3;

    atcGroup.add(base, shaft, cabDeck, cab, cabRoof, radarDome, beacon);
    group.add(atcGroup);
    buildings.push({ x: atcX, z: atcZ, w: 7, d: 7, h: 26, color: '#455161' });
  }

  // Airport Maintenance Hangar (x = 142, z = 78)
  {
    const hx = 142;
    const hz = 78;
    const hangarGroup = new THREE.Group();
    hangarGroup.position.set(hx, 0, hz);
    const hangarWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.35 }));
    const hangarRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.55 }));

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17, 7.6, 22)), hangarWallMat);
    body.position.y = 3.8;
    body.castShadow = true;
    body.receiveShadow = true;

    const archGeo = trackGeo(
      new THREE.CylinderGeometry(11.2, 11.2, 17.6, 16, 1, false, 0, Math.PI),
    );
    archGeo.rotateZ(Math.PI / 2);
    const archRoof = new THREE.Mesh(archGeo, hangarRoofMat);
    archRoof.scale.set(1, 0.32, 1);
    archRoof.position.y = 7.6;
    archRoof.castShadow = true;

    const bayDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 6.2, 15.5)), fenceMat);
    bayDoor.position.set(8.6, 3.1, 0);

    hangarGroup.add(body, archRoof, bayDoor);
    group.add(hangarGroup);
    buildings.push({ x: hx, z: hz, w: 17.5, d: 22.5, h: 10.5, color: '#475569' });
  }

  // Airport Helipad (x = 154, z = -76) + Marine/Waterfront Helipad (x = 106, z = 106)
  {
    const helipadMat = trackMat(
      new THREE.MeshStandardMaterial({ map: textures.helipadMap, roughness: 0.78 }),
    );
    const padCoords: [number, number, number][] = [
      [154, -76, 14],
      [106, 106, 12],
    ];
    for (const [hx, hz, size] of padCoords) {
      const helipad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(size, size)), helipadMat);
      helipad.rotation.x = -Math.PI / 2;
      helipad.position.set(hx, 0.04, hz);
      helipad.receiveShadow = true;
      group.add(helipad);
      roads.push({ x: hx, z: hz, w: size, d: size, kind: 'helipad' });
    }
  }

  // Waterfront Boat Docks / Jetties extending from Sea Wall into deep water (x = -55 & x = 55)
  {
    const deckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6e4b30, roughness: 0.86 }));
    const pilingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.9 }));
    const bollardMetal = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.7 }));
    const lanternMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffe4a3, emissive: 0xffa73b, emissiveIntensity: 2.0 }),
    );

    for (const dx of [-55, 55]) {
      const dockGroup = new THREE.Group();
      // Main pier deck (walkable over seawall & water z = 117..136)
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.0, 0.36, 19.0)), deckMat);
      deck.position.set(dx, 0.34, 126.5);
      deck.castShadow = true;
      deck.receiveShadow = true;
      dockGroup.add(deck);

      // Timber approach ramp on land side
      const ramp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.0, 0.2, 2.2)), deckMat);
      ramp.position.set(dx, 0.16, 116.8);
      ramp.rotation.x = -0.14;
      dockGroup.add(ramp);

      // Support pilings, mooring cleats & dock lanterns
      for (const pz of [121, 127, 133, 135.5]) {
        for (const sx of [-2.6, 2.6]) {
          const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 2.1, 8)), pilingMat);
          post.position.set(dx + sx, 0.05, pz);
          dockGroup.add(post);

          if (pz === 135.5) {
            const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), lanternMat);
            lantern.position.set(dx + sx, 1.2, pz);
            dockGroup.add(lantern);
          } else {
            const cleat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 0.32, 8)), bollardMetal);
            cleat.position.set(dx + sx, 0.65, pz);
            dockGroup.add(cleat);
          }
        }
      }
      lampCoords.push({ x: dx, z: 135.5 });
      group.add(dockGroup);
      docks.push({ x: dx, zStart: 116.5, zEnd: 136.0, halfW: 3.0 });
      roads.push({ x: dx, z: 126.5, w: 6.0, d: 19.0, kind: 'dock' });
    }
  }

  // Parked Commercial Airliners on Apron
  const parkedJet1 = buildAircraftModel(airportLivery, textures, isSoftwareGl, true);
  parkedJet1.position.set(164, 0, -10.5);
  parkedJet1.rotation.y = -Math.PI / 2; // Nose facing Terminal Gate jetway
  group.add(parkedJet1);
  buildings.push({ x: 164, z: -10.5, w: 15, d: 5.5, h: 4.5, color: '#e2e8f0' });

  const parkedJet2 = buildAircraftModel(airportLivery, textures, isSoftwareGl, true);
  parkedJet2.position.set(166, 0, 54);
  parkedJet2.rotation.y = Math.PI / 2;
  group.add(parkedJet2);
  buildings.push({ x: 166, z: 54, w: 16, d: 4.5, h: 4.5, color: '#e2e8f0' });

  // Animated Flyover / Takeoff Jet orbiting the city & airport runway
  const flyoverPlane = buildAircraftModel(airportLivery, textures, isSoftwareGl, false);
  flyoverPlane.position.set(204, 28, -90);
  group.add(flyoverPlane);

  return {
    group,
    buildings,
    roads,
    docks,
    beaches,
    shops,
    destructibles,
    speedBreakers,
    lampCoords,
    bulbMat,
    lampHaloMat,
    signMaterials,
    facadeMaterials,
    roadCoords,
    roadCoordsX,
    roadCoordsZ,
    coreRoadCoordsX,
    coreRoadCoordsZ,
    defaultSpawn: gridSpec.spawn,
    centerPos: gridSpec.center,
    worldMinX,
    worldMinZ,
    worldHalfSize,
    worldMaxX,
    airportCoords: { x: 176, z: 0 },
    flyoverPlane,
    seaWaterMesh,
    waterUniforms,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
