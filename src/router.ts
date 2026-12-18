/*
 * router.ts — UI shell and application boot.
 * SPA hash router and page switcher, sidebar with hover/open behaviour and
 * scroll-spy, top bar auto-hide, drawer + modals, agent identity/avatar,
 * home update log, edge hint pills, keyboard shortcuts and the INIT sequence.
 */

/* ================= DRAWER, MODAL, MISC ================= */
function toggleDrawer(forceOpen) {
  var d = document.getElementById('drawer'), o = document.getElementById('drawer-overlay');
  var open = forceOpen !== undefined ? forceOpen : d.classList.contains('translate-x-full');
  d.classList.toggle('translate-x-full', !open);
  o.classList.toggle('hidden', !open);
  if (open) renderTickets();
}
function openApiModal() {
  document.getElementById('api-key-input').value = localStorage.getItem('mistral_api_key') || '';
  document.getElementById('api-model').value = localStorage.getItem('mistral_model') || 'mistral-small-latest';
  document.getElementById('api-modal').classList.remove('hidden');
}
function closeApiModal() { document.getElementById('api-modal').classList.add('hidden'); }
function saveApiSettings() {
  var k = document.getElementById('api-key-input').value.trim();
  if (k) localStorage.setItem('mistral_api_key', k);
  localStorage.setItem('mistral_model', document.getElementById('api-model').value);
  updateEngineStatus();
  closeApiModal();
  toast(k ? 'Mistral API settings saved' : 'Model saved — offline engine still active (no key)');
}
function clearApiSettings() {
  localStorage.removeItem('mistral_api_key');
  updateEngineStatus();
  closeApiModal();
  toast('API key removed — offline engine active');
}
function updateEngineStatus() {
  var el = document.getElementById('engine-status');
  if (localStorage.getItem('mistral_api_key')) {
    el.textContent = 'Mistral ' + (localStorage.getItem('mistral_model') || 'mistral-small-latest') + ' (offline fallback ready)';
    el.className = 'pill rounded-lg px-3 py-1.5 text-emerald-300';
  } else {
    el.textContent = 'Smart Offline Engine (no API key)';
    el.className = 'pill rounded-lg px-3 py-1.5 text-amber-300';
  }
}
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
  var ta = document.createElement('textarea');
  ta.value = text; document.body.appendChild(ta); ta.select();
  document.execCommand('copy'); document.body.removeChild(ta);
  return Promise.resolve();
}
function copyText(id, msg) {
  copyToClipboard(document.getElementById(id).value);
  toast(msg);
}
var toastTimer = null;
function toast(msg) {
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function() { t.classList.add('hidden'); }, 2600);
}

/* ================= AGENT IDENTITY & AVATAR ================= */
function warnAssets() {
  if (document.getElementById('asset-warn')) return;
  var d = document.createElement('div');
  d.id = 'asset-warn';
  d.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:60;max-width:360px;background:#241a33;border:1px solid #a855f7;color:#e7efe0;font:12px/1.5 ui-monospace,monospace;padding:10px 12px;border-radius:8px;box-shadow:0 0 16px rgba(168,85,247,.35)';
  d.innerHTML = '<b style="color:#c084fc">HUD assets hindi nakita.</b> Para lumabas ang animated background at mga HUD assets, buksan ang app sa GitHub Pages: <a href="https://juanbungo.github.io/juanbungoworkscave/" style="color:#cbb06a;text-decoration:underline">juanbungo.github.io/juanbungoworkscave</a> &mdash; o tiyaking katabi ng HTML ang mga folder (backgrounds/, hud/, icons/, buttons/, sidebars/).';
  document.body.appendChild(d);
}
function applyAssets() {
  var fav = document.getElementById('favicon'); if (fav) fav.href = './icons/icon-crest.svg';
  var logo = document.getElementById('logo-img');
  if (logo) { logo.src = './icons/icon-crest.svg';
    logo.onerror = function() { this.onerror = function() { warnAssets(); }; this.src = './icons/icon-crest.png'; }; }
}


