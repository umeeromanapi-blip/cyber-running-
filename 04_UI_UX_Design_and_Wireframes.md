# UI/UX Design System & Screen Wireframes
## Advanced Endless Runner Game
**Document Reference:** UI-DES-004  
**Design Standard:** Modern Glassmorphism & High-Octane Cyberpunk Arcade  
**Status:** Approved  
**Lead Designer:** Senior Principal UI/UX Architect  

---

## 1. Design System & Visual Tokens

### 1.1 Color Palette & Theme Tokens
```
Primary Brand:      #00F2FE  (Neon Cyan)     ── Active Highlights & High Velocity VFX
Secondary Brand:    #F72585  (Vibrant Magenta)── Danger / Critical Hazards / Multipliers
Accent Brand:       #FFD166  (Arcade Gold)    ── Coins, Stars & Legendary Rewards
Success State:      #06D6A0  (Emerald Mint)   ── Shields, Healing, XP Gains
Warning State:      #FF9E00  (Amber Orange)   ── Hazard Warnings, DDA Alerts
Background Base:    #0B0F19  (Deep Void Navy) ── Canvas Background
Surface Card:       #161F30  (Glass Navy)     ── Floating Cards (with 12px blur)
Text Primary:       #F8FAFC  (Pure Ice White) ── Titles, Scores, Primary Labels
Text Muted:         #94A3B8  (Slate Blue)     ── Descriptions, Secondary Stats
```

### 1.2 Typography Hierarchy
- **Game Titles & Counters:** `Orbitron` / `Teko` (Bold, Display Uppercase, Letter-spacing 2px).
- **Sub-Headings & Labels:** `Outfit` / `Rajdhani` (Semi-Bold, Crisp Geometry).
- **Body & Descriptions:** `Inter` / `Roboto` (Clean, High-Readability at 60 FPS).

---

## 2. Global Navigation & Screen Transition Flow

```mermaid
stateDiagram-v2
    [*] --> Screen_01_Splash
    Screen_01_Splash --> Screen_02_LoginProfile: Check Auth / Local Save
    Screen_02_LoginProfile --> Screen_03_MainMenu: Profile Loaded
    
    Screen_03_MainMenu --> Screen_04_CharacterSelect: Character Button
    Screen_03_MainMenu --> Screen_05_WorldSelect: World Map Button
    Screen_03_MainMenu --> Screen_06_ModeSelect: Play / Mode Select
    Screen_03_MainMenu --> Screen_11_Shop: Shop Button
    Screen_03_MainMenu --> Screen_12_Missions: Missions Button
    Screen_03_MainMenu --> Screen_13_Achievements: Achievements Button
    Screen_03_MainMenu --> Screen_14_Leaderboard: Leaderboard Button
    Screen_03_MainMenu --> Screen_15_Settings: Settings Button

    Screen_06_ModeSelect --> Screen_07_GameplayHUD: Launch Game Run
    
    Screen_07_GameplayHUD --> Screen_08_PauseModal: Pause Pressed / Blur
    Screen_08_PauseModal --> Screen_07_GameplayHUD: Resume
    Screen_08_PauseModal --> Screen_03_MainMenu: Quit Run

    Screen_07_GameplayHUD --> Screen_09_ReviveModal: Fatal Collision (Revives Left)
    Screen_09_ReviveModal --> Screen_07_GameplayHUD: Revive Purchased (Ghost Mode)
    Screen_09_ReviveModal --> Screen_10_GameOverResults: Timer Expired / Declined
    
    Screen_07_GameplayHUD --> Screen_10_GameOverResults: Fatal Collision (No Revives)
    
    Screen_10_GameOverResults --> Screen_07_GameplayHUD: Play Again
    Screen_10_GameOverResults --> Screen_03_MainMenu: Main Menu
```

---

## 3. Comprehensive Wireframes for All 15 Screens

### Screen 01: Splash Screen
```
+-----------------------------------------------------------------------+
|                                                                       |
|                          [ GAME LOGO GLOW ]                           |
|                       ADVANCED ENDLESS RUNNER                         |
|                                                                       |
|                                                                       |
|                         [ SPINNER ANIMATION ]                         |
|                                                                       |
|                      Loading Game Assets (78%)...                     |
|           [========================================--------]          |
|                                                                       |
|                     Powered by High-Octane Engine                     |
+-----------------------------------------------------------------------+
```

