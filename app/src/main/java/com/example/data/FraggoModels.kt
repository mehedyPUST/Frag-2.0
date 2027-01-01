package com.example.data

import androidx.annotation.DrawableRes
import androidx.compose.ui.graphics.Color
import com.example.R
import kotlinx.serialization.Serializable

@Serializable
enum class Team { BLUE, RED }

@Serializable
enum class CardRarity(val label: String, val hex: Long) {
    COMMON("COMMON", 0xFF38BDF8),
    RARE("RARE", 0xFF22D3EE),
    EPIC("EPIC", 0xFFC084FC),
    LEGENDARY("LEGENDARY", 0xFFFACC15),
}

@Serializable
enum class HeroRoleClass(val label: String, val hex: Long) {
    ASSAULT("Assault", 0xFFFACC15),
    TANK("Tank", 0xFFEF4444),
    SNIPER("Sniper", 0xFFC084FC),
    SUPPORT("Support", 0xFF22D3EE),
    SPECIALIST("Specialist", 0xFF3B82F6),
    ENGINEER("Engineer", 0xFFA855F7),
}

@Serializable
enum class AbilityIconType { FLAME, SHIELD, CROSSHAIR, HEART, ZAP, WRENCH }

@Serializable
enum class MatchMode(val label: String, val subtitle: String) {
    CLASSIC("Classic", "4v4 Arena · Bunkers & Core"),
    SUDDEN_DEATH("2x Mayhem", "Double Damage & Speed"),
    DUEL_1V1("1v1 Duel", "Room Code · First to 5 KOs"),
    PRACTICE("Practice", "Solo Target Range"),
}

@Serializable
enum class GamePhase { TITLE, PLAYING, PAUSED, VICTORY, DEFEAT }

@Serializable
enum class CameraMode { THIRD, FIRST }

@Serializable
enum class LobbyNavTab { HOME, SHOP, DECK, HEROES, EVENTS, CLUB, PROFILE }

@Serializable
enum class ChestTier(
    val title: String,
    val unlockSec: Int,
    val gemSkipCost: Int,
    val coinsMin: Int,
    val coinsMax: Int,
    val gemsMin: Int,
    val gemsMax: Int,
    val cardsCount: Int,
    val giftsBonus: Int,
    val colorHex: Long,
    val accentHex: Long,
    val bandHex: Long,
) {
    WOOD("Wooden Chest", 15, 5, 40, 90, 2, 6, 3, 4, 0xFFD97706, 0xFFFBBF24, 0xFF78350F),
    SILVER("Silver Chest", 45, 12, 110, 190, 6, 12, 6, 8, 0xFFCBD5E1, 0xFFF8FAFC, 0xFF475569),
    GOLD("Gold Chest", 90, 22, 240, 380, 14, 24, 10, 15, 0xFFFACC15, 0xFFFEF08A, 0xFF92400E),
    INFERNO("Inferno Chest", 120, 30, 420, 680, 25, 45, 16, 30, 0xFFF97316, 0xFFFDE047, 0xFF7F1D1D),
}

@Serializable
enum class HeroBodyBuild { ATHLETIC_MALE, ATHLETIC_FEMALE, SLIM_FEMALE, HEAVY_CYBORG }

@Serializable
enum class HeroHeadgear {
    LONGSHOT_GOGGLES,
    PLAGUE_HAT,
    SHORT_BOB_PINK,
    KASA_HAT_ONI,
    DREADS_SHADES,
    CYBORG_MOHAWK,
    ELF_HIGH_BUN,
    MEDIC_HEADSET,
    SPIKY_WING_ANIME,
    SHADOW_HOOD,
}

@Serializable
enum class HeroWeaponStyle {
    RAIL_SNIPER,
    PLAGUE_LAUNCHER,
    PLASMA_PISTOL,
    KATANA,
    ASSAULT_RIFLE,
    ROTARY_CANNON,
    STEALTH_SNIPER,
    MED_BLASTER,
    VOLT_CANNON,
    TECH_CARBINE,
}

data class HeroVisualConfig(
    val bodyBuild: HeroBodyBuild,
    val headgear: HeroHeadgear,
    val weaponStyle: HeroWeaponStyle,
    val skinColor: Long,
    val skinShadeColor: Long,
    val hairColor: Long,
    val hairHighlightColor: Long,
    val irisColor: Long,
    val lipColor: Long,
    val pantsColor: Long,
    val bootColor: Long,
    val trimColor: Long,
    val glowColor: Long,
    val hasMask: Boolean = false,
)

data class HeroSpec(
    val id: String,
    val name: String,
    val tagline: String,
    val role: HeroRoleClass,
    val rarity: CardRarity,
    val bio: String,
    val weaponName: String,
    val weaponType: String,
    val abilityName: String,
    val abilityDesc: String,
    val abilityIcon: AbilityIconType,
    val ultimateName: String,
    val ultimateDesc: String,
    val maxHp: Int,
    val speed: Float,
    val fireRate: Float,
    val damage: Int,
    val spread: Float,
    val range: Float,
    val magSize: Int,
    val reloadTime: Float,
    val abilityCooldown: Float,
    val projectileSpeed: Float, // 0 = hitscan
    val splashRadius: Float,
    val primaryColor: Long,
    val secondaryColor: Long,
    val accentColor: Long,
    val gradFrom: Long,
    val gradTo: Long,
    @DrawableRes val portraitRes: Int,
    @DrawableRes val artRes: Int,
    val scopeType: String = "reddot", // "none", "reddot", "scope"
    val visual: HeroVisualConfig,
    val isUnlockedByDefault: Boolean = true,
) {
    val accent: Color get() = Color(accentColor)
    fun powerScore(level: Int): Int = (maxHp * 0.42f + damage * 4.5f + speed * 8f + level * 38).toInt()
}

data class HeroSkinDef(
    val id: String,
    val name: String,
    val rarity: CardRarity,
    val auraHex: Long,
    val tintHex: Long?,
    val unlockType: String, // free, coins, gems, code
    val cost: Int = 0,
    val codeName: String? = null,
)

data class GiftCodeDef(
    val code: String,
    val label: String,
    val coins: Int = 0,
    val gems: Int = 0,
    val skinHeroId: String? = null,
    val skinId: String? = null,
)

