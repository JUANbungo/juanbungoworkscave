const fs = require('fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const html = fs.readFileSync('index.html', 'utf8')
  .replace('<link rel="stylesheet" href="./style.css">', '')
  .replace('<script src="./dist/bundle.js" defer></script>', '')
  .replace(/<script src="https:\/\/cdn\.tailwindcss\.com"><\/script>/, '');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => { if (!/scrollTo|tailwind/.test(e.message)) errors.push(e.message); });
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://juanbungo.github.io/juanbungoworkscave/', virtualConsole: vc, pretendToBeVisual: true });
const { window } = dom;
const d = window.document;
const script = d.createElement('script');
script.textContent = fs.readFileSync('dist/bundle.js', 'utf8');
d.body.appendChild(script);

const checks = {
  'KB 17 entries': window.KB && window.KB.length === 17,
  'GUIDE_MAP 10+': window.GUIDE_MAP && Object.keys(window.GUIDE_MAP).length >= 10,
  'clocks ticked': (d.getElementById('clock-london') || {}).textContent !== '',
  'changelog rendered with version pills': d.getElementById('changelog').children.length > 0 && d.getElementById('changelog').textContent.includes('v1.'),
  'globals exposed': ['showPage','toggleChat','analyzeProblem','offlineAnalyze','renderChangelog'].every(f => typeof window[f] === 'function'),
  'offlineAnalyze -> vpn': (() => { const r = window.offlineAnalyze('VPN error 809 on laptop', 'vpn', 2); return r && (r.id === 'vpn' || /vpn/i.test(r.title)); })(),
  'chat pill click opens panel': (() => { d.getElementById('chat-pill').click(); return !d.getElementById('chat-panel').classList.contains('hidden'); })(),
  'sidebar link click switches SPA view': (() => { const link = d.querySelector('.sidebar-link[data-target="analyzer"]'); link.click(); return d.getElementById('analyzer').classList.contains('active-page') && !d.getElementById('home').classList.contains('active-page'); })(),
  'chat offline reply works': (() => { const inp = d.getElementById('chat-input'); inp.value = 'vpn error 809'; try { window.chatSend(); return true; } catch (e) { errors.push('chatSend: ' + e.message); return false; } })(),
};
console.log('ERRORS:', errors.length ? errors : 'none');
for (const [k, v] of Object.entries(checks)) console.log((v ? 'OK  ' : 'FAIL'), k);
const fails = Object.values(checks).filter(v => !v).length;
console.log(fails === 0 && errors.length === 0 ? 'SMOKE TEST PASSED' : `SMOKE TEST FAILED (${fails} fails)`);
process.exit(fails === 0 && errors.length === 0 ? 0 : 1);
