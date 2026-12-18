/* ================= CTRL+K COMMAND PALETTE ================= */
/* Fuzzy-ish search across: sections, KB/triage topics, lessons, guides,
   slash commands and macros. Enter/click executes; Esc closes.
   Registered on Ctrl+K / Cmd+K from anywhere in the app. */
(function () {
  'use strict';

  var ITEMS = [];
  var activeIdx = 0;
  var current = [];

  function esc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function buildItems() {
    ITEMS = [
      { label: 'Home & Update Log', cat: 'Section', run: function () { showPage('home'); } },
      { label: 'Problem Analyzer & SLA', cat: 'Section', run: function () { showPage('analyzer'); } },
      { label: 'Agent — L1 & Plan B', cat: 'Section', run: function () { showPage('agent'); } },
      { label: 'L2 Diagnostic Toolkit', cat: 'Section', run: function () { showPage('toolkit'); } },
      { label: 'EU Email Responder', cat: 'Section', run: function () { showPage('responder'); } },
      { label: 'ITSM Work Notes', cat: 'Section', run: function () { showPage('worknotes'); } },
      { label: 'Learn Academy', cat: 'Section', run: function () { showPage('academy'); } },
      { label: 'Visual Guides Library', cat: 'Section', run: function () { showPage('guides'); } },
      { label: '3D OS City', cat: 'Section', run: function () { showPage('view-holograms'); } },
      { label: 'Tools Hologram', cat: 'Section', run: function () { showPage('view-tools'); } },
      { label: '/help — all Agent Bungo commands', cat: 'Chat command', run: function () { if (window.workscaveSlashRun) window.workscaveSlashRun('/help'); openChat(); } },
      { label: '/triage — full L1-L4 triage', cat: 'Chat command', run: function () { focusChat('/triage '); } },
      { label: '/cli — read-only diagnostic commands', cat: 'Chat command', run: function () { focusChat('/cli '); } },
      { label: '/escalate — ITSM handoff note', cat: 'Chat command', run: function () { if (window.workscaveSlashRun) window.workscaveSlashRun('/escalate'); openChat(); } },
      { label: '/exam — quiz question in chat', cat: 'Chat command', run: function () { focusChat('/exam '); } },
      { label: '/explain — concept explanations', cat: 'Chat command', run: function () { focusChat('/explain '); } },
      { label: '/macros — saved fixes vault', cat: 'Chat command', run: function () { if (window.workscaveSlashRun) window.workscaveSlashRun('/macros'); openChat(); } }
    ];
    try {
      (window.KB || []).forEach(function (entry) {
        ITEMS.push({
          label: 'Triage: ' + entry.title,
          cat: 'Triage topic',
          run: function () {
            showPage('analyzer');
            var input = document.getElementById('problem-input');
            if (input && entry.match && entry.match.length) input.value = entry.match[0] + ' issue — ' + entry.title;
          }
        });
      });
      (window.LESSONS || []).forEach(function (l) {
        ITEMS.push({ label: 'Lesson: L' + l.lv + ' · ' + l.title, cat: 'Learn Academy', run: function () { showPage('academy'); if (typeof openLesson === 'function') openLesson(l.id); } });
      });
      (window.GUIDE_LIBRARY || []).forEach(function (g) {
        ITEMS.push({ label: 'Visual guide: ' + String(g).replace(/_/g, ' '), cat: 'Guides', run: function () { showPage('guides'); } });
      });
      (JSON.parse(localStorage.getItem('itscc_macros') || '[]') || []).forEach(function (m) {
        ITEMS.push({ label: 'Macro: ' + (m.title || m.name || 'saved fix'), cat: 'Macros', run: function () { showPage('toolkit'); } });
      });
    } catch (e) { /* storage/data unavailable */ }
  }

  function openChat() {
    var pill = document.getElementById('chat-pill');
    var panel = document.getElementById('chat-panel');
    if (panel) panel.classList.remove('hidden');
    if (pill) pill.classList.add('hidden');
  }

  function focusChat(text) {
    openChat();
    var input = document.getElementById('chat-input');
    if (input) { input.value = text; input.focus(); if (window.workscaveSlashAutocomplete) window.workscaveSlashAutocomplete(); }
  }

  function score(item, q) {
    var label = item.label.toLowerCase();
    if (!q) return 1;
    if (label === q) return 100;
    if (label.indexOf(q) === 0) return 50;
    if (label.indexOf(q) !== -1) return 20;
    var words = q.split(/\s+/);
    var hit = 0;
    words.forEach(function (w) { if (w && label.indexOf(w) !== -1) hit++; });
    return hit ? hit * 4 : 0;
  }

  function render(q) {
    var box = document.getElementById('cmdk-results');
    if (!box) return;
    var query = (q || '').toLowerCase().trim();
    current = ITEMS.map(function (it) { return { it: it, s: score(it, query) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, 12)
      .map(function (x) { return x.it; });
    activeIdx = 0;
    if (!current.length) {
      box.innerHTML = '<div style="padding:16px;color:#64748b;font-size:12px;">No matches — try "vpn", "exam", "printer" or a section name.</div>';
      return;
    }
    box.innerHTML = current.map(function (it, i) {
      return '<div class="cmdk-item" data-idx="' + i + '" style="display:flex;align-items:center;gap:10px;padding:9px 14px;cursor:pointer;' + (i === activeIdx ? 'background:#241a33;' : '') + '">' +
        '<span style="font-size:9px;letter-spacing:1px;text-transform:uppercase;color:#7dd3fc;background:rgba(34,211,238,0.08);border:1px solid rgba(34,211,238,0.3);border-radius:5px;padding:1px 6px;white-space:nowrap;">' + esc(it.cat) + '</span>' +
        '<span style="font-size:12px;color:#e2e8f0;">' + esc(it.label) + '</span></div>';
    }).join('');
    box.querySelectorAll('.cmdk-item').forEach(function (el) {
      el.addEventListener('click', function () { runIdx(parseInt(el.getAttribute('data-idx'), 10)); });
      el.addEventListener('mousemove', function () { setActive(parseInt(el.getAttribute('data-idx'), 10)); });
    });
  }

  function setActive(i) {
    activeIdx = i;
    document.querySelectorAll('#cmdk-results .cmdk-item').forEach(function (el, idx) {
      el.style.background = idx === activeIdx ? '#241a33' : 'transparent';
    });
  }

  function runIdx(i) {
    var it = current[i];
    close();
    if (it) try { it.run(); } catch (e) { /* keep palette failures non-fatal */ }
  }

  function build() {
    if (document.getElementById('cmdk-overlay')) return;
    var ov = document.createElement('div');
    ov.id = 'cmdk-overlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(2,8,18,0.82);backdrop-filter:blur(3px);display:none;align-items:flex-start;justify-content:center;padding-top:12vh;';
    ov.innerHTML =
      '<div id="cmdk-box" style="width:min(640px,92vw);background:#0d1209;border:1px solid #4a4024;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,0.7);overflow:hidden;">' +
        '<input id="cmdk-input" placeholder="Search sections, topics, lessons, commands…" ' +
        'style="width:100%;box-sizing:border-box;background:transparent;border:none;outline:none;color:#e2e8f0;font:14px Consolas,monospace;padding:14px 16px;border-bottom:1px solid #26331e;">' +
        '<div id="cmdk-results" style="max-height:52vh;overflow-y:auto;"></div>' +
        '<div style="padding:6px 14px;font-size:10px;color:#64748b;border-top:1px solid #26331e;">↑↓ navigate · Enter run · Esc close</div>' +
      '</div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var input = document.getElementById('cmdk-input');
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(activeIdx + 1, current.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(activeIdx - 1, 0)); }
      else if (e.key === 'Enter') { e.preventDefault(); runIdx(activeIdx); }
      else if (e.key === 'Escape') { close(); }
    });
  }

  function open() {
    build();
    buildItems();
    var ov = document.getElementById('cmdk-overlay');
    var input = document.getElementById('cmdk-input');
    ov.style.display = 'flex';
    input.value = '';
    render('');
    input.focus();
  }

  function close() {
    var ov = document.getElementById('cmdk-overlay');
    if (ov) ov.style.display = 'none';
  }

  function toggle() {
    var ov = document.getElementById('cmdk-overlay');
    if (ov && ov.style.display === 'flex') close(); else open();
  }

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      toggle();
    }
  });

  window.workscaveToggleCommandPalette = toggle;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { buildItems(); });
  else buildItems();
})();
