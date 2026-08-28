# Data Models & Database Architecture Document
## Advanced Endless Runner Game
**Document Reference:** DAT-MOD-003  
**Status:** Approved  
**Author:** Lead Database & Systems Architect  

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    PLAYER ||--o{ RUN_SCORE : records
    PLAYER ||--|| WALLET : owns
    PLAYER ||--o{ PLAYER_CHARACTER : unlocks
    PLAYER ||--o{ POWERUP_UPGRADE : upgrades
    PLAYER ||--o{ PLAYER_MISSION : tracks
    PLAYER ||--o{ PLAYER_ACHIEVEMENT : earns
    PLAYER ||--|| SETTINGS : configures
    PLAYER ||--o{ SYNC_QUEUE : stages

    PLAYER {
        string player_id PK "UUIDv4"
        string username "Unique index"
        string email "Nullable"
        int level "Default 1"
        int current_xp "Default 0"
        int total_distance_m "Cumulative"
        int total_runs_played "Counter"
        datetime created_at
        datetime last_login_at
    }

    WALLET {
        string wallet_id PK
        string player_id FK
        int coins "Soft currency"
        int gems "Hard currency"
        int revive_tokens "Consumable"
        string checksum "HMAC-SHA256 balance integrity"
    }

    RUN_SCORE {
        string score_id PK
        string player_id FK
        int score "Calculated final score"
        int distance_meters
        int coins_collected
        string world_id "Environment key"
        string character_id "Character key"
        string game_mode "Classic, TimeAttack, etc."
        float survival_duration_sec
        string run_hmac_signature "Anti-cheat token"
        datetime timestamp
    }

    PLAYER_CHARACTER {
        string unlock_id PK
        string player_id FK
        string character_id "Kael, Aria, Vanguard, etc."
        boolean is_active "Currently selected"
        datetime unlocked_at
    }

    POWERUP_UPGRADE {
        string upgrade_id PK
        string player_id FK
        string powerup_type "Shield, Magnet, Multiplier, Boost, Chrono"
        int current_tier "1 to 5"
        datetime updated_at
    }

    PLAYER_MISSION {
        string mission_instance_id PK
        string player_id FK
        string mission_template_id
        string mission_type "Daily, Weekly, Lifetime"
        int current_progress
        int target_goal
        boolean is_completed
        boolean is_claimed
        datetime expires_at
    }

    PLAYER_ACHIEVEMENT {
        string achievement_instance_id PK
        string player_id FK
        string achievement_id "FirstRun, SpeedDemon, Millionaire"
        boolean is_unlocked
        datetime unlocked_at
    }

    SETTINGS {
        string settings_id PK
        string player_id FK
        float master_volume "0.0 - 1.0"
        float music_volume "0.0 - 1.0"
        float sfx_volume "0.0 - 1.0"
        boolean haptic_feedback
        string colorblind_mode "None, Protanopia, Deuteranopia, Tritanopia"
        string language_code "en, ur, es, fr, de, jp"
        string graphics_quality "Low, Medium, High, Ultra"
        boolean show_fps
        boolean screen_shake
    }

    SYNC_QUEUE {
        string sync_id PK
        string player_id FK
        string entity_type "Score, Mission, Purchase"
        json payload_data
        string idempotency_key "UUID"
        int retry_count
        datetime staged_at
    }
```

---

## 2. Relational Database Schemas (SQL DDL)

```sql
-- Core Player Table
CREATE TABLE players (
    player_id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(32) NOT NULL UNIQUE,
    email VARCHAR(255) NULL,
    level INT NOT NULL DEFAULT 1,
    current_xp BIGINT NOT NULL DEFAULT 0,
    total_distance_m BIGINT NOT NULL DEFAULT 0,
    total_runs_played INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Player Wallet Table with Cryptographic Integrity Checksum
CREATE TABLE wallets (
    wallet_id VARCHAR(36) PRIMARY KEY,
    player_id VARCHAR(36) NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
    coins BIGINT NOT NULL DEFAULT 0 CHECK (coins >= 0),
    gems INT NOT NULL DEFAULT 0 CHECK (gems >= 0),
    revive_tokens INT NOT NULL DEFAULT 0 CHECK (revive_tokens >= 0),
    checksum VARCHAR(64) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- High Scores & Verified Run Ledger
CREATE TABLE run_scores (
    score_id VARCHAR(36) PRIMARY KEY,
    player_id VARCHAR(36) NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
    score BIGINT NOT NULL,
    distance_meters INT NOT NULL,
    coins_collected INT NOT NULL,
    world_id VARCHAR(32) NOT NULL,
    character_id VARCHAR(32) NOT NULL,
    game_mode VARCHAR(32) NOT NULL,
    survival_duration_sec NUMERIC(8, 2) NOT NULL,
    run_hmac_signature VARCHAR(64) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_run_scores_leaderboard ON run_scores (game_mode, score DESC, created_at ASC);
CREATE INDEX idx_run_scores_player ON run_scores (player_id);
```

---

## 3. Local Storage JSON Schema (Offline-First Storage)

For client-side offline execution (IndexedDB / LocalStorage / SQLite), state is stored as a single, encrypted document:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "LocalPlayerSaveState",
  "type": "object",
  "required": ["version", "playerId", "wallet", "progression", "inventory", "settings", "signature"],
  "properties": {
    "version": { "type": "string", "enum": ["2.0"] },
    "playerId": { "type": "string", "format": "uuid" },
    "username": { "type": "string", "minLength": 3, "maxLength": 20 },
    "wallet": {
      "type": "object",
      "required": ["coins", "gems", "reviveTokens"],
      "properties": {
        "coins": { "type": "integer", "minimum": 0 },
        "gems": { "type": "integer", "minimum": 0 },
        "reviveTokens": { "type": "integer", "minimum": 0 }
      }
    },
    "progression": {
      "type": "object",
      "required": ["level", "currentXP", "highScore", "maxDistance"],
      "properties": {
        "level": { "type": "integer", "minimum": 1 },
        "currentXP": { "type": "integer", "minimum": 0 },
        "highScore": { "type": "integer", "minimum": 0 },
        "maxDistance": { "type": "integer", "minimum": 0 }
      }
    },
    "inventory": {
      "type": "object",
      "properties": {
        "activeCharacter": { "type": "string" },
        "unlockedCharacters": { "type": "array", "items": { "type": "string" } },
        "activeWorld": { "type": "string" },
        "unlockedWorlds": { "type": "array", "items": { "type": "string" } },
        "powerUpTiers": {
          "type": "object",
          "properties": {
            "shield": { "type": "integer", "minimum": 1, "maximum": 5 },
            "magnet": { "type": "integer", "minimum": 1, "maximum": 5 },
            "multiplier": { "type": "integer", "minimum": 1, "maximum": 5 },
            "hyperBoost": { "type": "integer", "minimum": 1, "maximum": 5 },
            "chronoWarp": { "type": "integer", "minimum": 1, "maximum": 5 }
          }
        }
      }
    },
    "settings": {
      "type": "object",
      "properties": {
        "masterVolume": { "type": "number", "minimum": 0.0, "maximum": 1.0 },
        "musicVolume": { "type": "number", "minimum": 0.0, "maximum": 1.0 },
        "sfxVolume": { "type": "number", "minimum": 0.0, "maximum": 1.0 },
        "haptics": { "type": "boolean" },
        "colorblindMode": { "type": "string" },
        "language": { "type": "string" },
        "screenShake": { "type": "boolean" }
      }
    },
    "signature": { "type": "string", "description": "HMAC-SHA256 checksum of payload" }
  }
}
```

---

## 4. Local Storage Encryption & Security Specification

```mermaid
flowchart LR
    RawJSON[Plain JSON State Object] --> Hash[Compute HMAC-SHA256 Signature]
    Hash --> Attach[Attach Signature to Payload]
    Attach --> Encrypt[AES-256-CBC Encryption with Device Salt]
    Encrypt --> Store[(Encrypted Local Storage / IndexedDB)]
```

### Decryption & Verification Algorithm:
1. Load encrypted ciphertext string from `localStorage` under key `__AER_SAVE_DATA__`.
2. Decrypt ciphertext using `AES-256-CBC` with the client hardware salt.
3. Parse JSON document and extract `signature`.
4. Recompute HMAC-SHA256 of the payload body using client secret.
5. If recomputed signature does NOT match the stored signature:
   - Mark save state as **TAMPERED**.
   - Revert wallet and progression to last valid cloud snapshot.
   - Dispatch security telemetry alert to backend.

---

## 5. Cloud Sync Queue & Conflict Resolution

```mermaid
sequenceDiagram
    autonumber
    participant Local as Local Client Store
    participant Queue as Sync Queue Manager
    participant Network as Network Reachability
    participant Server as Backend Cloud Reconciler

    Note over Local,Queue: Player finishes run offline
    Local->>Queue: Enqueue Run Result (Score, Coins, XP)
    Queue->>Local: Save Dirty State Locally
    
    Note over Network: Internet Connection Restored
    Network->>Queue: Trigger OnOnline Event
    Queue->>Server: POST /api/v1/sync/batch (Sync Payload Array)
    
    Server->>Server: Validate HMAC Signatures & Monotonic Increments
    alt Validation Passed
        Server->>Queue: HTTP 200 OK + Updated Cloud Timestamps
        Queue->>Local: Clear Committed Queue Items
    else Conflict / Out of Order Detected
        Server->>Queue: HTTP 409 Conflict + Authoritative Cloud State
        Queue->>Local: Reconcile Invariants (Max HighScore, Union Unlocked Items)
    end
```

### Invariant Rules for Conflict Resolution:
- **High Scores:** `Score_final = MAX(LocalScore, CloudScore)`
- **Currencies:** `Wallet_final = CloudWallet + SUM(OfflineUnsyncedDeltas)`
- **Unlocks:** `Unlocks_final = LocalUnlocks UNION CloudUnlocks`
- **Level/XP:** `XP_final = MAX(LocalXP, CloudXP)`

---
*End of Data Models Document. Refer to UI/UX Design Document for wireframes and screen layouts.*
