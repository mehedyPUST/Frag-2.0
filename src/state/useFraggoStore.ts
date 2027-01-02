import { useCallback, useEffect, useRef, useState } from 'react';
import { fraggoAudio } from '../audio/fraggoAudio';
import {
  ActiveMatchConfig,
  ArenaMatchResult,
  CHEST_TIER_META,
  CLUB_MEMBERS,
  CameraMode,
  ChestRewardRoll,
  ChestSlot,
  ChestTier,
  DAILY_DEALS,
  DAILY_MISSIONS,
  GIFT_CODES,
  GIFTS_HUNT_TIERS,
  GamePhase,
  GraphicsQuality,
  HEROES,
  HERO_SKINS,
  LOTTERY_SLICES,
  LightingPreset,
  LobbyNavTab,
  LobbyState,
  MatchHistoryRecord,
  MatchMode,
  PlayerProfile,
  SEASON_PASS_TIERS,
  TROPHY_ROAD,
  getCardsNeededForLevel,
  getUpgradeCost,
  heroById,
  rollChestReward,
  todayKey,
} from '../data/fraggoModels';
import {
  loadInitialSnapshot,
  resetAllProgress,
  saveLobby,
  saveMatchHistory,
  saveProfile,
} from '../data/fraggoStorage';
import { OnlineDuelSession, duelNet } from '../net/duelClient';

export type LobbyModalKind =
  | null
  | 'CHEST_REVEAL'
  | 'MISSIONS'
  | 'TROPHY_ROAD'
  | 'GIFTS_HUNT'
  | 'LOTTERY'
  | 'PIGGY'
  | 'FRIENDS'
  | 'GAME_MODES'
  | 'GIFT_CODE'
  | 'SETTINGS'
  | 'HERO_INSPECTOR'
  | 'DUEL_ROOM';