### Screen 02: Login / Guest Profile Screen
```
+-----------------------------------------------------------------------+
| [ TOP BAR: v2.0-PROD ]                                                |
|                                                                       |
|                        WELCOME RUNNER                                 |
|               Select Your Identity to Sync Progress                   |
|                                                                       |
|   +---------------------------------------------------------------+   |
|   |  (•) GUEST PROFILE (Offline-Enabled)                          |   |
|   |      Local Save on this Device                                |   |
|   +---------------------------------------------------------------+   |
|   |  ( ) CLOUD ACCOUNT LOGIN                                      |   |
|   |      [ Sign in with Google / Email / Discord ]                |   |
|   +---------------------------------------------------------------+   |
|                                                                       |
|                 Player Handle: [ NeonRacer_99  ]                      |
|                                                                       |
|                     [ >>> ENTER GAME HUB <<< ]                        |
+-----------------------------------------------------------------------+
```

### Screen 03: Main Menu (Game Hub)
```
+-----------------------------------------------------------------------+
| [LVL 14] NeonRacer_99   [XP ||||||.... 65%]   🪙 24,500   💎 45   [⚙️]|
+-----------------------------------------------------------------------+
|                                                                       |
|                          [ 3D CHARACTER PREVIEW ]                     |
|                              (Idle Stance)                            |
|                                                                       |
|                    High Score: 248,920  |  Best: 12,450m              |
|                                                                       |
|                  +-----------------------------------+                |
|                  |       [ ▶ START RUN (PLAY) ]      |                |
|                  +-----------------------------------+                |
|                                                                       |
|  [ 👤 HEROES ]  [ 🌍 WORLDS ]  [ 🛒 SHOP ]  [ 🎯 MISSIONS ]  [ 🏆 RANKS ]|
+-----------------------------------------------------------------------+
```

### Screen 04: Character Selection & Customization
```
+-----------------------------------------------------------------------+
| [< BACK]                   CHARACTER ROSTER               🪙 24,500   |
+-----------------------------------------------------------------------+
|  < [PREV]                                                   [NEXT] >  |
|                                                                       |
|                         [ 3D MODEL: ARIA ]                            |
|                                                                       |
|   Name: ARIA (The Cyberblade)            Ability: Double Jump         |
|   Speed: [||||||||..] +10%               Passives: Air Glide          |
|   Jump:  [|||||||||.] +15%               Status: UNLOCKED             |
|                                                                       |
|   Skin: [Cyber Blue]  [Neon Pink]  [Gold Cyber]                       |
|                                                                       |
|                         [ SELECT CHARACTER ]                          |
+-----------------------------------------------------------------------+
```

### Screen 05: Environment / World Selection
```
+-----------------------------------------------------------------------+
| [< BACK]                   WORLD SELECTION                            |
+-----------------------------------------------------------------------+
|  [ 1. NEO-TOKYO ]      [ 2. BIOLUMINESCENT ]    [ 3. DUNE RUINS ]     |
|    Status: SELECTED         Status: UNLOCKED         Status: UNLOCKED |
|    Speed: 1.0x              Speed: 1.05x             Speed: 1.10x     |
|                                                                       |
|  [ 4. GLACIER PASS ]   [ 5. VOLCANO CALDERA]    [ 6. STAR STATION ]   |
|    Status: UNLOCKED         Status: LOCKED (Lvl 18)  Status: LOCKED   |
|    Speed: 1.15x             Req: 5,000 Coins         Req: 50 Gems     |
|                                                                       |
|                         [ CONFIRM BIOME ]                             |
+-----------------------------------------------------------------------+
```

### Screen 06: Game Mode Selection
```
+-----------------------------------------------------------------------+
| [< BACK]                   SELECT GAME MODE                           |
+-----------------------------------------------------------------------+
|  +---------------------------+   +---------------------------------+  |
|  | [CLASSIC ENDLESS]         |   | [TIME ATTACK (2 MIN)]           |  |
|  | Standard procedural run   |   | High speed against clock        |  |
|  | DDA Dynamic Difficulty    |   | Collect Chrono Orbs for time    |  |
|  | Multiplier Scaling        |   | Multiplier: 1.5x Score          |  |
|  +---------------------------+   +---------------------------------+  |
|  +---------------------------+   +---------------------------------+  |
|  | [HARDCORE SURVIVAL]       |   | [AI ULTIMATE CHALLENGE]         |  |
|  | 1 Life, Zero Revives      |   | Adaptive predictive hazards     |  |
|  | Max Speed from Start      |   | High Stakes / Extreme Leaderboard| 
|  +---------------------------+   +---------------------------------+  |
+-----------------------------------------------------------------------+
```

