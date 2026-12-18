'use strict';
var SEV_RULES = {
    1: { label: 'Sev 1 — Critical / Outage', short: 'Sev 1', responseMins: 15, updateMins: 60, cls: 'bg-red-600 text-white', nbd: false },
    2: { label: 'Sev 2 — High / Major Degradation', short: 'Sev 2', responseMins: 30, updateMins: 120, cls: 'bg-orange-500 text-slate-950', nbd: false },
    3: { label: 'Sev 3 — Normal / Single User Issue', short: 'Sev 3', responseMins: 120, updateMins: 240, cls: 'bg-amber-400 text-slate-950', nbd: false },
    4: { label: 'Sev 4 — Low / Service Request', short: 'Sev 4', responseMins: 240, updateMins: null, cls: 'bg-sky-600 text-white', nbd: true }
};
var TOOLKIT = {
    gws: { name: 'Google Workspace (Admin & User Suite)', tools: [
            { id: 'gws-admin', name: 'Google Admin Console', desc: 'User suspension/password reset, 2-Step Verification / MFA recovery, group permissions, Chrome Enterprise policies', cmds: ['gam info user <email>  # if GAM is installed'] },
            { id: 'gws-gmail', name: 'Gmail Routing & Header Analyzer', desc: 'Trace delayed/blocked mail, SPF/DKIM/DMARC failures', cmds: [] },
            { id: 'gws-drive', name: 'Google Drive Sharing / Permissions Audit', desc: 'Audit external shares and access rights', cmds: [] },
            { id: 'gws-meet', name: 'Google Meet / Calendar Sync Diagnostics', desc: 'Meeting room double-booking, calendar sync failures', cmds: [] }
        ] },
    remote: { name: 'Remote Access', tools: [
            { id: 'rdp', name: 'RDP', desc: 'Native Windows remote desktop (needs VPN/network line of sight)', cmds: ['mstsc /v:<hostname>.corp.local'] },
            { id: 'teamviewer', name: 'TeamViewer', desc: 'Cross-network remote control, client joins with session ID', cmds: [] },
            { id: 'anydesk', name: 'AnyDesk', desc: 'Lightweight remote control, client joins with 9-digit address', cmds: [] },
            { id: 'splashtop', name: 'Splashtop', desc: 'Managed remote access with session recording', cmds: [] }
        ] },
    itsm: { name: 'Ticketing & ITSM', tools: [
            { id: 'servicenow', name: 'ServiceNow', desc: 'Incident tracking, work notes, SLA timers (synced with Work-Note tabs)', cmds: [] },
            { id: 'jsm', name: 'Jira Service Desk (JSM)', desc: 'Internal comments, L2 sub-tasks (synced with Work-Note tabs)', cmds: [] },
            { id: 'freshservice', name: 'Freshservice', desc: 'Private notes, impact/urgency matrix (synced with Work-Note tabs)', cmds: [] },
            { id: 'zendesk', name: 'Zendesk', desc: 'Internal notes on agent timeline (synced with Work-Note tabs)', cmds: [] }
        ] },
    sys: { name: 'System & OS Diagnostics', tools: [
            { id: 'eventviewer', name: 'Event Viewer', desc: 'Application/System logs around the incident window', cmds: ['wevtutil qe System /c:20 /f:text /rd:true', 'Get-WinEvent -LogName Application -MaxEvents 20'] },
            { id: 'taskmgr', name: 'Task Manager', desc: 'CPU/RAM/disk hogs, hung processes', cmds: ['tasklist /v', 'qprocess'] },
            { id: 'powershell', name: 'PowerShell', desc: 'One-click copyable diagnostic commands', cmds: ['Get-WinEvent -LogName System -MaxEvents 30 | Format-Table TimeCreated,Id,LevelDisplayName,Message -AutoSize', 'sfc /scannow', 'gpupdate /force', 'Get-Service | Where-Object {$_.Status -ne "Running"} | Select-Object Name,DisplayName'] },
            { id: 'sysinternals', name: 'Sysinternals Suite', desc: 'Process Explorer (handles), Autoruns (startup), ProcMon (file/registry tracing)', cmds: ['procexp64', 'autoruns64', 'procmon64 /Quiet /Minimized'] }
        ] },
    net: { name: 'Network Troubleshooting', tools: [
            { id: 'wireshark', name: 'Wireshark', desc: 'Packet capture for dropped sessions, retransmits, TLS failures', cmds: ['wireshark -i "Ethernet" -k   (then filter: tcp.analysis.retransmission)'] },
            { id: 'ping', name: 'ping', desc: 'Basic reachability and latency', cmds: ['ping -t 8.8.8.8'] },
            { id: 'tracert', name: 'tracert / traceroute', desc: 'Path and hop latency to the destination', cmds: ['tracert 8.8.8.8'] },
            { id: 'nslookup', name: 'nslookup', desc: 'DNS resolution checks', cmds: ['nslookup portal.corp.local'] },
            { id: 'netstat', name: 'netstat', desc: 'Open ports and active connections', cmds: ['netstat -ano | findstr ESTABLISHED'] }
        ] },
    hw: { name: 'Hardware & Health Checks', tools: [
            { id: 'hwmonitor', name: 'HWMonitor', desc: 'Thermals, voltages, fan speeds', cmds: [] },
            { id: 'memtest86', name: 'MemTest86', desc: 'RAM diagnostics — boot from USB, 4+ passes overnight', cmds: [] },
            { id: 'crystaldiskinfo', name: 'CrystalDiskInfo', desc: 'SSD/HDD SMART health, reallocated sectors, wear level', cmds: ['wmic diskdrive get model,status'] }
        ] },
    identity: { name: 'Identity & Deployment', tools: [
            { id: 'ad', name: 'Active Directory', desc: 'AD Users & Computers: account unlock, password reset, GPO results', cmds: ['gpresult /r'] },
            { id: 'intune', name: 'Microsoft Intune', desc: 'MDM device sync / compliance state, remote actions', cmds: [] },
            { id: 'sccm', name: 'SCCM (ConfigMgr)', desc: 'Client health, package deployment status', cmds: [] },
            { id: 'pdq', name: 'PDQ Deploy', desc: 'Silent package / patch deployment to the affected machine', cmds: [] }
        ] },
    code: { name: 'Scripting & Native Tools (C++ / Python)', tools: [
            { id: 'logscan-cpp', name: 'logscan (C++ log triage)', desc: 'Dependency-free C++17 tool — error patterns, severities and a verdict in seconds (repo: cpp/)', cmds: ['cmake -S cpp -B cpp/build && cmake --build cpp/build', './cpp/build/logscan data/logs/sample_system.log', './cpp/build/logscan C:/Windows/System32/winevt/Logs/System.evtx  # or any text log export'] },
            { id: 'python-net', name: 'Python network one-liners', desc: 'Instant reachability, DNS and HTTP checks from any machine with Python 3 — no dependencies', cmds: ['python3 -c "import socket; print(socket.gethostbyname(\'portal.corp.local\'))"', 'python3 -c "import urllib.request; print(urllib.request.urlopen(\'https://portal.corp.local\', timeout=5).status)"', 'python3 -m http.server 8000  # temp file share on :8000 for screenshots/logs'] },
            { id: 'python-log', name: 'Python log triage', desc: 'Count ERROR/WARN/CRITICAL patterns and tail failing lines from any log file', cmds: ['python3 -c "import sys,collections,re; c=collections.Counter(re.findall(r\'(ERROR|WARN|CRITICAL)\', open(sys.argv[1], errors=\'ignore\').read())); [print(k, v) for k, v in c.items()]" data/logs/sample_system.log', 'python3 -c "import sys; ls=[l.rstrip() for l in open(sys.argv[1], errors=\'ignore\') if \'ERROR\' in l]; print(\'\\n\'.join(ls[-20:]))" /var/log/syslog'] },
            { id: 'python-kb', name: 'itsupport_kit (Python CLI)', desc: 'Built-in solution knowledge base, ticket triage, runbooks and read-only healthcheck (repo: automation/)', cmds: ['cd automation && python -m itsupport_kit kb search <keywords>', 'python -m itsupport_kit kb show PRN-001', 'python -m itsupport_kit triage', 'python -m itsupport_kit healthcheck'] }
        ] }
};
var KB = [
    { id: 'vpn', platform: 'vpn', root: 'VPN client cannot establish a tunnel \u2014 typically blocked by NAT/firewall (error 809), an unreachable gateway, expired credentials or a failed MFA prompt.', match: ['vpn', 'error 809', 'tunnel', 'forticlient', 'globalprotect', 'anyconnect', 'cannot connect remotely', 'remote access failed', 'vpn will not connect', 'remote access', 'work from home', 'cisco', 'ssl vpn', 'timeout',
            '809', '619', '720', '789', 'split tunnel', 'cisco'],
        title: 'VPN connection failure', estimate: 'quick',
        l1: [
            'Confirm the exact error code and whether the connection fails before or after credentials are entered.',
            'Check basic connectivity: can the user reach any website (WiFi/LAN working) whilst the VPN fails?',
            'Restart the VPN client and retry; on Windows, run the client as administrator once.',
            'Check the adapter: "ipconfig /all" — look for a virtual adapter with an IP after connecting.',
            'Try an alternative network (mobile hotspot) to isolate the corporate firewall/home router.',
            'Verify the user account is not locked and that the MFA push arrives during the attempt.'
        ],
        planb: [
            'Reinstall or repair the VPN client, then install the latest version from the software portal.',
            'Switch the client protocol to the TCP fallback option as per the vendor guide.',
            'If error 809 (NAT/firewall blocking), ask the user to try from a different network and collect "tracert" to the VPN gateway.',
            'Ask the user for screenshots of the error and the client log file (e.g. %ProgramData%\\<vendor>\\logs).'
        ],
        escalation: 'Escalate to L2/Network if the VPN gateway itself is unreachable from multiple users or if logs show authentication-server timeouts.',
        dataToGather: 'Client version, OS build, exact error code, client log file, tracert to the VPN gateway, time of last successful connection (CET).',
        tools: ['ping', 'tracert', 'nslookup', 'powershell', 'eventviewer', 'anydesk', 'teamviewer'] },
    { id: 'mfa', platform: 'identity', root: 'MFA factor mismatch \u2014 the authenticator was re-enrolled or the device replaced, so tokens no longer match the identity-provider registration.', match: ['mfa', '2fa', 'two factor', '2-step', 'verification code', 'authenticator', 'locked out', 'account lockout', 'otp', 'authenticator app', 'new phone', 'lost my phone', 'code not arriving', 'verification failed', 'approval prompt', 'otp code',
            'lockout', 'entra', 'sso', 'token', 'credential', 'login'],
        title: 'MFA / 2-Step Verification failure or account lockout', estimate: 'quick',
        l1: [
            'Confirm the account status in the directory (disabled, locked, expired password) before touching MFA.',
            'Ask whether the authenticator app was changed, the phone replaced, or the number changed recently.',
            'Have the user try "I cannot use my authenticator" / backup codes, or retry the push approval with airplane mode off.',
            'Check for time-skew issues on TOTP codes (phone clock set to automatic/network time).',
            'If the account is locked, unlock it and reset the sign-in counter; confirm sign-in works on a trusted device.'
        ],
        planb: [
            'Re-register the MFA factors for the user from the admin console (identity provider admin side).',
            'Issue a temporary access pass / one-time bypass code where policy allows, and force re-enrolment at next sign-in.',
            'Collect screenshots of the exact failure and the user recent sign-in activity if the admin portal shows it.'
        ],
        escalation: 'Escalate to L2/IAM if re-registration fails, if sign-in logs show suspicious activity, or if the tenant policy blocks temporary access.',
        dataToGather: 'Username/UPN, exact error message, time of failures (CET), whether the phone/number changed, admin-console sign-in log excerpt.',
        tools: ['gws-admin', 'ad', 'intune', 'servicenow'] },
    { id: 'password', platform: 'identity', root: 'Credential failure \u2014 an expired password, stale cached credentials, or an account lockout from repeated failed attempts.', match: ['password', 'forgot my password', 'reset password', 'expired password', 'cannot login', 'sign in failed', 'forgot password', 'incorrect password', 'account locked', 'login failed', 'wrong password',
            'lockout', 'entra', 'sso', 'token', 'credential', 'login'],
        title: 'Password reset / sign-in failure', estimate: 'quick',
        l1: [
            'Verify the caller identity per the verification standard before any change.',
            'Check whether the password has expired or the account is disabled in the directory.',
            'Perform the reset in the admin console / AD Users & Computers, and set "user must change at next logon" if policy requires.',
            'Confirm Caps Lock / keyboard layout and that the user is using the correct UPN format.',
            'Have the user sign in and confirm cached credentials (mapped drives, email) refresh.'
        ],
        planb: [
            'If sign-in still fails after reset, unlock the account and clear the bad-PWD counters.',
            'On Windows with a domain account offline, connect via VPN first so the new credentials can be validated.',
            'Collect the exact error text and, if available, the directory event (event ID 4625) around the attempt.'
        ],
        escalation: 'Escalate to L2/IAM if the account repeatedly locks (possible stale credential saved somewhere) or identity sync errors appear.',
        dataToGather: 'UPN, verification details, error text, times of failed attempts (CET), devices still using the old password.',
        tools: ['ad', 'gws-admin', 'servicenow'] },
    { id: 'slow', platform: 'windows', root: 'Resource exhaustion or software bloat \u2014 disk/CPU saturation, startup bloat, pending updates or failing drive health.', match: ['slow', 'running slow', 'lag', 'performance', 'frozen', 'hang', 'not responding', 'crawling', 'very slow', 'takes forever', 'laggy', 'frozen', 'stuck', 'hang', 'running slow',
            'frozen', '100 cpu', 'disk', 'boot', 'startup', 'windows update', 'restart'],
        title: 'Slow machine / performance degradation', estimate: 'extended',
        l1: [
            'Open Task Manager and sort by CPU, memory and disk — identify the top process.',
            'Check free disk space (aim for more than 15% free on the system drive).',
            'Reboot if uptime is long; after reboot, re-check Task Manager before opening anything else.',
            'Run Windows Update and check for a pending reboot; run "gpupdate /force" if policy changes were recent.',
            'Check Event Viewer (System) for disk errors (event IDs 7, 153) and WHEA warnings.'
        ],
        planb: [
            'Run "sfc /scannow" and "DISM /Online /Cleanup-Image /RestoreHealth" for system-file integrity.',
            'Use Process Explorer to inspect the top process; use Autoruns to disable junk startup entries.',
            'Check SMART health with CrystalDiskInfo and thermals with HWMonitor if hardware degradation is suspected.',
            'Collect a Process Monitor trace of the first two minutes after logon if the slowness occurs at logon.'
        ],
        escalation: 'Escalate to L2/Endpoint if disk SMART shows warnings, thermals are excessive, or a runaway process cannot be identified.',
        dataToGather: 'Top processes screenshot, disk free space, SMART status, relevant Event Viewer entries, uptime.',
        tools: ['taskmgr', 'powershell', 'sysinternals', 'eventviewer', 'crystaldiskinfo', 'hwmonitor', 'anydesk', 'teamviewer'] },
    { id: 'bsod', platform: 'windows', root: 'Faulty driver or failing hardware \u2014 a stop code raised by a device driver, memory fault or disk error.', match: ['bsod', 'blue screen', 'stop code', 'unexpected reboot', 'kernel power', 'blue screen of death', 'restarts by itself', 'randomly restarts', 'critical process died', 'whea', 'page fault', 'reboot loop', 'shut down unexpectedly',
            'crash', 'restart'],
        title: 'Blue Screen of Death (BSOD) / unexpected reboot', estimate: 'extended',
        l1: [
            'Record the stop code and the affected driver or module shown on screen or in the dump.',
            'Check Event Viewer (System) for BugCheck event 1001 and the minidump path.',
            'Check Windows Update history and recently installed drivers; roll back the most recent driver if the timing matches.',
            'Run "sfc /scannow" and a memory diagnostic if RAM is suspected.',
            'Check disk health (SMART) and cable connections.'
        ],
        planb: [
            'Boot into Safe Mode to confirm whether the fault disappears outside the normal driver set.',
            'Analyse the minidump with WinDbg ("!analyze -v") if comfortable, otherwise attach the dump for L2.',
            'Run MemTest86 overnight (4+ passes) if the stop code implicates memory.',
            'Use Driver Verifier only under L2 guidance.'
        ],
        escalation: 'Escalate to L2/Endpoint for recurring BSODs, dump analysis, or hardware faults — do not keep re-imaging a machine that BSODs.',
        dataToGather: 'Stop code, minidump file, recent driver/Windows updates, SMART and RAM test results.',
        tools: ['eventviewer', 'powershell', 'sysinternals', 'memtest86', 'crystaldiskinfo', 'logscan-cpp', 'python-log'] },
    { id: 'network', platform: 'vpn', root: 'Local connectivity or name-resolution failure \u2014 WiFi/LAN link down, a DHCP mis-lease (169.254 APIPA) or DNS not resolving.', match: ['no internet', 'wifi', 'wifi', 'network down', 'cannot browse', 'dns', 'limited connectivity', 'ethernet', 'websites will not open', 'internet not working', 'cannot connect to wifi', 'wifi keeps disconnect', 'wifi drops', 'slow internet', 'dns error', 'no network', 'no connection', 'router', 'modem', 'ip address',
            'dhcp', 'ipconfig', 'packet loss', '169.254', 'lan', 'ping', 'slow network'],
        title: 'No internet / network connectivity', estimate: 'quick',
        l1: [
            'Check the physical/virtual link: is the adapter up, correct Wi-Fi SSID, cable seated?',
            'Run "ipconfig /all" — check for an APIPA address (169.254.x.x) or a missing gateway/DNS.',
            '"ping 8.8.8.8" then "ping google.com" to separate IP vs DNS problems.',
            '"nslookup portal.corp.local" against the internal DNS; "ipconfig /flushdns" and retry.',
            '"ipconfig /renew" if DHCP failed; confirm whether other users are affected or not.'
        ],
        planb: [
            'Reset the stack: "netsh winsock reset", "netsh int ip reset", then reboot.',
            'Set a known-good static DNS temporarily to isolate a DHCP/DNS fault.',
            '"tracert 8.8.8.8" to find the failing hop and capture with Wireshark if packets vanish mid-path.'
        ],
        escalation: 'Escalate to L2/Network if a whole site or floor is affected, the gateway is unreachable, or tracert shows an infrastructure hop dropping.',
        dataToGather: 'ipconfig /all output, ping/tracert results, whether one user or many, switch/Wi-Fi AP details.',
        tools: ['ping', 'tracert', 'nslookup', 'netstat', 'wireshark', 'powershell', 'python-net'] },
    { id: 'printer', platform: 'hardware', root: 'Print spooler or driver fault \u2014 a stuck queue, offline port or corrupted driver after an update; docks and external monitors follow the same driver path.', match: ['printer', 'print', 'printing', 'spooler', 'offline printer', 'print queue', 'wont print', 'cannot print', 'not printing', 'print job stuck', 'jam', 'toner',
            'scanner', 'paper jam', 'dock', 'docking', 'monitor', 'second screen', 'dual screen', 'usb', 'queue'],
        title: 'Printer offline / jobs not printing', estimate: 'quick',
        l1: [
            'Check the Print Spooler service: "sc query spooler"; start it if stopped ("net start spooler").',
            'Check the printer status — offline or "Use Printer Offline" ticked? Clear the flag and set the printer online.',
            'Clear stuck jobs ("printer clearqueue" equivalent), then send a test page.',
            'Ping the print server / printer IP to confirm network reachability.',
            'Confirm the driver queue on the server (L2 can check the server-side queue if the local queue is clean).'
        ],
        planb: [
            'Remove and re-add the printer with the current driver from the print server.',
            'Delete the spool files in %systemroot%\\System32\\spool\\PRINTERS with the spooler stopped.',
            'Test with a second printer/driver to isolate driver vs queue vs device.'
        ],
        escalation: 'Escalate to L2/Print team if the print server itself is down for everyone or a driver keeps crashing the spooler.',
        dataToGather: 'Printer name/IP, spooler state, queue screenshot, ping result to the device.',
        tools: ['powershell', 'eventviewer', 'anydesk', 'teamviewer'] },
    { id: 'outlook', platform: 'm365', root: 'Client-side profile or sync fault \u2014 corrupted OST, broken AutoDiscover or stale cached credentials (working webmail confirms the mailbox itself is healthy).', match: ['outlook', 'email not syncing', 'cannot send email', 'mailbox', 'teams', 'exchange', 'disconnected', 'owa', 'email down', 'cannot receive email', 'not sending', 'inbox not updating', 'teams not working', 'teams meeting', 'teams audio', 'mailbox full', 'search not working',
            'ost', 'pst', 'not syncing', 'autodiscover', 'shared mailbox', 'bounce', 'calendar', 'email'],
        title: 'Outlook / Microsoft 365 mail & Teams sync failure', estimate: 'quick',
        l1: [
            'Confirm the Outlook status bar: "Trying to connect" / "Disconnected"? Check OWA in a browser to isolate client vs service.',
            'Check for a password/MFA prompt hidden behind a window; sign in once fully.',
            'Quit Outlook and rename %localappdata%\\Microsoft\\Outlook\\.ost (it rebuilds safely), then restart Outlook.',
            'Disable recently added add-ins first; run "sfc /scannow" only if profile corruption is suspected.',
            'Create a fresh Outlook profile if the OST rebuild does not help.'
        ],
        planb: [
            'Run the Microsoft Support and Recovery Assistant (SaRA) for the affected mailbox.',
            'Collect a message trace / full mail headers for delayed or bounced mail.',
            'For Teams: sign out, clear the %appdata%\\Microsoft\\Teams cache, sign back in.'
        ],
        escalation: 'Escalate to L2/Messaging if the message trace shows service-side routing failures, tenant-wide impact, or license/attribute sync errors.',
        dataToGather: 'Affected mailbox/UPN, exact error text, OST/profile steps tried, message trace or full mail headers.',
        tools: ['powershell', 'eventviewer', 'gws-gmail', 'anydesk', 'teamviewer'] },
    { id: 'crash', platform: 'windows', root: 'Application-level fault \u2014 corrupted installation, an incompatible add-in or a faulting module after an update.', match: ['application crash', 'app crash', 'software crash', 'stops working', 'closes unexpectedly', 'faulting module', 'closes by itself', 'force close', 'stopped working', 'application error', 'when i open'],
        title: 'Application crash / software failure', estimate: 'extended',
        l1: [
            'Note the exact error text and the faulting module from Event Viewer (Application log, Event ID 1000).',
            'Reproduce once, then check the vendor known-issues page for the version in use.',
            'Update or repair the application (repair install first, full reinstall second).',
            'Rename or reset the app config/cache folder to rule out user-profile corruption.',
            'Test with a second Windows user profile to isolate profile vs machine.'
        ],
        planb: [
            'Use ProcMon during launch and capture the last operations before the crash.',
            'Check .NET / VC++ runtime versions; repair them if the faulting module points there.',
            'Collect the WER report and the app own log file.'
        ],
        escalation: 'Escalate to L2/Applications with the WER report, ProcMon trace and app logs if a clean profile and repair do not resolve it.',
        dataToGather: 'App version, Event Viewer 1000/1026 entries, ProcMon trace, crash frequency and trigger.',
        tools: ['eventviewer', 'sysinternals', 'powershell', 'anydesk', 'teamviewer', 'logscan-cpp', 'python-log'] },
    { id: 'mac', platform: 'windows', root: 'macOS connectivity or keychain/account configuration fault rather than a server-side outage.', match: ['mac', 'macos', 'macbook', 'finder', 'keychain', 'cannot connect on mac', 'imac', 'safari', 'apple'],
        title: 'macOS connectivity / account issue', estimate: 'quick',
        l1: [
            'Confirm the macOS version and whether the issue follows an OS update.',
            'Network: System Settings → Wi-Fi/Ethernet; run "ping 8.8.8.8" and a DNS lookup in Terminal.',
            'Keychain: reset the affected password entries in Keychain Access after any password change.',
            'Restart and re-test; check for pending updates.',
            'Create a second admin user to isolate profile corruption.'
        ],
        planb: [
            'Rebuild the network configuration (remove and re-add the service in Network settings).',
            'Remove and re-add the corporate account/profile (MDM) — check the Intune compliance state.',
            'Collect a sysdiagnose if a system component is failing.'
        ],
        escalation: 'Escalate to L2/Endpoint for MDM enrolment failures or persistent profile issues; include a sysdiagnose.',
        dataToGather: 'macOS version, ping/DNS results, MDM compliance status, steps already tried.',
        tools: ['ping', 'nslookup', 'intune', 'teamviewer', 'anydesk'] },
    { id: 'gws', platform: 'm365', root: 'Google Workspace account, sharing-permission or client cache fault rather than a service outage.', match: ['gmail', 'google workspace', 'google admin', 'drive sharing', 'google meet', 'google calendar', 'gsuite', 'google drive', 'shared drive', 'calendar not syncing', 'google account'],
        title: 'Google Workspace issue (Gmail / Drive / Calendar / Meet)', estimate: 'quick',
        l1: [
            'Identify the exact service affected (Gmail, Drive, Calendar, Meet) and whether it is one user or many.',
            'Check the Google Workspace Status Dashboard for a live incident.',
            'Gmail: inspect "Show original" headers — SPF/DKIM/DMARC results and routing delays; save the full header.',
            'Drive: audit the sharing settings of the affected file/folder (link vs named people, external sharing flag).',
            'Calendar/Meet: confirm room resource conflicts and calendar sync in the client.'
        ],
        planb: [
            'Admin Console: check the user account state, group membership and routing rules (content/compliance routing).',
            'Re-send with full headers attached for the mail team; test delivery to an external mailbox.',
            'For Drive permissions, restore previous sharing via the file activity log.'
        ],
        escalation: 'Escalate to L2/Workspace Admin for routing rule changes, domain-wide DMARC actions, or admin-console policy faults.',
        dataToGather: 'Full Gmail headers, affected user(s), file/folder links, Workspace status page state, times in CET.',
        tools: ['gws-admin', 'gws-gmail', 'gws-drive', 'gws-meet', 'jsm'] },
    { id: 'hw', platform: 'hardware', root: 'Physical component failure \u2014 battery/charger, thermals, storage SMART warnings or loose peripheral connections.', match: ['hardware', 'laptop', 'battery', 'overheating', 'fan noise', 'disk failure', 'clicking noise', 'no display', 'screen flicker', 'ram', 'wont turn on', 'no power', 'fan loud', 'battery not charging', 'no signal', 'keyboard not working', 'mouse not working', 'usb not working', 'hard drive', 'wont start',
            'not charging', 'charger', 'fan', 'keyboard', 'trackpad', 'black screen', 'ssd'],
        title: 'Hardware fault (power / thermal / disk / display)', estimate: 'extended',
        l1: [
            'Characterise the fault: power-on? POST beeps? display? battery? noise?',
            'Power drain: disconnect the charger, hold the power button for 30 seconds, reconnect (hard reset for laptops).',
            'Check thermals and fan behaviour with HWMonitor; clean the vents if overheating.',
            'Check disk SMART with CrystalDiskInfo; run "wmic diskdrive get model,status".',
            'Reseat or swap peripherals and test with an external display to rule out panel vs GPU.'
        ],
        planb: [
            'Run MemTest86 overnight if crashes point to RAM.',
            'Collect a HWMonitor log across a normal working session for the vendor/RMA case.',
            'Check the warranty status and prepare the RMA data before dispatch.'
        ],
        escalation: 'Escalate to L2/Hardware for physical repair or RMA — do not open the chassis unless certified.',
        dataToGather: 'Model/serial, SMART status, thermal log, exact fault behaviour, warranty status.',
        tools: ['hwmonitor', 'memtest86', 'crystaldiskinfo', 'jsm'] },
    { id: 'teams', platform: 'm365', root: 'Teams client cache or audio-device fault \u2014 stale cache, the wrong default device or a driver conflict after an update.',
        match: ['teams', 'zoom', 'mic', 'microphone', 'camera', 'webcam', 'audio', 'headset', 'speaker', 'screen share', 'call drop', 'no sound', 'video call', 'meeting audio'],
        title: 'Teams / Zoom audio, video & screen-share failure', estimate: 'quick',
        l1: [
            'Check the correct device is selected in Teams/Zoom settings (microphone, speaker and camera) and that it is not muted at the OS level.',
            'Quit Teams completely (right-click the tray icon and quit, not just close) and reopen it.',
            'Test the device in Windows Sound settings (mic level moves when speaking; camera preview works).',
            'Close other apps holding the camera or audio (browser tabs, Zoom, Skype) and retest.',
            'Update the audio/camera driver via Device Manager, then retest the call.'
        ],
        planb: [
            'Clear the Teams cache: quit Teams, delete %appdata%\\Microsoft\\Teams (classic) or %localappdata%\\Packages\\MSTeams_8wekyb3d8bbwe (new client), then sign in again.',
            'Reinstall the desktop client from the software portal.',
            'Test in the browser client (teams.microsoft.com) to isolate desktop app vs device.',
            'Collect the client version and a screenshot of Device Manager audio/camera entries for L2.'
        ],
        escalation: 'Escalate to L2/Endpoint if the device fails system-wide (not just in Teams) or after a cache clear and reinstall do not resolve it.',
        dataToGather: 'Client version, device manager status, Teams/Zoom logs (%appdata%\\Microsoft\\Teams\\logs), test results in browser client.',
        tools: ['taskmgr', 'powershell', 'eventviewer', 'anydesk', 'teamviewer'] },
    { id: 'mobile', platform: 'mobile', root: 'Device enrollment or OS-level fault \u2014 MDM sync pending, Company Portal de-enrollment or an OTA update breaking certificate/access.',
        match: ['phone', 'mobile', 'iphone', 'ios', 'android', 'intune', 'company portal', 'mdm', 'latest update', 'ota', 'firmware', 'apn', 'tablet'],
        title: 'Mobile device (iOS/Android) & MDM enrollment issue', estimate: 'extended',
        l1: [
            'Confirm the device is enrolled: open Company Portal and check the device shows as compliant and synced recently.',
            'Trigger a manual sync (Company Portal > device > Sync) and check Wi-Fi/cellular data is working.',
            'Confirm the OS version is within company policy (not a beta or older-than-minimum build).',
            'Ask the user to check date/time is set to automatic and battery optimisation is not killing the portal app.',
            'For mail/profile issues: remove and re-add the work account from the device settings, then resync.'
        ],
        planb: [
            'From the MDM console (Intune), check the device record: last check-in, compliance state and pending policy.',
            'Retire/wipe-then-re-enroll the work profile if the portal shows persistent sync errors.',
            'Check whether an OTA update coincided with the failure and whether other users on the same build are affected.',
            'Collect the device model, OS build, Company Portal diagnostics/log export for L2.'
        ],
        escalation: 'Escalate to L2/Endpoint Management if the device will not check in to MDM for over 24 hours or re-enrollment fails.',
        dataToGather: 'Device model, OS build, Company Portal diagnostics, last MDM check-in time, compliance errors.',
        tools: ['intune', 'anydesk'] },
    { id: 'software', platform: 'windows', root: 'Installation or licensing fault \u2014 a failed installer, an expired/unsynced license token, or browser cache/cookie corruption.',
        match: ['install', 'software', 'app', 'license', 'activation', 'office', 'excel', 'word', 'chrome', 'edge', 'cache', 'cookies', '403', '404'],
        title: 'Software install, licensing & browser issue', estimate: 'quick',
        l1: [
            'Capture the exact error (or 403/404) and confirm whether the app ever worked on this machine.',
            'Check the license/subscription state in the admin portal for that user (assigned, not expired).',
            'For install failures: run the installer as administrator, keep disk usage below 90%, and pause antivirus if it is blocking.',
            'For browser issues: clear cache/cookies for the affected site or test in a private window / another browser.',
            'For Office/activation: sign out and back into the Office app, then run a Quick Repair from Apps & Features.'
        ],
        planb: [
            'Use the deployment tooling (Intune/SCCM/PDQ Deploy) to redeploy a known-good package silently.',
            'Run a full Online Repair, or clean-uninstall and reinstall with the vendor removal tool.',
            'Create a fresh Windows user profile to rule out profile corruption.',
            'Collect installer logs (%temp% for MSI, Setup.exe logs) and a screenshot for L2.'
        ],
        escalation: 'Escalate to L2/Endpoint if the package fails deployment on multiple machines or the license backend shows errors.',
        dataToGather: 'Exact error/exit code, installer log, app version, license assignment screenshot, machines affected.',
        tools: ['pdq', 'sccm', 'intune', 'powershell', 'taskmgr'] },
    { id: 'files', platform: 'm365', root: 'Sync or permission fault \u2014 OneDrive sync pending, a file locked by another process, or an NTFS/SharePoint permission mismatch.',
        match: ['onedrive', 'sharepoint', 'mapped drive', 'network drive', 'folder', 'access denied', 'permission', 'sync pending', 'file locked', 'shared drive'],
        title: 'File shares, OneDrive & SharePoint access/sync issue', estimate: 'quick',
        l1: [
            'Identify exactly which path fails (local OneDrive folder, mapped drive or SharePoint URL) and the exact error.',
            'Check the OneDrive tray status: paused, signed out, or sync-pending? Resume/sign in and let it settle.',
            'Test access in the browser (SharePoint/OneDrive web) \u2014 if web works, the fault is client-side.',
            'Confirm with the data owner that the user holds the correct permission level on the folder/site.',
            'For file-locked errors: have all users close the file, then rename it with a temp suffix and retest.'
        ],
        planb: [
            'Reset OneDrive (onedrive.exe /reset) and let it resync; warn the user about download time.',
            'Re-map the drive (net use /delete, then re-map with FQDN rather than IP) and check Group Policy preferences.',
            'From the admin side, re-grant site permissions or check the sharing policy/conditional access.',
            'Collect the sync error code (OneDrive activity centre), path and permission screenshot for L2.'
        ],
        escalation: 'Escalate to L2/Collaboration if SharePoint permissions look correct but access still fails, or sync errors persist after a OneDrive reset.',
        dataToGather: 'Exact path/URL, error text or sync code, permission level, OneDrive version, whether web access works.',
        tools: ['gws-drive', 'powershell', 'anydesk', 'teamviewer'] },
    { id: 'security', platform: 'security', root: 'Security control or encryption-state fault \u2014 BitLocker recovery required, Defender blocking access, or a suspected phishing/malware event needing containment.',
        match: ['bitlocker', 'recovery key', 'encryption', 'phishing', 'suspicious', 'virus', 'malware', 'defender', 'blocked', 'ransomware'],
        title: 'BitLocker, encryption & security incident', estimate: 'extended',
        l1: [
            'If BitLocker prompts for a recovery key: verify the device belongs to the user, then retrieve the key from the admin portal (Entra/Intune/AD) and read it out \u2014 never email it.',
            'For suspected phishing: have the user NOT click anything, note the sender/subject, and report it via the report-phishing button.',
            'Run a Microsoft Defender Quick Scan, then a Full Scan if nothing is found.',
            'Check Windows Security / Defender protection history for blocked items and quote the threat name.',
            'If malware is confirmed: disconnect the machine from the network but leave it powered on for forensics.'
        ],
        planb: [
            'Check why BitLocker recovery triggered (BIOS/UEFI change, TPM reset, hardware swap) via dsregcmd /status and the portal device record.',
            'Run an Offline Scan for persistent malware and check startup items (Autoruns) for suspicious entries.',
            'For ransomware indicators, do NOT attempt decryption \u2014 isolate, preserve evidence and invoke the incident process.',
            'Collect Defender detection IDs, dsregcmd /status output and an event timeline for the security team.'
        ],
        escalation: 'Escalate suspected malware/ransomware to L2/Security immediately regardless of Sev level; escalate BitLocker to L2 if the key cannot be located or recovery repeats.',
        dataToGather: 'Defender detection ID/threat name, dsregcmd /status, screenshot of the prompt, sender details for phishing, isolation status.',
        tools: ['eventviewer', 'powershell', 'sysinternals', 'intune'],
        cli: ['dsregcmd /status', 'Get-MpThreatDetection | Select-Object -First 10', 'manage-bde -status C:', 'Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-Windows Defender/Operational";StartTime=(Get-Date).AddDays(-1)} -MaxEvents 15'] },
    { id: 'macos', platform: 'windows', root: 'macOS-specific fault: keychain password conflicts, Finder/network share caching, Jamf policy or profile enforcement, or macOS update breakage — not a server-side outage.',
        match: ['macos', 'mac os', 'macbook', 'imac', 'keychain', 'jamf', 'finder', 'safari', 'mac share', 'mac password prompt', 'mac update broke', 'self-service', 'profile installed', 'mac vpn', 'apple'],
        title: 'macOS desktop support (Keychain / Finder / Jamf)', estimate: 'quick',
        l1: [
            'Confirm macOS version (Apple menu > About This Mac) and whether the Mac is Jamf-managed (Self Service app present).',
            'Keychain password prompts: sign out of the account in System Settings > Apple ID, then back in; verify the keychain is not locked (Keychain Access > login).',
            'Finder share issues: disconnect the share (Cmd+K, eject), clear the saved credentials for that server in Keychain Access, reconnect.',
            'Safari-only faults: test in another browser to separate web issue from local profile; clear Safari website data if browser-side.',
            'If Jamf-enrolled: run a policy inventory update from Self Service and check for failed policies before manual changes.'
        ],
        planb: [
            'Create a fresh local admin test user and reproduce there — separates profile/keychain corruption from the machine build.',
            'Collect Jamf computer record: last check-in, policies failed, MDM profile status (jamf help via Terminal if needed).',
            'Safe Mode boot (hold power until options, then Safe Mode) to rule out third-party launch agents.',
            'Export the relevant console logs around incident time for L3.',
            'If Keychain corruption is confirmed: back up, then reset the default keychain via Keychain Access preferences.'
        ],
        escalation: 'Escalate to L2/macOS admin if Jamf policy enforcement fails or the keychain must be rebuilt; escalate to L3 if the fault is in the MDM profile, directory binding or file-server ACLs.',
        dataToGather: 'macOS version, Jamf check-in/policy status, exact keychain prompt wording, share path, console log excerpt.',
        tools: ['anydesk', 'teamviewer', 'gws-admin'],
        cli: ['sw_vers', 'jamf -version', 'jamf policy', 'klist -v 2>/dev/null | head -5', 'dscl . -read /Users/$USER NFSHomeDirectory'] },
    { id: 'linux_cli', platform: 'windows', root: 'Linux workstation/server fault resolved at CLI level: service state, permissions, disk space or package state — read-only diagnostics first.',
        match: ['linux', 'ubuntu', 'debian', 'rhel', 'centos', 'fedora', 'systemctl', 'systemd', 'journalctl', 'apt', 'dnf', 'yum', 'chmod', 'chown', 'bash', 'ssh server', 'cron', 'nginx', 'docker', 'kernel'],
        title: 'Linux CLI diagnostics (systemd, packages, permissions)', estimate: 'quick',
        l1: [
            'Capture the failing service name and exact error: systemctl status <service> and journalctl -u <service> -n 50.',
            'Check disk space and inode exhaustion: df -h and df -i (100% either one breaks services silently).',
            'Confirm the change window: last, lastlog and /var/log/apt/history.log (or dnf history) for recent package changes.',
            'Permissions faults: ls -l the failing path; never chmod 777 as a fix — correct owner/group instead.',
            'Reproduce the exact failing command once and record stdout+stderr verbatim.'
        ],
        planb: [
            'Service restart loop: check for a failed dependency (systemctl list-dependencies <service>) and masking (systemctl is-enabled).',
            'Package corruption: apt --fix-broken install or dnf distro-sync — after confirming with the change owner.',
            'SSH lockout risk: keep an existing session open whilst testing sshd config changes (sshd -t before restart).',
            'Collect /etc/os-release, uname -a and the full journal window for L3.',
            'If the server is production: propose a change ticket instead of live remediation.'
        ],
        escalation: 'Escalate to L3 for kernel/OS-level faults, storage/LVM issues or anything needing root on shared production systems; escalate to L4 for architecture-level redesign (single points of failure, capacity).',
        dataToGather: 'OS release, service unit name, journal excerpt, df -h/-i output, recent package history.',
        tools: ['anydesk', 'teamviewer'],
        cli: ['systemctl --failed', 'journalctl -p err -S -1h --no-pager | tail -30', 'df -h && df -i', 'free -m', 'ss -tulpn | head -20'] },
    { id: 'entra', platform: 'identity', root: 'Entra ID / identity-plane fault: Conditional Access changes, token or session invalidation, device registration or sync issues — not a simple password reset.',
        match: ['entra', 'azure ad', 'conditional access', 'device registration', 'hybrid join', 'dsreg', 'sso fails', 'token', 'refresh token', 'session revoked', 'entra id', 'ca policy', 'compliance check failed sign-in'],
        title: 'Entra ID / Conditional Access sign-in failures', estimate: 'extended',
        l1: [
            'Capture the sign-in error code from the user (or admin: Entra ID > Sign-in logs for the UPN).',
            'Check the exact failure: MFA denied, device non-compliant, location blocked, or app consent missing.',
            'Confirm whether the user is the only one affected — a CA policy change affects everyone matching it.',
            'Have the user retry from the enrolled primary device on the corporate network before any portal change.',
            'klist purge + browser profile sign-out/sign-in clears stale tokens client-side.'
        ],
        planb: [
            'Admin path: Entra ID > Users > sign-in logs — read the failure reason and the CA policy that fired (What If tool).',
            'Revoke sessions only with user consent and identity verification — it signs out every device.',
            'Device registration: dsregcmd /status — check AzureAdJoined / WorkplaceJoined state.',
            'Check for recent CA policy edits in the audit logs before assuming client fault.',
            'Package the UPN, correlation ID, timestamp and error code for L2 identity team.'
        ],
        escalation: 'Escalate to L2 identity/Entra admin for CA policy review or token revocation; escalate to L3/security immediately if sign-in failures follow phishing indicators or impossible-travel signals.',
        dataToGather: 'UPN, sign-in correlation ID, error code, CA policy name, dsregcmd /status output.',
        tools: ['gws-admin', 'ad', 'eventviewer'],
        cli: ['dsregcmd /status', 'whoami /upn', 'klist purge', 'klist'] },
    { id: 'printer_hw', platform: 'hardware', root: 'Print or physical-hardware fault: spooler jams, driver mismatch, port/IP changes or consumable/hardware failure — mechanical and queue causes first, drivers second.',
        match: ['printer', 'print queue', 'spooler', 'jam', 'toner', 'print server', 'network printer', 'scanner', 'usb device not recognised', 'peripheral', 'dock', 'monitor no signal', 'keyboard not working', 'webcam not working', 'headset'],
        title: 'Printer & peripheral hardware triage', estimate: 'quick',
        l1: [
            'Scope: one user or the whole floor? One printer or all? (Spooler fault vs device fault vs server fault.)',
            'Power-cycle the printer properly (off, 30 seconds, on) and print its self-test/configuration page.',
            'Windows: stop the Print Spooler service, clear %systemroot%\\System32\\spool\\PRINTERS, restart the service.',
            'Check the port: printer IP changed by DHCP? Ping the printer and match the port IP in printer properties.',
            'Try a different driver path: PCL6 vs PS vs class driver — note which before changing.'
        ],
        planb: [
            'Re-add the printer with the correct driver from the print server \\\\printserver instead of a vendor CDN driver.',
            'Test local printing (e.g. Microsoft Print to PDF) to separate application vs queue vs device.',
            'Hardware: check consumables, jam sensors and error codes on the panel; record the exact code for the vendor.',
            'For docks/peripherals: test the device on another machine to separate device vs port vs driver.',
            'If server-side (whole floor): check the print server queue and event log — that is L2/print-server admin territory.'
        ],
        escalation: 'Escalate to L2 for print-server or driver-package faults; escalate to L3 for VLAN/port or print-server infrastructure changes; vendor hardware faults go to the facilities/vendor contract, not IT escalation.',
        dataToGather: 'Printer model, IP, port config, spooler event entries, exact panel error code, scope of affected users.',
        tools: ['anydesk', 'teamviewer', 'eventviewer'],
        cli: ['Get-Service Spooler', 'Get-Printer | Format-Table Name,DriverName,PortName', 'Get-PrintJob -PrinterName "<queue>"', 'Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-PrintService/Operational";StartTime=(Get-Date).AddDays(-1)} -MaxEvents 15'] },
    { id: 'powershell_auto', platform: 'windows', root: 'Automation/scripting request or failure: PowerShell execution policy, module state, scheduled task or remoting (WinRM) configuration — read-only verification before any change.',
        match: ['powershell', 'script', 'script failed', 'execution policy', 'scheduled task', 'winrm', 'invoke-command', 'remoting', 'module not found', 'runbook', 'automation failed', 'batch file', 'task scheduler'],
        title: 'PowerShell & automation triage', estimate: 'quick',
        l1: [
            'Capture the exact error, the script path and the account context it runs under (interactive vs SYSTEM vs service account).',
            'Execution policy: Get-ExecutionPolicy -List — RemoteSigned vs Restricted explains most "cannot be loaded" errors.',
            'Scheduled task: Get-ScheduledTaskInfo — LastRunTime and LastTaskResult (0 = success; 0x1 = file not found; 0x41303 = never run).',
            'Remoting failures: Test-WSMan against the target; check WinRM service and firewall rule for 5985.',
            'Module missing: Get-Module -ListAvailable <name>; confirm the module is installed for the right scope/user.'
        ],
        planb: [
            'Run the script once interactively in the same account context (psexec -s or scheduled task with logged output) — context differences explain most "works for me" cases.',
            'Transcript the run: Start-Transcript around the failing block and capture the true failing line.',
            'Check sign-in/audit logs for service-account lockouts or password expiry — a very common silent task failure.',
            'For remoting: TrustedHosts for workgroup targets, and double-hop issues (CredSSP) for nested access — both L2.',
            'Version mismatch: Windows PowerShell 5.1 vs PowerShell 7 (pwsh) differences for cmdlets/encodings.'
        ],
        escalation: 'Escalate to L2 for service-account, WinRM/TrustedHosts and CredSSP configuration; escalate to L3 for GPO-deployed scripts, certificate signing requirements or server-side automation infrastructure.',
        dataToGather: 'Script path, execution account, error text, Get-ExecutionPolicy -List, task LastTaskResult, module versions.',
        tools: ['powershell', 'taskmgr', 'eventviewer'],
        cli: ['Get-ExecutionPolicy -List', 'Get-ScheduledTaskInfo -TaskName "<task>"', 'Test-WSMan <target>', 'Get-Module -ListAvailable | Select-Object Name,Version | Sort-Object Name | Select-Object -First 20'] },
    { id: 'ai_infra', platform: 'hardware', root: 'AI/ML workload fault: GPU driver/CUDA mismatch, out-of-memory on training/inference, or environment/dependency conflicts — resource and version-layer diagnosis.',
        match: ['gpu', 'cuda', 'cuda out of memory', 'pytorch', 'tensorflow', 'model training', 'inference', 'neural network slow', 'ai model', 'machine learning', 'deep learning', 'vram', 'nvidia-smi', 'llm', 'openai api', 'rate limit'],
        title: 'AI / Deep Learning workload support', estimate: 'extended',
        l1: [
            'Capture the exact framework version and error (PyTorch/TensorFlow), GPU model and nvidia-smi output.',
            'CUDA "out of memory": check batch size and other VRAM consumers (browsers, displays) — reduce batch or free the GPU first.',
            'Version alignment: driver vs CUDA vs framework matrix is the #1 failure layer — record all three versions.',
            'API-based workloads (LLM): capture the HTTP status — 401 auth, 429 rate limit, 5xx provider-side.',
            'Confirm where the model/data lives: local path vs network share — IO bottlenecks masquerade as "training is slow".'
        ],
        planb: [
            'Run the vendor device check (python -c "import torch; print(torch.cuda.is_available())") to separate driver vs framework.',
            'Pin known-good versions in a virtual environment rather than upgrading in place; record the working combo.',
            'For rate limits: add exponential backoff and batch requests; for auth: rotate the key via the provider portal.',
            'Collect the training log tail, nvidia-smi and pip freeze for L2/ML engineer review.',
            'If the workload is new to the machine: confirm the GPU is actually used (not CPU fallback) before performance tickets.'
        ],
        escalation: 'Escalate to the ML/engineering team (not standard L2) for model or pipeline internals; escalate to L3 for GPU driver/CUDA infrastructure, container runtime or capacity planning.',
        dataToGather: 'nvidia-smi output, framework versions, pip freeze excerpt, full traceback, batch size and dataset location.',
        tools: ['hwmonitor', 'powershell'],
        cli: ['nvidia-smi', 'python -c "import torch; print(torch.__version__, torch.cuda.is_available())"', 'pip show torch tensorflow 2>$null', 'driverquery /v | findstr /i "nvidia cuda"'] }
];
var PLATFORM_LABELS = { auto: 'Auto-Detect (Smart Triage)', windows: 'Windows OS & Endpoints', mobile: 'Mobile (iOS / Android / MDM)', identity: 'Identity, MFA & Access', vpn: 'VPN & Network', m365: 'M365, Outlook & Teams', hardware: 'Printers & Hardware', security: 'Security & BitLocker' };
var GUIDE_MAP = {
    printers: 'guides/01_paper_jam_guide.svg',
    mobile: 'guides/02_phone_antivirus_guide.svg',
    network_ip: 'guides/03_ipconfig_cmd_powershell.svg',
    vpn: 'guides/04_vpn_error_809_guide.svg',
    powerpoint_office: 'guides/05_powerpoint_canva_fix.svg',
    canva: 'guides/05_powerpoint_canva_fix.svg',
    windows_pc: 'guides/06_bsod_slow_pc_guide.svg',
    active_directory: 'guides/07_active_directory_lockout.svg',
    linux: 'guides/08_linux_chmod_systemctl.svg',
    video_editing: 'guides/09_video_editing_proxy_workflow.svg',
    cybersecurity: 'guides/10_phishing_incident_response.svg'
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
var GUIDE_KEYWORDS = [
    { re: /\b(canva)\b/i, key: 'canva' },
    { re: /\b(powerpoint|ppt|slide deck|export fail)\b/i, key: 'powerpoint_office' },
    { re: /\b(chmod|chown|systemctl|systemd|journalctl|apt|dnf|yum|linux)\b/i, key: 'linux' },
    { re: /\b(premiere|after effects|davinci|final cut|proxy media|vfr|cfr|frame rate|render(ing)? fail|video edit)/i, key: 'video_editing' },
    { re: /\b(phishing|spear ?phish|suspicious email|ransomware|clicked (a )?link|soc|incident response)\b/i, key: 'cybersecurity' },
    { re: /\b(paper ?jam|printer jam|print queue)\b/i, key: 'printers' },
    { re: /\b(ipconfig|dns flush|flushdns|network reset|no internet|dhcp)\b/i, key: 'network_ip' },
    { re: /\b(antivirus|malware|virus)\b/i, key: 'mobile' },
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
var GUIDE_LIBRARY = ['printers', 'mobile', 'network_ip', 'vpn', 'powerpoint_office', 'windows_pc', 'active_directory', 'linux', 'video_editing', 'cybersecurity'];
var COMMAND_EXPLAINS = [
    { key: 'ipconfig /all', phrase: 'ipconfig /all', plain: 'a full read-out of the computer network settings — its address, the network doorway it uses, and the servers that translate website names' },
    { key: 'ipconfig', phrase: 'ipconfig', plain: 'a read-out of the computer network settings — the address it was given and how it is connected' },
    { key: 'ipconfig /renew', phrase: 'ipconfig /renew', plain: 'a request for the computer to ask the network for a fresh, valid address' },
    { key: 'ipconfig /flushdns', phrase: 'ipconfig /flushdns', plain: 'clearing the computer memory of old website-name lookups so it fetches fresh ones' },
    { key: 'ping', phrase: 'ping', plain: 'a quick "are you there?" test message to check that another computer or the internet is reachable' },
    { key: 'tracert', phrase: 'tracert', plain: 'a route trace that lists every stop between the computer and the destination, so we can see where the connection stalls' },
    { key: 'nslookup', phrase: 'nslookup', plain: 'a check that website names are being translated into addresses correctly by the network' },
    { key: 'netstat', phrase: 'netstat', plain: 'a list of the computer active connections, to confirm which services it is actually talking to' },
    { key: 'sfc /scannow', phrase: 'sfc /scannow', plain: 'a built-in Windows repair scan that checks system files and replaces any that are damaged' },
    { key: 'dism', phrase: 'DISM', plain: 'a deeper Windows repair tool that fixes the system image itself' },
    { key: 'gpupdate', phrase: 'gpupdate /force', plain: 'a request for the computer to collect the latest company policies straight away instead of waiting' },
    { key: 'gpresult', phrase: 'gpresult /r', plain: 'a report of which company policies currently apply to the computer and user' },
    { key: 'sc query', phrase: 'sc query', plain: 'a status check on a Windows background service' },
    { key: 'net start', phrase: 'net start', plain: 'starting a Windows background service that had stopped' },
    { key: 'net stop', phrase: 'net stop', plain: 'stopping a Windows background service so it can be restarted cleanly' },
    { key: 'tasklist', phrase: 'tasklist', plain: 'a list of every program currently running, with how much attention each one is using' },
    { key: 'taskkill', phrase: 'taskkill', plain: 'safely closing a program that has stopped responding' },
    { key: 'wevtutil', phrase: 'wevtutil', plain: 'reading the Windows event log — the diary the computer keeps of errors and warnings' },
    { key: 'get-winevent', phrase: 'Get-WinEvent', plain: 'reading the Windows event log — the diary the computer keeps of errors and warnings' },
    { key: 'wmic diskdrive', phrase: 'wmic diskdrive get status', plain: 'a health check on the hard drive or SSD' },
    { key: 'netsh winsock reset', phrase: 'netsh winsock reset', plain: 'resetting the part of Windows that handles network connections, which clears stubborn connection faults' },
    { key: 'netsh int ip reset', phrase: 'netsh int ip reset', plain: 'resetting the network address settings back to factory defaults' },
    { key: 'dscacheutil', phrase: 'dscacheutil', plain: 'a check that website names are being translated into addresses correctly on a Mac' },
    { key: 'msdtc', phrase: '', plain: '' }
];
var EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
var ITSM_META = {
    jsm: { fn: formatJsm, hint: 'Ready for an Internal Comment or L2 sub-task description.' },
    zendesk: { fn: formatZendesk, hint: 'Internal Note for the agent timeline.' },
    freshservice: { fn: formatFreshservice, hint: 'Private Note with impact/urgency alignment.' },
    servicenow: { fn: formatServicenow, hint: 'Work Notes entry for the activity stream.' }
};
var AVATAR_SVG = '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#10150d"/><circle cx="32" cy="34" r="15" fill="#caa27e"/><path d="M18 28 q2-12 14-12 q12 0 14 12 q-6-6-14-6 q-8 0-14 6" fill="#6b4f3a"/><circle cx="26" cy="33" r="5.2" fill="none" stroke="#cbb06a" stroke-width="1.4"/><circle cx="39" cy="33" r="5.2" fill="none" stroke="#cbb06a" stroke-width="1.4"/><path d="M31 33 h3" stroke="#cbb06a" stroke-width="1.4"/><path d="M21 33 h-4 M44 33 h4" stroke="#cbb06a" stroke-width="1.2"/><circle cx="26" cy="33" r="1.4" fill="#241a12"/><circle cx="39" cy="33" r="1.4" fill="#241a12"/><path d="M29 42 q3 1.5 6 0" stroke="#8a6a50" stroke-width="1.2" fill="none"/><rect x="34" y="42.5" width="9" height="2.6" rx="1.2" transform="rotate(-8 34 42.5)" fill="#5d4a33"/><circle cx="43" cy="41.6" r="1.2" fill="#a855f7"/><path d="M45 40 q3-2 4-5 M46.5 41 q3-3 4.5-7" stroke="#9cb389" stroke-width="0.9" fill="none" opacity="0.5"/><path d="M10 64 q4-14 22-14 q18 0 22 14 z" fill="#2a3520"/><path d="M24 51 l8 6 8-6" fill="none" stroke="#1a2214" stroke-width="1.6"/><path d="M27 64 q5-6 10-6 q5 0 10 6" fill="#caa27e" opacity="0.9"/></svg>';
var PAGE_IDS = ['home', 'view-holograms', 'view-tools', 'agent', 'analyzer', 'toolkit', 'responder', 'worknotes', 'guides', 'academy'];
var CHANGELOG = [
    { v: 'v1.7', date: 'Dec 17, 2026', title: 'In-page guide viewer, Agent page & auto-hover sidebar', items: [
            'Guides now enlarge in a lightbox on the page itself (Esc or click to close) instead of opening a new tab',
            'New Agent page (02) combines the agent profile with the L1 & Plan B Playbook',
            'Guides grid is now an even 5-column layout — no more uneven last row',
            'Auto-hover sidebar restored: it slides in from the left edge and the page stays centred'
        ] },
    { v: 'v1.6', date: 'Dec 17, 2026', title: 'Hero page merged into the sidebar', items: [
            'Removed the Agent Command Hero page — the app now opens straight into Home',
            'Agent identity, avatar upload controls and the engine indicator moved into the left sidebar',
            'Fixed two unclosed <section> tags left by the SPA refactor (hero and guides sections)'
        ] },
    { v: 'v1.5', date: 'Dec 17, 2026', title: 'Home dashboard, fixed sidebar layout & clean link styling', items: [
            'New Home page with this update log, set as the default view',
            'Sidebar is pinned open on desktop and the content shifts right — nothing is covered anymore',
            'Removed the tiled sidebar background image that painted purple bars under the navigation items',
            'Sidebar links and quick-ticket presets: purple tint + gold text on hover only (0.18s); active tab is gold text only',
            'Removed the moon emoji from the After-Hours / On-Call badge; service worker cache bumped to itscc-v3'
        ] },
    { v: 'v1.4', date: 'Dec 17, 2026', title: 'SPA sidebar tab views', items: [
            'Sidebar navigation now switches page views instead of scrolling down one long page',
            'URL hash memory (#home, #analyzer, …) restored on load; Alt+0–9 shortcuts switch views'
        ] },
    { v: 'v1.3', date: 'Dec 17, 2026', title: 'Visual Guides Library centered', items: [
            'Guides Library moved to its own full-width section above the Learn Academy, expanded by default'
        ] },
    { v: 'v1.2', date: 'Dec 17, 2026', title: 'Cache fix', items: [
            'Service worker cache bumped so returning visitors receive fresh files; command-center.html synced'
        ] },
    { v: 'v1.1', date: 'Dec 17, 2026', title: 'Animated SVG guides integrated', items: [
            '10 animated troubleshooting guides wired into the Problem Analyzer, the Smart Triage chat and a Visual Guides Library'
        ] },
    { v: 'v1.0', date: 'Dec 17, 2026', title: 'Initial release', items: [
            'Command Center: L1/L2 triage engine, SLA timers, ticket queue, EU email responder, ITSM work notes, Learn Academy'
        ] }
];
var PRESETS = {
    vpn809: { sev: 2, platform: 'vpn', text: 'Since this morning I cannot connect to the VPN from my Windows laptop. The client fails with error 809 before asking for credentials. My colleague on the same floor connects fine. I have a client call at 14:00 CET.' },
    mfa: { sev: 3, platform: 'identity', text: 'I got a new phone over the weekend and now my 2-step verification codes no longer work. I am locked out of my account and my authenticator app shows nothing for work.' },
    outlook: { sev: 3, platform: 'm365', text: 'Outlook has been stuck on "Trying to connect" since yesterday afternoon. Webmail works fine in the browser. I have already restarted but it hangs at the same place.' },
    bsod: { sev: 2, platform: 'windows', text: 'My workstation has blue-screened three times today with a stop code mentioning a driver. It reboots itself and sometimes happens right after login. Nothing was installed recently that I know of.' }
};
var LESSONS = [
    { id: 'l1-vpn', lv: 1, title: 'VPN Fundamentals & Error 809', mins: 8,
        sum: 'How client VPNs connect, why NAT-traversal breaks them, and a repeatable triage flow.',
        steps: [
            'Confirm scope: one user or the whole site? One user = local; whole site = ISP/firewall — check the status page first.',
            'Run ipconfig /all: adapter, IPv4, gateway, DNS. Confirm the user has working internet at all.',
            'Error 809 = VPN blocked by NAT/firewall (no ESP passthrough). Fix: enable IKEv2 fragmentation, open UDP 500/4500, or switch protocol (SSTP uses TCP 443).',
            'Error 619/800 = wrong server address or blocked port. Error 691 = credentials — reset password or check MFA.',
            'Test with a mobile hotspot: if VPN connects on hotspot, the office/home network is blocking — escalate to network admin with that evidence.',
            'After connect: verify routes (route print) and confirm access to the target resource before closing.'
        ],
        pit: ['Restarting the machine before collecting the exact error code — you lose the evidence.', 'Blaming the VPN client without testing an alternative network first.'],
        tip: 'Always record the exact error number and the network the user is on (office/home/hotspot) — it halves escalation time.' },
    { id: 'l1-mfa', lv: 1, title: 'MFA & 2-Step Verification Recovery', mins: 7,
        sum: 'Authenticator lost, new phone, or codes rejected — the safe recovery order.',
        steps: [
            'Verify identity OUT OF BAND before any reset: call the number on file, never the one offered in the ticket chat.',
            'New phone with old device available: re-enrol the authenticator by scanning the QR again; remove the old device entry afterwards.',
            'No old device: issue a temporary access pass (TAP) or clear the MFA registration so the user re-registers with proven identity.',
            'TOTP codes rejected: check the phone clock is set to automatic/network time — 30s+ drift breaks TOTP.',
            'SMS not arriving: check signal, roaming blocks, carrier delays; switch the user to app-based push as the durable fix.',
            'Document what identity proof was used — auditors and L2 will ask.'
        ],
        pit: ['Resetting MFA after an email request alone — classic account-takeover vector.', 'Forgetting to remove the lost device from the MFA methods list.'],
        tip: 'TOTP is time-based: "my codes stopped working" is almost always phone clock drift, not a broken account.' },
    { id: 'l1-pwlock', lv: 1, title: 'Password Lockouts & Account Unlock', mins: 6,
        sum: 'Distinguish a forgotten password from a locked account and from a cached-credential loop.',
        steps: [
            '"Account locked out" = repeated bad-password attempts — often a saved old password in a phone, mapped drive, or scheduled task keeps re-locking it.',
            'Unlock, then hunt the stale credential: Windows Credential Manager, mapped drives (net use), phones with old Wi-Fi/mail passwords.',
            'Forgotten password: verify identity, reset in the identity provider, force change at next logon.',
            'If lockouts recur within minutes, do NOT keep unlocking — find the source device or escalate with the lockout timestamps.',
            'Check caps-lock/keyboard layout for "wrong password" reports — a surprising share are input issues.'
        ],
        pit: ['Unlocking repeatedly without finding the source — the loop never stops.', 'Resetting a service-account password without checking what depends on it.'],
        tip: 'Lockout timestamps reveal the polling interval of the offender: every 5 min = a phone; every 15 min = a scheduled task.' },
    { id: 'l1-outlook', lv: 1, title: 'Outlook & Exchange Connectivity', mins: 8,
        sum: 'A calm order of operations for "Outlook is stuck / disconnected / not syncing".',
        steps: [
            'Test webmail (OWA) first: webmail OK + desktop broken = local profile/network; both broken = mailbox or tenant-side.',
            'Check the Outlook status bar; run a manual Send/Receive (F9) and note any error code.',
            'Restart Outlook, then run outlook.exe /safe to rule out add-ins; disable recent add-ins that correlate with the breakage.',
            'Rebuild the profile (Control Panel > Mail > new profile) or use account repair — keep the old OST until confirmed.',
            'OST corruption: close Outlook, delete/rename the .ost (it re-syncs), reopen.',
            'VPN/proxy interference with autodiscover: test with VPN off if policy allows.'
        ],
        pit: ['Deleting the OST before checking cached-mode — you can lose offline work not yet synced.', 'Escalating without the exact error dialog text or event-log entry.'],
        tip: 'Webmail working is the most valuable data point in any mail ticket — always capture it first.' },
    { id: 'l1-teams', lv: 1, title: 'Microsoft Teams: Sign-in, Audio & Video', mins: 6,
        sum: 'No-mic, no-camera, echo, and "just spinning" — triage that finds the layer at fault.',
        steps: [
            'Spinning on sign-in: clear the Teams cache (classic: %appdata%\\Microsoft\\Teams; new Teams: Settings > Apps > Reset) and retry.',
            'No microphone: Windows Settings > Privacy > Microphone (per-app toggle) FIRST, then the device picker in Teams settings.',
            'Echo: the person hearing echo is NOT the source — the far-end speaker+mic loop is. Mute participants one by one.',
            'Video choppy for everyone = network: test wired vs Wi-Fi; call-quality analytics (CQD) is the L2 follow-up.',
            'Update Teams/OS if a recent update correlates; check USB headset firmware.'
        ],
        pit: ['Changing global device defaults when only one meeting is affected.', 'Forgetting the Windows privacy toggle — the #1 cause of "dead mic".'],
        tip: 'Echo rule: the heard echo lives on the far side — mute remote suspects one at a time.' },
    { id: 'l1-print', lv: 1, title: 'Printer Troubleshooting: Spooler, Drivers, Queues', mins: 7,
        sum: 'Stuck queue, ghost jobs, and driver mismatches — the print-flow triage.',
        steps: [
            'Clear the queue: stop the Print Spooler service, empty C:\\Windows\\System32\\spool\\PRINTERS, restart spooler.',
            'Test print from another app and another user: isolates app-specific vs system-wide faults.',
            '"Printer offline": ping the printer IP. Pings but offline = port/SNMP status; no ping = network — power-cycle, check DHCP reservation.',
            'Garbage output: wrong driver or wrong port protocol (RAW vs LPR) — reinstall the correct model driver.',
            'Clean re-add: remove device, delete the driver package (Print Management > Drivers), reboot, reinstall.'
        ],
        pit: ['Reinstalling drivers before clearing a jammed spooler — the old job resumes and "breaks" it again.', 'Testing only from the app that reported the problem.'],
        tip: 'One stuck 50 MB job can block every printer on the floor — check the queue before touching drivers.' },
    { id: 'l1-wifi', lv: 1, title: 'Wi-Fi & Basic Network Triage (the ipconfig flow)', mins: 8,
        sum: 'The 169.254 tell, the ping ladder, and how to describe a network problem so L2 loves you.',
        steps: [
            'ipconfig /all: an APIPA address (169.254.x.x) means DHCP failed — Wi-Fi "connected" but no network.',
            'Ping ladder: 127.0.0.1 (stack) > default gateway (LAN) > 8.8.8.8 (internet) > hostname (DNS). The first failing hop names the layer.',
            'Gateway OK but internet fails: ISP or proxy. 8.8.8.8 OK but hostname fails: DNS — verify settings, ipconfig /flushdns.',
            'Wi-Fi drops: check signal, band steering (2.4 vs 5 GHz), and whether wired users are affected too.',
            'netsh wlan show report gives connect/disconnect history with reasons — attach it to the ticket.',
            'Escalate with text outputs, not screenshots.'
        ],
        pit: ['Saying "no internet" without saying which ping hop failed.', 'Renewing DHCP repeatedly without checking whether other devices on the same AP work.'],
        tip: 'The ping ladder converts a vague complaint into a precise layer — DNS, gateway, ISP, or local stack.' },
    { id: 'l1-bsod', lv: 1, title: 'BSOD: Reading Stop Codes & Minidumps', mins: 7,
        sum: 'Turn "it crashed" into a named suspect: driver, RAM, disk, or heat.',
        steps: [
            'Record the stop code (IRQL_NOT_LESS_OR_EQUAL, MEMORY_MANAGEMENT, …) and any module name on the blue screen.',
            'Minidumps live in C:\\Windows\\Minidump — BlueScreenView (L1) or WinDbg !analyze -v (L2) names the faulting driver.',
            'Memory patterns (MEMORY_MANAGEMENT) → MemTest86 overnight before blaming software.',
            'Disk patterns (CRITICAL_PROCESS_DIED) → SMART with CrystalDiskInfo and chkdsk /scan.',
            'Correlation beats memory: did it start after a driver update, new hardware, or a patch? Roll that back first.',
            'Thermal shutdowns without BSOD: check temps (HWMonitor), dust, fans.'
        ],
        pit: ['Reinstalling Windows as step one — the dump already names the suspect.', 'Sending L2 a photo of the BSOD without the stop code text.'],
        tip: 'One dump is an anecdote; three with the same faulting module is a root cause. Collect both.' },
    { id: 'l1-slowpc', lv: 1, title: 'Slow PC Triage: Disk, CPU, RAM, Startup', mins: 7,
        sum: 'A 5-minute measurement plan that finds the actual bottleneck instead of guessing.',
        steps: [
            'Task Manager > Performance while the user reproduces the slowness: the pegged resource (CPU/Memory/Disk) is the story.',
            'Disk 100% on an old HDD during updates/scans: recommend the SSD upgrade path; check SMART health first.',
            'Memory: committed vs installed; browser tabs and leaks show here.',
            'Startup tab: disable heavy non-essential entries, reboot, retest.',
            'Check pending updates and scheduled AV scans during work hours — a classic cause.',
            'Document before/after numbers; rule out malware with an off-hours scan.'
        ],
        pit: ['"Registry cleaning" — no measurable effect, real risk.', 'Recommending a rebuild before measuring which resource is saturated.'],
        tip: 'Never report "it is just slow". Report: "disk at 100% while Outlook syncs, CPU idle" — that is a fixable sentence.' },
    { id: 'l1-malware', lv: 1, title: 'Malware Symptoms & Safe First Response', mins: 8,
        sum: 'Contain, preserve, escalate — never the amateur "let me click and see" approach.',
        steps: [
            'Suspected active infection: ISOLATE first (Wi-Fi off / unplug) — ransomware spread beats any ticket SLA.',
            'Preserve evidence: time, what was clicked, pop-up/ransom-note text (photo it). Do NOT reboot unless instructed.',
            'Run the company-approved AV scan; document the detection name — it drives the security response.',
            'Ransomware indicators (mass renames, ransom note): isolate, escalate as Sev 1 to security — no paying, no heroics.',
            'Adware/PUP: remove extensions, reset browser settings, check startup entries and scheduled tasks.',
            'After cleanup: force a password reset if credentials were typed on that machine.'
        ],
        pit: ['Running "free online scanners" from the infected machine.', 'Reconnecting to the network "just to test" before security clears it.'],
        tip: 'Containment first, cure second: an isolated infected laptop costs hours; a spread one costs the company days.' },
    { id: 'l1-updates', lv: 1, title: 'Windows Update Failures', mins: 6,
        sum: 'Stuck percentages, repeated rollbacks, and the honest order of repairs.',
        steps: [
            'Note the KB number and exact failure code from Settings > Windows Update > Update history.',
            'Free disk space first — updates fail with under ~10 GB free more often than for any other reason.',
            'Run the update troubleshooter, then DISM /Online /Cleanup-Image /RestoreHealth and sfc /scannow.',
            'Persistent corruption: stop wuauserv/bits, clear C:\\Windows\\SoftwareDistribution\\Download, restart services, re-detect.',
            'A patch that breaks a business app: document KB + app + error; pause that KB per policy while L2 plans.'
        ],
        pit: ['Clearing SoftwareDistribution mid-install.', 'Permanently hiding a security update without L2/security sign-off.'],
        tip: 'DISM repairs the component store that sfc relies on — run DISM first when sfc keeps failing on the same file.' },
    { id: 'l1-ticket', lv: 1, title: 'Ticket Hygiene & Client Communication', mins: 6,
        sum: 'The habits that make your tickets trusted by L2, auditors, and clients alike.',
        steps: [
            'Title pattern: [Platform] [Symptom] — e.g. "Windows 11 — VPN error 809 from home office".',
            'Facts, not adjectives: exact error text, timestamps with timezone, and the result of each thing already tried.',
            'Every action gets a timestamped note — the timeline is reconstructed from notes alone.',
            'Every client update states: what was done, what happens next, and when they will hear from you (CET/GMT).',
            'Close with resolution + one-line root cause; a "fixed" ticket with no notes is a future incident.',
            'Severity follows business impact, not client volume.'
        ],
        pit: ['Notes written only for yourself — L2 reads them cold.', 'Promising fix times you cannot control (vendor response windows).'],
        tip: 'Write every note as if the reader has zero context and 2 minutes — because that is exactly who reads it.' },
    { id: 'l2-dns', lv: 2, title: 'DNS Deep Dive: Records, Caching & Tooling', mins: 12,
        sum: 'From "site is down" to a named record, TTL, or resolver problem — the L2 method.',
        steps: [
            'Interrogate the chain: nslookup host (default resolver) vs nslookup host 8.8.8.8 (public) vs nslookup host <authoritative-NS> — the answer difference localises the fault.',
            'Records: A/AAAA (name→IP), CNAME (alias), MX (mail), TXT (SPF/verification), SRV (services), PTR (reverse).',
            'TTL explains propagation: a 3600s record keeps serving the old answer up to an hour after the fix — lower TTLs BEFORE planned changes.',
            'Split-horizon DNS: internal and external answers differ — test from inside AND outside; the wrong view is a classic "works at home, not at office".',
            'Stale dynamic records pointing at dead IPs cause intermittent faults — check scavenging and record age.',
            'IPv6 half-configurations: an AAAA that exists but whose path is broken stalls clients — fix or remove it.'
        ],
        pit: ['Flushing client caches while the authoritative record is still wrong.', 'Comparing nslookup outputs from machines with different resolvers and calling it inconsistent.'],
        tip: 'The three-nslookup comparison (local vs public vs authoritative) is the fastest DNS fault isolator in existence.' },
    { id: 'l2-gpo', lv: 2, title: 'Group Policy: gpupdate, gpresult & RSoP', mins: 11,
        sum: 'Why policy "is not applying" and how to prove which GPO wins.',
        steps: [
            'Precedence: Local > Site > Domain > OU — the closest (OU) wins conflicts.',
            'gpresult /h report.html shows which GPOs applied AND which were denied — read the denied list.',
            'Filtering causes: security group membership, WMI filters, loopback processing on RDS/VDI, link disabled/enforced.',
            'Replication: changes on the PDC must reach the DC the client uses — repadmin /replsummary for health.',
            'Loopback (merge/replace) explains "user policy differs on RDS servers".',
            'Test with a clean OU/user combo: gpupdate /force + gpresult diff before declaring a GPO broken.'
        ],
        pit: ['Editing Default Domain Policy for settings that belong in a dedicated GPO.', 'Assuming "not applied" means broken — WMI filters deny silently.'],
        tip: 'The "Denied GPOs" section of gpresult answers "why is my setting not applying" 80% of the time.' },
    { id: 'l2-ad', lv: 2, title: 'Active Directory: Accounts, Groups & Delegation', mins: 11,
        sum: 'Safe account operations, group strategy, and lockout forensics an L2 must run.',
        steps: [
            'Group strategy (AGDLP): accounts into Global groups into Domain Local groups carrying permissions — never rights to individual users.',
            'Lockout forensics: event 4740 (locked out) names the SOURCE WORKSTATION — correlate with 4625 failed logons to find the stale credential.',
            'Dormant accounts: audit lastLogonTimestamp, disable (never delete first), document exceptions (service accounts, kiosks).',
            'Service accounts: own OU, no interactive logon, long random passwords, and an inventory of dependents BEFORE any reset.',
            'Delegation: grant helpdesk exactly unlock/reset on the right OUs; audit with the account-management event IDs.',
            'After any AD change, test from the affected user context with a non-admin account.'
        ],
        pit: ['Chasing an unlock-loop without reading the 4740 source names.', 'Deleting a disabled account a legacy app still binds to.'],
        tip: 'Event 4740 carries the source workstation — lockout mysteries are solved by reading it, not by unlocking faster.' },
    { id: 'l2-dhcp', lv: 2, title: 'DHCP: Scopes, Reservations & Lease Health', mins: 9,
        sum: 'APIPA, exhausted scopes, rogue servers, and reservations that behave.',
        steps: [
            'APIPA (169.254.x.x) = no DHCP offer reached the client: scope full, relay broken, VLAN mismatch, or filtering.',
            'Scope exhaustion: check scope statistics and server event log; shorten leases or extend the scope.',
            'Reservations are MAC-based: a swapped Wi-Fi adapter silently breaks one — document and audit them.',
            'Rogue DHCP (user-plugged router): clients get wrong gateway/DNS — ipconfig /all shows the winning server; enable DHCP guard on switches.',
            'Multi-VLAN sites need ip helper-address (relay) per subnet interface pointing at the DHCP server.',
            'After changes: release/renew on a test client and verify option 3 (gateway) and 6 (DNS).'
        ],
        pit: ['Extending a scope without updating firewall/router ACLs for the new range.', 'Chasing "random" faults that are simply a full /24.'],
        tip: 'ipconfig /all lists the DHCP server that won the race — two different servers answering means a rogue on the network.' },
    { id: 'l2-mailflow', lv: 2, title: 'Mail Flow & Headers: SPF, DKIM, DMARC', mins: 12,
        sum: 'Read a header like a pro and name the exact hop that ate the message.',
        steps: [
            'Read headers bottom-up: the bottom Received lines are the origin; each hop adds one on top.',
            'Authentication-Results: spf=, dkim=, dmarc= — a fail here explains "went to junk" faster than any guess.',
            'SPF: sending IP checked against the domain TXT record; >10 DNS lookups causes permerror.',
            'DKIM: signature over headers+body — anything rewriting the message in transit (old appliances, footer tools) breaks it.',
            'DMARC aligns the visible From domain with the SPF/DKIM identity; alignment failure with p=reject means rejection.',
            'Delay complaints: compare timestamps across the Received chain — the big gap names the queue.'
        ],
        pit: ['Whitelisting a sender domain-wide to hide an SPF misconfiguration.', 'Comparing headers of a FORWARDED message — forwarding breaks DKIM legitimately.'],
        tip: 'Received-chain timestamps are a stopwatch: the hop with the long gap is your queue, and it has a name.' },
    { id: 'l2-events', lv: 2, title: 'Event Viewer & Log Correlation', mins: 10,
        sum: 'Turn thousands of lines into a timeline: the right logs, IDs, and filters.',
        steps: [
            'Core logs: System (drivers/services), Application (app crashes), Security (audited activity), Sysmon if deployed.',
            'High-value IDs: 41/6008 unexpected shutdown, 1000/1002 app crash/hang, 7031/7034 service crash, 4624/4625 logon ok/fail, 4740 lockout.',
            'Filter to the incident window, not "all errors": the FIRST error after a clean period is the trigger; the rest are fallout.',
            'Correlate across machines: one machine = local; many machines at the same minute = change/outage (patch, GPO, network).',
            'Escalate with EVTX/CSV exports, not screenshots of red rows.',
            'Event 1102 (audit log cleared) is itself a finding — note who and when.'
        ],
        pit: ['Chasing the LAST error when the FIRST one holds the cause.', 'Escalating with "lots of errors" and no event IDs.'],
        tip: 'The event that STARTS the error storm is the root-cause candidate; everything after it is a victim.' },
    { id: 'l2-psremote', lv: 2, title: 'PowerShell Remoting & Diagnostic One-liners', mins: 10,
        sum: 'Fix WinRM, then use the one-liners that answer questions GUIs hide.',
        steps: [
            'Remoting prerequisites: WinRM running, Enable-PSRemoting -Force on the target, TrustedHosts for workgroup use, firewall 5985/5986.',
            'Invoke-Command -ComputerName X -ScriptBlock { ... }; -Credential for alternates; New-PSSession for multi-step work.',
            'Quick triage: Get-Service | Where Status -eq Stopped; Get-Process | Sort CPU -Descending | Select -First 10.',
            'Patch level: Get-HotFix | Sort InstalledOn -Descending | Select -First 5.',
            'Guardrails: log what you run, prefer -WhatIf on destructive cmdlets, never paste a script you cannot explain.',
            'Mind the double-hop: accessing network shares FROM a remote session needs CredSSP.'
        ],
        pit: ['Remoting into a user-logged machine without warning them sessions may drop.', 'Debugging WinRM failures by reinstalling things instead of Test-WSMan.'],
        tip: 'Get-WinEvent -FilterHashtable @{LogName="System"; Id=41; StartTime=(Get-Date).AddDays(-7)} — one line, one week of crash history.' },
    { id: 'l2-intune', lv: 2, title: 'MDM / Intune: Sync, Compliance & Deployment', mins: 10,
        sum: 'Why a device is "non-compliant" or stuck, and how to drive policy to the endpoint.',
        steps: [
            'Sync first: Settings > Accounts > Access work/school > Info > Sync — most "policy not applied" is a stale check-in.',
            'Compliance failures: read the EXACT failing setting in the compliance report (encryption, OS build, password rule) and fix that one.',
            'App installs: check the Intune Management Extension logs (%ProgramData%\\Microsoft\\IntuneManagementExtension\\Logs).',
            'Re-enrolment is a last resort: export/verify the BitLocker recovery key escrow FIRST.',
            'Assignments are user-group or device-group based — verify membership after any reorganisation.',
            'Collect the MDM diagnostic export for support tickets.'
        ],
        pit: ['Re-enrolling a BitLocker device without confirming key escrow.', 'Assuming group changes apply instantly — assignment caching needs a sync.'],
        tip: 'Nine out of ten "Intune is broken" tickets close with one successful sync and reading the compliance report.' },
    { id: 'l2-storage', lv: 2, title: 'Storage Health: SMART, RAID & Disk Failures', mins: 10,
        sum: 'Predict the dead disk before it dies and brief the storage team in their language.',
        steps: [
            'SMART (CrystalDiskInfo): watch Reallocated Sectors, Pending/Uncorrectable sectors, Media Wearout — "Caution" = plan replacement now.',
            'RAID states: Degraded = one member down, array alive without redundancy; Rebuilding = do NOT reboot/stress mid-rebuild; Failed = 2+ members lost.',
            'System event log disk warnings (IDs 7, 11, 51, 153) precede failures by days or weeks.',
            'Verify the latest backup RESTORES before touching a degraded array — the rebuild itself can kill a marginal disk.',
            '100% active time with low throughput = latency problem (failing disk / queued IO), not capacity.',
            'Replace RAID members with equal-or-larger disks; document slot order.'
        ],
        pit: ['Rebooting a server mid-rebuild because "it looks slow".', 'Trusting one SMART attribute — read the trend across attributes and days.'],
        tip: 'Pending sectors are uncorrected errors waiting to become reallocated ones — treat a rising count as an outage appointment.' },
    { id: 'l2-rca', lv: 2, title: 'Root Cause Analysis & Quality Escalations', mins: 9,
        sum: 'The difference between "kicked upstairs" and a handoff L3 can act on immediately.',
        steps: [
            'Escalation = evidence + hypothesis + what you ruled out. Never escalate a bare symptom.',
            'Structure: What changed (timeline) · What is affected (scope) · What you tested (results) · What you suspect · What you need (access/decision/vendor).',
            '5 Whys on the timeline until you reach a process or design cause — not a person to blame.',
            'Intermittent faults: log a window; patterns (time of day, correlated jobs) beat luck.',
            'Same root cause 3+ times = design gap → problem management, not another quick fix.',
            'Close the loop with the reporter: clients forgive outages, not silence.'
        ],
        pit: ['Escalating without stating what was already tried — L3 repeats your work.', 'Blame-first RCAs that teach people to hide information.'],
        tip: 'A great escalation answers "what would YOU need to proceed?" before L3 has to ask.' },
    { id: 'cs-intake', lv: 3, title: 'Client Intake: Opening a Ticket the Right Way', mins: 6,
        sum: 'The first five minutes decide the whole ticket: identity, anchors, impact, and expectations.',
        steps: [
            'Greet by name and confirm who you are speaking with. For ANY account change, verify identity out of band using the number in company records — never the contact details offered in the chat or email itself.',
            'Capture the four anchors: WHO is affected (one user or a team), WHAT exactly fails (exact error text), WHEN it started and whether it ever worked, WHAT changed (updates, new hardware, password change, office move).',
            'Ask impact in business terms: what work is blocked, what deadline is at risk, what workaround is in use — this sets the Sev level honestly instead of emotionally.',
            'Restate the issue in one sentence and get an explicit yes — this single habit prevents most mis-triage.',
            'Set expectations before touching anything: what you will check first, roughly how long, and exactly when the next update lands (CET/GMT).',
            'Log the intake verbatim in the ticket — future you, L2, and the auditors will all rely on those original words.'
        ],
        pit: ['Fixing silently while the client waits with no update — silence reads as abandonment.', 'Accepting "it does not work" as the issue description instead of asking for the exact error and when it appears.'],
        tip: 'A ticket opened properly is half-solved: WHO, WHAT, WHEN, WHAT CHANGED, and business impact, captured verbatim.' },
    { id: 'cs-listen', lv: 3, title: 'Active Listening & Reproducing the Fault', mins: 6,
        sum: 'Hear the whole story, mirror it back, then reproduce it yourself — evidence beats assumptions.',
        steps: [
            'Let the client finish completely before you speak; interruptions lose detail and rapport at the same time.',
            'Paraphrase and confirm: "So Outlook hangs when opening attachments since Monday, and webmail still works — is that right?"',
            'Reproduce where safe: same application, same action, same file type. Your own result is evidence, not a guess.',
            'Isolate one variable at a time: different user profile? different machine? different network? web client vs desktop?',
            'Ask for the exact error text or a screenshot — "it just fails" is not diagnosable, "error 0x80070005 when clicking Send" is.',
            'Record negative results too: "safe mode also fails" eliminates half the candidate causes instantly.'
        ],
        pit: ['Assuming the client means what you would mean by the same words — "not working" has fifty meanings.', 'Changing two things at once; you will never know which one fixed or broke it.'],
        tip: 'One variable per test, and write down the result of every test — including the clean ones.' },
    { id: 'cs-docs', lv: 3, title: 'Ticket Documentation L2 Actually Thanks You For', mins: 5,
        sum: 'Write for an engineer who has never seen this client: timeline, commands, outcomes, evidence.',
        steps: [
            'Open with the essentials in one block: ticket ref, Sev, platform, OS, and a one-line symptom summary.',
            'Use timeline format over prose: 13:02 reported · 13:05 identity verified · 13:10 ipconfig /all run — result normal.',
            'Every step records action + exact command + outcome: "Ran sfc /scannow — completed, no integrity violations found."',
            'Attach evidence: screenshots, event IDs, and error text verbatim inside quotation marks.',
            'Keep subjective client statements verbatim ("it feels slower since Friday") — never translate them into your own assumption.',
            'End every update with the next action and its owner: "Awaiting L2 review — next client update by 16:00 CET."'
        ],
        pit: ['Writing "tried everything, escalated" — that sentence costs L2 an hour of repeated work.', 'Documenting from memory hours after the fact instead of as you go.'],
        tip: 'The standard: another engineer could take over this ticket mid-flight from your notes alone, without calling you.' },
    { id: 'cs-expect', lv: 3, title: 'SLA Communication & Managing Expectations', mins: 6,
        sum: 'Response SLAs are met with communication, not resolution — update early, update in their timezone.',
        steps: [
            'Acknowledge inside the Sev response window even with no fix yet — response time is measured, resolution time is not.',
            'Never promise a fix time. Promise an update time in the timezone of the client (CET/GMT) and keep it without exception.',
            'Deliver bad news early: the moment you see L2 territory, say so — at minute five, not hour three.',
            'Structure every update the same way: what we found, what we are doing, what we need from you, next update at HH:MM.',
            'Under-promise and over-deliver: quote 30 minutes and deliver in 20, never the reverse.',
            'If the SLA is at risk, flag it internally BEFORE the breach and reset the expectation of the client with the honest reason.'
        ],
        pit: ['Going quiet because you are deep in troubleshooting — the client experiences silence as neglect.', 'Promising "five minutes" you do not control; one broken promise outweighs ten kept ones.'],
        tip: 'Clients rate support on communication quality as much as fix speed — a well-updated slow fix scores higher than a silent fast one.' },
    { id: 'cs-deesc', lv: 3, title: 'De-escalating a Frustrated Client', mins: 6,
        sum: 'The LAST framework: Listen, Apologise, Solve or state the plan, Thank — and never argue fault.',
        steps: [
            'Apply LAST: Listen fully, Apologise sincerely for the impact (not an admission of fault), Solve or state the concrete plan, Thank them for their patience and details.',
            'Let them vent once, completely. The second repetition is your cue to take control with a summary and a plan.',
            'Never argue fault, never blame the client, and never blame another team by name — all three end cooperation.',
            'Use impact language: "I understand the payroll run is due at 15:00 — here is what we do in the next ten minutes."',
            'Offer one concrete next step with a time, however small — it converts anger into waiting-with-confidence.',
            'If they demand a manager, arrange it professionally and document the request; escalate the ticket, never the emotion.'
        ],
        pit: ['Matching their tone or defending yourself — you can win the argument and lose the client.', 'Repeated apologies with no plan; it reads as incompetence, not courtesy.'],
        tip: 'An angry client who receives an apology, a plan, and two kept promises usually becomes your strongest reference.' },
    { id: 'cs-remote', lv: 3, title: 'Remote Sessions: Etiquette, Safety & GDPR', mins: 6,
        sum: 'Consent first, narrate everything, touch nothing outside scope, disconnect when done.',
        steps: [
            'Ask consent and explain what you will do before connecting; never move the mouse without announcing it.',
            'Verify the person at the other end matches the ticket requester before any account-related work.',
            'Narrate continuously: "I am opening Device Manager now to check the network adapter" — silence on a live session feels invasive.',
            'Never ask for or type a password of the client into a session; password work goes through verified reset channels only.',
            'Browse nothing outside the scope of the issue — GDPR and client trust both live exactly here.',
            'Close cleanly: state every change made, confirm resolution with the client, end the session, and log what was done.'
        ],
        pit: ['Leaving unattended access enabled after the fix.', 'Taking "while you are there" requests without logging them as separate tickets.'],
        tip: 'Announce every action, change nothing undocumented, disconnect the moment the work is complete.' },
    { id: 'cs-escalate', lv: 3, title: 'The Perfect L2 Escalation Handoff', mins: 6,
        sum: 'Escalate on criteria with an evidence bundle and a hypothesis — never a hot potato.',
        steps: [
            'Escalate on defined criteria (permissions you lack, server-side faults, hardware, security), never on frustration.',
            'Hand over the bundle: exact error verbatim, reproduction steps, environment (OS, build, network), everything tried WITH results, business impact, and the SLA clock state.',
            'State your hypothesis plus evidence for and against it — L2 then confirms in minutes instead of restarting the investigation.',
            'Say what you need: "requires mailbox delegation rights I do not hold" is actionable; "please help" is not.',
            'Update the client BEFORE escalating — they should hear about the handoff from you, with the next update time.',
            'Remain owner of communication: escalation transfers the work, never the client relationship.'
        ],
        pit: ['Escalating by ticket bump with a one-liner — the queue eats it.', 'Escalating to dodge a difficult client; L2 teams notice those patterns quickly.'],
        tip: 'Escalation quality is your professional signature: hand over a half-solved case, not a hot potato.' },
    { id: 'cs-close', lv: 3, title: 'Verification, Closure & Prevention', mins: 5,
        sum: 'Close on client confirmation, sweep for second symptoms, and leave a note people actually read.',
        steps: [
            'Never close on your own test alone — the client verifies in their real workflow: "please open the report again now."',
            'Ask explicitly: "Is anything else affected by this?" — it catches the second symptom waiting silently in the wings.',
            'Write the closure note as one readable paragraph: symptom, root cause, fix applied, time taken.',
            'Tag preventable causes: if this can recur, raise a knowledge-base article or a problem-management ticket.',
            'Offer the safety net: "If it returns, reply to this ticket and it comes straight back to us with full history attached."'
        ],
        pit: ['Closing while the client is still testing — reopen rates destroy both metrics and trust.', 'Fixing the symptom and leaving the cause: the same ticket returns next week as a Sev 2.'],
        tip: 'The closure note is marketing: it is the one artefact the client and their manager actually read.' },
    { id: 'cs-root', lv: 3, title: 'Root-Cause Thinking: From L1 Patch to L2 Insight', mins: 7,
        sum: 'Every fix answers one question: did I remove the cause, or only silence the symptom?',
        steps: [
            'After every fix ask: the reboot cured it — but what made it sick? That question is the bridge from L1 to L2.',
            'Run 5 Whys on the chain: printer failed → queue stuck → spooler corrupt → driver updated Monday → no driver-staging policy. That final line is the real fix.',
            'Correlate with change: patch Tuesday, new software, an office move, a password rotation — faults love recent change.',
            'Recognise patterns: three identical tickets this week are one incident with three reporters — raise it, do not fix it three times.',
            'Separate incident (one-off) from problem (recurring cause): L1 reports the pattern, problem management owns the cure.',
            'Feed findings back into the KB — your note saves the next engineer twenty minutes and the next client a Sev upgrade.'
        ],
        pit: ['Celebrating the workaround as resolution without logging the underlying cause.', 'Investigating with the verdict already chosen ("it is always Outlook") — evidence first, conclusion second.'],
        tip: 'Every L1 ticket contains a free L2 lesson — extract the root-cause line before you close.' },
    { id: 'cs-security', lv: 3, title: 'Security-First Client Support', mins: 7,
        sum: 'You are the human firewall: verify identity out of band, spot the trifecta, handle data minimally.',
        steps: [
            'Verify identity out of band for ANY account change: call the number in company records — never the one offered in the chat or email requesting the change.',
            'Treat urgency + authority + secrecy ("the CEO needs it now, tell no one") as the social-engineering trifecta: verify first, apologise for the delay after.',
            'Practise least privilege: request elevated access through approval, use it for the task, let it expire.',
            'Never share, reuse, or write down credentials — no client, manager, or auditor ever needs your password.',
            'Handle client data minimally: view only what the ticket requires, and keep unrelated personal data out of screenshots (GDPR).',
            'Report suspected phishing or social engineering immediately — a false alarm costs minutes, a missed one can cost the company.'
        ],
        pit: ['Resetting MFA or a password because an email looked legitimate.', 'Discussing the ticket of one user with a different caller — even a manager — without verification.'],
        tip: 'Every identity check you perform is an attack that failed. Verify like it is routine, because it is.' },
    { id: 'l4-rca', lv: 4, title: 'Root-Cause Analysis: 5 Whys to Fault Tree', mins: 9,
        sum: 'Move from "it broke again" to "here is the cause and the control that prevents recurrence" using structured RCA.',
        steps: ['Fix the incident first, then schedule the RCA within 48h whilst the timeline is fresh.',
            'Build the timeline from evidence (logs, change records, ticket notes) — never from memory.',
            'Apply 5 Whys to the first domino: keep asking "why did that state exist?" until you reach a process or design cause.',
            'Cross-check with a fault-tree view: list every necessary condition for the outage and mark which failed.',
            'Separate the trigger (what started it today) from the root cause (why it was possible at all).',
            'Write the RCA as: impact, timeline, root cause, contributing factors, corrective actions with owners and dates.'],
        pit: ['Stopping at a human error verdict — ask why the process allowed that human error.',
            'Corrective actions with no owner or date: they become the next incident.'],
        tip: 'An RCA that names a person instead of a process guarantees a repeat incident.' },
    { id: 'l4-arch', lv: 4, title: 'Architecture Thinking for Support Engineers', mins: 8,
        sum: 'See the service as layered dependencies (network → compute → data → identity) so you can localise and predict failures.',
        steps: ['Draw the request path for your broken service: client, DNS, LB, app tier, database, identity, network segments.',
            'Test each hop with a read-only probe (ping, curl, Test-NetConnection) and mark the first failing layer.',
            'Ask what the single points of failure are: one DC, one certificate, one service account, one disk.',
            'Correlate failures to change: which dependency changed recently (cert renewal, DNS TTL, capacity limit)?',
            'Recommend redundancy or monitoring as the fix when a cause repeats, not just a repair.'],
        pit: ['Diagnosing the loudest layer instead of the first failing one in the path.',
            'Assuming redundancy exists without testing failover.'],
        tip: 'Every outage is a missing control wearing a costume. Find the missing monitoring, limit or failover.' },
    { id: 'l4-capacity', lv: 4, title: 'Capacity, Performance & Predictable Failure', mins: 8,
        sum: 'Most "random" slowdowns are capacity curves: know CPU, RAM, disk IO and saturation signals per platform.',
        steps: ['Baseline when healthy: idle CPU, RAM headroom, disk queue, network throughput — you cannot spot drift without a baseline.',
            'Read saturation in order: CPU steal/queue, RAM paging, disk IO wait, network retransmits.',
            'Correlate growth: storage filling at X GB/week predicts the outage date — raise capacity before it.',
            'Distinguish contention (shared resource, neighbours slow too) from exhaustion (hard limit reached).',
            'Document thresholds and automate alerts at 70% so tickets arrive before the outage.'],
        pit: ['Adding CPU/RAM without checking IO wait — the classic misdiagnosed bottleneck.',
            'Treating repeated OOM kills as application bugs when the box is undersized.'],
        tip: 'Capacity failures are the only incidents you can schedule in advance — use that.' },
    { id: 'ai-nn', lv: 5, title: 'AI & Deep Learning Fundamentals for IT', mins: 9,
        sum: 'What a neural network actually is, in service-desk terms: layers, weights, training and inference.',
        steps: ['A neural network is layered functions: inputs → weights → sums → activation → outputs; "deep" just means many layers.',
            'Training = adjusting weights to reduce error on examples (loss). Inference = using the frozen result.',
            'The model only knows patterns from its training data — it never "looks up" facts; stale data means stale answers.',
            'LLMs predict likely tokens from context — confident wording is not correctness; verify factual outputs.',
            'Support angle: AI features in M365/Chrome/antivirus all call remote models — check connectivity, licences and data policy before local "broken AI" tickets.'],
        pit: ['Treating model output as ground truth in tickets without verification.',
            'Assuming the model can access today\u2019s data after training.'],
        tip: 'Explain AI to clients as "a very well-read intern": helpful, fast, occasionally wrong with confidence.' },
    { id: 'ai-training', lv: 5, title: 'How Models Learn (and Why They Fail)', mins: 8,
        sum: 'Datasets, loss, epochs, overfitting and drift — the vocabulary you need when an ML engineer escalates to you.',
        steps: ['Data is split: train (learn), validation (tune), test (final honest score).',
            'Overfitting = memorising the training set: great on old data, poor on new — like an agent who only handles yesterday\u2019s tickets.',
            'Underfitting = too simple to capture the pattern: bad everywhere.',
            'Drift = the world changed after training (new OS, new fraud pattern) and accuracy silently decays.',
            'GPU/CUDA "out of memory" and version mismatches are the infra side you will actually be asked about — check nvidia-smi and framework versions first.'],
        pit: ['Blaming the model when the data pipeline upstream broke.',
            'Mixing CUDA/driver/framework versions without recording a known-good combination.'],
        tip: 'When an ML engineer escalates, they need infra facts (versions, VRAM, logs), not opinions about the model.' },
    { id: 'ai-prompt', lv: 5, title: 'Prompting & AI Assistants on the Service Desk', mins: 7,
        sum: 'Use AI assistants effectively and safely: context in, constraints out, privacy always.',
        steps: ['Give the assistant the ticket context: platform, exact error, severity, what you already tried.',
            'Constrain the output: "answer only about this issue, max 5 steps, read-only commands".',
            'Never paste client personal data, passwords or keys into third-party AI tools (GDPR + policy).',
            'Validate CLI suggestions before running: read every command as if a stranger wrote it.',
            'Use AI drafts for client replies, then edit tone and facts — you own the message, not the model.'],
        pit: ['Pasting ticket data with names/emails into public AI tools.',
            'Running generated PowerShell as admin without reading it.'],
        tip: 'The model writes, you verify. Every time. That is the whole safety model.' }
];
var EXAM_BANK = [
    { lv: 1, q: 'A user reports VPN error 809 from the office. Most likely cause?', o: ['Wrong password', 'NAT/firewall blocking VPN passthrough (ESP/UDP 500/4500)', 'Expired SSL certificate on the VPN server', 'The user is not on Wi-Fi'], a: 1, why: 'Error 809 is almost always the network path blocking the VPN protocol — NAT traversal or firewall rules.' },
    { lv: 1, q: 'Webmail (OWA) works but desktop Outlook cannot connect. Where is the fault most likely?', o: ['Exchange server is down', 'The mailbox is deleted', 'Local Outlook profile or desktop network layer', 'DNS for the whole domain'], a: 2, why: 'Server-side mail is reachable via webmail, so focus on the local profile/network.' },
    { lv: 1, q: 'A user gets an APIPA address (169.254.x.x). What does this mean?', o: ['Static IP misconfiguration', 'The machine is IPv6 only', 'DHCP failed — no lease was obtained', 'The DNS server is down'], a: 2, why: '169.254.x.x is self-assigned APIPA: the client could not reach a DHCP server.' },
    { lv: 1, q: 'TOTP codes stopped working and the phone clock was changed recently. First check?', o: ['Re-register the account', 'Phone clock set to automatic/network time', 'Reinstall Teams', 'Reset the AD password'], a: 1, why: 'TOTP is time-based — 30s+ of clock drift invalidates codes. Fix the clock first.' },
    { lv: 1, q: '"My account keeps locking every 15 minutes." Best next step?', o: ['Unlock it repeatedly and monitor', 'Find the device sending the stale password via the lockout event source', 'Disable the account permanently', 'Change the domain password policy'], a: 1, why: 'Repeated lockouts mean something keeps submitting old credentials — event 4740 names the source workstation.' },
    { lv: 1, q: 'Which ping sequence correctly localises a network fault layer?', o: ['Gateway first, then 127.0.0.1, then DNS', '127.0.0.1 > default gateway > 8.8.8.8 > hostname', 'google.com only, repeatedly', 'The printer, then the gateway'], a: 1, why: 'Stack → LAN → internet → DNS: the first failing hop names the layer at fault.' },
    { lv: 1, q: 'A PC BSODs with MEMORY_MANAGEMENT repeatedly. Test what before software changes?', o: ['Reinstall Office', 'RAM with MemTest86', 'The printer driver', 'Windows activation'], a: 1, why: 'MEMORY_MANAGEMENT frequently indicates faulty RAM — test memory before touching software.' },
    { lv: 1, q: 'Suspected ransomware: files renaming en masse on a file share. FIRST action?', o: ['Run a full AV scan from the machine', 'Isolate the device from the network and escalate as Sev 1', 'Reboot into safe mode', 'Delete the ransom note files'], a: 1, why: 'Containment beats cure: isolate immediately, preserve evidence, escalate — scanning after spread wastes the window.' },
    { lv: 1, q: 'Outlook OST file is corrupt. The safe fix is…', o: ['Delete the server mailbox', 'Rename/delete the local OST and let it re-sync', 'Edit the OST with a hex editor', 'Convert OST to PST manually'], a: 1, why: 'The OST is a local cache and re-syncs from the server after recreation.' },
    { lv: 1, q: 'Windows Update keeps failing at 30%. Check FIRST?', o: ['Free disk space', 'The graphics driver', 'Antivirus exclusions', 'The Wi-Fi channel'], a: 0, why: 'Low free space is the most common update failure cause and the cheapest to fix.' },
    { lv: 1, q: 'One participant hears echo of their own voice in Teams. Where is the problem?', o: ['On the person hearing the echo', 'On the far-end device (speaker+mic loop)', 'On the Teams server', 'On everyone’s headsets'], a: 1, why: 'The heard echo originates on the remote side — mute far-end participants one at a time.' },
    { lv: 1, q: 'Print jobs stick for the whole floor. After checking the queue, next?', o: ['Reinstall Windows', 'Stop the Print Spooler, clear the spool folder, restart it', 'Replace the printer', 'Change the users group'], a: 1, why: 'A jammed spooler blocks all queues — clear the spool folder with the service stopped.' },
    { lv: 1, q: 'Which ticket title follows good practice?', o: ['"HELP!!! it is broken"', '"User cannot log in"', '"Windows 11 — VPN error 809 from home office"', '"Network problem"'], a: 2, why: 'Platform + specific symptom + context makes tickets findable and actionable.' },
    { lv: 1, q: 'A PC shows Disk 100% on an old HDD during updates. Best recommendation?', o: ['Registry cleaner', 'SSD upgrade path + verify SMART health', 'Reinstall Windows', 'Add more RAM only'], a: 1, why: 'HDD saturation under IO load is a hardware bottleneck — SMART check, then SSD upgrade.' },
    { lv: 1, q: 'Before resetting any user MFA, you must…', o: ['Nothing, the ticket is proof enough', 'Verify identity out-of-band (phone number on file)', 'Ask them to email a copy of their ID', 'Reset immediately to reduce downtime'], a: 1, why: 'Out-of-band identity verification prevents attacker-driven MFA resets.' },
    { lv: 1, q: 'sfc /scannow keeps failing on the same file. What repairs the store BEFORE it?', o: ['chkdsk /f', 'DISM /Online /Cleanup-Image /RestoreHealth', 'gpupdate /force', 'msconfig'], a: 1, why: 'DISM repairs the component store that SFC depends on — run DISM first for recurring SFC errors.' },
    { lv: 1, q: 'A user typed their password on a machine with active malware. After cleanup…', o: ['Do nothing else', 'Force a password reset for that user', 'Reimage the server', 'Change the Wi-Fi password'], a: 1, why: 'Assume captured credentials — force a reset for accounts typed on the infected device.' },
    { lv: 1, q: 'The first ping that FAILS in the ladder (stack→gateway→8.8.8.8→domain) tells you…', o: ['Nothing useful', 'The network layer where the fault begins', 'The user is exaggerating', 'To reinstall the NIC driver'], a: 1, why: 'The first failing hop localises the fault: stack, LAN, ISP, or DNS.' },
    { lv: 1, q: 'Teams shows "spinning" on sign-in. Standard first move?', o: ['Clear the Teams cache and retry', 'Reinstall Windows', 'Reset the router', 'Create a new Microsoft account'], a: 0, why: 'A corrupted Teams cache is the classic sign-in hang cause — clear it before bigger moves.' },
    { lv: 2, q: 'nslookup via the local resolver, via 8.8.8.8, and via the authoritative NS return different answers. This proves…', o: ['DNS is random', 'The local resolver serves stale/different data (cache or split-horizon)', 'The domain is deleted', 'nslookup is broken'], a: 1, why: 'Divergent answers localise the issue to the resolver path — caching or split-horizon views.' },
    { lv: 2, q: 'A GPO setting is not applying. Which gpresult section explains WHY it was skipped?', o: ['Applied GPOs', 'Denied GPOs (security filtering/WMI)', 'Slow link detection', 'Site name'], a: 1, why: 'The Denied GPOs section names the filtering (security groups, WMI) that skipped the GPO.' },
    { lv: 2, q: 'A domain-linked GPO conflicts with an OU-linked GPO. Which wins?', o: ['Domain policy always', 'The OU-linked (closer/last) policy', 'A random one', 'Both apply simultaneously'], a: 1, why: 'Precedence: Local > Site > Domain > OU — the closest/last applied wins on conflict.' },
    { lv: 2, q: 'Event 4740 lockouts show Source Workstation "BRANCH-PC-04". Correct action?', o: ['Unlock the user and wait', 'Investigate saved credentials on BRANCH-PC-04 (Credential Manager, mapped drives, tasks)', 'Rebuild the domain', 'Disable the user'], a: 1, why: '4740 names the offender — clear stale credentials at the source or the loop continues.' },
    { lv: 2, q: 'An Authentication-Results header shows spf=fail for external mail. Meaning?', o: ['The recipient mailbox is full', 'The sending IP is not authorised by the sender domain’s SPF record', 'The DKIM key is expired', 'The mail server is offline'], a: 1, why: 'SPF fails when the sending IP is not in the domain’s authoritative SPF record — spoof, phishing, or a misconfigured relay.' },
    { lv: 2, q: 'Scope statistics show 0 free addresses in a VLAN scope. User-visible symptom?', o: ['Slow Wi-Fi only', 'New clients get 169.254.x.x (APIPA) while leased clients keep working', 'All clients lose DNS instantly', 'Printers stop spooling'], a: 1, why: 'Exhausted scope: existing leases hold, new clients get no offer → APIPA.' },
    { lv: 2, q: 'Two DHCP servers answer on one VLAN with different gateways. This indicates…', o: ['Normal redundancy', 'A rogue DHCP device (e.g. consumer router) on the network', 'A DNS misconfiguration', 'A full ARP table'], a: 1, why: 'Multiple offers = rogue DHCP — trace the winning server in ipconfig /all and enable DHCP guard.' },
    { lv: 2, q: 'CrystalDiskInfo shows rising Reallocated + Pending sectors. Action?', o: ['Ignore, drives self-heal', 'Plan replacement and verify backups now', 'Run chkdsk and close the ticket', 'Defragment the drive'], a: 1, why: 'Rising reallocated/pending sectors predict failure — schedule replacement and confirm restore capability first.' },
    { lv: 2, q: 'A RAID 5 array shows "Degraded". Meaning?', o: ['All data is lost', 'One member failed; the array runs without redundancy until replaced', 'The array is rebuilding already', 'The controller cache is disabled'], a: 1, why: 'Degraded = lost redundancy with data intact; replace the failed member promptly.' },
    { lv: 2, q: 'An Intune policy "is not applied" on a device. FIRST check?', o: ['Re-enrol the device', 'Trigger a device sync and verify the assignment group membership', 'Reinstall Windows', 'Reset the compliance policy'], a: 1, why: 'Stale check-ins and group membership changes explain most policy-appearance issues; sync + verify assignment first.' },
    { lv: 2, q: 'The same service crashes on 40 machines at 03:14. This suggests…', o: ['40 separate hardware faults', 'A coordinated change (patch/GPO/script) hit them simultaneously', 'Users coincidentally clicked the same thing', 'The clocks are wrong'], a: 1, why: 'Fleet-wide same-time errors correlate to a centralised change — pull the change log.' },
    { lv: 2, q: 'The strongest L2 escalation package contains…', o: ['A screenshot of the error', 'Timeline + scope + tests already performed + hypothesis + what you need', 'Just the ticket number', 'A promise to fix it later'], a: 1, why: 'Evidence, ruled-out items, and a clear ask let L3 act immediately without repeating L1 work.' },
    { lv: 2, q: 'Invoke-Command to SRV01 fails with WinRM errors. Check first?', o: ['Printer drivers', 'WinRM service + firewall on 5985 and TrustedHosts', 'The DNS of the print server', 'The user account type'], a: 1, why: 'Remoting needs WinRM running, the firewall rule, and correct TrustedHosts for non-domain scenarios.' },
    { lv: 2, q: 'DMARC with policy p=reject and failing alignment results in…', o: ['Mail delivered to junk', 'The message is rejected', 'The message is delayed 24h', 'Nothing — DMARC is informational only'], a: 1, why: 'p=reject instructs receivers to reject unaligned mail — alignment failures become hard bounces.' },
    { lv: 2, q: 'Frequent unexpected shutdowns (event 41/6008) with NO stop codes. Prime suspect?', o: ['A bad font', 'Thermal/power issues — check temperatures and PSU', 'Office installation', 'The browser cache'], a: 1, why: 'Hard shutdowns without BSOD are usually thermal or power — HWMonitor temps and PSU checks come first.' },
    { lv: 3, q: 'A client opens with "everything is broken" and gives no details. Best first move?', o: ['Ask which browser they use', 'Capture the four anchors: who, what exactly, since when, what changed', 'Restart the machine remotely', 'Assign Sev 1 immediately'], a: 1, why: 'Scope and specificity first: the four anchors turn a vague complaint into a diagnosable ticket.' },
    { lv: 3, q: 'You have no fix 40 minutes into a Sev 2 with a 30-minute update SLA. Correct action?', o: ['Wait until you have good news', 'Send a structured update now: findings, plan, next update time in CET', 'Close and reopen the ticket to reset the clock', 'Tell the client the issue is fixed'], a: 1, why: 'Response and update SLAs are met by communication, not resolution — update now with findings and a next-update time.' },
    { lv: 3, q: 'Mid-call, the client starts shouting about a third failure this week. Best de-escalation opening?', o: ['Match their urgency and call a manager too', 'Let them finish, apologise for the impact, then give one concrete next step with a time', 'Explain that the fault lies with another team', 'End the call and reply by email instead'], a: 1, why: 'LAST: listen fully, apologise for impact, present a plan with a time — never argue fault in the heat of the call.' },
    { lv: 3, q: 'Which escalation handoff gives L2 the fastest path?', o: ['A ticket bump reading "still broken, please help"', 'Exact error verbatim, repro steps, environment, everything tried with results, and your hypothesis', 'A screenshot of the original complaint only', 'A phone call with no written notes'], a: 1, why: 'An evidence bundle plus a hypothesis lets L2 confirm instead of restarting the investigation.' },
    { lv: 3, q: 'An "urgent" email from the CEO asks you to reset an MFA device and says to keep it confidential. First action?', o: ['Reset it — the CEO outranks policy', 'Reply asking for email confirmation', 'Verify the request out of band using the number in company records', 'Forward it to the whole IT team'], a: 2, why: 'Urgency + authority + secrecy is the social-engineering trifecta: verify out of band before any credential action.' },
    { lv: 3, q: 'The fix works on your test machine. When do you close the ticket?', o: ['Immediately — your test is proof', 'After the client confirms in their own workflow and confirms nothing else is affected', 'After the SLA expires', 'Once you have rebooted the server'], a: 1, why: 'Closure requires client verification in their real workflow plus an "anything else affected?" sweep.' },
    { lv: 3, q: 'Third identical printer-jam ticket this week from different users. What does a senior analyst raise?', o: ['Nothing — just three separate quick fixes', 'A problem-management ticket: three incidents point to one recurring root cause', 'A Sev 1 outage declaration', 'A training session for the users'], a: 1, why: 'Repeated identical incidents mean one underlying problem; incident handling alone never removes the cause.' },
    { lv: 3, q: 'During a remote session the client offers to type their password for you. Correct response?', o: ['Accept — it saves time', 'Accept but change it afterwards', 'Decline: passwords never enter sessions; use verified reset channels', 'Ask them to paste it in the chat instead'], a: 2, why: 'Credentials never enter chats or remote sessions; password work goes through verified reset channels only.' },
    { lv: 4, q: 'In the 5 Whys method, the analysis should stop when it reaches\u2026', o: ['The person who clicked the wrong button', 'A process, design or control cause', 'The first hardware fault', 'The help-desk queue'], a: 1, why: '5 Whys is complete only when it reaches a systemic cause; "human error" is always one level too shallow.' },
    { lv: 4, q: 'A service fails every night at 02:00 exactly. The strongest first hypothesis family is\u2026', o: ['Random hardware glitches', 'A scheduled process: maintenance window, backup, certificate check or a capacity threshold', 'User behaviour', 'DNS propagation'], a: 1, why: 'Clock-regular failures correlate to scheduled jobs or scheduled state \u2014 log rotation filling a disk, cert checks, backups, quotas.' },
    { lv: 4, q: 'Which item belongs in a post-incident RCA corrective action?', o: ['"Users should be more careful"', '"Add disk-usage alert at 70% on SRV01 \u2014 owner: J. Datu \u2014 due 30 Jan"', '"Monitor the situation"', '"Investigate further when time allows"'], a: 1, why: 'A corrective action needs a specific control, an owner and a date; anything else is a wish, not a control.' },
    { lv: 4, q: 'The first failing hop in a layered path (client \u2192 DNS \u2192 LB \u2192 app \u2192 DB \u2192 identity) tells you\u2026', o: ['Which team caused the outage', 'Which layer to investigate \u2014 everything after it is untested territory', 'The root cause', 'Nothing until the vendor confirms'], a: 1, why: 'The first failing layer localises the investigation; layers behind it cannot be blamed until that layer is proven healthy.' },
    { lv: 4, q: 'A file server volume grows 12 GB/week with 90 GB free. As L4 you raise\u2026', o: ['Nothing \u2014 90 GB is plenty', 'A capacity ticket: exhaustion in ~7 weeks, request expansion or cleanup now', 'A Sev 1 outage immediately', 'A user training session on file sizes'], a: 1, why: 'Capacity failures are predictable: 90/12 \u2248 7.5 weeks \u2014 raise the change now with the date, before it becomes an incident.' },
    { lv: 4, q: 'CPU was upgraded but the system stayed slow; disk IO wait is 80%. The real bottleneck is\u2026', o: ['CPU', 'Disk IO', 'DNS', 'The application licence'], a: 1, why: 'IO wait shows the CPU is mostly idle waiting on storage \u2014 adding CPU cannot help; investigate the storage layer.' },
    { lv: 5, q: 'In a neural network, "training" primarily means\u2026', o: ['Writing more code', 'Adjusting weights to reduce error on examples', 'Buying more GPUs', 'Compressing the model file'], a: 1, why: 'Training iteratively adjusts weights to minimise a loss function over examples; inference then uses the frozen result.' },
    { lv: 5, q: 'A model scores 99% on its training data and 61% on new data. This is\u2026', o: ['A healthy model', 'Overfitting \u2014 it memorised the training set', 'Underfitting', 'Data leakage into DNS'], a: 1, why: 'A large train/new gap is classic overfitting: the model memorised instead of generalising.' },
    { lv: 5, q: 'An LLM gives a confident but wrong answer about a policy updated last week. Most likely reason?', o: ['The server is down', 'Its training data predates the change \u2014 it never "looks up" facts', 'The GPU is overheating', 'The user\u2019s browser cache'], a: 1, why: 'LLMs generate from training patterns; anything newer than the training data is unknown \u2014 verify current facts externally.' },
    { lv: 5, q: 'PyTorch reports "CUDA out of memory" during training. First practical check?', o: ['Reinstall Windows', 'nvidia-smi: VRAM consumers and batch size \u2014 free the GPU or reduce batch', 'Downgrade the driver', 'Rename the dataset folder'], a: 1, why: 'OOM is a resource question: see what holds VRAM (nvidia-smi) and lower the batch/model footprint before exotic fixes.' },
    { lv: 5, q: 'The safest way to use an AI assistant for client-facing ticket text is\u2026', o: ['Paste client names/emails so the draft is accurate', 'Give context without personal data, then verify and edit before sending', 'Send the raw output unedited', 'Let it choose the severity too'], a: 1, why: 'Data minimisation (GDPR) plus human verification: no personal data into third-party tools, and you own the final message.' },
    { lv: 5, q: '"Model drift" means\u2026', o: ['The GPU is physically loose', 'The world changed after training so real-world accuracy silently decays', 'The model file was moved between disks', 'Users moved to a different network'], a: 1, why: 'Drift is data-world change after training (new OS versions, new fraud patterns) \u2014 it degrades accuracy without any error message.' }
];
var SCENARIOS = [
    { id: 'sc-vpn', title: 'The 14:00 Call — VPN Dead Before a Client Meeting', sev: 'Sev 2 · VPN/Network',
        brief: 'A sales director phones from the home office 40 minutes before a client call: "VPN is dead, error 809, and I have a 14:00 CET presentation. My colleague next door connects fine on the same Wi-Fi."',
        steps: [
            { msg: 'Client: "I just restarted twice, still error 809. Can you just fix it? I have 35 minutes."',
                opts: [
                    { t: 'Reassure with a plan: acknowledge Sev 2, start the SLA clock, and collect the exact error, adapter state (ipconfig /all), and which network he is on (home Wi-Fi vs hotspot).', ok: true, fb: 'Correct: expectation + evidence in one move. The "colleague connects fine" hint points at his machine/network, not the VPN server.' },
                    { t: 'Tell him to reinstall the VPN client immediately — that usually works.', ok: false, fb: 'Risky guess: reinstalling burns 10 of his remaining 35 minutes, and 809 is a network-path error, not client corruption.' },
                    { t: 'Escalate straight to L2 — this sounds advanced.', ok: false, fb: 'Premature: L1 can isolate this. Escalating without evidence burns the SLA and your credibility.' }
                ] },
            { msg: 'You test: ipconfig /all is healthy, internet works, but error 809 repeats. The colleague connects fine. Next move?',
                opts: [
                    { t: 'Ask him to test the mobile hotspot — 809 is NAT/firewall related, so the hotspot result will isolate his home router.', ok: true, fb: 'Exactly right: hotspot works → his router blocks ESP/UDP 500/4500 → enable IKEv2 or firewall rules; hotspot also fails → his machine profile.' },
                    { t: 'Conclude the VPN server is down and email the whole floor a warning.', ok: false, fb: 'Contradicted by evidence: the colleague on the same Wi-Fi connects fine — the server is demonstrably up.' },
                    { t: 'Change his DNS to 8.8.8.8 and hope.', ok: false, fb: 'DNS is not involved in an 809 handshake failure — this is protocol blocking, not name resolution.' }
                ] },
            { msg: 'Hotspot test: VPN connects instantly. He has 15 minutes to his call.',
                opts: [
                    { t: 'Keep him on the hotspot for the 14:00 call, then schedule the durable fix (router NAT/firewall rules or IKEv2 with fragmentation) after the meeting.', ok: true, fb: 'Perfect triage: business continuity first, root cause second. Document both in the ticket.' },
                    { t: 'Push him to fix the router now — no time like the present.', ok: false, fb: 'Never experiment with a home router mid-crisis with a client call in 15 minutes.' },
                    { t: 'Close the ticket as resolved since VPN now works.', ok: false, fb: 'Not resolved — he is on a mobile hotspot. The home-network root cause still needs the durable fix and follow-up.' }
                ] }
        ],
        debrief: 'Error 809 + "works for colleague" = local network path. The hotspot test isolates it in one step, and business continuity (the 14:00 call) always outranks the elegant fix. Escalation criteria: if the hotspot test ALSO failed, capture route print and client logs for L2.' },
    { id: 'sc-mfa', title: 'Locked Out on Monday — the New Phone', sev: 'Sev 3 · Account/MFA',
        brief: 'An accountant opens a ticket Monday 08:10: "New phone over the weekend, now my authenticator is empty and I am locked out. Payroll deadline is 12:00 CET."',
        steps: [
            { msg: 'Client: "I really cannot wait for a callback, payroll closes at noon. Just reset my MFA now, please?"',
                opts: [
                    { t: 'Verify identity out-of-band: call the number on file, confirm details, and only then plan the re-enrolment — while starting immediately.', ok: true, fb: 'Correct: payroll urgency justifies speed, not skipped identity checks. MFA resets are the #1 account-takeover vector.' },
                    { t: 'Reset MFA right away since the request came from his email.', ok: false, fb: 'His mailbox is exactly what an attacker would use. Email is not identity proof.' },
                    { t: 'Tell him to wait for the standard SLA because it is Sev 3.', ok: false, fb: 'In-policy but tone-deaf: the payroll deadline is a business-impact fact — raise urgency, keep the checks.' }
                ] },
            { msg: 'Identity verified by phone. Old device is wiped and sold — it cannot re-scan a QR code.',
                opts: [
                    { t: 'Issue a temporary access pass / clear the registration for re-enrolment, walk him through registering the new phone, then remove all stale MFA methods.', ok: true, fb: 'Textbook recovery: fresh registration plus hygiene on the method list. Document the identity proof used.' },
                    { t: 'Email him the QR code so he can scan it from his phone.', ok: false, fb: 'Enrolment secrets in email defeat the purpose of MFA — anyone with the mailbox could enrol. Never do this.' },
                    { t: 'Tell him to borrow a colleague’s phone and register there.', ok: false, fb: 'The authenticator would live on someone else’s device — that breaks the second factor entirely.' }
                ] },
            { msg: 'He is in, payroll saved. One last hygiene step before you close?',
                opts: [
                    { t: 'Remove the old phone from MFA methods, note the incident with the identity-proof details, and advise enabling authenticator cloud backup.', ok: true, fb: 'Complete close: no stale enrolments, clean audit trail, prevention advice. This is what a trusted L1 looks like.' },
                    { t: 'Leave the old device listed in case he wants to switch back.', ok: false, fb: 'A dead enrolment is an attack surface and a future lockout mystery.' },
                    { t: 'Nothing — payroll is saved, that is the ticket.', ok: false, fb: 'Half-done: the stale method remains usable by whoever holds the old phone.' }
                ] }
        ],
        debrief: 'Urgency changes your speed, never your identity checks. Re-enrolment with method hygiene + documentation is safe and auditable. Escalation criteria: any hint the lockout was not the user (phishing follows) → security, Sev 1.' },
    { id: 'sc-mail', title: 'The Silent Inbox — Outlook Hangs, Webmail Does Not', sev: 'Sev 3 · Microsoft 365/Email',
        brief: 'A project manager reports: "Outlook stuck on Trying to connect since yesterday 16:00. Restarted twice. Webmail works fine. I have a proposal to send today."',
        steps: [
            { msg: 'Client: "Webmail works but it is awful for attachments. Can you make desktop Outlook work today?"',
                opts: [
                    { t: 'Capture the key fact (webmail OK), then check add-ins: start outlook.exe /safe to rule out a recent add-in.', ok: true, fb: 'Right call: webmail OK means the mailbox is fine — the fault is local. /safe is a 30-second test that often names the culprit.' },
                    { t: 'Delete the OST file immediately and rebuild the profile.', ok: false, fb: 'Destructive-first is backwards: test the cheap reversible things (safe mode) before touching data files.' },
                    { t: 'Escalate to the Exchange team — the server must be misbehaving.', ok: false, fb: 'Webmail working proves server-side connectivity; escalate with evidence only if local fixes fail.' }
                ] },
            { msg: 'Safe mode: Outlook connects instantly. Normal mode: hangs. An add-in installed last week is the suspect.',
                opts: [
                    { t: 'Disable the recent add-in, retest normal mode, and notify the add-in owner that its update may have broken auth.', ok: true, fb: 'Correlation beats coincidence: new add-in + symptom start line up. Disable, verify, then report to the owner.' },
                    { t: 'Disable ALL add-ins and leave it there — done.', ok: false, fb: 'Blunt but incomplete: the user loses functionality and the specific culprit stays unknown, so it recurs.' },
                    { t: 'Reinstall Office to be sure.', ok: false, fb: 'A 45-minute nuclear option with no diagnosis. The add-in correlation is already in hand.' }
                ] },
            { msg: 'Add-in disabled, Outlook stable for an hour. How do you close this properly?',
                opts: [
                    { t: 'Document: symptom timeline, webmail-OK evidence, safe-mode test, culprit add-in, owner notified; monitor 24h, then close with a one-line RCA.', ok: true, fb: 'Gold-standard close: reproducible facts, named cause, owner informed, monitoring window. Future-you says thank you.' },
                    { t: 'Close now — it works.', ok: false, fb: 'One stable hour is not a trend; without documentation the next occurrence starts from zero.' },
                    { t: 'Tell the user to never use add-ins again.', ok: false, fb: 'Overreach: what happens to the add-in belongs to its owner and policy, not an L1 ticket.' }
                ] }
        ],
        debrief: 'Webmail-vs-desktop is the fork in every mail ticket. Safe mode converts suspicion into evidence in 30 seconds. Escalation criteria: safe mode ALSO failing → profile/OST rebuild; both failing with a clean local state → capture autodiscover/test results for L2.' },
    { id: 'sc-ransom', title: 'Friday 17:40 — the Screen That Says "Your Files Are Encrypted"', sev: 'Sev 1 · Security',
        brief: 'A finance user calls, voice shaking: "My screen is red. It says my files are encrypted and to pay within 48 hours. Files on my desktop have weird names. What do I do??"',
        steps: [
            { msg: 'Client: "Should I restart it to make the message go away?"',
                opts: [
                    { t: '"Do NOT restart, do not click anything. Unplug the network cable / turn off Wi-Fi NOW — I am escalating this as Sev 1." Then preserve evidence (photo of the note, exact time).', ok: true, fb: 'Exactly right: containment first. Every second online risks the file server; the note photo and timeline matter to security and insurers.' },
                    { t: 'Run a full antivirus scan from the machine while connected to catch everything.', ok: false, fb: 'While connected, the encryption process may still be spreading to shares. Isolate FIRST, scan SECOND.' },
                    { t: '"Pay the ransom from the company card and reboot."', ok: false, fb: 'Never: paying funds crime, is often sanctions-illegal, and is a decision far above L1. Escalate immediately.' }
                ] },
            { msg: 'Device isolated. User adds: "I did open an invoice attachment this morning, from a client I did not recognise."',
                opts: [
                    { t: 'Record the exact attachment filename, sender address, and time opened; hand it all to security/L2 as patient-zero evidence.', ok: true, fb: 'Correct: the initial access vector is the most valuable intel for containment and the post-incident review.' },
                    { t: 'Delete the email and the attachment so nobody else opens it.', ok: false, fb: 'That destroys evidence — security needs the original email with headers for IOCs and blocking rules.' },
                    { t: 'Ask the user to open the attachment again to confirm it is the cause.', ok: false, fb: 'Never re-trigger an active threat. The timeline evidence in hand is sufficient.' }
                ] },
            { msg: 'Security takes over the incident. The user asks: "Will I be in trouble?"',
                opts: [
                    { t: '"This is exactly why we rehearse — you reported it in minutes, which is what matters. Security will take your statement; we handle the rest."', ok: true, fb: 'Blame-free response keeps reporting fast in future incidents — security culture, not just politeness. The RCA follows via problem management.' },
                    { t: '"Yes, security will deal with you — you clicked it."', ok: false, fb: 'Blame teaches employees to hide infections. The click is the vector, not the crime; the process failed, not only the person.' },
                    { t: '"I am not sure, nobody told me what to say here."', ok: false, fb: 'Understandable, but the L1 owns client reassurance during incidents: report facts upward, calm the user down.' }
                ] }
        ],
        debrief: 'Ransomware play: ISOLATE → PRESERVE → ESCALATE → REASSURE. Speed of user reporting beats speed of any tool. Escalation criteria: this one IS the escalation — Sev 1, security in the loop, nothing "fixed" at L1.' },
    { id: 'sc-printer', title: 'The Whole Floor Cannot Print Before the Board Meeting', sev: 'Sev 2 · Hardware/Printer',
        brief: 'An EA reports: "Nobody on floor 3 can print. The board pack prints at 10:30 CET. The printer shows Offline. It worked yesterday."',
        steps: [
            { msg: 'Client: "It says Offline. We already turned it off and on twice."',
                opts: [
                    { t: 'Check the network path and scope: ping the printer IP and confirm other floor users queue to the same device — establish scope before action.', ok: true, fb: 'Correct: "Offline" + floor-wide scope points at network/queue, not one desktop. The ping separates power/network from spooler issues.' },
                    { t: 'Reinstall the printer driver on the EA’s machine — she prints the board pack.', ok: false, fb: 'One desktop’s driver cannot explain a floor-wide failure — fix the common layer first.' },
                    { t: 'Order a new printer, this one is broken.', ok: false, fb: 'No evidence yet — "Offline" is usually network or spooler, not hardware death.' }
                ] },
            { msg: 'Printer IP pings fine. The queue holds 47 jobs, oldest from 07:58 — a 60 MB architectural drawing.',
                opts: [
                    { t: 'Stop the spooler, clear the spool folder, restart it, then test with a 1-page job — the giant stale job is the prime suspect.', ok: true, fb: 'Classic: one oversized/corrupt head-of-queue job blocks everyone. Clear, restart, small test print proves recovery.' },
                    { t: 'Delete all 47 jobs and ask everyone to resend — then investigate nothing further.', ok: false, fb: 'Close, but incomplete: without noting the offending job (owner, size, time), it happens again next week.' },
                    { t: 'Power-cycle the printer a third time and wait.', ok: false, fb: 'They already did it twice; the queue state says spooler, not device.' }
                ] },
            { msg: 'Queue cleared, test page prints. 09:40. Board pack at 10:30. What makes this a professional close?',
                opts: [
                    { t: 'Verify with 2-3 users (not just the EA), document the offending job details, and stay reachable until after the 10:30 print.', ok: true, fb: 'Textbook: verify scope recovery, document evidence (owner/size/time), and own the risk window personally.' },
                    { t: 'Close the ticket — the test page printed!', ok: false, fb: 'A test page is not the board pack. Verify the real workload and stay accountable through the deadline.' },
                    { t: 'Ask the EA to handle any further issues herself.', ok: false, fb: 'Abandoning the risk window you own — the opposite of SLA discipline.' }
                ] }
        ],
        debrief: 'Floor-wide + "Offline" + pingable IP = spooler/queue. The oldest giant job is usually the blocker. Escalation criteria: recurring giant-job jams → print-server policy (max job size, user training) via problem management.' },
    { id: 'sc-slow', title: '"Everything is Slow" — the Vague Monday Crowd', sev: 'Sev 3 · Windows/Performance',
        brief: 'Three users from the same team file tickets within an hour: "PC is really slow since this morning." No errors, no specific app. The manager is annoyed.',
        steps: [
            { msg: 'Client: "It is just slow. Everything. Since about 9:00."',
                opts: [
                    { t: 'Measure one machine: Task Manager during the slowness — which resource is pegged (CPU / Memory / Disk)? Facts first, and note the cluster pattern (3 tickets, 1 team, 1 hour).', ok: true, fb: 'Correct: "slow" is not data. One measured machine converts the complaint into a signal — and the cluster hints at a shared cause.' },
                    { t: 'Reimage one PC — that always fixes slow.', ok: false, fb: 'Nuclear with zero evidence, and if the cause is server-side, you have burned hours and learned nothing.' },
                    { t: 'Reply "please restart and monitor" and close all three tickets.', ok: false, fb: 'Dismisses a correlated cluster — three same-time reports from one team is a pattern, not an anecdote.' }
                ] },
            { msg: 'Task Manager: Disk 100% on all three, CPU idle. All three machines started a full AV scan at 09:00 — a new policy pushed it into business hours.',
                opts: [
                    { t: 'Confirm the correlation, then raise it with the security/patching owner to reschedule scans off-hours; give users documented temporary relief meanwhile.', ok: true, fb: 'Root-cause thinking at L1: the symptom is local, the cause is a policy change. Route the fix to the owner with evidence.' },
                    { t: 'Tell users to disable antivirus permanently on their machines.', ok: false, fb: 'A security regression traded for a performance complaint — never unilaterally.' },
                    { t: 'Add more RAM to all three machines.', ok: false, fb: 'Memory is not the bottleneck (CPU idle, disk pegged) — hardware spend that fixes nothing.' }
                ] },
            { msg: 'Scans rescheduled to 02:00, machines are normal. Closing thoughts?',
                opts: [
                    { t: 'Link all three tickets to one problem record with the timeline and the policy change ID; brief the team that scan schedules will be announced in future.', ok: true, fb: 'Problem management in action: one cause, linked tickets, process fix, communication — this is L1 maturity, not just ticket closing.' },
                    { t: 'Close all three separately with "fixed after restart".', ok: false, fb: 'A false narrative hides the real cause and guarantees a fourth ticket next month.' },
                    { t: 'Nothing more — the manager stopped complaining.', ok: false, fb: 'Silence is not resolution: without the problem record, the next policy push recreates the outage.' }
                ] }
        ],
        debrief: 'Correlated "slow" reports = shared cause until proven otherwise. Measure one machine, name the saturated resource, and route policy-level causes to their owners with evidence. Escalation criteria: any performance change tied to a recent patch/policy rollout goes to change management with your timeline.' },
    { id: 'sc-angry', title: 'The Third Call — Furious Client, Recurring Printer Fault', sev: 'Sev 3 · Windows (recurring)',
        brief: 'A finance manager calls, visibly angry: "This printer has failed three times this week. I have payroll printing in 20 minutes. Your team never fixes anything properly."',
        steps: [
            { msg: 'Client: "I do not want apologies, I want it WORKING. Now." How do you open?',
                opts: [
                    { t: 'Listen once fully, apologise for the payroll impact specifically, then commit to one timed step: "Give me two minutes to clear the queue remotely — my next update is at 10:42."', ok: true, fb: 'Correct: the vent is heard once, the apology targets the real impact, and a timed micro-commitment converts anger into confident waiting.' },
                    { t: 'Defend the team: "We already fixed it twice — someone must be jamming it."', ok: false, fb: 'Blame ends cooperation instantly — and you have no evidence yet of who or what jams it.' },
                    { t: 'Escalate straight to your manager while she is still on the line.', ok: false, fb: 'Passing emotion upward without a plan reads as abandonment; handle the ticket, arrange a manager only if she insists.' }
                ] },
            { msg: 'You clear three stuck payroll jobs and restart the spooler — printing resumes. What now?',
                opts: [
                    { t: 'Have her print one page herself and confirm, then ask whether anything else is affected before any closure talk.', ok: true, fb: 'Right: client verification in her own workflow plus the "anything else?" sweep is the closure standard.' },
                    { t: 'Close the ticket immediately — the spooler is running, job done.', ok: false, fb: 'She has not verified, and a silent second symptom will reopen this as a Sev 2 tomorrow.' },
                    { t: 'Offer to print the payroll batch for her from your desk.', ok: false, fb: 'Printing payroll documents outside ticket scope is a data-handling breach, not service.' }
                ] },
            { msg: 'She calms down and asks: "Why does this keep happening?" Best senior answer?',
                opts: [
                    { t: 'Show the pattern: three jams since Monday driver update — propose removing the staged driver and raising a problem ticket so it stops recurring.', ok: true, fb: 'Exactly the L1-to-L2 mindset: correlate with change, remove the cause, and raise problem management instead of patching forever.' },
                    { t: 'Tell her the printers are old and the budget decision is above you.', ok: false, fb: 'Possibly true, but you hold concrete evidence (the driver change) — lead with that, not with resignation.' },
                    { t: 'Say it will not happen again and close.', ok: false, fb: 'An unverified promise — and the pattern in front of you says otherwise.' }
                ] }
        ],
        debrief: 'De-escalation is a sequence, not a script: hear the impact, apologise once with meaning, commit to a timed step, verify in her workflow, then convert the recurrence into root-cause action. Escalation criteria: payroll deadline at risk → Sev 2; signs of a wider spooler fault on the print server → L2 immediately.' },
    { id: 'sc-phish', title: 'The Urgent CEO Request — Verify or Be Social-Engineered', sev: 'Sev 2 · Account/Security',
        brief: 'An email marked URGENT, apparently from the CEO: "In a meeting, phone dying. My MFA is broken and I need it reset NOW — please do not email me about this, board confidentiality." You have 15 minutes before the next meeting named in the mail.',
        steps: [
            { msg: 'The request carries urgency, authority, and secrecy. Your first move?',
                opts: [
                    { t: 'Do not act on the email: verify out of band using the number listed in company records — call or walk over.', ok: true, fb: 'Correct: urgency + authority + secrecy is the social-engineering trifecta; only out-of-band verification decides.' },
                    { t: 'Reset the MFA — it is the CEO, and refusing could cost you your job.', ok: false, fb: 'This is exactly the pressure attackers count on; a real CEO is verified in one minute, an attacker gets nothing.' },
                    { t: 'Reply to the email asking "is this really you?"', ok: false, fb: 'The attacker controls that inbox — the confirmation will come back enthusiastically.' }
                ] },
            { msg: 'You call the real CEO: no request was made. What now?',
                opts: [
                    { t: 'Do not reply; report to security as active phishing with headers preserved, and ask the mail team to check for other recipients.', ok: true, fb: 'Right: preserve evidence, alert the defenders, let them hunt — replying only tips off the attacker.' },
                    { t: 'Delete the email and move on quietly.', ok: false, fb: 'That destroys evidence and leaves every colleague a target — the attacker simply retries.' },
                    { t: 'Reply to tell the sender they have been caught.', ok: false, fb: 'You burn the detection advantage: attackers who know they are seen move faster or erase traces.' }
                ] },
            { msg: 'Security confirms three staff received the same mail and one already clicked. Your role as the reporting L1?',
                opts: [
                    { t: 'Write the timeline ticket: who received what, when, who clicked, actions taken — and recommend a refresher warning to all staff.', ok: true, fb: 'Documentation turns one lucky catch into organisational defence; the timeline is what incident response runs on.' },
                    { t: 'Nothing — security owns it now.', ok: false, fb: 'Handing off the work is right; dropping the documentation is not. Your intake evidence started the case.' },
                    { t: 'Email all staff yourself warning about the CEO impersonation.', ok: false, fb: 'Well-meant, but staff-wide mails during an active incident are the call of the security team — you may spread confusion or tip the attacker.' }
                ] }
        ],
        debrief: 'Out-of-band verification is the one habit that defeats social engineering: urgency, authority and secrecy are signals to verify, not to comply. Escalation criteria: any credential action actually performed → Sev 1 security incident immediately, with the full timeline attached.' }
];
var DEMO_TEXT = 'Remote user getting VPN Error 809 after home router reboot and Windows 11 update - urgent client call in 30 mins';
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
    Object.keys(TOOLKIT).forEach(function (cat) {
        TOOLKIT[cat].tools.forEach(function (tool) { scores[tool.id] = 0; });
    });
    function bump(ids, n) { (ids || []).forEach(function (id) { if (scores[id] !== undefined)
        scores[id] += n; }); }
    KB.forEach(function (entry) {
        if (entry.match.some(function (k) { return t.indexOf(k) !== -1; }))
            bump(entry.tools, 3);
    });
    var platformMap = {
        'windows': ['taskmgr', 'powershell', 'eventviewer', 'sysinternals', 'anydesk', 'teamviewer', 'rdp'],
        'mobile': ['intune', 'anydesk', 'teamviewer'],
        'identity': ['gws-admin', 'ad', 'intune'],
        'vpn': ['ping', 'tracert', 'nslookup', 'netstat', 'wireshark', 'anydesk', 'teamviewer'],
        'm365': ['gws-gmail', 'powershell', 'eventviewer'],
        'hardware': ['hwmonitor', 'memtest86', 'crystaldiskinfo', 'anydesk'],
        'security': ['eventviewer', 'powershell', 'sysinternals', 'intune', 'crystaldiskinfo']
    };
    if (platform !== 'auto')
        bump(platformMap[platform] || [], 2);
    if (t.indexOf('printer') !== -1)
        bump(['anydesk', 'teamviewer', 'powershell'], 2);
    if (t.indexOf('deploy') !== -1 || t.indexOf('install') !== -1)
        bump(['pdq', 'sccm', 'intune'], 3);
    if (t.indexOf('group') !== -1 || t.indexOf('gpo') !== -1 || t.indexOf('policy') !== -1)
        bump(['ad', 'intune'], 2);
    if (t.indexOf('chrome') !== -1)
        bump(['gws-admin'], 2);
    if (t.indexOf('ticket') !== -1 || t.indexOf('sla') !== -1)
        bump(['servicenow', 'jsm', 'freshservice', 'zendesk'], 1);
    if (t.indexOf('log') !== -1 || t.indexOf('event') !== -1 || t.indexOf('crash') !== -1 || t.indexOf('bsod') !== -1)
        bump(['logscan-cpp', 'python-log'], 2);
    if (t.indexOf('python') !== -1 || t.indexOf('script') !== -1 || t.indexOf('automat') !== -1 || t.indexOf('c++') !== -1)
        bump(['python-net', 'python-log', 'python-kb', 'logscan-cpp'], 3);
    if (t.indexOf('share') !== -1 || t.indexOf('transfer') !== -1 || t.indexOf('http') !== -1)
        bump(['python-net'], 2);
    bump(['logscan-cpp', 'python-kb'], 1);
    var ranked = Object.keys(scores).map(function (id) { return { id: id, s: scores[id] }; })
        .filter(function (x) { return x.s > 0; })
        .sort(function (a, b) { return b.s - a.s; });
    return ranked.slice(0, 14).map(function (x) { return x.id; });
}
function toolById(id) {
    var cats = Object.keys(TOOLKIT);
    for (var i = 0; i < cats.length; i++) {
        var tools = TOOLKIT[cats[i]].tools;
        for (var j = 0; j < tools.length; j++)
            if (tools[j].id === id)
                return tools[j];
    }
    return null;
}
/* ================= STATE ================= */
var state = {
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
    return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date());
}
function tickClocks() {
    document.getElementById('clock-london').textContent = fmtTime('Europe/London');
    document.getElementById('clock-cet').textContent = fmtTime('Europe/Berlin');
    document.getElementById('clock-manila').textContent = fmtTime('Asia/Manila');
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' }).formatToParts(new Date());
    var hour = parseInt(parts.find(function (p) { return p.type === 'hour'; }).value, 10);
    var wd = parts.find(function (p) { return p.type === 'weekday'; }).value;
    var badge = document.getElementById('eu-hours-badge');
    var weekend = (wd === 'Sat' || wd === 'Sun');
    if (!weekend && hour >= 8 && hour < 18) {
        badge.textContent = '✔ EU Business Hours Active (08:00–18:00 CET)';
        badge.className = 'rounded-lg px-3 py-1.5 font-semibold border border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
    }
    else {
        badge.textContent = 'After-Hours / On-Call';
        badge.className = 'rounded-lg px-3 py-1.5 font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-300';
    }
}
/* ================= SLA TIMER ================= */
function slaDurationText(mins) {
    if (mins === null)
        return 'next business day';
    if (mins < 60)
        return mins + ' min';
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
function resetSlaTimer() { if (state.slaMins) {
    startSlaTimer();
    toast('SLA timer restarted');
} }
function nextBusinessOpen(fromTs) {
    var d = new Date(fromTs);
    for (var i = 0; i < 100; i++) {
        var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hour12: false, weekday: 'short' }).formatToParts(d);
        var hour = parseInt(parts.find(function (p) { return p.type === 'hour'; }).value, 10);
        var wd = parts.find(function (p) { return p.type === 'weekday'; }).value;
        if (wd !== 'Sat' && wd !== 'Sun' && hour >= 8 && hour < 18)
            return d.getTime();
        d = new Date(d.getTime() + 3600000);
    }
    return fromTs;
}
function slaDueTs() {
    if (!state.slaStart || state.slaMins === null)
        return null;
    if (SEV_RULES[state.sev].nbd)
        return nextBusinessOpen(state.slaStart);
    return state.slaStart + state.slaMins * 60000;
}
function tickSlaTimer() {
    var el = document.getElementById('sla-countdown');
    var box = document.getElementById('sla-timer-box');
    if (!state.slaStart || state.slaMins === null) {
        if (el && state.slaStart)
            el.textContent = 'Next business day (CET)';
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
    }
    else {
        el.className = 'font-mono text-lg font-bold text-emerald-300';
    }
}
function playAlert() {
    if (!document.getElementById('sound-toggle').checked || state.soundPlayed)
        return;
    state.soundPlayed = true;
    try {
        var ctx = new (window.AudioContext || window.webkitAudioContext)();
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.value = 880;
        o.type = 'sine';
        g.gain.setValueAtTime(0.15, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        o.start();
        o.stop(ctx.currentTime + 0.6);
    }
    catch (e) { }
}
/* ================= CIVIL TIME HELPERS ================= */
function cetGmtStamp(d) {
    d = d || new Date();
    var cet = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
    var gmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
    return cet + ' CET/CEST (' + gmt + ' GMT/BST)';
}
function slaDueStamp() {
    if (!state.slaStart)
        return 'next business day';
    if (SEV_RULES[state.sev].nbd)
        return 'next business day (first CET business hour)';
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
        if (GUIDE_KEYWORDS[i].re.test(t))
            return GUIDE_KEYWORDS[i].key;
    }
    if (kbId && GUIDE_KB_MAP[kbId])
        return GUIDE_KB_MAP[kbId];
    if (platform && GUIDE_PLATFORM_MAP[platform])
        return GUIDE_PLATFORM_MAP[platform];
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
document.addEventListener('keydown', function (e) { if (e.key === 'Escape')
    closeGuideLightbox(); });
function renderGuidesLibrary() {
    var grid = document.getElementById('guides-grid');
    if (!grid)
        return;
    grid.innerHTML = GUIDE_LIBRARY.map(function (key) {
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
} /* Guide chip appended to a Smart Triage chat reply when the question names a category */
function guideChipHtml(guide) {
    if (!guide)
        return '';
    return '<div class="mt-2 rounded-lg overflow-hidden" style="border:1px solid #4a4024;background:#11100c">'
        + '<img src="' + guide.src + '" alt="' + esc(guide.title) + '" loading="lazy" title="Open full size in a new tab" '
        + 'style="width:100%;border-radius:8px;border:1px solid #4a4024;cursor:pointer;display:block" '
        + 'onclick="openGuideLightbox(\'' + guide.src + '\', \'' + esc(guide.title) + '\')">'
        + '<div class="px-2 py-1.5 text-[10px] text-slate-400">Visual guide: ' + esc(guide.title) + ' — click to open full size</div></div>';
}
/* Detects a troubleshooting category in a chat question and returns its guide */
function chatGuideFor(q) {
    var t = q || '';
    if (/\b(canva)\b/i.test(t))
        return guideObj('canva');
    if (/\b(powerpoint|ppt|slide deck|export fail)\b/i.test(t))
        return guideObj('powerpoint_office');
    if (/\b(chmod|chown|systemctl|systemd|journalctl|apt|dnf|yum|linux)\b/i.test(t))
        return guideObj('linux');
    if (/\b(premiere|after effects|davinci|final cut|proxy media|vfr|cfr|frame rate|render(ing)? fail|video edit)/i.test(t))
        return guideObj('video_editing');
    if (/\b(phishing|spear ?phish|suspicious email|ransomware|clicked (a )?link|soc|incident response)\b/i.test(t))
        return guideObj('cybersecurity');
    if (/\b(paper ?jam|printer|print queue)\b/i.test(t))
        return guideObj('printers');
    if (/\b(vpn|809|619|720|rasdial|tunnel|split-tunnel|mtu)\b/i.test(t))
        return guideObj('vpn');
    if (/\b(dns|wifi|wi-fi|network|internet|ping|tracert|nslookup|netstat|flushdns|ipconfig)\b/i.test(t))
        return guideObj('network_ip');
    if (/\b(mfa|2fa|authenticator|entra|token|conditional access|dsregcmd|lockout|locked out|account lock|active directory|4740|gpo)\b/i.test(t))
        return guideObj('active_directory');
    if (/\b(outlook|teams|ost|mailbox|autodiscover|licen[cs]e|365|exchange|owa)\b/i.test(t))
        return guideObj('powerpoint_office');
    if (/\b(bsod|blue screen|slow|freeze|frozen|hang|performance|sfc|dism|minidump|driver)\b/i.test(t))
        return guideObj('windows_pc');
    if (/\b(antivirus|malware|virus|iphone|android|mdm)\b/i.test(t))
        return guideObj('mobile');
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
    KB.forEach(function (entry) {
        var score = 0, hits = [];
        entry.match.forEach(function (k, kidx) {
            var re = new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b');
            if (re.test(t)) {
                var w = k.split(' ').length;
                score += w >= 2 ? 2 + w : 1;
                if (kidx < 3)
                    score += 0.8;
                hits.push(k);
            }
        });
        if (hits.length && platform !== 'auto' && platform === entry.platform)
            score += 0.5;
        if (score > 0)
            scored.push({ entry: entry, score: score, hits: hits });
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    var best = scored.length ? scored[0].entry : null;
    var matchedList = scored.length ? scored[0].hits.slice(0, 6) : [];
    var alts = scored.slice(1, 4).map(function (x) { return { id: x.entry.id, title: x.entry.title }; });
    if (!best) {
        var snippet = problem.length > 90 ? problem.slice(0, 90) + '\u2026' : problem;
        var rule = SEV_RULES[sev];
        var remote = 'AnyDesk';
        try {
            remote = document.getElementById('remote-tool-select').value || 'AnyDesk';
        }
        catch (e) { }
        var managed = /intune|sccm|pdq/i.test(t);
        best = {
            title: 'Smart triage \u2014 ' + (PLATFORM_LABELS[platform] || platform),
            root: 'No specific error signature matched, so a structured L1/L2 triage path was built for "' + snippet + '" at ' + rule.short + '.',
            estimate: sev <= 2 ? 'extended' : 'quick',
            l1: [
                'Reproduce the issue once and capture the exact error text, code or behaviour for "' + snippet + '".',
                'Establish scope: is it one user, one machine, or several? Ask the client to try another device or browser.',
                'Check recent changes: OS or app updates, new software, a password change, or an office/network move.',
                'Restart the affected application or machine and re-test \u2014 then note whether the fault returns.',
                'Check the platform status page (Microsoft 365 / Google Workspace / internal monitoring) for a known outage.'
            ],
            planb: [
                'Offer a remote session via ' + remote + ' so you can observe the failure first-hand.',
                'Collect screenshots and the relevant log files around the incident time.',
                (managed
                    ? 'The issue text mentions deployment tooling \u2014 check the Intune/SCCM/PDQ device record, sync state and redeploy the affected package.'
                    : 'If the machine is managed (Intune/SCCM/PDQ), check device sync/compliance and redeploy the affected application.'),
                'Test with a second user profile or a clean environment to isolate profile vs machine.',
                'Document every step already tried so L2 does not duplicate work.'
            ],
            escalation: 'Escalate to the matching L2 queue if no client-side fault is found before the ' + rule.short + ' update window, or if the fault affects multiple users.',
            dataToGather: 'Exact error text, screenshots, recent-change list, scope (who/what is affected), logs.',
            cli: ['ipconfig /all', 'Get-WinEvent -FilterHashtable @{LogName="System";Level=1,2;StartTime=(Get-Date).AddDays(-1)} -MaxEvents 20'],
            tools: recommendToolkit(problem, platform)
        };
    }
    var estimate = best.estimate;
    if (sev === 1)
        estimate = 'extended';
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
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({
            model: model,
            messages: [{ role: 'system', content: sys }, { role: 'user', content: 'Platform/category: ' + (PLATFORM_LABELS[platform] || platform) + '. Severity: Sev ' + sev + '. Client issue: ' + problem }],
            temperature: 0.2
        })
    });
    if (!res.ok)
        throw new Error('Mistral API ' + res.status);
    var data = await res.json();
    var txt = data.choices[0].message.content.replace(/```json|```/g, '').trim();
    var parsed = JSON.parse(txt);
    parsed.engine = 'mistral (' + model + ')';
    parsed.root = parsed.root || '';
    parsed.tools = (parsed.tools || []).filter(function (id) { return toolById(id); });
    if (!parsed.tools.length)
        parsed.tools = recommendToolkit(problem, platform);
    return parsed;
}
async function analyzeProblem() {
    var problem = document.getElementById('problem-input').value.trim();
    if (!problem) {
        toast('Paste the client issue first');
        return;
    }
    if (problem.length > 8000) {
        problem = problem.slice(0, 8000);
        toast('Input shortened to 8000 characters');
    }
    state.problem = problem;
    state.platform = document.getElementById('platform-select').value;
    state.sev = parseInt(document.getElementById('sev-select').value, 10);
    var rule = SEV_RULES[state.sev];
    if (!state.ticketRef)
        state.ticketRef = autoTicketRef();
    var badge = document.getElementById('sev-badge');
    badge.textContent = rule.label + ' · response ' + slaDurationText(rule.responseMins) + ' / updates ' + slaDurationText(rule.updateMins);
    badge.className = 'ml-auto text-[11px] rounded px-2 py-1 font-semibold ' + rule.cls;
    badge.classList.remove('hidden');
    var result;
    try {
        if (localStorage.getItem('mistral_api_key'))
            result = await mistralAnalyze(problem, state.platform, state.sev);
        else
            result = offlineAnalyze(problem, state.platform, state.sev);
    }
    catch (e) {
        result = offlineAnalyze(problem, state.platform, state.sev);
        toast('Mistral unavailable — offline engine used');
    }
    if (!result.guide)
        result.guide = guideObj(guideForProblem(problem, state.platform, null));
    state.l1 = result.l1;
    state.planb = result.planb;
    state.escalation = result.escalation || '';
    state.dataToGather = result.dataToGather || '';
    state.estimate = result.estimate || 'quick';
    state.tools = result.tools;
    state.usedTools = {};
    state.tools.forEach(function (id) { state.usedTools[id] = true; });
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
    var pp = document.getElementById('agent-placeholder');
    if (pp)
        pp.classList.add('hidden');
    document.getElementById('l1-steps').innerHTML = state.l1.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var planb = state.planb.slice();
    if (state.dataToGather)
        planb.push('Diagnostic data to gather before escalating: ' + state.dataToGather);
    document.getElementById('planb-steps').innerHTML = planb.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var used = state.tools.filter(function (id) { return state.usedTools[id]; }).map(function (id) { return toolById(id).name; });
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
        if (result.root) {
            rc.innerHTML = '<strong>Likely root cause:</strong> ' + esc(result.root);
            rc.classList.remove('hidden');
        }
        else {
            rc.innerHTML = '';
            rc.classList.add('hidden');
        }
    }
    if (result.matched && result.matched.length) {
        rm.innerHTML = 'Matched: ' + result.matched.map(function (k) { return '<span class="text-[#e3c987]">' + esc(k) + '</span>'; }).join(' \u00b7 ');
    }
    else {
        rm.innerHTML = 'Smart triage engaged \u2014 a structured L1/L2 guide was built from your issue text. Add the exact error code or app name and re-analyse for a tighter playbook match.';
    }
    if (result.alts && result.alts.length) {
        rm.innerHTML += '<br>Not the right issue? ' + result.alts.map(function (a) {
            return '<button onclick="forceKB(\'' + a.id + '\')" class="pill rounded px-1.5 py-0.5 mr-1 mt-1">' + esc(a.title) + '</button>';
        }).join('');
    }
    var ge = document.getElementById('guide-embed');
    if (ge) {
        if (state.guide && state.guide.src) {
            ge.innerHTML = guideChipHtml(state.guide);
            ge.classList.remove('hidden');
        }
        else {
            ge.innerHTML = '';
            ge.classList.add('hidden');
        }
    }
    document.getElementById('result-engine').textContent = 'engine: ' + result.engine;
}
function forceKB(id) {
    var e = null;
    KB.forEach(function (x) { if (x.id === id)
        e = x; });
    if (!e)
        return;
    var estimate = e.estimate;
    if (state.sev === 1)
        estimate = 'extended';
    var r = { title: e.title, root: e.root || '', l1: e.l1, planb: e.planb, escalation: e.escalation, dataToGather: e.dataToGather, estimate: estimate, tools: recommendToolkit(e.match.join(' ') + ' ' + e.title, state.platform), engine: 'offline rule-based engine \u00b7 manually selected', matched: [], alts: [], guide: guideObj(guideForProblem(e.match.join(' ') + ' ' + e.title, state.platform, e.id)) };
    state.l1 = r.l1;
    state.planb = r.planb;
    state.escalation = r.escalation || '';
    state.dataToGather = r.dataToGather || '';
    state.estimate = r.estimate || 'quick';
    state.tools = r.tools;
    state.usedTools = {};
    state.tools.forEach(function (t) { state.usedTools[t] = true; });
    state.guide = r.guide || null;
    state.slaStart = null;
    renderSolution(r);
    renderToolkit();
    renderWorkNote();
    startSlaTimer();
}
/* ================= TOOLKIT PANEL ================= */
var toolkitRenderGuard = false;
function renderToolkit() {
    var panel = document.getElementById('toolkit-panel');
    if (!state.tools.length) {
        document.getElementById('toolkit-card').classList.add('hidden');
        return;
    }
    document.getElementById('toolkit-card').classList.remove('hidden');
    var tp = document.getElementById('toolkit-placeholder');
    if (tp)
        tp.classList.add('hidden');
    var html = '';
    Object.keys(TOOLKIT).forEach(function (cat) {
        var tools = TOOLKIT[cat].tools.filter(function (t) { return state.tools.indexOf(t.id) !== -1; });
        if (!tools.length)
            return;
        html += '<div><div class="text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1">' + esc(TOOLKIT[cat].name) + '</div><div class="flex flex-wrap gap-1.5">';
        tools.forEach(function (tool) {
            var on = !!state.usedTools[tool.id];
            html += '<button class="toolchip pill rounded-lg px-2.5 py-1.5 text-[11px] text-left ' + (on ? 'on' : '') + '" onclick="toggleTool(\'' + tool.id + '\')" title="' + esc(tool.desc) + '">' + (on ? '☑ ' : '☐ ') + esc(tool.name) + '</button>';
        });
        html += '</div></div>';
    });
    panel.innerHTML = html;
    if (!toolkitRenderGuard) {
        toolkitRenderGuard = true;
        renderSolution({ engine: 'offline rule-based engine' });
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
    Object.keys(TOOLKIT).forEach(function (cat) {
        TOOLKIT[cat].tools.forEach(function (tool) {
            if (!state.usedTools[tool.id] || !tool.cmds.length)
                return;
            lines.push('# ' + tool.name);
            tool.cmds.forEach(function (c) { lines.push(c); });
            lines.push('');
        });
    });
    if (!lines.length) {
        toast('No CLI commands among the ticked tools');
        return;
    }
    copyToClipboard(lines.join('\n'));
    toast('Diagnostic CLI commands copied');
}
/* ================= CLIENT-FRIENDLY COMMAND EXPLAINER ================= */
function detectCommands(text) {
    var t = (text || '').toLowerCase();
    var found = [];
    COMMAND_EXPLAINS.forEach(function (c) {
        if (!c.plain)
            return;
        if (t.indexOf(c.key) !== -1) {
            if (c.key === 'ipconfig' && t.indexOf('ipconfig /all') !== -1)
                return;
            if (c.key === 'ipconfig' && t.indexOf('ipconfig /renew') !== -1)
                return;
            if (c.key === 'ipconfig' && t.indexOf('ipconfig /flushdns') !== -1)
                return;
            found.push(c);
        }
    });
    return found;
}
function buildDiagnosticsExplainer() {
    var seen = {};
    var cmds = [];
    function addAll(list) { list.forEach(function (c) { if (!seen[c.key]) {
        seen[c.key] = true;
        cmds.push(c);
    } }); }
    addAll(detectCommands(state.problem));
    state.l1.forEach(function (s) { addAll(detectCommands(s)); });
    state.planb.forEach(function (s) { addAll(detectCommands(s)); });
    return cmds;
}
function clientSummarySentence() {
    if (!state.problem)
        return '';
    var first = state.problem.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s/)[0];
    if (first.length > 220)
        first = first.slice(0, 217) + '…';
    return first;
}
/* ================= EMAIL GENERATOR ================= */
function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll('#mode-pills button').forEach(function (b) {
        b.classList.toggle('on', b.dataset.mode === mode);
    });
}
document.querySelectorAll('#mode-pills button').forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.mode); });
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
    if (!first)
        return '';
    var titles = { solution: 'We believe we have identified the cause of the issue you are experiencing.', planb: 'Having reviewed the results of the first steps, we would like to try a different approach.', hold: 'We would like to reassure you that your issue has been fully recorded and is being investigated.' };
    return '\n\nWHAT HAPPENED\nBased on your description — "' + first + '" — ' + titles[state.mode] + ' The explanation below and the steps that follow are written in plain language; please follow them in order and let us know the outcome of each.';
}
function clientCommandSection() {
    var cmds = buildDiagnosticsExplainer();
    if (!cmds.length)
        return '';
    var s = '\n\nABOUT THE COMMANDS MENTIONED\nSome of the steps below mention technical commands. Here is exactly what each one does, so you know nothing unusual is happening on your computer:\n';
    cmds.forEach(function (c) {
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
    var used = state.tools.filter(function (id) { return state.usedTools[id]; }).map(function (id) { return toolById(id).name; });
    var l1 = state.l1.length ? state.l1 : ['We are reviewing the reported behaviour and will confirm the next steps shortly.'];
    var planb = state.planb.length ? state.planb : ['If the first approach does not resolve matters, we will provide alternative steps.'];
    var extra = document.getElementById('custom-notes').value.trim();
    var sign = emailSignOff();
    var body = '';
    if (state.mode === 'solution') {
        body = g + '\n\nThank you for contacting IT Support. We have reviewed the issue you reported regarding "' + (state.problem ? problem : 'the reported issue') + '" and outlined the initial troubleshooting steps below.';
        body += clientProblemParagraph();
        body += '\n\nRESOLUTION STEPS\nPlease follow these steps in order and let us know the outcome of each:\n\n';
        l1.forEach(function (s, i) { body += (i + 1) + '. ' + s + '\n'; });
        body += clientCommandSection();
        body += '\nOnce you have completed these steps, please confirm whether the issue is resolved. Should the behaviour persist, we will prioritise a follow-up and escalate to our L2 engineering queue.';
    }
    else if (state.mode === 'planb') {
        body = g + '\n\nThank you for your patience whilst we investigated the issue further. Unfortunately, the initial resolution steps have not fully resolved the matter, so we would be grateful if you could try the following alternative diagnostic steps.';
        body += clientProblemParagraph();
        body += '\n\nALTERNATIVE STEPS\nPlease follow these steps in order and let us know the outcome of each:\n\n';
        planb.forEach(function (s, i) { body += (i + 1) + '. ' + s + '\n'; });
        body += clientCommandSection();
        body += '\nTo assist us further, please reply with any relevant screenshots or log files, and confirm the exact wording of any error message you see.';
    }
    else {
        body = g + '\n\nI am writing to provide you with an update regarding your ticket. Your issue has been prioritised and is currently under investigation by our engineering team. I would like to reassure you that this matter is being actively worked on.';
        body += clientProblemParagraph();
        body += '\n\nOur next update will follow by ' + slaDueStamp() + ', or sooner should the situation change. We apologise for any inconvenience whilst this work is carried out and thank you for your continued patience.';
        if (used.length)
            body += '\n\nDiagnostics completed so far: ' + used.join(', ') + '.';
    }
    if (state.remoteMacro)
        body += state.remoteMacro;
    if (extra)
        body += '\n\nADDITIONAL INFORMATION\n' + extra;
    body += '\n\nTICKET REFERENCE\n\u2022 Ticket Number: ' + ref + '\n\u2022 Severity Level: ' + rule.short + '\n\nIf you have any additional details or screenshots, please reply directly to this email quoting your ticket number.' + sign;
    return body;
}
function emailSubject() {
    var rule = SEV_RULES[state.sev];
    var titles = { solution: 'Resolution Steps', planb: 'Diagnostic Follow-Up — Action Required', hold: 'Update — Under Investigation' };
    var t = (state.problem || document.getElementById('problem-input').value.trim() || 'IT Support Ticket');
    var short = t.length > 60 ? t.slice(0, 57) + '…' : t;
    return '[Ticket #' + (state.ticketRef || autoTicketRef()) + ' | ' + rule.short + '] ' + titles[state.mode] + ': ' + short;
}
async function generateEmail() {
    if (!state.ticketRef)
        state.ticketRef = autoTicketRef();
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
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
                body: JSON.stringify({ model: model, messages: [{ role: 'user', content: prompt }], temperature: 0.4 })
            });
            if (res.ok) {
                var data = await res.json();
                var polished = data.choices[0].message.content.trim();
                if (polished)
                    body = polished.replace(/\r\n/g, '\n');
            }
        }
        catch (e) {
            toast('Mistral polish skipped — template used');
        }
    }
    state.emailSubject = subject;
    state.emailBody = body;
    document.getElementById('email-subject').value = subject;
    document.getElementById('email-body').value = body;
    document.getElementById('email-output').classList.remove('hidden');
    renderWorkNote();
}
/* ================= SECURE OUTBOUND EMAIL ================= */
function validRecipient() {
    var to = document.getElementById('client-email').value.trim();
    if (!to) {
        toast('Enter the client email address first');
        return null;
    }
    if (!EMAIL_RE.test(to)) {
        toast('That does not look like a valid email address');
        return null;
    }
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
    if (!to)
        return;
    var subject = encodeURIComponent(cleanHeader(state.emailSubject || document.getElementById('email-subject').value || ''));
    var body = encodeURIComponent(cleanBody(state.emailBody || document.getElementById('email-body').value || ''));
    window.location.href = 'mailto:' + to + '?subject=' + subject + '&body=' + body;
}
function openGmail() {
    var to = validRecipient();
    if (!to)
        return;
    var subject = encodeURIComponent(cleanHeader(state.emailSubject || document.getElementById('email-subject').value || ''));
    var body = encodeURIComponent(cleanBody(state.emailBody || document.getElementById('email-body').value || ''));
    window.open('https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=' + encodeURIComponent(to) + '&su=' + subject + '&body=' + body, '_blank', 'noopener,noreferrer');
    toast('Opened Gmail compose — check the draft, long bodies may be truncated');
}
function openYahoo() {
    var to = validRecipient();
    if (!to)
        return;
    var subject = encodeURIComponent(cleanHeader(state.emailSubject || document.getElementById('email-subject').value || ''));
    var body = encodeURIComponent(cleanBody(state.emailBody || document.getElementById('email-body').value || ''));
    window.open('https://compose.mail.yahoo.com/?to=' + encodeURIComponent(to) + '&subject=' + subject + '&body=' + body, '_blank', 'noopener,noreferrer');
    toast('Opened Yahoo Mail compose — check the draft, long bodies may be truncated');
}
/* ================= 3C. INTERNAL WORK-NOTE FORMATTER ================= */
function workNoteData() {
    var rule = SEV_RULES[state.sev];
    var ref = state.ticketRef || document.getElementById('ticket-ref').value.trim() || autoTicketRef();
    var used = state.tools.filter(function (id) { return state.usedTools[id]; }).map(function (id) { return toolById(id).name; });
    var problem = state.problem || document.getElementById('problem-input').value.trim() || '(no problem text captured)';
    var l1 = state.l1.length ? state.l1 : (problem !== '(no problem text captured)' ? offlineAnalyze(problem, state.platform, state.sev).l1 : []);
    var custom = document.getElementById('custom-notes').value.trim();
    var status = state.mode === 'hold' ? 'HOLD — client updated, awaiting next SLA window' : (state.mode === 'planb' ? 'Plan B steps sent to client — awaiting results' : 'Solution steps sent to client — awaiting confirmation');
    var now = cetGmtStamp();
    var next = slaDueStamp();
    var agent = agentName() + ' — ' + agentRole();
    return { rule: rule, ref: ref, used: used, problem: problem, l1: l1, planb: state.planb, custom: custom, status: status, now: now, next: next, escalation: state.escalation, dataToGather: state.dataToGather, agent: agent };
}
function formatJsm(d) {
    var s = '*Summary / Issue*\n' + d.problem + '\n\n';
    s += '*Environment & Sev*\nPlatform: ' + state.platform + ' | ' + d.rule.short + ' (' + d.rule.label + ')\nHandled by: ' + d.agent + '\nSLA: response ' + slaDurationText(d.rule.responseMins) + ' / updates ' + slaDurationText(d.rule.updateMins) + '\nTicket ref: ' + d.ref + '\nCaptured: ' + d.now + '\n\n';
    s += '*L1 Diagnostics Performed*\n';
    d.l1.forEach(function (x, i) { s += (i + 1) + '. ' + x + '\n'; });
    if (d.used.length)
        s += 'Tools used: ' + d.used.join(', ') + '\n';
    s += '\n*Plan B / Escalation Handoff*\nStatus: ' + d.status + '\n';
    if (d.planb.length) {
        s += 'Fallback steps:\n';
        d.planb.forEach(function (x, i) { s += (i + 1) + '. ' + x + '\n'; });
    }
    if (d.escalation)
        s += 'Escalate when: ' + d.escalation + '\n';
    if (d.dataToGather)
        s += 'Data to gather: ' + d.dataToGather + '\n';
    if (d.custom)
        s += 'Notes: ' + d.custom + '\n';
    s += '\n*Next SLA Update (CET/GMT)*\n' + d.next;
    return s;
}
function formatZendesk(d) {
    var s = '[Internal Note] Ticket ' + d.ref + ' — ' + d.rule.short + ' (' + d.rule.label + ')\n';
    s += 'SLA target time (CET/GMT): ' + d.next + '\n';
    s += '----------------------------------------\n';
    s += 'CLIENT ISSUE\n' + d.problem + '\n\n';
    s += 'STEPS ALREADY TRIED (do not duplicate)\n';
    d.l1.forEach(function (x, i) { s += (i + 1) + '. ' + x + '\n'; });
    if (d.used.length)
        s += 'Tools used: ' + d.used.join(', ') + '\n';
    s += '\nL2 HANDOFF ACTIONS\nCurrent status: ' + d.status + '\n';
    if (d.planb.length)
        d.planb.slice(0, 3).forEach(function (x) { s += '- ' + x + '\n'; });
    if (d.escalation)
        s += 'Escalate when: ' + d.escalation + '\n';
    if (d.dataToGather)
        s += 'Collect before handoff: ' + d.dataToGather + '\n';
    if (d.custom)
        s += 'Notes: ' + d.custom + '\n';
    s += '----------------------------------------\nHandled by: ' + d.agent + '\nLogged: ' + d.now;
    return s;
}
function formatFreshservice(d) {
    var impact = { 1: 'Impact: Enterprise-wide / service down — Urgency: High', 2: 'Impact: Department / major degradation — Urgency: High', 3: 'Impact: Single user — Urgency: Medium', 4: 'Impact: Single user, no productivity loss — Urgency: Low' }[state.sev];
    var s = 'PRIVATE NOTE — Ticket #' + d.ref + '\n';
    s += impact + ' | ' + d.rule.short + '\n';
    s += 'Logged (CET/GMT): ' + d.now + '\n';
    s += '==========================================\n';
    s += 'ISSUE\n' + d.problem + '\n\n';
    s += 'L1 RESOLUTION / WORKAROUND FINDINGS\n';
    d.l1.forEach(function (x, i) { s += (i + 1) + '. ' + x + '\n'; });
    if (d.used.length)
        s += 'Tools used: ' + d.used.join(', ') + '\n';
    s += '\nNEXT-STEP OWNERSHIP\nStatus: ' + d.status + '\n';
    s += 'Next update due: ' + d.next + '\n';
    s += 'Owner: ' + agentName() + ' (' + agentRole() + ')' + (state.estimate === 'extended' ? ' → escalate to L2 per criteria below' : '') + '\n';
    if (d.escalation)
        s += 'Escalate when: ' + d.escalation + '\n';
    if (d.custom)
        s += 'Notes: ' + d.custom + '\n';
    return s;
}
function formatServicenow(d) {
    var s = 'Incident / Ticket Ref: ' + d.ref + '\n';
    s += 'Severity & SLA: ' + d.rule.short + ' — ' + d.rule.label + ' | response ' + slaDurationText(d.rule.responseMins) + ' / updates ' + slaDurationText(d.rule.updateMins) + ' | next update: ' + d.next + '\n';
    s += '----------------------------------------\n';
    s += 'Root Cause / Triage Summary:\n' + d.problem + '\n\n';
    s += 'Actions Taken:\n';
    d.l1.forEach(function (x, i) { s += (i + 1) + '. ' + x + '\n'; });
    if (d.used.length)
        s += 'Tools used: ' + d.used.join(', ') + '\n';
    s += '\nEscalation / Next Action:\n' + d.status + '\n';
    if (d.planb.length) {
        s += 'Fallback plan:\n';
        d.planb.slice(0, 3).forEach(function (x) { s += '- ' + x + '\n'; });
    }
    if (d.escalation)
        s += 'Escalate when: ' + d.escalation + '\n';
    if (d.custom)
        s += 'Notes: ' + d.custom + '\n';
    s += '----------------------------------------\nWork note logged: ' + d.now;
    return s;
}
function renderWorkNote() {
    var d = workNoteData();
    var meta = ITSM_META[state.itsm];
    document.getElementById('itsm-hint').textContent = meta.hint;
    document.getElementById('worknote-output').value = meta.fn(d);
}
document.querySelectorAll('#itsm-pills button').forEach(function (b) {
    b.addEventListener('click', function () {
        state.itsm = b.dataset.itsm;
        document.querySelectorAll('#itsm-pills button').forEach(function (x) { x.classList.toggle('on', x.dataset.itsm === state.itsm); });
        renderWorkNote();
    });
});
function copyWorkNote() {
    copyToClipboard(document.getElementById('worknote-output').value);
    toast('Work note copied (' + state.itsm.toUpperCase() + ')');
}
['custom-notes', 'client-name', 'ticket-ref'].forEach(function (id) {
    document.getElementById(id).addEventListener('input', function () {
        renderWorkNote();
        refreshEmailLive();
    });
});
var liveRefreshTimer = null;
function refreshEmailLive() {
    if (document.getElementById('email-output').classList.contains('hidden'))
        return;
    clearTimeout(liveRefreshTimer);
    liveRefreshTimer = setTimeout(function () {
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
    try {
        return JSON.parse(localStorage.getItem('itscc_tickets') || '[]');
    }
    catch (e) {
        return [];
    }
}
function setTickets(t) { localStorage.setItem('itscc_tickets', JSON.stringify(t)); renderTickets(); }
function saveActiveTicket() {
    if (!state.problem) {
        toast('Run an analysis first');
        return;
    }
    var t = getTickets();
    var existing = t.findIndex(function (x) { return x.ref === state.ticketRef; });
    var ticket = {
        ref: state.ticketRef, problem: state.problem, platform: state.platform, sev: state.sev,
        l1: state.l1, planb: state.planb, escalation: state.escalation, dataToGather: state.dataToGather,
        estimate: state.estimate, tools: state.tools, usedTools: state.usedTools,
        slaStart: state.slaStart, slaMins: state.slaMins, emailSubject: state.emailSubject, emailBody: state.emailBody,
        savedAt: Date.now()
    };
    if (existing !== -1)
        t[existing] = ticket;
    else
        t.unshift(ticket);
    setTickets(t);
    toast('Ticket ' + state.ticketRef + ' saved to tracker');
    toggleDrawer(true);
}
function clearTickets() { if (confirm('Remove all tracked tickets?')) {
    setTickets([]);
    toast('Tracker cleared');
} }
function renderTickets() {
    var t = getTickets();
    document.getElementById('ticket-count').textContent = t.length;
    var box = document.getElementById('ticket-list');
    if (!t.length) {
        box.innerHTML = '<p class="text-slate-500 text-xs p-2">No active tickets. Analyse a problem and click "Save current analysis as ticket".</p>';
        return;
    }
    box.innerHTML = t.filter(saneTicket).map(function (tk) {
        var remain = '';
        if (tk.slaMins !== null && tk.slaStart) {
            var ms = tk.slaStart + tk.slaMins * 60000 - Date.now();
            if (ms <= 0)
                remain = '<span class="text-red-300 font-bold">SLA BREACH</span>';
            else {
                var h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
                remain = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ' left';
                if (ms < 10 * 60000)
                    remain = '<span class="text-amber-300 font-bold">' + remain + '</span>';
                else
                    remain = '<span class="text-emerald-300">' + remain + '</span>';
            }
        }
        else if (tk.slaMins === null)
            remain = '<span class="text-sky-300">Next business day</span>';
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
    var t = getTickets().filter(function (x) { return x.ref !== ref; });
    setTickets(t);
    toast('Ticket ' + ref + ' removed');
}
function saneTicket(tk) {
    return tk && tk.ref && typeof tk.ref === 'string'
        && tk.ref.length < 40 && /^[\w-]+$/.test(tk.ref)
        && SEV_RULES[tk.sev] !== undefined;
}
function loadTicket(ref) {
    if (!/^[\w-]+$/.test(ref))
        return;
    var tk = getTickets().filter(saneTicket).find(function (x) { return x.ref === ref; });
    if (!tk)
        return;
    state.ticketRef = tk.ref;
    state.problem = tk.problem;
    state.platform = tk.platform;
    state.sev = tk.sev;
    state.l1 = tk.l1 || [];
    state.planb = tk.planb || [];
    state.escalation = tk.escalation || '';
    state.dataToGather = tk.dataToGather || '';
    state.estimate = tk.estimate;
    state.tools = tk.tools || [];
    state.usedTools = tk.usedTools || {};
    state.slaStart = tk.slaStart;
    state.slaMins = tk.slaMins;
    state.emailSubject = tk.emailSubject || '';
    state.emailBody = tk.emailBody || '';
    state.soundPlayed = false;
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
        renderSolution({ engine: 'loaded from tracker' });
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
    var pitch = '=== CLIENT PITCH SCRIPT — REMOTE INTERVIEW / DISCOVERY CALL ===\n' +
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
    if (!p)
        return;
    document.getElementById('problem-input').value = p.text;
    document.getElementById('platform-select').value = p.platform;
    document.getElementById('sev-select').value = String(p.sev);
    state.ticketRef = autoTicketRef();
    analyzeProblem();
    showPage('analyzer');
    toast('Preset loaded — analysis running');
    if (!isDesktop())
        toggleSidebar();
}
/* ================= FLOATING AGENT CHAT ================= */
var chatLog = [];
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
    box.innerHTML = chatLog.map(function (m, i) {
        var actions = m.role === 'bot'
            ? '<div class="flex flex-wrap gap-1.5 mt-1.5"><button onclick="copyToClipboard(chatLog[' + i + '].text);toast(\'Reply copied\')" class="chat-chip">&#10697; Copy Reply</button><button onclick="chatToAnalyzer(' + i + ')" class="chat-chip">&#8594; Send to Analyzer</button><button onclick="chatToEmail(' + i + ')" class="chat-chip">&#9993; Use in Email</button></div>'
            : '';
        return '<div class="chat-msg ' + (m.role === 'bot' ? 'bot' : 'user') + '">' + (m.role === 'bot' ? mdRender(m.text) + guideChipHtml(m.guide) : esc(m.text)) + actions + '</div>';
    }).join('') + typing;
    box.scrollTop = box.scrollHeight;
}
var chatTyping = false;
function setTyping(on) { chatTyping = on; renderChat(); }
function mdRender(text) {
    var out = esc(text);
    out = out.replace(/```([\s\S]*?)```/g, function (m, code) {
        return '<div class="codeblk"><button class="code-copy" onclick="copyCode(this)">&#10697; Copy</button><pre>' + code.replace(/^\n/, '') + '</pre></div>';
    });
    out = out.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    out = out.replace(/`([^`\n]+)`/g, '<code class="icod">$1</code>');
    out = out.replace(/\n/g, '<br>');
    return out;
}
function copyCode(btn) {
    var pre = btn.parentElement.querySelector('pre');
    if (pre) {
        copyToClipboard(pre.textContent);
        toast('Command copied');
    }
}
function saveChat() { try {
    localStorage.setItem('itscc_chat_log', JSON.stringify(chatLog.slice(-20)));
}
catch (e) { } }
function chatClear() {
    chatLog = [];
    localStorage.removeItem('itscc_chat_log');
    renderChat();
    toast('Chat cleared');
}
function chatToEmail(i) {
    document.getElementById('custom-notes').value = chatLog[i].text.replace(/```[\s\S]*?```/g, '[commands]').slice(0, 1200);
    refreshEmailLive();
    toast('Reply added to email notes');
    showPage('responder');
}
function toggleChatApi() {
    document.getElementById('chat-api-bar').classList.toggle('hidden');
    document.getElementById('chat-api-key').value = localStorage.getItem('mistral_api_key') || '';
    document.getElementById('chat-api-model').value = localStorage.getItem('mistral_model') || 'mistral-small-latest';
}
function chatSaveApi() {
    var k = document.getElementById('chat-api-key').value.trim();
    if (k)
        localStorage.setItem('mistral_api_key', k);
    else
        localStorage.removeItem('mistral_api_key');
    localStorage.setItem('mistral_model', document.getElementById('chat-api-model').value);
    toast(k ? 'API key saved — live engine active' : 'Key removed — offline L1/L2 engine active');
}
function botReply(text, guide) {
    chatLog.push({ role: 'bot', text: text, guide: guide || null });
    saveChat();
    renderChat();
}
function ticketContext() {
    var parts = [];
    if (!state.problem) {
        parts.push('No active ticket yet — the user has not run an analysis. Ask for the client issue or suggest a sidebar preset.');
    }
    else {
        parts.push('Ticket ' + (state.ticketRef || '(unsaved)') + ' | ' + SEV_RULES[state.sev].short + ' (' + SEV_RULES[state.sev].label + ') | Platform: ' + state.platform + ' | Estimate: ' + (state.estimate === 'quick' ? 'Quick Fix (5-15 min)' : 'Extended Investigation / L2'));
        parts.push('Issue: ' + state.problem.slice(0, 500));
        var slaEl = document.getElementById('sla-countdown');
        if (slaEl)
            parts.push('SLA countdown: ' + slaEl.textContent + (state.slaStart ? ' (running)' : ' (timer not started)'));
        if (state.l1 && state.l1.length)
            parts.push('Current L1 playbook (first steps): ' + state.l1.slice(0, 3).join(' | '));
        if (state.planb && state.planb.length)
            parts.push('Plan B (first steps): ' + state.planb.slice(0, 2).join(' | '));
    }
    var rt = document.getElementById('remote-tool-select');
    if (rt)
        parts.push('Selected remote tool: ' + rt.options[rt.selectedIndex].text);
    var used = state.tools.filter(function (id) { return state.usedTools[id]; }).map(function (id) { var t = toolById(id); return t ? t.name : id; });
    parts.push('Ticked diagnostic tools: ' + (used.join(', ') || 'none'));
    return parts.join('\n');
}
async function chatSend() {
    var input = document.getElementById('chat-input');
    var q = input.value.trim();
    if (!q)
        return;
    if (q.charAt(0) === '/' && window.workscaveSlashRun) {
        input.value = '';
        var pop = document.getElementById('chat-slash-pop');
        if (pop)
            pop.remove();
        chatLog.push({ role: 'user', text: q });
        saveChat();
        renderChat();
        setTyping(true);
        await new Promise(function (r) { setTimeout(r, 250); });
        setTyping(false);
        window.workscaveSlashRun(q);
        return;
    }
    input.value = '';
    chatLog.push({ role: 'user', text: q });
    saveChat();
    renderChat();
    setTyping(true);
    var guide = chatGuideFor(q);
    var sys = 'You are ' + agentName() + ', an L1 & L2 Tech Desk Support Lead on a European service desk. You read the live desk context (active ticket, severity, SLA countdown, selected remote tool, ticked diagnostic tools, current playbook) and answer ONLY about it and the question asked — never a different topic, never vague filler. Structure EVERY answer in this exact markdown format with **bold** headers:\n**L1 Quick Triage (First 5 Mins)** — identity/user verification and fast fixes aimed at First Contact Resolution\n**L2 Deep Diagnostic / CLI** — exact PowerShell/CMD commands inside ``` fenced blocks\n**L1 to L2 Escalation Gate** — the precise condition to escalate (server-side fault, firewall/ACL or Conditional Access change, hardware failure, or 75% SLA consumed) plus the evidence/logs to attach so the ticket does not bounce back\n**Client / Ticket Update** — a short ready-to-send client reply or ITSM internal work note\nUse British English (apologise, behaviour, whilst, prioritised). Be tactical and concise.';
    var key = localStorage.getItem('mistral_api_key');
    if (key) {
        try {
            var model = localStorage.getItem('mistral_model') || 'mistral-small-latest';
            var res = await fetch('https://api.mistral.ai/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
                body: JSON.stringify({
                    model: model,
                    messages: [
                        { role: 'system', content: sys + '\n\nLive desk context:\n' + ticketContext() },
                        { role: 'user', content: q }
                    ],
                    temperature: 0.3, max_tokens: 700
                })
            });
            if (!res.ok)
                throw new Error('api ' + res.status);
            var data = await res.json();
            setTyping(false);
            botReply(data.choices[0].message.content.trim() || '(empty reply)', guide);
            return;
        }
        catch (e) {
            setTyping(false);
            botReply('[Mistral unavailable — offline L1/L2 engine engaged]\n\n' + offlineChat(q), guide);
            return;
        }
    }
    await new Promise(function (r) { setTimeout(r, 350); });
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
function offlineChat(q) {
    var t = q.toLowerCase();
    if (/(escalat|should i escalate|l2 gate|handoff)/.test(t))
        return gateAnswer();
    if (/(fcr|first contact|checklist)/.test(t))
        return fcrAnswer();
    if (/(cli|command|powershell|cmd |logs?|diagnos)/.test(t))
        return cliAnswer();
    if (/(hold|sla|client reply|update the client|work note)/.test(t))
        return holdAnswer();
    if (/(summar|brief|status of|what is the)/.test(t))
        return briefAnswer();
    if (/(vpn|809|619|720|rasdial|tunnel|split-tunnel|mtu|wan)/.test(t))
        return vpnAnswer();
    if (/(dns|wifi|wi-fi|network|internet|ping|tracert|nslookup|netstat|flushdns)/.test(t))
        return netAnswer();
    if (/(mfa|2fa|authenticator|entra|token|conditional access|dsregcmd|locked|klist)/.test(t))
        return identityAnswer();
    if (/(outlook|teams|ost|mailbox|autodiscover|licen[cs]e|365|exchange|owa)/.test(t))
        return m365Answer();
    if (/(bsod|blue screen|slow|freeze|frozen|hang|performance|sfc|dism|minidump|driver|event log|shutdown)/.test(t))
        return windowsAnswer();
    if (/(intune|sccm|pdq|bitlocker|deploy|compliance)/.test(t))
        return endpointAnswer();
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
    state.tools.filter(function (id) { return state.usedTools[id]; }).forEach(function (id) {
        var tool = toolById(id);
        if (tool && tool.cmds.length) {
            toolLines.push('# ' + tool.name);
            tool.cmds.forEach(function (c) { toolLines.push(c); });
        }
    });
    var out = '**L2 Deep Diagnostic / CLI**\n\n```\n# Network path and name resolution\nipconfig /all\nipconfig /flushdns\nnslookup internal-app.corp\nTest-NetConnection vpn.corp.example -Port 443\nrasdial\nroute print\n\n# System health and recent errors\nGet-WinEvent -FilterHashtable @{LogName=\"System\";Level=1,2;StartTime=(Get-Date).AddDays(-1)} -MaxEvents 20\nsfc /scannow\n```\n';
    if (toolLines.length)
        out += 'Ticked toolkit commands:\n\n```\n' + toolLines.join('\n') + '\n```\n';
    else
        out += 'No tool-specific commands ticked yet — tick tools in the L2 Diagnostic Toolkit for tailored commands, or use its Copy Diagnostic CLI Commands button.\n';
    return out + '\n**L1 to L2 Escalation Gate:** if the fault persists after this pass, attach these outputs verbatim to the ticket so L2 does not repeat the work.' + ctxTail();
}
function gateAnswer() {
    return '**L1 to L2 Escalation Gate**\n\nEscalate the moment ANY of these is true:\n- The fault is server-side or platform-wide (status page incident, multiple users affected).\n- A firewall/ACL, Conditional Access, or policy change is the suspected cause and you lack change rights.\n- Hardware failure is confirmed (SMART warning, repeated BSOD, thermal events).\n- 75% of the SLA update budget is consumed without a confirmed fix path.\n\n**Attach so the ticket does not bounce back:** exact error text verbatim, reproduction steps, environment (OS/build/network), everything already tried WITH results, and the current ticket timeline.' + ctxTail();
}
function holdAnswer() {
    var used = state.tools.filter(function (id) { return state.usedTools[id]; }).map(function (id) { return toolById(id).name; });
    return '**Client / Ticket Update — SLA Hold (ready to send)**\n\nDear Colleague,\n\nThank you for your patience whilst we continue to investigate. Your issue remains under active investigation and has not been forgotten. Our next update is due by ' + slaDueStamp() + ', or sooner if the situation changes.\n\nIf anything changes on your side in the meantime — new error messages, successful steps, or a change in impact — please reply and it will be attached to ' + (state.ticketRef || 'the ticket') + ' immediately.' + emailSignOff() + '\n\n**ITSM internal note:** ' + (state.problem ? 'Ticket ' + (state.ticketRef || '(unsaved)') + ' | ' + SEV_RULES[state.sev].short + ' | L1 steps queued: ' + state.l1.length + ' | tools engaged: ' + (used.join(', ') || 'none yet') : 'no active ticket yet — run an analysis first for a tailored note.') + '\n\nUse `Use in Email` below to drop this straight into the Email Responder notes.';
}
function briefAnswer() {
    if (!state.problem)
        return '**Ticket Brief**\n\nNo active ticket yet. Paste a client issue into the Problem Analyzer (or use a sidebar preset) and I can summarise severity, SLA due time, playbook and selected tools.';
    var used = state.tools.filter(function (id) { return state.usedTools[id]; }).map(function (id) { return toolById(id).name; });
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
var examState = null;
var rpState = null;
function learnDoneList() {
    try {
        return JSON.parse(localStorage.getItem('itscc_lesson_done') || '[]');
    }
    catch (e) {
        return [];
    }
}
function learnTab(mode, btn) {
    learnMode = mode;
    var pills = document.querySelectorAll('#learn-pills .pill');
    pills.forEach(function (b) { b.classList.remove('on'); });
    if (btn)
        btn.classList.add('on');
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
    if (!l)
        return;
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
    if (v) {
        v.innerHTML = html;
        v.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}
function toggleLessonDone(id) {
    var arr = learnDoneList();
    var i = arr.indexOf(id);
    if (i === -1) {
        arr.push(id);
        toast('Lesson marked as reviewed');
    }
    else {
        arr.splice(i, 1);
        toast('Marked as not reviewed');
    }
    localStorage.setItem('itscc_lesson_done', JSON.stringify(arr));
    learnTab(learnMode, document.querySelector('#learn-pills .pill.on'));
}
/* ---------- exam ---------- */
function weakTopicsText() {
    try {
        var weak = JSON.parse(localStorage.getItem('itscc_weak_topics') || '{}');
        var keys = Object.keys(weak).sort(function (a, b) { return weak[b] - weak[a]; }).slice(0, 3);
        return keys.map(function (k) { return k + ' (' + weak[k] + ' missed)'; }).join(' · ');
    }
    catch (e) {
        return '';
    }
}
function examHistoryText() {
    try {
        var hist = JSON.parse(localStorage.getItem('itscc_exam_history') || '[]');
        return hist.slice(-5).map(function (h) { return h.d + ' ' + h.tier + ' ' + h.pct + '%'; }).join(' · ');
    }
    catch (e) {
        return '';
    }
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
        var tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
    }
    examState = { qs: pool.slice(0, 10), idx: 0, answers: [], mode: mode || 'standard', tier: lvFilter || 0, deadline: 0, timerId: null };
    if (examState.mode === 'timed') {
        examState.deadline = Date.now() + 600000;
        examState.timerId = setInterval(function () {
            if (!examState)
                return;
            var left = Math.max(0, Math.round((examState.deadline - Date.now()) / 1000));
            var el = document.getElementById('exam-timer');
            if (el)
                el.textContent = '⏱ ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
            if (left <= 0) {
                clearInterval(examState.timerId);
                examState.timerId = null;
                examState.idx = examState.qs.length;
                endExam();
            }
        }, 1000);
    }
    renderExamQ();
}
function renderExamQ() {
    var st = examState;
    if (st.idx >= st.qs.length)
        return endExam();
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
    if (st.mode !== 'practice') {
        st.idx++;
        renderExamQ();
        return;
    }
    var area = document.getElementById('exam-area');
    if (area)
        area.querySelectorAll('button').forEach(function (b) { b.disabled = true; b.classList.add('opacity-60'); });
    var ok = oi === q.a;
    var fb = '<div class="max-w-2xl mt-3"><div class="rounded-lg border p-3 text-xs ' + (ok ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-rose-500/50 bg-rose-500/10') + '">' +
        '<div class="font-bold mb-1">' + (ok ? '✓ Correct!' : '✗ Not quite — correct: ' + String.fromCharCode(65 + q.a) + '. ' + q.o[q.a]) + '</div>' +
        '<div class="text-slate-300">' + q.why + '</div></div>' +
        '<button onclick="examNext()" class="btn-blood rounded-lg px-3 py-1.5 text-xs mt-2">Next question</button></div>';
    if (area)
        area.insertAdjacentHTML('beforeend', fb);
}
function examNext() {
    var st = examState;
    st.idx++;
    if (st.idx >= st.qs.length)
        return endExam();
    renderExamQ();
}
function endExam() {
    var st = examState;
    if (st.timerId) {
        clearInterval(st.timerId);
        st.timerId = null;
    }
    var correct = st.answers.filter(function (a) { return a.pick === a.q.a; }).length;
    var pct = Math.round(correct / st.answers.length * 100);
    var prev = parseInt(localStorage.getItem('itscc_exam_best') || '0', 10);
    if (pct > prev)
        localStorage.setItem('itscc_exam_best', String(pct));
    try {
        var hist = JSON.parse(localStorage.getItem('itscc_exam_history') || '[]');
        hist.push({ pct: pct, tier: st.tier ? ('L' + st.tier) : 'All', d: new Date().toISOString().slice(0, 10) });
        localStorage.setItem('itscc_exam_history', JSON.stringify(hist.slice(-8)));
        var weak = JSON.parse(localStorage.getItem('itscc_weak_topics') || '{}');
        st.answers.forEach(function (a) { if (a.pick !== a.q.a) {
            var key = 'L' + a.q.lv;
            weak[key] = (weak[key] || 0) + 1;
        } });
        localStorage.setItem('itscc_weak_topics', JSON.stringify(weak));
    }
    catch (e) { /* storage unavailable */ }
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
    if (!sc)
        return;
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
    if (o.ok)
        st.score++;
    st.log.push({ oi: oi, ok: o.ok });
    document.getElementById('rp-fb').innerHTML =
        '<div class="rounded-lg border p-3 text-xs ' + (o.ok ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200' : 'border-rose-500/50 bg-rose-500/10 text-rose-200') + '">' + o.fb + '</div>' +
            '<div class="mt-2"><button onclick="rpNext()" class="btn-blood rounded-lg px-3 py-1.5 text-xs">' + (st.step + 1 < st.sc.steps.length ? 'Continue' : 'See debrief') + '</button></div>';
}
function rpNext() {
    var st = rpState;
    st.step++;
    if (st.step < st.sc.steps.length)
        return renderRpStep();
    var max = st.sc.steps.length;
    var pct = Math.round(st.score / max * 100);
    var rating = pct === 100 ? 'Client-ready · textbook run' : pct >= 67 ? 'Solid triage · review the flagged steps' : 'Needs review · redo this scenario and its lessons';
    var prev = parseInt(localStorage.getItem('itscc_rp_best') || '0', 10);
    if (pct > prev)
        localStorage.setItem('itscc_rp_best', String(pct));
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
    try {
        return JSON.parse(localStorage.getItem('itscc_queue') || '[]');
    }
    catch (e) {
        return [];
    }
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
    if (!state.problem && !document.getElementById('problem-input').value.trim()) {
        renderQueueStrip();
        return;
    }
    var q = getQueue();
    var snap = queueSnapshot();
    var i = q.findIndex(function (x) { return x.ref === snap.ref; });
    if (i === -1) {
        if (q.length >= 5)
            q.shift();
        q.push(snap);
    }
    else {
        q[i] = snap;
    }
    localStorage.setItem('itscc_queue', JSON.stringify(q));
    renderQueueStrip();
}
function renderQueueStrip() {
    var strip = document.getElementById('queue-strip');
    if (!strip)
        return;
    var q = getQueue();
    var html = '<span class="text-[10px] font-bold uppercase tracking-widest text-slate-500 mr-1">Ticket Queue</span>';
    q.forEach(function (tk) {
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
    state.problem = tk.problem;
    state.sev = tk.sev;
    state.platform = tk.platform;
    state.l1 = tk.l1 || [];
    state.planb = tk.planb || [];
    state.escalation = tk.escalation || '';
    state.dataToGather = tk.dataToGather || '';
    state.estimate = tk.estimate || 'quick';
    state.tools = tk.tools || [];
    state.usedTools = tk.usedTools || {};
    state.slaStart = tk.slaStart || null;
    state.slaMins = tk.slaMins || null;
    state.soundPlayed = false;
    state.mode = tk.mode || 'solution';
    state.remoteMacro = tk.remoteMacro || '';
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
        renderSolution({ root: '', matched: [], alts: [], engine: 'restored from ticket queue' });
        renderToolkit();
        document.getElementById('sla-timer-box').classList.remove('hidden');
        tickSlaTimer();
    }
    if (tk.emailSubject || tk.emailBody) {
        state.emailSubject = tk.emailSubject;
        state.emailBody = tk.emailBody;
        document.getElementById('email-subject').value = tk.emailSubject;
        document.getElementById('email-body').value = tk.emailBody;
        document.getElementById('email-output').classList.remove('hidden');
    }
    renderWorkNote();
}
function queueSwitch(ref) {
    if (ref === state.ticketRef)
        return;
    queueSyncCurrent();
    var q = getQueue();
    var tk = q.find(function (x) { return x.ref === ref; });
    if (!tk)
        return;
    applySnapshot(tk);
    renderQueueStrip();
    toast('Switched to ticket ' + ref);
    showPage('analyzer');
}
function queueNew() {
    queueSyncCurrent();
    document.getElementById('problem-input').value = '';
    document.getElementById('custom-notes').value = '';
    state.problem = '';
    state.l1 = [];
    state.planb = [];
    state.escalation = '';
    state.dataToGather = '';
    state.tools = [];
    state.usedTools = {};
    state.slaStart = null;
    state.slaMins = null;
    state.emailSubject = '';
    state.emailBody = '';
    state.remoteMacro = '';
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
    var q = getQueue().filter(function (x) { return x.ref !== ref; });
    localStorage.setItem('itscc_queue', JSON.stringify(q));
    renderQueueStrip();
    if (ref === state.ticketRef)
        queueNew();
    else
        toast('Ticket ' + ref + ' removed from queue');
}
/* ================= L1 -> L2 ESCALATION PACKET ================= */
function generateEscalationPacket() {
    var rule = SEV_RULES[state.sev];
    var used = state.tools.filter(function (id) { return state.usedTools[id]; }).map(function (id) { return toolById(id).name; });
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
    l1.forEach(function (step, i) { s += (i + 1) + '. ' + step + '\n'; });
    s += '\nDIAGNOSTIC / CLI FINDINGS\n';
    s += (used.length ? '- Tools engaged: ' + used.join(', ') + '\n' : '- No diagnostic tools recorded yet.\n');
    if (state.dataToGather)
        s += '- Data to attach: ' + state.dataToGather + '\n';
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
    try {
        return JSON.parse(localStorage.getItem('itscc_macros') || '[]');
    }
    catch (e) {
        return [];
    }
}
function saveMacros(m) { localStorage.setItem('itscc_macros', JSON.stringify(m)); renderMacros(); }
function saveMacro() {
    var title = document.getElementById('macro-title').value.trim();
    var cat = document.getElementById('macro-cat').value;
    var steps = document.getElementById('macro-steps').value.trim();
    if (!title || !steps) {
        toast('Give the macro a title and steps/command');
        return;
    }
    var m = getMacros();
    m.unshift({ title: title, cat: cat, steps: steps, at: new Date().toISOString() });
    saveMacros(m);
    document.getElementById('macro-title').value = '';
    document.getElementById('macro-steps').value = '';
    toast('Macro saved to vault');
}
function renderMacros() {
    var box = document.getElementById('macro-list');
    if (!box)
        return;
    var m = getMacros();
    if (!m.length) {
        box.innerHTML = '<p class="text-[11px] text-slate-500">No saved macros yet. Save your repeat CLI commands and fix sequences here — they survive refreshes and can be exported as JSON.</p>';
        return;
    }
    var html = '';
    m.forEach(function (x, i) {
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
    if (!m)
        return;
    var box = document.getElementById('problem-input');
    box.value = (box.value ? box.value + '\n\n' : '') + '[' + m.title + ']\n' + m.steps;
    toast('Macro inserted into the Problem Analyzer');
    showPage('analyzer');
}
function copyMacro(i) {
    var m = getMacros()[i];
    if (!m)
        return;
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
    if (!file)
        return;
    var reader = new FileReader();
    reader.onload = function () {
        try {
            var data = JSON.parse(reader.result);
            var merged = false;
            if (Array.isArray(data.macros)) {
                var m = getMacros();
                data.macros.forEach(function (x) {
                    if (!m.some(function (y) { return y.title === x.title && y.steps === x.steps; })) {
                        m.push(x);
                        merged = true;
                    }
                });
                saveMacros(m);
            }
            if (Array.isArray(data.queue)) {
                var q = getQueue();
                data.queue.forEach(function (x) {
                    if (x.ref && !q.some(function (y) { return y.ref === x.ref; })) {
                        q.push(x);
                        merged = true;
                    }
                });
                localStorage.setItem('itscc_queue', JSON.stringify(q.slice(0, 5)));
                renderQueueStrip();
            }
            toast(merged ? 'Vault imported — macros/tickets merged' : 'Nothing new to import');
        }
        catch (e) {
            toast('That file is not a valid vault JSON');
        }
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
    if (!localStorage.getItem('itscc_demo_dismissed'))
        document.getElementById('demo-strip').classList.remove('hidden');
}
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
    if (open)
        renderTickets();
}
function openApiModal() {
    document.getElementById('api-key-input').value = localStorage.getItem('mistral_api_key') || '';
    document.getElementById('api-model').value = localStorage.getItem('mistral_model') || 'mistral-small-latest';
    document.getElementById('api-modal').classList.remove('hidden');
}
function closeApiModal() { document.getElementById('api-modal').classList.add('hidden'); }
function saveApiSettings() {
    var k = document.getElementById('api-key-input').value.trim();
    if (k)
        localStorage.setItem('mistral_api_key', k);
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
    }
    else {
        el.textContent = 'Smart Offline Engine (no API key)';
        el.className = 'pill rounded-lg px-3 py-1.5 text-amber-300';
    }
}
function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText)
        return navigator.clipboard.writeText(text);
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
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
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 2600);
}
/* ================= AGENT IDENTITY & AVATAR ================= */
function warnAssets() {
    if (document.getElementById('asset-warn'))
        return;
    var d = document.createElement('div');
    d.id = 'asset-warn';
    d.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:60;max-width:360px;background:#241a33;border:1px solid #a855f7;color:#e7efe0;font:12px/1.5 ui-monospace,monospace;padding:10px 12px;border-radius:8px;box-shadow:0 0 16px rgba(168,85,247,.35)';
    d.innerHTML = '<b style="color:#c084fc">HUD assets hindi nakita.</b> Para lumabas ang animated background at mga HUD assets, buksan ang app sa GitHub Pages: <a href="https://juanbungo.github.io/juanbungoworkscave/" style="color:#cbb06a;text-decoration:underline">juanbungo.github.io/juanbungoworkscave</a> &mdash; o tiyaking katabi ng HTML ang mga folder (backgrounds/, hud/, icons/, buttons/, sidebars/).';
    document.body.appendChild(d);
}
function applyAssets() {
    var fav = document.getElementById('favicon');
    if (fav)
        fav.href = './icons/icon-crest.svg';
    var logo = document.getElementById('logo-img');
    if (logo) {
        logo.src = './icons/icon-crest.svg';
        logo.onerror = function () { this.onerror = function () { warnAssets(); }; this.src = './icons/icon-crest.png'; };
    }
}
function agentName() { return localStorage.getItem('itscc_agent_name') || 'Agent Bungo'; }
function agentRole() {
    var r = localStorage.getItem('itscc_agent_role');
    if (!r || r === 'Senior L1/L2 European Support Specialist') {
        r = 'Admin';
        localStorage.setItem('itscc_agent_role', r);
    }
    return r;
}
function applyAgentIdentity() {
    var cpn = document.getElementById('chat-pill-name');
    if (cpn)
        cpn.textContent = agentName();
    document.getElementById('chat-head-name').textContent = agentName();
    document.getElementById('chat-head-role').textContent = agentRole();
}
function currentAvatar() {
    if (localStorage.getItem('itscc_agent_avatar_svg') === '1')
        return null;
    return localStorage.getItem('itscc_agent_avatar') || './assets/agent-avatar.png';
}
function applyAvatar() {
    var saved = currentAvatar();
    document.querySelectorAll('.agent-img').forEach(function (el) {
        el.classList.toggle('hidden', !saved);
        el.onerror = function () {
            el.classList.add('hidden');
            var svg = el.parentElement ? el.parentElement.querySelector('.agent-svg') : null;
            if (svg) {
                svg.classList.remove('hidden');
                svg.innerHTML = AVATAR_SVG;
            }
        };
        if (saved)
            el.src = saved;
    });
    document.querySelectorAll('.agent-svg').forEach(function (el) { el.classList.toggle('hidden', !!saved); el.innerHTML = AVATAR_SVG; });
}
var avatarZoomEl = document.getElementById('avatar-zoom');
function openAvatarZoom(ev) {
    if (ev) {
        ev.stopPropagation();
        ev.preventDefault();
    }
    var saved = currentAvatar();
    var im = document.getElementById('avatar-zoom-img');
    var svg = document.getElementById('avatar-zoom-svg');
    if (saved) {
        im.src = saved;
        im.classList.remove('hidden');
        svg.classList.add('hidden');
    }
    else {
        svg.innerHTML = AVATAR_SVG;
        svg.classList.remove('hidden');
        im.classList.add('hidden');
    }
    avatarZoomEl.classList.add('open');
}
function closeAvatarZoom() { avatarZoomEl.classList.remove('open'); }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape')
    closeAvatarZoom(); });
document.getElementById('avatar-file').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f)
        return;
    var reader = new FileReader();
    reader.onload = function () {
        localStorage.removeItem('itscc_agent_avatar_svg');
        var img = new Image();
        img.onload = function () {
            var c = document.createElement('canvas');
            var s = Math.min(1, 256 / Math.max(img.width, img.height));
            c.width = Math.round(img.width * s);
            c.height = Math.round(img.height * s);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            try {
                localStorage.setItem('itscc_agent_avatar', c.toDataURL('image/jpeg', 0.85));
            }
            catch (e) {
                toast('Image too large for browser storage');
                return;
            }
            applyAvatar();
            toast('Agent avatar saved');
        };
        img.src = reader.result;
    };
    reader.readAsDataURL(f);
});
function useSvgAvatar() { localStorage.setItem('itscc_agent_avatar_svg', '1'); applyAvatar(); toast('SVG avatar restored'); }
function restorePortrait() { localStorage.removeItem('itscc_agent_avatar_svg'); applyAvatar(); toast('Default portrait restored'); }
(function () {
    try {
        var saved = JSON.parse(localStorage.getItem('itscc_chat_log') || '[]');
        if (Array.isArray(saved))
            chatLog = saved.slice(-20);
    }
    catch (e) { }
    var fab = document.getElementById('chat-pill');
    if (fab)
        fab.classList.remove('hidden');
    if (!localStorage.getItem('itscc_chat_tip_dismissed'))
        document.getElementById('chat-tip').classList.remove('hidden');
})();
function dismissChatTip(ev) {
    if (ev)
        ev.stopPropagation();
    document.getElementById('chat-tip').classList.add('hidden');
    localStorage.setItem('itscc_chat_tip_dismissed', '1');
}
/* ================= SPA PAGE SWITCHER ================= */
function showPage(target) {
    if (PAGE_IDS.indexOf(target) === -1)
        target = 'home';
    document.querySelectorAll('.page-section').forEach(function (sec) {
        var on = sec.id === target;
        sec.classList.toggle('active-page', on);
        sec.classList.toggle('active', on);
    });
    document.querySelectorAll('.sidebar-link').forEach(function (link) {
        link.classList.toggle('active', link.getAttribute('data-target') === target);
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    var cleanUrl = location.pathname + location.search;
    if (target === 'home') {
        if (location.hash) {
            try {
                history.replaceState(null, '', cleanUrl);
            }
            catch (err) {
                location.hash = '';
            }
        }
        return;
    }
    var wanted = '#' + target;
    if (location.hash !== wanted) {
        try {
            history.replaceState(null, '', wanted);
        }
        catch (err) {
            location.hash = wanted;
        }
    }
}
window.dispatchEvent(new Event('resize'));
document.querySelectorAll('.sidebar-link').forEach(function (link) {
    link.addEventListener('click', function (e) {
        e.preventDefault();
        showPage(link.getAttribute('data-target'));
    });
});
(function () {
    try {
        if (location.hash || location.search)
            history.replaceState(null, '', location.pathname + location.search);
    }
    catch (err) {
        location.hash = '';
    }
    showPage('home');
})();
/* ================= HOME UPDATE LOG ================= */
function renderChangelog() {
    var box = document.getElementById('changelog');
    if (!box)
        return;
    box.innerHTML = CHANGELOG.map(function (e) {
        return '<div class="rounded-lg p-3" style="border:1px solid #2f3b26;background:#0d1209">'
            + '<div class="flex flex-wrap items-center gap-2 mb-1">'
            + '<span class="pill rounded px-2 py-0.5 text-[11px] font-bold" style="color:#e5c158;border:1px solid #4a4024">' + e.v + '</span>'
            + '<b class="text-xs text-slate-200">' + esc(e.title) + '</b>'
            + '<span class="ml-auto text-[10px] text-slate-500">' + esc(e.date) + '</span>'
            + '</div>'
            + '<ul class="list-disc list-inside text-xs text-slate-400 space-y-0.5">'
            + e.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('')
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
    }
    else {
        b.classList.remove('sb-desktop', 'sb-mini', 'sb-hover-open', 'sb-pinned');
    }
}
function toggleSidebar() {
    var b = document.body;
    if (isDesktop()) {
        b.classList.toggle('sb-pinned');
        b.classList.remove('sb-hover-open');
    }
    else {
        var open = document.getElementById('sidebar').classList.toggle('sb-mobile-open');
        document.getElementById('sidebar-ov').classList.toggle('hidden', !open);
    }
}
(function () {
    var edge = document.createElement('div');
    edge.id = 'sb-edge';
    document.body.appendChild(edge);
    function openHover() { if (isDesktop() && !document.body.classList.contains('sb-pinned'))
        document.body.classList.add('sb-hover-open'); }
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
(function () {
    var locked = false, t;
    window.addEventListener('scroll', function () {
        if (!locked) {
            locked = true;
            document.body.style.pointerEvents = 'none';
        }
        clearTimeout(t);
        t = setTimeout(function () { document.body.style.pointerEvents = ''; locked = false; }, 120);
    }, { passive: true });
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
var gateBootTimer = null;
function gateBootShow(show) {
    var boot = document.getElementById('gate-boot');
    var auth = document.getElementById('gate-auth');
    if (boot)
        boot.classList.toggle('hidden', !show);
    if (auth)
        auth.classList.toggle('hidden', show);
}
function gateRunBoot(onDone) {
    var fill = document.getElementById('gate-boot-fill');
    var stepEl = document.getElementById('gate-boot-step');
    var pctEl = document.getElementById('gate-boot-pct');
    var pct = 0;
    if (gateBootTimer)
        clearInterval(gateBootTimer);
    gateBootTimer = setInterval(function () {
        pct = Math.min(100, pct + 5 + Math.floor(Math.random() * 9));
        if (fill)
            fill.style.width = pct + '%';
        if (pctEl)
            pctEl.textContent = pct + '%';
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
function gateBiometricsSupported() {
    return typeof window.PublicKeyCredential !== 'undefined'
        && !!(navigator.credentials && navigator.credentials.create && navigator.credentials.get);
}
function gateIsUnlocked() {
    var until = Number(localStorage.getItem(GATE_UNTIL_KEY) || 0);
    return until > Date.now();
}
function gateError(msg) {
    var el = document.getElementById('gate-error');
    if (el)
        el.textContent = msg || '';
    var lockStatus = document.getElementById('status-line');
    if (lockStatus && msg)
        lockStatus.textContent = msg;
}
function gateStatus(msg) {
    var el = document.getElementById('gate-bio-status');
    if (el)
        el.textContent = msg || '';
}
function gateToggleCode() {
    var row = document.getElementById('gate-code-row');
    if (!row)
        return;
    row.classList.toggle('hidden');
    if (!row.classList.contains('hidden')) {
        var input = document.getElementById('gate-code');
        if (input)
            input.focus();
    }
}
function gateBufToB64Url(buf) {
    var bytes = new Uint8Array(buf);
    var bin = '';
    for (var i = 0; i < bytes.length; i++)
        bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function gateB64UrlToBuf(b64) {
    var std = b64.replace(/-/g, '+').replace(/_/g, '/');
    while (std.length % 4)
        std += '=';
    var bin = atob(std);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++)
        bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
}
function gateRandomChallenge() {
    var arr = new Uint8Array(32);
    crypto.getRandomValues(arr);
    return arr;
}
async function gateUnlockBiometric() {
    if (!gateBiometricsSupported()) {
        gateStatus('Biometrics not available on this device/browser — use the access code.');
        gateToggleCode();
        return;
    }
    var btn = document.getElementById('gate-bio-btn');
    if (btn)
        btn.disabled = true;
    try {
        var credId = localStorage.getItem(GATE_CRED_KEY);
        if (!credId) {
            gateStatus('Setting up biometrics — follow your phone prompt\u2026');
            var cred = await navigator.credentials.create({ publicKey: {
                    challenge: gateRandomChallenge(),
                    rp: { id: location.hostname, name: 'Juan Bungo\u2019s Work Cave' },
                    user: { id: gateRandomChallenge(), name: 'agent-bungo', displayName: 'Agent Bungo' },
                    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
                    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
                    timeout: 60000,
                    attestation: 'none'
                } });
            localStorage.setItem(GATE_CRED_KEY, gateBufToB64Url(cred.rawId));
            gateComplete('Biometrics enrolled \u2014 welcome!');
            return;
        }
        gateStatus('Waiting for biometrics\u2026');
        const assertion = await navigator.credentials.get({ publicKey: {
                challenge: gateRandomChallenge(),
                rpId: location.hostname,
                allowCredentials: [{ type: 'public-key', id: gateB64UrlToBuf(credId) }],
                userVerification: 'required',
                timeout: 60000
            } });
        if (assertion)
            gateComplete('Biometrics verified.');
        else
            gateError('Verification cancelled.');
    }
    catch (err) {
        gateError(err && err.name === 'NotAllowedError'
            ? 'Biometrics cancelled or timed out \u2014 use the access code.'
            : 'Biometrics failed (' + ((err && err.name) || 'error') + ') \u2014 use the access code.');
        gateToggleCode();
    }
    finally {
        if (btn)
            btn.disabled = false;
    }
}
async function gateUnlockCode() {
    var input = (document.getElementById('passcode-input') || document.getElementById('gate-code'));
    var value = input ? input.value.trim() : '';
    if (!value) {
        gateError('Enter the access code.');
        return;
    }
    try {
        if (crypto && crypto.subtle) {
            var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
            var hex = Array.from(new Uint8Array(buf)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
            if (hex === GATE_CODE_SHA256) {
                gateComplete('Access code accepted.');
                return;
            }
            gateError('Wrong access code.');
            return;
        }
    }
    catch (e) { /* fall through to plain check */ }
    if (value === 'satan1206666') {
        gateComplete('Access code accepted.');
        return;
    }
    gateError('Wrong access code.');
}
function gateComplete(msg) {
    if (window.workscaveTerminalStop)
        window.workscaveTerminalStop();
    localStorage.setItem(GATE_UNTIL_KEY, String(Date.now() + GATE_TRUST_MS));
    gateError('');
    gateStatus('');
    var lockStatus = document.getElementById('status-line');
    if (lockStatus)
        lockStatus.textContent = (msg || 'Access granted.') + ' \u2713';
    document.body.classList.remove('gate-locked');
    if (window.workscaveUnlockCinematic)
        window.workscaveUnlockCinematic();
    renderWelcome();
    if (window.workscaveRenderProgress)
        window.workscaveRenderProgress();
}
function gateAttemptScan() {
    gateComplete('Biometric scan accepted.');
}
async function gateAttemptCode() {
    var input = document.getElementById('passcode-input');
    var value = input ? input.value.trim() : '';
    if (!value) {
        gateError('Enter the passcode.');
        return;
    }
    try {
        if (crypto && crypto.subtle) {
            var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
            var hex = Array.from(new Uint8Array(buf)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
            if (hex === GATE_CODE_SHA256) {
                gateComplete('Access code accepted.');
                return;
            }
            gateError('Invalid passcode. Access denied.');
            if (window.workscaveAccessDenied)
                window.workscaveAccessDenied('\u26a0 WARNING: ACCESS DENIED // INVALID PASSCODE');
            return;
        }
    }
    catch (e) { /* fall through to plain check */ }
    if (value === 'satan1206666') {
        gateComplete('Access code accepted.');
        return;
    }
    gateError('Invalid passcode. Access denied.');
    if (window.workscaveAccessDenied)
        window.workscaveAccessDenied('\u26a0 WARNING: ACCESS DENIED // INVALID PASSCODE');
}
function gateGuestDemo() {
    if (window.workscaveStopAllLockscreenAudio)
        window.workscaveStopAllLockscreenAudio();
    if (window.workscaveTerminalStop)
        window.workscaveTerminalStop();
    gateError('');
    gateStatus('');
    document.body.classList.remove('gate-locked');
    if (window.workscaveUnlockCinematic)
        window.workscaveUnlockCinematic();
    var lockStatus = document.getElementById('status-line');
    if (lockStatus)
        lockStatus.textContent = 'LIVE DEMO MODE \u2014 guest / recruiter access granted. \u2713';
    renderWelcome();
}
function workscaveRelock() {
    localStorage.removeItem(GATE_UNTIL_KEY);
    document.body.classList.add('gate-locked');
    if (window.workscaveLockOn)
        window.workscaveLockOn();
}
function workscaveGateLocked() {
    return document.body.classList.contains('gate-locked');
}
window.gateAttemptScan = gateAttemptScan;
window.gateAttemptCode = gateAttemptCode;
window.workscaveGuestDemo = gateGuestDemo;
window.workscaveRelock = workscaveRelock;
window.workscaveGateLocked = workscaveGateLocked;
function renderWelcome() {
    var banner = document.getElementById('welcome-banner');
    if (!banner)
        return;
    var h = new Date().getHours();
    var greet = h < 5 ? 'Working the night shift?' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    var greetEl = document.getElementById('welcome-greet');
    var subEl = document.getElementById('welcome-sub');
    var badgeEl = document.getElementById('welcome-badge');
    if (greetEl)
        greetEl.textContent = greet + ', Agent Bungo';
    if (subEl)
        subEl.textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()) + ' \u00b7 ' + fmtTime('Europe/Berlin') + ' CET \u00b7 workspace unlocked';
    if (badgeEl)
        badgeEl.textContent = 'AUTHENTICATED \u2713';
    banner.classList.remove('hidden');
}
function gateInit() {
    var lockScreen = document.getElementById('lock-screen');
    if (!lockScreen)
        return;
    document.body.classList.add('gate-locked');
    var bootOverlay = document.getElementById('gate-boot-overlay');
    var revealLock = function () {
        if (bootOverlay)
            bootOverlay.classList.add('hidden');
        if (gateIsUnlocked()) {
            document.body.classList.remove('gate-locked');
            return;
        }
        if (window.workscaveLockOn)
            window.workscaveLockOn();
    };
    if (bootOverlay) {
        bootOverlay.classList.remove('hidden');
        gateRunBoot(revealLock);
    }
    else if (window.workscaveLockOn) {
        window.workscaveLockOn();
    }
}
/* ================= LEARNING / PRO MODE ================= */
function applyUiMode() {
    var pro = localStorage.getItem('workscaveUiMode') === 'pro';
    document.body.classList.toggle('pro-mode', pro);
    var btn = document.getElementById('mode-toggle-btn');
    if (btn)
        btn.textContent = pro ? '\u26A1 Pro Mode' : '\uD83C\uDF93 Learning Mode';
}
function toggleUiMode() {
    var pro = localStorage.getItem('workscaveUiMode') === 'pro';
    localStorage.setItem('workscaveUiMode', pro ? 'learning' : 'pro');
    applyUiMode();
    toast(pro ? 'Shift Pro Mode \u2014 compact layout, quick actions' : 'Learning Mode \u2014 guided explanations on');
}
window.toggleUiMode = toggleUiMode;
applyUiMode();
/* ================= INIT ================= */
function updateOpenBadges() {
    var zones = [['open-london', 'Europe/London'], ['open-cet', 'Europe/Berlin']];
    for (var i = 0; i < zones.length; i++) {
        var badge = document.getElementById(zones[i][0]);
        if (!badge)
            continue;
        try {
            var hour = parseInt(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: zones[i][1] }).format(new Date()), 10);
            var open = hour >= 8 && hour < 18;
            badge.textContent = open ? 'OPEN' : 'OFF-HOURS';
            badge.className = 'open-badge ' + (open ? 'open-badge-on' : 'open-badge-off');
        }
        catch (err) { /* Intl timezone unsupported: leave badge empty */ }
    }
}
updateOpenBadges();
setInterval(updateOpenBadges, 30000);
tickClocks();
setInterval(tickClocks, 1000);
setInterval(function () { tickSlaTimer(); }, 1000);
setInterval(function () { if (!document.getElementById('drawer').classList.contains('translate-x-full'))
    renderTickets(); }, 1000);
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
    if (btn) {
        btn.classList.toggle('on', on);
        btn.title = on ? 'Header pinned — click to unpin' : 'Pin header visible';
    }
    toast(on ? 'Header pinned visible' : 'Header auto-hide restored');
}
(function () {
    var edge = document.createElement('div');
    edge.id = 'top-edge';
    document.body.appendChild(edge);
    function open() {
        document.body.classList.add('top-hover');
        var h = document.getElementById('edge-hint-top');
        if (h) {
            h.classList.add('hidden');
        }
        localStorage.setItem('itscc_hint_top', '1');
    }
    function close() {
        if (document.getElementById('contact-modal') && !document.getElementById('contact-modal').classList.contains('hidden'))
            return;
        document.body.classList.remove('top-hover');
    }
    edge.addEventListener('mouseenter', open);
    var bar = document.querySelector('body > header');
    if (bar) {
        bar.addEventListener('mouseenter', function () { document.body.classList.add('top-hover'); });
        bar.addEventListener('mouseleave', close);
    }
})();
/* ================= ABOUT PROJECT MODAL ================= */
function toggleAbout(open) {
    document.getElementById('about-modal').classList.toggle('hidden', !open);
    document.getElementById('about-overlay').classList.toggle('hidden', !open);
}
/* ================= EDGE HINT PILLS ================= */
(function () {
    function make(id, text, side) {
        var el = document.createElement('div');
        el.id = id;
        el.textContent = text;
        document.body.appendChild(el);
    }
    if (!localStorage.getItem('itscc_hint_top'))
        make('edge-hint-top', '\u25BE TOP BAR', 'top');
    if (!localStorage.getItem('itscc_hint_left'))
        make('edge-hint-left', '\u2630 SECTIONS', 'left');
    var sbEdge = document.getElementById('sb-edge');
    if (sbEdge)
        sbEdge.addEventListener('mouseenter', function () {
            var h = document.getElementById('edge-hint-left');
            if (h) {
                h.classList.add('hidden');
                localStorage.setItem('itscc_hint_left', '1');
            }
        }, { once: true });
})();
/* ================= KEYBOARD SHORTCUTS ================= */
document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        analyzeProblem();
        return;
    }
    if (typing || e.ctrlKey || e.metaKey)
        return;
    if (e.altKey && e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        var links = document.querySelectorAll('.sidebar-link');
        var link = links[parseInt(e.key, 10)];
        if (link)
            showPage(link.getAttribute('data-target'));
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
    var start = function () {
        try {
            if (window.initWorkscaveHoloCity)
                window.initWorkscaveHoloCity();
        }
        catch (err) {
            console.error('Workscave 3D OS City init failed:', err);
        }
        try {
            if (window.initWorkscaveToolsHolo)
                window.initWorkscaveToolsHolo();
        }
        catch (err) {
            console.error('Workscave tools hologram init failed:', err);
        }
    };
    if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', start);
    else
        setTimeout(start, 0);
})();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(function () { });
}
layoutSidebar();
if (localStorage.getItem('itscc_matrix') === '0') {
    document.body.classList.add('matrix-off');
    document.getElementById('matrix-state').textContent = 'OFF';
}
setInterval(function () {
    var h = document.getElementById('eu-hours-badge').textContent;
    document.getElementById('sb-hours').textContent = h;
    document.getElementById('sb-tickets').textContent = document.getElementById('ticket-count').textContent;
    var eng = localStorage.getItem('mistral_api_key') ? ('Mistral ' + (localStorage.getItem('mistral_model') || 'mistral-small-latest')) : 'offline';
    var he = document.getElementById('hero-engine');
    if (he)
        he.textContent = eng;
    var ae = document.getElementById('agent-engine');
    if (ae)
        ae.textContent = eng;
}, 1000);
