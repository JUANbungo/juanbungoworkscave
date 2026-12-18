/* Workscave Hologram Glue v10 — SFX, AI voice, command-window manager,
   avatar stage, fullscreen toggles and analyzer hand-off for the pack engines. */
(function () {
  'use strict';

  /* ---------- SFX (lazy AudioContext) ---------- */
  var audioCtx = null;
  var AUDIO_MUTE_KEY = 'workscaveAudioMuted';
  function isMuted() {
    try { return localStorage.getItem(AUDIO_MUTE_KEY) === '1'; } catch (e) { return false; }
  }
  window.workscaveIsMuted = isMuted;
  function applyMuteState(muted) {
    document.body.classList.toggle('audio-muted', muted);
    var btn = document.getElementById('audio-mute-btn');
    if (btn) btn.innerHTML = muted ? '&#128263;' : '&#128266;';
    if (muted) {
      if (audioCtx && audioCtx.state === 'running' && audioCtx.suspend) { try { audioCtx.suspend(); } catch (e) {} }
      if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
      setSpeakingState(false);
      if (window.workscavePauseTerminalAudio) window.workscavePauseTerminalAudio();
    } else if (audioCtx && audioCtx.resume) {
      try { audioCtx.resume(); } catch (e) {}
    }
  }
  window.workscaveToggleMute = function () {
    var next = !isMuted();
    try { localStorage.setItem(AUDIO_MUTE_KEY, next ? '1' : '0'); } catch (e) { /* storage blocked */ }
    applyMuteState(next);
    return next;
  };
  function ensureAudio() {
    if (isMuted()) return null;
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch (e) { return null; }
    }
    if (audioCtx && audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
    return audioCtx;
  }
  function playTone(freq, duration, type, vol, freqEnd) {
    var ctx = ensureAudio();
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, ctx.currentTime + duration);
      gain.gain.setValueAtTime(vol || 0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  }
  var playClick = function () { playTone(660, 0.05, 'triangle', 0.04); };
  var playHover = function () { playTone(880, 0.02, 'sine', 0.015); };
  var playRotateTick = function () { playTone(520, 0.025, 'square', 0.012); };
  var playHoloOpen = function () { playTone(440, 0.12, 'sine', 0.04, 880); };
  var playGlitchSfx = function () { playTone(120, 0.18, 'sawtooth', 0.05, 60); };
  var playVoiceChime = function () { playTone(990, 0.09, 'sine', 0.03); };
  window.workscavePlayClick = playClick;
  window.workscavePlayHover = playHover;
  window.workscavePlayRotateTick = playRotateTick;
  window.workscavePlayHoloOpen = playHoloOpen;
  window.workscavePlayGlitchSfx = playGlitchSfx;

  /* ---------- AI voice (speechSynthesis) ---------- */
  var cachedFemaleVoice = null;
  var aiVoiceEnabled = true;
  function pickFemaleEnglishVoice() {
    if (!('speechSynthesis' in window)) return null;
    var voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    var en = voices.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf('en') === 0; });
    var names = ['aria', 'jenny', 'zira', 'samantha', 'victoria', 'google us english', 'google uk english female', 'karen', 'moira', 'tessa', 'susan', 'hazel', 'eva', 'female'];
    for (var i = 0; i < names.length; i++) {
      for (var j = 0; j < en.length; j++) {
        if (en[j].name.toLowerCase().indexOf(names[i]) !== -1) return en[j];
      }
    }
    return en[0] || voices[0];
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = function () { cachedFemaleVoice = pickFemaleEnglishVoice(); };
  }
  window.workscaveIsSpeaking = false;
  var speakPulseTimer = null;
  function setSpeakingState(active) {
    window.workscaveIsSpeaking = active;
    document.body.classList.toggle('ai-speaking', active);
    document.querySelectorAll('.ai-speak-badge').forEach(function (el) { el.classList.toggle('active', active); });
  }
  function stopFemaleAI() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    clearTimeout(speakPulseTimer);
    setSpeakingState(false);
  }
  function speakFemaleAI(message, force) {
    if (isMuted()) return;
    if (!aiVoiceEnabled && !force) return;
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    clearTimeout(speakPulseTimer);
    playVoiceChime();
    var utterance = new SpeechSynthesisUtterance(message);
    var voice = cachedFemaleVoice || pickFemaleEnglishVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = 'en-US';
    utterance.pitch = 1.16;
    utterance.rate = 0.99;
    utterance.volume = 1.0;
    utterance.onstart = function () { setSpeakingState(true); };
    utterance.onend = function () { setSpeakingState(false); };
    utterance.onerror = function () { setSpeakingState(false); };
    setSpeakingState(true);
    window.speechSynthesis.speak(utterance);
    var estMs = Math.max(3200, Math.min(28000, message.length * 75));
    speakPulseTimer = setTimeout(function () {
      if (!window.speechSynthesis.speaking) setSpeakingState(false);
    }, estMs);
  }
  window.workscaveSpeakAI = function (msg, force) { speakFemaleAI(msg, force); };
  window.workscaveStopAI = stopFemaleAI;

  /* ---------- Toast (uses the site's toast global) ---------- */
  function showToast(msg) {
    if (typeof window.toast === 'function') { window.toast(msg); return; }
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.add('hidden'); }, 2600);
  }

  /* ---------- Clipboard copy for CLI commands ---------- */
  window.workscaveCopyCmd = function (btn, text) {
    playClick();
    var done = function () {
      var old = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(function () { btn.textContent = old; }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { done(); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done();
    }
  };

  /* ---------- Animated avatar frames in the command windows ---------- */
  function updateWindowAvatarImgs(frameKey) {
    var av = window.WORKSCAVE_AVATARS || {};
    var mode = window.workscaveGlobalAvatar || 'cyber';
    var src = av.cyberIdle;
    var label = 'CYBER GIRL // AI GUIDE';
    if (mode === 'cyber') {
      src = frameKey === 'talk2' ? av.cyberTalk2 : (frameKey === 'talk1' ? av.cyberTalk1 : av.cyberIdle);
    } else if (mode === 'ai') {
      src = frameKey === 'talk2' ? av.aiTalk2 : (frameKey === 'talk1' ? av.aiTalk1 : av.aiIdle);
      label = 'QUANTUM AI // HOLOGRAM GUIDE';
    } else {
      src = frameKey === 'talk2' ? av.holo : av.clean;
      label = 'VIVID AVATAR // AI GUIDE';
    }
    var osMode = window.workscaveOsStageMode || 'avatar';
    var osNode = window.workscaveCurrentOsNode || null;
    ['holo-win-avatar', 'tool-win-avatar'].forEach(function (id) {
      var img = document.getElementById(id);
      if (!img) return;
      if (id === 'holo-win-avatar' && osMode === 'building' && osNode && osNode.renderImg) {
        if (img.getAttribute('src') !== osNode.renderImg) img.src = osNode.renderImg;
        img.classList.add('is-building');
      } else {
        if (src && img.getAttribute('src') !== src) img.src = src;
        img.classList.remove('is-building');
      }
    });
    ['holo-win-avatar-label', 'tool-win-avatar-label'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (id === 'holo-win-avatar-label' && osMode === 'building' && osNode) {
        el.textContent = ((osNode.style || 'CITADEL') + ' // 3D RENDER').toUpperCase();
      } else {
        el.textContent = label;
      }
    });
  }

  window.workscaveGlobalAvatar = 'cyber';
  window.workscaveSetGlobalAvatar = function (mode) {
    window.workscaveGlobalAvatar = mode;
    updateWindowAvatarImgs(window.workscaveIsSpeaking ? 'talk1' : 'idle');
  };

  var winAnimTick = 0;
  setInterval(function () {
    if (window.workscaveIsSpeaking) {
      winAnimTick = (winAnimTick + 1) % 3;
      updateWindowAvatarImgs(winAnimTick === 1 ? 'talk2' : 'talk1');
    } else {
      updateWindowAvatarImgs('idle');
    }
  }, 220);

  /* ---------- Command window manager (minimize / maximize / popout / close) ---------- */
  window.workscaveWindowMgr = (function () {
    var state = {
      os: { backdrop: 'holo-window-backdrop', win: 'holo-screen-overlay', minimized: false, max: false, open: false, item: null },
      tool: { backdrop: 'tool-window-backdrop', win: 'tool-screen-overlay', minimized: false, max: false, open: false, item: null }
    };

    function renderTaskbar() {
      var bar = document.getElementById('window-taskbar');
      if (!bar) return;
      bar.innerHTML = '';
      Object.keys(state).forEach(function (kind) {
        var st = state[kind];
        if (st.open && st.minimized && st.item) {
          var pill = document.createElement('button');
          pill.className = 'taskbar-pill';
          var icon = st.item.logo || st.item.icon || '';
          pill.innerHTML = (icon ? '<img src="' + icon + '" alt="" />' : '') + '<span>' + st.item.name + '</span><span>\u25B4</span>';
          pill.addEventListener('click', function () { playClick(); open(kind, st.item); });
          bar.appendChild(pill);
        }
      });
    }

    function open(kind, item) {
      var st = state[kind];
      if (!st) return;
      Object.keys(state).forEach(function (k) {
        if (k !== kind) {
          var other = document.getElementById(state[k].backdrop);
          if (other) other.classList.remove('open');
        }
      });
      st.open = true;
      st.minimized = false;
      st.item = item;
      var bd = document.getElementById(st.backdrop);
      if (bd) {
        bd.classList.add('open');
        bd.setAttribute('aria-hidden', 'false');
      }
      updateWindowAvatarImgs(window.workscaveIsSpeaking ? 'talk1' : 'idle');
      renderTaskbar();
    }

    function close(kind, silent) {
      var st = state[kind];
      if (!st) return;
      st.open = false;
      st.minimized = false;
      st.max = false;
      var bd = document.getElementById(st.backdrop);
      var win = document.getElementById(st.win);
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
      var st = state[kind];
      if (!st || !st.open) return;
      st.minimized = true;
      var bd = document.getElementById(st.backdrop);
      if (bd) {
        bd.classList.remove('open');
        bd.setAttribute('aria-hidden', 'true');
      }
      renderTaskbar();
      showToast('Minimized "' + (st.item ? st.item.name : 'Window') + '" to bottom screen bar.');
    }

    function toggleMax(kind) {
      var st = state[kind];
      if (!st) return;
      st.max = !st.max;
      var bd = document.getElementById(st.backdrop);
      var win = document.getElementById(st.win);
      if (bd) bd.classList.toggle('has-max', st.max);
      if (win) win.classList.toggle('maximized', st.max);
    }

    function popout(kind) {
      var st = state[kind];
      var item = st && st.item;
      if (!item) return;
      var pw = window.open('', '_blank', 'width=1160,height=800,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes');
      if (!pw) {
        showToast('Pop-up blocked by browser — allow pop-ups or use Maximize \u{1F596}!');
        return;
      }
      var av = window.WORKSCAVE_AVATARS || {};
      var mode = window.workscaveGlobalAvatar || 'cyber';
      var imgIdle = mode === 'ai' ? av.aiIdle : (mode === 'vivid' ? av.clean : av.cyberIdle);
      var imgTalk = mode === 'ai' ? av.aiTalk2 : (mode === 'vivid' ? av.holo : av.cyberTalk2);

      var sectionsHtml = '';
      var speechText = '';
      if (kind === 'os') {
        speechText = item.name + '. ' + item.tagline + '. ' + item.features.join(' ') + ' Best suited for ' + item.bestFor[0] + '.';
        sectionsHtml = '<h3>Key Features</h3><ul>' + item.features.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>'
          + '<h3>Architectural Differences</h3><ul>' + item.differences.map(function (d) { return '<li>' + d + '</li>'; }).join('') + '</ul>'
          + '<h3>Best For</h3><ul>' + item.bestFor.map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul>'
          + '<h3>L1 / L2 Diagnostic Commands</h3><ul>' + item.itCommands.map(function (c) { return '<li><code>' + c + '</code></li>'; }).join('') + '</ul>';
      } else {
        speechText = item.name + '. ' + item.summary + ' Workflow uses: ' + item.uses.join(' ');
        sectionsHtml = '<p>' + item.summary + '</p>'
          + '<h3>Workflow Uses</h3><ul>' + item.uses.map(function (u) { return '<li>' + u + '</li>'; }).join('') + '</ul>'
          + '<h3>Essential Commands &amp; Shortcuts</h3><ul>' + item.shortcuts.map(function (s) { return '<li><code>' + s + '</code></li>'; }).join('') + '</ul>';
      }

      var safeSpeech = JSON.stringify(speechText);
      var resolvedBldgUrl = (kind === 'os' && item.renderImg) ? new URL(item.renderImg, window.location.href).href : '';
      var docHtml = '<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><title>' + item.name + ' — Workscave Window</title>\n<style>\n  body { margin:0; background:#030911; color:#e2f1ff; font-family:Segoe UI,sans-serif; display:grid; grid-template-columns:300px 1fr; height:100vh; overflow:hidden; }\n  aside { border-right:1px solid rgba(34,211,238,0.35); background:radial-gradient(circle at 50% 42%,rgba(34,211,238,0.16),#040c18 75%); display:flex; flex-direction:column; align-items:center; justify-content:center; padding:18px; gap:14px; }\n  aside img { max-width:92%; max-height:68vh; object-fit:contain; filter:drop-shadow(0 0 18px rgba(34,211,238,0.5)); }\n  button { background:rgba(14,116,144,0.45); border:1px solid #22d3ee; color:#fff; padding:9px 14px; border-radius:8px; font-weight:700; cursor:pointer; }\n  button:hover { border-color:#e879f9; background:rgba(147,51,234,0.55); }\n  main { padding:26px 32px; overflow-y:auto; }\n  h1 { margin:0 0 6px; font-size:1.7rem; color:#7dd3fc; }\n  .sub { font-family:Consolas,monospace; color:#22d3ee; font-size:0.86rem; margin-bottom:20px; }\n  h3 { color:#c084fc; text-transform:uppercase; font-size:0.85rem; letter-spacing:1.2px; margin:20px 0 8px; }\n  li { margin-bottom:7px; line-height:1.58; color:#d1e3f5; }\n  code { font-family:Consolas,monospace; background:#081726; border:1px solid rgba(56,189,248,0.35); color:#7dd3fc; padding:3px 7px; border-radius:5px; }\n</style></head><body>\n  <aside>\n    <img id="av" src="' + imgIdle + '" alt="AI Hologram Guide" />\n    <div>\n      <button id="say">\u{1F50A} Explain</button>\n      <button id="stp">\u23F9 Stop</button>\n      ' + (kind === 'os' && item.renderImg ? '<button id="tog">\u{1F3E2} Building</button>' : '') + '\n    </div>\n  </aside>\n  <main>\n    <h1>' + item.name + '</h1>\n    <div class="sub">' + (kind === 'os' ? item.kernel : item.stack) + '</div>\n    ' + sectionsHtml + '\n  </main>\n  <scr' + 'ipt>\n    var av = document.getElementById("av");\n    var idle = ' + JSON.stringify(imgIdle) + ';\n    var talk = ' + JSON.stringify(imgTalk) + ';\n    var bldg = ' + JSON.stringify(resolvedBldgUrl) + ';\n    var text = ' + safeSpeech + ';\n    var showingBldg = false;\n    var tog = document.getElementById("tog");\n    if (tog && bldg) {\n      tog.onclick = function () {\n        showingBldg = !showingBldg;\n        av.src = showingBldg ? bldg : idle;\n        tog.textContent = showingBldg ? "\u{1F916} Avatar" : "\u{1F3E2} Building";\n      };\n    }\n    document.getElementById("say").onclick = function () {\n      if (!("speechSynthesis" in window)) return;\n      window.speechSynthesis.cancel();\n      var u = new SpeechSynthesisUtterance(text);\n      u.lang = "en-US"; u.pitch = 1.15; u.rate = 0.99;\n      u.onstart = function () { av.src = talk; };\n      u.onend = function () { av.src = idle; };\n      window.speechSynthesis.speak(u);\n    };\n    document.getElementById("stp").onclick = function () {\n      if ("speechSynthesis" in window) window.speechSynthesis.cancel();\n      av.src = idle;\n    };\n  </scr' + 'ipt>\n</body></html>';
      pw.document.open();
      pw.document.write(docHtml);
      pw.document.close();
    }

    ['os', 'tool'].forEach(function (kind) {
      var prefix = kind === 'os' ? 'holo' : 'tool';
      var minB = document.getElementById(prefix + '-win-min');
      var maxB = document.getElementById(prefix + '-win-max');
      var popB = document.getElementById(prefix + '-win-popout');
      var clsB = document.getElementById(prefix + '-scr-close');
      var bd = document.getElementById(state[kind].backdrop);
      if (minB) minB.addEventListener('click', function () { playClick(); minimize(kind); });
      if (maxB) maxB.addEventListener('click', function () { playClick(); toggleMax(kind); });
      if (popB) popB.addEventListener('click', function () { playClick(); popout(kind); });
      if (clsB) clsB.addEventListener('click', function () { playClick(); close(kind); });
      if (bd) bd.addEventListener('click', function (e) { if (e.target === bd) { playClick(); minimize(kind); } });
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (state.os.open && !state.os.minimized) close('os');
        else if (state.tool.open && !state.tool.minimized) close('tool');
      }
    });

    return { open: open, close: close, minimize: minimize, toggleMax: toggleMax, popout: popout };
  })();

  /* ---------- Fullscreen 3D viewport toggles ---------- */
  function bindViewportFullscreen(btnId, wrapId, onResize) {
    var btn = document.getElementById(btnId);
    var wrap = document.getElementById(wrapId);
    if (!btn || !wrap) return;
    btn.addEventListener('click', function () {
      playClick();
      var isFull = wrap.classList.toggle('is-fullscreen');
      btn.textContent = isFull ? '\u{1F5D6} Exit Full' : '\u26F6 Fullscreen';
      if (isFull && wrap.requestFullscreen) {
        wrap.requestFullscreen().catch(function () {});
      } else if (!isFull && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
      setTimeout(onResize, 80);
    });
  }

  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement) {
      document.querySelectorAll('.holo-viewport-wrap.is-fullscreen').forEach(function (w) { w.classList.remove('is-fullscreen'); });
      var cBtn = document.getElementById('city-fullscreen-btn');
      var tBtn = document.getElementById('tools-fullscreen-btn');
      if (cBtn) cBtn.textContent = '\u26F6 Fullscreen';
      if (tBtn) tBtn.textContent = '\u26F6 Fullscreen';
      setTimeout(function () {
        if (window.workscaveHoloInstance && window.workscaveHoloInstance.resize) window.workscaveHoloInstance.resize();
        if (window.workscaveToolsHoloInstance && window.workscaveToolsHoloInstance.resize) window.workscaveToolsHoloInstance.resize();
      }, 100);
    }
  });

  /* ---------- v9 OS building PNG stage toggle ---------- */
  window.workscaveOsStageMode = 'avatar';
  window.workscaveCurrentOsNode = null;

  window.workscaveSetOsBuilding = function (node) {
    window.workscaveCurrentOsNode = node;
    window.workscaveOsStageMode = 'avatar';
    var btn = document.getElementById('holo-stage-render-btn');
    if (btn) btn.textContent = '\u{1F3E2} View Building PNG';
    updateWindowAvatarImgs(window.workscaveIsSpeaking ? 'talk1' : 'idle');
  };

  window.workscaveToggleOsStage = function (forceMode) {
    var next = forceMode ? (window.workscaveOsStageMode === forceMode ? 'avatar' : forceMode) : (window.workscaveOsStageMode === 'building' ? 'avatar' : 'building');
    window.workscaveOsStageMode = next;
    var btn = document.getElementById('holo-stage-render-btn');
    if (btn) btn.textContent = next === 'building' ? '\u{1F916} Back to Avatar' : '\u{1F3E2} View Building PNG';
    updateWindowAvatarImgs(window.workscaveIsSpeaking ? 'talk1' : 'idle');
  };

  /* ---------- Hand-off to the site's Ticket Analyzer ---------- */
  function launchTicketInAnalyzer(sampleText) {
    playClick();
    var input = document.getElementById('problem-input');
    if (input) input.value = sampleText;
    if (typeof window.showPage === 'function') window.showPage('analyzer');
    if (typeof window.analyzeProblem === 'function') window.analyzeProblem();
    speakFemaleAI('Ticket loaded into Problem Analyzer.');
  }
  window.workscaveOpenAnalyzerWith = launchTicketInAnalyzer;
  window.workscaveLaunchTicket = launchTicketInAnalyzer;

  function onDomReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  onDomReady(function () {
    var muteBtn = document.getElementById('audio-mute-btn');
    if (muteBtn) {
      applyMuteState(isMuted());
      muteBtn.addEventListener('click', function () { window.workscaveToggleMute(); });
    }
    var guestBtn = document.getElementById('guest-demo-btn');
    if (guestBtn) {
      guestBtn.addEventListener('click', function () {
        playClick();
        if (typeof window.workscaveGuestDemo === 'function') window.workscaveGuestDemo();
      });
    }
    bindViewportFullscreen('city-fullscreen-btn', 'city-viewport-wrap', function () {
      if (window.workscaveHoloInstance && window.workscaveHoloInstance.resize) window.workscaveHoloInstance.resize();
    });
    bindViewportFullscreen('tools-fullscreen-btn', 'tools-viewport-wrap', function () {
      if (window.workscaveToolsHoloInstance && window.workscaveToolsHoloInstance.resize) window.workscaveToolsHoloInstance.resize();
    });
    var rBtn = document.getElementById('holo-stage-render-btn');
    if (rBtn) {
      rBtn.addEventListener('click', function () {
        playClick();
        window.workscaveToggleOsStage();
      });
    }
    var avBtn = document.getElementById('holo-stage-avatar-btn');
    if (avBtn) {
      avBtn.addEventListener('click', function () {
        window.workscaveOsStageMode = 'avatar';
        if (rBtn) rBtn.textContent = '\u{1F3E2} View Building PNG';
      });
    }
  });

  /* ---------- v12 Quantum Lock Screen: biometric hold, passcode, warp entry, relock ---------- */
  var lockRefs = {};
  var isUnlocking = false;
  var sfxOn = true;

  function lockEl(id) {
    if (!lockRefs[id]) lockRefs[id] = document.getElementById(id);
    return lockRefs[id] || null;
  }

  function playToneL(freq, duration, type, vol, freqEnd) { playTone(freq, duration, type, vol, freqEnd); }
  function playErrorL() { playTone(180, 0.18, 'square', 0.05, 90); }
  function playUnlockChime() {
    playToneL(440, 0.09, 'triangle', 0.055);
    setTimeout(function () { playToneL(554.37, 0.10, 'triangle', 0.055); }, 80);
    setTimeout(function () { playToneL(659.25, 0.11, 'sine', 0.055); }, 160);
    setTimeout(function () { playToneL(880, 0.22, 'sine', 0.065); }, 240);
  }
  function playWarpWhoosh() {
    playToneL(140, 0.95, 'sawtooth', 0.032, 960);
    setTimeout(function () { playToneL(260, 0.72, 'sine', 0.04, 1420); }, 140);
  }
  function playHoloBoot() {
    ensureAudio();
    playToneL(220, 0.35, 'sine', 0.032, 520);
    setTimeout(function () { playToneL(520, 0.28, 'triangle', 0.025, 780); }, 180);
  }
  function playHoloReady() {
    ensureAudio();
    playToneL(659.25, 0.14, 'sine', 0.035, 880);
    setTimeout(function () { playToneL(987.77, 0.22, 'triangle', 0.038, 1318.51); }, 95);
  }
  window.workscavePlayHoloBoot = playHoloBoot;
  window.workscavePlayHoloReady = playHoloReady;

  var GAUGE_CIRCUMFERENCE = 509;

  var BioChargeAudio = (function () {
    var active = false;
    var subOsc = null, subGain = null, synthA = null, synthB = null, filter = null, synthGain = null;

    function stopImmediate() {
      active = false;
      [subOsc, synthA, synthB].forEach(function (o) { if (o) { try { o.stop(); o.disconnect(); } catch (e) {} } });
      [subGain, synthGain, filter].forEach(function (n) { if (n) { try { n.disconnect(); } catch (e) {} } });
      subOsc = subGain = synthA = synthB = filter = synthGain = null;
    }

    function start() {
      var ctx = ensureAudio();
      stopImmediate();
      if (!ctx) return;
      try {
      var now = ctx.currentTime;
      active = true;
      subOsc = ctx.createOscillator(); subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(46, now);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.065, now + 0.18);
      subOsc.connect(subGain); subGain.connect(ctx.destination);
      subOsc.start(now);
      synthA = ctx.createOscillator(); synthB = ctx.createOscillator();
      filter = ctx.createBiquadFilter(); synthGain = ctx.createGain();
      synthA.type = 'sawtooth'; synthB.type = 'triangle';
      synthA.frequency.setValueAtTime(92, now);
      synthB.frequency.setValueAtTime(138.5, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(210, now);
      filter.Q.setValueAtTime(4.8, now);
      synthGain.gain.setValueAtTime(0.0008, now);
      synthGain.gain.linearRampToValueAtTime(0.022, now + 0.25);
      synthA.connect(filter); synthB.connect(filter);
      filter.connect(synthGain); synthGain.connect(ctx.destination);
      synthA.start(now); synthB.start(now);
      } catch (e) {}
    }

    function update(p) {
      if (!active || !audioCtx) return;
      var now = audioCtx.currentTime;
      var curve = p * p;
      try {
        if (subOsc && subGain) {
          subOsc.frequency.setTargetAtTime(46 + p * 34 + curve * 28, now, 0.04);
          subGain.gain.setTargetAtTime(0.065 + curve * 0.085, now, 0.05);
        }
        if (synthA && synthB && filter && synthGain) {
          var baseF = 92 + p * 120 + curve * 240;
          synthA.frequency.setTargetAtTime(baseF, now, 0.04);
          synthB.frequency.setTargetAtTime(baseF * 1.504, now, 0.04);
          filter.frequency.setTargetAtTime(210 + p * 850 + curve * 2400, now, 0.05);
          filter.Q.setTargetAtTime(4.8 + p * 4.5, now, 0.05);
          synthGain.gain.setTargetAtTime(0.020 + curve * 0.038, now, 0.05);
        }
      } catch (e) {}
    }

    function pulse(p) {
      var ctx = ensureAudio();
      if (!ctx) return;
      var now = ctx.currentTime;
      var curve = p * p;
      try {
        var kick = ctx.createOscillator(); var kGain = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(112 + p * 45, now);
        kick.frequency.exponentialRampToValueAtTime(36, now + 0.11);
        kGain.gain.setValueAtTime(0.075 + curve * 0.08, now);
        kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        kick.connect(kGain); kGain.connect(ctx.destination);
        kick.start(now); kick.stop(now + 0.13);

        var ping = ctx.createOscillator(); var pGain = ctx.createGain();
        ping.type = p > 0.65 ? 'triangle' : 'sine';
        var startHz = 360 + p * 540 + curve * 580;
        ping.frequency.setValueAtTime(startHz, now);
        ping.frequency.exponentialRampToValueAtTime(startHz * 1.18, now + 0.055);
        pGain.gain.setValueAtTime(0.025 + curve * 0.032, now);
        pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
        ping.connect(pGain); pGain.connect(ctx.destination);
        ping.start(now); ping.stop(now + 0.07);
      } catch (e) {}
    }

    function abort() {
      if (!active || !audioCtx) { stopImmediate(); return; }
      active = false;
      var now = audioCtx.currentTime;
      try {
        if (subOsc && subGain) {
          subOsc.frequency.exponentialRampToValueAtTime(30, now + 0.28);
          subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);
          subOsc.stop(now + 0.30);
        }
        if (synthA && synthB && filter && synthGain) {
          synthA.frequency.exponentialRampToValueAtTime(48, now + 0.28);
          synthB.frequency.exponentialRampToValueAtTime(64, now + 0.28);
          filter.frequency.exponentialRampToValueAtTime(120, now + 0.28);
          synthGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);
          synthA.stop(now + 0.30); synthB.stop(now + 0.30);
        }
      } catch (e) {}
      subOsc = subGain = synthA = synthB = filter = synthGain = null;
    }

    function burstUnlock() {
      stopImmediate();
      var ctx = ensureAudio();
      if (!ctx) return;
      var now = ctx.currentTime;
      try {
        var boom = ctx.createOscillator(); var bGain = ctx.createGain();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(140, now);
        boom.frequency.exponentialRampToValueAtTime(30, now + 0.65);
        bGain.gain.setValueAtTime(0.24, now);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
        boom.connect(bGain); bGain.connect(ctx.destination);
        boom.start(now); boom.stop(now + 0.80);
      } catch (e) {}
      playToneL(1850, 0.055, 'square', 0.032, 920);

      var padFilter, padMaster;
      try {
        padFilter = ctx.createBiquadFilter();
        padFilter.type = 'lowpass';
        padFilter.frequency.setValueAtTime(420, now);
        padFilter.frequency.exponentialRampToValueAtTime(2600, now + 1.15);
        padFilter.frequency.exponentialRampToValueAtTime(680, now + 2.65);
        padMaster = ctx.createGain();
        padMaster.gain.setValueAtTime(0.001, now);
        padMaster.gain.linearRampToValueAtTime(0.048, now + 0.22);
        padMaster.gain.setValueAtTime(0.046, now + 1.35);
        padMaster.gain.exponentialRampToValueAtTime(0.0001, now + 2.85);
        padFilter.connect(padMaster); padMaster.connect(ctx.destination);
        [220, 277.18, 329.63, 440.8].forEach(function (f) {
          var osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now);
          osc.connect(padFilter);
          osc.start(now); osc.stop(now + 2.9);
        });
      } catch (e) {}

      [440, 554.37, 659.25, 880, 1108.73, 1318.51].forEach(function (freq, idx) {
        setTimeout(function () { playToneL(freq, 0.34, idx % 2 === 0 ? 'triangle' : 'sine', 0.052, freq * 1.015); }, idx * 62);
      });
      setTimeout(function () { playWarpWhoosh(); }, 160);
      setTimeout(function () {
        playToneL(880, 0.16, 'sine', 0.052, 1174.66);
        setTimeout(function () { playToneL(1318.51, 0.32, 'triangle', 0.056, 1760); }, 110);
        [1046, 1318, 1568, 1760, 2093].forEach(function (hz, k) {
          setTimeout(function () { playToneL(hz, 0.09, 'sine', 0.018); }, 240 + k * 90);
        });
      }, 1180);
    }

    function playDeniedAlarm() {
      stopImmediate();
      var ctx = ensureAudio();
      if (!ctx) return;
      var now = ctx.currentTime;
      [0, 0.24, 0.48].forEach(function (offset) {
        var t = now + offset;
        try {
          var horn = ctx.createOscillator(); var hGain = ctx.createGain();
          horn.type = 'sawtooth';
          horn.frequency.setValueAtTime(165, t);
          horn.frequency.exponentialRampToValueAtTime(112, t + 0.19);
          hGain.gain.setValueAtTime(0.095, t);
          hGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.20);
          horn.connect(hGain); hGain.connect(ctx.destination);
          horn.start(t); horn.stop(t + 0.21);

          var klaxon = ctx.createOscillator(); var kGain = ctx.createGain();
          klaxon.type = 'square';
          klaxon.frequency.setValueAtTime(620, t);
          klaxon.frequency.setValueAtTime(465, t + 0.09);
          kGain.gain.setValueAtTime(0.042, t);
          kGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
          klaxon.connect(kGain); kGain.connect(ctx.destination);
          klaxon.start(t); klaxon.stop(t + 0.20);
        } catch (e) {}
      });
    }

    return { start: start, update: update, pulse: pulse, abort: abort, burstUnlock: burstUnlock, playDeniedAlarm: playDeniedAlarm, stopImmediate: stopImmediate };
  })();

  function spawnBioRipple(intense) {
    var host = lockEl('bio-ripple-host');
    if (!host) return;
    var r = document.createElement('span');
    r.className = 'bio-ripple' + (intense ? ' intense' : '');
    host.appendChild(r);
    setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 840);
  }

  function setBiometricVisuals(pct) {
    var clamped = Math.max(0, Math.min(100, pct));
    var p = clamped / 100;
    var progressFill = lockEl('progress-fill');
    if (progressFill) progressFill.style.width = clamped.toFixed(1) + '%';
    var bioPct = lockEl('bio-pct');
    if (bioPct) bioPct.textContent = Math.round(clamped) + '%';
    var gaugeArc = lockEl('bio-gauge-arc');
    if (gaugeArc) gaugeArc.style.strokeDashoffset = (GAUGE_CIRCUMFERENCE * (1 - p)).toFixed(1);
    var lockScreenEl = lockEl('lock-screen');
    var lockCard = lockScreenEl ? lockScreenEl.querySelector('.lock-card') : null;
    if (lockCard) {
      lockCard.style.setProperty('--scan-p', p.toFixed(3));
      lockCard.classList.toggle('is-scanning', p > 0 && lockScreenEl && !lockScreenEl.classList.contains('unlocked'));
      lockCard.classList.toggle('charging-intense', p >= 0.62 && p < 1);
    }
    if (window.workscaveIntroCity && !isUnlocking) {
      if (typeof window.workscaveIntroCity.setScanProgress === 'function') window.workscaveIntroCity.setScanProgress(p);
      else if (window.workscaveIntroCity.setMode) window.workscaveIntroCity.setMode(p > 0 ? 'scanning' : 'cruise');
    }
  }

  function getScanPhaseStatus(pct) {
    if (pct < 25) return '[PHASE 1/4] Reading dermal ridge topology... hold steady';
    if (pct < 50) return '[PHASE 2/4] Decrypting quantum neural signature...';
    if (pct < 75) return '[PHASE 3/4] Synchronizing 3D Hologram Core...';
    if (pct < 100) return '[PHASE 4/4] CRITICAL CHARGE — Engaging hyper-warp...';
    return 'IDENTITY VERIFIED // QUANTUM WARP ENGAGED!';
  }

  function unlockCinematic() {
    var lockScreen = lockEl('lock-screen');
    var statusLine = lockEl('status-line');
    var progressFill = lockEl('progress-fill');
    if (!lockScreen || isUnlocking || lockScreen.classList.contains('unlocked')) return;
    isUnlocking = true;
    BioChargeAudio.burstUnlock();
    if (navigator.vibrate) navigator.vibrate([40, 30, 70]);
    if (statusLine) statusLine.textContent = 'IDENTITY VERIFIED // QUANTUM WARP ENGAGED!';
    if (progressFill) progressFill.style.width = '100%';
    var bioPct = lockEl('bio-pct');
    if (bioPct) bioPct.textContent = '100%';
    var gaugeArc = lockEl('bio-gauge-arc');
    if (gaugeArc) gaugeArc.style.strokeDashoffset = '0';
    var burstRing = lockEl('bio-burst-ring');
    if (burstRing) { burstRing.classList.remove('burst'); void burstRing.offsetWidth; burstRing.classList.add('burst'); }

    lockScreen.classList.add('warping');
    if (window.workscaveIntroCity) window.workscaveIntroCity.setMode('warp');

    setTimeout(function () {
      if (window.workscaveTriggerGlitchCrossfade) window.workscaveTriggerGlitchCrossfade(580);
    }, 940);

    setTimeout(function () {
      lockScreen.classList.add('unlocked');
      lockScreen.classList.remove('warping');
      if (window.workscaveIntroCity) window.workscaveIntroCity.pause();
      if (window.workscaveHoloInstance && window.workscaveHoloInstance.resize) {
        window.workscaveHoloInstance.riseProgress = 0;
        window.workscaveHoloInstance.resize();
      }
      if (window.workscaveToolsHoloInstance && window.workscaveToolsHoloInstance.resize) window.workscaveToolsHoloInstance.resize();
      var triggerHoloLoader = function () {
        var activeTools = document.getElementById('view-tools') && document.getElementById('view-tools').classList.contains('active');
        if (activeTools && window.workscaveToolsHoloInstance && window.workscaveToolsHoloInstance.startHoloLoading) {
          window.workscaveToolsHoloInstance.startHoloLoading();
        } else if (window.workscaveHoloInstance && window.workscaveHoloInstance.startHoloLoading) {
          window.workscaveHoloInstance.startHoloLoading();
        }
      };
      if (window.workscavePlayMatrixWelcome) {
        window.workscavePlayMatrixWelcome(function () { isUnlocking = false; });
        setTimeout(triggerHoloLoader, 2150);
      } else {
        isUnlocking = false;
        setTimeout(triggerHoloLoader, 60);
      }
      speakFemaleAI("Access granted. Welcome to Juan Bungo's Workscave. Three-D hologram matrix, animated AI guide, and all workspaces are now online.", false);
    }, 1160);
  }
  window.workscaveUnlockCinematic = unlockCinematic;

  var scanRafId = null;
  var scanProgress = 0;
  var scanStartTime = 0;
  var lastPulseTime = 0;
  var isScanning = false;

  function runDramaticChargeLoop(durationMs) {
    cancelAnimationFrame(scanRafId);
    isScanning = true;
    scanProgress = 0;
    scanStartTime = performance.now ? performance.now() : Date.now();
    lastPulseTime = 0;

    var bioPad = lockEl('bio-pad');
    var statusLine = lockEl('status-line');
    if (bioPad) bioPad.classList.add('scanning');
    BioChargeAudio.start();
    BioChargeAudio.pulse(0);
    spawnBioRipple(false);

    function frame(now) {
      if (!isScanning || isUnlocking) return;
      var elapsed = now - scanStartTime;
      var linear = Math.min(1, elapsed / durationMs);
      var curved = linear < 0.55
        ? (linear / 0.55) * 0.42
        : 0.42 + Math.pow((linear - 0.55) / 0.45, 1.35) * 0.58;

      scanProgress = Math.min(100, curved * 100);
      var p = scanProgress / 100;

      setBiometricVisuals(scanProgress);
      if (statusLine) statusLine.textContent = getScanPhaseStatus(scanProgress);
      BioChargeAudio.update(p);

      var pulseGap = Math.max(68, 360 - Math.pow(p, 0.85) * 292);
      if (now - lastPulseTime >= pulseGap) {
        lastPulseTime = now;
        BioChargeAudio.pulse(p);
        spawnBioRipple(p > 0.58);
        if (navigator.vibrate && p > 0.45) navigator.vibrate(12);
      }

      if (linear >= 1) {
        isScanning = false;
        if (bioPad) bioPad.classList.remove('scanning');
        if (typeof window.gateAttemptScan === 'function') window.gateAttemptScan();
        return;
      }
      scanRafId = requestAnimationFrame(frame);
    }
    scanRafId = requestAnimationFrame(frame);
  }

  function startScan(e) {
    if (e && e.preventDefault) e.preventDefault();
    var lockScreen = lockEl('lock-screen');
    var bioPad = lockEl('bio-pad');
    if (!lockScreen || !bioPad || isUnlocking || lockScreen.classList.contains('unlocked')) return;
    runDramaticChargeLoop(2250);
  }

  function stopScan() {
    if (!isScanning || isUnlocking) return;
    isScanning = false;
    cancelAnimationFrame(scanRafId);
    var bioPad = lockEl('bio-pad');
    var statusLine = lockEl('status-line');
    var lockScreen = lockEl('lock-screen');
    if (bioPad) bioPad.classList.remove('scanning');
    if (lockScreen && lockScreen.classList.contains('unlocked')) return;
    if (scanProgress < 100) {
      BioChargeAudio.abort();
      scanProgress = 0;
      setBiometricVisuals(0);
      if (statusLine) statusLine.textContent = 'Scan interrupted. Touch & hold steady to charge.';
      if (window.workscaveIntroCity && window.workscaveIntroCity.setMode) window.workscaveIntroCity.setMode('cruise');
    }
  }

  var deniedResetTimer = null;
  window.workscaveAccessDenied = function (reasonText) {
    var lockScreen = lockEl('lock-screen');
    var statusLine = lockEl('status-line');
    var passInput = lockEl('passcode-input');
    if (!lockScreen || isUnlocking || lockScreen.classList.contains('unlocked')) return;
    clearTimeout(deniedResetTimer);
    BioChargeAudio.playDeniedAlarm();
    if (navigator.vibrate) navigator.vibrate([110, 55, 110, 55, 180]);

    lockScreen.classList.remove('access-denied');
    void lockScreen.offsetWidth;
    lockScreen.classList.add('access-denied');

    var sysPill = lockScreen.querySelector('.lock-sys-pill');
    if (sysPill) sysPill.innerHTML = '<span class="dot-live"></span> SECURITY ALERT // DENIED';
    if (statusLine) statusLine.textContent = reasonText || '\u26a0 WARNING: ACCESS DENIED // INVALID PASSCODE';
    if (window.workscaveIntroCity && window.workscaveIntroCity.setMode) window.workscaveIntroCity.setMode('denied');
    speakFemaleAI('Warning! Access denied. Invalid security passcode.', false);

    if (passInput) { passInput.value = ''; try { passInput.focus(); } catch (err) {} }

    deniedResetTimer = setTimeout(function () {
      var ls = lockEl('lock-screen');
      if (!ls) return;
      ls.classList.remove('access-denied');
      var sp = ls.querySelector('.lock-sys-pill');
      if (sp) sp.innerHTML = '<span class="dot-live"></span> QUANTUM LINK // SECURE';
      if (!isScanning && !isUnlocking && !ls.classList.contains('unlocked')) {
        var st = lockEl('status-line');
        if (st) st.textContent = 'Hold biometric pad to initialize 3D matrix';
        if (window.workscaveIntroCity && window.workscaveIntroCity.setMode) window.workscaveIntroCity.setMode('cruise');
      }
    }, 1900);
  };

  function resetLockUi() {
    isUnlocking = false;
    isScanning = false;
    scanProgress = 0;
    cancelAnimationFrame(scanRafId);
    clearTimeout(deniedResetTimer);
    BioChargeAudio.stopImmediate();
    var lockScreen = lockEl('lock-screen');
    if (lockScreen) {
      lockScreen.classList.remove('access-denied');
      var sp = lockScreen.querySelector('.lock-sys-pill');
      if (sp) sp.innerHTML = '<span class="dot-live"></span> QUANTUM LINK // SECURE';
    }
    setBiometricVisuals(0);
    var burstRing = lockEl('bio-burst-ring');
    if (burstRing) burstRing.classList.remove('burst');
    var statusLine = lockEl('status-line');
    var passInput = lockEl('passcode-input');
    if (statusLine) statusLine.textContent = 'Hold biometric pad to initialize 3D matrix';
    if (passInput) passInput.value = '';
  }

  window.workscaveLockOn = function () {
    var lockScreen = lockEl('lock-screen');
    if (!lockScreen) return;
    resetLockUi();
    lockScreen.classList.remove('unlocked', 'warping');
    if (window.workscaveIntroCity) {
      window.workscaveIntroCity.resume();
      window.workscaveIntroCity.setMode('cruise');
    }
  };

  onDomReady(function () {
    var bioPad = lockEl('bio-pad');
    var unlockBtn = lockEl('unlock-btn');
    var passInput = lockEl('passcode-input');
    var lockBtn = document.getElementById('lock-btn');
    if (bioPad) {
      bioPad.addEventListener('pointerdown', startScan);
      bioPad.addEventListener('pointerup', stopScan);
      bioPad.addEventListener('pointerleave', stopScan);
      bioPad.addEventListener('pointercancel', stopScan);
    }
    if (unlockBtn) {
      unlockBtn.addEventListener('click', function () {
        if (typeof window.gateAttemptCode === 'function') window.gateAttemptCode();
      });
    }
    if (passInput) {
      passInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && unlockBtn) unlockBtn.click();
      });
    }
    if (lockBtn) {
      lockBtn.addEventListener('click', function () {
        playClick();
        if (typeof window.workscaveRelock === 'function') window.workscaveRelock();
      });
    }
    var topLockBtn = document.getElementById('lock-btn-top');
    if (topLockBtn) {
      topLockBtn.addEventListener('click', function () {
        playClick();
        if (typeof window.workscaveRelock === 'function') window.workscaveRelock();
      });
    }
    if (typeof window.workscaveGateLocked === 'function' && window.workscaveGateLocked() && window.initWorkscaveIntroCity) {
      try { window.initWorkscaveIntroCity(); } catch (err) {}
    }
  });
})();
