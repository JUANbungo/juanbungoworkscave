'use strict';

/*
 * kb.ts — static knowledge data for the triage workspace.
 * Knowledge base entries, severity rules, tool catalogue, visual-guide maps,
 * command explainer phrases, presets, changelog and academy content.
 * Types describe the shapes consumed by triage.ts and router.ts.
 */

interface SevRule {
  label: string;
  short: string;
  responseMins: number;
  updateMins: number | null;
  cls: string;
  nbd: boolean;
}

interface KBEntry {
  id: string;
  platform: string;
  root: string;
  match: string[];
  title: string;
  estimate: string;
  l1: string[];
  planb: string[];
  escalation: string;
  dataToGather: string;
  tools: string[];
  cli?: string[];
}

interface ToolkitTool {
  id: string;
  name: string;
  desc: string;
  cmds: string[];
}

interface ToolkitCategory {
  name: string;
  tools: ToolkitTool[];
}

interface GuideKeyword {
  re: RegExp;
  key: string;
}

interface CommandExplain {
  key: string;
  phrase: string;
  plain: string;
}

interface ItsmaMeta {
  [key: string]: { fn: (d: unknown) => string; hint: string };
}

interface Preset {
  sev: number;
  platform: string;
  text: string;
}

interface Lesson {
  id: string;
  lv: number;
  title: string;
  mins: number;
  sum: string;
  steps: string[];
  pit: string[];
  tip: string;
}

interface ExamQuestion {
  lv: number;
  q: string;
  o: string[];
  a: number;
  why: string;
}

interface Scenario {
  id: string;
  title: string;
  sev: string;
  brief: string;
  steps: { msg: string; opts: { t: string; ok: boolean; fb: string }[] }[];
  debrief: string;
}

var SEV_RULES: Record<string, SevRule> = {
  1: { label:'Sev 1 — Critical / Outage', short:'Sev 1', responseMins:15, updateMins:60, cls:'bg-red-600 text-white', nbd:false },
  2: { label:'Sev 2 — High / Major Degradation', short:'Sev 2', responseMins:30, updateMins:120, cls:'bg-orange-500 text-slate-950', nbd:false },
  3: { label:'Sev 3 — Normal / Single User Issue', short:'Sev 3', responseMins:120, updateMins:240, cls:'bg-amber-400 text-slate-950', nbd:false },
  4: { label:'Sev 4 — Low / Service Request', short:'Sev 4', responseMins:240, updateMins:null, cls:'bg-sky-600 text-white', nbd:true }
};

var TOOLKIT: Record<string, ToolkitCategory> = {
  gws: { name:'Google Workspace (Admin & User Suite)', tools:[
    { id:'gws-admin', name:'Google Admin Console', desc:'User suspension/password reset, 2-Step Verification / MFA recovery, group permissions, Chrome Enterprise policies', cmds:['gam info user <email>  # if GAM is installed'] },
    { id:'gws-gmail', name:'Gmail Routing & Header Analyzer', desc:'Trace delayed/blocked mail, SPF/DKIM/DMARC failures', cmds:[] },
    { id:'gws-drive', name:'Google Drive Sharing / Permissions Audit', desc:'Audit external shares and access rights', cmds:[] },
    { id:'gws-meet', name:'Google Meet / Calendar Sync Diagnostics', desc:'Meeting room double-booking, calendar sync failures', cmds:[] }
  ]},
  remote: { name:'Remote Access', tools:[
    { id:'rdp', name:'RDP', desc:'Native Windows remote desktop (needs VPN/network line of sight)', cmds:['mstsc /v:<hostname>.corp.local'] },
    { id:'teamviewer', name:'TeamViewer', desc:'Cross-network remote control, client joins with session ID', cmds:[] },
    { id:'anydesk', name:'AnyDesk', desc:'Lightweight remote control, client joins with 9-digit address', cmds:[] },
    { id:'splashtop', name:'Splashtop', desc:'Managed remote access with session recording', cmds:[] }
  ]},
  itsm: { name:'Ticketing & ITSM', tools:[
    { id:'servicenow', name:'ServiceNow', desc:'Incident tracking, work notes, SLA timers (synced with Work-Note tabs)', cmds:[] },
    { id:'jsm', name:'Jira Service Desk (JSM)', desc:'Internal comments, L2 sub-tasks (synced with Work-Note tabs)', cmds:[] },
    { id:'freshservice', name:'Freshservice', desc:'Private notes, impact/urgency matrix (synced with Work-Note tabs)', cmds:[] },
    { id:'zendesk', name:'Zendesk', desc:'Internal notes on agent timeline (synced with Work-Note tabs)', cmds:[] }
  ]},
  sys: { name:'System & OS Diagnostics', tools:[
    { id:'eventviewer', name:'Event Viewer', desc:'Application/System logs around the incident window', cmds:['wevtutil qe System /c:20 /f:text /rd:true','Get-WinEvent -LogName Application -MaxEvents 20'] },
    { id:'taskmgr', name:'Task Manager', desc:'CPU/RAM/disk hogs, hung processes', cmds:['tasklist /v','qprocess'] },
    { id:'powershell', name:'PowerShell', desc:'One-click copyable diagnostic commands', cmds:['Get-WinEvent -LogName System -MaxEvents 30 | Format-Table TimeCreated,Id,LevelDisplayName,Message -AutoSize','sfc /scannow','gpupdate /force','Get-Service | Where-Object {$_.Status -ne "Running"} | Select-Object Name,DisplayName'] },
    { id:'sysinternals', name:'Sysinternals Suite', desc:'Process Explorer (handles), Autoruns (startup), ProcMon (file/registry tracing)', cmds:['procexp64','autoruns64','procmon64 /Quiet /Minimized'] }
  ]},
  net: { name:'Network Troubleshooting', tools:[
    { id:'wireshark', name:'Wireshark', desc:'Packet capture for dropped sessions, retransmits, TLS failures', cmds:['wireshark -i "Ethernet" -k   (then filter: tcp.analysis.retransmission)'] },
    { id:'ping', name:'ping', desc:'Basic reachability and latency', cmds:['ping -t 8.8.8.8'] },
    { id:'tracert', name:'tracert / traceroute', desc:'Path and hop latency to the destination', cmds:['tracert 8.8.8.8'] },
    { id:'nslookup', name:'nslookup', desc:'DNS resolution checks', cmds:['nslookup portal.corp.local'] },
    { id:'netstat', name:'netstat', desc:'Open ports and active connections', cmds:['netstat -ano | findstr ESTABLISHED'] }
  ]},
  hw: { name:'Hardware & Health Checks', tools:[
    { id:'hwmonitor', name:'HWMonitor', desc:'Thermals, voltages, fan speeds', cmds:[] },
    { id:'memtest86', name:'MemTest86', desc:'RAM diagnostics — boot from USB, 4+ passes overnight', cmds:[] },
    { id:'crystaldiskinfo', name:'CrystalDiskInfo', desc:'SSD/HDD SMART health, reallocated sectors, wear level', cmds:['wmic diskdrive get model,status'] }
  ]},
  identity: { name:'Identity & Deployment', tools:[
    { id:'ad', name:'Active Directory', desc:'AD Users & Computers: account unlock, password reset, GPO results', cmds:['gpresult /r'] },
    { id:'intune', name:'Microsoft Intune', desc:'MDM device sync / compliance state, remote actions', cmds:[] },
    { id:'sccm', name:'SCCM (ConfigMgr)', desc:'Client health, package deployment status', cmds:[] },
    { id:'pdq', name:'PDQ Deploy', desc:'Silent package / patch deployment to the affected machine', cmds:[] }
  ]},
  code: { name:'Scripting & Native Tools (C++ / Python)', tools:[
    { id:'logscan-cpp', name:'logscan (C++ log triage)', desc:'Dependency-free C++17 tool — error patterns, severities and a verdict in seconds (repo: cpp/)', cmds:['cmake -S cpp -B cpp/build && cmake --build cpp/build','./cpp/build/logscan data/logs/sample_system.log','./cpp/build/logscan C:/Windows/System32/winevt/Logs/System.evtx  # or any text log export'] },
    { id:'python-net', name:'Python network one-liners', desc:'Instant reachability, DNS and HTTP checks from any machine with Python 3 — no dependencies', cmds:['python3 -c "import socket; print(socket.gethostbyname(\'portal.corp.local\'))"','python3 -c "import urllib.request; print(urllib.request.urlopen(\'https://portal.corp.local\', timeout=5).status)"','python3 -m http.server 8000  # temp file share on :8000 for screenshots/logs'] },
    { id:'python-log', name:'Python log triage', desc:'Count ERROR/WARN/CRITICAL patterns and tail failing lines from any log file', cmds:['python3 -c "import sys,collections,re; c=collections.Counter(re.findall(r\'(ERROR|WARN|CRITICAL)\', open(sys.argv[1], errors=\'ignore\').read())); [print(k, v) for k, v in c.items()]" data/logs/sample_system.log','python3 -c "import sys; ls=[l.rstrip() for l in open(sys.argv[1], errors=\'ignore\') if \'ERROR\' in l]; print(\'\\n\'.join(ls[-20:]))" /var/log/syslog'] },
    { id:'python-kb', name:'itsupport_kit (Python CLI)', desc:'Built-in solution knowledge base, ticket triage, runbooks and read-only healthcheck (repo: automation/)', cmds:['cd automation && python -m itsupport_kit kb search <keywords>','python -m itsupport_kit kb show PRN-001','python -m itsupport_kit triage','python -m itsupport_kit healthcheck'] }
  ]}
};

