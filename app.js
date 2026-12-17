// =========================================
// 1. SCI-FI WEB AUDIO API SOUND EFFECTS SUITE
// =========================================
let sfxEnabled = true;
let aiVoiceEnabled = true;
const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioCtxClass();

function ensureAudio() {
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function playTone(freq, duration = 0.06, type = 'sine', vol = 0.05, freqEnd = null) {
  if (!sfxEnabled) return;
  ensureAudio();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

const playClick = () => {
  playTone(720, 0.045, 'triangle', 0.045, 980);
  setTimeout(() => playTone(1240, 0.03, 'sine', 0.025), 25);
};

const playHover = () => {
  playTone(960, 0.028, 'sine', 0.016, 1180);
};

const playRotateTick = () => {
  playTone(540, 0.035, 'triangle', 0.03, 620);
};

const playHoloOpen = () => {
  playTone(480, 0.08, 'sine', 0.045, 720);
  setTimeout(() => playTone(760, 0.09, 'triangle', 0.045, 1080), 50);
  setTimeout(() => playTone(1140, 0.14, 'sine', 0.038, 1320), 105);
};

const playGlitchSfx = () => {
  if (!sfxEnabled) return;
  playTone(190, 0.04, 'sawtooth', 0.014, 90);
  setTimeout(() => playTone(1480, 0.025, 'square', 0.009, 680), 22);
};

const playVoiceChime = () => {
  if (!sfxEnabled) return;
  playTone(880, 0.06, 'sine', 0.03, 1320);
  setTimeout(() => playTone(1320, 0.08, 'triangle', 0.028, 1760), 55);
};

const playError = () => {
  playTone(185, 0.14, 'sawtooth', 0.055, 130);
  setTimeout(() => playTone(135, 0.16, 'sawtooth', 0.05, 95), 120);
};

const playUnlock = () => {
  playTone(440, 0.09, 'triangle', 0.055);
  setTimeout(() => playTone(554.37, 0.10, 'triangle', 0.055), 80);
  setTimeout(() => playTone(659.25, 0.11, 'sine', 0.055), 160);
  setTimeout(() => playTone(880, 0.22, 'sine', 0.065), 240);
};

const playWarpWhoosh = () => {
  if (!sfxEnabled) return;
  playTone(140, 0.95, 'sawtooth', 0.032, 960);
  setTimeout(() => playTone(260, 0.72, 'sine', 0.04, 1420), 140);
};

window.workscavePlayClick = playClick;
window.workscavePlayHover = playHover;
window.workscavePlayRotateTick = playRotateTick;
window.workscavePlayHoloOpen = playHoloOpen;
window.workscavePlayGlitchSfx = playGlitchSfx;

// =========================================
// 2. ROBOTIC FEMALE AI VOICE ENGINE (ENGLISH)
// =========================================
let cachedFemaleVoice = null;

function pickFemaleEnglishVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const enVoices = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith('en'));
  const preferredNames = [
    'aria', 'jenny', 'zira', 'samantha', 'victoria', 'google us english',
    'google uk english female', 'karen', 'moira', 'tessa', 'susan', 'hazel', 'eva', 'female'
  ];

  for (const key of preferredNames) {
    const match = enVoices.find(v => v.name.toLowerCase().includes(key));
    if (match) return match;
  }
  return enVoices[0] || voices[0];
}

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedFemaleVoice = pickFemaleEnglishVoice();
  };
}

window.workscaveIsSpeaking = false;
let speakPulseTimer = null;

function setSpeakingState(active) {
  window.workscaveIsSpeaking = active;
  document.body.classList.toggle('ai-speaking', active);
  document.querySelectorAll('.ai-speak-badge').forEach(el => {
    el.classList.toggle('active', active);
  });
}

function stopFemaleAI() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  clearTimeout(speakPulseTimer);
  setSpeakingState(false);
}

function speakFemaleAI(message, force = false) {
  if (!aiVoiceEnabled && !force) return;
  if (!('speechSynthesis' in window)) return;

  window.speechSynthesis.cancel();
  clearTimeout(speakPulseTimer);
  playVoiceChime();

  const utterance = new SpeechSynthesisUtterance(message);
  const voice = cachedFemaleVoice || pickFemaleEnglishVoice();
  if (voice) utterance.voice = voice;

  // Sleek futuristic robotic female AI cadence
  utterance.lang = 'en-US';
  utterance.pitch = 1.16;
  utterance.rate = 0.99;
  utterance.volume = 1.0;

  utterance.onstart = () => setSpeakingState(true);
  utterance.onend = () => setSpeakingState(false);
  utterance.onerror = () => setSpeakingState(false);

  setSpeakingState(true);
  window.speechSynthesis.speak(utterance);

  // Safety fallback in case browser doesn't fire onend
  const estMs = Math.max(3200, Math.min(28000, message.length * 75));
  speakPulseTimer = setTimeout(() => {
    if (!window.speechSynthesis.speaking) setSpeakingState(false);
  }, estMs);
}

function speakRobotGreeting(force = false) {
  speakFemaleAI("Access granted. Welcome to Juan Bungo's Workscave version twelve. Three-D isometric hologram matrix and animated AI guide are now online. Click any skyscraper or orbiting tool model and I will explain it for you.", force);
}

window.workscaveSpeakAI = (msg, force = false) => speakFemaleAI(msg, force);
window.workscaveStopAI = stopFemaleAI;

