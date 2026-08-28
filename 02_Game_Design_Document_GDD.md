# Game Design Document (GDD)
## Advanced Endless Runner Game
**Document Reference:** GDD-DES-002  
**Version:** 2.0  
**Lead Designer:** Senior Gameplay & Systems Architect  
**Status:** Approved for Production  

---

## 1. Executive Game Vision & High Concept

The **Advanced Endless Runner Game** is a fast-paced, 3-lane, procedurally generated kinematic runner combining arcade reflex mechanics with deep meta-progression, an AI Dynamic Difficulty engine, rich world biomes, and a balanced dual-currency economy.

```
       [ HIGH-SPEED REFLEX GAMEPLAY ]
                    ▲
                    │
   [ AI DDA ADAPTIVE CHALLENGE ] ◄──┼──► [ PROGRESSION & ECONOMY LOOP ]
                    │
                    ▼
     [ 6 PROCEDURAL SCI-FI/FANTASY WORLDS ]
```

---

## 2. Core Movement Mechanics & Physics Formulas

### 2.1 3-Lane Coordinate Grid
- **Lane Positions:**
  - Lane -1 (Left): $X = -3.2\text{ meters}$
  - Lane 0 (Center): $X = 0.0\text{ meters}$
  - Lane +1 (Right): $X = +3.2\text{ meters}$
- **Lateral Switch Interpolation:**
  $$X(t) = X_{\text{start}} + (X_{\text{target}} - X_{\text{start}}) \cdot \Big( 3\tau^2 - 2\tau^3 \Big) \quad \text{where } \tau = \frac{t - t_{\text{start}}}{0.150\text{ s}}$$
  Duration: Exactly $150\text{ ms}$ (Smooth Hermite SmoothStep curve).

### 2.2 Jump Kinematics & Parabolic Trajectory
- **Initial Vertical Velocity:** $v_{y0} = 12.5\text{ m/s}$
- **Gravity Acceleration:** $g = -28.0\text{ m/s}^2$
- **Apex Height:**
  $$H_{\text{max}} = \frac{v_{y0}^2}{2|g|} = \frac{(12.5)^2}{2 \cdot 28.0} = 2.79\text{ meters}$$
- **Total Air Time:**
  $$T_{\text{air}} = \frac{2 \cdot v_{y0}}{|g|} = \frac{2 \cdot 12.5}{28.0} \approx 0.893\text{ seconds}$$

### 2.3 Slide Kinematics & Fast-Dive
- **Standing Bounding Box:** Height = $2.0\text{ m}$, Width = $1.0\text{ m}$, Depth = $0.8\text{ m}$.
- **Sliding Bounding Box:** Height = $0.8\text{ m}$ (60% reduction), Width = $1.0\text{ m}$, Depth = $1.4\text{ m}$.
- **Slide Duration:** $800\text{ ms}$. If the player swipes UP during a slide, the slide is instantly cancelled into a jump.
- **Airborne Fast-Dive:** If the player swipes DOWN while in mid-air, downward velocity is forced to $v_y = -35.0\text{ m/s}$, bringing the player to the ground within $60\text{ ms}$ and immediately transitioning into a slide.

---

## 3. World Biomes & Environmental Mechanics

The game features 6 distinct, procedurally generated environments with unique hazards, particle systems, lighting schemes, and soundtrack themes.

```mermaid
graph LR
    City[1. Neo-Tokyo Cyber City] --> Forest[2. Bioluminescent Forest]
    Forest --> Desert[3. Sunken Dune Ruins]
    Desert --> Snow[4. Sub-Zero Glacier Pass]
    Snow --> Volcano[5. Magma Obsidian Caldera]
    Volcano --> Space[6. Orbital Star Station]
```