function agentName() { return localStorage.getItem('itscc_agent_name') || 'Agent Bungo'; }
function agentRole() {
  var r = localStorage.getItem('itscc_agent_role');
  if (!r || r === 'Senior L1/L2 European Support Specialist') { r = 'Admin'; localStorage.setItem('itscc_agent_role', r); }
  return r;
}
function applyAgentIdentity() {
  var cpn = document.getElementById('chat-pill-name');
  if (cpn) cpn.textContent = agentName();
  document.getElementById('chat-head-name').textContent = agentName();
  document.getElementById('chat-head-role').textContent = agentRole();
}
function currentAvatar() {
  if (localStorage.getItem('itscc_agent_avatar_svg') === '1') return null;
  return localStorage.getItem('itscc_agent_avatar') || './assets/agent-avatar.png';
}
function applyAvatar() {
  var saved = currentAvatar();
  document.querySelectorAll('.agent-img').forEach(function(el) {
    el.classList.toggle('hidden', !saved);
    el.onerror = function() {
      el.classList.add('hidden');
      var svg = el.parentElement ? el.parentElement.querySelector('.agent-svg') : null;
      if (svg) { svg.classList.remove('hidden'); svg.innerHTML = AVATAR_SVG; }
    };
    if (saved) el.src = saved;
  });
document.querySelectorAll('.agent-svg').forEach(function(el) { el.classList.toggle('hidden', !!saved); el.innerHTML = AVATAR_SVG; });
}
var avatarZoomEl = document.getElementById('avatar-zoom');
function openAvatarZoom(ev) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  var saved = currentAvatar();
  var im = document.getElementById('avatar-zoom-img');
  var svg = document.getElementById('avatar-zoom-svg');
  if (saved) { im.src = saved; im.classList.remove('hidden'); svg.classList.add('hidden'); }
  else { svg.innerHTML = AVATAR_SVG; svg.classList.remove('hidden'); im.classList.add('hidden'); }
  avatarZoomEl.classList.add('open');
}
function closeAvatarZoom() { avatarZoomEl.classList.remove('open'); }
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeAvatarZoom(); });
document.getElementById('avatar-file').addEventListener('change', function() {
  var f = this.files && this.files[0];
  if (!f) return;
  var reader = new FileReader();
  reader.onload = function() {
    localStorage.removeItem('itscc_agent_avatar_svg');
    var img = new Image();
    img.onload = function() {
      var c = document.createElement('canvas');
      var s = Math.min(1, 256 / Math.max(img.width, img.height));
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      try { localStorage.setItem('itscc_agent_avatar', c.toDataURL('image/jpeg', 0.85)); }
      catch (e) { toast('Image too large for browser storage'); return; }
      applyAvatar();
      toast('Agent avatar saved');
    };
    img.src = reader.result as string;
  };
  reader.readAsDataURL(f);
});
function useSvgAvatar() { localStorage.setItem('itscc_agent_avatar_svg', '1'); applyAvatar(); toast('SVG avatar restored'); }
function restorePortrait() { localStorage.removeItem('itscc_agent_avatar_svg'); applyAvatar(); toast('Default portrait restored'); }

(function() {
  try { var saved = JSON.parse(localStorage.getItem('itscc_chat_log') || '[]'); if (Array.isArray(saved)) chatLog = saved.slice(-20); } catch (e) {}
  var fab = document.getElementById('chat-pill');
  if (fab) fab.classList.remove('hidden');
  if (!localStorage.getItem('itscc_chat_tip_dismissed')) document.getElementById('chat-tip').classList.remove('hidden');
})();
function dismissChatTip(ev) {
  if (ev) ev.stopPropagation();
  document.getElementById('chat-tip').classList.add('hidden');
  localStorage.setItem('itscc_chat_tip_dismissed', '1');
}

/* ================= SPA PAGE SWITCHER ================= */
function showPage(target) {
  if (PAGE_IDS.indexOf(target) === -1) target = 'home';
  document.querySelectorAll('.page-section').forEach(function(sec) {
    var on = sec.id === target;
    sec.classList.toggle('active-page', on);
    sec.classList.toggle('active', on);
  });
  document.querySelectorAll('.sidebar-link').forEach(function(link) {
    link.classList.toggle('active', link.getAttribute('data-target') === target);
  });
  window.scrollTo({ top: 0, behavior: 'instant' });
  var cleanUrl = location.pathname + location.search;
  if (target === 'home') {
    if (location.hash) {
      try { history.replaceState(null, '', cleanUrl); } catch (err) { location.hash = ''; }
    }
    return;
  }
  var wanted = '#' + target;
  if (location.hash !== wanted) {
    try { history.replaceState(null, '', wanted); } catch (err) { location.hash = wanted; }
  }
}
  window.dispatchEvent(new Event('resize'));