// =========================================
// 3. BIOMETRIC TOUCH-HOLD & PASSCODE LOCK
// =========================================
const lockScreen = document.getElementById('lock-screen');
const bioPad = document.getElementById('bio-pad');
const statusLine = document.getElementById('status-line');
const progressFill = document.getElementById('progress-fill');
const passcodeInput = document.getElementById('passcode-input');

let scanInterval = null;
let scanProgress = 0;

let isUnlocking = false;
function unlockWorkscave() {
  if (isUnlocking || lockScreen.classList.contains('unlocked')) return;
  isUnlocking = true;
  playUnlock();
  playWarpWhoosh();
  if (navigator.vibrate) navigator.vibrate([40, 30, 70]);
  statusLine.textContent = 'Access granted. Engaging Quantum Warp Entry...';
  progressFill.style.width = '100%';
  const bioPct = document.getElementById('bio-pct');
  if (bioPct) bioPct.textContent = '100%';

  // Phase 1: Accelerate 3D particle-dot city fly-through & fade out lock card
  lockScreen.classList.add('warping');
  if (window.workscaveIntroCity) window.workscaveIntroCity.setMode('warp');

  // Phase 2: Glitch Crossfade transition
  setTimeout(() => {
    if (window.workscaveTriggerGlitchCrossfade) window.workscaveTriggerGlitchCrossfade(580);
  }, 940);

  // Phase 3: Crossfade into Workscave + Matrix "WELCOME TO WORKSCAVE!" auto-fade overlay
  setTimeout(() => {
    lockScreen.classList.add('unlocked');
    lockScreen.classList.remove('warping');
    if (window.workscaveIntroCity) window.workscaveIntroCity.pause();

    if (window.workscaveHoloInstance) {
      window.workscaveHoloInstance.riseProgress = 0;
      window.workscaveHoloInstance.resize();
    }
    if (window.workscaveToolsHoloInstance) {
      window.workscaveToolsHoloInstance.resize();
    }

    if (window.workscavePlayMatrixWelcome) {
      window.workscavePlayMatrixWelcome(() => {
        isUnlocking = false;
      });
    } else {
      isUnlocking = false;
    }
    speakRobotGreeting(false);
  }, 1160);
}

function startScan(e) {
  e.preventDefault();
  if (lockScreen.classList.contains('unlocked')) return;
  bioPad.classList.add('scanning');
  if (window.workscaveIntroCity) window.workscaveIntroCity.setMode('scanning');
  statusLine.textContent = 'Scanning biometric signature... hold steady';
  playTone(300, 0.18, 'sine', 0.04, 420);

  scanProgress = 0;
  clearInterval(scanInterval);
  scanInterval = setInterval(() => {
    scanProgress += 6;
    const pctVal = Math.min(scanProgress, 100);
    progressFill.style.width = pctVal + '%';
    const bioPct = document.getElementById('bio-pct');
    if (bioPct) bioPct.textContent = pctVal + '%';
    if (scanProgress % 24 === 0) playTone(340 + scanProgress * 3.5, 0.05, 'sine', 0.03);
    if (scanProgress >= 100) {
      clearInterval(scanInterval);
      bioPad.classList.remove('scanning');
      unlockWorkscave();
    }
  }, 58);
}

function stopScan() {
  clearInterval(scanInterval);
  bioPad.classList.remove('scanning');
  if (scanProgress < 100 && !lockScreen.classList.contains('unlocked')) {
    scanProgress = 0;
    progressFill.style.width = '0%';
    const bioPct = document.getElementById('bio-pct');
    if (bioPct) bioPct.textContent = '0%';
    statusLine.textContent = 'Scan interrupted. Touch & hold again.';
    if (window.workscaveIntroCity) window.workscaveIntroCity.setMode('cruise');
  }
}

bioPad.addEventListener('pointerdown', startScan);
bioPad.addEventListener('pointerup', stopScan);
bioPad.addEventListener('pointerleave', stopScan);
bioPad.addEventListener('pointercancel', stopScan);

document.getElementById('unlock-btn').addEventListener('click', () => {
  if (passcodeInput.value.trim() === 'satan1206666') {
    unlockWorkscave();
  } else {
    playError();
    statusLine.textContent = 'Invalid passcode. Access denied.';
  }
});

passcodeInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('unlock-btn').click();
});

// =========================================
// 4. NAVIGATION & AUDIO / VOICE CONTROLS
// =========================================
function switchView(targetId) {
  document.querySelectorAll('.nav-btn[data-target]').forEach(b => {
    b.classList.toggle('active', b.dataset.target === targetId);
  });
  document.querySelectorAll('.view').forEach(v => {
    v.classList.toggle('active', v.id === targetId);
  });
  if (targetId === 'view-holograms' && window.workscaveHoloInstance) {
    setTimeout(() => window.workscaveHoloInstance.resize(), 40);
  }
  if (targetId === 'view-tools' && window.workscaveToolsHoloInstance) {
    setTimeout(() => window.workscaveToolsHoloInstance.resize(), 40);
  }
}

document.querySelectorAll('.nav-btn[data-target]').forEach(btn => {
  btn.addEventListener('click', () => {
    playClick();
    switchView(btn.dataset.target);
  });
});

