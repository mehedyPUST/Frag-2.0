import React, { useState } from 'react';
import {
  HEROES,
  StoredDuelRoom,
  generate8DigitRoomId,
  heroById,
} from '../data/fraggoModels';
import { loadOfflineRooms, saveOfflineRooms } from '../data/storage';
import { FragButton, OutlinedFragText } from './FragPrimitives';
import { Copy, RefreshCw, Swords, X } from 'lucide-react';

interface DuelRoomModalProps {
  playerName: string;
  initialHeroId: string;
  onClose: () => void;
  onStartDuel: (playerHeroId: string, rivalHeroId: string) => void;
  onToast: (msg: string) => void;
}

export const DuelRoomModal: React.FC<DuelRoomModalProps> = ({
  playerName,
  initialHeroId,
  onClose,
  onStartDuel,
  onToast,
}) => {
  const [tab, setTab] = useState<'HOST' | 'JOIN'>('HOST');
  const [selectedHero, setSelectedHero] = useState(initialHeroId);
  const [rivalHero, setRivalHero] = useState('ronin');
  const [roomId, setRoomId] = useState(() => generate8DigitRoomId());
  const [password, setPassword] = useState('1234');
  const [joinId, setJoinId] = useState('');
  const [joinPass, setJoinPass] = useState('');

  const handleHost = () => {
    const cleanPass = password.replace(/\D/g, '').slice(0, 4).padEnd(4, '0');
    const rooms = loadOfflineRooms();
    const room: StoredDuelRoom = {
      roomId,
      password: cleanPass,
      hostName: playerName,
      hostHeroId: selectedHero,
      roleIsHost: true,
    };
    rooms[roomId] = room;
    saveOfflineRooms(rooms);
    onToast(`Room ${roomId} saved locally — launching 1v1 Duel!`);
    onStartDuel(selectedHero, rivalHero);
  };

  const handleJoin = () => {
    const rooms = loadOfflineRooms();
    const target = rooms[joinId.trim()];
    if (!target) {
      onToast('Room not found on this device — try hosting or Instant 1v1 Bot.');
      return;
    }
    if (target.password !== joinPass.trim()) {
      onToast('Incorrect 4-digit room password.');
      return;
    }
    onStartDuel(selectedHero, target.hostHeroId);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#061028]/85 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto frag-scroll rounded-2xl border-3 border-[#FF4DA6] bg-[#0B1E44] p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Swords className="w-7 h-7 text-[#FF4DA6]" />
            <div>
              <OutlinedFragText md className="text-3xl text-white leading-none">
                1v1 Duel Room
              </OutlinedFragText>
              <div className="text-[11px] text-pink-200/80">First to 5 KOs · Counts toward Win Streak Box!</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-[#061028] border border-white/20 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hero Picker */}
        <div className="mb-4">
          <div className="text-xs font-bold uppercase text-sky-300 mb-2">
            Your Fighter: {heroById(selectedHero).name}
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {HEROES.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setSelectedHero(h.id)}
                className={`rounded-lg overflow-hidden border-2 cursor-pointer transition-transform ${
                  selectedHero === h.id ? 'border-[#FFD426] scale-105' : 'border-[#0A142B] opacity-75 hover:opacity-100'
                }`}
                title={h.name}
              >
                <img src={h.portraitUrl} alt={h.name} className="w-full aspect-square object-cover object-top" />
              </button>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          {(['HOST', 'JOIN'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-lg font-display font-black italic text-lg uppercase border-2 cursor-pointer ${
                tab === t
                  ? 'bg-[#FF4DA6] text-white border-[#0A142B]'
                  : 'bg-[#061028] text-white/65 border-sky-400/20'
              }`}
            >
              {t === 'HOST' ? 'Host Room / Bot' : 'Join by Room ID'}
            </button>
          ))}
        </div>

        {tab === 'HOST' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#061028] rounded-xl p-3 border border-sky-400/25">
                <div className="text-[10px] font-bold uppercase text-sky-300">8-Digit Room ID</div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-display font-black italic text-2xl text-[#FFD426] tracking-wider tabular-nums flex-1">
                    {roomId}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(roomId).catch(() => {});
                      onToast('Room ID copied!');
                    }}
                    className="p-1.5 rounded bg-[#10244E] text-white/80 hover:text-white cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoomId(generate8DigitRoomId())}
                    className="p-1.5 rounded bg-[#10244E] text-white/80 hover:text-white cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-[#061028] rounded-xl p-3 border border-sky-400/25">
                <div className="text-[10px] font-bold uppercase text-sky-300">4-Digit Password</div>
                <input
                  value={password}
                  maxLength={4}
                  onChange={(e) => setPassword(e.target.value.replace(/\D/g, ''))}
                  className="mt-1 w-full bg-transparent font-display font-black italic text-2xl text-white tracking-widest focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div className="bg-[#061028] rounded-xl p-3 border border-pink-400/30">
              <div className="text-[10px] font-bold uppercase text-pink-300 mb-1.5">
                Rival Bot Hero: {heroById(rivalHero).name}
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {HEROES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setRivalHero(h.id)}
                    className={`w-10 h-10 shrink-0 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      rivalHero === h.id ? 'border-[#FF4DA6]' : 'border-[#0A142B] opacity-70'
                    }`}
                  >
                    <img src={h.portraitUrl} alt={h.name} className="w-full h-full object-cover object-top" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <FragButton variant="pink" size="md" shimmer onClick={handleHost} className="flex-1">
                Host &amp; Launch Duel
              </FragButton>
              <FragButton
                variant="gold"
                size="md"
                onClick={() => onStartDuel(selectedHero, rivalHero)}
                className="flex-1"
              >
                Instant 1v1 vs Bot
              </FragButton>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={joinId}
                maxLength={8}
                placeholder="8-Digit Room ID"
                onChange={(e) => setJoinId(e.target.value.replace(/\D/g, ''))}
                className="bg-[#061028] border-2 border-sky-400/30 rounded-xl px-4 py-3 text-white font-bold tabular-nums focus:outline-none focus:border-[#FFD426]"
              />
              <input
                value={joinPass}
                maxLength={4}
                placeholder="4-Digit Password"
                onChange={(e) => setJoinPass(e.target.value.replace(/\D/g, ''))}
                className="bg-[#061028] border-2 border-sky-400/30 rounded-xl px-4 py-3 text-white font-bold tabular-nums focus:outline-none focus:border-[#FFD426]"
              />
            </div>
            <FragButton variant="cyan" onClick={handleJoin} className="w-full">
              Join Room
            </FragButton>
          </div>
        )}
      </div>
    </div>
  );
};
