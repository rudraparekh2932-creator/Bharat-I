import { useCallback, useEffect, useRef, useState } from 'react';
import { BombayGameEngine } from './game/engine';
import {
  CITY_ORDER,
  CityId,
  GamePhase,
  GraphicsQuality,
  HudSnapshot,
  STORE_PACKS,
  StorePackId,
  StoreReceipt,
  WeaponId,
} from './types/game';
import { STORY_MISSIONS, StoryMissionId } from './types/story';
import { HudOverlay } from './components/HudOverlay';
import { GameModals } from './components/GameModals';
import { ShopModal } from './components/ShopModal';
import { StoreModal } from './components/StoreModal';
import { TouchControls } from './components/TouchControls';
import { MapModal } from './components/MapModal';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { MissionResultOverlay, StoryMenuModal } from './components/StoryMenuModal';
import { CheatCodesModal } from './components/CheatCodesModal';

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
  const hudRef = useRef<HudSnapshot | null>(null);
  const [isTouchMode, setIsTouchMode] = useState<boolean>(detectInitialTouchMode);
  const [storyMenuOpen, setStoryMenuOpen] = useState<boolean>(false);
  const [cheatModalOpen, setCheatModalOpen] = useState<boolean>(false);
  const [externalReceipt, setExternalReceipt] = useState<StoreReceipt | null>(null);
  const [externalNotice, setExternalNotice] = useState<string | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new BombayGameEngine(
      container,
      (snapshot) => {
        hudRef.current = snapshot;
        setHud(snapshot);
      },
      (nextPhase) => {
        setPhase(nextPhase);
        if (nextPhase === 'wasted') {
          setCheatModalOpen(false);
        }
      },
    );
    engineRef.current = engine;

    const enableTouchOnFirstTap = () => {
      setIsTouchMode(true);
    };
    window.addEventListener('touchstart', enableTouchOnFirstTap, { once: true, passive: true });

    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const checkoutStatus = params.get('checkout_status');
    const sessionId = params.get('session_id');

    if (checkoutStatus === 'success' && sessionId) {
      window.history.replaceState({}, '', window.location.pathname);
      fetch(`/api/payments/verify-session?session_id=${encodeURIComponent(sessionId)}`)
        .then(async (res) => {
          const payload = (await res.json()) as {
            verified?: boolean;
            packId?: string;
            sessionId?: string;
            amountPaidInr?: number;
            error?: string;
          };
          if (cancelled) return;
          if (!res.ok || !payload.verified || !payload.packId || !payload.sessionId) {
            setExternalNotice(payload.error || 'Card checkout verification could not be completed.');
            engine.openStore();
            return;
          }
          const validPack = STORE_PACKS.find((p) => p.id === payload.packId);
          if (!validPack) {
            setExternalNotice('Verified payment referenced an unknown store bundle.');
            engine.openStore();
            return;
          }
          const receipt = engine.creditVerifiedCardPurchase(
            validPack.id,
            payload.sessionId,
            typeof payload.amountPaidInr === 'number' ? payload.amountPaidInr : validPack.priceInr,
          );
          if (receipt) {
            setExternalReceipt(receipt);
          } else {
            setExternalNotice(`${validPack.title} was already credited for this session.`);
          }
          engine.openStore();
        })
        .catch(() => {
          if (cancelled) return;
          setExternalNotice('Unable to verify card checkout return with server.');
          engine.openStore();
        });
    } else if (checkoutStatus === 'cancelled') {
      window.history.replaceState({}, '', window.location.pathname);
      window.setTimeout(() => {
        if (cancelled) return;
        setExternalNotice('Card checkout was cancelled. No charge was made.');
        engine.openStore();
      }, 0);
    }

    return () => {
      cancelled = true;
      window.removeEventListener('touchstart', enableTouchOnFirstTap);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!cheatModalOpen && !storyMenuOpen) return;
    const onModalKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (cheatModalOpen) setCheatModalOpen(false);
        else if (storyMenuOpen) setStoryMenuOpen(false);
      } else if ((e.code === 'Enter' || e.code === 'Space') && phase === 'title') {
        if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement)) {
          e.stopPropagation();
        }
      }
    };
    window.addEventListener('keydown', onModalKeyDown, true);
    return () => window.removeEventListener('keydown', onModalKeyDown, true);
  }, [cheatModalOpen, storyMenuOpen, phase]);

  const handleStart = useCallback(() => {
    setStoryMenuOpen(false);
    setCheatModalOpen(false);
    engineRef.current?.startGame();
  }, []);
  const handleStartStory = useCallback(() => {
    setStoryMenuOpen(false);
    setCheatModalOpen(false);
    engineRef.current?.startCampaignFromMenu();
  }, []);
  const handleStartMission = useCallback((missionId: StoryMissionId) => {
    setStoryMenuOpen(false);
    setCheatModalOpen(false);
    engineRef.current?.startStoryMission(missionId);
  }, []);
  const handleOpenStoryMenu = useCallback(() => {
    setStoryMenuOpen(true);
  }, []);
  const handleCloseStoryMenu = useCallback(() => {
    setStoryMenuOpen(false);
  }, []);
  const handleSelectCity = useCallback((id: CityId) => {
    engineRef.current?.switchCity(id);
  }, []);
  const handleCycleCity = useCallback(() => {
    const cur = hudRef.current?.cityId ?? 'mumbai';
    const idx = CITY_ORDER.indexOf(cur);
    const next = CITY_ORDER[(idx + 1) % CITY_ORDER.length];
    engineRef.current?.switchCity(next);
  }, []);
  const handleOpenCheats = useCallback(() => {
    setCheatModalOpen(true);
  }, []);
  const handleCloseCheats = useCallback(() => {
    setCheatModalOpen(false);
  }, []);
  const handleActivateCheat = useCallback(
    (codeOrId: string) => engineRef.current?.activateCheat(codeOrId) ?? null,
    [],
  );
  const handleAdvanceCutscene = useCallback(() => {
    engineRef.current?.advanceCutscene();
  }, []);
  const handleSkipCutscene = useCallback(() => {
    engineRef.current?.skipCutscene();
  }, []);
  const handleRetryMission = useCallback(() => {
    engineRef.current?.retryStoryMission();
  }, []);
  const handleContinueNextMission = useCallback(() => {
    engineRef.current?.continueNextStoryMission();
  }, []);
  const handleDismissMissionResult = useCallback(() => {
    engineRef.current?.dismissMissionResult();
  }, []);
  const handleExitStoryMode = useCallback(() => {
    engineRef.current?.exitStoryMode();
  }, []);

  const handleResume = useCallback(() => engineRef.current?.resumeGame(), []);
  const handleRestart = useCallback(() => engineRef.current?.restartGame(), []);
  const handlePause = useCallback(() => engineRef.current?.pauseGame(), []);
  const handleMainMenu = useCallback(() => {
    setStoryMenuOpen(false);
    setCheatModalOpen(false);
    engineRef.current?.goToMainMenu();
  }, []);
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
  const handleSetGraphicsQuality = useCallback((quality: GraphicsQuality) => {
    engineRef.current?.setGraphicsQuality(quality);
  }, []);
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
  const handleVirtualSprint = useCallback((sprinting: boolean) => {
    engineRef.current?.setVirtualSprint(sprinting);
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
  const handleOpenStore = useCallback(() => {
    engineRef.current?.openStore();
  }, []);
  const handleCloseStore = useCallback(() => {
    engineRef.current?.closeStore();
  }, []);
  const handlePurchaseStorePack = useCallback(
    (packId: StorePackId, method: 'sandbox_iap' | 'bharat_coins') =>
      engineRef.current?.purchaseStorePack(packId, method) ?? null,
    [],
  );
  const handleClearExternalAlerts = useCallback(() => {
    setExternalReceipt(null);
    setExternalNotice(null);
  }, []);

  const mainMissions = STORY_MISSIONS.filter((m) => !m.isPostGame);
  const completedMainCount = hud
    ? mainMissions.filter((m) => hud.story.completedMissionIds.includes(m.id)).length
    : 0;

  const activeMissionResult = hud?.story.missionResult ?? null;
  const nextStoryMission = (() => {
    if (!activeMissionResult) return null;
    const idx = STORY_MISSIONS.findIndex((m) => m.id === activeMissionResult.missionId);
    if (idx < 0 || idx + 1 >= STORY_MISSIONS.length) return null;
    const next = STORY_MISSIONS[idx + 1];
    return next.isPostGame ? null : next;
  })();
  const hasNextStoryMission = Boolean(nextStoryMission);

  const isOverlayBlockingControls = Boolean(
    storyMenuOpen || cheatModalOpen || hud?.story.cutscene || hud?.story.missionResult,
  );

  const showFreeCursorCrosshair =
    phase === 'playing' &&
    Boolean(hud) &&
    !isOverlayBlockingControls &&
    !hud?.activeShop &&
    !hud?.mapOpen &&
    !hud?.storeOpen &&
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
          onCycleCity={handleCycleCity}
          onOpenCheats={handleOpenCheats}
          onToggleMute={handleToggleMute}
          onToggleRadio={handleToggleRadio}
          onCycleLighting={handleCycleLighting}
          onOpenStoryMenu={handleOpenStoryMenu}
          onExitStoryMode={handleExitStoryMode}
          onToggleTouchMode={handleToggleTouchMode}
          onOpenMap={handleOpenMap}
          onOpenStore={handleOpenStore}
          onTogglePointerLock={handleTogglePointerLock}
          onInteract={handleInteract}
          onPause={handlePause}
          onMainMenu={handleMainMenu}
        />
      )}

      {/* In-Engine 3D Cutscene Letterbox & Dialogue Overlay */}
      {phase === 'playing' && hud?.story.cutscene && (
        <CutsceneOverlay
          cutscene={hud.story.cutscene}
          onAdvance={handleAdvanceCutscene}
          onSkip={handleSkipCutscene}
        />
      )}

      {/* Story Mission Passed / Failed Result Card */}
      {phase === 'playing' && activeMissionResult && (
        <MissionResultOverlay
          result={activeMissionResult}
          hasNextMission={hasNextStoryMission}
          nextCityId={nextStoryMission?.cityId ?? null}
          onNextMission={handleContinueNextMission}
          onRetryMission={handleRetryMission}
          onContinueFreeRoam={handleDismissMissionResult}
        />
      )}

      {/* Mobile / Tablet Dual-Thumb Controls */}
      {phase === 'playing' &&
        hud &&
        isTouchMode &&
        !isOverlayBlockingControls &&
        !hud.storeOpen &&
        !hud.mapOpen &&
        !hud.activeShop && (
          <TouchControls
            hud={hud}
            onVirtualMove={handleVirtualMove}
            onVirtualDrive={handleVirtualDrive}
            onVirtualClimb={handleVirtualClimb}
            onVirtualFire={handleVirtualFire}
            onVirtualSprint={handleVirtualSprint}
            onLookDelta={handleLookDelta}
            onToggleAim={handleToggleAim}
            onJump={handleJump}
            onReload={handleReload}
            onInteract={handleInteract}
            onHorn={handleHorn}
          />
        )}

      {/* Interactive Mumbai City, Airport & Harbour Map Menu */}
      {phase === 'playing' && hud?.mapOpen && !hud.story.cutscene && (
        <MapModal
          hud={hud}
          onSetWaypoint={handleSetWaypoint}
          onClearWaypoint={handleClearWaypoint}
          onFastTravel={handleFastTravel}
          onClose={handleCloseMap}
        />
      )}

      {/* Gun Shop, Car Shop, Paan Healing Kiosk & City Bank Modal */}
      {phase === 'playing' && hud?.activeShop && !hud.story.cutscene && (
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
        activeCheats={hud?.activeCheats ?? []}
        money={hud?.money ?? 0}
        bharatCoins={hud?.bharatCoins ?? 100}
        vipUnlocked={hud?.vipUnlocked ?? false}
        kills={hud?.kills ?? 0}
        graphicsQuality={hud?.graphicsQuality ?? 'auto'}
        effectiveGraphicsTier={hud?.effectiveGraphicsTier ?? 'high'}
        completedMissionCount={completedMainCount}
        totalMainMissions={mainMissions.length}
        storyModeActive={hud?.story.storyModeActive ?? false}
        activeMissionTitle={hud?.story.missionTitle ?? ''}
        onSelectCity={handleSelectCity}
        onOpenCheats={handleOpenCheats}
        onSetGraphicsQuality={handleSetGraphicsQuality}
        onStartStory={handleStartStory}
        onOpenStoryMenu={handleOpenStoryMenu}
        onStart={handleStart}
        onResume={handleResume}
        onRestart={handleRestart}
        onRetryMission={handleRetryMission}
        onMainMenu={handleMainMenu}
        onOpenStore={handleOpenStore}
      />

      {/* Mumbai: Maximum City 14-Chapter Story Selector Modal */}
      {hud && (
        <StoryMenuModal
          open={storyMenuOpen}
          story={hud.story}
          onStartMission={handleStartMission}
          onClose={handleCloseStoryMenu}
        />
      )}

      {/* Street Terminal Cheat Codes Modal */}
      <CheatCodesModal
        open={cheatModalOpen}
        activeCheats={hud?.activeCheats ?? []}
        onActivateCheat={handleActivateCheat}
        onClose={handleCloseCheats}
      />

      {/* Mumbai Marketplace Microtransactions & Card Checkout Modal */}
      {phase !== 'wasted' && hud?.storeOpen && (
        <StoreModal
          hud={hud}
          externalReceipt={externalReceipt}
          externalNotice={externalNotice}
          onClearExternalAlerts={handleClearExternalAlerts}
          onPurchase={handlePurchaseStorePack}
          onClose={handleCloseStore}
        />
      )}
    </div>
  );
}