var KB: KBEntry[] = [
  { id:'vpn', platform:'vpn', root:'VPN client cannot establish a tunnel \u2014 typically blocked by NAT/firewall (error 809), an unreachable gateway, expired credentials or a failed MFA prompt.', match:['vpn', 'error 809', 'tunnel', 'forticlient', 'globalprotect', 'anyconnect', 'cannot connect remotely', 'remote access failed', 'vpn will not connect', 'remote access', 'work from home', 'cisco', 'ssl vpn', 'timeout',
      '809', '619', '720', '789', 'split tunnel', 'cisco'],
    title:'VPN connection failure', estimate:'quick',
    l1:[
      'Confirm the exact error code and whether the connection fails before or after credentials are entered.',
      'Check basic connectivity: can the user reach any website (WiFi/LAN working) whilst the VPN fails?',
      'Restart the VPN client and retry; on Windows, run the client as administrator once.',
      'Check the adapter: "ipconfig /all" — look for a virtual adapter with an IP after connecting.',
      'Try an alternative network (mobile hotspot) to isolate the corporate firewall/home router.',
      'Verify the user account is not locked and that the MFA push arrives during the attempt.'
    ],
    planb:[
      'Reinstall or repair the VPN client, then install the latest version from the software portal.',
      'Switch the client protocol to the TCP fallback option as per the vendor guide.',
      'If error 809 (NAT/firewall blocking), ask the user to try from a different network and collect "tracert" to the VPN gateway.',
      'Ask the user for screenshots of the error and the client log file (e.g. %ProgramData%\\<vendor>\\logs).'
    ],
    escalation:'Escalate to L2/Network if the VPN gateway itself is unreachable from multiple users or if logs show authentication-server timeouts.',
    dataToGather:'Client version, OS build, exact error code, client log file, tracert to the VPN gateway, time of last successful connection (CET).',
    tools:['ping','tracert','nslookup','powershell','eventviewer','anydesk','teamviewer'] },
  { id:'mfa', platform:'identity', root:'MFA factor mismatch \u2014 the authenticator was re-enrolled or the device replaced, so tokens no longer match the identity-provider registration.', match:['mfa', '2fa', 'two factor', '2-step', 'verification code', 'authenticator', 'locked out', 'account lockout', 'otp', 'authenticator app', 'new phone', 'lost my phone', 'code not arriving', 'verification failed', 'approval prompt', 'otp code',
      'lockout', 'entra', 'sso', 'token', 'credential', 'login'],
    title:'MFA / 2-Step Verification failure or account lockout', estimate:'quick',
    l1:[
      'Confirm the account status in the directory (disabled, locked, expired password) before touching MFA.',
      'Ask whether the authenticator app was changed, the phone replaced, or the number changed recently.',
      'Have the user try "I cannot use my authenticator" / backup codes, or retry the push approval with airplane mode off.',
      'Check for time-skew issues on TOTP codes (phone clock set to automatic/network time).',
      'If the account is locked, unlock it and reset the sign-in counter; confirm sign-in works on a trusted device.'
    ],
    planb:[
      'Re-register the MFA factors for the user from the admin console (identity provider admin side).',
      'Issue a temporary access pass / one-time bypass code where policy allows, and force re-enrolment at next sign-in.',
      'Collect screenshots of the exact failure and the user recent sign-in activity if the admin portal shows it.'
    ],
    escalation:'Escalate to L2/IAM if re-registration fails, if sign-in logs show suspicious activity, or if the tenant policy blocks temporary access.',
    dataToGather:'Username/UPN, exact error message, time of failures (CET), whether the phone/number changed, admin-console sign-in log excerpt.',
    tools:['gws-admin','ad','intune','servicenow'] },
  { id:'password', platform:'identity', root:'Credential failure \u2014 an expired password, stale cached credentials, or an account lockout from repeated failed attempts.', match:['password', 'forgot my password', 'reset password', 'expired password', 'cannot login', 'sign in failed', 'forgot password', 'incorrect password', 'account locked', 'login failed', 'wrong password',
      'lockout', 'entra', 'sso', 'token', 'credential', 'login'],
    title:'Password reset / sign-in failure', estimate:'quick',
    l1:[
      'Verify the caller identity per the verification standard before any change.',
      'Check whether the password has expired or the account is disabled in the directory.',
      'Perform the reset in the admin console / AD Users & Computers, and set "user must change at next logon" if policy requires.',
      'Confirm Caps Lock / keyboard layout and that the user is using the correct UPN format.',
      'Have the user sign in and confirm cached credentials (mapped drives, email) refresh.'
    ],
    planb:[
      'If sign-in still fails after reset, unlock the account and clear the bad-PWD counters.',
      'On Windows with a domain account offline, connect via VPN first so the new credentials can be validated.',
      'Collect the exact error text and, if available, the directory event (event ID 4625) around the attempt.'
    ],
    escalation:'Escalate to L2/IAM if the account repeatedly locks (possible stale credential saved somewhere) or identity sync errors appear.',
    dataToGather:'UPN, verification details, error text, times of failed attempts (CET), devices still using the old password.',
    tools:['ad','gws-admin','servicenow'] },
  { id:'slow', platform:'windows', root:'Resource exhaustion or software bloat \u2014 disk/CPU saturation, startup bloat, pending updates or failing drive health.', match:['slow', 'running slow', 'lag', 'performance', 'frozen', 'hang', 'not responding', 'crawling', 'very slow', 'takes forever', 'laggy', 'frozen', 'stuck', 'hang', 'running slow',
      'frozen', '100 cpu', 'disk', 'boot', 'startup', 'windows update', 'restart'],
    title:'Slow machine / performance degradation', estimate:'extended',
    l1:[
      'Open Task Manager and sort by CPU, memory and disk — identify the top process.',
      'Check free disk space (aim for more than 15% free on the system drive).',
      'Reboot if uptime is long; after reboot, re-check Task Manager before opening anything else.',
      'Run Windows Update and check for a pending reboot; run "gpupdate /force" if policy changes were recent.',
      'Check Event Viewer (System) for disk errors (event IDs 7, 153) and WHEA warnings.'
    ],
    planb:[
      'Run "sfc /scannow" and "DISM /Online /Cleanup-Image /RestoreHealth" for system-file integrity.',
      'Use Process Explorer to inspect the top process; use Autoruns to disable junk startup entries.',
      'Check SMART health with CrystalDiskInfo and thermals with HWMonitor if hardware degradation is suspected.',
      'Collect a Process Monitor trace of the first two minutes after logon if the slowness occurs at logon.'
    ],
    escalation:'Escalate to L2/Endpoint if disk SMART shows warnings, thermals are excessive, or a runaway process cannot be identified.',
    dataToGather:'Top processes screenshot, disk free space, SMART status, relevant Event Viewer entries, uptime.',
    tools:['taskmgr','powershell','sysinternals','eventviewer','crystaldiskinfo','hwmonitor','anydesk','teamviewer'] },
  { id:'bsod', platform:'windows', root:'Faulty driver or failing hardware \u2014 a stop code raised by a device driver, memory fault or disk error.', match:['bsod', 'blue screen', 'stop code', 'unexpected reboot', 'kernel power', 'blue screen of death', 'restarts by itself', 'randomly restarts', 'critical process died', 'whea', 'page fault', 'reboot loop', 'shut down unexpectedly',
      'crash', 'restart'],
    title:'Blue Screen of Death (BSOD) / unexpected reboot', estimate:'extended',
    l1:[
      'Record the stop code and the affected driver or module shown on screen or in the dump.',
      'Check Event Viewer (System) for BugCheck event 1001 and the minidump path.',
      'Check Windows Update history and recently installed drivers; roll back the most recent driver if the timing matches.',
      'Run "sfc /scannow" and a memory diagnostic if RAM is suspected.',
      'Check disk health (SMART) and cable connections.'
    ],
    planb:[
      'Boot into Safe Mode to confirm whether the fault disappears outside the normal driver set.',
      'Analyse the minidump with WinDbg ("!analyze -v") if comfortable, otherwise attach the dump for L2.',
      'Run MemTest86 overnight (4+ passes) if the stop code implicates memory.',
      'Use Driver Verifier only under L2 guidance.'
    ],
    escalation:'Escalate to L2/Endpoint for recurring BSODs, dump analysis, or hardware faults — do not keep re-imaging a machine that BSODs.',
    dataToGather:'Stop code, minidump file, recent driver/Windows updates, SMART and RAM test results.',
    tools:['eventviewer','powershell','sysinternals','memtest86','crystaldiskinfo','logscan-cpp','python-log'] },
  { id:'network', platform:'vpn', root:'Local connectivity or name-resolution failure \u2014 WiFi/LAN link down, a DHCP mis-lease (169.254 APIPA) or DNS not resolving.', match:['no internet', 'wifi', 'wifi', 'network down', 'cannot browse', 'dns', 'limited connectivity', 'ethernet', 'websites will not open', 'internet not working', 'cannot connect to wifi', 'wifi keeps disconnect', 'wifi drops', 'slow internet', 'dns error', 'no network', 'no connection', 'router', 'modem', 'ip address',
      'dhcp', 'ipconfig', 'packet loss', '169.254', 'lan', 'ping', 'slow network'],
    title:'No internet / network connectivity', estimate:'quick',
    l1:[
      'Check the physical/virtual link: is the adapter up, correct Wi-Fi SSID, cable seated?',
      'Run "ipconfig /all" — check for an APIPA address (169.254.x.x) or a missing gateway/DNS.',
      '"ping 8.8.8.8" then "ping google.com" to separate IP vs DNS problems.',
      '"nslookup portal.corp.local" against the internal DNS; "ipconfig /flushdns" and retry.',
      '"ipconfig /renew" if DHCP failed; confirm whether other users are affected or not.'
    ],
    planb:[
      'Reset the stack: "netsh winsock reset", "netsh int ip reset", then reboot.',
      'Set a known-good static DNS temporarily to isolate a DHCP/DNS fault.',
      '"tracert 8.8.8.8" to find the failing hop and capture with Wireshark if packets vanish mid-path.'
    ],
    escalation:'Escalate to L2/Network if a whole site or floor is affected, the gateway is unreachable, or tracert shows an infrastructure hop dropping.',
    dataToGather:'ipconfig /all output, ping/tracert results, whether one user or many, switch/Wi-Fi AP details.',
    tools:['ping','tracert','nslookup','netstat','wireshark','powershell','python-net'] },
  { id:'printer', platform:'hardware', root:'Print spooler or driver fault \u2014 a stuck queue, offline port or corrupted driver after an update; docks and external monitors follow the same driver path.', match:['printer', 'print', 'printing', 'spooler', 'offline printer', 'print queue', 'wont print', 'cannot print', 'not printing', 'print job stuck', 'jam', 'toner',
      'scanner', 'paper jam', 'dock', 'docking', 'monitor', 'second screen', 'dual screen', 'usb', 'queue'],
    title:'Printer offline / jobs not printing', estimate:'quick',
    l1:[
      'Check the Print Spooler service: "sc query spooler"; start it if stopped ("net start spooler").',
      'Check the printer status — offline or "Use Printer Offline" ticked? Clear the flag and set the printer online.',
      'Clear stuck jobs ("printer clearqueue" equivalent), then send a test page.',
      'Ping the print server / printer IP to confirm network reachability.',
      'Confirm the driver queue on the server (L2 can check the server-side queue if the local queue is clean).'
    ],
    planb:[
      'Remove and re-add the printer with the current driver from the print server.',
      'Delete the spool files in %systemroot%\\System32\\spool\\PRINTERS with the spooler stopped.',
      'Test with a second printer/driver to isolate driver vs queue vs device.'
    ],
    escalation:'Escalate to L2/Print team if the print server itself is down for everyone or a driver keeps crashing the spooler.',
    dataToGather:'Printer name/IP, spooler state, queue screenshot, ping result to the device.',
    tools:['powershell','eventviewer','anydesk','teamviewer'] },
  { id:'outlook', platform:'m365', root:'Client-side profile or sync fault \u2014 corrupted OST, broken AutoDiscover or stale cached credentials (working webmail confirms the mailbox itself is healthy).', match:['outlook', 'email not syncing', 'cannot send email', 'mailbox', 'teams', 'exchange', 'disconnected', 'owa', 'email down', 'cannot receive email', 'not sending', 'inbox not updating', 'teams not working', 'teams meeting', 'teams audio', 'mailbox full', 'search not working',
      'ost', 'pst', 'not syncing', 'autodiscover', 'shared mailbox', 'bounce', 'calendar', 'email'],
    title:'Outlook / Microsoft 365 mail & Teams sync failure', estimate:'quick',
    l1:[
      'Confirm the Outlook status bar: "Trying to connect" / "Disconnected"? Check OWA in a browser to isolate client vs service.',
      'Check for a password/MFA prompt hidden behind a window; sign in once fully.',
      'Quit Outlook and rename %localappdata%\\Microsoft\\Outlook\\.ost (it rebuilds safely), then restart Outlook.',
      'Disable recently added add-ins first; run "sfc /scannow" only if profile corruption is suspected.',
      'Create a fresh Outlook profile if the OST rebuild does not help.'
    ],
    planb:[
      'Run the Microsoft Support and Recovery Assistant (SaRA) for the affected mailbox.',
      'Collect a message trace / full mail headers for delayed or bounced mail.',
      'For Teams: sign out, clear the %appdata%\\Microsoft\\Teams cache, sign back in.'
    ],
    escalation:'Escalate to L2/Messaging if the message trace shows service-side routing failures, tenant-wide impact, or license/attribute sync errors.',
    dataToGather:'Affected mailbox/UPN, exact error text, OST/profile steps tried, message trace or full mail headers.',
    tools:['powershell','eventviewer','gws-gmail','anydesk','teamviewer'] },
  { id:'crash', platform:'windows', root:'Application-level fault \u2014 corrupted installation, an incompatible add-in or a faulting module after an update.', match:['application crash', 'app crash', 'software crash', 'stops working', 'closes unexpectedly', 'faulting module', 'closes by itself', 'force close', 'stopped working', 'application error', 'when i open'],
    title:'Application crash / software failure', estimate:'extended',
    l1:[
      'Note the exact error text and the faulting module from Event Viewer (Application log, Event ID 1000).',
      'Reproduce once, then check the vendor known-issues page for the version in use.',
      'Update or repair the application (repair install first, full reinstall second).',
      'Rename or reset the app config/cache folder to rule out user-profile corruption.',
      'Test with a second Windows user profile to isolate profile vs machine.'
    ],
    planb:[
      'Use ProcMon during launch and capture the last operations before the crash.',
      'Check .NET / VC++ runtime versions; repair them if the faulting module points there.',
      'Collect the WER report and the app own log file.'
    ],
    escalation:'Escalate to L2/Applications with the WER report, ProcMon trace and app logs if a clean profile and repair do not resolve it.',
    dataToGather:'App version, Event Viewer 1000/1026 entries, ProcMon trace, crash frequency and trigger.',
    tools:['eventviewer','sysinternals','powershell','anydesk','teamviewer','logscan-cpp','python-log'] },
  { id:'mac', platform:'windows', root:'macOS connectivity or keychain/account configuration fault rather than a server-side outage.', match:['mac', 'macos', 'macbook', 'finder', 'keychain', 'cannot connect on mac', 'imac', 'safari', 'apple'],
    title:'macOS connectivity / account issue', estimate:'quick',
    l1:[
      'Confirm the macOS version and whether the issue follows an OS update.',
      'Network: System Settings → Wi-Fi/Ethernet; run "ping 8.8.8.8" and a DNS lookup in Terminal.',
      'Keychain: reset the affected password entries in Keychain Access after any password change.',
      'Restart and re-test; check for pending updates.',
      'Create a second admin user to isolate profile corruption.'
    ],
    planb:[
      'Rebuild the network configuration (remove and re-add the service in Network settings).',
      'Remove and re-add the corporate account/profile (MDM) — check the Intune compliance state.',
      'Collect a sysdiagnose if a system component is failing.'
    ],
    escalation:'Escalate to L2/Endpoint for MDM enrolment failures or persistent profile issues; include a sysdiagnose.',
    dataToGather:'macOS version, ping/DNS results, MDM compliance status, steps already tried.',
    tools:['ping','nslookup','intune','teamviewer','anydesk'] },
  { id:'gws', platform:'m365', root:'Google Workspace account, sharing-permission or client cache fault rather than a service outage.', match:['gmail', 'google workspace', 'google admin', 'drive sharing', 'google meet', 'google calendar', 'gsuite', 'google drive', 'shared drive', 'calendar not syncing', 'google account'],
    title:'Google Workspace issue (Gmail / Drive / Calendar / Meet)', estimate:'quick',
    l1:[
      'Identify the exact service affected (Gmail, Drive, Calendar, Meet) and whether it is one user or many.',
      'Check the Google Workspace Status Dashboard for a live incident.',
      'Gmail: inspect "Show original" headers — SPF/DKIM/DMARC results and routing delays; save the full header.',
      'Drive: audit the sharing settings of the affected file/folder (link vs named people, external sharing flag).',
      'Calendar/Meet: confirm room resource conflicts and calendar sync in the client.'
    ],
    planb:[
      'Admin Console: check the user account state, group membership and routing rules (content/compliance routing).',
      'Re-send with full headers attached for the mail team; test delivery to an external mailbox.',
      'For Drive permissions, restore previous sharing via the file activity log.'
    ],
    escalation:'Escalate to L2/Workspace Admin for routing rule changes, domain-wide DMARC actions, or admin-console policy faults.',
    dataToGather:'Full Gmail headers, affected user(s), file/folder links, Workspace status page state, times in CET.',
    tools:['gws-admin','gws-gmail','gws-drive','gws-meet','jsm'] },
  { id:'hw', platform:'hardware', root:'Physical component failure \u2014 battery/charger, thermals, storage SMART warnings or loose peripheral connections.', match:['hardware', 'laptop', 'battery', 'overheating', 'fan noise', 'disk failure', 'clicking noise', 'no display', 'screen flicker', 'ram', 'wont turn on', 'no power', 'fan loud', 'battery not charging', 'no signal', 'keyboard not working', 'mouse not working', 'usb not working', 'hard drive', 'wont start',
      'not charging', 'charger', 'fan', 'keyboard', 'trackpad', 'black screen', 'ssd'],
    title:'Hardware fault (power / thermal / disk / display)', estimate:'extended',
    l1:[
      'Characterise the fault: power-on? POST beeps? display? battery? noise?',
      'Power drain: disconnect the charger, hold the power button for 30 seconds, reconnect (hard reset for laptops).',
      'Check thermals and fan behaviour with HWMonitor; clean the vents if overheating.',
      'Check disk SMART with CrystalDiskInfo; run "wmic diskdrive get model,status".',
      'Reseat or swap peripherals and test with an external display to rule out panel vs GPU.'
    ],
    planb:[
      'Run MemTest86 overnight if crashes point to RAM.',
      'Collect a HWMonitor log across a normal working session for the vendor/RMA case.',
      'Check the warranty status and prepare the RMA data before dispatch.'
    ],
    escalation:'Escalate to L2/Hardware for physical repair or RMA — do not open the chassis unless certified.',
    dataToGather:'Model/serial, SMART status, thermal log, exact fault behaviour, warranty status.',
    tools:['hwmonitor','memtest86','crystaldiskinfo','jsm'] },
  { id:'teams', platform:'m365', root:'Teams client cache or audio-device fault \u2014 stale cache, the wrong default device or a driver conflict after an update.',
    match:['teams', 'zoom', 'mic', 'microphone', 'camera', 'webcam', 'audio', 'headset', 'speaker', 'screen share', 'call drop', 'no sound', 'video call', 'meeting audio'],
    title:'Teams / Zoom audio, video & screen-share failure', estimate:'quick',
    l1:[
      'Check the correct device is selected in Teams/Zoom settings (microphone, speaker and camera) and that it is not muted at the OS level.',
      'Quit Teams completely (right-click the tray icon and quit, not just close) and reopen it.',
      'Test the device in Windows Sound settings (mic level moves when speaking; camera preview works).',
      'Close other apps holding the camera or audio (browser tabs, Zoom, Skype) and retest.',
      'Update the audio/camera driver via Device Manager, then retest the call.'
    ],
    planb:[
      'Clear the Teams cache: quit Teams, delete %appdata%\\Microsoft\\Teams (classic) or %localappdata%\\Packages\\MSTeams_8wekyb3d8bbwe (new client), then sign in again.',
      'Reinstall the desktop client from the software portal.',
      'Test in the browser client (teams.microsoft.com) to isolate desktop app vs device.',
      'Collect the client version and a screenshot of Device Manager audio/camera entries for L2.'
    ],
    escalation:'Escalate to L2/Endpoint if the device fails system-wide (not just in Teams) or after a cache clear and reinstall do not resolve it.',
    dataToGather:'Client version, device manager status, Teams/Zoom logs (%appdata%\\Microsoft\\Teams\\logs), test results in browser client.',
    tools:['taskmgr','powershell','eventviewer','anydesk','teamviewer'] },
  { id:'mobile', platform:'mobile', root:'Device enrollment or OS-level fault \u2014 MDM sync pending, Company Portal de-enrollment or an OTA update breaking certificate/access.',
    match:['phone', 'mobile', 'iphone', 'ios', 'android', 'intune', 'company portal', 'mdm', 'latest update', 'ota', 'firmware', 'apn', 'tablet'],
    title:'Mobile device (iOS/Android) & MDM enrollment issue', estimate:'extended',
    l1:[
      'Confirm the device is enrolled: open Company Portal and check the device shows as compliant and synced recently.',
      'Trigger a manual sync (Company Portal > device > Sync) and check Wi-Fi/cellular data is working.',
      'Confirm the OS version is within company policy (not a beta or older-than-minimum build).',
      'Ask the user to check date/time is set to automatic and battery optimisation is not killing the portal app.',
      'For mail/profile issues: remove and re-add the work account from the device settings, then resync.'
    ],
    planb:[
      'From the MDM console (Intune), check the device record: last check-in, compliance state and pending policy.',
      'Retire/wipe-then-re-enroll the work profile if the portal shows persistent sync errors.',
      'Check whether an OTA update coincided with the failure and whether other users on the same build are affected.',
      'Collect the device model, OS build, Company Portal diagnostics/log export for L2.'
    ],
    escalation:'Escalate to L2/Endpoint Management if the device will not check in to MDM for over 24 hours or re-enrollment fails.',
    dataToGather:'Device model, OS build, Company Portal diagnostics, last MDM check-in time, compliance errors.',
    tools:['intune','anydesk'] },
  { id:'software', platform:'windows', root:'Installation or licensing fault \u2014 a failed installer, an expired/unsynced license token, or browser cache/cookie corruption.',
    match:['install', 'software', 'app', 'license', 'activation', 'office', 'excel', 'word', 'chrome', 'edge', 'cache', 'cookies', '403', '404'],
    title:'Software install, licensing & browser issue', estimate:'quick',
    l1:[
      'Capture the exact error (or 403/404) and confirm whether the app ever worked on this machine.',
      'Check the license/subscription state in the admin portal for that user (assigned, not expired).',
      'For install failures: run the installer as administrator, keep disk usage below 90%, and pause antivirus if it is blocking.',
      'For browser issues: clear cache/cookies for the affected site or test in a private window / another browser.',
      'For Office/activation: sign out and back into the Office app, then run a Quick Repair from Apps & Features.'
    ],
    planb:[
      'Use the deployment tooling (Intune/SCCM/PDQ Deploy) to redeploy a known-good package silently.',
      'Run a full Online Repair, or clean-uninstall and reinstall with the vendor removal tool.',
      'Create a fresh Windows user profile to rule out profile corruption.',
      'Collect installer logs (%temp% for MSI, Setup.exe logs) and a screenshot for L2.'
    ],
    escalation:'Escalate to L2/Endpoint if the package fails deployment on multiple machines or the license backend shows errors.',
    dataToGather:'Exact error/exit code, installer log, app version, license assignment screenshot, machines affected.',
    tools:['pdq','sccm','intune','powershell','taskmgr'] },
  { id:'files', platform:'m365', root:'Sync or permission fault \u2014 OneDrive sync pending, a file locked by another process, or an NTFS/SharePoint permission mismatch.',
    match:['onedrive', 'sharepoint', 'mapped drive', 'network drive', 'folder', 'access denied', 'permission', 'sync pending', 'file locked', 'shared drive'],
    title:'File shares, OneDrive & SharePoint access/sync issue', estimate:'quick',
    l1:[
      'Identify exactly which path fails (local OneDrive folder, mapped drive or SharePoint URL) and the exact error.',
      'Check the OneDrive tray status: paused, signed out, or sync-pending? Resume/sign in and let it settle.',
      'Test access in the browser (SharePoint/OneDrive web) \u2014 if web works, the fault is client-side.',
      'Confirm with the data owner that the user holds the correct permission level on the folder/site.',
      'For file-locked errors: have all users close the file, then rename it with a temp suffix and retest.'
    ],
    planb:[
      'Reset OneDrive (onedrive.exe /reset) and let it resync; warn the user about download time.',
      'Re-map the drive (net use /delete, then re-map with FQDN rather than IP) and check Group Policy preferences.',
      'From the admin side, re-grant site permissions or check the sharing policy/conditional access.',
      'Collect the sync error code (OneDrive activity centre), path and permission screenshot for L2.'
    ],
    escalation:'Escalate to L2/Collaboration if SharePoint permissions look correct but access still fails, or sync errors persist after a OneDrive reset.',
    dataToGather:'Exact path/URL, error text or sync code, permission level, OneDrive version, whether web access works.',
    tools:['gws-drive','powershell','anydesk','teamviewer'] },
  { id:'security', platform:'security', root:'Security control or encryption-state fault \u2014 BitLocker recovery required, Defender blocking access, or a suspected phishing/malware event needing containment.',
    match:['bitlocker', 'recovery key', 'encryption', 'phishing', 'suspicious', 'virus', 'malware', 'defender', 'blocked', 'ransomware'],
    title:'BitLocker, encryption & security incident', estimate:'extended',
    l1:[
      'If BitLocker prompts for a recovery key: verify the device belongs to the user, then retrieve the key from the admin portal (Entra/Intune/AD) and read it out \u2014 never email it.',
      'For suspected phishing: have the user NOT click anything, note the sender/subject, and report it via the report-phishing button.',
      'Run a Microsoft Defender Quick Scan, then a Full Scan if nothing is found.',
      'Check Windows Security / Defender protection history for blocked items and quote the threat name.',
      'If malware is confirmed: disconnect the machine from the network but leave it powered on for forensics.'
    ],
    planb:[
      'Check why BitLocker recovery triggered (BIOS/UEFI change, TPM reset, hardware swap) via dsregcmd /status and the portal device record.',
      'Run an Offline Scan for persistent malware and check startup items (Autoruns) for suspicious entries.',
      'For ransomware indicators, do NOT attempt decryption \u2014 isolate, preserve evidence and invoke the incident process.',
      'Collect Defender detection IDs, dsregcmd /status output and an event timeline for the security team.'
    ],
    escalation:'Escalate suspected malware/ransomware to L2/Security immediately regardless of Sev level; escalate BitLocker to L2 if the key cannot be located or recovery repeats.',
    dataToGather:'Defender detection ID/threat name, dsregcmd /status, screenshot of the prompt, sender details for phishing, isolation status.',
    tools:['eventviewer','powershell','sysinternals','intune'],
    cli:['dsregcmd /status','Get-MpThreatDetection | Select-Object -First 10','manage-bde -status C:','Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-Windows Defender/Operational";StartTime=(Get-Date).AddDays(-1)} -MaxEvents 15'] },
  { id:'macos', platform:'windows', root:'macOS-specific fault: keychain password conflicts, Finder/network share caching, Jamf policy or profile enforcement, or macOS update breakage — not a server-side outage.',
    match:['macos', 'mac os', 'macbook', 'imac', 'keychain', 'jamf', 'finder', 'safari', 'mac share', 'mac password prompt', 'mac update broke', 'self-service', 'profile installed', 'mac vpn', 'apple'],
    title:'macOS desktop support (Keychain / Finder / Jamf)', estimate:'quick',
    l1:[
      'Confirm macOS version (Apple menu > About This Mac) and whether the Mac is Jamf-managed (Self Service app present).',
      'Keychain password prompts: sign out of the account in System Settings > Apple ID, then back in; verify the keychain is not locked (Keychain Access > login).',
      'Finder share issues: disconnect the share (Cmd+K, eject), clear the saved credentials for that server in Keychain Access, reconnect.',
      'Safari-only faults: test in another browser to separate web issue from local profile; clear Safari website data if browser-side.',
      'If Jamf-enrolled: run a policy inventory update from Self Service and check for failed policies before manual changes.'
    ],
    planb:[
      'Create a fresh local admin test user and reproduce there — separates profile/keychain corruption from the machine build.',
      'Collect Jamf computer record: last check-in, policies failed, MDM profile status (jamf help via Terminal if needed).',
      'Safe Mode boot (hold power until options, then Safe Mode) to rule out third-party launch agents.',
      'Export the relevant console logs around incident time for L3.',
      'If Keychain corruption is confirmed: back up, then reset the default keychain via Keychain Access preferences.'
    ],
    escalation:'Escalate to L2/macOS admin if Jamf policy enforcement fails or the keychain must be rebuilt; escalate to L3 if the fault is in the MDM profile, directory binding or file-server ACLs.',
    dataToGather:'macOS version, Jamf check-in/policy status, exact keychain prompt wording, share path, console log excerpt.',
    tools:['anydesk','teamviewer','gws-admin'],
    cli:['sw_vers','jamf -version','jamf policy','klist -v 2>/dev/null | head -5','dscl . -read /Users/$USER NFSHomeDirectory'] },
  { id:'linux_cli', platform:'windows', root:'Linux workstation/server fault resolved at CLI level: service state, permissions, disk space or package state — read-only diagnostics first.',
    match:['linux', 'ubuntu', 'debian', 'rhel', 'centos', 'fedora', 'systemctl', 'systemd', 'journalctl', 'apt', 'dnf', 'yum', 'chmod', 'chown', 'bash', 'ssh server', 'cron', 'nginx', 'docker', 'kernel'],
    title:'Linux CLI diagnostics (systemd, packages, permissions)', estimate:'quick',
    l1:[
      'Capture the failing service name and exact error: systemctl status <service> and journalctl -u <service> -n 50.',
      'Check disk space and inode exhaustion: df -h and df -i (100% either one breaks services silently).',
      'Confirm the change window: last, lastlog and /var/log/apt/history.log (or dnf history) for recent package changes.',
      'Permissions faults: ls -l the failing path; never chmod 777 as a fix — correct owner/group instead.',
      'Reproduce the exact failing command once and record stdout+stderr verbatim.'
    ],
    planb:[
      'Service restart loop: check for a failed dependency (systemctl list-dependencies <service>) and masking (systemctl is-enabled).',
      'Package corruption: apt --fix-broken install or dnf distro-sync — after confirming with the change owner.',
      'SSH lockout risk: keep an existing session open whilst testing sshd config changes (sshd -t before restart).',
      'Collect /etc/os-release, uname -a and the full journal window for L3.',
      'If the server is production: propose a change ticket instead of live remediation.'
    ],
    escalation:'Escalate to L3 for kernel/OS-level faults, storage/LVM issues or anything needing root on shared production systems; escalate to L4 for architecture-level redesign (single points of failure, capacity).',
    dataToGather:'OS release, service unit name, journal excerpt, df -h/-i output, recent package history.',
    tools:['anydesk','teamviewer'],
    cli:['systemctl --failed','journalctl -p err -S -1h --no-pager | tail -30','df -h && df -i','free -m','ss -tulpn | head -20'] },
  { id:'entra', platform:'identity', root:'Entra ID / identity-plane fault: Conditional Access changes, token or session invalidation, device registration or sync issues — not a simple password reset.',
    match:['entra', 'azure ad', 'conditional access', 'device registration', 'hybrid join', 'dsreg', 'sso fails', 'token', 'refresh token', 'session revoked', 'entra id', 'ca policy', 'compliance check failed sign-in'],
    title:'Entra ID / Conditional Access sign-in failures', estimate:'extended',
    l1:[
      'Capture the sign-in error code from the user (or admin: Entra ID > Sign-in logs for the UPN).',
      'Check the exact failure: MFA denied, device non-compliant, location blocked, or app consent missing.',
      'Confirm whether the user is the only one affected — a CA policy change affects everyone matching it.',
      'Have the user retry from the enrolled primary device on the corporate network before any portal change.',
      'klist purge + browser profile sign-out/sign-in clears stale tokens client-side.'
    ],
    planb:[
      'Admin path: Entra ID > Users > sign-in logs — read the failure reason and the CA policy that fired (What If tool).',
      'Revoke sessions only with user consent and identity verification — it signs out every device.',
      'Device registration: dsregcmd /status — check AzureAdJoined / WorkplaceJoined state.',
      'Check for recent CA policy edits in the audit logs before assuming client fault.',
      'Package the UPN, correlation ID, timestamp and error code for L2 identity team.'
    ],
    escalation:'Escalate to L2 identity/Entra admin for CA policy review or token revocation; escalate to L3/security immediately if sign-in failures follow phishing indicators or impossible-travel signals.',
    dataToGather:'UPN, sign-in correlation ID, error code, CA policy name, dsregcmd /status output.',
    tools:['gws-admin','ad','eventviewer'],
    cli:['dsregcmd /status','whoami /upn','klist purge','klist'] },
  { id:'printer_hw', platform:'hardware', root:'Print or physical-hardware fault: spooler jams, driver mismatch, port/IP changes or consumable/hardware failure — mechanical and queue causes first, drivers second.',
    match:['printer', 'print queue', 'spooler', 'jam', 'toner', 'print server', 'network printer', 'scanner', 'usb device not recognised', 'peripheral', 'dock', 'monitor no signal', 'keyboard not working', 'webcam not working', 'headset'],
    title:'Printer & peripheral hardware triage', estimate:'quick',
    l1:[
      'Scope: one user or the whole floor? One printer or all? (Spooler fault vs device fault vs server fault.)',
      'Power-cycle the printer properly (off, 30 seconds, on) and print its self-test/configuration page.',
      'Windows: stop the Print Spooler service, clear %systemroot%\\System32\\spool\\PRINTERS, restart the service.',
      'Check the port: printer IP changed by DHCP? Ping the printer and match the port IP in printer properties.',
      'Try a different driver path: PCL6 vs PS vs class driver — note which before changing.'
    ],
    planb:[
      'Re-add the printer with the correct driver from the print server \\\\printserver instead of a vendor CDN driver.',
      'Test local printing (e.g. Microsoft Print to PDF) to separate application vs queue vs device.',
      'Hardware: check consumables, jam sensors and error codes on the panel; record the exact code for the vendor.',
      'For docks/peripherals: test the device on another machine to separate device vs port vs driver.',
      'If server-side (whole floor): check the print server queue and event log — that is L2/print-server admin territory.'
    ],
    escalation:'Escalate to L2 for print-server or driver-package faults; escalate to L3 for VLAN/port or print-server infrastructure changes; vendor hardware faults go to the facilities/vendor contract, not IT escalation.',
    dataToGather:'Printer model, IP, port config, spooler event entries, exact panel error code, scope of affected users.',
    tools:['anydesk','teamviewer','eventviewer'],
    cli:['Get-Service Spooler','Get-Printer | Format-Table Name,DriverName,PortName','Get-PrintJob -PrinterName "<queue>"','Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-PrintService/Operational";StartTime=(Get-Date).AddDays(-1)} -MaxEvents 15'] },
  { id:'powershell_auto', platform:'windows', root:'Automation/scripting request or failure: PowerShell execution policy, module state, scheduled task or remoting (WinRM) configuration — read-only verification before any change.',
    match:['powershell', 'script', 'script failed', 'execution policy', 'scheduled task', 'winrm', 'invoke-command', 'remoting', 'module not found', 'runbook', 'automation failed', 'batch file', 'task scheduler'],
    title:'PowerShell & automation triage', estimate:'quick',
    l1:[
      'Capture the exact error, the script path and the account context it runs under (interactive vs SYSTEM vs service account).',
      'Execution policy: Get-ExecutionPolicy -List — RemoteSigned vs Restricted explains most "cannot be loaded" errors.',
      'Scheduled task: Get-ScheduledTaskInfo — LastRunTime and LastTaskResult (0 = success; 0x1 = file not found; 0x41303 = never run).',
      'Remoting failures: Test-WSMan against the target; check WinRM service and firewall rule for 5985.',
      'Module missing: Get-Module -ListAvailable <name>; confirm the module is installed for the right scope/user.'
    ],
    planb:[
      'Run the script once interactively in the same account context (psexec -s or scheduled task with logged output) — context differences explain most "works for me" cases.',
      'Transcript the run: Start-Transcript around the failing block and capture the true failing line.',
      'Check sign-in/audit logs for service-account lockouts or password expiry — a very common silent task failure.',
      'For remoting: TrustedHosts for workgroup targets, and double-hop issues (CredSSP) for nested access — both L2.',
      'Version mismatch: Windows PowerShell 5.1 vs PowerShell 7 (pwsh) differences for cmdlets/encodings.'
    ],
    escalation:'Escalate to L2 for service-account, WinRM/TrustedHosts and CredSSP configuration; escalate to L3 for GPO-deployed scripts, certificate signing requirements or server-side automation infrastructure.',
    dataToGather:'Script path, execution account, error text, Get-ExecutionPolicy -List, task LastTaskResult, module versions.',
    tools:['powershell','taskmgr','eventviewer'],
    cli:['Get-ExecutionPolicy -List','Get-ScheduledTaskInfo -TaskName "<task>"','Test-WSMan <target>','Get-Module -ListAvailable | Select-Object Name,Version | Sort-Object Name | Select-Object -First 20'] },
  { id:'ai_infra', platform:'hardware', root:'AI/ML workload fault: GPU driver/CUDA mismatch, out-of-memory on training/inference, or environment/dependency conflicts — resource and version-layer diagnosis.',
    match:['gpu', 'cuda', 'cuda out of memory', 'pytorch', 'tensorflow', 'model training', 'inference', 'neural network slow', 'ai model', 'machine learning', 'deep learning', 'vram', 'nvidia-smi', 'llm', 'openai api', 'rate limit'],
    title:'AI / Deep Learning workload support', estimate:'extended',
    l1:[
      'Capture the exact framework version and error (PyTorch/TensorFlow), GPU model and nvidia-smi output.',
      'CUDA "out of memory": check batch size and other VRAM consumers (browsers, displays) — reduce batch or free the GPU first.',
      'Version alignment: driver vs CUDA vs framework matrix is the #1 failure layer — record all three versions.',
      'API-based workloads (LLM): capture the HTTP status — 401 auth, 429 rate limit, 5xx provider-side.',
      'Confirm where the model/data lives: local path vs network share — IO bottlenecks masquerade as "training is slow".'
    ],
    planb:[
      'Run the vendor device check (python -c "import torch; print(torch.cuda.is_available())") to separate driver vs framework.',
      'Pin known-good versions in a virtual environment rather than upgrading in place; record the working combo.',
      'For rate limits: add exponential backoff and batch requests; for auth: rotate the key via the provider portal.',
      'Collect the training log tail, nvidia-smi and pip freeze for L2/ML engineer review.',
      'If the workload is new to the machine: confirm the GPU is actually used (not CPU fallback) before performance tickets.'
    ],
    escalation:'Escalate to the ML/engineering team (not standard L2) for model or pipeline internals; escalate to L3 for GPU driver/CUDA infrastructure, container runtime or capacity planning.',
    dataToGather:'nvidia-smi output, framework versions, pip freeze excerpt, full traceback, batch size and dataset location.',
    tools:['hwmonitor','powershell'],
    cli:['nvidia-smi','python -c "import torch; print(torch.__version__, torch.cuda.is_available())"','pip show torch tensorflow 2>$null','driverquery /v | findstr /i "nvidia cuda"'] }
];

