package com.example.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.audio.FraggoAudio
import com.example.data.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class ActiveMatchConfig(
    val mode: MatchMode,
    val playerHeroId: String,
    val squadHeroIds: List<String>,
    val duelRivalHeroId: String? = null,
)

data class ToastMessage(val id: Long, val text: String)

data class FraggoUiState(
    val profile: PlayerProfile = PlayerProfile(),
    val lobby: LobbyState = LobbyState(chestSlots = FraggoData.defaultChestSlots()),
    val phase: GamePhase = GamePhase.TITLE,
    val navTab: LobbyNavTab = LobbyNavTab.HOME,
    val roleFilter: HeroRoleClass? = null,
    val selectedMode: MatchMode = MatchMode.CLASSIC,
    val bootProgress: Int = 0,
    val bootSecsLeft: Int = 5,
    val showBoot: Boolean = true,
    val showMatchLoading: Boolean = false,
    val matchLoadingProgress: Int = 0,
    val matchLoadingSecsLeft: Int = 5,
    val activeMatch: ActiveMatchConfig? = null,
    val duelCountdown: Int? = null,
    val lastResult: ArenaMatchResult? = null,
    val chestReveal: ChestRewardRoll? = null,
    val toast: ToastMessage? = null,
    val nowMs: Long = System.currentTimeMillis(),
    val lastSavedAtMs: Long = 0L,
    val matchHistory: List<MatchHistoryRecord> = emptyList(),
    // Modals
    val showMissions: Boolean = false,
    val missionSubTab: String = "daily",
    val showGiftModal: Boolean = false,
    val showSettings: Boolean = false,
    val showGiftsModal: Boolean = false,
    val showTrophyModal: Boolean = false,
    val showLotteryModal: Boolean = false,
    val showFriendsModal: Boolean = false,
    val showPiggyModal: Boolean = false,
    val showDuelModal: Boolean = false,
    val showGameModesModal: Boolean = false,
    val showHeroInspector: String? = null,
    // Duel room
    val duelRoom: StoredDuelRoom? = null,
    val duelError: String = "",
    // Gift code input
    val codeError: String = "",
    // Lottery
    val lotteryResult: String? = null,
    val lotterySpinning: Boolean = false,
    val lotteryRotation: Float = 0f,
)

class FraggoViewModel(app: Application) : AndroidViewModel(app) {
    private val repo = FraggoRepository(app)
    val audio = FraggoAudio()

    private val _state = MutableStateFlow(FraggoUiState())
    val state: StateFlow<FraggoUiState> = _state.asStateFlow()

    @Volatile private var storageLoaded = false
    private var toastJob: Job? = null
    private var countdownJob: Job? = null
    private var matchLoadJob: Job? = null
    private var lotteryJob: Job? = null

    init {
        // Load persisted SQLite/backup snapshot off the main thread so Frame 1 renders immediately
        viewModelScope.launch {
            val snap = withContext(Dispatchers.IO) { repo.loadInitialSnapshot() }
            audio.muted = snap.lobby.muted
            storageLoaded = true
            _state.update { cur ->
                cur.copy(
                    profile = snap.profile,
                    lobby = snap.lobby,
                    lastSavedAtMs = snap.lastSavedAtMs,
                    matchHistory = snap.matchHistory,
                )
            }
        }
        // Tick clock every second for chest countdown timers
        viewModelScope.launch {
            while (true) {
                delay(1000L)
                _state.update { it.copy(nowMs = System.currentTimeMillis()) }
            }
        }
        // 5-second Free Fire-style boot loading screen (waits for storage snapshot if needed)
        viewModelScope.launch {
            val totalMs = 5000L
            val stepMs = 50L
            var elapsed = 0L
            while (elapsed < totalMs) {
                delay(stepMs)
                elapsed = (elapsed + stepMs).coerceAtMost(totalMs)
                val pct = ((elapsed * 100L) / totalMs).toInt().coerceIn(0, 100)
                val secs = (((totalMs - elapsed) + 999L) / 1000L).toInt().coerceIn(0, 5)
                _state.update { it.copy(bootProgress = pct, bootSecsLeft = secs.coerceAtLeast(1)) }
            }
            var waitCount = 0
            while (!storageLoaded && waitCount < 40) {
                delay(25L)
                waitCount++
            }
            _state.update { it.copy(bootProgress = 100, showBoot = false) }
        }
    }

