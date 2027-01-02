import React, { useEffect, useState } from 'react';
import {
  ActiveMatchConfig,
  ArenaMatchResult,
  CHEST_TIERS,
  ChestRewardRoll,
  ChestSlot,
  ChestTier,
  DAILY_DEALS,
  DAILY_MISSIONS,
  GIFT_CODES,
  GIFTS_HUNT_TIERS,
  HEROES,
  HERO_SKINS,
  LobbyNavTab,
  LobbyState,
  MatchHistoryRecord,
  MatchMode,
  PlayerProfile,
  SEASON_PASS_TIERS,
  TROPHY_ROAD,
  getCardsNeededForLevel,
  getUpgradeCost,
  rollChestReward,
  todayKey,
} from './data/fraggoModels';
import {
  loadInitialSnapshot,
  recordMatchHistory,
  resetAllProgress,
  saveLobby,
  saveProfile,
} from './data/storage';
import { fraggoAudio } from './audio/fraggoAudio';
import { LobbyScreen } from './components/LobbyScreen';
import {
  ClubPanel,
  DeckPanel,
  EventsPanel,
  HeroesPanel,
  ProfilePanel,
  ShopPanel,
} from './components/LobbySubTabs';
import {
  GiftsHuntModal,
  HeroInspectorModal,
  LotteryModal,
  MissionsModal,
  ModalShell,
  ModesModal,
  SettingsModal,
  TrophyRoadModal,
} from './components/LobbyModals';
import { DuelRoomModal } from './components/DuelRoomModal';
import { BoxOpeningModal } from './components/BoxOpeningModal';
import { FirstLoadSplashOverlay, PreMatchLoadingOverlay } from './components/LoadingScreens';
import { MatchScreen } from './components/MatchScreen';
import { BoxGraphic, FragButton, OutlinedFragText } from './components/FragPrimitives';
import { OfflineIndicator } from './components/OfflineIndicator';

type AppScreen = 'LOBBY' | 'MATCH';

