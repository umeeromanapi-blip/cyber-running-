/**
 * ADVANCED ENDLESS RUNNER — 3D PERSPECTIVE CANVAS RENDERER (PHASE 3 MASTER EDITION)
 * 60 FPS Canvas renderer with dynamic atmospheric weather, Ghost Runner, 1v1 Live Rival, and Chrono Warp.
 */

import { BiomeRegistry } from '../world/BiomeRegistry.js';

export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width = window.innerWidth;
    this.height = canvas.height = window.innerHeight;

    // Atmospheric Weather Particle Buffer
    this.weatherParticles = [];
    this.initWeatherParticles();

    window.addEventListener('resize', () => this.onResize());
  }

  onResize() {
    this.width = this.canvas.width = window.innerWidth;
    this.height = this.canvas.height = window.innerHeight;
    this.initWeatherParticles();
  }

  initWeatherParticles() {
    this.weatherParticles = [];
    for (let i = 0; i < 60; i++) {
      this.weatherParticles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        speed: 100 + Math.random() * 200,
        size: 1 + Math.random() * 3,
        alpha: 0.2 + Math.random() * 0.6
      });
    }
  }

  render(player, levelGen, particles, worldKey, distance, ghostFrame = null, duelData = null) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const world = BiomeRegistry.getBiome(worldKey);

    // 1. Sky & Horizon Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, world.bgGrad[1]);
    skyGrad.addColorStop(0.55, world.bgGrad[0]);
    skyGrad.addColorStop(1, '#000000');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    const horizonY = h * 0.42;
    const vanishX = w / 2;
    const laneWidth = player.laneWidth;
    const trackWidthBottom = laneWidth * 4.2;
    const trackWidthTop = 40;

    // 2. Dynamic Weather Background Layer
    this.renderWeatherLayer(ctx, world.weather || 'neon_rain', w, h);

    // 3. Glowing Perspective Track Rails
    ctx.save();
    ctx.strokeStyle = world.gridColor;
    ctx.lineWidth = 2;
    ctx.shadowColor = world.gridColor;
    ctx.shadowBlur = 12;

    ctx.fillStyle = 'rgba(5, 10, 20, 0.85)';
    ctx.beginPath();
    ctx.moveTo(vanishX - trackWidthTop / 2, horizonY);
    ctx.lineTo(vanishX + trackWidthTop / 2, horizonY);
    ctx.lineTo(vanishX + trackWidthBottom / 2, h);
    ctx.lineTo(vanishX - trackWidthBottom / 2, h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 4. Lane Divider Lines
    [-1, 0, 1, 2].forEach((laneIdx) => {
      const xBottom = vanishX + (laneIdx - 0.5) * laneWidth;
      const xTop = vanishX + (laneIdx - 0.5) * (trackWidthTop / 3);
      ctx.beginPath();
      ctx.moveTo(xTop, horizonY);
      ctx.lineTo(xBottom, h);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // 5. Moving Horizontal Gridlines (Speed Illusion)
    const gridOffset = (distance * 15) % 100;
    for (let z = 100; z < 1000; z += 90) {
      const actualZ = (z - gridOffset);
      if (actualZ <= 10) continue;
      const pY = horizonY + (h - horizonY) * (150 / actualZ);
      if (pY > horizonY && pY < h) {
        const pWidth = trackWidthTop + (trackWidthBottom - trackWidthTop) * (150 / actualZ);
        ctx.beginPath();
        ctx.moveTo(vanishX - pWidth / 2, pY);
        ctx.lineTo(vanishX + pWidth / 2, pY);
        ctx.strokeStyle = `rgba(0, 242, 254, ${Math.max(0.05, 0.6 - actualZ / 1000)})`;
        ctx.stroke();
      }
    }
    ctx.restore();

    // 6. Render Track Entities (Sorted by depth Z)
    const entities = [...levelGen.hazards, ...levelGen.coins].sort((a, b) => b.z - a.z);

    entities.forEach((ent) => {
      const zScale = 220 / Math.max(10, ent.z);
      const eX = vanishX + (ent.lane * laneWidth * zScale * 2.2);
      const eY = horizonY + (h - horizonY) * zScale * 0.95;

      ctx.save();
      if (ent.type) {
        // Obstacle Render
        if (ent.type === 'train') {
          ctx.fillStyle = '#f72585';
          ctx.shadowColor = '#f72585';
          ctx.shadowBlur = 25 * zScale;
          const trainW = 75 * zScale;
          const trainH = 95 * zScale;
          ctx.fillRect(eX - trainW / 2, eY - trainH, trainW, trainH);
          ctx.fillStyle = '#00f2fe';
          ctx.fillRect(eX - trainW / 2 + 5 * zScale, eY - trainH + 10 * zScale, trainW - 10 * zScale, 15 * zScale);
        } else if (ent.type === 'hurdle') {
          ctx.fillStyle = '#ff9e00';
          ctx.shadowColor = '#ff9e00';
          ctx.shadowBlur = 10 * zScale;
          ctx.fillRect(eX - 35 * zScale, eY - 20 * zScale, 70 * zScale, 20 * zScale);
        } else if (ent.type === 'laser') {
          ctx.strokeStyle = '#f72585';
          ctx.lineWidth = 6 * zScale;
          ctx.shadowColor = '#f72585';
          ctx.shadowBlur = 15 * zScale;
          ctx.beginPath();
          ctx.moveTo(eX - 45 * zScale, eY - 55 * zScale);
          ctx.lineTo(eX + 45 * zScale, eY - 55 * zScale);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#e63946';
          ctx.shadowColor = '#e63946';
          ctx.shadowBlur = 15 * zScale;
          ctx.fillRect(eX - 25 * zScale, eY - 60 * zScale, 50 * zScale, 60 * zScale);
        }
      } else {
        // Collectible / Power-Up Render
        if (ent.powerUp) {
          ctx.fillStyle = '#00f2fe';
          ctx.shadowColor = '#00f2fe';
          ctx.shadowBlur = 20 * zScale;
          ctx.beginPath();
          ctx.arc(eX, eY - 30 * zScale, 18 * zScale, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#ffd166';
          ctx.shadowColor = '#ffd166';
          ctx.shadowBlur = 12 * zScale;
          ctx.beginPath();
          ctx.arc(eX, eY - 25 * zScale, 12 * zScale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    });

    // 7. Render Ghost Runner (Personal Best Silhouette)
    if (ghostFrame) {
      const gScreenX = vanishX + ghostFrame.x;
      const gScreenY = h * 0.78 - ghostFrame.y;
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#9d4edd';
      ctx.shadowColor = '#9d4edd';
      ctx.shadowBlur = 15;
      if (ghostFrame.s) {
        ctx.fillRect(gScreenX - 25, gScreenY - 20, 50, 20);
      } else {
        ctx.fillRect(gScreenX - 18, gScreenY - 50, 36, 50);
        ctx.beginPath();
        ctx.arc(gScreenX, gScreenY - 65, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. Render 1v1 Multiplayer Live Rival Avatar
    if (duelData && duelData.rival) {
      // Calculate relative Z-depth based on distance difference
      const distanceDiff = duelData.rivalDistance - distance;
      // If rival is within visible range (-50m to +150m)
      if (distanceDiff > -50 && distanceDiff < 150) {
        const rivalZ = 150 - distanceDiff;
        const rivalScale = Math.max(0.4, Math.min(1.4, 200 / Math.max(10, rivalZ)));
        const rScreenX = vanishX + (duelData.rivalLane * laneWidth * rivalScale * 1.5);
        const rScreenY = (h * 0.78) - (duelData.rivalIsJumping ? 50 * rivalScale : 0);

        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#f72585';
        ctx.shadowColor = '#f72585';
        ctx.shadowBlur = 20;

        // Rival Body
        if (duelData.rivalIsSliding) {
          ctx.fillRect(rScreenX - 22 * rivalScale, rScreenY - 15 * rivalScale, 44 * rivalScale, 15 * rivalScale);
        } else {
          ctx.fillRect(rScreenX - 16 * rivalScale, rScreenY - 45 * rivalScale, 32 * rivalScale, 45 * rivalScale);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(rScreenX, rScreenY - 58 * rivalScale, 12 * rivalScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Rival Overhead Name Tag
        ctx.font = 'bold 11px Rajdhani, sans-serif';
        ctx.fillStyle = '#f72585';
        ctx.textAlign = 'center';
        ctx.fillText(`⚔️ ${duelData.rival.name}`, rScreenX, rScreenY - 75 * rivalScale);
        ctx.restore();
      }
    }

    // 9. Render Player Runner Model
    const pScreenX = vanishX + player.x;
    const pScreenY = h * 0.78 - player.y;
    const heroColor = player.heroConfig.color || '#00f2fe';

    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.beginPath();
    ctx.ellipse(pScreenX, h * 0.78 + 5, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Invulnerability Ghost Flash
    if (player.invulnerableTimer > 0 && Math.floor(Date.now() / 80) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // Shield Forcefield VFX
    if (player.activePowerUp === 'shield') {
      ctx.strokeStyle = '#06d6a0';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#06d6a0';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(pScreenX, pScreenY - 30, 48, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Chrono Warp Aura
    if (player.activePowerUp === 'chrono') {
      ctx.strokeStyle = '#9d4edd';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#9d4edd';
      ctx.shadowBlur = 25;
      ctx.beginPath();
      ctx.arc(pScreenX, pScreenY - 30, 56, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = heroColor;
    ctx.shadowColor = heroColor;
    ctx.shadowBlur = 15;

    if (player.isSliding) {
      ctx.fillRect(pScreenX - 25, pScreenY - 20, 50, 20);
    } else {
      ctx.fillRect(pScreenX - 18, pScreenY - 50, 36, 50);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pScreenX, pScreenY - 65, 14, 0, Math.PI * 2);
      ctx.fill();

      // Cyber Visor
      ctx.fillStyle = '#00f2fe';
      ctx.fillRect(pScreenX - 10, pScreenY - 68, 20, 6);
    }
    ctx.restore();

    // 10. Render Particle VFX
    particles.render(ctx);
  }

  renderWeatherLayer(ctx, weatherType, w, h) {
    ctx.save();
    this.weatherParticles.forEach((p) => {
      p.y += p.speed * 0.016;
      if (p.y > h) p.y = 0;

      if (weatherType === 'neon_rain') {
        ctx.strokeStyle = `rgba(0, 242, 254, ${p.alpha})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y + 16);
        ctx.stroke();
      } else if (weatherType === 'embers') {
        p.y -= p.speed * 0.02; // Embers rise
        if (p.y < 0) p.y = h;
        ctx.fillStyle = `rgba(255, 84, 0, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (weatherType === 'blizzard') {
        ctx.fillStyle = `rgba(202, 240, 248, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (weatherType === 'spores') {
        ctx.fillStyle = `rgba(6, 214, 160, ${p.alpha * 0.8})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Starfield
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    });
    ctx.restore();
  }
}
