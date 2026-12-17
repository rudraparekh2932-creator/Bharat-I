import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Car,
  Crosshair,
  MessageCircle,
  RotateCw,
  ShoppingBag,
  Volume2,
  Zap,
} from 'lucide-react';
import { HudSnapshot } from '../types/game';

interface TouchControlsProps {
  hud: HudSnapshot;
  onVirtualMove: (x: number, y: number) => void;
  onVirtualDrive: (throttle: number, steerLeftPlus: number, handbrake: boolean) => void;
  onVirtualClimb: (climb: number) => void;
  onVirtualFire: (firing: boolean) => void;
  onVirtualSprint: (sprinting: boolean) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onToggleAim: () => void;
  onJump: () => void;
  onReload: () => void;
  onInteract: () => void;
  onHorn: () => void;
}

type HoldAction = 'left' | 'right' | 'gas' | 'brake' | 'drift' | 'fire' | 'sprint' | 'climbUp' | 'climbDown';

interface HeldPointerState {
  action: HoldAction;
  lastX: number;
  lastY: number;
}

const JOY_MAX_RADIUS = 44;
const JOY_DEADZONE_PX = 4;

export function TouchControls({
  hud,
  onVirtualMove,
  onVirtualDrive,
  onVirtualClimb,
  onVirtualFire,
  onVirtualSprint,
  onLookDelta,
  onToggleAim,
  onJump,
  onReload,
  onInteract,
  onHorn,
}: TouchControlsProps) {
  const [joyActive, setJoyActive] = useState(false);
  const [joyOrigin, setJoyOrigin] = useState<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sprintHeld, setSprintHeld] = useState(false);

  const joyPadRef = useRef<HTMLDivElement | null>(null);
  const joyTouchId = useRef<number | null>(null);
  const joyMousePointerId = useRef<number | null>(null);
  const joyCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const heldPointersRef = useRef<Map<number, HeldPointerState>>(new Map());

  const syncHeldActions = useCallback(() => {
    let left = false;
    let right = false;
    let gas = false;
    let brake = false;
    let drift = false;
    let fire = false;
    let sprint = false;
    let climbUp = false;
    let climbDown = false;

    for (const entry of heldPointersRef.current.values()) {
      if (entry.action === 'left') left = true;
      else if (entry.action === 'right') right = true;
      else if (entry.action === 'gas') gas = true;
      else if (entry.action === 'brake') brake = true;
      else if (entry.action === 'drift') drift = true;
      else if (entry.action === 'fire') fire = true;
      else if (entry.action === 'sprint') sprint = true;
      else if (entry.action === 'climbUp') climbUp = true;
      else if (entry.action === 'climbDown') climbDown = true;
    }

    const throttle = (gas ? 1 : 0) - (brake ? 1 : 0);
    const steer = (left ? 1 : 0) - (right ? 1 : 0);
    const climb = (climbUp ? 1 : 0) - (climbDown ? 1 : 0);
    onVirtualDrive(throttle, steer, drift);
    onVirtualClimb(climb);
    onVirtualFire(fire);
    setSprintHeld(sprint);
    onVirtualSprint(sprint);
  }, [onVirtualDrive, onVirtualClimb, onVirtualFire, onVirtualSprint]);

  const updateJoystick = useCallback(
    (clientX: number, clientY: number) => {
      const dx = clientX - joyCenter.current.x;
      const dy = clientY - joyCenter.current.y;
      const dist = Math.hypot(dx, dy);

      if (dist < JOY_DEADZONE_PX) {
        setKnobOffset({ x: 0, y: 0 });
        onVirtualMove(0, 0);
        return;
      }

      const clampedDist = Math.min(JOY_MAX_RADIUS, dist);
      const kx = (dx / dist) * clampedDist;
      const ky = (dy / dist) * clampedDist;
      setKnobOffset({ x: kx, y: ky });
      // +X is right, +Y is forward (screen up is negative dy)
      onVirtualMove(kx / JOY_MAX_RADIUS, -ky / JOY_MAX_RADIUS);
    },
    [onVirtualMove],
  );

  const beginJoystickAt = useCallback(
    (clientX: number, clientY: number) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const edgePad = vw < 400 ? 48 : 56;
      const cx = Math.max(edgePad, Math.min(vw * 0.44, clientX));
      const cy = Math.min(vh - edgePad, Math.max(vh * 0.42, clientY));
      joyCenter.current = { x: cx, y: cy };
      setJoyOrigin({ x: cx, y: cy });
      setJoyActive(true);
      updateJoystick(clientX, clientY);
    },
    [updateJoystick],
  );

  const endJoystick = useCallback(() => {
    joyTouchId.current = null;
    joyMousePointerId.current = null;
    setJoyActive(false);
    setJoyOrigin(null);
    setKnobOffset({ x: 0, y: 0 });
    onVirtualMove(0, 0);
  }, [onVirtualMove]);

  const resetAllInputs = useCallback(() => {
    endJoystick();
    heldPointersRef.current.clear();
    setSprintHeld(false);
    onVirtualDrive(0, 0, false);
    onVirtualClimb(0);
    onVirtualFire(false);
    onVirtualSprint(false);
  }, [endJoystick, onVirtualDrive, onVirtualClimb, onVirtualFire, onVirtualSprint]);

  // Native non-passive TouchEvent listeners for the floating 360° joystick
  useEffect(() => {
    const pad = joyPadRef.current;
    if (!pad || hud.inVehicle || hud.activeShop || hud.mapOpen) return;

    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (joyTouchId.current !== null) {
        // Recover if previous touch is no longer active
        const stillHeld = Array.from(e.touches).some((t) => t.identifier === joyTouchId.current);
        if (stillHeld) return;
        joyTouchId.current = null;
      }
      const t = e.changedTouches[0];
      if (!t) return;
      joyTouchId.current = t.identifier;
      beginJoystickAt(t.clientX, t.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (joyTouchId.current === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === joyTouchId.current) {
          e.preventDefault();
          updateJoystick(t.clientX, t.clientY);
          break;
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (joyTouchId.current === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyTouchId.current) {
          endJoystick();
          break;
        }
      }
    };

    pad.addEventListener('touchstart', handleTouchStart, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);
    window.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      pad.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [hud.inVehicle, hud.activeShop, hud.mapOpen, beginJoystickAt, updateJoystick, endJoystick]);

  // Global window pointer tracking for mouse/pen joystick fallback & multi-touch hold buttons
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.pointerId === joyMousePointerId.current) {
        updateJoystick(e.clientX, e.clientY);
        return;
      }
      const held = heldPointersRef.current.get(e.pointerId);
      if (held && held.action === 'fire') {
        const dx = e.clientX - held.lastX;
        const dy = e.clientY - held.lastY;
        held.lastX = e.clientX;
        held.lastY = e.clientY;
        if (dx !== 0 || dy !== 0) {
          onLookDelta(dx, dy);
        }
      }
    };

    const handlePointerEnd = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.pointerId === joyMousePointerId.current) {
        endJoystick();
      }
      if (heldPointersRef.current.delete(e.pointerId)) {
        syncHeldActions();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        resetAllInputs();
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);
    window.addEventListener('blur', resetAllInputs);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
      window.removeEventListener('blur', resetAllInputs);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [updateJoystick, endJoystick, syncHeldActions, resetAllInputs, onLookDelta]);

  // Clear stuck touch states if mode changes (foot <-> vehicle), shop/map opens, or component unmounts
  useEffect(() => {
    resetAllInputs();
    return resetAllInputs;
  }, [hud.inVehicle, hud.activeShop, hud.mapOpen, resetAllInputs]);

  if (hud.activeShop || hud.mapOpen) return null;

  const startHoldButton = (action: HoldAction) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    heldPointersRef.current.set(e.pointerId, {
      action,
      lastX: e.clientX,
      lastY: e.clientY,
    });
    syncHeldActions();
  };

  const hasInteract = Boolean(hud.interactPrompt);
  const isShopNearby = Boolean(hud.nearbyShop);
  const isTalkNearby = !isShopNearby && Boolean(hud.interactPrompt?.includes('Talk'));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Bottom-Left Thumb Zone: Floating 360° Analog Walk Stick OR Vehicle Left/Right Steer */}
      {!hud.inVehicle ? (
        <div
          ref={joyPadRef}
          className="pointer-events-auto fixed bottom-0 left-0 h-[38vh] max-h-[210px] w-[38vw] max-w-[195px] touch-none"
          onPointerDown={(e) => {
            if (e.pointerType === 'touch') return;
            e.preventDefault();
            e.stopPropagation();
            if (joyMousePointerId.current !== null) return;
            joyMousePointerId.current = e.pointerId;
            beginJoystickAt(e.clientX, e.clientY);
          }}
          aria-label="Move Joystick"
        >
          <div
            className="pointer-events-none fixed flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full border border-white/25 bg-[#101215]/75 shadow-xl"
            style={
              joyActive && joyOrigin
                ? {
                    left: `${joyOrigin.x}px`,
                    top: `${joyOrigin.y}px`,
                    transform: 'translate(-50%, -50%)',
                  }
                : {
                    left: 'max(14px, env(safe-area-inset-left))',
                    bottom: 'max(16px, env(safe-area-inset-bottom))',
                  }
            }
          >
            <div className="pointer-events-none h-10 w-10 sm:h-12 sm:w-12 rounded-full border border-white/10" />
            <div
              className="pointer-events-none absolute h-10 w-10 sm:h-11 sm:w-11 rounded-full border border-[#f4d27a]/85 bg-[#e6b347]/90 shadow-lg"
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
              }}
            />
          </div>
        </div>
      ) : (
        <div className="pointer-events-auto fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] flex items-center gap-2 sm:gap-3 touch-none">
          <button
            type="button"
            className="flex h-13 w-13 sm:h-15 sm:w-15 touch-none items-center justify-center rounded-xl border border-white/20 bg-[#101215]/85 text-[#f3efe6] active:bg-[#e6b347] active:text-[#101215]"
            onPointerDown={startHoldButton('left')}
            aria-label="Steer Left"
          >
            <ArrowLeft className="h-6 w-6 sm:h-7 sm:w-7 pointer-events-none" />
          </button>
          <button
            type="button"
            className="flex h-13 w-13 sm:h-15 sm:w-15 touch-none items-center justify-center rounded-xl border border-white/20 bg-[#101215]/85 text-[#f3efe6] active:bg-[#e6b347] active:text-[#101215]"
            onPointerDown={startHoldButton('right')}
            aria-label="Steer Right"
          >
            <ArrowRight className="h-6 w-6 sm:h-7 sm:w-7 pointer-events-none" />
          </button>
        </div>
      )}

      {/* Bottom-Right Thumb Zone: Combat Actions OR Driving Pedals */}
      {!hud.inVehicle ? (
        <div className="pointer-events-auto fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] flex flex-col items-end gap-2 touch-none">
          {hasInteract && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onInteract();
              }}
              className="flex min-h-[44px] touch-none items-center gap-2 rounded-lg border border-[#e6b347]/70 bg-[#161a20]/95 px-3.5 py-2 text-xs font-extrabold tracking-wider text-[#e6b347] uppercase shadow-lg active:scale-95"
            >
              {isShopNearby ? (
                <ShoppingBag className="h-4 w-4 pointer-events-none" />
              ) : isTalkNearby ? (
                <MessageCircle className="h-4 w-4 pointer-events-none" />
              ) : (
                <Car className="h-4 w-4 pointer-events-none" />
              )}
              <span>
                {isShopNearby
                  ? 'OPEN SHOP'
                  : isTalkNearby
                    ? 'TALK'
                    : hud.interactPrompt?.includes('Fly')
                      ? 'FLY'
                      : hud.interactPrompt?.includes('Board')
                        ? 'BOARD'
                        : 'DRIVE'}
              </span>
            </button>
          )}

          <div className="flex items-end gap-1.5 sm:gap-2.5">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleAim();
                }}
                className={`flex h-11 w-11 touch-none items-center justify-center rounded-full border shadow-md active:scale-95 ${
                  hud.isAiming
                    ? 'border-[#e6b347] bg-[#e6b347] text-[#101215]'
                    : 'border-white/20 bg-[#101215]/85 text-[#f3efe6]'
                }`}
                aria-label="Aim Zoom"
              >
                <Crosshair className="h-5 w-5 pointer-events-none" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onReload();
                }}
                className="flex h-11 w-11 touch-none items-center justify-center rounded-full border border-white/20 bg-[#101215]/85 text-[#f3efe6] shadow-md active:scale-95"
                aria-label="Reload Weapon"
              >
                <RotateCw className="h-5 w-5 pointer-events-none" />
              </button>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onPointerDown={startHoldButton('sprint')}
                  className={`flex h-11 px-2.5 sm:px-3 touch-none items-center justify-center gap-1 rounded-full border text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase shadow-md active:scale-95 ${
                    sprintHeld || hud.isSprinting
                      ? 'border-[#e6b347] bg-[#e6b347] text-[#101215]'
                      : hud.staminaExhausted
                        ? 'border-amber-500/40 bg-[#101215]/85 text-amber-400/60'
                        : 'border-white/20 bg-[#101215]/85 text-[#e6b347]'
                  }`}
                  aria-label="Hold to Sprint"
                >
                  <Zap className="h-3.5 w-3.5 pointer-events-none" />
                  <span>RUN</span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onJump();
                  }}
                  className="flex h-11 px-3 sm:px-4 touch-none items-center justify-center rounded-full border border-white/20 bg-[#101215]/85 text-[10px] sm:text-[11px] font-bold tracking-wider text-[#f3efe6] uppercase shadow-md active:bg-white/20"
                >
                  JUMP
                </button>
              </div>
              <button
                type="button"
                className="flex h-14 w-14 sm:h-16 sm:w-16 touch-none items-center justify-center rounded-full border-2 border-[#f4d27a] bg-[#d9483b]/90 text-xs font-black tracking-wider text-white uppercase shadow-xl active:scale-95"
                onPointerDown={startHoldButton('fire')}
              >
                {hud.activeWeapon === 'lathi' ? 'HIT' : 'FIRE'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="pointer-events-auto fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] flex flex-col items-end gap-2 touch-none">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onHorn();
              }}
              className="flex h-11 w-11 touch-none items-center justify-center rounded-full border border-white/20 bg-[#101215]/85 text-[#e6b347] shadow-md active:scale-95"
              aria-label="Honk Horn"
            >
              <Volume2 className="h-5 w-5 pointer-events-none" />
            </button>
            {hud.vehicleDomain === 'land' && (
              <button
                type="button"
                className="flex h-11 px-2.5 sm:px-3 touch-none items-center justify-center rounded-lg border border-white/20 bg-[#101215]/85 text-[11px] font-bold tracking-wider text-[#f3efe6] uppercase active:bg-[#e6b347] active:text-[#101215]"
                onPointerDown={startHoldButton('drift')}
              >
                DRIFT
              </button>
            )}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onInteract();
              }}
              className="flex h-11 px-3 touch-none items-center justify-center rounded-lg border border-[#e6b347]/60 bg-[#161a20]/90 text-[11px] font-bold tracking-wider text-[#e6b347] uppercase active:scale-95"
            >
              EXIT
            </button>
          </div>

          {hud.vehicleDomain === 'air' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex h-11 w-14 sm:h-12 sm:w-16 touch-none items-center justify-center gap-1 rounded-xl border border-sky-400/45 bg-[#102230]/90 text-[11px] font-extrabold tracking-wider text-sky-200 uppercase active:bg-sky-500 active:text-[#0d1117]"
                onPointerDown={startHoldButton('climbDown')}
              >
                <ArrowDown className="h-4 w-4 pointer-events-none" />
                DN
              </button>
              <button
                type="button"
                className="flex h-11 w-14 sm:h-12 sm:w-16 touch-none items-center justify-center gap-1 rounded-xl border border-sky-400/45 bg-[#102230]/90 text-[11px] font-extrabold tracking-wider text-sky-200 uppercase active:bg-sky-500 active:text-[#0d1117]"
                onPointerDown={startHoldButton('climbUp')}
              >
                <ArrowUp className="h-4 w-4 pointer-events-none" />
                UP
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <button
              type="button"
              className="flex h-13 w-14 sm:h-14 sm:w-16 touch-none items-center justify-center rounded-xl border border-red-400/40 bg-[#2a1214]/90 text-xs font-extrabold tracking-wider text-red-200 uppercase active:bg-red-600 active:text-white"
              onPointerDown={startHoldButton('brake')}
            >
              {hud.vehicleDomain === 'air' ? 'BRAKE' : 'REV'}
            </button>
            <button
              type="button"
              className="flex h-14 w-16 sm:h-16 sm:w-18 touch-none items-center justify-center rounded-xl border border-[#84c47c]/60 bg-[#19331d]/95 text-xs font-black tracking-wider text-[#a7f3a0] uppercase shadow-xl active:bg-[#4ea854] active:text-[#101215]"
              onPointerDown={startHoldButton('gas')}
            >
              {hud.vehicleDomain === 'air' ? 'THRUST' : 'GAS'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
