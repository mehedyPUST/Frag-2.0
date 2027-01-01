import { useState } from 'react';
import {
  Bot,
  Copy,
  KeyRound,
  Play,
  RefreshCw,
  Shield,
  Swords,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { FRAGGO_HEROES, type FraggoHeroId } from '../game/roster';
import {
  generate8DigitRoomId,
  type RoomSnapshot,
  type RoomTransportMode,
} from '../game/duelRoom';

interface DuelRoomModalProps {
  playerName: string;
  selectedHero: FraggoHeroId;
  room: RoomSnapshot | null;
  error: string;
  onClearError: () => void;
  onClose: () => void;
  onHost: (transport: RoomTransportMode, roomId: string, password: string, heroId: FraggoHeroId) => void;
  onJoin: (transport: RoomTransportMode, roomId: string, password: string, heroId: FraggoHeroId) => void;
  onChangeHero: (heroId: FraggoHeroId) => void;
  onStartNetworkMatch: () => void;
  onStartOfflineBotDuel: (heroId: FraggoHeroId) => void;
  onLeaveRoom: () => void;
}

export function DuelRoomModal({
  playerName,
  selectedHero,
  room,
  error,
  onClearError,
  onClose,
  onHost,
  onJoin,
  onChangeHero,
  onStartNetworkMatch,
  onStartOfflineBotDuel,
  onLeaveRoom,
}: DuelRoomModalProps) {
  const [tab, setTab] = useState<'host' | 'join'>('host');
  const [transport, setTransport] = useState<RoomTransportMode>(() =>
    typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline'
  );
  const [roomId, setRoomId] = useState(() => generate8DigitRoomId());
  const [password, setPassword] = useState('1234');
  const [joinId, setJoinId] = useState('');
  const [joinPass, setJoinPass] = useState('');
  const [heroId, setHeroId] = useState<FraggoHeroId>(selectedHero);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const text = `Room ID: ${room?.roomId ?? roomId} | Password: ${room?.password ?? password}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleHeroPick = (id: FraggoHeroId) => {
    setHeroId(id);
    onChangeHero(id);
  };

  const digitsOnly = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-3"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.88)' }}
    >
      <div className="relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-3xl bg-[#0b1936] border-[4px] border-amber-400 shadow-[0_12px_0_#020617] p-4 sm:p-5 text-white">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 rounded-xl bg-slate-950 hover:bg-slate-800 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2.5 pr-10">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 border-2 border-slate-950 flex items-center justify-center shrink-0">
            <Swords className="w-6 h-6 text-slate-950" />
          </div>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold italic uppercase leading-none frag-text-stroke">
              1v1 Custom Room
            </h2>
            <p className="text-[11px] text-sky-300 font-semibold mt-0.5">
              8-Digit Room ID · 4-Digit Password · 3s Countdown · First to 5 KOs
            </p>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="mt-3 px-3 py-2 rounded-xl bg-rose-500/20 border-2 border-rose-400 text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
            <span>{error}</span>
            <button type="button" onClick={onClearError} className="cursor-pointer shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Room Waiting Screen */}
        {room ? (
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-slate-950 border-2 border-sky-400/60">
              <div>
                <div className="text-[10px] font-bold uppercase text-sky-300 flex items-center gap-1.5">
                  {room.transport === 'online' ? (
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <WifiOff className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span>{room.transport === 'online' ? 'Online Room' : 'Offline Local Room'}</span>
                </div>
                <div className="font-display text-2xl font-extrabold tracking-[0.18em] text-amber-300 tabular-nums mt-0.5">
                  {room.roomId}
                </div>
                <div className="text-xs font-bold text-slate-300 tabular-nums">
                  PASS: <span className="text-white tracking-widest">{room.password}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 text-sky-200 font-display text-xs font-extrabold uppercase flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>

            {/* 1v1 Players Slot */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* Host Slot */}
              <div className="p-3 rounded-2xl bg-gradient-to-b from-sky-900/70 to-slate-950 border-2 border-sky-400 text-center">
                <div className="text-[9px] font-display font-extrabold uppercase text-sky-300">
                  HOST (BLUE)
                </div>
                <img
                  src={FRAGGO_HEROES.find((h) => h.id === room.host.heroId)?.portraitUrl}
                  alt={room.host.heroId}
                  className="w-16 h-16 mx-auto mt-1.5 rounded-xl object-cover object-top border-2 border-sky-300"
                />
                <div className="font-display text-lg font-extrabold uppercase mt-1 truncate">
                  {room.host.name}
                </div>
                <div className="text-[10px] font-bold uppercase text-amber-300">
                  {room.host.heroId}
                </div>
              </div>

              {/* Guest Slot */}
              <div
                className={`p-3 rounded-2xl border-2 text-center flex flex-col items-center justify-center ${
                  room.guest
                    ? 'bg-gradient-to-b from-rose-900/70 to-slate-950 border-rose-400'
                    : 'bg-slate-950/70 border-dashed border-slate-600'
                }`}
              >
                <div className="text-[9px] font-display font-extrabold uppercase text-rose-300">
                  OPPONENT (RED)
                </div>
                {room.guest ? (
                  <>
                    <img
                      src={FRAGGO_HEROES.find((h) => h.id === room.guest?.heroId)?.portraitUrl}
                      alt={room.guest.heroId}
                      className="w-16 h-16 mx-auto mt-1.5 rounded-xl object-cover object-top border-2 border-rose-300"
                    />
                    <div className="font-display text-lg font-extrabold uppercase mt-1 truncate">
                      {room.guest.name}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-amber-300">
                      {room.guest.heroId}
                    </div>
                  </>
                ) : (
                  <div className="py-4 text-slate-400 flex flex-col items-center gap-1.5">
                    <Users className="w-8 h-8 opacity-60" />
                    <div className="font-display text-sm font-bold uppercase">Waiting...</div>
                    <div className="text-[10px]">Share ID &amp; Pass</div>
                  </div>
                )}
              </div>
            </div>

            {/* Hero Switcher inside room */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {FRAGGO_HEROES.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleHeroPick(h.id)}
                  className={`shrink-0 flex flex-col items-center p-1 rounded-xl border-2 cursor-pointer ${
                    heroId === h.id
                      ? 'border-amber-300 bg-amber-400/20'
                      : 'border-slate-700 bg-slate-950/70 hover:border-slate-500'
                  }`}
                >
                  <img
                    src={h.portraitUrl}
                    alt={h.name}
                    className="w-10 h-10 rounded-lg object-cover object-top"
                  />
                  <span className="font-display text-[9px] font-extrabold uppercase mt-0.5">
                    {h.name}
                  </span>
                </button>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2">
              {room.role === 'host' ? (
                <>
                  <button
                    type="button"
                    disabled={!room.guest}
                    onClick={onStartNetworkMatch}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 border-[3px] border-slate-950 font-display text-xl font-extrabold italic uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-slate-950" />
                    <span>Start Match (3s)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartOfflineBotDuel(heroId)}
                    className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 border-2 border-slate-950 font-display text-sm font-extrabold uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Bot className="w-4 h-4" />
                    <span>vs AI Bot</span>
                  </button>
                </>
              ) : (
                <div className="flex-1 py-2.5 rounded-xl bg-slate-950 border-2 border-sky-400/50 text-center font-display text-base font-extrabold uppercase text-sky-300">
                  Connected! Waiting for host to start...
                </div>
              )}
              <button
                type="button"
                onClick={onLeaveRoom}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-slate-950 font-display text-sm font-extrabold uppercase cursor-pointer"
              >
                Leave
              </button>
            </div>
          </div>
        ) : (
          /* Setup Form: Host or Join */
          <div className="mt-4 flex flex-col gap-3">
            {/* Online vs Offline Transport Toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-white/10">
              <button
                type="button"
                onClick={() => setTransport('online')}
                className={`py-1.5 rounded-lg font-display text-xs font-extrabold uppercase flex items-center justify-center gap-1.5 cursor-pointer ${
                  transport === 'online' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                <span>Online Room</span>
              </button>
              <button
                type="button"
                onClick={() => setTransport('offline')}
                className={`py-1.5 rounded-lg font-display text-xs font-extrabold uppercase flex items-center justify-center gap-1.5 cursor-pointer ${
                  transport === 'offline' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline Local</span>
              </button>
            </div>

            {/* Host vs Join Toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setTab('host');
                  onClearError();
                }}
                className={`py-2 rounded-lg font-display text-sm font-extrabold uppercase flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'host' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>Host Room</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('join');
                  onClearError();
                }}
                className={`py-2 rounded-lg font-display text-sm font-extrabold uppercase flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'join' ? 'bg-rose-500 text-white' : 'text-slate-300'
                }`}
              >
                <KeyRound className="w-4 h-4" />
                <span>Join Room</span>
              </button>
            </div>

            {/* Hero Picker */}
            <div>
              <div className="text-[10px] font-display font-extrabold uppercase text-sky-300 mb-1.5">
                Pick Your Hero ({playerName})
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {FRAGGO_HEROES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setHeroId(h.id)}
                    className={`p-1 rounded-xl border-2 cursor-pointer transition-transform active:scale-95 ${
                      heroId === h.id
                        ? 'border-amber-300 bg-amber-400/20'
                        : 'border-slate-800 bg-slate-950 hover:border-slate-600'
                    }`}
                  >
                    <img
                      src={h.portraitUrl}
                      alt={h.name}
                      className="w-full aspect-square rounded-lg object-cover object-top"
                    />
                    <div className="font-display text-[9px] font-extrabold uppercase text-center mt-0.5 truncate">
                      {h.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {tab === 'host' ? (
              <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-300">
                      8-Digit Room ID
                    </label>
                    <div className="flex gap-1.5 mt-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={roomId}
                        onChange={(e) => setRoomId(digitsOnly(e.target.value, 8))}
                        placeholder="12345678"
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border-2 border-slate-700 focus:border-amber-400 outline-none font-display text-xl font-extrabold tracking-[0.14em] tabular-nums text-amber-300"
                      />
                      <button
                        type="button"
                        onClick={() => setRoomId(generate8DigitRoomId())}
                        className="w-10 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
                        title="Generate random 8-digit ID"
                      >
                        <RefreshCw className="w-4 h-4 text-sky-300" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-300">
                      4-Digit Password
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={password}
                      onChange={(e) => setPassword(digitsOnly(e.target.value, 4))}
                      placeholder="1234"
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border-2 border-slate-700 focus:border-amber-400 outline-none font-display text-xl font-extrabold tracking-[0.25em] tabular-nums text-white text-center"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onHost(transport, roomId, password, heroId)}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:brightness-110 text-slate-950 border-[3px] border-slate-950 font-display text-xl font-extrabold italic uppercase cursor-pointer"
                  >
                    Create 1v1 Room
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartOfflineBotDuel(heroId)}
                    className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 border-2 border-slate-950 font-display text-sm font-extrabold uppercase flex items-center gap-1.5 cursor-pointer"
                  >
                    <Bot className="w-4 h-4" />
                    <span>Offline AI</span>
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  {transport === 'online'
                    ? 'Online mode connects any two players using the exact 8-digit Room ID & 4-digit Password.'
                    : 'Offline mode works without internet between two tabs/windows on this device, or tap Offline AI to duel instantly.'}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-300">
                      Enter 8-Digit Room ID
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={joinId}
                      onChange={(e) => setJoinId(digitsOnly(e.target.value, 8))}
                      placeholder="12345678"
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border-2 border-slate-700 focus:border-amber-400 outline-none font-display text-xl font-extrabold tracking-[0.14em] tabular-nums text-amber-300"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-300">
                      4-Digit Password
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={joinPass}
                      onChange={(e) => setJoinPass(digitsOnly(e.target.value, 4))}
                      placeholder="1234"
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border-2 border-slate-700 focus:border-amber-400 outline-none font-display text-xl font-extrabold tracking-[0.25em] tabular-nums text-white text-center"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onJoin(transport, joinId, joinPass, heroId)}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-b from-rose-500 to-red-600 hover:brightness-110 text-white border-[3px] border-slate-950 font-display text-xl font-extrabold italic uppercase cursor-pointer"
                >
                  Connect &amp; Join Match
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
