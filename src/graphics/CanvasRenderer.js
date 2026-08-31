/**
 * ADVANCED ENDLESS RUNNER — 3D PERSPECTIVE MASTER CANVAS RENDERER (PHASE 4 GRAPHICS UPGRADE)
 * 60 FPS Canvas rendering engine featuring:
 *  - Dynamic continuous curved highway with smooth perspective projection
 *  - Procedural 3D roadside futuristic skyline & skyscrapers (left & right)
 *  - Distant skyline silhouettes, twinkling stars, and atmospheric parallax clouds
 *  - Overhead cyber arches, elevated monorails, and highway checkpoint portals
 *  - Fully articulated cyberpunk runner model with moving arms, legs, cyber-visor, thrusters & lean banking
 *  - 3D rotating coins, airborne jump arcs, rare glowing Star collectibles
 *  - Floating holographic power-up capsules with orbital energy rings
 *  - Dynamic obstacle models: laser hurdles, high security grids, cyber blockades, and drone mines
 *  - Magnet curved attraction energy streams, supersonic speed trails, and 6 biome weather shaders
 */

import { BiomeRegistry } from '../world/BiomeRegistry.js';
import { LevelGenerator } from '../world/LevelGenerator.js';

export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width = window.innerWidth;
    this.height = canvas.height = window.innerHeight;

    // Atmospheric Weather & Sky Elements
    this.weatherParticles = [];
    this.stars = [];
    this.clouds = [];
    this.distantSkyline = [];

    this.initSkyAndWeather();

    window.addEventListener('resize', () => this.onResize());
  }

  onResize() {
    this.width = this.canvas.width = window.innerWidth;
    this.height = this.canvas.height = window.innerHeight;
    this.initSkyAndWeather();
  }

  initSkyAndWeather() {
    // 1. Starfield initialization
    this.stars = [];
    for (let i = 0; i < 140; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.height * 0.48),
        size: 0.8 + Math.random() * 2.2,
        alpha: 0.25 + Math.random() * 0.75,
        twinkleSpeed: 1.5 + Math.random() * 3.5,
        color: Math.random() < 0.7 ? '#ffffff' : (Math.random() < 0.5 ? '#00f2fe' : '#ffd166')
      });
    }

    // 2. Parallax Atmospheric Clouds
    this.clouds = [];
    for (let i = 0; i < 7; i++) {
      this.clouds.push({
        x: Math.random() * this.width,
        y: 20 + Math.random() * (this.height * 0.28),
        width: 140 + Math.random() * 220,
        height: 35 + Math.random() * 45,
        speed: 8 + Math.random() * 14,
        alpha: 0.08 + Math.random() * 0.12
      });
    }

    // 3. Far Skyline Silhouette Buildings
    this.distantSkyline = [];
    const step = 45;
    const count = Math.ceil(this.width / step) + 4;
    for (let i = 0; i < count; i++) {
      const bh = 50 + Math.random() * 110;
      this.distantSkyline.push({
        x: i * step,
        width: step + 6,
        height: bh,
        hasAntenna: Math.random() < 0.4,
        antennaH: 15 + Math.random() * 25,
        windowHue: Math.random() < 0.5 ? '#00f2fe' : '#f72585'
      });
    }

    // 4. Dynamic Weather Particles
    this.weatherParticles = [];
    for (let i = 0; i < 70; i++) {
      this.weatherParticles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        speed: 120 + Math.random() * 220,
        size: 1 + Math.random() * 3,
        alpha: 0.2 + Math.random() * 0.6
      });
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // MAIN RENDER PASS (60 FPS)
  // ═════════════════════════════════════════════════════════════════════════
  render(player, levelGen, particles, worldKey, distance, ghostFrame = null, duelData = null) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const world = BiomeRegistry.getBiome(worldKey);

    const horizonY = h * 0.40;
    const vanishX = w / 2;
    const laneWidth = player.laneWidth || 140;

    // 1. SKY & DISTANT HORIZON
    this.renderSkyAndStars(ctx, world, w, h, horizonY, distance);

    // 2. PARALLAX DISTANT CITY SKYLINE
    this.renderDistantSkyline(ctx, world, w, horizonY, distance);

    // 3. DYNAMIC ATMOSPHERIC WEATHER (Rain, Blizzard, Spores, Embers)
    this.renderWeatherLayer(ctx, world.weather || 'neon_rain', w, h);

    // 4. CURVED HIGHWAY & ROAD SURFACE
    this.renderCurvedRoad(ctx, world, w, h, horizonY, vanishX, laneWidth, distance);

    // 5. ROADSIDE FUTURISTIC BUILDINGS & OVERHEAD BRIDGES (Sorted by depth Z)
    this.renderScenery(ctx, levelGen, horizonY, vanishX, laneWidth, distance, h);

    // 6. TRACK GAMEPLAY ENTITIES (Hazards, Coins, Stars, Power-Ups sorted by depth Z)
    this.renderTrackEntities(ctx, levelGen, player, horizonY, vanishX, laneWidth, distance, h);

    // 7. GHOST RUNNER (Holographic Personal Best silhouette)
    if (ghostFrame) {
      this.renderGhostRunner(ctx, ghostFrame, horizonY, vanishX, laneWidth, distance, h);
    }

    // 8. 1v1 MULTIPLAYER LIVE RIVAL
    if (duelData && duelData.rival) {
      this.renderLiveRival(ctx, duelData, horizonY, vanishX, laneWidth, distance, h);
    }

    // 9. ARTICULATED PLAYER RUNNER CHARACTER
    this.renderPlayerCharacter(ctx, player, vanishX, h, distance);

    // 10. PARTICLE VFX BURSTS & TRAILS
    particles.render(ctx);
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 1. SKY, STARS & PARALLAX CLOUDS
  // ═════════════════════════════════════════════════════════════════════════
  renderSkyAndStars(ctx, world, w, h, horizonY, distance) {
    ctx.save();
    // Night Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 60);
    skyGrad.addColorStop(0, world.bgGrad[1] || '#040711');
    skyGrad.addColorStop(0.65, world.bgGrad[0] || '#091124');
    skyGrad.addColorStop(1, '#020408');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Twinkling Starfield
    const now = performance.now() * 0.001;
    this.stars.forEach((star) => {
      const alphaPulse = star.alpha * (0.6 + 0.4 * Math.sin(now * star.twinkleSpeed + star.x));
      ctx.fillStyle = star.color;
      ctx.globalAlpha = Math.max(0.1, Math.min(1, alphaPulse));
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Parallax Atmospheric Clouds
    this.clouds.forEach((cloud) => {
      cloud.x -= cloud.speed * 0.016;
      if (cloud.x + cloud.width < 0) cloud.x = w + 50;

      const cGrad = ctx.createRadialGradient(
        cloud.x + cloud.width / 2,
        cloud.y + cloud.height / 2,
        5,
        cloud.x + cloud.width / 2,
        cloud.y + cloud.height / 2,
        cloud.width / 2
      );
      cGrad.addColorStop(0, `rgba(0, 242, 254, ${cloud.alpha * 1.5})`);
      cGrad.addColorStop(0.6, `rgba(114, 9, 183, ${cloud.alpha})`);
      cGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = cGrad;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(cloud.x + cloud.width / 2, cloud.y + cloud.height / 2, cloud.width / 2, cloud.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 2. PARALLAX DISTANT CITY SILHOUETTES
  // ═════════════════════════════════════════════════════════════════════════
  renderDistantSkyline(ctx, world, w, horizonY, distance) {
    ctx.save();
    const parallaxOffset = (distance * 0.8) % 45;
    ctx.fillStyle = 'rgba(6, 12, 26, 0.92)';

    this.distantSkyline.forEach((b, idx) => {
      const bx = b.x - parallaxOffset;
      const by = horizonY - b.height;

      // Building Body
      ctx.fillStyle = '#060d1c';
      ctx.fillRect(bx, by, b.width, b.height);

      // Neon Top Border
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(0, 242, 254, 0.35)' : 'rgba(247, 37, 133, 0.35)';
      ctx.fillRect(bx, by, b.width, 2);

      // Antenna with blinking beacon
      if (b.hasAntenna) {
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx + b.width / 2, by);
        ctx.lineTo(bx + b.width / 2, by - b.antennaH);
        ctx.stroke();

        if (Math.floor(Date.now() / 600) % 2 === 0) {
          ctx.fillStyle = '#ff0055';
          ctx.beginPath();
          ctx.arc(bx + b.width / 2, by - b.antennaH, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle glowing window matrix
      ctx.fillStyle = b.windowHue;
      ctx.globalAlpha = 0.2;
      for (let wy = by + 12; wy < horizonY - 10; wy += 14) {
        for (let wx = bx + 5; wx < bx + b.width - 5; wx += 10) {
          if ((wx + wy) % 7 < 4) {
            ctx.fillRect(wx, wy, 4, 6);
          }
        }
      }
      ctx.globalAlpha = 1;
    });

    // Horizon Atmospheric Fog Glow
    const horizonFog = ctx.createLinearGradient(0, horizonY - 40, 0, horizonY + 30);
    horizonFog.addColorStop(0, 'rgba(0,0,0,0)');
    horizonFog.addColorStop(0.6, 'rgba(0, 242, 254, 0.12)');
    horizonFog.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = horizonFog;
    ctx.fillRect(0, horizonY - 40, w, 70);
    ctx.restore();
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 4. CURVED HIGHWAY & ROAD SURFACE RENDERING
  // ═════════════════════════════════════════════════════════════════════════
  renderCurvedRoad(ctx, world, w, h, horizonY, vanishX, laneWidth, distance) {
    ctx.save();
    const trackWidthBase = laneWidth * 3.8;
    const segments = 36;
    const maxZ = 1250;
    const minZ = 35;

    // Precalculate screen coordinates for road trapezoid slices
    const slices = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      // Exponential perspective depth distribution
      const z = minZ + Math.pow(t, 2.2) * (maxZ - minZ);
      const scale = 220 / z;
      const curveOffset = LevelGenerator.getRoadCurveOffset(z, distance);

      const screenX = vanishX + curveOffset * scale;
      const screenY = horizonY + (h - horizonY) * scale * 0.96;
      const roadW = trackWidthBase * scale;

      slices.push({ z, scale, screenX, screenY, roadW, curveOffset });
    }

    // Render Road Slices (From Far to Near)
    for (let i = slices.length - 2; i >= 0; i--) {
      const far = slices[i + 1];
      const near = slices[i];

      if (far.screenY <= horizonY || near.screenY > h + 50) continue;

      // Alternating road segment hue (cyber asphalt with speed striping)
      const segmentIndex = Math.floor(((near.z + distance * 15) / 50)) % 2;
      const asphaltColor = segmentIndex === 0 ? '#0a101f' : '#080d1a';

      // 1. Road Surface Poly
      ctx.fillStyle = asphaltColor;
      ctx.beginPath();
      ctx.moveTo(far.screenX - far.roadW / 2, far.screenY);
      ctx.lineTo(far.screenX + far.roadW / 2, far.screenY);
      ctx.lineTo(near.screenX + near.roadW / 2, near.screenY);
      ctx.lineTo(near.screenX - near.roadW / 2, near.screenY);
      ctx.closePath();
      ctx.fill();

      // 2. Glowing Outer Rails / Curbs
      const railGlow = world.gridColor || '#00f2fe';
      ctx.strokeStyle = railGlow;
      ctx.lineWidth = Math.max(1.5, 6 * near.scale);
      ctx.shadowColor = railGlow;
      ctx.shadowBlur = 10 * near.scale;

      // Left Rail
      ctx.beginPath();
      ctx.moveTo(far.screenX - far.roadW / 2, far.screenY);
      ctx.lineTo(near.screenX - near.roadW / 2, near.screenY);
      ctx.stroke();

      // Right Rail
      ctx.beginPath();
      ctx.moveTo(far.screenX + far.roadW / 2, far.screenY);
      ctx.lineTo(near.screenX + near.roadW / 2, near.screenY);
      ctx.stroke();

      // 3. Lane Divider Lines (-0.5 and +0.5 lane boundaries)
      const laneStepFar = far.roadW / 3;
      const laneStepNear = near.roadW / 3;

      [-0.5, 0.5].forEach((divider) => {
        const dXFar = far.screenX + divider * laneStepFar;
        const dXNear = near.screenX + divider * laneStepNear;

        ctx.strokeStyle = segmentIndex === 0 ? 'rgba(0, 242, 254, 0.45)' : 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = Math.max(1, 3 * near.scale);
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(dXFar, far.screenY);
        ctx.lineTo(dXNear, near.screenY);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 5. ROADSIDE FUTURISTIC BUILDINGS & OVERHEAD BRIDGES
  // ═════════════════════════════════════════════════════════════════════════
  renderScenery(ctx, levelGen, horizonY, vanishX, laneWidth, distance, h) {
    ctx.save();
    // Combine roadside buildings and overhead bridges, sorted from far to near (b.z desc)
    const sceneryItems = [
      ...levelGen.buildings.map((b) => ({ ...b, isBridge: false })),
      ...levelGen.bridges.map((br) => ({ ...br, isBridge: true }))
    ].sort((a, b) => b.z - a.z);

    sceneryItems.forEach((item) => {
      if (item.z < 20 || item.z > 1400) return;

      const zScale = 220 / Math.max(10, item.z);
      const curveOffset = LevelGenerator.getRoadCurveOffset(item.z, distance);
      const roadCenterX = vanishX + curveOffset * zScale;
      const groundY = horizonY + (h - horizonY) * zScale * 0.96;

      if (item.isBridge) {
        // ── Render Overhead Cyber Bridge / Arch ─────────────────────────────
        const archW = item.width * zScale;
        const archH = item.height * zScale;
        const archTopY = groundY - archH;

        ctx.save();
        ctx.strokeStyle = item.color;
        ctx.lineWidth = Math.max(2, 7 * zScale);
        ctx.shadowColor = item.color;
        ctx.shadowBlur = 18 * zScale;

        // Bridge Arch Frame
        ctx.beginPath();
        ctx.moveTo(roadCenterX - archW / 2, groundY);
        ctx.lineTo(roadCenterX - archW / 2, archTopY + 20 * zScale);
        ctx.lineTo(roadCenterX - archW / 2 + 30 * zScale, archTopY);
        ctx.lineTo(roadCenterX + archW / 2 - 30 * zScale, archTopY);
        ctx.lineTo(roadCenterX + archW / 2, archTopY + 20 * zScale);
        ctx.lineTo(roadCenterX + archW / 2, groundY);
        ctx.stroke();

        // Monorail / Checkpoint Banner
        ctx.fillStyle = 'rgba(5, 12, 28, 0.9)';
        ctx.fillRect(roadCenterX - archW / 2 + 25 * zScale, archTopY - 10 * zScale, archW - 50 * zScale, 24 * zScale);
        ctx.fillStyle = item.color;
        ctx.font = `bold ${Math.max(8, 12 * zScale)}px Rajdhani, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('⚡ CHECKPOINT ⚡', roadCenterX, archTopY + 6 * zScale);
        ctx.restore();
      } else {
        // ── Render 3D Roadside Futuristic Building ─────────────────────────
        const bX = roadCenterX + (item.xOffset * zScale);
        const bW = item.width * zScale;
        const bH = item.height * zScale;
        const bY = groundY - bH;

        ctx.save();
        // 1. Building Front Face
        ctx.fillStyle = item.color;
        ctx.fillRect(bX - bW / 2, bY, bW, bH);

        // 2. 3D Side Depth Face (facing toward the road center)
        const sideDir = item.side === 'left' ? 1 : -1;
        const depthW = (item.depth || 80) * zScale * 0.35 * sideDir;
        ctx.fillStyle = '#030712';
        ctx.beginPath();
        ctx.moveTo(bX + (bW / 2) * sideDir, bY);
        ctx.lineTo(bX + (bW / 2) * sideDir + depthW, bY + 15 * zScale);
        ctx.lineTo(bX + (bW / 2) * sideDir + depthW, groundY);
        ctx.lineTo(bX + (bW / 2) * sideDir, groundY);
        ctx.closePath();
        ctx.fill();

        // 3. Neon Outline & Accents
        ctx.strokeStyle = item.accentColor;
        ctx.lineWidth = Math.max(1, 2.5 * zScale);
        ctx.strokeRect(bX - bW / 2, bY, bW, bH);

        // 4. Roof Antenna / Spire
        if (item.antenna) {
          ctx.strokeStyle = item.accentColor;
          ctx.lineWidth = 1.5 * zScale;
          ctx.beginPath();
          ctx.moveTo(bX, bY);
          ctx.lineTo(bX, bY - 35 * zScale);
          ctx.stroke();

          ctx.fillStyle = '#ff0055';
          ctx.beginPath();
          ctx.arc(bX, bY - 35 * zScale, 3 * zScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // 5. Holographic Billboard (if assigned)
        if (item.billboardText && bH > 80 * zScale) {
          const bbW = bW * 0.85;
          const bbH = 22 * zScale;
          const bbY = bY + 25 * zScale;

          ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
          ctx.fillRect(bX - bbW / 2, bbY, bbW, bbH);
          ctx.strokeStyle = item.accentColor;
          ctx.strokeRect(bX - bbW / 2, bbY, bbW, bbH);

          ctx.fillStyle = item.accentColor;
          ctx.font = `bold ${Math.max(6, 10 * zScale)}px Rajdhani, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(item.billboardText, bX, bbY + bbH * 0.7);
        } else {
          // 6. Glowing Window Matrix
          ctx.fillStyle = item.windowColor;
          ctx.globalAlpha = 0.45;
          const winW = Math.max(2, 5 * zScale);
          const winH = Math.max(3, 7 * zScale);
          const gapX = Math.max(4, 10 * zScale);
          const gapY = Math.max(6, 14 * zScale);

          for (let wy = bY + 15 * zScale; wy < groundY - 15 * zScale; wy += gapY) {
            for (let wx = bX - bW / 2 + 8 * zScale; wx < bX + bW / 2 - 8 * zScale; wx += gapX) {
              if ((wx + wy) % 5 < 3) {
                ctx.fillRect(wx, wy, winW, winH);
              }
            }
          }
        }
        ctx.restore();
      }
    });
    ctx.restore();
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 6. TRACK GAMEPLAY ENTITIES (Hazards, 3D Coins, Stars, Power-Ups)
  // ═════════════════════════════════════════════════════════════════════════
  renderTrackEntities(ctx, levelGen, player, horizonY, vanishX, laneWidth, distance, h) {
    ctx.save();
    const entities = [...levelGen.hazards, ...levelGen.coins].sort((a, b) => b.z - a.z);

    entities.forEach((ent) => {
      if (ent.z < 5 || ent.z > 1300) return;

      const zScale = 220 / Math.max(10, ent.z);
      const curveOffset = LevelGenerator.getRoadCurveOffset(ent.z, distance);
      const roadCenterX = vanishX + curveOffset * zScale;

      const eX = roadCenterX + (ent.lane * laneWidth * zScale * 2.2);
      const groundY = horizonY + (h - horizonY) * zScale * 0.96;
      const entityHeightOffset = (ent.y || 0) * zScale * 1.5;
      const eY = groundY - entityHeightOffset;

      ctx.save();

      // ── HAZARD / OBSTACLE RENDERING ──────────────────────────────────────
      if (ent.type) {
        if (ent.type === 'hurdle') {
          // Low Laser Hurdle (Jumpable)
          const hW = 75 * zScale;
          const hH = 28 * zScale;

          // Shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
          ctx.fillRect(eX - hW / 2, groundY - 4 * zScale, hW, 8 * zScale);

          // Side Posts
          ctx.fillStyle = '#ff9e00';
          ctx.fillRect(eX - hW / 2, groundY - hH, 8 * zScale, hH);
          ctx.fillRect(eX + hW / 2 - 8 * zScale, groundY - hH, 8 * zScale, hH);

          // Laser Crossbar
          ctx.strokeStyle = '#ff9e00';
          ctx.lineWidth = 6 * zScale;
          ctx.shadowColor = '#ff9e00';
          ctx.shadowBlur = 15 * zScale;
          ctx.beginPath();
          ctx.moveTo(eX - hW / 2, groundY - hH + 6 * zScale);
          ctx.lineTo(eX + hW / 2, groundY - hH + 6 * zScale);
          ctx.stroke();

          // Pulsing Beacon
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(eX, groundY - hH + 6 * zScale, 4 * zScale, 0, Math.PI * 2);
          ctx.fill();
        } else if (ent.type === 'laser') {
          // High Security Laser Grid (Slide under)
          const lW = 85 * zScale;
          const lY = groundY - 55 * zScale;

          // Vertical posts
          ctx.fillStyle = '#334155';
          ctx.fillRect(eX - lW / 2, groundY - 70 * zScale, 6 * zScale, 70 * zScale);
          ctx.fillRect(eX + lW / 2 - 6 * zScale, groundY - 70 * zScale, 6 * zScale, 70 * zScale);

          // Glowing High Laser Beam
          ctx.strokeStyle = '#f72585';
          ctx.lineWidth = 7 * zScale;
          ctx.shadowColor = '#f72585';
          ctx.shadowBlur = 20 * zScale;
          ctx.beginPath();
          ctx.moveTo(eX - lW / 2, lY);
          ctx.lineTo(eX + lW / 2, lY);
          ctx.stroke();

          // Warning Chevrons
          ctx.fillStyle = '#ffd166';
          ctx.font = `bold ${Math.max(6, 9 * zScale)}px monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('▼ SLIDE ▼', eX, lY - 8 * zScale);
        } else if (ent.type === 'drone_mine') {
          // Floating Aerial Drone Mine
          const dY = groundY - 45 * zScale;
          const droneR = 18 * zScale;

          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#e63946';
          ctx.lineWidth = 2.5 * zScale;
          ctx.shadowColor = '#e63946';
          ctx.shadowBlur = 18 * zScale;

          ctx.beginPath();
          ctx.arc(eX, dY, droneR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Red Pulsing Core Eye
          ctx.fillStyle = '#ff0055';
          ctx.beginPath();
          ctx.arc(eX, dY, droneR * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Cyber Train / Barricade Blockade
          const bW = 60 * zScale;
          const bH = 65 * zScale;

          ctx.fillStyle = '#0f172a';
          ctx.fillRect(eX - bW / 2, groundY - bH, bW, bH);
          ctx.strokeStyle = '#f72585';
          ctx.lineWidth = 3 * zScale;
          ctx.shadowColor = '#f72585';
          ctx.shadowBlur = 14 * zScale;
          ctx.strokeRect(eX - bW / 2, groundY - bH, bW, bH);

          // Danger Stripes
          ctx.fillStyle = '#f72585';
          ctx.fillRect(eX - bW / 2 + 5 * zScale, groundY - bH + 8 * zScale, bW - 10 * zScale, 14 * zScale);
          ctx.fillStyle = '#00f2fe';
          ctx.fillRect(eX - bW / 2 + 10 * zScale, groundY - bH + 28 * zScale, bW - 20 * zScale, 10 * zScale);
        }
      }

      // ── COLLECTIBLES: COINS, STARS & POWER-UPS ───────────────────────────
      else {
        if (ent.isPowerUp) {
          // ── Holographic Power-Up Capsule Crystal ──────────────────────────
          const pConfig = ent.powerUpType ? {
            shield: { color: '#06d6a0', icon: '🛡️' },
            magnet: { color: '#00f2fe', icon: '🧲' },
            multiplier: { color: '#ffd166', icon: '⚡' },
            boost: { color: '#f72585', icon: '🚀' },
            chrono: { color: '#9d4edd', icon: '⏳' }
          }[ent.powerUpType] : { color: '#00f2fe', icon: '✨' };

          const crystalR = 20 * zScale;
          const hoverY = eY - 25 * zScale + Math.sin(performance.now() * 0.005 + ent.z) * 6 * zScale;

          // Shadow on ground
          ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
          ctx.beginPath();
          ctx.ellipse(eX, groundY, crystalR * 0.8, crystalR * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();

          // Outer Glow Sphere
          ctx.fillStyle = pConfig?.color || '#00f2fe';
          ctx.shadowColor = pConfig?.color || '#00f2fe';
          ctx.shadowBlur = 25 * zScale;
          ctx.beginPath();
          ctx.arc(eX, hoverY, crystalR, 0, Math.PI * 2);
          ctx.fill();

          // Rotating Orbital Ring
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2 * zScale;
          ctx.beginPath();
          ctx.ellipse(eX, hoverY, crystalR * 1.4, crystalR * 0.45, performance.now() * 0.003, 0, Math.PI * 2);
          ctx.stroke();

          // Icon emoji inside
          ctx.font = `${Math.max(10, 16 * zScale)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pConfig?.icon || '⭐', eX, hoverY);
        } else if (ent.isStar) {
          // ── RARE SPECIAL STAR COLLECTIBLE ─────────────────────────────────
          const starR = 18 * zScale;
          const starY = eY - 22 * zScale + Math.sin(performance.now() * 0.006 + ent.z) * 5 * zScale;
          const rotAngle = performance.now() * 0.003;

          // Ground shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
          ctx.beginPath();
          ctx.ellipse(eX, groundY, starR * 0.9, starR * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();

          // 5-point glowing Star
          ctx.save();
          ctx.translate(eX, starY);
          ctx.rotate(rotAngle);
          ctx.fillStyle = '#f72585';
          ctx.shadowColor = '#f72585';
          ctx.shadowBlur = 24 * zScale;

          ctx.beginPath();
          for (let p = 0; p < 5; p++) {
            ctx.lineTo(Math.cos((18 + p * 72) * 0.01745) * starR, -Math.sin((18 + p * 72) * 0.01745) * starR);
            ctx.lineTo(Math.cos((54 + p * 72) * 0.01745) * (starR * 0.48), -Math.sin((54 + p * 72) * 0.01745) * (starR * 0.48));
          }
          ctx.closePath();
          ctx.fill();

          // Golden Inner Star Core
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          for (let p = 0; p < 5; p++) {
            ctx.lineTo(Math.cos((18 + p * 72) * 0.01745) * (starR * 0.5), -Math.sin((18 + p * 72) * 0.01745) * (starR * 0.5));
            ctx.lineTo(Math.cos((54 + p * 72) * 0.01745) * (starR * 0.24), -Math.sin((54 + p * 72) * 0.01745) * (starR * 0.24));
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          // ── 3D ROTATING CYBER COIN (GROUND & AIRBORNE JUMP ARCS) ────────────
          const coinR = 14 * zScale;
          const coinY = eY - 16 * zScale;
          const spin = Math.cos((ent.animTime || 0) + ent.z * 0.02);

          // Ground shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
          ctx.beginPath();
          ctx.ellipse(eX, groundY, coinR * 0.85, coinR * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();

          // Magnet Attraction Trail
          if (player.activePowerUp === 'magnet' && ent.z < 650) {
            ctx.strokeStyle = 'rgba(0, 242, 254, 0.4)';
            ctx.lineWidth = 2 * zScale;
            ctx.beginPath();
            ctx.moveTo(eX, coinY);
            ctx.lineTo(vanishX + player.x, h * 0.78 - player.y - 25);
            ctx.stroke();
          }

          // 3D Elliptical Coin Face
          ctx.save();
          ctx.fillStyle = '#ffd166';
          ctx.shadowColor = '#ffd166';
          ctx.shadowBlur = 14 * zScale;
          ctx.beginPath();
          ctx.ellipse(eX, coinY, Math.max(1.5, Math.abs(spin) * coinR), coinR, 0, 0, Math.PI * 2);
          ctx.fill();

          // Outer Cyber Ring Edge
          ctx.strokeStyle = '#f4a261';
          ctx.lineWidth = 2 * zScale;
          ctx.stroke();

          // Inner Cyber Core
          if (Math.abs(spin) > 0.35) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.ellipse(eX, coinY, Math.abs(spin) * coinR * 0.5, coinR * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      ctx.restore();
    });
    ctx.restore();
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 7. GHOST RUNNER (Holographic Personal Best silhouette)
  // ═════════════════════════════════════════════════════════════════════════
  renderGhostRunner(ctx, ghostFrame, horizonY, vanishX, laneWidth, distance, h) {
    const gScreenX = vanishX + ghostFrame.x;
    const gScreenY = h * 0.78 - ghostFrame.y;

    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.fillStyle = '#9d4edd';
    ctx.shadowColor = '#9d4edd';
    ctx.shadowBlur = 16;

    if (ghostFrame.s) {
      ctx.fillRect(gScreenX - 25, gScreenY - 18, 50, 18);
    } else {
      ctx.fillRect(gScreenX - 16, gScreenY - 48, 32, 48);
      ctx.beginPath();
      ctx.arc(gScreenX, gScreenY - 60, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 8. 1v1 LIVE RIVAL RUNNER
  // ═════════════════════════════════════════════════════════════════════════
  renderLiveRival(ctx, duelData, horizonY, vanishX, laneWidth, distance, h) {
    const distanceDiff = duelData.rivalDistance - distance;
    if (distanceDiff > -50 && distanceDiff < 150) {
      const rivalZ = 150 - distanceDiff;
      const rivalScale = Math.max(0.4, Math.min(1.4, 200 / Math.max(10, rivalZ)));
      const rScreenX = vanishX + (duelData.rivalLane * laneWidth * rivalScale * 1.5);
      const rScreenY = (h * 0.78) - (duelData.rivalIsJumping ? 50 * rivalScale : 0);

      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = '#f72585';
      ctx.shadowColor = '#f72585';
      ctx.shadowBlur = 20;

      if (duelData.rivalIsSliding) {
        ctx.fillRect(rScreenX - 22 * rivalScale, rScreenY - 15 * rivalScale, 44 * rivalScale, 15 * rivalScale);
      } else {
        ctx.fillRect(rScreenX - 16 * rivalScale, rScreenY - 45 * rivalScale, 32 * rivalScale, 45 * rivalScale);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(rScreenX, rScreenY - 58 * rivalScale, 12 * rivalScale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Overhead Nametag
      ctx.font = 'bold 12px Rajdhani, sans-serif';
      ctx.fillStyle = '#f72585';
      ctx.textAlign = 'center';
      ctx.fillText(`⚔️ ${duelData.rival.name}`, rScreenX, rScreenY - 75 * rivalScale);
      ctx.restore();
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 9. ARTICULATED CYBERPUNK RUNNER CHARACTER MODEL
  // ═════════════════════════════════════════════════════════════════════════
  renderPlayerCharacter(ctx, player, vanishX, h, distance) {
    const pScreenX = vanishX + player.x;
    const pScreenY = h * 0.78 - player.y;
    const heroColor = player.heroConfig?.color || '#00f2fe';
    const stride = player.stridePhase || 0;
    const lean = player.leanAngle || 0;

    ctx.save();
    ctx.translate(pScreenX, pScreenY);
    ctx.rotate(lean);

    // 1. Ground Shadow with Dynamic Softness
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    const shadowScale = Math.max(0.3, 1 - player.y / 280);
    ctx.beginPath();
    ctx.ellipse(0, player.y + 4, 30 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Invulnerability Flash Opacity
    if (player.invulnerableTimer > 0 && Math.floor(Date.now() / 80) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // 3. Power-Up Aura Visuals
    // Shield Forcefield
    if (player.activePowerUp === 'shield') {
      ctx.strokeStyle = '#06d6a0';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#06d6a0';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(0, -32, 48, 0, Math.PI * 2);
      ctx.stroke();

      // Inner pulsating forcefield ring
      ctx.strokeStyle = 'rgba(6, 214, 160, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -32, 54, 20, performance.now() * 0.003, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Magnet Electromagnetic Field Arcs
    if (player.activePowerUp === 'magnet') {
      ctx.strokeStyle = '#00f2fe';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(0, -32, 52, performance.now() * 0.005, performance.now() * 0.005 + Math.PI);
      ctx.stroke();
    }

    // Chrono Warp Temporal Ring
    if (player.activePowerUp === 'chrono') {
      ctx.strokeStyle = '#9d4edd';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#9d4edd';
      ctx.shadowBlur = 25;
      ctx.beginPath();
      ctx.arc(0, -32, 56, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Hyper Boost Supersonic Warp Trails
    if (player.activePowerUp === 'boost') {
      ctx.strokeStyle = '#f72585';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#f72585';
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.lineTo(-35, 40);
      ctx.moveTo(20, 0);
      ctx.lineTo(35, 40);
      ctx.stroke();
    }

    // ── CHARACTER SKELETON (Legs, Torso, Arms, Head & Helmet) ─────────────
    if (player.isSliding) {
      // ── SLIDE POSE: Low Profile Tuck with Spark Jets ─────────────────────
      ctx.fillStyle = heroColor;
      ctx.shadowColor = heroColor;
      ctx.shadowBlur = 18;

      // Sliding Torso / Legs extended
      ctx.fillRect(-26, -18, 52, 16);

      // Cyber Visor
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(10, -22, 16, 6);

      // Sliding Ground Sparks
      ctx.fillStyle = '#ffd166';
      for (let s = 0; s < 4; s++) {
        ctx.fillRect(-28 - Math.random() * 20, -2 + Math.random() * 4, 4, 4);
      }
    } else if (player.isJumping) {
      // ── JUMP / DIVE POSE: Aerodynamic Tuck & Thruster Trail ──────────────
      ctx.fillStyle = heroColor;
      ctx.shadowColor = heroColor;
      ctx.shadowBlur = 20;

      // Torso Armor
      ctx.fillRect(-14, -50, 28, 36);

      // Jetpack Thrusters emitting downward flame
      ctx.fillStyle = '#00f2fe';
      ctx.fillRect(-10, -14, 8, 16);
      ctx.fillRect(2, -14, 8, 16);

      // Tucked Legs
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-12, -20, 10, 14);
      ctx.fillRect(2, -20, 10, 14);

      // Raised Arms
      ctx.fillStyle = heroColor;
      ctx.fillRect(-22, -56, 8, 22);
      ctx.fillRect(14, -56, 8, 22);

      // Cyber Helmet & Visor
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -64, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = heroColor;
      ctx.fillRect(-9, -67, 18, 6);
    } else {
      // ── NATURAL RUNNING GAIT POSE (Articulated Arms & Legs Cycle) ─────────
      const legSwingL = stride * 18;
      const legSwingR = -stride * 18;
      const armSwingL = -stride * 16;
      const armSwingR = stride * 16;
      const bodyBounce = Math.abs(stride) * 3;

      const hipY = -24 + bodyBounce;
      const torsoY = -52 + bodyBounce;
      const headY = -66 + bodyBounce;

      // 1. Back Arm (Left Arm)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-20, torsoY + 4 + armSwingL, 7, 20);
      // Left Hand
      ctx.fillStyle = heroColor;
      ctx.fillRect(-20, torsoY + 22 + armSwingL, 7, 7);

      // 2. Left & Right Legs (Thighs, Calves & Cyber Boots)
      // Left Leg
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-11, hipY, 9, 18 + legSwingL * 0.4);
      ctx.fillStyle = heroColor;
      ctx.fillRect(-12, hipY + 18 + legSwingL * 0.4, 11, 8); // Boot

      // Right Leg
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2, hipY, 9, 18 + legSwingR * 0.4);
      ctx.fillStyle = heroColor;
      ctx.fillRect(1, hipY + 18 + legSwingR * 0.4, 11, 8); // Boot

      // 3. Exosuit Torso & Core Reactor
      ctx.fillStyle = '#0a1124';
      ctx.fillRect(-15, torsoY, 30, 32);

      ctx.fillStyle = heroColor;
      ctx.shadowColor = heroColor;
      ctx.shadowBlur = 16;
      ctx.fillRect(-12, torsoY + 4, 24, 12); // Chest Plate

      // Glowing Arc Reactor Core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, torsoY + 18, 5, 0, Math.PI * 2);
      ctx.fill();

      // 4. Front Arm (Right Arm)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(13, torsoY + 4 + armSwingR, 7, 20);
      // Right Hand
      ctx.fillStyle = heroColor;
      ctx.fillRect(13, torsoY + 22 + armSwingR, 7, 7);

      // 5. Cyber Helmet & Neon Visor
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, headY, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = heroColor;
      ctx.shadowColor = heroColor;
      ctx.shadowBlur = 12;
      ctx.fillRect(-9, headY - 3, 18, 6); // Visor
    }

    ctx.restore();
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 10. DYNAMIC ATMOSPHERIC WEATHER SYSTEMS
  // ═════════════════════════════════════════════════════════════════════════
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
        ctx.lineTo(p.x, p.y + 18);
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
        // Starfield / Sandstorm particles
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    });
    ctx.restore();
  }
}