var PLATFORM_LABELS = { auto:'Auto-Detect (Smart Triage)', windows:'Windows OS & Endpoints', mobile:'Mobile (iOS / Android / MDM)', identity:'Identity, MFA & Access', vpn:'VPN & Network', m365:'M365, Outlook & Teams', hardware:'Printers & Hardware', security:'Security & BitLocker' };

var GUIDE_MAP = {
  printers:          'guides/01_paper_jam_guide.svg',
  mobile:            'guides/02_phone_antivirus_guide.svg',
  network_ip:        'guides/03_ipconfig_cmd_powershell.svg',
  vpn:               'guides/04_vpn_error_809_guide.svg',
  powerpoint_office: 'guides/05_powerpoint_canva_fix.svg',
  canva:             'guides/05_powerpoint_canva_fix.svg',
  windows_pc:        'guides/06_bsod_slow_pc_guide.svg',
  active_directory:  'guides/07_active_directory_lockout.svg',
  linux:             'guides/08_linux_chmod_systemctl.svg',
  video_editing:     'guides/09_video_editing_proxy_workflow.svg',
  cybersecurity:     'guides/10_phishing_incident_response.svg'
};

var GUIDE_TITLES = {
  printers: 'Printer Paper Jam — Visual Fix Guide',
  mobile: 'Phone Antivirus & Malware Cleanup',
  network_ip: 'ipconfig, CMD & PowerShell Network Reset',
  vpn: 'VPN Error 809 / Timeout Fix',
  powerpoint_office: 'PowerPoint & Canva Lag / Export Fix',
  canva: 'PowerPoint & Canva Lag / Export Fix',
  windows_pc: 'Slow PC, High CPU & BSOD Repair',
  active_directory: 'Active Directory Lockout & GPO Fix',
  linux: 'Linux CLI — chmod, chown & systemctl',
  video_editing: 'Video Editing Proxy & Render Fix',
  cybersecurity: 'Phishing Incident Response & Containment'
};

var GUIDE_KEYWORDS: GuideKeyword[] = [
  { re: /\b(canva)\b/i,                                   key: 'canva' },
  { re: /\b(powerpoint|ppt|slide deck|export fail)\b/i,   key: 'powerpoint_office' },
  { re: /\b(chmod|chown|systemctl|systemd|journalctl|apt|dnf|yum|linux)\b/i, key: 'linux' },
  { re: /\b(premiere|after effects|davinci|final cut|proxy media|vfr|cfr|frame rate|render(ing)? fail|video edit)/i, key: 'video_editing' },
  { re: /\b(phishing|spear ?phish|suspicious email|ransomware|clicked (a )?link|soc|incident response)\b/i, key: 'cybersecurity' },
  { re: /\b(paper ?jam|printer jam|print queue)\b/i,      key: 'printers' },
  { re: /\b(ipconfig|dns flush|flushdns|network reset|no internet|dhcp)\b/i, key: 'network_ip' },
  { re: /\b(antivirus|malware|virus)\b/i,                 key: 'mobile' },
  { re: /\b(vpn|error 809|809|tunnel|forticlient|globalprotect|anyconnect|rasdial|remote access)\b/i, key: 'vpn' },
  { re: /\b(bsod|blue screen|slow|high cpu|minidump|freeze|frozen|hang)\b/i, key: 'windows_pc' },
  { re: /\b(mfa|2fa|authenticator|account lockout|locked out|entra|active directory|4740|gpo)\b/i, key: 'active_directory' }
];

