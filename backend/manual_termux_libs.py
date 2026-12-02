"""Termux Libraries & Packages Manual — explanations + install + usage commands.
Category: "Termux Libs".
"""

TERMUX_LIBS_MANUAL = [
    {
        "slug": "txl-01-core-system",
        "category": "Termux Libs",
        "title": "Termux Libraries Ch.1 — Core System & CLI Utilities",
        "summary": "The base packages every Termux setup needs, what each does, and how to install.",
        "body": """**coreutils** — the fundamental GNU tools (ls, cp, mv, cat, cut, sort...).
```
pkg install coreutils
```
Ships `ls`, `cat`, `cut`, `sort`, `uniq`, `head`, `tail` — the backbone of every pipeline.

**termux-api** — bridge to Android hardware/features from the CLI.
```
pkg install termux-api
termux-battery-status; termux-location; termux-notification -t Hi
```

**openssh** — SSH client + server (`ssh`, `scp`, `sshd`, `ssh-keygen`).
```
pkg install openssh
```

**git** — version control.
```
pkg install git
git clone <url>
```

**curl / wget** — HTTP clients for downloading and API calls.
```
pkg install curl wget
curl -s ifconfig.me; wget <url>
```

**tmux** — terminal multiplexer; keeps sessions alive when the app is backgrounded.
```
pkg install tmux
```

**nano / vim / micro** — text editors (beginner → power user).
```
pkg install nano vim micro
```

**grep / sed / gawk** — search and transform text.
```
pkg install grep sed gawk
grep -RIn "pattern" .; sed -n '1,10p' f; awk '{print $1}' f
```

**which / file / tree** — locate binaries, identify files, show dir trees.
```
pkg install which file tree
tree -L 2
```

**proot / proot-distro** — run other Linux distros without root.
```
pkg install proot-distro
proot-distro install debian && proot-distro login debian
```

**termux-exec / termux-tools** — make standard scripts/shebangs work in Termux's non-standard paths (installed by default; reinstall if shebangs break).""",
    },
    {
        "slug": "txl-02-python-libs",
        "category": "Termux Libs",
        "title": "Termux Libraries Ch.2 — Python & Its Libraries",
        "summary": "Python in Termux plus the key pip libraries for scripting, web and security.",
        "body": """**Install Python + build tools (needed to compile wheels)**
```
pkg install python python-pip clang libffi openssl rust
# rust/clang are required to build some libraries (cryptography, etc.)
```

**requests** — the standard HTTP library.
```
pip install requests
python -c "import requests; print(requests.get('https://ifconfig.me').text)"
```

**rich** — beautiful terminal output (tables, color, progress bars).
```
pip install rich
```

**beautifulsoup4 + lxml** — parse and scrape HTML.
```
pip install beautifulsoup4 lxml
```

**scapy** — craft/sniff packets (raw features need root).
```
pip install scapy
```

**cryptography / pycryptodome** — encryption primitives.
```
pip install cryptography pycryptodome
```
(If `cryptography` fails to build: ensure `rust` and `openssl` are installed.)

**flask / fastapi + uvicorn** — run web apps/APIs from your phone.
```
pip install flask fastapi uvicorn
uvicorn app:app --host 0.0.0.0 --port 8000
```

**paramiko** — SSH in Python (automation).
```
pip install paramiko
```

**pwntools** — exploit development helpers.
```
pip install pwntools
```

**numpy / pandas** — data crunching (may need `pkg install libzmq`).
```
pip install numpy pandas
```

**Tips**
- Always `pkg upgrade` before heavy pip installs.
- If a wheel won't build, try `pkg install python-<name>` (prebuilt in tur-repo) or run inside `proot-distro debian`.
- Use a venv per project: `python -m venv venv && source venv/bin/activate`.""",
    },
    {
        "slug": "txl-03-networking-libs",
        "category": "Termux Libs",
        "title": "Termux Libraries Ch.3 — Networking & Transfer Tools",
        "summary": "Packages for scanning, DNS, transfers and remote access, with usage commands.",
        "body": """**nmap** — port/service scanner.
```
pkg install nmap
nmap -sV 192.168.1.10
```

**dnsutils** — `dig`, `nslookup`, `host` for DNS work.
```
pkg install dnsutils
dig any example.com; host example.com
```

**net-tools / iproute2** — `ifconfig`, `netstat`, `ip`, `ss`.
```
pkg install net-tools iproute2
ip a; ss -tulnp
```

**openssh** — remote shells + `scp`/`sftp`.
```
pkg install openssh
sshd    # run a server on :8022
```

**rsync** — efficient file sync.
```
pkg install rsync
rsync -avP dir/ user@host:~/dir/
```

**croc** — painless encrypted cross-device transfer.
```
pkg install croc
croc send file        # on sender; run the code on the receiver
```

**wget / curl / aria2** — downloaders (aria2 is multi-connection/fast).
```
pkg install aria2
aria2c -x8 <url>
```

**openssl** — TLS inspection and crypto.
```
pkg install openssl
openssl s_client -connect example.com:443
```

**tor / proxychains-ng** — anonymized/proxied connections.
```
pkg install tor proxychains-ng
tor &                 # start tor
proxychains4 curl https://check.torproject.org
```

**mosquitto** — MQTT client/broker for IoT work.
```
pkg install mosquitto
mosquitto_sub -h broker -t 'topic/#'
```

**Note on Wi-Fi attacks:** monitor mode and injection need a rooted kernel + compatible external adapter via OTG — stock phone radios can't do it.""",
    },
    {
        "slug": "txl-04-security-libs",
        "category": "Termux Libs",
        "title": "Termux Libraries Ch.4 — Security & Pentest Packages",
        "summary": "Security tools available in Termux, what they do, and install commands.",
        "body": """**Authorized testing only.**

**hydra** — network login brute-forcer.
```
pkg install hydra
hydra -l admin -P wordlist.txt ssh://host
```

**nikto** — web server scanner (Perl).
```
pkg install nikto perl
nikto -h https://target
```

**sqlmap** — automated SQL injection.
```
pkg install sqlmap
sqlmap -u 'https://t/item?id=1' --batch --dbs
```

**john (John the Ripper)** — password hash cracking.
```
pkg install john
john --wordlist=rockyou.txt hashes.txt
```

**hashcat** — GPU/CPU hash cracking (phone GPU support is limited).
```
pkg install hashcat
hashcat -m 0 hashes.txt rockyou.txt
```

**hash-identifier / hashid** — identify hash types.
```
pip install hashid
hashid '<hash>'
```

**wordlists / seclists** — dictionaries for brute forcing/fuzzing.
```
pkg install wordlists
git clone https://github.com/danielmiessler/SecLists
```

**gobuster / ffuf** — content & subdomain discovery (install via Go).
```
pkg install golang
go install github.com/ffuf/ffuf/v2@latest
go install github.com/OJ/gobuster/v3@latest
```

**metasploit** — exploitation framework (community installer).
```
source <(wget -qO- https://raw.githubusercontent.com/gushmazuko/metasploit_in_termux/master/metasploit.sh)
```

**tsu** — become root inside Termux (requires a rooted device).
```
pkg install tsu
tsu         # root shell (needs Magisk/root granted to Termux)
```

**For anything that won't build:** run Kali tools inside proot-distro:
```
pkg install proot-distro
proot-distro install kali-linux   # then login and apt install tools
```""",
    },
    {
        "slug": "txl-05-dev-media-libs",
        "category": "Termux Libs",
        "title": "Termux Libraries Ch.5 — Dev, Media & Utility Packages",
        "summary": "Language runtimes, build tools, media utilities and handy extras with installs.",
        "body": """**Language runtimes**
```
pkg install nodejs        # JavaScript/TypeScript (npm included)
pkg install golang        # Go
pkg install rust          # Rust (cargo)
pkg install ruby          # Ruby (gem)
pkg install php           # PHP
pkg install clang         # C/C++ compiler
pkg install openjdk-17    # Java
```
Usage: `node app.js`, `go run main.go`, `cargo run`, `gem install bundler`.

**Build essentials**
```
pkg install make cmake pkg-config binutils autoconf automake
```
Needed to compile many pip/npm/cargo packages from source.

**git & collaboration**
```
pkg install git gh        # git + GitHub CLI
gh auth login
```

**Databases**
```
pkg install sqlite postgresql mariadb redis
sqlite3 data.db
```

**Media & files**
```
pkg install ffmpeg        # convert/trim audio & video
ffmpeg -i in.mp4 -vn out.mp3
pkg install imagemagick   # image manipulation
convert in.png -resize 50% out.png
pkg install yt-dlp        # download online videos/audio
yt-dlp <url>
pkg install tar zip unzip p7zip   # archives
```

**Document & text**
```
pkg install pandoc        # convert between doc formats
pkg install jq            # parse/transform JSON
curl -s api | jq '.items[].name'
pkg install fzf ripgrep bat   # fuzzy find, fast grep, pretty cat
```

**System monitoring**
```
pkg install htop ncdu
htop          # live processes
ncdu          # disk usage explorer
```

**Fun/utility**
```
pkg install figlet lolcat neofetch
neofetch      # system info banner
```

**Tip:** `pkg list-all | grep <name>` to check availability, and `apt show <pkg>` for a description before installing.""",
    },
]
