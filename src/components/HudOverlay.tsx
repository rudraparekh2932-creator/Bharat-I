import {
  Volume2,
  VolumeX,
  Radio,
  Pause,
  Sun,
  Smartphone,
  Heart,
  Shield,
  MapPin,
  Map as MapIcon,
  MousePointer,
} from 'lucide-react';
import { CityId, HudSnapshot, WEAPON_SPECS, WeaponId } from '../types/game';
import { Minimap } from './Minimap';

const CITY_CODES: Record<CityId, string> = {
  mumbai: 'BOM',
  ahmedabad: 'AMD',
  kochi: 'COK',
  delhi: 'DEL',
  chennai: 'MAA',
  thiruvananthapuram: 'TRV',
};

interface HudOverlayProps {
  hud: HudSnapshot;
  isTouchMode: boolean;
  onSelectWeapon: (id: WeaponId) => void;
  onToggleMute: () => void;
  onToggleRadio: () => void;
  onCycleLighting: () => void;
  onCycleCity: () => void;
  onToggleTouchMode: () => void;
  onOpenMap: () => void;
  onTogglePointerLock: () => void;
  onInteract: () => void;
  onPause: () => void;
}

const WEAPON_ORDER: WeaponId[] = ['lathi', 'pistol', 'ak47', 'rpg'];

