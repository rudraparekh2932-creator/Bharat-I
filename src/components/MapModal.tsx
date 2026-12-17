import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  Compass,
  Landmark,
  MapPin,
  Navigation,
  Plane,
  RotateCcw,
  Store,
  Umbrella,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CITY_CONFIGS, CityId, HudSnapshot } from '../types/game';

interface MapModalProps {
  hud: HudSnapshot;
  onSetWaypoint: (x: number, z: number, label?: string) => void;
  onClearWaypoint: () => void;
  onFastTravel: (x: number, z: number) => boolean;
  onClose: () => void;
}

type MapFilter = 'all' | 'hubs' | 'vehicles';

interface QuickDestination {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  z: number;
  category: 'landmark' | 'shop' | 'sea' | 'beach' | 'air';
}

const CITY_CENTERS: Record<
  CityId,
  {
    name: string;
    sub: string;
    spawnX: number;
    spawnZ: number;
    centerX: number;
    centerZ: number;
    suburbs: { id: string; label: string; sublabel: string; x: number; z: number }[];
    labels: [string, number, number][];
  }
> = {
  mumbai: {
    name: 'Bazaar Chowk · Worli Hub',
    sub: 'Central Plaza & Sea Link Corridor',
    spawnX: -8,
    spawnZ: 18,
    centerX: 0,
    centerZ: 0,
    suburbs: [
      { id: 'bandra-west', label: 'Andheri West · Link Rd', sublabel: 'Western Metro Express', x: -480, z: -460 },
      { id: 'thane-north', label: 'Thane · Eastern Express', sublabel: 'North-East Metropolis', x: 560, z: -860 },
      { id: 'vashi-east', label: 'Navi Mumbai · Vashi', sublabel: 'Eastern Harbor Corridor', x: 780, z: -260 },
    ],
    labels: [
      ['BORIVALI · NORTH', -480, -860],
      ['THANE EXPRESS', 560, -860],
      ['ANDHERI WEST', -480, -460],
      ['NAVI MUMBAI · VASHI', 780, -260],
      ['WORLI KOLIWADA', -86, 86],
      ['BAZAAR CHOWK', 0, 0],
    ],
  },
  ahmedabad: {
    name: 'Manek Chowk · Sabarmati',
    sub: 'Heritage Core & Riverfront Plaza',
    spawnX: 0,
    spawnZ: 14,
    centerX: 0,
    centerZ: 0,
    suburbs: [
      { id: 'sg-hwy', label: 'SG Highway · Prahlad Nagar', sublabel: 'Western Business Express', x: -480, z: -260 },
      { id: 'gift-city', label: 'GIFT City · Gandhinagar', sublabel: 'North Financial Corridor', x: 560, z: -860 },
      { id: 'naroda', label: 'Naroda · Eastern Ring', sublabel: 'East Industrial Metro', x: 780, z: -460 },
    ],
    labels: [
      ['CHANDKHEDA · MOTERA', -480, -860],
      ['GIFT CITY', 560, -860],
      ['SG HIGHWAY', -480, -260],
      ['NARODA RING RD', 780, -460],
      ['SABARMATI RIVERFRONT', 0, 88],
      ['MANEK CHOWK', 0, 0],
    ],
  },
  kochi: {
    name: 'Ernakulam Marine Drive',
    sub: 'Backwater Plaza & Harbor Hub',
    spawnX: 0,
    spawnZ: 16,
    centerX: 0,
    centerZ: 0,
    suburbs: [
      { id: 'aluva', label: 'Aluva · Edappally Bypass', sublabel: 'Northern Highway Corridor', x: -280, z: -860 },
      { id: 'kakkanad', label: 'Kakkanad · Infopark IT', sublabel: 'Eastern Tech Hub', x: 780, z: -460 },
      { id: 'vypeen', label: 'Vypeen · Willingdon Link', sublabel: 'Western Backwater Strip', x: -480, z: -260 },
    ],
    labels: [
      ['EDAPPALLY BYPASS', -280, -860],
      ['KAKKANAD INFOPARK', 780, -460],
      ['VYPEEN LINK', -480, -260],
      ['FORT KOCHI', -86, 86],
      ['MARINE DRIVE', 0, 0],
    ],
  },
  delhi: {
    name: 'India Gate · Kartavya Path',
    sub: 'Central Vista & Connaught Hub',
    spawnX: 0,
    spawnZ: 16,
    centerX: 0,
    centerZ: 0,
    suburbs: [
      { id: 'rohini', label: 'Rohini · Outer Ring Rd', sublabel: 'North-West Metro Sector', x: -480, z: -860 },
      { id: 'dwarka', label: 'Dwarka · Dhaula Kuan', sublabel: 'South-West Expressway', x: -680, z: -260 },
      { id: 'noida', label: 'Noida Link · Mayur Vihar', sublabel: 'Eastern NCR Sector', x: 780, z: -460 },
    ],
    labels: [
      ['ROHINI · OUTER RING', -480, -860],
      ['CIVIL LINES', 560, -860],
      ['DWARKA EXPRESS', -680, -260],
      ['NOIDA LINK', 780, -460],
      ['YAMUNA GHAT', 0, 88],
      ['INDIA GATE · CP', 0, 0],
    ],
  },
  chennai: {
    name: 'Mylapore · Lighthouse Circle',
    sub: 'Anna Salai & Marina Coast',
    spawnX: 0,
    spawnZ: 14,
    centerX: 0,
    centerZ: 0,
    suburbs: [
      { id: 'anna-nagar', label: 'Anna Nagar · Koyambedu', sublabel: 'North-West Roundtana', x: -480, z: -860 },
      { id: 'guindy', label: 'Guindy · Porur Junction', sublabel: 'Western Industrial Loop', x: -480, z: -260 },
      { id: 'omr-it', label: 'OMR IT Expressway · Adyar', sublabel: 'Eastern Tech Corridor', x: 780, z: -460 },
    ],
    labels: [
      ['ANNA NAGAR', -480, -860],
      ['GUINDY LOOP', -480, -260],
      ['OMR IT CORRIDOR', 780, -460],
      ['MARINA PROMENADE', 0, 88],
      ['MYLAPORE', 0, 0],
    ],
  },
  thiruvananthapuram: {
    name: 'East Fort · Secretariat Square',
    sub: 'Royal Core & Kovalam Coast',
    spawnX: 0,
    spawnZ: 14,
    centerX: 0,
    centerZ: 0,
    suburbs: [
      { id: 'technopark', label: 'Technopark · Kazhakootam', sublabel: 'North IT Expressway', x: -480, z: -860 },
      { id: 'kowdiar', label: 'Kowdiar · Museum Ave', sublabel: 'Central Capital Boulevard', x: 340, z: -460 },
      { id: 'vizhinjam', label: 'Vizhinjam · Coastal Hwy', sublabel: 'Western Port Link', x: -680, z: -260 },
    ],
    labels: [
      ['TECHNOPARK', -480, -860],
      ['KOWDIAR AVENUE', 340, -460],
      ['VIZHINJAM HWY', -680, -260],
      ['KOVALAM COAST', 0, 88],
      ['EAST FORT', 0, 0],
    ],
  },
};