document.querySelectorAll('.sidebar-link').forEach(function(link) {
  link.addEventListener('click', function(e) {
    e.preventDefault();
    showPage(link.getAttribute('data-target'));
  });
});
(function() {
  try {
    if (location.hash || location.search) history.replaceState(null, '', location.pathname + location.search);
  } catch (err) {
    location.hash = '';
  }
  showPage('home');
})();

/* ================= HOME UPDATE LOG ================= */
function renderChangelog() {
  var box = document.getElementById('changelog');
  if (!box) return;
  box.innerHTML = CHANGELOG.map(function(e) {
    return '<div class="rounded-lg p-3" style="border:1px solid #2f3b26;background:#0d1209">'
      + '<div class="flex flex-wrap items-center gap-2 mb-1">'
      + '<span class="pill rounded px-2 py-0.5 text-[11px] font-bold" style="color:#e5c158;border:1px solid #4a4024">' + e.v + '</span>'
      + '<b class="text-xs text-slate-200">' + esc(e.title) + '</b>'
      + '<span class="ml-auto text-[10px] text-slate-500">' + esc(e.date) + '</span>'
      + '</div>'
      + '<ul class="list-disc list-inside text-xs text-slate-400 space-y-0.5">'
      + e.items.map(function(i) { return '<li>' + esc(i) + '</li>'; }).join('')
      + '</ul></div>';
  }).join('');
}

/* ================= SIDEBAR & SCROLL-SPY ================= */
function isDesktop() { return window.innerWidth >= 1280; }
function layoutSidebar() {
  var b = document.body;
  if (isDesktop()) {
    b.classList.add('sb-desktop');
    document.getElementById('sidebar').classList.remove('sb-mobile-open');
    document.getElementById('sidebar-ov').classList.add('hidden');
  } else {
    b.classList.remove('sb-desktop', 'sb-mini', 'sb-hover-open', 'sb-pinned');
  }
}
function toggleSidebar() {
  var b = document.body;
  if (isDesktop()) {
    b.classList.toggle('sb-pinned');
    b.classList.remove('sb-hover-open');
  } else {
    var open = document.getElementById('sidebar').classList.toggle('sb-mobile-open');
    document.getElementById('sidebar-ov').classList.toggle('hidden', !open);
  }
}
(function() {
  var edge = document.createElement('div');
  edge.id = 'sb-edge';
  document.body.appendChild(edge);
  function openHover() { if (isDesktop() && !document.body.classList.contains('sb-pinned')) document.body.classList.add('sb-hover-open'); }
  function closeHover() { document.body.classList.remove('sb-hover-open'); }
  edge.addEventListener('mouseenter', openHover);
  edge.addEventListener('mouseleave', closeHover);
  var sb = document.getElementById('sidebar');
  sb.addEventListener('mouseenter', openHover);
  sb.addEventListener('mouseleave', closeHover);
})();

function toggleContact(open) {
  document.getElementById('contact-modal').classList.toggle('hidden', !open);
  document.getElementById('contact-overlay').classList.toggle('hidden', !open);
}

window.addEventListener('resize', layoutSidebar);
(function() {
  var locked = false, t;
  window.addEventListener('scroll', function() {
    if (!locked) { locked = true; document.body.style.pointerEvents = 'none'; }
    clearTimeout(t);
    t = setTimeout(function() { document.body.style.pointerEvents = ''; locked = false; }, 120);
  }, { passive:true });
})();

/* ================= ACCESS GATE (BIOMETRICS + ACCESS CODE) ================= */

var GATE_CODE_SHA256 = '8ed1b7daf35b597d795997c82541630eb031e3be596053614c112d721f2535c8';
var GATE_TRUST_MS = 12 * 60 * 60 * 1000;
var GATE_CRED_KEY = 'gateCredId';
var GATE_UNTIL_KEY = 'gateUntil';

