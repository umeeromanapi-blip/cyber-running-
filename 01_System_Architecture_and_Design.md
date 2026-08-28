# System Architecture & Technical Design Document (TDD)
## Advanced Endless Runner Game
**Document Reference:** TDD-ENG-001  
**Architecture Standard:** C4 Model / Layered Event-Driven Component Architecture  
**Status:** Approved  
**Author:** Lead Software Architect  

---

## 1. Architectural Overview & Design Principles

The architecture of the Advanced Endless Runner Game follows a **Decoupled, Event-Driven Component Architecture** optimized for high-performance real-time execution, modularity, and zero-allocation runtime stability.

### Core Architectural Tenets:
1. **Zero-Allocation Game Loop:** No dynamic memory allocation (`new` or GC triggers) during active running gameplay. All entities (chunks, hazards, particles, pickups) are pre-allocated in Object Pools.
2. **Deterministic Fixed-Timestep Physics:** Physics and kinematics execute at fixed $60\text{ Hz}$ ($16.667\text{ ms}$) intervals, completely decoupled from variable rendering frame rates.
3. **Event-Driven Subsystem Communication:** Core engine, audio, UI, DDA, and telemetry communicate asynchronously via a lightweight, typed Event Bus.
4. **Offline-First Persistence:** Complete separation between local encrypted state and cloud synchronization services.

---

## 2. C4 Component & System Context Diagram

```mermaid
graph TD
    subgraph UI_Layer ["Presentation & UI Layer"]
        ScreenManager["Screen Manager (14 Views)"]
        HUDOverlay["Gameplay HUD Overlay"]
        InputAdapter["Unified Input Adapter (Touch/Key/Pad)"]
    end

    subgraph Core_Engine ["Core Game Engine (Fixed Tick 60Hz)"]
        GameLoop["Main Game Loop Controller"]
        PlayerController["Player Controller & Kinematics"]
        LevelGenerator["Procedural Chunk Streamer"]
        CollisionSystem["Spatial Hash Collision System"]
        PowerUpManager["Power-Up Lifecycle Manager"]
        DDAEngine["AI Dynamic Difficulty Adjuster"]
    end

    subgraph Memory_Layer ["Object Pooling & Memory Management"]
        TrackChunkPool["Track Chunk Pool (x15)"]
        ObstaclePool["Obstacle Mesh Pool (x60)"]
        CoinPool["Coin & Pickup Pool (x150)"]
        ParticlePool["VFX Particle Pool (x200)"]
    end

    subgraph State_Storage ["State & Persistence Layer"]
        GameStateFSM["Game State FSM"]
        SaveManager["Encrypted Local Store (AES-256)"]
        SyncManager["Cloud Sync Queue & Reconciler"]
    end

    subgraph External_Services ["Backend Cloud Infrastructure"]
        APIGateway["REST / WebSocket API Gateway"]
        LeaderboardCluster["Redis Leaderboard Cluster"]
        AuthDB["PostgreSQL / Supabase Auth"]
    end

    InputAdapter --> PlayerController
    ScreenManager <--> GameStateFSM
    HUDOverlay <--> GameLoop
    
    GameLoop --> PlayerController
    GameLoop --> LevelGenerator
    GameLoop --> CollisionSystem
    GameLoop --> PowerUpManager
    GameLoop --> DDAEngine
    
    LevelGenerator <--> TrackChunkPool
    LevelGenerator <--> ObstaclePool
    LevelGenerator <--> CoinPool
    
    CollisionSystem --> GameStateFSM
    CollisionSystem --> PowerUpManager
    
    GameStateFSM --> SaveManager
    SaveManager --> SyncManager
    SyncManager --> APIGateway
    
    APIGateway --> LeaderboardCluster
    APIGateway --> AuthDB
```

---

## 3. UML Class Diagram & Subsystem Specification

