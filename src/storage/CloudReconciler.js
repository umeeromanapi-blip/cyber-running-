/**
 * ADVANCED ENDLESS RUNNER — CLOUD CONFLICT RECONCILER
 * Implements authoritative mathematical conflict resolution algorithms defined in Document DAT-MOD-003.
 * 
 * Invariants Enforced:
 * 1. High Scores: Score_final = MAX(LocalScore, CloudScore)
 * 2. Currencies: Wallet_final = CloudWallet + SUM(OfflineUnsyncedDeltas)
 * 3. Unlocks: Unlocks_final = LocalUnlocks UNION CloudUnlocks
 * 4. Level / XP: XP_final = MAX(LocalXP, CloudXP)
 * 5. Upgrades: Tier_final = MAX(LocalTier, CloudTier)
 */

export class CloudReconciler {
  /**
   * Reconcile local client save state with authoritative cloud snapshot
   * @param {Object} localState - Current client save object
   * @param {Object} cloudSnapshot - Authoritative cloud snapshot from server
   * @param {Array} unsyncedDeltas - Array of offline actions staged in SyncQueue
   * @returns {Object} Reconciled state and audit report
   */
  static reconcile(localState, cloudSnapshot, unsyncedDeltas = []) {
    if (!cloudSnapshot) return { state: localState, changed: false };

    const reconciled = JSON.parse(JSON.stringify(localState));
    const audit = {
      scoreAdjusted: false,
      walletDeltasApplied: { coins: 0, gems: 0, reviveTokens: 0 },
      newUnlocksMerged: [],
      xpAdjusted: false,
      powerUpsAdjusted: []
    };

    // 1. High Score & Max Distance Invariant: MAX(Local, Cloud)
    const localHighScore = localState.progression?.highScore || 0;
    const cloudHighScore = cloudSnapshot.progression?.highScore || 0;
    reconciled.progression.highScore = Math.max(localHighScore, cloudHighScore);
    if (reconciled.progression.highScore !== localHighScore) audit.scoreAdjusted = true;

    const localDist = localState.progression?.maxDistance || 0;
    const cloudDist = cloudSnapshot.progression?.maxDistance || 0;
    reconciled.progression.maxDistance = Math.max(localDist, cloudDist);

    // 2. XP & Level Invariant: MAX(LocalXP, CloudXP)
    const localXP = localState.progression?.currentXP || 0;
    const cloudXP = cloudSnapshot.progression?.currentXP || 0;
    reconciled.progression.currentXP = Math.max(localXP, cloudXP);

    const localLevel = localState.progression?.level || 1;
    const cloudLevel = cloudSnapshot.progression?.level || 1;
    reconciled.progression.level = Math.max(localLevel, cloudLevel);
    if (reconciled.progression.level !== localLevel) audit.xpAdjusted = true;

    // 3. Wallet Invariant: CloudWallet + SUM(OfflineUnsyncedDeltas)
    let offlineDeltaCoins = 0;
    let offlineDeltaGems = 0;
    let offlineDeltaTokens = 0;

    for (const delta of unsyncedDeltas) {
      if (delta.entityType === 'SCORE_SUBMISSION' && delta.payload?.coins) {
        offlineDeltaCoins += delta.payload.coins;
      } else if (delta.entityType === 'CRATE_OPEN' && delta.payload?.costCoins) {
        offlineDeltaCoins -= delta.payload.costCoins;
      } else if (delta.entityType === 'POWERUP_UPGRADE' && delta.payload?.costCoins) {
        offlineDeltaCoins -= delta.payload.costCoins;
      } else if (delta.entityType === 'BATTLEPASS_CLAIM' && delta.payload?.rewards) {
        if (delta.payload.rewards.coins) offlineDeltaCoins += delta.payload.rewards.coins;
        if (delta.payload.rewards.gems) offlineDeltaGems += delta.payload.rewards.gems;
      }
    }

    const cloudCoins = cloudSnapshot.wallet?.coins || 0;
    const cloudGems = cloudSnapshot.wallet?.gems || 0;
    const cloudTokens = cloudSnapshot.wallet?.reviveTokens || 0;

    reconciled.wallet.coins = Math.max(0, cloudCoins + offlineDeltaCoins);
    reconciled.wallet.gems = Math.max(0, cloudGems + offlineDeltaGems);
    reconciled.wallet.reviveTokens = Math.max(0, cloudTokens + offlineDeltaTokens);

    audit.walletDeltasApplied = {
      coins: offlineDeltaCoins,
      gems: offlineDeltaGems,
      reviveTokens: offlineDeltaTokens
    };

    // 4. Unlocked Characters & Worlds Invariant: Local UNION Cloud
    const localHeroes = new Set(localState.inventory?.unlockedHeroes || ['aria']);
    const cloudHeroes = new Set(cloudSnapshot.inventory?.unlockedHeroes || ['aria']);
    const mergedHeroes = Array.from(new Set([...localHeroes, ...cloudHeroes]));
    reconciled.inventory.unlockedHeroes = mergedHeroes;

    const localWorlds = new Set(localState.inventory?.unlockedWorlds || ['neotokyo']);
    const cloudWorlds = new Set(cloudSnapshot.inventory?.unlockedWorlds || ['neotokyo']);
    const mergedWorlds = Array.from(new Set([...localWorlds, ...cloudWorlds]));
    reconciled.inventory.unlockedWorlds = mergedWorlds;

    audit.newUnlocksMerged = mergedHeroes.filter(h => !localHeroes.has(h));

    // 5. Power-Up Tiers Invariant: MAX(LocalTier, CloudTier)
    const powerUps = ['shield', 'magnet', 'multiplier', 'chrono', 'boost'];
    powerUps.forEach(pu => {
      const localTier = localState.inventory?.powerUpTiers?.[pu] || 1;
      const cloudTier = cloudSnapshot.inventory?.powerUpTiers?.[pu] || 1;
      const maxTier = Math.max(localTier, cloudTier);
      if (!reconciled.inventory.powerUpTiers) reconciled.inventory.powerUpTiers = {};
      reconciled.inventory.powerUpTiers[pu] = maxTier;
      if (maxTier > localTier) audit.powerUpsAdjusted.push({ powerUp: pu, newTier: maxTier });
    });

    return {
      state: reconciled,
      audit,
      timestamp: new Date().toISOString()
    };
  }
}
