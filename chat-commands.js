/* ================= AGENT BUNGO SLASH COMMANDS ================= */
/* Parser + autocomplete for the Agent Bungo chat widget.
   Commands: /help /triage /cli /escalate /email /exam /explain /macros
   Uses the global offline triage engine, KB, EXAM_BANK, LESSONS and the
   macros vault — works fully offline. Wired into chatSend via
   window.workscaveSlashRun (called from src/triage.ts). */
(function () {
  'use strict';

  var COMMANDS = [
    { cmd: '/help', args: '', cat: 'General', desc: 'Show all commands with categories' },
    { cmd: '/triage', args: ' <issue>', cat: 'Support', desc: 'Run full L1-L4 triage on an issue' },
    { cmd: '/cli', args: ' <windows|mac|linux>', cat: 'Support', desc: 'Safe read-only diagnostic commands' },
    { cmd: '/escalate', args: '', cat: 'Support', desc: 'Generate an ITSM escalation handoff note' },
    { cmd: '/email', args: ' <1|2|3>', cat: 'Support', desc: 'Draft a client email (1=Solution 2=Follow-up 3=SLA Hold)' },
    { cmd: '/exam', args: ' <L1|L2|L3|L4|AI>', cat: 'Learning', desc: 'Answer a multiple-choice exam question in chat' },
    { cmd: '/explain', args: ' <term>', cat: 'Learning', desc: 'Explain any IT or Deep Learning concept simply' },
    { cmd: '/macros', args: '', cat: 'Productivity', desc: 'List your saved fixes from the macros vault' }
  ];

  var examPending = null;

  function esc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function getMacrosSafe() {
    try { return JSON.parse(localStorage.getItem('itscc_macros') || '[]'); } catch (e) { return []; }
  }

  function buildCmdBar(commands) {
    var input = document.getElementById('chat-input');
    var panel = document.getElementById('chat-panel');
    if (!input || !panel) return;
    var bar = document.getElementById('chat-cmd-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'chat-cmd-bar';
      bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;padding:4px 8px;border-top:1px solid #26331e;';
      input.parentNode.insertBefore(bar, input);
    }
    bar.innerHTML = commands.map(function (c) {
      return '<button style="font:10px Consolas,monospace;color:#e3c987;background:#0d1209;border:1px solid #4a4024;border-radius:6px;padding:3px 8px;cursor:pointer" onclick="document.getElementById(\'chat-input\').value=\'' + c.cmd + '\';window.workscaveSlashRun(\'' + c.cmd + '\')">' + esc(c.cmd) + '</button>';
    }).join('');
  }

  function reply(text) {
    if (typeof botReply === 'function') botReply(text, null);
    else if (typeof chatLog !== 'undefined') { chatLog.push({ role: 'assistant', text: text }); if (typeof renderChat === 'function') renderChat(); }
  }

  function tierFilter(name) {
    var m = String(name || '').toUpperCase();
    if (m === 'L1') return 1;
    if (m === 'L2') return 2;
    if (m === 'L3' || m === 'CLIENT') return 3;
    if (m === 'L4') return 4;
    if (m === 'AI' || m === 'DL') return 5;
    return 0;
  }

  var CLI_PACKS = {
    windows: ['ipconfig /all', 'ipconfig /flushdns', 'ping 127.0.0.1', 'ping <default-gateway>', 'ping 8.8.8.8', 'nslookup <host>', 'tracert <host>', 'netstat -ano | findstr ESTABLISHED', 'Get-WinEvent -FilterHashtable @{LogName="System";Level=1,2;StartTime=(Get-Date).AddDays(-1)} -MaxEvents 20', 'sfc /scannow', 'DISM /Online /Cleanup-Image /RestoreHealth', 'manage-bde -status C:', 'dsregcmd /status', 'Get-Service Spooler', 'wmic diskdrive get model,status'],
    mac: ['sw_vers', 'system_profiler SPSoftwareDataType', 'networksetup -getinfo "Wi-Fi"', 'dscacheutil -flushcache', 'ping -c 4 8.8.8.8', 'nslookup <host>', 'jamf -version', 'jamf policy', 'klist -v | head -10', 'log show --last 1h --predicate \'eventMessage contains "error"\' --style compact | tail -30'],
    linux: ['systemctl --failed', 'systemctl status <service>', 'journalctl -u <service> -n 50 --no-pager', 'journalctl -p err -S -1h --no-pager | tail -30', 'df -h && df -i', 'free -m', 'ss -tulpn | head -20', 'ip a', 'ip r', 'cat /etc/os-release', 'apt list --upgradable 2>/dev/null | head -10']
  };

  var EXPLAIN = {
    'dns': 'DNS = the internet\u2019s phone book. It turns names (portal.company.com) into IP addresses. When DNS fails, everything "looks down" even though the network is fine \u2014 test with a direct IP.',
    'dhcp': 'DHCP hands devices their IP address automatically. If it fails, Windows self-assigns 169.254.x.x (APIPA) \u2014 the classic "connected but no internet" signature.',
    'gpo': 'Group Policy Object: centrally enforced Windows settings from Active Directory. Applied top-down (local, site, domain, OU) \u2014 the closest/last policy wins. Use gpresult /h report.html to see what applied.',
    'bitlocker': 'BitLocker = Windows disk encryption. Recovery happens via a 48-digit key stored in Entra/AD. A recovery prompt after hardware changes is normal; repeated prompts mean TPM/firmware trouble.',
    'kerberos': 'Kerberos = AD\u2019s ticket-based authentication. You get a TGT (ticket-granting ticket) once, then service tickets. Stale tickets cause weird "access denied" \u2014 klist purge resets them.',
    'oauth': 'OAuth = delegated access tokens. Apps get limited access ("scope") without your password. Modern Outlook/Teams auth is OAuth-based; expired refresh tokens cause endless sign-in loops.',
    'vpn split tunnel': 'Split tunneling = only corporate traffic goes through the VPN; the rest uses the local line. Route conflicts between the two paths cause "internal site works, internet broken" symptoms.',
    'zero trust': 'Zero trust = "never trust, always verify": every request is authenticated, authorised and checked for device health \u2014 no implicit trust from being "on the network".',
    'neural network': 'A stack of simple maths functions (weighted sums + activations) arranged in layers. Training tunes the weights to reduce error on examples; inference uses the frozen result. "Deep" = many layers.',
    'backpropagation': 'How networks learn: measure the output error, then send it backwards layer by layer, nudging every weight slightly in the direction that reduces the error. Repeat over millions of examples.',
    'cnn': 'Convolutional Neural Network: specialises in images. Small filters slide across the picture detecting edges \u2192 shapes \u2192 objects. Used in OCR, medical imaging, quality-control cameras.',
    'rnn': 'Recurrent Neural Network: processes sequences (text, time series) keeping a memory of previous steps. LSTMs/GRUs improved the memory. Largely superseded by transformers for text.',
    'transformer': 'The architecture behind modern LLMs: "attention" lets every word look at every other word to build context. Parallelisable (fast to train) and the basis of GPT/Claude/Gemini.',
    'overfitting': 'The model memorised its training examples instead of learning the pattern: perfect on old data, poor on new. Fixed with more data, simpler models, regularisation or early stopping.',
    'llm': 'Large Language Model: a transformer trained on huge text corpora to predict likely tokens. It generates fluent text from patterns \u2014 it does not look up facts, so verify anything time-sensitive.',
    'gpu': 'Graphics Processing Unit: thousands of small cores \u2014 ideal for the matrix maths in AI training. VRAM capacity limits model/batch size; driver/CUDA version mismatches are the top failure layer.',
    'cuda': 'NVIDIA\u2019s compute layer between GPU drivers and AI frameworks. Driver \u2192 CUDA \u2192 PyTorch/TensorFlow versions must align; a mismatch usually throws "CUDA not available" or version errors.',
    'raid': 'Redundant Array of Independent Disks: RAID 1 mirrors, RAID 5 stripes with parity (survives one disk), RAID 10 mirrors + stripes. "Degraded" = lost redundancy \u2014 replace the failed disk promptly.',
    'hypervisor': 'Software that runs virtual machines on physical hosts (Hyper-V, VMware ESXi, Proxmox). Type 1 runs bare-metal; VM sprawl and over-allocation are common capacity failures.',
    'container': 'A lightweight, isolated app package sharing the host kernel (Docker). "Works on my machine" ends here \u2014 but image versions, volume mounts and port mappings become the new troubleshooting layer.'
  };

  function helpText() {
    var cats = {};
    COMMANDS.forEach(function (c) { (cats[c.cat] = cats[c.cat] || []).push(c); });
    var out = '**Agent Bungo Slash Commands**\n\n';
    Object.keys(cats).forEach(function (cat) {
      out += '**' + cat + '**\n';
      cats[cat].forEach(function (c) { out += '\u2022 `' + c.cmd + c.args + '` \u2014 ' + c.desc + '\n'; });
      out += '\n';
    });
    out += 'Type `/` for autocomplete, or use the buttons below the chat box.';
    return out;
  }

  function triageReply(issue) {
    var r = offlineAnalyze(issue, 'auto', 3);
    var out = '**Triage: ' + r.title + '**\n\n';
    out += '**Category & Severity:** ' + (r.alts && r.alts.length ? 'matched \u201c' + r.title + '\u201d' : 'smart triage') + ' \u00b7 suggest Sev 3 baseline (adjust for impact)\n';
    out += '**Root Cause Summary:** ' + (r.root || '\u2014') + '\n\n';
    out += '**L1 Primary Fix**\n';
    r.l1.slice(0, 5).forEach(function (s, i) { out += (i + 1) + '. ' + s + '\n'; });
    out += '\n**Plan B / L2-L3 Fallback**\n';
    r.planb.slice(0, 4).forEach(function (s, i) { out += (i + 1) + '. ' + s + '\n'; });
    out += '\n**Read-Only CLI**\n```\n' + (r.cli || []).join('\n') + '\n```\n';
    out += '**When to Escalate:** ' + (r.escalationLadder || r.escalation);
    return out;
  }

  function cliReply(topic) {
    var key = String(topic || '').toLowerCase();
    var pack = /mac|os ?x|apple|safari|keychain/.test(key) ? CLI_PACKS.mac
      : /lin|ubuntu|debian|rhel|systemd|bash/.test(key) ? CLI_PACKS.linux
      : CLI_PACKS.windows;
    var label = pack === CLI_PACKS.mac ? 'macOS' : pack === CLI_PACKS.linux ? 'Linux' : 'Windows';
    return '**Read-only diagnostic CLI \u2014 ' + label + '**\n\n```\n' + pack.join('\n') + '\n```\nAll commands are safe to run without admin rights. Capture the outputs verbatim into the ticket before escalating.';
  }

  function escalateReply() {
    var has = typeof state !== 'undefined' && state.problem;
    var ref = has ? (state.ticketRef || '(unsaved)') : '(no active ticket)';
    var sev = has ? SEV_RULES[state.sev].short : 'Sev 3 (suggested)';
    return '**ITSM Handoff Note \u2014 L1 \u2192 L2**\n\n' +
      '**Ticket:** ' + ref + ' | ' + sev + '\n' +
      '**Issue:** ' + (has ? String(state.problem).slice(0, 200) : 'describe the issue in the Problem Analyzer first for auto-fill') + '\n' +
      '**Environment:** ' + (has ? state.platform : 'platform not set') + ' \u00b7 remote tool: ' + 'per ticket\n' +
      '**Already tried (L1):** ' + (has && state.l1.length ? state.l1.slice(0, 3).join(' | ') : 'run the analyzer to queue L1 steps') + '\n' +
      '**Results/evidence:** attach exact error text, screenshots, relevant event/log excerpts\n' +
      '**Hypothesis:** state your leading theory and what would disprove it\n' +
      '**Ask:** what L2 needs (rights, server-side checks, config review)\n' +
      '**SLA:** next update due ' + (typeof slaDueStamp === 'function' ? slaDueStamp() : 'per SLA clock') + '\n\n' +
      'Paste-ready for Jira/ServiceNow/Zendesk/Freshservice \u2014 fields map 1:1.';
  }

  function emailReply(kind) {
    var due = typeof slaDueStamp === 'function' ? slaDueStamp() : 'within the SLA window';
    var sign = typeof emailSignOff === 'function' ? '' : '';
    if (kind === '1') {
      return '**Client Email \u2014 Solution Delivered**\n\nDear Colleague,\n\nThank you for your patience. We have resolved the issue you reported' + (typeof state !== 'undefined' && state.problem ? ' (' + String(state.problem).slice(0, 120) + ')' : '') + '.\n\nCould you please confirm everything is working as expected on your side? If you notice anything unusual in the next day or two, reply to this ticket and we will pick it up immediately.\n\n' + (sign || 'Kind regards,') + '\n' + (typeof agentName === 'function' ? agentName() : 'Agent Bungo') + ' \u2014 IT Service Desk';
    }
    if (kind === '2') {
      return '**Client Email \u2014 Follow-up**\n\nDear Colleague,\n\nFollowing up on your ticket: we have completed the initial diagnostics and are currently progressing the remaining checks. So far we have isolated the fault to [layer/component] and expect the next update by ' + due + '.\n\nIn the meantime, if the issue changes or you receive a new error message, please reply with the exact text \u2014 it helps us enormously.\n\n' + (sign || 'Kind regards,') + '\n' + (typeof agentName === 'function' ? agentName() : 'Agent Bungo') + ' \u2014 IT Service Desk';
    }
    return '**Client Email \u2014 SLA Hold**\n\nDear Colleague,\n\nThank you for your patience whilst we continue to investigate. Your issue remains under active investigation and has not been forgotten. Our next update is due by ' + due + ', or sooner if the situation changes.\n\nIf anything changes on your side in the meantime \u2014 new error messages, successful steps, or a change in impact \u2014 please reply and it will be attached to the ticket immediately.\n\n' + (sign || 'Kind regards,') + '\n' + (typeof agentName === 'function' ? agentName() : 'Agent Bungo') + ' \u2014 IT Service Desk';
  }

  function examReply(arg) {
    var bank = (typeof EXAM_BANK !== 'undefined') ? EXAM_BANK : [];
    if (!bank.length) return '**Exam:** question bank not loaded.';
    if (examPending) {
      var pick = { a: 0, b: 1, c: 2, d: 3 }[String(arg || '').toLowerCase()];
      if (pick === undefined) return '**Exam:** answer with `/exam a`, `/exam b`, `/exam c` or `/exam d`.';
      var pq = examPending;
      examPending = null;
      var ok = pick === pq.a;
      return '**Exam ' + (pq.lv === 5 ? 'AI/DL' : 'L' + pq.lv) + ' \u2014 ' + (ok ? 'Correct! \u2713' : 'Not quite \u2717') + '**\n\n' + pq.q + '\n\n' + (ok ? '' : 'Correct answer: ' + String.fromCharCode(65 + pq.a) + '. ' + pq.o[pq.a] + '\n\n') + '**Why:** ' + pq.why + '\n\nRun `/exam ' + (pq.lv === 5 ? 'AI' : 'L' + pq.lv) + '` for the next question.';
    }
    var tier = tierFilter(arg);
    var pool = bank.filter(function (q) { return !tier || q.lv === tier; });
    if (!pool.length) return '**Exam:** no questions for that tier. Use L1, L2, L3, L4 or AI.';
    var q = pool[Math.floor(Math.random() * pool.length)];
    examPending = q;
    var out = '**Exam ' + (q.lv === 5 ? 'AI/DL' : 'L' + q.lv) + ' question** \u2014 answer with `/exam a`, `/exam b`, `/exam c` or `/exam d`:\n\n' + q.q + '\n';
    q.o.forEach(function (o, i) { out += String.fromCharCode(65 + i) + '. ' + o + '\n'; });
    return out;
  }

  function explainReply(term) {
    var key = String(term || '').toLowerCase().trim();
    if (!key) return '**Explain:** give me a term, e.g. `/explain dns` or `/explain transformer`.';
    var keys = Object.keys(EXPLAIN);
    for (var i = 0; i < keys.length; i++) {
      if (key === keys[i] || key.indexOf(keys[i]) !== -1 || keys[i].indexOf(key) !== -1) return '**' + keys[i].toUpperCase() + ' \u2014 explained simply**\n\n' + EXPLAIN[keys[i]];
    }
    if (typeof offlineChat === 'function') return '**' + key + '**\n\n' + offlineChat(key);
    return '**' + key + '** \u2014 no entry yet; try `/triage <issue>` for hands-on guidance.';
  }

  function macrosReply() {
    var m = getMacrosSafe();
    if (!m.length) return '**Macros vault:** empty. Save your repeat CLI commands and fix sequences in the L2 Toolkit \u2192 Macros Vault \u2014 they survive refreshes and can be exported as JSON.';
    var out = '**Saved fixes (' + m.length + ') from the macros vault:**\n';
    m.slice(0, 12).forEach(function (mac) {
      var title = mac.title || mac.name || 'Untitled';
      var body = mac.body || mac.content || mac.text || '';
      out += '\n\u2022 **' + title + '**' + (body ? ' \u2014 ' + String(body).slice(0, 120) : '');
    });
    return out;
  }

  window.workscaveSlashRun = function (raw) {
    var q = String(raw || '').trim();
    if (!q) return true;
    var sp = q.indexOf(' ');
    var cmd = (sp === -1 ? q : q.slice(0, sp)).toLowerCase();
    var rest = sp === -1 ? '' : q.slice(sp + 1).trim();
    switch (cmd) {
      case '/help': reply(helpText()); buildCmdBar(COMMANDS); return true;
      case '/triage': reply(rest ? triageReply(rest) : '**Triage:** give me an issue, e.g. `/triage VPN error 809 from home office`.'); return true;
      case '/cli': reply(cliReply(rest)); return true;
      case '/escalate': reply(escalateReply()); return true;
      case '/email': reply(emailReply(String(rest).trim() || '2')); return true;
      case '/exam': reply(examReply(rest)); return true;
      case '/explain': reply(explainReply(rest)); return true;
      case '/macros': reply(macrosReply()); return true;
      default: reply('Unknown command `' + cmd + '` \u2014 type `/help` for the full menu.'); return true;
    }
  };

  window.workscaveSlashAutocomplete = function () {
    var input = document.getElementById('chat-input');
    if (!input) return;
    var pop = document.getElementById('chat-slash-pop');
    if (!input.value || input.value.charAt(0) !== '/') {
      if (pop) pop.remove();
      return;
    }
    var typed = input.value.toLowerCase();
    var matches = COMMANDS.filter(function (c) { return c.cmd.indexOf(typed.replace(/\s.*$/, '')) === 0 || c.cmd === typed; });
    if (!matches.length) { if (pop) pop.remove(); return; }
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'chat-slash-pop';
      pop.style.cssText = 'position:absolute;bottom:100%;left:8px;right:8px;margin-bottom:6px;background:#0d1209;border:1px solid #4a4024;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,0.6);z-index:60;overflow:hidden;';
      input.parentNode.style.position = 'relative';
      input.parentNode.appendChild(pop);
    }
    pop.innerHTML = matches.map(function (c) {
      return '<div class="slash-pop-item" data-cmd="' + c.cmd + '" style="display:flex;align-items:center;gap:8px;padding:7px 10px;cursor:pointer;border-bottom:1px solid #1d2717;" onmouseover="this.style.background=\'#241a33\'" onmouseout="this.style.background=\'transparent\'">' +
        '<b style="font:11px Consolas,monospace;color:#e3c987;">' + esc(c.cmd) + '</b>' +
        '<span style="font-size:10px;color:#94a3b8;">' + esc(c.args) + '</span>' +
        '<span style="margin-left:auto;font-size:10px;color:#64748b;">' + esc(c.desc) + '</span></div>';
    }).join('');
    pop.querySelectorAll('.slash-pop-item').forEach(function (item) {
      item.addEventListener('mousedown', function (e) {
        e.preventDefault();
        input.value = item.getAttribute('data-cmd') + ' ';
        input.focus();
        if (pop) pop.remove();
      });
    });
  };

  function init() {
    var input = document.getElementById('chat-input');
    if (!input) return;
    input.addEventListener('input', window.workscaveSlashAutocomplete);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { var pop = document.getElementById('chat-slash-pop'); if (pop) pop.remove(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
