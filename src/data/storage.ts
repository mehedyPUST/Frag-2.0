import {
  ChestSlot,
  ChestTier,
  HEROES,
  LobbyState,
  MatchHistoryRecord,
  PlayerProfile,
  StoredDuelRoom,
  defaultChestSlots,
  defaultEquippedSkins,
  defaultHeroCards,
  defaultHeroLevels,
  defaultLobby,
  defaultProfile,
  defaultUnlockedSkins,
} from './fraggoModels';

const KEY_PROFILE = 'fraggo_profile_v2';
const KEY_LOBBY = 'fraggo_lobby_v2';
const KEY_ROOMS = 'fraggo_rooms_v2';
const KEY_HISTORY = 'fraggo_history_v2';
const KEY_SAVED_MS = 'fraggo_saved_ms_v2';

const VALID_TIERS: ChestTier[] = ['COMMON', 'RARE', 'LEGENDARY'];

function migrateChestTier(raw: unknown): ChestTier {
  if (raw === 'COMMON' || raw === 'WOOD') return 'COMMON';
  if (raw === 'RARE' || raw === 'SILVER') return 'RARE';
  if (raw === 'LEGENDARY' || raw === 'GOLD' || raw === 'INFERNO') return 'LEGENDARY';
  return 'COMMON';
}

function sanitizeProfile(raw: Partial<PlayerProfile> | null | undefined): PlayerProfile {
  const base = defaultProfile();
  if (!raw) return base;
  const mergedUnlocked = defaultUnlockedSkins();
  for (const h of HEROES) {
    const existing = raw.unlockedSkins?.[h.id] ?? [];
    mergedUnlocked[h.id] = Array.from(new Set(['default', ...existing]));
  }
  const mergedEquipped = defaultEquippedSkins();
  for (const h of HEROES) {
    const eq = raw.equippedSkins?.[h.id] ?? 'default';
    mergedEquipped[h.id] = mergedUnlocked[h.id].includes(eq) ? eq : 'default';
  }
  const mergedLevels = defaultHeroLevels();
  for (const h of HEROES) {
    const lvl = raw.heroLevels?.[h.id];
    mergedLevels[h.id] = typeof lvl === 'number' && lvl >= 1 ? Math.floor(lvl) : 1;
  }
  return {
    trophies: Math.max(0, Number(raw.trophies ?? base.trophies) || 0),
    coins: Math.max(0, Number(raw.coins ?? base.coins) || 0),
    gems: Math.max(0, Number(raw.gems ?? base.gems) || 0),
    bestScore: Math.max(0, Number(raw.bestScore ?? base.bestScore) || 0),
    wins: Math.max(0, Number(raw.wins ?? base.wins) || 0),
    winStreak: Math.max(0, Number(raw.winStreak ?? base.winStreak) || 0),
    matches: Math.max(0, Number(raw.matches ?? base.matches) || 0),
    totalElims: Math.max(0, Number(raw.totalElims ?? base.totalElims) || 0),
    dailyClaimedDate: typeof raw.dailyClaimedDate === 'string' ? raw.dailyClaimedDate : '',
    heroLevels: mergedLevels,
    unlockedSkins: mergedUnlocked,
    equippedSkins: mergedEquipped,
    redeemedCodes: Array.isArray(raw.redeemedCodes) ? raw.redeemedCodes : [],
  };
}

