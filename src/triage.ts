/*
 * triage.ts — analysis and workflow engines.
 * Toolkit auto-selection, shared state, SLA timers, the offline triage engine,
 * visual guides library, command explainer, email + work-note generators,
 * ticket queue, quick presets, the Smart Triage chat pop-up, the Learn Academy,
 * multi-ticket queue bar, escalation packets, macros vault and live demo mode.
 */

/* ================= TOOLKIT AUTO-SELECTION ================= */
function recommendToolkit(problemText, platform) {
  var t = (problemText || '').toLowerCase();
  var scores = {};
  Object.keys(TOOLKIT).forEach(function(cat) {
    TOOLKIT[cat].tools.forEach(function(tool) { scores[tool.id] = 0; });
  });
  function bump(ids, n) { (ids || []).forEach(function(id) { if (scores[id] !== undefined) scores[id] += n; }); }
  KB.forEach(function(entry) {
    if (entry.match.some(function(k) { return t.indexOf(k) !== -1; })) bump(entry.tools, 3);
  });
  var platformMap = {
    'windows': ['taskmgr','powershell','eventviewer','sysinternals','anydesk','teamviewer','rdp'],
    'mobile': ['intune','anydesk','teamviewer'],
    'identity': ['gws-admin','ad','intune'],
    'vpn': ['ping','tracert','nslookup','netstat','wireshark','anydesk','teamviewer'],
    'm365': ['gws-gmail','powershell','eventviewer'],
    'hardware': ['hwmonitor','memtest86','crystaldiskinfo','anydesk'],
    'security': ['eventviewer','powershell','sysinternals','intune','crystaldiskinfo']
  };
  if (platform !== 'auto') bump(platformMap[platform] || [], 2);
  if (t.indexOf('printer') !== -1) bump(['anydesk','teamviewer','powershell'], 2);
  if (t.indexOf('deploy') !== -1 || t.indexOf('install') !== -1) bump(['pdq','sccm','intune'], 3);
  if (t.indexOf('group') !== -1 || t.indexOf('gpo') !== -1 || t.indexOf('policy') !== -1) bump(['ad','intune'], 2);
  if (t.indexOf('chrome') !== -1) bump(['gws-admin'], 2);
  if (t.indexOf('ticket') !== -1 || t.indexOf('sla') !== -1) bump(['servicenow','jsm','freshservice','zendesk'], 1);
  if (t.indexOf('log') !== -1 || t.indexOf('event') !== -1 || t.indexOf('crash') !== -1 || t.indexOf('bsod') !== -1) bump(['logscan-cpp','python-log'], 2);
  if (t.indexOf('python') !== -1 || t.indexOf('script') !== -1 || t.indexOf('automat') !== -1 || t.indexOf('c++') !== -1) bump(['python-net','python-log','python-kb','logscan-cpp'], 3);
  if (t.indexOf('share') !== -1 || t.indexOf('transfer') !== -1 || t.indexOf('http') !== -1) bump(['python-net'], 2);
  bump(['logscan-cpp','python-kb'], 1);
  var ranked = Object.keys(scores).map(function(id) { return { id:id, s:scores[id] }; })
    .filter(function(x) { return x.s > 0; })
    .sort(function(a, b) { return b.s - a.s; });
  return ranked.slice(0, 14).map(function(x) { return x.id; });
}

function toolById(id) {
  var cats = Object.keys(TOOLKIT);
  for (var i = 0; i < cats.length; i++) {
    var tools = TOOLKIT[cats[i]].tools;
    for (var j = 0; j < tools.length; j++) if (tools[j].id === id) return tools[j];
  }
  return null;
}

/* ================= STATE ================= */
var state: any = {
  ticketRef: '',
  problem: '',
  platform: 'auto',
  sev: 3,
  l1: [],
  planb: [],
  escalation: '',
  dataToGather: '',
  estimate: 'quick',
  tools: [],
  usedTools: {},
  slaStart: null,
  slaMins: null,
  soundPlayed: false,
  mode: 'solution',
  itsm: 'jsm',
  remoteMacro: '',
  emailSubject: '',
  emailBody: ''
};

/* ================= CLOCKS & BUSINESS HOURS ================= */
function fmtTime(tz) {
  return new Intl.DateTimeFormat('en-GB', { timeZone:tz, hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }).format(new Date());
}
function tickClocks() {
  document.getElementById('clock-london').textContent = fmtTime('Europe/London');
  document.getElementById('clock-cet').textContent = fmtTime('Europe/Berlin');
  document.getElementById('clock-manila').textContent = fmtTime('Asia/Manila');
  var parts = new Intl.DateTimeFormat('en-GB', { timeZone:'Europe/Berlin', hour:'2-digit', minute:'2-digit', hour12:false, weekday:'short' }).formatToParts(new Date());
  var hour = parseInt(parts.find(function(p){return p.type==='hour';}).value, 10);
  var wd = parts.find(function(p){return p.type==='weekday';}).value;
  var badge = document.getElementById('eu-hours-badge');
  var weekend = (wd === 'Sat' || wd === 'Sun');
  if (!weekend && hour >= 8 && hour < 18) {
    badge.textContent = '✔ EU Business Hours Active (08:00–18:00 CET)';
    badge.className = 'rounded-lg px-3 py-1.5 font-semibold border border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
  } else {
    badge.textContent = 'After-Hours / On-Call';
    badge.className = 'rounded-lg px-3 py-1.5 font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-300';
  }
}

/* ================= SLA TIMER ================= */
function slaDurationText(mins) {
  if (mins === null) return 'next business day';
  if (mins < 60) return mins + ' min';
  var h = Math.floor(mins / 60), m = mins % 60;
  return h + ' h' + (m ? ' ' + m + ' min' : '');
}
function startSlaTimer() {
  var rule = SEV_RULES[state.sev];
  state.slaStart = Date.now();
  state.slaMins = rule.updateMins;
  state.soundPlayed = false;
  document.getElementById('sla-timer-box').classList.remove('hidden');
  document.getElementById('sla-meta').textContent = rule.short + ' · update every ' + slaDurationText(rule.updateMins) + ' · response target ' + slaDurationText(rule.responseMins);
  tickSlaTimer();
}
function resetSlaTimer() { if (state.slaMins) { startSlaTimer(); toast('SLA timer restarted'); } }
function nextBusinessOpen(fromTs) {
  var d = new Date(fromTs);
  for (var i = 0; i < 100; i++) {
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone:'Europe/Berlin', hour:'2-digit', hour12:false, weekday:'short' }).formatToParts(d);
    var hour = parseInt(parts.find(function(p){return p.type==='hour';}).value, 10);
    var wd = parts.find(function(p){return p.type==='weekday';}).value;
    if (wd !== 'Sat' && wd !== 'Sun' && hour >= 8 && hour < 18) return d.getTime();
    d = new Date(d.getTime() + 3600000);
  }
  return fromTs;
}
function slaDueTs() {
  if (!state.slaStart || state.slaMins === null) return null;
  if (SEV_RULES[state.sev].nbd) return nextBusinessOpen(state.slaStart);
  return state.slaStart + state.slaMins * 60000;
}
function tickSlaTimer() {
  var el = document.getElementById('sla-countdown');
  var box = document.getElementById('sla-timer-box');
  if (!state.slaStart || state.slaMins === null) {
    if (el && state.slaStart) el.textContent = 'Next business day (CET)';
    return;
  }
  var due = slaDueTs();
  var remain = due - Date.now();
  if (remain <= 0) {
    el.textContent = 'SLA BREACH — update the client now';
    el.className = 'font-mono text-lg font-bold text-red-300';
    box.classList.add('sevflash');
    playAlert();
    return;
  }
  box.classList.remove('sevflash');
  var h = Math.floor(remain / 3600000), m = Math.floor((remain % 3600000) / 60000), s = Math.floor((remain % 60000) / 1000);
  el.textContent = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  if (remain < 10 * 60000) {
    el.className = 'font-mono text-lg font-bold text-amber-300';
    playAlert();
  } else {
    el.className = 'font-mono text-lg font-bold text-emerald-300';
  }
}
function playAlert() {
  if (!document.getElementById('sound-toggle').checked || state.soundPlayed) return;
  state.soundPlayed = true;
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; o.type = 'sine';
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    o.start(); o.stop(ctx.currentTime + 0.6);
  } catch (e) {}
}