data class ObstacleRect(
    val id: String,
    val minX: Float,
    val maxX: Float,
    val minZ: Float,
    val maxZ: Float,
    val height: Float,
    val style: String, // platform, cover, pillar, wall, house
)

data class JumpPadDef(
    val id: String,
    val x: Float,
    val z: Float,
    val radius: Float,
)

data class MissionDef(
    val id: String,
    val title: String,
    val goal: Int,
    val coins: Int,
    val gems: Int,
    val gifts: Int,
    val xp: Int,
    val currentValue: (PlayerProfile) -> Int,
)

data class TrophyMilestone(
    val id: String,
    val trophies: Int,
    val arena: String,
    val label: String,
    val coins: Int = 0,
    val gems: Int = 0,
    val chest: ChestTier? = null,
    val gifts: Int = 0,
)

data class GiftsHuntTier(
    val id: String,
    val giftsRequired: Int,
    val label: String,
    val coins: Int = 0,
    val gems: Int = 0,
    val chest: ChestTier? = null,
    val cardHero: String? = null,
    val cardAmount: Int = 0,
)

data class SeasonPassTier(
    val id: String,
    val xpRequired: Int,
    val label: String,
    val coins: Int = 0,
    val gems: Int = 0,
    val chest: ChestTier? = null,
    val gifts: Int = 0,
)

data class DailyDealDef(
    val id: String,
    val heroId: String,
    val amount: Int,
    val costCoins: Int,
)

data class ClubMember(
    val name: String,
    val role: String,
    val trophies: Int,
    val heroId: String,
    val contributed: Int,
)

data class LotterySlice(
    val label: String,
    val coins: Int,
    val gems: Int,
    val colorHex: Long,
)

@Serializable
data class FriendEntry(
    val name: String,
    val heroId: String,
    val trophies: Int,
    val online: Boolean,
)

@Serializable
data class ChestSlot(
    val slotIndex: Int,
    val id: String,
    val tier: ChestTier,
    val unlockDurationSec: Int,
    val unlockEndsAtMs: Long? = null,
)

@Serializable
data class ChestRewardRoll(
    val tier: ChestTier,
    val chestName: String,
    val coins: Int,
    val gems: Int,
    val gifts: Int,
    val cards: Map<String, Int>,
)

@Serializable
data class PlayerProfile(
    val trophies: Int = 120,
    val coins: Int = 450,
    val gems: Int = 40,
    val bestScore: Int = 0,
    val wins: Int = 0,
    val matches: Int = 0,
    val totalElims: Int = 0,
    val dailyClaimedDate: String = "",
    val heroLevels: Map<String, Int> = FraggoData.defaultHeroLevels(),
    val unlockedSkins: Map<String, List<String>> = FraggoData.defaultUnlockedSkins(),
    val equippedSkins: Map<String, String> = FraggoData.defaultEquippedSkins(),
    val redeemedCodes: List<String> = emptyList(),
)

@Serializable
data class LobbyState(
    val battleDeck: List<String> = listOf("longshot", "drcrow", "andrometa", "ronin"),
    val selectedHeroId: String = "longshot",
    val chestSlots: List<ChestSlot?> = emptyList(),
    val heroCards: Map<String, Int> = FraggoData.defaultHeroCards(),
    val gifts: Int = 14,
    val claimedGiftsTiers: List<String> = emptyList(),
    val claimedTrophyTiers: List<String> = emptyList(),
    val seasonXp: Int = 140,
    val claimedSeasonTiers: List<String> = emptyList(),
    val claimedMissions: List<String> = emptyList(),
    val freeChestClaimedDate: String = "",
    val claimedDealIds: List<String> = emptyList(),
    val clubChestProgress: Int = 24,
    val clubChestMax: Int = 50,
    val clubChestClaimed: Boolean = false,
    val playerName: String = "Pilot",
    val lotteryFreeUsedDate: String = "",
    val piggyClaimedCount: Int = 0,
    val friends: List<FriendEntry> = FraggoData.defaultFriends(),
    val muted: Boolean = false,
    val autoFire: Boolean = false,
    val cameraMode: CameraMode = CameraMode.THIRD,
    val sensitivity: Float = 1.0f,
)

@Serializable
data class StoredDuelRoom(
    val roomId: String,
    val password: String,
    val hostName: String,
    val hostHeroId: String,
    val guestName: String? = null,
    val guestHeroId: String? = null,
    val started: Boolean = false,
    val roleIsHost: Boolean = true,
    val transport: String = "offline",
)

data class ArenaMatchResult(
    val victory: Boolean,
    val blueScore: Int,
    val redScore: Int,
    val blueKills: Int,
    val redKills: Int,
    val playerKills: Int,
    val playerDeaths: Int,
    val playerDamage: Int,
    val bunkersDestroyed: Int,
    val rewardCoins: Int,
    val rewardGems: Int,
    val rewardXp: Int,
    val rewardTrophies: Int,
    val giftsEarned: Int,
    val chestEarned: ChestTier?,
)

object FraggoData {
    const val ARENA_HALF_W = 30f
    const val ARENA_HALF_L = 48f
    const val MATCH_DURATION_SEC = 180f
    const val SCORE_ELIM = 150
    const val SCORE_BUNKER = 400
    const val SCORE_CORE = 1000

