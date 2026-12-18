/* ================= TERMINAL INIT: 30s voiceover countdown (ai-warning / ai-shutdown) ================= */
/* Runs on the lock screen only. Arms itself again on every relock; stops on successful auth. */
(function () {
  'use strict';

  var COUNTDOWN_SECONDS = 30;
  var SHUTDOWN_AT_SECONDS = 10;
  var ENDED_FALLBACK_MS = 15000;

  var warningAudio = null;
  var shutdownAudio = null;
  var audioBroken = false;
  var shutdownTriggered = false;
  var shutdownUnlocked = false;
  var timerId = null;
  var endedFallbackId = null;
  var noAudioFallbackId = null;
  var terminated = false;
  var armed = false;

  var ui = { overlay: null, countdown: null, critical: false };

  function makeAudio(src) {
    try {
      if (typeof Audio === 'undefined') { audioBroken = true; return null; }
      var a = new Audio(src);
      a.preload = 'auto';
      try { a.load(); } catch (e) { /* preload is best-effort */ }
      a.addEventListener('error', function () { audioBroken = true; });
      return a;
    } catch (e) {
      audioBroken = true;
      return null;
    }
  }

  function isMuted() {
    try { return typeof window.workscaveIsMuted === 'function' && window.workscaveIsMuted(); } catch (e) { return false; }
  }

  function safePlay(a) {
    if (!a || isMuted()) return;
    try {
      var p = a.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) { /* autoplay/codec failures must never break the gate */ }
  }

  function safeReset(a) {
    if (!a) return;
    try { a.pause(); a.currentTime = 0; } catch (e) { /* already stopped */ }
  }

  /* Unlock the shutdown track on first interaction: brief muted play->pause so the
     browser allows it to fire automatically at the 10s handoff without autoplay blocks. */
  function unlockShutdownTrack() {
    if (!shutdownAudio || shutdownUnlocked || audioBroken) return;
    shutdownUnlocked = true;
    try {
      shutdownAudio.muted = true;
      shutdownAudio.volume = 0;
      var p = shutdownAudio.play();
      var restore = function () {
        try {
          shutdownAudio.pause();
          shutdownAudio.currentTime = 0;
          shutdownAudio.muted = false;
          shutdownAudio.volume = 1;
        } catch (e) { /* already reset */ }
      };
      if (p && typeof p.then === 'function') p.then(restore).catch(restore);
      else setTimeout(restore, 120);
    } catch (e) {
      shutdownUnlocked = false;
    }
  }

  function el(id) { return document.getElementById(id); }

  function buildUi(lockScreen) {
    if (el('terminal-init-overlay')) return;

    var overlay = document.createElement('div');
    overlay.id = 'terminal-init-overlay';
    overlay.setAttribute('role', 'button');
    overlay.setAttribute('tabindex', '0');
    overlay.innerHTML =
      '<div class="ti-inner">' +
        '<div class="ti-glyph">&#9678;</div>' +
        '<div class="ti-title">TERMINAL STANDBY</div>' +
        '<div class="ti-sub">VOX TRANSMISSION REQUIRES AUDIO CHANNEL &mdash; TAP TO INITIALIZE</div>' +
        '<div class="ti-btn">INITIALIZE TERMINAL</div>' +
      '</div>';
    overlay.addEventListener('click', activate);
    overlay.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') activate(); });
    lockScreen.appendChild(overlay);

    var countdown = document.createElement('div');
    countdown.id = 'terminal-countdown';
    countdown.classList.add('hidden');
    lockScreen.appendChild(countdown);

    var terminated = document.createElement('div');
    terminated.id = 'terminal-terminated';
    terminated.classList.add('hidden');
    terminated.innerHTML =
      '<div class="tt-inner">' +
        '<div class="tt-title">SESSION TERMINATED</div>' +
        '<div class="tt-sub">CONNECTION SEVERED</div>' +
      '</div>';
    lockScreen.appendChild(terminated);

    ui.overlay = overlay;
    ui.countdown = countdown;
  }

  function activate() {
    if (armed) return;
    armed = true;
    unlockShutdownTrack();
    if (ui.overlay) ui.overlay.classList.add('hidden');
    if (ui.countdown) {
      ui.countdown.classList.remove('hidden', 'ti-critical');
      ui.countdown.textContent = 'TERMINAL INITIALIZING \u2014 SELF-DESTRUCT T-' + COUNTDOWN_SECONDS + 's';
    }
    safePlay(warningAudio);
    startCountdown();
  }

  function startCountdown() {
    var remaining = COUNTDOWN_SECONDS;
    stopTimer();
    timerId = setInterval(function () {
      remaining -= 1;
      if (remaining === SHUTDOWN_AT_SECONDS) enterShutdownSequence(remaining);
      else updateCountdownLabel(remaining);
      if (remaining <= 0) {
        stopTimer();
        updateCountdownLabel(0);
        onCountdownZero();
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerId !== null) { clearInterval(timerId); timerId = null; }
  }

  function updateCountdownLabel(remaining) {
    if (!ui.countdown) return;
    ui.countdown.textContent = remaining > 0
      ? 'TERMINAL INITIALIZING \u2014 SELF-DESTRUCT T-' + remaining + 's'
      : 'PROTOCOL COMPLETE \u2014 SEVERING CONNECTION...';
  }

  function enterShutdownSequence(remaining) {
    updateCountdownLabel(remaining);
    safeReset(warningAudio);
    if (shutdownTriggered) return;
    shutdownTriggered = true;
    unlockShutdownTrack();
    if (shutdownAudio) {
      try {
        shutdownAudio.currentTime = 0;
        shutdownAudio.muted = false;
        shutdownAudio.volume = 1;
      } catch (e) { /* seek unsupported: plays from current position */ }
    }
    safePlay(shutdownAudio);
    if (endedFallbackId !== null) clearTimeout(endedFallbackId);
    endedFallbackId = setTimeout(terminate, ENDED_FALLBACK_MS);
    if (ui.countdown) ui.countdown.classList.add('ti-critical');
    ui.critical = true;
  }

  function onCountdownZero() {
    if (audioBroken || !shutdownAudio || isMuted()) {
      if (noAudioFallbackId !== null) clearTimeout(noAudioFallbackId);
      noAudioFallbackId = setTimeout(terminate, 2000);
    }
  }

  function onShutdownEnded() {
    if (endedFallbackId !== null) { clearTimeout(endedFallbackId); endedFallbackId = null; }
    terminate();
  }

  function stopAllLockscreenAudio() {
    stopTimer();
    safeReset(warningAudio);
    safeReset(shutdownAudio);
  }

  function terminate() {
    if (terminated) return;
    terminated = true;
    stopAllLockscreenAudio();
    var lockScreen = el('lock-screen');
    if (lockScreen) {
      lockScreen.classList.add('ti-terminated');
      var fields = lockScreen.querySelectorAll('button, input, [role="button"]');
      for (var i = 0; i < fields.length; i++) {
        try { fields[i].disabled = true; } catch (e) { /* not disablable */ }
      }
    }
    var tt = el('terminal-terminated');
    if (tt) tt.classList.remove('hidden');
    try { window.close(); } catch (e) { /* blocked: dead-state lockout stays visible */ }
  }

  function stop() {
    armed = false;
    terminated = false;
    shutdownTriggered = false;
    shutdownUnlocked = false;
    ui.critical = false;
    stopAllLockscreenAudio();
    if (endedFallbackId !== null) { clearTimeout(endedFallbackId); endedFallbackId = null; }
    if (noAudioFallbackId !== null) { clearTimeout(noAudioFallbackId); noAudioFallbackId = null; }
    var lockScreen = el('lock-screen');
    if (lockScreen) lockScreen.classList.remove('ti-terminated');
    var tt = el('terminal-terminated');
    if (tt) tt.classList.add('hidden');
    if (ui.countdown) ui.countdown.classList.add('hidden');
    if (ui.overlay) ui.overlay.classList.remove('hidden');
    var fields = lockScreen ? lockScreen.querySelectorAll('button, input, [role="button"]') : [];
    for (var i = 0; i < fields.length; i++) {
      try { fields[i].disabled = false; } catch (e) { /* not restorable */ }
    }
  }

  function arm() {
    stop();
    var lockScreen = el('lock-screen');
    if (lockScreen) buildUi(lockScreen);
  }

  function init() {
    warningAudio = makeAudio('./ai-warning.mp3');
    shutdownAudio = makeAudio('./ai-shutdown.mp3');
    if (shutdownAudio) shutdownAudio.addEventListener('ended', onShutdownEnded, { once: true });
    arm();
    var lockScreen = el('lock-screen');
    if (lockScreen) {
      lockScreen.addEventListener('pointerdown', function () { activate(); });
    }
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(function () {
        if (document.body.classList.contains('gate-locked')) arm();
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.workscaveTerminalStop = stop;
  window.workscaveStopAllLockscreenAudio = stopAllLockscreenAudio;
  window.workscavePauseTerminalAudio = function () { safeReset(warningAudio); safeReset(shutdownAudio); };
})();
