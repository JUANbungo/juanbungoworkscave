/**
 * Juan Bungo's Workscave v4 — 3D Hologram Girl + Phone Projection Tools Matrix
 * Renders the user's character as a multi-layered 3D holographic figure standing on a glowing
 * volumetric emitter pad, holding her phone — projecting an orbiting, freely-rotatable 3D web
 * of IT & Developer Programs/Tools straight from her phone screen (video_1.mp4 + video_2.mp4 style).
 */

(function () {
  const TOOLS = window.WORKSCAVE_TOOLS_NODES || [];

  class HoloGirlToolsStage {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.width = 960;
      this.height = 600;

      // Free 3D tilt/orbit angles for the Girl + Phone Tools hologram
      this.yaw = -0.18;
      this.pitch = 0.06;
      this.targetYaw = -0.18;
      this.targetPitch = 0.06;
      this.zoom = 1.0;
      this.targetZoom = 1.0;

      this.time = 0;
      this.lastFrame = performance.now();
      this.holoStyleMode = 'HOLO'; // 'HOLO' (cyan 3D hologram PNG) | 'COLOR' (clean PNG + holo aura)
      this.autoOrbit = true;
      this.glitchBurst = 0;
      this.nextGlitchAt = 2.0;

      this.isDragging = false;
      this.dragMoved = false;
      this.lastX = 0;
      this.lastY = 0;

      this.hoveredTool = null;
      this.selectedTool = null;
      this.projectedOrbs = [];
      this.typeTimer = null;

      // Preload girl sprites & tool SVG icons
      this.girlHoloImg = new Image();
      this.girlHoloImg.src = 'assets/holograms/holo-girl-hologram.png';
      this.girlCleanImg = new Image();
      this.girlCleanImg.src = 'assets/holograms/holo-girl-clean.png';

      this.toolImgs = {};
      TOOLS.forEach(t => {
        const im = new Image();
        im.src = t.icon;
        this.toolImgs[t.id] = im;
      });

      this.initEvents();
      this.resize();
      this.animate();
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(300, rect.width);
      this.height = Math.max(460, rect.height);
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    selectTool(tool) {
      if (!tool) return;
      this.selectedTool = tool;
      this.glitchBurst = 0.6;
      document.querySelectorAll('#tools-node-chips .chip').forEach(c => {
        c.classList.toggle('chip-active', c.dataset.id === tool.id);
      });
      this.openToolScreen(tool);
      if (window.workscavePlayHoloOpen) window.workscavePlayHoloOpen();
    }

    closeToolScreen(silent = false) {
      clearInterval(this.typeTimer);
      const el = document.getElementById('tool-screen-overlay');
      if (el) el.classList.remove('open');
      this.selectedTool = null;
      document.querySelectorAll('#tools-node-chips .chip').forEach(c => c.classList.remove('chip-active'));
      if (!silent && window.workscavePlayClick) window.workscavePlayClick();
    }

    openToolScreen(tool) {
      const overlay = document.getElementById('tool-screen-overlay');
      if (!overlay) return;
      overlay.classList.add('open');

      document.getElementById('tool-scr-logo').src = tool.icon;
      document.getElementById('tool-scr-title').textContent = tool.name;
      document.getElementById('tool-scr-stack').textContent = tool.stack;

      const body = document.getElementById('tool-scr-body');
      const barsHtml = Object.entries(tool.metrics).map(([label, val]) => `
        <div class="holo-bar-row">
          <div class="holo-bar-meta"><span>${label}</span><strong>${val}/100</strong></div>
          <div class="holo-bar-track"><div class="holo-bar-fill" style="width:0%" data-val="${val}"></div></div>
        </div>
      `).join('');

      body.innerHTML = `
        <div class="holo-stream-line" id="tool-type-line"></div>
        <p class="inspect-summary" style="margin-bottom:8px;">${tool.summary}</p>
        <div class="holo-section-label">SAAN GINAGAMIT (WORKFLOW USES)</div>
        <ul class="holo-list">${tool.uses.map(u => `<li>${u}</li>`).join('')}</ul>
        <div class="holo-section-label">ESSENTIAL COMMANDS &amp; SHORTCUTS</div>
        <ul class="holo-list holo-mono">${tool.shortcuts.map(s => `<li>${s}</li>`).join('')}</ul>
        <div class="holo-section-label">TOOL CAPABILITY TELEMETRY</div>
        <div class="holo-bars">${barsHtml}</div>
        <button class="btn holo-analyzer-cta" id="tool-send-analyzer">Test Related Ticket in Problem Analyzer</button>
      `;

      // Typewriter line
      clearInterval(this.typeTimer);
      const lineEl = document.getElementById('tool-type-line');
      const fullTxt = `>> PHONE PROJECTION LINKED // ${tool.category}`;
      let idx = 0;
      this.typeTimer = setInterval(() => {
        idx += 2;
        lineEl.textContent = fullTxt.slice(0, idx);
        if (idx >= fullTxt.length) clearInterval(this.typeTimer);
      }, 15);

      requestAnimationFrame(() => {
        body.querySelectorAll('.holo-bar-fill').forEach(b => { b.style.width = b.dataset.val + '%'; });
      });

      const cta = document.getElementById('tool-send-analyzer');
      if (cta) {
        cta.addEventListener('click', () => {
          if (window.workscaveOpenAnalyzerWith) window.workscaveOpenAnalyzerWith(tool.sampleTicket);
        });
      }
    }

    initEvents() {
      window.addEventListener('resize', () => this.resize());

      this.canvas.addEventListener('pointerdown', (e) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.canvas.setPointerCapture(e.pointerId);
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (this.isDragging) {
          const dx = e.clientX - this.lastX;
          const dy = e.clientY - this.lastY;
          if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
          this.targetYaw += dx * 0.008;
          this.targetPitch = Math.max(-0.85, Math.min(0.85, this.targetPitch + dy * 0.006));
          this.lastX = e.clientX;
          this.lastY = e.clientY;
        } else {
          const hit = this.hitTest(mx, my);
          this.hoveredTool = hit;
          this.canvas.style.cursor = hit ? 'pointer' : 'grab';
        }
      });

      this.canvas.addEventListener('pointerup', (e) => {
        if (this.isDragging && !this.dragMoved) {
          const rect = this.canvas.getBoundingClientRect();
          const hit = this.hitTest(e.clientX - rect.left, e.clientY - rect.top);
          if (hit) this.selectTool(hit);
        }
        this.isDragging = false;
      });
      this.canvas.addEventListener('pointercancel', () => { this.isDragging = false; });

      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.targetZoom = Math.max(0.65, Math.min(1.6, this.targetZoom + (e.deltaY > 0 ? -0.08 : 0.08)));
      }, { passive: false });

      const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
      bind('tools-style-btn', (e) => {
        this.holoStyleMode = this.holoStyleMode === 'HOLO' ? 'COLOR' : 'HOLO';
        e.target.textContent = this.holoStyleMode === 'HOLO' ? 'Avatar: 3D Holo' : 'Avatar: Color Aura';
        this.glitchBurst = 0.7;
        if (window.workscavePlayClick) window.workscavePlayClick();
      });
      bind('tools-orbit-btn', (e) => {
        this.autoOrbit = !this.autoOrbit;
        e.target.textContent = this.autoOrbit ? 'Orbit: ON' : 'Orbit: OFF';
        if (window.workscavePlayClick) window.workscavePlayClick();
      });
      bind('tools-reset-btn', () => {
        this.targetYaw = -0.18;
        this.targetPitch = 0.06;
        this.targetZoom = 1.0;
        this.closeToolScreen(true);
        if (window.workscavePlayClick) window.workscavePlayClick();
      });
      bind('tool-scr-close', () => this.closeToolScreen());

      // Populate bottom quick-select tool chips
      const chipWrap = document.getElementById('tools-node-chips');
      if (chipWrap) {
        chipWrap.innerHTML = '';
        TOOLS.forEach(tool => {
          const btn = document.createElement('button');
          btn.className = 'chip chip-with-logo';
          btn.dataset.id = tool.id;
          btn.innerHTML = `<img src="${tool.icon}" alt="" width="16" height="16" /><span>${tool.shortLabel}</span>`;
          btn.addEventListener('click', () => this.selectTool(tool));
          chipWrap.appendChild(btn);
        });
      }
    }

    hitTest(mx, my) {
      for (let i = this.projectedOrbs.length - 1; i >= 0; i--) {
        const item = this.projectedOrbs[i];
        if (Math.hypot(mx - item.x, my - item.y) <= item.r + 12) return item.tool;
      }
      return null;
    }

    project3D(x, y, z, originX, originY) {
      const cosY = Math.cos(this.yaw);
      const sinY = Math.sin(this.yaw);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const cosP = Math.cos(this.pitch);
      const sinP = Math.sin(this.pitch);
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;

      const camDist = 640 / this.zoom;
      const depth = z2 + camDist;
      const scale = 640 / Math.max(120, depth);
      return {
        x: originX + x1 * scale,
        y: originY + y2 * scale,
        scale,
        depth
      };
    }

    drawBackgroundTelemetry() {
      const ctx = this.ctx;
      const bg = ctx.createRadialGradient(
        this.width * 0.44, this.height * 0.48, 25,
        this.width * 0.5, this.height * 0.5, this.width * 0.72
      );
      bg.addColorStop(0, '#0f2730');
      bg.addColorStop(0.55, '#081318');
      bg.addColorStop(1, '#040707');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.width, this.height);

      // Subtle floating HUD stats in background (matching video_1.mp4!)
      ctx.font = '600 11px Consolas, monospace';
      const stats = [
        { x: 0.08, y: 0.22, txt: '▲ 99.4% SLA UPTIME' },
        { x: 0.07, y: 0.44, txt: '⚡ 77-92 WPM OPS' },
        { x: 0.78, y: 0.24, txt: '▼ 11ms LATENCY' },
        { x: 0.76, y: 0.74, txt: 'AI_COPILOT :: READY' }
      ];
      stats.forEach((s, i) => {
        const fy = Math.sin(this.time * 1.2 + i) * 6;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
        ctx.fillText(s.txt, this.width * s.x, this.height * s.y + fy);
      });
    }

    draw() {
      const ctx = this.ctx;
      this.drawBackgroundTelemetry();

      const isMobile = this.width < 680;
      const centerX = (this.selectedTool && !isMobile) ? this.width * 0.34 : this.width * 0.46;
      const centerY = this.height * 0.51;

      // 1. Volumetric 3D Hologram Emitter Pedestal Rings under the Girl
      const pedestalY = centerY + (isMobile ? 168 : 206) * this.zoom;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const rx = (88 + rIdx * 36) * this.zoom;
        const ry = rx * (0.28 + Math.abs(this.pitch) * 0.22);
        ctx.save();
        ctx.strokeStyle = rIdx === 1
          ? 'rgba(168, 85, 247, 0.48)'
          : `rgba(34, 211, 238, ${(0.5 - rIdx * 0.12).toFixed(2)})`;
        ctx.lineWidth = rIdx === 0 ? 2 : 1.2;
        ctx.setLineDash(rIdx === 1 ? [12, 8] : [6, 6]);
        ctx.lineDashOffset = (rIdx % 2 === 0 ? 1 : -1) * this.time * 28;
        ctx.beginPath();
        ctx.ellipse(centerX, pedestalY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Soft upward emitter cone under her feet
      const cone = ctx.createLinearGradient(centerX, pedestalY, centerX, pedestalY - 220 * this.zoom);
      cone.addColorStop(0, 'rgba(34, 211, 238, 0.26)');
      cone.addColorStop(0.5, 'rgba(168, 85, 247, 0.08)');
      cone.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(centerX - 80 * this.zoom, pedestalY);
      ctx.lineTo(centerX + 80 * this.zoom, pedestalY);
      ctx.lineTo(centerX + 140 * this.zoom, pedestalY - 220 * this.zoom);
      ctx.lineTo(centerX - 140 * this.zoom, pedestalY - 220 * this.zoom);
      ctx.closePath();
      ctx.fill();

      // 2. Compute 3D Hologram Girl dimensions & exact Phone emitter coordinates
      const girlH = (isMobile ? 350 : 420) * this.zoom;
      const girlW = girlH * (510 / 680);
      const bobY = Math.sin(this.time * 2.0) * 5;
      // Subtle 3D perspective squash when rotating horizontally so she feels like a 3D hologram projection!
      const horizScale = Math.max(0.52, Math.cos(this.yaw * 0.45));
      const drawW = girlW * horizScale;
      const gx = centerX - drawW * 0.5 + Math.sin(this.yaw) * 18;
      const gy = pedestalY - girlH + 14 + bobY;

      // Exact smartphone screen origin on her left hand (x ~ 69%, y ~ 29.5% of sprite)
      const phoneX = gx + drawW * 0.695;
      const phoneY = gy + girlH * 0.295;

      // Orbit origin right in front of her phone (video_1.mp4 style!)
      const hubX = phoneX + (isMobile ? 16 : 52) * this.zoom;
      const hubY = phoneY - 10 * this.zoom;

      // Precompute orbiting 3D Tool Orbs around her phone!
      const orbitItems = [];
      for (let i = 0; i < TOOLS.length; i++) {
        const tool = TOOLS[i];
        const baseA = (tool.angleDeg * Math.PI) / 180 + (this.autoOrbit ? this.time * 0.26 : 0);
        const rad = (isMobile ? 132 : 195);
        const ox = Math.cos(baseA) * rad;
        const oy = Math.sin(baseA) * (isMobile ? 96 : 128) + Math.sin(this.time * 1.8 + i) * 8;
        const oz = Math.sin(baseA * 1.0 + 0.6) * 125;

        const proj = this.project3D(ox, oy, oz, hubX, hubY);
        orbitItems.push({ tool, ...proj, idx: i });
      }
      orbitItems.sort((a, b) => b.depth - a.depth);

      // Draw BACK-HALF orbiting tools (behind the hologram girl for true 3D depth!)
      this.projectedOrbs = [];
      const backOrbs = orbitItems.filter(o => o.depth > 640 / this.zoom);
      const frontOrbs = orbitItems.filter(o => o.depth <= 640 / this.zoom);

      const drawOrb = (item) => {
        const t = item.tool;
        const isHov = this.hoveredTool && this.hoveredTool.id === t.id;
        const isSel = this.selectedTool && this.selectedTool.id === t.id;
        const active = isHov || isSel;
        const r = Math.max(19, Math.min(34, 26 * item.scale * (active ? 1.18 : 1)));

        // Dotted glowing telemetry link straight to her phone hub (video_1.mp4!)
        ctx.save();
        ctx.strokeStyle = active ? 'rgba(168, 85, 247, 0.85)' : 'rgba(34, 211, 238, 0.36)';
        ctx.lineWidth = active ? 1.8 : 1.1;
        ctx.setLineDash([4, 5]);
        ctx.lineDashOffset = -this.time * 24;
        ctx.beginPath();
        ctx.moveTo(hubX, hubY);
        ctx.lineTo(item.x, item.y);
        ctx.stroke();
        ctx.restore();

        // Data packet zipping from phone to orb
        const ptT = (this.time * 0.7 + item.idx * 0.19) % 1;
        const px = hubX + (item.x - hubX) * ptT;
        const py = hubY + (item.y - hubY) * ptT;
        ctx.fillStyle = active ? '#e9d5ff' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Outer glowing hologram ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(item.x, item.y, r + 4, 0, Math.PI * 2);
        ctx.strokeStyle = active ? 'rgba(168, 85, 247, 0.7)' : 'rgba(34, 211, 238, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([8, 5]);
        ctx.lineDashOffset = this.time * 18;
        ctx.stroke();
        ctx.restore();

        // Orb body
        ctx.beginPath();
        ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
        ctx.fillStyle = active ? 'rgba(34, 16, 52, 0.92)' : 'rgba(8, 24, 30, 0.86)';
        ctx.fill();
        ctx.lineWidth = active ? 2.2 : 1.5;
        ctx.strokeStyle = active ? '#a855f7' : t.accent;
        ctx.stroke();

        // Draw tool SVG icon
        const im = this.toolImgs[t.id];
        if (im && im.complete && im.naturalWidth > 0) {
          const isz = r * 1.42;
          ctx.drawImage(im, item.x - isz * 0.5, item.y - isz * 0.5, isz, isz);
        }

        // Crisp pill label under orb
        ctx.font = active ? '700 10.5px Segoe UI, sans-serif' : '600 9.5px Segoe UI, sans-serif';
        const tw = ctx.measureText(t.shortLabel).width;
        const lx = item.x - tw * 0.5 - 6;
        const ly = item.y + r + 5;
        ctx.fillStyle = active ? 'rgba(34, 16, 52, 0.94)' : 'rgba(8, 20, 26, 0.86)';
        ctx.strokeStyle = active ? '#a855f7' : 'rgba(34, 211, 238, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(lx, ly, tw + 12, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? '#f3e8ff' : '#e0f2fe';
        ctx.fillText(t.shortLabel, lx + 6, ly + 11.5);

        this.projectedOrbs.push({ tool: t, x: item.x, y: item.y, r });
      };

      // Draw back orbs first
      backOrbs.forEach(drawOrb);

      // 3. Draw the 3D Hologram Girl with Multi-Layer Depth & Glitch Parallax!
      const mainImg = this.holoStyleMode === 'HOLO' ? this.girlHoloImg : this.girlCleanImg;
      if (mainImg && mainImg.complete && mainImg.naturalWidth > 0) {
        const glitchX = this.glitchBurst > 0.15 ? Math.sin(this.time * 95) * 9 * this.glitchBurst : 0;

        // Depth ghost slice behind her (gives authentic 3D hologram thickness when rotating!)
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(this.girlHoloImg, gx - Math.sin(this.yaw) * 14 - 4 + glitchX, gy - 2, drawW, girlH);
        ctx.restore();

        // Main hologram character layer
        ctx.save();
        ctx.globalAlpha = this.holoStyleMode === 'HOLO' ? (0.92 - this.glitchBurst * 0.15) : 0.96;
        ctx.drawImage(mainImg, gx + glitchX * 0.4, gy, drawW, girlH);
        ctx.restore();

        // Traveling luminous hologram scan bar sweeping vertically over her body
        const scanY = gy + ((this.time * 95) % girlH);
        const sGrad = ctx.createLinearGradient(gx, scanY - 12, gx, scanY + 12);
        sGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
        sGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.42)');
        sGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = sGrad;
        ctx.fillRect(gx, scanY - 12, drawW, 24);
      }

      // 4. Glowing Volumetric Cone Shooting Straight Out of Her Phone Screen!
      const beamGrad = ctx.createRadialGradient(phoneX, phoneY, 4, hubX, hubY, 150 * this.zoom);
      beamGrad.addColorStop(0, 'rgba(168, 85, 247, 0.72)');
      beamGrad.addColorStop(0.35, 'rgba(34, 211, 238, 0.32)');
      beamGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.arc(hubX, hubY, 150 * this.zoom, 0, Math.PI * 2);
      ctx.fill();

      // Central Glowing Core Orb above her phone ("AI / TOOLS" like video_1.mp4!)
      const coreR = (isMobile ? 28 : 34) * this.zoom;
      ctx.save();
      ctx.beginPath();
      ctx.arc(hubX, hubY, coreR + 8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -this.time * 26;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(hubX, hubY, coreR, 0, Math.PI * 2);
      const coreFill = ctx.createRadialGradient(hubX, hubY, 4, hubX, hubY, coreR);
      coreFill.addColorStop(0, 'rgba(168, 85, 247, 0.92)');
      coreFill.addColorStop(0.65, 'rgba(34, 211, 238, 0.55)');
      coreFill.addColorStop(1, 'rgba(8, 22, 32, 0.9)');
      ctx.fillStyle = coreFill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#e0f2fe';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(13 * this.zoom)}px Segoe UI, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('TOOLS', hubX, hubY + 2);
      ctx.font = `600 ${Math.round(8 * this.zoom)}px Consolas, monospace`;
      ctx.fillStyle = '#cffafe';
      ctx.fillText('HOLO HUB', hubX, hubY + 13);
      ctx.textAlign = 'left';
      ctx.restore();

      // Draw FRONT-HALF orbiting tool orbs (passing in front of her for genuine 3D wrap!)
      frontOrbs.forEach(drawOrb);
    }

    animate() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this.time += dt;

      if (this.time >= this.nextGlitchAt) {
        this.glitchBurst = 0.55;
        this.nextGlitchAt = this.time + 2.4 + Math.random() * 2.5;
      }
      this.glitchBurst = Math.max(0, this.glitchBurst - dt * 2.5);

      const smooth = 1 - Math.exp(-8 * dt);
      this.yaw += (this.targetYaw - this.yaw) * smooth;
      this.pitch += (this.targetPitch - this.pitch) * smooth;
      this.zoom += (this.targetZoom - this.zoom) * smooth;

      const view = document.getElementById('view-tools');
      if (view && view.classList.contains('active')) {
        this.draw();
      }
      requestAnimationFrame(() => this.animate());
    }
  }

  window.initWorkscaveToolsHolo = function () {
    const canvas = document.getElementById('tools-holo-canvas');
    if (!canvas) return;
    window.workscaveToolsHoloInstance = new HoloGirlToolsStage(canvas);
  };
})();