function sanitizeLobby(raw: Partial<LobbyState> | null | undefined): LobbyState {
  const base = defaultLobby();
  if (!raw) return base;
  const validIds = new Set(HEROES.map((h) => h.id));
  const cleanedDeck = Array.isArray(raw.battleDeck)
    ? Array.from(new Set(raw.battleDeck.filter((id) => validIds.has(id))))
    : [...base.battleDeck];
  for (const h of HEROES) {
    if (cleanedDeck.length >= 4) break;
    if (!cleanedDeck.includes(h.id)) cleanedDeck.push(h.id);
  }
  const slots: Array<ChestSlot | null> = Array.isArray(raw.chestSlots)
    ? [0, 1, 2, 3].map((i) => {
        const s = raw.chestSlots?.[i];
        if (!s) return null;
        const tier = migrateChestTier(s.tier);
        return {
          slotIndex: i,
          id: typeof s.id === 'string' ? s.id : `chest_${i}_${Date.now()}`,
          tier: VALID_TIERS.includes(tier) ? tier : 'COMMON',
          unlockDurationSec: Number(s.unlockDurationSec) || (tier === 'LEGENDARY' ? 43200 : tier === 'RARE' ? 21600 : 10800),
          unlockEndsAtMs: typeof s.unlockEndsAtMs === 'number' ? s.unlockEndsAtMs : null,
        };
      })
    : defaultChestSlots();

  return {
    ...base,
    ...raw,
    battleDeck: cleanedDeck.slice(0, 4),
    selectedHeroId: validIds.has(raw.selectedHeroId ?? '') ? (raw.selectedHeroId as string) : 'longshot',
    chestSlots: slots,
    heroCards: { ...defaultHeroCards(), ...(raw.heroCards ?? {}) },
    playerName: (raw.playerName ?? 'Pilot').trim().slice(0, 16) || 'Pilot',
    sensitivity: Math.min(2, Math.max(0.4, Number(raw.sensitivity ?? 1))),
    friends: Array.isArray(raw.friends) && raw.friends.length > 0 ? raw.friends : base.friends,
  };
}

export function loadInitialSnapshot(): {
  profile: PlayerProfile;
  lobby: LobbyState;
  lastSavedAtMs: number;
  matchHistory: MatchHistoryRecord[];
} {
  try {
    const rawProf = localStorage.getItem(KEY_PROFILE);
    const rawLobby = localStorage.getItem(KEY_LOBBY);
    const rawHist = localStorage.getItem(KEY_HISTORY);
    const savedMs = Number(localStorage.getItem(KEY_SAVED_MS) ?? '0') || 0;
    return {
      profile: sanitizeProfile(rawProf ? JSON.parse(rawProf) : null),
      lobby: sanitizeLobby(rawLobby ? JSON.parse(rawLobby) : null),
      lastSavedAtMs: savedMs,
      matchHistory: rawHist ? (JSON.parse(rawHist) as MatchHistoryRecord[]).slice(0, 20) : [],
    };
  } catch {
    return {
      profile: defaultProfile(),
      lobby: defaultLobby(),
      lastSavedAtMs: 0,
      matchHistory: [],
    };
  }
}

export function saveProfile(profile: PlayerProfile): number {
  const ts = Date.now();
  try {
    localStorage.setItem(KEY_PROFILE, JSON.stringify(sanitizeProfile(profile)));
    localStorage.setItem(KEY_SAVED_MS, String(ts));
  } catch {
    // ignore storage quota errors
  }
  return ts;
}

export function saveLobby(lobby: LobbyState): number {
  const ts = Date.now();
  try {
    localStorage.setItem(KEY_LOBBY, JSON.stringify(sanitizeLobby(lobby)));
    localStorage.setItem(KEY_SAVED_MS, String(ts));
  } catch {
    // ignore
  }
  return ts;
}

export function recordMatchHistory(entry: MatchHistoryRecord): MatchHistoryRecord[] {
  try {
    const raw = localStorage.getItem(KEY_HISTORY);
    const prev: MatchHistoryRecord[] = raw ? JSON.parse(raw) : [];
    const next = [entry, ...prev].slice(0, 25);
    localStorage.setItem(KEY_HISTORY, JSON.stringify(next));
    return next;
  } catch {
    return [entry];
  }
}

export function loadOfflineRooms(): Record<string, StoredDuelRoom> {
  try {
    const raw = localStorage.getItem(KEY_ROOMS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveOfflineRooms(rooms: Record<string, StoredDuelRoom>): void {
  try {
    localStorage.setItem(KEY_ROOMS, JSON.stringify(rooms));
  } catch {
    // ignore
  }
}

export function resetAllProgress(): { profile: PlayerProfile; lobby: LobbyState; ts: number } {
  try {
    localStorage.removeItem(KEY_PROFILE);
    localStorage.removeItem(KEY_LOBBY);
    localStorage.removeItem(KEY_ROOMS);
    localStorage.removeItem(KEY_HISTORY);
  } catch {
    // ignore
  }
  const profile = defaultProfile();
  const lobby = defaultLobby();
  const ts = saveProfile(profile);
  saveLobby(lobby);
  return { profile, lobby, ts };
}