var GUIDE_KB_MAP = {
  printer: 'printers', hw: 'printers',
  mobile: 'mobile',
  network: 'network_ip',
  vpn: 'vpn',
  gws: 'powerpoint_office', outlook: 'powerpoint_office', teams: 'powerpoint_office',
  slow: 'windows_pc', bsod: 'windows_pc', crash: 'windows_pc', software: 'windows_pc', mac: 'windows_pc',
  mfa: 'active_directory', password: 'active_directory',
  security: 'cybersecurity'
};

var GUIDE_PLATFORM_MAP = {
  hardware: 'printers', mobile: 'mobile', vpn: 'vpn', windows: 'windows_pc',
  identity: 'active_directory', m365: 'powerpoint_office', security: 'cybersecurity'
};

var GUIDE_LIBRARY = ['printers','mobile','network_ip','vpn','powerpoint_office','windows_pc','active_directory','linux','video_editing','cybersecurity'];

var COMMAND_EXPLAINS: CommandExplain[] = [
  { key:'ipconfig /all', phrase:'ipconfig /all', plain:'a full read-out of the computer network settings — its address, the network doorway it uses, and the servers that translate website names' },
  { key:'ipconfig', phrase:'ipconfig', plain:'a read-out of the computer network settings — the address it was given and how it is connected' },
  { key:'ipconfig /renew', phrase:'ipconfig /renew', plain:'a request for the computer to ask the network for a fresh, valid address' },
  { key:'ipconfig /flushdns', phrase:'ipconfig /flushdns', plain:'clearing the computer memory of old website-name lookups so it fetches fresh ones' },
  { key:'ping', phrase:'ping', plain:'a quick "are you there?" test message to check that another computer or the internet is reachable' },
  { key:'tracert', phrase:'tracert', plain:'a route trace that lists every stop between the computer and the destination, so we can see where the connection stalls' },
  { key:'nslookup', phrase:'nslookup', plain:'a check that website names are being translated into addresses correctly by the network' },
  { key:'netstat', phrase:'netstat', plain:'a list of the computer active connections, to confirm which services it is actually talking to' },
  { key:'sfc /scannow', phrase:'sfc /scannow', plain:'a built-in Windows repair scan that checks system files and replaces any that are damaged' },
  { key:'dism', phrase:'DISM', plain:'a deeper Windows repair tool that fixes the system image itself' },
  { key:'gpupdate', phrase:'gpupdate /force', plain:'a request for the computer to collect the latest company policies straight away instead of waiting' },
  { key:'gpresult', phrase:'gpresult /r', plain:'a report of which company policies currently apply to the computer and user' },
  { key:'sc query', phrase:'sc query', plain:'a status check on a Windows background service' },
  { key:'net start', phrase:'net start', plain:'starting a Windows background service that had stopped' },
  { key:'net stop', phrase:'net stop', plain:'stopping a Windows background service so it can be restarted cleanly' },
  { key:'tasklist', phrase:'tasklist', plain:'a list of every program currently running, with how much attention each one is using' },
  { key:'taskkill', phrase:'taskkill', plain:'safely closing a program that has stopped responding' },
  { key:'wevtutil', phrase:'wevtutil', plain:'reading the Windows event log — the diary the computer keeps of errors and warnings' },
  { key:'get-winevent', phrase:'Get-WinEvent', plain:'reading the Windows event log — the diary the computer keeps of errors and warnings' },
  { key:'wmic diskdrive', phrase:'wmic diskdrive get status', plain:'a health check on the hard drive or SSD' },
  { key:'netsh winsock reset', phrase:'netsh winsock reset', plain:'resetting the part of Windows that handles network connections, which clears stubborn connection faults' },
  { key:'netsh int ip reset', phrase:'netsh int ip reset', plain:'resetting the network address settings back to factory defaults' },
  { key:'dscacheutil', phrase:'dscacheutil', plain:'a check that website names are being translated into addresses correctly on a Mac' },
  { key:'msdtc', phrase:'', plain:'' }
];

var EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

var ITSM_META: ItsmaMeta = {
  jsm: { fn:formatJsm, hint:'Ready for an Internal Comment or L2 sub-task description.' },
  zendesk: { fn:formatZendesk, hint:'Internal Note for the agent timeline.' },
  freshservice: { fn:formatFreshservice, hint:'Private Note with impact/urgency alignment.' },
  servicenow: { fn:formatServicenow, hint:'Work Notes entry for the activity stream.' }
};

var AVATAR_SVG = '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#10150d"/><circle cx="32" cy="34" r="15" fill="#caa27e"/><path d="M18 28 q2-12 14-12 q12 0 14 12 q-6-6-14-6 q-8 0-14 6" fill="#6b4f3a"/><circle cx="26" cy="33" r="5.2" fill="none" stroke="#cbb06a" stroke-width="1.4"/><circle cx="39" cy="33" r="5.2" fill="none" stroke="#cbb06a" stroke-width="1.4"/><path d="M31 33 h3" stroke="#cbb06a" stroke-width="1.4"/><path d="M21 33 h-4 M44 33 h4" stroke="#cbb06a" stroke-width="1.2"/><circle cx="26" cy="33" r="1.4" fill="#241a12"/><circle cx="39" cy="33" r="1.4" fill="#241a12"/><path d="M29 42 q3 1.5 6 0" stroke="#8a6a50" stroke-width="1.2" fill="none"/><rect x="34" y="42.5" width="9" height="2.6" rx="1.2" transform="rotate(-8 34 42.5)" fill="#5d4a33"/><circle cx="43" cy="41.6" r="1.2" fill="#a855f7"/><path d="M45 40 q3-2 4-5 M46.5 41 q3-3 4.5-7" stroke="#9cb389" stroke-width="0.9" fill="none" opacity="0.5"/><path d="M10 64 q4-14 22-14 q18 0 22 14 z" fill="#2a3520"/><path d="M24 51 l8 6 8-6" fill="none" stroke="#1a2214" stroke-width="1.6"/><path d="M27 64 q5-6 10-6 q5 0 10 6" fill="#caa27e" opacity="0.9"/></svg>';

var PAGE_IDS = ['home', 'view-holograms', 'view-tools', 'agent', 'analyzer', 'toolkit', 'responder', 'worknotes', 'guides', 'academy'];

var CHANGELOG = [
  { v:'v1.7', date:'Dec 17, 2026', title:'In-page guide viewer, Agent page & auto-hover sidebar', items:[
    'Guides now enlarge in a lightbox on the page itself (Esc or click to close) instead of opening a new tab',
    'New Agent page (02) combines the agent profile with the L1 & Plan B Playbook',
    'Guides grid is now an even 5-column layout — no more uneven last row',
    'Auto-hover sidebar restored: it slides in from the left edge and the page stays centred'
  ]},
  { v:'v1.6', date:'Dec 17, 2026', title:'Hero page merged into the sidebar', items:[
    'Removed the Agent Command Hero page — the app now opens straight into Home',
    'Agent identity, avatar upload controls and the engine indicator moved into the left sidebar',
    'Fixed two unclosed <section> tags left by the SPA refactor (hero and guides sections)'
  ]},
  { v:'v1.5', date:'Dec 17, 2026', title:'Home dashboard, fixed sidebar layout & clean link styling', items:[
    'New Home page with this update log, set as the default view',
    'Sidebar is pinned open on desktop and the content shifts right — nothing is covered anymore',
    'Removed the tiled sidebar background image that painted purple bars under the navigation items',
    'Sidebar links and quick-ticket presets: purple tint + gold text on hover only (0.18s); active tab is gold text only',
    'Removed the moon emoji from the After-Hours / On-Call badge; service worker cache bumped to itscc-v3'
  ]},
  { v:'v1.4', date:'Dec 17, 2026', title:'SPA sidebar tab views', items:[
    'Sidebar navigation now switches page views instead of scrolling down one long page',
    'URL hash memory (#home, #analyzer, …) restored on load; Alt+0–9 shortcuts switch views'
  ]},
  { v:'v1.3', date:'Dec 17, 2026', title:'Visual Guides Library centered', items:[
    'Guides Library moved to its own full-width section above the Learn Academy, expanded by default'
  ]},
  { v:'v1.2', date:'Dec 17, 2026', title:'Cache fix', items:[
    'Service worker cache bumped so returning visitors receive fresh files; command-center.html synced'
  ]},
  { v:'v1.1', date:'Dec 17, 2026', title:'Animated SVG guides integrated', items:[
    '10 animated troubleshooting guides wired into the Problem Analyzer, the Smart Triage chat and a Visual Guides Library'
  ]},
  { v:'v1.0', date:'Dec 17, 2026', title:'Initial release', items:[
    'Command Center: L1/L2 triage engine, SLA timers, ticket queue, EU email responder, ITSM work notes, Learn Academy'
  ]}
];

var PRESETS: Record<string, Preset> = {
  vpn809: { sev:2, platform:'vpn', text:'Since this morning I cannot connect to the VPN from my Windows laptop. The client fails with error 809 before asking for credentials. My colleague on the same floor connects fine. I have a client call at 14:00 CET.' },
  mfa: { sev:3, platform:'identity', text:'I got a new phone over the weekend and now my 2-step verification codes no longer work. I am locked out of my account and my authenticator app shows nothing for work.' },
  outlook: { sev:3, platform:'m365', text:'Outlook has been stuck on "Trying to connect" since yesterday afternoon. Webmail works fine in the browser. I have already restarted but it hangs at the same place.' },
  bsod: { sev:2, platform:'windows', text:'My workstation has blue-screened three times today with a stop code mentioning a driver. It reboots itself and sometimes happens right after login. Nothing was installed recently that I know of.' }
};

