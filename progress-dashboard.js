/* ============================================================
   Workscave Progress Dashboard — streaks, stats, achievements
   and a PWA "Install App" button on the Home view.
   Exposes: window.workscaveRenderProgress / workscaveTouchStreak
   Storage keys: workscaveStreak {last:'YYYY-MM-DD', count:n}
   ============================================================ */
(function () {
  'use strict';

  function lsJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || fallback); } catch (e) { return fallback; }
  }

  /* ---- daily study streak (consecutive unlocked days) ---- */
  window.workscaveTouchStreak = function () {
    var today = new Date().toISOString().slice(0, 10);
    var st = lsJSON('workscaveStreak', { last: '', count: 0 });
    if (st.last === today) return st.count || 1;
    var yest = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    st.count = (st.last === yest) ? (st.count || 0) + 1 : 1;
    st.last = today;
    localStorage.setItem('workscaveStreak', JSON.stringify(st));
    return st.count;
  };

  /* ---- PWA install prompt capture ---- */
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
    var btn = document.getElementById('pd-install-btn');
    if (btn) btn.style.display = '';
  });

  var ACHIEVEMENTS = [
    { icon: '🔥', id: 'streak3',   label: 'Warm Up',        desc: '3-day study streak',        test: function (s) { return s.streak >= 3; } },
    { icon: '🚀', id: 'streak7',   label: 'Week Warrior',   desc: '7-day study streak',        test: function (s) { return s.streak >= 7; } },
    { icon: '🏆', id: 'examace',   label: 'Exam Ace',       desc: 'Score 90%+ on any exam',    test: function (s) { return s.examBest >= 90; } },
    { icon: '📘', id: 'scholar',   label: 'Scholar',        desc: 'Finish 5 lessons',          test: function (s) { return s.lessons >= 5; } },
    { icon: '🎓', id: 'graduate',  label: 'Academy Grad',   desc: 'Finish 12 lessons',         test: function (s) { return s.lessons >= 12; } },
    { icon: '🛠️', id: 'macros',    label: 'Macro Master',   desc: 'Save 5 fix macros',         test: function (s) { return s.macros >= 5; } },
    { icon: '🎫', id: 'ticketed',  label: 'On the Queue',   desc: 'Save your first ticket',    test: function (s) { return s.tickets >= 1; } },
    { icon: '🧠', id: 'roleplay',  label: 'Roleplay Pro',   desc: 'Complete a scenario drill', test: function (s) { return s.rpBest > 0; } },
    { icon: '⚡', id: 'promode',   label: 'Shift Pro',      desc: 'Run in Pro Mode',           test: function (s) { return s.proMode; } }
  ];

  function collectStats() {
    var streak = parseInt(localStorage.getItem('workscaveStreak') || '0', 10) || 0;
    var st = lsJSON('workscaveStreak', null);
    if (st && st.count) streak = st.count;
    return {
      streak: streak,
      lessons: lsJSON('itscc_lesson_done', '[]').length,
      examBest: parseInt(localStorage.getItem('itscc_exam_best') || '0', 10) || 0,
      examsTaken: lsJSON('itscc_exam_history', '[]').length,
      macros: lsJSON('itscc_macros', '[]').length,
      tickets: lsJSON('itscc_tickets', '[]').length,
      weak: lsJSON('itscc_weak_topics', '[]').length,
      rpBest: parseInt(localStorage.getItem('itscc_rp_best') || '0', 10) || 0,
      proMode: localStorage.getItem('workscaveUiMode') === 'pro'
    };
  }

  function tile(label, value, color) {
    return '<div style="flex:1 1 90px;background:#0d1209;border:1px solid #2c3320;border-radius:10px;padding:10px 12px;text-align:center">' +
      '<div style="font-size:20px;font-weight:700;color:' + (color || '#a3e4b7') + '">' + value + '</div>' +
      '<div style="font-size:10px;color:#8a9377;text-transform:uppercase;letter-spacing:.08em">' + label + '</div></div>';
  }

  window.workscaveRenderProgress = function () {
    var host = document.getElementById('progress-dashboard');
    if (!host) return;
    var s = collectStats();
    var unlocked = !document.body.classList.contains('gate-locked');
    if (unlocked) window.workscaveTouchStreak();
    var streakNow = window.workscaveTouchStreak();
    if (unlocked) s.streak = Math.max(s.streak, streakNow);

    var earned = ACHIEVEMENTS.filter(function (a) { return a.test(s); });
    var badgeHtml = ACHIEVEMENTS.map(function (a) {
      var got = a.test(s);
      return '<div title="' + a.desc + '" style="display:flex;align-items:center;gap:8px;background:' + (got ? '#11170c' : '#0a0d08') +
        ';border:1px solid ' + (got ? '#4a4024' : '#1c2214') + ';border-radius:10px;padding:8px 10px;opacity:' + (got ? 1 : .45) + '">' +
        '<span style="font-size:18px">' + a.icon + '</span>' +
        '<span><span style="display:block;font-size:11px;font-weight:700;color:' + (got ? '#e5c158' : '#5d6650') + '">' + a.label + '</span>' +
        '<span style="display:block;font-size:10px;color:#7a8468">' + a.desc + '</span></span></div>';
    }).join('');

    var installBtn = '<button id="pd-install-btn" style="display:none;font:12px inherit;color:#0d1209;background:#e5c158;border:0;border-radius:8px;padding:6px 12px;font-weight:700;cursor:pointer">⬇ Install App</button>';
    var onlineBadge = '<span id="pd-online" style="font-size:10px;font-weight:700;padding:3px 8px;border-radius:999px;border:1px solid #2c5e35;color:#7ddb96;background:#0d1a10">● ONLINE</span>';

    host.innerHTML =
      '<section class="card rounded-xl p-5" id="progress-card">' +
        '<div class="flex flex-wrap items-center gap-2 mb-3">' +
          '<h2 class="font-bold text-sm text-sky-300">📊 AGENT PROGRESS</h2>' +
          '<span class="pill rounded px-2 py-0.5 text-[11px] font-bold" style="color:#ff9d5c;border:1px solid #5e3a20">🔥 ' + s.streak + '-DAY STREAK</span>' +
          '<span class="ml-auto flex items-center gap-2">' + onlineBadge + installBtn + '</span>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">' +
          tile('Lessons Done', s.lessons) +
          tile('Exam Best', s.examBest + '%', s.examBest >= 90 ? '#e5c158' : '#a3e4b7') +
          tile('Exams Taken', s.examsTaken) +
          tile('Macros Saved', s.macros) +
          tile('Tickets', s.tickets) +
          tile('Weak Topics', s.weak, s.weak > 0 ? '#ff8f8f' : '#a3e4b7') +
        '</div>' +
        '<div style="font-size:10px;color:#8a9377;text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px">Achievements — ' + earned.length + '/' + ACHIEVEMENTS.length + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px">' + badgeHtml + '</div>' +
      '</section>';

    var ib = document.getElementById('pd-install-btn');
    if (ib && deferredInstall) {
      ib.style.display = '';
      ib.addEventListener('click', function () {
        deferredInstall.prompt();
        deferredInstall = null;
        ib.style.display = 'none';
      });
    }
    var ob = document.getElementById('pd-online');
    function syncOnline() {
      if (ob) {
        ob.textContent = navigator.onLine ? '● ONLINE' : '○ OFFLINE';
        ob.style.color = navigator.onLine ? '#7ddb96' : '#e5c158';
      }
    }
    window.removeEventListener('online', syncOnline);
    window.removeEventListener('offline', syncOnline);
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    syncOnline();
  };

  /* render once at load; re-rendered after unlock via gateComplete */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.workscaveRenderProgress);
  } else {
    window.workscaveRenderProgress();
  }
})();