export function useFraggoStore() {
  const initialRef = useRef(loadInitialSnapshot());
  const [bootProgress, setBootProgress] = useState(0);
  const [bootVisible, setBootVisible] = useState(true);

  const [profile, setProfile] = useState<PlayerProfile>(initialRef.current.profile);
  const [lobby, setLobby] = useState<LobbyState>(initialRef.current.lobby);
  const [matchHistory, setMatchHistory] = useState<MatchHistoryRecord[]>(initialRef.current.matchHistory);
  const [lastSavedAtMs, setLastSavedAtMs] = useState<number>(initialRef.current.lastSavedAtMs);

  const [activeTab, setActiveTab] = useState<LobbyNavTab>(LobbyNavTab.HOME);
  const [activeModal, setActiveModal] = useState<LobbyModalKind>(null);
  const [inspectorHeroId, setInspectorHeroId] = useState<string>(initialRef.current.lobby.selectedHeroId);
  const [chestReward, setChestReward] = useState<ChestRewardRoll | null>(null);
  const [toast, setToast] = useState<string>('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [selectedMode, setSelectedMode] = useState<MatchMode>(MatchMode.CLASSIC);
  const [phase, setPhase] = useState<GamePhase>(GamePhase.TITLE);
  const [matchConfig, setMatchConfig] = useState<ActiveMatchConfig | null>(null);
  const [matchResult, setMatchResult] = useState<ArenaMatchResult | null>(null);

  const [onlineSession, setOnlineSession] = useState<OnlineDuelSession | null>(null);
  const [duelConnected, setDuelConnected] = useState<boolean>(duelNet.connected);
  const [duelBusy, setDuelBusy] = useState<boolean>(false);
  const [duelError, setDuelError] = useState<string>('');
  const [duelSelectedHero, setDuelSelectedHero] = useState<string>(initialRef.current.lobby.selectedHeroId);
  const onlineSessionRef = useRef<OnlineDuelSession | null>(null);
  onlineSessionRef.current = onlineSession;
  const lobbyRef = useRef(lobby);
  lobbyRef.current = lobby;

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2400);
  }, []);

  // Sync audio prefs on mount/change
  useEffect(() => {
    fraggoAudio.setMuted(lobby.muted);
    fraggoAudio.setMusicEnabled(lobby.musicEnabled);
  }, [lobby.muted, lobby.musicEnabled]);

  // Animated boot splash
  useEffect(() => {
    if (!bootVisible) return;
    let pct = 0;
    const id = window.setInterval(() => {
      pct = Math.min(100, pct + 14 + Math.random() * 12);
      setBootProgress(Math.round(pct));
      if (pct >= 100) {
        window.clearInterval(id);
        window.setTimeout(() => setBootVisible(false), 260);
      }
    }, 110);
    return () => window.clearInterval(id);
  }, [bootVisible]);

  // 1-second chest & room expiry timer tick
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Real-time WebSocket 1v1 private room subscription
  useEffect(() => {
    const unsubConn = duelNet.subscribeConnection(setDuelConnected);
    const unsubEv = duelNet.subscribe((ev) => {
      if (ev.type === 'ROOM_UPDATE') {
        setOnlineSession((prev) => (prev && prev.roomId === ev.room.roomId ? { ...prev, room: ev.room } : prev));
        if (ev.event === 'GUEST_JOINED') {
          fraggoAudio.playVictory();
          showToast(`${ev.room.guest?.name ?? 'Guest'} joined the room!`);
        } else if (ev.event === 'GUEST_READY') {
          fraggoAudio.playUiClick();
          showToast(`${ev.room.guest?.name ?? 'Guest'} is READY!`);
        } else if (ev.event === 'GUEST_UNREADY') {
          showToast(`${ev.room.guest?.name ?? 'Guest'} is not ready`);
        } else if (ev.event === 'GUEST_LEFT') {
          showToast('Guest left the room');
        } else if (ev.event === 'GUEST_DISCONNECTED') {
          showToast('Guest disconnected');
        } else if (ev.event === 'HOST_DISCONNECTED') {
          showToast('Host disconnected');
        }
        return;
      }

      if (ev.type === 'MATCH_START') {
        const cur = onlineSessionRef.current;
        if (!cur || cur.roomId !== ev.room.roomId) return;
        const isHost = cur.role === 'host';
        const myHeroId = isHost ? ev.room.host.heroId : (ev.room.guest?.heroId ?? cur.room.host.heroId);
        const oppHeroId = isHost ? (ev.room.guest?.heroId ?? 'titan') : ev.room.host.heroId;
        const oppName = isHost ? (ev.room.guest?.name ?? 'Opponent') : ev.room.host.name;
        const deck = lobbyRef.current.battleDeck;
        const squad = deck.includes(myHeroId)
          ? deck
          : [myHeroId, ...deck.filter((id) => id !== myHeroId)].slice(0, 4);

        setOnlineSession((prev) => (prev ? { ...prev, room: ev.room } : prev));
        fraggoAudio.unlock();
        fraggoAudio.playCountdown(true);
        setMatchConfig({
          mode: MatchMode.DUEL_1V1,
          playerHeroId: myHeroId,
          squadHeroIds: squad,
          duelRivalHeroId: oppHeroId,
          onlineSession: {
            roomId: ev.room.roomId,
            role: cur.role,
            opponentName: oppName,
          },
        });
        setMatchResult(null);
        setActiveModal(null);
        setPhase(GamePhase.PLAYING);
        return;
      }

      if (ev.type === 'ROOM_CLOSED') {
        const msg = ev.message || 'Room closed';
        setDuelError(msg);
        showToast(msg);
        setOnlineSession(null);
        duelNet.disconnect(true);
        return;
      }

      if (ev.type === 'ROOM_EXPIRED') {
        const msg = ev.error || ev.message || 'Room Expired';
        setDuelError(msg);
        showToast(msg);
        setOnlineSession(null);
        duelNet.disconnect(true);
        return;
      }

      if (ev.type === 'ERROR') {
        setDuelError(ev.error || 'Room error');
        showToast(ev.error || 'Room error');
      }
    });
    return () => {
      unsubConn();
      unsubEv();
    };
  }, [showToast]);

  const updateProfile = useCallback((fn: (p: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      const next = fn(prev);
      setLastSavedAtMs(saveProfile(next));
      return next;
    });
  }, []);

  const updateLobby = useCallback((fn: (l: LobbyState) => LobbyState) => {
    setLobby((prev) => {
      const next = fn(prev);
      setLastSavedAtMs(saveLobby(next));
      return next;
    });
  }, []);

  const grantChestReward = useCallback((tier: ChestTier) => {
    const roll = rollChestReward(tier);
    updateProfile((p) => ({
      ...p,
      coins: p.coins + roll.coins,
      gems: p.gems + roll.gems,
    }));
    updateLobby((l) => {
      const nextCards = { ...l.heroCards };
      for (const [hid, amt] of Object.entries(roll.cards)) {
        nextCards[hid] = (nextCards[hid] ?? 0) + amt;
      }
      return { ...l, heroCards: nextCards, gifts: l.gifts + roll.gifts };
    });
    setChestReward(roll);
    setActiveModal('CHEST_REVEAL');
    fraggoAudio.playVictory();
  }, [updateLobby, updateProfile]);

  const selectHero = useCallback((heroId: string) => {
    fraggoAudio.playSwitch();
    updateLobby((l) => ({ ...l, selectedHeroId: heroId }));
  }, [updateLobby]);

  const cycleHero = useCallback((delta: number) => {
    const idx = HEROES.findIndex((h) => h.id === lobby.selectedHeroId);
    const next = HEROES[(idx + delta + HEROES.length) % HEROES.length];
    selectHero(next.id);
  }, [lobby.selectedHeroId, selectHero]);

  const openInspector = useCallback((heroId: string) => {
    fraggoAudio.playUiClick();
    setInspectorHeroId(heroId);
    setActiveModal('HERO_INSPECTOR');
  }, []);

  const setDeckSlot = useCallback((slotIndex: number, heroId: string) => {
    fraggoAudio.playSwitch();
    updateLobby((l) => {
      const deck = [...l.battleDeck];
      const existingIdx = deck.indexOf(heroId);
      if (existingIdx !== -1 && existingIdx !== slotIndex) {
        deck[existingIdx] = deck[slotIndex];
      }
      deck[slotIndex] = heroId;
      return { ...l, battleDeck: deck };
    });
    showToast(`${heroById(heroId).name} equipped in Slot ${slotIndex + 1}`);
  }, [updateLobby, showToast]);

  const upgradeHero = useCallback((heroId: string) => {
    const lv = profile.heroLevels[heroId] ?? 1;
    const coinCost = getUpgradeCost(lv);
    const cardCost = getCardsNeededForLevel(lv);
    const cards = lobby.heroCards[heroId] ?? 0;
    if (profile.coins < coinCost) {
      showToast(`Need ${coinCost} Coins`);
      return;
    }
    if (cards < cardCost) {
      showToast(`Need ${cardCost} Cards`);
      return;
    }
    fraggoAudio.playVictory();
    updateProfile((p) => ({
      ...p,
      coins: p.coins - coinCost,
      heroLevels: { ...p.heroLevels, [heroId]: lv + 1 },
    }));
    updateLobby((l) => ({
      ...l,
      heroCards: { ...l.heroCards, [heroId]: Math.max(0, (l.heroCards[heroId] ?? 0) - cardCost) },
      seasonXp: l.seasonXp + 25,
    }));
    showToast(`${heroById(heroId).name} upgraded to LV ${lv + 1}!`);
  }, [profile, lobby.heroCards, updateProfile, updateLobby, showToast]);

  const equipOrBuySkin = useCallback((heroId: string, skinId: string) => {
    const skins = HERO_SKINS[heroId] ?? [];
    const skin = skins.find((s) => s.id === skinId);
    if (!skin) return;
    const unlocked = profile.unlockedSkins[heroId] ?? ['default'];
    if (unlocked.includes(skinId)) {
      fraggoAudio.playSwitch();
      updateProfile((p) => ({ ...p, equippedSkins: { ...p.equippedSkins, [heroId]: skinId } }));
      showToast(`Equipped ${skin.name}`);
      return;
    }
    if (skin.unlockType === 'code') {
      showToast(`Redeem code ${skin.codeName ?? ''} to unlock!`);
      setActiveModal('GIFT_CODE');
      return;
    }
    if (skin.unlockType === 'coins' && skin.cost) {
      if (profile.coins < skin.cost) {
        showToast(`Need ${skin.cost} Coins`);
        return;
      }
      updateProfile((p) => ({
        ...p,
        coins: p.coins - skin.cost!,
        unlockedSkins: { ...p.unlockedSkins, [heroId]: [...unlocked, skinId] },
        equippedSkins: { ...p.equippedSkins, [heroId]: skinId },
      }));
      fraggoAudio.playVictory();
      showToast(`Unlocked ${skin.name}!`);
    } else if (skin.unlockType === 'gems' && skin.cost) {
      if (profile.gems < skin.cost) {
        showToast(`Need ${skin.cost} Gems`);
        return;
      }
      updateProfile((p) => ({
        ...p,
        gems: p.gems - skin.cost!,
        unlockedSkins: { ...p.unlockedSkins, [heroId]: [...unlocked, skinId] },
        equippedSkins: { ...p.equippedSkins, [heroId]: skinId },
      }));
      fraggoAudio.playVictory();
      showToast(`Unlocked ${skin.name}!`);
    }
  }, [profile, updateProfile, showToast]);

  // Chest slot interaction
  const tapChestSlot = useCallback((slotIndex: number) => {
    const slot = lobby.chestSlots[slotIndex];
    if (!slot) return;
    const now = Date.now();
    if (slot.unlockEndsAtMs === null) {
      const anyUnlocking = lobby.chestSlots.some((s) => s && s.unlockEndsAtMs !== null && s.unlockEndsAtMs > now);
      if (anyUnlocking) {
        showToast('Another chest is unlocking');
        return;
      }
      fraggoAudio.playUiClick();
      updateLobby((l) => {
        const next = [...l.chestSlots];
        next[slotIndex] = { ...slot, unlockEndsAtMs: now + slot.unlockDurationSec * 1000 };
        return { ...l, chestSlots: next };
      });
      showToast(`Unlocking ${CHEST_TIER_META[slot.tier].title}`);
      return;
    }
    if (slot.unlockEndsAtMs <= now) {
      updateLobby((l) => {
        const next = [...l.chestSlots];
        next[slotIndex] = null;
        return { ...l, chestSlots: next };
      });
      grantChestReward(slot.tier);
      return;
    }
    const skipCost = CHEST_TIER_META[slot.tier].gemSkipCost;
    if (profile.gems < skipCost) {
      showToast(`Need ${skipCost} Gems to open now`);
      return;
    }
    updateProfile((p) => ({ ...p, gems: p.gems - skipCost }));
    updateLobby((l) => {
      const next = [...l.chestSlots];
      next[slotIndex] = null;
      return { ...l, chestSlots: next };
    });
    grantChestReward(slot.tier);
  }, [lobby.chestSlots, profile.gems, updateLobby, updateProfile, grantChestReward, showToast]);

  // Shop actions
  const claimFreeDailyChest = useCallback(() => {
    const today = todayKey();
    if (lobby.freeChestClaimedDate === today) {
      showToast('Already claimed today');
      return;
    }
    updateLobby((l) => ({ ...l, freeChestClaimedDate: today }));
    grantChestReward(ChestTier.WOOD);
  }, [lobby.freeChestClaimedDate, updateLobby, grantChestReward, showToast]);

  const buyChest = useCallback((tier: ChestTier, gemCost: number) => {
    if (profile.gems < gemCost) {
      showToast(`Need ${gemCost} Gems`);
      return;
    }
    updateProfile((p) => ({ ...p, gems: p.gems - gemCost }));
    grantChestReward(tier);
  }, [profile.gems, updateProfile, grantChestReward, showToast]);

  const buyDailyDeal = useCallback((dealId: string) => {
    const deal = DAILY_DEALS.find((d) => d.id === dealId);
    if (!deal || lobby.claimedDealIds.includes(dealId)) return;
    if (profile.coins < deal.costCoins) {
      showToast(`Need ${deal.costCoins} Coins`);
      return;
    }
    fraggoAudio.playVictory();
    updateProfile((p) => ({ ...p, coins: p.coins - deal.costCoins }));
    updateLobby((l) => ({
      ...l,
      claimedDealIds: [...l.claimedDealIds, dealId],
      heroCards: { ...l.heroCards, [deal.heroId]: (l.heroCards[deal.heroId] ?? 0) + deal.amount },
    }));
    showToast(`Got ${heroById(deal.heroId).name} x${deal.amount}!`);
  }, [profile.coins, lobby.claimedDealIds, updateProfile, updateLobby, showToast]);

  const exchangeGemsForCoins = useCallback((gems: number, coins: number) => {
    if (profile.gems < gems) {
      showToast(`Need ${gems} Gems`);
      return;
    }
    fraggoAudio.playVictory();
    updateProfile((p) => ({ ...p, gems: p.gems - gems, coins: p.coins + coins }));
    showToast(`+${coins} Coins!`);
  }, [profile.gems, updateProfile, showToast]);

  // Missions / Trophy / Gifts / Season / Club
  const claimMission = useCallback((id: string) => {
    const m = DAILY_MISSIONS.find((x) => x.id === id);
    if (!m || lobby.claimedMissions.includes(id)) return;
    if (m.currentValue(profile) < m.goal) return;
    fraggoAudio.playVictory();
    updateProfile((p) => ({ ...p, coins: p.coins + m.coins, gems: p.gems + m.gems }));
    updateLobby((l) => ({
      ...l,
      claimedMissions: [...l.claimedMissions, id],
      gifts: l.gifts + m.gifts,
      seasonXp: l.seasonXp + m.xp,
    }));
    showToast(`+${m.coins} Coins, +${m.gems} Gems`);
  }, [profile, lobby.claimedMissions, updateProfile, updateLobby, showToast]);

  const claimTrophyMilestone = useCallback((id: string) => {
    const m = TROPHY_ROAD.find((x) => x.id === id);
    if (!m || lobby.claimedTrophyTiers.includes(id) || profile.trophies < m.trophies) return;
    updateLobby((l) => ({
      ...l,
      claimedTrophyTiers: [...l.claimedTrophyTiers, id],
      gifts: l.gifts + (m.gifts ?? 0),
    }));
    if (m.coins || m.gems) {
      updateProfile((p) => ({ ...p, coins: p.coins + (m.coins ?? 0), gems: p.gems + (m.gems ?? 0) }));
    }
    if (m.chest) grantChestReward(m.chest);
    else { fraggoAudio.playVictory(); showToast(`Claimed ${m.label}`); }
  }, [profile.trophies, lobby.claimedTrophyTiers, updateLobby, updateProfile, grantChestReward, showToast]);

  const claimGiftsTier = useCallback((id: string) => {
    const t = GIFTS_HUNT_TIERS.find((x) => x.id === id);
    if (!t || lobby.claimedGiftsTiers.includes(id) || lobby.gifts < t.giftsRequired) return;
    updateLobby((l) => {
      const nextCards = { ...l.heroCards };
      if (t.cardHero && t.cardAmount) nextCards[t.cardHero] = (nextCards[t.cardHero] ?? 0) + t.cardAmount;
      return { ...l, claimedGiftsTiers: [...l.claimedGiftsTiers, id], heroCards: nextCards };
    });
    if (t.coins || t.gems) {
      updateProfile((p) => ({ ...p, coins: p.coins + (t.coins ?? 0), gems: p.gems + (t.gems ?? 0) }));
    }
    if (t.chest) grantChestReward(t.chest);
    else { fraggoAudio.playVictory(); showToast(`Claimed ${t.label}`); }
  }, [lobby.gifts, lobby.claimedGiftsTiers, updateLobby, updateProfile, grantChestReward, showToast]);

  const claimSeasonTier = useCallback((id: string) => {
    const t = SEASON_PASS_TIERS.find((x) => x.id === id);
    if (!t || lobby.claimedSeasonTiers.includes(id) || lobby.seasonXp < t.xpRequired) return;
    updateLobby((l) => ({
      ...l,
      claimedSeasonTiers: [...l.claimedSeasonTiers, id],
      gifts: l.gifts + (t.gifts ?? 0),
    }));
    if (t.coins || t.gems) {
      updateProfile((p) => ({ ...p, coins: p.coins + (t.coins ?? 0), gems: p.gems + (t.gems ?? 0) }));
    }
    if (t.chest) grantChestReward(t.chest);
    else { fraggoAudio.playVictory(); showToast(`Claimed ${t.label}`); }
  }, [lobby.seasonXp, lobby.claimedSeasonTiers, updateLobby, updateProfile, grantChestReward, showToast]);

  const claimClubChest = useCallback(() => {
    if (lobby.clubChestClaimed || lobby.clubChestProgress < lobby.clubChestMax) return;
    updateLobby((l) => ({ ...l, clubChestClaimed: true }));
    grantChestReward(ChestTier.GOLD);
  }, [lobby.clubChestClaimed, lobby.clubChestProgress, lobby.clubChestMax, updateLobby, grantChestReward]);

  // Lottery
  const spinLottery = useCallback((isFree: boolean): number | null => {
    const today = todayKey();
    if (isFree && lobby.lotteryFreeUsedDate === today) {
      showToast('Free spin already used today');
      return null;
    }
    if (!isFree && profile.gems < 25) {
      showToast('Need 25 Gems');
      return null;
    }
    const idx = Math.floor(Math.random() * LOTTERY_SLICES.length);
    const slice = LOTTERY_SLICES[idx];
    if (isFree) updateLobby((l) => ({ ...l, lotteryFreeUsedDate: today }));
    else updateProfile((p) => ({ ...p, gems: p.gems - 25 }));
    window.setTimeout(() => {
      updateProfile((p) => ({ ...p, coins: p.coins + slice.coins, gems: p.gems + slice.gems }));
      fraggoAudio.playVictory();
      showToast(`Won ${slice.label}!`);
    }, 3200);
    return idx;
  }, [lobby.lotteryFreeUsedDate, profile.gems, updateLobby, updateProfile, showToast]);

  // Piggy Bank
  const piggyTotal = Math.min(60, Math.max(0, profile.wins * 6 + profile.matches * 2 - lobby.piggyClaimedCount * 10));
  const claimPiggyGems = useCallback(() => {
    if (piggyTotal <= 0) {
      showToast('Win matches to fill Piggy Bank!');
      return;
    }
    fraggoAudio.playVictory();
    updateProfile((p) => ({ ...p, gems: p.gems + piggyTotal }));
    updateLobby((l) => ({ ...l, piggyClaimedCount: l.piggyClaimedCount + Math.ceil(piggyTotal / 10) }));
    showToast(`Collected +${piggyTotal} Gems!`);
  }, [piggyTotal, updateProfile, updateLobby, showToast]);

  // Gift Codes
  const redeemGiftCode = useCallback((rawCode: string): boolean => {
    const code = rawCode.trim().toUpperCase();
    const def = GIFT_CODES.find((c) => c.code === code);
    if (!def) {
      showToast('Invalid code');
      return false;
    }
    if (profile.redeemedCodes.includes(code)) {
      showToast('Code already redeemed');
      return false;
    }
    updateProfile((p) => {
      const nextUnlocked = { ...p.unlockedSkins };
      const nextEquipped = { ...p.equippedSkins };
      if (def.skinHeroId && def.skinId) {
        nextUnlocked[def.skinHeroId] = Array.from(new Set([...(nextUnlocked[def.skinHeroId] ?? ['default']), def.skinId]));
        nextEquipped[def.skinHeroId] = def.skinId;
      }
      return {
        ...p,
        coins: p.coins + (def.coins ?? 0),
        gems: p.gems + (def.gems ?? 0),
        unlockedSkins: nextUnlocked,
        equippedSkins: nextEquipped,
        redeemedCodes: [...p.redeemedCodes, code],
      };
    });
    fraggoAudio.playVictory();
    showToast(`Redeemed ${code}!`);
    return true;
  }, [profile.redeemedCodes, updateProfile, showToast]);

  // Friends
  const addFriend = useCallback((rawName: string) => {
    const name = rawName.trim().slice(0, 16);
    if (!name) return;
    if (lobby.friends.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
      showToast('Already in friends list');
      return;
    }
    fraggoAudio.playUiClick();
    updateLobby((l) => ({
      ...l,
      friends: [{ name, heroId: HEROES[Math.floor(Math.random() * HEROES.length)].id, trophies: 150 + Math.floor(Math.random() * 400), online: true }, ...l.friends],
    }));
    showToast(`Added ${name}!`);
  }, [lobby.friends, updateLobby, showToast]);

  // Real Online 1v1 Private Room actions (Express + WebSocket relay; local DB untouched)
  const clearDuelError = useCallback(() => setDuelError(''), []);

  const createOnlineRoom = useCallback(async (password: string, heroId: string) => {
    if (duelBusy) return;
    setDuelBusy(true);
    setDuelError('');
    try {
      const session = await duelNet.createRoom({
        password: password.trim(),
        playerName: lobby.playerName,
        heroId,
      });
      setOnlineSession(session);
      setDuelSelectedHero(heroId);
      fraggoAudio.playUiClick();
      showToast(`Room ${session.roomId} created`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create room';
      setDuelError(msg);
      showToast(msg);
    } finally {
      setDuelBusy(false);
    }
  }, [duelBusy, lobby.playerName, showToast]);

  const joinOnlineRoom = useCallback(async (roomId: string, password: string, heroId: string) => {
    if (duelBusy) return;
    setDuelBusy(true);
    setDuelError('');
    try {
      const session = await duelNet.joinRoom({
        roomId: roomId.trim(),
        password: password.trim(),
        playerName: lobby.playerName,
        heroId,
      });
      setOnlineSession(session);
      setDuelSelectedHero(heroId);
      fraggoAudio.playSwitch();
      showToast(`Joined Room ${session.roomId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to join room';
      setDuelError(msg);
      showToast(msg);
    } finally {
      setDuelBusy(false);
    }
  }, [duelBusy, lobby.playerName, showToast]);

  const setDuelHeroLive = useCallback((heroId: string) => {
    setDuelSelectedHero(heroId);
    fraggoAudio.playSwitch();
    if (onlineSessionRef.current) {
      duelNet.setHero(heroId);
    }
  }, []);

  const setDuelReady = useCallback(() => {
    const cur = onlineSessionRef.current;
    if (!cur || cur.role !== 'guest' || !cur.room.guest) return;
    fraggoAudio.playUiClick();
    duelNet.setReady(!cur.room.guest.ready);
  }, []);

  const startOnlineDuel = useCallback(() => {
    const cur = onlineSessionRef.current;
    if (!cur || cur.role !== 'host') return;
    if (!cur.room.guest || !cur.room.guest.connected) {
      setDuelError('Wait for a guest to join');
      return;
    }
    if (!cur.room.guest.ready) {
      setDuelError('Guest must press READY first');
      return;
    }
    setDuelError('');
    fraggoAudio.unlock();
    duelNet.startMatch();
  }, []);

  const leaveOnlineRoom = useCallback(() => {
    duelNet.leaveRoom();
    setOnlineSession(null);
    setDuelError('');
    fraggoAudio.playUiClick();
  }, []);

  const startMatch = useCallback((mode: MatchMode, duelHeroId?: string, rivalHeroId?: string) => {
    fraggoAudio.unlock();
    fraggoAudio.playSwitch();
    const leadId = duelHeroId ?? lobby.selectedHeroId;
    const squad = lobby.battleDeck.includes(leadId)
      ? lobby.battleDeck
      : [leadId, ...lobby.battleDeck.filter((id) => id !== leadId)].slice(0, 4);
    const rival = rivalHeroId ?? HEROES.filter((h) => h.id !== leadId)[Math.floor(Math.random() * (HEROES.length - 1))].id;
    setMatchConfig({
      mode,
      playerHeroId: leadId,
      squadHeroIds: squad,
      duelRivalHeroId: mode === MatchMode.DUEL_1V1 ? rival : undefined,
    });
    setMatchResult(null);
    setActiveModal(null);
    setPhase(GamePhase.PLAYING);
  }, [lobby.selectedHeroId, lobby.battleDeck]);

  const handleMatchFinished = useCallback((res: ArenaMatchResult) => {
    setMatchResult(res);
    setPhase(res.victory ? GamePhase.VICTORY : GamePhase.DEFEAT);
    if (res.victory) fraggoAudio.playVictory();
    else fraggoAudio.playDefeat();

    updateProfile((p) => ({
      ...p,
      coins: p.coins + res.rewardCoins,
      gems: p.gems + res.rewardGems,
      trophies: Math.max(0, p.trophies + res.rewardTrophies),
      matches: p.matches + 1,
      wins: p.wins + (res.victory ? 1 : 0),
      totalElims: p.totalElims + res.playerKills,
      bestScore: Math.max(p.bestScore, res.blueScore),
    }));

    updateLobby((l) => {
      const nextSlots = [...l.chestSlots];
      if (res.chestEarned) {
        const emptyIdx = nextSlots.findIndex((s) => s === null);
        if (emptyIdx !== -1) {
          nextSlots[emptyIdx] = {
            slotIndex: emptyIdx,
            id: `chest_${Date.now()}_${emptyIdx}`,
            tier: res.chestEarned,
            unlockDurationSec: CHEST_TIER_META[res.chestEarned].unlockSec,
            unlockEndsAtMs: null,
          } as ChestSlot;
        }
      }
      return {
        ...l,
        gifts: l.gifts + res.giftsEarned,
        seasonXp: l.seasonXp + res.rewardXp,
        clubChestProgress: Math.min(l.clubChestMax, l.clubChestProgress + (res.victory ? 4 : 1)),
        chestSlots: nextSlots,
      };
    });

    const rec: MatchHistoryRecord = {
      id: Date.now(),
      mode: matchConfig?.mode ?? MatchMode.CLASSIC,
      heroId: matchConfig?.playerHeroId ?? lobby.selectedHeroId,
      victory: res.victory,
      blueScore: res.blueScore,
      redScore: res.redScore,
      kills: res.playerKills,
      deaths: res.playerDeaths,
      damage: res.playerDamage,
      coinsEarned: res.rewardCoins,
      gemsEarned: res.rewardGems,
      trophiesDelta: res.rewardTrophies,
      playedAtMs: Date.now(),
    };
    setMatchHistory((prev) => {
      const next = [rec, ...prev].slice(0, 30);
      saveMatchHistory(next);
      return next;
    });
  }, [matchConfig, lobby.selectedHeroId, updateProfile, updateLobby]);

  const returnToLobby = useCallback(() => {
    fraggoAudio.playUiClick();
    if (matchConfig?.onlineSession) {
      duelNet.leaveRoom();
      setOnlineSession(null);
    }
    setPhase(GamePhase.TITLE);
    setMatchConfig(null);
    setMatchResult(null);
  }, [matchConfig]);

  const setSetting = useCallback(<K extends keyof LobbyState>(key: K, value: LobbyState[K]) => {
    updateLobby((l) => ({ ...l, [key]: value }));
  }, [updateLobby]);

  const saveNow = useCallback(() => {
    fraggoAudio.playUiClick();
    const ts = saveProfile(profile);
    saveLobby(lobby);
    setLastSavedAtMs(ts);
    showToast('Progress saved locally');
  }, [profile, lobby, showToast]);

  const resetSave = useCallback(() => {
    const r = resetAllProgress();
    setProfile(r.profile);
    setLobby(r.lobby);
    setMatchHistory([]);
    setLastSavedAtMs(r.lastSavedAtMs);
    setActiveModal(null);
    showToast('Save reset to defaults');
  }, [showToast]);

  return {
    bootProgress,
    bootVisible,
    skipBoot: () => setBootVisible(false),
    profile,
    lobby,
    matchHistory,
    lastSavedAtMs,
    activeTab,
    setActiveTab,
    activeModal,
    setActiveModal,
    inspectorHeroId,
    openInspector,
    chestReward,
    toast,
    showToast,
    nowMs,
    selectedMode,
    setSelectedMode,
    phase,
    setPhase,
    matchConfig,
    matchResult,
    onlineSession,
    duelConnected,
    duelBusy,
    duelError,
    duelSelectedHero,
    setDuelSelectedHero,
    clearDuelError,
    selectHero,
    cycleHero,
    setDeckSlot,
    upgradeHero,
    equipOrBuySkin,
    tapChestSlot,
    claimFreeDailyChest,
    buyChest,
    buyDailyDeal,
    exchangeGemsForCoins,
    claimMission,
    claimTrophyMilestone,
    claimGiftsTier,
    claimSeasonTier,
    claimClubChest,
    spinLottery,
    piggyTotal,
    claimPiggyGems,
    redeemGiftCode,
    addFriend,
    createOnlineRoom,
    joinOnlineRoom,
    setDuelHeroLive,
    setDuelReady,
    startOnlineDuel,
    leaveOnlineRoom,
    startMatch,
    handleMatchFinished,
    returnToLobby,
    setSetting,
    saveNow,
    resetSave,
    clubMembers: CLUB_MEMBERS,
    toggleCameraMode: () => setSetting('cameraMode', lobby.cameraMode === CameraMode.THIRD ? CameraMode.FIRST : CameraMode.THIRD),
    setGraphicsQuality: (q: GraphicsQuality) => setSetting('graphicsQuality', q),
    setLightingPreset: (p: LightingPreset) => setSetting('lightingPreset', p),
  };
}
