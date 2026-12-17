/**
 * Juan Bungo's Workscave v12 — Cinematic Lock Screen Intro Engine
 *  1. 3D Holographic Particle-Dot City Highway Fly-Through (Three.js WebGL + 2D Fallback)
 *     - Glowing amber-gold, neon violet, & cyan point-cloud skyscrapers
 *     - Streaming golden-orange highway light-dot lanes & glowing teal roadside pillars
 *     - Overhead sky wireframe circuit dots
 *  2. Warp Speed-Up on Unlock (Biometric 100% or Passcode)
 *  3. Chromatic RGB Glitch Crossfade Transition
 *  4. Translucent Matrix Digital Rain + "WELCOME TO WORKSCAVE!" Character Decode & Auto Fade-Out
 */

(function () {
  function createBokehTex() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.88)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  class HoloDotCityIntro {
    constructor(hostEl) {
      this.host = hostEl;
      this.active = true;
      this.mode = 'cruise'; // cruise | scanning | warp | denied
      this.deniedFlash = 0;
      this.scanProgress = 0; // 0..1 continuous dramatic ramp
      this.speed = 92;
      this.targetSpeed = 92;
      this.fov = 56;
      this.targetFov = 56;
      this.time = 0;
      this.rafId = null;
      this.isWebGL = typeof THREE !== 'undefined';

      if (this.isWebGL) {
        try {
          this.initWebGL();
        } catch (err) {
          this.isWebGL = false;
          this.initFallback2D();
        }
      } else {
        this.initFallback2D();
      }

      window.addEventListener('resize', () => this.resize());
      this.lastTime = performance.now();
      this.loop();
    }

    initWebGL() {
      const w = this.host.clientWidth || window.innerWidth;
      const h = this.host.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x060312);
      this.scene.fog = new THREE.FogExp2(0x060312, 0.00145);

      this.camera = new THREE.PerspectiveCamera(this.fov, w / h, 1, 1600);
      this.camera.position.set(0, 34, 80);
      this.camera.lookAt(0, 26, -420);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.host.innerHTML = '';
      this.host.appendChild(this.renderer.domElement);

      this.dotTex = createBokehTex();
      this.zSpan = 1280;
      this.zMax = 140;
      this.zMin = this.zMax - this.zSpan;

      this.buildHighwayLanes();
      this.buildRoadsideTealBlocks();
      this.buildSkyscraperBlocks();
      this.buildSkyCircuits();
    }

    buildHighwayLanes() {
      // 14 parallel dense golden-orange / amber-red particle streams down the center boulevard
      const laneXs = [-34, -29, -24, -19, -14, -9, -4.5, 4.5, 9, 14, 19, 24, 29, 34];
      const dotsPerLane = 96;
      const total = laneXs.length * dotsPerLane;
      const pos = new Float32Array(total * 3);
      const col = new Float32Array(total * 3);

      const cOrange = new THREE.Color(0xff6b00);
      const cGold = new THREE.Color(0xfbbf24);
      const cHot = new THREE.Color(0xfff3c4);
      const cMag = new THREE.Color(0xc026d3);
      const tmp = new THREE.Color();

      let ptr = 0;
      laneXs.forEach((lx, li) => {
        const isOuter = Math.abs(lx) > 26;
        for (let i = 0; i < dotsPerLane; i++) {
          const z = this.zMin + (i / dotsPerLane) * this.zSpan + (Math.random() - 0.5) * 4;
          pos[ptr * 3] = lx + (Math.random() - 0.5) * 0.45;
          pos[ptr * 3 + 1] = 0.8 + (Math.random() * 0.6);
          pos[ptr * 3 + 2] = z;

          const r = Math.random();
          if (isOuter && r > 0.62) tmp.copy(cMag);
          else if (r > 0.88) tmp.copy(cHot);
          else if (r > 0.45) tmp.copy(cGold);
          else tmp.copy(cOrange);

          col[ptr * 3] = tmp.r;
          col[ptr * 3 + 1] = tmp.g;
          col[ptr * 3 + 2] = tmp.b;
          ptr++;
        }
      });

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

      this.roadMat = new THREE.PointsMaterial({
        size: 5.2,
        map: this.dotTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.roadPoints = new THREE.Points(geo, this.roadMat);
      this.scene.add(this.roadPoints);
    }

    buildRoadsideTealBlocks() {
      // Glowing cyan/mint-teal holographic pillars flanking both sides of the highway
      const countPerSide = 22;
      const dotsPerPillar = 42;
      const total = countPerSide * 2 * dotsPerPillar;
      const pos = new Float32Array(total * 3);
      const col = new Float32Array(total * 3);

      const cTeal = new THREE.Color(0x2dd4bf);
      const cCyan = new THREE.Color(0x22d3ee);
      const cWhiteCyan = new THREE.Color(0xcffafe);
      const tmp = new THREE.Color();

      let ptr = 0;
      for (let side of [-1, 1]) {
        for (let p = 0; p < countPerSide; p++) {
          const baseZ = this.zMin + (p / countPerSide) * this.zSpan;
          const baseX = side * 44;
          for (let d = 0; d < dotsPerPillar; d++) {
            const layer = Math.floor(d / 6);
            const ringAng = (d % 6) * (Math.PI / 3);
            const rad = layer > 2 ? 4.8 : 1.4;
            pos[ptr * 3] = baseX + Math.cos(ringAng) * rad;
            pos[ptr * 3 + 1] = 2 + layer * 3.1;
            pos[ptr * 3 + 2] = baseZ + Math.sin(ringAng) * rad;

            tmp.copy(layer > 4 ? cWhiteCyan : (d % 2 === 0 ? cTeal : cCyan));
            col[ptr * 3] = tmp.r;
            col[ptr * 3 + 1] = tmp.g;
            col[ptr * 3 + 2] = tmp.b;
            ptr++;
          }
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

      this.tealMat = new THREE.PointsMaterial({
        size: 4.8,
        map: this.dotTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.90,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.tealPoints = new THREE.Points(geo, this.tealMat);
      this.scene.add(this.tealPoints);
    }

    buildSkyscraperBlocks() {
      // Towering glowing dot-matrix skyscrapers along both left & right sides
      // Colors transition from electric violet/purple at lower floors -> amber-gold -> glowing white-cyan crown
      this.buildingGroups = [];
      let seed = 90210;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      const cViolet = new THREE.Color(0x9333ea);
      const cMagenta = new THREE.Color(0xd946ef);
      const cAmber = new THREE.Color(0xf59e0b);
      const cGold = new THREE.Color(0xfde047);
      const cCyan = new THREE.Color(0x67e8f9);
      const cWhite = new THREE.Color(0xf8fafc);

      const slots = 16;
      const spacing = this.zSpan / slots;

      for (let s = 0; s < slots; s++) {
        const sliceGroup = new THREE.Group();
        const sliceZ = this.zMin + s * spacing;
        sliceGroup.position.z = sliceZ;

        const positions = [];
        const colors = [];
        const tmp = new THREE.Color();

        for (let side of [-1, 1]) {
          // 2 depth rows of towers per side (front boulevard tower + rear tall tower)
          for (let row = 0; row < 2; row++) {
            const isCyl = rand() > 0.56;
            const bx = side * (72 + row * 48 + rand() * 14);
            const bz = (rand() - 0.5) * 32;
            const bw = 24 + rand() * 18;
            const bd = 24 + rand() * 18;
            const bh = (row === 0 ? 115 : 175) + rand() * 135;

            const floors = Math.floor(bh / 5.4);
            const colsPerFace = isCyl ? 14 : 6;

            for (let fl = 0; fl < floors; fl++) {
              const fy = 3 + fl * 5.4;
              const hFrac = fy / bh;
              for (let c = 0; c < colsPerFace; c++) {
                if (rand() < 0.14) continue;
                let px, pz;
                if (isCyl) {
                  const ang = (c / colsPerFace) * Math.PI * 2;
                  px = bx + Math.cos(ang) * (bw * 0.52);
                  pz = bz + Math.sin(ang) * (bd * 0.52);
                } else {
                  // Front-facing & road-facing walls of rectangular tower
                  const t = c / (colsPerFace - 1) - 0.5;
                  if (c % 2 === 0) {
                    px = bx - side * (bw * 0.5);
                    pz = bz + t * bd;
                  } else {
                    px = bx + t * bw;
                    pz = bz + bd * 0.5;
                  }
                }
                positions.push(px, fy, pz);

                // Vertical holographic gradient: purple/violet base -> fiery amber/gold mid -> cyan/white crown
                if (hFrac < 0.22) {
                  tmp.copy(cViolet).lerp(cMagenta, rand() * 0.8);
                } else if (hFrac < 0.72) {
                  tmp.copy(cAmber).lerp(cGold, (hFrac - 0.22) * 1.6 + rand() * 0.2);
                } else {
                  tmp.copy(rand() > 0.5 ? cWhite : cCyan).lerp(cGold, rand() * 0.45);
                }
                colors.push(tmp.r, tmp.g, tmp.b);
              }
            }
          }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

        const mat = new THREE.PointsMaterial({
          size: 3.6,
          map: this.dotTex,
          vertexColors: true,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const pts = new THREE.Points(geo, mat);
        sliceGroup.add(pts);
        this.scene.add(sliceGroup);
        this.buildingGroups.push({ group: sliceGroup, mat });
      }
    }

    buildSkyCircuits() {
      // Faint dotted cyan & violet sky-circuit grid lines high above the towers
      const positions = [];
      const colors = [];
      const c1 = new THREE.Color(0x38bdf8);
      const c2 = new THREE.Color(0xc084fc);

      for (let i = 0; i < 18; i++) {
        const y = 135 + (i % 4) * 28;
        const zBase = this.zMin + (i / 18) * this.zSpan;
        const xStart = -140 + (i % 3) * 40;
        const xEnd = 140 - (i % 3) * 40;
        const steps = 28;
        const c = i % 2 === 0 ? c1 : c2;
        for (let k = 0; k < steps; k++) {
          const x = xStart + (k / (steps - 1)) * (xEnd - xStart);
          positions.push(x, y, zBase);
          colors.push(c.r, c.g, c.b);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      this.skyPoints = new THREE.Points(geo, new THREE.PointsMaterial({
        size: 2.3,
        map: this.dotTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      this.scene.add(this.skyPoints);
    }

    // 2D Canvas fallback if offline without Three.js
    initFallback2D() {
      const c = document.createElement('canvas');
      c.style.width = '100%';
      c.style.height = '100%';
      c.style.display = 'block';
      this.host.innerHTML = '';
      this.host.appendChild(c);
      this.c2d = c;
      this.ctx = c.getContext('2d');
      this.fDots = [];
      for (let i = 0; i < 420; i++) {
        const side = i % 3 === 0 ? 0 : (i % 2 === 0 ? -1 : 1);
        this.fDots.push({
          x: side === 0 ? (Math.random() - 0.5) * 70 : side * (48 + Math.random() * 120),
          y: side === 0 ? 2 : Math.random() * 180,
          z: Math.random() * 900 + 20,
          color: side === 0 ? '#f59e0b' : (Math.random() > 0.35 ? '#fbbf24' : '#c084fc')
        });
      }
      this.resize();
    }

    setMode(mode) {
      this.mode = mode;
      if (mode === 'cruise') {
        this.scanProgress = 0;
        this.targetSpeed = 92;
        this.targetFov = 56;
      } else if (mode === 'scanning') {
        this.setScanProgress(this.scanProgress);
      } else if (mode === 'warp') {
        this.scanProgress = 1;
        this.targetSpeed = 1850;
        this.targetFov = 98;
      } else if (mode === 'denied') {
        this.scanProgress = 0;
        this.deniedFlash = 1.0;
        this.targetSpeed = 18;
        this.targetFov = 52;
      }
    }

    setScanProgress(p) {
      const clamped = Math.max(0, Math.min(1, p || 0));
      this.scanProgress = clamped;
      if (this.mode !== 'warp') {
        this.mode = clamped > 0 ? 'scanning' : 'cruise';
        // Quadratic curve: starts slow & smooth, accelerates intensely near 100%
        const curve = clamped * clamped;
        this.targetSpeed = 92 + clamped * 160 + curve * 520;
        this.targetFov = 56 + clamped * 10 + curve * 16;
      }
    }

    pause() {
      this.active = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    resume() {
      if (this.active) return;
      this.active = true;
      this.setMode('cruise');
      this.speed = 92;
      this.fov = 56;
      this.resize();
      this.lastTime = performance.now();
      this.loop();
    }

    resize() {
      const w = Math.max(320, this.host.clientWidth || window.innerWidth);
      const h = Math.max(320, this.host.clientHeight || window.innerHeight);
      if (this.isWebGL && this.renderer && this.camera) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      } else if (this.c2d) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.c2d.width = w * dpr;
        this.c2d.height = h * dpr;
      }
    }

    loop() {
      if (!this.active) return;
      this.rafId = requestAnimationFrame(() => this.loop());
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.time += dt;

      const lerpRate = this.mode === 'warp' ? 3.8 : 4.5;
      this.speed += (this.targetSpeed - this.speed) * (1 - Math.exp(-lerpRate * dt));
      this.fov += (this.targetFov - this.fov) * (1 - Math.exp(-3.4 * dt));

      if (this.isWebGL) {
        if (Math.abs(this.camera.fov - this.fov) > 0.05) {
          this.camera.fov = this.fov;
          this.camera.updateProjectionMatrix();
        }
        // Progressive camera rumble during intense biometric charge (>55%) + full warp shake
        const scanShake = (this.mode === 'scanning' && this.scanProgress > 0.55)
          ? Math.pow((this.scanProgress - 0.55) / 0.45, 2) * 0.95
          : 0;
        const deniedShake = this.deniedFlash > 0.02 ? this.deniedFlash * 2.4 : 0;
        const shake = this.mode === 'warp' ? (this.speed / 1850) * 1.75 : Math.max(scanShake, deniedShake);
        if (this.deniedFlash > 0) {
          this.deniedFlash = Math.max(0, this.deniedFlash - dt * 0.72);
          const normalBg = new THREE.Color(0x060312);
          const alertBg = new THREE.Color(0x3a0510);
          const mixCol = normalBg.lerp(alertBg, this.deniedFlash * 0.85);
          this.scene.background.copy(mixCol);
          if (this.scene.fog) this.scene.fog.color.copy(mixCol);
        }
        this.camera.position.x = Math.sin(this.time * 0.55) * 4.5 + (Math.random() - 0.5) * shake;
        this.camera.position.y = 34 + Math.cos(this.time * 0.7) * 2.2 + (Math.random() - 0.5) * shake;

        const dz = this.speed * dt;
        // Advance road dots
        const rPos = this.roadPoints.geometry.attributes.position;
        for (let i = 0; i < rPos.count; i++) {
          let z = rPos.getZ(i) + dz * 1.35;
          if (z > this.zMax) z -= this.zSpan;
          rPos.setZ(i, z);
        }
        rPos.needsUpdate = true;

        // Advance teal roadside blocks
        const tPos = this.tealPoints.geometry.attributes.position;
        for (let i = 0; i < tPos.count; i++) {
          let z = tPos.getZ(i) + dz;
          if (z > this.zMax) z -= this.zSpan;
          tPos.setZ(i, z);
        }
        tPos.needsUpdate = true;

        // Advance sky circuits
        const sPos = this.skyPoints.geometry.attributes.position;
        for (let i = 0; i < sPos.count; i++) {
          let z = sPos.getZ(i) + dz * 0.55;
          if (z > this.zMax) z -= this.zSpan;
          sPos.setZ(i, z);
        }
        sPos.needsUpdate = true;

        // Advance building slices
        const warpBoost = this.mode === 'warp'
          ? (1 + (this.speed / 1850) * 0.95)
          : (1 + this.scanProgress * this.scanProgress * 0.32);
        this.roadMat.size = 5.2 * warpBoost;
        const bSize = this.mode === 'warp' ? 1.4 : (1 + this.scanProgress * 0.22);
        this.buildingGroups.forEach(b => {
          b.group.position.z += dz;
          if (b.group.position.z > this.zMax) b.group.position.z -= this.zSpan;
          b.mat.size = 3.6 * bSize;
        });

        this.renderer.render(this.scene, this.camera);
      } else if (this.ctx) {
        const w = this.c2d.width, h = this.c2d.height;
        const ctx = this.ctx;
        ctx.fillStyle = this.mode === 'warp' ? 'rgba(6, 3, 18, 0.28)' : '#060312';
        ctx.fillRect(0, 0, w, h);
        const f = 360 * (w / 1000);
        this.fDots.forEach(d => {
          d.z -= this.speed * dt * 1.2;
          if (d.z < 12) d.z += 900;
          const sc = f / d.z;
          const sx = w * 0.5 + d.x * sc;
          const sy = h * 0.62 - (d.y - 34) * sc;
          const rad = Math.max(1.2, sc * 1.6);
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(sx, sy, rad, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
  }

  // Matrix Digital Rain + "WELCOME TO WORKSCAVE!" Character Decode Overlay
  function playMatrixWelcome(onDone) {
    const overlay = document.getElementById('matrix-welcome-overlay');
    const canvas = document.getElementById('matrix-rain-canvas');
    const titleEl = document.getElementById('matrix-welcome-title');
    const subEl = document.getElementById('matrix-welcome-sub');
    if (!overlay || !canvas || !titleEl) {
      if (onDone) onDone();
      return;
    }

    overlay.classList.remove('fading-out');
    overlay.classList.add('active');

    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const fontSize = 15;
    const cols = Math.ceil(w / fontSize);
    const drops = new Array(cols).fill(0).map(() => Math.floor(Math.random() * -32));
    const glyphs = '01アイウエオカキクケコサシスセソタチツテトWORKSCAVE<>#$%79';

    let running = true;
    let rafId = null;

    function drawRain() {
      if (!running) return;
      rafId = requestAnimationFrame(drawRain);
      ctx.fillStyle = 'rgba(3, 9, 18, 0.14)';
      ctx.fillRect(0, 0, w, h);
      ctx.font = `700 ${fontSize}px Consolas, monospace`;

      for (let i = 0; i < cols; i++) {
        const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
        const x = i * fontSize;
        const y = drops[i] * fontSize;
        const paletteRoll = (i + Math.floor(drops[i])) % 7;
        ctx.fillStyle = paletteRoll === 0 ? '#e879f9' : (paletteRoll === 3 ? '#34d399' : '#22d3ee');
        ctx.fillText(ch, x, y);
        if (y > h && Math.random() > 0.96) drops[i] = 0;
        drops[i] += 0.72;
      }
    }
    drawRain();

    // Decode "WELCOME TO WORKSCAVE!" letter-by-letter Matrix style
    const targetText = 'WELCOME TO WORKSCAVE!';
    const scrambleChars = '01#$%@&*XWZ<>?/';
    let revealCount = 0;
    titleEl.dataset.text = targetText;
    if (subEl) subEl.style.opacity = '0';

    const decodeInterval = setInterval(() => {
      revealCount += 0.65;
      let out = '';
      for (let i = 0; i < targetText.length; i++) {
        if (targetText[i] === ' ') {
          out += ' ';
        } else if (i < Math.floor(revealCount)) {
          out += targetText[i];
        } else {
          out += scrambleChars[Math.floor(Math.random() * scrambleChars.length)];
        }
      }
      titleEl.textContent = out;
      if (revealCount >= targetText.length) {
        clearInterval(decodeInterval);
        titleEl.textContent = targetText;
        if (subEl) subEl.style.opacity = '1';
      }
    }, 36);

    // Hold briefly then crossfade out cleanly
    setTimeout(() => {
      overlay.classList.add('fading-out');
      setTimeout(() => {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        clearInterval(decodeInterval);
        overlay.classList.remove('active', 'fading-out');
        ctx.clearRect(0, 0, w, h);
        if (onDone) onDone();
      }, 650);
    }, 2450);
  }

  function triggerGlitchCrossfade(durationMs = 560) {
    const layer = document.getElementById('intro-glitch-layer');
    if (!layer) return;
    layer.classList.add('active');
    if (window.workscavePlayGlitchSfx) {
      window.workscavePlayGlitchSfx();
      setTimeout(() => window.workscavePlayGlitchSfx(), 140);
      setTimeout(() => window.workscavePlayGlitchSfx(), 300);
    }
    setTimeout(() => {
      layer.classList.remove('active');
    }, durationMs);
  }

  window.initWorkscaveIntroCity = function () {
    const host = document.getElementById('lock-city-host');
    if (!host) return;
    window.workscaveIntroCity = new HoloDotCityIntro(host);
  };

  window.workscaveTriggerGlitchCrossfade = triggerGlitchCrossfade;
  window.workscavePlayMatrixWelcome = playMatrixWelcome;
})();