export function HudOverlay({
  hud,
  isTouchMode,
  onSelectWeapon,
  onToggleMute,
  onToggleRadio,
  onCycleLighting,
  onCycleCity,
  onToggleTouchMode,
  onOpenMap,
  onTogglePointerLock,
  onInteract,
  onPause,
}: HudOverlayProps) {
  const spec = WEAPON_SPECS[hud.activeWeapon];
  const inv = hud.inventory[hud.activeWeapon];
  const spreadPx = Math.max(4, Math.min(26, 7 + hud.crosshairSpread));
  const hpPct = Math.max(0, Math.min(100, (hud.health / Math.max(1, hud.maxHealth)) * 100));
  const armorPct = Math.max(0, Math.min(100, (hud.armor / Math.max(1, hud.maxArmor)) * 100));
  const hpColor = hpPct > 55 ? '#4ea854' : hpPct > 25 ? '#eab308' : '#ef4444';
  const lowHp = hpPct <= 25;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Damage Red Vignette */}
      {hud.damageFlashAlpha > 0.02 && (
        <div
          className="fixed inset-0 border-[12px] sm:border-[18px] border-red-600/60 transition-opacity duration-75"
          style={{ opacity: hud.damageFlashAlpha * 0.7 }}
        />
      )}

      {/* Floating Screen-Projected NPC Speech Bubbles */}
      {hud.npcBubbles.length > 0 && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {hud.npcBubbles.map((b) => {
            const boxStyle =
              b.tone === 'police'
                ? 'border-sky-400/80 bg-[#0e1624]/92 text-sky-100'
                : b.tone === 'panic'
                  ? 'border-red-500/85 bg-[#260d10]/92 text-red-100'
                  : b.tone === 'reply'
                    ? 'border-[#e6b347]/85 bg-[#12151b]/95 text-[#f7f3ea]'
                    : 'border-white/25 bg-[#101215]/88 text-[#ece6d9]';
            const nameColor =
              b.tone === 'police'
                ? 'text-sky-300'
                : b.tone === 'panic'
                  ? 'text-red-300'
                  : 'text-[#f4c554]';
            return (
              <div
                key={b.id}
                className="absolute -translate-x-1/2 -translate-y-full pb-2"
                style={{
                  left: `${b.screenX}%`,
                  top: `${b.screenY}%`,
                  opacity: b.opacity,
                }}
              >
                <div
                  className={`relative max-w-[210px] sm:max-w-[250px] rounded-lg border px-2.5 py-1.5 shadow-xl backdrop-blur-sm ${boxStyle}`}
                >
                  <div className={`text-[9px] font-extrabold tracking-wider uppercase ${nameColor}`}>
                    {b.speaker}
                  </div>
                  <div className="text-[11px] sm:text-xs font-medium leading-snug">
                    “{b.text}”
                  </div>
                  <div className="absolute left-1/2 -bottom-1.5 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b border-inherit bg-inherit" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Top-Left Responsive Controls Bar */}
      <div className="pointer-events-auto fixed top-3 left-3 sm:top-4 sm:left-4 flex max-w-[calc(100vw-116px)] sm:max-w-none flex-wrap items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onPause}
          className="flex min-h-[34px] sm:min-h-[38px] items-center gap-1.5 rounded bg-[#101215]/90 px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold tracking-wider text-[#e9e3d5] border border-white/15 hover:bg-[#1b1f25] cursor-pointer"
          title="Pause (Esc)"
        >
          <Pause className="h-3.5 w-3.5 text-[#eab308]" />
          <span className="hidden sm:inline">ESC</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="flex min-h-[34px] min-w-[34px] sm:min-h-[38px] sm:min-w-[38px] items-center justify-center rounded bg-[#101215]/90 p-1 sm:p-1.5 text-[#e9e3d5] border border-white/15 hover:bg-[#1b1f25] cursor-pointer"
          title={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {hud.muted ? (
            <VolumeX className="h-4 w-4 text-red-400" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#eab308]" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleRadio}
          className={`flex min-h-[34px] sm:min-h-[38px] items-center gap-1.5 rounded px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider border cursor-pointer ${
            hud.radioOn
              ? 'bg-[#2a2212]/95 text-[#f4c554] border-[#eab308]/50'
              : 'bg-[#101215]/90 text-[#9ba3af] border-white/15 hover:text-[#e9e3d5]'
          }`}
          title="Toggle Desi Beats Radio (M)"
        >
          <Radio className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{hud.radioOn ? 'FM 98.3 ON' : 'RADIO [M]'}</span>
          <span className="md:hidden">FM</span>
        </button>

        <button
          type="button"
          onClick={onCycleLighting}
          className="flex min-h-[34px] sm:min-h-[38px] items-center gap-1.5 rounded bg-[#101215]/90 px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold tracking-wider text-[#e9e3d5] border border-white/15 hover:bg-[#1b1f25] uppercase cursor-pointer"
          title="Cycle Time-of-Day Lighting (L)"
        >
          <Sun className="h-3.5 w-3.5 text-[#eab308]" />
          <span className="hidden sm:inline">{hud.lightingPreset} [L]</span>
        </button>

        <button
          type="button"
          onClick={onCycleCity}
          className="flex min-h-[34px] sm:min-h-[38px] items-center gap-1 rounded bg-[#101215]/90 px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-[#e9e3d5] border border-white/15 hover:bg-[#1b1f25] uppercase cursor-pointer"
          title="Switch City (Mumbai / Ahmedabad / Kochi / New Delhi / Chennai / Thiruvananthapuram)"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
          <span className="hidden sm:inline max-w-[125px] truncate lg:max-w-none">{hud.cityName}</span>
          <span className="sm:hidden">{CITY_CODES[hud.cityId]}</span>
        </button>

        <button
          type="button"
          onClick={onOpenMap}
          className={`flex min-h-[34px] sm:min-h-[38px] items-center gap-1 rounded px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider border cursor-pointer ${
            hud.mapOpen
              ? 'bg-[#2a2212]/95 text-[#f4c554] border-[#eab308]/50'
              : 'bg-[#101215]/90 text-[#e9e3d5] border-white/15 hover:bg-[#1b1f25]'
          }`}
          title="Open City & Airport Map (G or Tab)"
        >
          <MapIcon className="h-3.5 w-3.5 text-[#eab308]" />
          <span className="hidden sm:inline">MAP [G]</span>
          <span className="sm:hidden">MAP</span>
        </button>

        {!isTouchMode && (
          <button
            type="button"
            onClick={onTogglePointerLock}
            className={`hidden md:flex min-h-[38px] items-center gap-1 rounded px-2 py-1.5 text-[11px] font-semibold tracking-wider border cursor-pointer ${
              hud.pointerLocked
                ? 'bg-[#2a2212]/95 text-[#f4c554] border-[#eab308]/50'
                : 'bg-[#101215]/90 text-[#cfd5de] border-white/15 hover:bg-[#1b1f25]'
            }`}
            title={hud.pointerLocked ? 'Unlock Mouse Cursor (Esc)' : 'Lock Cursor for FPS Look'}
          >
            <MousePointer className="h-3.5 w-3.5 text-[#eab308]" />
            <span>{hud.pointerLocked ? 'LOCKED' : 'FREE CURSOR'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTouchMode}
          className={`flex min-h-[34px] sm:min-h-[38px] items-center gap-1 rounded px-1.5 sm:px-2 py-1 sm:py-1.5 text-xs font-semibold tracking-wider border cursor-pointer ${
            isTouchMode
              ? 'bg-[#2a2212]/95 text-[#f4c554] border-[#eab308]/50'
              : 'bg-[#101215]/90 text-[#9ba3af] border-white/15 hover:text-[#e9e3d5]'
          }`}
          title="Toggle On-Screen Touch Controls"
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">{isTouchMode ? 'TOUCH ON' : 'TOUCH'}</span>
        </button>
      </div>

      {/* Top-Right GTA IV Status Cluster: Wanted Stars, Cash, Weapon & Ammo */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-5 flex flex-col items-end gap-1 sm:gap-1.5 text-right">
        {/* Wanted Stars + Evasion Cooldown Bar */}
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-0.5 sm:gap-1">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= hud.wantedLevel;
              return (
                <svg
                  key={star}
                  viewBox="0 0 24 24"
                  className={`h-4 w-4 sm:h-6 sm:w-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
                    active ? 'text-[#f3f0e6]' : 'text-black/45'
                  }`}
                  fill={active ? 'currentColor' : 'rgba(20,22,26,0.65)'}
                  stroke={active ? '#111317' : 'rgba(255,255,255,0.18)'}
                  strokeWidth="1.5"
                >
                  <path d="M12 2.4l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 16.96l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.4z" />
                </svg>
              );
            })}
          </div>
          {hud.wantedLevel > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-bold tracking-widest uppercase text-[#f3efe6]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                {hud.wantedCooldownPct <= 0.01 ? 'COOLING DOWN' : 'EVADE'}
              </span>
              <div className="h-1 w-16 sm:w-20 overflow-hidden rounded-full bg-black/60 border border-white/15">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.round(hud.wantedCooldownPct * 100)}%`,
                    backgroundColor: hud.wantedCooldownPct > 0.3 ? '#ef4444' : '#eab308',
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Money & Protected Bank Counter */}
        <div className="tabular-nums text-lg sm:text-2xl font-extrabold tracking-tight text-[#84c47c] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
          ₹{hud.money.toLocaleString('en-IN')}
        </div>
        <div className="tabular-nums text-[10px] sm:text-xs font-bold tracking-wider text-[#facc15] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
          BANK ₹{hud.bankBalance.toLocaleString('en-IN')}
          {hud.bankLoan > 0 ? ` · LOAN ₹${hud.bankLoan.toLocaleString('en-IN')}` : ''}
        </div>
        {hud.bankNotice && (
          <div className="max-w-[240px] sm:max-w-[300px] rounded border border-yellow-400/45 bg-[#101215]/92 px-2.5 py-1 text-[10px] sm:text-[11px] font-bold tracking-wide text-yellow-200 shadow-lg">
            {hud.bankNotice}
          </div>
        )}

        {/* Active Weapon & Ammo */}
        {!hud.inVehicle && (
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 rounded bg-[#101215]/90 px-2.5 py-1 sm:px-3 sm:py-1.5 border border-white/15">
              <span className="text-[11px] sm:text-xs font-bold tracking-widest text-[#e6b347] uppercase">
                {spec.shortName}
              </span>
              {spec.magSize > 0 ? (
                <span className="tabular-nums text-xs sm:text-sm font-bold text-[#f4f1ea]">
                  {hud.reloading ? 'RELOAD...' : `${inv.mag} / ${inv.reserve}`}
                </span>
              ) : (
                <span className="text-[11px] sm:text-xs font-semibold text-[#9ca3af]">MELEE</span>
              )}
            </div>

            {/* Interactive 1-4 Weapon Strip (Works seamlessly with click, tap, wheel, and 1-4 keys) */}
            <div className="pointer-events-auto flex items-center gap-1">
              {WEAPON_ORDER.map((wId, idx) => {
                const selected = wId === hud.activeWeapon;
                return (
                  <button
                    key={wId}
                    type="button"
                    onClick={() => onSelectWeapon(wId)}
                    className={`min-h-[30px] sm:min-h-[26px] rounded px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold tracking-wider uppercase border cursor-pointer ${
                      selected
                        ? 'bg-[#e6b347] text-[#111317] border-[#f4d27a]'
                        : 'bg-[#101215]/85 text-[#c7c2b6] border-white/10 hover:bg-[#1e222a]'
                    }`}
                  >
                    <span className="hidden sm:inline">{idx + 1}·</span>
                    {WEAPON_SPECS[wId].shortName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="hidden sm:block text-[10px] font-semibold tracking-widest text-[#d0c7b7]/80 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          {hud.timeOfDayLabel}
        </div>
      </div>

      {/* Center Dynamic Crosshair (On Foot when Locked, Touch, or Aiming; Free Cursor aims via OS cursor) */}
      {!hud.inVehicle && !hud.activeShop && !hud.mapOpen && (hud.pointerLocked || isTouchMode || hud.isAiming) && (
        <div className="fixed inset-0 flex items-center justify-center">
          <div className="relative h-10 w-10">
            <div className="absolute left-1/2 top-1/2 h-[2px] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
            <div
              className="absolute left-1/2 w-[2px] h-[6px] -translate-x-1/2 bg-white/90 shadow"
              style={{ top: `calc(50% - ${spreadPx + 6}px)` }}
            />
            <div
              className="absolute left-1/2 w-[2px] h-[6px] -translate-x-1/2 bg-white/90 shadow"
              style={{ top: `calc(50% + ${spreadPx}px)` }}
            />
            <div
              className="absolute top-1/2 h-[2px] w-[6px] -translate-y-1/2 bg-white/90 shadow"
              style={{ left: `calc(50% - ${spreadPx + 6}px)` }}
            />
            <div
              className="absolute top-1/2 h-[2px] w-[6px] -translate-y-1/2 bg-white/90 shadow"
              style={{ left: `calc(50% + ${spreadPx}px)` }}
            />
            {hud.hitMarkerAlpha > 0.05 && (
              <div
                className="absolute inset-0 flex items-center justify-center text-red-400 font-bold text-sm"
                style={{ opacity: hud.hitMarkerAlpha }}
              >
                ×
              </div>
            )}
          </div>
        </div>
      )}

      {/* Circular Radar + Health & Armor Bars: Top-Left under controls on Touch Mode, Bottom-Left on Desktop PC/Mac */}
      <div
        className={`fixed flex ${
          isTouchMode
            ? 'top-[90px] min-[400px]:top-14 left-3 flex-row items-start gap-2'
            : 'bottom-4 left-4 flex-col items-start gap-1.5'
        }`}
      >
        {!isTouchMode && (
          <div
            className={`w-[144px] sm:w-[172px] rounded bg-[#101215]/92 px-2.5 py-2 border shadow-lg ${
              lowHp ? 'border-red-500/75' : 'border-white/15'
            }`}
          >
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
              <span className="flex items-center gap-1 text-[#e9e3d5]">
                <Heart className="h-3 w-3" style={{ color: hpColor, fill: hpColor }} />
                HEALTH
              </span>
              <span className="tabular-nums text-[#f4f1ea]">
                {hud.health}/{hud.maxHealth}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-white/12">
              <div
                className="h-full transition-all duration-150"
                style={{ width: `${hpPct}%`, backgroundColor: hpColor }}
              />
            </div>

            <div className="mt-1.5 mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
              <span className="flex items-center gap-1 text-[#cbd5e1]">
                <Shield className="h-3 w-3 text-[#4e96d6]" />
                ARMOR
              </span>
              <span className="tabular-nums text-[#93c5fd]">{hud.armor}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-sm bg-white/12">
              <div
                className="h-full bg-[#4e96d6] transition-all duration-150"
                style={{ width: `${armorPct}%` }}
              />
            </div>
          </div>
        )}

        <Minimap hud={hud} compact={isTouchMode} />

        {isTouchMode && (
          <div
            className={`mt-0.5 w-[108px] sm:w-[132px] rounded bg-[#101215]/92 px-2 py-1.5 border shadow-lg ${
              lowHp ? 'border-red-500/75' : 'border-white/15'
            }`}
          >
            <div className="mb-0.5 flex items-center justify-between text-[9px] sm:text-[10px] font-bold tracking-wider uppercase">
              <span className="flex items-center gap-1 text-[#e9e3d5]">
                <Heart className="h-2.5 w-2.5" style={{ color: hpColor, fill: hpColor }} />
                HP
              </span>
              <span className="tabular-nums text-[#f4f1ea]">{hud.health}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-white/12">
              <div
                className="h-full transition-all duration-150"
                style={{ width: `${hpPct}%`, backgroundColor: hpColor }}
              />
            </div>

            <div className="mt-1 mb-0.5 flex items-center justify-between text-[9px] sm:text-[10px] font-bold tracking-wider uppercase">
              <span className="flex items-center gap-1 text-[#cbd5e1]">
                <Shield className="h-2.5 w-2.5 text-[#4e96d6]" />
                ARM
              </span>
              <span className="tabular-nums text-[#93c5fd]">{hud.armor}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-sm bg-white/12">
              <div
                className="h-full bg-[#4e96d6] transition-all duration-150"
                style={{ width: `${armorPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Center Contextual Interaction Prompt (Clickable on Desktop & Hidden in Touch Mode where Thumb Button appears) */}
      {hud.interactPrompt && !isTouchMode && (
        <button
          type="button"
          onClick={onInteract}
          className="pointer-events-auto fixed bottom-5 left-1/2 -translate-x-1/2 rounded bg-[#101215]/90 px-4 py-1.5 text-xs font-semibold tracking-wider text-[#f3efe6] border border-[#eab308]/40 hover:bg-[#1a1e24] cursor-pointer whitespace-nowrap"
        >
          {hud.interactPrompt}
        </button>
      )}

      {/* Vehicle Telemetry: Top-Right under Cash on Touch Mode (freeing Bottom-Right for pedals), Bottom-Right on PC/Mac */}
      {hud.inVehicle && (
        <div
          className={`fixed flex flex-col items-end gap-1 rounded bg-[#101215]/90 px-3 py-2 sm:px-3.5 sm:py-2.5 border border-white/15 ${
            isTouchMode ? 'top-24 right-3' : 'bottom-5 right-5'
          }`}
        >
          <div className="text-[10px] sm:text-[11px] font-bold tracking-widest text-[#e6b347] uppercase">
            {hud.vehicleName}
          </div>
          <div className="flex items-baseline gap-2.5">
            {hud.vehicleDomain === 'air' && (
              <div className="flex items-baseline gap-1 border-r border-white/15 pr-2.5">
                <span className="tabular-nums text-lg sm:text-xl font-black text-[#38bdf8]">
                  {hud.altitudeM}
                </span>
                <span className="text-[9px] sm:text-[10px] font-bold text-[#93c5fd]">ALT M</span>
              </div>
            )}
            <div className="flex items-baseline gap-1.5">
              <span className="tabular-nums text-2xl sm:text-3xl font-black text-[#f4f1ea]">
                {hud.speedKmh}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold text-[#9ba3ad]">KM/H</span>
            </div>
          </div>
          <div className="h-1.5 w-24 sm:w-28 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${Math.round(hud.vehicleHpPct * 100)}%`,
                backgroundColor: hud.vehicleHpPct > 0.35 ? '#eab308' : '#ef4444',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
