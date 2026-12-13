import { useCallback, useEffect, useRef, useState } from 'react';
import { BombayGameEngine } from './game/engine';
import { CITY_ORDER, CityId, GamePhase, GraphicsQuality, HudSnapshot, WeaponId } from './types/game';
import { HudOverlay } from './components/HudOverlay';
import { GameModals } from './components/GameModals';
import { ShopModal } from './components/ShopModal';
import { TouchControls } from './components/TouchControls';
import { MapModal } from './components/MapModal';

function detectInitialTouchMode(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const touchCapableSmall =
    ('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
    window.innerWidth <= 1024;
  return coarse || touchCapableSmall;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BombayGameEngine | null>(null);
  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [isTouchMode, setIsTouchMode] = useState<boolean>(detectInitialTouchMode);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new BombayGameEngine(
      container,
      (snapshot) => setHud(snapshot),
      (nextPhase) => setPhase(nextPhase),
    );
    engineRef.current = engine;

    const enableTouchOnFirstTap = () => {
      setIsTouchMode(true);
    };
    window.addEventListener('touchstart', enableTouchOnFirstTap, { once: true, passive: true });

    return () => {
      window.removeEventListener('touchstart', enableTouchOnFirstTap);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => engineRef.current?.startGame(), []);
  const handleResume = useCallback(() => engineRef.current?.resumeGame(), []);
  const handleRestart = useCallback(() => engineRef.current?.restartGame(), []);
  const handlePause = useCallback(() => engineRef.current?.pauseGame(), []);
  const handleSelectWeapon = useCallback((id: WeaponId) => engineRef.current?.selectWeapon(id), []);
  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);
  const handleToggleRadio = useCallback(() => {
    engineRef.current?.toggleRadio();
  }, []);
  const handleCycleLighting = useCallback(() => {
    engineRef.current?.cycleLightingPreset();
  }, []);
  const handleSelectCity = useCallback((cityId: CityId) => {
    engineRef.current?.switchCity(cityId);
  }, []);
  const handleSetGraphicsQuality = useCallback((quality: GraphicsQuality) => {
    engineRef.current?.setGraphicsQuality(quality);
  }, []);
  const handleCycleCity = useCallback(() => {
    const currentId = hud?.cityId ?? 'mumbai';
    const nextId = CITY_ORDER[(CITY_ORDER.indexOf(currentId) + 1) % CITY_ORDER.length];
    engineRef.current?.switchCity(nextId);
  }, [hud?.cityId]);
  const handleToggleTouchMode = useCallback(() => {
    setIsTouchMode((prev) => !prev);
  }, []);
  const handleCloseShop = useCallback(() => engineRef.current?.closeShop(), []);
  const handleBuyGunItem = useCallback(
    (itemId: 'ammo_pistol' | 'ammo_ak47' | 'ammo_rpg' | 'armor' | 'full_pack') => {
      engineRef.current?.buyGunShopItem(itemId);
    },
    [],
  );
  const handleBuyCarItem = useCallback(
    (itemId: 'auto' | 'bullet' | 'taxi' | 'suv' | 'repair') => {
      engineRef.current?.buyCarShopItem(itemId);
    },
    [],
  );
  const handleBuyPaanItem = useCallback(
    (itemId: 'meetha' | 'banarasi' | 'combo') => {
      engineRef.current?.buyPaanHealItem(itemId);
    },
    [],
  );
  const handleBankAction = useCallback(
    (
      action:
        | 'deposit_1k'
        | 'deposit_5k'
        | 'deposit_all'
        | 'withdraw_1k'
        | 'withdraw_5k'
        | 'withdraw_all'
        | 'loan_5k'
        | 'repay_loan'
        | 'rob_vault',
    ) => {
      engineRef.current?.performBankAction(action);
    },
    [],
  );

  // Touch & Cross-Platform Controls
  const handleVirtualMove = useCallback((x: number, y: number) => {
    engineRef.current?.setVirtualMove(x, y);
  }, []);
  const handleVirtualDrive = useCallback(
    (throttle: number, steerLeftPlus: number, handbrake: boolean) => {
      engineRef.current?.setVirtualDrive(throttle, steerLeftPlus, handbrake);
    },
    [],
  );
  const handleVirtualClimb = useCallback((climb: number) => {
    engineRef.current?.setVirtualClimb(climb);
  }, []);
  const handleVirtualFire = useCallback((firing: boolean) => {
    engineRef.current?.setVirtualFire(firing);
  }, []);
  const handleToggleAim = useCallback(() => {
    engineRef.current?.toggleAimZoom();
  }, []);
  const handleJump = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);
  const handleReload = useCallback(() => {
    engineRef.current?.triggerReload();
  }, []);
  const handleInteract = useCallback(() => {
    engineRef.current?.triggerInteract();
  }, []);
  const handleHorn = useCallback(() => {
    engineRef.current?.triggerHorn();
  }, []);
  const handleLookDelta = useCallback((dx: number, dy: number) => {
    engineRef.current?.addLookDelta(dx, dy, true);
  }, []);
  const handleOpenMap = useCallback(() => {
    engineRef.current?.toggleMapMenu();
  }, []);
  const handleCloseMap = useCallback(() => {
    engineRef.current?.closeMapMenu();
  }, []);
  const handleSetWaypoint = useCallback((x: number, z: number, label?: string) => {
    engineRef.current?.setWaypoint(x, z, label);
  }, []);
  const handleClearWaypoint = useCallback(() => {
    engineRef.current?.clearWaypoint();
  }, []);
  const handleFastTravel = useCallback((x: number, z: number) => {
    return engineRef.current?.fastTravelTo(x, z) ?? false;
  }, []);
  const handleTogglePointerLock = useCallback(() => {
    engineRef.current?.togglePointerLock();
  }, []);

  const showFreeCursorCrosshair =
    phase === 'playing' &&
    Boolean(hud) &&
    !hud?.activeShop &&
    !hud?.mapOpen &&
    !hud?.pointerLocked &&
    !isTouchMode &&
    !hud?.inVehicle;

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#0e1013]">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        className={`absolute inset-0 h-full w-full touch-none ${
          showFreeCursorCrosshair ? 'cursor-crosshair' : ''
        }`}
      />

      {/* Low-Occlusion Responsive In-Game HUD */}
      {phase === 'playing' && hud && (
        <HudOverlay
          hud={hud}
          isTouchMode={isTouchMode}
          onSelectWeapon={handleSelectWeapon}
          onToggleMute={handleToggleMute}
          onToggleRadio={handleToggleRadio}
          onCycleLighting={handleCycleLighting}
          onCycleCity={handleCycleCity}
          onToggleTouchMode={handleToggleTouchMode}
          onOpenMap={handleOpenMap}
          onTogglePointerLock={handleTogglePointerLock}
          onInteract={handleInteract}
          onPause={handlePause}
        />
      )}

      {/* Mobile / Tablet Dual-Thumb Controls */}
      {phase === 'playing' && hud && isTouchMode && (
        <TouchControls
          hud={hud}
          onVirtualMove={handleVirtualMove}
          onVirtualDrive={handleVirtualDrive}
          onVirtualClimb={handleVirtualClimb}
          onVirtualFire={handleVirtualFire}
          onLookDelta={handleLookDelta}
          onToggleAim={handleToggleAim}
          onJump={handleJump}
          onReload={handleReload}
          onInteract={handleInteract}
          onHorn={handleHorn}
        />
      )}

      {/* Interactive City, Airport & Ocean Map Menu */}
      {phase === 'playing' && hud?.mapOpen && (
        <MapModal
          hud={hud}
          onSetWaypoint={handleSetWaypoint}
          onClearWaypoint={handleClearWaypoint}
          onFastTravel={handleFastTravel}
          onClose={handleCloseMap}
        />
      )}

      {/* Gun Shop, Car Shop, Paan Healing Kiosk & City Bank Modal */}
      {phase === 'playing' && hud?.activeShop && (
        <ShopModal
          hud={hud}
          onBuyGunItem={handleBuyGunItem}
          onBuyCarItem={handleBuyCarItem}
          onBuyPaanItem={handleBuyPaanItem}
          onBankAction={handleBankAction}
          onClose={handleCloseShop}
        />
      )}

      {/* Title / Pause / Wasted Modals */}
      <GameModals
        phase={phase}
        cityId={hud?.cityId ?? 'mumbai'}
        money={hud?.money ?? 0}
        kills={hud?.kills ?? 0}
        graphicsQuality={hud?.graphicsQuality ?? 'auto'}
        effectiveGraphicsTier={hud?.effectiveGraphicsTier ?? 'high'}
        onSelectCity={handleSelectCity}
        onSetGraphicsQuality={handleSetGraphicsQuality}
        onStart={handleStart}
        onResume={handleResume}
        onRestart={handleRestart}
      />
    </div>
  );
}
