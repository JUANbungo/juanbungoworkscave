/**
 * Juan Bungo's Workscave v5 — Interactive 3D Hologram Programs & IT Tools Dataset (8 Models)
 * 100% English Enterprise IT & Developer Workflow Suite
 */
window.WORKSCAVE_TOOLS_NODES = [
  {
    id: 'tool-ai',
    modelType: 'neuralBrain',
    name: 'AI Copilots & Voice Suite',
    shortLabel: 'AI TOOLS',
    category: 'AI ENGINEERING & AUTOMATION',
    stack: 'Gemini · Mistral AI · Claude · ElevenLabs',
    accent: '#a855f7',
    icon: 'assets/holograms/tool-ai.svg',
    angleDeg: -10,
    radiusX: 205,
    radiusY: 122,
    sampleTicket: 'AI prompt workflow automation and formal EU client email responder',
    summary: 'Accelerates full-stack prototyping, incident root-cause analysis, voice synthesis, and enterprise documentation for modern IT engineers.',
    uses: [
      'Rapidly architect web apps, TypeScript triage engines, and interactive 3D UIs using Mistral AI, Gemini, and Claude.',
      'Draft polished British/EU formal client emails, structured ITSM internal work-notes, and L1/L2 troubleshooting playbooks.',
      'Generate crisp custom voiceovers and audio feedback for progressive web apps and technical demos.'
    ],
    shortcuts: [
      'Prompt Formula: Define Role + Strict Constraints + Exact Output Schema',
      'QA Loop: Inspect Console/DevTools errors and feed exact stack traces',
      'Security First: Never paste live client passwords or API secrets into prompts'
    ],
    metrics: { 'Speed Boost': 98, 'Daily Usage': 96, 'Ease of Use': 94, 'Enterprise Value': 96 }
  },
  {
    id: 'tool-vscode',
    modelType: 'codePrism',
    name: 'VS Code & GitHub Pages',
    shortLabel: 'VS CODE / GIT',
    category: 'DEVELOPMENT & DEPLOYMENT',
    stack: 'Visual Studio Code · Git · GitHub Actions · TypeScript',
    accent: '#38bdf8',
    icon: 'assets/holograms/tool-vscode.svg',
    angleDeg: 35,
    radiusX: 220,
    radiusY: 132,
    sampleTicket: 'GitHub Pages deployment CSS layout alignment issue in Chrome DevTools',
    summary: 'Industry-standard code editor and zero-cost static deployment pipeline for building, debugging, and shipping web tools and PWAs.',
    uses: [
      'Edit HTML, CSS, JavaScript, TypeScript, Python, and C++ with IntelliSense, integrated terminal, and visual Git diffs.',
      'Deploy interactive IT command centers and browser prototypes free via GitHub Pages with automatic HTTPS.',
      'Maintain clean version history with safe feature branches, instant rollbacks, and automated GitHub Actions CI/CD.'
    ],
    shortcuts: [
      'Ctrl + Shift + P — Open VS Code Command Palette for instant actions',
      'git status && git add . && git commit -m "release" && git push',
      'F12 / Ctrl + Shift + I — Launch Chrome DevTools for live CSS & mobile QA'
    ],
    metrics: { 'Speed Boost': 96, 'Daily Usage': 99, 'Ease of Use': 90, 'Enterprise Value': 99 }
  },
  {
    id: 'tool-terminal',
    modelType: 'terminalCube',
    name: 'PowerShell, CMD & Linux Bash',
    shortLabel: 'POWERSHELL',
    category: 'SYSTEM CLI & DIAGNOSTICS',
    stack: 'PowerShell 7 · Windows CMD · Zsh / Bash · OpenSSH',
    accent: '#3ddc84',
    icon: 'assets/holograms/tool-terminal.svg',
    angleDeg: 80,
    radiusX: 210,
    radiusY: 126,
    sampleTicket: 'Windows PC DNS flush ipconfig and PowerShell Print Spooler restart',
    summary: 'The fastest way to diagnose network faults, restart broken services, query Active Directory, and repair OS corruption without GUI menus.',
    uses: [
      'Execute instant network diagnostics (ipconfig, ping, tracert, nslookup, Test-NetConnection, netsh).',
      'Run one-line remediation commands (Restart-Service Spooler, sfc /scannow, gpupdate /force, systemctl restart).',
      'Automate repetitive L1/L2 endpoint checks and log collection across Windows, macOS, and Linux fleets.'
    ],
    shortcuts: [
      'Win + X -> A — Launch Elevated Windows Terminal / PowerShell Admin',
      'Ctrl + R — Reverse-search previous CLI command history instantly',
      'Test-NetConnection <host> -Port 443 — Verify TCP firewall reachability'
    ],
    metrics: { 'Speed Boost': 97, 'Daily Usage': 95, 'Ease of Use': 82, 'Enterprise Value': 100 }
  },
  {
    id: 'tool-itsm',
    modelType: 'itsmGear',
    name: 'ServiceNow, Jira & Zendesk',
    shortLabel: 'ITSM DESK',
    category: 'L1 / L2 TICKETING & SLA OPS',
    stack: 'ServiceNow · Jira Service Management · Zendesk · Freshservice',
    accent: '#22d3ee',
    icon: 'assets/holograms/tool-itsm.svg',
    angleDeg: 125,
    radiusX: 222,
    radiusY: 130,
    sampleTicket: 'P2 SLA warning escalation work-notes and formal client update',
    summary: 'Operational command center for every remote L1/L2 IT Support Specialist managing incident prioritization, SLA compliance, and L2 handoffs.',
    uses: [
      'Categorize P1–P4 incidents, monitor 75% SLA warning thresholds, and prevent contract breach penalties for EU clients.',
      'Log structured Internal Work-Notes (Scope, Verification, L1 Actions, Logs Attached, Next Step) before escalating.',
      'Build reusable Knowledge Base (KB) articles and formal email macros to boost First Contact Resolution (FCR).'
    ],
    shortcuts: [
      'Work-Note Formula: [Issue] -> [Verification] -> [L1 Actions] -> [Logs/Next Step]',
      'Escalate BEFORE 75% SLA elapses whenever admin privileges or L2 access is required',
      'Always verify caller identity before performing password or MFA resets'
    ],
    metrics: { 'Speed Boost': 93, 'Daily Usage': 99, 'Ease of Use': 91, 'Enterprise Value': 100 }
  },
  {
    id: 'tool-mdm',
    modelType: 'identityPyramid',
    name: 'Active Directory, Intune & Jamf',
    shortLabel: 'AD / MDM',
    category: 'IDENTITY & ENDPOINT FLEET',
    stack: 'Active Directory · Microsoft Entra ID · Intune · Jamf Pro',
    accent: '#c084fc',
    icon: 'assets/holograms/tool-mdm.svg',
    angleDeg: 170,
    radiusX: 214,
    radiusY: 124,
    sampleTicket: 'User account locked out in Active Directory Event ID 4740 MFA issue',
    summary: 'Unified identity governance and endpoint management across corporate Windows laptops, MacBooks, iPhones, and Android Work Profiles.',
    uses: [
      'Unlock domain accounts, trace Event ID 4740 lockout sources, and manage Entra ID Conditional Access & MFA.',
      'Push security compliance policies, BitLocker/FileVault encryption, and silent app deployments remotely.',
      'Execute zero-touch onboarding and instant remote wipe for lost or offboarded employee hardware.'
    ],
    shortcuts: [
      'dsa.msc — Launch Active Directory Users and Computers (ADUC) console',
      'dsregcmd /status — Inspect Hybrid Azure AD / Entra device join telemetry',
      'Intune Sync — Force immediate endpoint compliance check-in'
    ],
    metrics: { 'Speed Boost': 94, 'Daily Usage': 92, 'Ease of Use': 84, 'Enterprise Value': 100 }
  },
  {
    id: 'tool-devops',
    modelType: 'dockerStack',
    name: 'Docker, Wireshark & Cloud Ops',
    shortLabel: 'DOCKER / NET',
    category: 'CONTAINERS & PACKET TELEMETRY',
    stack: 'Docker · Kubernetes · Wireshark · Postman · Cloudflare',
    accent: '#06b6d4',
    icon: 'assets/holograms/tool-devops.svg',
    angleDeg: 215,
    radiusX: 222,
    radiusY: 132,
    sampleTicket: 'Linux nginx service failed in Docker container and packet timeout',
    summary: 'Deep infrastructure toolkit for inspecting live network packets, testing REST APIs, and orchestrating containerized microservices.',
    uses: [
      'Spin up isolated Linux, web server, and database test labs locally in seconds using Docker Compose.',
      'Capture and filter TCP/DNS/TLS handshakes in Wireshark to pinpoint intermittent VPN and firewall drops.',
      'Validate REST/Webhook API payloads, status codes, and bearer tokens via Postman or curl.'
    ],
    shortcuts: [
      'docker compose up -d — Launch multi-container stack in detached mode',
      'Wireshark Filter: dns || tcp.flags.reset == 1 — Catch failed handshakes',
      'curl -vI https://domain.com — Inspect TLS certificate chain and headers'
    ],
    metrics: { 'Speed Boost': 92, 'Daily Usage': 86, 'Ease of Use': 80, 'Enterprise Value': 98 }
  },
  {
    id: 'tool-remote',
    modelType: 'remoteTunnel',
    name: 'AnyDesk, TeamViewer & RDP',
    shortLabel: 'REMOTE DESK',
    category: 'REMOTE SUPPORT & TELEMETRY',
    stack: 'AnyDesk · TeamViewer · Windows RDP · Quick Assist · BeyondTrust',
    accent: '#f43f5e',
    icon: 'assets/holograms/tool-remote.svg',
    angleDeg: 260,
    radiusX: 210,
    radiusY: 126,
    sampleTicket: 'Remote desktop session needed to fix Windows printer spooler and VPN',
    summary: 'Encrypted remote-access utilities allowing L1/L2 engineers to guide end users, elevate UAC prompts, and resolve issues worldwide.',
    uses: [
      'Establish consent-based screen-sharing sessions with European and international clients in under 30 seconds.',
      'Transfer diagnostic scripts, collect zipped event logs, and operate elevated UAC admin prompts seamlessly.',
      'Maintain strict GDPR privacy standards by requesting explicit verbal/written consent before taking control.'
    ],
    shortcuts: [
      'mstsc — Launch native Windows Remote Desktop Connection (RDP)',
      'Ctrl + Win + Q — Open built-in Microsoft Quick Assist on Windows 11',
      'Privacy Rule: Never view sensitive client banking or HR tabs unattended'
    ],
    metrics: { 'Speed Boost': 96, 'Daily Usage': 97, 'Ease of Use': 95, 'Enterprise Value': 98 }
  },
  {
    id: 'tool-creative',
    modelType: 'mediaEqualizer',
    name: 'M365, Analytics & Media Suite',
    shortLabel: 'OFFICE / MEDIA',
    category: 'PRODUCTIVITY & DIGITAL OPS',
    stack: 'Microsoft 365 · Excel · REAPER DAW · OBS · Social Analytics',
    accent: '#fb923c',
    icon: 'assets/holograms/tool-creative.svg',
    angleDeg: 305,
    radiusX: 214,
    radiusY: 124,
    sampleTicket: 'Microsoft Outlook Teams sync issue and Excel macro troubleshooting',
    summary: 'Essential business productivity, SLA reporting, audio engineering, and screen-recording stack for documentation and client enablement.',
    uses: [
      'Troubleshoot Microsoft 365 apps (Outlook OST rebuilds, Teams audio/cache resets, OneDrive sync conflicts).',
      'Build SLA performance dashboards, ticket trend reports, and clean technical walkthrough recordings via OBS.',
      'Deliver studio-grade audio cleanup, vocal leveling, and media asset polishing using REAPER DAW.'
    ],
    shortcuts: [
      'Outlook Safe Mode: outlook.exe /safe — Isolate broken COM add-ins',
      'Teams Cache Reset: Clear %LocalAppData%\\Packages\\MSTeams cache',
      'Win + Shift + S — Capture annotated technical screenshots for KB guides'
    ],
    metrics: { 'Speed Boost': 91, 'Daily Usage': 94, 'Ease of Use': 93, 'Enterprise Value': 95 }
  }
];
