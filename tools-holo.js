/**
 * Juan Bungo's Workscave v6 — True WebGL Three.js 3D Hologram Girl + 8 Custom Animated 3D Tool Models
 * Features:
 *  - Free 360° Quaternion Trackball Rotation around the glowing Hologram Girl
 *  - 3 Avatar Modes: Quantum (Neon Cyan + Magenta Rim), Cyan Holo, and Vivid
 *  - 8 Custom Animated 3D WebGL Tool Models (Neural Brain Icosahedron, Code Prism, Terminal Cube,
 *    Spinning ITSM Torus Gear, Identity Octahedron, Docker Container Cluster, Dual Remote Screens,
 *    and Live Bouncing 3D Media Equalizer Bars)
 *  - Pulsing Phone Projection Beams + Floating 3D Labels + 100% English Telemetry Panel
 */

(function () {
  const TOOLS = window.WORKSCAVE_TOOLS_NODES || [];

  function createGlowTex(c1, c2) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, c1);
    g.addColorStop(0.65, c2);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  class QuantumToolsStage {
    constructor(hostEl, labelsEl) {
      this.host = hostEl;
      this.labelsEl = labelsEl;
      this.width = hostEl.clientWidth || 960;
      this.height = hostEl.clientHeight || 640;

      this.time = 0;
      this.autoOrbit = true;
      this.avatarMode = 'cyber'; // cyber | ai | vivid
      this.isDragging = false;
      this.dragMoved = false;
      this.lastX = 0;
      this.lastY = 0;
      this.velX = 0;
      this.velY = 0;

      this.hoveredTool = null;
      this.selectedTool = null;
      this.typeTimer = null;

      this.initScene();
      this.initPedestalAndAvatar();
      this.initToolModels();
      this.initParticles();
      this.initUI();
      this.initEvents();
      this.resize();
      this.lastFrame = performance.now();
      this.animate();
    }

    initScene() {
      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x030c18, 0.00095);

      this.camera = new THREE.PerspectiveCamera(42, this.width / this.height, 0.1, 1000);
      this.baseCamDist = 470;
      this.defaultZoom = 0.78; // Wide zoomed-out framing for avatar + all 8 orbiting pods
      this.zoom = 0.42;
      this.targetZoom = 0.48;
      this.deployProgress = 1.0;
      this.isHoloLoading = false;
      this.hasLoadedOnce = false;
      this.camera.position.set(0, 14, this.baseCamDist);
      this.camera.lookAt(0, 0, 0);

      this.renderer = createRenderer();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(this.width, this.height, false);
      this.renderer.setClearColor(0x030b15, 1);
      this.host.innerHTML = '';
      this.host.appendChild(this.renderer.domElement);

      this.scene.add(new THREE.AmbientLight(0xffffff, 1.5));
      const dLight = new THREE.DirectionalLight(0xffffff, 2);
      dLight.position.set(200, 320, 260);
      this.scene.add(dLight);
      const p1 = new THREE.PointLight(0x22d3ee, 2.6, 650);
      p1.position.set(160, 180, 180);
      this.scene.add(p1);
      const p2 = new THREE.PointLight(0xe879f9, 2.4, 650);
      p2.position.set(-180, -80, 140);
      this.scene.add(p2);

      this.stageRoot = new THREE.Group();
      this.scene.add(this.stageRoot);

      const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.22);
      const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.15);
      this.defaultQuat = new THREE.Quaternion().multiplyQuaternions(qPitch, qYaw).normalize();
      this.targetQuat = this.defaultQuat.clone();
      this.stageRoot.quaternion.copy(this.defaultQuat);

      this.raycaster = new THREE.Raycaster();
      this.pointerNDC = new THREE.Vector2();
      this.pickables = [];
    }

    initPedestalAndAvatar() {
      // Glowing Quantum Emitter Rings under her feet
      const rings = [
        { r: 175, tube: 1.4, color: 0x22d3ee, op: 0.45, y: -150 },
        { r: 132, tube: 1.2, color: 0xc084fc, op: 0.55, y: -150 },
        { r: 88,  tube: 1.8, color: 0x38bdf8, op: 0.85, y: -148 },
        { r: 54,  tube: 1.4, color: 0xe879f9, op: 0.85, y: -145 }
      ];
      this.pedRings = [];
      rings.forEach(sp => {
        const m = new THREE.Mesh(
          new THREE.TorusGeometry(sp.r, sp.tube, 10, 72),
          new THREE.MeshBasicMaterial({ color: sp.color, transparent: true, opacity: sp.op })
        );
        m.rotation.x = Math.PI / 2;
        m.position.y = sp.y;
        this.stageRoot.add(m);
        this.pedRings.push(m);
      });

      // Orbit guide rings
      const orbitGuide = new THREE.Mesh(
        new THREE.TorusGeometry(205, 0.8, 8, 84),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.22 })
      );
      orbitGuide.rotation.x = Math.PI / 2;
      orbitGuide.position.y = 14;
      this.stageRoot.add(orbitGuide);

      // Volumetric light cone
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(75, 115, 290, 32, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.09,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      cone.position.y = -4;
      this.stageRoot.add(cone);

      // Load animated talking & explaining avatar sprite sets (base64 CORS-free)
      const loader = new THREE.TextureLoader();
      const av = window.WORKSCAVE_AVATARS || {};
      this.avatarSets = {
        cyber: {
          idle: loader.load(av.cyberIdle || 'assets/holograms/holo-cyber-idle.png'),
          talk1: loader.load(av.cyberTalk1 || 'assets/holograms/holo-cyber-talk1.png'),
          talk2: loader.load(av.cyberTalk2 || 'assets/holograms/holo-cyber-talk2.png')
        },
        ai: {
          idle: loader.load(av.aiIdle || 'assets/holograms/holo-ai-idle.png'),
          talk1: loader.load(av.aiTalk1 || 'assets/holograms/holo-ai-talk1.png'),
          talk2: loader.load(av.aiTalk2 || 'assets/holograms/holo-ai-talk2.png')
        },
        vivid: {
          idle: loader.load(av.clean || 'assets/holograms/holo-girl-clean.png'),
          talk1: loader.load(av.clean || 'assets/holograms/holo-girl-clean.png'),
          talk2: loader.load(av.holo || 'assets/holograms/holo-girl-hologram.png')
        }
      };

      this.girlSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.avatarSets.cyber.idle,
        transparent: true,
        opacity: 0.98,
        depthWrite: false
      }));
      this.girlSprite.scale.set(228, 304, 1);
      this.girlSprite.position.set(0, -4, 0);
      this.stageRoot.add(this.girlSprite);

      // 3D Fresnel Hologram Girl (model.glb/obj/stl override or procedural rig)
      if (window.WorkscaveHoloGirl3D) {
        this.holoGirl = window.WorkscaveHoloGirl3D.create({
          parent: this.stageRoot,
          position: new THREE.Vector3(0, -156, 0),
          height: 304
        });
        if (this.holoGirl && this.girlSprite) this.girlSprite.visible = false;
      }

      // Glowing Phone Emitter Core
      this.phoneAnchor = new THREE.Vector3(46, 36, 18);
      const glowTex = createGlowTex('rgba(34,211,238,0.9)', 'rgba(232,121,249,0.4)');
      this.phoneGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      this.phoneGlow.scale.set(58, 58, 1);
      this.phoneGlow.position.copy(this.phoneAnchor);
      this.stageRoot.add(this.phoneGlow);
    }

    build3DToolMesh(tool) {
      const pod = new THREE.Group();
      const col = new THREE.Color(tool.accent || '#38bdf8');
      const wireMat = new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.9 });
      const solidMat = new THREE.MeshPhongMaterial({
        color: col,
        emissive: col.clone().multiplyScalar(0.35),
        transparent: true,
        opacity: 0.55,
        shininess: 100
      });

      // Invisible hit sphere for effortless raycast clicking
      const hitSphere = new THREE.Mesh(
        new THREE.SphereGeometry(32, 12, 12),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitSphere.userData = { tool };
      pod.add(hitSphere);
      this.pickables.push(hitSphere);

      // Outer spinning holographic gimbal ring
      const gimbal = new THREE.Mesh(
        new THREE.TorusGeometry(28, 1.0, 8, 36),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78 })
      );
      pod.add(gimbal);

      // Inner 3D Model Group
      const model = new THREE.Group();
      const mt = tool.modelType;
      let eqBars = null;

      if (mt === 'neuralBrain') {
        const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(18, 1), wireMat);
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(11, 0), solidMat);
        model.add(ico, core);
      } else if (mt === 'codePrism') {
        const outer = new THREE.Mesh(new THREE.BoxGeometry(24, 24, 24), wireMat);
        const inner = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 14), solidMat);
        inner.rotation.set(0.6, 0.8, 0.3);
        model.add(outer, inner);
      } else if (mt === 'terminalCube') {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(30, 20, 10), wireMat);
        const screen = new THREE.Mesh(new THREE.BoxGeometry(24, 14, 6), solidMat);
        model.add(frame, screen);
      } else if (mt === 'itsmGear') {
        const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(13, 3.2, 48, 8), solidMat);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(20, 1.2, 8, 28), wireMat);
        model.add(knot, ring);
      } else if (mt === 'identityPyramid') {
        const oct = new THREE.Mesh(new THREE.OctahedronGeometry(19, 0), wireMat);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(11, 0), solidMat);
        model.add(oct, core);
      } else if (mt === 'dockerStack') {
        const positions = [[-8, -7, 0], [8, -7, 0], [0, -7, 10], [-4, 7, 3], [6, 7, 3]];
        positions.forEach(([bx, by, bz], i) => {
          const cube = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), i % 2 === 0 ? solidMat : wireMat);
          cube.position.set(bx, by, bz);
          model.add(cube);
        });
      } else if (mt === 'remoteTunnel') {
        const m1 = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 2.5), solidMat);
        m1.position.set(-10, 5, -5);
        const m2 = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 2.5), wireMat);
        m2.position.set(10, -5, 5);
        const link = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 24, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        link.rotation.z = Math.PI / 3;
        model.add(m1, m2, link);
      } else {
        // Live Bouncing 3D Media Equalizer Bars
        eqBars = [];
        for (let b = 0; b < 4; b++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(5.5, 20, 5.5), solidMat);
          bar.position.set((b - 1.5) * 8.5, 0, 0);
          model.add(bar);
          eqBars.push(bar);
        }
      }

      pod.add(model);
      return { pod, model, gimbal, eqBars };
    }

    initToolModels() {
      this.toolObjs = [];
      this.labelElements = {};
      if (this.labelsEl) this.labelsEl.innerHTML = '';

      TOOLS.forEach((tool, idx) => {
        const built = this.build3DToolMesh(tool);
        this.stageRoot.add(built.pod);

        // Glowing beam line connecting her phone to this 3D tool pod
        const lineGeo = new THREE.BufferGeometry().setFromPoints([this.phoneAnchor.clone(), new THREE.Vector3()]);
        const lineMat = new THREE.LineBasicMaterial({ color: new THREE.Color(tool.accent), transparent: true, opacity: 0.42 });
        const beamLine = new THREE.Line(lineGeo, lineMat);
        this.stageRoot.add(beamLine);

        // Flying packet along beam
        const pkt = new THREE.Mesh(
          new THREE.SphereGeometry(2.4, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        this.stageRoot.add(pkt);

        this.toolObjs.push({ tool, idx, ...built, beamLine, pkt });

        if (this.labelsEl) {
          const badge = document.createElement('button');
          badge.className = 'holo-node-badge';
          badge.innerHTML = `<img src="${tool.icon}" alt="" /><span>${tool.shortLabel}</span>`;
          badge.style.borderColor = tool.accent;
          badge.addEventListener('click', (e) => {
            e.stopPropagation();
            this.selectTool(tool);
          });
          this.labelsEl.appendChild(badge);
          this.labelElements[tool.id] = badge;
        }
      });
    }

    initParticles() {
      const count = 90;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 30 + Math.random() * 220;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = -150 + Math.random() * 300;
        pos[i * 3 + 2] = Math.sin(a) * r;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.particles = new THREE.Points(geo, new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 3.0,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending
      }));
      this.stageRoot.add(this.particles);
    }

    startHoloLoading() {
      const overlay = document.getElementById('tools-holo-loader');
      const fill = document.getElementById('tools-holo-load-fill');
      const pctEl = document.getElementById('tools-holo-load-pct');
      const statusEl = document.getElementById('tools-holo-load-status');

      this.hasLoadedOnce = true;
      this.isHoloLoading = true;
      this.deployProgress = 0.08;
      this.zoom = 0.42;
      this.targetZoom = 0.48;
      this.targetQuat.copy(this.defaultQuat);
      this.resize();

      if (window.workscavePlayHoloBoot) window.workscavePlayHoloBoot();
      if (!overlay) {
        this.isHoloLoading = false;
        this.deployProgress = 1.0;
        this.targetZoom = this.defaultZoom;
        return;
      }

      overlay.classList.remove('done');
      overlay.classList.add('active');
      clearInterval(this._loadTimer);
      let pct = 0;
      this._loadTimer = setInterval(() => {
        pct = Math.min(100, pct + 6);
        if (fill) fill.style.width = pct + '%';
        if (pctEl) pctEl.textContent = pct + '%';
        if (statusEl) {
          if (pct < 38) statusEl.textContent = 'LINKING VOLUMETRIC AVATAR PROJECTOR...';
          else if (pct < 75) statusEl.textContent = 'SPAWNING 8 ORBITING 3D TOOL MODELS...';
          else if (pct < 100) statusEl.textContent = 'CALIBRATING WIDE-ANGLE FIELD...';
          else statusEl.textContent = 'TOOLS HOLOGRAM HUB ONLINE';
        }
        if (pct >= 70) {
          this.deployProgress = Math.min(0.55, 0.1 + ((pct - 70) / 30) * 0.45);
          this.targetZoom = 0.48 + ((pct - 70) / 30) * 0.14;
        }
        if (pct >= 100) {
          clearInterval(this._loadTimer);
          setTimeout(() => {
            overlay.classList.add('done');
            overlay.classList.remove('active');
            this.isHoloLoading = false;
            this.targetZoom = this.defaultZoom;
            if (window.workscavePlayHoloReady) window.workscavePlayHoloReady();
          }, 200);
        }
      }, 38);
    }

    initUI() {
      const chipsWrap = document.getElementById('tools-node-chips');
      if (chipsWrap) {
        chipsWrap.innerHTML = '';
        TOOLS.forEach(tool => {
          const btn = document.createElement('button');
          btn.className = 'chip';
          btn.dataset.toolId = tool.id;
          btn.innerHTML = `<img src="${tool.icon}" alt="" width="14" height="14" /> ${tool.shortLabel}`;
          btn.addEventListener('click', () => this.selectTool(tool));
          chipsWrap.appendChild(btn);
        });
      }

      const bindRot = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => {
          if (window.workscavePlayRotateTick) window.workscavePlayRotateTick();
          fn();
        });
      };
      bindRot('tools-tilt-up', () => this.rotateFree(0, -0.32));
      bindRot('tools-tilt-down', () => this.rotateFree(0, 0.32));
      bindRot('tools-rot-left', () => this.rotateFree(-0.38, 0));
      bindRot('tools-rot-right', () => this.rotateFree(0.38, 0));
      bindRot('tools-zoom-in', () => { this.targetZoom = Math.min(1.9, this.targetZoom + 0.14); });
      bindRot('tools-zoom-out', () => { this.targetZoom = Math.max(0.45, this.targetZoom - 0.14); });

      const styleBtn = document.getElementById('tools-style-btn');
      if (styleBtn) {
        styleBtn.addEventListener('click', () => {
          if (window.workscavePlayClick) window.workscavePlayClick();
          const order = ['cyber', 'ai', 'vivid'];
          const labels = { cyber: 'Avatar: Cyber Girl', ai: 'Avatar: Quantum AI', vivid: 'Avatar: Vivid' };
          this.avatarMode = order[(order.indexOf(this.avatarMode) + 1) % order.length];
          this.girlSprite.material.map = this.avatarSets[this.avatarMode].idle;
          this.girlSprite.material.needsUpdate = true;
          styleBtn.textContent = labels[this.avatarMode];
          if (window.workscaveSetGlobalAvatar) window.workscaveSetGlobalAvatar(this.avatarMode);
        });
      }

      const toolsColorBtn = document.getElementById('tools-color-btn');
      if (toolsColorBtn) {
        if (window.workscaveGetHoloColorLabel) toolsColorBtn.textContent = 'Color: ' + window.workscaveGetHoloColorLabel();
        toolsColorBtn.addEventListener('click', () => {
          if (window.workscavePlayClick) window.workscavePlayClick();
          const p = window.workscaveCycleHoloColor && window.workscaveCycleHoloColor();
          if (p) toolsColorBtn.textContent = 'Color: ' + p.label;
        });
      }

      const orbitBtn = document.getElementById('tools-orbit-btn');
      if (orbitBtn) {
        orbitBtn.addEventListener('click', () => {
          if (window.workscavePlayClick) window.workscavePlayClick();
          this.autoOrbit = !this.autoOrbit;
          orbitBtn.textContent = `Orbit: ${this.autoOrbit ? 'ON' : 'OFF'}`;
        });
      }

      const resetBtn = document.getElementById('tools-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (window.workscavePlayClick) window.workscavePlayClick();
          this.targetQuat.copy(this.defaultQuat);
          this.targetZoom = this.defaultZoom;
          this.closeScreen();
        });
      }

      const stgExp = document.getElementById('tool-stage-explain');
      if (stgExp) stgExp.addEventListener('click', () => {
        if (!this.selectedTool || !window.workscaveSpeakAI) return;
        const t = this.selectedTool;
        window.workscaveSpeakAI(`${t.name}. ${t.summary} Workflow uses: ${t.uses.join(' ')}`, true);
      });
      const stgStop = document.getElementById('tool-stage-stop');
      if (stgStop) stgStop.addEventListener('click', () => { if (window.workscaveStopAI) window.workscaveStopAI(); });
      const stgAv = document.getElementById('tool-stage-avatar-btn');
      if (stgAv) stgAv.addEventListener('click', () => {
        if (window.workscavePlayClick) window.workscavePlayClick();
        const order = ['cyber', 'ai', 'vivid'];
        const labels = { cyber: 'Avatar: Cyber Girl', ai: 'Avatar: Quantum AI', vivid: 'Avatar: Vivid' };
        this.avatarMode = order[(order.indexOf(this.avatarMode) + 1) % order.length];
        this.girlSprite.material.map = this.avatarSets[this.avatarMode].idle;
        this.girlSprite.material.needsUpdate = true;
        if (styleBtn) styleBtn.textContent = labels[this.avatarMode];
        if (window.workscaveSetGlobalAvatar) window.workscaveSetGlobalAvatar(this.avatarMode);
      });
    }

    initEvents() {
      window.addEventListener('resize', () => this.resize());
      if (typeof ResizeObserver !== 'undefined' && this.host) {
        this._ro = new ResizeObserver(() => this.resize());
        this._ro.observe(this.host);
      }
      const dom = this.renderer.domElement;

      dom.addEventListener('pointerdown', e => {
        dom.setPointerCapture(e.pointerId);
        this.isDragging = true;
        this.dragMoved = false;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.velX = 0;
        this.velY = 0;
      });

      dom.addEventListener('pointermove', e => {
        const rect = dom.getBoundingClientRect();
        this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        if (this.isDragging) {
          const dx = e.clientX - this.lastX;
          const dy = e.clientY - this.lastY;
          if (Math.hypot(dx, dy) > 3) this.dragMoved = true;
          const rx = dy * 0.0075;
          const ry = dx * 0.0075;
          this.rotateFree(ry, rx);
          this.velX = rx * 0.72;
          this.velY = ry * 0.72;
          this.lastX = e.clientX;
          this.lastY = e.clientY;
        } else {
          const hit = this.pickTool();
          if (hit !== this.hoveredTool) {
            this.hoveredTool = hit;
            dom.style.cursor = hit ? 'pointer' : 'grab';
            if (hit && window.workscavePlayHover) window.workscavePlayHover();
          }
        }
      });

      const endDrag = () => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (!this.dragMoved) {
          const hit = this.pickTool();
          if (hit) this.selectTool(hit);
        }
      };
      dom.addEventListener('pointerup', endDrag);
      dom.addEventListener('pointercancel', endDrag);

      dom.addEventListener('wheel', e => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        this.targetZoom = Math.max(0.45, Math.min(1.9, this.targetZoom + delta));
      }, { passive: false });
    }

    pickTool() {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.pickables, false);
      return hits.length ? hits[0].object.userData.tool : null;
    }

    rotateFree(yawDelta, pitchDelta) {
      const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawDelta);
      const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitchDelta);
      this.targetQuat.premultiply(qYaw).premultiply(qPitch).normalize();
    }

    resize() {
      const rect = this.host.getBoundingClientRect();
      this.width = Math.max(320, rect.width);
      this.height = Math.max(400, rect.height);
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(this.width, this.height, false);
    }

    selectTool(tool) {
      this.selectedTool = tool;
      if (window.workscavePlayHoloOpen) window.workscavePlayHoloOpen();
      if (window.workscaveSpeakAI) {
        const explanation = `${tool.name}. ${tool.summary} Primary workflow use: ${tool.uses[0]}`;
        window.workscaveSpeakAI(explanation);
      }

      document.querySelectorAll('#tools-node-chips .chip').forEach(c => {
        c.classList.toggle('active', c.dataset.toolId === tool.id);
      });
      Object.entries(this.labelElements).forEach(([id, el]) => {
        el.classList.toggle('active', id === tool.id);
      });

      const logo = document.getElementById('tool-scr-logo');
      const title = document.getElementById('tool-scr-title');
      const cat = document.getElementById('tool-scr-cat');
      const stack = document.getElementById('tool-scr-stack');
      const body = document.getElementById('tool-scr-body');

      if (logo) logo.src = tool.icon;
      if (title) title.textContent = tool.name;
      if (cat) cat.textContent = tool.category;
      if (stack) stack.textContent = tool.stack;
      if (window.workscaveWindowMgr) window.workscaveWindowMgr.open('tool', tool);

      if (body) {
        clearInterval(this.typeTimer);
        const headerLine = `>> PHONE PROJECTION LINKED // ${tool.category}`;
        const metricsHtml = Object.entries(tool.metrics).map(([k, v]) => `
          <div class="metric-row">
            <div class="metric-head"><span>${k}</span><span>${v}%</span></div>
            <div class="metric-track"><div class="metric-fill" style="width:${v}%; background:${tool.accent}"></div></div>
          </div>
        `).join('');

        body.innerHTML = `
          <div class="holo-stream-line" id="tool-type-target"></div>
          <p class="tool-summary">${tool.summary}</p>
          <div class="holo-sec-title">WORKFLOW USES</div>
          <ul class="holo-list">${tool.uses.map(u => `<li>${u}</li>`).join('')}</ul>
          <div class="holo-sec-title">ESSENTIAL COMMANDS &amp; SHORTCUTS</div>
          <ul class="holo-cmd-list">${tool.shortcuts.map(s => {
            const safe = String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
            return `<li class="holo-cmd-item"><code>${s}</code><button class="cmd-copy-btn" data-cmd="${safe}">Copy</button></li>`;
          }).join('')}</ul>
          <div class="holo-sec-title">TOOL TELEMETRY</div>
          ${metricsHtml}
          <button class="btn holo-launch-btn" id="tool-send-analyzer">Test Workflow in Ticket Analyzer →</button>
        `;

        const expBtn = document.getElementById('tool-explain-btn');
        if (expBtn) expBtn.addEventListener('click', () => {
          if (window.workscaveSpeakAI) {
            const fullText = `${tool.name}. ${tool.summary} Workflow uses: ${tool.uses.join(' ')}`;
            window.workscaveSpeakAI(fullText, true);
          }
        });
        const stpBtn = document.getElementById('tool-stop-voice-btn');
        if (stpBtn) stpBtn.addEventListener('click', () => {
          if (window.workscaveStopAI) window.workscaveStopAI();
        });

        const launch = document.getElementById('tool-send-analyzer');
        body.querySelectorAll('.cmd-copy-btn').forEach(btn => {
          btn.addEventListener('click', () => { if (window.workscaveCopyCmd) window.workscaveCopyCmd(btn, btn.dataset.cmd); });
        });
        if (launch) launch.addEventListener('click', () => {
          this.closeScreen();
          if (window.workscaveLaunchTicket) window.workscaveLaunchTicket(tool.sampleTicket);
        });

        const target = document.getElementById('tool-type-target');
        if (target) {
          let i = 0;
          this.typeTimer = setInterval(() => {
            i += 3;
            target.textContent = headerLine.slice(0, i);
            if (i >= headerLine.length) clearInterval(this.typeTimer);
          }, 16);
        }
      }
    }

    closeScreen() {
      this.selectedTool = null;
      if (window.workscaveWindowMgr) window.workscaveWindowMgr.close('tool', true);
      document.querySelectorAll('#tools-node-chips .chip').forEach(c => c.classList.remove('active'));
      Object.values(this.labelElements).forEach(el => el.classList.remove('active'));
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this.time += dt;
      this.frameCount = (this.frameCount || 0) + 1;

      if (this.holoGirl && this.holoGirl.update) this.holoGirl.update(dt, this.time);
      if (!this.isDragging && (Math.abs(this.velX) > 0.0001 || Math.abs(this.velY) > 0.0001)) {
        this.rotateFree(this.velY, this.velX);
        this.velX *= 0.91;
        this.velY *= 0.91;
      }

      const smooth = 1 - Math.exp(-9 * dt);
      this.stageRoot.quaternion.slerp(this.targetQuat, smooth);
      this.zoom += (this.targetZoom - this.zoom) * smooth;
      this.camera.position.set(0, 14, this.baseCamDist / this.zoom);
      this.camera.lookAt(0, 4, 0);

      // Animated talking & explaining hologram girl sprite loop
      if (this.girlSprite && this.avatarSets) {
        const speaking = !!window.workscaveIsSpeaking;
        const set = this.avatarSets[this.avatarMode] || this.avatarSets.cyber;
        let nextTex = set.idle;
        if (speaking) {
          const frame = Math.floor(this.time * 4.4) % 3;
          nextTex = frame === 0 ? set.talk1 : (frame === 1 ? set.talk2 : set.talk1);
        } else {
          nextTex = set.idle;
        }
        if (this.girlSprite.material.map !== nextTex) {
          this.girlSprite.material.map = nextTex;
          this.girlSprite.material.needsUpdate = true;
        }
        const bobSpeed = speaking ? 4.0 : 2.0;
        const bobAmp = speaking ? 9 : 6;
        this.girlSprite.position.y = -4 + Math.sin(this.time * bobSpeed) * bobAmp;
        const sc = speaking ? (1 + Math.sin(this.time * 8.5) * 0.028) : 1.0;
        this.girlSprite.scale.set(228 * sc, 304 * sc, 1);
      }
      this.pedRings.forEach((r, idx) => {
        r.rotation.z = this.time * (idx % 2 === 0 ? 0.5 : -0.7);
      });

      // Animate 8 orbiting 3D tool models + beams + labels
      const vec = new THREE.Vector3();
      this.toolObjs.forEach(obj => {
        const baseRad = (obj.tool.angleDeg * Math.PI) / 180 + (this.autoOrbit ? this.time * 0.3 : 0);
        const rx = obj.tool.radiusX || 210;
        const ox = Math.cos(baseRad) * rx;
        const oz = Math.sin(baseRad) * rx;
        const oy = Math.sin(baseRad * 2 + obj.idx) * 44 + 14;
        obj.pod.position.set(ox, oy, oz);

        // Spin each 3D model + gimbal ring
        obj.model.rotation.y = this.time * 1.45 + obj.idx;
        obj.model.rotation.x = 0.35 + Math.sin(this.time * 1.1 + obj.idx) * 0.25;
        obj.gimbal.rotation.x = this.time * 0.9 + obj.idx;
        obj.gimbal.rotation.y = this.time * 1.1;

        if (obj.eqBars) {
          obj.eqBars.forEach((bar, bIdx) => {
            bar.scale.y = 0.35 + Math.abs(Math.sin(this.time * 4.5 + bIdx * 1.1)) * 1.15;
          });
        }

        const isSel = this.selectedTool && this.selectedTool.id === obj.tool.id;
        const isHov = this.hoveredTool && this.hoveredTool.id === obj.tool.id;
        if (!this.isHoloLoading) { this.deployProgress = Math.min(1, this.deployProgress + dt * 1.1); }
        const sc = (isSel ? 1.24 : (isHov ? 1.15 : 1.0)) * Math.max(0.08, this.deployProgress);
        obj.pod.scale.setScalar(sc);

        // Update phone-to-tool beam line
        const posAttr = obj.beamLine.geometry.attributes.position;
        posAttr.setXYZ(0, this.phoneAnchor.x, this.phoneAnchor.y, this.phoneAnchor.z);
        posAttr.setXYZ(1, ox, oy, oz);
        posAttr.needsUpdate = true;

        // Move packet along beam
        const t = (this.time * 0.72 + obj.idx * 0.19) % 1;
        obj.pkt.position.lerpVectors(this.phoneAnchor, obj.pod.position, t);

        // Project HTML label
        const badge = this.labelElements[obj.tool.id];
        if (badge) {
          vec.set(ox, oy - 34, oz);
          vec.applyMatrix4(this.stageRoot.matrixWorld);
          vec.project(this.camera);
          if (vec.z > 1) {
            badge.style.display = 'none';
          } else {
            badge.style.display = 'inline-flex';
            badge.style.left = `${(vec.x * 0.5 + 0.5) * this.width}px`;
            badge.style.top = `${(-vec.y * 0.5 + 0.5) * this.height}px`;
            badge.style.zIndex = Math.round((1 - vec.z) * 100);
          }
        }
      });

      // Float particles upward
      if (this.particles) {
        const pos = this.particles.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) + 22 * dt;
          if (y > 155) y = -150;
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }

      const view = document.getElementById('view-tools');
      if (view && view.classList.contains('active')) {
        try {
          this.renderer.render(this.scene, this.camera);
        } catch (err) {
          if (!this.renderFailed) {
            this.renderFailed = true;
            showEngineFailure(this.host, 'TOOLS HOLOGRAM', err);
          }
        }
      }
    }
  }

  function createRenderer() {
    try {
      return new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      console.warn('[WorkscaveHolo] high-performance WebGL renderer failed, retrying default:', err);
      return new THREE.WebGLRenderer({ antialias: true, alpha: true });
    }
  }

  function webglSupported() {
    try {
      const probe = document.createElement('canvas');
      return !!(probe.getContext('webgl2') || probe.getContext('webgl') || probe.getContext('experimental-webgl'));
    } catch (err) {
      return false;
    }
  }

  function showEngineFailure(host, title, err) {
    const msg = err && err.message ? err.message : String(err);
    const webgl = webglSupported();
    window.workscaveHoloError = { engine: title, message: msg, webgl: webgl };
    console.error('[WorkscaveHolo] ' + title + ' failed:', err);
    host.innerHTML = '<div style="padding:36px;color:#f87171;font-family:Consolas,monospace;line-height:1.8;">'
      + '<div style="color:#38bdf8;font-size:15px;letter-spacing:2px;">' + title + ' &mdash; 3D RENDER UNAVAILABLE</div>'
      + '<div style="margin-top:12px;">' + (webgl
        ? 'WebGL context failed to start: ' + msg
        : 'WebGL is disabled or unavailable in this browser: ' + msg) + '</div>'
      + '<div style="margin-top:14px;color:#94a3b8;">FIX: open chrome://settings/system, turn ON "Use graphics acceleration when available", relaunch the browser, then hard-reload (Ctrl+Shift+R). If it persists, update your GPU drivers or try another browser.</div>'
      + '</div>';
  }

  function mountDiagChip(host, label, getInstance) {
    if (host.querySelector('.holo-diag-chip')) return;
    const chip = document.createElement('div');
    chip.className = 'holo-diag-chip';
    chip.style.cssText = 'position:absolute;left:10px;bottom:10px;z-index:30;font:10px/1.5 Consolas,monospace;color:#7dd3fc;background:rgba(3,12,23,0.72);border:1px solid rgba(56,189,248,0.35);border-radius:6px;padding:4px 8px;pointer-events:none;white-space:pre;';
    host.appendChild(chip);
    setInterval(function () {
      const inst = getInstance();
      const three = (typeof THREE !== 'undefined' && THREE.REVISION) ? 'THREE r' + THREE.REVISION : 'THREE: MISSING';
      const gl = webglSupported() ? 'WEBGL: OK' : 'WEBGL: MISSING';
      const frames = inst ? (inst.frameCount || 0) : 0;
      const loop = inst ? (frames > 0 ? 'LOOP: OK' : 'LOOP: NOT TICKING') : 'ENGINE: NOT BUILT';
      chip.textContent = label + ' 3D DIAG | ' + three + ' | ' + gl + ' | ' + loop + ' | frames:' + frames;
    }, 1000);
  }

  window.initWorkscaveToolsHolo = function () {
    const host = document.getElementById('tools-holo-host');
    const labels = document.getElementById('tools-holo-labels');
    if (!host) return;
    if (typeof THREE === 'undefined') {
      host.innerHTML = '<div style="padding:40px;color:#38bdf8;font-family:Consolas,monospace;">Three.js WebGL CDN could not load offline. Please connect to the internet and refresh.</div>';
      return;
    }
    try {
      window.workscaveToolsHoloInstance = new QuantumToolsStage(host, labels);
      mountDiagChip(host, 'TOOLS', function () { return window.workscaveToolsHoloInstance; });
    } catch (err) {
      showEngineFailure(host, 'TOOLS HOLOGRAM', err);
    }
  };
})();
