import { useEffect, useState } from 'react';
import {
  Award,
  Coins,
  Cpu,
  Crown,
  Download,
  Film,
  Gamepad2,
  Home,
  Play,
  RotateCcw,
  Share2,
  ShoppingBag,
  X,
} from 'lucide-react';
import { CITY_CONFIGS, GamePhase, GraphicsQuality } from '../types/game';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface GameModalsProps {
  phase: GamePhase;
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

  const mumbai = CITY_CONFIGS.mumbai;

  const creditsModal = showCredits ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090b0e]/85 p-4 sm:p-6"
      onClick={() => setShowCredits(false)}
    >
      <div
        className="w-full max-w-md rounded border border-[#e6b347]/40 bg-[#14171c] p-6 sm:p-7 shadow-2xl space-y-5"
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
            className="rounded border border-white/15 bg-[#1b2028] p-1.5 text-[#c8c1b4] hover:bg-[#272d38] hover:text-white cursor-pointer"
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
            Mumbai: Maximum City — 14-Chapter Story Campaign &amp; Open Mumbai Waterfront Sandbox.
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090b0e]/85 p-4 sm:p-6"
      onClick={() => setShowIOSInstallGuide(false)}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-[#e6b347]/40 bg-[#14171c] p-6 shadow-2xl space-y-4"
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
            className="rounded border border-white/15 bg-[#1b2028] p-1.5 text-[#c8c1b4] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs leading-relaxed text-[#c8c1b4]">
          1. Tap the <strong className="text-[#e6b347]">Share</strong> icon in your Safari bottom bar.<br />
          2. Scroll down and tap <strong className="text-[#e6b347]">Add to Home Screen</strong>.<br />
          3. Tap <strong className="text-white">Add</strong> in top right. Mumbai: Maximum City will launch fullscreen!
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
      <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto p-5 sm:p-8 md:p-14 bg-gradient-to-r from-[#0c0e11]/90 via-[#0c0e11]/58 to-transparent">
        {/* Top-Left Edition Mark (Mumbai Only) */}
        <div className="text-[11px] sm:text-xs font-bold tracking-[0.22em] sm:tracking-[0.28em] text-[#e6b347] uppercase">
          BHARAT I · MUMBAI: MAXIMUM CITY EDITION
        </div>

        {/* Hero Title Lockup */}
        <div className="max-w-2xl space-y-4 sm:space-y-5 my-auto py-4">
          <svg
            viewBox="0 0 600 140"
            className="w-full max-w-[300px] sm:max-w-[460px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
            aria-label="Mumbai: Maximum City"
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
              MUMBAI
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
              letterSpacing="5"
              fontFamily="system-ui, sans-serif"
            >
              MAXIMUM CITY
            </text>
          </svg>

          <p className="text-xs sm:text-sm leading-relaxed text-[#d7d0c3] max-w-xl">
            {mumbai.subtitle}. Play Rohan “Rony” Sawant’s 14-mission monsoon campaign across Worli Koliwada, Dharavi, Bandra–Worli Sea Link &amp; Nariman Point — or hit Free Roam.
          </p>

          {/* Campaign Status Bar */}
          <div className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 rounded border border-[#e6b347]/35 bg-[#12151b]/90 px-3.5 py-2 text-xs text-[#e9e3d5]">
            <span className="font-bold tracking-wider text-[#e6b347] uppercase">
              Story Campaign
            </span>
            <span className="tabular-nums font-bold">
              {completedMissionCount} / {totalMainMissions} Missions Cleared
            </span>
            <span className="text-white/25">·</span>
            <span className="text-[#9ea6b2]">11 Main + 3 Post-Game Contracts · Cutscenes</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
            <button
              type="button"
              onClick={onStartStory}
              className="min-h-[48px] flex items-center gap-2 rounded bg-[#e6b347] px-6 py-3 text-sm font-black tracking-widest text-[#111317] uppercase shadow-[0_6px_20px_rgba(0,0,0,0.65)] hover:bg-[#f1c45f] active:translate-y-0.5 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{completedMissionCount > 0 ? 'Continue Story' : 'Play Story Mode'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenStoryMenu}
              className="min-h-[48px] flex items-center gap-2 rounded border border-[#e6b347]/55 bg-[#1b1812]/95 px-5 py-3 text-xs font-black tracking-widest text-[#f4c554] uppercase hover:border-[#e6b347] hover:bg-[#2a2315] cursor-pointer"
            >
              <Film className="h-4 w-4 text-[#e6b347]" />
              <span>Chapters (14)</span>
            </button>

            <button
              type="button"
              onClick={onStart}
              className="min-h-[48px] rounded border border-white/25 bg-[#14181f]/90 px-5 py-3 text-xs font-black tracking-widest text-[#f4f0e6] uppercase hover:border-[#e6b347] hover:bg-[#1e232d] cursor-pointer"
            >
              Free Roam Mumbai
            </button>

            <button
              type="button"
              onClick={onOpenStore}
              className="min-h-[48px] flex items-center gap-2 rounded border border-[#e6b347]/45 bg-[#1c1810]/95 px-5 py-3 text-xs font-black tracking-widest text-[#f4c554] uppercase hover:border-[#e6b347] hover:bg-[#2a2315] cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-[#e6b347]" />
              <span>Store</span>
              <span className="tabular-nums text-[11px] text-[#e9e3d5]/85">
                · {bharatCoins.toLocaleString('en-IN')} Coins
              </span>
              {vipUnlocked && <Crown className="h-3.5 w-3.5 text-[#e6b347]" />}
            </button>

            <div className="flex flex-wrap items-center gap-1.5 rounded border border-white/15 bg-[#101318]/85 p-1">
              <span className="flex items-center gap-1 px-2 text-[10px] font-bold tracking-wider text-[#9ea6b2] uppercase">
                <Cpu className="h-3 w-3 text-[#e6b347]" />
                Graphics
              </span>
              {GRAPHICS_OPTIONS.map((opt) => {
                const active = graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetGraphicsQuality(opt.id)}
                    className={`rounded px-2.5 py-1.5 text-[10px] font-bold tracking-wider uppercase transition cursor-pointer ${
                      active
                        ? 'bg-[#e6b347] text-[#111317]'
                        : 'bg-[#171b22] text-[#c8c1b4] hover:bg-[#232934]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="min-h-[48px] flex items-center gap-2 rounded border border-[#84c47c]/50 bg-[#162719]/90 px-4 py-3 text-xs font-bold tracking-widest text-[#a7f3a0] uppercase hover:bg-[#1f3b23] cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#a7f3a0]" />
                Install App
              </button>
            )}

            {!isInstalled && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSInstallGuide(true)}
                className="min-h-[48px] flex items-center gap-2 rounded border border-[#e6b347]/50 bg-[#251f14]/90 px-4 py-3 text-xs font-bold tracking-widest text-[#f2c84b] uppercase hover:bg-[#382e1a] cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#f2c84b]" />
                Install on iOS
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowCredits(true)}
              className="min-h-[48px] flex items-center gap-2 rounded border border-white/20 bg-[#14181f]/90 px-4 py-3 text-xs font-bold tracking-widest text-[#f4f0e6] uppercase hover:border-[#e6b347] hover:bg-[#1e232d] cursor-pointer"
            >
              <Award className="h-4 w-4 text-[#e6b347]" />
              Credits
            </button>
          </div>

          {/* Credits Strip */}
          <div className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 rounded border border-white/12 bg-[#101318]/80 px-3.5 py-2 text-xs text-[#d6cfc1]">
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
        <div className="space-y-1 text-[10px] sm:text-xs font-medium tracking-wider text-[#cbc3b4] uppercase leading-relaxed">
          <div>
            <strong className="text-[#e6b347]">PC / Mac / Linux:</strong> WASD Move · Shift Sprint · Click Shoot · Right-Drag Look · G Map · F Vehicles · 1–4 Weapons
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[#dcd4c6]">
            <Gamepad2 className="h-3.5 w-3.5 text-[#84c47c] inline" />
            <strong className="text-[#84c47c]">Gamepad / Console:</strong> L-Stick Move · A / L3 Sprint · R-Stick Look · RT Fire/Drive · LT Aim · Y Board · LB/RB Arms
          </div>
          <div>
            <strong className="text-[#8ec5fc]">Mobile / Tablet:</strong> 360° Joystick · SPRINT Button · Tap Shoot · Swipe Look · Virtual Gas/Brake &amp; Board
          </div>
        </div>

        {creditsModal}
        {iosInstallModal}
      </div>
    );
  }

  if (phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0d10]/80 p-4 sm:p-6">
        <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded border border-white/15 bg-[#14171c] p-5 sm:p-7 shadow-2xl space-y-4 sm:space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-lg sm:text-xl font-black tracking-widest text-[#f4f0e6] uppercase">
              Game Paused
            </h2>
            <span className="text-xs font-bold text-[#e6b347] uppercase">Mumbai</span>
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
                className="flex shrink-0 items-center gap-1 rounded border border-[#e6b347]/45 bg-[#2a2212] px-2.5 py-1.5 text-[10px] font-black tracking-wider text-[#f4c554] uppercase hover:bg-[#382d17] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
            </div>
          )}

          {/* Graphics Performance Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase">
              <span className="text-[#a69f92]">Graphics Mode</span>
              <span className="text-[#e6b347]">
                {effectiveGraphicsTier === 'eco'
                  ? 'Active: Smooth Tablet'
                  : effectiveGraphicsTier === 'balanced'
                    ? 'Active: Balanced'
                    : 'Active: High Detail'}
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
                    className={`rounded border px-2 py-2 text-[11px] font-bold tracking-wider uppercase cursor-pointer ${
                      active
                        ? 'border-[#e6b347] bg-[#2a2212] text-[#f4f0e6]'
                        : 'border-white/12 bg-[#1a1e25] text-[#b9b2a4] hover:bg-[#232831]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#c9c3b8]">
            <div><strong className="text-white">WASD / Stick:</strong> Move / Steer</div>
            <div><strong className="text-white">Shift / L3 / A:</strong> Sprint (On Foot)</div>
            <div><strong className="text-white">Click / RT:</strong> Free-Cursor / Gamepad Shoot</div>
            <div><strong className="text-white">Right-Drag / R-Stick:</strong> Look &amp; Aim</div>
            <div><strong className="text-white">Space / B:</strong> Jump / Handbrake</div>
            <div><strong className="text-white">F / Y Button:</strong> Board Cars, Boats, Choppers</div>
            <div><strong className="text-white">G / Select / Tab:</strong> Mumbai &amp; Harbour Map</div>
            <div><strong className="text-white">E / T / 1–4 / R:</strong> Interact · Arms · Reload</div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={onResume}
              className="min-h-[44px] col-span-2 rounded bg-[#e6b347] py-2.5 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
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
              className="min-h-[44px] col-span-2 flex items-center justify-center gap-2 rounded border border-[#e6b347]/35 bg-[#191d24] py-2.5 text-xs font-bold tracking-widest text-[#e6b347] uppercase hover:border-[#e6b347] hover:bg-[#242832] cursor-pointer"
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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#140909]/82 p-4 sm:p-6">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded border border-red-500/35 bg-[#161315] p-6 sm:p-8 text-center shadow-2xl space-y-5">
        <div className="text-3xl sm:text-4xl font-black tracking-[0.22em] text-[#e04848] uppercase font-serif">
          WASTED
        </div>
        <p className="text-xs sm:text-sm text-[#c9c2b8]">
          {mumbai.hospitalName} patched you up and cleared your {mumbai.policeName} record.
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
              Back to Mumbai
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
