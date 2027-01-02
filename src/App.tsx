import React, { useEffect } from 'react';
import { GamePhase, LobbyNavTab, MatchMode } from './data/fraggoModels';
import { DuelRoomModal } from './components/DuelRoomModal';
import { OutlinedText } from './components/FragComponents';
import { FraggoLobbyScreen } from './components/FraggoLobbyScreen';
import { LobbyModalsHost } from './components/LobbyModals';
import { FraggoMatchScreen } from './components/FraggoMatchScreen';
import { ClubPanel, DeckPanel, EventsPanel, HeroesPanel, ProfilePanel, ShopPanel } from './components/LobbySubTabs';
import { useFraggoStore } from './state/useFraggoStore';

export function App() {
  const s = useFraggoStore();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && s.phase === GamePhase.TITLE) {
        if (s.activeModal) s.setActiveModal(null);
        else if (s.activeTab !== LobbyNavTab.HOME) s.setActiveTab(LobbyNavTab.HOME);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s.phase, s.activeModal, s.activeTab, s.setActiveModal, s.setActiveTab]);

  const subTabProps = {
    profile: s.profile,
    lobby: s.lobby,
    onClose: () => s.setActiveTab(LobbyNavTab.HOME),
    onSelectHero: s.selectHero,
    onOpenInspector: s.openInspector,
    onSetDeckSlot: s.setDeckSlot,
    onClaimFreeChest: s.claimFreeDailyChest,
    onBuyChest: s.buyChest,
    onBuyDeal: s.buyDailyDeal,
    onExchangeCoins: s.exchangeGemsForCoins,
    onClaimClubChest: s.claimClubChest,
    onRenamePlayer: (name: string) => {
      const cleaned = name.trim().slice(0, 16) || 'Pilot';
      s.setSetting('playerName', cleaned);
      s.showToast(`Callsign updated to ${cleaned}`);
    },
    onOpenModal: (m: Parameters<typeof s.setActiveModal>[0]) => s.setActiveModal(m),
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#061028] text-white">
      {s.phase === GamePhase.TITLE ? (
        <>
          <FraggoLobbyScreen
            profile={s.profile}
            lobby={s.lobby}
            activeTab={s.activeTab}
            selectedMode={s.selectedMode}
            nowMs={s.nowMs}
            piggyTotal={s.piggyTotal}
            onlineSession={s.onlineSession}
            onSetTab={s.setActiveTab}
            onOpenModal={s.setActiveModal}
            onSelectHero={s.selectHero}
            onCycleHero={s.cycleHero}
            onOpenInspector={s.openInspector}
            onTapChestSlot={s.tapChestSlot}
            onPlay={() =>
              s.selectedMode === MatchMode.DUEL_1V1
                ? s.setActiveModal('DUEL_ROOM')
                : s.startMatch(s.selectedMode)
            }
          />

          {s.activeTab === LobbyNavTab.SHOP && <ShopPanel {...subTabProps} />}
          {s.activeTab === LobbyNavTab.DECK && <DeckPanel {...subTabProps} />}
          {s.activeTab === LobbyNavTab.HEROES && <HeroesPanel {...subTabProps} />}
          {s.activeTab === LobbyNavTab.EVENTS && <EventsPanel {...subTabProps} />}
          {s.activeTab === LobbyNavTab.CLUB && <ClubPanel {...subTabProps} />}
          {s.activeTab === LobbyNavTab.PROFILE && <ProfilePanel {...subTabProps} />}

          <LobbyModalsHost
            activeModal={s.activeModal}
            onClose={() => s.setActiveModal(null)}
            profile={s.profile}
            lobby={s.lobby}
            matchHistory={s.matchHistory}
            lastSavedAtMs={s.lastSavedAtMs}
            chestReward={s.chestReward}
            inspectorHeroId={s.inspectorHeroId}
            selectedMode={s.selectedMode}
            piggyTotal={s.piggyTotal}
            onSelectMode={s.setSelectedMode}
            onClaimMission={s.claimMission}
            onClaimTrophy={s.claimTrophyMilestone}
            onClaimGifts={s.claimGiftsTier}
            onClaimSeason={s.claimSeasonTier}
            onSpinLottery={s.spinLottery}
            onClaimPiggy={s.claimPiggyGems}
            onAddFriend={s.addFriend}
            onChallengeFriend={(heroId) => {
              s.setDuelSelectedHero(s.lobby.selectedHeroId);
              s.startMatch(MatchMode.DUEL_1V1, s.lobby.selectedHeroId, heroId);
            }}
            onRedeemCode={s.redeemGiftCode}
            onUpgradeHero={s.upgradeHero}
            onEquipSkin={s.equipOrBuySkin}
            onSetSetting={s.setSetting}
            onSaveNow={s.saveNow}
            onResetSave={s.resetSave}
            onStartDuelOpen={() => s.setActiveModal('DUEL_ROOM')}
            onToast={s.showToast}
          />

          {s.activeModal === 'DUEL_ROOM' && (
            <DuelRoomModal
              activeSession={s.onlineSession}
              connected={s.duelConnected}
              busy={s.duelBusy}
              error={s.duelError}
              nowMs={s.nowMs}
              selectedHeroId={s.duelSelectedHero}
              onSelectHero={s.setDuelSelectedHero}
              onSelectLiveHero={s.setDuelHeroLive}
              onClearError={s.clearDuelError}
              onCreateOnline={s.createOnlineRoom}
              onJoinOnline={s.joinOnlineRoom}
              onToggleReady={s.setDuelReady}
              onStartOnline={s.startOnlineDuel}
              onLeaveOnline={s.leaveOnlineRoom}
              onStartBotDuel={(pHero, rivalHero) => s.startMatch(MatchMode.DUEL_1V1, pHero, rivalHero)}
              onClose={() => {
                if (s.onlineSession) s.leaveOnlineRoom();
                s.setActiveModal(null);
              }}
              onCopy={(text, label) => {
                navigator.clipboard?.writeText(text).catch(() => {});
                s.showToast(label);
              }}
            />
          )}
        </>
      ) : s.matchConfig ? (
        <FraggoMatchScreen
          config={s.matchConfig}
          profile={s.profile}
          lobby={s.lobby}
          phase={s.phase}
          result={s.matchResult}
          onSetPhase={s.setPhase}
          onFinished={s.handleMatchFinished}
          onRematch={() => {
            if (s.matchConfig!.onlineSession) {
              s.returnToLobby();
              s.setActiveModal('DUEL_ROOM');
            } else {
              s.startMatch(s.matchConfig!.mode, s.matchConfig!.playerHeroId, s.matchConfig!.duelRivalHeroId);
            }
          }}
          onReturnLobby={s.returnToLobby}
          onToggleCamera={s.toggleCameraMode}
          onToggleMute={() => s.setSetting('muted', !s.lobby.muted)}
          onToggleAutoFire={() => s.setSetting('autoFire', !s.lobby.autoFire)}
        />
      ) : null}

      {/* Animated Toast Banner */}
      {s.toast && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-[60] rounded-xl border-2 border-[#FFD426] bg-[#0B1E44]/95 px-4 py-1.5 font-display font-black text-base text-[#FFD426] shadow-2xl">
          {s.toast}
        </div>
      )}

      {/* Boot Splash Screen (skippable on tap) */}
      {s.bootVisible && (
        <button
          type="button"
          onClick={s.skipBoot}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#061028] cursor-pointer"
        >
          <div className="relative w-32 h-32 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-4 border-[#38BDF8]/25 border-t-[#FFD426] animate-frag-spin" />
            <div className="absolute inset-3 rounded-full border-4 border-[#FF4DA6]/25 border-b-[#38BDF8] animate-frag-spin" style={{ animationDirection: 'reverse', animationDuration: '2.8s' }} />
            <img src="/fraggo-icon.jpg" alt="FRAGGO" className="w-16 h-16 rounded-2xl object-cover border-2 border-[#FFD426]" />
          </div>
          <OutlinedText large className="mt-5 text-5xl text-[#FFD426] tracking-widest">
            FRAGGO
          </OutlinedText>
          <div className="mt-1 text-xs font-bold uppercase tracking-[0.25em] text-sky-300">
            Solaris 3D Tactical Arena
          </div>
          <div className="mt-5 w-56 h-2.5 rounded-full bg-[#10244E] border border-[#38BDF8]/40 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#38BDF8] via-[#FFD426] to-[#FF4DA6] transition-all duration-150"
              style={{ width: `${s.bootProgress}%` }}
            />
          </div>
          <div className="mt-2 text-[10px] font-black text-white/60 uppercase tracking-widest">
            Loading 3D Assets · {s.bootProgress}%
          </div>
        </button>
      )}
    </div>
  );
}

export default App;