document.getElementById('sound-toggle').addEventListener('click', (e) => {
  sfxEnabled = !sfxEnabled;
  const sp = e.currentTarget.querySelector('span'); if (sp) sp.textContent = sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
  if (sfxEnabled) playClick();
});

const voiceToggleBtn = document.getElementById('voice-toggle-btn');
if (voiceToggleBtn) {
  voiceToggleBtn.addEventListener('click', (e) => {
    aiVoiceEnabled = !aiVoiceEnabled;
    const sp = e.currentTarget.querySelector('span'); if (sp) sp.textContent = aiVoiceEnabled ? 'AI Voice: ON' : 'AI Voice: OFF';
    playClick();
    if (!aiVoiceEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    } else if (aiVoiceEnabled) {
      speakFemaleAI('Female AI voice telemetry enabled.', true);
    }
  });
}

document.getElementById('voice-replay-btn').addEventListener('click', () => {
  playClick();
  speakRobotGreeting(true);
});

document.getElementById('lock-btn').addEventListener('click', () => {
  playClick();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  scanProgress = 0;
  progressFill.style.width = '0%';
  const bioPct = document.getElementById('bio-pct');
  if (bioPct) bioPct.textContent = '0%';
  passcodeInput.value = '';
  isUnlocking = false;
  statusLine.textContent = 'Touch & hold screen scanner to unlock';
  lockScreen.classList.remove('unlocked', 'warping');
  if (window.workscaveIntroCity) window.workscaveIntroCity.resume();
});

// =========================================
// 5. OS & IT LEARNINGS MATRIX BUILDER
// =========================================
function renderLearningsMatrix() {
  const grid = document.getElementById('learnings-matrix-grid');
  const nodes = window.WORKSCAVE_HOLO_NODES || [];
  if (!grid) return;

  grid.innerHTML = '';
  nodes.forEach(node => {
    const card = document.createElement('div');
    card.className = 'matrix-card';
    card.innerHTML = `
      <div class="matrix-head">
        <div class="matrix-head-left">
          <img src="${node.logo}" alt="${node.name}" />
          <div>
            <h3>${node.name}</h3>
            <small>${node.kernel}</small>
          </div>
        </div>
        ${node.renderImg ? `<img src="${node.renderImg}" alt="" class="matrix-bldg-thumb" loading="lazy" />` : ''}
      </div>
      <p class="matrix-desc">${node.tagline}</p>
      <div class="matrix-best"><strong>Best For:</strong> ${node.bestFor[0]}</div>
      <div class="holo-bar-meta">
        <span>Speed: <b>${node.speedMetrics['Boot & App Speed']}</b></span>
        <span>Security: <b>${node.speedMetrics['Security & Privacy']}</b></span>
        <span>Custom: <b>${node.speedMetrics['Customization']}</b></span>
      </div>
    `;
    card.addEventListener('click', () => {
      switchView('view-holograms');
      setTimeout(() => {
        if (window.workscaveHoloInstance) window.workscaveHoloInstance.selectNode(node);
      }, 80);
    });
    grid.appendChild(card);
  });
}