var LESSONS: Lesson[] = [
  { id:'l1-vpn', lv:1, title:'VPN Fundamentals & Error 809', mins:8,
    sum:'How client VPNs connect, why NAT-traversal breaks them, and a repeatable triage flow.',
    steps:[
      'Confirm scope: one user or the whole site? One user = local; whole site = ISP/firewall — check the status page first.',
      'Run ipconfig /all: adapter, IPv4, gateway, DNS. Confirm the user has working internet at all.',
      'Error 809 = VPN blocked by NAT/firewall (no ESP passthrough). Fix: enable IKEv2 fragmentation, open UDP 500/4500, or switch protocol (SSTP uses TCP 443).',
      'Error 619/800 = wrong server address or blocked port. Error 691 = credentials — reset password or check MFA.',
      'Test with a mobile hotspot: if VPN connects on hotspot, the office/home network is blocking — escalate to network admin with that evidence.',
      'After connect: verify routes (route print) and confirm access to the target resource before closing.'],
    pit:['Restarting the machine before collecting the exact error code — you lose the evidence.','Blaming the VPN client without testing an alternative network first.'],
    tip:'Always record the exact error number and the network the user is on (office/home/hotspot) — it halves escalation time.' },

  { id:'l1-mfa', lv:1, title:'MFA & 2-Step Verification Recovery', mins:7,
    sum:'Authenticator lost, new phone, or codes rejected — the safe recovery order.',
    steps:[
      'Verify identity OUT OF BAND before any reset: call the number on file, never the one offered in the ticket chat.',
      'New phone with old device available: re-enrol the authenticator by scanning the QR again; remove the old device entry afterwards.',
      'No old device: issue a temporary access pass (TAP) or clear the MFA registration so the user re-registers with proven identity.',
      'TOTP codes rejected: check the phone clock is set to automatic/network time — 30s+ drift breaks TOTP.',
      'SMS not arriving: check signal, roaming blocks, carrier delays; switch the user to app-based push as the durable fix.',
      'Document what identity proof was used — auditors and L2 will ask.'],
    pit:['Resetting MFA after an email request alone — classic account-takeover vector.','Forgetting to remove the lost device from the MFA methods list.'],
    tip:'TOTP is time-based: "my codes stopped working" is almost always phone clock drift, not a broken account.' },

  { id:'l1-pwlock', lv:1, title:'Password Lockouts & Account Unlock', mins:6,
    sum:'Distinguish a forgotten password from a locked account and from a cached-credential loop.',
    steps:[
      '"Account locked out" = repeated bad-password attempts — often a saved old password in a phone, mapped drive, or scheduled task keeps re-locking it.',
      'Unlock, then hunt the stale credential: Windows Credential Manager, mapped drives (net use), phones with old Wi-Fi/mail passwords.',
      'Forgotten password: verify identity, reset in the identity provider, force change at next logon.',
      'If lockouts recur within minutes, do NOT keep unlocking — find the source device or escalate with the lockout timestamps.',
      'Check caps-lock/keyboard layout for "wrong password" reports — a surprising share are input issues.'],
    pit:['Unlocking repeatedly without finding the source — the loop never stops.','Resetting a service-account password without checking what depends on it.'],
    tip:'Lockout timestamps reveal the polling interval of the offender: every 5 min = a phone; every 15 min = a scheduled task.' },

  { id:'l1-outlook', lv:1, title:'Outlook & Exchange Connectivity', mins:8,
    sum:'A calm order of operations for "Outlook is stuck / disconnected / not syncing".',
    steps:[
      'Test webmail (OWA) first: webmail OK + desktop broken = local profile/network; both broken = mailbox or tenant-side.',
      'Check the Outlook status bar; run a manual Send/Receive (F9) and note any error code.',
      'Restart Outlook, then run outlook.exe /safe to rule out add-ins; disable recent add-ins that correlate with the breakage.',
      'Rebuild the profile (Control Panel > Mail > new profile) or use account repair — keep the old OST until confirmed.',
      'OST corruption: close Outlook, delete/rename the .ost (it re-syncs), reopen.',
      'VPN/proxy interference with autodiscover: test with VPN off if policy allows.'],
    pit:['Deleting the OST before checking cached-mode — you can lose offline work not yet synced.','Escalating without the exact error dialog text or event-log entry.'],
    tip:'Webmail working is the most valuable data point in any mail ticket — always capture it first.' },

  { id:'l1-teams', lv:1, title:'Microsoft Teams: Sign-in, Audio & Video', mins:6,
    sum:'No-mic, no-camera, echo, and "just spinning" — triage that finds the layer at fault.',
    steps:[
      'Spinning on sign-in: clear the Teams cache (classic: %appdata%\\Microsoft\\Teams; new Teams: Settings > Apps > Reset) and retry.',
      'No microphone: Windows Settings > Privacy > Microphone (per-app toggle) FIRST, then the device picker in Teams settings.',
      'Echo: the person hearing echo is NOT the source — the far-end speaker+mic loop is. Mute participants one by one.',
      'Video choppy for everyone = network: test wired vs Wi-Fi; call-quality analytics (CQD) is the L2 follow-up.',
      'Update Teams/OS if a recent update correlates; check USB headset firmware.'],
    pit:['Changing global device defaults when only one meeting is affected.','Forgetting the Windows privacy toggle — the #1 cause of "dead mic".'],
    tip:'Echo rule: the heard echo lives on the far side — mute remote suspects one at a time.' },

  { id:'l1-print', lv:1, title:'Printer Troubleshooting: Spooler, Drivers, Queues', mins:7,
    sum:'Stuck queue, ghost jobs, and driver mismatches — the print-flow triage.',
    steps:[
      'Clear the queue: stop the Print Spooler service, empty C:\\Windows\\System32\\spool\\PRINTERS, restart spooler.',
      'Test print from another app and another user: isolates app-specific vs system-wide faults.',
      '"Printer offline": ping the printer IP. Pings but offline = port/SNMP status; no ping = network — power-cycle, check DHCP reservation.',
      'Garbage output: wrong driver or wrong port protocol (RAW vs LPR) — reinstall the correct model driver.',
      'Clean re-add: remove device, delete the driver package (Print Management > Drivers), reboot, reinstall.'],
    pit:['Reinstalling drivers before clearing a jammed spooler — the old job resumes and "breaks" it again.','Testing only from the app that reported the problem.'],
    tip:'One stuck 50 MB job can block every printer on the floor — check the queue before touching drivers.' },

  { id:'l1-wifi', lv:1, title:'Wi-Fi & Basic Network Triage (the ipconfig flow)', mins:8,
    sum:'The 169.254 tell, the ping ladder, and how to describe a network problem so L2 loves you.',
    steps:[
      'ipconfig /all: an APIPA address (169.254.x.x) means DHCP failed — Wi-Fi "connected" but no network.',
      'Ping ladder: 127.0.0.1 (stack) > default gateway (LAN) > 8.8.8.8 (internet) > hostname (DNS). The first failing hop names the layer.',
      'Gateway OK but internet fails: ISP or proxy. 8.8.8.8 OK but hostname fails: DNS — verify settings, ipconfig /flushdns.',
      'Wi-Fi drops: check signal, band steering (2.4 vs 5 GHz), and whether wired users are affected too.',
      'netsh wlan show report gives connect/disconnect history with reasons — attach it to the ticket.',
      'Escalate with text outputs, not screenshots.'],
    pit:['Saying "no internet" without saying which ping hop failed.','Renewing DHCP repeatedly without checking whether other devices on the same AP work.'],
    tip:'The ping ladder converts a vague complaint into a precise layer — DNS, gateway, ISP, or local stack.' },

  { id:'l1-bsod', lv:1, title:'BSOD: Reading Stop Codes & Minidumps', mins:7,
    sum:'Turn "it crashed" into a named suspect: driver, RAM, disk, or heat.',
    steps:[
      'Record the stop code (IRQL_NOT_LESS_OR_EQUAL, MEMORY_MANAGEMENT, …) and any module name on the blue screen.',
      'Minidumps live in C:\\Windows\\Minidump — BlueScreenView (L1) or WinDbg !analyze -v (L2) names the faulting driver.',
      'Memory patterns (MEMORY_MANAGEMENT) → MemTest86 overnight before blaming software.',
      'Disk patterns (CRITICAL_PROCESS_DIED) → SMART with CrystalDiskInfo and chkdsk /scan.',
      'Correlation beats memory: did it start after a driver update, new hardware, or a patch? Roll that back first.',
      'Thermal shutdowns without BSOD: check temps (HWMonitor), dust, fans.'],
    pit:['Reinstalling Windows as step one — the dump already names the suspect.','Sending L2 a photo of the BSOD without the stop code text.'],
    tip:'One dump is an anecdote; three with the same faulting module is a root cause. Collect both.' },

  { id:'l1-slowpc', lv:1, title:'Slow PC Triage: Disk, CPU, RAM, Startup', mins:7,
    sum:'A 5-minute measurement plan that finds the actual bottleneck instead of guessing.',
    steps:[
      'Task Manager > Performance while the user reproduces the slowness: the pegged resource (CPU/Memory/Disk) is the story.',
      'Disk 100% on an old HDD during updates/scans: recommend the SSD upgrade path; check SMART health first.',
      'Memory: committed vs installed; browser tabs and leaks show here.',
      'Startup tab: disable heavy non-essential entries, reboot, retest.',
      'Check pending updates and scheduled AV scans during work hours — a classic cause.',
      'Document before/after numbers; rule out malware with an off-hours scan.'],
    pit:['"Registry cleaning" — no measurable effect, real risk.','Recommending a rebuild before measuring which resource is saturated.'],
    tip:'Never report "it is just slow". Report: "disk at 100% while Outlook syncs, CPU idle" — that is a fixable sentence.' },

  { id:'l1-malware', lv:1, title:'Malware Symptoms & Safe First Response', mins:8,
    sum:'Contain, preserve, escalate — never the amateur "let me click and see" approach.',
    steps:[
      'Suspected active infection: ISOLATE first (Wi-Fi off / unplug) — ransomware spread beats any ticket SLA.',
      'Preserve evidence: time, what was clicked, pop-up/ransom-note text (photo it). Do NOT reboot unless instructed.',
      'Run the company-approved AV scan; document the detection name — it drives the security response.',
      'Ransomware indicators (mass renames, ransom note): isolate, escalate as Sev 1 to security — no paying, no heroics.',
      'Adware/PUP: remove extensions, reset browser settings, check startup entries and scheduled tasks.',
      'After cleanup: force a password reset if credentials were typed on that machine.'],
    pit:['Running "free online scanners" from the infected machine.','Reconnecting to the network "just to test" before security clears it.'],
    tip:'Containment first, cure second: an isolated infected laptop costs hours; a spread one costs the company days.' },

  { id:'l1-updates', lv:1, title:'Windows Update Failures', mins:6,
    sum:'Stuck percentages, repeated rollbacks, and the honest order of repairs.',
    steps:[
      'Note the KB number and exact failure code from Settings > Windows Update > Update history.',
      'Free disk space first — updates fail with under ~10 GB free more often than for any other reason.',
      'Run the update troubleshooter, then DISM /Online /Cleanup-Image /RestoreHealth and sfc /scannow.',
      'Persistent corruption: stop wuauserv/bits, clear C:\\Windows\\SoftwareDistribution\\Download, restart services, re-detect.',
      'A patch that breaks a business app: document KB + app + error; pause that KB per policy while L2 plans.'],
    pit:['Clearing SoftwareDistribution mid-install.','Permanently hiding a security update without L2/security sign-off.'],
    tip:'DISM repairs the component store that sfc relies on — run DISM first when sfc keeps failing on the same file.' },

  { id:'l1-ticket', lv:1, title:'Ticket Hygiene & Client Communication', mins:6,
    sum:'The habits that make your tickets trusted by L2, auditors, and clients alike.',
    steps:[
      'Title pattern: [Platform] [Symptom] — e.g. "Windows 11 — VPN error 809 from home office".',
      'Facts, not adjectives: exact error text, timestamps with timezone, and the result of each thing already tried.',
      'Every action gets a timestamped note — the timeline is reconstructed from notes alone.',
      'Every client update states: what was done, what happens next, and when they will hear from you (CET/GMT).',
      'Close with resolution + one-line root cause; a "fixed" ticket with no notes is a future incident.',
      'Severity follows business impact, not client volume.'],
    pit:['Notes written only for yourself — L2 reads them cold.','Promising fix times you cannot control (vendor response windows).'],
    tip:'Write every note as if the reader has zero context and 2 minutes — because that is exactly who reads it.' },

  { id:'l2-dns', lv:2, title:'DNS Deep Dive: Records, Caching & Tooling', mins:12,
    sum:'From "site is down" to a named record, TTL, or resolver problem — the L2 method.',
    steps:[
      'Interrogate the chain: nslookup host (default resolver) vs nslookup host 8.8.8.8 (public) vs nslookup host <authoritative-NS> — the answer difference localises the fault.',
      'Records: A/AAAA (name→IP), CNAME (alias), MX (mail), TXT (SPF/verification), SRV (services), PTR (reverse).',
      'TTL explains propagation: a 3600s record keeps serving the old answer up to an hour after the fix — lower TTLs BEFORE planned changes.',
      'Split-horizon DNS: internal and external answers differ — test from inside AND outside; the wrong view is a classic "works at home, not at office".',
      'Stale dynamic records pointing at dead IPs cause intermittent faults — check scavenging and record age.',
      'IPv6 half-configurations: an AAAA that exists but whose path is broken stalls clients — fix or remove it.'],
    pit:['Flushing client caches while the authoritative record is still wrong.','Comparing nslookup outputs from machines with different resolvers and calling it inconsistent.'],
    tip:'The three-nslookup comparison (local vs public vs authoritative) is the fastest DNS fault isolator in existence.' },

  { id:'l2-gpo', lv:2, title:'Group Policy: gpupdate, gpresult & RSoP', mins:11,
    sum:'Why policy "is not applying" and how to prove which GPO wins.',
    steps:[
      'Precedence: Local > Site > Domain > OU — the closest (OU) wins conflicts.',
      'gpresult /h report.html shows which GPOs applied AND which were denied — read the denied list.',
      'Filtering causes: security group membership, WMI filters, loopback processing on RDS/VDI, link disabled/enforced.',
      'Replication: changes on the PDC must reach the DC the client uses — repadmin /replsummary for health.',
      'Loopback (merge/replace) explains "user policy differs on RDS servers".',
      'Test with a clean OU/user combo: gpupdate /force + gpresult diff before declaring a GPO broken.'],
    pit:['Editing Default Domain Policy for settings that belong in a dedicated GPO.','Assuming "not applied" means broken — WMI filters deny silently.'],
    tip:'The "Denied GPOs" section of gpresult answers "why is my setting not applying" 80% of the time.' },

  { id:'l2-ad', lv:2, title:'Active Directory: Accounts, Groups & Delegation', mins:11,
    sum:'Safe account operations, group strategy, and lockout forensics an L2 must run.',
    steps:[
      'Group strategy (AGDLP): accounts into Global groups into Domain Local groups carrying permissions — never rights to individual users.',
      'Lockout forensics: event 4740 (locked out) names the SOURCE WORKSTATION — correlate with 4625 failed logons to find the stale credential.',
      'Dormant accounts: audit lastLogonTimestamp, disable (never delete first), document exceptions (service accounts, kiosks).',
      'Service accounts: own OU, no interactive logon, long random passwords, and an inventory of dependents BEFORE any reset.',
      'Delegation: grant helpdesk exactly unlock/reset on the right OUs; audit with the account-management event IDs.',
      'After any AD change, test from the affected user context with a non-admin account.'],
    pit:['Chasing an unlock-loop without reading the 4740 source names.','Deleting a disabled account a legacy app still binds to.'],
    tip:'Event 4740 carries the source workstation — lockout mysteries are solved by reading it, not by unlocking faster.' },

  { id:'l2-dhcp', lv:2, title:'DHCP: Scopes, Reservations & Lease Health', mins:9,
    sum:'APIPA, exhausted scopes, rogue servers, and reservations that behave.',
    steps:[
      'APIPA (169.254.x.x) = no DHCP offer reached the client: scope full, relay broken, VLAN mismatch, or filtering.',
      'Scope exhaustion: check scope statistics and server event log; shorten leases or extend the scope.',
      'Reservations are MAC-based: a swapped Wi-Fi adapter silently breaks one — document and audit them.',
      'Rogue DHCP (user-plugged router): clients get wrong gateway/DNS — ipconfig /all shows the winning server; enable DHCP guard on switches.',
      'Multi-VLAN sites need ip helper-address (relay) per subnet interface pointing at the DHCP server.',
      'After changes: release/renew on a test client and verify option 3 (gateway) and 6 (DNS).'],
    pit:['Extending a scope without updating firewall/router ACLs for the new range.','Chasing "random" faults that are simply a full /24.'],
    tip:'ipconfig /all lists the DHCP server that won the race — two different servers answering means a rogue on the network.' },

  { id:'l2-mailflow', lv:2, title:'Mail Flow & Headers: SPF, DKIM, DMARC', mins:12,
    sum:'Read a header like a pro and name the exact hop that ate the message.',
    steps:[
      'Read headers bottom-up: the bottom Received lines are the origin; each hop adds one on top.',
      'Authentication-Results: spf=, dkim=, dmarc= — a fail here explains "went to junk" faster than any guess.',
      'SPF: sending IP checked against the domain TXT record; >10 DNS lookups causes permerror.',
      'DKIM: signature over headers+body — anything rewriting the message in transit (old appliances, footer tools) breaks it.',
      'DMARC aligns the visible From domain with the SPF/DKIM identity; alignment failure with p=reject means rejection.',
      'Delay complaints: compare timestamps across the Received chain — the big gap names the queue.'],
    pit:['Whitelisting a sender domain-wide to hide an SPF misconfiguration.','Comparing headers of a FORWARDED message — forwarding breaks DKIM legitimately.'],
    tip:'Received-chain timestamps are a stopwatch: the hop with the long gap is your queue, and it has a name.' },

  { id:'l2-events', lv:2, title:'Event Viewer & Log Correlation', mins:10,
    sum:'Turn thousands of lines into a timeline: the right logs, IDs, and filters.',
    steps:[
      'Core logs: System (drivers/services), Application (app crashes), Security (audited activity), Sysmon if deployed.',
      'High-value IDs: 41/6008 unexpected shutdown, 1000/1002 app crash/hang, 7031/7034 service crash, 4624/4625 logon ok/fail, 4740 lockout.',
      'Filter to the incident window, not "all errors": the FIRST error after a clean period is the trigger; the rest are fallout.',
      'Correlate across machines: one machine = local; many machines at the same minute = change/outage (patch, GPO, network).',
      'Escalate with EVTX/CSV exports, not screenshots of red rows.',
      'Event 1102 (audit log cleared) is itself a finding — note who and when.'],
    pit:['Chasing the LAST error when the FIRST one holds the cause.','Escalating with "lots of errors" and no event IDs.'],
    tip:'The event that STARTS the error storm is the root-cause candidate; everything after it is a victim.' },

  { id:'l2-psremote', lv:2, title:'PowerShell Remoting & Diagnostic One-liners', mins:10,
    sum:'Fix WinRM, then use the one-liners that answer questions GUIs hide.',
    steps:[
      'Remoting prerequisites: WinRM running, Enable-PSRemoting -Force on the target, TrustedHosts for workgroup use, firewall 5985/5986.',
      'Invoke-Command -ComputerName X -ScriptBlock { ... }; -Credential for alternates; New-PSSession for multi-step work.',
      'Quick triage: Get-Service | Where Status -eq Stopped; Get-Process | Sort CPU -Descending | Select -First 10.',
      'Patch level: Get-HotFix | Sort InstalledOn -Descending | Select -First 5.',
      'Guardrails: log what you run, prefer -WhatIf on destructive cmdlets, never paste a script you cannot explain.',
      'Mind the double-hop: accessing network shares FROM a remote session needs CredSSP.'],
    pit:['Remoting into a user-logged machine without warning them sessions may drop.','Debugging WinRM failures by reinstalling things instead of Test-WSMan.'],
    tip:'Get-WinEvent -FilterHashtable @{LogName="System"; Id=41; StartTime=(Get-Date).AddDays(-7)} — one line, one week of crash history.' },

  { id:'l2-intune', lv:2, title:'MDM / Intune: Sync, Compliance & Deployment', mins:10,
    sum:'Why a device is "non-compliant" or stuck, and how to drive policy to the endpoint.',
    steps:[
      'Sync first: Settings > Accounts > Access work/school > Info > Sync — most "policy not applied" is a stale check-in.',
      'Compliance failures: read the EXACT failing setting in the compliance report (encryption, OS build, password rule) and fix that one.',
      'App installs: check the Intune Management Extension logs (%ProgramData%\\Microsoft\\IntuneManagementExtension\\Logs).',
      'Re-enrolment is a last resort: export/verify the BitLocker recovery key escrow FIRST.',
      'Assignments are user-group or device-group based — verify membership after any reorganisation.',
      'Collect the MDM diagnostic export for support tickets.'],
    pit:['Re-enrolling a BitLocker device without confirming key escrow.','Assuming group changes apply instantly — assignment caching needs a sync.'],
    tip:'Nine out of ten "Intune is broken" tickets close with one successful sync and reading the compliance report.' },

  { id:'l2-storage', lv:2, title:'Storage Health: SMART, RAID & Disk Failures', mins:10,
    sum:'Predict the dead disk before it dies and brief the storage team in their language.',
    steps:[
      'SMART (CrystalDiskInfo): watch Reallocated Sectors, Pending/Uncorrectable sectors, Media Wearout — "Caution" = plan replacement now.',
      'RAID states: Degraded = one member down, array alive without redundancy; Rebuilding = do NOT reboot/stress mid-rebuild; Failed = 2+ members lost.',
      'System event log disk warnings (IDs 7, 11, 51, 153) precede failures by days or weeks.',
      'Verify the latest backup RESTORES before touching a degraded array — the rebuild itself can kill a marginal disk.',
      '100% active time with low throughput = latency problem (failing disk / queued IO), not capacity.',
      'Replace RAID members with equal-or-larger disks; document slot order.'],
    pit:['Rebooting a server mid-rebuild because "it looks slow".','Trusting one SMART attribute — read the trend across attributes and days.'],
    tip:'Pending sectors are uncorrected errors waiting to become reallocated ones — treat a rising count as an outage appointment.' },

  { id:'l2-rca', lv:2, title:'Root Cause Analysis & Quality Escalations', mins:9,
    sum:'The difference between "kicked upstairs" and a handoff L3 can act on immediately.',
    steps:[
      'Escalation = evidence + hypothesis + what you ruled out. Never escalate a bare symptom.',
      'Structure: What changed (timeline) · What is affected (scope) · What you tested (results) · What you suspect · What you need (access/decision/vendor).',
      '5 Whys on the timeline until you reach a process or design cause — not a person to blame.',
      'Intermittent faults: log a window; patterns (time of day, correlated jobs) beat luck.',
      'Same root cause 3+ times = design gap → problem management, not another quick fix.',
      'Close the loop with the reporter: clients forgive outages, not silence.'],
    pit:['Escalating without stating what was already tried — L3 repeats your work.','Blame-first RCAs that teach people to hide information.'],
    tip:'A great escalation answers "what would YOU need to proceed?" before L3 has to ask.' },

  { id:'cs-intake', lv:3, title:'Client Intake: Opening a Ticket the Right Way', mins:6,
    sum:'The first five minutes decide the whole ticket: identity, anchors, impact, and expectations.',
    steps:[
      'Greet by name and confirm who you are speaking with. For ANY account change, verify identity out of band using the number in company records — never the contact details offered in the chat or email itself.',
      'Capture the four anchors: WHO is affected (one user or a team), WHAT exactly fails (exact error text), WHEN it started and whether it ever worked, WHAT changed (updates, new hardware, password change, office move).',
      'Ask impact in business terms: what work is blocked, what deadline is at risk, what workaround is in use — this sets the Sev level honestly instead of emotionally.',
      'Restate the issue in one sentence and get an explicit yes — this single habit prevents most mis-triage.',
      'Set expectations before touching anything: what you will check first, roughly how long, and exactly when the next update lands (CET/GMT).',
      'Log the intake verbatim in the ticket — future you, L2, and the auditors will all rely on those original words.'],
    pit:['Fixing silently while the client waits with no update — silence reads as abandonment.','Accepting "it does not work" as the issue description instead of asking for the exact error and when it appears.'],
    tip:'A ticket opened properly is half-solved: WHO, WHAT, WHEN, WHAT CHANGED, and business impact, captured verbatim.' },

  { id:'cs-listen', lv:3, title:'Active Listening & Reproducing the Fault', mins:6,
    sum:'Hear the whole story, mirror it back, then reproduce it yourself — evidence beats assumptions.',
    steps:[
      'Let the client finish completely before you speak; interruptions lose detail and rapport at the same time.',
      'Paraphrase and confirm: "So Outlook hangs when opening attachments since Monday, and webmail still works — is that right?"',
      'Reproduce where safe: same application, same action, same file type. Your own result is evidence, not a guess.',
      'Isolate one variable at a time: different user profile? different machine? different network? web client vs desktop?',
      'Ask for the exact error text or a screenshot — "it just fails" is not diagnosable, "error 0x80070005 when clicking Send" is.',
      'Record negative results too: "safe mode also fails" eliminates half the candidate causes instantly.'],
    pit:['Assuming the client means what you would mean by the same words — "not working" has fifty meanings.','Changing two things at once; you will never know which one fixed or broke it.'],
    tip:'One variable per test, and write down the result of every test — including the clean ones.' },

  { id:'cs-docs', lv:3, title:'Ticket Documentation L2 Actually Thanks You For', mins:5,
    sum:'Write for an engineer who has never seen this client: timeline, commands, outcomes, evidence.',
    steps:[
      'Open with the essentials in one block: ticket ref, Sev, platform, OS, and a one-line symptom summary.',
      'Use timeline format over prose: 13:02 reported · 13:05 identity verified · 13:10 ipconfig /all run — result normal.',
      'Every step records action + exact command + outcome: "Ran sfc /scannow — completed, no integrity violations found."',
      'Attach evidence: screenshots, event IDs, and error text verbatim inside quotation marks.',
      'Keep subjective client statements verbatim ("it feels slower since Friday") — never translate them into your own assumption.',
      'End every update with the next action and its owner: "Awaiting L2 review — next client update by 16:00 CET."'],
    pit:['Writing "tried everything, escalated" — that sentence costs L2 an hour of repeated work.','Documenting from memory hours after the fact instead of as you go.'],
    tip:'The standard: another engineer could take over this ticket mid-flight from your notes alone, without calling you.' },

  { id:'cs-expect', lv:3, title:'SLA Communication & Managing Expectations', mins:6,
    sum:'Response SLAs are met with communication, not resolution — update early, update in their timezone.',
    steps:[
      'Acknowledge inside the Sev response window even with no fix yet — response time is measured, resolution time is not.',
      'Never promise a fix time. Promise an update time in the timezone of the client (CET/GMT) and keep it without exception.',
      'Deliver bad news early: the moment you see L2 territory, say so — at minute five, not hour three.',
      'Structure every update the same way: what we found, what we are doing, what we need from you, next update at HH:MM.',
      'Under-promise and over-deliver: quote 30 minutes and deliver in 20, never the reverse.',
      'If the SLA is at risk, flag it internally BEFORE the breach and reset the expectation of the client with the honest reason.'],
    pit:['Going quiet because you are deep in troubleshooting — the client experiences silence as neglect.','Promising "five minutes" you do not control; one broken promise outweighs ten kept ones.'],
    tip:'Clients rate support on communication quality as much as fix speed — a well-updated slow fix scores higher than a silent fast one.' },

  { id:'cs-deesc', lv:3, title:'De-escalating a Frustrated Client', mins:6,
    sum:'The LAST framework: Listen, Apologise, Solve or state the plan, Thank — and never argue fault.',
    steps:[
      'Apply LAST: Listen fully, Apologise sincerely for the impact (not an admission of fault), Solve or state the concrete plan, Thank them for their patience and details.',
      'Let them vent once, completely. The second repetition is your cue to take control with a summary and a plan.',
      'Never argue fault, never blame the client, and never blame another team by name — all three end cooperation.',
      'Use impact language: "I understand the payroll run is due at 15:00 — here is what we do in the next ten minutes."',
      'Offer one concrete next step with a time, however small — it converts anger into waiting-with-confidence.',
      'If they demand a manager, arrange it professionally and document the request; escalate the ticket, never the emotion.'],
    pit:['Matching their tone or defending yourself — you can win the argument and lose the client.','Repeated apologies with no plan; it reads as incompetence, not courtesy.'],
    tip:'An angry client who receives an apology, a plan, and two kept promises usually becomes your strongest reference.' },

  { id:'cs-remote', lv:3, title:'Remote Sessions: Etiquette, Safety & GDPR', mins:6,
    sum:'Consent first, narrate everything, touch nothing outside scope, disconnect when done.',
    steps:[
      'Ask consent and explain what you will do before connecting; never move the mouse without announcing it.',
      'Verify the person at the other end matches the ticket requester before any account-related work.',
      'Narrate continuously: "I am opening Device Manager now to check the network adapter" — silence on a live session feels invasive.',
      'Never ask for or type a password of the client into a session; password work goes through verified reset channels only.',
      'Browse nothing outside the scope of the issue — GDPR and client trust both live exactly here.',
      'Close cleanly: state every change made, confirm resolution with the client, end the session, and log what was done.'],
    pit:['Leaving unattended access enabled after the fix.','Taking "while you are there" requests without logging them as separate tickets.'],
    tip:'Announce every action, change nothing undocumented, disconnect the moment the work is complete.' },

  { id:'cs-escalate', lv:3, title:'The Perfect L2 Escalation Handoff', mins:6,
    sum:'Escalate on criteria with an evidence bundle and a hypothesis — never a hot potato.',
    steps:[
      'Escalate on defined criteria (permissions you lack, server-side faults, hardware, security), never on frustration.',
      'Hand over the bundle: exact error verbatim, reproduction steps, environment (OS, build, network), everything tried WITH results, business impact, and the SLA clock state.',
      'State your hypothesis plus evidence for and against it — L2 then confirms in minutes instead of restarting the investigation.',
      'Say what you need: "requires mailbox delegation rights I do not hold" is actionable; "please help" is not.',
      'Update the client BEFORE escalating — they should hear about the handoff from you, with the next update time.',
      'Remain owner of communication: escalation transfers the work, never the client relationship.'],
    pit:['Escalating by ticket bump with a one-liner — the queue eats it.','Escalating to dodge a difficult client; L2 teams notice those patterns quickly.'],
    tip:'Escalation quality is your professional signature: hand over a half-solved case, not a hot potato.' },

  { id:'cs-close', lv:3, title:'Verification, Closure & Prevention', mins:5,
    sum:'Close on client confirmation, sweep for second symptoms, and leave a note people actually read.',
    steps:[
      'Never close on your own test alone — the client verifies in their real workflow: "please open the report again now."',
      'Ask explicitly: "Is anything else affected by this?" — it catches the second symptom waiting silently in the wings.',
      'Write the closure note as one readable paragraph: symptom, root cause, fix applied, time taken.',
      'Tag preventable causes: if this can recur, raise a knowledge-base article or a problem-management ticket.',
      'Offer the safety net: "If it returns, reply to this ticket and it comes straight back to us with full history attached."'],
    pit:['Closing while the client is still testing — reopen rates destroy both metrics and trust.','Fixing the symptom and leaving the cause: the same ticket returns next week as a Sev 2.'],
    tip:'The closure note is marketing: it is the one artefact the client and their manager actually read.' },

  { id:'cs-root', lv:3, title:'Root-Cause Thinking: From L1 Patch to L2 Insight', mins:7,
    sum:'Every fix answers one question: did I remove the cause, or only silence the symptom?',
    steps:[
      'After every fix ask: the reboot cured it — but what made it sick? That question is the bridge from L1 to L2.',
      'Run 5 Whys on the chain: printer failed → queue stuck → spooler corrupt → driver updated Monday → no driver-staging policy. That final line is the real fix.',
      'Correlate with change: patch Tuesday, new software, an office move, a password rotation — faults love recent change.',
      'Recognise patterns: three identical tickets this week are one incident with three reporters — raise it, do not fix it three times.',
      'Separate incident (one-off) from problem (recurring cause): L1 reports the pattern, problem management owns the cure.',
      'Feed findings back into the KB — your note saves the next engineer twenty minutes and the next client a Sev upgrade.'],
    pit:['Celebrating the workaround as resolution without logging the underlying cause.','Investigating with the verdict already chosen ("it is always Outlook") — evidence first, conclusion second.'],
    tip:'Every L1 ticket contains a free L2 lesson — extract the root-cause line before you close.' },

  { id:'cs-security', lv:3, title:'Security-First Client Support', mins:7,
    sum:'You are the human firewall: verify identity out of band, spot the trifecta, handle data minimally.',
    steps:[
      'Verify identity out of band for ANY account change: call the number in company records — never the one offered in the chat or email requesting the change.',
      'Treat urgency + authority + secrecy ("the CEO needs it now, tell no one") as the social-engineering trifecta: verify first, apologise for the delay after.',
      'Practise least privilege: request elevated access through approval, use it for the task, let it expire.',
      'Never share, reuse, or write down credentials — no client, manager, or auditor ever needs your password.',
      'Handle client data minimally: view only what the ticket requires, and keep unrelated personal data out of screenshots (GDPR).',
      'Report suspected phishing or social engineering immediately — a false alarm costs minutes, a missed one can cost the company.'],
    pit:['Resetting MFA or a password because an email looked legitimate.','Discussing the ticket of one user with a different caller — even a manager — without verification.'],
    tip:'Every identity check you perform is an attack that failed. Verify like it is routine, because it is.' },

  { id:'l4-rca', lv:4, title:'Root-Cause Analysis: 5 Whys to Fault Tree', mins:9,
    sum:'Move from "it broke again" to "here is the cause and the control that prevents recurrence" using structured RCA.',
    steps:['Fix the incident first, then schedule the RCA within 48h whilst the timeline is fresh.',
      'Build the timeline from evidence (logs, change records, ticket notes) — never from memory.',
      'Apply 5 Whys to the first domino: keep asking "why did that state exist?" until you reach a process or design cause.',
      'Cross-check with a fault-tree view: list every necessary condition for the outage and mark which failed.',
      'Separate the trigger (what started it today) from the root cause (why it was possible at all).',
      'Write the RCA as: impact, timeline, root cause, contributing factors, corrective actions with owners and dates.'],
    pit:['Stopping at a human error verdict — ask why the process allowed that human error.',
      'Corrective actions with no owner or date: they become the next incident.'],
    tip:'An RCA that names a person instead of a process guarantees a repeat incident.' },

  { id:'l4-arch', lv:4, title:'Architecture Thinking for Support Engineers', mins:8,
    sum:'See the service as layered dependencies (network → compute → data → identity) so you can localise and predict failures.',
    steps:['Draw the request path for your broken service: client, DNS, LB, app tier, database, identity, network segments.',
      'Test each hop with a read-only probe (ping, curl, Test-NetConnection) and mark the first failing layer.',
      'Ask what the single points of failure are: one DC, one certificate, one service account, one disk.',
      'Correlate failures to change: which dependency changed recently (cert renewal, DNS TTL, capacity limit)?',
      'Recommend redundancy or monitoring as the fix when a cause repeats, not just a repair.'],
    pit:['Diagnosing the loudest layer instead of the first failing one in the path.',
      'Assuming redundancy exists without testing failover.'],
    tip:'Every outage is a missing control wearing a costume. Find the missing monitoring, limit or failover.' },

  { id:'l4-capacity', lv:4, title:'Capacity, Performance & Predictable Failure', mins:8,
    sum:'Most "random" slowdowns are capacity curves: know CPU, RAM, disk IO and saturation signals per platform.',
    steps:['Baseline when healthy: idle CPU, RAM headroom, disk queue, network throughput — you cannot spot drift without a baseline.',
      'Read saturation in order: CPU steal/queue, RAM paging, disk IO wait, network retransmits.',
      'Correlate growth: storage filling at X GB/week predicts the outage date — raise capacity before it.',
      'Distinguish contention (shared resource, neighbours slow too) from exhaustion (hard limit reached).',
      'Document thresholds and automate alerts at 70% so tickets arrive before the outage.'],
    pit:['Adding CPU/RAM without checking IO wait — the classic misdiagnosed bottleneck.',
      'Treating repeated OOM kills as application bugs when the box is undersized.'],
    tip:'Capacity failures are the only incidents you can schedule in advance — use that.' },

  { id:'ai-nn', lv:5, title:'AI & Deep Learning Fundamentals for IT', mins:9,
    sum:'What a neural network actually is, in service-desk terms: layers, weights, training and inference.',
    steps:['A neural network is layered functions: inputs → weights → sums → activation → outputs; "deep" just means many layers.',
      'Training = adjusting weights to reduce error on examples (loss). Inference = using the frozen result.',
      'The model only knows patterns from its training data — it never "looks up" facts; stale data means stale answers.',
      'LLMs predict likely tokens from context — confident wording is not correctness; verify factual outputs.',
      'Support angle: AI features in M365/Chrome/antivirus all call remote models — check connectivity, licences and data policy before local "broken AI" tickets.'],
    pit:['Treating model output as ground truth in tickets without verification.',
      'Assuming the model can access today\u2019s data after training.'],
    tip:'Explain AI to clients as "a very well-read intern": helpful, fast, occasionally wrong with confidence.' },

  { id:'ai-training', lv:5, title:'How Models Learn (and Why They Fail)', mins:8,
    sum:'Datasets, loss, epochs, overfitting and drift — the vocabulary you need when an ML engineer escalates to you.',
    steps:['Data is split: train (learn), validation (tune), test (final honest score).',
      'Overfitting = memorising the training set: great on old data, poor on new — like an agent who only handles yesterday\u2019s tickets.',
      'Underfitting = too simple to capture the pattern: bad everywhere.',
      'Drift = the world changed after training (new OS, new fraud pattern) and accuracy silently decays.',
      'GPU/CUDA "out of memory" and version mismatches are the infra side you will actually be asked about — check nvidia-smi and framework versions first.'],
    pit:['Blaming the model when the data pipeline upstream broke.',
      'Mixing CUDA/driver/framework versions without recording a known-good combination.'],
    tip:'When an ML engineer escalates, they need infra facts (versions, VRAM, logs), not opinions about the model.' },

  { id:'ai-prompt', lv:5, title:'Prompting & AI Assistants on the Service Desk', mins:7,
    sum:'Use AI assistants effectively and safely: context in, constraints out, privacy always.',
    steps:['Give the assistant the ticket context: platform, exact error, severity, what you already tried.',
      'Constrain the output: "answer only about this issue, max 5 steps, read-only commands".',
      'Never paste client personal data, passwords or keys into third-party AI tools (GDPR + policy).',
      'Validate CLI suggestions before running: read every command as if a stranger wrote it.',
      'Use AI drafts for client replies, then edit tone and facts — you own the message, not the model.'],
    pit:['Pasting ticket data with names/emails into public AI tools.',
      'Running generated PowerShell as admin without reading it.'],
    tip:'The model writes, you verify. Every time. That is the whole safety model.' }
];