    fun todayKey(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    fun dismissBoot() {
        // Keep the full 5-second boot screen running as requested
    }

    fun showToast(text: String) {
        val id = System.currentTimeMillis()
        _state.update { it.copy(toast = ToastMessage(id, text)) }
        toastJob?.cancel()
        toastJob = viewModelScope.launch {
            delay(2200L)
            _state.update { if (it.toast?.id == id) it.copy(toast = null) else it }
        }
    }

    private val stateLock = Any()

    private fun saveProfile(profile: PlayerProfile) = synchronized(stateLock) {
        val safe = profile.copy(
            coins = profile.coins.coerceAtLeast(0),
            gems = profile.gems.coerceAtLeast(0),
            trophies = profile.trophies.coerceAtLeast(0),
        )
        val ts = if (storageLoaded) repo.saveProfile(safe) else _state.value.lastSavedAtMs
        _state.update { it.copy(profile = safe, lastSavedAtMs = ts) }
    }

    private fun saveLobby(lobby: LobbyState) = synchronized(stateLock) {
        val ts = if (storageLoaded) repo.saveLobby(lobby) else _state.value.lastSavedAtMs
        audio.muted = lobby.muted
        _state.update { it.copy(lobby = lobby, lastSavedAtMs = ts) }
    }

    fun saveGameNow() {
        val s = _state.value
        if (!storageLoaded) return
        viewModelScope.launch {
            val ts = withContext(Dispatchers.IO) { repo.saveSnapshotNow(s.profile, s.lobby) }
            _state.update { it.copy(lastSavedAtMs = ts) }
            audio.playUiClick()
            showToast("Progress saved to device!")
        }
    }

    fun resetAllProgress() {
        viewModelScope.launch {
            val (ts, freshProfile, freshLobby) = withContext(Dispatchers.IO) {
                val t = repo.resetAllProgress()
                Triple(t, repo.loadProfile(), repo.loadLobby())
            }
            audio.muted = freshLobby.muted
            _state.update {
                it.copy(
                    profile = freshProfile,
                    lobby = freshLobby,
                    lastSavedAtMs = ts,
                    matchHistory = emptyList(),
                    duelRoom = null,
                    showSettings = false,
                )
            }
            audio.playSwitch()
            showToast("Local save data reset.")
        }
    }

    fun setNavTab(tab: LobbyNavTab) {
        audio.playUiClick()
        _state.update { it.copy(navTab = tab) }
    }

    fun setRoleFilter(role: HeroRoleClass?) {
        audio.playUiClick()
        _state.update { it.copy(roleFilter = role) }
    }

    fun setSelectedMode(mode: MatchMode) {
        audio.playUiClick()
        _state.update { it.copy(selectedMode = mode) }
    }

    fun selectHero(heroId: String) {
        audio.playSwitch()
        saveLobby(_state.value.lobby.copy(selectedHeroId = heroId))
    }

    fun cycleHero(dir: Int) {
        val curId = _state.value.lobby.selectedHeroId
        val idx = FraggoData.HEROES.indexOfFirst { it.id == curId }.coerceAtLeast(0)
        val next = (idx + dir + FraggoData.HEROES.size) % FraggoData.HEROES.size
        selectHero(FraggoData.HEROES[next].id)
    }

    fun swapDeckSlot(slotIndex: Int, heroId: String) {
        val current = _state.value.lobby.battleDeck.toMutableList()
        if (slotIndex !in 0..3) return
        val existingIdx = current.indexOf(heroId)
        if (existingIdx != -1 && existingIdx != slotIndex) {
            val prev = current[slotIndex]
            current[slotIndex] = heroId
            current[existingIdx] = prev
        } else {
            current[slotIndex] = heroId
        }
        saveLobby(_state.value.lobby.copy(battleDeck = current))
        audio.playSwitch()
        showToast("${FraggoData.heroById(heroId).name} placed in Slot #${slotIndex + 1}!")
    }

    fun upgradeHero(heroId: String) {
        val s = _state.value
        val curLvl = s.profile.heroLevels[heroId] ?: 1
        val cost = FraggoData.getUpgradeCost(curLvl)
        val cardCost = FraggoData.getCardsNeededForLevel(curLvl)
        val ownedCards = s.lobby.heroCards[heroId] ?: 0
        if (s.profile.coins < cost) {
            showToast("Need $cost Coins to upgrade!")
            return
        }
        if (ownedCards < cardCost) {
            showToast("Need $cardCost Cards to upgrade!")
            return
        }
        val nextLevels = s.profile.heroLevels.toMutableMap()
        nextLevels[heroId] = curLvl + 1
        val nextCards = s.lobby.heroCards.toMutableMap()
        nextCards[heroId] = (ownedCards - cardCost).coerceAtLeast(0)
        saveProfile(s.profile.copy(coins = s.profile.coins - cost, heroLevels = nextLevels))
        saveLobby(s.lobby.copy(heroCards = nextCards, seasonXp = s.lobby.seasonXp + 25))
        audio.playUltimate()
        showToast("${FraggoData.heroById(heroId).name} upgraded to LV ${curLvl + 1}!")
    }

    fun unlockOrEquipSkin(heroId: String, skin: HeroSkinDef) {
        val s = _state.value
        val unlocked = s.profile.unlockedSkins[heroId] ?: listOf("default")
        if (skin.id in unlocked) {
            val nextEquipped = s.profile.equippedSkins.toMutableMap()
            nextEquipped[heroId] = skin.id
            saveProfile(s.profile.copy(equippedSkins = nextEquipped))
            audio.playSwitch()
            showToast("Equipped ${skin.name}!")
            return
        }
        when (skin.unlockType) {
            "coins" -> {
                if (s.profile.coins < skin.cost) {
                    showToast("Need ${skin.cost} Coins!")
                    return
                }
                val nextUnlocked = s.profile.unlockedSkins.toMutableMap()
                nextUnlocked[heroId] = (unlocked + skin.id).distinct()
                val nextEquipped = s.profile.equippedSkins.toMutableMap()
                nextEquipped[heroId] = skin.id
                saveProfile(
                    s.profile.copy(
                        coins = s.profile.coins - skin.cost,
                        unlockedSkins = nextUnlocked,
                        equippedSkins = nextEquipped,
                    )
                )
                audio.playUltimate()
                showToast("Unlocked & Equipped ${skin.name}!")
            }
            "gems" -> {
                if (s.profile.gems < skin.cost) {
                    showToast("Need ${skin.cost} Gems!")
                    return
                }
                val nextUnlocked = s.profile.unlockedSkins.toMutableMap()
                nextUnlocked[heroId] = (unlocked + skin.id).distinct()
                val nextEquipped = s.profile.equippedSkins.toMutableMap()
                nextEquipped[heroId] = skin.id
                saveProfile(
                    s.profile.copy(
                        gems = s.profile.gems - skin.cost,
                        unlockedSkins = nextUnlocked,
                        equippedSkins = nextEquipped,
                    )
                )
                audio.playUltimate()
                showToast("Unlocked & Equipped ${skin.name}!")
            }
            "code" -> {
                showToast("Redeem code ${skin.codeName ?: ""} in Gift Codes!")
                _state.update { it.copy(showGiftModal = true, showHeroInspector = null) }
            }
        }
    }

    fun claimDailyCrate() {
        val s = _state.value
        val today = todayKey()
        if (s.profile.dailyClaimedDate == today) return
        saveProfile(
            s.profile.copy(
                coins = s.profile.coins + 150,
                gems = s.profile.gems + 10,
                dailyClaimedDate = today,
            )
        )
        saveLobby(s.lobby.copy(gifts = s.lobby.gifts + 10))
        audio.playUltimate()
        showToast("Daily Crate: +150 Coins · +10 Gems · +10 Gifts!")
    }

    private fun applyChestReward(roll: ChestRewardRoll, baseLobby: LobbyState, baseProfile: PlayerProfile) {
        val nextCards = baseLobby.heroCards.toMutableMap()
        roll.cards.forEach { (heroId, amt) ->
            nextCards[heroId] = (nextCards[heroId] ?: 0) + amt
        }
        saveProfile(
            baseProfile.copy(
                coins = baseProfile.coins + roll.coins,
                gems = baseProfile.gems + roll.gems,
            )
        )
        saveLobby(
            baseLobby.copy(
                gifts = baseLobby.gifts + roll.gifts,
                heroCards = nextCards,
            )
        )
        _state.update { it.copy(chestReveal = roll) }
        audio.playUltimate()
    }

    fun claimFreeChest() {
        val s = _state.value
        val today = todayKey()
        if (s.lobby.freeChestClaimedDate == today) return
        applyChestReward(
            FraggoData.rollChestReward(ChestTier.WOOD),
            s.lobby.copy(freeChestClaimedDate = today),
            s.profile,
        )
    }

    fun startChestUnlock(slotIndex: Int) {
        val s = _state.value
        val slot = s.lobby.chestSlots.getOrNull(slotIndex) ?: return
        if (slot.unlockEndsAtMs != null) return
        val anyUnlocking = s.lobby.chestSlots.any {
            it != null && it.unlockEndsAtMs != null && it.unlockEndsAtMs > System.currentTimeMillis()
        }
        if (anyUnlocking) {
            gemOpenChest(slotIndex)
            return
        }
        val next = s.lobby.chestSlots.toMutableList()
        next[slotIndex] = slot.copy(unlockEndsAtMs = System.currentTimeMillis() + slot.unlockDurationSec * 1000L)
        saveLobby(s.lobby.copy(chestSlots = next))
        audio.playUiClick()
        showToast("Unlocking ${slot.tier.title}...")
    }

    fun gemOpenChest(slotIndex: Int) {
        val s = _state.value
        val slot = s.lobby.chestSlots.getOrNull(slotIndex) ?: return
        val cost = slot.tier.gemSkipCost
        if (s.profile.gems < cost) {
            showToast("Need $cost Gems to instant-open!")
            return
        }
        val next = s.lobby.chestSlots.toMutableList()
        next[slotIndex] = null
        applyChestReward(
            FraggoData.rollChestReward(slot.tier),
            s.lobby.copy(chestSlots = next),
            s.profile.copy(gems = s.profile.gems - cost),
        )
    }

    fun openReadyChest(slotIndex: Int) {
        val s = _state.value
        val slot = s.lobby.chestSlots.getOrNull(slotIndex) ?: return
        val next = s.lobby.chestSlots.toMutableList()
        next[slotIndex] = null
        applyChestReward(FraggoData.rollChestReward(slot.tier), s.lobby.copy(chestSlots = next), s.profile)
    }

    fun buyShopChest(tier: ChestTier, costCoins: Int = 0, costGems: Int = 0) {
        val s = _state.value
        if (costCoins > 0 && s.profile.coins < costCoins) {
            showToast("Need $costCoins Coins!")
            return
        }
        if (costGems > 0 && s.profile.gems < costGems) {
            showToast("Need $costGems Gems!")
            return
        }
        applyChestReward(
            FraggoData.rollChestReward(tier),
            s.lobby,
            s.profile.copy(coins = s.profile.coins - costCoins, gems = s.profile.gems - costGems),
        )
    }

    fun buyCardDeal(deal: DailyDealDef) {
        val s = _state.value
        if (deal.id in s.lobby.claimedDealIds) return
        if (s.profile.coins < deal.costCoins) {
            showToast("Need ${deal.costCoins} Coins!")
            return
        }
        val nextCards = s.lobby.heroCards.toMutableMap()
        nextCards[deal.heroId] = (nextCards[deal.heroId] ?: 0) + deal.amount
        saveProfile(s.profile.copy(coins = s.profile.coins - deal.costCoins))
        saveLobby(
            s.lobby.copy(
                heroCards = nextCards,
                claimedDealIds = s.lobby.claimedDealIds + deal.id,
            )
        )
        audio.playSwitch()
        showToast("Bought ${FraggoData.heroById(deal.heroId).name} x${deal.amount}!")
    }

    fun exchangeGemsForCoins(gems: Int, coins: Int) {
        val s = _state.value
        if (s.profile.gems < gems) {
            showToast("Need $gems Gems!")
            return
        }
        saveProfile(s.profile.copy(gems = s.profile.gems - gems, coins = s.profile.coins + coins))
        audio.playSwitch()
        showToast("+$coins Coins!")
    }

    fun claimMission(m: MissionDef) {
        val s = _state.value
        if (m.id in s.lobby.claimedMissions || m.currentValue(s.profile) < m.goal) return
        saveProfile(s.profile.copy(coins = s.profile.coins + m.coins, gems = s.profile.gems + m.gems))
        saveLobby(
            s.lobby.copy(
                claimedMissions = s.lobby.claimedMissions + m.id,
                gifts = s.lobby.gifts + m.gifts,
                seasonXp = s.lobby.seasonXp + m.xp,
            )
        )
        audio.playUltimate()
        showToast("+${m.coins} Coins · +${m.gems} Gems · +${m.gifts} Gifts!")
    }

    fun claimGiftsTier(t: GiftsHuntTier) {
        val s = _state.value
        if (t.id in s.lobby.claimedGiftsTiers || s.lobby.gifts < t.giftsRequired) return
        val nextCards = s.lobby.heroCards.toMutableMap()
        if (t.cardHero != null && t.cardAmount > 0) {
            nextCards[t.cardHero] = (nextCards[t.cardHero] ?: 0) + t.cardAmount
        }
        val nextLobby = s.lobby.copy(
            claimedGiftsTiers = s.lobby.claimedGiftsTiers + t.id,
            heroCards = nextCards,
        )
        val nextProfile = s.profile.copy(
            coins = s.profile.coins + t.coins,
            gems = s.profile.gems + t.gems,
        )
        if (t.chest != null) {
            applyChestReward(FraggoData.rollChestReward(t.chest), nextLobby, nextProfile)
        } else {
            saveProfile(nextProfile)
            saveLobby(nextLobby)
            audio.playUltimate()
            showToast("Claimed ${t.label}!")
        }
    }

    fun claimTrophyTier(t: TrophyMilestone) {
        val s = _state.value
        if (t.id in s.lobby.claimedTrophyTiers || s.profile.trophies < t.trophies) return
        val nextLobby = s.lobby.copy(
            gifts = s.lobby.gifts + t.gifts,
            claimedTrophyTiers = s.lobby.claimedTrophyTiers + t.id,
        )
        val nextProfile = s.profile.copy(
            coins = s.profile.coins + t.coins,
            gems = s.profile.gems + t.gems,
        )
        if (t.chest != null) {
            applyChestReward(FraggoData.rollChestReward(t.chest), nextLobby, nextProfile)
        } else {
            saveProfile(nextProfile)
            saveLobby(nextLobby)
            audio.playUltimate()
            showToast("Trophy Road: ${t.label}!")
        }
    }

    fun claimSeasonTier(t: SeasonPassTier) {
        val s = _state.value
        if (t.id in s.lobby.claimedSeasonTiers || s.lobby.seasonXp < t.xpRequired) return
        val nextLobby = s.lobby.copy(
            gifts = s.lobby.gifts + t.gifts,
            claimedSeasonTiers = s.lobby.claimedSeasonTiers + t.id,
        )
        val nextProfile = s.profile.copy(
            coins = s.profile.coins + t.coins,
            gems = s.profile.gems + t.gems,
        )
        if (t.chest != null) {
            applyChestReward(FraggoData.rollChestReward(t.chest), nextLobby, nextProfile)
        } else {
            saveProfile(nextProfile)
            saveLobby(nextLobby)
            audio.playUltimate()
            showToast("FRAG Pass: ${t.label}!")
        }
    }

    fun claimClubChest() {
        val s = _state.value
        if (s.lobby.clubChestClaimed || s.lobby.clubChestProgress < s.lobby.clubChestMax) return
        applyChestReward(
            FraggoData.rollChestReward(ChestTier.GOLD),
            s.lobby.copy(clubChestClaimed = true),
            s.profile,
        )
    }

    fun redeemCode(raw: String) {
        val code = raw.trim().uppercase(Locale.US)
        val s = _state.value
        val def = FraggoData.GIFT_CODES.firstOrNull { it.code == code }
        if (def == null) {
            _state.update { it.copy(codeError = "Invalid code. Try FRAGGO, FREESKIN, or SOLARIS.") }
            return
        }
        if (code in s.profile.redeemedCodes) {
            _state.update { it.copy(codeError = "Code already redeemed!") }
            return
        }
        val nextUnlocked = s.profile.unlockedSkins.toMutableMap()
        val nextEquipped = s.profile.equippedSkins.toMutableMap()
        if (def.skinHeroId != null && def.skinId != null) {
            val cur = nextUnlocked[def.skinHeroId] ?: listOf("default")
            nextUnlocked[def.skinHeroId] = (cur + def.skinId).distinct()
            nextEquipped[def.skinHeroId] = def.skinId
        }
        saveProfile(
            s.profile.copy(
                coins = s.profile.coins + def.coins,
                gems = s.profile.gems + def.gems,
                unlockedSkins = nextUnlocked,
                equippedSkins = nextEquipped,
                redeemedCodes = s.profile.redeemedCodes + code,
            )
        )
        saveLobby(s.lobby.copy(gifts = s.lobby.gifts + 12))
        _state.update { it.copy(codeError = "", showGiftModal = false) }
        audio.playUltimate()
        showToast("Redeemed $code!")
    }

    fun spinLottery(free: Boolean) {
        val s = _state.value
        if (s.lotterySpinning) return
        val today = todayKey()
        if (free && s.lobby.lotteryFreeUsedDate == today) {
            _state.update { it.copy(lotteryResult = "Free spin already used today.") }
            return
        }
        if (!free && s.profile.gems < 25) {
            _state.update { it.copy(lotteryResult = "Need 25 Gems to spin again.") }
            return
        }
        val winIdx = (Math.random() * FraggoData.LOTTERY_SLICES.size).toInt()
            .coerceIn(0, FraggoData.LOTTERY_SLICES.lastIndex)
        val sliceAngle = 360f / FraggoData.LOTTERY_SLICES.size
        val extraTurns = 1440f + (360f - (winIdx * sliceAngle + sliceAngle / 2f))
        audio.playUiClick()
        _state.update {
            it.copy(
                lotterySpinning = true,
                lotteryResult = null,
                lotteryRotation = it.lotteryRotation + extraTurns,
            )
        }
        lotteryJob?.cancel()
        lotteryJob = viewModelScope.launch {
            delay(2100L)
            val prize = FraggoData.LOTTERY_SLICES[winIdx]
            val cur = _state.value
            val gemDelta = prize.gems - if (free) 0 else 25
            saveProfile(
                cur.profile.copy(
                    coins = (cur.profile.coins + prize.coins).coerceAtLeast(0),
                    gems = (cur.profile.gems + gemDelta).coerceAtLeast(0),
                )
            )
            if (free) {
                saveLobby(cur.lobby.copy(lotteryFreeUsedDate = todayKey()))
            }
            _state.update { it.copy(lotterySpinning = false, lotteryResult = "Won ${prize.label}!") }
            audio.playUltimate()
            showToast("Lottery: ${prize.label}!")
        }
    }

    fun claimPiggyBank() {
        val s = _state.value
        val bonus = (20 + s.profile.matches * 15 + s.profile.wins * 20).coerceAtMost(120) - s.lobby.piggyClaimedCount
        if (bonus <= 0) {
            showToast("Play more matches to fill the Piggy Bank!")
            return
        }
        saveProfile(s.profile.copy(gems = s.profile.gems + bonus))
        saveLobby(s.lobby.copy(piggyClaimedCount = s.lobby.piggyClaimedCount + bonus))
        audio.playUltimate()
        showToast("Piggy Bank: +$bonus Gems!")
    }

    fun addFriend(rawName: String) {
        val name = rawName.trim()
        if (name.length < 2) {
            showToast("Enter a player name!")
            return
        }
        val s = _state.value
        if (s.lobby.friends.any { it.name.equals(name, ignoreCase = true) }) {
            showToast("$name is already a friend!")
            return
        }
        val hero = FraggoData.HEROES[(Math.random() * FraggoData.HEROES.size).toInt()].id
        saveLobby(
            s.lobby.copy(
                friends = s.lobby.friends + FriendEntry(name, hero, 200 + (Math.random() * 450).toInt(), true)
            )
        )
        audio.playSwitch()
        showToast("Added $name to Friends!")
    }

    fun updatePlayerName(raw: String) {
        val clean = raw.trim().take(16)
        if (clean.isEmpty()) return
        saveLobby(_state.value.lobby.copy(playerName = clean))
        audio.playSwitch()
        showToast("Name updated to $clean!")
    }

    fun toggleMute() {
        val next = !_state.value.lobby.muted
        saveLobby(_state.value.lobby.copy(muted = next))
    }

    fun toggleAutoFire() {
        val next = !_state.value.lobby.autoFire
        saveLobby(_state.value.lobby.copy(autoFire = next))
        audio.playUiClick()
    }

    fun toggleCameraMode() {
        val next = if (_state.value.lobby.cameraMode == CameraMode.THIRD) CameraMode.FIRST else CameraMode.THIRD
        saveLobby(_state.value.lobby.copy(cameraMode = next))
        audio.playUiClick()
    }

    fun setSensitivity(v: Float) {
        saveLobby(_state.value.lobby.copy(sensitivity = v.coerceIn(0.4f, 2.0f)))
    }

    // Modal setters
    fun setShowMissions(show: Boolean, subTab: String = "daily") = _state.update { it.copy(showMissions = show, missionSubTab = subTab) }
    fun setMissionSubTab(subTab: String) = _state.update { it.copy(missionSubTab = subTab) }
    fun setShowGiftModal(show: Boolean) = _state.update { it.copy(showGiftModal = show, codeError = "") }
    fun setShowSettings(show: Boolean) = _state.update { it.copy(showSettings = show) }
    fun setShowGiftsModal(show: Boolean) = _state.update { it.copy(showGiftsModal = show) }
    fun setShowTrophyModal(show: Boolean) = _state.update { it.copy(showTrophyModal = show) }
    fun setShowLotteryModal(show: Boolean) = _state.update { it.copy(showLotteryModal = show, lotteryResult = null) }
    fun setShowFriendsModal(show: Boolean) = _state.update { it.copy(showFriendsModal = show) }
    fun setShowPiggyModal(show: Boolean) = _state.update { it.copy(showPiggyModal = show) }
    fun setShowDuelModal(show: Boolean) = _state.update { it.copy(showDuelModal = show, duelError = "") }
    fun setShowGameModesModal(show: Boolean) = _state.update { it.copy(showGameModesModal = show) }
    fun challengeFriend1v1(friendName: String) {
        audio.playSwitch()
        _state.update { it.copy(showFriendsModal = false, showDuelModal = true, duelError = "") }
        showToast("Host a 1v1 room to invite $friendName!")
    }
    fun setShowHeroInspector(heroId: String?) = _state.update { it.copy(showHeroInspector = heroId) }
    fun closeChestReveal() = _state.update { it.copy(chestReveal = null) }
    fun clearDuelError() = _state.update { it.copy(duelError = "") }

    // 1v1 Duel Room (fixed: all 10 heroes supported!)
    fun hostDuelRoom(roomId: String, password: String, heroId: String) {
        val id = roomId.trim()
        val pw = password.trim()
        if (!Regex("^\\d{8}$").matches(id)) {
            _state.update { it.copy(duelError = "Room ID must be exactly 8 digits.") }
            return
        }
        if (!Regex("^\\d{4}$").matches(pw)) {
            _state.update { it.copy(duelError = "Password must be exactly 4 digits.") }
            return
        }
        val room = StoredDuelRoom(
            roomId = id,
            password = pw,
            hostName = _state.value.lobby.playerName,
            hostHeroId = heroId,
            roleIsHost = true,
            transport = "offline",
        )
        val rooms = repo.loadOfflineRooms().toMutableMap()
        rooms[id] = room
        repo.saveOfflineRooms(rooms)
        audio.playSwitch()
        _state.update { it.copy(duelRoom = room, duelError = "") }
    }

    fun joinDuelRoom(roomId: String, password: String, heroId: String) {
        val id = roomId.trim()
        val pw = password.trim()
        if (!Regex("^\\d{8}$").matches(id) || !Regex("^\\d{4}$").matches(pw)) {
            _state.update { it.copy(duelError = "Enter an 8-digit Room ID and 4-digit Password.") }
            return
        }
        val rooms = repo.loadOfflineRooms().toMutableMap()
        val existing = rooms[id]
        if (existing == null || existing.password != pw) {
            _state.update { it.copy(duelError = "Room not found or wrong password. Create a room or play vs AI!") }
            return
        }
        val updated = existing.copy(
            guestName = _state.value.lobby.playerName,
            guestHeroId = heroId,
            roleIsHost = false,
        )
        rooms[id] = updated
        repo.saveOfflineRooms(rooms)
        audio.playSwitch()
        _state.update { it.copy(duelRoom = updated, duelError = "") }
    }

    fun updateDuelHero(heroId: String) {
        val cur = _state.value.duelRoom ?: return
        val updated = if (cur.roleIsHost) cur.copy(hostHeroId = heroId) else cur.copy(guestHeroId = heroId)
        val rooms = repo.loadOfflineRooms().toMutableMap()
        rooms[updated.roomId] = updated
        repo.saveOfflineRooms(rooms)
        saveLobby(_state.value.lobby.copy(selectedHeroId = heroId))
        _state.update { it.copy(duelRoom = updated) }
    }

    fun leaveDuelRoom() {
        val cur = _state.value.duelRoom
        if (cur != null) {
            val rooms = repo.loadOfflineRooms().toMutableMap()
            rooms.remove(cur.roomId)
            repo.saveOfflineRooms(rooms)
        }
        _state.update { it.copy(duelRoom = null, duelError = "") }
    }

    fun startDuelVsBot(heroId: String) {
        val rivals = FraggoData.HEROES.filter { it.id != heroId }
        val rival = rivals[(Math.random() * rivals.size).toInt()].id
        leaveDuelRoom()
        startMatch(MatchMode.DUEL_1V1, heroIdOverride = heroId, duelRivalHeroId = rival, withCountdown = true)
    }

    // Match lifecycle
    fun startMatch(
        modeOverride: MatchMode? = null,
        heroIdOverride: String? = null,
        duelRivalHeroId: String? = null,
        withCountdown: Boolean = false,
    ) {
        val s = _state.value
        val mode = modeOverride ?: s.selectedMode
        if (mode == MatchMode.DUEL_1V1 && duelRivalHeroId == null) {
            _state.update { it.copy(showDuelModal = true, duelError = "") }
            return
        }
        val lead = heroIdOverride ?: s.lobby.selectedHeroId
        val deck = s.lobby.battleDeck.toMutableList()
        if (lead !in deck) deck[0] = lead
        val config = ActiveMatchConfig(
            mode = mode,
            playerHeroId = lead,
            squadHeroIds = deck.take(4),
            duelRivalHeroId = duelRivalHeroId,
        )
        matchLoadJob?.cancel()
        countdownJob?.cancel()
        _state.update {
            it.copy(
                selectedMode = mode,
                activeMatch = config,
                phase = GamePhase.PAUSED,
                showMatchLoading = true,
                matchLoadingProgress = 0,
                matchLoadingSecsLeft = 5,
                lastResult = null,
                showMissions = false,
                showGiftModal = false,
                showSettings = false,
                showDuelModal = false,
                showGameModesModal = false,
                showGiftsModal = false,
                showTrophyModal = false,
                showLotteryModal = false,
                showFriendsModal = false,
                showPiggyModal = false,
                showHeroInspector = null,
                duelCountdown = if (withCountdown) 3 else null,
            )
        }
        audio.playSwitch()
        matchLoadJob = viewModelScope.launch {
            val totalMs = 5000L
            val stepMs = 50L
            var elapsed = 0L
            while (elapsed < totalMs) {
                delay(stepMs)
                elapsed = (elapsed + stepMs).coerceAtMost(totalMs)
                val pct = ((elapsed * 100L) / totalMs).toInt().coerceIn(0, 100)
                val secs = (((totalMs - elapsed) + 999L) / 1000L).toInt().coerceIn(1, 5)
                _state.update { it.copy(matchLoadingProgress = pct, matchLoadingSecsLeft = secs) }
            }
            _state.update {
                it.copy(
                    matchLoadingProgress = 100,
                    showMatchLoading = false,
                    phase = GamePhase.PLAYING,
                )
            }
            if (withCountdown) {
                countdownJob?.cancel()
                countdownJob = viewModelScope.launch {
                    for (c in 3 downTo 1) {
                        _state.update { it.copy(duelCountdown = c) }
                        audio.playCountdown(false)
                        delay(850L)
                    }
                    _state.update { it.copy(duelCountdown = 0) }
                    audio.playCountdown(true)
                    delay(650L)
                    _state.update { it.copy(duelCountdown = null) }
                }
            }
        }
    }

    fun pauseMatch() {
        if (_state.value.showMatchLoading) return
        if (_state.value.phase == GamePhase.PLAYING) {
            _state.update { it.copy(phase = GamePhase.PAUSED) }
        }
    }

    fun resumeMatch() {
        if (_state.value.showMatchLoading) return
        if (_state.value.phase == GamePhase.PAUSED) {
            _state.update { it.copy(phase = GamePhase.PLAYING) }
        }
    }

    fun returnToLobby() {
        matchLoadJob?.cancel()
        countdownJob?.cancel()
        _state.update {
            it.copy(
                phase = GamePhase.TITLE,
                showMatchLoading = false,
                matchLoadingProgress = 0,
                activeMatch = null,
                duelCountdown = null,
                lastResult = null,
            )
        }
        audio.playUiClick()
    }

    fun onMatchFinished(result: ArenaMatchResult) {
        val s = _state.value
        val newMatches = s.profile.matches + 1
        val newWins = s.profile.wins + if (result.victory) 1 else 0
        val newTrophies = (s.profile.trophies + result.rewardTrophies).coerceAtLeast(0)
        val newBest = maxOf(s.profile.bestScore, result.blueScore)

        saveProfile(
            s.profile.copy(
                trophies = newTrophies,
                coins = s.profile.coins + result.rewardCoins,
                gems = s.profile.gems + result.rewardGems,
                bestScore = newBest,
                wins = newWins,
                matches = newMatches,
                totalElims = s.profile.totalElims + result.playerKills,
            )
        )

        val nextSlots = s.lobby.chestSlots.toMutableList()
        var gotChest: ChestTier? = null
        if (result.chestEarned != null) {
            val emptyIdx = nextSlots.indexOfFirst { it == null }
            if (emptyIdx != -1) {
                nextSlots[emptyIdx] = ChestSlot(
                    slotIndex = emptyIdx,
                    id = "chest_${result.chestEarned.name}_${System.currentTimeMillis()}",
                    tier = result.chestEarned,
                    unlockDurationSec = result.chestEarned.unlockSec,
                    unlockEndsAtMs = null,
                )
                gotChest = result.chestEarned
            }
        }
        saveLobby(
            s.lobby.copy(
                gifts = s.lobby.gifts + result.giftsEarned,
                seasonXp = s.lobby.seasonXp + result.rewardXp,
                clubChestProgress = (s.lobby.clubChestProgress + result.playerKills.coerceAtLeast(1))
                    .coerceAtMost(s.lobby.clubChestMax),
                chestSlots = nextSlots,
            )
        )

        val matchCfg = s.activeMatch
        val historyEntry = MatchHistoryRecord(
            mode = (matchCfg?.mode ?: s.selectedMode).label,
            heroId = matchCfg?.playerHeroId ?: s.lobby.selectedHeroId,
            victory = result.victory,
            blueScore = result.blueScore,
            redScore = result.redScore,
            kills = result.playerKills,
            deaths = result.playerDeaths,
            damage = result.playerDamage,
            coinsEarned = result.rewardCoins,
            gemsEarned = result.rewardGems,
            trophiesDelta = result.rewardTrophies,
            playedAtMs = System.currentTimeMillis(),
        )
        repo.recordMatchHistory(historyEntry)

        _state.update {
            it.copy(
                phase = if (result.victory) GamePhase.VICTORY else GamePhase.DEFEAT,
                lastResult = result.copy(chestEarned = gotChest),
                matchHistory = (listOf(historyEntry) + it.matchHistory).take(15),
            )
        }
        if (result.victory) audio.playUltimate() else audio.playExplosion()
    }
}