// =========================================
// 6. CLIENT PROBLEM ANALYZER (AGENT L1 + PLAN B)
// =========================================
const KB = [
  {
    id: 'network',
    title: 'Networking / Wi-Fi / VPN / DNS',
    tier: 'L1',
    keywords: ['wifi', 'wi-fi', 'internet', 'vpn', 'dns', 'no connection', 'ipconfig', 'router', 'offline', 'packet', 'proxy'],
    l1: [
      'Confirm scope: check if only one device is affected or the entire office/site.',
      'Run `ping 8.8.8.8` vs `ping google.com` to isolate IP connectivity vs DNS failure.',
      'Execute `ipconfig /release`, `ipconfig /renew`, and `ipconfig /flushdns` (Windows) or `dscacheutil -flushcache` (macOS).',
      'Reconnect VPN client and verify gateway status.'
    ],
    planB: [
      'Provide temporary workaround (mobile hotspot or wired Ethernet cable).',
      'Collect `ipconfig /all`, `tracert 8.8.8.8`, and VPN client logs.',
      'Escalate to L2 Network Team with timestamp, affected subnet, and user location.'
    ]
  },
  {
    id: 'active_directory',
    title: 'Active Directory / Account Lockout / MFA',
    tier: 'L1/L2',
    keywords: ['password', 'lockout', 'locked', '4740', 'ad', 'active directory', 'mfa', 'login', 'gpupdate', 'entra'],
    l1: [
      'Verify the caller identity via approved corporate verification protocol.',
      'Check Active Directory user status and unlock account if locked.',
      'Inspect Domain Controller Security logs for Event ID 4740 to locate the lockout source.',
      'Run `gpupdate /force` on the workstation and test login.'
    ],
    planB: [
      'Check Azure AD / Entra sign-in logs for suspicious foreign IP addresses.',
      'Temporarily re-register MFA token if device was replaced.',
      'Escalate to L2 Identity / Security Ops if brute-force attempts are detected.'
    ]
  },
  {
    id: 'cybersecurity',
    title: 'Cybersecurity / Phishing / Malware',
    tier: 'L1/SOC',
    keywords: ['phishing', 'virus', 'malware', 'ransomware', 'suspicious', 'hacked', 'spoof'],
    l1: [
      'Isolate the affected device from corporate Wi-Fi/Ethernet immediately.',
      'Revoke active SSO/Entra sessions and force immediate password + MFA reset.',
      'Inspect suspicious email headers (SPF/DKIM/DMARC) and capture screenshots.',
      'Run full EDR/Defender scan and verify no unauthorized inbox forwarding rules exist.'
    ],
    planB: [
      'Preserve browser history, suspicious attachment hashes, and EDR telemetry.',
      'Provide clean loaner device for the user.',
      'Escalate P1 immediately to SOC / L2 Information Security.'
    ]
  },
  {
    id: 'printers',
    title: 'Printers & Spooler Peripherals',
    tier: 'L1',
    keywords: ['printer', 'paper jam', 'spooler', 'toner', 'scanner', 'print'],
    l1: [
      'Inspect paper trays and rear fuser door; gently remove jammed paper without tearing.',
      'Restart the Windows Print Spooler (`Restart-Service Spooler` in Admin PowerShell).',
      'Clear stuck jobs in `C:\\Windows\\System32\\spool\\PRINTERS`.',
      'Verify printer IP address responds to ping and print a test page.'
    ],
    planB: [
      'Route user to nearest backup network printer as immediate workaround.',
      'Reinstall or update universal PCL6/PS printer driver.',
      'Log hardware vendor ticket if fuser/roller hardware error code persists.'
    ]
  },
  {
    id: 'macos',
    title: 'macOS & MacBook (Apple Silicon / Jamf / Keychain)',
    tier: 'L1/L2',
    keywords: ['mac', 'macos', 'macbook', 'jamf', 'keychain', 'finder', 'apple', 'safe mode'],
    l1: [
      'If Finder or app is frozen, use Force Quit (`Cmd + Option + Esc`) and relaunch.',
      'For repeated password prompts, open Keychain Access and sync login keychain with corporate password.',
      'Check Jamf Self Service / MDM profile status and battery health (`pmset -g batt`).',
      'Flush DNS via `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder`.'
    ],
    planB: [
      'Boot into macOS Safe Mode to rule out third-party login items.',
      'Capture `sysdiagnose` bundle and Console error logs.',
      'Escalate to L2 Mac / Jamf Endpoint Administrator.'
    ]
  },
  {
    id: 'linux',
    title: 'Linux OS / Services / Cloud Containers',
    tier: 'L2',
    keywords: ['linux', 'ubuntu', 'systemctl', 'journalctl', 'chmod', 'chown', 'ssh', 'nginx', 'docker', 'kubernetes'],
    l1: [
      'Check service status with `sudo systemctl status <service>` or `docker ps -a`.',
      'Inspect recent error logs via `sudo journalctl -xe -n 50` or `docker logs --tail 50 <id>`.',
      'Verify disk usage (`df -h`) and file permissions (`ls -la`, `chmod`/`chown`).',
      'Test SSH or local port binding using `ss -tulpn`.'
    ],
    planB: [
      'Roll back recent config changes and validate syntax (e.g. `nginx -t`).',
      'Archive `/var/log/` excerpts for root-cause analysis.',
      'Escalate to L2/L3 Linux Systems Engineer with service logs and uptime output.'
    ]
  },
  {
    id: 'mobile',
    title: 'Mobile Devices (Android / HyperOS / iOS)',
    tier: 'L1',
    keywords: ['phone', 'android', 'ios', 'iphone', 'redmi', 'hyperos', 'antivirus', 'app crash', 'battery'],
    l1: [
      'Toggle Airplane Mode for 10 seconds to refresh cellular/Wi-Fi radios.',
      'Clear the affected app cache (Android) or offload/reinstall app (iOS).',
      'Revoke suspicious browser site notifications if fake antivirus popups appear.',
      'Verify OS updates, Intune/MDM profile, and available device storage.'
    ],
    planB: [
      'Reset Network Settings if connectivity still fails across multiple Wi-Fi networks.',
      'Guide user to web portal on laptop as temporary workaround.',
      'Escalate to MDM / Intune Admin if work profile enrollment is broken.'
    ]
  },
  {
    id: 'windows',
    title: 'Windows OS / Office / BSOD / Performance',
    tier: 'L1/L2',
    keywords: ['windows', 'bsod', 'freeze', 'crash', 'slow pc', 'sfc', 'cmd', 'powershell', 'update', 'outlook', 'teams', 'excel', 'remote'],
    l1: [
      'Check Task Manager for high CPU/RAM/Disk processes and restart the system cleanly.',
      'Run `sfc /scannow` and `DISM /Online /Cleanup-Image /RestoreHealth` in Admin CMD.',
      'For Office/Outlook crashes, test `outlook.exe /safe` and review Event Viewer logs.',
      'Verify pending Windows Updates and driver versions.'
    ],
    planB: [
      'Collect minidump files (`C:\\Windows\\Minidump`) for BSOD analysis.',
      'Provide loaner machine or web portal session if hardware/app instability continues.',
      'Escalate to L2 Desktop Engineering with stop code and hardware diagnostics.'
    ]
  }
];

let currentOutput = { l1: '', planB: '', email: '' };
let currentMode = 'l1';