/* ================= CIVIL TIME HELPERS ================= */
function cetGmtStamp(d?: Date) {
  d = d || new Date();
  var cet = new Intl.DateTimeFormat('en-GB', { timeZone:'Europe/Berlin', day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit', hour12:false }).format(d);
  var gmt = new Intl.DateTimeFormat('en-GB', { timeZone:'Europe/London', day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit', hour12:false }).format(d);
  return cet + ' CET/CEST (' + gmt + ' GMT/BST)';
}
function slaDueStamp() {
  if (!state.slaStart) return 'next business day';
  if (SEV_RULES[state.sev].nbd) return 'next business day (first CET business hour)';
  var due = slaDueTs();
  return due ? cetGmtStamp(new Date(due)) : 'next business day';
}
function autoTicketRef() {
  return 'TCK-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 900 + 100);
}

/* ================= ANALYSIS ENGINES ================= */
function normProblemText(s) {
  return (' ' + String(s || '').toLowerCase()
    .replace(/[\u2019\u2018]/g, "'")
    .replace(/'/g, '')
    .replace(/\bwi-?fi\b/g, 'wifi')
    .replace(/\bcan ?n[o0]t\b|\bcant\b|\bcan not\b/g, 'cannot')
    .replace(/\bwont\b|\bwill not\b/g, 'will not')
    .replace(/\bdoes ?n[o0]t\b|\bdoesnt\b/g, 'does not')
    .replace(/\bis ?n[o0]t\b|\bisnt\b/g, 'is not')
    .replace(/\blog ?-?in\b|\blogin\b|\blog ?-?on\b|\blogon\b|\bsign ?-?in\b|\bsignin\b/g, 'login')
    .replace(/\be-?mail\b/g, 'email')
    .replace(/\bfroze\b|\bfrozen\b|\bfreezing\b|\bfreezes\b/g, 'frozen')
    .replace(/\bhanging\b|\bhangs\b/g, 'hang')
    .replace(/\bcrashing\b|\bcrashes\b|\bcrashed\b/g, 'crash')
    .replace(/\brestarts\b|\brestarting\b|\brestarted\b/g, 'restart')
    .replace(/\bshuts down\b|\bshutting down\b/g, 'shut down')
    .replace(/\bdisconnects\b|\bdisconnected\b|\bdisconnecting\b/g, 'disconnect')
    .replace(/\bslowly\b/g, 'slow')
    .replace(/\bmicrosoft 365\b|\boffice 365\b|\bo365\b|\bmicrosoft365\b/g, 'm365')
    .replace(/\bazure ad\b|\bazure active directory\b|\bentra id\b/g, 'entra')
    .replace(/\bactive directory\b/g, 'ad ')
    .replace(/\bblue screen of death\b|\bblue screen\b|\bbsod error\b/g, 'bsod')
    .replace(/\bmac ?os\b|\bmac ?book pro\b|\bmac ?book air\b/g, 'macos macbook')
    .replace(/\btwo ?-?factor\b|\bmulti ?-?factor\b|\b2fa\b/g, 'mfa')
    .replace(/\bthunderbolt\b|\busb ?-?c\b/g, 'usb')
    .replace(/\bno signal\b/g, 'monitor')
    .replace(/\bartificial intelligence\b|\bmachine learning\b|\bdeep learning\b|\bneural net(wor)?k?\b|\bllm\b|\bchatgpt\b|\bcopilot ai\b/g, 'ai model')
    .replace(/\bgraphics card\b|\bvideo card\b/g, 'gpu')
    .replace(/\bout of gpu memory\b/g, 'cuda out of memory')
    .replace(/[^a-z0-9. ]+/g, ' ')
    .replace(/\s+/g, ' ')) + ' ';
}

/* ================= VISUAL GUIDES LIBRARY ================= */
/* Maps each troubleshooting category to its animated SVG guide under guides/ */




/* Keyword overrides — checked before the KB-entry mapping so niche categories
   (Canva, Linux CLI, video editing, phishing) resolve even though the KB has
   no dedicated entry for them */


/* KB-entry ids and platforms in this page mapped onto GUIDE_MAP categories */



/* Resolves the best guide key for a problem text. Keyword overrides win, then
   the matched KB entry, then the selected platform. */
function guideForProblem(problem, platform, kbId) {
  var t = (problem || '') + ' ' + (platform && platform !== 'auto' ? platform : '');
  for (var i = 0; i < GUIDE_KEYWORDS.length; i++) {
    if (GUIDE_KEYWORDS[i].re.test(t)) return GUIDE_KEYWORDS[i].key;
  }
  if (kbId && GUIDE_KB_MAP[kbId]) return GUIDE_KB_MAP[kbId];
  if (platform && GUIDE_PLATFORM_MAP[platform]) return GUIDE_PLATFORM_MAP[platform];
  return null;
}

function guideObj(key) {
  return key && GUIDE_MAP[key] ? { key: key, src: GUIDE_MAP[key], title: GUIDE_TITLES[key] || key } : null;
}

/* All 10 guides for the Visual Guides Library grid (batches 1 + 2) */


function openGuideLightbox(src, title) {
  document.getElementById('guide-lightbox-img').src = src;
  document.getElementById('guide-lightbox-title').textContent = title || '';
  document.getElementById('guide-lightbox').style.display = 'flex';
}
function closeGuideLightbox() {
  document.getElementById('guide-lightbox').style.display = 'none';
}
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeGuideLightbox(); });

function renderGuidesLibrary() {
  var grid = document.getElementById('guides-grid');
  if (!grid) return;
  grid.innerHTML = GUIDE_LIBRARY.map(function(key) {
    var src = GUIDE_MAP[key], title = GUIDE_TITLES[key] || key;
    return '<figure class="rounded-lg overflow-hidden" style="border:1px solid #4a4024;background:#11100c">'
      + '<img src="' + src + '" alt="' + esc(title) + '" loading="lazy" title="Open full size in a new tab" '
      + 'style="width:100%;border-radius:8px;border:1px solid #4a4024;cursor:pointer;display:block" '
      + 'onclick="openGuideLightbox(\'' + src + '\', \'' + esc(title) + '\')">'
      + '<figcaption class="px-2.5 py-2 text-[11px] text-slate-400">' + esc(title) + '</figcaption></figure>';
  }).join('');
}

function toggleGuidesLibrary() {
  var grid = document.getElementById('guides-grid');
  var chevron = document.getElementById('guides-lib-chevron');
  var open = grid.classList.toggle('hidden') === false;
  chevron.textContent = open ? 'Hide ▴' : 'Show ▾';
}/* Guide chip appended to a Smart Triage chat reply when the question names a category */
function guideChipHtml(guide) {
  if (!guide) return '';
  return '<div class="mt-2 rounded-lg overflow-hidden" style="border:1px solid #4a4024;background:#11100c">'
    + '<img src="' + guide.src + '" alt="' + esc(guide.title) + '" loading="lazy" title="Open full size in a new tab" '
    + 'style="width:100%;border-radius:8px;border:1px solid #4a4024;cursor:pointer;display:block" '
    + 'onclick="openGuideLightbox(\'' + guide.src + '\', \'' + esc(guide.title) + '\')">'
    + '<div class="px-2 py-1.5 text-[10px] text-slate-400">Visual guide: ' + esc(guide.title) + ' — click to open full size</div></div>';
}

/* Detects a troubleshooting category in a chat question and returns its guide */
function chatGuideFor(q) {
  var t = q || '';
  if (/\b(canva)\b/i.test(t)) return guideObj('canva');
  if (/\b(powerpoint|ppt|slide deck|export fail)\b/i.test(t)) return guideObj('powerpoint_office');
  if (/\b(chmod|chown|systemctl|systemd|journalctl|apt|dnf|yum|linux)\b/i.test(t)) return guideObj('linux');
  if (/\b(premiere|after effects|davinci|final cut|proxy media|vfr|cfr|frame rate|render(ing)? fail|video edit)/i.test(t)) return guideObj('video_editing');
  if (/\b(phishing|spear ?phish|suspicious email|ransomware|clicked (a )?link|soc|incident response)\b/i.test(t)) return guideObj('cybersecurity');
  if (/\b(paper ?jam|printer|print queue)\b/i.test(t)) return guideObj('printers');
  if (/\b(vpn|809|619|720|rasdial|tunnel|split-tunnel|mtu)\b/i.test(t)) return guideObj('vpn');
  if (/\b(dns|wifi|wi-fi|network|internet|ping|tracert|nslookup|netstat|flushdns|ipconfig)\b/i.test(t)) return guideObj('network_ip');
  if (/\b(mfa|2fa|authenticator|entra|token|conditional access|dsregcmd|lockout|locked out|account lock|active directory|4740|gpo)\b/i.test(t)) return guideObj('active_directory');
  if (/\b(outlook|teams|ost|mailbox|autodiscover|licen[cs]e|365|exchange|owa)\b/i.test(t)) return guideObj('powerpoint_office');
  if (/\b(bsod|blue screen|slow|freeze|frozen|hang|performance|sfc|dism|minidump|driver)\b/i.test(t)) return guideObj('windows_pc');
  if (/\b(antivirus|malware|virus|iphone|android|mdm)\b/i.test(t)) return guideObj('mobile');
  return null;
}

function escalationLadder(best, sev) {
  var id = best.id || '';
  var l3 = 'L3: infrastructure/platform layer \u2014 server config, network policy or identity changes beyond L2 rights.';
  var l4 = 'L4: architecture, capacity or process-level RCA when the same root cause recurs across incidents.';
  var map = {
    vpn: 'L1\u2192L2: VPN appliance/firewall rules. ' + l3 + ' ' + l4,
    macos: 'L1\u2192L2: macOS admin (keychain rebuild, Jamf policies). ' + l3 + ' ' + l4,
    linux_cli: 'L1\u2192L2: Linux admin (service/pkg recovery). ' + l3 + ' ' + l4,
    entra: 'L1\u2192L2: Entra/identity admin (CA policies, tokens). L3: security team for phishing/impossible-travel. ' + l4,
    printer_hw: 'L1\u2192L2: print-server admin (drivers, queues). ' + l3 + ' Vendor contract for confirmed hardware faults.',
    powershell_auto: 'L1\u2192L2: service accounts, WinRM/TrustedHosts, CredSSP. ' + l3 + ' ' + l4,
    ai_infra: 'L1\u2192ML/engineering team for model internals. ' + l3 + ' ' + l4
  };
  return map[id] || ('L1\u2192L2 if no client-side fix within the update window. ' + l3 + ' ' + l4);
}

function offlineAnalyze(problem, platform, sev) {
  var t = normProblemText(problem);
  var scored = [];
  KB.forEach(function(entry) {
    var score = 0, hits = [];
    entry.match.forEach(function(k, kidx) {
      var re = new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b');
      if (re.test(t)) {
        var w = k.split(' ').length;
        score += w >= 2 ? 2 + w : 1;
        if (kidx < 3) score += 0.8;
        hits.push(k);
      }
    });
    if (hits.length && platform !== 'auto' && platform === entry.platform) score += 0.5;
    if (score > 0) scored.push({ entry: entry, score: score, hits: hits });
  });
  scored.sort(function(a, b) { return b.score - a.score; });
  var best = scored.length ? scored[0].entry : null;
  var matchedList = scored.length ? scored[0].hits.slice(0, 6) : [];
  var alts = scored.slice(1, 4).map(function(x) { return { id: x.entry.id, title: x.entry.title }; });
  if (!best) {
    var snippet = problem.length > 90 ? problem.slice(0, 90) + '\u2026' : problem;
    var rule = SEV_RULES[sev];
    var remote = 'AnyDesk';
    try { remote = document.getElementById('remote-tool-select').value || 'AnyDesk'; } catch (e) {}
    var managed = /intune|sccm|pdq/i.test(t);
    best = {
      title:'Smart triage \u2014 ' + (PLATFORM_LABELS[platform] || platform),
      root:'No specific error signature matched, so a structured L1/L2 triage path was built for "' + snippet + '" at ' + rule.short + '.',
      estimate: sev <= 2 ? 'extended' : 'quick',
      l1:[
        'Reproduce the issue once and capture the exact error text, code or behaviour for "' + snippet + '".',
        'Establish scope: is it one user, one machine, or several? Ask the client to try another device or browser.',
        'Check recent changes: OS or app updates, new software, a password change, or an office/network move.',
        'Restart the affected application or machine and re-test \u2014 then note whether the fault returns.',
        'Check the platform status page (Microsoft 365 / Google Workspace / internal monitoring) for a known outage.'
      ],
      planb:[
        'Offer a remote session via ' + remote + ' so you can observe the failure first-hand.',
        'Collect screenshots and the relevant log files around the incident time.',
        (managed
          ? 'The issue text mentions deployment tooling \u2014 check the Intune/SCCM/PDQ device record, sync state and redeploy the affected package.'
          : 'If the machine is managed (Intune/SCCM/PDQ), check device sync/compliance and redeploy the affected application.'),
        'Test with a second user profile or a clean environment to isolate profile vs machine.',
        'Document every step already tried so L2 does not duplicate work.'
      ],
      escalation:'Escalate to the matching L2 queue if no client-side fault is found before the ' + rule.short + ' update window, or if the fault affects multiple users.',
      dataToGather:'Exact error text, screenshots, recent-change list, scope (who/what is affected), logs.',
      cli:['ipconfig /all','Get-WinEvent -FilterHashtable @{LogName="System";Level=1,2;StartTime=(Get-Date).AddDays(-1)} -MaxEvents 20'],
      tools: recommendToolkit(problem, platform)
    };
  }
  var estimate = best.estimate;
  if (sev === 1) estimate = 'extended';
  var guide = guideObj(guideForProblem(problem, platform, best.id));
  return {
    title: best.title,
    root: best.root || '',
    matched: matchedList,
    guide: guide,
    alts: alts,
    l1: best.l1,
    planb: best.planb,
    escalation: best.escalation,
    dataToGather: best.dataToGather,
    estimate: estimate,
    cli: (best.cli && best.cli.length) ? best.cli : ['ipconfig /all', 'Get-WinEvent -FilterHashtable @{LogName="System";Level=1,2;StartTime=(Get-Date).AddDays(-1)} -MaxEvents 20'],
    escalationLadder: escalationLadder(best, sev),
    tools: recommendToolkit(problem, platform),
    engine: 'offline rule-based engine'
  };
}

async function mistralAnalyze(problem, platform, sev) {
  var key = localStorage.getItem('mistral_api_key');
  var model = localStorage.getItem('mistral_model') || 'mistral-small-latest';
  var sys = 'You are a senior European enterprise IT support L1/L2 engineer. Reply ONLY with minified JSON: {"title":str,"l1":[str steps],"planb":[str fallbacks],"cli":[str read-only commands],"escalation":str,"dataToGather":str,"estimate":"quick"|"extended","tools":[tool ids]}. Keep every step concise, accurate and step-by-step (max 2 lines each); CLI entries must be read-only diagnostic commands safe to run without admin rights. Tool ids allowed: gws-admin,gws-gmail,gws-drive,gws-meet,rdp,teamviewer,anydesk,splashtop,servicenow,jsm,freshservice,zendesk,eventviewer,taskmgr,powershell,sysinternals,wireshark,ping,tracert,nslookup,netstat,hwmonitor,memtest86,crystaldiskinfo,ad,intune,sccm,pdq. Stay strictly on the described client issue \u2014 never answer a different question. Use British English (apologise, behaviour, whilst, prioritised).';
  var res = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method:'POST',
    headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + key },
    body: JSON.stringify({
      model: model,
      messages: [ { role:'system', content:sys }, { role:'user', content:'Platform/category: ' + (PLATFORM_LABELS[platform] || platform) + '. Severity: Sev ' + sev + '. Client issue: ' + problem } ],
      temperature: 0.2
    })
  });
  if (!res.ok) throw new Error('Mistral API ' + res.status);
  var data = await res.json();
  var txt = data.choices[0].message.content.replace(/```json|```/g, '').trim();
  var parsed = JSON.parse(txt);
  parsed.engine = 'mistral (' + model + ')';
  parsed.root = parsed.root || '';
  parsed.tools = (parsed.tools || []).filter(function(id) { return toolById(id); });
  if (!parsed.tools.length) parsed.tools = recommendToolkit(problem, platform);
  return parsed;
}

async function analyzeProblem() {
  var problem = document.getElementById('problem-input').value.trim();
  if (!problem) { toast('Paste the client issue first'); return; }
  if (problem.length > 8000) { problem = problem.slice(0, 8000); toast('Input shortened to 8000 characters'); }
  state.problem = problem;
  state.platform = document.getElementById('platform-select').value;
  state.sev = parseInt(document.getElementById('sev-select').value, 10);
  var rule = SEV_RULES[state.sev];
  if (!state.ticketRef) state.ticketRef = autoTicketRef();
  var badge = document.getElementById('sev-badge');
  badge.textContent = rule.label + ' · response ' + slaDurationText(rule.responseMins) + ' / updates ' + slaDurationText(rule.updateMins);
  badge.className = 'ml-auto text-[11px] rounded px-2 py-1 font-semibold ' + rule.cls;
  badge.classList.remove('hidden');
  var result;
  try {
    if (localStorage.getItem('mistral_api_key')) result = await mistralAnalyze(problem, state.platform, state.sev);
    else result = offlineAnalyze(problem, state.platform, state.sev);
  } catch (e) {
    result = offlineAnalyze(problem, state.platform, state.sev);
    toast('Mistral unavailable — offline engine used');
  }
  if (!result.guide) result.guide = guideObj(guideForProblem(problem, state.platform, null));
  state.l1 = result.l1; state.planb = result.planb; state.escalation = result.escalation || '';
  state.dataToGather = result.dataToGather || ''; state.estimate = result.estimate || 'quick';
  state.tools = result.tools; state.usedTools = {};
  state.tools.forEach(function(id) { state.usedTools[id] = true; });
  state.guide = result.guide || null;
  state.slaStart = null;
  renderSolution(result);
  renderToolkit();
  renderWorkNote();
  startSlaTimer();
  document.getElementById('ticket-ref').value = state.ticketRef;
  queueSyncCurrent();
}

