import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Eye,
  Home,
  ListOrdered,
  Pause,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { fraggoAudio } from '../audio/fraggoAudio';
import {
  ActiveMatchConfig,
  ArenaMatchResult,
  CameraMode,
  GamePhase,
  LobbyState,
  PlayerProfile,
  Team,
} from '../data/fraggoModels';
import { ArenaEngine, MatchHudSnapshot } from '../game/arenaEngine';
import { duelNet } from '../net/duelClient';
import { ArenaScene3D, WorldHudMarker } from '../three/ArenaScene3D';
import { HeroImg, OutlinedText } from './FragComponents';
import { MatchResultOverlay, PauseOverlay, ScopeAdsOverlay, ScoreboardOverlay, TacticalRadar } from './FraggoMatchOverlays';

interface FraggoMatchScreenProps {
  config: ActiveMatchConfig;
  profile: PlayerProfile;
  lobby: LobbyState;
  phase: GamePhase;
  result: ArenaMatchResult | null;
  onSetPhase: (p: GamePhase) => void;
  onFinished: (res: ArenaMatchResult) => void;
  onRematch: () => void;
  onReturnLobby: () => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onToggleAutoFire: () => void;
}

export const FraggoMatchScreen: React.FC<FraggoMatchScreenProps> = ({
  config,
  profile,
  lobby,
  phase,
  result,
  onSetPhase,
  onFinished,
  onRematch,
  onReturnLobby,
  onToggleCamera,
  onToggleMute,
  onToggleAutoFire,
}) => {
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  const engine = useMemo(
    () => new ArenaEngine(config, profile, (res) => onFinishedRef.current(res)),
    [config],
  );

  // Sync runtime prefs into engine
  useEffect(() => {
    engine.autoFire = lobby.autoFire;
    engine.sensitivity = lobby.sensitivity;
  }, [engine, lobby.autoFire, lobby.sensitivity]);

  const [snap, setSnap] = useState<MatchHudSnapshot>(() => engine.snapshot());
  const [markers, setMarkers] = useState<WorldHudMarker[]>([]);
  const [fps, setFps] = useState(60);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [countdown, setCountdown] = useState<number>(engine.isDuel ? 3 : 0);
  const [oppNotice, setOppNotice] = useState<string>('');

  // Virtual joystick visual knob state
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const lookTouchRef = useRef<{ x: number; y: number; id: number } | null>(null);

  // 1v1 Duel 3-2-1-FIGHT countdown
  useEffect(() => {
    if (!engine.isDuel) {
      engine.inputFrozen = false;
      return;
    }
    engine.inputFrozen = true;
    setCountdown(3);
    fraggoAudio.playCountdown(false);
    let cur = 3;
    const id = window.setInterval(() => {
      cur--;
      if (cur > 0) {
        setCountdown(cur);
        fraggoAudio.playCountdown(false);
      } else if (cur === 0) {
        setCountdown(0);
        engine.inputFrozen = false;
        fraggoAudio.playCountdown(true);
        window.clearInterval(id);
      }
    }, 900);
    return () => window.clearInterval(id);
  }, [engine]);

  // Throttled HUD snapshot polling (~20Hz)
  useEffect(() => {
    const id = window.setInterval(() => setSnap(engine.snapshot()), 50);
    return () => window.clearInterval(id);
  }, [engine]);

  // Real-time online 1v1 WebSocket combat relay (20Hz state + instant hits/deaths/tracers)
  useEffect(() => {
    if (!engine.isOnlineDuel || !config.onlineSession) return;
    const myRole = config.onlineSession.role;

    engine.onLocalHit = (damage, crit, fromX, fromZ) => {
      duelNet.sendMatchHit(damage, crit, fromX, fromZ);
    };
    engine.onLocalDeath = () => {
      duelNet.sendMatchDeath();
    };
    engine.onLocalTracer = (x1, y1, z1, x2, y2, z2, colorHex) => {
      duelNet.sendMatchTracer(x1, y1, z1, x2, y2, z2, colorHex);
    };

    const unsub = duelNet.subscribe((ev) => {
      if (ev.type === 'OPP_STATE') {
        engine.applyRemoteState(ev);
      } else if (ev.type === 'OPP_HIT') {
        engine.applyRemoteHit(ev.damage, ev.crit, ev.fromX, ev.fromZ);
      } else if (ev.type === 'OPP_TRACER') {
        engine.applyRemoteTracer(ev.x1, ev.y1, ev.z1, ev.x2, ev.y2, ev.z2, ev.colorHex);
      } else if (ev.type === 'MATCH_SCORE') {
        engine.applyServerScore(ev.blueKills, ev.redKills, ev.killerRole);
      } else if (ev.type === 'MATCH_END') {
        engine.finishOnlineMatch(ev.winnerRole === myRole, ev.blueKills, ev.redKills);
      } else if (ev.type === 'ROOM_UPDATE') {
        if (ev.event === 'GUEST_DISCONNECTED' || ev.event === 'HOST_DISCONNECTED') {
          setOppNotice('Opponent disconnected — waiting for reconnect or exit to lobby.');
        } else if (ev.event === 'PRESENCE') {
          const bothUp = ev.room.host.connected && Boolean(ev.room.guest?.connected);
          if (bothUp) setOppNotice('');
        }
      } else if (ev.type === 'ROOM_CLOSED') {
        setOppNotice(ev.message || 'Opponent left the match.');
        engine.inputFrozen = true;
      } else if (ev.type === 'ROOM_EXPIRED') {
        setOppNotice('Room Expired.');
        engine.inputFrozen = true;
      }
    });

    const stateTimer = window.setInterval(() => {
      if (engine.finished) return;
      const p = engine.playerUnit;
      duelNet.sendMatchState({
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        vx: p.vx,
        vz: p.vz,
        crouching: p.crouching,
        sprinting: p.sprinting,
        hp: p.hp,
        alive: p.alive,
        muzzleFlash: p.muzzleFlash,
        recoil: p.shotRecoil,
      });
    }, 50);

    return () => {
      unsub();
      window.clearInterval(stateTimer);
      engine.onLocalHit = undefined;
      engine.onLocalDeath = undefined;
      engine.onLocalTracer = undefined;
    };
  }, [engine, config.onlineSession]);

  // Desktop keyboard & mouse controls
  useEffect(() => {
    const keys = new Set<string>();
    const syncMove = () => {
      let mx = 0;
      let my = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1;
      if (!joyOriginRef.current) {
        engine.moveX = mx;
        engine.moveY = my;
      }
      engine.wantsSprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && (e.code === 'KeyP' || e.code === 'Escape' || e.code === 'Tab')) return;
      keys.add(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        engine.triggerJump();
      } else if (e.code === 'KeyR') engine.triggerReload();
      else if (e.code === 'KeyV' || e.code === 'KeyG') engine.triggerAbility();
      else if (e.code === 'KeyQ') engine.triggerUltimate();
      else if (e.code === 'KeyE') engine.isAiming = !engine.isAiming;
      else if (e.code === 'KeyC' || e.code === 'ControlLeft') engine.toggleCrouch();
      else if (e.code === 'KeyF') engine.firing = true;
      else if (e.code === 'Digit1') engine.switchByIndex(0);
      else if (e.code === 'Digit2') engine.switchByIndex(1);
      else if (e.code === 'Digit3') engine.switchByIndex(2);
      else if (e.code === 'Digit4') engine.switchByIndex(3);
      else if (e.code === 'Tab') {
        e.preventDefault();
        setShowScoreboard((s) => !s);
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        onSetPhase(phase === GamePhase.PLAYING ? GamePhase.PAUSED : GamePhase.PLAYING);
      }
      syncMove();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'KeyF') engine.firing = false;
      syncMove();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [engine, phase, onSetPhase]);

  const fmtTime = (sec: number) => {
    const s = Math.max(0, Math.ceil(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  // Analog Joystick Handlers
  const onJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const orig = joyOriginRef.current;
    if (!orig || orig.id !== e.pointerId) return;
    const dx = e.clientX - orig.x;
    const dy = e.clientY - orig.y;
    const maxR = 44;
    const dist = Math.hypot(dx, dy);
    const cl = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0.5 ? Math.cos(ang) * cl : 0;
    const ky = dist > 0.5 ? Math.sin(ang) * cl : 0;
    setJoyKnob({ x: kx, y: ky });
    engine.moveX = kx / maxR;
    engine.moveY = -ky / maxR;
    engine.wantsSprint = dist > maxR * 0.88;
  };
  const onJoyUp = () => {
    joyOriginRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    engine.moveX = 0;
    engine.moveY = 0;
    engine.wantsSprint = false;
  };

  // Right-side look drag pad & desktop mouse look/fire
  const onLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 2) {
      engine.isAiming = !engine.isAiming;
      return;
    }
    lookTouchRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const lt = lookTouchRef.current;
    if (!lt || lt.id !== e.pointerId) return;
    const dx = e.clientX - lt.x;
    const dy = e.clientY - lt.y;
    lt.x = e.clientX;
    lt.y = e.clientY;
    engine.addLookDelta(dx, dy);
  };
  const onLookUp = () => {
    lookTouchRef.current = null;
  };

  const hpPct = Math.max(0, Math.min(100, (snap.hp / Math.max(1, snap.maxHp)) * 100));
  const isLowHp = hpPct < 30;
  const playerUnitAlive = engine.playerUnit.alive;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#061028] select-none touch-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Fullscreen Live 3D Urban Combat Arena */}
      <div className="absolute inset-0">
        <ArenaScene3D
          engine={engine}
          profile={profile}
          cameraMode={lobby.cameraMode}
          cameraDistance={lobby.cameraDistance}
          graphicsQuality={lobby.graphicsQuality}
          lightingPreset={lobby.lightingPreset}
          isPlaying={phase === GamePhase.PLAYING}
          onMarkers={setMarkers}
          onFps={setFps}
        />
      </div>

      {/* Look-drag input surface (covers full viewport behind HUD buttons) */}
      <div
        className="absolute inset-0 z-[5]"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      />

      {/* Low HP / Overcharge vignettes */}
      {isLowHp && playerUnitAlive && (
        <div className="pointer-events-none absolute inset-0 z-[6]" style={{ boxShadow: 'inset 0 0 90px rgba(255, 42, 68, 0.55)' }} />
      )}
      {snap.overcharged && (
        <div className="pointer-events-none absolute inset-0 z-[6]" style={{ boxShadow: 'inset 0 0 70px rgba(250, 204, 21, 0.35)' }} />
      )}

      {/* ADS Sniper / Red-dot Overlay */}
      <ScopeAdsOverlay scopeType={snap.scopeType} visible={snap.isAiming && playerUnitAlive} />

      {/* Floating World HP Bars */}
      <div className="pointer-events-none absolute inset-0 z-[8] overflow-hidden">
        {markers.map((m) => (
          <div
            key={m.id}
            style={{
              left: `${m.screenX * 100}%`,
              top: `${m.screenY * 100}%`,
              transform: 'translate(-50%, -100%)',
            }}
            className="absolute flex flex-col items-center"
          >
            <span className="text-[9px] font-black tracking-wide text-white frag-stroke leading-none mb-0.5">
              {m.name}
            </span>
            <div className="w-12 h-1.5 rounded-full bg-[#061028]/90 border border-black/60 overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${m.hpFrac * 100}%`,
                  backgroundColor: m.isPlayer ? '#FFD426' : m.team === Team.BLUE ? '#38BDF8' : '#FF334B',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Dynamic Center Crosshair + Hitmarker */}
      {!snap.isAiming && playerUnitAlive && (
        <div className="pointer-events-none absolute inset-0 z-[9] flex items-center justify-center">
          <div className="relative w-8 h-8 flex items-center justify-center">
            <div className={`w-1.5 h-1.5 rounded-full ${snap.targetLocked ? 'bg-[#FF334B]' : 'bg-white'}`} />
            <div className={`absolute top-0 w-0.5 h-2 ${snap.targetLocked ? 'bg-[#FF334B]' : 'bg-white/80'}`} />
            <div className={`absolute bottom-0 w-0.5 h-2 ${snap.targetLocked ? 'bg-[#FF334B]' : 'bg-white/80'}`} />
            <div className={`absolute left-0 h-0.5 w-2 ${snap.targetLocked ? 'bg-[#FF334B]' : 'bg-white/80'}`} />
            <div className={`absolute right-0 h-0.5 w-2 ${snap.targetLocked ? 'bg-[#FF334B]' : 'bg-white/80'}`} />
          </div>
        </div>
      )}

      {/* Floating Damage Popups */}
      <div className="pointer-events-none absolute inset-0 z-[10] overflow-hidden">
        {snap.popups.map((pop) => (
          <div
            key={pop.id}
            style={{
              left: `${pop.screenXFrac * 100}%`,
              top: `${(pop.screenYFrac - (0.72 - pop.life) * 0.1) * 100}%`,
              color: pop.crit ? '#FFD426' : '#FFFFFF',
              opacity: Math.max(0, pop.life / 0.72),
            }}
            className={`absolute -translate-x-1/2 font-display font-black frag-stroke ${pop.crit ? 'text-2xl' : 'text-lg'}`}
          >
            {pop.crit ? `${pop.value}!` : pop.value}
          </div>
        ))}
      </div>

      {/* Top HUD Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-2.5 gap-2">
        {/* Top-Left: Radar & Killfeed */}
        <div className="flex flex-col gap-1.5">
          <TacticalRadar snap={snap} />
          {lobby.showFps && (
            <div className="px-2 py-0.5 rounded bg-[#061028]/85 border border-[#38BDF8]/30 text-[10px] font-black text-[#2EE8A5] tabular-nums w-fit">
              {fps} FPS
            </div>
          )}
          <div className="hidden sm:flex flex-col gap-1">
            {snap.killFeed.slice(0, 3).map((kf) => (
              <div key={kf.id} className="px-2 py-0.5 rounded bg-[#061028]/78 border border-white/15 text-[10px] font-bold flex items-center gap-1">
                <span className={kf.killerTeam === Team.BLUE ? 'text-[#38BDF8]' : 'text-[#FF334B]'}>{kf.killerName}</span>
                <span className="text-white/50">▸</span>
                <span className={kf.victimTeam === Team.BLUE ? 'text-[#38BDF8]' : 'text-[#FF334B]'}>{kf.victimName}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top-Center: Scoreboard Pill & Event Banner */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="rounded-2xl border-2 border-white/25 bg-[#061028]/88 px-3.5 py-1 flex items-center gap-3 shadow-xl">
            <div className="text-right">
              <div className="font-display font-black text-xl sm:text-2xl text-[#38BDF8] leading-none tabular-nums">
                {engine.isDuel ? snap.blueKills : snap.blueScore}
              </div>
              {!engine.isDuel && !engine.isPractice && (
                <div className="w-14 h-1 rounded-full bg-white/15 mt-0.5 overflow-hidden">
                  <div className="h-full bg-[#38BDF8]" style={{ width: `${snap.blueCoreHpFrac * 100}%` }} />
                </div>
              )}
            </div>
            <div className="font-display font-black text-lg text-[#FFD426] tabular-nums px-2 border-x border-white/15">
              {fmtTime(snap.timeRemaining)}
            </div>
            <div className="text-left">
              <div className="font-display font-black text-xl sm:text-2xl text-[#FF334B] leading-none tabular-nums">
                {engine.isDuel ? snap.redKills : snap.redScore}
              </div>
              {!engine.isDuel && !engine.isPractice && (
                <div className="w-14 h-1 rounded-full bg-white/15 mt-0.5 overflow-hidden">
                  <div className="h-full bg-[#FF334B]" style={{ width: `${snap.redCoreHpFrac * 100}%` }} />
                </div>
              )}
            </div>
          </div>

          {snap.bannerText && (
            <div className="px-4 py-1 rounded-xl bg-[#061028]/90 border-2 text-center shadow-xl" style={{ borderColor: snap.bannerColorHex }}>
              <div className="font-display font-black text-lg sm:text-2xl leading-none" style={{ color: snap.bannerColorHex }}>
                {snap.bannerText}
              </div>
              {snap.bannerSub && <div className="text-[10px] font-bold text-white/85 uppercase">{snap.bannerSub}</div>}
            </div>
          )}
        </div>

        {/* Top-Right: Utility Controls */}
        <div className="pointer-events-auto flex flex-wrap justify-end gap-1.5 max-w-[160px] sm:max-w-none">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); e.currentTarget.blur(); onToggleAutoFire(); }}
            className={`px-2 h-8 rounded-lg border text-[10px] font-black cursor-pointer touch-manipulation ${
              lobby.autoFire ? 'bg-[#FFD426] text-[#061028] border-[#FFD426]' : 'bg-[#061028]/85 text-white border-white/25'
            }`}
            aria-label="Toggle Auto-Fire"
          >
            AF
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); e.currentTarget.blur(); onToggleCamera(); }}
            className="px-2 h-8 rounded-lg border border-white/25 bg-[#061028]/85 text-[10px] font-black text-[#38BDF8] flex items-center gap-1 cursor-pointer touch-manipulation"
            aria-label="Toggle Camera Mode"
          >
            <Eye className="w-3.5 h-3.5" /> {lobby.cameraMode === CameraMode.FIRST ? '1P' : '3P'}
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); e.currentTarget.blur(); onToggleMute(); }}
            className="w-8 h-8 rounded-lg border border-white/25 bg-[#061028]/85 flex items-center justify-center cursor-pointer touch-manipulation"
            aria-label="Toggle Mute"
          >
            {lobby.muted ? <VolumeX className="w-4 h-4 text-[#FF334B]" /> : <Volume2 className="w-4 h-4 text-[#2EE8A5]" />}
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); e.currentTarget.blur(); setShowScoreboard((s) => !s); }}
            className="w-8 h-8 rounded-lg border border-white/25 bg-[#061028]/85 flex items-center justify-center cursor-pointer touch-manipulation"
            aria-label="Toggle Scoreboard"
          >
            <ListOrdered className="w-4 h-4 text-sky-300" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); e.currentTarget.blur(); onSetPhase(GamePhase.PAUSED); }}
            className="w-8 h-8 rounded-lg border border-white/25 bg-[#061028]/85 flex items-center justify-center cursor-pointer touch-manipulation"
            aria-label="Pause Match"
          >
            <Pause className="w-4 h-4 text-[#FFD426]" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); e.currentTarget.blur(); onReturnLobby(); }}
            className="w-8 h-8 rounded-lg border border-white/25 bg-[#061028]/85 flex items-center justify-center cursor-pointer touch-manipulation"
            aria-label="Exit to Lobby"
          >
            <Home className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* Bottom Controls Cluster */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-3 gap-2">
        {/* Bottom-Left: Virtual Analog Joystick */}
        <div
          onPointerDown={onJoyDown}
          onPointerMove={onJoyMove}
          onPointerUp={onJoyUp}
          onPointerCancel={onJoyUp}
          className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 border-[#38BDF8]/55 bg-[#061028]/58 flex items-center justify-center touch-none shrink-0"
        >
          <div
            className="w-12 h-12 rounded-full bg-[#38BDF8]/80 border-2 border-white shadow-lg"
            style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
          />
          <span className="absolute -top-5 text-[9px] font-black uppercase text-sky-200/80 hidden sm:block">
            Move / WASD
          </span>
        </div>

        {/* Bottom-Center: HP, Ammo & 4-Hero Squad Switcher */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5 flex-1 max-w-sm">
          <div className="w-full rounded-xl border-2 border-white/20 bg-[#061028]/88 px-3 py-1.5">
            <div className="flex items-center justify-between text-[11px] font-black">
              <span className="text-[#2EE8A5] tabular-nums">HP {snap.hp}/{snap.maxHp}</span>
              <span className="text-sky-300 truncate mx-2">
                {snap.crouching ? 'CROUCH · ' : snap.sprinting ? 'SPRINT · ' : ''}
                {snap.weaponName}
              </span>
              <span className="text-[#FFD426] tabular-nums">
                {snap.reloading ? 'RLD...' : `${snap.ammo}/${snap.maxAmmo}`}
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-[#10244E] overflow-hidden">
              <div
                className="h-full transition-all"
                style={{
                  width: `${hpPct}%`,
                  background: isLowHp ? '#FF334B' : 'linear-gradient(90deg, #2EE8A5, #38BDF8)',
                }}
              />
            </div>
          </div>

          {!engine.isDuel && (
            <div className="flex items-center gap-1.5">
              {snap.squad.map((sq) => (
                <button
                  key={sq.id}
                  type="button"
                  onClick={() => engine.switchSquadHero(sq.id)}
                  className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 overflow-hidden cursor-pointer ${
                    sq.isControlled ? 'border-[#FFD426] scale-105' : sq.alive ? 'border-[#38BDF8]/50 opacity-85' : 'border-[#FF334B]/50 opacity-45'
                  }`}
                >
                  <HeroImg src={`/heroes/hero_${sq.heroId}.png`} alt={sq.name} className="w-full h-full" />
                  <span className="absolute top-0.5 left-0.5 px-1 rounded bg-[#061028]/85 text-[8px] font-black text-[#FFD426]">
                    {sq.keyHint}
                  </span>
                  {!sq.alive && (
                    <span className="absolute inset-0 flex items-center justify-center bg-[#061028]/70 font-display font-black text-sm text-[#FF334B]">
                      {sq.respawnIn}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bottom-Right: Action Cluster (ULT, SKL, JMP, CRH, AIM, RLD, FIRE) */}
        <div className="pointer-events-auto grid grid-cols-3 gap-1.5 items-end shrink-0">
          <button
            type="button"
            onClick={() => engine.triggerUltimate()}
            className={`w-12 h-12 rounded-full border-2 font-display font-black text-xs flex flex-col items-center justify-center cursor-pointer ${
              snap.ultimatePct >= 1 ? 'border-[#FFD426] bg-[#7E22CE] text-[#FFD426]' : 'border-white/25 bg-[#061028]/80 text-white/60'
            }`}
          >
            <span>ULT</span>
            <span className="text-[8px] tabular-nums">{Math.round(snap.ultimatePct * 100)}%</span>
          </button>
          <button
            type="button"
            onClick={() => engine.triggerAbility()}
            className={`w-12 h-12 rounded-full border-2 font-display font-black text-xs flex flex-col items-center justify-center cursor-pointer ${
              snap.abilityReadyPct >= 1 ? 'border-[#38BDF8] bg-[#0B3B78] text-white' : 'border-white/25 bg-[#061028]/80 text-white/60'
            }`}
          >
            <span>SKL</span>
            <span className="text-[8px] tabular-nums">{Math.round(snap.abilityReadyPct * 100)}%</span>
          </button>
          <button
            type="button"
            onClick={() => engine.triggerJump()}
            className="w-12 h-12 rounded-full border-2 border-[#2EE8A5]/75 bg-[#064E3B]/85 font-display font-black text-xs text-white cursor-pointer active:scale-95"
          >
            JMP
          </button>
          <button
            type="button"
            onClick={() => engine.toggleCrouch()}
            className={`w-12 h-12 rounded-full border-2 font-display font-black text-xs cursor-pointer ${
              snap.crouching ? 'border-[#FFD426] bg-[#92400E] text-white' : 'border-white/25 bg-[#061028]/85 text-sky-200'
            }`}
          >
            CRH
          </button>
          <button
            type="button"
            onClick={() => { engine.isAiming = !engine.isAiming; }}
            className={`w-12 h-12 rounded-full border-2 flex items-center justify-center cursor-pointer ${
              snap.isAiming ? 'border-[#FF334B] bg-[#7F1D1D] text-white' : 'border-white/25 bg-[#061028]/85 text-white'
            }`}
          >
            <Crosshair className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => engine.triggerReload()}
            className="w-12 h-12 rounded-full border-2 border-white/25 bg-[#061028]/85 flex items-center justify-center cursor-pointer active:scale-95"
          >
            <RotateCw className="w-5 h-5 text-[#FFD426]" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); engine.firing = true; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerUp={() => { engine.firing = false; }}
            onPointerCancel={() => { engine.firing = false; }}
            className="col-span-3 h-14 sm:h-16 rounded-2xl border-2 border-[#FFD426] bg-gradient-to-b from-[#FF5C8A] to-[#DC2626] font-display font-black text-2xl tracking-wider text-white shadow-xl active:scale-95 cursor-pointer"
          >
            FIRE
          </button>
        </div>
      </div>

      {/* Eliminated / Respawn Overlay */}
      {!playerUnitAlive && phase === GamePhase.PLAYING && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#061028]/65 p-4 pointer-events-none">
          <div className="pointer-events-auto rounded-2xl border-2 border-[#FF334B] bg-[#0B1E44]/95 px-6 py-4 text-center shadow-2xl">
            <OutlinedText className="text-3xl text-[#FF334B]">Eliminated!</OutlinedText>
            <div className="text-xs text-sky-200 mt-1">by {snap.lastKillerName}</div>
            <div className="font-display font-black text-4xl text-[#FFD426] mt-2 tabular-nums">
              {snap.respawnSeconds}s
            </div>
            {!engine.isDuel && (
              <div className="text-[11px] text-sky-300 mt-1">Tap a squad hero below to switch instantly!</div>
            )}
          </div>
        </div>
      )}

      {/* Duel 3-2-1 Countdown */}
      {engine.isDuel && countdown > 0 && phase === GamePhase.PLAYING && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#061028]/45">
          <OutlinedText large className="text-8xl text-[#FFD426] animate-frag-breath">
            {countdown}
          </OutlinedText>
        </div>
      )}

      {/* Online Opponent Disconnect / Left Banner */}
      {oppNotice && phase === GamePhase.PLAYING && (
        <div className="pointer-events-auto absolute top-20 left-1/2 -translate-x-1/2 z-40 rounded-xl border-2 border-[#FF334B] bg-[#0B1E44]/95 px-4 py-2 flex items-center gap-3 shadow-2xl max-w-[92vw]">
          <span className="text-xs font-bold text-[#FECACA]">{oppNotice}</span>
          <button
            type="button"
            onClick={onReturnLobby}
            className="px-3 py-1 rounded-lg bg-[#FF334B] text-white text-[11px] font-black uppercase cursor-pointer touch-manipulation shrink-0"
          >
            Exit
          </button>
        </div>
      )}

      {showScoreboard && phase === GamePhase.PLAYING && (
        <ScoreboardOverlay snap={snap} onClose={() => setShowScoreboard(false)} />
      )}
      {phase === GamePhase.PAUSED && (
        <PauseOverlay onResume={() => onSetPhase(GamePhase.PLAYING)} onLobby={onReturnLobby} />
      )}
      {(phase === GamePhase.VICTORY || phase === GamePhase.DEFEAT) && result && (
        <MatchResultOverlay
          result={result}
          heroId={config.playerHeroId}
          onRematch={onRematch}
          onLobby={onReturnLobby}
        />
      )}
    </div>
  );
};