function runTriage(rawInput) {
  const text = (rawInput || '').toLowerCase();
  let best = null;
  let bestScore = 0;

  for (const entry of KB) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (text.includes(kw)) score += kw.includes(' ') ? 3 : 1;
    }
    if (score > bestScore) { bestScore = score; best = entry; }
  }

  const issueLabel = (rawInput || '').trim() || 'General IT Support Ticket';
  if (!best) {
    best = {
      title: 'General L1 IT Triage',
      tier: 'L1',
      l1: [
        'Confirm exact error message, affected device/OS, and when the issue started.',
        'Ask user to restart the affected application and workstation.',
        'Verify network connectivity and check for active service outages.',
        'Document steps taken and test reproduction with the user.'
      ],
      planB: [
        'Capture screenshots and relevant OS/application logs.',
        'Offer temporary workaround (web version or backup device).',
        'Escalate to L2 Support with complete ITSM work-notes.'
      ]
    };
  }

  document.getElementById('match-meta').textContent = `Matched: ${best.title} (${best.tier})`;

  currentOutput.l1 =
`[AGENT L1 — PRIMARY FIX]
Category: ${best.title}
Ticket: ${issueLabel}

${best.l1.map((s, i) => `${i + 1}. ${s}`).join('\n')}

Your Agent, Juan Bungo`;

  currentOutput.planB =
`[PLAN B — ESCALATION & INTERNAL ITSM WORK-NOTE]
Category: ${best.title}
Ticket: ${issueLabel}

Escalation Checklist:
${best.planB.map((s, i) => `${i + 1}. ${s}`).join('\n')}

--- ITSM INTERNAL WORK-NOTE ---
Issue Summary: ${issueLabel}
L1 Steps Completed: Verified scope, executed primary ${best.title} checks.
Status: Escalating to L2 with logs/evidence attached.`;

  currentOutput.email =
`Subject: Update Regarding Your IT Support Request — ${best.title}

Dear Client,

Thank you for reaching out to the IT Service Desk. I have reviewed your report regarding "${issueLabel}".

To help resolve this promptly, please try the following initial steps:
${best.l1.slice(0, 3).map((s, i) => `${i + 1}. ${s}`).join('\n')}

Please let me know the outcome or share a screenshot of any error message you encounter so we can proceed immediately or escalate to our L2 specialists if needed.

Kind regards,
Your Agent, Juan Bungo`;

  renderOutput();
}

function renderOutput() {
  document.getElementById('agent-output').textContent = currentOutput[currentMode] || 'Click "Analyze Ticket" first.';
}

function launchTicketInAnalyzer(sampleText) {
  playClick();
  document.getElementById('issue-input').value = sampleText;
  switchView('view-analyzer');
  runTriage(sampleText);
  speakFemaleAI('Ticket loaded into Problem Analyzer.');
}

window.workscaveOpenAnalyzerWith = launchTicketInAnalyzer;
window.workscaveLaunchTicket = launchTicketInAnalyzer;

document.getElementById('analyze-btn').addEventListener('click', () => {
  playClick();
  runTriage(document.getElementById('issue-input').value);
});

document.getElementById('sla-toggle-btn').addEventListener('click', () => {
  playClick();
  document.getElementById('sla-banner').classList.toggle('hidden');
});

document.querySelectorAll('.mode-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    playClick();
    document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentMode = tab.dataset.mode;
    renderOutput();
  });
});

document.querySelectorAll('#view-analyzer .chip').forEach(chip => {
  chip.addEventListener('click', () => {
    playClick();
    document.getElementById('issue-input').value = chip.dataset.sample;
    runTriage(chip.dataset.sample);
  });
});

// Boot 3D Isometric OS Hologram City, 3D Hologram Girl Tools Hub, & OS Matrix
window.addEventListener('DOMContentLoaded', () => {
  if (window.initWorkscaveIntroCity) window.initWorkscaveIntroCity();
  renderLearningsMatrix();
  if (window.initWorkscaveHoloCity) window.initWorkscaveHoloCity();
  if (window.initWorkscaveToolsHolo) window.initWorkscaveToolsHolo();
  const hashTarget = (window.location.hash || '').replace('#', '').trim();
  if (['view-holograms', 'view-tools', 'view-analyzer', 'view-learnings'].includes(hashTarget)) {
    switchView(hashTarget);
  }
});


// =========================================
// 7. LIVE ANIMATED TELEMETRY WIDGET (TICKET METRICS)
// =========================================
(function initLiveTelemetryWidget() {
  const c = document.getElementById('live-telemetry-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  let t = 0;

  function drawTelemetry() {
    t += 0.06;
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    // Left half: live cyan + magenta waveforms
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x < w * 0.58; x += 3) {
      const y = h * 0.52 + Math.sin(x * 0.09 + t * 2.2) * 8 + Math.cos(x * 0.04 - t) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = 0; x < w * 0.58; x += 3) {
      const y = h * 0.52 + Math.cos(x * 0.08 - t * 1.8) * 7;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Right half: live animated equalizer bars
    const barCount = 9;
    const startX = w * 0.63;
    const bw = 5;
    for (let i = 0; i < barCount; i++) {
      const bh = 6 + Math.abs(Math.sin(t * 2.4 + i * 0.7)) * (h - 10);
      ctx.fillStyle = i % 3 === 0 ? '#c084fc' : '#22d3ee';
      ctx.fillRect(startX + i * 7.5, h - bh, bw, bh);
    }

    requestAnimationFrame(drawTelemetry);
  }
  drawTelemetry();
})();


// =========================================
// 8. v8 GLOBAL WINDOW SCREEN BAR MANAGER, POPOUT, FULLSCREEN & AVATAR SYNC
// =========================================
window.workscaveGlobalAvatar = 'cyber';

function showToast(msg) {
  const el = document.getElementById('wc-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
}

window.workscaveCopyCmd = (btn, text) => {
  playClick();
  const done = () => {
    const old = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = old; }, 1200);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => { done(); });
  } else {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    done();
  }
};