### Screen 07: Gameplay Active HUD Screen
```
+-----------------------------------------------------------------------+
| [II PAUSE]  SCORE: 0148,290 (x3 Multiplier)          🪙 142   [❤️ ❤️ 🤍] |
+-----------------------------------------------------------------------+
|  DISTANCE: 2,410m               POWER-UP: [🧲 MAGNET ||||||.. 4.2s]   |
|                                                                       |
|                                                                       |
|                 [ 3D PERSPECTIVE GAMEPLAY TRACK ]                     |
|                                                                       |
|       Lane -1 (Left)      Lane 0 (Center)       Lane +1 (Right)       |
|            |                     |                     |              |
|            |                [ HAZARD ]                 |              |
|            |                     |                     |              |
|         [COINS]                  |                  [POWER-UP]        |
|            |                     |                     |              |
|            |             [ PLAYER RUNNER ]             |              |
|                                                                       |
|  [ DDA Alert: Speed Increasing! ▲ ]        [ ⚡ Near-Miss: +50 pts ]  |
+-----------------------------------------------------------------------+
```

### Screen 08: In-Game Pause Modal
```
+-----------------------------------------------------------------------+
|                     || GAMEPLAY PAUSED ||                             |
|                                                                       |
|   Current Distance: 2,410m                 Coins Collected: 142       |
|   Active Multiplier: 3x                    Current Score: 148,290     |
|                                                                       |
|                     +---------------------------+                     |
|                     |     [ ▶ RESUME RUN ]      |                     |
|                     +---------------------------+                     |
|                     |     [ 🔄 RESTART RUN ]    |                     |
|                     +---------------------------+                     |
|                     |     [ ⚙️ SETTINGS ]       |                     |
|                     +---------------------------+                     |
|                     |     [ 🚪 QUIT TO MENU ]   |                     |
|                     +---------------------------+                     |
+-----------------------------------------------------------------------+
```

### Screen 09: Revive Prompt Modal (Anti-Exploit Counter)
```
+-----------------------------------------------------------------------+
|                           RUNNER DOWN!                                |
|                                                                       |
|                        REVIVE CHANCE [ 1 / 3 ]                        |
|                                                                       |
|                             [ 05 SECONDS ]                            |
|                                                                       |
|                 Use 1x Revive Token OR 500 Coins                      |
|                  (Grants 2.5s Ghost Invulnerability)                  |
|                                                                       |
|           +-------------------------+   +-------------------+         |
|           |   [ ❤️ REVIVE NOW! ]    |   |   [ NO, GIVE UP ] |         |
|           +-------------------------+   +-------------------+         |
+-----------------------------------------------------------------------+
```

### Screen 10: Game Over & Results Summary Screen
```
+-----------------------------------------------------------------------+
|                             GAME OVER                                 |
+-----------------------------------------------------------------------+
|   FINAL SCORE: 184,920                     NEW HIGH SCORE! 🏆         |
|   Distance: 3,840m                         Coins Earned: +284 🪙      |
|   Near-Miss Dodges: 24                     XP Gained: +1,250 XP ⚡    |
|                                                                       |
|   [ LEVEL UP! Level 14 -> Level 15 ] (Unlocked: Cyber-Booster Skin)   |
|   [========================================--------] 350 / 1200 XP    |
|                                                                       |
|   Missions Completed:                                                 |
|   [✓] Collect 200 Coins in one run (+100 XP, +250 Coins)              |
|                                                                       |
|           +-------------------------+   +-------------------+         |
|           |    [ 🔄 PLAY AGAIN ]    |   |   [ 🏠 MAIN MENU ] |         |
|           +-------------------------+   +-------------------+         |
+-----------------------------------------------------------------------+
```

