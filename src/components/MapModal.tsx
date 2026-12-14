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
import { CITY_CONFIGS, HudSnapshot } from '../types/game';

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

const MUMBAI_CENTER = {
  name: 'Bazaar Chowk · Worli Hub',
  sub: 'Central Plaza & Sea Link Corridor',
  spawnX: -8,
  spawnZ: 18,
  centerX: 0,
  centerZ: 0,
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
  const [zoom, setZoom] = useState<number>(2.15);
  const [pan, setPan] = useState<{ x: number; z: number }>({ x: 52, z: 18 });
  const [hoverCoords, setHoverCoords] = useState<{ x: number; z: number } | null>(null);
  const [travelNotice, setTravelNotice] = useState<string | null>(null);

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
    origPanX: 52,
    origPanZ: 18,
  });

  const cityCfg = CITY_CONFIGS.mumbai;

  const destinations = useMemo<QuickDestination[]>(() => {
    const items: QuickDestination[] = [
      {
        id: 'center',
        label: MUMBAI_CENTER.name,
        sublabel: MUMBAI_CENTER.sub,
        x: MUMBAI_CENTER.spawnX,
        z: MUMBAI_CENTER.spawnZ,
        category: 'landmark',
      },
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
        sublabel: 'Runway 09/27 · Planes & Chopper',
        x: hud.airportCoords.x - 24,
        z: hud.airportCoords.z,
        category: 'air',
      },
    ];
    return items;
  }, [hud.shops, hud.beaches, hud.airportCoords.x, hud.airportCoords.z, cityCfg]);

  // Draw Interactive City + Airport + Ocean Map Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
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

    // 3. Urban Land Grid Block Backdrop (-118..worldMaxX, -118..118)
    const landX0 = toSx(-118);
    const landY0 = toSy(-118);
    const landW = (hud.worldMaxX + 118) * zoom;
    const landH = (118 + 118) * zoom;
    ctx.fillStyle = cityCfg.groundMapColor;
    ctx.fillRect(landX0, landY0, landW, landH);

    // Subtle map grid lines every 40m
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let gx = -160; gx <= 280; gx += 40) {
      const sx = toSx(gx);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.stroke();
    }
    for (let gz = -160; gz <= 240; gz += 40) {
      const sy = toSy(gz);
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

    // 6. Mumbai District / Zone Labels
    ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const zoneLabels: [string, number, number, string][] = [
      ['LOWER PAREL · SHAKTI', -88, -68, 'rgba(244, 240, 230, 0.7)'],
      ['BANDRA · LINKING RD', 78, -68, 'rgba(244, 240, 230, 0.7)'],
      ['WORLI KOLIWADA', -86, 86, 'rgba(244, 240, 230, 0.72)'],
      ['BALLARD ESTATE · FORT', 84, 34, 'rgba(244, 240, 230, 0.7)'],
      ['BAZAAR CHOWK', MUMBAI_CENTER.centerX, MUMBAI_CENTER.centerZ, 'rgba(244, 240, 230, 0.76)'],
      [`${cityCfg.airportCode} AIRPORT`, 188, -96, 'rgba(147, 197, 253, 0.85)'],
      [cityCfg.waterLabel.toUpperCase(), 0, 175, 'rgba(125, 211, 252, 0.7)'],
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
  }, [hud, filter, zoom, pan, cityCfg]);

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
    const world = screenToWorld(e.clientX, e.clientY);
    if (world) setHoverCoords(world);

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) {
      dragRef.current.moved = true;
    }
    setPan({
      x: Math.max(-180, Math.min(280, dragRef.current.origPanX - dx / zoom)),
      z: Math.max(-160, Math.min(240, dragRef.current.origPanZ - dy / zoom)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const wasClick = !dragRef.current.moved;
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
    setZoom((z) => Math.max(1.05, Math.min(5.2, Number((z * factor).toFixed(2)))));
  };

  const handleCenterOnPlayer = () => {
    setPan({ x: hud.playerX, z: hud.playerZ });
    setZoom(2.4);
  };

  const handleResetView = () => {
    setPan({ x: 52, z: 18 });
    setZoom(2.15);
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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090b0e]/85 p-3 sm:p-6">
      <div className="flex h-[90dvh] w-full max-w-6xl flex-col overflow-hidden rounded border border-white/15 bg-[#12161c] shadow-2xl">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0e1116] px-4 py-3">
          <div className="flex items-center gap-3">
            <Compass className="h-5 w-5 text-[#e6b347]" />
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-widest text-[#f4f0e6] uppercase">
                {cityCfg.name} City &amp; Harbour Atlas
              </h2>
              <div className="text-[11px] text-[#9ea6b2]">
                Click anywhere on map to place GPS Waypoint · Drag to pan · Scroll to zoom
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'hubs', 'vehicles'] as MapFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded border px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase cursor-pointer ${
                  filter === f
                    ? 'border-[#e6b347] bg-[#2a2212] text-[#f4c554]'
                    : 'border-white/15 bg-[#161b22] text-[#b4bcc7] hover:bg-[#1e242e]'
                }`}
              >
                {f === 'all' ? 'All' : f === 'hubs' ? 'Shops & Docks' : 'Air & Sea'}
              </button>
            ))}

            <button
              type="button"
              onClick={onClose}
              className="ml-2 flex items-center gap-1.5 rounded border border-white/20 bg-[#1c2129] px-3 py-1.5 text-xs font-bold tracking-wider text-[#f4f0e6] uppercase hover:bg-[#272e3a] cursor-pointer"
            >
              <X className="h-3.5 w-3.5 text-[#e6b347]" />
              <span>Close [G / Esc]</span>
            </button>
          </div>
        </div>

        {/* Main Atlas Split Layout */}
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Interactive Map Canvas */}
          <div className="relative min-h-[280px] flex-1 bg-[#101419]">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onWheel={handleWheel}
              className="h-full w-full cursor-crosshair touch-none block"
            />

            {/* Top-Left Legend Overlay */}
            <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-3 rounded border border-white/12 bg-[#0e1116]/90 px-3 py-1.5 text-[10px] font-semibold tracking-wider text-[#d5cec0] uppercase">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 bg-white rotate-45" /> You
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 bg-[#facc15] rotate-45" /> Waypoint
              </span>
              <span className="flex items-center gap-1.5 text-[#f59e0b]">◎ Story Target</span>
              <span className="flex items-center gap-1.5 text-[#ef4444]">● Hostile</span>
              <span className="flex items-center gap-1.5 text-[#38bdf8]">✈ Plane</span>
              <span className="flex items-center gap-1.5 text-[#2dd4bf]">H Chopper</span>
              <span className="flex items-center gap-1.5 text-[#22d3ee]">◆ Speedboat</span>
            </div>

            {/* Bottom-Left Coordinates & Waypoint Bar */}
            <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-2">
              {hoverCoords && (
                <div className="rounded border border-white/12 bg-[#0e1116]/92 px-2.5 py-1 text-[11px] font-mono tabular-nums text-[#cfd5de]">
                  X {hoverCoords.x} · Z {hoverCoords.z}
                </div>
              )}
              {hud.waypoint && (
                <div className="flex items-center gap-2 rounded border border-[#facc15]/45 bg-[#1e1a0f]/95 px-2.5 py-1 text-[11px] font-semibold text-[#fde047]">
                  <Navigation className="h-3 w-3" />
                  <span>{hud.waypoint.label}</span>
                  <button
                    type="button"
                    onClick={onClearWaypoint}
                    className="ml-1 text-[#fca5a5] hover:text-white cursor-pointer font-bold"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            {/* Bottom-Right Map Zoom & Center Controls */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(5.2, Number((z * 1.2).toFixed(2))))}
                className="flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-[#0e1116]/92 text-[#f4f0e6] hover:bg-[#1e242e] cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1.05, Number((z * 0.82).toFixed(2))))}
                className="flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-[#0e1116]/92 text-[#f4f0e6] hover:bg-[#1e242e] cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleCenterOnPlayer}
                className="flex h-9 items-center gap-1 rounded border border-white/15 bg-[#0e1116]/92 px-2.5 text-[11px] font-bold tracking-wider text-[#f4f0e6] uppercase hover:bg-[#1e242e] cursor-pointer"
                title="Center on Player"
              >
                <MapPin className="h-3.5 w-3.5 text-[#e6b347]" />
                <span>You</span>
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-[#0e1116]/92 text-[#f4f0e6] hover:bg-[#1e242e] cursor-pointer"
                title="Reset Map View"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right Sidebar: Key Hubs, Docks, Helipads & Fast Travel */}
          <div className="flex w-full lg:w-80 shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-white/10 bg-[#101318]">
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

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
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
                    className="rounded border border-white/10 bg-[#161a21] p-2.5 space-y-2"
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

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPan({ x: dest.x, z: dest.z });
                          setZoom(2.7);
                          onSetWaypoint(dest.x, dest.z, dest.label);
                        }}
                        className="flex-1 rounded border border-white/15 bg-[#1e232c] py-1 text-[10px] font-bold tracking-wider text-[#e9e3d5] uppercase hover:bg-[#2a313d] cursor-pointer"
                      >
                        Set Waypoint
                      </button>
                      <button
                        type="button"
                        disabled={hud.wantedLevel > 0}
                        onClick={() => triggerFastTravel(dest)}
                        className={`flex-1 rounded py-1 text-[10px] font-black tracking-wider uppercase ${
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
