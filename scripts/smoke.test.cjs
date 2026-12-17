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
vc.on('jsdomError', e => { if (!/scrollTo|tailwind|credentials/.test(e.message)) errors.push(e.message); });

const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://juanbungo.github.io/juanbungoworkscave/', virtualConsole: vc, pretendToBeVisual: true });
const { window } = dom;
const d = window.document;

const script = d.createElement('script');
script.textContent = fs.readFileSync(path.join(root, 'dist', 'bundle.js'), 'utf8');
d.body.appendChild(script);

const ACCESS_CODE = 'satan1206666';

const checks = {
  'gate locks the page on load': !d.getElementById('access-gate').classList.contains('hidden') && d.body.classList.contains('gate-locked'),
  'unlock with WRONG code rejected': (() => { d.getElementById('gate-code').value = 'wrong-code'; window.gateUnlockCode(); return !d.getElementById('access-gate').classList.contains('hidden'); })(),
  'unlock with correct code opens workspace': (() => { d.getElementById('gate-code').value = ACCESS_CODE; window.gateUnlockCode(); return true; })(),
};
// gateComplete waits 450ms before hiding — settle first, then run the rest
setTimeout(() => {
  checks['gate hidden after unlock'] = d.getElementById('access-gate').classList.contains('hidden') && !d.body.classList.contains('gate-locked');
  checks['welcome banner visible on Home'] = !d.getElementById('welcome-banner').classList.contains('hidden') && /Agent Bungo/.test(d.getElementById('welcome-greet').textContent);
  checks['welcome badge AUTHENTICATED'] = /AUTHENTICATED/.test(d.getElementById('welcome-badge').textContent);
  checks['KB loaded (17 entries)'] = window.KB && window.KB.length === 17;
  checks['GUIDE_MAP loaded (10 guides)'] = window.GUIDE_MAP && Object.keys(window.GUIDE_MAP).length >= 10;
  checks['clocks ticked'] = (d.getElementById('clock-london') || {}).textContent !== '';
  checks['changelog rendered'] = d.getElementById('changelog').children.length > 0 && d.getElementById('changelog').textContent.includes('v1.');
  checks['globals exposed'] = ['showPage', 'toggleChat', 'analyzeProblem', 'offlineAnalyze'].every(f => typeof window[f] === 'function');
  checks['offlineAnalyze -> vpn'] = (() => { try { const r = window.offlineAnalyze('VPN error 809 on laptop', 'vpn', 2); return r && (r.id === 'vpn' || /vpn/i.test(r.title)); } catch (e) { errors.push('offlineAnalyze: ' + e.message); return false; } })();
  checks['chat pill click opens panel'] = (() => { try { d.getElementById('chat-pill').click(); return !d.getElementById('chat-panel').classList.contains('hidden'); } catch (e) { errors.push('chat: ' + e.message); return false; } })();
  checks['sidebar SPA switching'] = (() => { try { d.querySelector('.sidebar-link[data-target="analyzer"]').click(); return d.getElementById('analyzer').classList.contains('active-page') && !d.getElementById('home').classList.contains('active-page'); } catch (e) { errors.push('router: ' + e.message); return false; } })();
  checks['gate skip on reload when trusted'] = (() => { try {
    const dom2 = new JSDOM(html, { runScripts: 'dangerously', url: 'https://juanbungo.github.io/juanbungoworkscave/', virtualConsole: vc, pretendToBeVisual: true, storageQuota: 10000000 });
    const w2 = dom2.window; const d2 = w2.document;
    w2.localStorage.setItem('gateUntil', String(Date.now() + 60000));
    const s2 = d2.createElement('script'); s2.textContent = fs.readFileSync(path.join(root, 'dist', 'bundle.js'), 'utf8'); d2.body.appendChild(s2);
    return d2.getElementById('access-gate').classList.contains('hidden') && !/hidden/.test(d2.getElementById('welcome-banner').className);
  } catch (e) { errors.push('reload: ' + e.message); return false; } })();

  console.log('ERRORS:', errors.length ? errors : 'none');
  for (const [k, v] of Object.entries(checks)) console.log((v ? 'OK  ' : 'FAIL'), k);
  const fails = Object.values(checks).filter(v => !v).length;
  console.log(fails === 0 && errors.length === 0 ? 'SMOKE TEST PASSED' : `SMOKE TEST FAILED (${fails} fails, ${errors.length} errors)`);
  process.exit(fails === 0 && errors.length === 0 ? 0 : 1);
}, 700);