function renderSolution(result) {
  document.getElementById('solution-card').classList.remove('hidden');
  var pp = document.getElementById('agent-placeholder'); if (pp) pp.classList.add('hidden');
  document.getElementById('l1-steps').innerHTML = state.l1.map(function(s) { return '<li>' + esc(s) + '</li>'; }).join('');
  var planb = state.planb.slice();
  if (state.dataToGather) planb.push('Diagnostic data to gather before escalating: ' + state.dataToGather);
  document.getElementById('planb-steps').innerHTML = planb.map(function(s) { return '<li>' + esc(s) + '</li>'; }).join('');
  var used = state.tools.filter(function(id) { return state.usedTools[id]; }).map(function(id) { return toolById(id).name; });
  document.getElementById('planb-escalation').innerHTML =
    '<strong>Escalation criteria:</strong> ' + esc(state.escalation) +
    (used.length ? '<br><strong>Tools used this session:</strong> ' + esc(used.join(', ')) : '');
  document.getElementById('estimate-badge').textContent = state.estimate === 'quick'
    ? '⏱ Quick Fix (5–15 mins)'
    : '🔍 Extended Investigation (1+ h / L2 Escalation possible)';
  document.getElementById('estimate-badge').className = 'text-[11px] rounded px-2 py-0.5 ' +
    (state.estimate === 'quick' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300');
  var rm = document.getElementById('result-match');
  var rc = document.getElementById('root-cause');
  if (rc) {
    if (result.root) { rc.innerHTML = '<strong>Likely root cause:</strong> ' + esc(result.root); rc.classList.remove('hidden'); }
    else { rc.innerHTML = ''; rc.classList.add('hidden'); }
  }
  if (result.matched && result.matched.length) {
    rm.innerHTML = 'Matched: ' + result.matched.map(function(k) { return '<span class="text-[#e3c987]">' + esc(k) + '</span>'; }).join(' \u00b7 ');
  } else {
    rm.innerHTML = 'Smart triage engaged \u2014 a structured L1/L2 guide was built from your issue text. Add the exact error code or app name and re-analyse for a tighter playbook match.';
  }
  if (result.alts && result.alts.length) {
    rm.innerHTML += '<br>Not the right issue? ' + result.alts.map(function(a) {
      return '<button onclick="forceKB(\'' + a.id + '\')" class="pill rounded px-1.5 py-0.5 mr-1 mt-1">' + esc(a.title) + '</button>';
    }).join('');
  }
  var ge = document.getElementById('guide-embed');
  if (ge) {
    if (state.guide && state.guide.src) {
      ge.innerHTML = guideChipHtml(state.guide);
      ge.classList.remove('hidden');
    } else { ge.innerHTML = ''; ge.classList.add('hidden'); }
  }
  document.getElementById('result-engine').textContent = 'engine: ' + result.engine;
}

function forceKB(id) {
  var e = null;
  KB.forEach(function(x) { if (x.id === id) e = x; });
  if (!e) return;
  var estimate = e.estimate; if (state.sev === 1) estimate = 'extended';
  var r = { title: e.title, root: e.root || '', l1: e.l1, planb: e.planb, escalation: e.escalation, dataToGather: e.dataToGather, estimate: estimate, tools: recommendToolkit(e.match.join(' ') + ' ' + e.title, state.platform), engine: 'offline rule-based engine \u00b7 manually selected', matched: [], alts: [], guide: guideObj(guideForProblem(e.match.join(' ') + ' ' + e.title, state.platform, e.id)) };
  state.l1 = r.l1; state.planb = r.planb; state.escalation = r.escalation || '';
  state.dataToGather = r.dataToGather || ''; state.estimate = r.estimate || 'quick';
  state.tools = r.tools; state.usedTools = {};
  state.tools.forEach(function(t) { state.usedTools[t] = true; });
  state.guide = r.guide || null;
  state.slaStart = null;
  renderSolution(r); renderToolkit(); renderWorkNote(); startSlaTimer();
}

/* ================= TOOLKIT PANEL ================= */
var toolkitRenderGuard = false;
function renderToolkit() {
  var panel = document.getElementById('toolkit-panel');
  if (!state.tools.length) { document.getElementById('toolkit-card').classList.add('hidden'); return; }
  document.getElementById('toolkit-card').classList.remove('hidden');
  var tp = document.getElementById('toolkit-placeholder'); if (tp) tp.classList.add('hidden');
  var html = '';
  Object.keys(TOOLKIT).forEach(function(cat) {
    var tools = TOOLKIT[cat].tools.filter(function(t) { return state.tools.indexOf(t.id) !== -1; });
    if (!tools.length) return;
    html += '<div><div class="text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1">' + esc(TOOLKIT[cat].name) + '</div><div class="flex flex-wrap gap-1.5">';
    tools.forEach(function(tool) {
      var on = !!state.usedTools[tool.id];
      html += '<button class="toolchip pill rounded-lg px-2.5 py-1.5 text-[11px] text-left ' + (on ? 'on' : '') + '" onclick="toggleTool(\'' + tool.id + '\')" title="' + esc(tool.desc) + '">' + (on ? '☑ ' : '☐ ') + esc(tool.name) + '</button>';
    });
    html += '</div></div>';
  });
  panel.innerHTML = html;
  if (!toolkitRenderGuard) {
    toolkitRenderGuard = true;
    renderSolution({ engine:'offline rule-based engine' });
    renderWorkNote();
    toolkitRenderGuard = false;
  }
}
function toggleTool(id) {
  state.usedTools[id] = !state.usedTools[id];
  renderToolkit();
}
function copyCliCommands() {
  var lines = [];
  Object.keys(TOOLKIT).forEach(function(cat) {
    TOOLKIT[cat].tools.forEach(function(tool) {
      if (!state.usedTools[tool.id] || !tool.cmds.length) return;
      lines.push('# ' + tool.name);
      tool.cmds.forEach(function(c) { lines.push(c); });
      lines.push('');
    });
  });
  if (!lines.length) { toast('No CLI commands among the ticked tools'); return; }
  copyToClipboard(lines.join('\n'));
  toast('Diagnostic CLI commands copied');
}

/* ================= CLIENT-FRIENDLY COMMAND EXPLAINER ================= */
function detectCommands(text) {
  var t = (text || '').toLowerCase();
  var found = [];
  COMMAND_EXPLAINS.forEach(function(c) {
    if (!c.plain) return;
    if (t.indexOf(c.key) !== -1) {
      if (c.key === 'ipconfig' && t.indexOf('ipconfig /all') !== -1) return;
      if (c.key === 'ipconfig' && t.indexOf('ipconfig /renew') !== -1) return;
      if (c.key === 'ipconfig' && t.indexOf('ipconfig /flushdns') !== -1) return;
      found.push(c);
    }
  });
  return found;
}

function buildDiagnosticsExplainer() {
  var seen = {};
  var cmds = [];
  function addAll(list) { list.forEach(function(c) { if (!seen[c.key]) { seen[c.key] = true; cmds.push(c); } }); }
  addAll(detectCommands(state.problem));
  state.l1.forEach(function(s) { addAll(detectCommands(s)); });
  state.planb.forEach(function(s) { addAll(detectCommands(s)); });
  return cmds;
}

function clientSummarySentence() {
  if (!state.problem) return '';
  var first = state.problem.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s/)[0];
  if (first.length > 220) first = first.slice(0, 217) + '…';
  return first;
}

/* ================= EMAIL GENERATOR ================= */
function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll('#mode-pills button').forEach(function(b) {
    b.classList.toggle('on', b.dataset.mode === mode);
  });
}
document.querySelectorAll('#mode-pills button').forEach(function(b) {
  b.addEventListener('click', function() { setMode(b.dataset.mode); });
});

function insertRemoteMacro() {
  var tool = document.getElementById('remote-tool-select').value;
  var instructions = {
    'AnyDesk': 'please open AnyDesk (free download from anydesk.com) and read out the 9-digit address shown under "Your Address", then accept the incoming session request when it appears.',
    'TeamViewer': 'please open TeamViewer (free download from teamviewer.com) and read out the "Your ID" and "Password" values, then remain by the computer.',
    'Splashtop': 'please open the Splashtop SOS app and read out the 9-digit session code shown, then accept the connection.',
    'RDP': 'please remain at the computer; our engineer will connect via Remote Desktop and will ask you to confirm when the session starts.'
  };
  state.remoteMacro = '\n\nREMOTE SESSION OFFER\nTo speed things up, we can assist you directly on your computer. If you are comfortable with this, ' + instructions[tool] + '\nIf you would prefer not to proceed with a remote session, simply let us know and we will continue guiding you step by step.';
  toast(tool + ' remote macro added — now Generate Email');
}

function emailGreeting() {
  var name = document.getElementById('client-name').value.trim();
  return name ? 'Dear ' + name + ',' : 'Dear Colleague,';
}

function clientProblemParagraph() {
  var first = clientSummarySentence();
  if (!first) return '';
  var titles = { solution:'We believe we have identified the cause of the issue you are experiencing.', planb:'Having reviewed the results of the first steps, we would like to try a different approach.', hold:'We would like to reassure you that your issue has been fully recorded and is being investigated.' };
  return '\n\nWHAT HAPPENED\nBased on your description — "' + first + '" — ' + titles[state.mode] + ' The explanation below and the steps that follow are written in plain language; please follow them in order and let us know the outcome of each.';
}

function clientCommandSection() {
  var cmds = buildDiagnosticsExplainer();
  if (!cmds.length) return '';
  var s = '\n\nABOUT THE COMMANDS MENTIONED\nSome of the steps below mention technical commands. Here is exactly what each one does, so you know nothing unusual is happening on your computer:\n';
  cmds.forEach(function(c) {
    s += '• "' + c.phrase + '" — ' + c.plain + '.\n';
  });
  s += 'None of these commands delete your files or change your personal settings; they only gather information or apply the specific fix described.';
  return s;
}

function emailSignOff() {
  return '\n\nYour Agent,\n\n' + agentName() + '\nIT Support Specialist | L1 & L2 Service Desk';
}

function modeBody() {
  var ref = state.ticketRef || autoTicketRef();
  var rule = SEV_RULES[state.sev];
  var g = emailGreeting();
  var problem = state.problem || document.getElementById('problem-input').value.trim() || 'the reported issue';
  var used = state.tools.filter(function(id) { return state.usedTools[id]; }).map(function(id) { return toolById(id).name; });
  var l1 = state.l1.length ? state.l1 : ['We are reviewing the reported behaviour and will confirm the next steps shortly.'];
  var planb = state.planb.length ? state.planb : ['If the first approach does not resolve matters, we will provide alternative steps.'];
  var extra = document.getElementById('custom-notes').value.trim();
  var sign = emailSignOff();
  var body = '';
  if (state.mode === 'solution') {
    body = g + '\n\nThank you for contacting IT Support. We have reviewed the issue you reported regarding "' + (state.problem ? problem : 'the reported issue') + '" and outlined the initial troubleshooting steps below.';
    body += clientProblemParagraph();
    body += '\n\nRESOLUTION STEPS\nPlease follow these steps in order and let us know the outcome of each:\n\n';
    l1.forEach(function(s, i) { body += (i + 1) + '. ' + s + '\n'; });
    body += clientCommandSection();
    body += '\nOnce you have completed these steps, please confirm whether the issue is resolved. Should the behaviour persist, we will prioritise a follow-up and escalate to our L2 engineering queue.';
  } else if (state.mode === 'planb') {
    body = g + '\n\nThank you for your patience whilst we investigated the issue further. Unfortunately, the initial resolution steps have not fully resolved the matter, so we would be grateful if you could try the following alternative diagnostic steps.';
    body += clientProblemParagraph();
    body += '\n\nALTERNATIVE STEPS\nPlease follow these steps in order and let us know the outcome of each:\n\n';
    planb.forEach(function(s, i) { body += (i + 1) + '. ' + s + '\n'; });
    body += clientCommandSection();
    body += '\nTo assist us further, please reply with any relevant screenshots or log files, and confirm the exact wording of any error message you see.';
  } else {
    body = g + '\n\nI am writing to provide you with an update regarding your ticket. Your issue has been prioritised and is currently under investigation by our engineering team. I would like to reassure you that this matter is being actively worked on.';
    body += clientProblemParagraph();
    body += '\n\nOur next update will follow by ' + slaDueStamp() + ', or sooner should the situation change. We apologise for any inconvenience whilst this work is carried out and thank you for your continued patience.';
    if (used.length) body += '\n\nDiagnostics completed so far: ' + used.join(', ') + '.';
  }
  if (state.remoteMacro) body += state.remoteMacro;
  if (extra) body += '\n\nADDITIONAL INFORMATION\n' + extra;
  body += '\n\nTICKET REFERENCE\n\u2022 Ticket Number: ' + ref + '\n\u2022 Severity Level: ' + rule.short + '\n\nIf you have any additional details or screenshots, please reply directly to this email quoting your ticket number.' + sign;
  return body;
}

function emailSubject() {
  var rule = SEV_RULES[state.sev];
  var titles = { solution:'Resolution Steps', planb:'Diagnostic Follow-Up — Action Required', hold:'Update — Under Investigation' };
  var t = (state.problem || document.getElementById('problem-input').value.trim() || 'IT Support Ticket');
  var short = t.length > 60 ? t.slice(0, 57) + '…' : t;
  return '[Ticket #' + (state.ticketRef || autoTicketRef()) + ' | ' + rule.short + '] ' + titles[state.mode] + ': ' + short;
}

async function generateEmail() {
  if (!state.ticketRef) state.ticketRef = autoTicketRef();
  document.getElementById('ticket-ref').value = state.ticketRef;
  var subject = emailSubject();
  var body = modeBody();
  var key = localStorage.getItem('mistral_api_key');
  if (key) {
    try {
      var model = localStorage.getItem('mistral_model') || 'mistral-small-latest';
      var customNotes = document.getElementById('custom-notes').value.trim();
      var customLine = customNotes ? '\n\nThe client email must include an "ADDITIONAL INFORMATION" section conveying exactly this instruction: "' + customNotes + '".' : '';
      var prompt = 'Rewrite the following client email so it is polished, formal, polite British/European enterprise IT support style (apologise, behaviour, whilst, prioritised, enquire). Keep the ticket reference, severity, any timestamps in CET/GMT, all factual steps and structure. Keep the section headers in UPPERCASE on their own line, keep blank lines between sections, keep numbered steps one per line, and keep the closing signature block exactly as provided.' + customLine + ' Return only the email body.\n\n' + body;
      var res = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + key },
        body: JSON.stringify({ model:model, messages:[ { role:'user', content:prompt } ], temperature:0.4 })
      });
      if (res.ok) {
        var data = await res.json();
        var polished = data.choices[0].message.content.trim();
        if (polished) body = polished.replace(/\r\n/g, '\n');
      }
    } catch (e) { toast('Mistral polish skipped — template used'); }
  }
  state.emailSubject = subject; state.emailBody = body;
  document.getElementById('email-subject').value = subject;
  document.getElementById('email-body').value = body;
  document.getElementById('email-output').classList.remove('hidden');
  renderWorkNote();
}

/* ================= SECURE OUTBOUND EMAIL ================= */
function validRecipient() {
  var to = document.getElementById('client-email').value.trim();
  if (!to) { toast('Enter the client email address first'); return null; }
  if (!EMAIL_RE.test(to)) { toast('That does not look like a valid email address'); return null; }
  return to;
}
function cleanHeader(v) {
  return String(v || '').replace(/[\r\n]+/g, ' ').slice(0, 1800);
}
function cleanBody(v) {
  return String(v || '').replace(/\r?\n/g, '\r\n');
}
function openMailto() {
  var to = validRecipient();
  if (!to) return;
  var subject = encodeURIComponent(cleanHeader(state.emailSubject || document.getElementById('email-subject').value || ''));
  var body = encodeURIComponent(cleanBody(state.emailBody || document.getElementById('email-body').value || ''));
  window.location.href = 'mailto:' + to + '?subject=' + subject + '&body=' + body;
}
function openGmail() {
  var to = validRecipient();
  if (!to) return;
  var subject = encodeURIComponent(cleanHeader(state.emailSubject || document.getElementById('email-subject').value || ''));
  var body = encodeURIComponent(cleanBody(state.emailBody || document.getElementById('email-body').value || ''));
  window.open('https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=' + encodeURIComponent(to) + '&su=' + subject + '&body=' + body, '_blank', 'noopener,noreferrer');
  toast('Opened Gmail compose — check the draft, long bodies may be truncated');
}
function openYahoo() {
  var to = validRecipient();
  if (!to) return;
  var subject = encodeURIComponent(cleanHeader(state.emailSubject || document.getElementById('email-subject').value || ''));
  var body = encodeURIComponent(cleanBody(state.emailBody || document.getElementById('email-body').value || ''));
  window.open('https://compose.mail.yahoo.com/?to=' + encodeURIComponent(to) + '&subject=' + subject + '&body=' + body, '_blank', 'noopener,noreferrer');
  toast('Opened Yahoo Mail compose — check the draft, long bodies may be truncated');
}

/* ================= 3C. INTERNAL WORK-NOTE FORMATTER ================= */
function workNoteData() {
  var rule = SEV_RULES[state.sev];
  var ref = state.ticketRef || document.getElementById('ticket-ref').value.trim() || autoTicketRef();
  var used = state.tools.filter(function(id) { return state.usedTools[id]; }).map(function(id) { return toolById(id).name; });
  var problem = state.problem || document.getElementById('problem-input').value.trim() || '(no problem text captured)';
  var l1 = state.l1.length ? state.l1 : (problem !== '(no problem text captured)' ? offlineAnalyze(problem, state.platform, state.sev).l1 : []);
  var custom = document.getElementById('custom-notes').value.trim();
  var status = state.mode === 'hold' ? 'HOLD — client updated, awaiting next SLA window' : (state.mode === 'planb' ? 'Plan B steps sent to client — awaiting results' : 'Solution steps sent to client — awaiting confirmation');
  var now = cetGmtStamp();
  var next = slaDueStamp();
  var agent = agentName() + ' — ' + agentRole();
  return { rule:rule, ref:ref, used:used, problem:problem, l1:l1, planb:state.planb, custom:custom, status:status, now:now, next:next, escalation:state.escalation, dataToGather:state.dataToGather, agent:agent };
}