function updateWindowAvatarImgs(frameKey) {
  const av = window.WORKSCAVE_AVATARS || {};
  const mode = window.workscaveGlobalAvatar || 'cyber';
  let src = av.cyberIdle;
  let label = 'CYBER GIRL // AI GUIDE';
  if (mode === 'cyber') {
    src = frameKey === 'talk2' ? av.cyberTalk2 : (frameKey === 'talk1' ? av.cyberTalk1 : av.cyberIdle);
    label = 'CYBER GIRL // AI GUIDE';
  } else if (mode === 'ai') {
    src = frameKey === 'talk2' ? av.aiTalk2 : (frameKey === 'talk1' ? av.aiTalk1 : av.aiIdle);
    label = 'QUANTUM AI // HOLOGRAM GUIDE';
  } else {
    src = frameKey === 'talk2' ? av.holo : av.clean;
    label = 'VIVID AVATAR // AI GUIDE';
  }
  const osMode = window.workscaveOsStageMode || 'avatar';
  const osNode = window.workscaveCurrentOsNode || null;
  ['holo-win-avatar', 'tool-win-avatar'].forEach(id => {
    const img = document.getElementById(id);
    if (!img) return;
    if (id === 'holo-win-avatar' && osMode === 'building' && osNode && osNode.renderImg) {
      if (img.getAttribute('src') !== osNode.renderImg) img.src = osNode.renderImg;
      img.classList.add('is-building');
    } else {
      if (src && img.getAttribute('src') !== src) img.src = src;
      img.classList.remove('is-building');
    }
  });
  ['holo-win-avatar-label', 'tool-win-avatar-label'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === 'holo-win-avatar-label' && osMode === 'building' && osNode) {
      el.textContent = `${(osNode.style || 'CITADEL').toUpperCase()} // 3D RENDER`;
    } else {
      el.textContent = label;
    }
  });
}

window.workscaveSetGlobalAvatar = (mode) => {
  window.workscaveGlobalAvatar = mode;
  updateWindowAvatarImgs(window.workscaveIsSpeaking ? 'talk1' : 'idle');
};

let winAnimTick = 0;
setInterval(() => {
  if (window.workscaveIsSpeaking) {
    winAnimTick = (winAnimTick + 1) % 3;
    updateWindowAvatarImgs(winAnimTick === 1 ? 'talk2' : 'talk1');
  } else {
    updateWindowAvatarImgs('idle');
  }
}, 220);

