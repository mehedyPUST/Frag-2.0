import { useRef, useState } from 'react';
import { ArrowUp, Crosshair, Flame, RotateCw, Zap } from 'lucide-react';

interface MobileControlsProps {
  abilityReady: boolean;
  isAiming: boolean;
  reloading: boolean;
  onMove: (x: number, y: number) => void;
  onLook: (dx: number, dy: number) => void;
  onFire: (down: boolean) => void;
  onAimToggle: (down: boolean) => void;
  onJump: () => void;
  onReload: () => void;
  onAbility: () => void;
}

/**
 * Ergonomic multi-touch mobile shooter controls:
 * - Left thumb virtual analog movement joystick
 * - Right side invisible touch-drag look pad
 * - Right thumb action cluster: FIRE, AIM/ZOOM, JUMP, RELOAD, ABILITY
 */
export function MobileControls({
  abilityReady,
  isAiming,
  reloading,
  onMove,
  onLook,
  onFire,
  onAimToggle,
  onJump,
  onReload,
  onAbility,
}: MobileControlsProps) {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const lookPointerId = useRef<number | null>(null);
  const lastLook = useRef({ x: 0, y: 0 });

  const updateJoy = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamp = dist > maxR ? maxR / dist : 1;
    const nx = (dx * clamp) / maxR;
    const ny = (dy * clamp) / maxR;
    setKnob({ x: dx * clamp, y: dy * clamp });
    onMove(nx, -ny);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 lg:hidden touch-none select-none">
      {/* Right-half touch-drag look pad (sits behind action buttons) */}
      <div
        className="pointer-events-auto absolute top-16 bottom-28 right-0 left-[44%]"
        onPointerDown={(e) => {
          lookPointerId.current = e.pointerId;
          lastLook.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (lookPointerId.current !== e.pointerId) return;
          const dx = e.clientX - lastLook.current.x;
          const dy = e.clientY - lastLook.current.y;
          lastLook.current = { x: e.clientX, y: e.clientY };
          onLook(dx * 1.15, dy * 1.05);
        }}
        onPointerUp={(e) => {
          if (lookPointerId.current === e.pointerId) lookPointerId.current = null;
        }}
        onPointerCancel={() => {
          lookPointerId.current = null;
        }}
      />

      {/* Left Virtual Analog Movement Joystick */}
      <div
        ref={joyRef}
        className="pointer-events-auto absolute bottom-24 left-5 w-28 h-28 rounded-full bg-slate-950/55 border-[3px] border-white/25 flex items-center justify-center shadow-[0_6px_18px_rgba(2,6,23,0.6)]"
        onPointerDown={(e) => {
          joyPointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateJoy(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joyPointerId.current !== e.pointerId) return;
          updateJoy(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (joyPointerId.current === e.pointerId) {
            joyPointerId.current = null;
            setKnob({ x: 0, y: 0 });
            onMove(0, 0);
          }
        }}
        onPointerCancel={() => {
          joyPointerId.current = null;
          setKnob({ x: 0, y: 0 });
          onMove(0, 0);
        }}
      >
        <div className="absolute w-16 h-16 rounded-full border border-white/15" />
        <div
          className="w-12 h-12 rounded-full bg-gradient-to-b from-sky-300 to-sky-500 border-[3px] border-slate-950 shadow-[0_4px_0_#020617]"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Thumb Action Buttons */}
      <div className="pointer-events-auto absolute bottom-24 right-4 flex items-end gap-2.5">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onAimToggle(!isAiming);
            }}
            className={`w-12 h-12 rounded-full border-[3px] border-slate-950 flex flex-col items-center justify-center shadow-[0_4px_0_#020617] active:translate-y-0.5 ${
              isAiming ? 'bg-amber-400 text-slate-950' : 'bg-slate-900/85 text-amber-300'
            }`}
            aria-label="Aim Zoom"
          >
            <Crosshair className="w-5 h-5" />
            <span className="text-[8px] font-display font-extrabold leading-none">AIM</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onReload();
            }}
            className={`w-12 h-12 rounded-full border-[3px] border-slate-950 flex flex-col items-center justify-center shadow-[0_4px_0_#020617] active:translate-y-0.5 ${
              reloading ? 'bg-amber-500 text-slate-950' : 'bg-slate-900/85 text-white'
            }`}
            aria-label="Reload"
          >
            <RotateCw className="w-4 h-4" />
            <span className="text-[8px] font-display font-extrabold leading-none mt-0.5">RLD</span>
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAbility();
              }}
              className={`w-12 h-12 rounded-full border-[3px] border-slate-950 flex flex-col items-center justify-center shadow-[0_4px_0_#020617] active:translate-y-0.5 ${
                abilityReady
                  ? 'bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950'
                  : 'bg-slate-900/75 text-slate-500'
              }`}
              aria-label="Ability"
            >
              <Zap className="w-5 h-5" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              className="w-12 h-12 rounded-full bg-slate-900/85 border-[3px] border-slate-950 text-sky-300 flex items-center justify-center shadow-[0_4px_0_#020617] active:translate-y-0.5"
              aria-label="Jump"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
          </div>

          {/* Primary FIRE Button */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              onFire(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onFire(false);
            }}
            onPointerCancel={() => onFire(false)}
            className="w-20 h-20 rounded-full bg-gradient-to-b from-rose-500 to-red-700 border-[4px] border-slate-950 text-white flex flex-col items-center justify-center shadow-[0_6px_0_#020617] active:translate-y-0.5 active:brightness-110"
            aria-label="Fire"
          >
            <Flame className="w-7 h-7" />
            <span className="font-display text-[11px] font-extrabold uppercase leading-none">FIRE</span>
          </button>
        </div>
      </div>
    </div>
  );
}
