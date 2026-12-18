/**
 * Juan Bungo's Workscave v9 — True WebGL Three.js 360° Isometric Quantum Metropolis + 8 Bundled Building PNGs
 * Upgrades in v8:
 *  - 8 Distinct Multi-Part 3D Architectural Hologram Building Styles matching os-data.js:
 *    citadel, twinSpire, radarTower, hexagon, monolith, serverVault, nexus, steppedPyramid
 *  - 512x512 crisp procedural cyber-glass lit window textures + neon edge mullions
 *  - Animated rooftop satellite dishes, floating octahedron crystals, energy shield domes,
 *    glowing skybridges, orbiting hologram data screens, & stacked server rack blades
 *  - Centered Full Window-Size Screen Bar (Minimize / Maximize / Popout New Window / Close)
 *  - True Unrestricted 360° Quaternion Trackball Rotation + Fullscreen Theater Mode
 */

(function () {
  const NODES = window.WORKSCAVE_HOLO_NODES || [];

  function escapeAttr(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function createBuildingWindowTexture(accentHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#0c2c46');
    bg.addColorStop(0.5, '#051628');
    bg.addColorStop(1, '#0a233d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);

    const cols = 10;
    const rows = 30;
    const cw = 256 / cols;
    const rh = 512 / rows;

    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r % 6 === 0 ? accentHex : 'rgba(34, 211, 238, 0.24)';
      ctx.globalAlpha = r % 6 === 0 ? 0.52 : 1.0;
      ctx.fillRect(0, r * rh, 256, r % 6 === 0 ? 2.2 : 1.2);

      for (let col = 0; col < cols; col++) {
        const hash = Math.sin(r * 23.17 + col * 11.31) * 43758.5453;
        const frac = hash - Math.floor(hash);
        if (frac > 0.30) {
          const isHot = frac > 0.88;
          ctx.fillStyle = isHot ? '#ffffff' : (frac > 0.68 ? accentHex : (frac > 0.52 ? '#e879f9' : 'rgba(56, 189, 248, 0.78)'));
          ctx.globalAlpha = isHot ? 0.94 : (0.32 + frac * 0.52);
          ctx.fillRect(col * cw + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
    }
    ctx.globalAlpha = 1.0;

    // Bright edge mullions + subtle vertical data conduits
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 508);
    ctx.fillStyle = 'rgba(232, 121, 249, 0.45)';
    ctx.fillRect(126, 0, 4, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createServerRackTexture(accentHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#041222';
    ctx.fillRect(0, 0, 256, 256);

    for (let r = 0; r < 16; r++) {
      const y = r * 16;
      ctx.fillStyle = '#0b2238';
      ctx.fillRect(8, y + 2, 240, 12);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1;
      ctx.strokeRect(8, y + 2, 240, 12);
      for (let i = 0; i < 12; i++) {
        const h = Math.sin(r * 9.3 + i * 4.7) * 43758.54;
        const f = h - Math.floor(h);
        if (f > 0.35) {
          ctx.fillStyle = f > 0.8 ? '#e879f9' : (f > 0.55 ? accentHex : '#34d399');
          ctx.fillRect(16 + i * 18, y + 5, 10, 6);
        }
      }
    }
    return new THREE.CanvasTexture(c);
  }

  function createHoloPanelTexture(accentHex) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 100;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(10, 40, 66, 0.72)';
    ctx.fillRect(0, 0, 160, 100);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 156, 96);
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 72); ctx.lineTo(42, 48); ctx.lineTo(74, 58); ctx.lineTo(108, 28); ctx.lineTo(144, 42);
    ctx.stroke();
    ctx.fillStyle = accentHex;
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(14, 14 + i * 7, 36 + (i % 3) * 18, 3);
    }
    return new THREE.CanvasTexture(c);
  }

  function createGlowTexture(color1, color2) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, color1);
    g.addColorStop(0.6, color2);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  class Quantum3DHoloCity {
    constructor(hostEl, labelsEl) {
      this.host = hostEl;
      this.labelsEl = labelsEl;
      this.width = hostEl.clientWidth || 1080;
      this.height = hostEl.clientHeight || 720;

      this.time = 0;
      this.riseProgress = 0;
      this.autoOrbit = true;
      this.showCenterGirl = true;
      this.avatarMode = 'cyber'; // cyber | ai | vivid
      this.glitchMode = 'AUTO';
      this.glitchBurst = 0;
      this.nextGlitchAt = 2.6;

      this.isDragging = false;
      this.isPanning = false;
      this.dragMoved = false;
      this.lastX = 0;
      this.lastY = 0;
      this.velX = 0;
      this.velY = 0;
      this.keys = {};

      this.hoveredNode = null;
      this.selectedNode = null;
      this.activeTab = 'overview';
      this.compareId = 'macbook';
      this.typeTimer = null;

      this.initScene();
      this.initPlatform();
      this.initCenterCoreAndGirl();
      this.initAmbientCity();
      this.initHeroTowers();
      this.initTraffic();
      this.initDataBridges();
      this.initParticles();
      this.initUI();
      this.initEvents();
      this.resize();
      this.lastFrame = performance.now();
      this.animate();
    }

    initScene() {
      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x030c17, 0.00072);

      this.camera = new THREE.PerspectiveCamera(42, this.width / this.height, 1, 3200);
      this.baseCamDist = 560;
      this.defaultZoom = 0.72; // Wide zoomed-out panoramic framing
      this.zoom = 0.36;
      this.targetZoom = 0.42;
      this.isHoloLoading = false;
      this.panX = 0;
      this.panY = 26;
      this.targetPanX = 0;
      this.targetPanY = 26;
      this.camera.position.set(0, 0, this.baseCamDist);

      this.renderer = createRenderer();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(this.width, this.height, false);
      this.renderer.setClearColor(0x030b15, 1);
      this.host.innerHTML = '';
      this.host.appendChild(this.renderer.domElement);

      this.scene.add(new THREE.AmbientLight(0x7dd3fc, 0.92));

      const dirLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
      dirLight.position.set(240, 420, 280);
      this.scene.add(dirLight);

      const magLight = new THREE.PointLight(0xe879f9, 2.4, 820);
      magLight.position.set(-240, 200, -200);
      this.scene.add(magLight);

      const coreLight = new THREE.PointLight(0x22d3ee, 3.2, 580);
      coreLight.position.set(0, 130, 0);
      this.scene.add(coreLight);

      this.cityRoot = new THREE.Group();
      this.scene.add(this.cityRoot);

      const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.52);
      const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.60);
      this.defaultQuat = new THREE.Quaternion().multiplyQuaternions(qPitch, qYaw).normalize();
      this.targetQuat = this.defaultQuat.clone();
      this.cityRoot.quaternion.copy(this.defaultQuat);

      this.raycaster = new THREE.Raycaster();
      this.pointerNDC = new THREE.Vector2();
      this.pickables = [];
    }

    initPlatform() {
      const platGroup = new THREE.Group();

      const discGeo = new THREE.CylinderGeometry(356, 374, 12, 80);
      const discMat = new THREE.MeshPhongMaterial({
        color: 0x051525,
        emissive: 0x041a30,
        specular: 0x22d3ee,
        shininess: 85,
        transparent: true,
        opacity: 0.94
      });
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.position.y = -6;
      platGroup.add(disc);

      const ringSpecs = [
        { r: 360, tube: 2.0, color: 0x22d3ee, op: 0.85 },
        { r: 340, tube: 1.2, color: 0xe879f9, op: 0.7 },
        { r: 294, tube: 1.5, color: 0x38bdf8, op: 0.58 },
        { r: 224, tube: 1.5, color: 0x22d3ee, op: 0.64 },
        { r: 146, tube: 1.6, color: 0xc084fc, op: 0.72 },
        { r: 82,  tube: 2.2, color: 0x22d3ee, op: 0.92 }
      ];
      this.platformRings = [];
      ringSpecs.forEach(sp => {
        const mesh = new THREE.Mesh(
          new THREE.TorusGeometry(sp.r, sp.tube, 10, 96),
          new THREE.MeshBasicMaterial({ color: sp.color, transparent: true, opacity: sp.op })
        );
        mesh.rotation.x = Math.PI / 2;
        mesh.position.y = 1.2;
        platGroup.add(mesh);
        this.platformRings.push(mesh);
      });

      const aveMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.30 });
      for (let i = 0; i < 4; i++) {
        const ave = new THREE.Mesh(new THREE.PlaneGeometry(690, 12), aveMat);
        ave.rotation.x = -Math.PI / 2;
        ave.rotation.z = (i * Math.PI) / 4;
        ave.position.y = 0.6;
        platGroup.add(ave);
      }

      const grid = new THREE.GridHelper(640, 28, 0x22d3ee, 0x0c2d48);
      grid.position.y = 0.4;
      grid.material.transparent = true;
      grid.material.opacity = 0.28;
      platGroup.add(grid);

      this.cityRoot.add(platGroup);
    }

    initCenterCoreAndGirl() {
      this.centerGroup = new THREE.Group();

      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(46, 58, 14, 36),
        new THREE.MeshPhongMaterial({ color: 0x0a253d, emissive: 0x0e3d59, shininess: 90, transparent: true, opacity: 0.92 })
      );
      ped.position.y = 7;
      this.centerGroup.add(ped);

      this.centerGyros = [];
      [
        { r: 62, color: 0x22d3ee, y: 18 },
        { r: 44, color: 0xe879f9, y: 38 }
      ].forEach(g => {
        const m = new THREE.Mesh(
          new THREE.TorusGeometry(g.r, 1.5, 12, 64),
          new THREE.MeshBasicMaterial({ color: g.color, transparent: true, opacity: 0.88 })
        );
        m.rotation.x = Math.PI / 2;
        m.position.y = g.y;
        this.centerGroup.add(m);
        this.centerGyros.push(m);
      });

      this.centerBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(30, 50, 224, 32, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee, transparent: true, opacity: 0.14,
          side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
        })
      );
      this.centerBeam.position.y = 114;
      this.centerGroup.add(this.centerBeam);

      const texLoader = new THREE.TextureLoader();
      const av = window.WORKSCAVE_AVATARS || {};
      this.avatarSets = {
        cyber: {
          idle: texLoader.load(av.cyberIdle || 'assets/holograms/holo-cyber-idle.png'),
          talk1: texLoader.load(av.cyberTalk1 || 'assets/holograms/holo-cyber-talk1.png'),
          talk2: texLoader.load(av.cyberTalk2 || 'assets/holograms/holo-cyber-talk2.png')
        },
        ai: {
          idle: texLoader.load(av.aiIdle || 'assets/holograms/holo-ai-idle.png'),
          talk1: texLoader.load(av.aiTalk1 || 'assets/holograms/holo-ai-talk1.png'),
          talk2: texLoader.load(av.aiTalk2 || 'assets/holograms/holo-ai-talk2.png')
        },
        vivid: {
          idle: texLoader.load(av.clean || 'assets/holograms/holo-girl-clean.png'),
          talk1: texLoader.load(av.clean || 'assets/holograms/holo-girl-clean.png'),
          talk2: texLoader.load(av.holo || 'assets/holograms/holo-girl-hologram.png')
        }
      };

      const girlMat = new THREE.SpriteMaterial({
        map: this.avatarSets.cyber.idle,
        transparent: true,
        opacity: 0.98,
        depthWrite: false
      });
      this.centerGirlSprite = new THREE.Sprite(girlMat);
      this.centerGirlSprite.scale.set(162, 216, 1);
      this.centerGirlSprite.position.set(0, 122, 0);
      this.centerGroup.add(this.centerGirlSprite);

      const auraSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(34,211,238,0.85)', 'rgba(192,132,252,0.35)'),
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      auraSprite.scale.set(185, 185, 1);
      auraSprite.position.set(0, 96, 0);
      this.centerGroup.add(auraSprite);

      this.cityRoot.add(this.centerGroup);

      // 3D Fresnel Hologram Girl (model.glb/obj/stl override or procedural rig)
      if (window.WorkscaveHoloGirl3D) {
        this.holoGirl = window.WorkscaveHoloGirl3D.create({
          parent: this.centerGroup,
          position: new THREE.Vector3(0, 14, 0),
          height: 216
        });
        if (this.holoGirl && this.centerGirlSprite) this.centerGirlSprite.visible = false;
      }
    }

    initAmbientCity() {
      this.ambientBuildings = [];
      const winTex = createBuildingWindowTexture('#38bdf8');
      const ambMat = new THREE.MeshPhongMaterial({
        map: winTex, color: 0x38bdf8, emissive: 0x0a2e4a, transparent: true, opacity: 0.68
      });
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });

      const rings = [
        { r: 152, count: 16, hMin: 34, hMax: 84, w: 21 },
        { r: 248, count: 20, hMin: 24, hMax: 72, w: 21 },
        { r: 312, count: 16, hMin: 18, hMax: 50, w: 19 }
      ];
      let seed = 2026;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      rings.forEach(rg => {
        for (let i = 0; i < rg.count; i++) {
          const ang = (i / rg.count) * Math.PI * 2 + (rand() - 0.5) * 0.14;
          const x = Math.cos(ang) * (rg.r + (rand() - 0.5) * 14);
          const z = Math.sin(ang) * (rg.r + (rand() - 0.5) * 14);
          let collide = false;
          for (const n of NODES) {
            if (Math.hypot(x - n.x, z - n.z) < 56) { collide = true; break; }
          }
          if (collide) continue;

          const w = rg.w + rand() * 9;
          const d = rg.w + rand() * 9;
          const h = rg.hMin + rand() * (rg.hMax - rg.hMin);
          const geo = rand() > 0.72
            ? new THREE.CylinderGeometry(w * 0.42, w * 0.52, h, 8)
            : new THREE.BoxGeometry(w, h, d);
          const mesh = new THREE.Mesh(geo, ambMat);
          mesh.position.set(x, h * 0.5, z);

          const edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(geo),
            new THREE.LineBasicMaterial({ color: rand() > 0.62 ? 0xe879f9 : 0x22d3ee, transparent: true, opacity: 0.4 })
          );
          mesh.add(edges);

          if (rand() > 0.55) {
            const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 3, d * 0.55), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.65 }));
            cap.position.y = h * 0.5 + 1.5;
            mesh.add(cap);
            if (rand() > 0.5) {
              const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 14, 6), beaconMat);
              ant.position.y = h * 0.5 + 8.5;
              mesh.add(ant);
            }
          }

          this.cityRoot.add(mesh);
          this.ambientBuildings.push({ mesh, baseH: h, phase: rand() * Math.PI * 2 });
        }
      });
    }

    buildArchitecturalTower(node, accentColor, winTex) {
      const group = new THREE.Group();
      const matList = [];
      const animated = { gyros: [], dishes: null, shield: null, crystal: null, orbitingPanels: [], pulseWaves: [] };

      const addPick = (mesh) => {
        mesh.userData = { node };
        group.add(mesh);
        this.pickables.push(mesh);
        return mesh;
      };
      const glassMat = (op = 0.88) => {
        const m = new THREE.MeshPhongMaterial({
          map: winTex, color: 0xffffff,
          emissive: accentColor.clone().multiplyScalar(0.38),
          shininess: 110, transparent: true, opacity: op
        });
        matList.push(m);
        return m;
      };
      const accentSolidMat = (op = 0.56) => {
        const m = new THREE.MeshPhongMaterial({
          color: accentColor,
          emissive: accentColor.clone().multiplyScalar(0.36),
          shininess: 100, transparent: true, opacity: op
        });
        matList.push(m);
        return m;
      };
      const edgeLine = (geo, colorHex = accentColor, op = 0.92) =>
        new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: op }));
      const magentaMat = new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.88 });
      const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9 });

      const w = node.w, d = node.d, h = node.h;
      const st = node.style || 'citadel';
      let topY = h;

      if (st === 'twinSpire') {
        // Twin curved-feel glass towers linked by 3 glowing skybridges
        const baseG = new THREE.CylinderGeometry(w * 0.78, w * 0.88, 12, 16);
        const base = addPick(new THREE.Mesh(baseG, accentSolidMat(0.62)));
        base.position.y = 6;
        base.add(edgeLine(baseG));

        [-1, 1].forEach(side => {
          const sx = side * (w * 0.34);
          const sH = h * (side === 1 ? 0.92 : 0.82);
          const g1 = new THREE.BoxGeometry(w * 0.42, sH * 0.72, d * 0.54);
          const t1 = addPick(new THREE.Mesh(g1, glassMat(0.9)));
          t1.position.set(sx, 12 + sH * 0.36, 0);
          t1.add(edgeLine(g1));

          const g2 = new THREE.BoxGeometry(w * 0.32, sH * 0.24, d * 0.4);
          const t2 = addPick(new THREE.Mesh(g2, accentSolidMat(0.65)));
          t2.position.set(sx, 12 + sH * 0.84, 0);
          t2.rotation.y = side * 0.12;
          t2.add(edgeLine(g2, 0xe0f2fe));

          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.0, 38, 8), cyanGlowMat);
          ant.position.set(sx, 12 + sH + 19, 0);
          group.add(ant);
        });

        // 3 illuminated skybridges linking both towers
        [0.34, 0.52, 0.68].forEach((frac, i) => {
          const brG = new THREE.BoxGeometry(w * 0.58, 5.5, d * 0.24);
          const br = new THREE.Mesh(brG, i === 1 ? magentaMat : cyanGlowMat);
          br.position.set(0, h * frac, 0);
          group.add(br);
        });

        const ring = new THREE.Mesh(new THREE.TorusGeometry(w * 0.86, 1.3, 8, 48), magentaMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = h * 0.64;
        group.add(ring);
        animated.gyros.push(ring);
        topY = h + 46;

      } else if (st === 'radarTower') {
        // Cylindrical comms tower + spiral conduits + 4 rotating holographic satellite dishes
        const baseG = new THREE.CylinderGeometry(w * 0.72, w * 0.84, 14, 8);
        const base = addPick(new THREE.Mesh(baseG, accentSolidMat(0.6)));
        base.position.y = 7;
        base.add(edgeLine(baseG));

        const cylG = new THREE.CylinderGeometry(w * 0.30, w * 0.44, h * 0.78, 16);
        const cyl = addPick(new THREE.Mesh(cylG, glassMat(0.9)));
        cyl.position.y = 14 + h * 0.39;
        cyl.add(edgeLine(cylG));

        // Glowing deck collars
        [0.42, 0.72, 0.86].forEach((frac, i) => {
          const colM = new THREE.Mesh(
            new THREE.CylinderGeometry(w * (0.50 - i * 0.04), w * (0.48 - i * 0.04), 5, 20),
            i === 1 ? magentaMat : cyanGlowMat
          );
          colM.position.y = h * frac;
          group.add(colM);
        });

        // Rotating 4-dish radar array crown
        const dishHub = new THREE.Group();
        dishHub.position.y = h * 0.94;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.0, 42, 10), cyanGlowMat);
        mast.position.y = 21;
        dishHub.add(mast);

        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2;
          const dArm = new THREE.Group();
          dArm.rotation.y = ang;
          const dishGeo = new THREE.ConeGeometry(13, 8, 14, 1, true);
          const dish = new THREE.Mesh(
            dishGeo,
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x22d3ee : 0xe879f9, wireframe: true, side: THREE.DoubleSide })
          );
          dish.position.set(22, 10 + (i % 2) * 8, 0);
          dish.rotation.z = Math.PI * 0.65;
          dArm.add(dish);
          dishHub.add(dArm);
        }
        group.add(dishHub);
        animated.dishes = dishHub;

        // Expanding radar signal wave rings
        for (let i = 0; i < 2; i++) {
          const wave = new THREE.Mesh(
            new THREE.TorusGeometry(24, 1.0, 8, 36),
            new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.72 })
          );
          wave.rotation.x = Math.PI / 2;
          wave.position.y = h + 28;
          group.add(wave);
          animated.pulseWaves.push({ mesh: wave, phase: i * 0.5 });
        }

        // Upward vertical comms beam
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(3.5, 10, 68, 14, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.25, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        beam.position.y = h + 52;
        group.add(beam);
        topY = h + 56;

      } else if (st === 'hexagon') {
        // Armored Hexagonal Cybersecurity Fortress enclosed in glowing geodesic energy shield dome
        const baseG = new THREE.CylinderGeometry(w * 0.85, w * 0.96, 14, 6);
        const base = addPick(new THREE.Mesh(baseG, accentSolidMat(0.66)));
        base.position.y = 7;
        base.add(edgeLine(baseG, 0xe879f9));

        const midG = new THREE.CylinderGeometry(w * 0.52, w * 0.66, h * 0.58, 6);
        const mid = addPick(new THREE.Mesh(midG, glassMat(0.92)));
        mid.position.y = 14 + h * 0.29;
        mid.add(edgeLine(midG, accentColor));

        const topG = new THREE.CylinderGeometry(w * 0.36, w * 0.48, h * 0.28, 6);
        const top = addPick(new THREE.Mesh(topG, accentSolidMat(0.7)));
        top.position.y = 14 + h * 0.72;
        top.add(edgeLine(topG, 0xe0f2fe));

        // 6 heavy corner armor buttresses
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const fin = new THREE.Mesh(new THREE.BoxGeometry(6, h * 0.42, 9), magentaMat);
          fin.position.set(Math.cos(ang) * w * 0.64, h * 0.28, Math.sin(ang) * w * 0.64);
          fin.rotation.y = -ang;
          group.add(fin);
        }

        // Translucent Geodesic Energy Shield Dome enclosing upper vault!
        const shield = new THREE.Mesh(
          new THREE.IcosahedronGeometry(w * 0.96, 1),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.42 })
        );
        shield.position.y = h * 0.58;
        group.add(shield);
        animated.shield = shield;

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.4, 34, 6), magentaMat);
        spire.position.y = h + 18;
        group.add(spire);
        topY = h + 44;

      } else if (st === 'serverVault') {
        // Wide Datacenter Server Vault with 6 glowing horizontal rack blade arrays + vertical fiber pipes
        const rackTex = createServerRackTexture(node.accent || '#3ddc84');
        const baseG = new THREE.BoxGeometry(w * 1.32, 14, d * 1.24);
        const base = addPick(new THREE.Mesh(baseG, accentSolidMat(0.65)));
        base.position.y = 7;
        base.add(edgeLine(baseG));

        const chassisG = new THREE.BoxGeometry(w * 1.12, h * 0.78, d * 1.02);
        const chassisMat = new THREE.MeshPhongMaterial({
          map: rackTex, color: 0xffffff,
          emissive: accentColor.clone().multiplyScalar(0.32),
          shininess: 85, transparent: true, opacity: 0.92
        });
        matList.push(chassisMat);
        const chassis = addPick(new THREE.Mesh(chassisG, chassisMat));
        chassis.position.y = 14 + h * 0.39;
        chassis.add(edgeLine(chassisG));

        // 5 horizontal illuminated cooling vent collars
        for (let b = 0; b < 5; b++) {
          const band = new THREE.Mesh(
            new THREE.BoxGeometry(w * 1.18, 3.2, d * 1.08),
            b % 2 === 0 ? cyanGlowMat : magentaMat
          );
          band.position.y = 26 + b * (h * 0.145);
          group.add(band);
        }

        // External vertical fiber-optic pipes on sides
        [-1, 1].forEach(side => {
          [-0.26, 0.26].forEach(oz => {
            const pipe = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, h * 0.8, 8), cyanGlowMat);
            pipe.position.set(side * (w * 0.62), 14 + h * 0.4, oz * d);
            group.add(pipe);
          });
        });

        // Rooftop cooling dome & hologram array ring
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(w * 0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          accentSolidMat(0.75)
        );
        dome.position.y = h * 0.90;
        group.add(dome);

        const topRing = new THREE.Mesh(new THREE.TorusGeometry(w * 0.48, 1.2, 8, 32), cyanGlowMat);
        topRing.rotation.x = Math.PI / 2;
        topRing.position.y = h + 16;
        group.add(topRing);
        animated.gyros.push(topRing);
        topY = h + 30;

      } else if (st === 'nexus') {
        // Sleek circular mobile nexus hub with 5 curved orbiting holographic data screen panels!
        const baseG = new THREE.CylinderGeometry(w * 0.78, w * 0.92, 12, 24);
        const base = addPick(new THREE.Mesh(baseG, accentSolidMat(0.62)));
        base.position.y = 6;
        base.add(edgeLine(baseG));

        const coreG = new THREE.CylinderGeometry(w * 0.38, w * 0.52, h * 0.84, 24);
        const core = addPick(new THREE.Mesh(coreG, glassMat(0.9)));
        core.position.y = 12 + h * 0.42;
        core.add(edgeLine(coreG));

        const pTex = createHoloPanelTexture(node.accent || '#34d399');
        const pMat = new THREE.MeshBasicMaterial({ map: pTex, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          const panel = new THREE.Mesh(new THREE.PlaneGeometry(24, 15), pMat);
          panel.userData = { ang, radius: w * 0.86, y: h * (0.48 + (i % 2) * 0.16) };
          panel.position.set(Math.cos(ang) * w * 0.86, panel.userData.y, Math.sin(ang) * w * 0.86);
          panel.lookAt(0, panel.userData.y, 0);
          group.add(panel);
          animated.orbitingPanels.push(panel);
        }

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.2, 32, 10), cyanGlowMat);
        spire.position.y = h + 16;
        group.add(spire);
        topY = h + 40;

      } else if (st === 'steppedPyramid') {
        // 5-tier geometric ziggurat pyramid + floating glowing octahedron crystal!
        const tiers = 5;
        let curY = 0;
        const tierH = (h * 0.82) / tiers;
        for (let t = 0; t < tiers; t++) {
          const scale = 1.24 - t * 0.21;
          const tG = new THREE.BoxGeometry(w * scale, tierH, d * scale);
          const m = addPick(new THREE.Mesh(tG, t % 2 === 0 ? glassMat(0.9) : accentSolidMat(0.68)));
          m.position.y = curY + tierH * 0.5;
          m.add(edgeLine(tG, t % 2 === 0 ? accentColor : 0xe0f2fe));

          // Neon terrace strip
          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(w * (scale + 0.04), 1.8, d * (scale + 0.04)),
            t % 2 === 0 ? cyanGlowMat : magentaMat
          );
          strip.position.y = curY + tierH;
          group.add(strip);
          curY += tierH;
        }

        // Floating rotating octahedron crystal hovering above flat apex!
        const crystalGroup = new THREE.Group();
        crystalGroup.position.y = curY + 26;
        const oct = new THREE.Mesh(
          new THREE.OctahedronGeometry(14, 0),
          new THREE.MeshPhongMaterial({ color: 0x22d3ee, emissive: 0xe879f9, emissiveIntensity: 0.45, transparent: true, opacity: 0.88 })
        );
        oct.add(edgeLine(new THREE.OctahedronGeometry(15.5, 0), 0xffffff));
        crystalGroup.add(oct);
        const orbRing = new THREE.Mesh(new THREE.TorusGeometry(20, 0.9, 8, 32), magentaMat);
        orbRing.rotation.x = Math.PI / 3;
        crystalGroup.add(orbRing);
        group.add(crystalGroup);
        animated.crystal = crystalGroup;
        topY = curY + 52;

      } else if (st === 'monolith') {
        // Sleek tapered glass monolith + vertical laser core slit + tilted halo ring
        const baseG = new THREE.CylinderGeometry(w * 0.72, w * 0.84, 12, 24);
        const base = addPick(new THREE.Mesh(baseG, accentSolidMat(0.6)));
        base.position.y = 6;
        base.add(edgeLine(baseG));

        const monoG = new THREE.CylinderGeometry(w * 0.34, w * 0.56, h * 0.88, 4);
        const mono = addPick(new THREE.Mesh(monoG, glassMat(0.92)));
        mono.position.y = 12 + h * 0.44;
        mono.rotation.y = Math.PI / 4;
        mono.add(edgeLine(monoG, 0xe0f2fe));

        // Central vertical neon laser slit core
        const slit = new THREE.Mesh(new THREE.BoxGeometry(3.2, h * 0.9, w * 0.74), cyanGlowMat);
        slit.position.y = 12 + h * 0.45;
        group.add(slit);

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.2, 46, 6), magentaMat);
        spire.position.y = h + 23;
        group.add(spire);

        const halo = new THREE.Mesh(new THREE.TorusGeometry(22, 1.4, 8, 40), cyanGlowMat);
        halo.position.y = h + 26;
        halo.rotation.x = Math.PI / 2.6;
        group.add(halo);
        animated.gyros.push(halo);
        topY = h + 56;

      } else {
        // CITADEL: Multi-tier stepped futuristic skyscraper with corner buttresses & twin halo rings
        const podH = h * 0.16;
        const podG = new THREE.BoxGeometry(w * 1.24, podH, d * 1.24);
        const pod = addPick(new THREE.Mesh(podG, accentSolidMat(0.62)));
        pod.position.y = podH * 0.5;
        pod.add(edgeLine(podG));

        const shaftH = h * 0.62;
        const shaftG = new THREE.BoxGeometry(w, shaftH, d);
        const shaft = addPick(new THREE.Mesh(shaftG, glassMat(0.90)));
        shaft.position.y = podH + shaftH * 0.5;
        shaft.add(edgeLine(shaftG));

        // 4 glowing vertical corner light fins
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([fx, fz]) => {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(4.2, h * 0.72, 4.2), (fx * fz > 0) ? cyanGlowMat : magentaMat);
          fin.position.set(fx * (w * 0.54), podH + h * 0.34, fz * (d * 0.54));
          group.add(fin);
        });

        // Double crown setbacks
        const cr1H = h * 0.14;
        const cr1G = new THREE.BoxGeometry(w * 0.74, cr1H, d * 0.74);
        const cr1 = addPick(new THREE.Mesh(cr1G, accentSolidMat(0.66)));
        cr1.position.y = podH + shaftH + cr1H * 0.5;
        cr1.add(edgeLine(cr1G, 0xe0f2fe));

        const cr2H = h * 0.10;
        const cr2G = new THREE.BoxGeometry(w * 0.46, cr2H, d * 0.46);
        const cr2 = addPick(new THREE.Mesh(cr2G, glassMat(0.92)));
        cr2.position.y = podH + shaftH + cr1H + cr2H * 0.5;
        cr2.add(edgeLine(cr2G, 0xe879f9));

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.4, 46, 8), cyanGlowMat);
        spire.position.y = h + 24;
        group.add(spire);

        const g1 = new THREE.Mesh(new THREE.TorusGeometry(24, 1.3, 8, 42), cyanGlowMat);
        g1.position.y = h + 18;
        g1.rotation.x = Math.PI / 2;
        group.add(g1);
        const g2 = new THREE.Mesh(new THREE.TorusGeometry(16, 1.1, 8, 36), magentaMat);
        g2.position.y = h + 30;
        g2.rotation.x = Math.PI / 2.4;
        group.add(g2);
        animated.gyros.push(g1, g2);
        topY = h + 58;
      }

      // Common rising scan ring & ground glow ring
      const scanRing = new THREE.Mesh(
        new THREE.TorusGeometry(Math.max(w, d) * 0.74, 1.0, 8, 36),
        new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.78 })
      );
      scanRing.rotation.x = Math.PI / 2;
      group.add(scanRing);

      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(w * 0.70, w * 0.90, 36),
        new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.50, side: THREE.DoubleSide })
      );
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.y = 1.6;
      group.add(baseRing);

      return { group, matList, scanRing, baseRing, animated, badgeAnchorY: topY };
    }

    initHeroTowers() {
      this.towerObjects = [];
      this.labelElements = {};
      if (this.labelsEl) this.labelsEl.innerHTML = '';

      NODES.forEach((node, idx) => {
        const accentColor = new THREE.Color(node.accent || '#38bdf8');
        const winTex = createBuildingWindowTexture(node.accent || '#38bdf8');
        const built = this.buildArchitecturalTower(node, accentColor, winTex);
        built.group.position.set(node.x, 0, node.z);
        this.cityRoot.add(built.group);

        this.towerObjects.push({ node, idx, ...built });

        if (this.labelsEl) {
          const badge = document.createElement('button');
          badge.className = 'holo-node-badge';
          badge.innerHTML = `<img src="${node.logo}" alt="" /><span>${node.shortLabel}</span>`;
          badge.style.borderColor = node.accent;
          badge.addEventListener('click', (e) => {
            e.stopPropagation();
            this.selectNode(node);
          });
          this.labelsEl.appendChild(badge);
          this.labelElements[node.id] = badge;
        }
      });
    }

    initTraffic() {
      this.trafficVehicles = [];
      const colors = [0x22d3ee, 0x38bdf8, 0xe879f9, 0xfbbf24];
      const carGeo = new THREE.BoxGeometry(11, 2.4, 3.4);

      const ringRadii = [82, 146, 224, 294];
      for (let i = 0; i < 42; i++) {
        const r = ringRadii[i % ringRadii.length] + (i % 2 === 0 ? -6 : 6);
        const mesh = new THREE.Mesh(carGeo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
        this.cityRoot.add(mesh);
        this.trafficVehicles.push({
          type: 'ring', mesh, r,
          angle: (i / 42) * Math.PI * 2,
          speed: (0.28 + (i % 5) * 0.08) * (i % 2 === 0 ? 1 : -1)
        });
      }

      for (let i = 0; i < 16; i++) {
        const mesh = new THREE.Mesh(carGeo, new THREE.MeshBasicMaterial({ color: colors[(i + 1) % colors.length] }));
        const axis = i % 2 === 0 ? 'x' : 'z';
        if (axis === 'z') mesh.rotation.y = Math.PI / 2;
        this.cityRoot.add(mesh);
        this.trafficVehicles.push({
          type: 'avenue', mesh, axis,
          lane: ((i % 4) - 1.5) * 6,
          pos: -320 + (i / 16) * 640,
          speed: (115 + (i % 4) * 28) * (i % 2 === 0 ? 1 : -1)
        });
      }
    }

    initDataBridges() {
      const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
      const pairs = [
        ['windows', 'macbook'], ['macbook', 'macos'], ['macos', 'linux'], ['linux', 'windows'],
        ['windows', 'security'], ['windows', 'android'], ['macbook', 'ios'], ['macbook', 'printers'],
        ['linux', 'ad-iam'], ['linux', 'network'], ['macos', 'cloud'], ['network', 'cloud'],
        ['ad-iam', 'network'], ['chromeos', 'windows'], ['chromeos', 'macbook']
      ];

      this.dataPackets = [];
      const pktGeo = new THREE.SphereGeometry(2.9, 8, 8);
      const pktMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

      pairs.forEach(([aId, bId], idx) => {
        const a = byId[aId], b = byId[bId];
        if (!a || !b) return;
        const pA = new THREE.Vector3(a.x, a.h * 0.72, a.z);
        const pB = new THREE.Vector3(b.x, b.h * 0.72, b.z);
        const pMid = new THREE.Vector3((a.x + b.x) * 0.5, Math.max(a.h, b.h) * 0.85 + 38, (a.z + b.z) * 0.5);
        const curve = new THREE.QuadraticBezierCurve3(pA, pMid, pB);
        this.cityRoot.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)),
          new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28 })
        ));
        const pkt = new THREE.Mesh(pktGeo, pktMat);
        this.cityRoot.add(pkt);
        this.dataPackets.push({ curve, mesh: pkt, speed: 0.34 + (idx % 4) * 0.1, offset: idx * 0.17 });
      });
    }

    initParticles() {
      const count = 160;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 25 + Math.random() * 340;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = Math.random() * 250;
        pos[i * 3 + 2] = Math.sin(a) * r;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.particlePoints = new THREE.Points(geo, new THREE.PointsMaterial({
        color: 0x38bdf8, size: 3.4, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending
      }));
      this.cityRoot.add(this.particlePoints);
    }

    cycleAvatar() {
      const order = ['cyber', 'ai', 'vivid', 'off'];
      const labels = { cyber: 'Avatar: Cyber Girl', ai: 'Avatar: Quantum AI', vivid: 'Avatar: Vivid', off: 'Avatar: OFF' };
      const curr = this.showCenterGirl ? this.avatarMode : 'off';
      const next = order[(order.indexOf(curr) + 1) % order.length];
      if (next === 'off') {
        this.showCenterGirl = false;
        if (this.centerGirlSprite) this.centerGirlSprite.visible = false;
      } else {
        this.showCenterGirl = true;
        this.avatarMode = next;
        if (this.centerGirlSprite) {
          this.centerGirlSprite.visible = true;
          this.centerGirlSprite.material.map = this.avatarSets[next].idle;
          this.centerGirlSprite.material.needsUpdate = true;
        }
        if (window.workscaveSetGlobalAvatar) window.workscaveSetGlobalAvatar(next);
      }
      const btn = document.getElementById('holo-girl-btn');
      if (btn) btn.textContent = labels[next];
    }

    startHoloLoading() {
      const overlay = document.getElementById('city-holo-loader');
      const fill = document.getElementById('city-holo-load-fill');
      const pctEl = document.getElementById('city-holo-load-pct');
      const statusEl = document.getElementById('city-holo-load-status');

      this.isHoloLoading = true;
      this.riseProgress = 0.02;
      this.zoom = 0.36;
      this.targetZoom = 0.44;
      this.targetPanX = 0;
      this.targetPanY = 26;
      this.targetQuat.copy(this.defaultQuat);
      this.resize();

      if (window.workscavePlayHoloBoot) window.workscavePlayHoloBoot();
      if (!overlay) {
        this.isHoloLoading = false;
        this.targetZoom = this.defaultZoom;
        return;
      }

      overlay.classList.remove('done');
      overlay.classList.add('active');
      clearInterval(this._loadTimer);
      let pct = 0;
      this._loadTimer = setInterval(() => {
        pct = Math.min(100, pct + 5);
        if (fill) fill.style.width = pct + '%';
        if (pctEl) pctEl.textContent = pct + '%';
        if (statusEl) {
          if (pct < 35) statusEl.textContent = 'INITIALIZING 3D QUANTUM HOLOGRAM EMITTER...';
          else if (pct < 70) statusEl.textContent = 'CALIBRATING 12 ARCHITECTURAL TOWERS...';
          else if (pct < 100) statusEl.textContent = 'LOCKING WIDE-ANGLE PANORAMIC PROJECTION...';
          else statusEl.textContent = '3D HOLOGRAM METROPOLIS ONLINE';
        }
        // Slowly begin rising & easing from ultra-wide zoom-out during final 25%
        if (pct >= 75) {
          this.riseProgress = Math.min(0.45, ((pct - 75) / 25) * 0.45);
          this.targetZoom = 0.44 + ((pct - 75) / 25) * 0.14;
        }
        if (pct >= 100) {
          clearInterval(this._loadTimer);
          setTimeout(() => {
            overlay.classList.add('done');
            overlay.classList.remove('active');
            this.isHoloLoading = false;
            this.targetZoom = this.defaultZoom; // Settle at clean zoomed-out panoramic framing
            if (window.workscavePlayHoloReady) window.workscavePlayHoloReady();
          }, 220);
        }
      }, 42);
    }

    initUI() {
      const chipsWrap = document.getElementById('holo-node-chips');
      if (chipsWrap) {
        chipsWrap.innerHTML = '';
        NODES.forEach(node => {
          const btn = document.createElement('button');
          btn.className = 'chip';
          btn.dataset.nodeId = node.id;
          btn.innerHTML = `<img src="${node.logo}" alt="" width="14" height="14" /> ${node.shortLabel}`;
          btn.addEventListener('click', () => this.selectNode(node));
          chipsWrap.appendChild(btn);
        });
      }

      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => {
          if (window.workscavePlayRotateTick) window.workscavePlayRotateTick();
          fn(el);
        });
      };

      bind('holo-tilt-up', () => this.rotateFree(0, -0.32));
      bind('holo-tilt-down', () => this.rotateFree(0, 0.32));
      bind('holo-rot-left', () => this.rotateFree(-0.38, 0));
      bind('holo-rot-right', () => this.rotateFree(0.38, 0));
      bind('holo-zoom-in', () => { this.targetZoom = Math.min(2.2, this.targetZoom + 0.16); });
      bind('holo-zoom-out', () => { this.targetZoom = Math.max(0.42, this.targetZoom - 0.14); });

      const girlBtn = document.getElementById('holo-girl-btn');
      if (girlBtn) girlBtn.addEventListener('click', () => {
        if (window.workscavePlayClick) window.workscavePlayClick();
        this.cycleAvatar();
      });

      const colorBtn = document.getElementById('holo-color-btn');
      if (colorBtn) {
        if (window.workscaveGetHoloColorLabel) colorBtn.textContent = 'Color: ' + window.workscaveGetHoloColorLabel();
        colorBtn.addEventListener('click', () => {
          if (window.workscavePlayClick) window.workscavePlayClick();
          const p = window.workscaveCycleHoloColor && window.workscaveCycleHoloColor();
          if (p) colorBtn.textContent = 'Color: ' + p.label;
        });
      }

      const glitchBtn = document.getElementById('holo-glitch-btn');
      if (glitchBtn) glitchBtn.addEventListener('click', () => {
        if (window.workscavePlayClick) window.workscavePlayClick();
        const modes = ['AUTO', 'MAX', 'OFF'];
        this.glitchMode = modes[(modes.indexOf(this.glitchMode) + 1) % modes.length];
        glitchBtn.textContent = `Glitch: ${this.glitchMode}`;
      });

      const orbitBtn = document.getElementById('holo-orbit-btn');
      if (orbitBtn) orbitBtn.addEventListener('click', () => {
        if (window.workscavePlayClick) window.workscavePlayClick();
        this.autoOrbit = !this.autoOrbit;
        orbitBtn.textContent = `Orbit: ${this.autoOrbit ? 'ON' : 'OFF'}`;
      });

      const resetBtn = document.getElementById('holo-reset-btn');
      if (resetBtn) resetBtn.addEventListener('click', () => {
        if (window.workscavePlayClick) window.workscavePlayClick();
        this.targetQuat.copy(this.defaultQuat);
        this.targetZoom = this.defaultZoom;
        this.targetPanX = 0;
        this.targetPanY = 26;
        this.closeScreen();
      });

      // Stage buttons inside the opened big OS Window
      const stgExp = document.getElementById('holo-stage-explain');
      if (stgExp) stgExp.addEventListener('click', () => {
        if (!this.selectedNode || !window.workscaveSpeakAI) return;
        const n = this.selectedNode;
        window.workscaveSpeakAI(`${n.name}. ${n.tagline}. ${n.features.join(' ')} Best suited for ${n.bestFor[0]}.`, true);
      });
      const stgStop = document.getElementById('holo-stage-stop');
      if (stgStop) stgStop.addEventListener('click', () => { if (window.workscaveStopAI) window.workscaveStopAI(); });
      const stgAv = document.getElementById('holo-stage-avatar-btn');
      if (stgAv) stgAv.addEventListener('click', () => {
        if (window.workscavePlayClick) window.workscavePlayClick();
        const next = this.avatarMode === 'cyber' ? 'ai' : (this.avatarMode === 'ai' ? 'vivid' : 'cyber');
        this.showCenterGirl = true;
        this.avatarMode = next;
        if (this.centerGirlSprite) {
          this.centerGirlSprite.visible = true;
          this.centerGirlSprite.material.map = this.avatarSets[next].idle;
          this.centerGirlSprite.material.needsUpdate = true;
        }
        if (window.workscaveSetGlobalAvatar) window.workscaveSetGlobalAvatar(next);
        if (girlBtn) girlBtn.textContent = next === 'cyber' ? 'Avatar: Cyber Girl' : (next === 'ai' ? 'Avatar: Quantum AI' : 'Avatar: Vivid');
      });

      document.querySelectorAll('.holo-scr-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          if (window.workscavePlayClick) window.workscavePlayClick();
          this.activeTab = tab.dataset.tab;
          document.querySelectorAll('.holo-scr-tab').forEach(t => t.classList.toggle('active', t === tab));
          if (this.selectedNode) this.renderScreenBody(this.selectedNode);
        });
      });
    }

    initEvents() {
      window.addEventListener('resize', () => this.resize());
      if (typeof ResizeObserver !== 'undefined' && this.host) {
        this._ro = new ResizeObserver(() => this.resize());
        this._ro.observe(this.host);
      }
      window.addEventListener('keydown', e => { this.keys[e.key.toLowerCase()] = true; });
      window.addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });

      const dom = this.renderer.domElement;
      dom.addEventListener('contextmenu', e => e.preventDefault());

      dom.addEventListener('pointerdown', e => {
        dom.setPointerCapture(e.pointerId);
        this.isDragging = true;
        this.isPanning = (e.button === 2 || e.shiftKey);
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

          if (this.isPanning) {
            this.targetPanX -= dx * 0.65;
            this.targetPanY += dy * 0.65;
          } else {
            const rx = dy * 0.0075;
            const ry = dx * 0.0075;
            this.rotateFree(ry, rx);
            this.velX = rx * 0.72;
            this.velY = ry * 0.72;
          }
          this.lastX = e.clientX;
          this.lastY = e.clientY;
        } else {
          const hit = this.pickTower();
          if (hit !== this.hoveredNode) {
            this.hoveredNode = hit;
            dom.style.cursor = hit ? 'pointer' : 'grab';
            if (hit && window.workscavePlayHover) window.workscavePlayHover();
          }
        }
      });

      const endDrag = () => {
        if (!this.isDragging) return;
        this.isDragging = false;
        this.isPanning = false;
        if (!this.dragMoved) {
          const hit = this.pickTower();
          if (hit) this.selectNode(hit);
        }
      };
      dom.addEventListener('pointerup', endDrag);
      dom.addEventListener('pointercancel', endDrag);

      dom.addEventListener('wheel', e => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        this.targetZoom = Math.max(0.42, Math.min(2.3, this.targetZoom + delta));
      }, { passive: false });
    }

    pickTower() {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.pickables, false);
      return hits.length ? hits[0].object.userData.node : null;
    }

    rotateFree(yawDelta, pitchDelta) {
      const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawDelta);
      const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitchDelta);
      this.targetQuat.premultiply(qYaw).premultiply(qPitch).normalize();
    }

    handleKeyboard(dt) {
      const view = document.getElementById('view-holograms');
      if (!view || !view.classList.contains('active')) return;
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      const spd = 1.65 * dt;
      if (this.keys['arrowleft'] || this.keys['a']) this.rotateFree(-spd, 0);
      if (this.keys['arrowright'] || this.keys['d']) this.rotateFree(spd, 0);
      if (this.keys['arrowup'] || this.keys['w']) this.rotateFree(0, -spd);
      if (this.keys['arrowdown'] || this.keys['s']) this.rotateFree(0, spd);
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

    selectNode(node) {
      this.selectedNode = node;
      if (window.workscavePlayHoloOpen) window.workscavePlayHoloOpen();
      if (window.workscaveSpeakAI) {
        const explanation = `${node.name}. ${node.tagline}. Key highlights: ${node.features[0]} ${node.features[1] || ''} Best suited for: ${node.bestFor[0]}.`;
        window.workscaveSpeakAI(explanation);
      }

      document.querySelectorAll('#holo-node-chips .chip').forEach(c => {
        c.classList.toggle('active', c.dataset.nodeId === node.id);
      });
      Object.entries(this.labelElements).forEach(([id, el]) => {
        el.classList.toggle('active', id === node.id);
      });

      const logo = document.getElementById('holo-scr-logo');
      const title = document.getElementById('holo-scr-title');
      const stylePill = document.getElementById('holo-scr-style');
      const kernel = document.getElementById('holo-scr-kernel');
      if (logo) logo.src = node.logo;
      if (title) title.textContent = node.name;
      if (stylePill) stylePill.textContent = (node.style || 'CITADEL').toUpperCase() + ' TOWER';
      if (kernel) kernel.textContent = node.kernel;

      this.compareId = node.id === 'macbook' ? 'windows' : 'macbook';
      this.renderScreenBody(node);

      if (window.workscaveSetOsBuilding) {
        window.workscaveSetOsBuilding(node);
      }
      if (window.workscaveWindowMgr) {
        window.workscaveWindowMgr.open('os', node);
      }
    }

    closeScreen() {
      this.selectedNode = null;
      if (window.workscaveWindowMgr) window.workscaveWindowMgr.close('os', true);
      document.querySelectorAll('#holo-node-chips .chip').forEach(c => c.classList.remove('active'));
      Object.values(this.labelElements).forEach(el => el.classList.remove('active'));
    }

    renderScreenBody(node) {
      const body = document.getElementById('holo-scr-body');
      if (!body) return;
      clearInterval(this.typeTimer);
      const headerLine = `>> HOLOGRAM COMMAND WINDOW // ${node.tagline}`;

      if (this.activeTab === 'overview') {
        const bldgCardHtml = node.renderImg ? `
          <div class="holo-bldg-card">
            <div class="holo-bldg-thumb-wrap" id="holo-bldg-zoom" title="Click to preview on stage">
              <img src="${node.renderImg}" alt="${escapeAttr(node.name)} 3D Hologram Render" class="holo-bldg-thumb" />
            </div>
            <div class="holo-bldg-info">
              <h3>${node.name} — Hologram Blueprint</h3>
              <div class="holo-bldg-meta">
                <span class="holo-meta-pill">STYLE: ${(node.style || 'citadel').toUpperCase()}</span>
                <span class="holo-meta-pill">ZONE: ${(node.ring || 'core').toUpperCase()}</span>
                <span class="holo-meta-pill">720×960 RGBA</span>
              </div>
              <p class="holo-bldg-desc">${node.tagline}</p>
              <div class="holo-bldg-actions">
                <button class="btn" id="holo-bldg-stage-btn">⇄ Preview on Left Stage</button>
                <a class="btn" href="${node.renderImg}" target="_blank" rel="noopener" style="text-decoration:none;">↗ Open Raw PNG</a>
              </div>
            </div>
          </div>
        ` : '';
        body.innerHTML = `
          <div class="holo-stream-line" id="holo-type-target"></div>
          ${bldgCardHtml}
          <div class="holo-sec-title">KEY FEATURES</div>
          <ul class="holo-list">${node.features.map(f => `<li>${f}</li>`).join('')}</ul>
          <div class="holo-sec-title">BEST FOR</div>
          <div class="holo-best-grid">${node.bestFor.map(b => `<div class="holo-best-pill">${b}</div>`).join('')}</div>
          <button class="btn holo-launch-btn" id="holo-send-analyzer-ov">Launch Sample Ticket in Analyzer →</button>
        `;
      } else if (this.activeTab === 'differences') {
        body.innerHTML = `
          <div class="holo-stream-line" id="holo-type-target"></div>
          <div class="holo-sec-title">KEY ARCHITECTURAL DIFFERENCES</div>
          <ul class="holo-list">${node.differences.map(d => `<li>${d}</li>`).join('')}</ul>
        `;
      } else if (this.activeTab === 'speed') {
        const bars = Object.entries(node.speedMetrics).map(([k, v]) => `
          <div class="metric-row">
            <div class="metric-head"><span>${k}</span><span>${v}%</span></div>
            <div class="metric-track"><div class="metric-fill" style="width:${v}%; background:${node.accent}"></div></div>
          </div>
        `).join('');
        body.innerHTML = `
          <div class="holo-stream-line" id="holo-type-target"></div>
          <div class="holo-sec-title">PERFORMANCE &amp; CAPABILITY TELEMETRY</div>
          ${bars}
        `;
      } else if (this.activeTab === 'compare') {
        const other = NODES.find(n => n.id === this.compareId) || NODES[0];
        const options = NODES.filter(n => n.id !== node.id)
          .map(n => `<option value="${n.id}" ${n.id === other.id ? 'selected' : ''}>${n.name}</option>`).join('');
        const rows = Object.keys(node.speedMetrics).map(k => {
          const v1 = node.speedMetrics[k];
          const v2 = other.speedMetrics[k] || 70;
          return `
            <div class="compare-row">
              <div class="compare-label">${k}</div>
              <div class="compare-bars">
                <span class="c-val" style="color:${node.accent}">${v1}</span>
                <div class="c-track"><div style="width:${v1}%;background:${node.accent}"></div></div>
                <div class="c-track"><div style="width:${v2}%;background:${other.accent}"></div></div>
                <span class="c-val" style="color:${other.accent}">${v2}</span>
              </div>
            </div>
          `;
        }).join('');
        body.innerHTML = `
          <div class="holo-stream-line" id="holo-type-target"></div>
          <div class="compare-picker">
            <span>Compare against:</span>
            <select id="holo-compare-select">${options}</select>
          </div>
          <div class="compare-legend">
            <span style="color:${node.accent}">● ${node.shortLabel}</span>
            <span style="color:${other.accent}">● ${other.shortLabel}</span>
          </div>
          ${rows}
        `;
        const sel = document.getElementById('holo-compare-select');
        if (sel) sel.addEventListener('change', e => { this.compareId = e.target.value; this.renderScreenBody(node); });
      } else if (this.activeTab === 'fix') {
        body.innerHTML = `
          <div class="holo-stream-line" id="holo-type-target"></div>
          <div class="holo-sec-title">ESSENTIAL L1 / L2 DIAGNOSTIC COMMANDS</div>
          <ul class="holo-cmd-list">
            ${node.itCommands.map(c => {
              const rawCmd = c.split(' — ')[0].trim();
              return `<li class="holo-cmd-item"><code>${c}</code><button class="cmd-copy-btn" data-cmd="${escapeAttr(rawCmd)}">Copy</button></li>`;
            }).join('')}
          </ul>
          <button class="btn holo-launch-btn" id="holo-send-analyzer">Launch Sample Ticket in Analyzer →</button>
        `;
        body.querySelectorAll('.cmd-copy-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (window.workscaveCopyCmd) window.workscaveCopyCmd(btn, btn.dataset.cmd);
          });
        });
      }

      const zoomThumb = body.querySelector('#holo-bldg-zoom');
      const stageToggle = body.querySelector('#holo-bldg-stage-btn');
      const triggerStageBldg = () => {
        if (window.workscavePlayClick) window.workscavePlayClick();
        if (window.workscaveToggleOsStage) window.workscaveToggleOsStage('building');
      };
      if (zoomThumb) zoomThumb.addEventListener('click', triggerStageBldg);
      if (stageToggle) stageToggle.addEventListener('click', triggerStageBldg);

      const launchBtn = body.querySelector('#holo-send-analyzer, #holo-send-analyzer-ov');
      if (launchBtn) launchBtn.addEventListener('click', () => {
        this.closeScreen();
        if (window.workscaveLaunchTicket) window.workscaveLaunchTicket(node.sampleTicket);
      });

      const target = document.getElementById('holo-type-target');
      if (target) {
        let i = 0;
        this.typeTimer = setInterval(() => {
          i += 3;
          target.textContent = headerLine.slice(0, i);
          if (i >= headerLine.length) clearInterval(this.typeTimer);
        }, 14);
      }
    }

    updateLabels() {
      const vec = new THREE.Vector3();
      this.towerObjects.forEach(t => {
        const badge = this.labelElements[t.node.id];
        if (!badge) return;
        vec.set(t.node.x, t.badgeAnchorY * this.riseProgress, t.node.z);
        vec.applyMatrix4(this.cityRoot.matrixWorld);
        vec.project(this.camera);
        if (vec.z > 1) {
          badge.style.display = 'none';
          return;
        }
        badge.style.display = 'inline-flex';
        badge.style.left = `${(vec.x * 0.5 + 0.5) * this.width}px`;
        badge.style.top = `${(-vec.y * 0.5 + 0.5) * this.height}px`;
        badge.style.zIndex = Math.round((1 - vec.z) * 100);
      });
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this.time += dt;
      this.frameCount = (this.frameCount || 0) + 1;
      if (!this.isHoloLoading) { this.riseProgress = Math.min(1, this.riseProgress + dt * 0.92); }

      if (this.glitchMode === 'AUTO') {
        if (this.time >= this.nextGlitchAt) {
          this.glitchBurst = 0.7;
          this.nextGlitchAt = this.time + 3.4 + Math.random() * 2.8;
          if (window.workscavePlayGlitchSfx) window.workscavePlayGlitchSfx();
        }
        this.glitchBurst = Math.max(0, this.glitchBurst - dt * 2.6);
      } else if (this.glitchMode === 'MAX') {
        this.glitchBurst = 0.5 + Math.sin(this.time * 12) * 0.35;
      } else {
        this.glitchBurst = 0;
      }

      if (!this.isDragging) {
        if (Math.abs(this.velX) > 0.0001 || Math.abs(this.velY) > 0.0001) {
          this.rotateFree(this.velY, this.velX);
          this.velX *= 0.91;
          this.velY *= 0.91;
        } else if (this.autoOrbit && !this.selectedNode) {
          const qAuto = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.20 * dt);
          this.targetQuat.multiply(qAuto).normalize();
        }
      }
      this.handleKeyboard(dt);

      const smooth = 1 - Math.exp(-9 * dt);
      this.cityRoot.quaternion.slerp(this.targetQuat, smooth);
      this.zoom += (this.targetZoom - this.zoom) * smooth;
      this.panX += (this.targetPanX - this.panX) * smooth;
      this.panY += (this.targetPanY - this.panY) * smooth;

      this.camera.position.set(this.panX, this.panY, this.baseCamDist / this.zoom);
      this.camera.lookAt(this.panX, this.panY - 12, 0);

      // Animate central talking hologram girl sprite
      if (this.holoGirl && this.holoGirl.update) this.holoGirl.update(dt, this.time);
      if (this.centerGirlSprite && this.avatarSets) {
        const speaking = !!window.workscaveIsSpeaking;
        const set = this.avatarSets[this.avatarMode] || this.avatarSets.cyber;
        let nextTex = set.idle;
        if (speaking) {
          const frame = Math.floor(this.time * 4.4) % 3;
          nextTex = frame === 1 ? set.talk2 : set.talk1;
        } else {
          nextTex = set.idle;
        }
        if (this.centerGirlSprite.material.map !== nextTex) {
          this.centerGirlSprite.material.map = nextTex;
          this.centerGirlSprite.material.needsUpdate = true;
        }
        this.centerGirlSprite.position.y = 122 + Math.sin(this.time * (speaking ? 4.2 : 2.1)) * (speaking ? 9 : 6);
        const pScale = speaking ? (1 + Math.sin(this.time * 8.5) * 0.025) : 1.0;
        this.centerGirlSprite.scale.set(162 * pScale, 216 * pScale, 1);
        this.centerGirlSprite.position.x = this.glitchBurst > 0.25 ? (Math.random() - 0.5) * 8 * this.glitchBurst : 0;
      }
      if (this.centerGyros) {
        this.centerGyros[0].rotation.z = this.time * 0.85;
        this.centerGyros[1].rotation.z = -this.time * 1.3;
        this.centerGyros[1].rotation.x = Math.PI / 2 + Math.sin(this.time * 1.4) * 0.28;
      }

      // Animate all 12 custom architectural 3D hologram towers
      this.towerObjects.forEach(t => {
        const isSel = this.selectedNode && this.selectedNode.id === t.node.id;
        const isHov = this.hoveredNode && this.hoveredNode.id === t.node.id;
        t.group.scale.y = Math.max(0.01, this.riseProgress);
        t.scanRing.position.y = ((this.time * 46 + t.idx * 22) % t.node.h);

        t.animated.gyros.forEach((g, gi) => {
          g.rotation.z = this.time * (gi % 2 === 0 ? 1.35 : -1.8) + t.idx;
        });
        if (t.animated.dishes) {
          t.animated.dishes.rotation.y = this.time * 1.4 + t.idx;
        }
        if (t.animated.shield) {
          t.animated.shield.rotation.y = -this.time * 0.65;
          const sp = 0.96 + Math.sin(this.time * 2.5 + t.idx) * 0.04;
          t.animated.shield.scale.setScalar(sp);
        }
        if (t.animated.crystal) {
          t.animated.crystal.rotation.y = this.time * 1.8;
          t.animated.crystal.position.y = t.node.h * 0.82 + 26 + Math.sin(this.time * 2.8) * 5;
        }
        t.animated.orbitingPanels.forEach((p, pi) => {
          const ang = p.userData.ang + this.time * 0.7;
          p.position.set(Math.cos(ang) * p.userData.radius, p.userData.y + Math.sin(this.time * 2 + pi) * 4, Math.sin(ang) * p.userData.radius);
          p.lookAt(0, p.position.y, 0);
        });
        t.animated.pulseWaves.forEach(pw => {
          const p = (this.time * 0.65 + pw.phase) % 1;
          pw.mesh.scale.setScalar(0.6 + p * 2.1);
          pw.mesh.material.opacity = (1 - p) * 0.78;
        });

        t.matList.forEach(m => {
          m.opacity = isSel ? 0.98 : (isHov ? 0.94 : Math.min(0.90, m.opacity || 0.85));
        });
        t.baseRing.material.opacity = isSel ? 0.95 : (isHov ? 0.78 : 0.44);
      });

      this.trafficVehicles.forEach(v => {
        if (v.type === 'ring') {
          const ang = v.angle + this.time * v.speed;
          v.mesh.position.set(Math.cos(ang) * v.r, 3.2, Math.sin(ang) * v.r);
          v.mesh.rotation.y = -ang + Math.PI / 2;
        } else {
          let p = v.pos + this.time * v.speed;
          p = ((p + 320) % 640 + 640) % 640 - 320;
          if (v.axis === 'x') v.mesh.position.set(p, 3.2, v.lane);
          else v.mesh.position.set(v.lane, 3.2, p);
        }
      });

      this.dataPackets.forEach(dp => {
        const t = (this.time * dp.speed + dp.offset) % 1;
        dp.curve.getPoint(t, dp.mesh.position);
      });

      if (this.particlePoints) {
        const pos = this.particlePoints.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) + 18 * dt;
          if (y > 250) y = 2;
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }

      const view = document.getElementById('view-holograms');
      if (view && view.classList.contains('active')) {
        try {
          this.renderer.render(this.scene, this.camera);
        } catch (err) {
          if (!this.renderFailed) {
            this.renderFailed = true;
            showEngineFailure(this.host, '3D OS CITY', err);
          }
        }
        this.updateLabels();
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

  window.initWorkscaveHoloCity = function () {
    const host = document.getElementById('holo-city-host');
    const labels = document.getElementById('holo-city-labels');
    if (!host) return;
    if (typeof THREE === 'undefined') {
      const badge = document.getElementById('engine-mode-text');
      if (badge) badge.textContent = 'OFFLINE MODE: CONNECT FOR 3D';
      host.innerHTML = '<div style="padding:40px;color:#38bdf8;font-family:Consolas,monospace;">Three.js WebGL CDN could not load offline. Please connect to the internet and refresh.</div>';
      return;
    }
    try {
      window.workscaveHoloInstance = new Quantum3DHoloCity(host, labels);
      const badge = document.getElementById('engine-mode-text');
      if (badge) badge.textContent = 'WEBGL 3D QUANTUM: LIVE';
      mountDiagChip(host, 'CITY', function () { return window.workscaveHoloInstance; });
    } catch (err) {
      showEngineFailure(host, '3D OS CITY', err);
    }
  };
})();
