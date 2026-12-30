/**
 * DIGIPLAY MASTER DATA REPOSITORY
 * Contains:
 * - QUESTION_BANK (90 quiz questions across 9 digital forensic domains)
 * - CASE_DOSSIERS (Investigation storylines for Case 1, Case 2, Case 3)
 * - CASE_EVIDENCE_MAP (30 forensic artifacts with 3D coordinates and descriptions)
 * - SPECIFIC_EVIDENCE_HINTS (Targeted hints for all 30 artifacts)
 */
(function(root) {

const QUESTION_BANK = {
  "Windows Forensics": [
    { diff: "Easy", q: "Which Windows tool displays system event logs and error messages?", opts: ["Event Viewer (eventvwr.msc)", "Calculator", "Notepad", "Paint"], ans: 0 },
    { diff: "Easy", q: "Where is user desktop data and personal files stored in Windows by default?", opts: ["C:\\Users\\<Username>", "C:\\Windows\\System32", "C:\\Program Files", "C:\\Drivers"], ans: 0 },
    { diff: "Easy", q: "What is the built-in Windows antivirus tool called?", opts: ["Windows Defender / Security", "WinZip", "Control Panel", "Task Scheduler"], ans: 0 },
    { diff: "Medium", q: "Which file holds recent user activities and desktop settings?", opts: ["NTUSER.DAT", "boot.ini", "hosts", "system.dll"], ans: 0 },
    { diff: "Medium", q: "What folder contains Windows temporary files that can be safely deleted?", opts: ["%TEMP%", "C:\\Windows\\System32", "C:\\Recovery", "C:\\ProgramData\\Microsoft"], ans: 0 },
    { diff: "Medium", q: "Which shortcut opens the Windows Task Manager?", opts: ["Ctrl + Shift + Esc", "Alt + F4", "Win + L", "Ctrl + P"], ans: 0 },
    { diff: "Advanced", q: "What Windows feature automatically saves point-in-time file copies for recovery?", opts: ["Volume Shadow Copy (VSS)", "Disk Defragmenter", "BitLocker", "Disk Management"], ans: 0 },
    { diff: "Advanced", q: "What is the main file table that tracks all files on an NTFS drive?", opts: ["Master File Table (MFT)", "Partition Table", "BIOS", "RAM"], ans: 0 },
    { diff: "Advanced", q: "Which utility encrypts full Windows hard drives for security?", opts: ["BitLocker", "Windows Update", "Paint 3D", "Cortana"], ans: 0 },
    { diff: "Advanced", q: "What file format do Windows 10/11 Event Logs use?", opts: [".evtx", ".mp3", ".doc", ".png"], ans: 0 }
  ],
  "Linux Forensics": [
    { diff: "Easy", q: "What command lists files and directories in Linux?", opts: ["ls", "pwd", "whoami", "exit"], ans: 0 },
    { diff: "Easy", q: "What command shows the current working directory path in Linux?", opts: ["pwd", "cd", "mkdir", "top"], ans: 0 },
    { diff: "Easy", q: "What is the root administrative user called in Linux?", opts: ["root", "admin", "system", "supervisor"], ans: 0 },
    { diff: "Medium", q: "Which directory stores system log files in Linux?", opts: ["/var/log", "/bin", "/home", "/lib"], ans: 0 },
    { diff: "Medium", q: "Where is user command history saved by default in Bash?", opts: ["~/.bash_history", "/tmp/history.txt", "/etc/history", "/dev/null"], ans: 0 },
    { diff: "Medium", q: "Which command displays active system processes and RAM usage in real-time?", opts: ["top / htop", "cat", "echo", "chmod"], ans: 0 },
    { diff: "Advanced", q: "Which file stores local user account names and IDs in Linux?", opts: ["/etc/passwd", "/etc/hosts", "/etc/resolv.conf", "/etc/network"], ans: 0 },
    { diff: "Advanced", q: "Which file stores encrypted user password hashes in Linux?", opts: ["/etc/shadow", "/etc/fstab", "/etc/shells", "/var/mail"], ans: 0 },
    { diff: "Advanced", q: "Which command grants temporary superuser privileges to a command?", opts: ["sudo", "grep", "find", "tar"], ans: 0 },
    { diff: "Advanced", q: "What special folder contains virtual process information in Linux?", opts: ["/proc", "/mnt", "/media", "/boot"], ans: 0 }
  ],
  "Memory Forensics": [
    { diff: "Easy", q: "What is RAM short for?", opts: ["Random Access Memory", "Read Access Media", "Rapid Application Module", "Remote Array Matrix"], ans: 0 },
    { diff: "Easy", q: "What happens to data in RAM when a computer is powered off?", opts: ["It is erased (volatile)", "It is saved forever", "It is sent to the printer", "It turns into a PDF"], ans: 0 },
    { diff: "Easy", q: "Why do investigators dump RAM early during a cyber incident?", opts: ["To capture running processes and passwords before power loss", "To clean disk space", "To speed up Wi-Fi", "To format the computer"], ans: 0 },
    { diff: "Medium", q: "Which famous open-source framework is used to analyze RAM dumps?", opts: ["Volatility", "Photoshop", "Excel", "VLC Player"], ans: 0 },
    { diff: "Medium", q: "What file extension is commonly used for raw memory dumps?", opts: [".raw / .dmp / .mem", ".mp4", ".docx", ".zip"], ans: 0 },
    { diff: "Medium", q: "Which Windows process manages user logons and security tokens?", opts: ["lsass.exe", "notepad.exe", "calc.exe", "mspaint.exe"], ans: 0 },
    { diff: "Advanced", q: "What is malware called that runs only in RAM without creating disk files?", opts: ["Fileless malware / Memory-only malware", "Macro virus", "Trojan horse", "Adware"], ans: 0 },
    { diff: "Advanced", q: "Which Volatility command lists active running processes from a RAM dump?", opts: ["pslist / pstree", "netstat", "ipconfig", "diskpart"], ans: 0 },
    { diff: "Advanced", q: "What does a crash dump file (.dmp) contain?", opts: ["Snapshot of system memory when a critical error occurred", "Browser cookies", "Installed games", "Audio recordings"], ans: 0 },
    { diff: "Advanced", q: "What Volatility plugin helps detect hidden code injected into memory?", opts: ["malfind", "ping", "tracert", "dir"], ans: 0 }
  ],
  "Network Forensics": [
    { diff: "Easy", q: "What protocol is used to browse secure encrypted websites?", opts: ["HTTPS (Port 443)", "FTP", "Telnet", "SMTP"], ans: 0 },
    { diff: "Easy", q: "What popular tool is used to capture and analyze network packets?", opts: ["Wireshark", "Wordpad", "Paint", "Calculator"], ans: 0 },
    { diff: "Easy", q: "What is an IP address used for?", opts: ["Uniquely identifying a device on a network", "Storing photos", "Playing music", "Formatting hard drives"], ans: 0 },
    { diff: "Medium", q: "What standard file extension is used for captured network packets?", opts: [".pcap / .pcapng", ".txt", ".exe", ".png"], ans: 0 },
    { diff: "Medium", q: "Which service translates domain names (like google.com) into IP addresses?", opts: ["DNS (Domain Name System)", "DHCP", "FTP", "SSH"], ans: 0 },
    { diff: "Medium", q: "What protocol automatically assigns IP addresses to devices on a network?", opts: ["DHCP", "DNS", "HTTP", "SNMP"], ans: 0 },
    { diff: "Advanced", q: "What is an unauthorized attempt to scan multiple network ports called?", opts: ["Port Scan", "Screen Capture", "Defragmentation", "System Restore"], ans: 0 },
    { diff: "Advanced", q: "What protocol is used to securely log into remote Linux servers via command line?", opts: ["SSH (Port 22)", "HTTP", "POP3", "RDP"], ans: 0 },
    { diff: "Advanced", q: "What type of attack floods a server with traffic to make it unavailable?", opts: ["DDoS (Distributed Denial of Service)", "Phishing", "Keylogging", "Shoulder Surfing"], ans: 0 },
    { diff: "Advanced", q: "What Wireshark filter display expression isolates HTTP traffic?", opts: ["http", "ip.addr", "dns", "frame"], ans: 0 }
  ],
  "Email Forensics": [
    { diff: "Easy", q: "What is a deceptive email designed to steal passwords called?", opts: ["Phishing Email", "Spam filter", "Newsletter", "Auto-reply"], ans: 0 },
    { diff: "Easy", q: "What standard file extension is used for individual saved email messages?", opts: [".eml / .msg", ".jpg", ".exe", ".mp3"], ans: 0 },
    { diff: "Easy", q: "Which email header field shows who sent the email?", opts: ["From:", "To:", "Subject:", "Date:"], ans: 0 },
    { diff: "Medium", q: "Which email header field shows the topic or title of the email?", opts: ["Subject:", "Bcc:", "Cc:", "Reply-To:"], ans: 0 },
    { diff: "Medium", q: "What type of email file attachment often contains hidden malicious code?", opts: [".iso / .exe / .zip", ".txt", ".jpg", ".mp3"], ans: 0 },
    { diff: "Medium", q: "What does Bcc stand for in email sending?", opts: ["Blind Carbon Copy", "Basic Mail Code", "Binary Communication Channel", "Backup Copy Center"], ans: 0 },
    { diff: "Advanced", q: "What email authentication record specifies authorized sending mail servers for a domain?", opts: ["SPF (Sender Policy Framework)", "HTML", "URL", "PDF"], ans: 0 },
    { diff: "Advanced", q: "What email standard adds a digital cryptographic signature to emails?", opts: ["DKIM", "FTP", "DHCP", "DNS"], ans: 0 },
    { diff: "Advanced", q: "What Microsoft Outlook data file stores emails and calendar items locally on disk?", opts: [".pst / .ost", ".docx", ".xlsx", ".pptx"], ans: 0 },
    { diff: "Advanced", q: "Which email header section lists every mail server the message passed through?", opts: ["Received: headers", "Body:", "Footer:", "Attachment:"], ans: 0 }
  ],
  "Mobile Forensics": [
    { diff: "Easy", q: "What command-line tool connects an Android phone to a computer via USB?", opts: ["ADB (Android Debug Bridge)", "iTunes", "Bluetooth", "AirDrop"], ans: 0 },
    { diff: "Easy", q: "What lightweight database format is used by most mobile apps to store chat logs?", opts: ["SQLite", "Oracle", "MongoDB", "Cassandra"], ans: 0 },
    { diff: "Easy", q: "What useful location data can be embedded inside smartphone camera photos?", opts: ["GPS Coordinates (Exif data)", "Wi-Fi Password", "SIM PIN", "Device Serial"], ans: 0 },
    { diff: "Medium", q: "What unique 15-digit number identifies a mobile phone hardware device globally?", opts: ["IMEI", "IP Address", "MAC Address", "Zip Code"], ans: 0 },
    { diff: "Medium", q: "What card inside a mobile phone connects it to a cellular network carrier?", opts: ["SIM Card", "SD Card", "Graphics Card", "Sound Card"], ans: 0 },
    { diff: "Medium", q: "What Apple desktop application was traditionally used to back up iOS devices?", opts: ["iTunes / Finder", "Safari", "Keynote", "GarageBand"], ans: 0 },
    { diff: "Advanced", q: "What type of extraction makes an exact bit-by-bit copy of a mobile phone's flash memory?", opts: ["Physical Extraction", "Logical Extraction", "Screenshot", "Manual Recording"], ans: 0 },
    { diff: "Advanced", q: "What file extension do iOS configuration and app preference files use?", opts: [".plist (Property List)", ".exe", ".bat", ".dll"], ans: 0 },
    { diff: "Advanced", q: "What security feature encrypts Android user data at rest on modern phones?", opts: ["File-Based Encryption (FBE)", "Airplane Mode", "Auto-Rotate", "Dark Mode"], ans: 0 },
    { diff: "Advanced", q: "What specialized commercial hardware/software is widely used by law enforcement for phone forensics?", opts: ["Cellebrite / MSAB XRY", "Wireshark", "WinRAR", "Notepad++"], ans: 0 }
  ],
  "Browser Forensics": [
    { diff: "Easy", q: "What are small text files stored by websites on your computer to remember login sessions?", opts: ["Cookies", "Bookmarks", "Downloads", "Themes"], ans: 0 },
    { diff: "Easy", q: "What browser feature saves a record of all websites you have visited?", opts: ["Browser History", "Cache", "Incognito", "Extensions"], ans: 0 },
    { diff: "Easy", q: "Where does Google Chrome store browser history on Windows?", opts: ["AppData\\Local\\Google\\Chrome\\User Data\\Default\\History", "C:\\Windows", "C:\\Program Files", "C:\\Temp"], ans: 0 },
    { diff: "Medium", q: "What database engine format does Google Chrome use to store history and web data?", opts: ["SQLite 3", "XML", "JSON", "TXT"], ans: 0 },
    { diff: "Medium", q: "What browser mode attempts to prevent search history and cookies from being saved locally?", opts: ["Incognito / Private Browsing", "Full Screen Mode", "Developer Mode", "Desktop Mode"], ans: 0 },
    { diff: "Medium", q: "What temporary browser folder stores web images and pages to speed up future loading?", opts: ["Browser Cache", "Downloads Folder", "Recycle Bin", "Desktop"], ans: 0 },
    { diff: "Advanced", q: "Which file in Mozilla Firefox stores browsing history and saved bookmarks?", opts: ["places.sqlite", "history.txt", "bookmarks.doc", "log.xml"], ans: 0 },
    { diff: "Advanced", q: "How are saved passwords protected in Google Chrome on Windows?", opts: ["Encrypted using Windows DPAPI", "Saved in plain text", "Sent to email", "Stored on printer"], ans: 0 },
    { diff: "Advanced", q: "What browser file tracks installed add-ons and browser extensions?", opts: ["manifest.json", "index.html", "style.css", "autorun.inf"], ans: 0 },
    { diff: "Advanced", q: "What timestamp format is used by Chromium browsers (microseconds since Jan 1, 1601)?", opts: ["WebKit Timestamp", "Unix Timestamp", "ISO Date", "Julian Date"], ans: 0 }
  ],
  "Malware Analysis": [
    { diff: "Easy", q: "What is software designed to cause harm or steal data called?", opts: ["Malware", "Firmware", "Shareware", "Freeware"], ans: 0 },
    { diff: "Easy", q: "What is an isolated, safe test environment used to run and observe malware behavior?", opts: ["Sandbox", "Web Browser", "Text Editor", "Printer"], ans: 0 },
    { diff: "Easy", q: "What type of malware encrypts your files and demands payment to unlock them?", opts: ["Ransomware", "Adware", "Spyware", "Keylogger"], ans: 0 },
    { diff: "Medium", q: "What is the difference between Static and Dynamic malware analysis?", opts: ["Static examines code without executing; Dynamic runs malware in a sandbox", "Static runs malware; Dynamic only reads text", "No difference", "Static requires Wi-Fi"], ans: 0 },
    { diff: "Medium", q: "What Sysinternals tool monitors process, file system, and registry activity in real time?", opts: ["Process Monitor (ProcMon)", "Calculator", "Wordpad", "Paint"], ans: 0 },
    { diff: "Medium", q: "What type of malware records your keystrokes to steal passwords?", opts: ["Keylogger", "Ransomware", "Worm", "Rootkit"], ans: 0 },
    { diff: "Advanced", q: "What free open-source reverse engineering tool was released by the NSA?", opts: ["Ghidra", "IDA Pro", "OllyDbg", "Wireshark"], ans: 0 },
    { diff: "Advanced", q: "What pattern-matching rule language is used by security analysts to classify malware samples?", opts: ["YARA", "HTML", "CSS", "SQL"], ans: 0 },
    { diff: "Advanced", q: "What executable file section (.text / .data / .rsrc) contains the actual machine instructions?", opts: [".text", ".rsrc", ".reloc", ".idata"], ans: 0 },
    { diff: "Advanced", q: "What technique hides malicious code inside a legitimate process memory space?", opts: ["Process Injection", "Disk Formatting", "Defragmentation", "Port Forwarding"], ans: 0 }
  ],
  "File Systems & Incident Response": [
    { diff: "Easy", q: "What is the main goal of the Containment phase in Incident Response?", opts: ["Stop the attack from spreading further", "Format all computers", "Write press release", "Delete logs"], ans: 0 },
    { diff: "Easy", q: "What does C2 stand for in cyber incident response?", opts: ["Command and Control", "Cyber Center", "Computer Code", "Central Core"], ans: 0 },
    { diff: "Easy", q: "What is a decoy computer system set up to attract and study attackers called?", opts: ["Honeypot", "Firewall", "Router", "Switch"], ans: 0 },
    { diff: "Medium", q: "What hardware device is connected to a hard drive to prevent any data modification during forensic imaging?", opts: ["Hardware Write-Blocker", "USB Hub", "Network Card", "Power Strip"], ans: 0 },
    { diff: "Medium", q: "What documentation proves who handled evidence, when it was transferred, and where it was stored?", opts: ["Chain of Custody", "User Manual", "Privacy Policy", "Terms of Service"], ans: 0 },
    { diff: "Medium", q: "What mechanism in modern file systems logs changes before writing them to prevent disk corruption?", opts: ["Journaling", "Compression", "Defragmentation", "Partitioning"], ans: 0 },
    { diff: "Advanced", q: "What framework created by MITRE maps real-world adversary tactics and techniques?", opts: ["MITRE ATT&CK", "ISO 9001", "GDPR", "OWASP"], ans: 0 },
    { diff: "Advanced", q: "What is the Order of Volatility rule in forensic evidence collection?", opts: ["Collect RAM and active network connections before powered-off hard drives", "Image disk first, RAM last", "Read printed paper first", "Take photos last"], ans: 0 },
    { diff: "Advanced", q: "What standard file system is used by modern Apple macOS computers?", opts: ["APFS (Apple File System)", "NTFS", "FAT32", "EXT4"], ans: 0 },
    { diff: "Advanced", q: "What are the first few unique bytes at the start of a file used to identify its file type called?", opts: ["Magic Bytes / File Signature", "Extension", "File Name", "File Size"], ans: 0 }
  ]
};

const CASE_DOSSIERS = {
  1: {
    title: "THE SUSPICIOUS OFFICE",
    story: "At 23:45 PM, automated SIEM security alerts flagged suspicious unauthorized activity on Executive Assistant Alex's primary terminal. Physical security logs reveal an unidentified individual entering the executive suite at 23:40 PM using a spoofed keycard. Digital surveillance footage captured brief tampering in the room before camera signals were temporarily disrupted. Your mission: conduct a thorough forensic sweep of the office, discover all 10 digital and physical artifacts, and reconstruct the attack chain."
  },
  2: {
    title: "INSIDER THEFT — HOTEL SUITE",
    story: "Following a critical intellectual property leak investigation, a senior software architect suspected of exfiltrating confidential corporate source code was tracked to a luxury hotel suite. Surveillance reports indicate an illicit midnight meeting with an external broker. Federal law enforcement obtained an emergency search warrant and secured the premises immediately after the suspect vacated. Conduct a forensic examination of the suite to secure all 10 evidentiary items before forensic integrity is compromised."
  },
  3: {
    title: "RANSOMWARE INCIDENT — SOC SERVER ROOM",
    story: "At 03:15 AM, critical infrastructure monitors in the SOC server room triggered emergency alarms as a catastrophic cyber incident unfolded. Systems across primary network storage arrays began rapidly corrupting, rendering data unavailable across corporate departments. Main monitoring displays froze, presenting a ransomware countdown demanding a cryptocurrency payment. Search the server room, inspect the hardware racks and workstation, and isolate all 10 critical forensic artifacts."
  },
  4: {
    title: "ATM SKIMMING & CARD FRAUD — DARK WORKSHOP",
    story: "Financial crimes investigators raided a clandestine electronics basement linked to 47 compromised bank ATMs across the metro grid. Next to a disassembled stolen ATM kiosk sits a workbench with a green measurement mat, custom-molded card readers, wireless PIN-capture modules, and cloned EMV stock. Sweep the workshop bench, shelving, and floor to secure all 10 hardware & financial fraud artifacts."
  },
  5: {
    title: "ROGUE DRONE & RF INTERCEPT — ROOFTOP DECK",
    story: "Under a starlit midnight sky, corporate RF intrusion sensors detected rogue Wi-Fi deauthentication floods and an unauthorized drone hovering near the executive penthouse data floor. Security swept the adjacent building's rooftop deck and recovered an abandoned surveillance rig before the operator fled through the stairwell hatch. Examine the rough rooftop deck, parapet, equipment crate, and field table to document all 10 RF, drone, and geolocation artifacts."
  },
  6: {
    title: "DEEPFAKE EXTORTION — MEDIA FORGERY STUDIO",
    story: "A synthetic video call and cloned voice message impersonating a CFO authorized a fraudulent $1.8M wire transfer. Law enforcement traced the VoIP spoof gateway to a fully soundproofed creator studio with softbox lighting and a side-wall green screen. Search the studio desk, tripod camera, and workstation rig to secure all 10 multimedia forgery, voice-cloning, and live deepfake injection artifacts."
  },
  7: {
    title: "SUPPLY-CHAIN IMPLANT — PORT CONTAINER BAY",
    story: "Customs cyber-interdiction teams halted an unscheduled midnight freight shipment after X-ray anomalies flagged modified enterprise hardware bound for federal data centers. Inside an open 20-ft corrugated steel shipping container parked under twilight port cranes, investigators uncovered a clandestine hardware-implant workbench. Inspect the corrugated bay, wooden pallets, and steel table to recover all 10 supply-chain tampering and maritime logistics artifacts."
  },
  8: {
    title: "SMART VAULT HEIST — BANK SAFETY-DEPOSIT ROOM",
    story: "Overnight vault telemetry silently dropped offline inside a luxury subterranean bank safety-deposit suite where 14 brass deposit boxes were opened without triggering physical sirens. An open circular steel vault door, laser tripwire bypass rig, and a rolling locksmith cart remain untouched in front of the dark veined-marble chamber. Sweep the mahogany customer table, locksmith cart, and alarm panel to secure all 10 physical-cyber vault heist artifacts."
  },
  9: {
    title: "MEDICAL IoT SABOTAGE — HOSPITAL ICU",
    story: "Clinical engineering triggered a Code Amber cyber alert after an ICU smart infusion pump delivered anomalous bolus commands and central patient telemetry waveforms froze during a night shift. Hospital security locked down Isolation Bay 03 and preserved the biomed crash cart untouched for digital forensics. Sweep the ICU bedside, infusion stand, and stainless crash cart to secure all 10 healthcare IoT artifacts."
  },
  10: {
    title: "AVIONICS SPOOFING — AIRPORT ATC TOWER",
    story: "At 01:40 AM, phantom ghost aircraft targets flooded primary approach radar while spoofed ADS-B transponders triggered false runway incursion alarms across Sector 07. Federal aviation cyber teams isolated the midnight tower shift console after an unauthorized engineer accessed the avionics test rack beneath the glass cab. Sweep the wraparound ATC control-tower radar desks and avionics bay to recover all 10 aviation & RF spoofing artifacts."
  }
};

const CASE_EVIDENCE_MAP = {
  1: [
    { id: "usb",      name: "USB DRIVE",        pos: [-0.4, 0.76, 0.4],   desc: "USB containing a reverse shell payload script." },
    { id: "sticky",   name: "STICKY NOTE PASSWORD", pos: [0.5, 0.751, 0.3], desc: "Sticky note with written credentials." },
    { id: "phone",    name: "MOBILE PHONE",     pos: [-0.25, 0.756, 0.4], desc: "Locked smartphone with some message notification on lock screen." },
    { id: "invoice",  name: "FAKE INVOICE",     pos: [-1.8, 0.745, -0.2], desc: "Fake invoice document." },
    { id: "hdd",      name: "HDD",              pos: [-0.9, 0.765, -0.2], desc: "External hard drive." },
    { id: "router",   name: "ROUTER",           pos: [2.0, 1.23, -1.2],   desc: "Router containing logs, IDs, traffic volume, visited domains or IP, active devices, etc..." },
    { id: "laptop",   name: "LAPTOP",           pos: [0.0, 0.76, -0.1],   desc: "Laptop which is in the turned on position." },
    { id: "cctv",     name: "CCTV",             pos: [2.4, 2.4, -2.45],   desc: "Security camera lens covered with black tape." },
    { id: "crumpled", name: "CRUMPLED PAPER",   pos: [-1.8, 0.42, 0.8],   desc: "Crumpled paper scraps found near the waste bin." },
    { id: "coffee",   name: "SPILLED COFFEE",   pos: [-0.55, 0.751, -0.3], desc: "Fresh warm coffee spill confirming recent physical presence." }
  ],
  2: [
    { id: "laptop2",     name: "LAPTOP",         pos: [-1.50, 0.76, 0.55], desc: "Laptop running script transferring source code to offshore server." },
    { id: "burnerphone", name: "PHONE",          pos: [ 1.15, 0.49,-1.35], desc: "Phone which is showing a missed call and a message from Signal." },
    { id: "sdcard2",     name: "SD CARD",        pos: [-0.95, 0.76, 0.75], desc: "64GB MicroSD card." },
    { id: "envelope",    name: "CASH ENVELOPE",  pos: [ 0.25, 0.53,-0.70], desc: "Envelope containing $15,000 in unmarked bills." },
    { id: "badge2",      name: "CLONED ACCESS BADGE", pos: [ 0.95, 0.49,-1.50], desc: "Cloned RFID employee badge." },
    { id: "hdd2",        name: "HDD",            pos: [ 1.26, 0.52,-0.40], desc: "2TB Portable drive found inside suitcase." },
    { id: "stickyhotel", name: "STICKY NOTE WITH IPs", pos: [-2.05, 0.76, 0.35], desc: "Sticky note with credentials." },
    { id: "shredded",    name: "SHREDDED DOCUMENTS", pos: [-2.00, 0.01, 1.20], desc: "Shredded paper strips near waste bin." },
    { id: "vpnrouter",   name: "PORTABLE VPN ROUTER", pos: [-0.95, 0.76, 0.35], desc: "Travel router on desk, tunnelling traffic through hotel Wi-Fi." },
    { id: "notebook2",   name: "SPIRAL NOTEBOOK", pos: [-0.35, 0.53,-1.20], desc: "Spiral notebook with writings." }
  ],
  3: [
    { id: "switch",   name: "NETWORK SWITCH", pos: [-0.90, 0.33,-2.50], desc: "Rack-mount switch." },
    { id: "nas",      name: "NAS",            pos: [-0.90, 0.825,-2.50], desc: "NAS with all volumes connected." },
    { id: "fw",       name: "FIREWALL ALERT CONSOLE", pos: [-0.90, 1.14,-2.50], desc: "Firewall showing 10,000+ outbound connections to C2 IP." },
    { id: "redusb",   name: "RANSOMWARE USB", pos: [-0.68, 0.33,-2.36], desc: "Suspicious USB near switch." },
    { id: "crypto",   name: "HARDWARE CRYPTO WALLET", pos: [-1.15, 0.76, 0.25], desc: "Hardware wallet used to receive ransom payment." },
    { id: "phish",    name: "PRINTOUT",       pos: [-2.20, 0.76, 0.20], desc: "Print outs of confidencial emails." },
    { id: "lockedpc", name: "LOCK SCREEN",    pos: [-1.55, 0.76, 0.05], desc: "Monitor displaying LockBit 3.0 ransomware countdown timer." },
    { id: "btc",      name: "BITCOIN RANSOM NOTE", pos: [-2.15, 0.76, 0.48], desc: "Printed ransom note demanding ransom with wallet address." },
    { id: "malware",  name: "FLOPPY DISK",    pos: [-1.00, 0.76, 0.48], desc: "3.5-inch floppy disk." },
    { id: "backup",   name: "BACKUP DRIVE",   pos: [ 0.90, 0.32,-2.50], desc: "External SSD." }
  ],
  4: [
    { id: "skimmer",     name: "ATM SKIMMER SHROUD",   pos: [-0.88, 0.783,  0.18], desc: "3D-printed green translucent ATM card-slot overlay housing a concealed magnetic read head and micro-PCB, matching the missing throat bezel on the broken ATM." },
    { id: "pinhole",     name: "PINHOLE CAMERA BEZEL", pos: [-0.42, 0.783,  0.32], desc: "Fake ATM fascia trim strip concealing a micro-lens camera and lithium cell positioned to record keypad PIN entry." },
    { id: "msr",         name: "MSR CARD ENCODER",     pos: [ 0.18, 0.783,  0.15], desc: "MSR605 magnetic stripe reader/writer connected via USB, containing cached Track 1/Track 2 cardholder dumps." },
    { id: "blankcards",  name: "CLONED EMV CARDS",     pos: [ 0.78, 0.780,  0.30], desc: "Stack of blank white PVC cards with gold EMV chips awaiting Track 2 cloning and PIN embossing." },
    { id: "jtag",        name: "LOGIC ANALYZER PROBE", pos: [-0.30, 0.783, -0.20], desc: "8-channel logic analyzer & JTAG clip wired to extract firmware from a disassembled ATM keypad controller." },
    { id: "solderpcb",   name: "MODIFIED READER PCB",  pos: [-1.35, 0.780, -0.18], desc: "Digital soldering station next to a custom-soldered card-reader PCB with jumper wires tapped into SPI data lines." },
    { id: "gsmmodule",   name: "GSM EXFIL MODULE",     pos: [ 1.02, 0.780, -0.22], desc: "Mini cellular GSM modem with inserted micro-SIM used to SMS stolen card tracks directly to the fraud syndicate." },
    { id: "receipt",     name: "THERMAL RECEIPT ROLL", pos: [-1.55, 0.780,  0.35], desc: "Altered thermal ATM receipt test roll displaying mismatched terminal IDs and spoofed transaction timestamps." },
    { id: "raspi",       name: "RASPBERRY PI DROPBOX", pos: [ 1.38, 1.365, -2.18], desc: "Encrypted Raspberry Pi hidden on the workshop shelf running an automated skimming dump collector over LTE." },
    { id: "schematic",   name: "ATM WIRING SCHEMATIC", pos: [ 0.42, 0.783, -0.32], desc: "Hand-annotated blueprint mapping ATM card-throat pinouts, tamper-switch bypass lines, and keypad matrix pins." }
  ],
  5: [
    { id: "drone",       name: "CRASHED QUADCOPTER",   pos: [-0.95, 0.01,  0.38], desc: "Matte-black surveillance quadcopter with one fractured carbon rotor blade and modified long-range telemetry antenna." },
    { id: "flightctrl",  name: "FLIGHT BLACKBOX",      pos: [-0.18, 0.01,  0.62], desc: "Detached flight controller board & microSD blackbox holding GPS home-point coordinates and flight path logs." },
    { id: "pineapple",   name: "ROGUE WIFI RIG",       pos: [-0.46, 0.756, 0.04], desc: "Dual-antenna rogue Wi-Fi / Evil-Twin access point capturing corporate WPA2-Enterprise handshakes on channel 6." },
    { id: "yagi",        name: "SDR & YAGI ANTENNA",   pos: [ 0.60, 0.756,-0.08], desc: "USB Software-Defined Radio dongle coupled to a directional Yagi antenna aimed straight at the penthouse office." },
    { id: "fieldtablet", name: "RF SPECTRUM TABLET",   pos: [ 0.02, 0.756, 0.22], desc: "Ruggedized Linux tablet displaying live Kismet SSID captures and 2.4/5 GHz RF spectrum waterfall spikes." },
    { id: "lipopack",    name: "LIPO POWER PACK",      pos: [ 1.25, 0.44, -1.22], desc: "High-capacity 6S LiPo battery bank wired to a solar trickle charger inside the rooftop gear crate." },
    { id: "gimbal",      name: "GIMBAL CAMERA PAYLOAD",pos: [-1.48, 0.01,  0.62], desc: "Stabilized 4K zoom optical payload separated on impact, containing cached video of badge-reader PINs through glass." },
    { id: "rfmap",       name: "RF FREQUENCY SHEET",   pos: [-0.86, 0.756, 0.28], desc: "Laminated rooftop target map listing corporate SSIDs, BSSIDs, building azimuth bearings, and sub-GHz frequencies." },
    { id: "faraday",     name: "FARADAY SHIELD POUCH", pos: [ 1.68, 0.44, -1.08], desc: "Metallic RF-blocking Faraday bag left half-unzipped atop the equipment crate with a spare tracker SIM inside." },
    { id: "tampertag",   name: "CUT TAMPER SEAL TAG",  pos: [ 0.25, 1.06, -2.22], desc: "Snipped rooftop hatch security seal and black zip-ties confirming unauthorized roof perimeter entry at 01:35 AM." }
  ],
  6: [
    { id: "audioiface",  name: "VOICE CLONE INTERFACE",pos: [-0.88, 0.76,  0.22], desc: "USB-C multi-channel XLR audio interface routing victim CFO speech samples into real-time voice-conversion software." },
    { id: "gputower",    name: "DUAL-GPU TRAINING RIG",pos: [ 1.52, 0.01,  0.05], desc: "Tempered-glass workstation tower housing dual high-VRAM GPUs actively fine-tuning DeepFaceLab neural weights." },
    { id: "ganmonitor",  name: "FACE-SWAP TIMELINE",   pos: [-0.02, 0.76, -0.28], desc: "Widescreen studio monitor showing a DeepFake GAN frame-alignment timeline, loss curves, and face-mask overlays." },
    { id: "mirrorless",  name: "CALIBRATION CAMERA",   pos: [-1.75, 0.01,  0.45], desc: "Mirrorless camera on a heavy-duty tripod holding calibration clips of the suspect's facial expressions used to drive the avatar." },
    { id: "ringlight",   name: "RING LIGHT RIG",       pos: [ 2.15, 0.01, -0.55], desc: "LED ring light positioned in front of the side-wall green screen to match synthetic shadows with the victim's office lighting." },
    { id: "boommic",     name: "STUDIO CONDENSER MIC", pos: [-0.55, 0.76, -0.18], desc: "Boom-mounted condenser microphone with pop filter used to record live extortion call audio over voice cloning." },
    { id: "nvme",        name: "NVME DATASET DRIVE",   pos: [ 0.58, 0.76,  0.24], desc: "External NVMe M.2 USB-C enclosure holding 18,000 scraped CFO video frames and LIME/spectral test outputs." },
    { id: "cuesheet",    name: "EXTORTION CUE SHEET",  pos: [-0.58, 0.76,  0.26], desc: "Printed script detailing urgent wire-transfer talking points, fake board approval codes, and CFO speech mannerisms." },
    { id: "voipbox",     name: "VOIP SPOOF ADAPTER",   pos: [ 0.96, 0.76, -0.18], desc: "Hardware SIP/VoIP gateway configured to spoof the CFO's corporate mobile Caller-ID during the fraudulent call." },
    { id: "capturecard", name: "VIRTUAL CAM CAPTURE BOX",pos:[ 0.56, 0.76, -0.24], desc: "Hardware HDMI capture & virtual-webcam injector routing live synthetic deepfake video feeds directly into video conference calls." }
  ],
  7: [
    { id: "bladeimplant", name: "INTERDICTED SERVER BLADE",   pos: [-0.48, 0.76, -0.05], desc: "Open 1U enterprise blade server PCB containing a rogue red/gold microcontroller spy implant wired onto the BMC management bus." },
    { id: "aisspoofer",   name: "AIS TRANSPONDER SPOOFER",    pos: [ 0.72, 0.76,  0.14], desc: "Modified maritime AIS transceiver broadcasting falsified MMSI vessel coordinates to disguise container ship routing." },
    { id: "spiprog",      name: "SPI FLASH PROGRAMMER",       pos: [-0.08, 0.76,  0.26], desc: "Handheld BIOS/SPI flasher with SOIC-8 test clip used to overwrite server BMC firmware during port transit." },
    { id: "boltseal",     name: "CUT HIGH-SECURITY BOLT SEAL",pos: [-1.45, 0.01,  0.88], desc: "Snapped yellow numbered ISO-17712 container bolt seal discarded inside the open container threshold." },
    { id: "gpslogger",    name: "TAMPERED CARGO GPS LOGGER",  pos: [ 1.92, 0.50,  0.22], desc: "Magnetic container telemetry puck with opened SIM compartment rigged to freeze geolocation tracking." },
    { id: "satcom",       name: "MARITIME SATCOM TERMINAL",   pos: [-1.24, 0.76,  0.04], desc: "Flat-panel satellite terminal left with exposed debug UART pins used for out-of-band command exfiltration." },
    { id: "craneplc",     name: "GANTRY CRANE PLC MODULE",    pos: [ 0.25, 0.76, -0.24], desc: "Industrial DIN-rail crane PLC brick flashing red fault LEDs after unauthorized ladder-logic modification." },
    { id: "manifest",     name: "DOCTORED CARGO MANIFEST",    pos: [-0.95, 0.76,  0.24], desc: "Altered Bill of Lading #9941 clipboard containing handwritten hardware serial overrides in red ink." },
    { id: "customsstamp", name: "FORGED CUSTOMS STAMP",       pos: [ 1.02, 0.76, -0.18], desc: "Counterfeit brass customs inspection stamp beside a blue ink pad used to falsify port clearance paperwork." },
    { id: "iridium",      name: "SATELLITE MESSENGER",        pos: [ 0.36, 0.76,  0.26], desc: "Rugged yellow satellite communicator displaying encrypted harbor drop-off coordinates." }
  ],
  8: [
    { id: "safescope",    name: "ACOUSTIC SAFE-CRACKING RIG",  pos: [-1.08, 0.76,  0.18], desc: "Digital piezo contact stethoscope & OLED tumbler-vibration analyzer used to decode the vault's mechanical dial wheel." },
    { id: "thermalpad",   name: "THERMAL KEYPAD SKIMMER",      pos: [-0.42, 0.76,  0.26], desc: "Infrared FLIR palm overlay left on the mahogany table capturing residual finger heat signatures from vault PIN entry." },
    { id: "biomold",      name: "SILICONE FINGERPRINT MOLD",   pos: [ 0.14, 0.76,  0.22], desc: "Translucent prosthetic silicone fingertip cast cured under a UV ring to defeat capacitive vault biometric scanners." },
    { id: "laserbypass",  name: "LASER-TRIPWIRE MIRROR RIG",   pos: [ 1.26, 0.80,  0.34], desc: "Precision optical prism & laser diode mounted on a mini tripod to spoof and redirect the chamber's perimeter beam." },
    { id: "vaulttablet",  name: "VAULT PLC OVERRIDE TABLET",   pos: [-0.08, 0.76, -0.18], desc: "Ruggedized Linux controller displaying TIME-LOCK OVERRIDE and BOLT BUS: UNLOCKED via an unauthorized Modbus inject." },
    { id: "borescope",    name: "FIBER-OPTIC BORESCOPE CAM",   pos: [ 1.65, 0.80, -0.02], desc: "Articulated micro-LED snake camera used to inspect brass safety-deposit lock pins through the keyway." },
    { id: "masterkey",    name: "CLONED BRASS MASTER KEY",     pos: [-0.72, 0.76, -0.22], desc: "Freshly milled dual-bit brass guard key resting inside an open velvet case used to open safety-deposit compartments." },
    { id: "motionjam",    name: "ULTRASONIC MOTION JAMMER",    pos: [ 1.86, 0.80,  0.36], desc: "Dual-horn ultrasonic acoustic transceiver flooding 40 kHz volumetric motion detectors across the marble vault floor." },
    { id: "alarmbox",     name: "TAMPERED ALARM JUNCTION BOX", pos: [-3.05, 1.38, -2.36], desc: "Hinged open wall security box showing spliced yellow jumper leads bypassing the magnetic vault-door reed sensor." },
    { id: "vaultledger",  name: "DOCTORED VAULT ACCESS LEDGER",pos: [ 0.48, 0.76,  0.08], desc: "Open leather-bound bank register with forged after-hours custodian authorization and box #88-B timestamps." }
  ],
  9: [
    { id: "infusion",     name: "COMPROMISED INFUSION PUMP",  pos: [-2.05, 1.25, -0.65], desc: "Smart IV infusion pump mounted on the pole flashing DOSAGE OVERRIDE 999mL/hr after unauthorized Wi-Fi firmware flash." },
    { id: "vitalsmon",    name: "SPOOFED TELEMETRY MONITOR",  pos: [ 0.72, 1.48, -2.06], desc: "Bedside ICU monitor displaying frozen ECG waveforms and an active SPOOFED HL7 STREAM warning banner." },
    { id: "hl7box",       name: "HL7 MEDICAL GATEWAY BOX",    pos: [ 1.12, 0.92, -0.30], desc: "Clinical network telemetry bridge on the crash cart blinking amber while replaying fabricated HL7 packets." },
    { id: "dicompc",      name: "DICOM RADIOLOGY WORKSTATION",pos: [ 0.12, 0.78, -0.05], desc: "Upright radiology imaging console on the overbed table displaying an unauthorized DICOM EXFIL ACTIVE alert." },
    { id: "walltap",      name: "INLINE WALL ETHERNET TAP",   pos: [-0.35, 1.15, -2.42], desc: "Translucent-blue hardware network tap spliced inline behind the ICU headwall telemetry jack." },
    { id: "blehub",       name: "BLE / ZIGBEE SENSOR HUB",    pos: [ 1.82, 0.92,  0.05], desc: "Wireless patient-wearable relay hub modified to jam low-energy nurse call alerts." },
    { id: "rs232dongle",  name: "SERIAL RS-232 DONGLE",       pos: [ 1.12, 0.92,  0.05], desc: "Blue DB-9 diagnostic service adapter used to dump legacy infusion pump maintenance keys." },
    { id: "usprobe",      name: "PORTABLE ULTRASOUND PROBE",  pos: [-0.26, 0.78,  0.18], desc: "USB-C handheld point-of-care ultrasound transducer modified with a rogue wireless telemetry bridge." },
    { id: "rfidband",     name: "PATIENT WRISTBAND ENCODER",  pos: [ 1.84, 0.92, -0.30], desc: "Thermal RFID wristband printer/cloner with a forged blue patient ID band protruding." },
    { id: "biomedlog",    name: "BIOMED OVERRIDE MANUAL",     pos: [-0.46, 0.78,  0.08], desc: "Open teal clinical engineering binder exposing hardcoded factory PIN 9482-ADMIN." }
  ],
  10: [
    { id: "radarscope",   name: "PRIMARY APPROACH RADAR",     pos: [-1.55, 0.78, -0.22], desc: "ATC PPI radar scope flooded with 14 phantom ghost aircraft targets injected over the secondary radar link." },
    { id: "adsbspoofer",  name: "ADS-B 1090MHz SPOOFER",      pos: [ 1.62, 0.78, -0.20], desc: "Dual-antenna 1090 ES FPGA transmitter forging false runway incursion and emergency aircraft squawk beacons." },
    { id: "flightbox",    name: "CVR / FDR BLACKBOX ANALYZER",pos: [ 2.82, 0.88, -0.74], desc: "Bright orange Cockpit Voice & Flight Data Recorder readout unit wired to the avionics rack." },
    { id: "modesunit",    name: "MODE-S TRANSPONDER TESTER",  pos: [ 0.96, 0.78, -0.18], desc: "Avionics ramp tester displaying an unauthorized SQUAWK 7700 OVERRIDE command buffer." },
    { id: "vhfconsole",   name: "VHF AIRBAND RADIO CONSOLE",  pos: [-2.18, 0.78,  0.14], desc: "Controller comms deck locked with a rogue carrier jamming 121.5 MHz emergency guard frequency." },
    { id: "arincbus",     name: "ARINC-429 AVIONICS BRIDGE",  pos: [ 2.82, 1.54, -0.76], desc: "Rack-mounted ARINC-429 diagnostic bus injector flashing amber inside the right avionics cabinet." },
    { id: "flightstrips", name: "TAMPERED FLIGHT STRIPS",     pos: [-0.92, 0.78,  0.22], desc: "Aluminum flight-progress strip bay containing falsified callsign strips for ghost approach traffic." },
    { id: "metarscreen",  name: "ALTERED ATIS WEATHER SCREEN",pos: [-0.95, 0.78, -0.26], desc: "Left wing controller display broadcasting falsified RWY 27R CLOSED wind-shear advisories." },
    { id: "rfattenuator", name: "COAXIAL GPS NOTCH FILTER",   pos: [ 1.02, 0.78,  0.26], desc: "Machined brass inline L1/L2 RF bypass barrel used to strip timing sync from tower GPS receivers." },
    { id: "towerpass",    name: "AIRFIELD RAMP SMARTCARD",    pos: [-1.98, 0.78,  0.38], desc: "Yellow FAA/Port Authority ramp access smartcard labeled TECH-09 TEMP left near the center console." }
  ]
};

const SPECIFIC_EVIDENCE_HINTS = {
  // Case 1
  "usb": "Search around the main computer workstation's USB ports.",
  "sticky": "Look closely at the flat surface of the main desk near the monitor screen.",
  "phone": "Search the main desk surface for a smartphone.",
  "invoice": "Look at the side table surface next to the office printer.",
  "hdd": "Check the table surface next to the keyboard or PC tower.",
  "router": "Look up on the wall shelves or network mount points.",
  "laptop": "Examine the workstation laptop sitting open on the desk.",
  "cctv": "Look up at the high corner of the room near the ceiling.",
  "crumpled": "Search the floor around the trash waste bin.",
  "coffee": "Look for a liquid stain on the desk surface next to the workstation.",

  // Case 2
  "laptop2": "Look on the hotel desk for an open laptop.",
  "burnerphone": "Check the nightstand drawer/table surface next to the bed.",
  "sdcard2": "Inspect the desk surface carefully for a tiny storage card.",
  "envelope": "Search on top of the hotel bed mattress.",
  "badge2": "Check the bedside table/nightstand surface.",
  "hdd2": "Inspect the inside of the open suitcase on the floor.",
  "stickyhotel": "Look closely at the desk surface or wall panels near the laptop.",
  "shredded": "Check the floor area near the trash can.",
  "vpnrouter": "Look on the desk surface near the network connections.",
  "notebook2": "Check the bed surface next to the pillows.",

  // Case 3
  "switch": "Check the middle server rack shelf (Rack 2) for active network ports.",
  "nas": "Examine the storage enclosure on the middle server rack shelf (Rack 2).",
  "fw": "Inspect the rack-mount display console on the middle server rack (Rack 2).",
  "redusb": "Look at the front switch interface plugged into Rack 2.",
  "crypto": "Check the desk surface near the monitors.",
  "phish": "Look at the table surface near the workstation console.",
  "lockedpc": "Examine the main workstation monitor screen.",
  "btc": "Check the desk surface or printed sheets near the keyboard.",
  "malware": "Search the flat desk surface near the disk reader.",
  "backup": "Look at the right server rack shelf (Rack 3) for storage media.",

  // Case 4
  "skimmer":    "Look on the green measurement mat on the left-center bench for a translucent cobalt-blue card-slot shroud.",
  "pinhole":    "Inspect the front edge of the green measurement mat for a dark strip with a tiny camera lens.",
  "msr":        "Search the center of the green measurement mat for a black rectangular card-swipe encoder.",
  "blankcards": "Look on the right side of the workbench for a stack of white PVC cards with gold EMV chips.",
  "jtag":       "Check the upper-left area of the green measurement mat for a blue analyzer box with colored probe leads.",
  "solderpcb":  "Look on the far-left workbench surface under the PCB inspection microscope for the modified green circuit board.",
  "gsmmodule":  "Search the back-right of the workbench for a green/gold cellular GSM board with a brass SMA whip antenna.",
  "receipt":    "Check the far-left front corner of the bench for a curled white thermal receipt roll.",
  "raspi":      "Look up on the steel storage rack against the back wall for a blinking Raspberry Pi board.",
  "schematic":  "Look on the upper-right area of the green measurement mat for a blue-grid ATM wiring drawing.",

  // Case 5
  "drone":      "Look on the rough rooftop deck left of the field table for a crashed black quadcopter.",
  "flightctrl": "Check the rooftop floor in front of the field table for a green circuit board with a microSD slot.",
  "pineapple":  "Inspect the left side of the folding field table for a dual-antenna rogue Wi-Fi rig.",
  "yagi":       "Look on the right side of the folding field table for a finned directional Yagi antenna.",
  "fieldtablet":"Look right in the center of the folding field table for a glowing spectrum analyzer tablet.",
  "lipopack":   "Check on top of the metal equipment crate on the right side of the rooftop.",
  "gimbal":     "Search the rooftop floor to the far left of the crashed drone for a detached 3-axis cinema gimbal camera.",
  "rfmap":      "Look on the front-left corner of the folding field table for a laminated RF frequency sheet.",
  "faraday":    "Inspect the right edge of the metal equipment crate for a metallic RF-blocking pouch.",
  "tampertag":  "Look along the top edge of the concrete parapet wall in the back for a snapped yellow seal & zip-ties.",

  // Case 6
  "audioiface": "Look on the front-left side of the studio desk for a red brushed-metal XLR audio interface.",
  "gputower":   "Check on the floor to the right of the studio desk for a glowing dual-GPU PC tower.",
  "ganmonitor": "Inspect the main widescreen studio monitor in the center of the desk.",
  "mirrorless": "Look on the left side of the room floor for a mirrorless camera mounted on a sturdy tripod.",
  "ringlight":  "Search on the right side in front of the side-wall green screen for a glowing circular ring light.",
  "boommic":    "Look above the back-left of the studio desk for a boom-mounted condenser mic with pop filter.",
  "nvme":       "Check the front-right of the studio desk for a slim finned aluminum NVMe enclosure.",
  "cuesheet":   "Look on the front-left-center of the studio desk for a printed white script page.",
  "voipbox":    "Inspect the back-right corner of the studio desk for a compact VoIP adapter with glowing status LEDs.",
  "capturecard":"Check on the desk just right of the studio monitor for a purple-accented HDMI virtual-cam capture box.",

  // Case 7
  "bladeimplant": "Inspect the center of the steel dock workbench for an open server blade with a red implant chip.",
  "aisspoofer":   "Look on the right-center of the dock workbench for a black maritime box with an antenna and green LCD.",
  "spiprog":      "Search the front-center of the workbench for a small blue SPI flash programmer with a yellow clip.",
  "boltseal":     "Check the dock floor inside the front-left shipping container door threshold for a cut yellow/red bolt seal.",
  "gpslogger":    "Look on top of the wooden shipping crate to the right of the dock workbench for a blinking orange puck.",
  "satcom":       "Inspect the left side of the dock workbench for a flat white satellite panel terminal.",
  "craneplc":     "Look along the back-center of the workbench for a grey industrial PLC module flashing red.",
  "manifest":     "Check the front-left corner of the workbench for a clipboard with red override markings.",
  "customsstamp": "Search the back-right of the workbench for a wooden/brass stamp beside a blue ink pad.",
  "iridium":      "Look near the front-right of the workbench for a yellow rugged satellite handset.",

  // Case 8
  "safescope":    "Look on the front-left of the mahogany table for a silver listening bell wired to a blue waveform box.",
  "thermalpad":   "Check the front-center of the mahogany table for a glowing rainbow FLIR heat-signature pad.",
  "biomold":      "Inspect the right-center of the mahogany table for a glowing purple UV curing ring and silicone fingertip.",
  "laserbypass":  "Look on the front-left of the velvet locksmith cart for an optical prism on a stand with a red laser.",
  "vaulttablet":  "Check the back-center of the mahogany table for a tablet displaying TIME-LOCK OVERRIDE.",
  "borescope":    "Search the center of the velvet locksmith cart for an orange snake camera with a flexible cable.",
  "masterkey":    "Look on the back-left of the mahogany table for an open red velvet case holding a brass key.",
  "motionjam":    "Check the front-right corner of the velvet locksmith cart for a twin-horn ultrasonic jammer blinking amber.",
  "alarmbox":     "Look up on the dark wood back wall to the far left of the brass deposit boxes for an open security junction box.",
  "vaultledger":  "Inspect the right edge of the mahogany table for an open leather logbook with a brass pen.",

  // Case 9
  "infusion":     "Look on the chrome IV stand beside the left side of the bed for a glowing red infusion pump.",
  "vitalsmon":    "Check the wall-mounted ICU telemetry monitor just to the right of the headwall showing SPOOFED HL7 STREAM.",
  "hl7box":       "Inspect the back-left corner of the red crash cart for a white/teal gateway box blinking amber.",
  "dicompc":      "Look on the white overbed bedside table for a clinical monitor displaying an X-ray & red alert.",
  "walltap":      "Search the teal wall rail/headwall panel behind the bed for a small blue inline Ethernet tap.",
  "blehub":       "Check the right side of the red crash cart top for a round white wireless hub with a cyan ring.",
  "rs232dongle":  "Look at the front-left of the red crash cart top for a blue DB-9 serial adapter.",
  "usprobe":      "Inspect the front-left corner of the white overbed bedside table for a portable wireless ultrasound transducer probe.",
  "rfidband":     "Search the back-right corner of the red crash cart top for a white RFID wristband printer.",
  "biomedlog":    "Look on the left side of the white overbed table for an open teal maintenance binder.",

  // Case 10
  "radarscope":   "Inspect the left ATC console desk for the radar display showing green rings and red ghost blips.",
  "adsbspoofer":  "Look on the right ATC desk for a dual-antenna box blinking red.",
  "flightbox":    "Check the shelf of the right avionics calibration rack for a bright orange CVR/FDR blackbox.",
  "modesunit":    "Search the back-left of the right ATC desk for a green-screen Mode-S transponder tester.",
  "vhfconsole":   "Look on the far-left edge of the left ATC desk for a radio console with a glowing cyan display.",
  "arincbus":     "Inspect the upper top shelf of the right avionics rack for a silver ARINC-429 bus module blinking amber.",
  "flightstrips": "Check the front-right of the left ATC desk for a silver rack holding white and yellow flight strips.",
  "metarscreen":  "Look on the back-right of the left ATC desk for a display showing RWY 27R CLOSED.",
  "rfattenuator": "Search the front-left of the right ATC desk for a fluted brass coaxial GPS notch filter.",
  "towerpass":    "Look on the front-left corner of the left ATC desk for a yellow ramp access smartcard with lanyard."
};

// Global window exposure for standalone & Ops dashboard access
root.QUESTION_BANK = QUESTION_BANK;
root.CASE_DOSSIERS = CASE_DOSSIERS;
root.CASE_EVIDENCE_MAP = CASE_EVIDENCE_MAP;
root.SPECIFIC_EVIDENCE_HINTS = SPECIFIC_EVIDENCE_HINTS;

})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