export default function App() {
  const [init] = useState(() => loadInitialSnapshot());
  const [profile, setProfile] = useState<PlayerProfile>(init.profile);
  const [lobby, setLobby] = useState<LobbyState>(init.lobby);
  const [matchHistory, setMatchHistory] = useState<MatchHistoryRecord[]>(init.matchHistory);

  const [bootSplash, setBootSplash] = useState(true);
  const [screen, setScreen] = useState<AppScreen>('LOBBY');
  const [activeTab, setActiveTab] = useState<LobbyNavTab>('HOME');
  const [selectedMode, setSelectedMode] = useState<MatchMode>('CLASSIC');
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [inspectHeroId, setInspectHeroId] = useState<string | null>(null);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [openingReward, setOpeningReward] = useState<ChestRewardRoll | null>(null);
  const [pendingMatch, setPendingMatch] = useState<{ config: ActiveMatchConfig; secLeft: number } | null>(null);
  const [activeMatch, setActiveMatch] = useState<ActiveMatchConfig | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toast, setToast] = useState<string | null>(null);
  const [lastEarnedSlotIdx, setLastEarnedSlotIdx] = useState<number | null>(null);

  // Sync audio mute state
  useEffect(() => {
    fraggoAudio.muted = lobby.muted;
  }, [lobby.muted]);

  // Boot splash auto-dismiss
  useEffect(() => {
    const t = window.setTimeout(() => setBootSplash(false), 1850);
    return () => window.clearTimeout(t);
  }, []);

  // 1-second clock tick for chest countdowns
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // 4-second pre-match loader countdown
  useEffect(() => {
    if (!pendingMatch) return;
    const id = window.setInterval(() => {
      setPendingMatch((prev) => {
        if (!prev) return null;
        if (prev.secLeft <= 0.2) {
          setActiveMatch(prev.config);
          setScreen('MATCH');
          return null;
        }
        return { ...prev, secLeft: prev.secLeft - 0.15 };
      });
    }, 150);
    return () => window.clearInterval(id);
  }, [pendingMatch]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  const commitProfile = (next: PlayerProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const commitLobby = (next: LobbyState) => {
    setLobby(next);
    saveLobby(next);
  };

  const grantBoxAndOpen = (tier: ChestTier) => {
    const roll = rollChestReward(tier);
    setOpeningReward(roll);
  };

  const applyOpeningReward = () => {
    if (!openingReward) return;
    const r = openingReward;
    const nextCards = { ...lobby.heroCards };
    for (const c of r.cards) {
      nextCards[c.heroId] = (nextCards[c.heroId] ?? 0) + c.amount;
    }
    commitProfile({
      ...profile,
      coins: profile.coins + r.coins,
      gems: profile.gems + r.gems,
    });
    commitLobby({
      ...lobby,
      heroCards: nextCards,
      gifts: lobby.gifts + r.gifts,
    });
    setOpeningReward(null);
    showToast(`Collected +${r.coins} Coins, +${r.gems} Gems & Hero Cards!`);
  };

  const handleChestSlotClick = (slotIdx: number) => {
    const slot = lobby.chestSlots[slotIdx];
    if (!slot) return;
    const isReady = slot.unlockEndsAtMs !== null && slot.unlockEndsAtMs <= Date.now();
    if (isReady) {
      // Clear slot and launch dramatic box opening animation!
      const nextSlots = [...lobby.chestSlots];
      nextSlots[slotIdx] = null;
      commitLobby({ ...lobby, chestSlots: nextSlots });
      grantBoxAndOpen(slot.tier);
    } else {
      setSelectedSlotIdx(slotIdx);
    }
  };

  const handleStartBoxTimer = (slotIdx: number) => {
    const slot = lobby.chestSlots[slotIdx];
    if (!slot) return;
    const cfg = CHEST_TIERS[slot.tier];
    const nextSlots = [...lobby.chestSlots];
    nextSlots[slotIdx] = {
      ...slot,
      unlockEndsAtMs: Date.now() + cfg.unlockSec * 1000,
    };
    commitLobby({ ...lobby, chestSlots: nextSlots });
    setSelectedSlotIdx(null);
    showToast(`${cfg.title} unlock started (${cfg.unlockLabel})!`);
  };

  const handleGemSkipBox = (slotIdx: number) => {
    const slot = lobby.chestSlots[slotIdx];
    if (!slot) return;
    const cfg = CHEST_TIERS[slot.tier];
    if (profile.gems < cfg.gemSkipCost) {
      showToast(`Need ${cfg.gemSkipCost} Gems to open now.`);
      return;
    }
    const nextSlots = [...lobby.chestSlots];
    nextSlots[slotIdx] = null;
    commitProfile({ ...profile, gems: profile.gems - cfg.gemSkipCost });
    commitLobby({ ...lobby, chestSlots: nextSlots });
    setSelectedSlotIdx(null);
    grantBoxAndOpen(slot.tier);
  };

  const enqueueMatch = (mode: MatchMode, heroId?: string, rivalHeroId?: string) => {
    const lead = heroId || lobby.selectedHeroId;
    const config: ActiveMatchConfig = {
      mode,
      playerHeroId: lead,
      squadHeroIds: lobby.battleDeck.includes(lead) ? lobby.battleDeck : [lead, ...lobby.battleDeck.slice(0, 3)],
      duelRivalHeroId: rivalHeroId,
    };
    setActiveModal(null);
    setPendingMatch({ config, secLeft: 3.6 });
  };

  const handleMatchFinished = (res: ArenaMatchResult) => {
    if (!activeMatch) return;
    const isPractice = activeMatch.mode === 'PRACTICE';
    const nextStreak = res.newWinStreak ?? profile.winStreak;

    // Place earned win-streak box into first open chest slot
    let placedSlot: number | null = null;
    const nextSlots = [...lobby.chestSlots];
    if (!isPractice && res.chestEarned) {
      const emptyIdx = nextSlots.findIndex((s) => s === null);
      const targetIdx = emptyIdx !== -1 ? emptyIdx : -1;
      if (targetIdx !== -1) {
        const cfg = CHEST_TIERS[res.chestEarned];
        nextSlots[targetIdx] = {
          slotIndex: targetIdx,
          id: `box_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          tier: res.chestEarned,
          unlockDurationSec: cfg.unlockSec,
          unlockEndsAtMs: null,
        };
        placedSlot = targetIdx;
      }
    }
    setLastEarnedSlotIdx(placedSlot);

    if (!isPractice) {
      commitProfile({
        ...profile,
        coins: profile.coins + res.rewardCoins,
        gems: profile.gems + res.rewardGems,
        trophies: Math.max(0, profile.trophies + res.rewardTrophies),
        bestScore: Math.max(profile.bestScore, res.blueScore),
        wins: profile.wins + (res.victory ? 1 : 0),
        winStreak: nextStreak,
        matches: profile.matches + 1,
        totalElims: profile.totalElims + res.playerKills,
      });
      commitLobby({
        ...lobby,
        chestSlots: nextSlots,
        gifts: lobby.gifts + res.giftsEarned,
        seasonXp: lobby.seasonXp + res.rewardXp,
        clubChestProgress: Math.min(lobby.clubChestMax, lobby.clubChestProgress + (res.victory ? 1 : 0)),
      });
      const updatedHist = recordMatchHistory({
        id: Date.now(),
        mode: activeMatch.mode,
        heroId: activeMatch.playerHeroId,
        victory: res.victory,
        blueScore: res.blueScore,
        redScore: res.redScore,
        kills: res.playerKills,
        deaths: res.playerDeaths,
        damage: res.playerDamage,
        coinsEarned: res.rewardCoins,
        gemsEarned: res.rewardGems,
        trophiesDelta: res.rewardTrophies,
        chestEarned: res.chestEarned,
        playedAtMs: Date.now(),
      });
      setMatchHistory(updatedHist);
    }
  };

  const handleOpenEarnedBoxFromResult = () => {
    setScreen('LOBBY');
    setActiveMatch(null);
    if (lastEarnedSlotIdx !== null && lobby.chestSlots[lastEarnedSlotIdx]) {
      setSelectedSlotIdx(lastEarnedSlotIdx);
    }
  };

  const cycleHero = (dir: -1 | 1) => {
    const idx = HEROES.findIndex((h) => h.id === lobby.selectedHeroId);
    const next = HEROES[(idx + dir + HEROES.length) % HEROES.length];
    commitLobby({ ...lobby, selectedHeroId: next.id });
    fraggoAudio.playUiClick();
  };

  const subTabContent =
    activeTab === 'SHOP' ? (
      <ShopPanel
        profile={profile}
        lobby={lobby}
        onInspectHero={(id) => setInspectHeroId(id)}
        onBuyBox={(tier, currency, cost) => {
          if (currency === 'coins' && profile.coins < cost) return showToast('Not enough Coins.');
          if (currency === 'gems' && profile.gems < cost) return showToast('Not enough Gems.');
          commitProfile({
            ...profile,
            coins: currency === 'coins' ? profile.coins - cost : profile.coins,
            gems: currency === 'gems' ? profile.gems - cost : profile.gems,
          });
          grantBoxAndOpen(tier);
        }}
        onClaimFreeBox={() => {
          commitLobby({ ...lobby, freeChestClaimedDate: todayKey() });
          grantBoxAndOpen('COMMON');
        }}
        onClaimDailyCrate={() => {
          commitProfile({
            ...profile,
            dailyClaimedDate: todayKey(),
            coins: profile.coins + 120,
            gems: profile.gems + 10,
          });
          showToast('Claimed +120 Coins & +10 Gems!');
        }}
        onBuyDeal={(dealId) => {
          const deal = DAILY_DEALS.find((d) => d.id === dealId);
          if (!deal || profile.coins < deal.costCoins) return;
          commitProfile({ ...profile, coins: profile.coins - deal.costCoins });
          commitLobby({
            ...lobby,
            heroCards: { ...lobby.heroCards, [deal.heroId]: (lobby.heroCards[deal.heroId] ?? 0) + deal.amount },
            claimedDealIds: [...lobby.claimedDealIds, dealId],
          });
          showToast(`Bought ×${deal.amount} cards!`);
        }}
        onExchangeGems={(gems, coins) => {
          if (profile.gems < gems) return;
          commitProfile({ ...profile, gems: profile.gems - gems, coins: profile.coins + coins });
          showToast(`Exchanged ◆${gems} for ●${coins} Coins!`);
        }}
      />
    ) : activeTab === 'DECK' ? (
      <DeckPanel
        profile={profile}
        lobby={lobby}
        onInspectHero={(id) => setInspectHeroId(id)}
        onToggleDeckHero={(pair) => {
          const [oldId, newId] = pair.split('::');
          const nextDeck = lobby.battleDeck.map((id) => (id === oldId ? newId : id));
          commitLobby({ ...lobby, battleDeck: nextDeck });
          showToast('Battle Deck updated!');
        }}
      />
    ) : activeTab === 'HEROES' ? (
      <HeroesPanel profile={profile} lobby={lobby} onInspectHero={(id) => setInspectHeroId(id)} />
    ) : activeTab === 'EVENTS' ? (
      <EventsPanel profile={profile} lobby={lobby} onOpenModal={(m) => setActiveModal(m)} />
    ) : activeTab === 'CLUB' ? (
      <ClubPanel
        lobby={lobby}
        onClaimClubChest={() => {
          commitLobby({ ...lobby, clubChestClaimed: true });
          grantBoxAndOpen('RARE');
        }}
      />
    ) : activeTab === 'PROFILE' ? (
      <ProfilePanel
        profile={profile}
        lobby={lobby}
        onSaveName={(name) => {
          const clean = name.trim().slice(0, 16) || 'Pilot';
          commitLobby({ ...lobby, playerName: clean });
          showToast(`Name updated to ${clean}`);
        }}
        onOpenSettings={() => setActiveModal('SETTINGS')}
      />
    ) : null;

  const selectedSlot: ChestSlot | null =
    selectedSlotIdx !== null ? lobby.chestSlots[selectedSlotIdx] : null;

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#061028] relative">
      {screen === 'LOBBY' ? (
        <LobbyScreen
          profile={profile}
          lobby={lobby}
          activeTab={activeTab}
          selectedMode={selectedMode}
          nowMs={nowMs}
          subTabContent={subTabContent}
          onChangeTab={(tab) => {
            fraggoAudio.playUiClick();
            setActiveTab(tab);
          }}
          onCycleHero={cycleHero}
          onInspectHero={(id) => setInspectHeroId(id)}
          onOpenModal={(m) => {
            fraggoAudio.playUiClick();
            setActiveModal(m);
          }}
          onChestSlotClick={handleChestSlotClick}
          onPlay={() => {
            fraggoAudio.playUiClick();
            if (selectedMode === 'DUEL_1V1') {
              setActiveModal('DUEL');
            } else {
              enqueueMatch(selectedMode);
            }
          }}
        />
      ) : (
        activeMatch && (
          <MatchScreen
            config={activeMatch}
            profile={profile}
            playerName={lobby.playerName}
            cameraMode={lobby.cameraMode}
            sensitivity={lobby.sensitivity}
            autoFire={lobby.autoFire}
            onToggleCamera={() =>
              commitLobby({ ...lobby, cameraMode: lobby.cameraMode === 'THIRD' ? 'FIRST' : 'THIRD' })
            }
            onMatchFinished={handleMatchFinished}
            onExitToLobby={() => {
              setScreen('LOBBY');
              setActiveMatch(null);
            }}
            onOpenEarnedBox={handleOpenEarnedBoxFromResult}
            onPlayAgain={() => {
              setScreen('LOBBY');
              enqueueMatch(activeMatch.mode, activeMatch.playerHeroId, activeMatch.duelRivalHeroId);
            }}
          />
        )
      )}

      {/* Modals */}
      {activeModal === 'MODES' && (
        <ModesModal
          selectedMode={selectedMode}
          onSelect={(m) => setSelectedMode(m)}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'DUEL' && (
        <DuelRoomModal
          playerName={lobby.playerName}
          initialHeroId={lobby.selectedHeroId}
          onClose={() => setActiveModal(null)}
          onToast={showToast}
          onStartDuel={(pHero, rHero) => enqueueMatch('DUEL_1V1', pHero, rHero)}
        />
      )}
      {activeModal === 'MISSIONS' && (
        <MissionsModal
          profile={profile}
          lobby={lobby}
          onClose={() => setActiveModal(null)}
          onClaimMission={(id) => {
            const m = DAILY_MISSIONS.find((x) => x.id === id);
            if (!m) return;
            commitProfile({ ...profile, coins: profile.coins + m.coins, gems: profile.gems + m.gems });
            commitLobby({
              ...lobby,
              gifts: lobby.gifts + m.gifts,
              seasonXp: lobby.seasonXp + m.xp,
              claimedMissions: [...lobby.claimedMissions, id],
            });
            showToast(`Quest claimed: +${m.coins} Coins!`);
          }}
          onClaimSeasonTier={(id) => {
            const t = SEASON_PASS_TIERS.find((x) => x.id === id);
            if (!t) return;
            commitProfile({
              ...profile,
              coins: profile.coins + (t.coins ?? 0),
              gems: profile.gems + (t.gems ?? 0),
            });
            commitLobby({
              ...lobby,
              gifts: lobby.gifts + (t.gifts ?? 0),
              claimedSeasonTiers: [...lobby.claimedSeasonTiers, id],
            });
            if (t.chest) grantBoxAndOpen(t.chest);
            else showToast(`Claimed ${t.label}!`);
          }}
        />
      )}
      {activeModal === 'TROPHY_ROAD' && (
        <TrophyRoadModal
          profile={profile}
          lobby={lobby}
          onClose={() => setActiveModal(null)}
          onClaim={(id) => {
            const m = TROPHY_ROAD.find((x) => x.id === id);
            if (!m) return;
            commitProfile({
              ...profile,
              coins: profile.coins + (m.coins ?? 0),
              gems: profile.gems + (m.gems ?? 0),
            });
            commitLobby({
              ...lobby,
              gifts: lobby.gifts + (m.gifts ?? 0),
              claimedTrophyTiers: [...lobby.claimedTrophyTiers, id],
            });
            if (m.chest) grantBoxAndOpen(m.chest);
            else showToast(`Claimed ${m.label}!`);
          }}
        />
      )}
      {activeModal === 'GIFTS_HUNT' && (
        <GiftsHuntModal
          lobby={lobby}
          onClose={() => setActiveModal(null)}
          onClaim={(id) => {
            const g = GIFTS_HUNT_TIERS.find((x) => x.id === id);
            if (!g) return;
            commitProfile({
              ...profile,
              coins: profile.coins + (g.coins ?? 0),
              gems: profile.gems + (g.gems ?? 0),
            });
            const nextCards = { ...lobby.heroCards };
            if (g.cardHero && g.cardAmount) {
              nextCards[g.cardHero] = (nextCards[g.cardHero] ?? 0) + g.cardAmount;
            }
            commitLobby({
              ...lobby,
              heroCards: nextCards,
              claimedGiftsTiers: [...lobby.claimedGiftsTiers, id],
            });
            if (g.chest) grantBoxAndOpen(g.chest);
            else showToast(`Claimed ${g.label}!`);
          }}
        />
      )}
      {activeModal === 'LOTTERY' && (
        <LotteryModal
          profile={profile}
          lobby={lobby}
          onClose={() => setActiveModal(null)}
          onSpinReward={(coins, gems, isFree) => {
            commitProfile({
              ...profile,
              coins: profile.coins + coins,
              gems: profile.gems + gems - (isFree ? 0 : 10),
            });
            if (isFree) commitLobby({ ...lobby, lotteryFreeUsedDate: todayKey() });
            showToast(`Lucky Spin Won: ${coins > 0 ? `+${coins} Coins` : `+${gems} Gems`}!`);
          }}
        />
      )}
      {activeModal === 'SETTINGS' && (
        <SettingsModal
          lobby={lobby}
          profile={profile}
          matchHistory={matchHistory}
          onClose={() => setActiveModal(null)}
          onToggleMute={() => commitLobby({ ...lobby, muted: !lobby.muted })}
          onToggleAutoFire={() => commitLobby({ ...lobby, autoFire: !lobby.autoFire })}
          onChangeCamera={(m) => commitLobby({ ...lobby, cameraMode: m })}
          onChangeSensitivity={(v) => commitLobby({ ...lobby, sensitivity: v })}
          onRedeemCode={(raw) => {
            const def = GIFT_CODES.find((g) => g.code === raw.toUpperCase());
            if (!def) return showToast('Invalid gift code.');
            if (profile.redeemedCodes.includes(def.code)) return showToast('Code already redeemed.');
            const nextUnlocked = { ...profile.unlockedSkins };
            if (def.skinHeroId && def.skinId) {
              nextUnlocked[def.skinHeroId] = Array.from(new Set([...(nextUnlocked[def.skinHeroId] ?? ['default']), def.skinId]));
            }
            commitProfile({
              ...profile,
              coins: profile.coins + def.coins,
              gems: profile.gems + def.gems,
              unlockedSkins: nextUnlocked,
              redeemedCodes: [...profile.redeemedCodes, def.code],
            });
            showToast(`Redeemed ${def.code}: ${def.label}`);
          }}
          onResetProgress={() => {
            const res = resetAllProgress();
            setProfile(res.profile);
            setLobby(res.lobby);
            setMatchHistory([]);
            showToast('Progress reset.');
          }}
        />
      )}

      {/* Hero Inspector Modal */}
      {inspectHeroId && (
        <HeroInspectorModal
          heroId={inspectHeroId}
          profile={profile}
          lobby={lobby}
          onClose={() => setInspectHeroId(null)}
          onUpgrade={(hId) => {
            const lvl = profile.heroLevels[hId] ?? 1;
            const need = getCardsNeededForLevel(lvl);
            const cost = getUpgradeCost(lvl);
            if ((lobby.heroCards[hId] ?? 0) < need || profile.coins < cost) return;
            commitProfile({
              ...profile,
              coins: profile.coins - cost,
              heroLevels: { ...profile.heroLevels, [hId]: lvl + 1 },
            });
            commitLobby({
              ...lobby,
              heroCards: { ...lobby.heroCards, [hId]: (lobby.heroCards[hId] ?? 0) - need },
            });
            fraggoAudio.playVictory();
            showToast(`Upgraded to LV.${lvl + 1}!`);
          }}
          onSelectAsLead={(hId) => {
            commitLobby({ ...lobby, selectedHeroId: hId });
            setInspectHeroId(null);
          }}
          onSkinAction={(hId, skinId) => {
            const skin = (HERO_SKINS[hId] ?? []).find((s) => s.id === skinId);
            if (!skin) return;
            const unlocked = profile.unlockedSkins[hId] ?? ['default'];
            if (unlocked.includes(skinId)) {
              commitProfile({ ...profile, equippedSkins: { ...profile.equippedSkins, [hId]: skinId } });
              return showToast(`Equipped ${skin.name}`);
            }
            if (skin.unlockType === 'coins' && skin.cost && profile.coins >= skin.cost) {
              commitProfile({
                ...profile,
                coins: profile.coins - skin.cost,
                unlockedSkins: { ...profile.unlockedSkins, [hId]: [...unlocked, skinId] },
                equippedSkins: { ...profile.equippedSkins, [hId]: skinId },
              });
              showToast(`Unlocked ${skin.name}!`);
            } else if (skin.unlockType === 'gems' && skin.cost && profile.gems >= skin.cost) {
              commitProfile({
                ...profile,
                gems: profile.gems - skin.cost,
                unlockedSkins: { ...profile.unlockedSkins, [hId]: [...unlocked, skinId] },
                equippedSkins: { ...profile.equippedSkins, [hId]: skinId },
              });
              showToast(`Unlocked ${skin.name}!`);
            } else if (skin.unlockType === 'code') {
              showToast(`Redeem code ${skin.codeName} in Settings!`);
            } else {
              showToast('Not enough currency.');
            }
          }}
        />
      )}

      {/* Selected Chest Slot Modal (Start 3H/6H/12H timer OR Open now with Gems) */}
      {selectedSlot && selectedSlotIdx !== null && (
        <ModalShell
          title={CHEST_TIERS[selectedSlot.tier].title}
          subtitle={`Open Time: ${CHEST_TIERS[selectedSlot.tier].unlockLabel} · ${CHEST_TIERS[selectedSlot.tier].dropSummary}`}
          accent={CHEST_TIERS[selectedSlot.tier].glowHex}
          onClose={() => setSelectedSlotIdx(null)}
        >
          <div className="flex flex-col items-center text-center gap-4">
            <BoxGraphic tier={selectedSlot.tier} size={120} glowing />
            <div className="space-y-1 text-xs text-white/80">
              <div>
                <strong>Coins Drop:</strong> {CHEST_TIERS[selectedSlot.tier].coinsMin} –{' '}
                {CHEST_TIERS[selectedSlot.tier].coinsMax}
              </div>
              <div>
                <strong>Card Pool:</strong> {CHEST_TIERS[selectedSlot.tier].rarityLabel} Hero Cards
              </div>
              <div>
                <strong>Earned On:</strong>{' '}
                {CHEST_TIERS[selectedSlot.tier].winStreakRequired === 1
                  ? '1 Match Win'
                  : `${CHEST_TIERS[selectedSlot.tier].winStreakRequired} Wins in a Row`}
              </div>
            </div>

            <div className="flex gap-3 w-full">
              {selectedSlot.unlockEndsAtMs === null && (
                <FragButton
                  variant="cyan"
                  onClick={() => handleStartBoxTimer(selectedSlotIdx)}
                  className="flex-1"
                >
                  Start {CHEST_TIERS[selectedSlot.tier].unlockLabel} Timer
                </FragButton>
              )}
              <FragButton
                variant="gold"
                shimmer
                disabled={profile.gems < CHEST_TIERS[selectedSlot.tier].gemSkipCost}
                onClick={() => handleGemSkipBox(selectedSlotIdx)}
                className="flex-1"
              >
                Open Now ◆ {CHEST_TIERS[selectedSlot.tier].gemSkipCost}
              </FragButton>
            </div>
          </div>
        </ModalShell>
      )}

      {/* Dramatic Video-Style Animated Box Opening Overlay */}
      {openingReward && (
        <BoxOpeningModal reward={openingReward} onCollect={applyOpeningReward} />
      )}

      {/* Pre-Match 4s Loading Screen */}
      {pendingMatch && (
        <PreMatchLoadingOverlay
          mode={pendingMatch.config.mode}
          squadHeroIds={pendingMatch.config.squadHeroIds}
          playerHeroId={pendingMatch.config.playerHeroId}
          duelRivalHeroId={pendingMatch.config.duelRivalHeroId}
          secondsLeft={pendingMatch.secLeft}
          onCancel={() => setPendingMatch(null)}
        />
      )}

      {/* Boot Splash */}
      {bootSplash && <FirstLoadSplashOverlay onSkip={() => setBootSplash(false)} />}

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-[80] px-5 py-2 rounded-xl bg-[#061028]/95 border-2 border-[#FFD426] shadow-2xl">
          <OutlinedFragText className="text-base text-[#FFD426]">{toast}</OutlinedFragText>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