var EXAM_BANK: ExamQuestion[] = [
  { lv:1, q:'A user reports VPN error 809 from the office. Most likely cause?', o:['Wrong password','NAT/firewall blocking VPN passthrough (ESP/UDP 500/4500)','Expired SSL certificate on the VPN server','The user is not on Wi-Fi'], a:1, why:'Error 809 is almost always the network path blocking the VPN protocol — NAT traversal or firewall rules.' },
  { lv:1, q:'Webmail (OWA) works but desktop Outlook cannot connect. Where is the fault most likely?', o:['Exchange server is down','The mailbox is deleted','Local Outlook profile or desktop network layer','DNS for the whole domain'], a:2, why:'Server-side mail is reachable via webmail, so focus on the local profile/network.' },
  { lv:1, q:'A user gets an APIPA address (169.254.x.x). What does this mean?', o:['Static IP misconfiguration','The machine is IPv6 only','DHCP failed — no lease was obtained','The DNS server is down'], a:2, why:'169.254.x.x is self-assigned APIPA: the client could not reach a DHCP server.' },
  { lv:1, q:'TOTP codes stopped working and the phone clock was changed recently. First check?', o:['Re-register the account','Phone clock set to automatic/network time','Reinstall Teams','Reset the AD password'], a:1, why:'TOTP is time-based — 30s+ of clock drift invalidates codes. Fix the clock first.' },
  { lv:1, q:'"My account keeps locking every 15 minutes." Best next step?', o:['Unlock it repeatedly and monitor','Find the device sending the stale password via the lockout event source','Disable the account permanently','Change the domain password policy'], a:1, why:'Repeated lockouts mean something keeps submitting old credentials — event 4740 names the source workstation.' },
  { lv:1, q:'Which ping sequence correctly localises a network fault layer?', o:['Gateway first, then 127.0.0.1, then DNS','127.0.0.1 > default gateway > 8.8.8.8 > hostname','google.com only, repeatedly','The printer, then the gateway'], a:1, why:'Stack → LAN → internet → DNS: the first failing hop names the layer at fault.' },
  { lv:1, q:'A PC BSODs with MEMORY_MANAGEMENT repeatedly. Test what before software changes?', o:['Reinstall Office','RAM with MemTest86','The printer driver','Windows activation'], a:1, why:'MEMORY_MANAGEMENT frequently indicates faulty RAM — test memory before touching software.' },
  { lv:1, q:'Suspected ransomware: files renaming en masse on a file share. FIRST action?', o:['Run a full AV scan from the machine','Isolate the device from the network and escalate as Sev 1','Reboot into safe mode','Delete the ransom note files'], a:1, why:'Containment beats cure: isolate immediately, preserve evidence, escalate — scanning after spread wastes the window.' },
  { lv:1, q:'Outlook OST file is corrupt. The safe fix is…', o:['Delete the server mailbox','Rename/delete the local OST and let it re-sync','Edit the OST with a hex editor','Convert OST to PST manually'], a:1, why:'The OST is a local cache and re-syncs from the server after recreation.' },
  { lv:1, q:'Windows Update keeps failing at 30%. Check FIRST?', o:['Free disk space','The graphics driver','Antivirus exclusions','The Wi-Fi channel'], a:0, why:'Low free space is the most common update failure cause and the cheapest to fix.' },
  { lv:1, q:'One participant hears echo of their own voice in Teams. Where is the problem?', o:['On the person hearing the echo','On the far-end device (speaker+mic loop)','On the Teams server','On everyone’s headsets'], a:1, why:'The heard echo originates on the remote side — mute far-end participants one at a time.' },
  { lv:1, q:'Print jobs stick for the whole floor. After checking the queue, next?', o:['Reinstall Windows','Stop the Print Spooler, clear the spool folder, restart it','Replace the printer','Change the users group'], a:1, why:'A jammed spooler blocks all queues — clear the spool folder with the service stopped.' },
  { lv:1, q:'Which ticket title follows good practice?', o:['"HELP!!! it is broken"','"User cannot log in"','"Windows 11 — VPN error 809 from home office"','"Network problem"'], a:2, why:'Platform + specific symptom + context makes tickets findable and actionable.' },
  { lv:1, q:'A PC shows Disk 100% on an old HDD during updates. Best recommendation?', o:['Registry cleaner','SSD upgrade path + verify SMART health','Reinstall Windows','Add more RAM only'], a:1, why:'HDD saturation under IO load is a hardware bottleneck — SMART check, then SSD upgrade.' },
  { lv:1, q:'Before resetting any user MFA, you must…', o:['Nothing, the ticket is proof enough','Verify identity out-of-band (phone number on file)','Ask them to email a copy of their ID','Reset immediately to reduce downtime'], a:1, why:'Out-of-band identity verification prevents attacker-driven MFA resets.' },
  { lv:1, q:'sfc /scannow keeps failing on the same file. What repairs the store BEFORE it?', o:['chkdsk /f','DISM /Online /Cleanup-Image /RestoreHealth','gpupdate /force','msconfig'], a:1, why:'DISM repairs the component store that SFC depends on — run DISM first for recurring SFC errors.' },
  { lv:1, q:'A user typed their password on a machine with active malware. After cleanup…', o:['Do nothing else','Force a password reset for that user','Reimage the server','Change the Wi-Fi password'], a:1, why:'Assume captured credentials — force a reset for accounts typed on the infected device.' },
  { lv:1, q:'The first ping that FAILS in the ladder (stack→gateway→8.8.8.8→domain) tells you…', o:['Nothing useful','The network layer where the fault begins','The user is exaggerating','To reinstall the NIC driver'], a:1, why:'The first failing hop localises the fault: stack, LAN, ISP, or DNS.' },
  { lv:1, q:'Teams shows "spinning" on sign-in. Standard first move?', o:['Clear the Teams cache and retry','Reinstall Windows','Reset the router','Create a new Microsoft account'], a:0, why:'A corrupted Teams cache is the classic sign-in hang cause — clear it before bigger moves.' },
  { lv:2, q:'nslookup via the local resolver, via 8.8.8.8, and via the authoritative NS return different answers. This proves…', o:['DNS is random','The local resolver serves stale/different data (cache or split-horizon)','The domain is deleted','nslookup is broken'], a:1, why:'Divergent answers localise the issue to the resolver path — caching or split-horizon views.' },
  { lv:2, q:'A GPO setting is not applying. Which gpresult section explains WHY it was skipped?', o:['Applied GPOs','Denied GPOs (security filtering/WMI)','Slow link detection','Site name'], a:1, why:'The Denied GPOs section names the filtering (security groups, WMI) that skipped the GPO.' },
  { lv:2, q:'A domain-linked GPO conflicts with an OU-linked GPO. Which wins?', o:['Domain policy always','The OU-linked (closer/last) policy','A random one','Both apply simultaneously'], a:1, why:'Precedence: Local > Site > Domain > OU — the closest/last applied wins on conflict.' },
  { lv:2, q:'Event 4740 lockouts show Source Workstation "BRANCH-PC-04". Correct action?', o:['Unlock the user and wait','Investigate saved credentials on BRANCH-PC-04 (Credential Manager, mapped drives, tasks)','Rebuild the domain','Disable the user'], a:1, why:'4740 names the offender — clear stale credentials at the source or the loop continues.' },
  { lv:2, q:'An Authentication-Results header shows spf=fail for external mail. Meaning?', o:['The recipient mailbox is full','The sending IP is not authorised by the sender domain’s SPF record','The DKIM key is expired','The mail server is offline'], a:1, why:'SPF fails when the sending IP is not in the domain’s authoritative SPF record — spoof, phishing, or a misconfigured relay.' },
  { lv:2, q:'Scope statistics show 0 free addresses in a VLAN scope. User-visible symptom?', o:['Slow Wi-Fi only','New clients get 169.254.x.x (APIPA) while leased clients keep working','All clients lose DNS instantly','Printers stop spooling'], a:1, why:'Exhausted scope: existing leases hold, new clients get no offer → APIPA.' },
  { lv:2, q:'Two DHCP servers answer on one VLAN with different gateways. This indicates…', o:['Normal redundancy','A rogue DHCP device (e.g. consumer router) on the network','A DNS misconfiguration','A full ARP table'], a:1, why:'Multiple offers = rogue DHCP — trace the winning server in ipconfig /all and enable DHCP guard.' },
  { lv:2, q:'CrystalDiskInfo shows rising Reallocated + Pending sectors. Action?', o:['Ignore, drives self-heal','Plan replacement and verify backups now','Run chkdsk and close the ticket','Defragment the drive'], a:1, why:'Rising reallocated/pending sectors predict failure — schedule replacement and confirm restore capability first.' },
  { lv:2, q:'A RAID 5 array shows "Degraded". Meaning?', o:['All data is lost','One member failed; the array runs without redundancy until replaced','The array is rebuilding already','The controller cache is disabled'], a:1, why:'Degraded = lost redundancy with data intact; replace the failed member promptly.' },
  { lv:2, q:'An Intune policy "is not applied" on a device. FIRST check?', o:['Re-enrol the device','Trigger a device sync and verify the assignment group membership','Reinstall Windows','Reset the compliance policy'], a:1, why:'Stale check-ins and group membership changes explain most policy-appearance issues; sync + verify assignment first.' },
  { lv:2, q:'The same service crashes on 40 machines at 03:14. This suggests…', o:['40 separate hardware faults','A coordinated change (patch/GPO/script) hit them simultaneously','Users coincidentally clicked the same thing','The clocks are wrong'], a:1, why:'Fleet-wide same-time errors correlate to a centralised change — pull the change log.' },
  { lv:2, q:'The strongest L2 escalation package contains…', o:['A screenshot of the error','Timeline + scope + tests already performed + hypothesis + what you need','Just the ticket number','A promise to fix it later'], a:1, why:'Evidence, ruled-out items, and a clear ask let L3 act immediately without repeating L1 work.' },
  { lv:2, q:'Invoke-Command to SRV01 fails with WinRM errors. Check first?', o:['Printer drivers','WinRM service + firewall on 5985 and TrustedHosts','The DNS of the print server','The user account type'], a:1, why:'Remoting needs WinRM running, the firewall rule, and correct TrustedHosts for non-domain scenarios.' },
  { lv:2, q:'DMARC with policy p=reject and failing alignment results in…', o:['Mail delivered to junk','The message is rejected','The message is delayed 24h','Nothing — DMARC is informational only'], a:1, why:'p=reject instructs receivers to reject unaligned mail — alignment failures become hard bounces.' },
  { lv:2, q:'Frequent unexpected shutdowns (event 41/6008) with NO stop codes. Prime suspect?', o:['A bad font','Thermal/power issues — check temperatures and PSU','Office installation','The browser cache'], a:1, why:'Hard shutdowns without BSOD are usually thermal or power — HWMonitor temps and PSU checks come first.' },

  { lv:3, q:'A client opens with "everything is broken" and gives no details. Best first move?', o:['Ask which browser they use','Capture the four anchors: who, what exactly, since when, what changed','Restart the machine remotely','Assign Sev 1 immediately'], a:1, why:'Scope and specificity first: the four anchors turn a vague complaint into a diagnosable ticket.' },
  { lv:3, q:'You have no fix 40 minutes into a Sev 2 with a 30-minute update SLA. Correct action?', o:['Wait until you have good news','Send a structured update now: findings, plan, next update time in CET','Close and reopen the ticket to reset the clock','Tell the client the issue is fixed'], a:1, why:'Response and update SLAs are met by communication, not resolution — update now with findings and a next-update time.' },
  { lv:3, q:'Mid-call, the client starts shouting about a third failure this week. Best de-escalation opening?', o:['Match their urgency and call a manager too','Let them finish, apologise for the impact, then give one concrete next step with a time','Explain that the fault lies with another team','End the call and reply by email instead'], a:1, why:'LAST: listen fully, apologise for impact, present a plan with a time — never argue fault in the heat of the call.' },
  { lv:3, q:'Which escalation handoff gives L2 the fastest path?', o:['A ticket bump reading "still broken, please help"','Exact error verbatim, repro steps, environment, everything tried with results, and your hypothesis','A screenshot of the original complaint only','A phone call with no written notes'], a:1, why:'An evidence bundle plus a hypothesis lets L2 confirm instead of restarting the investigation.' },
  { lv:3, q:'An "urgent" email from the CEO asks you to reset an MFA device and says to keep it confidential. First action?', o:['Reset it — the CEO outranks policy','Reply asking for email confirmation','Verify the request out of band using the number in company records','Forward it to the whole IT team'], a:2, why:'Urgency + authority + secrecy is the social-engineering trifecta: verify out of band before any credential action.' },
  { lv:3, q:'The fix works on your test machine. When do you close the ticket?', o:['Immediately — your test is proof','After the client confirms in their own workflow and confirms nothing else is affected','After the SLA expires','Once you have rebooted the server'], a:1, why:'Closure requires client verification in their real workflow plus an "anything else affected?" sweep.' },
  { lv:3, q:'Third identical printer-jam ticket this week from different users. What does a senior analyst raise?', o:['Nothing — just three separate quick fixes','A problem-management ticket: three incidents point to one recurring root cause','A Sev 1 outage declaration','A training session for the users'], a:1, why:'Repeated identical incidents mean one underlying problem; incident handling alone never removes the cause.' },
  { lv:3, q:'During a remote session the client offers to type their password for you. Correct response?', o:['Accept — it saves time','Accept but change it afterwards','Decline: passwords never enter sessions; use verified reset channels','Ask them to paste it in the chat instead'], a:2, why:'Credentials never enter chats or remote sessions; password work goes through verified reset channels only.' },

  { lv:4, q:'In the 5 Whys method, the analysis should stop when it reaches\u2026', o:['The person who clicked the wrong button','A process, design or control cause','The first hardware fault','The help-desk queue'], a:1, why:'5 Whys is complete only when it reaches a systemic cause; "human error" is always one level too shallow.' },
  { lv:4, q:'A service fails every night at 02:00 exactly. The strongest first hypothesis family is\u2026', o:['Random hardware glitches','A scheduled process: maintenance window, backup, certificate check or a capacity threshold','User behaviour','DNS propagation'], a:1, why:'Clock-regular failures correlate to scheduled jobs or scheduled state \u2014 log rotation filling a disk, cert checks, backups, quotas.' },
  { lv:4, q:'Which item belongs in a post-incident RCA corrective action?', o:['"Users should be more careful"','"Add disk-usage alert at 70% on SRV01 \u2014 owner: J. Datu \u2014 due 30 Jan"','"Monitor the situation"','"Investigate further when time allows"'], a:1, why:'A corrective action needs a specific control, an owner and a date; anything else is a wish, not a control.' },
  { lv:4, q:'The first failing hop in a layered path (client \u2192 DNS \u2192 LB \u2192 app \u2192 DB \u2192 identity) tells you\u2026', o:['Which team caused the outage','Which layer to investigate \u2014 everything after it is untested territory','The root cause','Nothing until the vendor confirms'], a:1, why:'The first failing layer localises the investigation; layers behind it cannot be blamed until that layer is proven healthy.' },
  { lv:4, q:'A file server volume grows 12 GB/week with 90 GB free. As L4 you raise\u2026', o:['Nothing \u2014 90 GB is plenty','A capacity ticket: exhaustion in ~7 weeks, request expansion or cleanup now','A Sev 1 outage immediately','A user training session on file sizes'], a:1, why:'Capacity failures are predictable: 90/12 \u2248 7.5 weeks \u2014 raise the change now with the date, before it becomes an incident.' },
  { lv:4, q:'CPU was upgraded but the system stayed slow; disk IO wait is 80%. The real bottleneck is\u2026', o:['CPU','Disk IO','DNS','The application licence'], a:1, why:'IO wait shows the CPU is mostly idle waiting on storage \u2014 adding CPU cannot help; investigate the storage layer.' },

  { lv:5, q:'In a neural network, "training" primarily means\u2026', o:['Writing more code','Adjusting weights to reduce error on examples','Buying more GPUs','Compressing the model file'], a:1, why:'Training iteratively adjusts weights to minimise a loss function over examples; inference then uses the frozen result.' },
  { lv:5, q:'A model scores 99% on its training data and 61% on new data. This is\u2026', o:['A healthy model','Overfitting \u2014 it memorised the training set','Underfitting','Data leakage into DNS'], a:1, why:'A large train/new gap is classic overfitting: the model memorised instead of generalising.' },
  { lv:5, q:'An LLM gives a confident but wrong answer about a policy updated last week. Most likely reason?', o:['The server is down','Its training data predates the change \u2014 it never "looks up" facts','The GPU is overheating','The user\u2019s browser cache'], a:1, why:'LLMs generate from training patterns; anything newer than the training data is unknown \u2014 verify current facts externally.' },
  { lv:5, q:'PyTorch reports "CUDA out of memory" during training. First practical check?', o:['Reinstall Windows','nvidia-smi: VRAM consumers and batch size \u2014 free the GPU or reduce batch','Downgrade the driver','Rename the dataset folder'], a:1, why:'OOM is a resource question: see what holds VRAM (nvidia-smi) and lower the batch/model footprint before exotic fixes.' },
  { lv:5, q:'The safest way to use an AI assistant for client-facing ticket text is\u2026', o:['Paste client names/emails so the draft is accurate','Give context without personal data, then verify and edit before sending','Send the raw output unedited','Let it choose the severity too'], a:1, why:'Data minimisation (GDPR) plus human verification: no personal data into third-party tools, and you own the final message.' },
  { lv:5, q:'"Model drift" means\u2026', o:['The GPU is physically loose','The world changed after training so real-world accuracy silently decays','The model file was moved between disks','Users moved to a different network'], a:1, why:'Drift is data-world change after training (new OS versions, new fraud patterns) \u2014 it degrades accuracy without any error message.' }
];

