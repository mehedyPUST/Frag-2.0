import {
  HEROES,
  LobbyState,
  MatchHistoryRecord,
  PlayerProfile,
  StoredDuelRoom,
  createDefaultLobby,
  createDefaultProfile,
  defaultEquippedSkins,
  defaultHeroCards,
  defaultHeroLevels,
  defaultUnlockedSkins,
} from './fraggoModels';

const KEY_PROFILE = 'fraggo_web_profile_v1';
const KEY_LOBBY = 'fraggo_web_lobby_v1';
const KEY_ROOMS = 'fraggo_web_rooms_v1';
const KEY_HISTORY = 'fraggo_web_history_v1';
const KEY_SAVED_MS = 'fraggo_web_saved_ms_v1';

function sanitizeProfile(raw: Partial<PlayerProfile> | null | undefined): PlayerProfile {
  const base = createDefaultProfile();
  if (!raw) return base;
  const mergedUnlocked: Record<string, string[]> = {};
  const defUnlocked = defaultUnlockedSkins();
  for (const h of HEROES) {
    const set = new Set([...(defUnlocked[h.id] ?? ['default']), ...(raw.unlockedSkins?.[h.id] ?? [])]);
    mergedUnlocked[h.id] = Array.from(set);
  }
  const mergedEquipped: Record<string, string> = { ...defaultEquippedSkins(), ...(raw.equippedSkins ?? {}) };
  for (const h of HEROES) {
    const allowed = mergedUnlocked[h.id] ?? ['default'];
    if (!allowed.includes(mergedEquipped[h.id])) {
      mergedEquipped[h.id] = 'default';
    }
  }
  const heroLevels: Record<string, number> = { ...defaultHeroLevels() };
  if (raw.heroLevels) {
    for (const [k, v] of Object.entries(raw.heroLevels)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        heroLevels[k] = Math.max(1, Math.floor(v));
      }
    }
  }
  return {
    trophies: Math.max(0, Math.floor(raw.trophies ?? base.trophies)),
    coins: Math.max(0, Math.floor(raw.coins ?? base.coins)),
    gems: Math.max(0, Math.floor(raw.gems ?? base.gems)),
    bestScore: Math.max(0, Math.floor(raw.bestScore ?? 0)),
    wins: Math.max(0, Math.floor(raw.wins ?? 0)),
    matches: Math.max(0, Math.floor(raw.matches ?? 0)),
    totalElims: Math.max(0, Math.floor(raw.totalElims ?? 0)),
    dailyClaimedDate: raw.dailyClaimedDate ?? '',
    heroLevels,
    unlockedSkins: mergedUnlocked,
    equippedSkins: mergedEquipped,
    redeemedCodes: Array.isArray(raw.redeemedCodes) ? raw.redeemedCodes : [],
  };
}

function sanitizeLobby(raw: Partial<LobbyState> | null | undefined): LobbyState {
  const base = createDefaultLobby();
  if (!raw) return base;
  const validIds = new Set(HEROES.map((h) => h.id));
  const cleanedDeck: string[] = [];
  for (const id of raw.battleDeck ?? []) {
    if (validIds.has(id) && !cleanedDeck.includes(id)) cleanedDeck.push(id);
  }
  for (const h of HEROES) {
    if (cleanedDeck.length >= 4) break;
    if (!cleanedDeck.includes(h.id)) cleanedDeck.push(h.id);
  }
  const slots = [0, 1, 2, 3].map((i) => raw.chestSlots?.[i] ?? null);
  return {
    ...base,
    ...raw,
    battleDeck: cleanedDeck.slice(0, 4),
    selectedHeroId: raw.selectedHeroId && validIds.has(raw.selectedHeroId) ? raw.selectedHeroId : 'longshot',
    chestSlots: slots,
    heroCards: { ...defaultHeroCards(), ...(raw.heroCards ?? {}) },
    playerName: (raw.playerName ?? 'Pilot').trim().slice(0, 16) || 'Pilot',
    sensitivity: Math.min(2.0, Math.max(0.4, typeof raw.sensitivity === 'number' ? raw.sensitivity : 1.0)),
    cameraDistance: Math.min(9.5, Math.max(4.0, typeof raw.cameraDistance === 'number' ? raw.cameraDistance : 6.2)),
    musicEnabled: typeof raw.musicEnabled === 'boolean' ? raw.musicEnabled : true,
    showFps: typeof raw.showFps === 'boolean' ? raw.showFps : false,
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
    const rawSaved = localStorage.getItem(KEY_SAVED_MS);
    return {
      profile: sanitizeProfile(rawProf ? JSON.parse(rawProf) : null),
      lobby: sanitizeLobby(rawLobby ? JSON.parse(rawLobby) : null),
      matchHistory: rawHist ? (JSON.parse(rawHist) as MatchHistoryRecord[]) : [],
      lastSavedAtMs: rawSaved ? Number(rawSaved) || 0 : 0,
    };
  } catch {
    return {
      profile: createDefaultProfile(),
      lobby: createDefaultLobby(),
      matchHistory: [],
      lastSavedAtMs: 0,
    };
  }
}

export function saveProfile(profile: PlayerProfile): number {
  const ts = Date.now();
  try {
    const safe = sanitizeProfile(profile);
    localStorage.setItem(KEY_PROFILE, JSON.stringify(safe));
    localStorage.setItem(KEY_SAVED_MS, String(ts));
  } catch {
    // ignore storage quota errors
  }
  return ts;
}

export function saveLobby(lobby: LobbyState): number {
  const ts = Date.now();
  try {
    const safe = sanitizeLobby(lobby);
    localStorage.setItem(KEY_LOBBY, JSON.stringify(safe));
    localStorage.setItem(KEY_SAVED_MS, String(ts));
  } catch {
    // ignore
  }
  return ts;
}

export function saveSnapshotNow(profile: PlayerProfile, lobby: LobbyState): number {
  saveProfile(profile);
  return saveLobby(lobby);
}

export function saveMatchHistory(records: MatchHistoryRecord[]): void {
  try {
    localStorage.setItem(KEY_HISTORY, JSON.stringify(records.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function loadOfflineRooms(): Record<string, StoredDuelRoom> {
  try {
    const raw = localStorage.getItem(KEY_ROOMS);
    return raw ? (JSON.parse(raw) as Record<string, StoredDuelRoom>) : {};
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

export function resetAllProgress(): { profile: PlayerProfile; lobby: LobbyState; lastSavedAtMs: number } {
  try {
    localStorage.removeItem(KEY_PROFILE);
    localStorage.removeItem(KEY_LOBBY);
    localStorage.removeItem(KEY_ROOMS);
    localStorage.removeItem(KEY_HISTORY);
    localStorage.removeItem(KEY_SAVED_MS);
  } catch {
    // ignore
  }
  const profile = createDefaultProfile();
  const lobby = createDefaultLobby();
  const lastSavedAtMs = saveSnapshotNow(profile, lobby);
  return { profile, lobby, lastSavedAtMs };
}