function formatJsm(d) {
  var s = '*Summary / Issue*\n' + d.problem + '\n\n';
  s += '*Environment & Sev*\nPlatform: ' + state.platform + ' | ' + d.rule.short + ' (' + d.rule.label + ')\nHandled by: ' + d.agent + '\nSLA: response ' + slaDurationText(d.rule.responseMins) + ' / updates ' + slaDurationText(d.rule.updateMins) + '\nTicket ref: ' + d.ref + '\nCaptured: ' + d.now + '\n\n';
  s += '*L1 Diagnostics Performed*\n';
  d.l1.forEach(function(x, i) { s += (i + 1) + '. ' + x + '\n'; });
  if (d.used.length) s += 'Tools used: ' + d.used.join(', ') + '\n';
  s += '\n*Plan B / Escalation Handoff*\nStatus: ' + d.status + '\n';
  if (d.planb.length) { s += 'Fallback steps:\n'; d.planb.forEach(function(x, i) { s += (i + 1) + '. ' + x + '\n'; }); }
  if (d.escalation) s += 'Escalate when: ' + d.escalation + '\n';
  if (d.dataToGather) s += 'Data to gather: ' + d.dataToGather + '\n';
  if (d.custom) s += 'Notes: ' + d.custom + '\n';
  s += '\n*Next SLA Update (CET/GMT)*\n' + d.next;
  return s;
}
function formatZendesk(d) {
  var s = '[Internal Note] Ticket ' + d.ref + ' — ' + d.rule.short + ' (' + d.rule.label + ')\n';
  s += 'SLA target time (CET/GMT): ' + d.next + '\n';
  s += '----------------------------------------\n';
  s += 'CLIENT ISSUE\n' + d.problem + '\n\n';
  s += 'STEPS ALREADY TRIED (do not duplicate)\n';
  d.l1.forEach(function(x, i) { s += (i + 1) + '. ' + x + '\n'; });
  if (d.used.length) s += 'Tools used: ' + d.used.join(', ') + '\n';
  s += '\nL2 HANDOFF ACTIONS\nCurrent status: ' + d.status + '\n';
  if (d.planb.length) d.planb.slice(0, 3).forEach(function(x) { s += '- ' + x + '\n'; });
  if (d.escalation) s += 'Escalate when: ' + d.escalation + '\n';
  if (d.dataToGather) s += 'Collect before handoff: ' + d.dataToGather + '\n';
  if (d.custom) s += 'Notes: ' + d.custom + '\n';
  s += '----------------------------------------\nHandled by: ' + d.agent + '\nLogged: ' + d.now;
  return s;
}
function formatFreshservice(d) {
  var impact = { 1:'Impact: Enterprise-wide / service down — Urgency: High', 2:'Impact: Department / major degradation — Urgency: High', 3:'Impact: Single user — Urgency: Medium', 4:'Impact: Single user, no productivity loss — Urgency: Low' }[state.sev];
  var s = 'PRIVATE NOTE — Ticket #' + d.ref + '\n';
  s += impact + ' | ' + d.rule.short + '\n';
  s += 'Logged (CET/GMT): ' + d.now + '\n';
  s += '==========================================\n';
  s += 'ISSUE\n' + d.problem + '\n\n';
  s += 'L1 RESOLUTION / WORKAROUND FINDINGS\n';
  d.l1.forEach(function(x, i) { s += (i + 1) + '. ' + x + '\n'; });
  if (d.used.length) s += 'Tools used: ' + d.used.join(', ') + '\n';
  s += '\nNEXT-STEP OWNERSHIP\nStatus: ' + d.status + '\n';
  s += 'Next update due: ' + d.next + '\n';
  s += 'Owner: ' + agentName() + ' (' + agentRole() + ')' + (state.estimate === 'extended' ? ' → escalate to L2 per criteria below' : '') + '\n';
  if (d.escalation) s += 'Escalate when: ' + d.escalation + '\n';
  if (d.custom) s += 'Notes: ' + d.custom + '\n';
  return s;
}
function formatServicenow(d) {
  var s = 'Incident / Ticket Ref: ' + d.ref + '\n';
  s += 'Severity & SLA: ' + d.rule.short + ' — ' + d.rule.label + ' | response ' + slaDurationText(d.rule.responseMins) + ' / updates ' + slaDurationText(d.rule.updateMins) + ' | next update: ' + d.next + '\n';
  s += '----------------------------------------\n';
  s += 'Root Cause / Triage Summary:\n' + d.problem + '\n\n';
  s += 'Actions Taken:\n';
  d.l1.forEach(function(x, i) { s += (i + 1) + '. ' + x + '\n'; });
  if (d.used.length) s += 'Tools used: ' + d.used.join(', ') + '\n';
  s += '\nEscalation / Next Action:\n' + d.status + '\n';
  if (d.planb.length) { s += 'Fallback plan:\n'; d.planb.slice(0, 3).forEach(function(x) { s += '- ' + x + '\n'; }); }
  if (d.escalation) s += 'Escalate when: ' + d.escalation + '\n';
  if (d.custom) s += 'Notes: ' + d.custom + '\n';
  s += '----------------------------------------\nWork note logged: ' + d.now;
  return s;
}



function renderWorkNote() {
  var d = workNoteData();
  var meta = ITSM_META[state.itsm];
  document.getElementById('itsm-hint').textContent = meta.hint;
  document.getElementById('worknote-output').value = meta.fn(d);
}
document.querySelectorAll('#itsm-pills button').forEach(function(b) {
  b.addEventListener('click', function() {
    state.itsm = b.dataset.itsm;
    document.querySelectorAll('#itsm-pills button').forEach(function(x) { x.classList.toggle('on', x.dataset.itsm === state.itsm); });
    renderWorkNote();
  });
});
function copyWorkNote() {
  copyToClipboard(document.getElementById('worknote-output').value);
  toast('Work note copied (' + state.itsm.toUpperCase() + ')');
}

['custom-notes','client-name','ticket-ref'].forEach(function(id) {
  document.getElementById(id).addEventListener('input', function() {
    renderWorkNote();
    refreshEmailLive();
  });
});

var liveRefreshTimer = null;
function refreshEmailLive() {
  if (document.getElementById('email-output').classList.contains('hidden')) return;
  clearTimeout(liveRefreshTimer);
  liveRefreshTimer = setTimeout(function() {
    state.ticketRef = document.getElementById('ticket-ref').value.trim() || state.ticketRef;
    var newBody = modeBody();
    state.emailBody = newBody;
    document.getElementById('email-body').value = newBody;
    document.getElementById('email-subject').value = emailSubject();
    renderWorkNote();
  }, 400);
}

/* ================= TICKET QUEUE (localStorage) ================= */
function getTickets() {
  try { return JSON.parse(localStorage.getItem('itscc_tickets') || '[]'); } catch (e) { return []; }
}
function setTickets(t) { localStorage.setItem('itscc_tickets', JSON.stringify(t)); renderTickets(); }
function saveActiveTicket() {
  if (!state.problem) { toast('Run an analysis first'); return; }
  var t = getTickets();
  var existing = t.findIndex(function(x) { return x.ref === state.ticketRef; });
  var ticket = {
    ref: state.ticketRef, problem: state.problem, platform: state.platform, sev: state.sev,
    l1: state.l1, planb: state.planb, escalation: state.escalation, dataToGather: state.dataToGather,
    estimate: state.estimate, tools: state.tools, usedTools: state.usedTools,
    slaStart: state.slaStart, slaMins: state.slaMins, emailSubject: state.emailSubject, emailBody: state.emailBody,
    savedAt: Date.now()
  };
  if (existing !== -1) t[existing] = ticket; else t.unshift(ticket);
  setTickets(t);
  toast('Ticket ' + state.ticketRef + ' saved to tracker');
  toggleDrawer(true);
}
function clearTickets() { if (confirm('Remove all tracked tickets?')) { setTickets([]); toast('Tracker cleared'); } }
function renderTickets() {
  var t = getTickets();
  document.getElementById('ticket-count').textContent = t.length;
  var box = document.getElementById('ticket-list');
  if (!t.length) { box.innerHTML = '<p class="text-slate-500 text-xs p-2">No active tickets. Analyse a problem and click "Save current analysis as ticket".</p>'; return; }
  box.innerHTML = t.filter(saneTicket).map(function(tk) {
    var remain = '';
    if (tk.slaMins !== null && tk.slaStart) {
      var ms = tk.slaStart + tk.slaMins * 60000 - Date.now();
      if (ms <= 0) remain = '<span class="text-red-300 font-bold">SLA BREACH</span>';
      else {
        var h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
        remain = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ' left';
        if (ms < 10 * 60000) remain = '<span class="text-amber-300 font-bold">' + remain + '</span>';
        else remain = '<span class="text-emerald-300">' + remain + '</span>';
      }
    } else if (tk.slaMins === null) remain = '<span class="text-sky-300">Next business day</span>';
    return '<div class="card rounded-lg p-3 space-y-1">' +
      '<div class="flex items-center gap-2"><span class="font-mono text-sky-300 font-bold">' + esc(tk.ref) + '</span>' +
      '<span class="text-[10px] rounded px-1.5 py-0.5 ' + SEV_RULES[tk.sev].cls + '">' + SEV_RULES[tk.sev].short + '</span>' +
      '<span class="ml-auto">' + remain + '</span></div>' +
      '<p class="text-slate-400 clamp2">' + esc(tk.problem.slice(0, 120)) + (tk.problem.length > 120 ? '…' : '') + '</p>' +
      '<div class="flex gap-1.5"><button onclick="loadTicket(\'' + tk.ref + '\')" class="pill rounded px-2 py-1 hover:border-sky-500">↻ Reload into generator</button>' +
      '<button onclick="deleteTicket(\'' + tk.ref + '\')" class="btn-danger rounded px-2 py-1 text-xs">✕</button></div>' +
      '</div>';
  }).join('');
}
function deleteTicket(ref) {
  var t = getTickets().filter(function(x) { return x.ref !== ref; });
  setTickets(t); toast('Ticket ' + ref + ' removed');
}
function saneTicket(tk) {
  return tk && tk.ref && typeof tk.ref === 'string'
    && tk.ref.length < 40 && /^[\w-]+$/.test(tk.ref)
    && SEV_RULES[tk.sev] !== undefined;
}
function loadTicket(ref) {
  if (!/^[\w-]+$/.test(ref)) return;
  var tk = getTickets().filter(saneTicket).find(function(x) { return x.ref === ref; });
  if (!tk) return;
  state.ticketRef = tk.ref; state.problem = tk.problem; state.platform = tk.platform; state.sev = tk.sev;
  state.l1 = tk.l1 || []; state.planb = tk.planb || []; state.escalation = tk.escalation || '';
  state.dataToGather = tk.dataToGather || ''; state.estimate = tk.estimate; state.tools = tk.tools || [];
  state.usedTools = tk.usedTools || {}; state.slaStart = tk.slaStart; state.slaMins = tk.slaMins;
  state.emailSubject = tk.emailSubject || ''; state.emailBody = tk.emailBody || ''; state.soundPlayed = false;
  document.getElementById('problem-input').value = tk.problem;
  document.getElementById('platform-select').value = tk.platform;
  document.getElementById('sev-select').value = String(tk.sev);
  document.getElementById('ticket-ref').value = tk.ref;
  var rule = SEV_RULES[tk.sev];
  var badge = document.getElementById('sev-badge');
  badge.textContent = rule.label;
  badge.className = 'ml-auto text-[11px] rounded px-2 py-1 font-semibold ' + rule.cls;
  badge.classList.remove('hidden');
  if (tk.emailSubject) {
    document.getElementById('email-subject').value = tk.emailSubject;
    document.getElementById('email-body').value = tk.emailBody;
    document.getElementById('email-output').classList.remove('hidden');
  }
  if (state.l1.length) {
    renderSolution({ engine:'loaded from tracker' });
  }
  renderToolkit();
  renderWorkNote();
  document.getElementById('sla-timer-box').classList.remove('hidden');
  document.getElementById('sla-meta').textContent = rule.short + ' · update every ' + slaDurationText(rule.updateMins);
  tickSlaTimer();
  toast('Ticket ' + ref + ' loaded');
  toggleDrawer(false);
}

/* ================= CLIENT PITCH SCRIPT ================= */
function generatePitch() {
  var g = emailGreeting();
  var name = document.getElementById('client-name').value.trim() || 'the client';
  var remoteTool = document.getElementById('remote-tool-select').value;
  var rule = SEV_RULES[state.sev];
  var problem = state.problem || document.getElementById('problem-input').value.trim() || '(analyse a ticket first so the script can quote the issue)';
  var first = clientSummarySentence() || problem;
  var ref = state.ticketRef || document.getElementById('ticket-ref').value.trim() || autoTicketRef();
  var pitch =
    '=== CLIENT PITCH SCRIPT — REMOTE INTERVIEW / DISCOVERY CALL ===\n' +
    'Ticket ' + ref + ' | ' + rule.short + ' | Platform: ' + state.platform + '\n\n' +

    '1) OPENING (warm, professional)\n' +
    '"Good morning/afternoon, thank you for taking my call. My name is [YOUR NAME], calling from the IT Service Desk regarding the issue you reported — ' + first + '. Do you have a couple of minutes to go through it together?"\n' +
    '[If not a good time:] "No problem at all — when would suit you better? I will call back precisely then."\n\n' +

    '2) IDENTITY VERIFICATION (required before any account work)\n' +
    '"Before we make any changes, I just need to verify a couple of details for security: could you confirm your full name and department for me?"\n' +
    '"Thank you — I can see ticket ' + ref + ' is already open under your name."\n\n' +

    '3) DISCOVERY QUESTIONS (listen, do not interrupt; note answers verbatim)\n' +
    'a. "Could you walk me through exactly what happens when the problem occurs?"\n' +
    'b. "When did you first notice it, and was anything changed just before — an update, a move, a new program?"\n' +
    'c. "Is this affecting just you, or have colleagues mentioned the same thing?"\n' +
    'd. "Are there any error messages on screen? If so, could you read them out word for word, or take a screenshot for the ticket?"\n' +
    'e. "Has this machine worked normally on this network before — for example yesterday or last week?"\n' +
    '[Mirror back what you heard:] "So to make sure I have understood: ' + first + ' — is that a fair summary?"\n\n' +

    '4) SET EXPECTATIONS (severity-driven)\n' +
    '"Thank you for those details. Based on what you have described, this is classified as ' + rule.short + ' on our side, which means our response target is ' + slaDurationText(rule.responseMins) + ' and I will keep you updated every ' + slaDurationText(rule.updateMins) + ' until it is resolved."\n\n' +

    '5) THE REMOTE SESSION PITCH (use the exact wording; it converts well)\n' +
    '"To save you time, I can look at this with you directly on your screen. Would you be comfortable with a remote session? It only takes a minute: you will see exactly what I am doing the whole time, I cannot do anything without you seeing it, and we end the session the moment we are finished."\n' +
    '[If yes:] "Perfect — with ' + remoteTool + ', please open it (I will send you the link) and read out the code shown on your screen. I will take it from there."\n' +
    '[If hesitant:] "Completely understood — we can do it together step by step instead; I will guide you and we can pause whenever you like."\n\n' +

    '6) CLOSING (confirm, reassure, next step)\n' +
    '"To summarise: I have noted ' + first + ', I have your ticket reference ' + ref + ', and ' + (state.estimate === 'quick' ? 'I expect to have this resolved shortly' : 'this may need a little more investigation, so I would rather set a realistic expectation than promise five minutes') + '. You will hear from me by ' + slaDueStamp() + ' at the latest, or sooner if we fix it before then. Is there anything else I can help you with whilst I have you on the line?"\n\n' +

    '— DISCOVERY DOs & DON Ts —\n' +
    'DO: acknowledge frustrations ("I completely understand, that would frustrate me too"), summarise before acting, and thank them for their patience.\n' +
    'DO NOT: use jargon without explaining it, blame the user, promise times outside the SLA, or put the client on hold without asking first.\n' +
    'AFTER THE CALL: log everything verbatim in the Internal Work Note (tab 3) so L2 never has to ask the client to repeat themselves.';
  document.getElementById('pitch-output').value = pitch;
  toast('Pitch script generated');
}
function copyPitch() {
  copyToClipboard(document.getElementById('pitch-output').value);
  toast('Pitch script copied');
}

