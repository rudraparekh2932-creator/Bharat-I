import { useEffect, useState } from 'react';
import {
  Award,
  Coins,
  Compass,
  Cpu,
  Crown,
  Download,
  Film,
  Gamepad2,
  Home,
  KeyRound,
  Play,
  RotateCcw,
  Share2,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  CITY_CONFIGS,
  CITY_ORDER,
  CheatId,
  CityId,
  GamePhase,
  GraphicsQuality,
} from '../types/game';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface GameModalsProps {
  phase: GamePhase;
  cityId: CityId;
  activeCheats: CheatId[];
  money: number;
  bharatCoins: number;
  vipUnlocked: boolean;
  kills: number;
  graphicsQuality: GraphicsQuality;
  effectiveGraphicsTier: 'eco' | 'balanced' | 'high';
  completedMissionCount: number;
  totalMainMissions: number;
  storyModeActive: boolean;
  activeMissionTitle: string;
  onSelectCity: (id: CityId) => void;
  onOpenCheats: () => void;
  onSetGraphicsQuality: (quality: GraphicsQuality) => void;
  onStartStory: () => void;
  onOpenStoryMenu: () => void;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onRetryMission: () => void;
  onMainMenu: () => void;
  onOpenStore: () => void;
}

const GRAPHICS_OPTIONS: { id: GraphicsQuality; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'eco', label: 'Smooth (Tablet)' },
  { id: 'high', label: 'High Detail' },
];