export function MapModal({
  hud,
  onSetWaypoint,
  onClearWaypoint,
  onFastTravel,
  onClose,
}: MapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [filter, setFilter] = useState<MapFilter>('all');
  const [mobileView, setMobileView] = useState<'map' | 'locations'>('map');
  const [zoom, setZoom] = useState<number>(0.55);
  const [pan, setPan] = useState<{ x: number; z: number }>({ x: 60, z: -380 });
  const [hoverCoords, setHoverCoords] = useState<{ x: number; z: number } | null>(null);
  const [travelNotice, setTravelNotice] = useState<string | null>(null);
  const [canvasTick, setCanvasTick] = useState<number>(0);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 1,
    startZoom: 0.55,
  });

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanZ: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origPanX: 60,
    origPanZ: -380,
  });

  const cityCfg = CITY_CONFIGS[hud.cityId];
  const cityCenter = CITY_CENTERS[hud.cityId];

  const destinations = useMemo<QuickDestination[]>(() => {
    const items: QuickDestination[] = [
      {
        id: 'center',
        label: cityCenter.name,
        sublabel: cityCenter.sub,
        x: cityCenter.spawnX,
        z: cityCenter.spawnZ,
        category: 'landmark',
      },
      ...cityCenter.suburbs.map((s) => ({
        id: `sub-${s.id}`,
        label: s.label,
        sublabel: s.sublabel,
        x: s.x,
        z: s.z,
        category: 'landmark' as const,
      })),
      ...hud.shops.map((s) => ({
        id: `shop-${s.kind}-${s.interactX}-${s.interactZ}`,
        label: s.name,
        sublabel: s.subtitle,
        x: s.interactX,
        z: s.interactZ,
        category: 'shop' as const,
      })),
      ...hud.beaches.map((b) => ({
        id: `beach-${b.name}-${b.x}`,
        label: b.name,
        sublabel: `Golden Beach · ${cityCfg.waterLabel} Coast`,
        x: b.x,
        z: b.zStart + 3.2,
        category: 'beach' as const,
      })),
      {
        id: 'dock-west',
        label: 'West Boat Dock',
        sublabel: `${cityCfg.waterLabel} · Speedboat Berth`,
        x: -55,
        z: 126,
        category: 'sea',
      },
      {
        id: 'dock-east',
        label: 'East Boat Dock',
        sublabel: `${cityCfg.waterLabel} · Speedboat Berth`,
        x: 55,
        z: 126,
        category: 'sea',
      },
      {
        id: 'heli-marine',
        label: 'Waterfront Helipad',
        sublabel: 'Garuda Chopper Pad',
        x: 106,
        z: 106,
        category: 'air',
      },
      {
        id: 'airport',
        label: `${cityCfg.airportName} (${cityCfg.airportCode})`,
        sublabel: '624m International Strip · Planes & Chopper',
        x: hud.airportCoords.x - 24,
        z: hud.airportCoords.z,
        category: 'air',
      },
    ];
    return items;
  }, [hud.shops, hud.beaches, hud.airportCoords.x, hud.airportCoords.z, cityCfg, cityCenter]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setCanvasTick((t) => t + 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [mobileView]);

  // Draw Interactive City + Airport + Ocean Map Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(200, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const toSx = (wx: number) => cx + (wx - pan.x) * zoom;
    const toSy = (wz: number) => cy + (wz - pan.z) * zoom;

    // 1. Background urban turf / base terrain
    ctx.fillStyle = '#15191f';
    ctx.fillRect(0, 0, w, h);

    // 2. Waterfront Ocean / River South of Seawall (z >= 118)
    const waterTopY = toSy(118);
    if (waterTopY < h) {
      ctx.fillStyle = cityCfg.waterMapColor;
      ctx.fillRect(0, Math.max(0, waterTopY), w, h - Math.max(0, waterTopY));

      // Subtle bathymetric contour lines
      ctx.strokeStyle = 'rgba(148, 210, 232, 0.08)';
      ctx.lineWidth = 1;
      for (let wz = 140; wz <= 240; wz += 28) {
        const ly = toSy(wz);
        if (ly >= 0 && ly <= h) {
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(w, ly);
          ctx.stroke();
        }
      }
    }

    // 3. Multi-Kilometer Urban Land Grid Block Backdrop (worldMinX..worldMaxX, worldMinZ..118)
    const landX0 = toSx(hud.worldMinX);
    const landY0 = toSy(hud.worldMinZ);
    const landW = (hud.worldMaxX - hud.worldMinX) * zoom;
    const landH = (118 - hud.worldMinZ) * zoom;
    ctx.fillStyle = cityCfg.groundMapColor;
    ctx.fillRect(landX0, landY0, landW, landH);

    // Subtle map grid lines every 100m
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let gx = -1000; gx <= hud.worldMaxX + 100; gx += 100) {
      const sx = toSx(gx);
      if (sx < 0 || sx > w) continue;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.stroke();
    }
    for (let gz = -1200; gz <= 400; gz += 100) {
      const sy = toSy(gz);
      if (sy < 0 || sy > h) continue;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
      ctx.stroke();
    }

    // 4. Roads, Airport Apron, Runway, Helipads & Docks
    for (const r of hud.roads) {
      const rx = toSx(r.x) - (r.w * zoom) / 2;
      const ry = toSy(r.z) - (r.d * zoom) / 2;
      const rw = r.w * zoom;
      const rd = r.d * zoom;
      if (r.kind === 'runway') {
        ctx.fillStyle = '#202630';
        ctx.fillRect(rx, ry, rw, rd);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(toSx(r.x), ry + 4);
        ctx.lineTo(toSx(r.x), ry + rd - 4);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (r.kind === 'apron') {
        ctx.fillStyle = '#2b313c';
        ctx.fillRect(rx, ry, rw, rd);
      } else if (r.kind === 'pond') {
        ctx.fillStyle = cityCfg.waterMapColor;
        ctx.fillRect(rx, ry, rw, rd);
      } else if (r.kind === 'lawn') {
        ctx.fillStyle = '#244024';
        ctx.fillRect(rx, ry, rw, rd);
      } else if (r.kind === 'plaza') {
        ctx.fillStyle = '#2d333d';
        ctx.fillRect(rx, ry, rw, rd);
      } else if (r.kind === 'beach') {
        ctx.fillStyle = '#cfa866';
        ctx.fillRect(rx, ry, rw, rd);
        ctx.fillStyle = 'rgba(245, 223, 176, 0.5)';
        ctx.fillRect(rx, ry + Math.max(0, rd - 2.5), rw, Math.min(2.5, rd));
      } else if (r.kind === 'dock') {
        ctx.fillStyle = '#855834';
        ctx.fillRect(rx, ry, rw, rd);
        ctx.strokeStyle = '#d3a269';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(rx, ry, rw, rd);
      } else if (r.kind === 'helipad') {
        ctx.fillStyle = '#28303c';
        ctx.fillRect(rx, ry, rw, rd);
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(toSx(r.x), toSy(r.z), Math.min(rw, rd) * 0.36, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#363d47';
        ctx.fillRect(rx, ry, rw, rd);
      }
    }

    // 5. Buildings (tinted per city architecture palette)
    ctx.strokeStyle = '#111419';
    ctx.lineWidth = 1;
    for (const b of hud.buildings) {
      const bw = b.w * zoom;
      const bd = b.d * zoom;
      const bx = toSx(b.x) - bw / 2;
      const by = toSy(b.z) - bd / 2;
      ctx.fillStyle = b.color || '#262b33';
      ctx.fillRect(bx, by, bw, bd);
      ctx.strokeRect(bx, by, bw, bd);
    }

    // 6. City District & Metro Zone Labels
    ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const zoneLabels: [string, number, number, string][] = [
      ...cityCenter.labels.map(([txt, lx, lz]): [string, number, number, string] => [
        txt,
        lx,
        lz,
        'rgba(244, 240, 230, 0.74)',
      ]),
      [`${cityCfg.airportCode} AIRPORT`, 204, -196, 'rgba(147, 197, 253, 0.85)'],
      [cityCfg.waterLabel.toUpperCase(), 40, 220, 'rgba(125, 211, 252, 0.72)'],
      ['WEST DOCK', -55, 144, 'rgba(253, 224, 71, 0.8)'],
      ['EAST DOCK', 55, 144, 'rgba(253, 224, 71, 0.8)'],
      ...hud.beaches
        .filter((b) => b.halfW >= 18)
        .map((b): [string, number, number, string] => [
          b.name.toUpperCase(),
          b.x,
          (b.zStart + b.zEnd) * 0.5,
          'rgba(254, 243, 199, 0.92)',
        ]),
    ];
    for (const [txt, lx, lz, col] of zoneLabels) {
      ctx.fillStyle = col;
      ctx.fillText(txt, toSx(lx), toSy(lz));
    }

    // 7. Vehicles, Syndicate Enemies & Police Blips
    if (filter === 'all' || filter === 'vehicles') {
      for (const blip of hud.blips) {
        if (blip.type !== 'vehicle' && blip.type !== 'police' && blip.type !== 'enemy') continue;
        const isSpecialAirSea =
          blip.kind === 'plane' || blip.kind === 'helicopter' || blip.kind === 'boat';
        if (filter === 'vehicles' && !isSpecialAirSea) continue;

        const bx = toSx(blip.x);
        const by = toSy(blip.z);
        if (blip.type === 'police') {
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(bx, by, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (blip.type === 'enemy') {
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#fef2f2';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bx, by, 4.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (blip.kind === 'plane') {
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(Math.PI - (blip.yaw ?? 0));
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#0c0f14';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -7);
          ctx.lineTo(6.5, 3);
          ctx.lineTo(1.5, 2.5);
          ctx.lineTo(2.4, 6);
          ctx.lineTo(-2.4, 6);
          ctx.lineTo(-1.5, 2.5);
          ctx.lineTo(-6.5, 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (blip.kind === 'helicopter') {
          ctx.fillStyle = '#2dd4bf';
          ctx.strokeStyle = '#0c0f14';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0c0f14';
          ctx.font = 'bold 8px sans-serif';
          ctx.fillText('H', bx, by + 0.5);
        } else if (blip.kind === 'boat') {
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(Math.PI - (blip.yaw ?? 0));
          ctx.fillStyle = '#22d3ee';
          ctx.strokeStyle = '#0c0f14';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -6.5);
          ctx.lineTo(3.6, 0);
          ctx.lineTo(2.6, 5.5);
          ctx.lineTo(-2.6, 5.5);
          ctx.lineTo(-3.6, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = blip.kind === 'taxi' || blip.kind === 'auto' ? '#eab308' : '#94a3b8';
          ctx.beginPath();
          ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 8. Shops & Airport Hub Markers
    if (filter === 'all' || filter === 'hubs') {
      for (const blip of hud.blips) {
        if (blip.type !== 'shop' && blip.type !== 'airport') continue;
        const bx = toSx(blip.x);
        const by = toSy(blip.z);
        if (blip.type === 'airport') {
          ctx.fillStyle = '#60a5fa';
          ctx.strokeStyle = '#0c0f14';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0c0f14';
          ctx.font = 'bold 10px sans-serif';
          ctx.fillText('✈', bx, by + 0.5);
        } else {
          const bg =
            blip.shopKind === 'gun'
              ? '#f59e0b'
              : blip.shopKind === 'car'
                ? '#38bdf8'
                : blip.shopKind === 'bank'
                  ? '#facc15'
                  : '#4ade80';
          const lbl =
            blip.shopKind === 'gun'
              ? 'G'
              : blip.shopKind === 'car'
                ? 'C'
                : blip.shopKind === 'bank'
                  ? '₹'
                  : 'P';
          ctx.fillStyle = bg;
          ctx.strokeStyle = '#0c0f14';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0c0f14';
          ctx.font = 'bold 9px sans-serif';
          ctx.fillText(lbl, bx, by + 0.5);
        }
      }
    }

    // 9. Active Waypoint Route Line & Pulsing Gold Diamond
    if (hud.waypoint) {
      const px = toSx(hud.playerX);
      const py = toSy(hud.playerZ);
      const wx = toSx(hud.waypoint.x);
      const wy = toSy(hud.waypoint.z);

      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0c0f14';
      ctx.lineWidth = 2;
      ctx.fillRect(-6.5, -6.5, 13, 13);
      ctx.strokeRect(-6.5, -6.5, 13, 13);
      ctx.restore();
    }

    // 9B. Story Objective Marker & Route Line
    for (const blip of hud.blips) {
      if (blip.type !== 'story') continue;
      const px = toSx(hud.playerX);
      const py = toSy(hud.playerZ);
      const sx = toSx(blip.x);
      const sy = toSy(blip.z);

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.78)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.translate(sx, sy);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#0c0f14';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();
    }

    // 10. Player Position Arrow (North-up orientation)
    {
      const px = toSx(hud.playerX);
      const py = toSy(hud.playerZ);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI - hud.playerYaw);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0c0f14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(6.5, 6.5);
      ctx.lineTo(0, 3.2);
      ctx.lineTo(-6.5, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [hud, filter, zoom, pan, cityCfg, cityCenter, canvasTick]);

  const screenToWorld = (clientX: number, clientY: number): { x: number; z: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const wx = pan.x + (sx - rect.width * 0.5) / zoom;
    const wz = pan.z + (sy - rect.height * 0.5) / zoom;
    return { x: Math.round(wx), z: Math.round(wz) };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchRef.current = {
        active: true,
        startDist: Math.max(10, dist),
        startZoom: zoom,
      };
      dragRef.current.active = false;
      dragRef.current.moved = true;
      return;
    }

    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanZ: pan.z,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pinchRef.current.active && activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const nextZoom = Math.max(
        0.32,
        Math.min(5.2, Number((pinchRef.current.startZoom * (dist / pinchRef.current.startDist)).toFixed(2))),
      );
      setZoom(nextZoom);
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);
    if (world) setHoverCoords(world);

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
    }
    setPan({
      x: Math.max(hud.worldMinX - 80, Math.min(hud.worldMaxX + 80, dragRef.current.origPanX - dx / zoom)),
      z: Math.max(hud.worldMinZ - 80, Math.min(420, dragRef.current.origPanZ - dy / zoom)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current.active = false;
    }
    if (!dragRef.current.active) return;
    const wasClick = !dragRef.current.moved && activePointersRef.current.size === 0;
    dragRef.current.active = false;
    if (wasClick) {
      const world = screenToWorld(e.clientX, e.clientY);
      if (world) {
        onSetWaypoint(world.x, world.z, `GPS (${world.x}, ${world.z})`);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    setZoom((z) => Math.max(0.32, Math.min(5.2, Number((z * factor).toFixed(2)))));
  };

  const handleCenterOnPlayer = () => {
    setPan({ x: hud.playerX, z: hud.playerZ });
    setZoom(1.65);
  };

  const handleResetView = () => {
    setPan({ x: 60, z: -380 });
    setZoom(0.45);
  };

  const triggerFastTravel = (dest: QuickDestination) => {
    if (hud.wantedLevel > 0) {
      setTravelNotice('Clear your wanted stars before fast-traveling.');
      return;
    }
    const ok = onFastTravel(dest.x, dest.z);
    if (!ok) {
      setTravelNotice('Fast travel unavailable right now.');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090b0e]/85 p-2 sm:p-6 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="flex h-[94dvh] sm:h-[90dvh] w-full max-w-6xl flex-col overflow-hidden rounded border border-white/15 bg-[#12161c] shadow-2xl">
        {/* Header Bar */}
        <div className="flex flex-col gap-2 border-b border-white/10 bg-[#0e1116] px-3.5 py-2.5 sm:px-4 sm:py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <Compass className="h-5 w-5 shrink-0 text-[#e6b347]" />
              <div className="min-w-0">
                <h2 className="truncate text-xs sm:text-base font-black tracking-widest text-[#f4f0e6] uppercase">
                  {cityCfg.name} Atlas
                </h2>
                <div className="truncate text-[10px] sm:text-[11px] text-[#9ea6b2]">
                  {hud.story.storyModeActive ? '6-City Story Mode' : 'Free Play (No Story)'} · Tap to mark GPS · Drag/Pinch
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded border border-white/20 bg-[#1c2129] px-3 py-1.5 text-xs font-bold tracking-wider text-[#f4f0e6] uppercase hover:bg-[#272e3a] cursor-pointer"
            >
              <X className="h-4 w-4 text-[#e6b347]" />
              <span className="hidden sm:inline">Close [G / Esc]</span>
              <span className="sm:hidden">Close</span>
            </button>
          </div>

          {/* Filters + Mobile View Switcher */}
          <div className="flex items-center justify-between gap-2">
            <div className="no-scrollbar touch-pan-x flex flex-1 items-center gap-1.5 overflow-x-auto">
              {(['all', 'hubs', 'vehicles'] as MapFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`min-h-[44px] shrink-0 rounded border px-3 py-1.5 text-[11px] font-bold tracking-wider uppercase cursor-pointer whitespace-nowrap ${
                    filter === f
                      ? 'border-[#e6b347] bg-[#2a2212] text-[#f4c554]'
                      : 'border-white/15 bg-[#161b22] text-[#b4bcc7] hover:bg-[#1e242e]'
                  }`}
                >
                  {f === 'all' ? 'All' : f === 'hubs' ? 'Shops & Docks' : 'Air & Sea'}
                </button>
              ))}
            </div>

            <div className="flex lg:hidden shrink-0 items-center gap-1 rounded border border-white/15 bg-[#141820] p-0.5">
              <button
                type="button"
                onClick={() => setMobileView('map')}
                className={`min-h-[44px] rounded px-3 text-[11px] font-bold uppercase cursor-pointer ${
                  mobileView === 'map'
                    ? 'bg-[#e6b347] text-[#111317]'
                    : 'text-[#b4bcc7]'
                }`}
              >
                Map
              </button>
              <button
                type="button"
                onClick={() => setMobileView('locations')}
                className={`min-h-[44px] rounded px-3 text-[11px] font-bold uppercase cursor-pointer ${
                  mobileView === 'locations'
                    ? 'bg-[#e6b347] text-[#111317]'
                    : 'text-[#b4bcc7]'
                }`}
              >
                Fast Travel
              </button>
            </div>
          </div>
        </div>

        {/* Main Atlas Split Layout */}
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Interactive Map Canvas */}
          <div
            className={`relative min-h-0 flex-1 bg-[#101419] ${
              mobileView === 'map' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              className="h-full w-full cursor-crosshair touch-none block"
            />

            {/* Top-Left Legend Overlay */}
            <div className="pointer-events-none absolute top-2.5 left-2.5 max-w-[calc(100%-20px)] flex flex-wrap gap-x-2.5 gap-y-1 rounded border border-white/12 bg-[#0e1116]/90 px-2.5 py-1.5 text-[9px] sm:text-[10px] font-semibold tracking-wider text-[#d5cec0] uppercase">
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 bg-white rotate-45" /> You
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 bg-[#facc15] rotate-45" /> GPS
              </span>
              <span className="flex items-center gap-1 text-[#f59e0b]">◎ Story</span>
              <span className="flex items-center gap-1 text-[#ef4444]">● Hostile</span>
              <span className="hidden sm:flex items-center gap-1 text-[#38bdf8]">✈ Plane</span>
              <span className="hidden sm:flex items-center gap-1 text-[#2dd4bf]">H Chopper</span>
              <span className="hidden sm:flex items-center gap-1 text-[#22d3ee]">◆ Boat</span>
            </div>

            {/* Bottom-Left Coordinates & Waypoint Bar */}
            <div className="absolute bottom-16 left-3 sm:bottom-3 max-w-[calc(100%-24px)] sm:max-w-[calc(100%-230px)] flex flex-wrap items-center gap-1.5">
              {hoverCoords && (
                <div className="hidden sm:block rounded border border-white/12 bg-[#0e1116]/92 px-2.5 py-1 text-[11px] font-mono tabular-nums text-[#cfd5de]">
                  X {hoverCoords.x} · Z {hoverCoords.z}
                </div>
              )}
              {hud.waypoint && (
                <div className="flex items-center gap-1.5 rounded border border-[#facc15]/45 bg-[#1e1a0f]/95 pl-2.5 pr-1 py-0.5 text-[11px] font-semibold text-[#fde047]">
                  <Navigation className="h-3 w-3 shrink-0" />
                  <span className="truncate max-w-[140px] sm:max-w-none">{hud.waypoint.label}</span>
                  <button
                    type="button"
                    onClick={onClearWaypoint}
                    className="min-h-[36px] px-2 text-[#fca5a5] hover:text-white cursor-pointer font-bold"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            {/* Bottom-Right Map Zoom & Center Controls (>=44px touch targets) */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(5.2, Number((z * 1.2).toFixed(2))))}
                className="flex h-11 w-11 items-center justify-center rounded border border-white/15 bg-[#0e1116]/92 text-[#f4f0e6] hover:bg-[#1e242e] cursor-pointer"
                title="Zoom In"
                aria-label="Zoom In"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.32, Number((z * 0.82).toFixed(2))))}
                className="flex h-11 w-11 items-center justify-center rounded border border-white/15 bg-[#0e1116]/92 text-[#f4f0e6] hover:bg-[#1e242e] cursor-pointer"
                title="Zoom Out"
                aria-label="Zoom Out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleCenterOnPlayer}
                className="flex h-11 items-center gap-1 rounded border border-white/15 bg-[#0e1116]/92 px-3 text-[11px] font-bold tracking-wider text-[#f4f0e6] uppercase hover:bg-[#1e242e] cursor-pointer"
                title="Center on Player"
              >
                <MapPin className="h-3.5 w-3.5 text-[#e6b347]" />
                <span>You</span>
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="flex h-11 w-11 items-center justify-center rounded border border-white/15 bg-[#0e1116]/92 text-[#f4f0e6] hover:bg-[#1e242e] cursor-pointer"
                title="Reset Map View"
                aria-label="Reset Map View"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right Sidebar: Key Hubs, Docks, Helipads & Fast Travel */}
          <div
            className={`min-h-0 flex-1 lg:flex-initial w-full lg:w-80 shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-white/10 bg-[#101318] ${
              mobileView === 'locations' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="border-b border-white/10 px-4 py-2.5 flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-widest text-[#e6b347] uppercase">
                Locations &amp; Fast Travel
              </span>
              {hud.wantedLevel > 0 && (
                <span className="text-[10px] font-bold uppercase text-red-400">
                  Evade Police First
                </span>
              )}
            </div>

            {travelNotice && (
              <div className="mx-3 mt-2 rounded border border-red-500/40 bg-red-950/50 px-2.5 py-1.5 text-[11px] text-red-200">
                {travelNotice}
              </div>
            )}

            <div className="touch-pan-y flex-1 overflow-y-auto p-3 space-y-2">
              {destinations.map((dest) => {
                const isBankDest = dest.id.startsWith('shop-bank');
                const Icon =
                  dest.category === 'air'
                    ? Plane
                    : dest.category === 'sea'
                      ? Anchor
                      : dest.category === 'beach'
                        ? Umbrella
                        : isBankDest
                          ? Landmark
                          : dest.category === 'shop'
                            ? Store
                            : MapPin;
                const iconCol =
                  dest.category === 'air'
                    ? 'text-[#60a5fa]'
                    : dest.category === 'sea'
                      ? 'text-[#22d3ee]'
                      : dest.category === 'beach'
                        ? 'text-[#fbbf24]'
                        : isBankDest
                          ? 'text-[#facc15]'
                          : dest.category === 'shop'
                            ? 'text-[#4ade80]'
                            : 'text-[#e6b347]';

                return (
                  <div
                    key={dest.id}
                    className="rounded border border-white/10 bg-[#161a21] p-3 space-y-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconCol}`} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-[#f4f0e6]">
                          {dest.label}
                        </div>
                        <div className="truncate text-[10px] text-[#98a1ae]">
                          {dest.sublabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPan({ x: dest.x, z: dest.z });
                          setZoom(2.7);
                          onSetWaypoint(dest.x, dest.z, dest.label);
                          setMobileView('map');
                        }}
                        className="min-h-[44px] flex-1 rounded border border-white/15 bg-[#1e232c] py-2 text-[11px] font-bold tracking-wider text-[#e9e3d5] uppercase hover:bg-[#2a313d] cursor-pointer"
                      >
                        Set Waypoint
                      </button>
                      <button
                        type="button"
                        disabled={hud.wantedLevel > 0}
                        onClick={() => triggerFastTravel(dest)}
                        className={`min-h-[44px] flex-1 rounded py-2 text-[11px] font-black tracking-wider uppercase ${
                          hud.wantedLevel > 0
                            ? 'bg-white/10 text-[#6e7682] cursor-not-allowed'
                            : 'bg-[#e6b347] text-[#111317] hover:bg-[#f2c65e] cursor-pointer'
                        }`}
                      >
                        Go Here
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