/* ================= QUICK TICKET PRESETS ================= */
function loadPreset(id) {
  var p = PRESETS[id];
  if (!p) return;
  document.getElementById('problem-input').value = p.text;
  document.getElementById('platform-select').value = p.platform;
  document.getElementById('sev-select').value = String(p.sev);
  state.ticketRef = autoTicketRef();
  analyzeProblem();
  showPage('analyzer');
  toast('Preset loaded — analysis running');
  if (!isDesktop()) toggleSidebar();
}

/* ================= FLOATING AGENT CHAT ================= */
var chatLog: any = [];
function toggleChat(open) {
  document.getElementById('chat-pill').classList.toggle('hidden', open);
  document.getElementById('chat-panel').classList.toggle('hidden', !open);
  if (open) {
    if (!chatLog.length) {
      botReply('**L1 & L2 Service Desk — Triage Agent online.** I read your live ticket, severity, SLA clock, remote tool and playbook before answering. Quick routes below, or ask anything — I work with or without the Mistral API.\n\nTip: analyse a problem first so every answer is tailored to it.');
    }
    document.getElementById('chat-input').focus();
  }
}
function renderChat() {
  var box = document.getElementById('chat-msgs');
  var typing = chatTyping ? '<div class="chat-msg bot">Agent Bungo is analyzing<span class="typing-dots" style="margin-left:6px"><span></span><span></span><span></span></span></div>' : '';
  box.innerHTML = chatLog.map(function(m, i) {
    var actions = m.role === 'bot'
      ? '<div class="flex flex-wrap gap-1.5 mt-1.5"><button onclick="copyToClipboard(chatLog[' + i + '].text);toast(\'Reply copied\')" class="chat-chip">&#10697; Copy Reply</button><button onclick="chatToAnalyzer(' + i + ')" class="chat-chip">&#8594; Send to Analyzer</button><button onclick="chatToEmail(' + i + ')" class="chat-chip">&#9993; Use in Email</button></div>'
      : '';
    return '<div class="chat-msg ' + (m.role === 'bot' ? 'bot' : 'user') + '">' + (m.role === 'bot' ? mdRender(m.text) + guideChipHtml(m.guide) : esc(m.text)) + actions + '</div>';
  }).join('') + typing;
  box.scrollTop = box.scrollHeight;
}

