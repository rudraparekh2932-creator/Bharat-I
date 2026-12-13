import { useEffect, useState } from 'react';
import { Award, Cpu, Download, Gamepad2, MapPin, Share2, X } from 'lucide-react';
import { CITY_CONFIGS, CITY_ORDER, CityId, GamePhase, GraphicsQuality } from '../types/game';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface GameModalsProps {
  phase: GamePhase;
  cityId: CityId;
  money: number;
  kills: number;
  graphicsQuality: GraphicsQuality;
  effectiveGraphicsTier: 'eco' | 'balanced' | 'high';
  onSelectCity: (cityId: CityId) => void;
  onSetGraphicsQuality: (quality: GraphicsQuality) => void;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
}

const GRAPHICS_OPTIONS: { id: GraphicsQuality; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'eco', label: 'Smooth (Tablet)' },
  { id: 'high', label: 'High Detail' },
];

export function GameModals({
  phase,
  cityId,
  money,
  kills,
  graphicsQuality,
  effectiveGraphicsTier,
  onSelectCity,
  onSetGraphicsQuality,
  onStart,
  onResume,
  onRestart,
}: GameModalsProps) {
  const [showCredits, setShowCredits] = useState(false);
  const [showIOSInstallGuide, setShowIOSInstallGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (phase === 'playing') {
      setShowCredits(false);
      setShowIOSInstallGuide(false);
    }
  }, [phase]);

  if (phase === 'playing') return null;

  const activeCity = CITY_CONFIGS[cityId];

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
          <div className="rounded border border-white/10 bg-[#101318] p-4 space-y-1">
            <div className="text-[10px] font-bold tracking-[0.22em] text-[#e6b347] uppercase">
              Developer
            </div>
            <div className="text-lg font-black tracking-wide text-[#f4f0e6]">
              A4nav2001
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
            Bharat I: Streets of Bharat — Mumbai, Ahmedabad, Kochi, New Delhi, Chennai &amp; Thiruvananthapuram.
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
          3. Tap <strong className="text-white">Add</strong> in top right. Bharat I will launch fullscreen with offline support!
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
      <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto p-5 sm:p-8 md:p-14 bg-gradient-to-r from-[#0c0e11]/88 via-[#0c0e11]/52 to-transparent">
        {/* Top-Left Subtle Edition Mark */}
        <div className="text-[11px] sm:text-xs font-bold tracking-[0.22em] sm:tracking-[0.28em] text-[#e6b347] uppercase">
          BHARAT I · MUMBAI · AHMEDABAD · KOCHI · NEW DELHI · CHENNAI · THIRUVANANTHAPURAM
        </div>

        {/* Hero Title Lockup over negative space */}
        <div className="max-w-2xl space-y-4 sm:space-y-5 my-auto py-4">
          <svg
            viewBox="0 0 600 140"
            className="w-full max-w-[300px] sm:max-w-[460px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
            aria-label="Bharat I"
          >
            <text
              x="4"
              y="72"
              fill="#f4f0e6"
              stroke="#0a0b0d"
              strokeWidth="4"
              paintOrder="stroke"
              fontSize={cityId === 'thiruvananthapuram' ? '56' : '68'}
              fontWeight="900"
              letterSpacing={cityId === 'thiruvananthapuram' ? '3' : '4'}
              fontFamily="Georgia, serif"
            >
              {cityId === 'mumbai'
                ? 'BOMBAY'
                : cityId === 'ahmedabad'
                  ? 'AMDAVAD'
                  : cityId === 'kochi'
                    ? 'KOCHI'
                    : cityId === 'chennai'
                      ? 'CHENNAI'
                      : cityId === 'thiruvananthapuram'
                        ? 'TRIVANDRUM'
                        : 'DELHI'}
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
              fontSize="18"
              fontWeight="700"
              letterSpacing="5"
              fontFamily="system-ui, sans-serif"
            >
              STREETS OF BHARAT
            </text>
          </svg>

          <p className="text-xs sm:text-sm leading-relaxed text-[#d7d0c3] max-w-lg">
            {activeCity.subtitle}. Hijack Kaali-Peeli taxis, Bajaj autos, and Royal Bullets while dodging the {activeCity.policeName}.
          </p>

          {/* 6-City Selector */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold tracking-[0.22em] text-[#bfb6a6] uppercase">
              Select City
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-2xl">
              {CITY_ORDER.map((cId) => {
                const c = CITY_CONFIGS[cId];
                const selected = cId === cityId;
                return (
                  <button
                    key={cId}
                    type="button"
                    onClick={() => onSelectCity(cId)}
                    className={`flex min-w-0 flex-col items-start rounded border px-3 py-2 text-left transition cursor-pointer ${
                      selected
                        ? 'border-[#e6b347] bg-[#2a2212]/95 text-[#f4f0e6] shadow-lg'
                        : 'border-white/15 bg-[#101318]/85 text-[#c8c1b4] hover:border-white/35 hover:bg-[#191e26]/90'
                    }`}
                  >
                    <span className="flex w-full min-w-0 items-center gap-1 text-xs font-black tracking-wider uppercase">
                      <MapPin
                        className="h-3 w-3 shrink-0"
                        style={{ color: selected ? c.accentHex : '#8d96a3' }}
                      />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-1 w-full text-[10px] text-[#9ea6b2]">
                      {c.landmarkLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
            <button
              type="button"
              onClick={onStart}
              className="min-h-[48px] rounded bg-[#e6b347] px-7 py-3 text-sm font-black tracking-widest text-[#111317] uppercase shadow-[0_6px_20px_rgba(0,0,0,0.65)] hover:bg-[#f1c45f] active:translate-y-0.5 cursor-pointer"
            >
              Enter {activeCity.name}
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

            {/* PWA Universal Install Button */}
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
              <strong className="text-[#e6b347] uppercase tracking-wider text-[10px]">Dev:</strong>{' '}
              <span className="font-bold text-[#f4f0e6]">A4nav2001</span>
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
            <strong className="text-[#e6b347]">PC / Mac / Linux:</strong> WASD Move · Click Shoot · Right-Drag Look · G Map · F Vehicles · 1–4 Weapons
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[#dcd4c6]">
            <Gamepad2 className="h-3.5 w-3.5 text-[#84c47c] inline" />
            <strong className="text-[#84c47c]">Gamepad / Console:</strong> Left Stick Move/Steer · Right Stick Look · RT/A Fire/Drive · LT Aim · Y Board · LB/RB Arms
          </div>
          <div>
            <strong className="text-[#8ec5fc]">Mobile / Tablet:</strong> 360° Floating Joystick · Tap Shoot · Swipe Look · Virtual Gas/Brake &amp; Board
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
            <span className="text-xs font-bold text-[#e6b347] uppercase">{activeCity.name}</span>
          </div>

          {/* Travel Between Cities */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold tracking-widest text-[#a69f92] uppercase">
              Travel to City
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {CITY_ORDER.map((cId) => {
                const c = CITY_CONFIGS[cId];
                const selected = cId === cityId;
                return (
                  <button
                    key={cId}
                    type="button"
                    onClick={() => onSelectCity(cId)}
                    className={`flex items-center gap-1.5 rounded border px-2.5 py-2 text-left text-xs font-bold tracking-wider uppercase cursor-pointer ${
                      selected
                        ? 'border-[#e6b347] bg-[#2a2212] text-[#f4f0e6]'
                        : 'border-white/12 bg-[#1a1e25] text-[#b9b2a4] hover:bg-[#232831]'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: c.accentHex }} />
                    <span className="truncate">{c.name}</span>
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
            <div><strong className="text-white">Click / RT / A:</strong> Free-Cursor / Gamepad Shoot</div>
            <div><strong className="text-white">Right-Drag / R-Stick:</strong> Look &amp; Aim</div>
            <div><strong className="text-white">Space / B / Shift:</strong> Climb / Handbrake / Descend</div>
            <div><strong className="text-white">F / Y Button:</strong> Board Cars, Boats, Choppers</div>
            <div><strong className="text-white">G / Select / Tab:</strong> City &amp; Harbour Map</div>
            <div><strong className="text-white">E / T / D-Pad Up:</strong> Shops &amp; Talk NPCs</div>
            <div><strong className="text-white">1–4 / LB–RB / R:</strong> Arms Cycle · Reload</div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onResume}
              className="min-h-[44px] flex-1 rounded bg-[#e6b347] py-2.5 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
            >
              Resume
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
              onClick={onRestart}
              className="min-h-[44px] flex-1 rounded border border-white/20 bg-[#1e222a] py-2.5 text-xs font-bold tracking-widest text-[#e6e1d6] uppercase hover:bg-[#282d37] cursor-pointer"
            >
              Restart
            </button>
          </div>

          <div className="border-t border-white/10 pt-2.5 text-center text-[11px] text-[#a69f92]">
            Dev: <span className="font-bold text-[#f4f0e6]">A4nav2001</span> · Owners:{' '}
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
        <button
          type="button"
          onClick={onRestart}
          className="min-h-[48px] w-full rounded bg-[#e6b347] py-3 text-xs font-black tracking-widest text-[#111317] uppercase hover:bg-[#f2c65e] cursor-pointer"
        >
          Back to {activeCity.name}
        </button>
      </div>
    </div>
  );
}
