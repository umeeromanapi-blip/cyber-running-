/**
 * ADVANCED ENDLESS RUNNER — BATTLE PASS VIEW (EPIC 6)
 * Renders the 30-tier seasonal Cyber Battle Pass UI.
 * Supports Free & Premium reward tracks, XP progress, and tier claim animations.
 */

import { BattlePassManager } from '../meta/BattlePassManager.js';

export class BattlePassView {
  constructor(battlePassManager, onClaim, onUpgrade) {
    this.bp        = battlePassManager;
    this.onClaim   = onClaim;   // callback(tierNum, isPremium)
    this.onUpgrade = onUpgrade; // callback()

    this.container  = document.getElementById('battlepass-tiers-track');
    this.xpBar      = document.getElementById('bp-xp-fill');
    this.xpLabel    = document.getElementById('bp-xp-label');
    this.tierLabel  = document.getElementById('bp-current-tier');
    this.premiumBtn = document.getElementById('btn-upgrade-premium');
    this.seasonBadge= document.getElementById('bp-season-badge');

    this._bindUpgrade();
  }

  _bindUpgrade() {
    if (this.premiumBtn) {
      this.premiumBtn.addEventListener('click', () => {
        if (this.onUpgrade) this.onUpgrade();
      });
    }
  }

  render() {
    const pass    = this.bp.getPassState();
    const claimed = { free: pass.claimedFreeTiers, prem: pass.claimedPremiumTiers };

    // Header info
    if (this.tierLabel)  this.tierLabel.innerText  = `TIER ${pass.tier} / ${BattlePassManager.MAX_TIERS}`;
    if (this.seasonBadge) this.seasonBadge.innerText = `SEASON ${pass.season}`;

    const xpPct = Math.round((pass.tierXP / BattlePassManager.XP_PER_TIER) * 100);
    if (this.xpBar)   this.xpBar.style.width = xpPct + '%';
    if (this.xpLabel) this.xpLabel.innerText  = `${pass.tierXP} / ${BattlePassManager.XP_PER_TIER} XP`;

    // Premium button state
    if (this.premiumBtn) {
      if (pass.isPremium) {
        this.premiumBtn.innerHTML = '✅ CYBER ELITE ACTIVE';
        this.premiumBtn.disabled  = true;
        this.premiumBtn.classList.remove('btn-gold');
        this.premiumBtn.classList.add('btn-glass');
      } else {
        this.premiumBtn.innerHTML = `💎 UPGRADE TO CYBER ELITE (${BattlePassManager.PREMIUM_UPGRADE_COST_GEMS} Gems)`;
        this.premiumBtn.disabled  = false;
        this.premiumBtn.classList.add('btn-gold');
        this.premiumBtn.classList.remove('btn-glass');
      }
    }

    if (!this.container) return;

    // Build tiers HTML
    this.container.innerHTML = BattlePassManager.TIER_REWARDS.map(tier => {
      const isUnlocked  = pass.tier >= tier.tier;
      const freeClaimed = claimed.free.includes(tier.tier);
      const premClaimed = claimed.prem.includes(tier.tier);
      const isCurrent   = pass.tier === tier.tier;

      const freeBtn = isUnlocked
        ? (freeClaimed
          ? `<button class="bp-reward-btn claimed" disabled>✓ CLAIMED</button>`
          : `<button class="bp-reward-btn claimable" onclick="window.App.claimBattlePassTier(${tier.tier}, false)">CLAIM</button>`)
        : `<button class="bp-reward-btn locked" disabled>🔒 LOCKED</button>`;

      const premBtn = !pass.isPremium
        ? `<button class="bp-reward-btn premium-locked" onclick="window.App.upgradeBattlePass()">💎 PREMIUM</button>`
        : (isUnlocked
          ? (premClaimed
            ? `<button class="bp-reward-btn claimed" disabled>✓ CLAIMED</button>`
            : `<button class="bp-reward-btn claimable gold" onclick="window.App.claimBattlePassTier(${tier.tier}, true)">CLAIM</button>`)
          : `<button class="bp-reward-btn locked" disabled>🔒 LOCKED</button>`);

      return `
        <div class="bp-tier-column ${isUnlocked ? 'unlocked' : 'locked-tier'} ${isCurrent ? 'current-tier' : ''}">
          <div class="bp-tier-number">${tier.tier}</div>

          <!-- Premium Track (top) -->
          <div class="bp-reward-card premium-card">
            <div class="bp-reward-icon">${this._getRewardIcon(tier.premium)}</div>
            <div class="bp-reward-label">${tier.premium.label}</div>
            ${premBtn}
          </div>

          <!-- Tier Spine / Progress Node -->
          <div class="bp-spine-node ${isUnlocked ? 'node-done' : ''} ${isCurrent ? 'node-current' : ''}">
            ${isCurrent ? '⚡' : (isUnlocked ? '✓' : tier.tier)}
          </div>

          <!-- Free Track (bottom) -->
          <div class="bp-reward-card free-card">
            <div class="bp-reward-icon">${this._getRewardIcon(tier.free)}</div>
            <div class="bp-reward-label">${tier.free.label}</div>
            ${freeBtn}
          </div>
        </div>
      `;
    }).join('');
  }

  _getRewardIcon(reward) {
    const icons = {
      coins: '🪙', gems: '💎', tokens: '❤️‍🔥',
      skin: '👗', trail: '✨', booster: '⚡', crate: '📦'
    };
    return icons[reward.type] || '🎁';
  }

  /** Scroll battle pass track to current tier */
  scrollToCurrentTier() {
    const pass = this.bp.getPassState();
    if (!this.container) return;

    const tierEl = this.container.querySelector('.current-tier');
    if (tierEl) {
      tierEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }
}