var chatTyping: any = false;
function setTyping(on) { chatTyping = on; renderChat(); }
function mdRender(text) {
  var out = esc(text);
  out = out.replace(/```([\s\S]*?)```/g, function(m, code) {
    return '<div class="codeblk"><button class="code-copy" onclick="copyCode(this)">&#10697; Copy</button><pre>' + code.replace(/^\n/, '') + '</pre></div>';
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  out = out.replace(/`([^`\n]+)`/g, '<code class="icod">$1</code>');
  out = out.replace(/\n/g, '<br>');
  return out;
}
function copyCode(btn) {
  var pre = btn.parentElement.querySelector('pre');
  if (pre) { copyToClipboard(pre.textContent); toast('Command copied'); }
}
function saveChat() { try { localStorage.setItem('itscc_chat_log', JSON.stringify(chatLog.slice(-20))); } catch (e) {} }
function chatClear() {
  chatLog = []; localStorage.removeItem('itscc_chat_log'); renderChat(); toast('Chat cleared');
}
function chatToEmail(i) {
  document.getElementById('custom-notes').value = chatLog[i].text.replace(/```[\s\S]*?```/g, '[commands]').slice(0, 1200);
  refreshEmailLive(); toast('Reply added to email notes');
  showPage('responder');
}
function toggleChatApi() {
  document.getElementById('chat-api-bar').classList.toggle('hidden');
  document.getElementById('chat-api-key').value = localStorage.getItem('mistral_api_key') || '';
  document.getElementById('chat-api-model').value = localStorage.getItem('mistral_model') || 'mistral-small-latest';
}
function chatSaveApi() {
  var k = document.getElementById('chat-api-key').value.trim();
  if (k) localStorage.setItem('mistral_api_key', k); else localStorage.removeItem('mistral_api_key');
  localStorage.setItem('mistral_model', document.getElementById('chat-api-model').value);
  toast(k ? 'API key saved — live engine active' : 'Key removed — offline L1/L2 engine active');
}
function botReply(text: string, guide?: any) {
  chatLog.push({ role:'bot', text:text, guide:guide || null });
  saveChat(); renderChat();
}
function ticketContext() {
  var parts = [];
  if (!state.problem) {
    parts.push('No active ticket yet — the user has not run an analysis. Ask for the client issue or suggest a sidebar preset.');
  } else {
    parts.push('Ticket ' + (state.ticketRef || '(unsaved)') + ' | ' + SEV_RULES[state.sev].short + ' (' + SEV_RULES[state.sev].label + ') | Platform: ' + state.platform + ' | Estimate: ' + (state.estimate === 'quick' ? 'Quick Fix (5-15 min)' : 'Extended Investigation / L2'));
    parts.push('Issue: ' + state.problem.slice(0, 500));
    var slaEl = document.getElementById('sla-countdown');
    if (slaEl) parts.push('SLA countdown: ' + slaEl.textContent + (state.slaStart ? ' (running)' : ' (timer not started)'));
    if (state.l1 && state.l1.length) parts.push('Current L1 playbook (first steps): ' + state.l1.slice(0, 3).join(' | '));
    if (state.planb && state.planb.length) parts.push('Plan B (first steps): ' + state.planb.slice(0, 2).join(' | '));
  }
  var rt = document.getElementById('remote-tool-select');
  if (rt) parts.push('Selected remote tool: ' + rt.options[rt.selectedIndex].text);
  var used = state.tools.filter(function(id) { return state.usedTools[id]; }).map(function(id) { var t = toolById(id); return t ? t.name : id; });
  parts.push('Ticked diagnostic tools: ' + (used.join(', ') || 'none'));
  return parts.join('\n');
}
async function chatSend() {
  var input = document.getElementById('chat-input');
  var q = input.value.trim();
  if (!q) return;
  if (q.charAt(0) === '/' && (window as any).workscaveSlashRun) {
    input.value = '';
    var pop = document.getElementById('chat-slash-pop');
    if (pop) pop.remove();
    chatLog.push({ role: 'user', text: q });
    saveChat(); renderChat();
    setTyping(true);
    await new Promise(function (r) { setTimeout(r, 250); });
    setTyping(false);
    (window as any).workscaveSlashRun(q);
    return;
  }
  input.value = '';
  chatLog.push({ role:'user', text:q });
  saveChat(); renderChat();
  setTyping(true);
  var guide = chatGuideFor(q);
  var sys = 'You are ' + agentName() + ', an L1 & L2 Tech Desk Support Lead on a European service desk. You read the live desk context (active ticket, severity, SLA countdown, selected remote tool, ticked diagnostic tools, current playbook) and answer ONLY about it and the question asked — never a different topic, never vague filler. Structure EVERY answer in this exact markdown format with **bold** headers:\n**L1 Quick Triage (First 5 Mins)** — identity/user verification and fast fixes aimed at First Contact Resolution\n**L2 Deep Diagnostic / CLI** — exact PowerShell/CMD commands inside ``` fenced blocks\n**L1 to L2 Escalation Gate** — the precise condition to escalate (server-side fault, firewall/ACL or Conditional Access change, hardware failure, or 75% SLA consumed) plus the evidence/logs to attach so the ticket does not bounce back\n**Client / Ticket Update** — a short ready-to-send client reply or ITSM internal work note\nUse British English (apologise, behaviour, whilst, prioritised). Be tactical and concise.';
  var key = localStorage.getItem('mistral_api_key');
  if (key) {
    try {
      var model = localStorage.getItem('mistral_model') || 'mistral-small-latest';
      var res = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer ' + key },
        body: JSON.stringify({
          model:model,
          messages:[
            { role:'system', content: sys + '\n\nLive desk context:\n' + ticketContext() },
            { role:'user', content:q }
          ],
          temperature:0.3, max_tokens:700
        })
      });
      if (!res.ok) throw new Error('api ' + res.status);
      var data = await res.json();
      setTyping(false);
      botReply(data.choices[0].message.content.trim() || '(empty reply)', guide);
      return;
    } catch (e) { setTyping(false); botReply('[Mistral unavailable — offline L1/L2 engine engaged]\n\n' + offlineChat(q), guide); return; }
  }
  await new Promise(function(r) { setTimeout(r, 350); });
  setTyping(false);
  botReply(offlineChat(q), guide);
}
function chatQuick(kind) {
  var input = document.getElementById('chat-input');
  input.value = kind === 'fcr' ? 'Give me the L1 FCR checklist for the active ticket'
    : kind === 'cli' ? 'Give me the L2 CLI checks and log commands'
    : kind === 'escalate' ? 'Should I escalate this to L2? Apply the escalation gate to the active ticket'
    : 'Draft a client hold reply for the active ticket';
  chatSend();
}
function offlineChat(q: string): any {
  var t = q.toLowerCase();
  if (/(escalat|should i escalate|l2 gate|handoff)/.test(t)) return gateAnswer();
  if (/(fcr|first contact|checklist)/.test(t)) return fcrAnswer();
  if (/(cli|command|powershell|cmd |logs?|diagnos)/.test(t)) return cliAnswer();
  if (/(hold|sla|client reply|update the client|work note)/.test(t)) return holdAnswer();
  if (/(summar|brief|status of|what is the)/.test(t)) return briefAnswer();
  if (/(vpn|809|619|720|rasdial|tunnel|split-tunnel|mtu|wan)/.test(t)) return vpnAnswer();
  if (/(dns|wifi|wi-fi|network|internet|ping|tracert|nslookup|netstat|flushdns)/.test(t)) return netAnswer();
  if (/(mfa|2fa|authenticator|entra|token|conditional access|dsregcmd|locked|klist)/.test(t)) return identityAnswer();
  if (/(outlook|teams|ost|mailbox|autodiscover|licen[cs]e|365|exchange|owa)/.test(t)) return m365Answer();
  if (/(bsod|blue screen|slow|freeze|frozen|hang|performance|sfc|dism|minidump|driver|event log|shutdown)/.test(t)) return windowsAnswer();
  if (/(intune|sccm|pdq|bitlocker|deploy|compliance)/.test(t)) return endpointAnswer();
  return generalAnswer(q);
}
function ctxTail() {
  return state.problem
    ? '\n\n**Applied to your ticket:** ' + (state.ticketRef || '(unsaved)') + ' | ' + SEV_RULES[state.sev].short + ' | next update due ' + slaDueStamp() + '.'
    : '\n\n**Tip:** no active ticket yet — run an analysis (or use a sidebar preset) and every answer becomes tailored to it.';
}
function fcrAnswer() {
  return '**L1 FCR Checklist (First 5 Mins)**\n\n1. Verify the reporter (name against company records) before ANY account action.\n2. Capture the four anchors: WHO is affected, WHAT exactly fails (exact error text), SINCE WHEN, WHAT CHANGED.\n3. Confirm business impact and set the Sev honestly — ' + (state.problem ? SEV_RULES[state.sev].short + ' is live on this ticket.' : 'no ticket analysed yet, so confirm impact wording with the client.') + '\n4. Reproduce once yourself where safe; record negative results too (they eliminate causes).\n5. Attempt the platform fast fix (app/service restart, re-auth, cable/port swap) before deep diagnostics.\n6. Send the first structured update inside the SLA response window — response SLA is met by communication, not resolution.' + ctxTail() + '\n\n**Next step:** ask me for `L2 CLI & Logs` when the fast fixes fail.';
}
function cliAnswer() {
  var toolLines = [];
  state.tools.filter(function(id) { return state.usedTools[id]; }).forEach(function(id) {
    var tool = toolById(id);
    if (tool && tool.cmds.length) { toolLines.push('# ' + tool.name); tool.cmds.forEach(function(c) { toolLines.push(c); }); }
  });
  var out = '**L2 Deep Diagnostic / CLI**\n\n```\n# Network path and name resolution\nipconfig /all\nipconfig /flushdns\nnslookup internal-app.corp\nTest-NetConnection vpn.corp.example -Port 443\nrasdial\nroute print\n\n# System health and recent errors\nGet-WinEvent -FilterHashtable @{LogName=\"System\";Level=1,2;StartTime=(Get-Date).AddDays(-1)} -MaxEvents 20\nsfc /scannow\n```\n';
  if (toolLines.length) out += 'Ticked toolkit commands:\n\n```\n' + toolLines.join('\n') + '\n```\n';
  else out += 'No tool-specific commands ticked yet — tick tools in the L2 Diagnostic Toolkit for tailored commands, or use its Copy Diagnostic CLI Commands button.\n';
  return out + '\n**L1 to L2 Escalation Gate:** if the fault persists after this pass, attach these outputs verbatim to the ticket so L2 does not repeat the work.' + ctxTail();
}
function gateAnswer() {
  return '**L1 to L2 Escalation Gate**\n\nEscalate the moment ANY of these is true:\n- The fault is server-side or platform-wide (status page incident, multiple users affected).\n- A firewall/ACL, Conditional Access, or policy change is the suspected cause and you lack change rights.\n- Hardware failure is confirmed (SMART warning, repeated BSOD, thermal events).\n- 75% of the SLA update budget is consumed without a confirmed fix path.\n\n**Attach so the ticket does not bounce back:** exact error text verbatim, reproduction steps, environment (OS/build/network), everything already tried WITH results, and the current ticket timeline.' + ctxTail();
}
function holdAnswer() {
  var used = state.tools.filter(function(id) { return state.usedTools[id]; }).map(function(id) { return toolById(id).name; });
  return '**Client / Ticket Update — SLA Hold (ready to send)**\n\nDear Colleague,\n\nThank you for your patience whilst we continue to investigate. Your issue remains under active investigation and has not been forgotten. Our next update is due by ' + slaDueStamp() + ', or sooner if the situation changes.\n\nIf anything changes on your side in the meantime — new error messages, successful steps, or a change in impact — please reply and it will be attached to ' + (state.ticketRef || 'the ticket') + ' immediately.' + emailSignOff() + '\n\n**ITSM internal note:** ' + (state.problem ? 'Ticket ' + (state.ticketRef || '(unsaved)') + ' | ' + SEV_RULES[state.sev].short + ' | L1 steps queued: ' + state.l1.length + ' | tools engaged: ' + (used.join(', ') || 'none yet') : 'no active ticket yet — run an analysis first for a tailored note.') + '\n\nUse `Use in Email` below to drop this straight into the Email Responder notes.';
}
function briefAnswer() {
  if (!state.problem) return '**Ticket Brief**\n\nNo active ticket yet. Paste a client issue into the Problem Analyzer (or use a sidebar preset) and I can summarise severity, SLA due time, playbook and selected tools.';
  var used = state.tools.filter(function(id) { return state.usedTools[id]; }).map(function(id) { return toolById(id).name; });
  return '**Ticket Brief**\n\n' + (state.ticketRef || '(unsaved)') + ' | ' + SEV_RULES[state.sev].short + ' (' + SEV_RULES[state.sev].label + ') | ' + state.platform + '\nIssue: ' + state.problem.slice(0, 300) + '\nEstimate: ' + (state.estimate === 'quick' ? 'Quick Fix (5-15 min)' : 'Extended Investigation (1+ h / L2)') + '\nNext SLA update due: ' + slaDueStamp() + '\nTools ticked: ' + (used.join(', ') || 'none yet') + '\nL1 steps queued: ' + state.l1.length + ' | Plan B steps: ' + state.planb.length + '\n\n**L1 to L2 Escalation Gate:** if the next diagnostic pass does not confirm a fix path, escalate before 75% of the SLA is consumed.';
}
function vpnAnswer() {
  return '**L1 Quick Triage (First 5 Mins)**\nConfirm the exact code (809 / 619 / 720) and whether it fails before or after credentials. Check ordinary internet works whilst the VPN fails. Restart the client once; run it as administrator.\n\n**L2 Deep Diagnostic / CLI**\n```\nipconfig /all\nrasdial\nroute print\nTest-NetConnection vpn.corp.example -Port 443\nping vpn-gateway -f -l 1472   # MTU probe: lower by 10 until it passes\nipconfig /flushdns\n```\nError 809 = NAT/firewall blocking ESP — enable IKEv2 fragmentation or open UDP 500/4500. 619/800 = blocked port or wrong server address. 720 = PPP control protocols not configured — check adapter bindings. Split-tunneling conflicts: compare route print routes against corporate subnets.\n\n**L1 to L2 Escalation Gate:** hotspot test also fails (machine-profile fault) or office firewall rule changes are needed — attach route print and the Test-NetConnection result.\n\n**Client / Ticket Update:** \"We have isolated the fault to the network path between your location and the VPN gateway. Could you try a mobile hotspot and tell me the result? That confirms the fix direction immediately.\"' + ctxTail();
}
function netAnswer() {
  return '**L1 Quick Triage (First 5 Mins)**\nLocalise the layer: stack > LAN > internet > DNS. Can the user reach the gateway but not websites? DNS. No gateway reply = cable/port/Wi-Fi. One site only = that service, not the network.\n\n**L2 Deep Diagnostic / CLI**\n```\nping 127.0.0.1\nping <default-gateway>\nping 8.8.8.8\nnslookup google.com\nipconfig /flushdns\nnetstat -ano | findstr ESTABLISHED\ntracert 8.8.8.8\n```\nAPIPA (169.254.x.x) = DHCP failed — check cable/VLAN, then renew: `ipconfig /release && ipconfig /renew`.\n\n**L1 to L2 Escalation Gate:** switch/VLAN/port faults, ISP outages, or internal DNS server issues — attach the traceroute and nslookup outputs.\n\n**Client / Ticket Update:** \"We have traced the fault to a specific network layer and are correcting it. Please keep the cable connected (or stay near the access point) for the next test.\"' + ctxTail();
}
function identityAnswer() {
  return '**L1 Quick Triage (First 5 Mins)**\nVerify identity OUT OF BAND (number in company records) before any reset. New phone with old device available: re-enrol by scanning the QR again, then remove the old entry. Codes rejected: set the phone clock to automatic — TOTP drift breaks codes.\n\n**L2 Deep Diagnostic / CLI**\n```\ndsregcmd /status\nwhoami /upn\nklist purge\nnet user %USERNAME% /domain\n```\nToken / Conditional Access: revoke sessions in Entra ID, review recent CA policy changes, confirm the user is not blocked by location or device-compliance conditions.\n\n**L1 to L2 Escalation Gate:** any hint the lockout was not the user (unexpected MFA prompts, phishing follow-ups) — straight to security as Sev 1, attach the identity-proof details and timestamps.\n\n**Client / Ticket Update:** \"Your multi-factor access has been securely re-registered. Please sign in once on your main device and confirm you receive the approval prompt.\"' + ctxTail();
}
function m365Answer() {
  return '**L1 Quick Triage (First 5 Mins)**\nWebmail works but desktop fails = local profile fault. Start Outlook in safe mode (`outlook.exe /safe`) to rule out a recent add-in. Teams odd behaviour: clear the cache before reinstalling anything.\n\n**L2 Deep Diagnostic / CLI**\n```\n# OST rebuild (close Outlook first)\nMove \"$env:LOCALAPPDATA\\Microsoft\\Outlook\\*.ost\" \"$env:USERPROFILE\\Desktop\\\"\n\n# Teams cache clear (close Teams first)\nRemove-Item \"$env:APPDATA\\Microsoft\\Teams\\*\" -Recurse -Force -ErrorAction SilentlyContinue\n\n# AutoDiscover / profile\ncontrol mlcfg32.cpl\nTest-NetConnection outlook.office365.com -Port 443\n```\nLicence sync issues: reassign the licence in the M365/Entra portal and force a check-in; mailbox permissions and transport rules are Exchange-side — L2.\n\n**L1 to L2 Escalation Gate:** mailbox-side faults (send-as, delegation, transport rules) or licence backend errors — attach the affected UPN and the connectivity test output.\n\n**Client / Ticket Update:** \"We have reset your local mail cache. Please reopen Outlook and confirm the inbox syncs; if any folder is still behind, tell me which one.\"' + ctxTail();
}
function windowsAnswer() {
  return '**L1 Quick Triage (First 5 Mins)**\nScope first: one user or several? Note the exact stop code for any BSOD and whether it started relative to updates or new hardware. Capture the fault once before any reboot wipes the evidence.\n\n**L2 Deep Diagnostic / CLI**\n```\nsfc /scannow\nDISM /Online /Cleanup-Image /RestoreHealth\nGet-WinEvent -FilterHashtable @{LogName=\"System\";Id=41,6008;StartTime=(Get-Date).AddDays(-7)} -MaxEvents 10\nGet-WinEvent -FilterHashtable @{LogName=\"Application\";ProviderName=\"Application Error\"} -MaxEvents 10\nwmic diskdrive get model,status\n```\nMinidumps live in `C:\\Windows\\Minidump` — attach the newest .dmp to the ticket. MEMORY_MANAGEMENT = test RAM (MemTest86) before software changes; a driver-named stop code = roll that driver back.\n\n**L1 to L2 Escalation Gate:** recurring BSOD with dumps, SMART warnings, or thermal events — attach the dumps and event query output; do NOT keep re-imaging a machine that BSODs.\n\n**Client / Ticket Update:** \"We have run system repair checks and captured the crash logs for engineering review. Please keep the machine powered on and report any further crash times.\"' + ctxTail();
}
function endpointAnswer() {
  return '**L1 Quick Triage (First 5 Mins)**\nCheck device compliance state and last check-in first — most \"policy not applied\" cases are a stale sync, not a broken policy.\n\n**L2 Deep Diagnostic / CLI**\n```\n# Intune sync trigger (portal: device > Sync) or:\nGet-IntuneManagedDevice | Where-Object DeviceName -eq \"<device>\"\n# SCCM client actions\ncontrol smscfgrc   # Actions tab > run Machine Policy Retrieval & Evaluation\n# BitLocker\nmanage-bde -status C:\nmanage-bde -protectors -get C:\n```\nPDQ Deploy: re-run the deployment silently and capture the exact exit code (1603 = fatal MSI, 3010 = reboot required).\n\n**L1 to L2 Escalation Gate:** BitLocker key-escrow failures, compliance-policy conflicts, or deployment exit codes 1603/0x87 — attach the exit code, deployment log, and the device check-in timeline.\n\n**Client / Ticket Update:** \"We have triggered a management sync on your device. Please keep it connected for 15 minutes; the change should apply on the next policy check.\"' + ctxTail();
}
function generalAnswer(q) {
  return '**L1 Quick Triage (First 5 Mins)**\n' + (state.problem
    ? 'Reading your active ticket: \"' + state.problem.slice(0, 160) + '\"\n1. Reproduce once and capture the exact error text verbatim.\n2. Scope it: one user, one machine, or several?\n3. Check recent changes (updates, moves, password rotation).\n4. Restart the affected app/service and re-test before deeper work.'
    : 'No active ticket analysed yet — paste the client issue into the Problem Analyzer (or use a sidebar preset) and I will tailor everything to it.\nMeanwhile: capture the exact error text, the scope, and recent changes.') + '\n\n**L2 Deep Diagnostic / CLI**\n```\nipconfig /all\nGet-WinEvent -FilterHashtable @{LogName=\"System\";Level=1,2;StartTime=(Get-Date).AddDays(-1)} -MaxEvents 20\nsfc /scannow\n```\n\n**L1 to L2 Escalation Gate:** escalate if the fault is platform-wide, permission-gated, or 75% of the SLA is consumed without a confirmed fix path — attach errors, steps tried, and results.\n\n**Client / Ticket Update:** \"Thank you for the details. We are actively investigating and will confirm the next step by ' + slaDueStamp() + ', or sooner if anything changes.\"' + ctxTail();
}
function chatToAnalyzer(i) {
  var text = chatLog[i] ? chatLog[i].text : '';
  document.getElementById('problem-input').value = state.problem ? state.problem + '\n\n[Agent note] ' + text : text;
  showPage('analyzer');
  toast('Sent to Problem Analyzer — review and click Analyze');
}

function toggleMatrix() {
  var off = document.body.classList.toggle('matrix-off');
  localStorage.setItem('itscc_matrix', off ? '0' : '1');
  document.getElementById('matrix-state').textContent = off ? 'OFF' : 'ON';
  toast('Matrix rain ' + (off ? 'disabled' : 'enabled'));
}

/* ================= 07 · LEARN ACADEMY (L1/L2 LESSONS, EXAM, ROLEPLAY) ================= */
/* ---------- state ---------- */
var learnMode = 'l1';
var examState: any = null;
var rpState: any = null;

function learnDoneList() {
  try { return JSON.parse(localStorage.getItem('itscc_lesson_done') || '[]'); } catch (e) { return []; }
}
function learnTab(mode, btn) {
  learnMode = mode;
  var pills = document.querySelectorAll('#learn-pills .pill');
  pills.forEach(function (b) { b.classList.remove('on'); });
  if (btn) btn.classList.add('on');
  document.getElementById('learn-body').innerHTML =
    mode === 'l1' ? renderLearnList(1) : mode === 'l2' ? renderLearnList(2) :
    mode === 'client' ? renderLearnList(3) :
    mode === 'l4' ? renderLearnList(4) :
    mode === 'ai' ? renderLearnList(5) :
    mode === 'exam' ? renderExamIntro() : renderRpList();
}

/* ---------- lessons ---------- */
function renderLearnList(lv) {
  var done = learnDoneList();
  var items = LESSONS.filter(function (l) { return l.lv === lv; });
  var doneCount = items.filter(function (l) { return done.indexOf(l.id) !== -1; }).length;
  var pct = items.length ? Math.round(doneCount / items.length * 100) : 0;
  var html = '<div class="mb-2 text-[11px] text-slate-400">' + items.length + ' lessons · ' + doneCount + ' reviewed · click a lesson to study, then mark it reviewed</div>';
  html += '<div class="mb-3 h-1.5 rounded-full bg-[#1d2717] overflow-hidden"><div class="h-full rounded-full" style="width:' + pct + '%;background:linear-gradient(90deg,#e3c987,#a855f7)"></div></div>';
  html += '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">';
  items.forEach(function (l) {
    var isDone = done.indexOf(l.id) !== -1;
    html += '<button onclick="openLesson(\'' + l.id + '\')" class="text-left rounded-lg border border-[#26331e] bg-[#0d1209] hover:shadow-[0_0_14px_rgba(168,85,247,0.35)] transition-all p-3">' +
      '<div class="flex items-center gap-2"><span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1d2717] text-[#e3c987] border border-[#cbb06a]">L' + l.lv + '</span>' +
      '<span class="text-xs font-bold">' + l.title + '</span>' +
      (isDone ? '<span class="ml-auto text-[10px] text-emerald-400">✓ reviewed</span>' : '<span class="ml-auto text-[10px] text-slate-500">' + l.mins + ' min</span>') + '</div>' +
      '<div class="text-[11px] text-slate-400 mt-1">' + l.sum + '</div></button>';
  });
  html += '</div><div id="lesson-viewer" class="mt-4"></div>';
  return html;
}

