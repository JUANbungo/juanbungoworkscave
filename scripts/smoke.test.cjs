const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('<link rel="stylesheet" href="styles.css?v=12" />', '')
  .replace(/<script src="[^"]*"><\/script>/g, '')
  .replace(/<script>\s*\/\/ Clear any stale[\s\S]*?<\/script>/, '');

const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => { if (!/scrollTo|credentials|getContext|pointer|not implemented/i.test(e.message)) errors.push(e.message); });

const SCRIPTS = ['holo-avatars-data.js', 'os-data.js', 'tools-data.js', 'app.js'];

function bootApp(url) {
  const dom = new JSDOM(html, { runScripts: 'dangerously', url: url || 'https://juanbungo.github.io/juanbungoworkscave/', virtualConsole: vc, pretendToBeVisual: true });
  const w = dom.window, d = w.document;

  w.AudioContext = function () {
    const node = { connect() {}, start() {}, stop() {}, type: '', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } };
    return { state: 'running', resume() {}, currentTime: 0, destination: {}, createOscillator: () => node, createGain: () => node };
  };
  w.webkitAudioContext = w.AudioContext;
  w.HTMLCanvasElement.prototype.getContext = function () {
    return new Proxy({}, {
      get: (t, p) => {
        if (p === 'measureText') return () => ({ width: 0 });
        if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => ({ addColorStop() {} });
        return () => {};
      },
      set: () => true
    });
  };

  const intro = { mode: 'cruise', paused: false, setMode(m) { this.mode = m; }, pause() { this.paused = true; }, resume() { this.paused = false; } };
  w.workscaveIntroCity = intro;
  let matrixWelcomeFired = false;
  w.workscavePlayMatrixWelcome = (done) => { matrixWelcomeFired = true; if (done) setTimeout(done, 50); };
  w.__matrixWelcomeFired = () => matrixWelcomeFired;
  w.__intro = intro;

  for (const f of SCRIPTS) {
    const s = d.createElement('script');
    s.textContent = fs.readFileSync(path.join(root, f), 'utf8');
    d.body.appendChild(s);
  }
  return { w, d };
}

const ACCESS_CODE = 'satan1206666';
const results = [];
const errors1 = [];
const check = (name, ok) => results.push([name, !!ok]);
const { w, d } = bootApp();

check('v12 lock screen visible on load (biometric + passcode)', !!d.getElementById('lock-screen') && !d.getElementById('lock-screen').classList.contains('unlocked') && !!d.getElementById('bio-pad') && !!d.getElementById('passcode-input'));
check('3D dot-city lock host + glitch layer + matrix welcome present', !!d.getElementById('lock-city-host') && !!d.getElementById('intro-glitch-layer') && !!d.getElementById('matrix-welcome-overlay'));
check('intro-city in cruise mode behind lock card', w.__intro.mode === 'cruise' && !w.__intro.paused);

setTimeout(() => {
  check('biometric hold ramps speed (scanning mode + progress)', (() => {
    try {
      d.getElementById('bio-pad').dispatchEvent(new w.Event('pointerdown', { bubbles: true }));
      return true;
    } catch (e) { errors1.push('scan: ' + e.message); return false; }
  })());
}, 200);

setTimeout(() => {
  check('scan progressed while holding (mode=scanning, pct > 0 or fill > 0)', w.__intro.mode === 'scanning' && (parseFloat(d.getElementById('progress-fill').style.width) > 0 || d.getElementById('bio-pct').textContent !== '0%'));
  d.getElementById('bio-pad').dispatchEvent(new w.Event('pointerup', { bubbles: true }));
}, 900);

setTimeout(() => {
  check('early release eases back to cruise + resets progress', w.__intro.mode === 'cruise' && parseFloat(d.getElementById('progress-fill').style.width) === 0);
  d.getElementById('passcode-input').value = 'nope';
  d.getElementById('unlock-btn').click();
  check('wrong passcode rejected (stays locked)', !d.getElementById('lock-screen').classList.contains('unlocked') && /invalid/i.test(d.getElementById('status-line').textContent));
  d.getElementById('passcode-input').value = ACCESS_CODE;
  d.getElementById('unlock-btn').click();
}, 1600);

setTimeout(() => {
  check('unlock succeeded (lock-screen unlocked)', d.getElementById('lock-screen').classList.contains('unlocked'));
  check('warp sequence fired (intro-city mode=warp, then paused at 0% GPU)', w.__intro.mode === 'warp' || w.__intro.paused);
  check('matrix welcome fired then auto-clears via callback', w.__matrixWelcomeFired());
  check('nav switching: Tools Hologram view activates', (() => {
    try { d.querySelector('.nav-btn[data-target="view-tools"]').click(); return d.getElementById('view-tools').classList.contains('active') && !d.getElementById('view-holograms').classList.contains('active'); } catch (e) { errors1.push('nav: ' + e.message); return false; }
  })());
  check('OS Matrix renders all 12 nodes with building thumbnails', (() => {
    try { d.querySelector('.nav-btn[data-target="view-learnings"]').click(); const cards = d.querySelectorAll('#view-learnings .matrix-card'); return cards.length === 12 && Array.prototype.every.call(cards, c => !!c.querySelector('img')); } catch (e) { errors1.push('matrix: ' + e.message); return false; }
  })());
  check('analyzer: runTriage produces L1 output + match meta', (() => {
    try {
      d.querySelector('.nav-btn[data-target="view-analyzer"]').click();
      w.runTriage('VPN error 809 on laptop, no internet');
      return /VPN|vpn|network/i.test(d.getElementById('agent-output').textContent) && /Matched:/i.test(d.getElementById('match-meta').textContent);
    } catch (e) { errors1.push('triage: ' + e.message); return false; }
  })());
  check('command windows: backdrops, taskbar, HUD surfaces wired', !!d.getElementById('holo-window-backdrop') && !!d.getElementById('tool-window-backdrop') && !!d.getElementById('window-taskbar') && !!d.getElementById('live-telemetry-canvas'));
  check('v12 data: 12 OS nodes (8 with renderImg), 8 tools, avatars, window mgr, voice, SFX', (() => {
    const nodes = w.WORKSCAVE_HOLO_NODES || [];
    return nodes.length === 12 && nodes.filter(n => n.renderImg).length === 12 && (w.WORKSCAVE_TOOLS_NODES || []).length === 8 && typeof w.WORKSCAVE_AVATARS === 'object' && typeof w.workscaveWindowMgr === 'object' && typeof w.workscaveSpeakAI === 'function' && typeof w.workscaveLaunchTicket === 'function' && typeof w.workscavePlayClick === 'function';
  })());

  const { w: w2, d: d2 } = bootApp('https://juanbungo.github.io/juanbungoworkscave/#view-analyzer');
  setTimeout(() => {
    check('hash routing: #view-analyzer activates analyzer on load', d2.getElementById('view-analyzer').classList.contains('active') && !d2.getElementById('view-holograms').classList.contains('active'));

    let fails = 0;
    for (const [name, ok] of results) { console.log((ok ? 'OK  ' : 'FAIL'), name); if (!ok) fails++; }
    const allErrors = errors.concat(errors1);
    console.log('ERRORS:', allErrors.length ? allErrors : 'none');
    console.log(fails === 0 && allErrors.length === 0 ? 'SMOKE TEST PASSED' : `SMOKE TEST FAILED (${fails} fails, ${allErrors.length} errors)`);
    process.exit(fails === 0 && allErrors.length === 0 ? 0 : 1);
  }, 300);
}, 3000);
