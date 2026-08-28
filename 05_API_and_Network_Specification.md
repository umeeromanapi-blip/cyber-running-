# API & Network Specification Document
## Advanced Endless Runner Game
**Document Reference:** NET-API-005  
**Protocol Standards:** OpenAPI 3.0 / REST / WebSocket / HMAC-SHA256  
**Status:** Approved  
**Lead Backend & Security Engineer:** Senior Systems Architect  

---

## 1. Network Architecture Overview

The backend service infrastructure utilizes a **Microservice / Edge Gateway Architecture** with Redis caching for ultra-low latency leaderboard querying and automated anti-cheat validation.

```mermaid
graph TD
    Client[Endless Runner Client] -->|HTTPS REST| Gateway[Cloudflare / API Gateway]
    Client -->|WSS WebSocket| WSServer[Real-time Leaderboard WebSocket Cluster]
    
    Gateway --> AuthSvc[Auth & Player Profile Service]
    Gateway --> RunSvc[Run Ingestion & Anti-Cheat Service]
    Gateway --> EconomySvc[Store & Economy Service]
    Gateway --> MissionSvc[Missions & Telemetry Service]
    
    RunSvc --> RedisCache[(Redis Cluster: Leaderboards & Rate Limits)]
    AuthSvc --> MainDB[(PostgreSQL Primary Database)]
    EconomySvc --> MainDB
    MissionSvc --> MainDB
```

---

## 2. Authentication & Authorization

All authenticated endpoints require an `Authorization` header containing a valid JSON Web Token (JWT):
```http
Authorization: Bearer <JWT_TOKEN>
X-Client-Version: 2.0.0
X-Device-Id: 9f8c12e4-a10c-4573-9a3b-18f1a238e811
```

---

## 3. RESTful API Endpoints Specification

### 3.1 Authentication & Session

#### `POST /api/v1/auth/guest`
Initializes a new guest account or retrieves existing guest credentials.
- **Request Body:**
```json
{
  "deviceId": "9f8c12e4-a10c-4573-9a3b-18f1a238e811",
  "platform": "web",
  "clientTimestamp": "2026-08-27T10:30:00Z"
}
```
- **Response (200 OK):**
```json
{
  "playerId": "usr_99812a4",
  "username": "Runner_9981",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "wallet": { "coins": 0, "gems": 10, "reviveTokens": 1 },
  "progression": { "level": 1, "currentXP": 0, "highScore": 0 }
}
```

---

### 3.2 Run Submission & Anti-Cheat Ingestion

#### `POST /api/v1/runs/submit`
Submits a completed run result for anti-cheat verification, score ranking, and wallet crediting.

- **Request Body:**
```json
{
  "runId": "run_7c992a01",
  "sessionSeed": 94817263,
  "worldId": "world_neotokyo",
  "characterId": "char_aria",
  "gameMode": "classic_endless",
  "stats": {
    "score": 184920,
    "distanceMeters": 3840,
    "coinsCollected": 284,
    "nearMissCount": 24,
    "powerUpsCollected": 6,
    "revivesUsed": 1,
    "survivalDurationSec": 218.45
  },
  "signature": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "clientTimestamp": "2026-08-27T10:34:00Z"
}
```

- **Cryptographic Anti-Cheat Validation Rule:**
  The server verifies:
  $$\text{ExpectedSig} = \text{HMAC-SHA256}\Big(\text{runId} + \text{score} + \text{distance} + \text{coins} + \text{sessionSeed}, \text{SharedSecret}\Big)$$
  Additionally, the server validates physical kinematic invariants:
  $$\text{MaxPhysicalScore} = (\text{distanceMeters} \times 1.0 + \text{coinsCollected} \times 10 + \text{nearMissCount} \times 50) \times \text{MaxAllowedMultiplier}$$
  If $\text{score} > \text{MaxPhysicalScore}$, the run is rejected with HTTP 422 (Cheat Detected).

- **Response (200 OK):**
```json
{
  "status": "VERIFIED",
  "newHighScore": true,
  "leaderboardRank": 48,
  "rewardsGranted": {
    "coins": 284,
    "xp": 1250,
    "levelUp": true,
    "newLevel": 15
  },
  "updatedWallet": { "coins": 24784, "gems": 45 }
}
```

---

### 3.3 Leaderboards API

#### `GET /api/v1/leaderboards?mode=classic_endless&scope=global&limit=50&offset=0`
Retrieves sorted top scores using Redis Sorted Sets (`ZREVRANGE`).

- **Response (200 OK):**
```json
{
  "mode": "classic_endless",
  "scope": "global",
  "totalEntries": 482019,
  "leaderboard": [
    {
      "rank": 1,
      "playerId": "usr_001",
      "username": "ApexRunner_X",
      "score": 2890400,
      "worldId": "world_starstation",
      "characterId": "char_nyx",
      "timestamp": "2026-08-26T22:15:00Z"
    },
    {
      "rank": 2,
      "playerId": "usr_042",
      "username": "CyberNinja",
      "score": 2450110,
      "worldId": "world_volcano",
      "characterId": "char_aria",
      "timestamp": "2026-08-27T04:12:00Z"
    }
  ],
  "playerContext": {
    "rank": 48,
    "score": 184920
  }
}
```

---

### 3.4 Batch Offline Sync Queue API

#### `POST /api/v1/sync/batch`
Synchronizes transactions and actions accumulated while the client was disconnected.

- **Request Body:**
```json
{
  "syncBatchId": "batch_99214",
  "items": [
    {
      "actionId": "act_01",
      "type": "MISSION_CLAIM",
      "payload": { "missionId": "daily_jump_25", "claimedAt": "2026-08-27T09:15:00Z" }
    },
    {
      "actionId": "act_02",
      "type": "POWERUP_UPGRADE",
      "payload": { "powerUp": "magnet", "targetTier": 3, "costCoins": 3000 }
    }
  ]
}
```

---

## 4. WebSocket Real-Time Leaderboard & Event Protocol

- **Endpoint:** `wss://api.endlessrunner.game/ws/v1/live`
- **Client Handshake:**
```json
{
  "event": "AUTH_SUBSCRIBE",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI...",
  "channels": ["leaderboard_updates", "weekly_tournament"]
}
```
- **Server Push Message (Live Rank Overtake):**
```json
{
  "event": "RANK_OVERTAKE",
  "data": {
    "overtakenBy": "CyberNinja",
    "newRank": 49,
    "scoreDifference": 3500
  }
}
```

---

## 5. Security, Rate Limiting & Error Codes

| Error Code | HTTP Status | Meaning | Client Action |
| :--- | :--- | :--- | :--- |
| `AUTH_EXPIRED` | 401 | JWT expired | Re-authenticate via refresh token |
| `SIGNATURE_INVALID`| 403 | HMAC hash mismatch | Flag client for tampering |
| `RATE_LIMIT_EXCEEDED`| 429 | Exceeded 30 req/min | Retry after `Retry-After` header interval |
| `INSUFFICIENT_FUNDS` | 400 | Wallet coin balance too low | Prompt player to earn or purchase coins |
| `IMPOSSIBLE_METRICS` | 422 | Kinematic speed/distance violation | Reject run score submission |

---
*End of API & Network Specification. Refer to Test Plan for QA verification suites.*
