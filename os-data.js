/**
 * Juan Bungo's Workscave v9 — 3D Isometric Hologram City Knowledge Dataset (12 Nodes + 8 Building PNG Renders)
 * 100% English Enterprise IT & Operating Systems Reference
 */
window.WORKSCAVE_HOLO_NODES = [
  {
    id: 'windows',
    ring: 'core',
    style: 'citadel',
    renderImg: 'assets/holograms/buildings/citadel.png',
    name: 'Windows 11 / PC',
    shortLabel: 'WINDOWS',
    tagline: 'Universal Desktop, Enterprise Standard & Workstation Core',
    accent: '#38bdf8',
    logo: 'assets/holograms/logo-windows.svg',
    x: -102, z: 102, w: 56, d: 56, h: 178, spire: true,
    kernel: 'Windows NT Hybrid Kernel (Closed Source)',
    sampleTicket: 'Windows PC freezing and BSOD crash after update, need sfc scannow',
    features: [
      'Unmatched software, hardware driver, and legacy enterprise application compatibility worldwide.',
      'DirectX 12 Ultimate, Auto HDR, and full support for NVIDIA/AMD GPUs and custom workstation builds.',
      'Built-in WSL2 (Windows Subsystem for Linux), PowerShell 7, Active Directory domain join, and BitLocker.',
      'Snap Layouts, multi-monitor productivity, and enterprise fleet management via Microsoft Intune and GPO.'
    ],
    differences: [
      'Highly modular hardware upgrade path compared to Mac/MacBook (swappable GPU, RAM, NVMe storage).',
      'Uses Windows Registry and NTFS ACL permissions rather than POSIX/Unix file structures.',
      'Higher background service footprint and primary target for enterprise malware compared to Linux/macOS.'
    ],
    bestFor: [
      'Corporate Office & Enterprise IT (Active Directory, M365, ERP, Accounting)',
      'High-End PC Gaming, VR, and GPU-accelerated 3D CAD / Engineering',
      'Custom-built multi-monitor workstations and broad peripheral ecosystems'
    ],
    speedMetrics: {
      'Boot & App Speed': 85,
      'Gaming & GPU Power': 98,
      'Battery Efficiency': 70,
      'Customization': 88,
      'Security & Privacy': 80
    },
    itCommands: [
      'ipconfig /flushdns — Clear stale local DNS resolver cache',
      'sfc /scannow — Verify and repair corrupted Windows system files',
      'DISM /Online /Cleanup-Image /RestoreHealth — Repair Windows OS image',
      'eventvwr.msc — Inspect critical BSOD, application, and security logs'
    ]
  },
  {
    id: 'macbook',
    ring: 'core',
    style: 'twinSpire',
    renderImg: 'assets/holograms/buildings/twinSpire.png',
    name: 'MacBook (Apple Silicon)',
    shortLabel: 'MACBOOK',
    tagline: 'M-Series Unified Memory, Silent Thermals & All-Day Battery',
    accent: '#a855f7',
    logo: 'assets/holograms/logo-macbook.svg',
    x: 102, z: 102, w: 56, d: 56, h: 186, spire: true,
    kernel: 'XNU / Darwin Unix (Apple Silicon ARM64)',
    sampleTicket: 'MacBook Pro battery drain and Jamf Keychain keeps asking for password',
    features: [
      'Apple Silicon (M1–M4 series) Unified Memory Architecture delivers high-bandwidth shared CPU/GPU/NPU access.',
      '15 to 22 hours of real-world battery endurance with zero CPU throttling when unplugged.',
      'Liquid Retina XDR display, fanless MacBook Air silence, studio-grade speakers, and Force Touch trackpad.',
      'Instant wake-from-sleep, Touch ID hardware enclave, and seamless Handoff/AirDrop with iPhone and iPad.'
    ],
    differences: [
      'Maintains peak compute performance on battery power, unlike many x86 laptops that throttle unplugged.',
      'RAM and SSD are soldered on-package (non-upgradeable post-purchase), requiring careful spec planning.',
      'ARM64 architecture excels at native creative and dev workflows but has limited native AAA PC game support.'
    ],
    bestFor: [
      'Video Editing (ProRes, Final Cut, DaVinci), Audio Production (Logic/REAPER), and Design',
      'Full-Stack & Cloud Development (Unix terminal, Homebrew, Docker, iOS/Xcode)',
      'Mobile remote engineers and executives prioritizing battery life and build quality'
    ],
    speedMetrics: {
      'Boot & App Speed': 97,
      'Gaming & GPU Power': 82,
      'Battery Efficiency': 99,
      'Customization': 72,
      'Security & Privacy': 95
    },
    itCommands: [
      'pmset -g batt — Check MacBook battery health and power source telemetry',
      'sudo jamf recon — Force Jamf Pro MDM inventory and policy synchronization',
      'Cmd + Option + Esc — Open Force Quit menu for unresponsive applications',
      'sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder — Flush DNS'
    ]
  },
  {
    id: 'macos',
    ring: 'core',
    style: 'monolith',
    renderImg: 'assets/holograms/buildings/monolith.png',
    name: 'macOS Sequoia / Enterprise',
    shortLabel: 'macOS',
    tagline: 'POSIX Unix Core with Polished Enterprise UI & Hardware Security',
    accent: '#22d3ee',
    logo: 'assets/holograms/logo-macos.svg',
    x: 102, z: -102, w: 54, d: 54, h: 162, spire: true,
    kernel: 'XNU Hybrid / BSD Unix Userland',
    sampleTicket: 'macOS Finder frozen and corporate Keychain keeps prompting for credentials',
    features: [
      'Full certified Unix terminal (Zsh/Bash) paired with a refined, low-friction graphical desktop.',
      'Hardware-backed System Integrity Protection (SIP), Gatekeeper, FileVault 2, and Secure Boot.',
      'Zero-touch enterprise deployment via Apple Business Manager (ABM), Jamf Pro, and Kandji MDM.',
      'Deep Continuity ecosystem: Universal Clipboard, iPhone Mirroring, Sidecar, and AirDrop.'
    ],
    differences: [
      'Exclusively licensed for Apple hardware, creating tight hardware-software optimization.',
      'Uses `.app` bundles and `.dmg`/`.pkg` installers instead of Windows `.exe`/`.msi` and Registry keys.',
      'Lower malware prevalence than Windows, though enterprise EDR (CrowdStrike/SentinelOne) remains essential.'
    ],
    bestFor: [
      'Creative studios, SaaS startups, and DevOps/Engineering organizations',
      'Zero-touch MDM corporate fleets using Apple Business Manager',
      'Users deeply integrated into the Apple hardware ecosystem'
    ],
    speedMetrics: {
      'Boot & App Speed': 94,
      'Gaming & GPU Power': 78,
      'Battery Efficiency': 96,
      'Customization': 74,
      'Security & Privacy': 95
    },
    itCommands: [
      'diskutil list — Inspect APFS containers and internal/external volumes',
      'profiles status -type enrollment — Verify MDM enrollment state',
      'killall Finder — Restart an unresponsive Finder shell cleanly',
      'sysdiagnose — Generate full macOS diagnostic bundle for L2 escalation'
    ]
  },
  {
    id: 'linux',
    ring: 'core',
    style: 'serverVault',
    renderImg: 'assets/holograms/buildings/serverVault.png',
    name: 'Linux (Ubuntu / RHEL / Server)',
    shortLabel: 'LINUX',
    tagline: 'Open-Source Cloud Backbone, Containers & Maximum Control',
    accent: '#3ddc84',
    logo: 'assets/holograms/logo-linux.svg',
    x: -102, z: -102, w: 56, d: 56, h: 172, spire: true,
    kernel: 'Linux Monolithic Open-Source Kernel',
    sampleTicket: 'Linux nginx service failed systemctl journalctl permission error',
    features: [
      'Powers over 90% of public cloud workloads, Kubernetes clusters, web servers, and supercomputers.',
      'Ultra-lightweight resource footprint with zero licensing fees and modular desktop/headless builds.',
      'Native Docker/Podman containerization, systemd service orchestration, SSH, and package managers (apt/dnf).',
      'Granular POSIX permissions, SELinux/AppArmor mandatory access control, and scriptable automation.'
    ],
    differences: [
      'Completely open-source and customizable from kernel flags to window managers (GNOME, KDE, Hyprland).',
      'Relies heavily on CLI workflows and plain-text configuration files in `/etc/` rather than GUI wizards.',
      'Lacks native Adobe Creative Cloud and some kernel-level anti-cheat games, though Proton/Steam excels.'
    ],
    bestFor: [
      'Cloud Infrastructure, DevOps, Docker/Kubernetes, and Web/Database Servers',
      'Cybersecurity Operations, Penetration Testing (Kali), and Network Appliances',
      'Reviving older hardware and building distraction-free developer workstations'
    ],
    speedMetrics: {
      'Boot & App Speed': 96,
      'Gaming & GPU Power': 84,
      'Battery Efficiency': 85,
      'Customization': 100,
      'Security & Privacy': 96
    },
    itCommands: [
      'sudo systemctl status <service> — Check daemon health and active status',
      'sudo journalctl -xe -n 50 — Inspect the latest 50 system log entries',
      'df -h && free -m — Audit disk partition usage and available RAM',
      'ss -tulpn — List all listening TCP/UDP ports and bound processes'
    ]
  },
  {
    id: 'android',
    ring: 'mid',
    style: 'nexus',
    renderImg: 'assets/holograms/buildings/nexus.png',
    name: 'Android / HyperOS Mobile',
    shortLabel: 'ANDROID',
    tagline: 'Global Mobile Powerhouse, Open Ecosystem & Deep Customization',
    accent: '#34d399',
    logo: 'assets/holograms/logo-android.svg',
    x: -206, z: 36, w: 46, d: 46, h: 132, spire: false,
    kernel: 'Modified Linux Kernel (AOSP)',
    sampleTicket: 'Android HyperOS phone app crashing and suspicious browser popup alert',
    features: [
      'Runs across diverse flagship and enterprise devices (Xiaomi HyperOS, Samsung One UI, Google Pixel).',
      'True file-system access, USB-C OTG, split-screen multitasking, and Work Profile separation via Intune.',
      'Supports progressive web apps (PWAs), enterprise APK deployment, and ADB developer diagnostics.',
      'Fast-charging hardware diversity, high-refresh OLED panels, and flexible default app controls.'
    ],
    differences: [
      'Much higher hardware and UI variety compared to Apple iOS closed single-vendor ecosystem.',
      'Allows side-loading enterprise APKs and deep launcher/automation customization.',
      'OS update cadence varies by OEM vendor, making Google Play Protect and MDM compliance vital.'
    ],
    bestFor: [
      'Power users requiring file management, split-screen workflows, and hardware choice',
      'BYOD Corporate Work Profiles (Microsoft Intune / Google Workspace MDM)',
      'Mobile QA testing, field technicians, and global emerging-market deployments'
    ],
    speedMetrics: {
      'Boot & App Speed': 90,
      'Gaming & GPU Power': 91,
      'Battery Efficiency': 89,
      'Customization': 97,
      'Security & Privacy': 84
    },
    itCommands: [
      'adb devices — Verify USB debugging connection to workstation',
      'adb logcat -d *:E — Capture recent Android runtime error stack traces',
      'Settings > Apps > Clear Cache — Resolve crashed apps without losing data',
      'Browser > Site Settings > Notifications — Revoke fake antivirus adware'
    ]
  },
  {
    id: 'ios',
    ring: 'mid',
    style: 'monolith',
    renderImg: 'assets/holograms/buildings/monolith.png',
    name: 'iOS / iPadOS Mobile',
    shortLabel: 'iOS',
    tagline: 'Tightly Sandboxed Mobile Security, Long Lifespan & Fluid UX',
    accent: '#60a5fa',
    logo: 'assets/holograms/logo-ios.svg',
    x: 206, z: 36, w: 46, d: 46, h: 136, spire: false,
    kernel: 'XNU / Darwin ARM64 (Sandboxed)',
    sampleTicket: 'iPhone Wi-Fi keeps disconnecting and corporate Outlook mail stopped syncing',
    features: [
      'Strict App Store code-signing and per-app sandboxing minimize mobile malware exposure.',
      '5 to 7 years of synchronized day-one security patches and major iOS releases worldwide.',
      'Face ID Secure Enclave, hardware encryption, and zero-touch corporate DEP/MDM enrollment.',
      'Consistent camera, video, and app performance optimized specifically for Apple A-series chips.'
    ],
    differences: [
      'Tightly controlled ecosystem with restricted filesystem access and limited default UI modification.',
      'Higher baseline device cost, but strong resale value and uniform fleet troubleshooting.',
      'Tightly coupled with iCloud, Apple Watch, AirPods, and macOS Continuity features.'
    ],
    bestFor: [
      'Executive and regulated enterprise mobile fleets (Finance, Healthcare, Legal)',
      'Users wanting low-maintenance reliability and long-term security updates',
      'Seamless companion workflows with MacBook and iPad'
    ],
    speedMetrics: {
      'Boot & App Speed': 96,
      'Gaming & GPU Power': 93,
      'Battery Efficiency': 92,
      'Customization': 66,
      'Security & Privacy': 96
    },
    itCommands: [
      'Settings > General > Transfer or Reset > Reset Network Settings',
      'Settings > General > VPN & Device Management — Verify corporate MDM profile',
      'Toggle Airplane Mode for 10s — Force clean cellular and Wi-Fi radio reset',
      'Force Restart (Vol Up, Vol Down, Hold Side) — Clear frozen kernel state'
    ]
  },
  {
    id: 'chromeos',
    ring: 'mid',
    style: 'steppedPyramid',
    renderImg: 'assets/holograms/buildings/steppedPyramid.png',
    name: 'ChromeOS / Cloud Desktop',
    shortLabel: 'CHROMEOS',
    tagline: 'Ultra-Light Cloud OS, Sub-8-Second Boot & Verified Security',
    accent: '#facc15',
    logo: 'assets/holograms/logo-chromeos.svg',
    x: 0, z: 218, w: 48, d: 48, h: 124, spire: false,
    kernel: 'Gentoo-Based Linux Kernel (Verified Boot)',
    sampleTicket: 'Chromebook stuck on managed login screen and Wi-Fi proxy failing',
    features: [
      'Sub-8-second cold boot, seamless background A/B partition updates, and hardware Verified Boot.',
      'Built around Google Workspace, web apps, and PWAs with optional Crostini Linux container support.',
      'Runs smoothly on modest 4GB–8GB RAM hardware with exceptional battery efficiency.',
      'Centralized cloud fleet management via Google Admin Console with instant device powerwash.'
    ],
    differences: [
      'Cloud-first architecture: minimal local storage reliance compared to Windows or macOS.',
      'Virtually immune to traditional executable viruses thanks to read-only OS partitions.',
      'Not suited for heavy local video editing, CAD, or offline legacy Win32 desktop applications.'
    ],
    bestFor: [
      'Cloud call centers, browser-based remote ITSM/CRM support teams',
      'Education fleets, shared kiosks, and fast secondary travel laptops',
      'Organizations standardized on Google Workspace and SaaS web platforms'
    ],
    speedMetrics: {
      'Boot & App Speed': 97,
      'Gaming & GPU Power': 46,
      'Battery Efficiency': 95,
      'Customization': 62,
      'Security & Privacy': 94
    },
    itCommands: [
      'Ctrl + Alt + T (Crosh) -> ping 8.8.8.8 — Run built-in network diagnostics',
      'chrome://network — Inspect Wi-Fi, proxy, and certificate telemetry',
      'chrome://policy — Verify enterprise Google Admin policies',
      'Ctrl + Alt + Shift + R — Trigger clean enterprise Powerwash reset'
    ]
  },
  {
    id: 'ad-iam',
    ring: 'outer',
    style: 'citadel',
    renderImg: 'assets/holograms/buildings/citadel.png',
    name: 'Active Directory & Entra ID',
    shortLabel: 'AD / IAM',
    tagline: 'Enterprise Identity Governance, SSO, MFA & Group Policy',
    accent: '#c084fc',
    logo: 'assets/holograms/logo-ad.svg',
    x: -186, z: -164, w: 50, d: 50, h: 150, spire: true,
    kernel: 'LDAP / Kerberos / SAML 2.0 / OIDC',
    sampleTicket: 'User account locked out in Active Directory Event ID 4740 MFA issue',
    features: [
      'Centralized identity directory managing users, groups, workstations, and role-based access (RBAC).',
      'Hybrid sync between on-prem Active Directory and Microsoft Entra ID (Azure AD) for cloud SSO.',
      'Conditional Access, FIDO2/Authenticator MFA enforcement, and automated Group Policy Objects (GPO).',
      'Comprehensive audit trails for lockouts, privilege elevation, and sign-in anomalies.'
    ],
    differences: [
      'On-prem AD relies on Kerberos/LDAP inside the LAN/VPN; Entra ID uses modern OAuth2/SAML over HTTPS.',
      'Identity is the primary security perimeter for remote European and global enterprise environments.',
      'Misconfigured GPO or stale cached credentials on mobile devices are top causes of Event ID 4740.'
    ],
    bestFor: [
      'L1/L2 IT Service Desk identity lifecycle (onboarding, offboarding, password resets)',
      'Zero-Trust Single Sign-On and Conditional Access security enforcement',
      'Enterprise compliance auditing (ISO 27001, GDPR, SOC 2)'
    ],
    speedMetrics: {
      'Boot & App Speed': 88,
      'Gaming & GPU Power': 50,
      'Battery Efficiency': 85,
      'Customization': 92,
      'Security & Privacy': 98
    },
    itCommands: [
      'Get-ADUser -Identity <user> -Properties LockedOut,BadPwdCount',
      'Unlock-ADAccount -Identity <user> — Unlock verified domain user',
      'gpupdate /force && gpresult /r — Refresh and audit applied GPOs',
      'Event ID 4740 — Trace exact workstation/caller causing account lockout'
    ]
  },
  {
    id: 'network',
    ring: 'outer',
    style: 'radarTower',
    renderImg: 'assets/holograms/buildings/radarTower.png',
    name: 'Network, DNS & VPN Core',
    shortLabel: 'NETWORK',
    tagline: 'OSI Layer Diagnostics, Routing, Switching & Zero-Trust VPN',
    accent: '#06b6d4',
    logo: 'assets/holograms/logo-network.svg',
    x: 0, z: -222, w: 52, d: 52, h: 158, spire: true,
    kernel: 'TCP/IP Stack · BGP · WireGuard · IPsec',
    sampleTicket: 'Wi-Fi connected on Windows PC but no internet and DNS resolution error',
    features: [
      'Connects endpoints to cloud and corporate subnets via Ethernet, Wi-Fi 6E/7, VLANs, and VPN tunnels.',
      'DNS resolution, DHCP lease management, NAT gateways, and next-gen firewall traffic inspection.',
      'Structured OSI Layer 1–7 troubleshooting isolates physical, IP, routing, and DNS faults rapidly.',
      'Zero-Trust Network Access (ZTNA) replaces legacy flat VPNs with per-app encrypted micro-tunnels.'
    ],
    differences: [
      'IP reachability (ping 8.8.8.8) vs Name Resolution (nslookup) instantly separates routing from DNS.',
      'Split-tunnel VPN routes only corporate traffic through HQ, reducing latency for remote EU/global staff.',
      'Packet loss and jitter impact VoIP/Teams calls far more severely than raw download bandwidth.'
    ],
    bestFor: [
      'Rapid L1/L2 remote connectivity triage (VPN drops, DNS failures, Wi-Fi auth)',
      'Enterprise branch routing, VLAN segmentation, and firewall policy management',
      'High-availability VoIP, video conferencing, and cloud interconnect stability'
    ],
    speedMetrics: {
      'Boot & App Speed': 95,
      'Gaming & GPU Power': 90,
      'Battery Efficiency': 86,
      'Customization': 93,
      'Security & Privacy': 95
    },
    itCommands: [
      'ping 8.8.8.8 && ping google.com — Isolate IP vs DNS connectivity',
      'tracert / traceroute <host> — Identify exact hop dropping packets',
      'nslookup <domain> — Validate DNS server response and A/MX records',
      'netsh winsock reset — Repair corrupted Windows network socket catalog'
    ]
  },
  {
    id: 'cloud',
    ring: 'outer',
    style: 'twinSpire',
    renderImg: 'assets/holograms/buildings/twinSpire.png',
    name: 'Cloud, Docker & Kubernetes',
    shortLabel: 'CLOUD / K8S',
    tagline: 'Elastic Microservices, Containers & Global SaaS Infrastructure',
    accent: '#38bdf8',
    logo: 'assets/holograms/logo-cloud.svg',
    x: 186, z: -164, w: 52, d: 52, h: 166, spire: true,
    kernel: 'OCI Containers · Kubernetes · AWS / Azure / GCP',
    sampleTicket: 'Docker container CrashLoopBackOff and Kubernetes ingress 502 error',
    features: [
      'Packages applications and dependencies into immutable Docker containers that run identically everywhere.',
      'Kubernetes automates self-healing, rolling zero-downtime deployments, and horizontal autoscaling.',
      'Infrastructure-as-Code (Terraform/Bicep) enables repeatable, version-controlled cloud environments.',
      'Global CDN edge routing, managed databases, and real-time Prometheus/Grafana observability.'
    ],
    differences: [
      'Containers share the host Linux kernel (milliseconds startup) vs VMs that boot full guest OS kernels.',
      'Ephemeral cloud architecture treats servers as replaceable cattle rather than manually patched pets.',
      'Requires disciplined IAM least-privilege and cost monitoring to prevent cloud spend spikes.'
    ],
    bestFor: [
      'Scalable SaaS web platforms, APIs, and modern CI/CD deployment pipelines',
      'High-availability multi-region enterprise workloads and disaster recovery',
      'DevOps engineers and L2/L3 Cloud Support specialists'
    ],
    speedMetrics: {
      'Boot & App Speed': 98,
      'Gaming & GPU Power': 88,
      'Battery Efficiency': 90,
      'Customization': 96,
      'Security & Privacy': 94
    },
    itCommands: [
      'docker ps -a && docker logs --tail 50 <id> — Inspect container crashes',
      'kubectl get pods -A — Check cluster pod health across namespaces',
      'kubectl describe pod <name> — Diagnose CrashLoopBackOff or OOMKilled',
      'curl -I https://<endpoint> — Verify HTTP status codes and TLS headers'
    ]
  },
  {
    id: 'security',
    ring: 'outer',
    style: 'hexagon',
    renderImg: 'assets/holograms/buildings/hexagon.png',
    name: 'Cybersecurity & SOC Defense',
    shortLabel: 'SECURITY',
    tagline: 'Zero-Trust EDR, Phishing Containment & Incident Response',
    accent: '#f43f5e',
    logo: 'assets/holograms/logo-security.svg',
    x: -178, z: 168, w: 48, d: 48, h: 146, spire: true,
    kernel: 'EDR / SIEM / XDR · Zero-Trust Architecture',
    sampleTicket: 'User clicked suspicious phishing email link and malware popup appeared',
    features: [
      'Endpoint Detection & Response (Defender for Endpoint, CrowdStrike) stops ransomware in real time.',
      'Email authentication (SPF, DKIM, DMARC) and link sandboxing block credential-harvesting phishing.',
      'Structured P1 incident containment: isolate host, revoke active tokens, reset MFA, and preserve logs.',
      'Continuous vulnerability patching, least-privilege admin tiers, and encrypted offline backups.'
    ],
    differences: [
      'Modern EDR analyzes live process behavior and telemetry, far surpassing legacy signature antivirus.',
      'Containment speed (minutes, not hours) determines whether a phishing click stays isolated or spreads.',
      'Always verify caller identity out-of-band before resetting passwords to prevent social engineering.'
    ],
    bestFor: [
      'P1 Security Incident triage, phishing response, and compromised account recovery',
      'Enterprise compliance (GDPR, NIS2, ISO 27001) for European and global clients',
      'Proactive endpoint hardening and security awareness defense'
    ],
    speedMetrics: {
      'Boot & App Speed': 91,
      'Gaming & GPU Power': 65,
      'Battery Efficiency': 84,
      'Customization': 89,
      'Security & Privacy': 100
    },
    itCommands: [
      'Isolate Endpoint (EDR Console) — Cut lateral network movement immediately',
      'Revoke-MgUserSignInSession — Invalidate stolen OAuth/Entra tokens',
      'Check Inbox Rules — Detect hidden attacker email forwarding rules',
      'Analyze Headers (SPF/DKIM/DMARC) — Verify true sender domain origin'
    ]
  },
  {
    id: 'printers',
    ring: 'outer',
    style: 'serverVault',
    renderImg: 'assets/holograms/buildings/serverVault.png',
    name: 'Printers & Office Peripherals',
    shortLabel: 'PRINTERS',
    tagline: 'Print Servers, Spooler Recovery, IPP Drivers & Hardware Triage',
    accent: '#fb923c',
    logo: 'assets/holograms/logo-printer.svg',
    x: 178, z: 168, w: 46, d: 46, h: 118, spire: false,
    kernel: 'IPP / LPD / PCL6 / PostScript / CUPS',
    sampleTicket: 'Office printer paper jam and Windows print spooler stuck offline',
    features: [
      'Enterprise multifunction printers (MFPs) integrate secure badge-release, Scan-to-Email, and IPP queues.',
      'Centralized Windows Print Server or cloud printing (PaperCut, Universal Print) simplifies driver push.',
      'Fast L1 recovery clears stuck spooler queues, verifies static IP reachability, and resolves paper jams.',
      'Standardized Universal PCL6/PostScript drivers eliminate 80% of garbled-output formatting bugs.'
    ],
    differences: [
      'Windows relies on the Print Spooler service (`spoolsv.exe`), whereas macOS and Linux use CUPS.',
      'Static DHCP reservations prevent "Printer Offline" errors caused by rotating IP addresses.',
      'Hardware fuser/roller errors require vendor maintenance dispatch once software queues are ruled out.'
    ],
    bestFor: [
      'High-volume office operations, logistics labels, and legal/finance document workflows',
      'Quick L1 First-Contact Resolution (FCR) wins on enterprise service desks',
      'Managed Print Services (MPS) with secure pull-printing compliance'
    ],
    speedMetrics: {
      'Boot & App Speed': 80,
      'Gaming & GPU Power': 30,
      'Battery Efficiency': 76,
      'Customization': 78,
      'Security & Privacy': 86
    },
    itCommands: [
      'Restart-Service Spooler — Reset hung Windows Print Spooler service',
      'del /Q /F C:\\Windows\\System32\\spool\\PRINTERS\\*.* — Purge stuck jobs',
      'ping <printer-ip> — Confirm network printer is online and reachable',
      'http://<printer-ip> — Open Embedded Web Server (EWS) for toner/jam status'
    ]
  }
];
