const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('<link rel="stylesheet" href="./style.css">', '')
  .replace(/<script src="[^"]*"><\/script>/g, '');

const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => { if (!/scrollTo|tailwind|credentials|getContext|pointer|not implemented/i.test(e.message)) errors.push(e.message); });

const BUNDLE = fs.readFileSync(path.join(root, 'dist', 'bundle.js'), 'utf8');
const SCRIPTS = ['holo-avatars-data.js', 'os-data.js', 'tools-data.js', 'intro-city-stub', 'holo-girl-3d.js', 'holo-glue.js', 'terminal-init.js', 'chat-commands.js', 'command-palette.js', 'progress-dashboard.js'];

function bootApp(url, storage) {
  const dom = new JSDOM(html, { runScripts: 'dangerously', url: url || 'https://juanbungo.github.io/juanbungoworkscave/', virtualConsole: vc, pretendToBeVisual: true });
  const w = dom.window, d = w.document;

  w.AudioContext = function () {
    const ramp = () => {};
    const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, value: 0 });
    const node = { connect() {}, start() {}, stop() {}, type: '', frequency: param(), Q: param(), gain: param() };
    return { state: 'running', resume() {}, currentTime: 0, destination: {}, createOscillator: () => node, createGain: () => node, createBiquadFilter: () => node };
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
  w.initWorkscaveIntroCity = () => { w.__introInited = true; };
  let matrixWelcomeFired = false;
  w.workscavePlayMatrixWelcome = (done) => { matrixWelcomeFired = true; if (done) setTimeout(done, 50); };
  w.__matrixWelcomeFired = () => matrixWelcomeFired;
  w.__intro = intro;

  if (storage) for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);

  const bundle = d.createElement('script');
  bundle.textContent = BUNDLE;
  d.body.appendChild(bundle);
  for (const f of SCRIPTS) {
    if (f === 'intro-city-stub') continue;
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

// ---- Boot 1: fresh visitor, lock shown ----
const { w, d } = bootApp();

check('v12 lock screen shown on load (workspace locked)', !!d.getElementById('lock-screen') && !d.getElementById('lock-screen').classList.contains('unlocked') && d.body.classList.contains('gate-locked'));
check('holo boot/loading intro overlay shown on fresh visit', !!d.getElementById('gate-boot-overlay') && !d.getElementById('gate-boot-overlay').classList.contains('hidden') && !!d.getElementById('gate-boot-fill'));
check('v15 surfaces (denied banner, radial gauge, ripple host, holo loaders, burst ring)', !!d.getElementById('denied-alert-banner') && !!d.getElementById('bio-gauge-arc') && !!d.getElementById('bio-ripple-host') && !!d.getElementById('bio-burst-ring') && !!d.getElementById('city-holo-loader') && !!d.getElementById('tools-holo-loader') && typeof w.workscaveAccessDenied === 'function' && typeof w.workscavePlayHoloBoot === 'function');
check('holo model fit + debug box APIs (Box3 auto-fit, workscaveHoloDebugBox)', typeof w.WorkscaveHoloModelParsers.fitGeometry === 'function' && typeof w.workscaveHoloDebugBox === 'function');
check('holo girl color API: 6 presets, cycle + labels + HUD buttons + localStorage persist', (() => {
  try {
    const presetKeys = Object.keys(w.WORKSCAVE_HOLO_COLOR_PRESETS || {});
    if (presetKeys.length !== 6) return false;
    if (!d.getElementById('holo-color-btn') || !d.getElementById('tools-color-btn')) return false;
    if (typeof w.workscaveSetHoloColors !== 'function' || typeof w.workscaveSetHoloColorPreset !== 'function') return false;
    if (!w.WorkscaveHoloModelParsers || typeof w.WorkscaveHoloModelParsers.parseGLB !== 'function') return false;
    const p = w.workscaveSetHoloColorPreset('matrix');
    if (!p || p.label !== 'Matrix Green') return false;
    if (w.localStorage.getItem('workscaveHoloColorPreset') !== 'matrix') return false;
    const p2 = w.workscaveCycleHoloColor();
    if (!p2 || p2.label !== 'Red Alert' || w.workscaveGetHoloColorPreset() !== 'crimson') return false;
    w.workscaveSetHoloColorPreset('gold');
    return w.workscaveGetHoloColorLabel() === 'Cyber Gold';
  } catch (e) { errors1.push('color: ' + e.message); return false; }
})());
check('all legacy pages still present (home, agent, analyzer, academy, guides + 2 holo views)', ['home', 'agent', 'analyzer', 'academy', 'guides', 'view-holograms', 'view-tools'].every(id => !!d.getElementById(id)));
check('hologram sidebar links + Lock button present', !!d.querySelector('.sidebar-link[data-target="view-holograms"]') && !!d.querySelector('.sidebar-link[data-target="view-tools"]') && !!d.getElementById('lock-btn-top'));
check('intro-city boots only while locked (cruise mode)', w.__intro.mode === 'cruise' && w.__introInited === true);
check('terminal init: INITIALIZE overlay + countdown + terminated screen present while locked', !!d.getElementById('terminal-init-overlay') && !!d.getElementById('terminal-countdown') && !!d.getElementById('terminal-terminated') && typeof w.workscaveTerminalStop === 'function');
check('sidebar grouped: Command Center + 3D Hologram Hub titles, unique numbering', (() => {
  const nav = Array.from(d.querySelectorAll('nav .sb-sec-title')).map(t => t.textContent.trim());
  if (!nav.includes('Command Center') || !nav.includes('3D Hologram Hub')) return false;
  const nums = Array.from(d.querySelectorAll('.sidebar-link .font-mono')).map(s => s.textContent.trim());
  const count = {}; return nums.every(n => (count[n] = (count[n] || 0) + 1) <= (n === '00' ? 1 : 2)) && nums.filter(n => n === '01').length === 2;
})());
check('header: OPEN/OFF-HOURS badges + global mute button + guest demo button present', (() => {
  try {
    const l = d.getElementById('open-london'), c = d.getElementById('open-cet');
    const badgesOk = !!l && !!c && /^(OPEN|OFF-HOURS)$/.test(l.textContent) && /^(OPEN|OFF-HOURS)$/.test(c.textContent);
    const muted1 = w.workscaveToggleMute();
    const muted1State = muted1 === true && d.body.classList.contains('audio-muted') && w.localStorage.getItem('workscaveAudioMuted') === '1';
    const muted2 = w.workscaveToggleMute();
    const muted2State = muted2 === false && !d.body.classList.contains('audio-muted');
    return badgesOk && muted1State && muted2State && !!d.getElementById('audio-mute-btn') && !!d.getElementById('guest-demo-btn');
  } catch (e) { errors1.push('polish: ' + e.message); return false; }
})());

setTimeout(() => {
  check('biometric hold ramps scanning mode + progress', (() => {
    try {
      d.getElementById('bio-pad').dispatchEvent(new w.Event('pointerdown', { bubbles: true }));
      return true;
    } catch (e) { errors1.push('scan: ' + e.message); return false; }
  })());
}, 200);

setTimeout(() => {
  check('scan progresses (mode=scanning, fill > 0)', w.__intro.mode === 'scanning' && parseFloat(d.getElementById('progress-fill').style.width) > 0);
  d.getElementById('bio-pad').dispatchEvent(new w.Event('pointerup', { bubbles: true }));
}, 900);

setTimeout(() => {
  check('early release eases back to cruise + resets', w.__intro.mode === 'cruise' && parseFloat(d.getElementById('progress-fill').style.width) === 0);
  d.getElementById('terminal-init-overlay').click();
  check('terminal countdown running after first lockscreen interaction (biometric pad tap started it)', !d.getElementById('terminal-countdown').classList.contains('hidden') && /T-\d+s/.test(d.getElementById('terminal-countdown').textContent));
  d.getElementById('passcode-input').value = 'nope';
  d.getElementById('unlock-btn').click();
  check('wrong passcode rejected (stays locked)', !d.getElementById('lock-screen').classList.contains('unlocked') && d.body.classList.contains('gate-locked') && /invalid/i.test(d.getElementById('status-line').textContent));
  d.getElementById('passcode-input').value = ACCESS_CODE;
  d.getElementById('unlock-btn').click();
}, 1600);

setTimeout(() => {
  check('unlock succeeded (warp + glitch + matrix welcome + workspace open)', d.getElementById('lock-screen').classList.contains('unlocked') && !d.body.classList.contains('gate-locked') && w.__matrixWelcomeFired());
  check('auth success stops terminal countdown (both audios reset, no terminated screen)', d.getElementById('terminal-countdown').classList.contains('hidden') && d.getElementById('lock-screen').classList.contains('hidden') === false && !d.getElementById('lock-screen').classList.contains('ti-terminated') && d.getElementById('terminal-terminated').classList.contains('hidden'));
  check('boot/loading overlay finished & hidden after unlock', d.getElementById('gate-boot-overlay').classList.contains('hidden') && d.getElementById('lock-screen').classList.contains('unlocked'));
  check('welcome banner on Home (greeting + AUTHENTICATED badge)', !d.getElementById('welcome-banner').classList.contains('hidden') && /Agent Bungo/.test(d.getElementById('welcome-greet').textContent) && /AUTHENTICATED/.test(d.getElementById('welcome-badge').textContent));
  check('KB loaded (23 entries) + GUIDE_MAP (10 guides)', w.KB && w.KB.length === 23 && w.GUIDE_MAP && Object.keys(w.GUIDE_MAP).length >= 10);
  check('chat pill opens panel', (() => { try { d.getElementById('chat-pill').click(); return !d.getElementById('chat-panel').classList.contains('hidden'); } catch (e) { errors1.push('chat: ' + e.message); return false; } })());
  check('sidebar SPA switching incl. hologram views (active + active-page)', (() => {
    try {
      d.querySelector('.sidebar-link[data-target="view-holograms"]').click();
      const ok1 = d.getElementById('view-holograms').classList.contains('active') && d.getElementById('view-holograms').classList.contains('active-page');
      d.querySelector('.sidebar-link[data-target="analyzer"]').click();
      const ok2 = d.getElementById('analyzer').classList.contains('active-page');
      return ok1 && ok2;
    } catch (e) { errors1.push('nav: ' + e.message); return false; }
  })());
  check('offlineAnalyze -> vpn', (() => { try { const r = w.offlineAnalyze('VPN error 809 on laptop', 'vpn', 2); return r && (r.id === 'vpn' || /vpn/i.test(r.title)); } catch (e) { errors1.push('analyze: ' + e.message); return false; } })());
  check('v12 holo surfaces (hosts, backdrops, taskbar, glitch, matrix, avatars, window mgr)', !!d.getElementById('holo-city-host') && !!d.getElementById('tools-holo-host') && !!d.getElementById('holo-window-backdrop') && !!d.getElementById('tool-window-backdrop') && !!d.getElementById('window-taskbar') && !!d.getElementById('intro-glitch-layer') && !!d.getElementById('matrix-welcome-overlay') && typeof w.WORKSCAVE_AVATARS === 'object' && typeof w.workscaveWindowMgr === 'object');
  check('holo data: 12 OS nodes w/ building renders, 8 tools', (() => {
    const nodes = w.WORKSCAVE_HOLO_NODES || [];
    return nodes.length === 12 && nodes.filter(n => n.renderImg).length === 12 && (w.WORKSCAVE_TOOLS_NODES || []).length === 8;
  })());
  check('Lock Workspace re-locks (intro resumes, gate-locked back)', (() => {
    try {
      d.getElementById('lock-btn-top').click();
      return d.body.classList.contains('gate-locked') && !d.getElementById('lock-screen').classList.contains('unlocked') && !w.__intro.paused;
    } catch (e) { errors1.push('relock: ' + e.message); return false; }
  })());
  check('Guest / Recruiter Demo Access unlocks straight into Live Demo Mode (no lockout sequence)', (() => {
    try {
      d.getElementById('guest-demo-btn').click();
      return !d.body.classList.contains('gate-locked') && /LIVE DEMO MODE/i.test(d.getElementById('status-line').textContent) && d.getElementById('terminal-countdown').classList.contains('hidden');
    } catch (e) { errors1.push('guest: ' + e.message); return false; }
  })());

  check('slash commands: /help injects categorized command list into chat', (() => {
    try {
      const before = w.chatLog.length;
      w.workscaveSlashRun('/help');
      const entry = w.chatLog[w.chatLog.length - 1];
      return w.chatLog.length > before && /Slash Commands|\/triage|\/escalate/i.test(entry.text || entry || '');
    } catch (e) { errors1.push('slash-help: ' + e.message); return false; }
  })());
  check('slash commands: /exam L1 serves interactive question', (() => {
    try {
      const before = w.chatLog.length;
      w.workscaveSlashRun('/exam L1');
      const entry = String((w.chatLog[w.chatLog.length - 1] || {}).text || '');
      return w.chatLog.length > before && /\/exam a/.test(entry) && /[A-D]\. /.test(entry) && /L1/.test(entry);
    } catch (e) { errors1.push('slash-exam: ' + e.message); return false; }
  })());
  check('slash commands: /explain dns + /macros respond', (() => {
    try {
      w.workscaveSlashRun('/explain dns');
      const e1 = String(w.chatLog[w.chatLog.length - 1].text || '');
      w.workscaveSlashRun('/macros');
      const e2 = String(w.chatLog[w.chatLog.length - 1].text || '');
      return /dns/i.test(e1) && /macro/i.test(e2);
    } catch (e) { errors1.push('slash-explain: ' + e.message); return false; }
  })());
  check('slash autocomplete popup appears on "/" in chat input', (() => {
    try {
      const inp = d.getElementById('chat-input');
      inp.value = '/';
      inp.dispatchEvent(new w.Event('input', { bubbles: true }));
      return !!d.getElementById('chat-slash-pop');
    } catch (e) { errors1.push('slash-pop: ' + e.message); return false; }
  })());
  check('command palette: toggle exists and opens/closes #cmdk-overlay', (() => {
    try {
      if (typeof w.workscaveToggleCommandPalette !== 'function') return false;
      w.workscaveToggleCommandPalette();
      const opened = d.getElementById('cmdk-overlay') && d.getElementById('cmdk-overlay').style.display !== 'none';
      w.workscaveToggleCommandPalette();
      const closed = d.getElementById('cmdk-overlay').style.display === 'none';
      return opened && closed;
    } catch (e) { errors1.push('cmdk: ' + e.message); return false; }
  })());
  check('mode toggle: flips body.pro-mode + persists workscaveUiMode', (() => {
    try {
      if (typeof w.toggleUiMode !== 'function') return false;
      const before = d.body.classList.contains('pro-mode');
      w.toggleUiMode();
      const after = d.body.classList.contains('pro-mode');
      const saved = w.localStorage.getItem('workscaveUiMode');
      return before !== after && saved === (after ? 'pro' : 'learning');
    } catch (e) { errors1.push('mode: ' + e.message); return false; }
  })());
  check('mode-toggle + CmdK buttons present in top bar', !!d.getElementById('mode-toggle-btn') && !!d.getElementById('cmdk-btn'));
  check('academy: EXAM_BANK >= 48 with L4 + AI tiers', w.EXAM_BANK && w.EXAM_BANK.length >= 48 && w.EXAM_BANK.some(q => q.lv === 4) && w.EXAM_BANK.some(q => q.lv === 5));
  check('triage: alias norm + cli commands + escalation ladder in offlineAnalyze', (() => {
    try {
      const r = w.offlineAnalyze('blue screen of death laptop', 'auto', 3);
      return r && Array.isArray(r.cli) && r.cli.length > 0 && typeof r.escalationLadder === 'string' && /L2/.test(r.escalationLadder);
    } catch (e) { errors1.push('triage2: ' + e.message); return false; }
  })());

  check('terminal init overlay can actually hide (.hidden beats #display:flex)', /#terminal-init-overlay\.hidden\s*{\s*display:\s*none/.test(fs.readFileSync(path.join(root, 'style.css'), 'utf8')));
  check('progress dashboard: renders after unlock with streak + achievements', (() => {
    try {
      if (typeof w.workscaveRenderProgress !== 'function' || typeof w.workscaveTouchStreak !== 'function') return false;
      const card = d.getElementById('progress-card');
      const streakOk = w.workscaveTouchStreak() >= 1;
      const st = JSON.parse(w.localStorage.getItem('workscaveStreak') || '{}');
      return !!card && streakOk && st.count >= 1 && /AGENT PROGRESS/.test(card.textContent) && /Achievements/.test(card.textContent) && /DAY STREAK/.test(card.textContent);
    } catch (e) { errors1.push('progress: ' + e.message); return false; }
  })());

  // ---- Boot 2: trusted device (gateUntil in future) -> straight in, no lock ----
  const t2 = bootApp('https://juanbungo.github.io/juanbungoworkscave/', { gateUntil: String(Date.now() + 60000) });
  setTimeout(() => {
    check('every visit replays the intro: boot overlay + lock shown even for trusted device', t2.d.body.classList.contains('gate-locked') && !t2.d.getElementById('gate-boot-overlay').classList.contains('hidden') && !t2.d.getElementById('lock-screen').classList.contains('unlocked'));

    // ---- Boot 3: refresh always lands on Home (hash cleared) ----
    const t3 = bootApp('https://juanbungo.github.io/juanbungoworkscave/#view-tools', { gateUntil: String(Date.now() + 60000) });
    setTimeout(() => {
      check('refresh always lands on Home with clean URL (no hash)', t3.d.getElementById('home').classList.contains('active') && !t3.d.getElementById('view-tools').classList.contains('active') && !t3.w.location.hash);

      let fails = 0;
      for (const [name, ok] of results) { console.log((ok ? 'OK  ' : 'FAIL'), name); if (!ok) fails++; }
      const allErrors = errors.concat(errors1);
      console.log('ERRORS:', allErrors.length ? allErrors : 'none');
      console.log(fails === 0 && allErrors.length === 0 ? 'SMOKE TEST PASSED' : `SMOKE TEST FAILED (${fails} fails, ${allErrors.length} errors)`);
      process.exit(fails === 0 && allErrors.length === 0 ? 0 : 1);
    }, 400);
  }, 400);
}, 3000);