var GATE_BOOT_STEPS = [
  'Loading knowledge base\u2026',
  'Synchronising SLA clocks\u2026',
  'Restoring workspace state\u2026',
  'Verifying identity\u2026'
];
var gateBootTimer: any = null;

function gateBootShow(show: boolean): void {
  var boot = document.getElementById('gate-boot');
  var auth = document.getElementById('gate-auth');
  if (boot) boot.classList.toggle('hidden', !show);
  if (auth) auth.classList.toggle('hidden', show);
}

function gateRunBoot(onDone: () => void): void {
  var fill = document.getElementById('gate-boot-fill');
  var stepEl = document.getElementById('gate-boot-step');
  var pctEl = document.getElementById('gate-boot-pct');
  var pct = 0;
  if (gateBootTimer) clearInterval(gateBootTimer);
  gateBootTimer = setInterval(function () {
    pct = Math.min(100, pct + 5 + Math.floor(Math.random() * 9));
    if (fill) fill.style.width = pct + '%';
    if (pctEl) pctEl.textContent = pct + '%';
    if (stepEl) {
      var idx = Math.min(GATE_BOOT_STEPS.length - 1, Math.floor(pct / (100 / GATE_BOOT_STEPS.length)));
      stepEl.textContent = GATE_BOOT_STEPS[idx];
    }
    if (pct >= 100) {
      clearInterval(gateBootTimer);
      gateBootTimer = null;
      setTimeout(onDone, 350);
    }
  }, 170);
}

function gateBiometricsSupported(): boolean {
  return typeof (window as any).PublicKeyCredential !== 'undefined'
    && !!(navigator.credentials && navigator.credentials.create && navigator.credentials.get);
}

function gateIsUnlocked(): boolean {
  var until = Number(localStorage.getItem(GATE_UNTIL_KEY) || 0);
  return until > Date.now();
}

function gateError(msg: string): void {
  var el = document.getElementById('gate-error');
  if (el) el.textContent = msg || '';
  var lockStatus = document.getElementById('status-line');
  if (lockStatus && msg) lockStatus.textContent = msg;
}

function gateStatus(msg: string): void {
  var el = document.getElementById('gate-bio-status');
  if (el) el.textContent = msg || '';
}

function gateToggleCode(): void {
  var row = document.getElementById('gate-code-row');
  if (!row) return;
  row.classList.toggle('hidden');
  if (!row.classList.contains('hidden')) {
    var input = document.getElementById('gate-code') as HTMLInputElement;
    if (input) input.focus();
  }
}

