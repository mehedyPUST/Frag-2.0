# FRAGGO — React & Three.js Arena Hero Shooter

Fast-paced 3D arena hero shooter rewritten from Android (`Frag-2.0`) to **React + TypeScript + Vite + Tailwind CSS + Three.js**.

## Key Features
- **10 Unique 3D Heroes**: Longshot, Dr. Crow, Andrometa, Ronin, Ranger, Titan, Vex, Luna, Bolt, and Drake — each with custom composite 3D rigs, weapons, abilities, ultimates, upgrades, and skins.
- **Instant 4-Hero Squad Switching**: Swap between your 4-hero Battle Deck live during combat (`1–4` keys or tap portrait).
- **4 Game Modes**: 4v4 Classic (Bunkers & Core), 2x Mayhem, 1v1 Duel Room (8-digit room code + AI bot option), and Practice Range.
- **3-Tier Win-Streak Box System** with dramatic multi-tap animated opening:
  - **Common Box** (`1 Match Win`): **3H** unlock timer · **50–100 Coins** + **Common hero cards**
  - **Rare Box** (`2 Wins in a Row`): **6H** unlock timer · **100–200 Coins** + **Rare hero cards**
  - **Legendary Box** (`3+ Wins in a Row`): **12H** unlock timer · **200–1000 Coins** + **Legendary hero cards**
- **Lobby & Progression**: Sunset rooftop 3D hero showcase (drag to spin), Shop, Deck Builder, Trophy Road, Gifts Hunt, FRAG Pass & Quests, Lucky Lottery Wheel, Club Chest, Gift Codes (`FRAGGO`, `FREESKIN`, `SOLARIS`), and local save persistence.

## Controls
- **Desktop**: `WASD`/Arrows to move, Mouse drag to look/fire, `Shift` / Right-Click to aim, `Space` to jump, `R` reload, `E` skill, `Q` ultimate, `1–4` switch hero, `Tab` scoreboard, `Esc` pause.
- **Mobile / Touch**: Left joystick, right drag-to-look, dedicated FIRE / AIM / JMP / RLD / SKL / ULT buttons.

## Development
```bash
npm install
npm run dev
npm run build
```