import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { FragEngine } from './game/engine';
import {
  HERO_ORDER,
  HERO_SPECS,
  loadMatchStats,
  type DamagePopup,
  type HeroClassId,
  type HudSnapshot,
  type MatchStats,
  type WorldMarker,
} from './game/types';
import { HeroGlyph } from './components/HeroGlyph';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FragEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [markers, setMarkers] = useState<WorldMarker[]>([]);
  const [popups, setPopups] = useState<DamagePopup[]>([]);
  const [hitState, setHitState] = useState<{ id: number; crit: boolean; elim: boolean } | null>(null);
  const [hurtFlash, setHurtFlash] = useState(0);
  const [starterHero, setStarterHero] = useState<HeroClassId>('blaze');
  const [stats, setStats] = useState<MatchStats>(() => loadMatchStats());
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new FragEngine(container, {
      onHudUpdate: (snap) => setHud(snap),
      onMarkersUpdate: (m) => setMarkers(m),
      onDamagePopup: (popup) => {
        setPopups((prev) => [...prev.slice(-14), popup]);
        window.setTimeout(() => {
          setPopups((prev) => prev.filter((p) => p.id !== popup.id));
        }, 720);
      },
      onHitMarker: (crit, elim) => {
        setHitState({ id: performance.now(), crit, elim });
      },
      onPlayerHurt: () => {
        setHurtFlash(performance.now());
      },
      onStatsUpdate: (next) => setStats(next),
      onContextLost: () => setContextLost(true),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const phase = hud?.phase ?? 'title';
  const blueBunkers = hud?.structures.filter((s) => s.team === 'blue' && s.kind === 'bunker') ?? [];
  const redBunkers = hud?.structures.filter((s) => s.team === 'red' && s.kind === 'bunker') ?? [];
  const blueCore = hud?.structures.find((s) => s.team === 'blue' && s.kind === 'core');
  const redCore = hud?.structures.find((s) => s.team === 'red' && s.kind === 'core');

  const handleStart = () => {
    engineRef.current?.startMatch(starterHero);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#bae6fd]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Hurt flash edge vignette */}
      {hurtFlash > 0 && phase === 'playing' && (
        <div
          key={hurtFlash}
          className="pointer-events-none fixed inset-0 z-10 animate-vignette-flash"
          style={{
            boxShadow: 'inset 0 0 110px 28px rgba(225, 29, 72, 0.55)',
          }}
        />
      )}

      {/* World-space health bars (heroes, bunkers, cores) */}
      {phase === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {markers.map((m) => (
            <div
              key={m.id}
              className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center gap-0.5"
              style={{ left: m.x, top: m.y }}
            >
              {m.kind !== 'hero' && (
                <span
                  className="text-[10px] font-bold tracking-wider uppercase px-1 rounded text-white"
                  style={{ backgroundColor: m.team === 'blue' ? 'rgba(2,132,199,0.88)' : 'rgba(225,29,72,0.88)' }}
                >
                  {m.label}
                </span>
              )}
              <div
                className="h-1.5 rounded-full overflow-hidden border border-slate-950/60 bg-slate-950/70"
                style={{ width: m.kind === 'core' ? 68 : m.kind === 'bunker' ? 50 : 38 }}
              >
                <div
                  className="h-full transition-transform duration-75 origin-left"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, m.pct))})`,
                    backgroundColor: m.team === 'blue' ? '#38bdf8' : '#fb7185',
                  }}
                />
              </div>
            </div>
          ))}

          {/* Floating damage numbers */}
          {popups.map((p) => (
            <div
              key={p.id}
              className="absolute animate-dmg-float font-display font-extrabold tabular-nums drop-shadow-[0_2px_4px_rgba(15,23,42,0.9)]"
              style={{
                left: p.x,
                top: p.y,
                color: p.color,
                fontSize: p.crit ? 26 : 19,
              }}
            >
              {p.value}
            </div>
          ))}
        </div>
      )}

      {/* Active Gameplay HUD */}
      {phase === 'playing' && hud && (
        <>
          {/* Top-center scoreboard */}
          <div className="pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-950/80 text-white border border-white/15 shadow-lg">
            {/* Blue team */}
            <div className="flex items-center gap-2.5">
              <div className="flex flex-col items-end">
                <span className="font-display text-2xl font-extrabold leading-none text-sky-400 tabular-nums">
                  {hud.blueScore}
                </span>
                <div className="flex items-center gap-1 mt-1">
                  {blueBunkers.map((b) => (
                    <span
                      key={b.id}
                      className={`w-2.5 h-2 rounded-xs ${b.alive ? 'bg-sky-400' : 'bg-slate-600'}`}
                      title="Blue Bunker"
                    />
                  ))}
                  <span
                    className={`w-3.5 h-2 rounded-xs ${blueCore?.alive ? 'bg-sky-300' : 'bg-slate-600'}`}
                    title="Blue Core"
                  />
                </div>
              </div>
            </div>

            {/* Timer */}
            <div className="px-3 py-0.5 rounded-lg bg-slate-800/90 border border-white/10 text-center min-w-[66px]">
              <div className="font-display text-xl font-bold tracking-wider tabular-nums leading-tight">
                {formatClock(hud.timeRemaining)}
              </div>
              <div className="text-[10px] text-slate-300 tabular-nums">
                {hud.blueKills} - {hud.redKills}
              </div>
            </div>

            {/* Red team */}
            <div className="flex items-center gap-2.5">
              <div className="flex flex-col items-start">
                <span className="font-display text-2xl font-extrabold leading-none text-rose-400 tabular-nums">
                  {hud.redScore}
                </span>
                <div className="flex items-center gap-1 mt-1">
                  <span
                    className={`w-3.5 h-2 rounded-xs ${redCore?.alive ? 'bg-rose-300' : 'bg-slate-600'}`}
                    title="Red Core"
                  />
                  {redBunkers.map((b) => (
                    <span
                      key={b.id}
                      className={`w-2.5 h-2 rounded-xs ${b.alive ? 'bg-rose-400' : 'bg-slate-600'}`}
                      title="Red Bunker"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Top-right compact utility controls */}
          <div className="fixed top-3 right-3 z-20 flex items-center gap-1.5">
            <button
              onClick={() => engineRef.current?.toggleAutoFire()}
              className={`h-9 px-3 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hud.autoFire
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-950/78 text-slate-200 border-white/15 hover:bg-slate-900'
              }`}
              title="Toggle Auto-Fire (F)"
            >
              Auto-Fire: {hud.autoFire ? 'On' : 'Off'}
            </button>
            <button
              onClick={() => engineRef.current?.toggleCameraMode()}
              className="h-9 px-2.5 rounded-lg bg-slate-950/78 text-white border border-white/15 hover:bg-slate-900 flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              title="Toggle 3rd / 1st Person (V)"
            >
              <Camera className="w-4 h-4" />
              <span>{hud.cameraMode === 'third' ? '3P' : '1P'}</span>
            </button>
            <button
              onClick={() => engineRef.current?.toggleMute()}
              className="h-9 w-9 rounded-lg bg-slate-950/78 text-white border border-white/15 hover:bg-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              title="Mute / Unmute (M)"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => engineRef.current?.togglePause()}
              className="h-9 w-9 rounded-lg bg-slate-950/78 text-white border border-white/15 hover:bg-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Pause game"
              title="Pause (P / Esc)"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Kill feed (top-left, compact, quiet) */}
          {hud.killFeed.length > 0 && (
            <div className="pointer-events-none fixed top-3 left-3 z-20 flex flex-col gap-1 max-w-[240px]">
              {hud.killFeed.map((k) => (
                <div
                  key={k.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/75 text-xs text-white border border-white/10"
                >
                  <span className={k.killerTeam === 'blue' ? 'text-sky-400 font-semibold' : 'text-rose-400 font-semibold'}>
                    {k.killerName}
                  </span>
                  <span className="text-slate-400">
                    {k.kind === 'elim' ? 'eliminated' : 'destroyed'}
                  </span>
                  <span className={k.victimTeam === 'blue' ? 'text-sky-300 font-semibold' : 'text-rose-300 font-semibold'}>
                    {k.victimName}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Center Crosshair + Hitmarker */}
          <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
            <div
              className={`relative w-7 h-7 transition-transform duration-100 ${
                hud.targetLocked ? 'scale-110' : 'scale-100'
              }`}
            >
              <div
                className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-2 rounded-full"
                style={{ backgroundColor: hud.targetLocked ? '#facc15' : 'rgba(255,255,255,0.92)' }}
              />
              <div
                className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0.5 h-2 rounded-full"
                style={{ backgroundColor: hud.targetLocked ? '#facc15' : 'rgba(255,255,255,0.92)' }}
              />
              <div
                className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 w-2 rounded-full"
                style={{ backgroundColor: hud.targetLocked ? '#facc15' : 'rgba(255,255,255,0.92)' }}
              />
              <div
                className="absolute right-0 top-1/2 -translate-y-1/2 h-0.5 w-2 rounded-full"
                style={{ backgroundColor: hud.targetLocked ? '#facc15' : 'rgba(255,255,255,0.92)' }}
              />
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full"
                style={{ backgroundColor: hud.targetLocked ? '#facc15' : '#ffffff' }}
              />
            </div>

            {hitState && (
              <div
                key={hitState.id}
                className="absolute top-1/2 left-1/2 w-6 h-6 animate-hitmarker-pop"
              >
                <span
                  className="absolute top-1/2 left-1/2 w-5 h-0.5 -translate-x-1/2 -translate-y-1/2 rotate-45"
                  style={{ backgroundColor: hitState.elim ? '#ef4444' : hitState.crit ? '#facc15' : '#ffffff' }}
                />
                <span
                  className="absolute top-1/2 left-1/2 w-5 h-0.5 -translate-x-1/2 -translate-y-1/2 -rotate-45"
                  style={{ backgroundColor: hitState.elim ? '#ef4444' : hitState.crit ? '#facc15' : '#ffffff' }}
                />
              </div>
            )}
          </div>

          {/* Aim hint only when pointer isn't locked */}
          {!hud.pointerLocked && (
            <div className="pointer-events-none fixed top-[62%] left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-md bg-slate-950/70 text-[11px] text-slate-200 border border-white/10">
              Click arena to lock mouse · Drag to aim · WASD to move
            </div>
          )}

          {/* Respawn overlay if entire blue squad is down */}
          {hud.respawnOverlay > 0 && (
            <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-slate-950/45">
              <div className="text-center text-white">
                <div className="font-display text-5xl font-extrabold tabular-nums">
                  {Math.ceil(hud.respawnOverlay)}
                </div>
                <div className="text-sm text-slate-200 mt-1">Respawning squad</div>
              </div>
            </div>
          )}

          {/* Bottom-left: Active hero HP & status */}
          <div className="fixed bottom-4 left-4 z-20 flex flex-col gap-1.5 px-4 py-3 rounded-xl bg-slate-950/82 text-white border border-white/15 min-w-[215px]">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-display text-xl font-bold tracking-wide leading-none">
                {hud.controlledName}
              </span>
              <span className="text-xs text-slate-300">{hud.controlledRole}</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full transition-transform duration-100 origin-left"
                style={{
                  transform: `scaleX(${Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)))})`,
                  backgroundColor: hud.hp / hud.maxHp > 0.35 ? '#38bdf8' : '#f43f5e',
                }}
              />
            </div>
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="font-semibold text-white">
                {hud.hp} / {hud.maxHp}
              </span>
              {(hud.overcharged || hud.shieldActive) && (
                <span className="text-amber-400 font-semibold">
                  {hud.overcharged ? 'Overcharge' : 'Shield Up'}
                </span>
              )}
            </div>
          </div>

          {/* Bottom-center: FRAG Signature 4-Hero Instant Switch Dock */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 p-1.5 rounded-xl bg-slate-950/82 border border-white/15">
            {hud.squad.map((m) => (
              <button
                key={m.id}
                onClick={() => engineRef.current?.switchHero(m.heroId)}
                disabled={!m.alive}
                className={`relative flex flex-col items-start gap-1 px-3 py-2 rounded-lg min-w-[82px] border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  m.isControlled
                    ? 'bg-slate-800 border-amber-400 text-white'
                    : m.alive
                    ? 'bg-slate-900/90 border-white/10 text-slate-200 hover:bg-slate-800'
                    : 'bg-slate-950/60 border-white/5 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-1.5">
                  <span style={{ color: m.alive ? m.accentHex : '#64748b' }}>
                    <HeroGlyph heroId={m.heroId} className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-bold text-slate-400 tabular-nums">{m.keyHint}</span>
                </div>
                <span className="font-display text-sm font-bold leading-none whitespace-nowrap">
                  {m.name}
                </span>
                <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full transition-transform duration-100 origin-left"
                    style={{
                      transform: `scaleX(${m.alive ? Math.max(0, m.hp / m.maxHp) : 0})`,
                      backgroundColor: m.isControlled ? '#facc15' : '#38bdf8',
                    }}
                  />
                </div>
                {!m.alive && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-slate-950/70 font-display text-lg font-extrabold text-rose-400 tabular-nums">
                    {m.respawnIn}s
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Bottom-right: Ammo & Special Ability */}
          <div className="fixed bottom-4 right-4 z-20 flex items-stretch gap-2">
            <button
              onClick={() => engineRef.current?.triggerAbility()}
              disabled={hud.abilityCooldownPct < 1}
              className={`relative flex flex-col items-center justify-center px-3.5 py-2.5 rounded-xl border min-w-[92px] overflow-hidden cursor-pointer disabled:cursor-default ${
                hud.abilityCooldownPct >= 1
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-950/82 text-slate-300 border-white/15'
              }`}
              title={`${hud.abilityName} (E / Right Click)`}
            >
              {hud.abilityCooldownPct < 1 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-amber-500/25 transition-transform duration-100 origin-bottom"
                  style={{ height: '100%', transform: `scaleY(${hud.abilityCooldownPct})` }}
                />
              )}
              <Zap className="w-4 h-4 relative z-10" />
              <span className="text-[11px] font-bold relative z-10 whitespace-nowrap mt-0.5">
                {hud.abilityName}
              </span>
              <span className="text-[10px] opacity-80 relative z-10">E / RMB</span>
            </button>

            <div className="flex flex-col justify-center px-4 py-2.5 rounded-xl bg-slate-950/82 text-white border border-white/15 min-w-[116px]">
              <div className="text-[11px] text-slate-300 whitespace-nowrap">{hud.weaponName}</div>
              <div className="font-display text-3xl font-extrabold leading-none tabular-nums mt-0.5">
                {hud.reloading ? (
                  <span className="text-amber-400 text-lg">Reloading</span>
                ) : (
                  <>
                    <span>{hud.ammo}</span>
                    <span className="text-base text-slate-400 font-semibold"> / {hud.maxAmmo}</span>
                  </>
                )}
              </div>
              {hud.reloading && (
                <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden mt-1">
                  <div
                    className="h-full bg-amber-400 origin-left"
                    style={{ transform: `scaleX(${hud.reloadPct})` }}
                  />
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Title Screen Overlay over Live 3D Arena Skirmish */}
      {phase === 'title' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 md:p-10 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-slate-950/35">
          {/* Minimal Top Bar */}
          <div className="flex items-center justify-between gap-4">
            <div className="text-white font-display text-2xl font-extrabold tracking-wider">
              FRAG 2.0
            </div>
            <div className="flex items-center gap-4 text-sm text-white/90 tabular-nums">
              <span>Best Score {stats.bestScore}</span>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span>Wins {stats.wins}</span>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span>Elims {stats.totalElims}</span>
            </div>
          </div>

          {/* Center-bottom Launch & Starter Hero Picker */}
          <div className="flex flex-col items-center text-center gap-6 max-w-3xl mx-auto w-full pb-2">
            <div>
              <h1 className="font-display text-6xl md:text-7xl font-extrabold tracking-tight text-white leading-none drop-shadow-[0_4px_18px_rgba(15,23,42,0.55)]">
                FRAG 2.0
              </h1>
              <p className="text-slate-100 text-base md:text-lg mt-2 drop-shadow-[0_2px_8px_rgba(15,23,42,0.7)]">
                4v4 sunlit arena shooter. Switch heroes live, destroy bunkers, shatter the enemy core.
              </p>
            </div>

            {/* Starter hero selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
              {HERO_ORDER.map((id) => {
                const s = HERO_SPECS[id];
                const selected = starterHero === id;
                return (
                  <button
                    key={id}
                    onClick={() => setStarterHero(id)}
                    className={`flex flex-col items-start gap-1.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-slate-900/95 border-amber-400 text-white'
                        : 'bg-slate-950/78 border-white/15 text-slate-200 hover:bg-slate-900/90'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span style={{ color: s.accentHex }}>
                        <HeroGlyph heroId={id} className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">Key {s.keyHint}</span>
                    </div>
                    <div>
                      <div className="font-display text-xl font-bold leading-none">{s.name}</div>
                      <div className="text-xs text-slate-300 mt-0.5">{s.role} · {s.maxHp} HP</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col items-center gap-3">
              <button
                onClick={handleStart}
                className="flex items-center gap-2.5 px-10 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-2xl font-extrabold tracking-wide shadow-xl transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-6 h-6 fill-slate-950" />
                <span>Play Match</span>
              </button>
              <div className="text-xs text-slate-200/90">
                WASD Move · Mouse Aim &amp; Shoot · Space Jump · E Ability · 1–4 Switch Hero · F Auto-Fire
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-white/15 p-6 text-white text-center shadow-2xl">
            <h2 className="font-display text-4xl font-extrabold">Paused</h2>
            <p className="text-sm text-slate-300 mt-2">
              {hud ? `Score ${hud.blueScore} - ${hud.redScore} · ${formatClock(hud.timeRemaining)} left` : ''}
            </p>
            <div className="flex flex-col gap-2.5 mt-6">
              <button
                onClick={() => engineRef.current?.resumeMatch()}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xl font-extrabold cursor-pointer"
              >
                Resume Match
              </button>
              <button
                onClick={handleStart}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold border border-white/10 cursor-pointer"
              >
                Restart Match
              </button>
              <button
                onClick={() => engineRef.current?.returnToTitle()}
                className="w-full py-2.5 rounded-xl bg-transparent hover:bg-slate-800 text-slate-300 text-sm font-medium cursor-pointer"
              >
                Exit to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Modal */}
      {(phase === 'victory' || phase === 'defeat') && hud && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-white/15 p-7 text-white text-center shadow-2xl">
            <h2
              className={`font-display text-5xl font-extrabold tracking-wide ${
                phase === 'victory' ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {phase === 'victory' ? 'Victory' : 'Defeat'}
            </h2>
            <div className="flex items-center justify-center gap-6 mt-4 font-display text-4xl font-extrabold tabular-nums">
              <span className="text-sky-400">{hud.blueScore}</span>
              <span className="text-slate-500 text-2xl">vs</span>
              <span className="text-rose-400">{hud.redScore}</span>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-6 py-4 border-y border-white/10 tabular-nums">
              <div>
                <div className="font-display text-2xl font-bold">{hud.playerKills}</div>
                <div className="text-xs text-slate-400">Eliminations</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold">{hud.bunkersDestroyed}</div>
                <div className="text-xs text-slate-400">Bunkers</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold">{hud.playerDamage}</div>
                <div className="text-xs text-slate-400">Damage</div>
              </div>
            </div>

            <div className="text-xs text-slate-400 mt-3 tabular-nums">
              Best Score {stats.bestScore} · Total Wins {stats.wins} / {stats.matches}
            </div>

            <div className="flex gap-2.5 mt-6">
              <button
                onClick={handleStart}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xl font-extrabold cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Play Again</span>
              </button>
              <button
                onClick={() => engineRef.current?.returnToTitle()}
                className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold border border-white/10 cursor-pointer"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WebGL context lost fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 text-white text-center">
          <div className="max-w-sm">
            <h2 className="font-display text-3xl font-bold">Graphics context lost</h2>
            <p className="text-sm text-slate-300 mt-2">
              Reload the page to restore the 3D arena renderer.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
