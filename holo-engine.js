/**
 * Juan Bungo's Workscave v4 — Free 360° Quaternion 3D Hologram City Engine
 * Upgrades in v4:
 *  - TRUE FREE 360° 3D QUATERNION TRACKBALL ROTATION:
 *      Rotate freely UP, DOWN, LEFT, RIGHT, underside street POV, or top-down with ZERO pitch clamp & ZERO gimbal lock!
 *  - LIVE BUILDING ANIMATIONS:
 *      Breathing/morphing tower heights, rising scan rings per tower, spinning spire gyro-rings,
 *      inter-tower laser data bridges with flying data packets, and floating 3D telemetry windows.
 *  - ACTIVE HOLOGRAM GLITCH ENGINE:
 *      Chromatic RGB/Cyan-Purple split bursts, horizontal building slice displacement, wireframe flicker,
 *      and CRT static scanlines (Toggleable: AUTO / MAX / OFF).
 *  - CLICK-TO-PROJECT HOLOGRAM SCREEN with typewriter text, speed bars, & OS compare.
 */

(function () {
  const NODES = window.WORKSCAVE_HOLO_NODES || [];

  // --- QUATERNION MATH HELPERS (True unrestricted 3D rotation!) ---
  function qNormalize(q) {
    const len = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
  }
  function qMul(a, b) {
    return [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
    ];
  }
  function qFromAxisAngle(ax, ay, az, rad) {
    const half = rad * 0.5;
    const s = Math.sin(half);
    return [ax * s, ay * s, az * s, Math.cos(half)];
  }
  function qRotateVec(q, x, y, z) {
    const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    const ix = qw * x + qy * z - qz * y;
    const iy = qw * y + qz * x - qx * z;
    const iz = qw * z + qx * y - qy * x;
    const iw = -qx * x - qy * y - qz * z;
    return [
      ix * qw + iw * -qx + iy * -qz - iz * -qy,
      iy * qw + iw * -qy + iz * -qx - ix * -qz,
      iz * qw + iw * -qz + ix * -qy - iy * -qx
    ];
  }
  function qSlerp(a, b, t) {
    let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    let bx = b[0], by = b[1], bz = b[2], bw = b[3];
    if (dot < 0) {
      dot = -dot;
      bx = -bx; by = -by; bz = -bz; bw = -bw;
    }
    if (dot > 0.9995) {
      return qNormalize([
        a[0] + (bx - a[0]) * t,
        a[1] + (by - a[1]) * t,
        a[2] + (bz - a[2]) * t,
        a[3] + (bw - a[3]) * t
      ]);
    }
    const theta0 = Math.acos(Math.min(1, Math.max(-1, dot)));
    const theta = theta0 * t;
    const sinTheta = Math.sin(theta);
    const sinTheta0 = Math.sin(theta0);
    const s0 = Math.cos(theta) - dot * sinTheta / sinTheta0;
    const s1 = sinTheta / sinTheta0;
    return [
      s0 * a[0] + s1 * bx,
      s0 * a[1] + s1 * by,
      s0 * a[2] + s1 * bz,
      s0 * a[3] + s1 * bw
    ];
  }
  function getDefaultOrientation() {
    // Nice hero isometric POV: slightly pitched & angled
    const qPitch = qFromAxisAngle(1, 0, 0, 0.44);
    const qYaw = qFromAxisAngle(0, 1, 0, -0.52);
    return qNormalize(qMul(qPitch, qYaw));
  }

  // Deterministic ambient skyline blocks with independent animation phases
  const AMBIENT_BLOCKS = [];
  let seed = 9021077;
  function rand() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }

  for (let i = 0; i < 46; i++) {
    const angle = (i / 46) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const dist = 250 + rand() * 105;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    let collide = false;
    for (const n of NODES) {
      if (Math.hypot(bx - n.x, bz - n.z) < 56) { collide = true; break; }
    }
    if (collide) continue;
    AMBIENT_BLOCKS.push({
      x: bx,
      z: bz,
      w: 16 + rand() * 24,
      d: 16 + rand() * 24,
      h: 26 + rand() * 92,
      phase: rand() * Math.PI * 2,
      speed: 1.0 + rand() * 1.8,
      amp: 0.14 + rand() * 0.22
    });
  }

  // Laser data bridges connecting related IT towers (like video_1.mp4 & video_2.mp4)
  const TOWER_LINKS = [
    ['windows', 'macbook'], ['macbook', 'macos'], ['macos', 'linux'], ['linux', 'windows'],
    ['windows', 'android'], ['macbook', 'ios'], ['linux', 'cloud'], ['linux', 'network'],
    ['windows', 'active_directory'], ['macos', 'active_directory'], ['windows', 'printers'],
    ['active_directory', 'security'], ['android', 'chromeos'], ['ios', 'cloud']
  ];

  // Dotted ground point-cloud
  const FLOOR_POINTS = [];
  for (let gx = -380; gx <= 380; gx += 38) {
    for (let gz = -380; gz <= 380; gz += 38) {
      const dist = Math.hypot(gx, gz);
      if (dist <= 400) FLOOR_POINTS.push({ x: gx, z: gz, dist });
    }
  }

  // Floating holographic data particles & 3D telemetry windows (like video_2.mp4)
  const PARTICLES = [];
  for (let i = 0; i < 60; i++) {
    const a = rand() * Math.PI * 2;
    const r = 35 + rand() * 310;
    PARTICLES.push({
      x: Math.cos(a) * r,
      y: 10 + rand() * 220,
      z: Math.sin(a) * r,
      speed: 0.4 + rand() * 0.8,
      size: 1.3 + rand() * 1.9
    });
  }

  const TELEMETRY_WINDOWS = [
    { x: -270, y: 175, z: 120, title: 'SYS::CPU 98.4%', code: 'SYNC_MATRIX_OK' },
    { x: 270, y: 185, z: -90, title: 'NET::11ms TLS1.3', code: 'PACKET_FLOW_ON' },
    { x: 15, y: 235, z: -260, title: 'AD::4740 GUARD', code: 'ZERO_TRUST_UP' },
    { x: -160, y: 195, z: -230, title: 'K8S::PODS 12/12', code: 'AUTO_HEAL_RDY' }
  ];

  class Free3DHoloCity {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.width = 960;
      this.height = 580;

      // Free 360° Quaternion Camera Orientation (zero clamping!)
      this.quat = getDefaultOrientation();
      this.targetQuat = this.quat.slice();

      // Smooth inertial rotational velocity (screen-space X/Y axes)
      this.velRotX = 0;
      this.velRotY = 0;

      this.zoom = 0.94;
      this.targetZoom = 0.94;
      this.panX = 0;
      this.panY = 42; // Center vertically on building mid-height so free vertical flip stays centered!
      this.panZ = 0;
      this.targetPanX = 0;
      this.targetPanY = 42;
      this.targetPanZ = 0;

      this.autoOrbit = true;
      this.glitchMode = 'AUTO'; // 'AUTO' | 'MAX' | 'OFF'
      this.glitchBurst = 0;
      this.nextGlitchAt = 1.4;

      this.riseProgress = 0;
      this.time = 0;
      this.lastFrameTime = performance.now();

      this.isDragging = false;
      this.dragMoved = false;
      this.lastX = 0;
      this.lastY = 0;
      this.pinchDist = 0;

      this.hoveredNode = null;
      this.selectedNode = null;
      this.compareNodeId = 'macbook';
      this.activeHoloTab = 'overview';
      this.projectedNodes = [];
      this.typeTimer = null;

      this.keys = {};
      this.logoImages = {};
      this.nodeMap = {};
      NODES.forEach(n => { this.nodeMap[n.id] = n; });

      this.preloadLogos();
      this.initEvents();
      this.resize();
      this.animate();
    }

    preloadLogos() {
      for (const node of NODES) {
        const img = new Image();
        img.src = node.logo;
        this.logoImages[node.id] = img;
      }
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(300, rect.width);
      this.height = Math.max(430, rect.height);
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Apply free screen-space rotation around X (up/down) and Y (left/right) with NO limits!
    rotateFree(deltaYaw, deltaPitch) {
      const qY = qFromAxisAngle(0, 1, 0, deltaYaw);
      const qX = qFromAxisAngle(1, 0, 0, deltaPitch);
      // Screen-space X rotation premultiplied so UP/DOWN always tilts relative to viewer POV!
      this.targetQuat = qNormalize(qMul(qX, qMul(qY, this.targetQuat)));
    }

    resetView() {
      this.targetQuat = getDefaultOrientation();
      this.targetZoom = 0.94;
      this.targetPanX = 0;
      this.targetPanY = 42;
      this.targetPanZ = 0;
      this.velRotX = 0;
      this.velRotY = 0;
      this.riseProgress = 0;
      this.closeHoloScreen(true);
      if (window.workscavePlayClick) window.workscavePlayClick();
    }

    selectNode(node) {
      if (!node) return;
      this.selectedNode = node;
      this.targetPanX = node.x * 0.55;
      this.targetPanY = node.h * 0.42;
      this.targetPanZ = node.z * 0.55;
      this.targetZoom = Math.max(this.targetZoom, 1.15);
      this.velRotX = 0;
      this.velRotY = 0;
      this.glitchBurst = 0.55; // Brief cool hologram lock-on glitch!

      if (node.id === 'android') this.compareNodeId = 'ios';
      else if (node.id === 'ios') this.compareNodeId = 'android';
      else if (node.id === 'windows') this.compareNodeId = 'macbook';
      else if (node.id === 'macbook') this.compareNodeId = 'windows';
      else if (node.id === 'macos') this.compareNodeId = 'linux';
      else if (node.id === 'linux') this.compareNodeId = 'windows';
      else this.compareNodeId = 'windows';

      document.querySelectorAll('#holo-node-chips .chip').forEach(c => {
        c.classList.toggle('chip-active', c.dataset.id === node.id);
      });

      this.openHoloScreen(node, 'overview');
      if (window.workscavePlayHoloOpen) window.workscavePlayHoloOpen();
    }

    closeHoloScreen(silent = false) {
      clearInterval(this.typeTimer);
      const overlay = document.getElementById('holo-screen-overlay');
      if (overlay) overlay.classList.remove('open');
      this.selectedNode = null;
      document.querySelectorAll('#holo-node-chips .chip').forEach(c => c.classList.remove('chip-active'));
      if (!silent && window.workscavePlayClick) window.workscavePlayClick();
    }

    openHoloScreen(node, tab = 'overview') {
      this.activeHoloTab = tab;
      const overlay = document.getElementById('holo-screen-overlay');
      if (!overlay) return;
      overlay.classList.add('open');

      document.getElementById('holo-scr-logo').src = node.logo;
      document.getElementById('holo-scr-title').textContent = node.name;
      document.getElementById('holo-scr-kernel').textContent = node.kernel;

      document.querySelectorAll('.holo-scr-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.tab === tab);
      });

      this.renderHoloTabContent(node, tab);
    }

    streamTypeText(targetEl, fullText) {
      clearInterval(this.typeTimer);
      targetEl.textContent = '';
      let idx = 0;
      const step = Math.max(2, Math.ceil(fullText.length / 42));
      this.typeTimer = setInterval(() => {
        idx += step;
        targetEl.textContent = fullText.slice(0, idx);
        if (idx >= fullText.length) clearInterval(this.typeTimer);
      }, 15);
    }

    renderHoloTabContent(node, tab) {
      const body = document.getElementById('holo-scr-body');
      if (!body) return;
      clearInterval(this.typeTimer);

      if (tab === 'overview') {
        body.innerHTML = `
          <div class="holo-stream-line" id="holo-type-tagline"></div>
          <div class="holo-section-label">KEY FEATURES</div>
          <ul class="holo-list">${node.features.map(f => `<li>${f}</li>`).join('')}</ul>
          <div class="holo-section-label">SAAN ITO PINAKAMAGALING (BEST FOR)</div>
          <div class="holo-pill-row">${node.bestFor.map(b => `<span class="holo-pill">${b}</span>`).join('')}</div>
        `;
        this.streamTypeText(document.getElementById('holo-type-tagline'), `>> HOLOGRAM STREAM // ${node.tagline}`);
      } else if (tab === 'differences') {
        body.innerHTML = `
          <div class="holo-stream-line" id="holo-type-diff"></div>
          <div class="holo-section-label">PINAGKAIBA SA IBANG SYSTEMS</div>
          <ul class="holo-list">${node.differences.map(d => `<li>${d}</li>`).join('')}</ul>
          <div class="holo-section-label">ARCHITECTURE KERNEL</div>
          <div class="holo-code-box">${node.kernel}</div>
        `;
        this.streamTypeText(document.getElementById('holo-type-diff'), `>> SYSTEM COMPARISON // ${node.shortLabel}`);
      } else if (tab === 'speed') {
        const metricsHtml = Object.entries(node.speedMetrics).map(([label, val]) => `
          <div class="holo-bar-row">
            <div class="holo-bar-meta"><span>${label}</span><strong>${val}/100</strong></div>
            <div class="holo-bar-track"><div class="holo-bar-fill" style="width:0%" data-val="${val}"></div></div>
          </div>
        `).join('');
        body.innerHTML = `
          <div class="holo-stream-line" id="holo-type-speed"></div>
          <div class="holo-section-label">SPEED, EFFICIENCY & CAPABILITY METERS</div>
          <div class="holo-bars">${metricsHtml}</div>
        `;
        this.streamTypeText(document.getElementById('holo-type-speed'), `>> BENCHMARK TELEMETRY // ${node.name.toUpperCase()}`);
        requestAnimationFrame(() => {
          body.querySelectorAll('.holo-bar-fill').forEach(bar => { bar.style.width = bar.dataset.val + '%'; });
        });
      } else if (tab === 'compare') {
        const other = NODES.find(n => n.id === this.compareNodeId) || NODES[0];
        const optionsHtml = NODES.filter(n => n.id !== node.id)
          .map(n => `<option value="${n.id}" ${n.id === other.id ? 'selected' : ''}>${n.name}</option>`).join('');
        const rowsHtml = Object.keys(node.speedMetrics).map(metric => {
          const v1 = node.speedMetrics[metric];
          const v2 = other.speedMetrics[metric];
          return `
            <div class="cmp-row">
              <div class="cmp-metric">${metric}</div>
              <div class="cmp-bars">
                <div class="cmp-side ${v1 > v2 ? 'win' : ''}">
                  <span>${node.shortLabel}: <b>${v1}</b></span>
                  <div class="holo-bar-track"><div class="holo-bar-fill" style="width:${v1}%"></div></div>
                </div>
                <div class="cmp-side ${v2 > v1 ? 'win' : ''}">
                  <span>${other.shortLabel}: <b>${v2}</b></span>
                  <div class="holo-bar-track"><div class="holo-bar-fill cmp-purple" style="width:${v2}%"></div></div>
                </div>
              </div>
            </div>`;
        }).join('');
        body.innerHTML = `
          <div class="cmp-header">
            <span>Compare <strong>${node.shortLabel}</strong> vs:</span>
            <select id="holo-cmp-select" class="holo-select">${optionsHtml}</select>
          </div>
          <div class="cmp-grid">${rowsHtml}</div>
          <div class="cmp-summary">
            <strong>${node.shortLabel} Edge:</strong> ${node.bestFor[0]}<br/>
            <strong>${other.shortLabel} Edge:</strong> ${other.bestFor[0]}
          </div>`;
        const sel = document.getElementById('holo-cmp-select');
        if (sel) {
          sel.addEventListener('change', (e) => {
            this.compareNodeId = e.target.value;
            if (window.workscavePlayClick) window.workscavePlayClick();
            this.renderHoloTabContent(node, 'compare');
          });
        }
      } else if (tab === 'fix') {
        body.innerHTML = `
          <div class="holo-stream-line" id="holo-type-fix"></div>
          <div class="holo-section-label">QUICK L1 / L2 IT COMMANDS</div>
          <ul class="holo-list holo-mono">${node.itCommands.map(cmd => `<li>${cmd}</li>`).join('')}</ul>
          <button class="btn holo-analyzer-cta" id="holo-send-analyzer">Launch Problem Analyzer (Agent L1 + Plan B)</button>
        `;
        this.streamTypeText(document.getElementById('holo-type-fix'), `>> L1/L2 DIAGNOSTIC PLAYBOOK // ${node.shortLabel}`);
        const cta = document.getElementById('holo-send-analyzer');
        if (cta) {
          cta.addEventListener('click', () => {
            if (window.workscaveOpenAnalyzerWith) window.workscaveOpenAnalyzerWith(node.sampleTicket);
          });
        }
      }
    }

    initEvents() {
      window.addEventListener('resize', () => this.resize());

      this.canvas.addEventListener('pointerdown', (e) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.velRotX = 0;
        this.velRotY = 0;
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

          if (e.shiftKey) {
            // Shift + Drag = Free Pan
            this.targetPanX = Math.max(-280, Math.min(280, this.targetPanX - dx * 0.7));
            this.targetPanY = Math.max(-80, Math.min(220, this.targetPanY + dy * 0.7));
          } else {
            // Unrestricted 360° Free Trackball Rotation (UP, DOWN, LEFT, RIGHT!)
            const dYaw = -dx * 0.0078;
            const dPitch = dy * 0.0078;
            this.rotateFree(dYaw, dPitch);
            this.velRotY = dYaw * 0.85;
            this.velRotX = dPitch * 0.85;
          }
          this.lastX = e.clientX;
          this.lastY = e.clientY;
        } else {
          this.updateHover(mx, my);
        }
      });

      this.canvas.addEventListener('pointerup', (e) => {
        if (this.isDragging && !this.dragMoved) {
          const rect = this.canvas.getBoundingClientRect();
          const hit = this.hitTest(e.clientX - rect.left, e.clientY - rect.top);
          if (hit) this.selectNode(hit);
        }
        this.isDragging = false;
      });
      this.canvas.addEventListener('pointercancel', () => { this.isDragging = false; });

      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        this.targetZoom = Math.max(0.5, Math.min(2.2, this.targetZoom + delta));
      }, { passive: false });

      this.canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
          this.pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      }, { passive: true });
      this.canvas.addEventListener('touchmove', (e) => {
        if (e.touches.length === 2 && this.pinchDist > 0) {
          const newDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          this.targetZoom = Math.max(0.5, Math.min(2.2, this.targetZoom + (newDist - this.pinchDist) * 0.004));
          this.pinchDist = newDist;
        }
      }, { passive: true });

      window.addEventListener('keydown', (e) => {
        if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
        const holoView = document.getElementById('view-holograms');
        if (!holoView || !holoView.classList.contains('active')) return;
        if (e.key === 'Escape') { this.closeHoloScreen(); return; }
        this.keys[e.key.toLowerCase()] = true;
      });
      window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });

      const bindBtn = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };
      bindBtn('holo-tilt-up', () => { this.rotateFree(0, -0.36); if (window.workscavePlayClick) window.workscavePlayClick(); });
      bindBtn('holo-tilt-down', () => { this.rotateFree(0, 0.36); if (window.workscavePlayClick) window.workscavePlayClick(); });
      bindBtn('holo-rot-left', () => { this.rotateFree(-0.42, 0); if (window.workscavePlayClick) window.workscavePlayClick(); });
      bindBtn('holo-rot-right', () => { this.rotateFree(0.42, 0); if (window.workscavePlayClick) window.workscavePlayClick(); });
      bindBtn('holo-zoom-in', () => { this.targetZoom = Math.min(2.2, this.targetZoom + 0.2); if (window.workscavePlayClick) window.workscavePlayClick(); });
      bindBtn('holo-zoom-out', () => { this.targetZoom = Math.max(0.5, this.targetZoom - 0.2); if (window.workscavePlayClick) window.workscavePlayClick(); });
      bindBtn('holo-orbit-btn', (e) => {
        this.autoOrbit = !this.autoOrbit;
        e.target.textContent = this.autoOrbit ? 'Orbit: ON' : 'Orbit: OFF';
        if (window.workscavePlayClick) window.workscavePlayClick();
      });
      bindBtn('holo-glitch-btn', (e) => {
        const order = ['AUTO', 'MAX', 'OFF'];
        this.glitchMode = order[(order.indexOf(this.glitchMode) + 1) % order.length];
        e.target.textContent = `Glitch: ${this.glitchMode}`;
        if (this.glitchMode !== 'OFF') this.glitchBurst = 0.85;
        if (window.workscavePlayClick) window.workscavePlayClick();
      });
      bindBtn('holo-reset-btn', () => this.resetView());
      bindBtn('holo-scr-close', () => this.closeHoloScreen());

      document.querySelectorAll('.holo-scr-tab').forEach(tabBtn => {
        tabBtn.addEventListener('click', () => {
          if (!this.selectedNode) return;
          if (window.workscavePlayClick) window.workscavePlayClick();
          this.openHoloScreen(this.selectedNode, tabBtn.dataset.tab);
        });
      });

      const chipWrap = document.getElementById('holo-node-chips');
      if (chipWrap) {
        chipWrap.innerHTML = '';
        NODES.forEach(node => {
          const btn = document.createElement('button');
          btn.className = 'chip chip-with-logo';
          btn.dataset.id = node.id;
          btn.innerHTML = `<img src="${node.logo}" alt="" width="16" height="16" /><span>${node.shortLabel}</span>`;
          btn.addEventListener('click', () => this.selectNode(node));
          chipWrap.appendChild(btn);
        });
      }
    }

    handleKeyboard(dt) {
      const rotSpd = 1.9 * dt;
      if (this.keys['arrowup'] || this.keys['w']) this.rotateFree(0, -rotSpd);
      if (this.keys['arrowdown'] || this.keys['s']) this.rotateFree(0, rotSpd);
      if (this.keys['arrowleft'] || this.keys['a'] || this.keys['q']) this.rotateFree(-rotSpd, 0);
      if (this.keys['arrowright'] || this.keys['d'] || this.keys['e']) this.rotateFree(rotSpd, 0);
    }

    project(wx, wy, wz) {
      const rx = wx - this.panX;
      const ry = wy - this.panY;
      const rz = wz - this.panZ;
      const [x1, y1, z1] = qRotateVec(this.quat, rx, ry, rz);

      const camDist = 730 / this.zoom;
      const depth = z1 + camDist;
      if (depth < 45) return null;

      const fov = Math.min(this.width, this.height) * 1.18;
      const scale = fov / depth;
      return {
        x: this.width * 0.5 + x1 * scale,
        y: this.height * 0.52 - y1 * scale,
        scale,
        depth
      };
    }

    hitTest(mx, my) {
      let best = null;
      let bestDist = 52;
      for (let i = this.projectedNodes.length - 1; i >= 0; i--) {
        const item = this.projectedNodes[i];
        const d = Math.min(Math.hypot(mx - item.cx, my - item.cy), Math.hypot(mx - item.tx, my - item.ty));
        if (d < bestDist) { bestDist = d; best = item.node; }
      }
      return best;
    }

    updateHover(mx, my) {
      const hit = this.hitTest(mx, my);
      this.hoveredNode = hit;
      this.canvas.style.cursor = hit ? 'pointer' : (this.isDragging ? 'grabbing' : 'grab');
    }

    drawFloorAndRings() {
      const ctx = this.ctx;
      for (let i = 0; i < FLOOR_POINTS.length; i++) {
        const pt = FLOOR_POINTS[i];
        const waveY = Math.sin(this.time * 1.8 - pt.dist * 0.025) * 4.5;
        const p = this.project(pt.x, waveY, pt.z);
        if (!p) continue;
        const alpha = Math.max(0.06, 0.52 - pt.dist / 660);
        ctx.fillStyle = pt.dist < 160
          ? `rgba(34, 211, 238, ${alpha.toFixed(2)})`
          : `rgba(90, 175, 200, ${(alpha * 0.65).toFixed(2)})`;
        const r = Math.max(0.9, Math.min(2.2, p.scale * 1.45));
        ctx.fillRect(p.x, p.y, r, r);
      }

      const rings = [
        { r: 145, color: 'rgba(34, 211, 238, 0.36)', speed: 0.25 },
        { r: 235, color: 'rgba(168, 85, 247, 0.34)', speed: -0.18 },
        { r: 320, color: 'rgba(56, 189, 248, 0.22)', speed: 0.11 }
      ];
      for (const ring of rings) {
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        let drawing = false;
        const segs = 72;
        for (let i = 0; i <= segs; i++) {
          if (i % 8 === 0) { drawing = false; continue; }
          const a = (i / segs) * Math.PI * 2 + this.time * ring.speed;
          const p = this.project(Math.cos(a) * ring.r, 0, Math.sin(a) * ring.r);
          if (!p) { drawing = false; continue; }
          if (!drawing) { ctx.moveTo(p.x, p.y); drawing = true; }
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
    }

    drawTowerLinks() {
      const ctx = this.ctx;
      for (let idx = 0; idx < TOWER_LINKS.length; idx++) {
        const [aId, bId] = TOWER_LINKS[idx];
        const na = this.nodeMap[aId];
        const nb = this.nodeMap[bId];
        if (!na || !nb) continue;
        const ya = Math.min(na.h, 70) * this.riseProgress;
        const yb = Math.min(nb.h, 70) * this.riseProgress;
        const pa = this.project(na.x, ya, na.z);
        const pb = this.project(nb.x, yb, nb.z);
        if (!pa || !pb) continue;

        ctx.strokeStyle = 'rgba(34, 211, 238, 0.2)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated flying data packet pulsing along laser bridge
        const t = (this.time * 0.45 + idx * 0.23) % 1;
        const px = na.x + (nb.x - na.x) * t;
        const py = ya + (yb - ya) * t;
        const pz = na.z + (nb.z - na.z) * t;
        const pp = this.project(px, py, pz);
        if (pp) {
          ctx.fillStyle = idx % 2 === 0 ? '#a855f7' : '#22d3ee';
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, Math.max(1.8, pp.scale * 2.2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawTelemetryWindows() {
      const ctx = this.ctx;
      ctx.font = '600 9px Consolas, monospace';
      for (let i = 0; i < TELEMETRY_WINDOWS.length; i++) {
        const w = TELEMETRY_WINDOWS[i];
        const fy = w.y + Math.sin(this.time * 1.4 + i * 1.7) * 10;
        const p = this.project(w.x, fy, w.z);
        if (!p) continue;
        const jx = this.glitchBurst > 0.25 ? (Math.sin(this.time * 90 + i) * 5 * this.glitchBurst) : 0;
        const bx = p.x - 48 + jx;
        const by = p.y - 16;

        ctx.fillStyle = 'rgba(8, 22, 28, 0.65)';
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.42)';
        ctx.lineWidth = 0.9;
        ctx.fillRect(bx, by, 96, 30);
        ctx.strokeRect(bx, by, 96, 30);

        ctx.fillStyle = '#38bdf8';
        ctx.fillText(w.title, bx + 6, by + 12);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.9)';
        ctx.fillText(w.code, bx + 6, by + 24);
      }
    }

    drawParticles() {
      const ctx = this.ctx;
      for (let i = 0; i < PARTICLES.length; i++) {
        const pt = PARTICLES[i];
        const y = (pt.y + this.time * 22 * pt.speed) % 240;
        const p = this.project(pt.x, y, pt.z);
        if (!p) continue;
        const a = Math.sin((y / 240) * Math.PI) * 0.6;
        ctx.fillStyle = i % 3 === 0
          ? `rgba(168, 85, 247, ${a.toFixed(2)})`
          : `rgba(34, 211, 238, ${a.toFixed(2)})`;
        ctx.fillRect(p.x, p.y, pt.size, pt.size);
      }
    }

    drawWireBox(cx, cz, w, d, h, opts = {}) {
      const {
        stroke = 'rgba(34, 211, 238, 0.78)',
        fill = 'rgba(34, 211, 238, 0.08)',
        lineWidth = 1.15,
        spire = false,
        floors = 3,
        seedOffset = 0,
        scanRing = false
      } = opts;

      // Active hologram glitch displacement (chromatic split + vertex slice jitter)
      const gFactor = this.glitchMode === 'OFF'
        ? 0
        : (this.glitchMode === 'MAX' ? Math.max(0.45, this.glitchBurst) : this.glitchBurst);

      let jitterTopX = 0;
      let flickerAlpha = 1;
      if (gFactor > 0.08) {
        const wave = Math.sin(this.time * 68 + seedOffset * 13.7);
        if (wave > 0.55) {
          jitterTopX = Math.sin(this.time * 130 + seedOffset) * 14 * gFactor;
        }
        if (Math.sin(this.time * 95 + seedOffset * 7.1) > 0.82) {
          flickerAlpha = 0.45;
        }
      }

      const hw = w * 0.5;
      const hd = d * 0.5;
      const p = [
        this.project(cx - hw, 0, cz - hd),
        this.project(cx + hw, 0, cz - hd),
        this.project(cx + hw, 0, cz + hd),
        this.project(cx - hw, 0, cz + hd),
        this.project(cx - hw + jitterTopX, h, cz - hd),
        this.project(cx + hw + jitterTopX, h, cz - hd),
        this.project(cx + hw + jitterTopX, h, cz + hd),
        this.project(cx - hw + jitterTopX, h, cz + hd)
      ];
      if (p.some(v => !v)) return null;

      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = flickerAlpha;

      const faces = [
        [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]
      ];
      ctx.fillStyle = fill;
      for (const f of faces) {
        ctx.beginPath();
        ctx.moveTo(p[f[0]].x, p[f[0]].y);
        for (let i = 1; i < f.length; i++) ctx.lineTo(p[f[i]].x, p[f[i]].y);
        ctx.closePath();
        ctx.fill();
      }

      const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7]
      ];

      // Chromatic aberration RGB/Purple ghost offset (amplifies during glitch bursts!)
      const chromaShift = 1.6 + gFactor * 6.5;
      if (this.glitchMode !== 'OFF') {
        ctx.strokeStyle = `rgba(168, 85, 247, ${(0.28 + gFactor * 0.45).toFixed(2)})`;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        for (const [a, b] of edges) {
          ctx.moveTo(p[a].x + chromaShift, p[a].y);
          ctx.lineTo(p[b].x + chromaShift, p[b].y);
        }
        ctx.stroke();

        if (gFactor > 0.25) {
          ctx.strokeStyle = `rgba(244, 63, 94, ${(gFactor * 0.42).toFixed(2)})`;
          ctx.beginPath();
          for (const [a, b] of edges) {
            ctx.moveTo(p[a].x - chromaShift * 0.8, p[a].y + 1);
            ctx.lineTo(p[b].x - chromaShift * 0.8, p[b].y + 1);
          }
          ctx.stroke();
        }
      }

      // Main glowing wireframe edges
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      for (const [a, b] of edges) {
        ctx.moveTo(p[a].x, p[a].y);
        ctx.lineTo(p[b].x, p[b].y);
      }
      ctx.stroke();

      // Internal animated hologram floor slices
      if (floors > 0 && h > 42) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.24)';
        ctx.lineWidth = 0.75;
        for (let fl = 1; fl <= floors; fl++) {
          const fy = (h * fl) / (floors + 1);
          const sliceJitter = (gFactor > 0.2 && fl % 2 === 0) ? Math.sin(this.time * 110 + fl) * 8 * gFactor : 0;
          const fp = [
            this.project(cx - hw + sliceJitter, fy, cz - hd),
            this.project(cx + hw + sliceJitter, fy, cz - hd),
            this.project(cx + hw + sliceJitter, fy, cz + hd),
            this.project(cx - hw + sliceJitter, fy, cz + hd)
          ];
          if (fp.every(Boolean)) {
            ctx.beginPath();
            ctx.moveTo(fp[0].x, fp[0].y);
            ctx.lineTo(fp[1].x, fp[1].y);
            ctx.lineTo(fp[2].x, fp[2].y);
            ctx.lineTo(fp[3].x, fp[3].y);
            ctx.closePath();
            ctx.stroke();
          }
        }
      }

      // Animated rising holographic energy scan ring traveling up each main tower!
      if (scanRing && h > 40) {
        const scanY = ((this.time * 48 + seedOffset * 37) % h);
        const pad = 4;
        const sp = [
          this.project(cx - hw - pad, scanY, cz - hd - pad),
          this.project(cx + hw + pad, scanY, cz - hd - pad),
          this.project(cx + hw + pad, scanY, cz + hd + pad),
          this.project(cx - hw - pad, scanY, cz + hd + pad)
        ];
        if (sp.every(Boolean)) {
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sp[0].x, sp[0].y);
          ctx.lineTo(sp[1].x, sp[1].y);
          ctx.lineTo(sp[2].x, sp[2].y);
          ctx.lineTo(sp[3].x, sp[3].y);
          ctx.closePath();
          ctx.stroke();
        }
      }

      // Spire antenna + spinning 3D holographic gyro ring on top!
      if (spire && h > 30) {
        const bTop = this.project(cx + jitterTopX, h, cz);
        const tipY = h + 38 * this.riseProgress;
        const tip = this.project(cx + jitterTopX, tipY, cz);
        if (bTop && tip) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(bTop.x, bTop.y);
          ctx.lineTo(tip.x, tip.y);
          ctx.stroke();

          // Orbiting mini hologram ring around spire
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.65)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          const rSpire = 16;
          const ringY = h + 20 * this.riseProgress;
          let started = false;
          for (let k = 0; k <= 16; k++) {
            const a = (k / 16) * Math.PI * 2 + this.time * 2.4 + seedOffset;
            const rp = this.project(cx + Math.cos(a) * rSpire, ringY + Math.sin(a) * 4, cz + Math.sin(a) * rSpire);
            if (!rp) continue;
            if (!started) { ctx.moveTo(rp.x, rp.y); started = true; }
            else ctx.lineTo(rp.x, rp.y);
          }
          ctx.stroke();
        }
      }

      ctx.restore();

      const center = this.project(cx, h * 0.55, cz);
      const top = this.project(cx, h + (spire ? 56 : 28), cz);
      return { center, top };
    }

    draw() {
      const ctx = this.ctx;
      const bg = ctx.createRadialGradient(
        this.width * 0.5, this.height * 0.48, 25,
        this.width * 0.5, this.height * 0.5, this.width * 0.72
      );
      bg.addColorStop(0, '#0f272c');
      bg.addColorStop(0.5, '#091316');
      bg.addColorStop(1, '#050807');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.width, this.height);

      this.drawFloorAndRings();
      this.drawTowerLinks();
      this.drawTelemetryWindows();
      this.drawParticles();

      // Depth-sort all buildings back-to-front
      const queue = [];
      for (let i = 0; i < AMBIENT_BLOCKS.length; i++) {
        const b = AMBIENT_BLOCKS[i];
        const p = this.project(b.x, b.h * 0.5, b.z);
        if (p) queue.push({ type: 'ambient', depth: p.depth, obj: b, idx: i });
      }
      for (let i = 0; i < NODES.length; i++) {
        const n = NODES[i];
        const p = this.project(n.x, n.h * 0.5, n.z);
        if (p) queue.push({ type: 'node', depth: p.depth, obj: n, idx: i + 100 });
      }
      queue.sort((a, b) => b.depth - a.depth);

      this.projectedNodes = [];
      let activeScreenAnchor = null;

      for (const item of queue) {
        if (item.type === 'ambient') {
          const b = item.obj;
          // Lively equalizer-style morphing skyline height!
          const morph = 1 + Math.sin(this.time * b.speed + b.phase) * b.amp;
          this.drawWireBox(b.x, b.z, b.w, b.d, b.h * this.riseProgress * morph, {
            stroke: 'rgba(34, 211, 238, 0.34)',
            fill: 'rgba(34, 211, 238, 0.05)',
            lineWidth: 0.85,
            floors: 2,
            seedOffset: item.idx
          });
        } else {
          const n = item.obj;
          const isHovered = this.hoveredNode && this.hoveredNode.id === n.id;
          const isSelected = this.selectedNode && this.selectedNode.id === n.id;
          const active = isHovered || isSelected;
          const breath = 1 + Math.sin(this.time * 1.9 + item.idx) * 0.035;

          const res = this.drawWireBox(n.x, n.z, n.w, n.d, n.h * this.riseProgress * breath, {
            stroke: active ? '#a855f7' : n.accent,
            fill: active ? 'rgba(168, 85, 247, 0.24)' : 'rgba(34, 211, 238, 0.13)',
            lineWidth: active ? 1.9 : 1.3,
            spire: n.spire,
            floors: 4,
            seedOffset: item.idx,
            scanRing: true
          });

          if (res && res.center && res.top) {
            this.projectedNodes.push({
              node: n,
              cx: res.center.x,
              cy: res.center.y,
              tx: res.top.x,
              ty: res.top.y
            });
            if (isSelected) activeScreenAnchor = { x: res.top.x, y: res.top.y };

            const floatY = Math.sin(this.time * 2.5 + item.idx) * 4;
            const badgeX = res.top.x;
            const badgeY = res.top.y - 16 + floatY;
            const logoSize = Math.max(20, Math.min(34, res.top.scale * 26));

            ctx.beginPath();
            ctx.arc(badgeX, badgeY, logoSize * 0.62, 0, Math.PI * 2);
            ctx.fillStyle = active ? 'rgba(30, 14, 46, 0.92)' : 'rgba(9, 20, 24, 0.88)';
            ctx.fill();
            ctx.lineWidth = active ? 2 : 1.2;
            ctx.strokeStyle = active ? '#a855f7' : n.accent;
            ctx.stroke();

            const img = this.logoImages[n.id];
            if (img && img.complete && img.naturalWidth > 0) {
              ctx.drawImage(img, badgeX - logoSize * 0.5, badgeY - logoSize * 0.5, logoSize, logoSize);
            }

            ctx.font = active ? '700 10.5px Segoe UI, sans-serif' : '600 9.5px Segoe UI, sans-serif';
            const tw = ctx.measureText(n.shortLabel).width;
            const lx = badgeX - tw * 0.5 - 6;
            const ly = badgeY + logoSize * 0.65 + 3;
            ctx.fillStyle = active ? 'rgba(32, 16, 48, 0.92)' : 'rgba(8, 18, 22, 0.84)';
            ctx.strokeStyle = active ? '#a855f7' : 'rgba(34, 211, 238, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(lx, ly, tw + 12, 16, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = active ? '#f3e8ff' : '#e0f2fe';
            ctx.fillText(n.shortLabel, lx + 6, ly + 11.5);
          }
        }
      }

      // Live volumetric beam from selected building to Floating Hologram Screen
      if (activeScreenAnchor) {
        const targetX = this.width > 768 ? this.width - 390 : this.width * 0.5;
        const targetY = this.width > 768 ? this.height * 0.5 : this.height * 0.65;
        const grad = ctx.createLinearGradient(activeScreenAnchor.x, activeScreenAnchor.y, targetX, targetY);
        grad.addColorStop(0, 'rgba(168, 85, 247, 0.72)');
        grad.addColorStop(0.5, 'rgba(34, 211, 238, 0.28)');
        grad.addColorStop(1, 'rgba(34, 211, 238, 0.04)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(activeScreenAnchor.x, activeScreenAnchor.y);
        ctx.lineTo(targetX, targetY - 75);
        ctx.lineTo(targetX, targetY + 75);
        ctx.closePath();
        ctx.fill();
      }

      // Screen-space horizontal hologram static glitch bars during burst
      if (this.glitchMode !== 'OFF' && this.glitchBurst > 0.2) {
        const barCount = this.glitchMode === 'MAX' ? 5 : 3;
        for (let g = 0; g < barCount; g++) {
          const gy = ((Math.sin(this.time * 43 + g * 19.3) * 0.5 + 0.5) * this.height);
          const gh = 1.5 + (g % 3);
          ctx.fillStyle = g % 2 === 0
            ? `rgba(34, 211, 238, ${(0.18 * this.glitchBurst).toFixed(2)})`
            : `rgba(168, 85, 247, ${(0.22 * this.glitchBurst).toFixed(2)})`;
          ctx.fillRect(0, gy, this.width, gh);
        }
      }
    }

    animate() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.time += dt;

      if (this.riseProgress < 1) {
        this.riseProgress = Math.min(1, this.riseProgress + dt * 1.1);
      }

      // Manage periodic hologram glitch bursts
      if (this.glitchMode === 'AUTO') {
        if (this.time >= this.nextGlitchAt) {
          this.glitchBurst = 0.65 + Math.random() * 0.35;
          this.nextGlitchAt = this.time + 1.6 + Math.random() * 2.2;
        }
        this.glitchBurst = Math.max(0, this.glitchBurst - dt * 2.4);
      } else if (this.glitchMode === 'MAX') {
        this.glitchBurst = 0.55 + Math.sin(this.time * 11) * 0.35;
      } else {
        this.glitchBurst = 0;
      }

      if (!this.isDragging) {
        if (Math.abs(this.velRotX) > 0.0001 || Math.abs(this.velRotY) > 0.0001) {
          this.rotateFree(this.velRotY, this.velRotX);
          this.velRotX *= 0.91;
          this.velRotY *= 0.91;
        } else if (this.autoOrbit && !this.selectedNode) {
          // Gentle continuous world-Y orbit
          const qAuto = qFromAxisAngle(0, 1, 0, 0.22 * dt);
          this.targetQuat = qNormalize(qMul(this.targetQuat, qAuto));
        }
      }

      this.handleKeyboard(dt);

      const smooth = 1 - Math.exp(-10 * dt);
      this.quat = qSlerp(this.quat, this.targetQuat, smooth);
      this.zoom += (this.targetZoom - this.zoom) * smooth;
      this.panX += (this.targetPanX - this.panX) * smooth;
      this.panY += (this.targetPanY - this.panY) * smooth;
      this.panZ += (this.targetPanZ - this.panZ) * smooth;

      const holoView = document.getElementById('view-holograms');
      if (holoView && holoView.classList.contains('active')) {
        this.draw();
      }
      requestAnimationFrame(() => this.animate());
    }
  }

  window.initWorkscaveHoloCity = function () {
    const canvas = document.getElementById('holo-city-canvas');
    if (!canvas) return;
    window.workscaveHoloInstance = new Free3DHoloCity(canvas);
  };
})();
