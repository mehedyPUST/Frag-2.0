import React, { useEffect, useRef, useState } from 'react';
import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  ActiveMatchConfig,
  ArenaMatchResult,
  CHEST_TIERS,
  CameraMode,
  PlayerProfile,
  heroById,
} from '../data/fraggoModels';
import { ArenaEngine, ArenaHudSnapshot, ArenaInput } from '../game/arenaEngine';
import { ArenaScene3D } from '../three/ArenaScene3D';
import { AbilityIcon, BoxGraphic, FragButton, OutlinedFragText } from './FragPrimitives';
import { Crosshair, Pause, RotateCw, ShieldAlert } from 'lucide-react';

interface MatchScreenProps {
  config: ActiveMatchConfig;
  profile: PlayerProfile;
  playerName: string;
  cameraMode: CameraMode;
  sensitivity: number;
  autoFire: boolean;
  onToggleCamera: () => void;
  onMatchFinished: (result: ArenaMatchResult) => void;
  onExitToLobby: () => void;
  onOpenEarnedBox: () => void;
  onPlayAgain: () => void;
}

export const MatchScreen: React.FC<MatchScreenProps> = ({
  config,
  profile,
  playerName,
  cameraMode,
  sensitivity,
  autoFire,
  onToggleCamera,
  onMatchFinished,
  onExitToLobby,
  onOpenEarnedBox,
  onPlayAgain,
}) => {
  const engineRef = useRef<ArenaEngine | null>(null);
  const inputRef = useRef<ArenaInput>({
    moveX: 0,
    moveY: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
    firing: false,
    aimHeld: false,
    jumpPressed: false,
    reloadPressed: false,
    abilityPressed: false,
    ultPressed: false,
  });

  const [hud, setHud] = useState<ArenaHudSnapshot | null>(null);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const finishedOnceRef = useRef(false);
  const joyStateRef = useRef<{ active: boolean; id: number | null; ox: number; oy: number }>({
    active: false,
    id: null,
    ox: 0,
    oy: 0,
  });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const lookDragRef = useRef<{ active: boolean; id: number | null; lastX: number; lastY: number }>({
    active: false,
    id: null,
    lastX: 0,
    lastY: 0,
  });

  // Init engine
  useEffect(() => {
    finishedOnceRef.current = false;
    const engine = new ArenaEngine((res) => {
      if (!finishedOnceRef.current) {
        finishedOnceRef.current = true;
        onMatchFinished(res);
      }
    });
    engine.startMatch(config, profile, playerName);
    engineRef.current = engine;
    setHud(engine.getHudSnapshot());
    return () => {
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  // Desktop keyboard + mouse controls
  useEffect(() => {
    const keys = new Set<string>();
    const syncKeys = () => {
      let mx = 0;
      let my = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1;
      if (!joyStateRef.current.active) {
        inputRef.current.moveX = mx;
        inputRef.current.moveY = my;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && ['Space', 'KeyR', 'KeyE', 'KeyQ'].includes(e.code)) return;
      keys.add(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        inputRef.current.jumpPressed = true;
      } else if (e.code === 'KeyR') {
        inputRef.current.reloadPressed = true;
      } else if (e.code === 'KeyE') {
        inputRef.current.abilityPressed = true;
      } else if (e.code === 'KeyQ') {
        inputRef.current.ultPressed = true;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputRef.current.aimHeld = true;
      } else if (e.code === 'Tab') {
        e.preventDefault();
        setShowScoreboard(true);
      } else if (e.code === 'Escape') {
        engineRef.current?.togglePause();
      } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        const hId = engineRef.current?.squadHeroIds[idx];
        if (hId) engineRef.current?.switchHero(hId);
      }
      syncKeys();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputRef.current.aimHeld = false;
      } else if (e.code === 'Tab') {
        setShowScoreboard(false);
      }
      syncKeys();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Touch / Pointer Look Area
  const onLookDown = (e: React.PointerEvent) => {
    if (e.button === 0 && e.pointerType === 'mouse') {
      inputRef.current.firing = true;
    } else if (e.button === 2) {
      inputRef.current.aimHeld = true;
    }
    lookDragRef.current = { active: true, id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onLookMove = (e: React.PointerEvent) => {
    if (!lookDragRef.current.active || lookDragRef.current.id !== e.pointerId) return;
    const dx = e.clientX - lookDragRef.current.lastX;
    const dy = e.clientY - lookDragRef.current.lastY;
    lookDragRef.current.lastX = e.clientX;
    lookDragRef.current.lastY = e.clientY;
    inputRef.current.lookDeltaX += dx;
    inputRef.current.lookDeltaY += dy;
  };
  const onLookUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button === 0) inputRef.current.firing = false;
    if (e.button === 2) inputRef.current.aimHeld = false;
    if (lookDragRef.current.id === e.pointerId) {
      lookDragRef.current.active = false;
      lookDragRef.current.id = null;
    }
  };

  // Virtual Joystick Handlers
  const onJoyDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    joyStateRef.current = {
      active: true,
      id: e.pointerId,
      ox: rect.left + rect.width / 2,
      oy: rect.top + rect.height / 2,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onJoyMove = (e: React.PointerEvent) => {
    if (!joyStateRef.current.active || joyStateRef.current.id !== e.pointerId) return;
    const maxR = 42;
    const dx = e.clientX - joyStateRef.current.ox;
    const dy = e.clientY - joyStateRef.current.oy;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, d);
    const nx = d > 0.01 ? (dx / d) * (clamped / maxR) : 0;
    const ny = d > 0.01 ? (dy / d) * (clamped / maxR) : 0;
    setJoyKnob({ x: nx * maxR, y: ny * maxR });
    inputRef.current.moveX = nx;
    inputRef.current.moveY = -ny;
  };
  const onJoyUp = (e: React.PointerEvent) => {
    if (joyStateRef.current.id === e.pointerId) {
      joyStateRef.current.active = false;
      joyStateRef.current.id = null;
      setJoyKnob({ x: 0, y: 0 });
      inputRef.current.moveX = 0;
      inputRef.current.moveY = 0;
    }
  };

  const player = hud?.player ?? null;
  const spec = heroById(hud?.playerHeroId ?? config.playerHeroId);
  const mins = Math.floor((hud?.matchTimeLeft ?? 0) / 60);
  const secs = Math.floor((hud?.matchTimeLeft ?? 0) % 60);
  const earnedTier = hud?.result?.chestEarned ?? null;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#061028] select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Live 3D Arena */}
      <ArenaScene3D
        engineRef={engineRef}
        inputRef={inputRef}
        cameraMode={cameraMode}
        sensitivity={sensitivity}
        autoFire={autoFire}
        onHudUpdate={setHud}
      />

      {/* Pointer Look / Fire Surface */}
      <div
        className="absolute inset-0 z-10 touch-none"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      />

      {/* Hurt red vignette */}
      {hud && hud.hurtFlash > 0.03 && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: `radial-gradient(circle, transparent 45%, rgba(255, 51, 75, ${Math.min(0.6, hud.hurtFlash * 0.65)}) 100%)`,
          }}
        />
      )}

      {/* ADS Sniper Scope Overlay */}
      {hud?.isAiming && hud.playerScope === 'scope' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="w-[75vmin] h-[75vmin] rounded-full border-4 border-[#22E5F6]/80 shadow-[0_0_0_100vmax_rgba(2,6,23,0.78)] relative">
            <div className="absolute inset-x-0 top-1/2 h-px bg-[#22E5F6]/65" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-[#22E5F6]/65" />
          </div>
        </div>
      )}

      {/* Center Crosshair + Hitmarker */}
      {hud?.phase === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="relative w-7 h-7">
            <div className="absolute top-1/2 left-0 w-2 h-0.5 -translate-y-1/2 bg-white shadow" />
            <div className="absolute top-1/2 right-0 w-2 h-0.5 -translate-y-1/2 bg-white shadow" />
            <div className="absolute left-1/2 top-0 h-2 w-0.5 -translate-x-1/2 bg-white shadow" />
            <div className="absolute left-1/2 bottom-0 h-2 w-0.5 -translate-x-1/2 bg-white shadow" />
            <div className="absolute top-1/2 left-1/2 w-1 h-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#22E5F6]" />
            {hud.hitMarkerTimer > 0 && (
              <div
                className="absolute inset-0 rotate-45 border-2 rounded-sm"
                style={{ borderColor: hud.hitMarkerCrit ? '#FFD426' : '#FF334B' }}
              />
            )}
          </div>
        </div>
      )}

      {/* TOP HUD: Radar, Scoreboard Pill, Killfeed, Pause */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2.5 flex items-start justify-between gap-2">
        {/* Mini Radar */}
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-[#061028]/85 border-2 border-[#38BDF8]/50 relative overflow-hidden shrink-0">
          <div className="absolute inset-x-0 top-1/2 h-px bg-[#FFD426]/35" />
          {(hud?.radarBlips ?? []).map((b, i) => {
            const px = ((b.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
            const py = ((b.z + ARENA_HALF_L) / (ARENA_HALF_L * 2)) * 100;
            return (
              <div
                key={i}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  left: `${px}%`,
                  top: `${py}%`,
                  width: b.kind === 'core' ? 9 : b.isPlayer ? 8 : b.kind === 'bunker' ? 6 : 5,
                  height: b.kind === 'core' ? 9 : b.isPlayer ? 8 : b.kind === 'bunker' ? 6 : 5,
                  background: b.isPlayer ? '#FFD426' : b.team === 'BLUE' ? '#22E5F6' : '#FF334B',
                }}
              />
            );
          })}
        </div>

        {/* Center Scoreboard Pill */}
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[#061028]/90 border-2 border-[#0A142B]">
            <div className="text-center">
              <div className="font-display font-black italic text-xl text-[#22E5F6] tabular-nums leading-none">
                {hud?.mode === 'DUEL_1V1' ? hud.blueKills : hud?.blueScore ?? 0}
              </div>
              {hud?.mode !== 'DUEL_1V1' && hud?.mode !== 'PRACTICE' && (
                <div className="w-12 h-1.5 bg-black/50 rounded-full overflow-hidden mt-0.5">
                  <div className="h-full bg-[#22E5F6]" style={{ width: `${(hud?.blueCorePct ?? 1) * 100}%` }} />
                </div>
              )}
            </div>

            <div className="px-2 py-0.5 rounded bg-[#10244E] font-display font-black italic text-base text-[#FFD426] tabular-nums">
              {hud?.mode === 'PRACTICE' ? '∞' : `${mins}:${String(secs).padStart(2, '0')}`}
            </div>

            <div className="text-center">
              <div className="font-display font-black italic text-xl text-[#FF334B] tabular-nums leading-none">
                {hud?.mode === 'DUEL_1V1' ? hud.redKills : hud?.redScore ?? 0}
              </div>
              {hud?.mode !== 'DUEL_1V1' && hud?.mode !== 'PRACTICE' && (
                <div className="w-12 h-1.5 bg-black/50 rounded-full overflow-hidden mt-0.5">
                  <div className="h-full bg-[#FF334B]" style={{ width: `${(hud?.redCorePct ?? 1) * 100}%` }} />
                </div>
              )}
            </div>
          </div>

          {hud?.bannerText && (
            <div
              className="mt-2 px-4 py-1 rounded-full bg-[#061028]/88 border-2 font-display font-black italic text-lg uppercase tracking-wider animate-pulse"
              style={{ borderColor: hud.bannerColor, color: hud.bannerColor }}
            >
              {hud.bannerText}
            </div>
          )}
        </div>

        {/* Right: Pause + Camera + Killfeed */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleCamera}
              className="px-2.5 py-1.5 rounded-lg bg-[#061028]/85 border border-sky-400/40 text-[10px] font-black text-white uppercase cursor-pointer"
            >
              {cameraMode === 'THIRD' ? '3P' : '1P'}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="w-9 h-9 rounded-lg bg-[#061028]/85 border border-white/25 flex items-center justify-center text-white cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1 hidden sm:block">
            {(hud?.killFeed ?? []).map((k) => (
              <div
                key={k.id}
                className="px-2 py-0.5 rounded bg-[#061028]/80 text-[10px] font-bold text-white flex items-center gap-1"
              >
                <span className={k.killerTeam === 'BLUE' ? 'text-[#22E5F6]' : 'text-[#FF334B]'}>{k.killer}</span>
                <span className="text-white/50">KO</span>
                <span>{k.victim}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Duel Countdown Overlay */}
      {hud && hud.duelCountdown > 0 && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <OutlinedFragText md className="text-8xl text-[#FFD426] animate-pulse">
            {Math.ceil(hud.duelCountdown) > 0 ? Math.ceil(hud.duelCountdown) : 'GO!'}
          </OutlinedFragText>
        </div>
      )}

      {/* Respawn Banner */}
      {player && !player.alive && hud?.phase === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#061028]/35">
          <ShieldAlert className="w-12 h-12 text-[#FF334B]" />
          <OutlinedFragText md className="text-4xl text-white mt-1">
            Respawning in {Math.max(1, Math.ceil(player.respawnTimer))}s
          </OutlinedFragText>
        </div>
      )}

      {/* BOTTOM HUD: Joystick, Squad Switcher, HP/Ammo, Action Cluster */}
      {hud?.phase === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 flex items-end justify-between gap-2">
          {/* Left: Virtual Joystick */}
          <div
            onPointerDown={onJoyDown}
            onPointerMove={onJoyMove}
            onPointerUp={onJoyUp}
            onPointerCancel={onJoyUp}
            className="pointer-events-auto w-28 h-28 rounded-full bg-[#061028]/55 border-2 border-sky-400/40 relative flex items-center justify-center touch-none shrink-0"
          >
            <div
              className="w-12 h-12 rounded-full bg-gradient-to-b from-[#38BDF8] to-[#0284C7] border-2 border-white shadow-lg"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>

          {/* Center: HP / Ammo + 4-Hero Switcher */}
          <div className="flex flex-col items-center gap-1.5 max-w-md flex-1">
            {config.mode !== 'DUEL_1V1' && (
              <div className="pointer-events-auto flex items-center gap-1.5">
                {hud.squadHeroIds.map((hid, i) => {
                  const h = heroById(hid);
                  const active = hid === player?.heroId;
                  return (
                    <button
                      key={hid}
                      type="button"
                      onClick={() => engineRef.current?.switchHero(hid)}
                      className={`relative w-11 h-11 rounded-lg overflow-hidden border-2 cursor-pointer transition-transform ${
                        active ? 'border-[#FFD426] scale-110' : 'border-[#0A142B] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={h.portraitUrl} alt={h.name} className="w-full h-full object-cover object-top" />
                      <span className="absolute bottom-0 right-0 px-1 bg-[#061028]/85 text-[8px] font-black text-white">
                        {i + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="w-full max-w-[260px] rounded-xl bg-[#061028]/90 border-2 border-[#0A142B] px-3 py-1.5">
              <div className="flex justify-between items-center text-[11px] font-bold">
                <span className="text-[#2EE8A5] tabular-nums">
                  HP {Math.ceil(player?.hp ?? 0)}/{player?.maxHp ?? 100}
                </span>
                <span className="text-[#FFD426] tabular-nums">
                  {player && player.reloadTimer > 0
                    ? 'RELOAD...'
                    : `${player?.ammo ?? 0}/${player?.maxAmmo ?? 0}`}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-black/60 overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-[#2EE8A5] to-[#22E5F6] transition-all duration-75"
                  style={{ width: `${Math.max(0, Math.min(100, ((player?.hp ?? 0) / Math.max(1, player?.maxHp ?? 1)) * 100))}%` }}
                />
              </div>
              <div className="text-[9px] text-white/50 text-center mt-0.5 hidden sm:block">
                WASD Move · Mouse Look/Fire · Shift Aim · E Skill · Q Ult · 1-4 Squad
              </div>
            </div>
          </div>

          {/* Right: Action Buttons Cluster */}
          <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => { inputRef.current.abilityPressed = true; }}
                className={`w-12 h-12 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer ${
                  (player?.abilityCd ?? 0) <= 0
                    ? 'bg-[#0284C7] border-[#22E5F6] text-white'
                    : 'bg-[#061028]/80 border-white/20 text-white/45'
                }`}
              >
                <AbilityIcon type={spec.abilityIcon} className="w-4 h-4" />
                <span className="text-[9px] font-black tabular-nums">
                  {(player?.abilityCd ?? 0) > 0 ? Math.ceil(player!.abilityCd) : 'SKL'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => { inputRef.current.ultPressed = true; }}
                className={`w-12 h-12 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer ${
                  (player?.ultCharge ?? 0) >= 100
                    ? 'bg-[#FF7A1A] border-[#FFD426] text-white animate-pulse'
                    : 'bg-[#061028]/80 border-white/20 text-white/60'
                }`}
              >
                <span className="font-display font-black italic text-sm leading-none">
                  {Math.floor(player?.ultCharge ?? 0)}%
                </span>
                <span className="text-[8px] font-black">ULT</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => { inputRef.current.reloadPressed = true; }}
                className="w-11 h-11 rounded-xl bg-[#061028]/85 border-2 border-white/25 flex items-center justify-center text-white cursor-pointer"
                title="Reload (R)"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onPointerDown={() => { inputRef.current.aimHeld = true; }}
                onPointerUp={() => { inputRef.current.aimHeld = false; }}
                onPointerLeave={() => { inputRef.current.aimHeld = false; }}
                className="w-11 h-11 rounded-xl bg-[#061028]/85 border-2 border-[#38BDF8]/60 flex items-center justify-center text-[#38BDF8] cursor-pointer"
                title="Aim (Shift)"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => { inputRef.current.jumpPressed = true; }}
                className="w-11 h-11 rounded-xl bg-[#061028]/85 border-2 border-white/25 font-black text-[10px] text-white cursor-pointer"
                title="Jump (Space)"
              >
                JMP
              </button>
              <button
                type="button"
                onPointerDown={() => { inputRef.current.firing = true; }}
                onPointerUp={() => { inputRef.current.firing = false; }}
                onPointerLeave={() => { inputRef.current.firing = false; }}
                className="w-16 h-16 rounded-full bg-gradient-to-b from-[#FF6B81] to-[#DC2626] border-4 border-[#FFD426] font-display font-black italic text-lg text-white shadow-xl cursor-pointer active:scale-95"
              >
                FIRE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scoreboard Overlay (Tab) */}
      {showScoreboard && hud && (
        <div className="pointer-events-none absolute inset-0 z-30 bg-[#061028]/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border-2 border-[#38BDF8] bg-[#0B1E44] p-4">
            <OutlinedFragText className="text-2xl text-[#FFD426] mb-2 block">Scoreboard</OutlinedFragText>
            <div className="space-y-1">
              {hud.scoreboard.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between text-xs px-3 py-1.5 rounded bg-[#061028]"
                >
                  <span className={u.team === 'BLUE' ? 'text-[#22E5F6] font-bold' : 'text-[#FF334B] font-bold'}>
                    {u.name} ({heroById(u.heroId).name})
                  </span>
                  <span className="text-white tabular-nums">{u.kills} / {u.deaths} · {Math.round(u.damage)} dmg</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {hud?.phase === 'PAUSED' && (
        <div className="absolute inset-0 z-40 bg-[#061028]/80 flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-2xl border-3 border-[#38BDF8] bg-[#0B1E44] p-6 flex flex-col gap-3 text-center">
            <OutlinedFragText md className="text-4xl text-white">Paused</OutlinedFragText>
            <FragButton variant="gold" onClick={() => engineRef.current?.togglePause()}>
              Resume Match
            </FragButton>
            <FragButton variant="cyan" onClick={onPlayAgain}>
              Restart
            </FragButton>
            <FragButton variant="red" onClick={onExitToLobby}>
              Exit to Lobby
            </FragButton>
          </div>
        </div>
      )}

      {/* RESULT OVERLAY (VICTORY / DEFEAT) */}
      {(hud?.phase === 'VICTORY' || hud?.phase === 'DEFEAT') && hud.result && (
        <div className="absolute inset-0 z-40 bg-[#061028]/88 flex items-center justify-center p-4">
          <div
            className="w-full max-w-lg rounded-2xl border-4 bg-[#0B1E44] p-6 flex flex-col items-center text-center shadow-2xl"
            style={{ borderColor: hud.result.victory ? '#FFD426' : '#FF334B' }}
          >
            <OutlinedFragText
              md
              className={`text-5xl leading-none ${hud.result.victory ? 'text-[#FFD426]' : 'text-[#FF334B]'}`}
            >
              {hud.result.victory ? 'VICTORY!' : 'DEFEAT'}
            </OutlinedFragText>

            <div className="text-xs font-bold uppercase tracking-widest text-sky-300 mt-1">
              {hud.result.playerKills} KOs · {hud.result.playerDeaths} Deaths · {hud.result.playerDamage} Damage
            </div>

            <div className="grid grid-cols-3 gap-2 w-full my-4">
              <div className="rounded-xl bg-[#061028] p-2.5 border border-amber-400/30">
                <div className="text-[10px] text-white/60 uppercase">Coins</div>
                <div className="font-display font-black italic text-xl text-[#FFD426]">
                  +{hud.result.rewardCoins}
                </div>
              </div>
              <div className="rounded-xl bg-[#061028] p-2.5 border border-cyan-400/30">
                <div className="text-[10px] text-white/60 uppercase">Gems</div>
                <div className="font-display font-black italic text-xl text-[#22E5F6]">
                  +{hud.result.rewardGems}
                </div>
              </div>
              <div className="rounded-xl bg-[#061028] p-2.5 border border-orange-400/30">
                <div className="text-[10px] text-white/60 uppercase">Win Streak</div>
                <div className="font-display font-black italic text-xl text-[#FF7A1A]">
                  {hud.result.newWinStreak ?? 0}
                </div>
              </div>
            </div>

            {/* Earned Win-Streak Box Showcase */}
            {earnedTier && (
              <div
                className="w-full rounded-xl border-2 p-3 mb-4 flex items-center gap-3 text-left"
                style={{
                  borderColor: CHEST_TIERS[earnedTier].glowHex,
                  background: `${CHEST_TIERS[earnedTier].primaryHex}44`,
                }}
              >
                <BoxGraphic tier={earnedTier} size={62} glowing />
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#FFD426]">
                    Win Streak Reward Earned!
                  </div>
                  <OutlinedFragText className="text-2xl text-white leading-none">
                    {CHEST_TIERS[earnedTier].title}
                  </OutlinedFragText>
                  <div className="text-[11px] text-white/80">
                    Timer: {CHEST_TIERS[earnedTier].unlockLabel} · {CHEST_TIERS[earnedTier].dropSummary}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 w-full">
              {earnedTier && (
                <FragButton variant="gold" shimmer onClick={onOpenEarnedBox} className="flex-1">
                  Open Box
                </FragButton>
              )}
              <FragButton variant="cyan" onClick={onPlayAgain} className="flex-1">
                Play Again
              </FragButton>
              <FragButton variant="navy" onClick={onExitToLobby} className="flex-1">
                Lobby
              </FragButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