| World ID | World Name | Theme & Color Palette | Unique Environmental Hazards | Ambient Speed Mod |
| :--- | :--- | :--- | :--- | :--- |
| **W-01** | **Neo-Tokyo Cyber City** | Neon Cyan `#00f2fe`, Deep Navy `#091124`, Magenta `#f72585` | High-speed Maglev Trains, Holographic Roadblocks, Cyber Cranes | $1.0\times$ (Standard) |
| **W-02** | **Bioluminescent Forest** | Emerald Green `#06d6a0`, Violet `#7209b7`, Gold `#ffd166` | Fallen Ancient Roots (Jump), Spore Clouds (Low Vision), Low Hanging Vines (Slide) | $1.05\times$ |
| **W-03** | **Sunken Dune Ruins** | Desert Amber `#f4a261`, Terracotta `#e76f51`, Sand `#fefae0` | Collapsing Sand Pillars, Rolling Boulder Traps, Quicksand Slow Zones | $1.10\times$ |
| **W-04** | **Sub-Zero Glacier Pass** | Frost Blue `#caf0f8`, Crystal Cyan `#48cae4`, White `#ffffff` | Slippery Ice Patches (Extended lane switch), Falling Icicles, Blizzard Winds | $1.15\times$ |
| **W-05** | **Magma Obsidian Caldera** | Lava Crimson `#d00000`, Flame Orange `#ff5400`, Basalt `#1a1a1a` | Lava Geysers (Lane lock), Collapsing Basalt Bridges, Flaming Fireballs | $1.20\times$ |
| **W-06** | **Orbital Star Station** | Deep Space Black `#03071e`, Pulsar Purple `#9d4edd`, Star Gold `#ffb703` | Zero-G Low Gravity Jumps, Laser Grid Barriers, Rotating Solar Panels | $1.25\times$ (High Velocity) |

---

## 4. Character Roster & Ability Matrix

Each character has distinct base stats and a signature passive/active ability.

| Character Name | Archetype / Lore | Unlock Condition | Base Stats Modifiers | Signature Ability |
| :--- | :--- | :--- | :--- | :--- |
| **Kael (The Runner)** | Agile Street Runner | Default (Unlocked) | Standard Balanced | **Quick Recovery:** -20% stumble recovery duration. |
| **Aria (The Cyberblade)** | Cybernetic Operative | 10,000 Coins / Level 5 | +10% Base Speed, +15% Jump Height | **Double Jump:** Can trigger a second vertical leap mid-air. |
| **Vanguard-9 (Heavy Mech)** | High-Tech Defense Unit | 25,000 Coins / Level 12 | +25% Shield Duration, -5% Speed | **Auto-Armor:** Begins every run with a passive single-hit shield. |
| **Zephyr (Wind Walker)** | Mystical Forest Guardian | 50 Gems / Level 20 | +30% Magnet Radius, +10% Score Multiplier | **Coin Vortex:** Automatically attracts coins during speed boosts. |
| **Nyx (Void Stalker)** | Dark Matter Specialist | 150 Gems / Master Rank | +50% Hyper Boost Duration | **Phase Shift:** 1.0s invulnerability when switching lanes at top speed. |

---

## 5. Power-Up System & Upgrade Hierarchy

Power-ups spawn procedurally along coin paths and can be upgraded in the Shop using Coins up to Tier 5.

```mermaid
graph TD
    Spawn[Procedural Power-Up Spawner] --> Shield[Energy Shield]
    Spawn --> Magnet[Coin Magnet]
    Spawn --> Multiplier[2x Score Multiplier]
    Spawn --> HyperBoost[Hyper Boost Jetpack]
    Spawn --> TimeDilation[Chrono Warp]
```

### Upgrade Matrix:
| Power-Up | Tier 1 (Base) | Tier 2 (1,000 C) | Tier 3 (3,000 C) | Tier 4 (7,500 C) | Tier 5 Master (15,000 C) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Energy Shield** | 1 Hit Absorb, 15s | 1 Hit, 18s | 1 Hit, 22s | 2 Hits Absorb, 20s | 2 Hits + Shockwave clears 20m on break |
| **Coin Magnet** | 10s duration, 12m | 13s duration, 15m | 16s duration, 18m | 19s duration, 22m | 24s duration, 28m + 2x Coin Value |
| **Score Multiplier**| 2x Score, 12s | 2x Score, 15s | 3x Score, 15s | 4x Score, 18s | 5x Score, 25s + Coin XP Bonus |
| **Hyper Boost** | 6s invincible flight | 7.5s flight | 9s flight | 10.5s flight | 13s flight + Golden Coin Rain |
| **Chrono Warp** | 8s, 40% slow | 10s, 45% slow | 12s, 50% slow | 14s, 55% slow | 18s, 60% slow + Near-miss 5x bonus |

---

## 6. AI Dynamic Difficulty Adjustment (DDA) Engine

