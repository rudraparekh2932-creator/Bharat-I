import { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Radio,
  Pause,
  Sun,
  Smartphone,
  Heart,
  Shield,
  Film,
  Globe,
  KeyRound,
  Map as MapIcon,
  MousePointer,
  Zap,
  Home,
  ShoppingBag,
  Coins,
  Crown,
  Gauge,
  AlertTriangle,
  X,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { HudSnapshot, WEAPON_SPECS, WeaponId } from '../types/game';
import { Minimap } from './Minimap';

interface HudOverlayProps {
  hud: HudSnapshot;
  isTouchMode: boolean;
  onSelectWeapon: (id: WeaponId) => void;
  onCycleCity: () => void;
  onOpenCheats: () => void;
  onToggleMute: () => void;
  onToggleRadio: () => void;
  onCycleLighting: () => void;
  onOpenStoryMenu: () => void;
  onExitStoryMode: () => void;
  onToggleTouchMode: () => void;
  onOpenMap: () => void;
  onOpenStore: () => void;
  onTogglePointerLock: () => void;
  onInteract: () => void;
  onPause: () => void;
  onMainMenu: () => void;
}

const WEAPON_ORDER: WeaponId[] = ['lathi', 'pistol', 'ak47', 'rpg'];

function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function HudOverlay({
  hud,
  isTouchMode,
  onSelectWeapon,
  onCycleCity,
  onOpenCheats,
  onToggleMute,
  onToggleRadio,
  onCycleLighting,
  onOpenStoryMenu,
  onExitStoryMode,
  onToggleTouchMode,
  onOpenMap,
  onOpenStore,
  onTogglePointerLock,
  onInteract,
  onPause,
  onMainMenu,
}: HudOverlayProps) {
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [missionCollapsed, setMissionCollapsed] = useState(false);

  // CutsceneOverlay owns the entire screen while a 3D cutscene is playing
  if (hud.story.cutscene) {
    return null;
  }

  const spec = WEAPON_SPECS[hud.activeWeapon];
  const inv = hud.inventory[hud.activeWeapon];
  const spreadPx = Math.max(4, Math.min(26, 7 + hud.crosshairSpread));
  const hpPct = Math.max(0, Math.min(100, (hud.health / Math.max(1, hud.maxHealth)) * 100));
  const armorPct = Math.max(0, Math.min(100, (hud.armor / Math.max(1, hud.maxArmor)) * 100));
  const staminaPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const staminaColor = hud.staminaExhausted ? '#d97706' : hud.isSprinting ? '#facc15' : '#e6b347';
  const hpColor = hpPct > 55 ? '#4ea854' : hpPct > 25 ? '#eab308' : '#ef4444';
  const lowHp = hpPct <= 25;
  const story = hud.story;
  const showCrosshair =
    !hud.inVehicle &&
    !hud.activeShop &&
    !hud.mapOpen &&
    !hud.storeOpen &&
    !story.missionResult &&
    (hud.pointerLocked || isTouchMode || hud.isAiming);

  const cycleWeapon = () => {
    const idx = WEAPON_ORDER.indexOf(hud.activeWeapon);
    onSelectWeapon(WEAPON_ORDER[(idx + 1) % WEAPON_ORDER.length]);
  };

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
                  className={`relative max-w-[190px] sm:max-w-[250px] rounded-lg border px-2.5 py-1.5 shadow-xl backdrop-blur-sm ${boxStyle}`}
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

      {/* Top-Left Compact Mobile Bar (<= 15% sticky height, zero wrapping) */}
      <div
        className={`pointer-events-auto fixed top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.625rem,env(safe-area-inset-left))] flex flex-col items-start gap-1.5 ${
          isTouchMode ? 'lg:hidden' : 'md:hidden'
        }`}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              onPause();
            }}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded bg-[#101215]/92 px-2.5 text-xs font-semibold text-[#e9e3d5] border border-white/15 active:bg-[#1b1f25] cursor-pointer"
            aria-label="Pause Menu"
          >
            <Pause className="h-4 w-4 text-[#eab308]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              onOpenStoryMenu();
            }}
            className="flex min-h-[44px] items-center gap-1 rounded bg-[#101215]/92 px-2.5 text-[11px] font-bold tracking-wider text-[#f4c554] border border-[#e6b347]/40 uppercase active:bg-[#1b1f25] cursor-pointer"
          >
            <Film className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
            <span>STORY</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              onOpenMap();
            }}
            className={`flex min-h-[44px] items-center gap-1 rounded px-2.5 text-[11px] font-bold tracking-wider border uppercase cursor-pointer ${
              hud.mapOpen
                ? 'bg-[#2a2212]/95 text-[#f4c554] border-[#eab308]/50'
                : 'bg-[#101215]/92 text-[#e9e3d5] border-white/15 active:bg-[#1b1f25]'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 text-[#eab308]" />
            <span>MAP</span>
          </button>

          <button
            type="button"
            onClick={() => setMoreMenuOpen((prev) => !prev)}
            className={`flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded px-2 text-[11px] font-bold tracking-wider border uppercase cursor-pointer ${
              moreMenuOpen
                ? 'bg-[#e6b347] text-[#111317] border-[#f4d27a]'
                : 'bg-[#101215]/92 text-[#e9e3d5] border-white/15 active:bg-[#1b1f25]'
            }`}
            aria-label="More Controls"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>

        {/* Collapsible Secondary Controls Drawer */}
        {moreMenuOpen && (
          <div className="w-[min(84vw,268px)] rounded-lg border border-white/15 bg-[#101318]/96 p-2 shadow-2xl backdrop-blur-md">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  onMainMenu();
                }}
                className="flex min-h-[44px] items-center gap-2 rounded border border-[#e6b347]/35 bg-[#161a22] px-2.5 text-[11px] font-bold tracking-wider text-[#f4f0e6] uppercase cursor-pointer"
              >
                <Home className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
                <span>Main Menu</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  onOpenStore();
                }}
                className="flex min-h-[44px] items-center gap-2 rounded border border-[#e6b347]/45 bg-[#1c1810] px-2.5 text-[11px] font-bold tracking-wider text-[#f4c554] uppercase cursor-pointer"
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
                <span>Store</span>
              </button>

              {!story.storyModeActive && (
                <button
                  type="button"
                  onClick={() => {
                    onCycleCity();
                  }}
                  className="col-span-2 flex min-h-[44px] items-center justify-between gap-2 rounded border border-white/15 bg-[#161a22] px-2.5 text-[11px] font-bold tracking-wider text-[#f4f0e6] uppercase cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
                    <span className="truncate">City: {hud.cityName}</span>
                  </span>
                  <span className="text-[10px] text-[#e6b347]">Switch</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  onOpenCheats();
                }}
                className="flex min-h-[44px] items-center gap-2 rounded border border-white/15 bg-[#161a22] px-2.5 text-[11px] font-bold tracking-wider text-[#e9e3d5] uppercase cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
                <span>Cheats{hud.activeCheats.length > 0 ? ` (${hud.activeCheats.length})` : ''}</span>
              </button>

              <button
                type="button"
                onClick={onCycleLighting}
                className="flex min-h-[44px] items-center gap-2 rounded border border-white/15 bg-[#161a22] px-2.5 text-[11px] font-bold tracking-wider text-[#e9e3d5] uppercase cursor-pointer"
              >
                <Sun className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
                <span className="truncate">{hud.lightingPreset}</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="flex min-h-[44px] items-center gap-2 rounded border border-white/15 bg-[#161a22] px-2.5 text-[11px] font-bold tracking-wider text-[#e9e3d5] uppercase cursor-pointer"
              >
                {hud.muted ? (
                  <VolumeX className="h-3.5 w-3.5 shrink-0 text-red-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
                )}
                <span>{hud.muted ? 'Unmute' : 'Sound On'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleRadio}
                className={`flex min-h-[44px] items-center gap-2 rounded border px-2.5 text-[11px] font-bold tracking-wider uppercase cursor-pointer ${
                  hud.radioOn
                    ? 'border-[#eab308]/50 bg-[#2a2212] text-[#f4c554]'
                    : 'border-white/15 bg-[#161a22] text-[#9ba3af]'
                }`}
              >
                <Radio className="h-3.5 w-3.5 shrink-0" />
                <span>{hud.radioOn ? 'FM On' : 'FM Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  onToggleTouchMode();
                }}
                className={`col-span-2 flex min-h-[44px] items-center justify-center gap-2 rounded border px-2.5 text-[11px] font-bold tracking-wider uppercase cursor-pointer ${
                  isTouchMode
                    ? 'border-[#eab308]/50 bg-[#2a2212] text-[#f4c554]'
                    : 'border-white/15 bg-[#161a22] text-[#9ba3af]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" />
                <span>{isTouchMode ? 'Touch Controls: ON' : 'Touch Controls: OFF'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Top-Left Desktop / Wide Tablet Controls Bar */}
      <div
        className={`pointer-events-auto fixed top-4 left-4 hidden flex-wrap items-center gap-1.5 lg:gap-2 ${
          isTouchMode ? 'lg:flex' : 'md:flex'
        }`}
      >
        <button
          type="button"
          onClick={onPause}
          className="flex min-h-[38px] items-center gap-1.5 rounded bg-[#101215]/90 px-2.5 py-1.5 text-xs font-semibold tracking-wider text-[#e9e3d5] border border-white/15 hover:bg-[#1b1f25] cursor-pointer"
          title="Pause (Esc)"
        >
          <Pause className="h-3.5 w-3.5 text-[#eab308]" />
          <span>ESC</span>
        </button>

        <button
          type="button"
          onClick={onMainMenu}
          className="flex min-h-[38px] items-center gap-1.5 rounded bg-[#101215]/90 px-2.5 py-1.5 text-xs font-semibold tracking-wider text-[#e9e3d5] border border-[#e6b347]/35 hover:border-[#e6b347] hover:bg-[#1b1f25] cursor-pointer"
          title="Return to Main Menu"
        >
          <Home className="h-3.5 w-3.5 text-[#eab308]" />
          <span>MAIN MENU</span>
        </button>

        <button
          type="button"
          onClick={onOpenStoryMenu}
          className="flex min-h-[38px] items-center gap-1.5 rounded bg-[#101215]/90 px-2.5 py-1.5 text-xs font-semibold tracking-wider text-[#f4c554] border border-[#e6b347]/40 hover:border-[#e6b347] hover:bg-[#1b1f25] uppercase cursor-pointer"
          title="Open 6-City Aegis Horizon Story Chapters"
        >
          <Film className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
          <span>STORY</span>
        </button>

        {!story.storyModeActive && (
          <button
            type="button"
            onClick={onCycleCity}
            className="flex min-h-[38px] items-center gap-1.5 rounded bg-[#101215]/90 px-2.5 py-1.5 text-xs font-semibold tracking-wider text-[#f4f0e6] border border-white/20 hover:border-[#e6b347] hover:bg-[#1b1f25] uppercase cursor-pointer"
            title="Switch Free Play City (6 Cities · No Story)"
          >
            <Globe className="h-3.5 w-3.5 shrink-0 text-[#eab308]" />
            <span className="max-w-[110px] truncate">{hud.cityName}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenCheats}
          className={`flex min-h-[38px] items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold tracking-wider border uppercase cursor-pointer ${
            hud.activeCheats.length > 0
              ? 'bg-[#2a2212]/95 text-[#f4c554] border-[#eab308]/55'
              : 'bg-[#101215]/90 text-[#e9e3d5] border-white/15 hover:border-[#e6b347] hover:bg-[#1b1f25]'
          }`}
          title="Open Cheat Codes (5 Codes)"
        >
          <KeyRound className="h-3.5 w-3.5 text-[#eab308]" />
          <span>CHEATS{hud.activeCheats.length > 0 ? ` (${hud.activeCheats.length})` : ''}</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded bg-[#101215]/90 p-1.5 text-[#e9e3d5] border border-white/15 hover:bg-[#1b1f25] cursor-pointer"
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
          className={`flex min-h-[38px] items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-semibold tracking-wider border cursor-pointer ${
            hud.radioOn
              ? 'bg-[#2a2212]/95 text-[#f4c554] border-[#eab308]/50'
              : 'bg-[#101215]/90 text-[#9ba3af] border-white/15 hover:text-[#e9e3d5]'
          }`}
          title={`Toggle ${hud.radioStation} Radio (M)`}
        >
          <Radio className="h-3.5 w-3.5" />
          <span>{hud.radioOn ? 'RADIO ON' : 'RADIO [M]'}</span>
        </button>

        <button
          type="button"
          onClick={onCycleLighting}
          className="flex min-h-[38px] items-center gap-1.5 rounded bg-[#101215]/90 px-2.5 py-1.5 text-xs font-semibold tracking-wider text-[#e9e3d5] border border-white/15 hover:bg-[#1b1f25] uppercase cursor-pointer"
          title="Cycle Time-of-Day Lighting (L)"
        >
          <Sun className="h-3.5 w-3.5 text-[#eab308]" />
          <span>{hud.lightingPreset} [L]</span>
        </button>

        <button
          type="button"
          onClick={onOpenMap}
          className={`flex min-h-[38px] items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold tracking-wider border cursor-pointer ${
            hud.mapOpen
              ? 'bg-[#2a2212]/95 text-[#f4c554] border-[#eab308]/50'
              : 'bg-[#101215]/90 text-[#e9e3d5] border-white/15 hover:bg-[#1b1f25]'
          }`}
          title={`Open ${hud.cityName} Metro & Coast Map (G or Tab)`}
        >
          <MapIcon className="h-3.5 w-3.5 text-[#eab308]" />
          <span>MAP [G]</span>
        </button>

        <button
          type="button"
          onClick={onOpenStore}
          className={`flex min-h-[38px] items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-bold tracking-wider border cursor-pointer ${
            hud.storeOpen
              ? 'bg-[#e6b347] text-[#111317] border-[#f4d27a]'
              : 'bg-[#1a1811]/95 text-[#f4c554] border-[#e6b347]/45 hover:border-[#e6b347] hover:bg-[#2a2315]'
          }`}
          title="Open Bharat Store (Cash Packs, VIP Pass, Air-Drops)"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>STORE</span>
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
          className={`flex min-h-[38px] items-center gap-1 rounded px-2 py-1.5 text-xs font-semibold tracking-wider border cursor-pointer ${
            isTouchMode
              ? 'bg-[#2a2212]/95 text-[#f4c554] border-[#eab308]/50'
              : 'bg-[#101215]/90 text-[#9ba3af] border-white/15 hover:text-[#e9e3d5]'
          }`}
          title="Toggle On-Screen Touch Controls"
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span>{isTouchMode ? 'TOUCH ON' : 'TOUCH'}</span>
        </button>
      </div>

      {/* Active Story Mission Objective Tracker */}
      {story.storyModeActive && !story.missionResult && (
        <div
          className={`pointer-events-auto fixed left-1/2 -translate-x-1/2 rounded border border-[#e6b347]/45 bg-[#101318]/92 px-3 py-2 shadow-xl ${
            isTouchMode
              ? 'bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+166px)] w-[min(94vw,380px)] sm:top-[calc(max(0.5rem,env(safe-area-inset-top))+54px)] sm:bottom-auto sm:w-[min(56vw,390px)] lg:top-16 lg:w-[min(92vw,420px)]'
              : 'top-14 sm:top-16 w-[min(92vw,420px)]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[9px] sm:text-[10px] font-bold tracking-[0.18em] text-[#e6b347] uppercase">
                {story.missionActLabel} · Stage {story.stageIndex}/{story.stageTotal}
              </div>
              <div className="truncate text-xs sm:text-sm font-black text-[#f4f0e6] uppercase">
                {story.missionTitle}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {story.timerSec !== null && (
                <span
                  className={`tabular-nums rounded border px-2 py-0.5 text-xs font-black ${
                    story.timerSec <= 20
                      ? 'border-red-500/60 bg-red-950/60 text-red-200'
                      : 'border-white/15 bg-[#171c24] text-[#f4f0e6]'
                  }`}
                >
                  {formatTimer(story.timerSec)}
                </span>
              )}
              <button
                type="button"
                onClick={() => setMissionCollapsed((prev) => !prev)}
                title={missionCollapsed ? 'Expand Objective' : 'Collapse Objective'}
                className="flex h-11 w-11 sm:h-7 sm:w-7 items-center justify-center rounded border border-white/15 bg-[#171b22] text-[#cfd5de] hover:text-white cursor-pointer"
              >
                {missionCollapsed ? (
                  <ChevronUp className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                ) : (
                  <ChevronDown className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onExitStoryMode}
                title="Exit Story Mission to Free Roam"
                className="flex h-11 w-11 sm:h-7 sm:w-7 items-center justify-center rounded border border-white/15 bg-[#171b22] text-[#9ea6b2] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              </button>
            </div>
          </div>

          {!missionCollapsed && (
            <>
              <p className="mt-1 text-[11px] sm:text-xs font-medium leading-snug text-[#dfd8ca]">
                {story.objectiveText}
              </p>

              {story.speedLimitKmh !== null && (
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[10px] font-bold uppercase">
                  <span
                    className={`flex items-center gap-1 tabular-nums ${
                      hud.speedKmh > story.speedLimitKmh ? 'text-red-400' : 'text-[#84c47c]'
                    }`}
                  >
                    <Gauge className="h-3 w-3" />
                    Max {story.speedLimitKmh} km/h
                  </span>
                  {story.suspicionPct !== null && (
                    <div className="flex flex-1 items-center gap-1.5">
                      <span className="flex items-center gap-1 text-[#fbbf24]">
                        <AlertTriangle className="h-3 w-3" />
                        Cover
                      </span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full transition-all duration-100"
                          style={{
                            width: `${Math.min(100, Math.max(0, story.suspicionPct))}%`,
                            backgroundColor: story.suspicionPct > 70 ? '#ef4444' : '#f59e0b',
                          }}
                        />
                      </div>
                      <span className="tabular-nums text-[#f4f0e6]">{story.suspicionPct}%</span>
                    </div>
                  )}
                </div>
              )}

              {story.progressPct !== null && (
                <div className="mt-1.5 flex items-center gap-2 text-[10px] font-bold uppercase">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full bg-[#e6b347] transition-all duration-150"
                      style={{ width: `${Math.min(100, Math.max(0, story.progressPct))}%` }}
                    />
                  </div>
                  <span className="tabular-nums text-[#e6b347]">{story.progressPct}%</span>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Top-Right Status Cluster: Wanted Stars, Cash, Weapon/Telemetry */}
      <div className="fixed top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.625rem,env(safe-area-inset-right))] sm:top-4 sm:right-5 flex max-w-[46vw] sm:max-w-none flex-col items-end gap-1 sm:gap-1.5 text-right">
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
                {hud.wantedCooldownPct <= 0.01 ? 'COOLING' : 'EVADE'}
              </span>
              <div className="h-1 w-14 sm:w-20 overflow-hidden rounded-full bg-black/60 border border-white/15">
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
        <div className="tabular-nums text-base sm:text-2xl font-extrabold tracking-tight text-[#84c47c] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
          ₹{hud.money.toLocaleString('en-IN')}
        </div>
        <div className="tabular-nums text-[9px] sm:text-xs font-bold tracking-wider text-[#facc15] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
          BANK ₹{hud.bankBalance.toLocaleString('en-IN')}
          {hud.bankLoan > 0 ? ` · LOAN ₹${hud.bankLoan.toLocaleString('en-IN')}` : ''}
        </div>
        <button
          type="button"
          onClick={onOpenStore}
          className="pointer-events-auto flex items-center gap-1 text-[10px] sm:text-[11px] font-bold tracking-wider text-[#f4c554] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] hover:text-[#fde68a] cursor-pointer"
          title="Open Bharat Store"
        >
          {hud.vipUnlocked && (
            <span className="flex items-center gap-0.5 text-[#e6b347]">
              <Crown className="h-3 w-3" />
              VIP ·
            </span>
          )}
          <Coins className="h-3 w-3 text-[#e6b347]" />
          <span className="tabular-nums">{hud.bharatCoins.toLocaleString('en-IN')} COINS</span>
        </button>

        {hud.activeCheats.length > 0 && (
          <div className="max-w-[160px] sm:max-w-[260px] truncate rounded border border-[#e6b347]/40 bg-[#1a160d]/92 px-1.5 sm:px-2 py-0.5 font-mono text-[9px] sm:text-[10px] font-bold tracking-wider text-[#f4c554] uppercase shadow">
            {hud.activeCheats.join(' · ')}
          </div>
        )}
        {hud.cheatNotice && (
          <div className="max-w-[175px] sm:max-w-[330px] rounded border border-[#e6b347]/55 bg-[#1b170e]/95 px-2 py-1 text-[10px] sm:text-[11px] font-bold tracking-wide text-[#fde68a] shadow-lg">
            {hud.cheatNotice}
          </div>
        )}
        {hud.bankNotice && (
          <div className="max-w-[175px] sm:max-w-[300px] rounded border border-yellow-400/45 bg-[#101215]/92 px-2 py-1 text-[10px] sm:text-[11px] font-bold tracking-wide text-yellow-200 shadow-lg">
            {hud.bankNotice}
          </div>
        )}
        {hud.storeNotice && !hud.storeOpen && (
          <div className="max-w-[175px] sm:max-w-[320px] rounded border border-[#84c47c]/45 bg-[#111c14]/95 px-2 py-1 text-[10px] sm:text-[11px] font-bold tracking-wide text-[#b7f2b1] shadow-lg">
            {hud.storeNotice}
          </div>
        )}

        {/* Active Weapon & Ammo */}
        {!hud.inVehicle && (
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={cycleWeapon}
              className="pointer-events-auto flex min-h-[44px] sm:min-h-0 items-center gap-1.5 sm:gap-2 rounded bg-[#101215]/90 px-2.5 py-1.5 sm:px-3 border border-white/15 cursor-pointer"
              title="Tap to Cycle Weapon"
            >
              <span className="text-[10px] sm:text-xs font-bold tracking-widest text-[#e6b347] uppercase">
                {spec.shortName}
              </span>
              {spec.magSize > 0 ? (
                <span className="tabular-nums text-[11px] sm:text-sm font-bold text-[#f4f1ea]">
                  {hud.reloading ? 'RELOAD' : `${inv.mag}/${inv.reserve}`}
                </span>
              ) : (
                <span className="text-[10px] sm:text-xs font-semibold text-[#9ca3af]">MELEE</span>
              )}
            </button>

            <div className="pointer-events-auto flex items-center gap-1">
              {WEAPON_ORDER.map((wId, idx) => {
                const selected = wId === hud.activeWeapon;
                return (
                  <button
                    key={wId}
                    type="button"
                    onClick={() => onSelectWeapon(wId)}
                    className={`min-h-[44px] sm:min-h-[28px] rounded px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold tracking-wider uppercase border cursor-pointer ${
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

        {/* Inline Touch Vehicle Telemetry (never collides with Cash/Coins/Pedals) */}
        {hud.inVehicle && isTouchMode && (
          <div className="flex flex-col items-end gap-1 rounded bg-[#101215]/90 px-2.5 py-1.5 border border-white/15">
            <div className="max-w-[140px] truncate text-[9px] font-bold tracking-widest text-[#e6b347] uppercase">
              {hud.vehicleName}
            </div>
            <div className="flex items-baseline gap-2">
              {hud.vehicleDomain === 'air' && (
                <div className="flex items-baseline gap-0.5 border-r border-white/15 pr-2">
                  <span className="tabular-nums text-sm font-black text-[#38bdf8]">
                    {hud.altitudeM}
                  </span>
                  <span className="text-[8px] font-bold text-[#93c5fd]">M</span>
                </div>
              )}
              <div className="flex items-baseline gap-1">
                <span className="tabular-nums text-lg font-black text-[#f4f1ea]">
                  {hud.speedKmh}
                </span>
                <span className="text-[9px] font-bold text-[#9ba3ad]">KM/H</span>
              </div>
            </div>
            <div className="h-1 w-20 overflow-hidden rounded-full bg-white/15">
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

        <div className="hidden sm:block text-[10px] font-semibold tracking-widest text-[#d0c7b7]/80 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          {hud.timeOfDayLabel}
        </div>
      </div>

      {/* Center Dynamic Crosshair */}
      {showCrosshair && (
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

      {/* Circular Radar + Health & Armor Bars */}
      <div
        className={`fixed flex ${
          isTouchMode
            ? 'top-[calc(max(0.5rem,env(safe-area-inset-top))+52px)] left-[max(0.625rem,env(safe-area-inset-left))] flex-col items-start gap-1.5'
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

            {!hud.inVehicle && (
              <>
                <div className="mt-1.5 mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
                  <span className="flex items-center gap-1 text-[#e6b347]">
                    <Zap className="h-3 w-3" style={{ color: staminaColor }} />
                    {hud.staminaExhausted ? 'TIRED' : hud.isSprinting ? 'SPRINT' : 'STAMINA'}
                  </span>
                  <span className="tabular-nums text-[#fde68a]">{hud.stamina}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-sm bg-white/12">
                  <div
                    className="h-full transition-all duration-100"
                    style={{ width: `${staminaPct}%`, backgroundColor: staminaColor }}
                  />
                </div>
              </>
            )}
          </div>
        )}

        <Minimap hud={hud} compact={isTouchMode} />

        {isTouchMode && (
          <div
            className={`w-[88px] min-[400px]:w-[98px] rounded bg-[#101215]/92 px-1.5 py-1 border shadow-lg ${
              lowHp ? 'border-red-500/75' : 'border-white/15'
            }`}
          >
            <div className="mb-0.5 flex items-center justify-between text-[8px] font-bold tracking-wider uppercase">
              <span className="flex items-center gap-0.5 text-[#e9e3d5]">
                <Heart className="h-2.5 w-2.5" style={{ color: hpColor, fill: hpColor }} />
                HP
              </span>
              <span className="tabular-nums text-[#f4f1ea]">{hud.health}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-sm bg-white/12">
              <div
                className="h-full transition-all duration-150"
                style={{ width: `${hpPct}%`, backgroundColor: hpColor }}
              />
            </div>

            <div className="mt-1 mb-0.5 flex items-center justify-between text-[8px] font-bold tracking-wider uppercase">
              <span className="flex items-center gap-0.5 text-[#cbd5e1]">
                <Shield className="h-2.5 w-2.5 text-[#4e96d6]" />
                ARM
              </span>
              <span className="tabular-nums text-[#93c5fd]">{hud.armor}</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-sm bg-white/12">
              <div
                className="h-full bg-[#4e96d6] transition-all duration-150"
                style={{ width: `${armorPct}%` }}
              />
            </div>

            {!hud.inVehicle && (
              <>
                <div className="mt-1 mb-0.5 flex items-center justify-between text-[8px] font-bold tracking-wider uppercase">
                  <span className="flex items-center gap-0.5 text-[#e6b347]">
                    <Zap className="h-2.5 w-2.5" style={{ color: staminaColor }} />
                    STM
                  </span>
                  <span className="tabular-nums text-[#fde68a]">{hud.stamina}%</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-sm bg-white/12">
                  <div
                    className="h-full transition-all duration-100"
                    style={{ width: `${staminaPct}%`, backgroundColor: staminaColor }}
                  />
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom-Center Contextual Interaction Prompt */}
      {hud.interactPrompt && !isTouchMode && !story.missionResult && (
        <button
          type="button"
          onClick={onInteract}
          className="pointer-events-auto fixed bottom-5 left-1/2 -translate-x-1/2 rounded bg-[#101215]/90 px-4 py-1.5 text-xs font-semibold tracking-wider text-[#f3efe6] border border-[#eab308]/40 hover:bg-[#1a1e24] cursor-pointer whitespace-nowrap"
        >
          {hud.interactPrompt}
        </button>
      )}

      {/* Desktop Vehicle Telemetry (Touch mode uses inline top-right telemetry above) */}
      {hud.inVehicle && !isTouchMode && (
        <div className="fixed bottom-5 right-5 flex flex-col items-end gap-1 rounded bg-[#101215]/90 px-3.5 py-2.5 border border-white/15">
          <div className="text-[11px] font-bold tracking-widest text-[#e6b347] uppercase">
            {hud.vehicleName}
          </div>
          <div className="flex items-baseline gap-2.5">
            {hud.vehicleDomain === 'air' && (
              <div className="flex items-baseline gap-1 border-r border-white/15 pr-2.5">
                <span className="tabular-nums text-xl font-black text-[#38bdf8]">
                  {hud.altitudeM}
                </span>
                <span className="text-[10px] font-bold text-[#93c5fd]">ALT M</span>
              </div>
            )}
            <div className="flex items-baseline gap-1.5">
              <span className="tabular-nums text-3xl font-black text-[#f4f1ea]">
                {hud.speedKmh}
              </span>
              <span className="text-[11px] font-bold text-[#9ba3ad]">KM/H</span>
            </div>
          </div>
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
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