```mermaid
classDiagram
    class GameEngine {
        +float fixedDeltaTime
        +GameState currentState
        +init()
        +startRun(WorldConfig, CharacterConfig)
        +tick(float dt)
        +pause()
        +resume()
        +endRun()
    }

    class PlayerController {
        +int currentLane
        +float targetX
        +Vector3 position
        +Vector3 velocity
        +PlayerState state
        +BoundingBox hitbox
        +switchLane(int direction)
        +jump()
        +slide()
        +applyPowerUp(PowerUpType, float duration)
        +takeDamage()
        +revive()
    }

    class LevelGenerator {
        +int activeSeed
        +float spawnCursorZ
        +List~TrackChunk~ activeChunks
        +spawnNextChunk(float difficultyFactor)
        +recycleOldChunks(float playerZ)
        +validatePathSolvability()
    }

    class ObjectPool {
        +Queue~GameObject~ available
        +List~GameObject~ inUse
        +acquire() GameObject
        +release(GameObject obj)
        +prewarm(int count)
    }

    class CollisionSystem {
        +SpatialHashGrid grid
        +registerCollider(Collider c)
        +checkCollisions(PlayerController player)
        +resolveOverlap(Collider a, Collider b)
    }

    class DDAEngine {
        +float performanceIndex
        +float currentSpeedMultiplier
        +float hazardDensityModifier
        +samplePlayerMetrics(RunMetrics metrics)
        +adjustDifficulty()
    }

    class EconomyManager {
        +int coins
        +int gems
        +addCoins(int amount)
        +deductCoins(int amount) bool
        +addGems(int amount)
        +deductGems(int amount) bool
        +calculateRunRewards(RunSummary summary)
    }

    class SaveManager {
        +PlayerProfile profile
        +saveLocalEncrypted()
        +loadLocalEncrypted()
        +exportSyncPayload() string
        +applyCloudSnapshot(string payload)
    }

    GameEngine *-- PlayerController
    GameEngine *-- LevelGenerator
    GameEngine *-- CollisionSystem
    GameEngine *-- DDAEngine
    GameEngine *-- EconomyManager
    GameEngine *-- SaveManager
    LevelGenerator o-- ObjectPool
```

---

## 4. Finite State Machines (FSM)

### 4.1 Application & Game State Machine

```mermaid
stateDiagram-v2
    [*] --> BootInit
    BootInit --> MainMenu: Assets Loaded & Profile Decrypted
    
    MainMenu --> CharacterSelect: On Character Click
    MainMenu --> EnvironmentSelect: On World Click
    MainMenu --> Shop: On Shop Click
    MainMenu --> LeaderboardView: On Leaderboard Click
    MainMenu --> SettingsView: On Settings Click
    
    CharacterSelect --> MainMenu: Back
    EnvironmentSelect --> MainMenu: Back
    Shop --> MainMenu: Back
    LeaderboardView --> MainMenu: Back
    SettingsView --> MainMenu: Back
    
    MainMenu --> CountdownReady: Press Run / Start
    CountdownReady --> RunningActive: 3-2-1 Go (Audio Cue)
    
    RunningActive --> Paused: Pause Button / Window Blur
    Paused --> RunningActive: Resume
    Paused --> MainMenu: Quit Run (Forfeit)
    
    RunningActive --> CollisionCheck: Player Hit Hazard
    CollisionCheck --> RevivePrompt: Lives / Revive Token Available
    CollisionCheck --> GameOverScreen: Zero Revives Left
    
    RevivePrompt --> RunningActive: Revive Purchased (2.5s Invulnerability)
    RevivePrompt --> GameOverScreen: Timer Expired / Cancelled
    
    GameOverScreen --> SummaryXPScore: Show Score, XP & Reward Tally
    SummaryXPScore --> MainMenu: Return Home
    SummaryXPScore --> CountdownReady: Play Again
```

### 4.2 Player Kinematics State Machine