function gateBufToB64Url(buf: ArrayBuffer): string {
  var bytes = new Uint8Array(buf);
  var bin = '';
  for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function gateB64UrlToBuf(b64: string): ArrayBuffer {
  var std = b64.replace(/-/g, '+').replace(/_/g, '/');
  while (std.length % 4) std += '=';
  var bin = atob(std);
  var bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

function gateRandomChallenge(): Uint8Array {
  var arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return arr;
}

async function gateUnlockBiometric(): Promise<void> {
  if (!gateBiometricsSupported()) {
    gateStatus('Biometrics not available on this device/browser — use the access code.');
    gateToggleCode();
    return;
  }
  var btn = document.getElementById('gate-bio-btn') as HTMLButtonElement | null;
  if (btn) btn.disabled = true;
  try {
    var credId = localStorage.getItem(GATE_CRED_KEY);
    if (!credId) {
      gateStatus('Setting up biometrics — follow your phone prompt\u2026');
      var cred = await navigator.credentials.create({ publicKey: {
        challenge: gateRandomChallenge() as unknown as BufferSource,
        rp: { id: location.hostname, name: 'Juan Bungo\u2019s Work Cave' },
        user: { id: gateRandomChallenge() as unknown as BufferSource, name: 'agent-bungo', displayName: 'Agent Bungo' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        timeout: 60000,
        attestation: 'none'
      } }) as PublicKeyCredential;
      localStorage.setItem(GATE_CRED_KEY, gateBufToB64Url(cred.rawId));
      gateComplete('Biometrics enrolled \u2014 welcome!');
      return;
    }
    gateStatus('Waiting for biometrics\u2026');
    const assertion = await navigator.credentials.get({ publicKey: {
      challenge: gateRandomChallenge() as unknown as BufferSource,
      rpId: location.hostname,
      allowCredentials: [{ type: 'public-key', id: gateB64UrlToBuf(credId) }],
      userVerification: 'required',
      timeout: 60000
    } });
    if (assertion) gateComplete('Biometrics verified.');
    else gateError('Verification cancelled.');
  } catch (err: any) {
    gateError(err && err.name === 'NotAllowedError'
      ? 'Biometrics cancelled or timed out \u2014 use the access code.'
      : 'Biometrics failed (' + ((err && err.name) || 'error') + ') \u2014 use the access code.');
    gateToggleCode();
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function gateUnlockCode(): Promise<void> {
  var input = (document.getElementById('passcode-input') || document.getElementById('gate-code')) as HTMLInputElement | null;
  var value = input ? input.value.trim() : '';
  if (!value) { gateError('Enter the access code.'); return; }
  try {
    if (crypto && crypto.subtle) {
      var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
      var hex = Array.from(new Uint8Array(buf)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      if (hex === GATE_CODE_SHA256) { gateComplete('Access code accepted.'); return; }
      gateError('Wrong access code.');
      return;
    }
  } catch (e) { /* fall through to plain check */ }
  if (value === 'satan1206666') { gateComplete('Access code accepted.'); return; }
  gateError('Wrong access code.');
}

function gateComplete(msg: string): void {
  if ((window as any).workscaveTerminalStop) (window as any).workscaveTerminalStop();
  localStorage.setItem(GATE_UNTIL_KEY, String(Date.now() + GATE_TRUST_MS));
  gateError('');
  gateStatus('');
  var lockStatus = document.getElementById('status-line');
  if (lockStatus) lockStatus.textContent = (msg || 'Access granted.') + ' \u2713';
  document.body.classList.remove('gate-locked');
  if ((window as any).workscaveUnlockCinematic) (window as any).workscaveUnlockCinematic();
  renderWelcome();
  if ((window as any).workscaveRenderProgress) (window as any).workscaveRenderProgress();
}

function gateAttemptScan(): void {
  gateComplete('Biometric scan accepted.');
}

async function gateAttemptCode(): Promise<void> {
  var input = document.getElementById('passcode-input') as HTMLInputElement | null;
  var value = input ? input.value.trim() : '';
  if (!value) { gateError('Enter the passcode.'); return; }
  try {
    if (crypto && crypto.subtle) {
      var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
      var hex = Array.from(new Uint8Array(buf)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      if (hex === GATE_CODE_SHA256) { gateComplete('Access code accepted.'); return; }
      gateError('Invalid passcode. Access denied.');
      if ((window as any).workscaveAccessDenied) (window as any).workscaveAccessDenied('\u26a0 WARNING: ACCESS DENIED // INVALID PASSCODE');
      return;
    }
  } catch (e) { /* fall through to plain check */ }
  if (value === 'satan1206666') { gateComplete('Access code accepted.'); return; }
  gateError('Invalid passcode. Access denied.');
  if ((window as any).workscaveAccessDenied) (window as any).workscaveAccessDenied('\u26a0 WARNING: ACCESS DENIED // INVALID PASSCODE');
}

function gateGuestDemo(): void {
  if ((window as any).workscaveStopAllLockscreenAudio) (window as any).workscaveStopAllLockscreenAudio();
  if ((window as any).workscaveTerminalStop) (window as any).workscaveTerminalStop();
  gateError('');
  gateStatus('');
  document.body.classList.remove('gate-locked');
  if ((window as any).workscaveUnlockCinematic) (window as any).workscaveUnlockCinematic();
  var lockStatus = document.getElementById('status-line');
  if (lockStatus) lockStatus.textContent = 'LIVE DEMO MODE \u2014 guest / recruiter access granted. \u2713';
  renderWelcome();
}

function workscaveRelock(): void {
  localStorage.removeItem(GATE_UNTIL_KEY);
  document.body.classList.add('gate-locked');
  if ((window as any).workscaveLockOn) (window as any).workscaveLockOn();
}

function workscaveGateLocked(): boolean {
  return document.body.classList.contains('gate-locked');
}
(window as any).gateAttemptScan = gateAttemptScan;
(window as any).gateAttemptCode = gateAttemptCode;
(window as any).workscaveGuestDemo = gateGuestDemo;
(window as any).workscaveRelock = workscaveRelock;
(window as any).workscaveGateLocked = workscaveGateLocked;

function renderWelcome(): void {
  var banner = document.getElementById('welcome-banner');
  if (!banner) return;
  var h = new Date().getHours();
  var greet = h < 5 ? 'Working the night shift?' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  var greetEl = document.getElementById('welcome-greet');
  var subEl = document.getElementById('welcome-sub');
  var badgeEl = document.getElementById('welcome-badge');
  if (greetEl) greetEl.textContent = greet + ', Agent Bungo';
  if (subEl) subEl.textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()) + ' \u00b7 ' + fmtTime('Europe/Berlin') + ' CET \u00b7 workspace unlocked';
  if (badgeEl) badgeEl.textContent = 'AUTHENTICATED \u2713';
  banner.classList.remove('hidden');
}

function gateInit(): void {
  var lockScreen = document.getElementById('lock-screen');
  if (!lockScreen) return;
  document.body.classList.add('gate-locked');
  var bootOverlay = document.getElementById('gate-boot-overlay');
  var revealLock = function (): void {
    if (bootOverlay) bootOverlay.classList.add('hidden');
    if (gateIsUnlocked()) {
      document.body.classList.remove('gate-locked');
      return;
    }
    if ((window as any).workscaveLockOn) (window as any).workscaveLockOn();
  };
  if (bootOverlay) {
    bootOverlay.classList.remove('hidden');
    gateRunBoot(revealLock);
  } else if ((window as any).workscaveLockOn) {
    (window as any).workscaveLockOn();
  }
}

/* ================= LEARNING / PRO MODE ================= */
function applyUiMode(): void {
  var pro = localStorage.getItem('workscaveUiMode') === 'pro';
  document.body.classList.toggle('pro-mode', pro);
  var btn = document.getElementById('mode-toggle-btn');
  if (btn) btn.textContent = pro ? '\u26A1 Pro Mode' : '\uD83C\uDF93 Learning Mode';
}
function toggleUiMode(): void {
  var pro = localStorage.getItem('workscaveUiMode') === 'pro';
  localStorage.setItem('workscaveUiMode', pro ? 'learning' : 'pro');
  applyUiMode();
  toast(pro ? 'Shift Pro Mode \u2014 compact layout, quick actions' : 'Learning Mode \u2014 guided explanations on');
}
(window as any).toggleUiMode = toggleUiMode;
applyUiMode();

/* ================= INIT ================= */
function updateOpenBadges(): void {
  var zones: Array<[string, string]> = [['open-london', 'Europe/London'], ['open-cet', 'Europe/Berlin']];
  for (var i = 0; i < zones.length; i++) {
    var badge = document.getElementById(zones[i][0]);
    if (!badge) continue;
    try {
      var hour = parseInt(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: zones[i][1] }).format(new Date()), 10);
      var open = hour >= 8 && hour < 18;
      badge.textContent = open ? 'OPEN' : 'OFF-HOURS';
      badge.className = 'open-badge ' + (open ? 'open-badge-on' : 'open-badge-off');
    } catch (err) { /* Intl timezone unsupported: leave badge empty */ }
  }
}
updateOpenBadges();
setInterval(updateOpenBadges, 30000);
tickClocks();
setInterval(tickClocks, 1000);
setInterval(function() { tickSlaTimer(); }, 1000);
setInterval(function() { if (!document.getElementById('drawer').classList.contains('translate-x-full')) renderTickets(); }, 1000);
updateEngineStatus();
renderTickets();
state.ticketRef = autoTicketRef();
document.getElementById('ticket-ref').value = state.ticketRef;
renderWorkNote();
applyAgentIdentity();
applyAvatar();
gateInit();

/* ================= TOP BAR AUTO-HIDE + PIN ================= */
function toggleTopPin() {
  var on = document.body.classList.toggle('top-pinned');
  var btn = document.getElementById('top-pin');
  if (btn) { btn.classList.toggle('on', on); btn.title = on ? 'Header pinned — click to unpin' : 'Pin header visible'; }
  toast(on ? 'Header pinned visible' : 'Header auto-hide restored');
}
(function() {
  var edge = document.createElement('div');
  edge.id = 'top-edge';
  document.body.appendChild(edge);
  function open() {
    document.body.classList.add('top-hover');
    var h = document.getElementById('edge-hint-top');
    if (h) { h.classList.add('hidden'); }
    localStorage.setItem('itscc_hint_top', '1');
  }
  function close() {
    if (document.getElementById('contact-modal') && !document.getElementById('contact-modal').classList.contains('hidden')) return;
    document.body.classList.remove('top-hover');
  }
  edge.addEventListener('mouseenter', open);
  var bar = document.querySelector('body > header');
  if (bar) {
    bar.addEventListener('mouseenter', function() { document.body.classList.add('top-hover'); });
    bar.addEventListener('mouseleave', close);
  }
})();

/* ================= ABOUT PROJECT MODAL ================= */
function toggleAbout(open) {
  document.getElementById('about-modal').classList.toggle('hidden', !open);
  document.getElementById('about-overlay').classList.toggle('hidden', !open);
}

/* ================= EDGE HINT PILLS ================= */
(function() {
  function make(id, text, side) {
    var el = document.createElement('div');
    el.id = id;
    el.textContent = text;
    document.body.appendChild(el);
  }
  if (!localStorage.getItem('itscc_hint_top')) make('edge-hint-top', '\u25BE TOP BAR', 'top');
  if (!localStorage.getItem('itscc_hint_left')) make('edge-hint-left', '\u2630 SECTIONS', 'left');
  var sbEdge = document.getElementById('sb-edge');
  if (sbEdge) sbEdge.addEventListener('mouseenter', function() {
    var h = document.getElementById('edge-hint-left');
    if (h) { h.classList.add('hidden'); localStorage.setItem('itscc_hint_left', '1'); }
  }, { once:true });
})();

/* ================= KEYBOARD SHORTCUTS ================= */
document.addEventListener('keydown', function(e) {
  var tag = ((e.target as HTMLElement) && (e.target as HTMLElement).tagName) || '';
  var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    analyzeProblem();
    return;
  }
  if (typing || e.ctrlKey || e.metaKey) return;
  if (e.altKey && e.key >= '0' && e.key <= '9') {
    e.preventDefault();
    var links = document.querySelectorAll('.sidebar-link');
    var link = links[parseInt(e.key, 10)];
    if (link) showPage(link.getAttribute('data-target'));
    return;
  }
  if (e.altKey && (e.key === 'e' || e.key === 'E')) {
    e.preventDefault();
    copyToClipboard(document.getElementById('email-body').value || document.getElementById('worknote-output').value || '');
    toast('Email copied (Alt+E)');
    return;
  }
  if (e.altKey && (e.key === 'n' || e.key === 'N')) {
    e.preventDefault();
    queueNew();
  }
});

renderQueueStrip();
renderMacros();
renderGuidesLibrary();
renderChangelog();
if (!localStorage.getItem('itscc_visited')) {
  localStorage.setItem('itscc_visited', '1');
  runDemoTicket();
}
applyAssets();
(function initHoloEngines() {
  var start = function() {
    try { if ((window as any).initWorkscaveHoloCity) (window as any).initWorkscaveHoloCity(); } catch (err) { console.error('Workscave 3D OS City init failed:', err); }
    try { if ((window as any).initWorkscaveToolsHolo) (window as any).initWorkscaveToolsHolo(); } catch (err) { console.error('Workscave tools hologram init failed:', err); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else setTimeout(start, 0);
})();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(function () {});
}
layoutSidebar();
if (localStorage.getItem('itscc_matrix') === '0') {
  document.body.classList.add('matrix-off');
  document.getElementById('matrix-state').textContent = 'OFF';
}
setInterval(function() {
  var h = document.getElementById('eu-hours-badge').textContent;
  document.getElementById('sb-hours').textContent = h;
  document.getElementById('sb-tickets').textContent = document.getElementById('ticket-count').textContent;
  var eng = localStorage.getItem('mistral_api_key') ? ('Mistral ' + (localStorage.getItem('mistral_model') || 'mistral-small-latest')) : 'offline';
  var he = document.getElementById('hero-engine'); if (he) he.textContent = eng;
  var ae = document.getElementById('agent-engine'); if (ae) ae.textContent = eng;
}, 1000);
