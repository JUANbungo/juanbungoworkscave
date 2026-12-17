const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('<link rel="stylesheet" href="./style.css">', '')
  .replace('<script src="./dist/bundle.js" defer></script>', '')
  .replace(/<script src="https:\/\/cdn\.tailwindcss\.com"><\/script>/, '');

const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => { if (!/scrollTo|tailwind|credentials|getContext/.test(e.message)) errors.push(e.message); });

function bootApp(storage) {
  const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://juanbungo.github.io/juanbungoworkscave/', virtualConsole: vc, pretendToBeVisual: true });
  const w = dom.window, d = w.document;
  if (storage) for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
  const s = d.createElement('script');
  s.textContent = fs.readFileSync(path.join(root, 'dist', 'bundle.js'), 'utf8');
  d.body.appendChild(s);
  for (const f of ['holo-avatars-data.js', 'os-data.js', 'tools-data.js', 'holo-engine.js', 'tools-holo.js', 'holo-glue.js']) {
    const p = d.createElement('script');
    p.textContent = fs.readFileSync(path.join(root, f), 'utf8');
    d.body.appendChild(p);
  }
  return { w, d };
}

const { w, d } = bootApp();
const ACCESS_CODE = 'satan1206666';
const results = [];
const check = (name, ok) => results.push([name, !!ok]);

check('gate visible with LOADING screen on load', !d.getElementById('access-gate').classList.contains('hidden') && !d.getElementById('gate-boot').classList.contains('hidden') && d.getElementById('gate-auth').classList.contains('hidden'));
check('body scroll locked while gate is up', d.body.classList.contains('gate-locked'));

setTimeout(() => {
  check('boot progress bar advanced', parseFloat(d.getElementById('gate-boot-fill').style.width) > 0 || d.getElementById('gate-boot-fill').style.width === '100%');
}, 400);

setTimeout(() => {
  check('loading finished -> biometrics/code choice shown', !d.getElementById('gate-auth').classList.contains('hidden') && d.getElementById('gate-boot').classList.contains('hidden'));
  check('wrong code rejected (stays locked)', (() => { d.getElementById('gate-code').value = 'nope'; w.gateUnlockCode(); return !d.getElementById('access-gate').classList.contains('hidden'); })());
  d.getElementById('gate-code').value = ACCESS_CODE;
  w.gateUnlockCode();
}, 2700);

setTimeout(() => {
  check('ACCESS GRANTED flash shown', /ACCESS granted|accepted|granted/i.test(d.getElementById('gate-boot-step').textContent) || !d.getElementById('access-gate').classList.contains('hidden'));
  check('gate hidden after grant', d.getElementById('access-gate').classList.contains('hidden') && !d.body.classList.contains('gate-locked'));
  check('welcome banner on Home (greeting + badge)', !d.getElementById('welcome-banner').classList.contains('hidden') && /Agent Bungo/.test(d.getElementById('welcome-greet').textContent) && /AUTHENTICATED/.test(d.getElementById('welcome-badge').textContent));
  check('KB loaded (17 entries)', w.KB && w.KB.length === 17);
  check('GUIDE_MAP (10 guides)', w.GUIDE_MAP && Object.keys(w.GUIDE_MAP).length >= 10);
  check('clocks + changelog live', (d.getElementById('clock-london') || {}).textContent !== '' && d.getElementById('changelog').children.length > 0);
  check('globals exposed', ['showPage', 'toggleChat', 'analyzeProblem', 'offlineAnalyze'].every(f => typeof w[f] === 'function'));
  check('offlineAnalyze -> vpn', (() => { try { const r = w.offlineAnalyze('VPN error 809 on laptop', 'vpn', 2); return r && (r.id === 'vpn' || /vpn/i.test(r.title)); } catch (e) { errors.push('offlineAnalyze: ' + e.message); return false; } })());
  check('chat pill click opens panel', (() => { try { d.getElementById('chat-pill').click(); return !d.getElementById('chat-panel').classList.contains('hidden'); } catch (e) { errors.push('chat: ' + e.message); return false; } })());
  check('sidebar SPA switching', (() => { try { d.querySelector('.sidebar-link[data-target="analyzer"]').click(); return d.getElementById('analyzer').classList.contains('active-page'); } catch (e) { errors.push('router: ' + e.message); return false; } })());
  check('hologram sections + sidebar switch (active class)', (() => { try { d.querySelector('.sidebar-link[data-target="view-holograms"]').click(); const ok1 = d.getElementById('view-holograms').classList.contains('active') && d.getElementById('view-holograms').classList.contains('active-page'); d.querySelector('.sidebar-link[data-target="view-tools"]').click(); const ok2 = d.getElementById('view-tools').classList.contains('active'); d.querySelector('.sidebar-link[data-target="home"]').click(); return ok1 && ok2 && !!d.getElementById('holo-city-host') && !!d.getElementById('tools-holo-host'); } catch (e) { errors.push('holo: ' + e.message); return false; } })());
  check('holo engines data + inits exposed', typeof w.WORKSCAVE_HOLO_NODES !== 'undefined' && typeof w.WORKSCAVE_TOOLS_NODES !== 'undefined' && w.WORKSCAVE_HOLO_NODES.length > 0 && w.WORKSCAVE_TOOLS_NODES.length > 0);
  check('v10 holo surfaces (hosts, backdrops, taskbar, avatars, glue)', !!d.getElementById('holo-city-host') && !!d.getElementById('holo-window-backdrop') && !!d.getElementById('tool-window-backdrop') && !!d.getElementById('window-taskbar') && typeof w.WORKSCAVE_AVATARS === 'object' && typeof w.workscaveWindowMgr === 'object' && typeof w.workscaveSpeakAI === 'function' && typeof w.workscaveLaunchTicket === 'function');

  setTimeout(() => {
    const t2 = bootApp({ gateUntil: String(Date.now() + 60000) });
    setTimeout(() => {
      check('trusted reload: loading plays then skips auth', t2.d.getElementById('access-gate').classList.contains('hidden') && !t2.d.getElementById('welcome-banner').classList.contains('hidden'));
      let fails = 0;
      for (const [name, ok] of results) { console.log((ok ? 'OK  ' : 'FAIL'), name); if (!ok) fails++; }
      console.log('ERRORS:', errors.length ? errors : 'none');
      console.log(fails === 0 && errors.length === 0 ? 'SMOKE TEST PASSED' : `SMOKE TEST FAILED (${fails} fails, ${errors.length} errors)`);
      process.exit(fails === 0 && errors.length === 0 ? 0 : 1);
    }, 4200);
  }, 200);
}, 4600);