```mermaid
stateDiagram-v2
    [*] --> Running
    
    Running --> LaneSwitching: Swipe Left / Right
    LaneSwitching --> Running: Lane Center Reached (150ms)
    
    Running --> Jumping: Swipe Up / Space
    LaneSwitching --> Jumping: Swipe Up While Switching
    
    Jumping --> Running: Touch Ground (y == 0)
    Jumping --> FastDiving: Swipe Down While Airborne
    FastDiving --> Sliding: Touch Ground
    
    Running --> Sliding: Swipe Down / S
    Sliding --> Running: Slide Duration (800ms) Complete
    Sliding --> Jumping: Swipe Up During Slide (Cancel Slide)
    
    Running --> StumbleHurt: Minor Hazard Hit (Shield Active)
    StumbleHurt --> Running: Invulnerability Window (1.5s) End
    
    Running --> DeadFatal: Fatal Hit (No Shield/Revive)
    DeadFatal --> [*]
```

---

## 5. Execution Pipeline & Real-Time Game Loop

The execution pipeline operates on a strict delta-time accumulator pattern:

```mermaid
sequenceDiagram
    autonumber
    participant Loop as Main Tick Runner
    participant Input as Input Manager
    participant Kinematics as Player Kinematics
    participant Spawner as Level & Hazard Spawner
    participant Collision as Spatial Collision
    participant DDA as AI DDA Engine
    participant Render as Graphics & VFX Renderer
    participant Audio as Dynamic Audio Engine

    Loop->>Input: Poll Buffered Inputs
    Loop->>Kinematics: Update Position(dt = 0.0166s)
    Loop->>Spawner: Advance Chunks & Recycle Off-screen
    Loop->>Collision: Query Player AABB vs Active Hazards
    alt Collision Detected
        Collision->>Kinematics: Trigger Hit Event (Damage / Shield Absorb)
        Collision->>Audio: Play Collision SFX + Haptic
    else Safe
        Collision->>DDA: Record Clean Evasion
    end
    Loop->>DDA: Evaluate Performance Index (every 5s)
    DDA-->>Spawner: Modulate Spawn Density & Speed Factor
    Loop->>Render: Interpolate Render Transforms & Draw Frame
    Loop->>Audio: Modulate BGM Tempo based on Speed
```

---

## 6. Design Patterns Implemented

| Pattern | Implementation Target | Engineering Rationale |
| :--- | :--- | :--- |
| **Object Pool** | Track Chunks, Obstacles, Coins, VFX | Eliminates memory allocations and Garbage Collection stalls in the 60 FPS loop. |
| **State Pattern** | Game Engine, Player Kinematics | Cleanly isolates state transitions, preventing illegal inputs (e.g. jumping while dead). |
| **Observer / Event Bus** | GameEvents (CoinCollected, PlayerHit, LevelUp) | Decouples audio, HUD rendering, and progression systems from core physics logic. |
| **Strategy Pattern** | DDA Difficulty Strategies (Casual, Normal, Hardcore) | Allows swapping dynamic difficulty algorithms without modifying level generator. |
| **Flyweight Pattern** | Obstacle & Collectible Static Properties | Shares immutable geometry and collision metrics across hundreds of active instances. |
| **Command Pattern** | Input Actions (MoveLeft, Jump, Slide) | Enables input buffering, re-mapping, replay systems, and automated test bots. |

---

## 7. Memory & Threading Architecture

### 7.1 Memory Layout & Buffer Allocations
- **Pre-warmed Object Pools:**
  - 15 Track Chunks (Each containing mesh, collider array, coin spline).
  - 60 Obstacles (Hurdles, Barriers, Trains, Overhead Traps).
  - 200 Coins & Collectibles.
  - 500 Particle instances in a single shared instanced WebGL buffer.
- **Garbage Collection Policy:**
  - Zero object instantiation inside `tick()`, `render()`, or `checkCollisions()`.
  - Scratch vectors and quaternions are allocated statically as engine globals and reused.

---
*End of Technical Design Document. Refer to Game Design Document for mechanics and formulas.*