The DDA engine dynamically maintains the player in the **"Flow Channel"** (between boredom and frustration) using real-time telemetry sampling.

### 6.1 Performance Index Formula
$$PI = 0.40 \cdot \left(\frac{T_{\text{survival}}}{120\text{ s}}\right)_{\le 1.0} + 0.35 \cdot \left(\frac{N_{\text{near-misses}}}{T_{\text{minutes}}}\right)_{\text{norm}} + 0.25 \cdot \left(\frac{C_{\text{collected}}}{C_{\text{spawned}}}\right) - 0.50 \cdot H_{\text{hits}}$$

### 6.2 DDA Response Actions
```mermaid
flowchart TD
    Eval[Calculate PI every 5 seconds] --> Check{Performance Index PI}
    Check -->|PI < 0.35 (Struggling)| Help[Easy DDA State]
    Check -->|0.35 <= PI <= 0.75 (Flow)| Flow[Balanced State]
    Check -->|PI > 0.75 (Mastering)| Hard[Aggressive State]
    
    Help --> A1[Spawn Power-Up within 50m]
    Help --> A2[Reduce Obstacle Density by 25%]
    Help --> A3[Decrease Base Speed Growth by 30%]
    
    Flow --> B1[Maintain Standard Procedural Curves]
    
    Hard --> C1[Increase Moving Hazard Ratio by 40%]
    Hard --> C2[Introduce Multi-Lane Combined Hazards]
    Hard --> C3[Increase Dynamic Speed Ramp by 20%]
```

---

## 7. Comprehensive Game Economy Model

### 7.1 Economy Sink & Source Loop

```mermaid
graph TD
    subgraph Sources ["Currency Sources"]
        RunCoins[Runs: In-game Coin Pickups]
        Missions[Daily & Weekly Missions]
        Achievements[Milestone Achievements]
        LevelBonus[Level Up Chests]
        DailyStreak[7-Day Login Rewards]
    end

    subgraph Sinks ["Currency Sinks"]
        Upgrades[Power-Up Tier Upgrades 1-5]
        Characters[Character Unlocks & Skins]
        Biomes[World Environment Unlocks]
        Revives[In-Run Revives 1, 2, 3]
        MysteryBox[Mystery Loot Crates]
    end

    Sources --> Wallet[(Player Wallet: Coins & Gems)]
    Wallet --> Sinks
```

### 7.2 Revive Cost Scaling (Per Run)
- **Revive 1:** 500 Coins OR 1 Gem (Player gets 2.5s Ghost Invulnerability + 30m Hazard Clear).
- **Revive 2:** 1,500 Coins OR 2 Gems (2.5s Invulnerability).
- **Revive 3:** 4,000 Coins OR 4 Gems (2.5s Invulnerability).
- **Revive 4+:** **LOCKED / DISABLED** (Enforces competitive leaderboard fairness and prevents whale exploits).

---

## 8. Missions, Milestones & Achievements

### 8.1 Mission Types
1. **Distance Objectives:** Run 5,000m in a single run / Run 25,000m total.
2. **Collection Objectives:** Collect 800 coins in one run / Collect 5 Coin Magnets.
3. **Acrobatic Objectives:** Jump over 30 hurdles / Slide under 20 low barriers without taking damage.
4. **Near-Miss Objectives:** Perform 15 near-miss hazard dodges in one session.

### 8.2 Daily Streak Reward Matrix
- **Day 1:** 500 Coins
- **Day 2:** 1,000 Coins
- **Day 3:** 2 Gems + 1 Energy Shield Booster
- **Day 4:** 2,500 Coins
- **Day 5:** 5 Gems + 1 Magnet Booster
- **Day 6:** 5,000 Coins
- **Day 7 (Grand Prize):** 20 Gems + Exclusive Cyber-Runner Skin

---

## 9. Game Modes

1. **Classic Endless:** Standard infinite procedural run with dynamic DDA scaling and global high scores.
2. **Time Attack (2 Minutes):** High-speed race against the clock. Time extensions awarded for collecting Chrono Orbs.
3. **Hardcore Survival:** 1 Life, zero revives, 1.5x speed multiplier from meter 0, +100% XP bonus.
4. **AI Challenge Mode:** The DDA engine aggressively tests player limits with predictive hazard placement.

---
*End of Game Design Document. Refer to Data Models for database schemas and state representation.*
