import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  Clock,
  Copy,
  KeyRound,
  ShieldCheck,
  Swords,
  UserCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { HEROES, heroById } from '../data/fraggoModels';
import { OnlineDuelSession } from '../net/duelClient';
import { FragButton, HeroImg, OutlinedText } from './FragComponents';

interface DuelRoomModalProps {
  activeSession: OnlineDuelSession | null;
  connected: boolean;
  busy: boolean;
  error: string;
  nowMs: number;
  selectedHeroId: string;
  onSelectHero: (id: string) => void;
  onSelectLiveHero: (id: string) => void;
  onClearError: () => void;
  onCreateOnline: (password: string, heroId: string) => void;
  onJoinOnline: (roomId: string, password: string, heroId: string) => void;
  onToggleReady: () => void;
  onStartOnline: () => void;
  onLeaveOnline: () => void;
  onStartBotDuel: (playerHeroId: string, rivalHeroId: string) => void;
  onClose: () => void;
  onCopy: (text: string, label: string) => void;
}

export const DuelRoomModal: React.FC<DuelRoomModalProps> = ({
  activeSession,
  connected,
  busy,
  error,
  nowMs,
  selectedHeroId,
  onSelectHero,
  onSelectLiveHero,
  onClearError,
  onCreateOnline,
  onJoinOnline,
  onToggleReady,
  onStartOnline,
  onLeaveOnline,
  onStartBotDuel,
  onClose,
  onCopy,
}) => {
  const [mode, setMode] = useState<'HOST' | 'JOIN'>('HOST');
  const [hostPassword, setHostPassword] = useState('');
  const [joinRoomId, setJoinRoomId] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [copiedKey, setCopiedKey] = useState<'id' | 'pw' | null>(null);
  const [rivalHeroId, setRivalHeroId] = useState(() => HEROES.find((h) => h.id !== selectedHeroId)?.id ?? 'titan');

  useEffect(() => {
    setLocalError('');
    onClearError();
  }, [mode, onClearError]);

  const displayedError = localError || error;

  const handleCopy = (value: string, key: 'id' | 'pw', label: string) => {
    onCopy(value, label);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1500);
  };

  const handleCreateSubmit = () => {
    if (busy) return;
    const cleanPw = hostPassword.trim();
    if (!/^\d{4}$/.test(cleanPw)) {
      setLocalError('Password must be exactly 4 digits');
      return;
    }
    setLocalError('');
    onClearError();
    onCreateOnline(cleanPw, selectedHeroId);
  };

  const handleJoinSubmit = () => {
    if (busy) return;
    const cleanId = joinRoomId.trim();
    const cleanPw = joinPassword.trim();
    if (!/^\d{8}$/.test(cleanId)) {
      setLocalError('Room ID must be exactly 8 digits');
      return;
    }
    if (!/^\d{4}$/.test(cleanPw)) {
      setLocalError('Password must be exactly 4 digits');
      return;
    }
    setLocalError('');
    onClearError();
    onJoinOnline(cleanId, cleanPw, selectedHeroId);
  };

  const fmtExpiry = (expiresAtMs: number) => {
    const left = Math.max(0, Math.ceil((expiresAtMs - nowMs) / 1000));
    const m = Math.floor(left / 60);
    const s = left % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  // Active Private 1v1 Room Lobby
  if (activeSession) {
    const { room, role } = activeSession;
    const isHost = role === 'host';
    const hostHero = heroById(room.host.heroId);
    const guest = room.guest;
    const guestHero = guest ? heroById(guest.heroId) : null;
    const myHeroId = isHost ? room.host.heroId : (guest?.heroId ?? selectedHeroId);
    const canStart = Boolean(
      isHost &&
      connected &&
      room.host.connected &&
      guest &&
      guest.connected &&
      guest.ready &&
      room.status === 'WAITING',
    );

    let startHint = '';
    if (isHost) {
      if (!connected || !room.host.connected) startHint = 'Reconnecting to room server...';
      else if (!guest) startHint = 'Waiting for a guest to join with Room ID & password...';
      else if (!guest.connected) startHint = 'Guest disconnected — waiting for reconnect...';
      else if (!guest.ready) startHint = 'Waiting for Guest to press READY...';
      else startHint = 'Both players ready! Press START MATCH.';
    }

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061028]/85 p-3">
        <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto frag-scroll rounded-2xl border-2 border-[#FF4DA6] bg-[#0B1E44] p-4 shadow-2xl space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/15 pb-3 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Swords className="w-6 h-6 text-[#FF4DA6] shrink-0" />
              <div className="min-w-0">
                <OutlinedText className="text-xl sm:text-2xl text-white leading-none">
                  Private 1v1 Lobby
                </OutlinedText>
                <div className="flex items-center gap-2 mt-1 text-[10px] font-black uppercase tracking-wider">
                  <span className={`inline-flex items-center gap-1 ${connected ? 'text-[#2EE8A5]' : 'text-[#FFD426]'}`}>
                    {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                    {connected ? 'LIVE' : 'SYNCING...'}
                  </span>
                  <span className="text-sky-300/80 inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3" /> {fmtExpiry(room.expiresAtMs)}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onLeaveOnline}
              className="w-9 h-9 rounded-lg bg-[#10244E] border border-white/20 flex items-center justify-center hover:bg-[#1a346d] cursor-pointer touch-manipulation shrink-0"
              aria-label="Leave Private Room"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Room Credentials Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl border-2 border-[#38BDF8]/50 bg-[#061028]/80 px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-widest text-sky-300">
                  Room ID (Auto-Generated)
                </div>
                <div className="font-display font-black text-2xl sm:text-3xl text-[#FFD426] tabular-nums tracking-widest leading-tight">
                  {room.roomId}
                </div>
              </div>
              <FragButton
                variant="blue"
                className="px-3 py-2 text-xs shrink-0 flex items-center gap-1"
                onClick={() => handleCopy(room.roomId, 'id', 'Room ID copied')}
              >
                {copiedKey === 'id' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'id' ? 'Copied' : 'Copy Room ID'}
              </FragButton>
            </div>

            {isHost && activeSession.password ? (
              <div className="rounded-xl border-2 border-[#FFD426]/50 bg-[#061028]/80 px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-widest text-[#FFD426] flex items-center gap-1">
                    <KeyRound className="w-3 h-3" /> Password (Host Set)
                  </div>
                  <div className="font-display font-black text-2xl sm:text-3xl text-white tabular-nums tracking-widest leading-tight">
                    {activeSession.password}
                  </div>
                </div>
                <FragButton
                  variant="dark"
                  className="px-3 py-2 text-xs shrink-0 flex items-center gap-1"
                  onClick={() => handleCopy(activeSession.password!, 'pw', 'Password copied')}
                >
                  {copiedKey === 'pw' ? <Check className="w-3.5 h-3.5 text-[#2EE8A5]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'pw' ? 'Copied' : 'Copy Password'}
                </FragButton>
              </div>
            ) : (
              <div className="rounded-xl border-2 border-white/15 bg-[#061028]/60 px-3 py-2.5 flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-[#2EE8A5] shrink-0" />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-[#2EE8A5]">
                    Joined Private Room
                  </div>
                  <div className="text-xs text-sky-200/85">
                    Press READY below so the Host can start the 1v1 match.
                  </div>
                </div>
              </div>
            )}
          </div>

          {displayedError && (
            <div className="rounded-xl border-2 border-[#FF334B] bg-[#450A0A]/80 px-3 py-2 flex items-center gap-2 text-xs font-bold text-[#FECACA]">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#FF334B]" />
              <span>{displayedError}</span>
            </div>
          )}

          {/* HOST & GUEST Live Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* HOST CARD */}
            <div className="rounded-xl border-2 border-[#FFD426]/65 bg-[#061028]/75 p-3 flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl border-2 border-[#FFD426] overflow-hidden shrink-0 bg-[#10244E]">
                <HeroImg src={hostHero.portraitSrc} alt={hostHero.name} className="w-full h-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-[#FFD426] text-[#061028] text-[9px] font-black uppercase">
                    HOST
                  </span>
                  <span className={`w-2 h-2 rounded-full ${room.host.connected ? 'bg-[#2EE8A5]' : 'bg-[#FF334B]'}`} />
                </div>
                <div className="font-display font-black text-xl text-white truncate mt-0.5">
                  {room.host.name}
                </div>
                <div className="text-[11px] font-bold text-sky-300 truncate">
                  {hostHero.name} · {hostHero.weaponName}
                </div>
              </div>
            </div>

            {/* GUEST CARD */}
            {guest && guestHero ? (
              <div className={`rounded-xl border-2 bg-[#061028]/75 p-3 flex items-center gap-3 ${guest.ready ? 'border-[#2EE8A5]' : 'border-[#FF4DA6]/60'}`}>
                <div className={`w-16 h-16 rounded-xl border-2 overflow-hidden shrink-0 bg-[#10244E] ${guest.ready ? 'border-[#2EE8A5]' : 'border-[#FF4DA6]'}`}>
                  <HeroImg src={guestHero.portraitSrc} alt={guestHero.name} className="w-full h-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${guest.ready ? 'bg-[#2EE8A5] text-[#061028]' : 'bg-[#FFD426]/20 border border-[#FFD426] text-[#FFD426]'}`}>
                      {guest.ready ? 'READY' : 'WAITING'}
                    </span>
                    <span className={`w-2 h-2 rounded-full ${guest.connected ? 'bg-[#2EE8A5]' : 'bg-[#FF334B]'}`} />
                  </div>
                  <div className="font-display font-black text-xl text-white truncate mt-0.5">
                    {guest.name}
                  </div>
                  <div className="text-[11px] font-bold text-sky-300 truncate">
                    {guestHero.name} · {guestHero.weaponName}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border-2 border-dashed border-white/25 bg-[#061028]/45 p-3 flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl border border-dashed border-white/25 bg-[#10244E]/40 flex items-center justify-center shrink-0">
                  <Swords className="w-7 h-7 text-white/25 animate-pulse" />
                </div>
                <div>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-sky-200/80 text-[9px] font-black uppercase">
                    GUEST
                  </span>
                  <div className="font-display font-black text-base text-white/75 mt-1">
                    Waiting for opponent...
                  </div>
                  <div className="text-[10px] text-sky-300/70">
                    Share the Room ID & 4-digit password
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Hero Switcher */}
          <div>
            <div className="text-[11px] font-black uppercase tracking-wider text-sky-300 mb-1.5">
              Swap Your Fighter · {heroById(myHeroId).name}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1.5 frag-scroll">
              {HEROES.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => onSelectLiveHero(h.id)}
                  className={`shrink-0 w-14 h-16 rounded-xl border-2 overflow-hidden relative cursor-pointer touch-manipulation transition-transform active:scale-95 ${
                    h.id === myHeroId ? 'border-[#FFD426] scale-105' : 'border-white/20 opacity-75 hover:opacity-100'
                  }`}
                >
                  <HeroImg src={h.portraitSrc} alt={h.name} className="w-full h-full" />
                  <div className="absolute inset-x-0 bottom-0 bg-[#061028]/85 text-[8px] font-black text-center truncate px-0.5 py-0.5">
                    {h.name}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Role Actions */}
          <div className="pt-1 space-y-2">
            {isHost ? (
              <>
                <div className="text-center text-[11px] font-bold text-sky-200/90">
                  {startHint}
                </div>
                <div className="flex gap-2">
                  <FragButton
                    variant="gold"
                    disabled={!canStart}
                    loading={busy}
                    className="flex-1 py-3 text-lg"
                    onClick={onStartOnline}
                  >
                    START MATCH
                  </FragButton>
                  <FragButton variant="crimson" className="px-4 py-3 text-sm" onClick={onLeaveOnline}>
                    Cancel
                  </FragButton>
                </div>
              </>
            ) : (
              <div className="flex gap-2">
                <FragButton
                  variant={guest?.ready ? 'emerald' : 'gold'}
                  disabled={!connected}
                  className="flex-1 py-3 text-lg flex items-center justify-center gap-2"
                  onClick={onToggleReady}
                >
                  <UserCheck className="w-5 h-5" />
                  {guest?.ready ? 'READY (Tap to Unready)' : 'READY'}
                </FragButton>
                <FragButton variant="crimson" className="px-4 py-3 text-sm" onClick={onLeaveOnline}>
                  Leave
                </FragButton>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Host / Join Setup View
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061028]/85 p-3">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto frag-scroll rounded-2xl border-2 border-[#FF4DA6] bg-[#0B1E44] p-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/15 pb-3">
          <div className="flex items-center gap-2">
            <Swords className="w-6 h-6 text-[#FF4DA6]" />
            <OutlinedText className="text-2xl text-white">1v1 Private Duel Room</OutlinedText>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-[#10244E] border border-white/20 flex items-center justify-center hover:bg-[#1a346d] cursor-pointer touch-manipulation"
            aria-label="Close Duel Room Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-2 text-xs text-sky-200/85">
          Real-time online 1v1 between 2 devices (First to 5 KOs). The server auto-generates a unique 8-digit Room ID; the host sets a 4-digit password.
        </p>

        {/* Fighter Picker */}
        <div className="mt-3">
          <div className="text-[11px] font-black uppercase tracking-wider text-[#FFD426] mb-1.5">
            Your Fighter · {heroById(selectedHeroId).name}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 frag-scroll">
            {HEROES.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectHero(h.id)}
                className={`shrink-0 w-16 h-20 rounded-xl border-2 overflow-hidden relative cursor-pointer touch-manipulation transition-transform active:scale-95 ${
                  h.id === selectedHeroId ? 'border-[#FFD426] scale-105' : 'border-white/20 opacity-75 hover:opacity-100'
                }`}
              >
                <HeroImg src={h.portraitSrc} alt={h.name} className="w-full h-full" />
                <div className="absolute inset-x-0 bottom-0 bg-[#061028]/85 text-[9px] font-black text-center truncate px-0.5 py-0.5">
                  {h.name}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <FragButton
            variant={mode === 'HOST' ? 'pink' : 'dark'}
            className="py-2.5 text-sm"
            onClick={() => setMode('HOST')}
          >
            Host Room
          </FragButton>
          <FragButton
            variant={mode === 'JOIN' ? 'blue' : 'dark'}
            className="py-2.5 text-sm"
            onClick={() => setMode('JOIN')}
          >
            Join Room
          </FragButton>
        </div>

        {/* Validation / Server Error Banner */}
        {displayedError && (
          <div className="mt-3 rounded-xl border-2 border-[#FF334B] bg-[#450A0A]/80 px-3 py-2 flex items-center gap-2 text-xs font-bold text-[#FECACA]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#FF334B]" />
            <span>{displayedError}</span>
          </div>
        )}

        {mode === 'HOST' ? (
          <div className="mt-3 rounded-xl border border-white/15 bg-[#061028]/65 p-3 space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-lg bg-[#10244E]/75 border border-[#38BDF8]/30 px-3 py-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-300">Room ID</span>
              <span className="text-xs font-bold text-[#FFD426]">Auto-generated (8 digits) on create</span>
            </div>

            <div>
              <label htmlFor="duel-host-pw" className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                Create 4-Digit Password
              </label>
              <input
                id="duel-host-pw"
                inputMode="numeric"
                maxLength={4}
                value={hostPassword}
                onChange={(e) => {
                  setHostPassword(e.target.value.replace(/\D/g, '').slice(0, 4));
                  if (localError) setLocalError('');
                  if (error) onClearError();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateSubmit();
                }}
                placeholder="e.g. 4826"
                className="w-full mt-1 rounded-xl border-2 border-white/20 bg-[#061028] px-3 py-2.5 font-display font-black text-2xl tracking-[0.35em] text-white tabular-nums outline-none focus:border-[#FF4DA6]"
              />
            </div>

            <FragButton
              variant="pink"
              loading={busy}
              className="w-full py-3 text-base"
              onClick={handleCreateSubmit}
            >
              Create Room
            </FragButton>
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-white/15 bg-[#061028]/65 p-3 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label htmlFor="duel-join-id" className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                  8-Digit Room ID
                </label>
                <input
                  id="duel-join-id"
                  inputMode="numeric"
                  maxLength={8}
                  value={joinRoomId}
                  onChange={(e) => {
                    setJoinRoomId(e.target.value.replace(/\D/g, '').slice(0, 8));
                    if (localError) setLocalError('');
                    if (error) onClearError();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleJoinSubmit();
                  }}
                  placeholder="83472915"
                  className="w-full mt-1 rounded-xl border-2 border-white/20 bg-[#061028] px-3 py-2.5 font-display font-black text-2xl tracking-widest text-white tabular-nums outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div>
                <label htmlFor="duel-join-pw" className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                  4-Digit Password
                </label>
                <input
                  id="duel-join-pw"
                  inputMode="numeric"
                  maxLength={4}
                  value={joinPassword}
                  onChange={(e) => {
                    setJoinPassword(e.target.value.replace(/\D/g, '').slice(0, 4));
                    if (localError) setLocalError('');
                    if (error) onClearError();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleJoinSubmit();
                  }}
                  placeholder="4826"
                  className="w-full mt-1 rounded-xl border-2 border-white/20 bg-[#061028] px-3 py-2.5 font-display font-black text-2xl tracking-[0.25em] text-white tabular-nums outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>

            <FragButton
              variant="blue"
              loading={busy}
              className="w-full py-3 text-base"
              onClick={handleJoinSubmit}
            >
              Join Room
            </FragButton>
          </div>
        )}

        {/* Clearly separated Offline AI Practice Section */}
        <div className="mt-4 pt-3 border-t border-white/10">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="text-[10px] font-black uppercase tracking-wider text-sky-300/75 flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" /> Offline Practice vs AI Bot ({heroById(rivalHeroId).name})
            </div>
            <div className="flex gap-1 overflow-x-auto max-w-[200px] frag-scroll">
              {HEROES.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setRivalHeroId(h.id)}
                  className={`shrink-0 w-7 h-7 rounded-md border overflow-hidden cursor-pointer touch-manipulation ${
                    h.id === rivalHeroId ? 'border-[#FF4DA6]' : 'border-white/15 opacity-60 hover:opacity-100'
                  }`}
                  title={`Rival: ${h.name}`}
                >
                  <HeroImg src={h.portraitSrc} alt={h.name} className="w-full h-full" />
                </button>
              ))}
            </div>
          </div>
          <FragButton
            variant="dark"
            className="w-full py-2 text-xs"
            onClick={() => onStartBotDuel(selectedHeroId, rivalHeroId)}
          >
            Practice vs AI Bot (Offline)
          </FragButton>
        </div>
      </div>
    </div>
  );
};