window.workscaveWindowMgr = (function () {
  const state = {
    os: { backdrop: 'holo-window-backdrop', win: 'holo-screen-overlay', minimized: false, max: false, open: false, item: null },
    tool: { backdrop: 'tool-window-backdrop', win: 'tool-screen-overlay', minimized: false, max: false, open: false, item: null }
  };

  function renderTaskbar() {
    const bar = document.getElementById('window-taskbar');
    if (!bar) return;
    bar.innerHTML = '';
    Object.entries(state).forEach(([kind, st]) => {
      if (st.open && st.minimized && st.item) {
        const pill = document.createElement('button');
        pill.className = 'taskbar-pill';
        const icon = st.item.logo || st.item.icon || '';
        pill.innerHTML = `${icon ? `<img src="${icon}" alt="" />` : ''}<span>${st.item.name}</span><span>▴</span>`;
        pill.addEventListener('click', () => {
          playClick();
          open(kind, st.item);
        });
        bar.appendChild(pill);
      }
    });
  }

  function open(kind, item) {
    const st = state[kind];
    if (!st) return;
    // Close other modal backdrop cleanly so only one backdrop captures focus
    Object.keys(state).forEach(k => {
      if (k !== kind) {
        const other = document.getElementById(state[k].backdrop);
        if (other) other.classList.remove('open');
      }
    });
    st.open = true;
    st.minimized = false;
    st.item = item;
    const bd = document.getElementById(st.backdrop);
    if (bd) {
      bd.classList.add('open');
      bd.setAttribute('aria-hidden', 'false');
    }
    updateWindowAvatarImgs(window.workscaveIsSpeaking ? 'talk1' : 'idle');
    renderTaskbar();
  }

  function close(kind, silent = false) {
    const st = state[kind];
    if (!st) return;
    st.open = false;
    st.minimized = false;
    st.max = false;
    const bd = document.getElementById(st.backdrop);
    const win = document.getElementById(st.win);
    if (bd) {
      bd.classList.remove('open', 'has-max');
      bd.setAttribute('aria-hidden', 'true');
    }
    if (win) win.classList.remove('maximized');
    renderTaskbar();
    if (!silent) {
      if (kind === 'os' && window.workscaveHoloInstance) window.workscaveHoloInstance.selectedNode = null;
      if (kind === 'tool' && window.workscaveToolsHoloInstance) window.workscaveToolsHoloInstance.selectedTool = null;
      stopFemaleAI();
    }
  }

  function minimize(kind) {
    const st = state[kind];
    if (!st || !st.open) return;
    st.minimized = true;
    const bd = document.getElementById(st.backdrop);
    if (bd) {
      bd.classList.remove('open');
      bd.setAttribute('aria-hidden', 'true');
    }
    renderTaskbar();
    showToast(`Minimized "${st.item ? st.item.name : 'Window'}" to bottom screen bar.`);
  }

  function toggleMax(kind) {
    const st = state[kind];
    if (!st) return;
    st.max = !st.max;
    const bd = document.getElementById(st.backdrop);
    const win = document.getElementById(st.win);
    if (bd) bd.classList.toggle('has-max', st.max);
    if (win) win.classList.toggle('maximized', st.max);
  }

  function popout(kind) {
    const st = state[kind];
    const item = st && st.item;
    if (!item) return;

    const pw = window.open('', '_blank', 'width=1160,height=800,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes');
    if (!pw) {
      showToast('Pop-up blocked by browser — allow pop-ups or use Maximize 🗖!');
      return;
    }

    const av = window.WORKSCAVE_AVATARS || {};
    const mode = window.workscaveGlobalAvatar || 'cyber';
    const imgIdle = mode === 'ai' ? av.aiIdle : (mode === 'vivid' ? av.clean : av.cyberIdle);
    const imgTalk = mode === 'ai' ? av.aiTalk2 : (mode === 'vivid' ? av.holo : av.cyberTalk2);

    let sectionsHtml = '';
    let speechText = '';
    if (kind === 'os') {
      speechText = `${item.name}. ${item.tagline}. ${item.features.join(' ')} Best suited for ${item.bestFor[0]}.`;
      sectionsHtml = `
        <h3>Key Features</h3><ul>${item.features.map(f => `<li>${f}</li>`).join('')}</ul>
        <h3>Architectural Differences</h3><ul>${item.differences.map(d => `<li>${d}</li>`).join('')}</ul>
        <h3>Best For</h3><ul>${item.bestFor.map(b => `<li>${b}</li>`).join('')}</ul>
        <h3>L1 / L2 Diagnostic Commands</h3><ul>${item.itCommands.map(c => `<li><code>${c}</code></li>`).join('')}</ul>
      `;
    } else {
      speechText = `${item.name}. ${item.summary} Workflow uses: ${item.uses.join(' ')}`;
      sectionsHtml = `
        <p>${item.summary}</p>
        <h3>Workflow Uses</h3><ul>${item.uses.map(u => `<li>${u}</li>`).join('')}</ul>
        <h3>Essential Commands &amp; Shortcuts</h3><ul>${item.shortcuts.map(s => `<li><code>${s}</code></li>`).join('')}</ul>
      `;
    }

    const safeSpeech = JSON.stringify(speechText);
    const resolvedBldgUrl = (kind === 'os' && item.renderImg) ? new URL(item.renderImg, window.location.href).href : '';
    const docHtml = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>${item.name} — Workscave Window</title>
<style>
  body { margin:0; background:#030911; color:#e2f1ff; font-family:'Segoe UI',sans-serif; display:grid; grid-template-columns:300px 1fr; height:100vh; overflow:hidden; }
  aside { border-right:1px solid rgba(34,211,238,0.35); background:radial-gradient(circle at 50% 42%,rgba(34,211,238,0.16),#040c18 75%); display:flex; flex-direction:column; align-items:center; justify-content:center; padding:18px; gap:14px; }
  aside img { max-width:92%; max-height:68vh; object-fit:contain; filter:drop-shadow(0 0 18px rgba(34,211,238,0.5)); }
  button { background:rgba(14,116,144,0.45); border:1px solid #22d3ee; color:#fff; padding:9px 14px; border-radius:8px; font-weight:700; cursor:pointer; }
  button:hover { border-color:#e879f9; background:rgba(147,51,234,0.55); }
  main { padding:26px 32px; overflow-y:auto; }
  h1 { margin:0 0 6px; font-size:1.7rem; color:#7dd3fc; }
  .sub { font-family:Consolas,monospace; color:#22d3ee; font-size:0.86rem; margin-bottom:20px; }
  h3 { color:#c084fc; text-transform:uppercase; font-size:0.85rem; letter-spacing:1.2px; margin:20px 0 8px; }
  li { margin-bottom:7px; line-height:1.58; color:#d1e3f5; }
  code { font-family:Consolas,monospace; background:#081726; border:1px solid rgba(56,189,248,0.35); color:#7dd3fc; padding:3px 7px; border-radius:5px; }
</style></head><body>
  <aside>
    <img id="av" src="${imgIdle}" alt="AI Hologram Guide" />
    <div>
      <button id="say">🔊 Explain</button>
      <button id="stp">⏹ Stop</button>
      ${kind === 'os' && item.renderImg ? `<button id="tog">🏢 Building</button>` : ''}
    </div>
  </aside>
  <main>
    <h1>${item.name}</h1>
    <div class="sub">${kind === 'os' ? item.kernel : item.stack}</div>
    ${sectionsHtml}
  </main>
  <script>
    const av = document.getElementById('av');
    const idle = ${JSON.stringify(imgIdle)};
    const talk = ${JSON.stringify(imgTalk)};
    const bldg = ${JSON.stringify(resolvedBldgUrl)};
    const text = ${safeSpeech};
    let showingBldg = false;
    const tog = document.getElementById('tog');
    if (tog && bldg) {
      tog.onclick = () => {
        showingBldg = !showingBldg;
        av.src = showingBldg ? bldg : idle;
        tog.textContent = showingBldg ? '🤖 Avatar' : '🏢 Building';
      };
    }
    document.getElementById('say').onclick = () => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.pitch = 1.15; u.rate = 0.99;
      u.onstart = () => av.src = talk;
      u.onend = () => av.src = idle;
      window.speechSynthesis.speak(u);
    };
    document.getElementById('stp').onclick = () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      av.src = idle;
    };
  <\/script>
</body></html>`;
    pw.document.open();
    pw.document.write(docHtml);
    pw.document.close();
  }

  // Bind title bar buttons & backdrop clicks
  ['os', 'tool'].forEach(kind => {
    const prefix = kind === 'os' ? 'holo' : 'tool';
    const minB = document.getElementById(`${prefix}-win-min`);
    const maxB = document.getElementById(`${prefix}-win-max`);
    const popB = document.getElementById(`${prefix}-win-popout`);
    const clsB = document.getElementById(`${prefix}-scr-close`);
    const bd = document.getElementById(state[kind].backdrop);

    if (minB) minB.addEventListener('click', () => { playClick(); minimize(kind); });
    if (maxB) maxB.addEventListener('click', () => { playClick(); toggleMax(kind); });
    if (popB) popB.addEventListener('click', () => { playClick(); popout(kind); });
    if (clsB) clsB.addEventListener('click', () => { playClick(); close(kind); });
    if (bd) bd.addEventListener('click', e => { if (e.target === bd) { playClick(); minimize(kind); } });
  });

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (state.os.open && !state.os.minimized) close('os');
      else if (state.tool.open && !state.tool.minimized) close('tool');
    }
  });

  return { open, close, minimize, toggleMax, popout };
})();

// Fullscreen 3D Viewport Toggles
function bindViewportFullscreen(btnId, wrapId, onResize) {
  const btn = document.getElementById(btnId);
  const wrap = document.getElementById(wrapId);
  if (!btn || !wrap) return;
  btn.addEventListener('click', () => {
    playClick();
    const isFull = wrap.classList.toggle('is-fullscreen');
    btn.textContent = isFull ? '🗗 Exit Full' : '⛶ Fullscreen';
    if (isFull && wrap.requestFullscreen) {
      wrap.requestFullscreen().catch(() => {});
    } else if (!isFull && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    setTimeout(onResize, 80);
  });
}

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    document.querySelectorAll('.holo-viewport-wrap.is-fullscreen').forEach(w => w.classList.remove('is-fullscreen'));
    const cBtn = document.getElementById('city-fullscreen-btn');
    const tBtn = document.getElementById('tools-fullscreen-btn');
    if (cBtn) cBtn.textContent = '⛶ Fullscreen';
    if (tBtn) tBtn.textContent = '⛶ Fullscreen';
    setTimeout(() => {
      if (window.workscaveHoloInstance) window.workscaveHoloInstance.resize();
      if (window.workscaveToolsHoloInstance) window.workscaveToolsHoloInstance.resize();
    }, 100);
  }
});

window.addEventListener('DOMContentLoaded', () => {
  bindViewportFullscreen('city-fullscreen-btn', 'city-viewport-wrap', () => {
    if (window.workscaveHoloInstance) window.workscaveHoloInstance.resize();
  });
  bindViewportFullscreen('tools-fullscreen-btn', 'tools-viewport-wrap', () => {
    if (window.workscaveToolsHoloInstance) window.workscaveToolsHoloInstance.resize();
  });
});


// =========================================
// 9. v9 OS BUILDING PNG STAGE TOGGLE
// =========================================
window.workscaveOsStageMode = 'avatar';
window.workscaveCurrentOsNode = null;

window.workscaveSetOsBuilding = (node) => {
  window.workscaveCurrentOsNode = node;
  window.workscaveOsStageMode = 'avatar';
  const btn = document.getElementById('holo-stage-render-btn');
  if (btn) btn.textContent = '🏢 View Building PNG';
  updateWindowAvatarImgs(window.workscaveIsSpeaking ? 'talk1' : 'idle');
};

window.workscaveToggleOsStage = (forceMode) => {
  const next = forceMode ? (window.workscaveOsStageMode === forceMode ? 'avatar' : forceMode) : (window.workscaveOsStageMode === 'building' ? 'avatar' : 'building');
  window.workscaveOsStageMode = next;
  const btn = document.getElementById('holo-stage-render-btn');
  if (btn) btn.textContent = next === 'building' ? '🤖 Back to Avatar' : '🏢 View Building PNG';
  updateWindowAvatarImgs(window.workscaveIsSpeaking ? 'talk1' : 'idle');
};

window.addEventListener('DOMContentLoaded', () => {
  const rBtn = document.getElementById('holo-stage-render-btn');
  if (rBtn) {
    rBtn.addEventListener('click', () => {
      playClick();
      window.workscaveToggleOsStage();
    });
  }
  const avBtn = document.getElementById('holo-stage-avatar-btn');
  if (avBtn) {
    avBtn.addEventListener('click', () => {
      window.workscaveOsStageMode = 'avatar';
      if (rBtn) rBtn.textContent = '🏢 View Building PNG';
    });
  }
});
