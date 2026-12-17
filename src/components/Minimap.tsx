import { useEffect, useRef } from 'react';
import { CITY_CONFIGS, CityId, HudSnapshot } from '../types/game';

interface MinimapProps {
  hud: HudSnapshot;
  compact?: boolean;
}

const MAP_SCALE = 0.78; // pixels per world meter

export function Minimap({ hud, compact = false }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticMapRef = useRef<{
    canvas: HTMLCanvasElement;
    cityId: CityId;
    roads: HudSnapshot['roads'];
    buildings: HudSnapshot['buildings'];
    maxX: number;
    maxZ: number;
  } | null>(null);
  const fovGradRef = useRef<CanvasGradient | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 172;
    const half = size / 2;
    const radius = 71;
    const scale = MAP_SCALE;

    // Build/reuse cached static city canvas (waterfront, roads, buildings across multi-km grid)
    if (
      !staticMapRef.current ||
      staticMapRef.current.cityId !== hud.cityId ||
      staticMapRef.current.roads !== hud.roads ||
      staticMapRef.current.buildings !== hud.buildings
    ) {
      const minX = hud.worldMinX - 80;
      const maxX = hud.worldMaxX + 80;
      const minZ = hud.worldMinZ - 80;
      const maxZ = 340;
      const offW = Math.ceil((maxX - minX) * scale);
      const offH = Math.ceil((maxZ - minZ) * scale);
      const offCanvas = document.createElement('canvas');
      offCanvas.width = offW;
      offCanvas.height = offH;
      const octx = offCanvas.getContext('2d');
      if (octx) {
        const toOffX = (wx: number) => (maxX - wx) * scale;
        const toOffY = (wz: number) => (maxZ - wz) * scale;

        const cityCfg = CITY_CONFIGS[hud.cityId];

        // Urban base terrain color per city
        octx.fillStyle = cityCfg.groundMapColor;
        octx.fillRect(0, 0, offW, offH);

        // City waterfront south (z > 118)
        octx.fillStyle = cityCfg.waterMapColor;
        octx.fillRect(0, 0, offW, Math.max(0, toOffY(118)));

        // Roads, Docks, Helipads, Plazas, Ponds, Lawns, Airport Apron & Runway
        for (const r of hud.roads) {
          const rx = toOffX(r.x) - (r.w * scale) / 2;
          const rz = toOffY(r.z) - (r.d * scale) / 2;
          if (r.kind === 'runway') {
            octx.fillStyle = '#1d222b';
            octx.fillRect(rx, rz, r.w * scale, r.d * scale);
            octx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
            octx.lineWidth = 1.6;
            octx.setLineDash([7, 6]);
            octx.beginPath();
            octx.moveTo(toOffX(r.x), rz + 4);
            octx.lineTo(toOffX(r.x), rz + r.d * scale - 4);
            octx.stroke();
            octx.setLineDash([]);
          } else if (r.kind === 'apron') {
            octx.fillStyle = '#2d333d';
            octx.fillRect(rx, rz, r.w * scale, r.d * scale);
          } else if (r.kind === 'pond') {
            octx.fillStyle = cityCfg.waterMapColor;
            octx.fillRect(rx, rz, r.w * scale, r.d * scale);
          } else if (r.kind === 'lawn') {
            octx.fillStyle = '#244024';
            octx.fillRect(rx, rz, r.w * scale, r.d * scale);
          } else if (r.kind === 'plaza') {
            octx.fillStyle = '#2c313a';
            octx.fillRect(rx, rz, r.w * scale, r.d * scale);
          } else if (r.kind === 'beach') {
            octx.fillStyle = '#cfa866';
            octx.fillRect(rx, rz, r.w * scale, r.d * scale);
            octx.fillStyle = 'rgba(245, 223, 176, 0.55)';
            octx.fillRect(rx, rz, r.w * scale, Math.min(2.2, r.d * scale));
          } else if (r.kind === 'dock') {
            octx.fillStyle = '#7c5534';
            octx.fillRect(rx, rz, r.w * scale, r.d * scale);
            octx.strokeStyle = '#c4935e';
            octx.lineWidth = 1;
            octx.strokeRect(rx, rz, r.w * scale, r.d * scale);
          } else if (r.kind === 'helipad') {
            octx.fillStyle = '#252a33';
            octx.fillRect(rx, rz, r.w * scale, r.d * scale);
            octx.strokeStyle = '#eab308';
            octx.lineWidth = 1;
            octx.beginPath();
            octx.arc(toOffX(r.x), toOffY(r.z), Math.min(r.w, r.d) * scale * 0.34, 0, Math.PI * 2);
            octx.stroke();
          } else {
            octx.fillStyle = '#363c44';
            octx.fillRect(rx, rz, r.w * scale, r.d * scale);
          }
        }

        // Buildings (tinted with each city's distinct roof/architecture palette)
        octx.strokeStyle = '#121518';
        octx.lineWidth = 1;
        for (const b of hud.buildings) {
          const bw = b.w * scale;
          const bd = b.d * scale;
          const bx = toOffX(b.x) - bw / 2;
          const bz = toOffY(b.z) - bd / 2;
          octx.fillStyle = b.color || '#24282e';
          octx.fillRect(bx, bz, bw, bd);
          octx.strokeRect(bx, bz, bw, bd);
        }
      }
      staticMapRef.current = {
        canvas: offCanvas,
        cityId: hud.cityId,
        roads: hud.roads,
        buildings: hud.buildings,
        maxX,
        maxZ,
      };
    }

    ctx.clearRect(0, 0, size, size);

    // Outer dark bezel
    ctx.beginPath();
    ctx.arc(half, half, radius + 9, 0, Math.PI * 2);
    ctx.fillStyle = '#0d0f12';
    ctx.fill();

    // GTA IV Health Arc (left semicircle, bottom to top)
    const hpPct = Math.max(0, Math.min(1, hud.health / hud.maxHealth));
    ctx.lineWidth = 5;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(half, half, radius + 4.5, Math.PI * 0.54, Math.PI * 1.46);
    ctx.strokeStyle = 'rgba(42, 72, 46, 0.55)';
    ctx.stroke();

    if (hpPct > 0) {
      const startA = Math.PI * 0.54;
      const endA = startA + Math.PI * 0.92 * hpPct;
      ctx.beginPath();
      ctx.arc(half, half, radius + 4.5, startA, endA);
      ctx.strokeStyle = hpPct > 0.3 ? '#4ea854' : '#d63e3e';
      ctx.stroke();
    }

    // GTA IV Armor Arc (right semicircle, bottom to top)
    const armorPct = Math.max(0, Math.min(1, hud.armor / hud.maxArmor));
    ctx.beginPath();
    ctx.arc(half, half, radius + 4.5, -Math.PI * 0.46, Math.PI * 0.46);
    ctx.strokeStyle = 'rgba(42, 68, 92, 0.55)';
    ctx.stroke();

    if (armorPct > 0) {
      const startA = Math.PI * 0.46;
      const endA = startA - Math.PI * 0.92 * armorPct;
      ctx.beginPath();
      ctx.arc(half, half, radius + 4.5, startA, endA, true);
      ctx.strokeStyle = '#4e96d6';
      ctx.stroke();
    }

    // Clip inner radar circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, radius - 1, 0, Math.PI * 2);
    ctx.clip();

    // Radar ground
    ctx.fillStyle = CITY_CONFIGS[hud.cityId].groundMapColor;
    ctx.fillRect(0, 0, size, size);

    // Rotate world relative to player camera yaw (camera forward is UP on radar)
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(hud.playerYaw);

    const toLocalX = (wx: number) => -(wx - hud.playerX) * scale;
    const toLocalY = (wz: number) => -(wz - hud.playerZ) * scale;

    if (staticMapRef.current) {
      const { canvas: offCanvas, maxX, maxZ } = staticMapRef.current;
      ctx.drawImage(offCanvas, (hud.playerX - maxX) * scale, (hud.playerZ - maxZ) * scale);
    }

    // 1. Pickups (Green Diamonds)
    for (const blip of hud.blips) {
      if (blip.type !== 'pickup') continue;
      const bx = toLocalX(blip.x);
      const bz = toLocalY(blip.z);
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#0d0f12';
      ctx.lineWidth = 1;
      ctx.fillRect(bx - 2.2, bz - 2.2, 4.4, 4.4);
      ctx.strokeRect(bx - 2.2, bz - 2.2, 4.4, 4.4);
    }

    // 2. Pedestrians (Warm Peach-Cream Dots)
    for (const blip of hud.blips) {
      if (blip.type !== 'pedestrian') continue;
      const bx = toLocalX(blip.x);
      const bz = toLocalY(blip.z);
      ctx.fillStyle = '#f3d19c';
      ctx.strokeStyle = '#111317';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(bx, bz, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 3. Vehicles (Land Cars, Planes, Helicopters & Boats)
    for (const blip of hud.blips) {
      if (blip.type !== 'vehicle') continue;
      const bx = toLocalX(blip.x);
      const bz = toLocalY(blip.z);
      if (blip.kind === 'plane') {
        ctx.save();
        ctx.translate(bx, bz);
        ctx.rotate(-(blip.yaw ?? 0));
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0d0f12';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -5.5);
        ctx.lineTo(4.8, 2.5);
        ctx.lineTo(1.2, 2.0);
        ctx.lineTo(1.8, 4.8);
        ctx.lineTo(-1.8, 4.8);
        ctx.lineTo(-1.2, 2.0);
        ctx.lineTo(-4.8, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (blip.kind === 'helicopter') {
        ctx.save();
        ctx.translate(bx, bz);
        ctx.rotate(-hud.playerYaw);
        ctx.fillStyle = '#2dd4bf';
        ctx.strokeStyle = '#0d0f12';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0d0f12';
        ctx.font = 'bold 6.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('H', 0, 0.5);
        ctx.restore();
      } else if (blip.kind === 'boat') {
        ctx.save();
        ctx.translate(bx, bz);
        ctx.rotate(-(blip.yaw ?? 0));
        ctx.fillStyle = '#22d3ee';
        ctx.strokeStyle = '#0d0f12';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(2.8, 0);
        ctx.lineTo(2.2, 4.2);
        ctx.lineTo(-2.2, 4.2);
        ctx.lineTo(-2.8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        const isYellowCabOrAuto = blip.kind === 'taxi' || blip.kind === 'auto';
        ctx.save();
        ctx.translate(bx, bz);
        ctx.rotate(-(blip.yaw ?? 0));
        ctx.fillStyle = isYellowCabOrAuto ? '#f0b429' : '#cbd5e1';
        ctx.strokeStyle = '#0d0f12';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -4.2);
        ctx.lineTo(2.8, 3.2);
        ctx.lineTo(-2.8, 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Police Units (Flashing Red/Blue Blips)
    const flash = Math.floor(Date.now() / 160) % 2 === 0;
    for (const blip of hud.blips) {
      if (blip.type !== 'police') continue;
      const bx = toLocalX(blip.x);
      const bz = toLocalY(blip.z);
      ctx.fillStyle = flash ? '#ef4444' : '#3b82f6';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(bx, bz, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 4B. Syndicate Enemy Hostiles (Crimson Tactical Dots)
    for (const blip of hud.blips) {
      if (blip.type !== 'enemy') continue;
      const bx = toLocalX(blip.x);
      const bz = toLocalY(blip.z);
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#fef2f2';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(bx, bz, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 5. Shops (Gun = G Amber, Car = C Sky, Paan = P Emerald, Bank = ₹ Gold) - drawn upright relative to radar
    for (const blip of hud.blips) {
      if (blip.type !== 'shop') continue;
      const bx = toLocalX(blip.x);
      const bz = toLocalY(blip.z);
      const bg =
        blip.shopKind === 'gun'
          ? '#f59e0b'
          : blip.shopKind === 'car'
            ? '#38bdf8'
            : blip.shopKind === 'bank'
              ? '#facc15'
              : '#4ade80';
      const label =
        blip.shopKind === 'gun'
          ? 'G'
          : blip.shopKind === 'car'
            ? 'C'
            : blip.shopKind === 'bank'
              ? '₹'
              : 'P';
      ctx.save();
      ctx.translate(bx, bz);
      ctx.rotate(-hud.playerYaw);
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#0d0f12';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0d0f12';
      ctx.font = 'bold 7.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
    }

    // 5B. Airport Blip (Sky-Indigo Plane Badge)
    for (const blip of hud.blips) {
      if (blip.type !== 'airport') continue;
      const bx = toLocalX(blip.x);
      const bz = toLocalY(blip.z);
      ctx.save();
      ctx.translate(bx, bz);
      ctx.rotate(-hud.playerYaw);
      ctx.fillStyle = '#60a5fa';
      ctx.strokeStyle = '#0d0f12';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0d0f12';
      ctx.font = 'bold 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✈', 0, 0.5);
      ctx.restore();
    }

    // 5C. User GPS Waypoint (Gold Diamond)
    for (const blip of hud.blips) {
      if (blip.type !== 'waypoint') continue;
      const bx = toLocalX(blip.x);
      const bz = toLocalY(blip.z);
      ctx.save();
      ctx.translate(bx, bz);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0d0f12';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-4.5, -4.5, 9, 9);
      ctx.strokeRect(-4.5, -4.5, 9, 9);
      ctx.restore();
    }

    // 5D. Story Objective Target (Amber Ring + Core)
    for (const blip of hud.blips) {
      if (blip.type !== 'story') continue;
      const bx = toLocalX(blip.x);
      const bz = toLocalY(blip.z);
      ctx.save();
      ctx.translate(bx, bz);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#0d0f12';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-3.8, -3.8, 7.6, 7.6);
      ctx.strokeRect(-3.8, -3.8, 7.6, 7.6);
      ctx.restore();
    }

    ctx.restore(); // end world transform

    // Radar Range Ring & Crosshair Ticks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(half, half, radius * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Player Camera FOV Cone
    ctx.save();
    ctx.translate(half, half);
    if (!fovGradRef.current) {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 0.65);
      g.addColorStop(0, 'rgba(245, 240, 224, 0.24)');
      g.addColorStop(1, 'rgba(245, 240, 224, 0)');
      fovGradRef.current = g;
    }
    ctx.fillStyle = fovGradRef.current;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius * 0.65, -Math.PI * 0.66, -Math.PI * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end circular clip

    // Perimeter Threat, Shop, Airport, Story & Waypoint Indicators (outside radar radius)
    const cosY = Math.cos(hud.playerYaw);
    const sinY = Math.sin(hud.playerYaw);
    for (const blip of hud.blips) {
      if (
        blip.type !== 'police' &&
        blip.type !== 'enemy' &&
        blip.type !== 'shop' &&
        blip.type !== 'airport' &&
        blip.type !== 'waypoint' &&
        blip.type !== 'story'
      ) {
        continue;
      }
      const lx = -(blip.x - hud.playerX) * scale;
      const lz = -(blip.z - hud.playerZ) * scale;
      const rx = lx * cosY - lz * sinY;
      const ry = lx * sinY + lz * cosY;
      const dist = Math.hypot(rx, ry);
      if (dist > radius - 4) {
        const ang = Math.atan2(ry, rx);
        const ex = half + Math.cos(ang) * (radius - 2);
        const ey = half + Math.sin(ang) * (radius - 2);
        if (blip.type === 'police') {
          ctx.fillStyle = flash ? '#ef4444' : '#3b82f6';
          ctx.beginPath();
          ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (blip.type === 'enemy') {
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(ex, ey, 3.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (blip.type === 'story') {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-3, -3, 6, 6);
          ctx.restore();
        } else if (blip.type === 'waypoint') {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#0d0f12';
          ctx.lineWidth = 1.2;
          ctx.fillRect(-4, -4, 8, 8);
          ctx.strokeRect(-4, -4, 8, 8);
          ctx.restore();
        } else if (blip.type === 'airport') {
          ctx.fillStyle = '#60a5fa';
          ctx.strokeStyle = '#0d0f12';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0d0f12';
          ctx.font = 'bold 7.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✈', ex, ey + 0.5);
        } else {
          const bg =
            blip.shopKind === 'gun'
              ? '#f59e0b'
              : blip.shopKind === 'car'
                ? '#38bdf8'
                : blip.shopKind === 'bank'
                  ? '#facc15'
                  : '#4ade80';
          const label =
            blip.shopKind === 'gun'
              ? 'G'
              : blip.shopKind === 'car'
                ? 'C'
                : blip.shopKind === 'bank'
                  ? '₹'
                  : 'P';
          ctx.fillStyle = bg;
          ctx.strokeStyle = '#0d0f12';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(ex, ey, 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0d0f12';
          ctx.font = 'bold 6.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, ex, ey + 0.5);
        }
      }
    }

    // Player Center Arrow (pointing straight UP)
    ctx.save();
    ctx.translate(half, half);
    ctx.fillStyle = '#f5f2ea';
    ctx.strokeStyle = '#0d0f12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5.2);
    ctx.lineTo(0, 2.6);
    ctx.lineTo(-5, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // North Marker on Rim (-Z in world)
    const northAngle = hud.playerYaw + Math.PI / 2;
    const nx = half + Math.cos(northAngle) * (radius - 1);
    const ny = half + Math.sin(northAngle) * (radius - 1);
    ctx.beginPath();
    ctx.arc(nx, ny, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#0d0f12';
    ctx.fill();
    ctx.fillStyle = '#e5b84b';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', nx, ny + 0.5);
  }, [hud]);

  return (
    <div className="relative flex flex-col items-start gap-1">
      <canvas
        ref={canvasRef}
        width={172}
        height={172}
        className={`${
          compact
            ? 'h-[80px] w-[80px] min-[400px]:h-[92px] min-[400px]:w-[92px]'
            : 'h-[144px] w-[144px] sm:h-[172px] sm:w-[172px]'
        } drop-shadow-[0_4px_14px_rgba(0,0,0,0.8)]`}
      />
      <div
        className={`flex items-center gap-2 rounded bg-[#101215]/92 px-1.5 sm:px-2 py-0.5 border border-white/12 ${
          compact ? 'max-w-[92px] min-[400px]:max-w-[106px]' : 'ml-1'
        }`}
      >
        <span className="truncate text-[9px] sm:text-[11px] font-semibold tracking-wider text-[#e2dacb] uppercase">
          {hud.cityName} · {hud.district}
        </span>
        {!compact && (
          <span className="hidden sm:inline text-[9px] font-semibold text-[#9aa3af] tracking-wide">
            · <span className="text-[#f59e0b]">G</span> GUN ·{' '}
            <span className="text-[#38bdf8]">C</span> CAR ·{' '}
            <span className="text-[#4ade80]">P</span> PAAN
          </span>
        )}
      </div>
    </div>
  );
}
