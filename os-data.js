/**
 * Juan Bungo's Workscave v4 — Structured Hologram City Platform Knowledge Dataset (12 Nodes)
 */
window.WORKSCAVE_HOLO_NODES = [
  {
    id: 'windows',
    ring: 'core',
    name: 'Windows 11 / PC',
    shortLabel: 'WINDOWS',
    tagline: 'Universal Desktop, Enterprise Standard & Gaming King',
    accent: '#38bdf8',
    logo: 'assets/holograms/logo-windows.svg',
    x: -95, z: 95, w: 54, d: 54, h: 168, spire: true,
    kernel: 'Windows NT Hybrid Kernel (Closed Source)',
    sampleTicket: 'Windows PC freezing and BSOD crash after update, need sfc scannow',
    features: [
      'Pinakamalawak na software, hardware driver, at legacy enterprise app compatibility sa buong mundo.',
      'DirectX 12 Ultimate, Auto HDR, at buong support para sa NVIDIA/AMD GPUs at custom PC builds.',
      'Built-in WSL2 (Windows Subsystem for Linux), PowerShell, Active Directory domain join, at BitLocker.',
      'Snap Layouts, multi-monitor productivity, at enterprise fleet management via Microsoft Intune & GPO.'
    ],
    differences: [
      'Mas flexible sa hardware upgrades kumpara sa Mac/MacBook (pwedeng mag-custom GPU, RAM, SSD).',
      'Gumagamit ng Registry + NTFS file system, iba sa Unix-based permissions ng macOS at Linux.',
      'Mas mataas ang background overhead at mas madalas targetin ng malware kumpara sa Linux/macOS.'
    ],
    bestFor: [
      'PC Gaming (AAA titles, VR, high-refresh monitors)',
      'Corporate Office & Enterprise IT (Excel, Active Directory, ERP, Accounting)',
      '3D CAD, Engineering software, at Custom Workstation Builds'
    ],
    speedMetrics: {
      'Boot & App Speed': 84,
      'Gaming & GPU Power': 98,
      'Battery Efficiency': 68,
      'Customization': 88,
      'Security & Privacy': 78
    },
    itCommands: [
      'ipconfig /flushdns — Clear stale DNS entries',
      'sfc /scannow — Repair corrupted Windows system files',
      'DISM /Online /Cleanup-Image /RestoreHealth — Fix OS image',
      'eventvwr.msc — Inspect critical BSOD / App crash logs'
    ]
  },
  {
    id: 'macbook',
    ring: 'core',
    name: 'MacBook (Apple Silicon)',
    shortLabel: 'MACBOOK',
    tagline: 'M-Series Unified Memory, Silent Thermals & All-Day Battery',
    accent: '#a855f7',
    logo: 'assets/holograms/logo-macbook.svg',
    x: 95, z: 95, w: 54, d: 54, h: 176, spire: true,
    kernel: 'XNU / Darwin Unix (Apple Silicon ARM64)',
    sampleTicket: 'MacBook Pro battery drain and Jamf Keychain keeps asking for password',
    features: [
      'Apple Silicon (M1–M4 series) Unified Memory Architecture: sabay na mabilis ang CPU, GPU, at Neural Engine.',
      '15–22 hours real-world battery life nang walang performance drop kahit naka-unplug sa charger.',
      'Liquid Retina XDR display, fanless MacBook Air silence, at studio-grade speakers + Force Touch trackpad.',
      'Instant wake-from-sleep, Touch ID biometric unlock, at seamless Handoff/AirDrop sa iPhone & iPad.'
    ],
    differences: [
      'Hindi tulad ng karamihan ng Windows laptops, halos pareho ang bilis ng MacBook naka-battery man o naka-plug.',
      'Soldered ang RAM at SSD (non-upgradeable after purchase), kaya mahalagang tama ang specs bago bumili.',
      'ARM64 architecture: sobrang bilis sa native apps at video rendering, pero limitado sa AAA Windows PC games.'
    ],
    bestFor: [
      'Video Editing (ProRes / Final Cut / DaVinci), Music Production (Logic/REAPER), at Graphic Design',
      'Software & Web Development (Unix terminal + Docker + native speed on the go)',
      'Remote Workers & Executives na kailangan ng all-day battery at portability'
    ],
    speedMetrics: {
      'Boot & App Speed': 96,
      'Gaming & GPU Power': 74,
      'Battery Efficiency': 99,
      'Customization': 66,
      'Security & Privacy': 94
    },
    itCommands: [
      'pmset -g batt — Check MacBook battery health & power state',
      'sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder',
      'Cmd + Option + Esc — Force Quit frozen apps / Relaunch Finder',
      'Jamf Self Service — Sync MDM corporate profiles & Wi-Fi certs'
    ]
  },
  {
    id: 'macos',
    ring: 'core',
    name: 'macOS (iMac / Mac Studio)',
    shortLabel: 'macOS',
    tagline: 'Unix-Certified Stability, Creative Polish & Ecosystem Sync',
    accent: '#60a5fa',
    logo: 'assets/holograms/logo-macos.svg',
    x: 95, z: -95, w: 52, d: 52, h: 158, spire: false,
    kernel: 'XNU / Darwin (POSIX Unix-Certified)',
    sampleTicket: 'macOS Jamf Keychain keeps asking for password and Finder frozen',
    features: [
      'POSIX-compliant Unix core na may makinis na GUI—may full Zsh terminal, Homebrew, at native dev tools.',
      'Tight Continuity integration: Universal Clipboard, iPhone Mirroring, Sidecar iPad display, at AirDrop.',
      'Built-in Time Machine incremental backups, Spotlight instant search, at FileVault encryption.',
      'Enterprise zero-touch deployment gamit ang Apple Business Manager + Jamf Pro MDM.'
    ],
    differences: [
      'Closed hardware ecosystem: opisyal lang tumatakbo sa Apple hardware (iMac, Mac mini, Mac Studio, MacBook).',
      'Mas consistent ang UI at mas kaunti ang driver conflicts kumpara sa Windows.',
      'Gumagamit ng APFS file system at Keychain Access imbes na Windows Credential Manager.'
    ],
    bestFor: [
      'Creative Studios (Audio mastering, 4K/8K video post-production, UI/UX design)',
      'iOS / macOS App Development (Xcode requires macOS)',
      'Clean, low-maintenance desktop workstations na tumatagal ng maraming taon'
    ],
    speedMetrics: {
      'Boot & App Speed': 95,
      'Gaming & GPU Power': 72,
      'Battery Efficiency': 90,
      'Customization': 65,
      'Security & Privacy': 95
    },
    itCommands: [
      'profiles status -type enrollment — Verify MDM/Jamf enrollment',
      'diskutil list — Inspect APFS containers & external volumes',
      'killall Finder — Instant refresh kapag nag-hang ang Finder',
      'Hold Power (Apple Silicon) — Boot Safe Mode / Recovery'
    ]
  },
  {
    id: 'linux',
    ring: 'core',
    name: 'Linux OS (Ubuntu / Arch / RHEL)',
    shortLabel: 'LINUX',
    tagline: 'Open-Source Powerhouse, Ultra-Fast Servers & Full Control',
    accent: '#facc15',
    logo: 'assets/holograms/logo-linux.svg',
    x: -95, z: -95, w: 54, d: 54, h: 170, spire: true,
    kernel: 'Linux Monolithic Kernel (100% Open Source)',
    sampleTicket: 'Linux nginx service failed systemctl journalctl permission chmod error',
    features: [
      '100% Open-Source at libre: pumili mula sa Ubuntu, Fedora, Debian, Arch, Kali, o Rocky/RHEL.',
      'Napakagaan sa RAM at CPU—kayang buhayin ang lumang PC o magpatakbo ng libo-libong cloud containers.',
      'Native Docker/Kubernetes performance, package managers (apt, dnf, pacman), at Bash/Zsh automation.',
      'Granular security: SELinux/AppArmor, strict file permissions (chmod/chown), at mabilis na patching.'
    ],
    differences: [
      'Total control hanggang sa kernel at desktop environment (GNOME, KDE, Hyprland)—hindi katulad ng Windows o macOS.',
      'Hindi native ang ibang commercial apps (Adobe Suite, MS Office desktop), pero malakas na ang Steam Proton.',
      'Pinaka-stable sa 24/7 servers, DevOps, at cybersecurity.'
    ],
    bestFor: [
      'Cloud Servers, Web Hosting, DevOps, Containers & Networking Appliances',
      'Cybersecurity, Penetration Testing (Kali/Parrot), at System Administration',
      'Developers at Power Users na gustong walang bloatware at full privacy'
    ],
    speedMetrics: {
      'Boot & App Speed': 96,
      'Gaming & GPU Power': 82,
      'Battery Efficiency': 84,
      'Customization': 100,
      'Security & Privacy': 97
    },
    itCommands: [
      'sudo systemctl status <service> — Check systemd unit health',
      'sudo journalctl -xe -n 50 — Inspect recent service crash logs',
      'df -h && free -m — Audit disk full issues & RAM usage',
      'ss -tulpn — View open listening ports & bound processes'
    ]
  },
  {
    id: 'android',
    ring: 'mobile',
    name: 'Android OS (HyperOS / OneUI / Pixel)',
    shortLabel: 'ANDROID',
    tagline: 'Open Mobile Ecosystem, Sideloading & Hardware Variety',
    accent: '#3ddc84',
    logo: 'assets/holograms/logo-android.svg',
    x: -215, z: 35, w: 46, d: 46, h: 138, spire: false,
    kernel: 'Modified Linux Kernel (AOSP Open Source)',
    sampleTicket: 'Redmi phone app crash and suspicious antivirus popup on HyperOS',
    features: [
      'Full file system access, USB OTG, APK sideloading, custom launchers, at split-screen multitasking.',
      'Napakalawak na choices: budget hanggang flagship, foldables, 120W fast charging (Redmi/Xiaomi/Samsung).',
      'Deep Google ecosystem & AI integration, plus Android Work Profile para hiwalay ang personal at office data.',
      'Support para sa emulators, custom ROMs, Termux Linux CLI, at high-FPS mobile gaming.'
    ],
    differences: [
      'Mas malaya kaysa iOS: pwedeng mag-install ng APKs, magpalit ng default apps, at mag-access ng folders na parang PC.',
      'Fragmented ang OS updates depende sa brand (Pixel/Samsung 7 yrs; ibang brands mas maikli).',
      'Dahil open sa sideloading, mas mataas ang risk ng fake antivirus popups o malicious APKs.'
    ],
    bestFor: [
      'Power Users, Customization Lovers, at Mobile Gamers (high FPS + fast charging)',
      'Budget-to-Flagship value seekers at developers testing APKs/PWAs',
      'Direct file transfers sa Windows PC nang walang restrictive software'
    ],
    speedMetrics: {
      'Boot & App Speed': 90,
      'Gaming & GPU Power': 91,
      'Battery Efficiency': 86,
      'Customization': 98,
      'Security & Privacy': 82
    },
    itCommands: [
      'Toggle Airplane Mode (10s) — Refresh cellular & Wi-Fi radios',
      'Settings > Apps > Clear Cache — Fix crashing apps without data loss',
      'Chrome > Site Settings > Notifications — Block fake virus popups',
      'adb devices / adb logcat — Pull live Android crash logs via PC'
    ]
  },
  {
    id: 'ios',
    ring: 'mobile',
    name: 'iOS (iPhone)',
    shortLabel: 'iOS',
    tagline: 'Fluid Animations, Tight Security & Longest App Optimization',
    accent: '#e2e8f0',
    logo: 'assets/holograms/logo-ios.svg',
    x: 215, z: 35, w: 46, d: 46, h: 144, spire: false,
    kernel: 'XNU / Darwin (Apple A-Series ARM64)',
    sampleTicket: 'iPhone Wi-Fi keeps disconnecting and corporate email app frozen on iOS',
    features: [
      'Napakakinis na 120Hz ProMotion animations at top-tier single-core speed mula sa Apple A-series chips.',
      'Strict App Store sandboxing, Face ID Secure Enclave, App Tracking Transparency, at Lockdown Mode.',
      'Sabay-sabay ang Day-1 OS security updates sa lahat ng supported iPhones (5–7+ years support).',
      'Consistent camera video quality (ProRes/Dolby Vision) at best-in-class social media app optimization.'
    ],
    differences: [
      'Mas sarado kaysa Android: limitado ang sideloading, mas restricted ang background file system.',
      'Halos zero bloatware at mas predictable ang performance kahit ilang taon na ang device.',
      'Pinakamalakas kapag kasama ng MacBook, AirPods, at Apple Watch (seamless handoff & iCloud).'
    ],
    bestFor: [
      'Content Creators (video stabilization, social media uploads, ProRes)',
      'Users na gustong simple, secure, high resale value, at long-term updates',
      'Enterprise executives na gumagamit ng Apple ecosystem'
    ],
    speedMetrics: {
      'Boot & App Speed': 96,
      'Gaming & GPU Power': 93,
      'Battery Efficiency': 92,
      'Customization': 62,
      'Security & Privacy': 96
    },
    itCommands: [
      'Settings > General > Transfer or Reset > Reset Network Settings',
      'Offload App — Clear corrupted app binaries while keeping user data',
      'Volume Up > Volume Down > Hold Side Button — Hard Force Restart',
      'Settings > General > VPN & Device Management — Check MDM certs'
    ]
  },
  {
    id: 'chromeos',
    ring: 'mobile',
    name: 'ChromeOS',
    shortLabel: 'CHROMEOS',
    tagline: 'Ultra-Light Cloud OS, Instant 6-Second Boot & Zero-Hassle Updates',
    accent: '#4ade80',
    logo: 'assets/holograms/logo-chromeos.svg',
    x: 0, z: 220, w: 48, d: 48, h: 112, spire: false,
    kernel: 'Gentoo-based Linux Kernel (Verified Boot)',
    sampleTicket: 'Chromebook stuck offline and cannot load Google Workspace apps',
    features: [
      'Boot time na wala pang 8 seconds, automatic background A/B updates, at Verified Boot security.',
      'Built around Google Workspace & PWAs, pero may Android App support at Crostini Linux container.',
      'Sobrang gaan—tumatakbo nang mabilis kahit sa 4GB–8GB RAM laptops at matipid sa battery.'
    ],
    differences: [
      'Cloud-first: hindi kaya ang heavy local Windows/macOS apps (Adobe Premiere, AAA PC games).',
      'Halos immune sa traditional Windows viruses dahil read-only ang root OS partition.'
    ],
    bestFor: [
      'Students, Schools, Call Centers, at Browser-based Remote Workers (Cloud ITSM/CRM)',
      'Fast, affordable secondary laptops na mahaba ang battery life'
    ],
    speedMetrics: {
      'Boot & App Speed': 97,
      'Gaming & GPU Power': 42,
      'Battery Efficiency': 94,
      'Customization': 58,
      'Security & Privacy': 93
    },
    itCommands: [
      'Ctrl + Shift + Alt + R — Quick Powerwash factory reset',
      'chrome://network — Inspect Wi-Fi, VPN, and DNS logs',
      'Refresh + Power — Hardware EC reset for frozen Chromebooks',
      'Enable Linux Dev Environment (Crostini) for Bash/VS Code'
    ]
  },
  {
    id: 'active_directory',
    ring: 'infra',
    name: 'Active Directory & Identity',
    shortLabel: 'AD / IAM',
    tagline: 'Central Enterprise Authentication, GPO & Account Security',
    accent: '#22d3ee',
    logo: 'assets/holograms/logo-ad.svg',
    x: 0, z: -225, w: 56, d: 56, h: 150, spire: true,
    kernel: 'Windows Server / Entra ID Hybrid Directory',
    sampleTicket: 'User account locked out in Active Directory Event ID 4740 MFA issue',
    features: [
      'Single Sign-On (SSO), Kerberos/LDAP authentication, at centralized Group Policy Objects (GPO).',
      'Role-Based Access Control (RBAC), Security Groups, at Conditional Access MFA enforcement.',
      'Audit trails para sa logins, account lockouts (Event ID 4740), at privilege escalations.'
    ],
    differences: [
      'Ito ang "brain" na kumokontrol sa libo-libong Windows/Mac endpoints sa corporate network.',
      'Hybrid setups combine on-prem Active Directory with cloud Microsoft Entra ID.'
    ],
    bestFor: [
      'Enterprise L1/L2 Service Desk Administration & Identity Management',
      'Enforcing company-wide security policies, mapped drives, at password rules'
    ],
    speedMetrics: {
      'Boot & App Speed': 88,
      'Gaming & GPU Power': 20,
      'Battery Efficiency': 85,
      'Customization': 92,
      'Security & Privacy': 96
    },
    itCommands: [
      'Event ID 4740 — Find exact machine causing AD account lockout',
      'gpupdate /force — Force immediate Group Policy sync on client',
      'net user <username> /domain — Check account expiry & lockout state',
      'Verify caller identity strictly before any password/MFA reset'
    ]
  },
  {
    id: 'network',
    ring: 'infra',
    name: 'Network, DNS & VPN Core',
    shortLabel: 'NETWORK',
    tagline: 'Packet Routing, DNS Resolution, Firewalls & Encrypted Tunnels',
    accent: '#06b6d4',
    logo: 'assets/holograms/logo-network.svg',
    x: -205, z: -155, w: 50, d: 50, h: 128, spire: true,
    kernel: 'TCP/IP Stack · BGP · WireGuard / IPSec VPN',
    sampleTicket: 'Wi-Fi connected on Windows PC but no internet and VPN DNS error',
    features: [
      'Controls DHCP IP assignment, DNS hostname translation, VLAN segmentation, at Firewall rules.',
      'Encrypted remote access via IPSec, OpenVPN, WireGuard, o Zero-Trust Network Access (ZTNA).',
      'Latency monitoring, QoS prioritization para sa VoIP/Teams calls, at redundant ISP failover.'
    ],
    differences: [
      'Cross-platform backbone: kapag nag-down ang DNS o Gateway, apektado sabay-sabay ang Windows, Mac, Linux, at Phones.'
    ],
    bestFor: [
      'Diagnosing "Connected, No Internet", slow VPN tunnels, at packet loss',
      'Connecting remote European/global employees securely to office resources'
    ],
    speedMetrics: {
      'Boot & App Speed': 94,
      'Gaming & GPU Power': 85,
      'Battery Efficiency': 90,
      'Customization': 95,
      'Security & Privacy': 95
    },
    itCommands: [
      'ping 8.8.8.8 vs ping google.com — Isolate IP vs DNS outage',
      'tracert / traceroute <host> — Locate exact failing router hop',
      'nslookup <domain> — Verify active DNS resolver response',
      'ipconfig /release && ipconfig /renew — Pull fresh DHCP lease'
    ]
  },
  {
    id: 'cloud',
    ring: 'infra',
    name: 'Cloud & Containers (Docker/K8s)',
    shortLabel: 'CLOUD / K8S',
    tagline: 'Elastic Scalability, Microservices & Modern DevOps Automation',
    accent: '#818cf8',
    logo: 'assets/holograms/logo-cloud.svg',
    x: 205, z: -155, w: 50, d: 50, h: 142, spire: true,
    kernel: 'Linux Containers · AWS / GCP / Azure',
    sampleTicket: 'Docker container restarting crashloopbackoff and cloud API timeout',
    features: [
      'Containers (Docker) package code + dependencies para "works everywhere" mula laptop hanggang production.',
      'Kubernetes auto-healing, load balancing, rolling zero-downtime deployments, at Terraform IaC.',
      'Global CDN caching at serverless functions para sa instant scaling.'
    ],
    differences: [
      'Mas magaan ang containers kaysa traditional Virtual Machines (VMs) dahil nagsha-share sila ng host Linux kernel.'
    ],
    bestFor: [
      'High-availability SaaS web apps, AI APIs, at scalable enterprise platforms',
      'CI/CD automated testing & GitHub Actions deployment pipelines'
    ],
    speedMetrics: {
      'Boot & App Speed': 98,
      'Gaming & GPU Power': 88,
      'Battery Efficiency': 92,
      'Customization': 96,
      'Security & Privacy': 94
    },
    itCommands: [
      'docker ps -a && docker logs --tail 50 <id> — Inspect container crashes',
      'kubectl get pods -A — Check CrashLoopBackOff or Pending pods',
      'curl -I https://<endpoint> — Verify HTTP status & TLS headers',
      'Check cloud IAM permissions & security group ingress rules'
    ]
  },
  {
    id: 'security',
    ring: 'infra',
    name: 'Cybersecurity & Zero-Trust',
    shortLabel: 'SECURITY',
    tagline: 'EDR Defense, Phishing Containment, SIEM & Encryption',
    accent: '#c084fc',
    logo: 'assets/holograms/logo-security.svg',
    x: -165, z: 185, w: 48, d: 48, h: 134, spire: false,
    kernel: 'Zero-Trust · EDR / XDR · SIEM Analytics',
    sampleTicket: 'User clicked suspicious phishing email link and malware popup appeared',
    features: [
      'Real-time Endpoint Detection & Response (CrowdStrike, Defender for Endpoint, SentinelOne).',
      'Phishing email filtering (SPF/DKIM/DMARC), passwordless FIDO2 keys, at full-disk encryption.',
      'Incident containment: instant network isolation ng compromised workstation bago kumalat ang ransomware.'
    ],
    differences: [
      'Defense-in-depth mindset: hindi umaasa sa iisang antivirus lang—sinusubaybayan ang identity, network, at device behavior.'
    ],
    bestFor: [
      'Stopping ransomware, credential theft, at social engineering attacks',
      'Protecting EU/GDPR client data and passing SOC2 / ISO 27001 audits'
    ],
    speedMetrics: {
      'Boot & App Speed': 90,
      'Gaming & GPU Power': 30,
      'Battery Efficiency': 88,
      'Customization': 90,
      'Security & Privacy': 100
    },
    itCommands: [
      'Disconnect affected device from Wi-Fi / Ethernet immediately',
      'Revoke active OAuth/Entra sessions & force password + MFA reset',
      'Inspect email headers (SPF/DKIM/Return-Path) for spoofing',
      'Escalate immediately to SOC / L2 Security with full IOCs'
    ]
  },
  {
    id: 'printers',
    ring: 'infra',
    name: 'Printers & Peripherals Hub',
    shortLabel: 'PRINTERS',
    tagline: 'Print Spoolers, Network Queues, PCL6/PS Drivers & Hardware Care',
    accent: '#2dd4bf',
    logo: 'assets/holograms/logo-printer.svg',
    x: 165, z: 185, w: 48, d: 48, h: 108, spire: false,
    kernel: 'IPP / TCP Port 9100 · CUPS (Mac/Linux) · Spooler (Win)',
    sampleTicket: 'Office printer paper jam and spooler offline',
    features: [
      'Networked multi-function printers (MFP) using standard TCP/IP Port 9100, IPP Everywhere, o AirPrint.',
      'Managed print queues via Windows Print Server o CUPS (macOS/Linux) plus Pull-Printing badge release.',
      'Hardware diagnostics para sa paper jams, fuser units, drum/toner levels, at SMB scan-to-folder.'
    ],
    differences: [
      'Windows uses Print Spooler + PCL6/PostScript drivers; macOS at Linux rely on CUPS + driverless IPP AirPrint.'
    ],
    bestFor: [
      'Fast L1 ticket wins: clearing stuck queues, resolving offline states, at routing backup printers'
    ],
    speedMetrics: {
      'Boot & App Speed': 76,
      'Gaming & GPU Power': 10,
      'Battery Efficiency': 80,
      'Customization': 72,
      'Security & Privacy': 84
    },
    itCommands: [
      'Restart-Service Spooler — Quick PowerShell spooler restart',
      'Clear stuck files in C:\\Windows\\System32\\spool\\PRINTERS',
      'ping <printer-ip> — Confirm printer is reachable on the VLAN',
      'Route user to backup network printer while clearing fuser jam'
    ]
  }
];