### Screen 11: In-Game Shop & Power-Up Upgrades
```
+-----------------------------------------------------------------------+
| [< BACK]                    CYBER STORE                   🪙 24,500   |
+-----------------------------------------------------------------------+
|  [ POWER-UP UPGRADES ]    [ CHARACTERS ]    [ GEM PACKS / BUNDLES ]   |
|                                                                       |
|  • ENERGY SHIELD (Tier 3 -> Tier 4)                                   |
|    Absorbs 2 hits + Duration: 20s          [ Upgrade: 7,500 Coins ]   |
|                                                                       |
|  • COIN MAGNET (Tier 2 -> Tier 3)                                     |
|    Radius: 18m + Duration: 16s             [ Upgrade: 3,000 Coins ]   |
|                                                                       |
|  • SCORE MULTIPLIER (Tier 4 -> Tier 5 MAX)                            |
|    5x Score + Golden Coin Rain             [ Upgrade: 15,000 Coins ]  |
|                                                                       |
|  • MYSTERY LOOT CRATE                      [ Open: 500 Coins ]        |
+-----------------------------------------------------------------------+
```

### Screen 12: Daily & Weekly Missions
```
+-----------------------------------------------------------------------+
| [< BACK]                 MISSIONS & CHALLENGES                        |
+-----------------------------------------------------------------------+
|  DAILY CHALLENGES (Resets in: 06h 42m)                                |
|  [✓] Jump over 25 Barriers         (25/25)        [ CLAIM: 🪙 500 ]   |
|  [ ] Slide under 15 Cyber-Lasers   (09/15)        Reward: 💎 2 Gems   |
|  [ ] Collect 3 Coin Magnets        (01/03)        Reward: ⚡ 200 XP   |
|                                                                       |
|  WEEKLY LEGENDARY CONTRACT                                            |
|  [ ] Run 50,000 meters in Volcano  (18,400/50,000) Reward: 💎 25 Gems |
|                                                                       |
|  DAILY LOGIN STREAK: Day 4 of 7 [■ ■ ■ ■ □ □ □]                       |
+-----------------------------------------------------------------------+
```

### Screen 13: Achievements Matrix
```
+-----------------------------------------------------------------------+
| [< BACK]                   ACHIEVEMENTS                               |
+-----------------------------------------------------------------------+
|  🏆 FIRST FLIGHT: Complete your first run          [ COMPLETED ✓ ]    |
|  🏆 SPEED DEMON: Maintain top speed for 60s       [ COMPLETED ✓ ]    |
|  🏆 MILLIONAIRE: Accumulate 1,000,000 total score  [ 640,000 / 1M ]   |
|  🏆 GHOST RUNNER: Dodge 50 hazards with Near-Miss  [ 38 / 50 ]        |
|  🏆 MASTER OF WORLDS: Unlock all 6 Biomes          [ 4 / 6 ]          |
+-----------------------------------------------------------------------+
```

### Screen 14: Global & Regional Leaderboards
```
+-----------------------------------------------------------------------+
| [< BACK]                   LEADERBOARDS                               |
+-----------------------------------------------------------------------+
|  [ GLOBAL ALL-TIME ]     [ WEEKLY TOURNAMENT ]     [ FRIENDS ONLY ]   |
|                                                                       |
|  #1  ApexRunner_X         Score: 2,890,400        World: Star Station |
|  #2  CyberNinja           Score: 2,450,110        World: Volcano      |
|  #3  ShadowViper          Score: 2,120,800        World: Neo-Tokyo    |
|  ...                                                                  |
|  #48 NeonRacer_99 (YOU)   Score: 0,248,920        World: Neo-Tokyo    |
+-----------------------------------------------------------------------+
```

### Screen 15: Settings & Accessibility Controls
```
+-----------------------------------------------------------------------+
| [< BACK]                SETTINGS & ACCESSIBILITY                      |
+-----------------------------------------------------------------------+
|  AUDIO & HAPTICS:                                                     |
|  Master Volume:   [||||||||||||||||.. 80%]                            |
|  Music Volume:    [||||||||||||...... 60%]                            |
|  SFX Volume:      [|||||||||||||||||| 90%]                            |
|  Haptic Vibration: [ ON / OFF ]                                       |
|                                                                       |
|  GRAPHICS & DISPLAY:                                                  |
|  Quality: [ Low / Medium / High / Ultra ]     Show FPS Counter: [ ON ]|
|  Screen Shake VFX: [ ON / OFF ]                                       |
|                                                                       |
|  ACCESSIBILITY:                                                       |
|  Colorblind Filter: [ None / Protanopia / Deuteranopia / Tritanopia ] |
|  Language: [ English (US) / Urdu (اردو) / Español / 日本語 ]          |
+-----------------------------------------------------------------------+
```

---
*End of UI/UX Design Document. Refer to API Specification for network protocols.*