export function GameModals({
  phase,
  cityId,
  activeCheats,
  money,
  bharatCoins,
  vipUnlocked,
  kills,
  graphicsQuality,
  effectiveGraphicsTier,
  completedMissionCount,
  totalMainMissions,
  storyModeActive,
  activeMissionTitle,
  onSelectCity,
  onOpenCheats,
  onSetGraphicsQuality,
  onStartStory,
  onOpenStoryMenu,
  onStart,
  onResume,
  onRestart,
  onRetryMission,
  onMainMenu,
  onOpenStore,
}: GameModalsProps) {
  const [showCredits, setShowCredits] = useState(false);
  const [showIOSInstallGuide, setShowIOSInstallGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (phase === 'playing') {
      const id = window.setTimeout(() => {
        setShowCredits(false);
        setShowIOSInstallGuide(false);
      }, 0);
      return () => window.clearTimeout(id);
    }
  }, [phase]);

  if (phase === 'playing') return null;

  const activeCity = CITY_CONFIGS[cityId] ?? CITY_CONFIGS.mumbai;

  const creditsModal = showCredits ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090b0e]/85 p-3 sm:p-6 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]"
      onClick={() => setShowCredits(false)}
    >
      <div
        className="touch-pan-y max-h-[90dvh] w-full max-w-md overflow-y-auto rounded border border-[#e6b347]/40 bg-[#14171c] p-5 sm:p-7 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#e6b347]" />
            <h2 className="text-base sm:text-lg font-black tracking-widest text-[#f4f0e6] uppercase">
              Game Credits
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowCredits(false)}
            aria-label="Close Credits"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-white/15 bg-[#1b2028] text-[#c8c1b4] hover:bg-[#272d38] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="rounded border border-white/10 bg-[#101318] p-4 space-y-2">
            <div className="text-[10px] font-bold tracking-[0.22em] text-[#e6b347] uppercase">
              Developers
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="rounded border border-white/10 bg-[#171b22] px-3 py-2 text-sm font-black tracking-wide text-[#f4f0e6]">
                A4nav2001
              </div>
              <div className="rounded border border-white/10 bg-[#171b22] px-3 py-2 text-sm font-black tracking-wide text-[#f4f0e6]">
                sId_4513
              </div>
              <div className="rounded border border-white/10 bg-[#171b22] px-3 py-2 text-sm font-black tracking-wide text-[#f4f0e6]">
                sOuki_7843
              </div>
            </div>
          </div>

          <div className="rounded border border-white/10 bg-[#101318] p-4 space-y-2">
            <div className="text-[10px] font-bold tracking-[0.22em] text-[#e6b347] uppercase">
              Owners
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded border border-white/10 bg-[#171b22] px-3 py-2 text-sm font-black tracking-wide text-[#f4f0e6]">
                rUdrA123386
              </div>
              <div className="rounded border border-white/10 bg-[#171b22] px-3 py-2 text-sm font-black tracking-wide text-[#f4f0e6]">
                eDwin_12389
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#a8a196]">
            Bharat I: Aegis Horizon — 6-City Connected Story Saga &amp; Multi-Km Open Indian Metro Sandbox.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCredits(false)}
          className="min-h-[44px] w-full rounded bg-[#e6b347] py-2.5 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
        >
          Back
        </button>
      </div>
    </div>
  ) : null;

  const iosInstallModal = showIOSInstallGuide ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090b0e]/85 p-3 sm:p-6 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]"
      onClick={() => setShowIOSInstallGuide(false)}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-[#e6b347]/40 bg-[#14171c] p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-[#e6b347]" />
            <h3 className="text-base font-bold text-[#f4f0e6]">Install Bharat I on iOS</h3>
          </div>
          <button
            type="button"
            onClick={() => setShowIOSInstallGuide(false)}
            aria-label="Close iOS Guide"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-white/15 bg-[#1b2028] text-[#c8c1b4] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs leading-relaxed text-[#c8c1b4]">
          1. Tap the <strong className="text-[#e6b347]">Share</strong> icon in your Safari bottom bar.<br />
          2. Scroll down and tap <strong className="text-[#e6b347]">Add to Home Screen</strong>.<br />
          3. Tap <strong className="text-white">Add</strong> in top right. Bharat I will launch fullscreen!
        </p>
        <button
          type="button"
          onClick={() => setShowIOSInstallGuide(false)}
          className="min-h-[44px] w-full rounded bg-[#e6b347] py-2 text-xs font-black uppercase text-[#111317] hover:bg-[#f2c65e] cursor-pointer"
        >
          Got It
        </button>
      </div>
    </div>
  ) : null;

  if (phase === 'title') {
    return (
      <div className="touch-pan-y fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:p-8 md:p-14 bg-gradient-to-r from-[#0c0e11]/92 via-[#0c0e11]/65 to-transparent">
        {/* Top-Left Edition Mark */}
        <div className="text-[10px] sm:text-xs font-bold tracking-[0.2em] sm:tracking-[0.28em] text-[#e6b347] uppercase">
          BHARAT I · 6-CITY AEGIS HORIZON EDITION
        </div>

        {/* Hero Title Lockup */}
        <div className="max-w-2xl space-y-3.5 sm:space-y-5 my-auto py-3 sm:py-4">
          <svg
            viewBox="0 0 600 140"
            className="w-full max-w-[260px] sm:max-w-[460px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
            aria-label="Bharat I: Aegis Horizon"
          >
            <text
              x="4"
              y="72"
              fill="#f4f0e6"
              stroke="#0a0b0d"
              strokeWidth="4"
              paintOrder="stroke"
              fontSize="68"
              fontWeight="900"
              letterSpacing="4"
              fontFamily="Georgia, serif"
            >
              BHARAT
            </text>
            <rect x="4" y="88" width="84" height="42" fill="#e6b347" rx="3" />
            <text
              x="46"
              y="120"
              textAnchor="middle"
              fill="#111317"
              fontSize="36"
              fontWeight="900"
              letterSpacing="3"
              fontFamily="Georgia, serif"
            >
              I
            </text>
            <text
              x="104"
              y="117"
              fill="#d6cfc1"
              fontSize="19"
              fontWeight="700"
              letterSpacing="4"
              fontFamily="system-ui, sans-serif"
            >
              AEGIS HORIZON · 6 CITIES
            </text>
          </svg>

          <p className="text-xs sm:text-sm leading-relaxed text-[#d7d0c3] max-w-xl">
            {activeCity.subtitle}. Play the connected 6-city Aegis Horizon story or jump into story-free Free Play in any city.
          </p>

          {/* Campaign Status Bar */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded border border-[#e6b347]/35 bg-[#12151b]/90 px-3 py-2 text-[11px] sm:text-xs text-[#e9e3d5]">
            <span className="font-bold tracking-wider text-[#e6b347] uppercase">
              6-City Saga
            </span>
            <span className="text-white/25">·</span>
            <span className="tabular-nums font-bold">
              {completedMissionCount}/{totalMainMissions} Missions
            </span>
            <span className="hidden sm:inline text-white/25">·</span>
            <span className="hidden sm:inline text-[#9ea6b2]">Standalone Chapters or Full Campaign</span>
          </div>

          {/* 6-City Selector (Story Chapters & Story-Free Free Play) */}
          <div className="rounded border border-white/15 bg-[#101318]/90 p-2.5 sm:p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold tracking-widest uppercase">
              <span className="flex items-center gap-1.5 text-[#e6b347]">
                <Compass className="h-3.5 w-3.5" />
                Select City
              </span>
              <span className="text-[#9ea6b2]">{activeCity.name}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {CITY_ORDER.map((id) => {
                const cfg = CITY_CONFIGS[id];
                const selected = id === cityId;
                const chapterLabel =
                  id === 'mumbai'
                    ? 'Ch. 1 · Port Key'
                    : id === 'ahmedabad'
                      ? 'Ch. 2 · Highway Ledger'
                      : id === 'kochi'
                        ? 'Ch. 3 · Backwater Relay'
                        : id === 'thiruvananthapuram'
                          ? 'Ch. 4 · Data Vault'
                          : id === 'chennai'
                            ? 'Ch. 5 · Shipping Chokepoint'
                            : 'Ch. 6 · Command Hub';
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectCity(id)}
                    className={`min-h-[44px] rounded border px-2.5 py-1.5 text-left transition cursor-pointer ${
                      selected
                        ? 'border-[#e6b347] bg-[#2a2212] text-[#f4f0e6]'
                        : 'border-white/12 bg-[#161a22] text-[#c8c1b4] hover:border-white/30 hover:bg-[#1e2430]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-black tracking-wide uppercase">
                      <span className="truncate">{cfg.name}</span>
                      <span className="text-[9px] font-bold text-[#e6b347]">{cfg.airportCode}</span>
                    </div>
                    <div className="truncate text-[9px] sm:text-[10px] text-[#9ea6b2]">
                      {chapterLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3.5 pt-1">
            <button
              type="button"
              onClick={onStart}
              className="col-span-2 min-h-[48px] flex items-center justify-center gap-2 rounded bg-[#e6b347] px-5 py-3 text-xs sm:text-sm font-black tracking-widest text-[#111317] uppercase shadow-[0_6px_20px_rgba(0,0,0,0.65)] hover:bg-[#f1c45f] active:translate-y-0.5 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Free Play: {activeCity.name}</span>
            </button>

            <button
              type="button"
              onClick={onStartStory}
              className="col-span-2 min-h-[48px] flex items-center justify-center gap-2 rounded border border-[#e6b347]/65 bg-[#1b1812]/95 px-5 py-3 text-xs font-black tracking-widest text-[#f4c554] uppercase hover:border-[#e6b347] hover:bg-[#2a2315] cursor-pointer"
            >
              <Film className="h-4 w-4 text-[#e6b347]" />
              <span>
                {completedMissionCount > 0 ? 'Continue 6-City Story' : 'Start 6-City Story'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenStoryMenu}
              className="min-h-[46px] flex items-center justify-center gap-1.5 rounded border border-white/25 bg-[#14181f]/90 px-3 py-2.5 text-xs font-black tracking-wider text-[#f4f0e6] uppercase hover:border-[#e6b347] hover:bg-[#1e232d] cursor-pointer"
            >
              <span>Chapters ({totalMainMissions})</span>
            </button>

            <button
              type="button"
              onClick={onOpenCheats}
              className="min-h-[46px] flex items-center justify-center gap-1.5 rounded border border-white/25 bg-[#14181f]/90 px-3 py-2.5 text-xs font-black tracking-wider text-[#f4f0e6] uppercase hover:border-[#e6b347] hover:bg-[#1e232d] cursor-pointer"
            >
              <KeyRound className="h-4 w-4 text-[#e6b347]" />
              <span>
                Cheats (5){activeCheats.length > 0 ? ` · ${activeCheats.length}` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenStore}
              className="col-span-2 sm:col-span-1 min-h-[46px] flex items-center justify-center gap-2 rounded border border-[#e6b347]/45 bg-[#1c1810]/95 px-4 py-2.5 text-xs font-black tracking-wider text-[#f4c554] uppercase hover:border-[#e6b347] hover:bg-[#2a2315] cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-[#e6b347]" />
              <span>Store</span>
              <span className="tabular-nums text-[11px] text-[#e9e3d5]/85">
                · {bharatCoins.toLocaleString('en-IN')} Coins
              </span>
              {vipUnlocked && <Crown className="h-3.5 w-3.5 text-[#e6b347]" />}
            </button>

            <div className="col-span-2 sm:col-span-1 flex flex-wrap items-center justify-between sm:justify-start gap-1 rounded border border-white/15 bg-[#101318]/85 p-1">
              <span className="flex items-center gap-1 px-2 text-[10px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                <Cpu className="h-3 w-3 text-[#e6b347]" />
                Gfx
              </span>
              <div className="flex flex-1 sm:flex-initial items-center gap-1">
                {GRAPHICS_OPTIONS.map((opt) => {
                  const active = graphicsQuality === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSetGraphicsQuality(opt.id)}
                      className={`min-h-[44px] flex-1 sm:flex-initial rounded px-2 py-1.5 text-[10px] font-bold tracking-wider uppercase transition cursor-pointer ${
                        active
                          ? 'bg-[#e6b347] text-[#111317]'
                          : 'bg-[#171b22] text-[#c8c1b4] hover:bg-[#232934]'
                      }`}
                    >
                      {opt.id === 'eco' ? 'Smooth' : opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="min-h-[46px] flex items-center justify-center gap-2 rounded border border-[#84c47c]/50 bg-[#162719]/90 px-4 py-2.5 text-xs font-bold tracking-wider text-[#a7f3a0] uppercase hover:bg-[#1f3b23] cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#a7f3a0]" />
                Install App
              </button>
            )}

            {!isInstalled && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSInstallGuide(true)}
                className="min-h-[46px] flex items-center justify-center gap-2 rounded border border-[#e6b347]/50 bg-[#251f14]/90 px-4 py-2.5 text-xs font-bold tracking-wider text-[#f2c84b] uppercase hover:bg-[#382e1a] cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#f2c84b]" />
                Install iOS
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowCredits(true)}
              className={`min-h-[46px] flex items-center justify-center gap-2 rounded border border-white/20 bg-[#14181f]/90 px-4 py-2.5 text-xs font-bold tracking-wider text-[#f4f0e6] uppercase hover:border-[#e6b347] hover:bg-[#1e232d] cursor-pointer ${
                !isInstalled && (isInstallable || isIOS) ? '' : 'col-span-2 sm:col-span-1'
              }`}
            >
              <Award className="h-4 w-4 text-[#e6b347]" />
              Credits
            </button>
          </div>

          {/* Credits Strip */}
          <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded border border-white/12 bg-[#101318]/80 px-3 py-2 text-[11px] sm:text-xs text-[#d6cfc1]">
            <span>
              <strong className="text-[#e6b347] uppercase tracking-wider text-[10px]">Devs:</strong>{' '}
              <span className="font-bold text-[#f4f0e6]">A4nav2001</span>,{' '}
              <span className="font-bold text-[#f4f0e6]">sId_4513</span>,{' '}
              <span className="font-bold text-[#f4f0e6]">sOuki_7843</span>
            </span>
            <span className="text-white/25">·</span>
            <span>
              <strong className="text-[#e6b347] uppercase tracking-wider text-[10px]">Owners:</strong>{' '}
              <span className="font-bold text-[#f4f0e6]">rUdrA123386</span>,{' '}
              <span className="font-bold text-[#f4f0e6]">eDwin_12389</span>
            </span>
          </div>
        </div>

        {/* Universal Multi-Platform Control Legends */}
        <div className="space-y-1 text-[10px] sm:text-xs font-medium tracking-wider text-[#cbc3b4] uppercase leading-relaxed pt-2">
          <div className="hidden sm:block">
            <strong className="text-[#e6b347]">PC / Mac / Linux:</strong> WASD Move · Shift Sprint · Click Shoot · Right-Drag Look · G Map · F Vehicles · 1–4 Weapons
          </div>
          <div className="hidden sm:flex flex-wrap items-center gap-1.5 text-[#dcd4c6]">
            <Gamepad2 className="h-3.5 w-3.5 text-[#84c47c] inline" />
            <strong className="text-[#84c47c]">Gamepad / Console:</strong> L-Stick Move · A / L3 Sprint · R-Stick Look · RT Fire/Drive · LT Aim · Y Board · LB/RB Arms
          </div>
          <div>
            <strong className="text-[#8ec5fc]">Touch Controls:</strong> 360° Stick · RUN Button · Tap/Fire Shoot · Swipe Look · Pedals &amp; Board
          </div>
        </div>

        {creditsModal}
        {iosInstallModal}
      </div>
    );
  }

  if (phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0d10]/80 p-3 sm:p-6 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]">
        <div className="touch-pan-y max-h-[92dvh] w-full max-w-md overflow-y-auto rounded border border-white/15 bg-[#14171c] p-4 sm:p-7 shadow-2xl space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <h2 className="text-base sm:text-xl font-black tracking-widest text-[#f4f0e6] uppercase">
              Game Paused
            </h2>
            <span className="truncate text-[11px] sm:text-xs font-bold text-[#e6b347] uppercase">
              {activeCity.name} · {storyModeActive ? 'Story' : 'Free Play'}
            </span>
          </div>

          {storyModeActive && (
            <div className="flex items-center justify-between gap-2 rounded border border-[#e6b347]/40 bg-[#1d1911] px-3 py-2.5 text-xs">
              <div className="min-w-0">
                <div className="text-[10px] font-bold tracking-wider text-[#e6b347] uppercase">
                  Active Story Mission
                </div>
                <div className="truncate font-bold text-[#f4f0e6]">{activeMissionTitle}</div>
              </div>
              <button
                type="button"
                onClick={onRetryMission}
                className="flex min-h-[44px] shrink-0 items-center gap-1 rounded border border-[#e6b347]/45 bg-[#2a2212] px-3 py-2 text-[11px] font-black tracking-wider text-[#f4c554] uppercase hover:bg-[#382d17] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          {/* Free Play City Switcher */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
              <span className="text-[#a69f92]">Free Play City (No Story)</span>
              <span className="text-[#e6b347]">{activeCity.airportCode}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {CITY_ORDER.map((id) => {
                const cfg = CITY_CONFIGS[id];
                const selected = id === cityId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectCity(id)}
                    className={`min-h-[44px] truncate rounded border px-2 py-1.5 text-[10px] font-bold tracking-wider uppercase cursor-pointer ${
                      selected
                        ? 'border-[#e6b347] bg-[#2a2212] text-[#f4f0e6]'
                        : 'border-white/12 bg-[#1a1e25] text-[#b9b2a4] hover:bg-[#232831]'
                    }`}
                  >
                    {cfg.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Graphics Performance Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
              <span className="text-[#a69f92]">Graphics Mode</span>
              <span className="text-[#e6b347]">
                {effectiveGraphicsTier === 'eco'
                  ? 'Smooth Mobile'
                  : effectiveGraphicsTier === 'balanced'
                    ? 'Balanced'
                    : 'High Detail'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {GRAPHICS_OPTIONS.map((opt) => {
                const active = graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetGraphicsQuality(opt.id)}
                    className={`min-h-[44px] rounded border px-2 py-1.5 text-[10px] sm:text-[11px] font-bold tracking-wider uppercase cursor-pointer ${
                      active
                        ? 'border-[#e6b347] bg-[#2a2212] text-[#f4f0e6]'
                        : 'border-white/12 bg-[#1a1e25] text-[#b9b2a4] hover:bg-[#232831]'
                    }`}
                  >
                    {opt.id === 'eco' ? 'Smooth' : opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden sm:grid grid-cols-2 gap-2 text-xs text-[#c9c3b8]">
            <div><strong className="text-white">WASD / Stick:</strong> Move / Steer</div>
            <div><strong className="text-white">Shift / L3 / A:</strong> Sprint (On Foot)</div>
            <div><strong className="text-white">Click / RT:</strong> Free-Cursor / Gamepad Shoot</div>
            <div><strong className="text-white">Right-Drag / R-Stick:</strong> Look &amp; Aim</div>
            <div><strong className="text-white">Space / B:</strong> Jump / Handbrake</div>
            <div><strong className="text-white">F / Y Button:</strong> Board Cars, Boats, Choppers</div>
            <div><strong className="text-white">G / Select / Tab:</strong> {activeCity.name} Metro Map</div>
            <div><strong className="text-white">E / T / 1–4 / R:</strong> Interact · Arms · Reload</div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onResume}
              className="min-h-[48px] col-span-2 rounded bg-[#e6b347] py-2.5 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onOpenStoryMenu}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded border border-white/20 bg-[#1e222a] py-2.5 text-xs font-bold tracking-widest text-[#f4c554] uppercase hover:bg-[#282d37] cursor-pointer"
            >
              <Film className="h-3.5 w-3.5 text-[#e6b347]" />
              Chapters
            </button>
            <button
              type="button"
              onClick={onOpenStore}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded border border-[#e6b347]/45 bg-[#231d12] py-2.5 text-xs font-black tracking-widest text-[#f4c554] uppercase hover:border-[#e6b347] hover:bg-[#2f2717] cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#e6b347]" />
              <span className="tabular-nums">{bharatCoins.toLocaleString('en-IN')}</span>
              <Coins className="h-3 w-3 text-[#e6b347]" />
              {vipUnlocked && <Crown className="h-3 w-3 text-[#e6b347]" />}
            </button>
            <button
              type="button"
              onClick={onOpenCheats}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded border border-white/20 bg-[#1e222a] py-2.5 text-xs font-bold tracking-widest text-[#f4c554] uppercase hover:bg-[#282d37] cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#e6b347]" />
              <span>Cheats{activeCheats.length > 0 ? ` (${activeCheats.length})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[44px] rounded border border-white/20 bg-[#1e222a] py-2.5 text-xs font-bold tracking-widest text-[#e6e1d6] uppercase hover:bg-[#282d37] cursor-pointer"
            >
              {storyModeActive ? 'Restart Mission' : 'Restart'}
            </button>
            <button
              type="button"
              onClick={() => setShowCredits(true)}
              className="min-h-[44px] rounded border border-white/20 bg-[#1e222a] px-4 py-2.5 text-xs font-bold tracking-widest text-[#e6e1d6] uppercase hover:bg-[#282d37] cursor-pointer"
            >
              Credits
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="min-h-[44px] flex items-center justify-center gap-2 rounded border border-[#e6b347]/35 bg-[#191d24] py-2.5 text-xs font-bold tracking-widest text-[#e6b347] uppercase hover:border-[#e6b347] hover:bg-[#242832] cursor-pointer"
            >
              <Home className="h-4 w-4" />
              Main Menu
            </button>
          </div>

          <div className="border-t border-white/10 pt-2.5 text-center text-[11px] text-[#a69f92]">
            Devs: <span className="font-bold text-[#f4f0e6]">A4nav2001</span>,{' '}
            <span className="font-bold text-[#f4f0e6]">sId_4513</span>,{' '}
            <span className="font-bold text-[#f4f0e6]">sOuki_7843</span> · Owners:{' '}
            <span className="font-bold text-[#f4f0e6]">rUdrA123386</span>,{' '}
            <span className="font-bold text-[#f4f0e6]">eDwin_12389</span>
          </div>
        </div>
        {creditsModal}
      </div>
    );
  }

  // Wasted Screen
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#140909]/82 p-3 sm:p-6 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]">
      <div className="touch-pan-y max-h-[90dvh] w-full max-w-md overflow-y-auto rounded border border-red-500/35 bg-[#161315] p-6 sm:p-8 text-center shadow-2xl space-y-5">
        <div className="text-3xl sm:text-4xl font-black tracking-[0.22em] text-[#e04848] uppercase font-serif">
          WASTED
        </div>
        <p className="text-xs sm:text-sm text-[#c9c2b8]">
          {activeCity.hospitalName} patched you up and cleared your {activeCity.policeName} record.
        </p>
        <div className="flex justify-center gap-8 border-y border-white/10 py-3 text-xs uppercase tracking-wider text-[#b6afa3]">
          <div>
            <div className="text-lg font-bold text-[#84c47c] tabular-nums">
              ₹{money.toLocaleString('en-IN')}
            </div>
            <div>Cash</div>
          </div>
          <div>
            <div className="text-lg font-bold text-[#f4f0e6] tabular-nums">{kills}</div>
            <div>Takedowns</div>
          </div>
        </div>
        <div className="space-y-2.5">
          {storyModeActive ? (
            <button
              type="button"
              onClick={onRetryMission}
              className="min-h-[48px] w-full rounded bg-[#e6b347] py-3 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
            >
              Retry Story Mission
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[48px] w-full rounded bg-[#e6b347] py-3 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
            >
              Back to {activeCity.name}
            </button>
          )}
          <button
            type="button"
            onClick={onMainMenu}
            className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded border border-white/20 bg-[#1e222a] py-2.5 text-xs font-bold tracking-widest text-[#e6e1d6] uppercase hover:bg-[#282d37] cursor-pointer"
          >
            <Home className="h-4 w-4 text-[#e6b347]" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