var SCENARIOS: Scenario[] = [
  { id:'sc-vpn', title:'The 14:00 Call — VPN Dead Before a Client Meeting', sev:'Sev 2 · VPN/Network',
    brief:'A sales director phones from the home office 40 minutes before a client call: "VPN is dead, error 809, and I have a 14:00 CET presentation. My colleague next door connects fine on the same Wi-Fi."',
    steps:[
      { msg:'Client: "I just restarted twice, still error 809. Can you just fix it? I have 35 minutes."',
        opts:[
          { t:'Reassure with a plan: acknowledge Sev 2, start the SLA clock, and collect the exact error, adapter state (ipconfig /all), and which network he is on (home Wi-Fi vs hotspot).', ok:true, fb:'Correct: expectation + evidence in one move. The "colleague connects fine" hint points at his machine/network, not the VPN server.' },
          { t:'Tell him to reinstall the VPN client immediately — that usually works.', ok:false, fb:'Risky guess: reinstalling burns 10 of his remaining 35 minutes, and 809 is a network-path error, not client corruption.' },
          { t:'Escalate straight to L2 — this sounds advanced.', ok:false, fb:'Premature: L1 can isolate this. Escalating without evidence burns the SLA and your credibility.' } ] },
      { msg:'You test: ipconfig /all is healthy, internet works, but error 809 repeats. The colleague connects fine. Next move?',
        opts:[
          { t:'Ask him to test the mobile hotspot — 809 is NAT/firewall related, so the hotspot result will isolate his home router.', ok:true, fb:'Exactly right: hotspot works → his router blocks ESP/UDP 500/4500 → enable IKEv2 or firewall rules; hotspot also fails → his machine profile.' },
          { t:'Conclude the VPN server is down and email the whole floor a warning.', ok:false, fb:'Contradicted by evidence: the colleague on the same Wi-Fi connects fine — the server is demonstrably up.' },
          { t:'Change his DNS to 8.8.8.8 and hope.', ok:false, fb:'DNS is not involved in an 809 handshake failure — this is protocol blocking, not name resolution.' } ] },
      { msg:'Hotspot test: VPN connects instantly. He has 15 minutes to his call.',
        opts:[
          { t:'Keep him on the hotspot for the 14:00 call, then schedule the durable fix (router NAT/firewall rules or IKEv2 with fragmentation) after the meeting.', ok:true, fb:'Perfect triage: business continuity first, root cause second. Document both in the ticket.' },
          { t:'Push him to fix the router now — no time like the present.', ok:false, fb:'Never experiment with a home router mid-crisis with a client call in 15 minutes.' },
          { t:'Close the ticket as resolved since VPN now works.', ok:false, fb:'Not resolved — he is on a mobile hotspot. The home-network root cause still needs the durable fix and follow-up.' } ] }
    ],
    debrief:'Error 809 + "works for colleague" = local network path. The hotspot test isolates it in one step, and business continuity (the 14:00 call) always outranks the elegant fix. Escalation criteria: if the hotspot test ALSO failed, capture route print and client logs for L2.' },

  { id:'sc-mfa', title:'Locked Out on Monday — the New Phone', sev:'Sev 3 · Account/MFA',
    brief:'An accountant opens a ticket Monday 08:10: "New phone over the weekend, now my authenticator is empty and I am locked out. Payroll deadline is 12:00 CET."',
    steps:[
      { msg:'Client: "I really cannot wait for a callback, payroll closes at noon. Just reset my MFA now, please?"',
        opts:[
          { t:'Verify identity out-of-band: call the number on file, confirm details, and only then plan the re-enrolment — while starting immediately.', ok:true, fb:'Correct: payroll urgency justifies speed, not skipped identity checks. MFA resets are the #1 account-takeover vector.' },
          { t:'Reset MFA right away since the request came from his email.', ok:false, fb:'His mailbox is exactly what an attacker would use. Email is not identity proof.' },
          { t:'Tell him to wait for the standard SLA because it is Sev 3.', ok:false, fb:'In-policy but tone-deaf: the payroll deadline is a business-impact fact — raise urgency, keep the checks.' } ] },
      { msg:'Identity verified by phone. Old device is wiped and sold — it cannot re-scan a QR code.',
        opts:[
          { t:'Issue a temporary access pass / clear the registration for re-enrolment, walk him through registering the new phone, then remove all stale MFA methods.', ok:true, fb:'Textbook recovery: fresh registration plus hygiene on the method list. Document the identity proof used.' },
          { t:'Email him the QR code so he can scan it from his phone.', ok:false, fb:'Enrolment secrets in email defeat the purpose of MFA — anyone with the mailbox could enrol. Never do this.' },
          { t:'Tell him to borrow a colleague’s phone and register there.', ok:false, fb:'The authenticator would live on someone else’s device — that breaks the second factor entirely.' } ] },
      { msg:'He is in, payroll saved. One last hygiene step before you close?',
        opts:[
          { t:'Remove the old phone from MFA methods, note the incident with the identity-proof details, and advise enabling authenticator cloud backup.', ok:true, fb:'Complete close: no stale enrolments, clean audit trail, prevention advice. This is what a trusted L1 looks like.' },
          { t:'Leave the old device listed in case he wants to switch back.', ok:false, fb:'A dead enrolment is an attack surface and a future lockout mystery.' },
          { t:'Nothing — payroll is saved, that is the ticket.', ok:false, fb:'Half-done: the stale method remains usable by whoever holds the old phone.' } ] }
    ],
    debrief:'Urgency changes your speed, never your identity checks. Re-enrolment with method hygiene + documentation is safe and auditable. Escalation criteria: any hint the lockout was not the user (phishing follows) → security, Sev 1.' },

  { id:'sc-mail', title:'The Silent Inbox — Outlook Hangs, Webmail Does Not', sev:'Sev 3 · Microsoft 365/Email',
    brief:'A project manager reports: "Outlook stuck on Trying to connect since yesterday 16:00. Restarted twice. Webmail works fine. I have a proposal to send today."',
    steps:[
      { msg:'Client: "Webmail works but it is awful for attachments. Can you make desktop Outlook work today?"',
        opts:[
          { t:'Capture the key fact (webmail OK), then check add-ins: start outlook.exe /safe to rule out a recent add-in.', ok:true, fb:'Right call: webmail OK means the mailbox is fine — the fault is local. /safe is a 30-second test that often names the culprit.' },
          { t:'Delete the OST file immediately and rebuild the profile.', ok:false, fb:'Destructive-first is backwards: test the cheap reversible things (safe mode) before touching data files.' },
          { t:'Escalate to the Exchange team — the server must be misbehaving.', ok:false, fb:'Webmail working proves server-side connectivity; escalate with evidence only if local fixes fail.' } ] },
      { msg:'Safe mode: Outlook connects instantly. Normal mode: hangs. An add-in installed last week is the suspect.',
        opts:[
          { t:'Disable the recent add-in, retest normal mode, and notify the add-in owner that its update may have broken auth.', ok:true, fb:'Correlation beats coincidence: new add-in + symptom start line up. Disable, verify, then report to the owner.' },
          { t:'Disable ALL add-ins and leave it there — done.', ok:false, fb:'Blunt but incomplete: the user loses functionality and the specific culprit stays unknown, so it recurs.' },
          { t:'Reinstall Office to be sure.', ok:false, fb:'A 45-minute nuclear option with no diagnosis. The add-in correlation is already in hand.' } ] },
      { msg:'Add-in disabled, Outlook stable for an hour. How do you close this properly?',
        opts:[
          { t:'Document: symptom timeline, webmail-OK evidence, safe-mode test, culprit add-in, owner notified; monitor 24h, then close with a one-line RCA.', ok:true, fb:'Gold-standard close: reproducible facts, named cause, owner informed, monitoring window. Future-you says thank you.' },
          { t:'Close now — it works.', ok:false, fb:'One stable hour is not a trend; without documentation the next occurrence starts from zero.' },
          { t:'Tell the user to never use add-ins again.', ok:false, fb:'Overreach: what happens to the add-in belongs to its owner and policy, not an L1 ticket.' } ] }
    ],
    debrief:'Webmail-vs-desktop is the fork in every mail ticket. Safe mode converts suspicion into evidence in 30 seconds. Escalation criteria: safe mode ALSO failing → profile/OST rebuild; both failing with a clean local state → capture autodiscover/test results for L2.' },

  { id:'sc-ransom', title:'Friday 17:40 — the Screen That Says "Your Files Are Encrypted"', sev:'Sev 1 · Security',
    brief:'A finance user calls, voice shaking: "My screen is red. It says my files are encrypted and to pay within 48 hours. Files on my desktop have weird names. What do I do??"',
    steps:[
      { msg:'Client: "Should I restart it to make the message go away?"',
        opts:[
          { t:'"Do NOT restart, do not click anything. Unplug the network cable / turn off Wi-Fi NOW — I am escalating this as Sev 1." Then preserve evidence (photo of the note, exact time).', ok:true, fb:'Exactly right: containment first. Every second online risks the file server; the note photo and timeline matter to security and insurers.' },
          { t:'Run a full antivirus scan from the machine while connected to catch everything.', ok:false, fb:'While connected, the encryption process may still be spreading to shares. Isolate FIRST, scan SECOND.' },
          { t:'"Pay the ransom from the company card and reboot."', ok:false, fb:'Never: paying funds crime, is often sanctions-illegal, and is a decision far above L1. Escalate immediately.' } ] },
      { msg:'Device isolated. User adds: "I did open an invoice attachment this morning, from a client I did not recognise."',
        opts:[
          { t:'Record the exact attachment filename, sender address, and time opened; hand it all to security/L2 as patient-zero evidence.', ok:true, fb:'Correct: the initial access vector is the most valuable intel for containment and the post-incident review.' },
          { t:'Delete the email and the attachment so nobody else opens it.', ok:false, fb:'That destroys evidence — security needs the original email with headers for IOCs and blocking rules.' },
          { t:'Ask the user to open the attachment again to confirm it is the cause.', ok:false, fb:'Never re-trigger an active threat. The timeline evidence in hand is sufficient.' } ] },
      { msg:'Security takes over the incident. The user asks: "Will I be in trouble?"',
        opts:[
          { t:'"This is exactly why we rehearse — you reported it in minutes, which is what matters. Security will take your statement; we handle the rest."', ok:true, fb:'Blame-free response keeps reporting fast in future incidents — security culture, not just politeness. The RCA follows via problem management.' },
          { t:'"Yes, security will deal with you — you clicked it."', ok:false, fb:'Blame teaches employees to hide infections. The click is the vector, not the crime; the process failed, not only the person.' },
          { t:'"I am not sure, nobody told me what to say here."', ok:false, fb:'Understandable, but the L1 owns client reassurance during incidents: report facts upward, calm the user down.' } ] }
    ],
    debrief:'Ransomware play: ISOLATE → PRESERVE → ESCALATE → REASSURE. Speed of user reporting beats speed of any tool. Escalation criteria: this one IS the escalation — Sev 1, security in the loop, nothing "fixed" at L1.' },

  { id:'sc-printer', title:'The Whole Floor Cannot Print Before the Board Meeting', sev:'Sev 2 · Hardware/Printer',
    brief:'An EA reports: "Nobody on floor 3 can print. The board pack prints at 10:30 CET. The printer shows Offline. It worked yesterday."',
    steps:[
      { msg:'Client: "It says Offline. We already turned it off and on twice."',
        opts:[
          { t:'Check the network path and scope: ping the printer IP and confirm other floor users queue to the same device — establish scope before action.', ok:true, fb:'Correct: "Offline" + floor-wide scope points at network/queue, not one desktop. The ping separates power/network from spooler issues.' },
          { t:'Reinstall the printer driver on the EA’s machine — she prints the board pack.', ok:false, fb:'One desktop’s driver cannot explain a floor-wide failure — fix the common layer first.' },
          { t:'Order a new printer, this one is broken.', ok:false, fb:'No evidence yet — "Offline" is usually network or spooler, not hardware death.' } ] },
      { msg:'Printer IP pings fine. The queue holds 47 jobs, oldest from 07:58 — a 60 MB architectural drawing.',
        opts:[
          { t:'Stop the spooler, clear the spool folder, restart it, then test with a 1-page job — the giant stale job is the prime suspect.', ok:true, fb:'Classic: one oversized/corrupt head-of-queue job blocks everyone. Clear, restart, small test print proves recovery.' },
          { t:'Delete all 47 jobs and ask everyone to resend — then investigate nothing further.', ok:false, fb:'Close, but incomplete: without noting the offending job (owner, size, time), it happens again next week.' },
          { t:'Power-cycle the printer a third time and wait.', ok:false, fb:'They already did it twice; the queue state says spooler, not device.' } ] },
      { msg:'Queue cleared, test page prints. 09:40. Board pack at 10:30. What makes this a professional close?',
        opts:[
          { t:'Verify with 2-3 users (not just the EA), document the offending job details, and stay reachable until after the 10:30 print.', ok:true, fb:'Textbook: verify scope recovery, document evidence (owner/size/time), and own the risk window personally.' },
          { t:'Close the ticket — the test page printed!', ok:false, fb:'A test page is not the board pack. Verify the real workload and stay accountable through the deadline.' },
          { t:'Ask the EA to handle any further issues herself.', ok:false, fb:'Abandoning the risk window you own — the opposite of SLA discipline.' } ] }
    ],
    debrief:'Floor-wide + "Offline" + pingable IP = spooler/queue. The oldest giant job is usually the blocker. Escalation criteria: recurring giant-job jams → print-server policy (max job size, user training) via problem management.' },

  { id:'sc-slow', title:'"Everything is Slow" — the Vague Monday Crowd', sev:'Sev 3 · Windows/Performance',
    brief:'Three users from the same team file tickets within an hour: "PC is really slow since this morning." No errors, no specific app. The manager is annoyed.',
    steps:[
      { msg:'Client: "It is just slow. Everything. Since about 9:00."',
        opts:[
          { t:'Measure one machine: Task Manager during the slowness — which resource is pegged (CPU / Memory / Disk)? Facts first, and note the cluster pattern (3 tickets, 1 team, 1 hour).', ok:true, fb:'Correct: "slow" is not data. One measured machine converts the complaint into a signal — and the cluster hints at a shared cause.' },
          { t:'Reimage one PC — that always fixes slow.', ok:false, fb:'Nuclear with zero evidence, and if the cause is server-side, you have burned hours and learned nothing.' },
          { t:'Reply "please restart and monitor" and close all three tickets.', ok:false, fb:'Dismisses a correlated cluster — three same-time reports from one team is a pattern, not an anecdote.' } ] },
      { msg:'Task Manager: Disk 100% on all three, CPU idle. All three machines started a full AV scan at 09:00 — a new policy pushed it into business hours.',
        opts:[
          { t:'Confirm the correlation, then raise it with the security/patching owner to reschedule scans off-hours; give users documented temporary relief meanwhile.', ok:true, fb:'Root-cause thinking at L1: the symptom is local, the cause is a policy change. Route the fix to the owner with evidence.' },
          { t:'Tell users to disable antivirus permanently on their machines.', ok:false, fb:'A security regression traded for a performance complaint — never unilaterally.' },
          { t:'Add more RAM to all three machines.', ok:false, fb:'Memory is not the bottleneck (CPU idle, disk pegged) — hardware spend that fixes nothing.' } ] },
      { msg:'Scans rescheduled to 02:00, machines are normal. Closing thoughts?',
        opts:[
          { t:'Link all three tickets to one problem record with the timeline and the policy change ID; brief the team that scan schedules will be announced in future.', ok:true, fb:'Problem management in action: one cause, linked tickets, process fix, communication — this is L1 maturity, not just ticket closing.' },
          { t:'Close all three separately with "fixed after restart".', ok:false, fb:'A false narrative hides the real cause and guarantees a fourth ticket next month.' },
          { t:'Nothing more — the manager stopped complaining.', ok:false, fb:'Silence is not resolution: without the problem record, the next policy push recreates the outage.' } ] }
    ],
    debrief:'Correlated "slow" reports = shared cause until proven otherwise. Measure one machine, name the saturated resource, and route policy-level causes to their owners with evidence. Escalation criteria: any performance change tied to a recent patch/policy rollout goes to change management with your timeline.' },

  { id:'sc-angry', title:'The Third Call — Furious Client, Recurring Printer Fault', sev:'Sev 3 · Windows (recurring)',
    brief:'A finance manager calls, visibly angry: "This printer has failed three times this week. I have payroll printing in 20 minutes. Your team never fixes anything properly."',
    steps:[
      { msg:'Client: "I do not want apologies, I want it WORKING. Now." How do you open?',
        opts:[
          { t:'Listen once fully, apologise for the payroll impact specifically, then commit to one timed step: "Give me two minutes to clear the queue remotely — my next update is at 10:42."', ok:true, fb:'Correct: the vent is heard once, the apology targets the real impact, and a timed micro-commitment converts anger into confident waiting.' },
          { t:'Defend the team: "We already fixed it twice — someone must be jamming it."', ok:false, fb:'Blame ends cooperation instantly — and you have no evidence yet of who or what jams it.' },
          { t:'Escalate straight to your manager while she is still on the line.', ok:false, fb:'Passing emotion upward without a plan reads as abandonment; handle the ticket, arrange a manager only if she insists.' } ] },
      { msg:'You clear three stuck payroll jobs and restart the spooler — printing resumes. What now?',
        opts:[
          { t:'Have her print one page herself and confirm, then ask whether anything else is affected before any closure talk.', ok:true, fb:'Right: client verification in her own workflow plus the "anything else?" sweep is the closure standard.' },
          { t:'Close the ticket immediately — the spooler is running, job done.', ok:false, fb:'She has not verified, and a silent second symptom will reopen this as a Sev 2 tomorrow.' },
          { t:'Offer to print the payroll batch for her from your desk.', ok:false, fb:'Printing payroll documents outside ticket scope is a data-handling breach, not service.' } ] },
      { msg:'She calms down and asks: "Why does this keep happening?" Best senior answer?',
        opts:[
          { t:'Show the pattern: three jams since Monday driver update — propose removing the staged driver and raising a problem ticket so it stops recurring.', ok:true, fb:'Exactly the L1-to-L2 mindset: correlate with change, remove the cause, and raise problem management instead of patching forever.' },
          { t:'Tell her the printers are old and the budget decision is above you.', ok:false, fb:'Possibly true, but you hold concrete evidence (the driver change) — lead with that, not with resignation.' },
          { t:'Say it will not happen again and close.', ok:false, fb:'An unverified promise — and the pattern in front of you says otherwise.' } ] }
    ],
    debrief:'De-escalation is a sequence, not a script: hear the impact, apologise once with meaning, commit to a timed step, verify in her workflow, then convert the recurrence into root-cause action. Escalation criteria: payroll deadline at risk → Sev 2; signs of a wider spooler fault on the print server → L2 immediately.' },

  { id:'sc-phish', title:'The Urgent CEO Request — Verify or Be Social-Engineered', sev:'Sev 2 · Account/Security',
    brief:'An email marked URGENT, apparently from the CEO: "In a meeting, phone dying. My MFA is broken and I need it reset NOW — please do not email me about this, board confidentiality." You have 15 minutes before the next meeting named in the mail.',
    steps:[
      { msg:'The request carries urgency, authority, and secrecy. Your first move?',
        opts:[
          { t:'Do not act on the email: verify out of band using the number listed in company records — call or walk over.', ok:true, fb:'Correct: urgency + authority + secrecy is the social-engineering trifecta; only out-of-band verification decides.' },
          { t:'Reset the MFA — it is the CEO, and refusing could cost you your job.', ok:false, fb:'This is exactly the pressure attackers count on; a real CEO is verified in one minute, an attacker gets nothing.' },
          { t:'Reply to the email asking "is this really you?"', ok:false, fb:'The attacker controls that inbox — the confirmation will come back enthusiastically.' } ] },
      { msg:'You call the real CEO: no request was made. What now?',
        opts:[
          { t:'Do not reply; report to security as active phishing with headers preserved, and ask the mail team to check for other recipients.', ok:true, fb:'Right: preserve evidence, alert the defenders, let them hunt — replying only tips off the attacker.' },
          { t:'Delete the email and move on quietly.', ok:false, fb:'That destroys evidence and leaves every colleague a target — the attacker simply retries.' },
          { t:'Reply to tell the sender they have been caught.', ok:false, fb:'You burn the detection advantage: attackers who know they are seen move faster or erase traces.' } ] },
      { msg:'Security confirms three staff received the same mail and one already clicked. Your role as the reporting L1?',
        opts:[
          { t:'Write the timeline ticket: who received what, when, who clicked, actions taken — and recommend a refresher warning to all staff.', ok:true, fb:'Documentation turns one lucky catch into organisational defence; the timeline is what incident response runs on.' },
          { t:'Nothing — security owns it now.', ok:false, fb:'Handing off the work is right; dropping the documentation is not. Your intake evidence started the case.' },
          { t:'Email all staff yourself warning about the CEO impersonation.', ok:false, fb:'Well-meant, but staff-wide mails during an active incident are the call of the security team — you may spread confusion or tip the attacker.' } ] }
    ],
    debrief:'Out-of-band verification is the one habit that defeats social engineering: urgency, authority and secrecy are signals to verify, not to comply. Escalation criteria: any credential action actually performed → Sev 1 security incident immediately, with the full timeline attached.' }
];

var DEMO_TEXT = 'Remote user getting VPN Error 809 after home router reboot and Windows 11 update - urgent client call in 30 mins';
