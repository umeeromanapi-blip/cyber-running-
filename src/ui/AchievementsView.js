/**
 * ADVANCED ENDLESS RUNNER — ACHIEVEMENTS VIEW (EPIC 6)
 * Renders achievement cards with live progress bars, unlock states, and claim UI.
 */

export class AchievementsView {
  constructor(achievementManager, onClaim) {
    this.am      = achievementManager;
    this.onClaim = onClaim; // callback(achId)

    this.gridEl        = document.getElementById('achievements-list-grid');
    this.summaryEl     = document.getElementById('ach-summary-label');
    this.filterButtons = document.querySelectorAll('.ach-filter-btn');

    this._currentFilter = 'all';
    this._bindFilters();
  }

  _bindFilters() {
    this.filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._currentFilter = btn.dataset.filter || 'all';
        this.render();
      });
    });
  }

  render() {
    const all     = this.am.getAllWithStatus();
    const unlocked = all.filter(a => a.isUnlocked).length;
    const total   = all.length;

    // Summary bar
    if (this.summaryEl) {
      this.summaryEl.innerHTML = `
        <span style="color:var(--neon-cyan);">${unlocked}</span> / ${total} Achievements Unlocked
        <div style="height:4px; background:rgba(255,255,255,0.1); border-radius:2px; margin-top:6px; overflow:hidden;">
          <div style="height:100%; width:${Math.round((unlocked/total)*100)}%; background:linear-gradient(90deg,var(--neon-cyan),var(--neon-magenta)); border-radius:2px; transition:width 0.5s;"></div>
        </div>
      `;
    }

    if (!this.gridEl) return;

    // Filter
    const filtered = this._currentFilter === 'all'
      ? all
      : this._currentFilter === 'unlocked'
        ? all.filter(a => a.isUnlocked)
        : all.filter(a => a.category === this._currentFilter);

    this.gridEl.innerHTML = filtered.map(ach => this._renderCard(ach)).join('');
  }

  _renderCard(ach) {
    const pct = Math.min(100, Math.round((ach.progress / ach.target) * 100));

    let btnHtml;
    if (ach.isClaimed) {
      btnHtml = `<button class="btn btn-glass" disabled style="width:100%;font-size:12px;">✅ REWARD CLAIMED</button>`;
    } else if (ach.isUnlocked) {
      btnHtml = `
        <button class="btn btn-primary" style="width:100%;font-size:12px;"
          onclick="window.App.claimAchievement('${ach.id}')">
          🎁 CLAIM (+${ach.reward.coins.toLocaleString()}🪙 ${ach.reward.gems > 0 ? `+${ach.reward.gems}💎` : ''})
        </button>`;
    } else {
      btnHtml = `<button class="btn btn-glass" disabled style="width:100%;font-size:12px;">🔒 LOCKED</button>`;
    }

    const categoryColors = {
      distance : 'var(--neon-cyan)',
      score    : 'var(--neon-gold)',
      economy  : 'var(--neon-emerald)',
      gameplay : 'var(--neon-magenta)',
      progress : '#a78bfa',
      social   : '#fb923c',
    };
    const color = categoryColors[ach.category] || 'var(--text-secondary)';

    return `
      <div class="selection-card ach-card ${ach.isUnlocked ? 'ach-unlocked' : ''} ${ach.isClaimed ? 'ach-claimed' : ''}"
           style="border-color: ${ach.isUnlocked ? color : 'rgba(255,255,255,0.08)'};">
        <div class="ach-card-header">
          <span class="ach-icon" style="font-size:28px;">${ach.icon}</span>
          <div>
            <div style="font-weight:700; font-family:var(--font-heading); font-size:13px; color:${color};">${ach.title}</div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; letter-spacing:1px;">${ach.category}</div>
          </div>
        </div>
        <p style="font-size:12px; color:var(--text-secondary); margin-bottom:10px;">${ach.desc}</p>

        <!-- Progress bar -->
        <div style="height:6px; background:rgba(255,255,255,0.08); border-radius:3px; overflow:hidden; margin-bottom:6px;">
          <div style="height:100%; width:${pct}%; background:${color}; border-radius:3px; transition:width 0.6s;"></div>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-secondary); margin-bottom:12px;">
          <span>Progress: ${ach.progress.toLocaleString()} / ${ach.target.toLocaleString()}</span>
          <span>${pct}%</span>
        </div>

        ${btnHtml}
      </div>
    `;
  }

  /** Flash a "New Achievement!" notification toast */
  showUnlockToast(achId) {
    const ach = this.am.getAllWithStatus().find(a => a.id === achId);
    if (!ach) return;

    const toast = document.getElementById('ach-unlock-toast');
    if (toast) {
      toast.innerHTML = `${ach.icon} <b>ACHIEVEMENT UNLOCKED:</b> ${ach.title}`;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 3500);
    }
  }
}