function openLesson(id) {
  var l = LESSONS.filter(function (x) { return x.id === id; })[0];
  if (!l) return;
  var isDone = learnDoneList().indexOf(id) !== -1;
  var html = '<div class="rounded-lg border border-[#26331e] bg-[#0d1209] p-4">' +
    '<div class="flex flex-wrap items-center gap-2 mb-2"><h3 class="text-sm font-bold text-[#e3c987]">L' + l.lv + ' · ' + l.title + '</h3>' +
    '<span class="text-[10px] text-slate-500">' + l.mins + ' min read</span>' +
    '<button onclick="toggleLessonDone(\'' + l.id + '\')" class="ml-auto ' + (isDone ? 'btn-gold' : 'btn-blood') + ' rounded-lg px-3 py-1.5 text-xs">' + (isDone ? '✓ Reviewed — undo' : 'Mark as reviewed') + '</button></div>' +
    '<p class="text-xs text-slate-300 mb-3">' + l.sum + '</p>' +
    '<div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Key steps</div><ol class="list-decimal ml-5 space-y-1.5 text-xs text-slate-200 mb-3">';
  l.steps.forEach(function (st) { html += '<li>' + st + '</li>'; });
  html += '</ol><div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Common pitfalls</div><ul class="list-disc ml-5 space-y-1 text-xs text-rose-200/80 mb-3">';
  l.pit.forEach(function (pt) { html += '<li>' + pt + '</li>'; });
  html += '</ul><div class="rounded-md border border-purple-500/40 bg-[#241a33]/50 p-2.5 text-xs text-purple-200">💡 ' + l.tip + '</div></div>';
  var v = document.getElementById('lesson-viewer');
  if (v) { v.innerHTML = html; v.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
}

function toggleLessonDone(id) {
  var arr = learnDoneList();
  var i = arr.indexOf(id);
  if (i === -1) { arr.push(id); toast('Lesson marked as reviewed'); } else { arr.splice(i, 1); toast('Marked as not reviewed'); }
  localStorage.setItem('itscc_lesson_done', JSON.stringify(arr));
  learnTab(learnMode, document.querySelector('#learn-pills .pill.on'));
}

/* ---------- exam ---------- */
function weakTopicsText() {
  try {
    var weak = JSON.parse(localStorage.getItem('itscc_weak_topics') || '{}');
    var keys = Object.keys(weak).sort(function (a, b) { return weak[b] - weak[a]; }).slice(0, 3);
    return keys.map(function (k) { return k + ' (' + weak[k] + ' missed)'; }).join(' · ');
  } catch (e) { return ''; }
}
function examHistoryText() {
  try {
    var hist = JSON.parse(localStorage.getItem('itscc_exam_history') || '[]');
    return hist.slice(-5).map(function (h) { return h.d + ' ' + h.tier + ' ' + h.pct + '%'; }).join(' · ');
  } catch (e) { return ''; }
}
function renderExamIntro() {
  var best = localStorage.getItem('itscc_exam_best');
  var bestTxt = best ? ('Best score: ' + best + '%') : 'No attempt yet — pass mark is 70%.';
  var weak = weakTopicsText();
  var hist = examHistoryText();
  return '<div class="text-[11px] text-slate-400 mb-1">' + EXAM_BANK.length + ' questions in the bank · 10-question random draw · ' + bestTxt + '</div>' +
    (weak ? '<div class="text-[11px] text-amber-300/80 mb-1">Weak areas: ' + weak + '</div>' : '') +
    (hist ? '<div class="text-[11px] text-slate-500 mb-3">Recent: ' + hist + '</div>' : '<div class="mb-3"></div>') +
    '<div class="flex flex-wrap items-center gap-2 mb-2">' +
    '<span class="text-xs text-slate-400">Tier:</span>' +
    '<button onclick="startExam(0,false)" class="btn-gold rounded-lg px-3 py-1.5 text-xs">All</button>' +
    '<button onclick="startExam(1,false)" class="btn-gold rounded-lg px-3 py-1.5 text-xs">L1</button>' +
    '<button onclick="startExam(2,false)" class="btn-gold rounded-lg px-3 py-1.5 text-xs">L2</button>' +
    '<button onclick="startExam(3,false)" class="btn-gold rounded-lg px-3 py-1.5 text-xs">L3</button>' +
    '<button onclick="startExam(4,false)" class="btn-gold rounded-lg px-3 py-1.5 text-xs">L4</button>' +
    '<button onclick="startExam(5,false)" class="btn-gold rounded-lg px-3 py-1.5 text-xs">AI/DL</button>' +
    '</div>' +
    '<div class="flex flex-wrap items-center gap-2 mb-4">' +
    '<span class="text-xs text-slate-400">Mode:</span>' +
    '<button onclick="startExam(0,\'practice\')" class="btn-blood rounded-lg px-3 py-1.5 text-xs">Practice (instant explanation)</button>' +
    '<button onclick="startExam(0,\'timed\')" class="btn-blood rounded-lg px-3 py-1.5 text-xs">Timed Mock (10 min)</button>' +
    '</div><div id="exam-area"></div>';
}

function startExam(lvFilter, mode) {
  var pool = EXAM_BANK.filter(function (q) { return !lvFilter || q.lv === lvFilter; });
  for (var i = pool.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
  }
  examState = { qs: pool.slice(0, 10), idx: 0, answers: [], mode: mode || 'standard', tier: lvFilter || 0, deadline: 0, timerId: null };
  if (examState.mode === 'timed') {
    examState.deadline = Date.now() + 600000;
    examState.timerId = setInterval(function () {
      if (!examState) return;
      var left = Math.max(0, Math.round((examState.deadline - Date.now()) / 1000));
      var el = document.getElementById('exam-timer');
      if (el) el.textContent = '⏱ ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
      if (left <= 0) { clearInterval(examState.timerId); examState.timerId = null; examState.idx = examState.qs.length; endExam(); }
    }, 1000);
  }
  renderExamQ();
}

function renderExamQ() {
  var st = examState;
  if (st.idx >= st.qs.length) return endExam();
  var q = st.qs[st.idx];
  var html = '<div class="max-w-2xl"><div class="flex items-center gap-2 mb-2">' +
    '<span class="text-[10px] px-1.5 py-0.5 rounded bg-[#1d2717] text-[#e3c987] border border-[#cbb06a]">' + (q.lv === 5 ? 'AI' : 'L' + q.lv) + '</span>' +
    '<span class="text-[11px] text-slate-400">Question ' + (st.idx + 1) + ' of ' + st.qs.length + (st.mode === 'practice' ? ' · practice' : '') + '</span>' +
    (st.mode === 'timed' ? '<span id="exam-timer" class="ml-auto text-[11px] text-amber-300 font-mono"></span>' : '') + '</div>' +
    '<div class="text-sm font-bold mb-3">' + q.q + '</div><div class="space-y-2">';
  q.o.forEach(function (opt, oi) {
    html += '<button onclick="examPick(' + oi + ')" class="w-full text-left rounded-lg border border-[#26331e] bg-[#0d1209] hover:shadow-[0_0_14px_rgba(168,85,247,0.35)] transition-all px-3 py-2 text-xs">' +
      String.fromCharCode(65 + oi) + '. ' + opt + '</button>';
  });
  html += '</div></div>';
  document.getElementById('exam-area').innerHTML = html;
}

function examPick(oi) {
  var st = examState;
  var q = st.qs[st.idx];
  st.answers.push({ q: q, pick: oi });
  if (st.mode !== 'practice') { st.idx++; renderExamQ(); return; }
  var area = document.getElementById('exam-area');
  if (area) area.querySelectorAll('button').forEach(function (b) { b.disabled = true; b.classList.add('opacity-60'); });
  var ok = oi === q.a;
  var fb = '<div class="max-w-2xl mt-3"><div class="rounded-lg border p-3 text-xs ' + (ok ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-rose-500/50 bg-rose-500/10') + '">' +
    '<div class="font-bold mb-1">' + (ok ? '✓ Correct!' : '✗ Not quite — correct: ' + String.fromCharCode(65 + q.a) + '. ' + q.o[q.a]) + '</div>' +
    '<div class="text-slate-300">' + q.why + '</div></div>' +
    '<button onclick="examNext()" class="btn-blood rounded-lg px-3 py-1.5 text-xs mt-2">Next question</button></div>';
  if (area) area.insertAdjacentHTML('beforeend', fb);
}
function examNext() {
  var st = examState;
  st.idx++;
  if (st.idx >= st.qs.length) return endExam();
  renderExamQ();
}

function endExam() {
  var st = examState;
  if (st.timerId) { clearInterval(st.timerId); st.timerId = null; }
  var correct = st.answers.filter(function (a) { return a.pick === a.q.a; }).length;
  var pct = Math.round(correct / st.answers.length * 100);
  var prev = parseInt(localStorage.getItem('itscc_exam_best') || '0', 10);
  if (pct > prev) localStorage.setItem('itscc_exam_best', String(pct));
  try {
    var hist = JSON.parse(localStorage.getItem('itscc_exam_history') || '[]');
    hist.push({ pct: pct, tier: st.tier ? ('L' + st.tier) : 'All', d: new Date().toISOString().slice(0, 10) });
    localStorage.setItem('itscc_exam_history', JSON.stringify(hist.slice(-8)));
    var weak = JSON.parse(localStorage.getItem('itscc_weak_topics') || '{}');
    st.answers.forEach(function (a) { if (a.pick !== a.q.a) { var key = 'L' + a.q.lv; weak[key] = (weak[key] || 0) + 1; } });
    localStorage.setItem('itscc_weak_topics', JSON.stringify(weak));
  } catch (e) { /* storage unavailable */ }
  var passed = pct >= 70;
  var html = '<div class="max-w-2xl"><div class="rounded-lg border p-4 mb-3 ' + (passed ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-rose-500/50 bg-rose-500/10') + '">' +
    '<div class="text-lg font-bold ' + (passed ? 'text-emerald-300' : 'text-rose-300') + '">' + correct + '/' + st.answers.length + ' — ' + pct + '% ' + (passed ? '· PASS' : '· Below 70% — review and retry') + '</div>' +
    '<div class="text-[11px] text-slate-400 mt-1">Best score saved: ' + Math.max(pct, prev) + '%</div></div>' +
    '<div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Review</div><div class="space-y-2">';
  st.answers.forEach(function (a, i) {
    var ok = a.pick === a.q.a;
    html += '<div class="rounded-lg border ' + (ok ? 'border-emerald-500/40' : 'border-rose-500/40') + ' bg-[#0d1209] p-3 text-xs">' +
      '<div class="font-bold mb-1">' + (i + 1) + '. ' + a.q.q + '</div>' +
      '<div class="' + (ok ? 'text-emerald-300' : 'text-rose-300') + '">Your answer: ' + String.fromCharCode(65 + a.pick) + '. ' + a.q.o[a.pick] + (ok ? '' : '<br>Correct: ' + String.fromCharCode(65 + a.q.a) + '. ' + a.q.o[a.q.a]) + '</div>' +
      '<div class="text-slate-400 mt-1">' + a.q.why + '</div></div>';
  });
  html += '</div><div class="mt-3"><button onclick="learnTab(\'exam\', document.getElementById(\'learn-pills\').children[2])" class="btn-blood rounded-lg px-3 py-1.5 text-xs">Take another exam</button></div></div>';
  document.getElementById('exam-area').innerHTML = html;
}

/* ---------- scenario roleplay ---------- */
function renderRpList() {
  var best = localStorage.getItem('itscc_rp_best');
  var html = '<div class="text-[11px] text-slate-400 mb-3">Live-ticket simulations: choose your actions under pressure, get instant coaching on every decision. ' + (best ? 'Best run: ' + best + '% optimal.' : '') + '</div><div class="grid grid-cols-1 md:grid-cols-2 gap-3">';
  SCENARIOS.forEach(function (sc) {
    html += '<button onclick="rpStart(\'' + sc.id + '\')" class="text-left rounded-lg border border-[#26331e] bg-[#0d1209] hover:shadow-[0_0_14px_rgba(168,85,247,0.35)] transition-all p-3">' +
      '<div class="flex items-center gap-2"><span class="text-[10px] px-1.5 py-0.5 rounded bg-[#1d2717] text-[#e3c987] border border-[#cbb06a]">' + sc.sev + '</span></div>' +
      '<div class="text-xs font-bold mt-1">' + sc.title + '</div></button>';
  });
  html += '</div><div id="rp-area" class="mt-4"></div>';
  return html;
}

function rpStart(id) {
  var sc = SCENARIOS.filter(function (x) { return x.id === id; })[0];
  if (!sc) return;
  rpState = { sc: sc, step: 0, score: 0, log: [] };
  renderRpStep();
}

function renderRpStep() {
  var st = rpState;
  var step = st.sc.steps[st.step];
  var html = '<div class="max-w-2xl"><div class="rounded-lg border border-[#26331e] bg-[#0d1209] p-3 mb-3">' +
    '<div class="text-[10px] text-slate-500 mb-1">' + st.sc.title + ' · step ' + (st.step + 1) + '/' + st.sc.steps.length + ' · score ' + st.score + '</div>' +
    '<div class="text-xs">' + step.msg + '</div></div><div class="space-y-2">';
  step.opts.forEach(function (o, oi) {
    html += '<button onclick="rpChoose(' + st.step + ',' + oi + ')" class="w-full text-left rounded-lg border border-[#26331e] bg-[#0d1209] hover:shadow-[0_0_14px_rgba(168,85,247,0.35)] transition-all px-3 py-2 text-xs">' + o.t + '</button>';
  });
  html += '</div><div id="rp-fb" class="mt-3"></div></div>';
  document.getElementById('rp-area').innerHTML = html;
}

function rpChoose(si, oi) {
  var st = rpState;
  var o = st.sc.steps[si].opts[oi];
  if (o.ok) st.score++;
  st.log.push({ oi: oi, ok: o.ok });
  document.getElementById('rp-fb').innerHTML =
    '<div class="rounded-lg border p-3 text-xs ' + (o.ok ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200' : 'border-rose-500/50 bg-rose-500/10 text-rose-200') + '">' + o.fb + '</div>' +
    '<div class="mt-2"><button onclick="rpNext()" class="btn-blood rounded-lg px-3 py-1.5 text-xs">' + (st.step + 1 < st.sc.steps.length ? 'Continue' : 'See debrief') + '</button></div>';
}

function rpNext() {
  var st = rpState;
  st.step++;
  if (st.step < st.sc.steps.length) return renderRpStep();
  var max = st.sc.steps.length;
  var pct = Math.round(st.score / max * 100);
  var rating = pct === 100 ? 'Client-ready · textbook run' : pct >= 67 ? 'Solid triage · review the flagged steps' : 'Needs review · redo this scenario and its lessons';
  var prev = parseInt(localStorage.getItem('itscc_rp_best') || '0', 10);
  if (pct > prev) localStorage.setItem('itscc_rp_best', String(pct));
  var html = '<div class="max-w-2xl"><div class="rounded-lg border border-[#26331e] bg-[#0d1209] p-4">' +
    '<div class="text-sm font-bold text-[#e3c987] mb-1">Debrief — ' + st.score + '/' + max + ' optimal decisions · ' + rating + '</div>' +
    '<div class="text-xs text-slate-300 mb-2">' + st.sc.debrief + '</div>' +
    '<div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Your choices</div><ul class="list-disc ml-5 text-xs space-y-1">';
  st.log.forEach(function (e, i) {
    var o = st.sc.steps[i].opts[e.oi];
    html += '<li class="' + (e.ok ? 'text-emerald-300' : 'text-rose-300') + '">Step ' + (i + 1) + ': ' + o.t.slice(0, 90) + (o.t.length > 90 ? '…' : '') + '</li>';
  });
  html += '</ul><div class="flex gap-2 mt-3">' +
    '<button onclick="rpStart(\'' + st.sc.id + '\')" class="btn-blood rounded-lg px-3 py-1.5 text-xs">Replay scenario</button>' +
    '<button onclick="learnTab(\'rp\', document.getElementById(\'learn-pills\').children[3])" class="btn-gold rounded-lg px-3 py-1.5 text-xs">Back to scenarios</button></div></div></div>';
  document.getElementById('rp-area').innerHTML = html;
}

/* ================= MULTI-TICKET QUEUE BAR (UP TO 5) ================= */
function getQueue() {
  try { return JSON.parse(localStorage.getItem('itscc_queue') || '[]'); } catch (e) { return []; }
}
function saveQueue(q) { localStorage.setItem('itscc_queue', JSON.stringify(q.slice(0, 5))); renderQueueStrip(); }
function queueSnapshot() {
  return {
    ref: state.ticketRef,
    title: (state.problem || document.getElementById('problem-input').value.trim() || '(blank ticket)').slice(0, 42),
    problem: state.problem || document.getElementById('problem-input').value.trim(),
    sev: state.sev,
    platform: state.platform,
    l1: state.l1, planb: state.planb,
    escalation: state.escalation, dataToGather: state.dataToGather,
    estimate: state.estimate, tools: state.tools, usedTools: state.usedTools,
    slaStart: state.slaStart, slaMins: state.slaMins,
    emailSubject: state.emailSubject || '', emailBody: state.emailBody || '',
    mode: state.mode, remoteMacro: state.remoteMacro
  };
}
function queueSyncCurrent() {
  if (!state.problem && !document.getElementById('problem-input').value.trim()) { renderQueueStrip(); return; }
  var q = getQueue();
  var snap = queueSnapshot();
  var i = q.findIndex(function(x) { return x.ref === snap.ref; });
  if (i === -1) { if (q.length >= 5) q.shift(); q.push(snap); } else { q[i] = snap; }
  localStorage.setItem('itscc_queue', JSON.stringify(q));
  renderQueueStrip();
}
function renderQueueStrip() {
  var strip = document.getElementById('queue-strip');
  if (!strip) return;
  var q = getQueue();
  var html = '<span class="text-[10px] font-bold uppercase tracking-widest text-slate-500 mr-1">Ticket Queue</span>';
  q.forEach(function(tk) {
    var rule = SEV_RULES[tk.sev] || SEV_RULES[3];
    var active = tk.ref === state.ticketRef;
    html += '<button onclick="queueSwitch(\'' + tk.ref + '\')" class="' + (active ? 'pill on' : 'pill') + ' rounded-lg px-2.5 py-1.5 group" title="' + esc(tk.problem.slice(0, 120)) + '">' +
      '<span class="font-mono">' + esc(tk.ref) + '</span> <span class="' + rule.cls + ' rounded px-1 font-semibold">' + rule.short + '</span> ' + esc(tk.title) +
      ' <span onclick="event.stopPropagation();queueClose(\'' + tk.ref + '\')" class="ml-1 text-slate-500 hover:text-rose-300" title="Close ticket">&times;</span></button>';
  });
  html += '<button onclick="queueNew()" class="btn-gold rounded-lg px-2.5 py-1.5 font-bold">+ New Ticket</button>';
  strip.innerHTML = html;
}
function applySnapshot(tk) {
  state.problem = tk.problem; state.sev = tk.sev; state.platform = tk.platform;
  state.l1 = tk.l1 || []; state.planb = tk.planb || [];
  state.escalation = tk.escalation || ''; state.dataToGather = tk.dataToGather || '';
  state.estimate = tk.estimate || 'quick'; state.tools = tk.tools || []; state.usedTools = tk.usedTools || {};
  state.slaStart = tk.slaStart || null; state.slaMins = tk.slaMins || null; state.soundPlayed = false;
  state.mode = tk.mode || 'solution'; state.remoteMacro = tk.remoteMacro || '';
  state.ticketRef = tk.ref;
  document.getElementById('problem-input').value = tk.problem;
  document.getElementById('platform-select').value = tk.platform;
  document.getElementById('sev-select').value = String(tk.sev);
  document.getElementById('ticket-ref').value = tk.ref;
  var rule = SEV_RULES[tk.sev];
  var badge = document.getElementById('sev-badge');
  badge.textContent = rule.label;
  badge.className = 'ml-auto text-[11px] rounded px-2 py-1 font-semibold ' + rule.cls;
  badge.classList.remove('hidden');
  if (state.l1.length) {
    renderSolution({ root:'', matched:[], alts:[], engine:'restored from ticket queue' });
    renderToolkit();
    document.getElementById('sla-timer-box').classList.remove('hidden');
    tickSlaTimer();
  }
  if (tk.emailSubject || tk.emailBody) {
    state.emailSubject = tk.emailSubject; state.emailBody = tk.emailBody;
    document.getElementById('email-subject').value = tk.emailSubject;
    document.getElementById('email-body').value = tk.emailBody;
    document.getElementById('email-output').classList.remove('hidden');
  }
  renderWorkNote();
}
function queueSwitch(ref) {
  if (ref === state.ticketRef) return;
  queueSyncCurrent();
  var q = getQueue();
  var tk = q.find(function(x) { return x.ref === ref; });
  if (!tk) return;
  applySnapshot(tk);
  renderQueueStrip();
  toast('Switched to ticket ' + ref);
  showPage('analyzer');
}
function queueNew() {
  queueSyncCurrent();
  document.getElementById('problem-input').value = '';
  document.getElementById('custom-notes').value = '';
  state.problem = ''; state.l1 = []; state.planb = []; state.escalation = ''; state.dataToGather = '';
  state.tools = []; state.usedTools = {}; state.slaStart = null; state.slaMins = null;
  state.emailSubject = ''; state.emailBody = ''; state.remoteMacro = '';
  state.ticketRef = autoTicketRef();
  document.getElementById('ticket-ref').value = state.ticketRef;
  document.getElementById('sev-select').value = '3';
  document.getElementById('platform-select').value = 'auto';
  document.getElementById('solution-card').classList.add('hidden');
  document.getElementById('email-output').classList.add('hidden');
  document.getElementById('sla-timer-box').classList.add('hidden');
  document.getElementById('sev-badge').classList.add('hidden');
  renderWorkNote();
  renderQueueStrip();
  toast('New blank ticket ' + state.ticketRef + ' — paste the client issue (Alt+N)');
  document.getElementById('problem-input').focus();
}
function queueClose(ref) {
  var q = getQueue().filter(function(x) { return x.ref !== ref; });
  localStorage.setItem('itscc_queue', JSON.stringify(q));
  renderQueueStrip();
  if (ref === state.ticketRef) queueNew();
  else toast('Ticket ' + ref + ' removed from queue');
}

/* ================= L1 -> L2 ESCALATION PACKET ================= */
function generateEscalationPacket() {
  var rule = SEV_RULES[state.sev];
  var used = state.tools.filter(function(id) { return state.usedTools[id]; }).map(function(id) { return toolById(id).name; });
  var ref = state.ticketRef || document.getElementById('ticket-ref').value.trim() || autoTicketRef();
  var problem = state.problem || document.getElementById('problem-input').value.trim() || '(no problem text captured)';
  var l1 = state.l1.length ? state.l1 : (problem !== '(no problem text captured)' ? offlineAnalyze(problem, state.platform, state.sev).l1 : ['(none recorded — run the analyzer first)']);
  var s = 'L1 -> L2 ESCALATION PACKET\n';
  s += '===========================\n\n';
  s += 'TICKET & SLA STATUS\n';
  s += '- Ticket ID: ' + ref + '\n';
  s += '- Severity: ' + rule.short + ' (' + rule.label + ')\n';
  s += '- SLA: response ' + slaDurationText(rule.responseMins) + ' / updates every ' + slaDurationText(rule.updateMins) + '\n';
  s += '- Next SLA update due: ' + slaDueStamp() + ' (CET/GMT)\n\n';
  s += 'SYMPTOM & USER SCOPE\n- ' + problem.slice(0, 400) + '\n- Scope: single user unless stated otherwise; confirm multi-user impact before escalation.\n\n';
  s += 'L1 TROUBLESHOOTING COMPLETED\n';
  l1.forEach(function(step, i) { s += (i + 1) + '. ' + step + '\n'; });
  s += '\nDIAGNOSTIC / CLI FINDINGS\n';
  s += (used.length ? '- Tools engaged: ' + used.join(', ') + '\n' : '- No diagnostic tools recorded yet.\n');
  if (state.dataToGather) s += '- Data to attach: ' + state.dataToGather + '\n';
  s += '- Attach: exact error text, screenshots, relevant logs and a timeline of steps tried WITH results.\n\n';
  s += 'ESCALATION JUSTIFICATION & REQUESTED L2 ACTION\n';
  s += '- Justification: ' + (state.escalation || 'L1 fix path exhausted within the ' + rule.short + ' window; fault not resolved client-side.') + '\n';
  s += '- Requested action: L2 deep diagnostics and fix; keep L1 as the client contact point for updates.\n';
  s += '- Handoff owner: ' + agentName() + ' — ' + cetGmtStamp() + ' (CET/GMT)\n';
  var box = document.getElementById('worknote-output');
  box.value = s;
  toast('Escalation packet generated — Copy Work Note to copy it');
}

/* ================= MY SAVED FIXES / MACROS VAULT ================= */
function getMacros() {
  try { return JSON.parse(localStorage.getItem('itscc_macros') || '[]'); } catch (e) { return []; }
}
function saveMacros(m) { localStorage.setItem('itscc_macros', JSON.stringify(m)); renderMacros(); }
function saveMacro() {
  var title = document.getElementById('macro-title').value.trim();
  var cat = document.getElementById('macro-cat').value;
  var steps = document.getElementById('macro-steps').value.trim();
  if (!title || !steps) { toast('Give the macro a title and steps/command'); return; }
  var m = getMacros();
  m.unshift({ title: title, cat: cat, steps: steps, at: new Date().toISOString() });
  saveMacros(m);
  document.getElementById('macro-title').value = '';
  document.getElementById('macro-steps').value = '';
  toast('Macro saved to vault');
}
function renderMacros() {
  var box = document.getElementById('macro-list');
  if (!box) return;
  var m = getMacros();
  if (!m.length) { box.innerHTML = '<p class="text-[11px] text-slate-500">No saved macros yet. Save your repeat CLI commands and fix sequences here — they survive refreshes and can be exported as JSON.</p>'; return; }
  var html = '';
  m.forEach(function(x, i) {
    html += '<div class="rounded-lg border border-[#26331e] bg-[#0d1209] p-2.5 text-[11px]">' +
      '<div class="flex items-center gap-2"><span class="font-bold text-[#e3c987]">' + esc(x.title) + '</span>' +
      '<span class="pill rounded px-1.5 py-0.5">' + esc(x.cat) + '</span>' +
      '<span class="ml-auto flex gap-1">' +
      '<button onclick="useMacro(' + i + ')" class="pill rounded px-2 py-0.5">Insert into ticket</button>' +
      '<button onclick="copyMacro(' + i + ')" class="pill rounded px-2 py-0.5">Copy</button>' +
      '<button onclick="delMacro(' + i + ')" class="pill rounded px-2 py-0.5 text-rose-300">&times;</button></span></div>' +
      '<pre class="cli mt-1 whitespace-pre-wrap text-slate-300">' + esc(x.steps) + '</pre></div>';
  });
  box.innerHTML = html;
}
function useMacro(i) {
  var m = getMacros()[i];
  if (!m) return;
  var box = document.getElementById('problem-input');
  box.value = (box.value ? box.value + '\n\n' : '') + '[' + m.title + ']\n' + m.steps;
  toast('Macro inserted into the Problem Analyzer');
  showPage('analyzer');
}
function copyMacro(i) {
  var m = getMacros()[i];
  if (!m) return;
  copyToClipboard(m.title + '\n' + m.steps);
  toast('Macro copied to clipboard');
}
function delMacro(i) {
  var m = getMacros();
  m.splice(i, 1);
  saveMacros(m);
  toast('Macro deleted');
}
function exportVault() {
  var payload = { app: 'Juan Bungo Work Cave', exported: new Date().toISOString(), macros: getMacros(), queue: getQueue() };
  var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'itscc-vault-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  toast('Vault exported as JSON');
}
function importVault(input) {
  var file = input.files && input.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function() {
    try {
      var data = JSON.parse(reader.result as string);
      var merged = false;
      if (Array.isArray(data.macros)) {
        var m = getMacros();
        data.macros.forEach(function(x) {
          if (!m.some(function(y) { return y.title === x.title && y.steps === x.steps; })) { m.push(x); merged = true; }
        });
        saveMacros(m);
      }
      if (Array.isArray(data.queue)) {
        var q = getQueue();
        data.queue.forEach(function(x) {
          if (x.ref && !q.some(function(y) { return y.ref === x.ref; })) { q.push(x); merged = true; }
        });
        localStorage.setItem('itscc_queue', JSON.stringify(q.slice(0, 5)));
        renderQueueStrip();
      }
      toast(merged ? 'Vault imported — macros/tickets merged' : 'Nothing new to import');
    } catch (e) { toast('That file is not a valid vault JSON'); }
  };
  reader.readAsText(file);
  input.value = '';
}

/* ================= LIVE DEMO MODE ================= */
function dismissDemoStrip() {
  document.getElementById('demo-strip').classList.add('hidden');
  localStorage.setItem('itscc_demo_dismissed', '1');
}
function startBlankTicket() {
  dismissDemoStrip();
  queueNew();
  toast('Blank ticket ready — build your own triage');
}
function runDemoTicket() {
  document.getElementById('problem-input').value = DEMO_TEXT;
  document.getElementById('platform-select').value = 'vpn';
  document.getElementById('sev-select').value = '2';
  state.ticketRef = autoTicketRef();
  document.getElementById('ticket-ref').value = state.ticketRef;
  analyzeProblem();
  if (!localStorage.getItem('itscc_demo_dismissed')) document.getElementById('demo-strip').classList.remove('hidden');
}
