/**
 * Juan Bungo's Workscave v4 — Interactive Programs & IT Tools Hologram Dataset
 * Orbiting around the 3D Hologram Girl holding her smartphone.
 */
window.WORKSCAVE_TOOLS_NODES = [
  {
    id: 'tool-ai',
    name: 'AI Copilots & Voice Suite',
    shortLabel: 'AI TOOLS',
    category: 'AI ENGINEERING & AUTOMATION',
    stack: 'Gemini · Mistral AI · Claude · ElevenLabs',
    accent: '#a855f7',
    icon: 'assets/holograms/tool-ai.svg',
    angleDeg: -10,
    radiusX: 190,
    radiusY: 118,
    sampleTicket: 'AI prompt workflow automation and formal EU client email responder',
    summary: 'Pampabilis ng coding, troubleshooting analysis, voice generation, at documentation para sa mga modern IT engineers at indie devs.',
    uses: [
      'Rapid prototyping ng web apps, TypeScript engines, at HTML/CSS/JS UI gamit ang Mistral AI, Gemini, at Claude.',
      'Pagbuo ng malinis na formal EU/UK client responses, internal ITSM work-notes, at troubleshooting playbooks.',
      'Custom realistic voiceovers at pronunciation audio gamit ang ElevenLabs para sa PWAs at YouTube Shorts.'
    ],
    shortcuts: [
      'Prompt Rule: Define Role + Strict Constraints + Exact Output Format',
      'QA Loop: Inspect Console/DevTools errors & paste exact stack trace',
      'Always verify client-side security (no hardcoded real secrets)'
    ],
    metrics: { 'Speed Boost': 98, 'Daily Usage': 96, 'Ease of Use': 92, 'Enterprise Value': 95 }
  },
  {
    id: 'tool-vscode',
    name: 'VS Code & GitHub Pages',
    shortLabel: 'VS CODE / GIT',
    category: 'DEVELOPMENT & DEPLOYMENT',
    stack: 'Visual Studio Code · Git · GitHub Actions · TypeScript',
    accent: '#38bdf8',
    icon: 'assets/holograms/tool-vscode.svg',
    angleDeg: 35,
    radiusX: 210,
    radiusY: 132,
    sampleTicket: 'GitHub Pages deployment CSS layout alignment issue in Chrome DevTools',
    summary: 'Standard code editor at free cloud hosting workflow para gumawa, mag-debug, at mag-publish ng web apps at PWAs.',
    uses: [
      'Live editing ng HTML, CSS, JavaScript, TypeScript, Python, at C++ na may IntelliSense at Git diff view.',
      'Free zero-server deployment ng portfolio tools at web games via GitHub Pages (`username.github.io/repo`).',
      'Version control: safe branching, rollback ng broken commits, at automated CI/CD builds via GitHub Actions.'
    ],
    shortcuts: [
      'Ctrl + Shift + P — Open Command Palette (All VS Code actions)',
      'git status && git add . && git commit -m "update" && git push',
      'F12 / Ctrl + Shift + I — Chrome DevTools live CSS & mobile testing'
    ],
    metrics: { 'Speed Boost': 95, 'Daily Usage': 98, 'Ease of Use': 88, 'Enterprise Value': 99 }
  },
  {
    id: 'tool-terminal',
    name: 'PowerShell, CMD & Linux Bash',
    shortLabel: 'POWERSHELL',
    category: 'SYSTEM CLI & DIAGNOSTICS',
    stack: 'PowerShell 7 · Windows CMD · Zsh / Bash · SSH',
    accent: '#3ddc84',
    icon: 'assets/holograms/tool-terminal.svg',
    angleDeg: 80,
    radiusX: 200,
    radiusY: 128,
    sampleTicket: 'Windows PC DNS flush ipconfig and PowerShell Print Spooler restart',
    summary: 'Pinakamabilis na paraan para ayusin ang network, services, Active Directory, at OS corruption nang hindi naghahanap sa Control Panel.',
    uses: [
      'Instant network diagnostics (`ipconfig`, `ping`, `tracert`, `nslookup`, `netsh winsock reset`).',
      'One-line service fixes (`Restart-Service Spooler`, `sfc /scannow`, `gpupdate /force`, `systemctl restart`).',
      'Automated bulk tasks: pag-check ng 50+ PCs, disk space alerts, at pag-export ng CSV audit logs.'
    ],
    shortcuts: [
      'Win + X then A — Open Administrator PowerShell / Terminal',
      'Get-EventLog -LogName System -Newest 15 — Quick error audit',
      'sudo journalctl -xe — Inspect Linux service failures immediately'
    ],
    metrics: { 'Speed Boost': 97, 'Daily Usage': 94, 'Ease of Use': 74, 'Enterprise Value': 99 }
  },
  {
    id: 'tool-itsm',
    name: 'ServiceNow, Jira & Zendesk',
    shortLabel: 'ITSM DESK',
    category: 'L1 / L2 TICKETING & SLA OPS',
    stack: 'ServiceNow · Jira Service Management · Zendesk · Freshservice',
    accent: '#22d3ee',
    icon: 'assets/holograms/tool-itsm.svg',
    angleDeg: 130,
    radiusX: 205,
    radiusY: 126,
    sampleTicket: 'SLA 75 percent escalation internal ITSM work-note for European client ticket',
    summary: 'Command center ng bawat remote L1/L2 IT Support Specialist para sa ticket prioritization, SLA compliance, at clean L2 escalations.',
    uses: [
      'Categorize P1–P4 incidents, track 75% SLA warning thresholds, at iwasan ang breach penalties sa EU clients.',
      'Log structured Internal Work-Notes (Scope, Steps Taken, Logs Attached, Workaround) bago mag-escalate sa L2.',
      'Build reusable Knowledge Base (KB) articles at formal email macros para bumilis ang First Contact Resolution (FCR).'
    ],
    shortcuts: [
      'Work-Note Formula: [Issue] -> [Verification] -> [L1 Actions] -> [Logs/Next Step]',
      'Escalate BEFORE 75% SLA elapsed if admin rights / L2 access is needed',
      'Always verify user identity before resetting passwords or MFA'
    ],
    metrics: { 'Speed Boost': 90, 'Daily Usage': 99, 'Ease of Use': 86, 'Enterprise Value': 98 }
  },
  {
    id: 'tool-mdm',
    name: 'Active Directory, Intune & Jamf',
    shortLabel: 'AD / MDM',
    category: 'IDENTITY & FLEET MANAGEMENT',
    stack: 'Active Directory · Microsoft Entra ID · Intune · Jamf Pro',
    accent: '#60a5fa',
    icon: 'assets/holograms/tool-mdm.svg',
    angleDeg: 175,
    radiusX: 195,
    radiusY: 122,
    sampleTicket: 'User account locked out in Active Directory Event ID 4740 MFA and Jamf Keychain',
    summary: 'Centralized tools para i-manage ang libo-libong corporate Windows PCs, MacBooks, iPhones, at Android work profiles.',
    uses: [
      'Account unlocks, password/MFA resets, security group permissions, at pag-trace ng Event ID 4740 lockouts.',
      'Remote software push, Wi-Fi/VPN certificate deployment, at BitLocker/FileVault recovery key retrieval.',
      'Zero-touch onboarding ng bagong laptops at instant remote wipe kung manakaw ang company device.'
    ],
    shortcuts: [
      'ADUC (dsa.msc) — Active Directory Users & Computers console',
      'Entra Sign-in Logs — Spot failed MFA & foreign IP brute-force attacks',
      'Jamf Self Service — Repair corporate profiles & certs on MacBooks'
    ],
    metrics: { 'Speed Boost': 93, 'Daily Usage': 95, 'Ease of Use': 78, 'Enterprise Value': 100 }
  },
  {
    id: 'tool-devops',
    name: 'Docker, Wireshark & PingPlotter',
    shortLabel: 'DOCKER / NET',
    category: 'NETWORK & CONTAINER DIAGNOSTICS',
    stack: 'Docker · Wireshark · PingPlotter · Postman · Nmap',
    accent: '#818cf8',
    icon: 'assets/holograms/tool-devops.svg',
    angleDeg: 220,
    radiusX: 205,
    radiusY: 125,
    sampleTicket: 'Docker container crashloop and VPN packet loss latency investigation',
    summary: 'Deep-dive L2/L3 engineering utilities para makita kung saan nagda-drop ang packets, nagta-timeout ang API, o nagka-crash ang containers.',
    uses: [
      'Wireshark & PingPlotter: i-visualize ang live latency spikes, DNS failures, at exact router hops na may packet loss.',
      'Docker: magpatakbo ng isolated test environments at web services nang walang "works on my machine" issues.',
      'Postman & curl: i-test ang REST APIs, webhooks, HTTP 401/403/500 errors, at SSL certificates.'
    ],
    shortcuts: [
      'Wireshark Filter: dns || tcp.flags.reset == 1 || http.response.code >= 400',
      'docker compose up -d && docker logs -f <container>',
      'curl -Iv https://domain.com — Inspect TLS handshake & headers'
    ],
    metrics: { 'Speed Boost': 92, 'Daily Usage': 84, 'Ease of Use': 70, 'Enterprise Value': 97 }
  },
  {
    id: 'tool-remote',
    name: 'AnyDesk, TeamViewer & RDP',
    shortLabel: 'REMOTE DESK',
    category: 'LIVE CLIENT REMOTE SUPPORT',
    stack: 'AnyDesk · TeamViewer · Microsoft Quick Assist · RustDesk · RDP',
    accent: '#2dd4bf',
    icon: 'assets/holograms/tool-remote.svg',
    angleDeg: 268,
    radiusX: 195,
    radiusY: 120,
    sampleTicket: 'Remote desktop support session needed to fix Windows printer spooler and Outlook',
    summary: 'Secure remote screen-control tools para maayos agad ang problema ng client kahit nasa Europe o ibang bansa sila.',
    uses: [
      'Direct visual troubleshooting ng Office/Outlook errors, printer drivers, VPN clients, at software installs.',
      'Built-in file transfer, clipboard sync, multi-monitor switching, at UAC elevation para sa Admin fixes.',
      'Quick Assist (built-in sa Windows 10/11) at RustDesk bilang lightweight fallback kapag blocked ang third-party tools.'
    ],
    shortcuts: [
      'Ctrl + Win + Q — Launch Windows Quick Assist instantly',
      'mstsc — Open Windows Remote Desktop Connection (RDP)',
      'Always request explicit user consent before taking remote control'
    ],
    metrics: { 'Speed Boost': 96, 'Daily Usage': 97, 'Ease of Use': 95, 'Enterprise Value': 96 }
  },
  {
    id: 'tool-creative',
    name: 'Office, Canva & REAPER Studio',
    shortLabel: 'OFFICE / MEDIA',
    category: 'PRODUCTIVITY & CREATIVE SUITE',
    stack: 'Microsoft 365 · PowerPoint · Excel · Canva · REAPER DAW',
    accent: '#f472b6',
    icon: 'assets/holograms/tool-creative.svg',
    angleDeg: 315,
    radiusX: 205,
    radiusY: 124,
    sampleTicket: 'PowerPoint crashing and Outlook OST sync issue plus Canva export settings',
    summary: 'Essential everyday tools para sa business presentations, spreadsheets, social media graphics, at studio audio mixing.',
    uses: [
      'Microsoft 365 (Outlook, Teams, Excel, PowerPoint): pinakamaraming L1 support tickets sa corporate environments.',
      'Canva: mabilisang layout ng thumbnails, banners, resumes, at infographics nang walang heavy Photoshop setup.',
      'REAPER DAW: ultra-lightweight pro audio recording, vocal pitch/reverb balancing, at SFX/music mastering.'
    ],
    shortcuts: [
      'outlook.exe /safe — Launch Outlook without broken add-ins',
      'SCANPST.EXE — Repair corrupted Outlook PST/OST data files',
      'REAPER: Ctrl + Alt + R — Render clean WAV/MP3 master mix'
    ],
    metrics: { 'Speed Boost': 89, 'Daily Usage': 93, 'Ease of Use': 94, 'Enterprise Value': 91 }
  }
];
