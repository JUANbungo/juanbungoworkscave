/* =========================================================
   Workscave — 3D Hologram Girl (Fresnel shader rig)
   - Fresnel ShaderMaterial factory (uColorA / uColorB / uTime / uOpacity)
   - Loads ./model.glb → ./model.obj → ./model.stl (built-in parsers),
     falls back to a procedural stylized hologram figure
   - Live color switching: setHoloColors(hexA, hexB) + preset API
   ========================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  var HOLO_COLOR_PRESETS = {
    default:   { label: 'Cyan / Magenta', colorA: 0x22d3ee, colorB: 0xe879f9 },
    workscave: { label: 'Olive / Purple', colorA: 0x556b2f, colorB: 0xb026ff },
    matrix:    { label: 'Matrix Green',   colorA: 0x064e3b, colorB: 0x39ff14 },
    crimson:   { label: 'Red Alert',      colorA: 0x7f1d1d, colorB: 0xff2a5f },
    gold:      { label: 'Cyber Gold',     colorA: 0x78350f, colorB: 0xfbbf24 },
    ice:       { label: 'Ice Ghost',      colorA: 0x38bdf8, colorB: 0xf8fafc }
  };
  var PRESET_ORDER = ['default', 'workscave', 'matrix', 'crimson', 'gold', 'ice'];
  var STORAGE_KEY = 'workscaveHoloColorPreset';
  var materials = [];
  var instances = [];

  var currentPreset = 'default';
  try {
    var stored = localStorage.getItem(STORAGE_KEY);
    if (stored && HOLO_COLOR_PRESETS[stored]) currentPreset = stored;
  } catch (e) {}

  var FRESNEL_VERT = [
    'varying vec3 vNormalW;',
    'varying vec3 vViewDir;',
    'varying vec3 vPosL;',
    'void main() {',
    '  vPosL = position;',
    '  vec4 worldPos = modelMatrix * vec4(position, 1.0);',
    '  vNormalW = normalize(mat3(modelMatrix) * normal);',
    '  vViewDir = normalize(cameraPosition - worldPos.xyz);',
    '  gl_Position = projectionMatrix * viewMatrix * worldPos;',
    '}'
  ].join('\n');

  var FRESNEL_FRAG = [
    'uniform vec3 uColorA;',
    'uniform vec3 uColorB;',
    'uniform float uTime;',
    'uniform float uOpacity;',
    'varying vec3 vNormalW;',
    'varying vec3 vViewDir;',
    'varying vec3 vPosL;',
    'void main() {',
    '  float fres = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewDir))), 2.1);',
    '  float band = 0.5 + 0.5 * sin(vPosL.y * 1.35 - uTime * 2.1);',
    '  vec3 col = mix(uColorA, uColorB, clamp(fres * 1.25 + band * 0.28, 0.0, 1.0));',
    '  float scan = 0.85 + 0.15 * step(0.5, fract(vPosL.y * 0.16 - uTime * 0.55));',
    '  float alpha = uOpacity * (0.22 + fres * 0.85) * scan;',
    '  gl_FragColor = vec4(col * (0.55 + fres * 0.9), alpha);',
    '}'
  ].join('\n');

  var WorkscaveHoloShaders = {
    createFresnelMat: function (opts) {
      if (typeof THREE === 'undefined') return null;
      opts = opts || {};
      var preset = HOLO_COLOR_PRESETS[currentPreset] || HOLO_COLOR_PRESETS.default;
      var mat = new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color(opts.colorA !== undefined ? opts.colorA : preset.colorA) },
          uColorB: { value: new THREE.Color(opts.colorB !== undefined ? opts.colorB : preset.colorB) },
          uTime: { value: 0 },
          uOpacity: { value: opts.opacity !== undefined ? opts.opacity : 0.9 }
        },
        vertexShader: FRESNEL_VERT,
        fragmentShader: FRESNEL_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      materials.push(mat);
      return mat;
    },
    setAllColors: function (hexA, hexB) {
      for (var i = 0; i < materials.length; i++) {
        var m = materials[i];
        try {
          if (m.uniforms.uColorA) m.uniforms.uColorA.value.setHex(hexA);
          if (m.uniforms.uColorB) m.uniforms.uColorB.value.setHex(hexB);
        } catch (e) {}
      }
    }
  };

  /* ---------------- Built-in model parsers ---------------- */

  function parseOBJ(text) {
    var verts = [];
    var tris = [];
    var lines = text.split('\n');
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line.indexOf('v ') === 0) {
        var p = line.slice(2).trim().split(/\s+/);
        verts.push(parseFloat(p[0]), parseFloat(p[1]), parseFloat(p[2]));
      } else if (line.indexOf('f ') === 0) {
        var parts = line.slice(2).trim().split(/\s+/);
        var idx = [];
        for (var j = 0; j < parts.length; j++) {
          var v = parseInt(parts[j].split('/')[0], 10);
          if (!isNaN(v)) idx.push(v > 0 ? v - 1 : verts.length / 3 + v);
        }
        for (var k = 1; k < idx.length - 1; k++) tris.push(idx[0], idx[k], idx[k + 1]);
      }
    }
    if (!tris.length) return null;
    var out = new Uint32Array(tris);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
    geo.setIndex(new THREE.BufferAttribute(out, 1));
    geo.computeVertexNormals();
    return geo;
  }

  function parseSTL(buffer) {
    var dv = new DataView(buffer);
    var isBinary = (84 + dv.getUint32(80, true) * 50) === buffer.byteLength;
    var positions = [];
    if (isBinary) {
      var num = dv.getUint32(80, true);
      var off = 84;
      for (var f = 0; f < num; f++) {
        off += 12;
        for (var v = 0; v < 3; v++) {
          positions.push(dv.getFloat32(off, true), dv.getFloat32(off + 4, true), dv.getFloat32(off + 8, true));
          off += 12;
        }
        off += 2;
      }
    } else {
      var text = '';
      var bytes = new Uint8Array(buffer);
      for (var b = 0; b < bytes.length; b++) text += String.fromCharCode(bytes[b]);
      var m = text.match(/vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/g) || [];
      for (var i = 0; i < m.length; i++) {
        var c = m[i].trim().split(/\s+/);
        positions.push(parseFloat(c[1]), parseFloat(c[2]), parseFloat(c[3]));
      }
    }
    if (positions.length < 9) return null;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    geo.computeVertexNormals();
    return geo;
  }

  function readAccessorComponents(gltf, bin, accessor) {
    var bv = gltf.bufferViews[accessor.bufferView];
    var numComp = accessor.type === 'VEC3' ? 3 : (accessor.type === 'VEC2' ? 2 : (accessor.type === 'VEC4' ? 4 : 1));
    var compBytes = accessor.componentType === 5126 ? 4 : (accessor.componentType === 5125 ? 4 : (accessor.componentType === 5123 ? 2 : 1));
    var start = bin.byteOffset + (bv.byteOffset || 0) + (accessor.byteOffset || 0);
    var rawBytes = new Uint8Array(bin.buffer, start, accessor.count * numComp * compBytes);
    var out = new Float32Array(accessor.count * numComp);
    var i, c;
    if (accessor.componentType === 5126) {
      var f32 = new Float32Array(rawBytes.buffer, rawBytes.byteOffset, accessor.count * numComp);
      out.set(f32);
      return out;
    }
    var maxInt = accessor.componentType === 5125 ? 4294967295 : (accessor.componentType === 5123 ? 65535 : 255);
    var min = accessor.min, max = accessor.max;
    var hasRange = !!(min && max && min.length === numComp && max.length === numComp);
    for (i = 0; i < accessor.count; i++) {
      for (c = 0; c < numComp; c++) {
        var off = i * numComp + c;
        var b = off * compBytes;
        var raw;
        if (accessor.componentType === 5125) raw = rawBytes[b] | (rawBytes[b + 1] << 8) | (rawBytes[b + 2] << 16) | (rawBytes[b + 3] << 24);
        else if (accessor.componentType === 5123) raw = rawBytes[b] | (rawBytes[b + 1] << 8);
        else raw = rawBytes[b];
        if (accessor.normalized) {
          out[off] = (raw / maxInt) * 2 - 1;
        } else if (hasRange) {
          out[off] = min[c] + (raw / maxInt) * (max[c] - min[c]);
        } else {
          out[off] = raw;
        }
      }
    }
    return out;
  }

  function parseGLB(buffer) {
    var dv = new DataView(buffer);
    if (dv.getUint32(0, true) !== 0x46546C67) return null;
    var jsonLen = dv.getUint32(12, true);
    var jsonText = '';
    for (var i = 0; i < jsonLen; i++) jsonText += String.fromCharCode(dv.getUint8(20 + i));
    var gltf = JSON.parse(jsonText);
    var binOff = 20 + jsonLen;
    var bin = null;
    if (binOff + 8 <= buffer.byteLength && dv.getUint32(binOff + 4, true) === 0x004E4942) {
      var binLen = dv.getUint32(binOff, true);
      bin = new Uint8Array(buffer, binOff + 8, Math.min(binLen, buffer.byteLength - binOff - 8));
    }
    if (!gltf.meshes || !gltf.meshes.length) return null;
    var prim = gltf.meshes[0].primitives[0];
    var posAcc = gltf.accessors[prim.attributes.POSITION];
    var numComp = posAcc.type === 'VEC3' ? 3 : (posAcc.type === 'VEC2' ? 2 : 1);
    var positions = readAccessorComponents(gltf, bin, posAcc);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, numComp));
    if (prim.indices !== undefined) {
      var ia = gltf.accessors[prim.indices];
      var indices = readAccessorComponents(gltf, bin, ia);
      var idx = new Uint32Array(indices.length);
      for (var t = 0; t < indices.length; t++) idx[t] = indices[t];
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    geo.computeVertexNormals();
    return geo;
  }

  function fetchGeometry(urls, onDone) {
    if (typeof fetch === 'undefined' || !urls.length) { onDone(null); return; }
    var next = urls[0];
    fetch(next, { cache: 'force-cache' }).then(function (res) {
      if (!res.ok) throw new Error('http ' + res.status);
      if (/\.glb$/i.test(next)) return res.arrayBuffer().then(function (buf) { return parseGLB(buf); });
      if (/\.stl$/i.test(next)) return res.arrayBuffer().then(function (buf) { return parseSTL(buf); });
      return res.text().then(parseOBJ);
    }).then(function (geo) {
      if (geo) onDone(geo, next);
      else fetchGeometry(urls.slice(1), onDone);
    }).catch(function (err) {
      console.error('[HoloModel] failed to load ' + next + ': ' + (err && err.message ? err.message : err));
      fetchGeometry(urls.slice(1), onDone);
    });
  }

  function validateGeometry(geo) {
    if (!geo || !geo.attributes || !geo.attributes.position) return null;
    var pos = geo.attributes.position.array;
    if (!pos || pos.length < 9) return null;
    for (var i = 0; i < pos.length; i++) {
      if (!isFinite(pos[i])) return null;
    }
    return geo;
  }

  var cachedModelGeometry = null;
  var cachedModelUrl = null;
  var pendingModelFetch = null;

  function getModelGeometry(onDone) {
    if (cachedModelGeometry) { onDone(cachedModelGeometry, cachedModelUrl); return; }
    if (pendingModelFetch) { pendingModelFetch.push(onDone); return; }
    pendingModelFetch = [onDone];
    var deliver = function (geo, url) {
      cachedModelGeometry = geo;
      cachedModelUrl = url;
      var waiters = pendingModelFetch;
      pendingModelFetch = null;
      waiters.forEach(function (fn) { fn(geo, url); });
    };
    fetchGeometry(['./model.obj', './model.glb', './model.stl'], function (geo, url) {
      deliver(validateGeometry(geo), url);
    });
  }

  /* Auto-center at origin + normalize the largest dimension to targetUnits
     using THREE.Box3, so any model always fits inside the camera frustum. */
  function fitGeometry(geo, targetUnits) {
    geo.computeBoundingBox();
    var box = new THREE.Box3().setFromBufferAttribute(geo.attributes.position);
    var size = new THREE.Vector3();
    var center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    var maxDim = Math.max(size.x, size.y, size.z) || 1;
    var scale = targetUnits / maxDim;
    geo.translate(-center.x, -center.y, -center.z);
    geo.scale(scale, scale, scale);
    geo.computeBoundingBox();
    return geo;
  }

  /* ---------------- Rig ---------------- */

  function buildProceduralFigure(mat) {
    var g = new THREE.Group();
    var add = function (geo, x, y, z, rx, rz, sx, sy, sz) {
      var mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (rx) mesh.rotation.x = rx;
      if (rz) mesh.rotation.z = rz;
      if (sx) mesh.scale.set(sx, sy, sz);
      g.add(mesh);
      return mesh;
    };
    add(new THREE.SphereGeometry(9.5, 24, 18), 0, 196, 0, 0, 0, 1, 1.15, 0.92);
    add(new THREE.CylinderGeometry(3.4, 4.4, 10, 14), 0, 182, 0, 0.08, 0, 1, 1, 1);
    add(new THREE.CylinderGeometry(13.5, 17.5, 52, 20, 1, true), 0, 152, 0, 0, 0, 1, 1, 0.62);
    add(new THREE.SphereGeometry(15.5, 20, 14), 0, 122, 0, 0, 0, 1, 0.82, 0.72);
    add(new THREE.CylinderGeometry(4.6, 5.6, 58, 12), -20, 146, 0, 0, 0.16, 1, 1, 1);
    add(new THREE.CylinderGeometry(4.6, 5.6, 58, 12), 20, 146, 0, 0, -0.16, 1, 1, 1);
    add(new THREE.SphereGeometry(5.2, 12, 10), -25.5, 115, 0, 0, 0, 1, 1, 1);
    add(new THREE.SphereGeometry(5.2, 12, 10), 25.5, 115, 0, 0, 0, 1, 1, 1);
    add(new THREE.CylinderGeometry(6.6, 4.6, 78, 14), -8.5, 43, 0, 0, 0, 1, 1, 1);
    add(new THREE.CylinderGeometry(6.6, 4.6, 78, 14), 8.5, 43, 0, 0, 0, 1, 1, 1);
    add(new THREE.BoxGeometry(11.5, 4.6, 24), -8.5, 2.4, 0, 0, 0, 1, 1, 1);
    add(new THREE.BoxGeometry(11.5, 4.6, 24), 8.5, 2.4, 0, 0, 0, 1, 1, 1);
    var halo = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.7, 10, 40), mat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 208;
    g.add(halo);
    return g;
  }

  function createGirlRig(opts) {
    if (typeof THREE === 'undefined') return null;
    opts = opts || {};
    var mat = WorkscaveHoloShaders.createFresnelMat({});
    if (!mat) return null;
    var group = new THREE.Group();
    var fallback = buildProceduralFigure(mat);
    group.add(fallback);
    if (opts.position && group.position.copy) group.position.copy(opts.position);
    if (opts.parent && opts.parent.add) opts.parent.add(group);

    var state = {
      group: group,
      material: mat,
      loaded: false,
      source: 'procedural',
      setHoloColors: function (hexA, hexB) {
        try {
          mat.uniforms.uColorA.value.setHex(hexA);
          mat.uniforms.uColorB.value.setHex(hexB);
        } catch (e) {}
      },
      update: function (dt, time) {
        mat.uniforms.uTime.value = time;
        if (state.loaded) {
          group.rotation.y += dt * 0.22;
          group.position.y = baseY + Math.sin(time * 1.15) * 2.4;
        } else {
          fallback.rotation.y = Math.sin(time * 0.5) * 0.24;
          group.position.y = baseY + Math.sin(time * 1.2) * 1.6;
        }
      }
    };
    var baseY = opts.position ? opts.position.y : 0;
    instances.push(state);

    getModelGeometry(function (geo, url) {
      if (!geo || typeof THREE === 'undefined') {
        console.error('[HoloGirl] no usable model geometry (tried ./model.glb, ./model.obj, ./model.stl) — procedural fallback stays visible');
        return;
      }
      var instanceGeo = geo.clone ? geo.clone() : geo;
      fitGeometry(instanceGeo, opts.height || 216);
      var mesh = new THREE.Mesh(instanceGeo, mat);
      group.remove(fallback);
      group.add(mesh);
      state.loaded = true;
      state.source = url;

      /* --- visibility debug: bbox log + temporary cyan wireframe box at (0,0,0) --- */
      try {
        var bbox = new THREE.Box3().setFromObject(mesh);
        var bsize = new THREE.Vector3();
        bbox.getSize(bsize);
        console.log('[HoloGirl] model loaded from ' + url +
          ' | bbox size: ' + bsize.x.toFixed(2) + ' x ' + bsize.y.toFixed(2) + ' x ' + bsize.z.toFixed(2));
        var sceneRef = opts.parent;
        while (sceneRef && sceneRef.parent) sceneRef = sceneRef.parent;
        console.log('[HoloGirl] scene.children.length = ' + (sceneRef ? sceneRef.children.length : 'n/a'));
        var dbg = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(bsize.x, 0.01), Math.max(bsize.y, 0.01), Math.max(bsize.z, 0.01)),
          new THREE.MeshBasicMaterial({ color: 0x22ffee, wireframe: true, transparent: true, opacity: 0.3 })
        );
        dbg.name = 'holo-debug-box';
        group.add(dbg);
      } catch (e) { console.error('[HoloGirl] debug box failed:', e && e.message); }

      if (opts.onReady) opts.onReady(state);
    });

    return state;
  }

  /* ---------------- Global color API ---------------- */

  function applyPreset(key) {
    var preset = HOLO_COLOR_PRESETS[key];
    if (!preset) return null;
    currentPreset = key;
    try { localStorage.setItem(STORAGE_KEY, key); } catch (e) {}
    WorkscaveHoloShaders.setAllColors(preset.colorA, preset.colorB);
    return preset;
  }

  window.WorkscaveHoloShaders = WorkscaveHoloShaders;
  window.WORKSCAVE_HOLO_COLOR_PRESETS = HOLO_COLOR_PRESETS;
  window.WorkscaveHoloModelParsers = { parseOBJ: parseOBJ, parseSTL: parseSTL, parseGLB: parseGLB, fitGeometry: fitGeometry };
  window.workscaveHoloDebugBox = function (show) {
    for (var i = 0; i < instances.length; i++) {
      var g = instances[i].group;
      for (var j = g.children.length - 1; j >= 0; j--) {
        if (g.children[j].name === 'holo-debug-box') g.children[j].visible = show !== false;
      }
    }
    return 'debug boxes ' + (show === false ? 'hidden' : 'visible');
  };
  window.WorkscaveHoloGirl3D = {
    create: createGirlRig,
    setHoloColors: function (hexA, hexB) { WorkscaveHoloShaders.setAllColors(hexA, hexB); }
  };
  window.workscaveSetHoloColors = function (hexA, hexB) { WorkscaveHoloShaders.setAllColors(hexA, hexB); };
  window.workscaveSetHoloColorPreset = applyPreset;
  window.workscaveGetHoloColorPreset = function () { return currentPreset; };
  window.workscaveGetHoloColorLabel = function () {
    return (HOLO_COLOR_PRESETS[currentPreset] || HOLO_COLOR_PRESETS.default).label;
  };
  window.workscaveCycleHoloColor = function () {
    var idx = PRESET_ORDER.indexOf(currentPreset);
    var next = PRESET_ORDER[(idx + 1) % PRESET_ORDER.length];
    return applyPreset(next);
  };
})();