    val HEROES: List<HeroSpec> = listOf(
        HeroSpec(
            id = "longshot",
            name = "LONGSHOT",
            tagline = "Skyline Rail Sniper",
            role = HeroRoleClass.SNIPER,
            rarity = CardRarity.LEGENDARY,
            bio = "Sharp-eyed marksman with slicked silver hair, glowing cyan tactical goggles, a gold-trimmed cobalt trench coat, and an Apex scoped rail sniper rifle.",
            weaponName = "Apex Rail Sniper",
            weaponType = "Precision Rail Rifle",
            abilityName = "Piercing Lock",
            abilityDesc = "Fires a high-velocity cyan rail bolt straight through enemy armor.",
            abilityIcon = AbilityIconType.CROSSHAIR,
            ultimateName = "Deadeye Barrage",
            ultimateDesc = "Unleashes a precision triple-beam rail volley across the arena.",
            maxHp = 370, speed = 10.9f, fireRate = 1.55f, damage = 68, spread = 0.004f,
            range = 128f, magSize = 6, reloadTime = 1.4f, abilityCooldown = 5.8f,
            projectileSpeed = 0f, splashRadius = 0f,
            primaryColor = 0xFF0B74FF, secondaryColor = 0xFF1F2737, accentColor = 0xFFFACC15,
            gradFrom = 0xFF2563EB, gradTo = 0xFF082F6B,
            portraitRes = R.drawable.hero_longshot, artRes = R.drawable.hero_longshot_art,
            scopeType = "scope",
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.ATHLETIC_MALE,
                headgear = HeroHeadgear.LONGSHOT_GOGGLES,
                weaponStyle = HeroWeaponStyle.RAIL_SNIPER,
                skinColor = 0xFFE3A47D, skinShadeColor = 0xFFC4835E,
                hairColor = 0xFFE2E8F0, hairHighlightColor = 0xFFFFFFFF,
                irisColor = 0xFF0EA5E9, lipColor = 0xFFBD6F5F,
                pantsColor = 0xFF1E2433, bootColor = 0xFF0B74FF,
                trimColor = 0xFFFACC15, glowColor = 0xFF00B4FF,
            ),
        ),
        HeroSpec(
            id = "drcrow",
            name = "DR. CROW",
            tagline = "Plague Alchemy Specialist",
            role = HeroRoleClass.SPECIALIST,
            rarity = CardRarity.EPIC,
            bio = "Masked alchemist wearing a wide-brimmed plague hat, bone-white beak mask, glowing violet optics, and a purple-trimmed coat carrying volatile toxic vials.",
            weaponName = "Plague Vaporizer",
            weaponType = "Alchemical Blaster",
            abilityName = "Toxic Flask",
            abilityDesc = "Shatters a volatile purple vial that blasts and knocks back nearby foes.",
            abilityIcon = AbilityIconType.ZAP,
            ultimateName = "Violet Miasma",
            ultimateDesc = "Triggers a massive violet alchemy nova damaging enemies and restoring HP.",
            maxHp = 420, speed = 10.8f, fireRate = 3.6f, damage = 34, spread = 0.03f,
            range = 74f, magSize = 18, reloadTime = 1.3f, abilityCooldown = 6.2f,
            projectileSpeed = 42f, splashRadius = 3.8f,
            primaryColor = 0xFF211932, secondaryColor = 0xFF7E22CE, accentColor = 0xFFD946EF,
            gradFrom = 0xFF7E22CE, gradTo = 0xFF1A1038,
            portraitRes = R.drawable.hero_drcrow, artRes = R.drawable.hero_drcrow_art,
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.ATHLETIC_MALE,
                headgear = HeroHeadgear.PLAGUE_HAT,
                weaponStyle = HeroWeaponStyle.PLAGUE_LAUNCHER,
                skinColor = 0xFF1B1626, skinShadeColor = 0xFF110D19,
                hairColor = 0xFF1B1626, hairHighlightColor = 0xFF6B21A8,
                irisColor = 0xFFE879F9, lipColor = 0xFF1B1626,
                pantsColor = 0xFF171324, bootColor = 0xFF3E2723,
                trimColor = 0xFFA855F7, glowColor = 0xFFD946EF,
                hasMask = true,
            ),
        ),
        HeroSpec(
            id = "andrometa",
            name = "ANDROMETA",
            tagline = "Starlight Cyber Striker",
            role = HeroRoleClass.ASSAULT,
            rarity = CardRarity.RARE,
            bio = "Agile pearl-white and hot-pink cyber fighter sporting a short white-silver bob with a neon pink streak, glowing blue eyes, and a rapid plasma blaster.",
            weaponName = "Nova Plasma Pistol",
            weaponType = "Rapid Energy Sidearm",
            abilityName = "Phase Surge",
            abilityDesc = "Dashes forward in a sleek cyan-pink surge while recovering health.",
            abilityIcon = AbilityIconType.FLAME,
            ultimateName = "Supernova Drive",
            ultimateDesc = "Overcharges fire rate, speed, and armor with a radiant starlight burst.",
            maxHp = 405, speed = 11.8f, fireRate = 6.2f, damage = 25, spread = 0.025f,
            range = 76f, magSize = 26, reloadTime = 1.15f, abilityCooldown = 5.0f,
            projectileSpeed = 0f, splashRadius = 0f,
            primaryColor = 0xFFF8FAFC, secondaryColor = 0xFF1E1B2E, accentColor = 0xFFF43F8E,
            gradFrom = 0xFFEC4899, gradTo = 0xFF1E1B4B,
            portraitRes = R.drawable.hero_andrometa, artRes = R.drawable.hero_andrometa_art,
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.SLIM_FEMALE,
                headgear = HeroHeadgear.SHORT_BOB_PINK,
                weaponStyle = HeroWeaponStyle.PLASMA_PISTOL,
                skinColor = 0xFFE6AC8A, skinShadeColor = 0xFFC68A6A,
                hairColor = 0xFFF1F5F9, hairHighlightColor = 0xFFF43F8E,
                irisColor = 0xFF38BDF8, lipColor = 0xFFDF6880,
                pantsColor = 0xFF1D1A2D, bootColor = 0xFFF8FAFC,
                trimColor = 0xFFF43F8E, glowColor = 0xFF22D3EE,
            ),
        ),
        HeroSpec(
            id = "ronin",
            name = "RONIN",
            tagline = "Crimson Blade Sentinel",
            role = HeroRoleClass.TANK,
            rarity = CardRarity.LEGENDARY,
            bio = "Armored cyber-samurai crowned with a wide gold-rimmed kasa hat and flowing crimson ribbon, gold oni mask, red neck scarf, and razor shockwave katana.",
            weaponName = "Crimson Katana",
            weaponType = "Shockwave Blade",
            abilityName = "Blade Gale",
            abilityDesc = "Cleaves forward with a fierce crimson shockwave launching enemies back.",
            abilityIcon = AbilityIconType.SHIELD,
            ultimateName = "Dragon Tempest",
            ultimateDesc = "Gains heavy samurai armor, heals HP, and unleashes a massive crimson slash wave.",
            maxHp = 640, speed = 11.5f, fireRate = 2.8f, damage = 46, spread = 0.04f,
            range = 42f, magSize = 12, reloadTime = 1.0f, abilityCooldown = 5.5f,
            projectileSpeed = 48f, splashRadius = 4.2f,
            primaryColor = 0xFFDC2626, secondaryColor = 0xFF181822, accentColor = 0xFFFACC15,
            gradFrom = 0xFFDC2626, gradTo = 0xFF450A0A,
            portraitRes = R.drawable.hero_ronin, artRes = R.drawable.hero_ronin_art,
            scopeType = "none",
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.ATHLETIC_MALE,
                headgear = HeroHeadgear.KASA_HAT_ONI,
                weaponStyle = HeroWeaponStyle.KATANA,
                skinColor = 0xFFC78E6B, skinShadeColor = 0xFFA26D4E,
                hairColor = 0xFF1E1B24, hairHighlightColor = 0xFFDC2626,
                irisColor = 0xFFF5D0FE, lipColor = 0xFFD99A26,
                pantsColor = 0xFF171721, bootColor = 0xFFB91C1C,
                trimColor = 0xFFFACC15, glowColor = 0xFFEF4444,
                hasMask = true,
            ),
        ),
        HeroSpec(
            id = "ranger",
            name = "RANGER",
            tagline = "Tactical Street Striker",
            role = HeroRoleClass.ASSAULT,
            rarity = CardRarity.COMMON,
            bio = "Stylish street-tactical frontliner with swept dreadlocks, amber sunglasses, a bright yellow jacket over a black turtleneck, cyan pendant, and Flame Dash.",
            weaponName = "Viper Assault Rifle",
            weaponType = "Rapid Tactical Rifle",
            abilityName = "Flame Dash",
            abilityDesc = "Ignites forward in a fiery burst, dodging shots and restoring 90 HP.",
            abilityIcon = AbilityIconType.FLAME,
            ultimateName = "Blazing Salvo",
            ultimateDesc = "Overheats rifle for 5s with faster fire rate, speed boost, and fiery aura.",
            maxHp = 413, speed = 11.4f, fireRate = 7.5f, damage = 20, spread = 0.03f,
            range = 70f, magSize = 30, reloadTime = 1.25f, abilityCooldown = 5.0f,
            projectileSpeed = 0f, splashRadius = 0f,
            primaryColor = 0xFFFACC15, secondaryColor = 0xFF18181B, accentColor = 0xFF22D3EE,
            gradFrom = 0xFFFACC15, gradTo = 0xFF92400E,
            portraitRes = R.drawable.hero_ranger, artRes = R.drawable.hero_ranger_art,
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.ATHLETIC_MALE,
                headgear = HeroHeadgear.DREADS_SHADES,
                weaponStyle = HeroWeaponStyle.ASSAULT_RIFLE,
                skinColor = 0xFFA9714E, skinShadeColor = 0xFF835134,
                hairColor = 0xFF3E2F28, hairHighlightColor = 0xFF5D463B,
                irisColor = 0xFFD97706, lipColor = 0xFF7D4B38,
                pantsColor = 0xFF18181B, bootColor = 0xFF27272A,
                trimColor = 0xFF22D3EE, glowColor = 0xFF00E5FF,
            ),
        ),
        HeroSpec(
            id = "titan",
            name = "TITAN",
            tagline = "Crimson Cyber Juggernaut",
            role = HeroRoleClass.TANK,
            rarity = CardRarity.EPIC,
            bio = "Towering cyborg heavy featuring a cybernetic mohawk ridge, glowing amber eyes, bare muscular arms, and ribbed crimson-and-gunmetal siege armor.",
            weaponName = "Siege Riot Cannon",
            weaponType = "Heavy Rotary Cannon",
            abilityName = "Shield Smash",
            abilityDesc = "Raises heavy armor and slams forward with a shockwave knocking enemies back.",
            abilityIcon = AbilityIconType.SHIELD,
            ultimateName = "Juggernaut Rampage",
            ultimateDesc = "Gains massive iron armor, heals 200 HP, and unleashes a seismic slam.",
            maxHp = 775, speed = 9.2f, fireRate = 2.1f, damage = 44, spread = 0.05f,
            range = 36f, magSize = 10, reloadTime = 1.35f, abilityCooldown = 6.0f,
            projectileSpeed = 36f, splashRadius = 4.6f,
            primaryColor = 0xFF991B1B, secondaryColor = 0xFF1F242D, accentColor = 0xFFFB923C,
            gradFrom = 0xFFB91C1C, gradTo = 0xFF2E0B0B,
            portraitRes = R.drawable.hero_titan, artRes = R.drawable.hero_titan_art,
            scopeType = "none",
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.HEAVY_CYBORG,
                headgear = HeroHeadgear.CYBORG_MOHAWK,
                weaponStyle = HeroWeaponStyle.ROTARY_CANNON,
                skinColor = 0xFFD0A396, skinShadeColor = 0xFFAD7D72,
                hairColor = 0xFF241E20, hairHighlightColor = 0xFF991B1B,
                irisColor = 0xFFFB923C, lipColor = 0xFFA26860,
                pantsColor = 0xFF1F242D, bootColor = 0xFF2B1111,
                trimColor = 0xFF94A3B8, glowColor = 0xFFFB923C,
            ),
        ),
        HeroSpec(
            id = "vex",
            name = "VEX",
            tagline = "Phantom Cyber-Elf Sniper",
            role = HeroRoleClass.SNIPER,
            rarity = CardRarity.LEGENDARY,
            bio = "Pointed-ear cyber-elf marksman with ice-silver hair in a high bun, glowing orange and cyan facial circuits, matte-black stealth armor, and an Eclipse sniper rifle.",
            weaponName = "Eclipse Sniper Rifle",
            weaponType = "Precision Optic Rail",
            abilityName = "Tactical Scope",
            abilityDesc = "Locks on with a piercing rail shot that slices through enemies.",
            abilityIcon = AbilityIconType.CROSSHAIR,
            ultimateName = "Phantom Rail",
            ultimateDesc = "Fires a sweeping 3-beam precision rail volley across the arena.",
            maxHp = 325, speed = 10.6f, fireRate = 1.35f, damage = 64, spread = 0.004f,
            range = 120f, magSize = 6, reloadTime = 1.45f, abilityCooldown = 6.2f,
            projectileSpeed = 0f, splashRadius = 0f,
            primaryColor = 0xFF1A1E2B, secondaryColor = 0xFF333B52, accentColor = 0xFFC084FC,
            gradFrom = 0xFF581C87, gradTo = 0xFF0F172A,
            portraitRes = R.drawable.hero_vex, artRes = R.drawable.hero_vex_art,
            scopeType = "scope",
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.SLIM_FEMALE,
                headgear = HeroHeadgear.ELF_HIGH_BUN,
                weaponStyle = HeroWeaponStyle.STEALTH_SNIPER,
                skinColor = 0xFF9DAAC2, skinShadeColor = 0xFF7B879E,
                hairColor = 0xFFDCE6F5, hairHighlightColor = 0xFFFFFFFF,
                irisColor = 0xFF38BDF8, lipColor = 0xFF8B627D,
                pantsColor = 0xFF141720, bootColor = 0xFF1F2533,
                trimColor = 0xFFFB923C, glowColor = 0xFFC084FC,
            ),
        ),
        HeroSpec(
            id = "luna",
            name = "LUNA",
            tagline = "Orbital Cryo-Medic",
            role = HeroRoleClass.SUPPORT,
            rarity = CardRarity.RARE,
            bio = "White-haired field medic wearing white-framed optics and a cyan comms headset, dressed in a sleek white-and-teal suit with a glowing collar core.",
            weaponName = "Pulse Med-Blaster",
            weaponType = "Rapid Cryo-Pulse",
            abilityName = "Healing Drone",
            abilityDesc = "Commands her drone to emit a healing cyan wave restoring nearby allies.",
            abilityIcon = AbilityIconType.HEART,
            ultimateName = "Team Recovery",
            ultimateDesc = "Triggers a full-squad radiant recovery pulse healing all allies & boosting speed.",
            maxHp = 413, speed = 10.9f, fireRate = 4.5f, damage = 24, spread = 0.025f,
            range = 68f, magSize = 20, reloadTime = 1.2f, abilityCooldown = 6.5f,
            projectileSpeed = 42f, splashRadius = 2.8f,
            primaryColor = 0xFFF1F5F9, secondaryColor = 0xFF0E7490, accentColor = 0xFF22D3EE,
            gradFrom = 0xFF0891B2, gradTo = 0xFF164E63,
            portraitRes = R.drawable.hero_luna, artRes = R.drawable.hero_luna_art,
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.ATHLETIC_FEMALE,
                headgear = HeroHeadgear.MEDIC_HEADSET,
                weaponStyle = HeroWeaponStyle.MED_BLASTER,
                skinColor = 0xFFEDC2AA, skinShadeColor = 0xFFD09C82,
                hairColor = 0xFFEBF0F6, hairHighlightColor = 0xFFFFFFFF,
                irisColor = 0xFFDB2777, lipColor = 0xFFB85A62,
                pantsColor = 0xFF0E7490, bootColor = 0xFFF1F5F9,
                trimColor = 0xFF334155, glowColor = 0xFF22D3EE,
            ),
        ),
        HeroSpec(
            id = "bolt",
            name = "BOLT",
            tagline = "Winged Arc Specialist",
            role = HeroRoleClass.SPECIALIST,
            rarity = CardRarity.EPIC,
            bio = "Electric-blue haired aerial specialist in a white-and-blue winged coat with gold lining, wielding a massive Volt Energy Cannon with a glowing cyan core.",
            weaponName = "Volt Energy Cannon",
            weaponType = "Heavy Plasma Cannon",
            abilityName = "EMP Blast",
            abilityDesc = "Releases an electric shockwave damaging, knocking back, and disrupting foes.",
            abilityIcon = AbilityIconType.ZAP,
            ultimateName = "Overvolt Storm",
            ultimateDesc = "Charges into electric overdrive firing rapid plasma bolts with a huge EMP nova.",
            maxHp = 388, speed = 11.2f, fireRate = 5.4f, damage = 28, spread = 0.03f,
            range = 72f, magSize = 24, reloadTime = 1.3f, abilityCooldown = 6.0f,
            projectileSpeed = 0f, splashRadius = 0f,
            primaryColor = 0xFFF1F5F9, secondaryColor = 0xFF1D4ED8, accentColor = 0xFF38BDF8,
            gradFrom = 0xFF2563EB, gradTo = 0xFF0C4A6E,
            portraitRes = R.drawable.hero_bolt, artRes = R.drawable.hero_bolt_art,
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.ATHLETIC_MALE,
                headgear = HeroHeadgear.SPIKY_WING_ANIME,
                weaponStyle = HeroWeaponStyle.VOLT_CANNON,
                skinColor = 0xFFF2CCB3, skinShadeColor = 0xFFD4A78B,
                hairColor = 0xFF1E90FF, hairHighlightColor = 0xFF67E8F9,
                irisColor = 0xFF2563EB, lipColor = 0xFFCA8A74,
                pantsColor = 0xFFE2E8F0, bootColor = 0xFF1D4ED8,
                trimColor = 0xFFF59E0B, glowColor = 0xFF00E5FF,
            ),
        ),
        HeroSpec(
            id = "drake",
            name = "DRAKE",
            tagline = "Shadow Tech Engineer",
            role = HeroRoleClass.ENGINEER,
            rarity = CardRarity.LEGENDARY,
            bio = "Hooded shadow-tech operative concealed behind a dark respirator mask with glowing purple slit eyes, neon-purple hood lining, triangle chest core, and sentry turrets.",
            weaponName = "Void Tech Carbine",
            weaponType = "Precision Tech Rifle",
            abilityName = "Deployable Turret",
            abilityDesc = "Drops an auto-turret that tracks and fires on nearby enemies.",
            abilityIcon = AbilityIconType.WRENCH,
            ultimateName = "Apex Arsenal",
            ultimateDesc = "Deploys twin overcharged sentry turrets pulsing electric shockwaves.",
            maxHp = 438, speed = 10.4f, fireRate = 4.0f, damage = 30, spread = 0.025f,
            range = 76f, magSize = 22, reloadTime = 1.35f, abilityCooldown = 7.5f,
            projectileSpeed = 40f, splashRadius = 2.8f,
            primaryColor = 0xFF161522, secondaryColor = 0xFF6B21A8, accentColor = 0xFFD946EF,
            gradFrom = 0xFF7E22CE, gradTo = 0xFF0F1020,
            portraitRes = R.drawable.hero_drake, artRes = R.drawable.hero_drake_art,
            visual = HeroVisualConfig(
                bodyBuild = HeroBodyBuild.ATHLETIC_MALE,
                headgear = HeroHeadgear.SHADOW_HOOD,
                weaponStyle = HeroWeaponStyle.TECH_CARBINE,
                skinColor = 0xFF3E355C, skinShadeColor = 0xFF28223E,
                hairColor = 0xFF14131E, hairHighlightColor = 0xFFA855F7,
                irisColor = 0xFFE879F9, lipColor = 0xFF14131E,
                pantsColor = 0xFF12111C, bootColor = 0xFF27223B,
                trimColor = 0xFFA855F7, glowColor = 0xFFD946EF,
                hasMask = true,
            ),
        ),
    )

    val HERO_MAP: Map<String, HeroSpec> = HEROES.associateBy { it.id }

    fun heroById(id: String): HeroSpec = HERO_MAP[id] ?: HEROES.first()

    val HERO_SKINS: Map<String, List<HeroSkinDef>> = mapOf(
        "longshot" to listOf(
            HeroSkinDef("default", "Cobalt Gold", CardRarity.LEGENDARY, 0xFF38BDF8, null, "free"),
            HeroSkinDef("arctic_aim", "Arctic Scope", CardRarity.EPIC, 0xFFE2E8F0, 0x55E2E8F0, "coins", 240),
        ),
        "drcrow" to listOf(
            HeroSkinDef("default", "Plague Violet", CardRarity.EPIC, 0xFFC084FC, null, "free"),
            HeroSkinDef("toxin_green", "Blight Chemist", CardRarity.EPIC, 0xFF4ADE80, 0x554ADE80, "coins", 240),
        ),
        "andrometa" to listOf(
            HeroSkinDef("default", "Starlight Pink", CardRarity.RARE, 0xFFF43F8E, null, "free"),
            HeroSkinDef("nova_cyan", "Cyber Cyan", CardRarity.EPIC, 0xFF22D3EE, 0x5522D3EE, "coins", 220),
        ),
        "ronin" to listOf(
            HeroSkinDef("default", "Crimson Gold", CardRarity.LEGENDARY, 0xFFEF4444, null, "free"),
            HeroSkinDef("jade_blade", "Jade Shogun", CardRarity.LEGENDARY, 0xFF10B981, 0x5510B981, "gems", 30),
        ),
        "ranger" to listOf(
            HeroSkinDef("default", "Tactical Yellow", CardRarity.COMMON, 0xFFFACC15, null, "free"),
            HeroSkinDef("cyber_volt", "Neon Striker", CardRarity.RARE, 0xFF38BDF8, 0x5538BDF8, "code", codeName = "FREESKIN"),
            HeroSkinDef("solar_ops", "Solar Ops", CardRarity.EPIC, 0xFFFB923C, 0x55FB923C, "coins", 220),
        ),
        "titan" to listOf(
            HeroSkinDef("default", "Crimson Siege", CardRarity.EPIC, 0xFFEF4444, null, "free"),
            HeroSkinDef("iron_guard", "Iron Bastion", CardRarity.EPIC, 0xFF94A3B8, 0x5594A3B8, "coins", 260),
            HeroSkinDef("magma_core", "Magma Core", CardRarity.LEGENDARY, 0xFFF97316, 0x55F97316, "gems", 30),
        ),
        "vex" to listOf(
            HeroSkinDef("default", "Eclipse Stealth", CardRarity.LEGENDARY, 0xFFC084FC, null, "free"),
            HeroSkinDef("solar_baron", "Solar Ghost", CardRarity.LEGENDARY, 0xFF38BDF8, 0x5538BDF8, "code", codeName = "SOLARIS"),
            HeroSkinDef("crimson_eye", "Crimson Optic", CardRarity.EPIC, 0xFFF43F5E, 0x55F43F5E, "gems", 35),
        ),
        "luna" to listOf(
            HeroSkinDef("default", "Cryo Medic", CardRarity.RARE, 0xFF22D3EE, null, "free"),
            HeroSkinDef("emerald_aid", "Emerald Aid", CardRarity.RARE, 0xFF34D399, 0x5534D399, "coins", 200),
            HeroSkinDef("aurora_wing", "Aurora Pulse", CardRarity.EPIC, 0xFFA855F7, 0x55A855F7, "gems", 25),
        ),
        "bolt" to listOf(
            HeroSkinDef("default", "Arc Storm", CardRarity.EPIC, 0xFF38BDF8, null, "free"),
            HeroSkinDef("hyper_volt", "Hyper Volt", CardRarity.EPIC, 0xFFA855F7, 0x55A855F7, "coins", 240),
            HeroSkinDef("gold_spark", "Plasma Gold", CardRarity.LEGENDARY, 0xFFFACC15, 0x55FACC15, "gems", 30),
        ),
        "drake" to listOf(
            HeroSkinDef("default", "Void Engineer", CardRarity.LEGENDARY, 0xFFA855F7, null, "free"),
            HeroSkinDef("neon_wraith", "Neon Wraith", CardRarity.EPIC, 0xFF22D3EE, 0x5522D3EE, "coins", 280),
            HeroSkinDef("blood_synth", "Crimson Synth", CardRarity.LEGENDARY, 0xFFF43F5E, 0x55F43F5E, "gems", 35),
        ),
    )

    val GIFT_CODES: List<GiftCodeDef> = listOf(
        GiftCodeDef("FREESKIN", "Unlocks RANGER · Neon Striker skin +100 Coins", coins = 100, skinHeroId = "ranger", skinId = "cyber_volt"),
        GiftCodeDef("SOLARIS", "Unlocks VEX · Solar Ghost skin +15 Gems", gems = 15, skinHeroId = "vex", skinId = "solar_baron"),
        GiftCodeDef("FRAGGO", "Starter Bundle: +250 Coins & +20 Gems", coins = 250, gems = 20),
    )

    val ARENA_OBSTACLES: List<ObstacleRect> = listOf(
        ObstacleRect("mid-bridge", -11f, 11f, -6.5f, 6.5f, 2.4f, "platform"),
        ObstacleRect("west-deck", -28f, -21f, -12f, 12f, 2.8f, "platform"),
        ObstacleRect("east-deck", 21f, 28f, -12f, 12f, 2.8f, "platform"),
        ObstacleRect("mid-col-nw", -13.2f, -11.4f, -12.5f, -10.5f, 5.2f, "pillar"),
        ObstacleRect("mid-col-ne", 11.4f, 13.2f, -12.5f, -10.5f, 5.2f, "pillar"),
        ObstacleRect("mid-col-sw", -13.2f, -11.4f, 10.5f, 12.5f, 5.2f, "pillar"),
        ObstacleRect("mid-col-se", 11.4f, 13.2f, 10.5f, 12.5f, 5.2f, "pillar"),
        ObstacleRect("b-wall-mid-w", -12.5f, -6.5f, 19.0f, 20.8f, 2.5f, "wall"),
        ObstacleRect("b-wall-mid-e", 6.5f, 12.5f, 19.0f, 20.8f, 2.5f, "wall"),
        ObstacleRect("b-cov-wing-w", -20.5f, -15.5f, 23.0f, 24.6f, 2.1f, "cover"),
        ObstacleRect("b-cov-wing-e", 15.5f, 20.5f, 23.0f, 24.6f, 2.1f, "cover"),
        ObstacleRect("b-spawn-l", -11.5f, -5.2f, 33.0f, 34.8f, 2.6f, "wall"),
        ObstacleRect("b-spawn-r", 5.2f, 11.5f, 33.0f, 34.8f, 2.6f, "wall"),
        ObstacleRect("r-wall-mid-w", -12.5f, -6.5f, -20.8f, -19.0f, 2.5f, "wall"),
        ObstacleRect("r-wall-mid-e", 6.5f, 12.5f, -20.8f, -19.0f, 2.5f, "wall"),
        ObstacleRect("r-cov-wing-w", -20.5f, -15.5f, -24.6f, -23.0f, 2.1f, "cover"),
        ObstacleRect("r-cov-wing-e", 15.5f, 20.5f, -24.6f, -23.0f, 2.1f, "cover"),
        ObstacleRect("r-spawn-l", -11.5f, -5.2f, -34.8f, -33.0f, 2.6f, "wall"),
        ObstacleRect("r-spawn-r", 5.2f, 11.5f, -34.8f, -33.0f, 2.6f, "wall"),
        ObstacleRect("house-b-w", -19.2f, -12.6f, 12.2f, 17.8f, 5.0f, "house"),
        ObstacleRect("house-b-e", 12.6f, 19.2f, 12.2f, 17.8f, 5.0f, "house"),
        ObstacleRect("house-r-w", -19.2f, -12.6f, -17.8f, -12.2f, 5.0f, "house"),
        ObstacleRect("house-r-e", 12.6f, 19.2f, -17.8f, -12.2f, 5.0f, "house"),
        ObstacleRect("house-mid-w", -20.5f, -16.5f, -6.8f, -3.0f, 4.4f, "house"),
        ObstacleRect("house-mid-e", 16.5f, 20.5f, 3.0f, 6.8f, 4.4f, "house"),
    )

    val SOLID_WALLS: List<ObstacleRect> = ARENA_OBSTACLES.filter { it.style != "platform" }

    val JUMP_PADS: List<JumpPadDef> = listOf(
        JumpPadDef("jpad-mid-w", -15.5f, 0f, 2.2f),
        JumpPadDef("jpad-mid-e", 15.5f, 0f, 2.2f),
        JumpPadDef("jpad-b-w", -18f, 27f, 2.0f),
        JumpPadDef("jpad-b-e", 18f, 27f, 2.0f),
        JumpPadDef("jpad-r-w", -18f, -27f, 2.0f),
        JumpPadDef("jpad-r-e", 18f, -27f, 2.0f),
    )

    val DAILY_MISSIONS: List<MissionDef> = listOf(
        MissionDef("play_1", "Play 1 Arena Match", 1, 120, 5, 6, 60) { it.matches },
        MissionDef("elim_3", "Score 3 Eliminations", 3, 150, 8, 10, 90) { it.totalElims },
        MissionDef("elim_10", "Score 10 Eliminations", 10, 260, 15, 20, 140) { it.totalElims },
        MissionDef("win_1", "Win 1 Team Battle", 1, 220, 12, 14, 120) { it.wins },
    )

    val TROPHY_ROAD: List<TrophyMilestone> = listOf(
        TrophyMilestone("tr_0", 0, "Arena 1", "Starter Pack", coins = 100, gems = 10, chest = ChestTier.WOOD),
        TrophyMilestone("tr_40", 40, "Arena 1", "Rookie Vault", coins = 180, gems = 15, gifts = 10),
        TrophyMilestone("tr_90", 90, "Arena 2", "Silver Cache", chest = ChestTier.SILVER, coins = 150),
        TrophyMilestone("tr_150", 150, "Arena 2", "Striker Bonus", coins = 260, gems = 25, gifts = 18),
        TrophyMilestone("tr_220", 220, "Arena 3", "Gold Crate", chest = ChestTier.GOLD, gems = 20),
        TrophyMilestone("tr_320", 320, "Arena 4", "Elite Bounty", coins = 400, gems = 35, gifts = 28),
        TrophyMilestone("tr_450", 450, "Arena 5", "Inferno Vault", chest = ChestTier.INFERNO, gems = 40),
        TrophyMilestone("tr_600", 600, "Champion", "Champion Crown", coins = 800, gems = 75, chest = ChestTier.INFERNO),
    )

    val GIFTS_HUNT_TIERS: List<GiftsHuntTier> = listOf(
        GiftsHuntTier("gh_1", 10, "150 Coins", coins = 150),
        GiftsHuntTier("gh_2", 25, "Wooden Chest", chest = ChestTier.WOOD),
        GiftsHuntTier("gh_3", 45, "RANGER x6 Cards", cardHero = "ranger", cardAmount = 6),
        GiftsHuntTier("gh_4", 70, "Silver Chest", chest = ChestTier.SILVER),
        GiftsHuntTier("gh_5", 100, "25 Gems", gems = 25),
        GiftsHuntTier("gh_6", 140, "Gold Chest", chest = ChestTier.GOLD),
        GiftsHuntTier("gh_7", 185, "VEX x8 Cards", cardHero = "vex", cardAmount = 8),
        GiftsHuntTier("gh_8", 240, "Inferno Chest", chest = ChestTier.INFERNO, gems = 35),
    )

    val SEASON_PASS_TIERS: List<SeasonPassTier> = listOf(
        SeasonPassTier("sp_1", 100, "120 Coins", coins = 120, gifts = 6),
        SeasonPassTier("sp_2", 250, "Silver Chest", chest = ChestTier.SILVER),
        SeasonPassTier("sp_3", 450, "20 Gems", gems = 20, gifts = 10),
        SeasonPassTier("sp_4", 700, "Gold Chest", chest = ChestTier.GOLD),
        SeasonPassTier("sp_5", 1000, "350 Coins + 18 Gifts", coins = 350, gifts = 18),
        SeasonPassTier("sp_6", 1400, "Inferno Chest", chest = ChestTier.INFERNO, gems = 30),
    )

    val DAILY_DEALS: List<DailyDealDef> = listOf(
        DailyDealDef("deal_ranger", "ranger", 4, 140),
        DailyDealDef("deal_luna", "luna", 3, 160),
        DailyDealDef("deal_bolt", "bolt", 3, 240),
        DailyDealDef("deal_drake", "drake", 2, 320),
    )

    val CLUB_MEMBERS: List<ClubMember> = listOf(
        ClubMember("NovaStrike", "Leader", 780, "vex", 12),
        ClubMember("IronFist", "Co-Lead", 620, "titan", 7),
        ClubMember("VoltRunner", "Member", 495, "bolt", 5),
        ClubMember("ShadeCraft", "Member", 410, "drake", 4),
    )

    val LOTTERY_SLICES: List<LotterySlice> = listOf(
        LotterySlice("120 Coins", 120, 0, 0xFFEF4444),
        LotterySlice("15 Gems", 0, 15, 0xFFFACC15),
        LotterySlice("250 Coins", 250, 0, 0xFF22C55E),
        LotterySlice("8 Gems", 0, 8, 0xFF06B6D4),
        LotterySlice("500 Coins", 500, 0, 0xFF3B82F6),
        LotterySlice("30 Gems", 0, 30, 0xFFA855F7),
    )

    fun defaultHeroLevels(): Map<String, Int> = HEROES.associate { it.id to 1 }
    fun defaultUnlockedSkins(): Map<String, List<String>> = HEROES.associate { it.id to listOf("default") }
    fun defaultEquippedSkins(): Map<String, String> = HEROES.associate { it.id to "default" }
    fun defaultHeroCards(): Map<String, Int> = mapOf(
        "longshot" to 5, "drcrow" to 5, "andrometa" to 6, "ronin" to 4,
        "ranger" to 6, "titan" to 4, "vex" to 3, "luna" to 5, "bolt" to 3, "drake" to 2,
    )

    fun defaultFriends(): List<FriendEntry> = listOf(
        FriendEntry("NovaStrike", "vex", 780, true),
        FriendEntry("IronFist", "titan", 620, true),
        FriendEntry("VoltRunner", "bolt", 495, false),
        FriendEntry("ShadeCraft", "drake", 410, true),
    )

    fun defaultChestSlots(nowMs: Long = System.currentTimeMillis()): List<ChestSlot?> = listOf(
        ChestSlot(0, "chest_init_0_$nowMs", ChestTier.WOOD, ChestTier.WOOD.unlockSec, nowMs - 1000L),
        ChestSlot(1, "chest_init_1_$nowMs", ChestTier.SILVER, ChestTier.SILVER.unlockSec, null),
        null,
        null,
    )

    fun getUpgradeCost(level: Int): Int = 150 * level.coerceAtLeast(1)
    fun getCardsNeededForLevel(level: Int): Int = 4 + (level.coerceAtLeast(1) - 1) * 4
    fun getLevelBonus(level: Int): Float = 1f + (level.coerceAtLeast(1) - 1) * 0.1f

    fun getArenaForTrophies(trophies: Int): Triple<String, Int, Int> = when {
        trophies >= 600 -> Triple("Champion League", 6, 1000)
        trophies >= 450 -> Triple("Inferno Arena", 5, 600)
        trophies >= 320 -> Triple("Cyber Dome", 4, 450)
        trophies >= 220 -> Triple("Sky Citadel", 3, 320)
        trophies >= 90 -> Triple("Solaris Ring", 2, 220)
        else -> Triple("Training Yard", 1, 90)
    }

    fun getRankTier(trophies: Int): String = when {
        trophies >= 500 -> "Champion"
        trophies >= 300 -> "Diamond"
        trophies >= 180 -> "Gold"
        trophies >= 100 -> "Silver"
        else -> "Bronze"
    }

    fun rollChestReward(tier: ChestTier): ChestRewardRoll {
        val rng = java.util.Random()
        val coins = tier.coinsMin + rng.nextInt((tier.coinsMax - tier.coinsMin + 1).coerceAtLeast(1))
        val gems = tier.gemsMin + rng.nextInt((tier.gemsMax - tier.gemsMin + 1).coerceAtLeast(1))
        val numStacks = if (tier == ChestTier.INFERNO || tier == ChestTier.GOLD) 3 else 2
        val picks = linkedMapOf<String, Int>()
        var remaining = tier.cardsCount
        for (i in 0 until numStacks) {
            if (remaining <= 0) break
            val hero = HEROES[rng.nextInt(HEROES.size)].id
            val amt = if (i == numStacks - 1) remaining else (remaining / (numStacks - i)).coerceAtLeast(1)
            picks[hero] = (picks[hero] ?: 0) + amt
            remaining -= amt
        }
        return ChestRewardRoll(
            tier = tier,
            chestName = tier.title,
            coins = coins,
            gems = gems,
            gifts = tier.giftsBonus,
            cards = picks,
        )
    }

    fun getEquippedSkin(profile: PlayerProfile, heroId: String): HeroSkinDef {
        val skins = HERO_SKINS[heroId] ?: HERO_SKINS.getValue("ranger")
        val equipped = profile.equippedSkins[heroId] ?: "default"
        return skins.firstOrNull { it.id == equipped } ?: skins.first()
    }

    fun generate8DigitRoomId(): String {
        val num = 10000000 + java.security.SecureRandom().nextInt(90000000)
        return num.toString()
    }
}
