import { useRef, useState } from 'react';
import { ArrowUp, Crosshair, Flame, RotateCw, Sparkles, Zap } from 'lucide-react';

interface MobileControlsProps {
  abilityReady: boolean;
  ultimatePct: number;
  ultimateActive: boolean;
  isAiming: boolean;
  reloading: boolean;
  onMove: (x: number, y: number) => void;
  onLook: (dx: number, dy: number) => void;
  onFire: (down: boolean) => void;
  onAimToggle: (down: boolean) => void;
  onJump: () => void;
  onReload: () => void;
  onAbility: () => void;
  onUltimate: () => void;
}

/**
 * Ergonomic multi-touch mobile landscape shooter controls:
 * - Left thumb virtual analog movement joystick (anchored bottom-left, safe-area aware)
 * - Right side invisible touch-drag look pad (behind action buttons)
 * - Compact right thumb action arc: FIRE, AIM, RLD, ULT, ABILITY, JUMP
 * Keeps the center bottom completely open for the compact squad switcher & HP bar.
 */
export function MobileControls({
  abilityReady,
  ultimatePct,
  ultimateActive,
  isAiming,
  reloading,
  onMove,
  onLook,
  onFire,
  onAimToggle,
  onJump,
  onReload,
  onAbility,
  onUltimate,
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
    const maxR = rect.width * 0.36;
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
    <div className="pointer-events-none fixed inset-0 z-20 touch-none select-none">
      {/* Right-half touch-drag look pad (behind action buttons) */}
      <div
        className="pointer-events-auto absolute top-14 bottom-4 right-0 left-[38%]"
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
        className="pointer-events-auto fixed w-[96px] h-[96px] sm:w-[108px] sm:h-[108px] short:w-[92px] short:h-[92px] rounded-full bg-slate-950/55 border-[3px] border-white/25 flex items-center justify-center shadow-[0_6px_18px_rgba(2,6,23,0.6)]"
        style={{
          bottom: 'max(14px, env(safe-area-inset-bottom))',
          left: 'max(14px, env(safe-area-inset-left))',
        }}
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
        <div className="absolute w-14 h-14 rounded-full border border-white/15" />
        <div
          className="w-11 h-11 rounded-full bg-gradient-to-b from-sky-300 to-sky-500 border-[3px] border-slate-950 shadow-[0_4px_0_#020617]"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Compact Right Thumb Action Cluster */}
      <div
        className="pointer-events-auto fixed flex flex-col items-end gap-1.5"
        style={{
          bottom: 'max(12px, env(safe-area-inset-bottom))',
          right: 'max(12px, env(safe-area-inset-right))',
        }}
      >
        {/* Top Row: ULT · ABILITY · JUMP */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onUltimate();
            }}
            className={`relative w-11 h-11 rounded-full border-[2.5px] border-slate-950 flex flex-col items-center justify-center shadow-[0_3px_0_#020617] active:translate-y-0.5 overflow-hidden ${
              ultimateActive
                ? 'bg-gradient-to-b from-fuchsia-400 to-amber-400 text-slate-950 shadow-[0_0_14px_rgba(250,204,21,0.8)]'
                : ultimatePct >= 1
                ? 'bg-gradient-to-b from-amber-300 via-yellow-400 to-orange-500 text-slate-950 shadow-[0_0_12px_rgba(250,204,21,0.65)]'
                : 'bg-slate-900/85 text-slate-300'
            }`}
            style={
              ultimatePct < 1
                ? {
                    backgroundImage: `conic-gradient(rgba(250,204,21,0.55) ${Math.round(
                      Math.max(0, Math.min(1, ultimatePct)) * 360
                    )}deg, rgba(15,23,42,0.88) 0deg)`,
                  }
                : undefined
            }
            aria-label="Ultimate"
          >
            <Sparkles className="w-4 h-4 relative z-10" />
            <span className="text-[7px] font-display font-extrabold leading-none relative z-10">ULT</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onAbility();
            }}
            className={`w-11 h-11 rounded-full border-[2.5px] border-slate-950 flex flex-col items-center justify-center shadow-[0_3px_0_#020617] active:translate-y-0.5 ${
              abilityReady
                ? 'bg-gradient-to-b from-sky-300 to-cyan-500 text-slate-950'
                : 'bg-slate-900/80 text-slate-500'
            }`}
            aria-label="Ability"
          >
            <Zap className="w-4 h-4" />
            <span className="text-[7px] font-display font-extrabold leading-none">SKL</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="w-11 h-11 rounded-full bg-slate-900/85 border-[2.5px] border-slate-950 text-sky-300 flex flex-col items-center justify-center shadow-[0_3px_0_#020617] active:translate-y-0.5"
            aria-label="Jump"
          >
            <ArrowUp className="w-4 h-4" />
            <span className="text-[7px] font-display font-extrabold leading-none">JMP</span>
          </button>
        </div>

        {/* Bottom Row: AIM + RLD alongside primary FIRE */}
        <div className="flex items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAimToggle(!isAiming);
              }}
              className={`w-11 h-11 rounded-full border-[2.5px] border-slate-950 flex flex-col items-center justify-center shadow-[0_3px_0_#020617] active:translate-y-0.5 ${
                isAiming ? 'bg-amber-400 text-slate-950' : 'bg-slate-900/85 text-amber-300'
              }`}
              aria-label="Aim Zoom"
            >
              <Crosshair className="w-4 h-4" />
              <span className="text-[7px] font-display font-extrabold leading-none">AIM</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onReload();
              }}
              className={`w-11 h-11 rounded-full border-[2.5px] border-slate-950 flex flex-col items-center justify-center shadow-[0_3px_0_#020617] active:translate-y-0.5 ${
                reloading ? 'bg-amber-500 text-slate-950' : 'bg-slate-900/85 text-white'
              }`}
              aria-label="Reload"
            >
              <RotateCw className="w-4 h-4" />
              <span className="text-[7px] font-display font-extrabold leading-none mt-0.5">RLD</span>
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
            className="w-[68px] h-[68px] rounded-full bg-gradient-to-b from-rose-500 to-red-700 border-[3.5px] border-slate-950 text-white flex flex-col items-center justify-center shadow-[0_5px_0_#020617] active:translate-y-0.5 active:brightness-110"
            aria-label="Fire"
          >
            <Flame className="w-6 h-6" />
            <span className="font-display text-[10px] font-extrabold uppercase leading-none">FIRE</span>
          </button>
        </div>
      </div>
    </div>
  );
}
