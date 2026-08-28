/**
 * ADVANCED ENDLESS RUNNER — PROFILE & IDENTITY VIEW (EPIC 7)
 * Renders player gamer card, avatar picker, titles, career milestones, and cloud identity.
 */

import { ProfileManager } from '../meta/ProfileManager.js';

export class ProfileView {
  constructor(profileManager, onSave) {
    this.pm = profileManager;
    this.onSave = onSave;

    this.avatarDisplay = document.getElementById('profile-avatar-large');
    this.usernameInput = document.getElementById('profile-username-input');
    this.titleBadge = document.getElementById('profile-title-badge');
    this.accountBadge = document.getElementById('profile-account-badge');
    this.avatarGrid = document.getElementById('profile-avatars-grid');
    this.titlesList = document.getElementById('profile-titles-list');

    // Career Stats
    this.statRuns = document.getElementById('prof-stat-runs');
    this.statDistance = document.getElementById('prof-stat-dist');
    this.statCoins = document.getElementById('prof-stat-coins');
    this.statDuels = document.getElementById('prof-stat-duels');

    this.bindControls();
  }

  bindControls() {
    document.getElementById('btn-save-username')?.addEventListener('click', () => {
      const name = this.usernameInput?.value;
      const res = this.pm.updateUsername(name);
      if (res.success) {
        if (this.onSave) this.onSave();
        this.render();
        alert('Gamer Tag updated successfully!');
      } else {
        alert('Invalid Gamer Tag (3-16 characters required).');
      }
    });

    document.getElementById('btn-link-cloud')?.addEventListener('click', () => {
      const email = prompt('Enter your Cloud Account email to sync progress:');
      if (email) {
        const res = this.pm.linkCloudAccount(email);
        if (res.success) {
          if (this.onSave) this.onSave();
          this.render();
          alert(`Cloud Account linked to ${email}!`);
        } else {
          alert('Invalid email address.');
        }
      }
    });
  }

  render() {
    const prof = this.pm.getProfileData();
    const save = this.pm.saveData;
    const currentAvatar = ProfileManager.AVATARS.find(a => a.id === prof.avatar) || ProfileManager.AVATARS[0];
    const currentTitle = ProfileManager.TITLES.find(t => t.id === prof.title) || ProfileManager.TITLES[0];

    if (this.avatarDisplay) this.avatarDisplay.innerText = currentAvatar.icon;
    if (this.usernameInput) this.usernameInput.value = save.username || 'NeonRacer_99';
    if (this.titleBadge) {
      this.titleBadge.innerText = currentTitle.title.toUpperCase();
      this.titleBadge.style.color = currentTitle.color;
      this.titleBadge.style.borderColor = currentTitle.color;
    }
    if (this.accountBadge) {
      this.accountBadge.innerText = prof.accountType === 'CLOUD_SYNCED' ? '☁️ CLOUD SYNCED' : '📱 GUEST SAVE';
      this.accountBadge.style.color = prof.accountType === 'CLOUD_SYNCED' ? 'var(--neon-cyan)' : 'var(--text-muted)';
    }

    // Career Stats
    const stats = prof.careerStats || {};
    if (this.statRuns) this.statRuns.innerText = (stats.totalRuns || 0).toLocaleString();
    if (this.statDistance) this.statDistance.innerText = ((stats.totalDistance || 0) / 1000).toFixed(1) + ' km';
    if (this.statCoins) this.statCoins.innerText = (stats.totalCoinsCollected || 0).toLocaleString();
    if (this.statDuels) this.statDuels.innerText = `${stats.duelsWon || 0}W / ${stats.duelsLost || 0}L`;

    // Render Avatars Picker
    if (this.avatarGrid) {
      this.avatarGrid.innerHTML = ProfileManager.AVATARS.map(av => {
        const isSelected = av.id === prof.avatar;
        return `
          <div class="avatar-card ${isSelected ? 'selected' : ''}" onclick="window.App.selectAvatar('${av.id}')">
            <span class="avatar-card-icon">${av.icon}</span>
            <span class="avatar-card-name">${av.name}</span>
          </div>
        `;
      }).join('');
    }

    // Render Titles Picker
    if (this.titlesList) {
      const playerLevel = save.progression?.level || 1;
      this.titlesList.innerHTML = ProfileManager.TITLES.map(t => {
        const isUnlocked = playerLevel >= t.reqLevel;
        const isSelected = t.id === prof.title;
        return `
          <div class="title-row ${isSelected ? 'selected' : ''} ${!isUnlocked ? 'locked' : ''}">
            <div style="color:${t.color}; font-weight:700;">${t.title}</div>
            <div style="font-size:11px; color:var(--text-muted);">
              ${isUnlocked
                ? (isSelected ? '<span style="color:var(--neon-cyan);">ACTIVE ✓</span>' : `<button class="btn btn-glass" style="padding:4px 10px; font-size:10px;" onclick="window.App.selectTitle('${t.id}')">EQUIP</button>`)
                : `🔒 Lvl ${t.reqLevel}`
              }
            </div>
          </div>
        `;
      }).join('');
    }
  }
}
