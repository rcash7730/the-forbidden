"""The Termux Manual. Category: "Termux"."""

TERMUX_MANUAL = [
    {
        "slug": "txm-01-intro-install",
        "category": "Termux",
        "title": "Termux Manual Ch.1 — Install & First Steps",
        "summary": "What Termux is, installing it correctly (F-Droid, not Play), and initial setup.",
        "body": """**What is Termux?**
Termux is a terminal emulator and Linux environment for Android — a full package ecosystem with no root required. It's the single best mobile platform for scripting, SSH, development and (authorized) security work on a phone like the Pixel 7.

**Install from the RIGHT source**
The Google Play version is **deprecated and broken**. Install from **F-Droid** or the GitHub releases:
```
# F-Droid: install the F-Droid app, then search "Termux"
# or grab the APK from github.com/termux/termux-app/releases
```
Never mix Play Store and F-Droid builds — signatures differ and packages break.

**First run: update everything**
```
pkg update && pkg upgrade -y
```

**Storage access (read your phone's files)**
```
termux-setup-storage          # grants access; creates ~/storage
ls ~/storage/shared           # your internal storage (DCIM, Download...)
```

**Essential first packages**
```
pkg install -y git curl wget openssh nano vim python
pkg install -y termux-api      # bridge to Android features
```

**Companion apps (install alongside)**
- **Termux:API** — camera, GPS, clipboard, notifications from the CLI.
- **Termux:Styling** — fonts/colors.
- **Termux:Boot** — run scripts at boot.
- **Termux:Widget** — home-screen script shortcuts.

**Know your environment**
```
echo $PREFIX                  # /data/data/com.termux/files/usr
echo $HOME                    # /data/data/com.termux/files/home
uname -a                      # Android/Linux kernel
```
Termux lives under `$PREFIX`; it is NOT a standard FHS `/usr`.""",
    },
    {
        "slug": "txm-02-package-management",
        "category": "Termux",
        "title": "Termux Manual Ch.2 — Package Management (pkg & apt)",
        "summary": "Install, search, upgrade and manage packages and extra repositories.",
        "body": """**pkg — the friendly front-end to apt**
```
pkg update                    # refresh package lists
pkg upgrade -y                # upgrade all
pkg install nmap              # install
pkg uninstall nmap            # remove
pkg search hydra              # find a package
pkg list-installed            # what's installed
pkg list-all                  # everything available
pkg show python               # package details
pkg reinstall openssl         # fix a broken package
```

**apt works too (pkg wraps it)**
```
apt update && apt full-upgrade -y
apt install git
apt show tsu
apt-cache search wordlist
```

**Extra repositories (more packages)**
```
pkg install root-repo         # tools that assume root
pkg install x11-repo          # GUI/X11 packages
pkg install tur-repo          # Termux User Repository (extra builds)
pkg install science-repo      # scientific packages
```

**Fixing common issues**
```
termux-change-repo            # switch to a faster/working mirror
pkg update                    # after changing repo
apt --fix-broken install      # repair dependency problems
```

**Keep it lean**
```
apt autoremove                # remove orphaned deps
apt clean                     # clear the download cache
du -sh $PREFIX                # how big is your install
```

**Golden rules**
- Always `pkg upgrade` before installing new things (mismatched libs break builds).
- If a package won't build, check `tur-repo` or install via `pip`/`cargo` instead.
- Don't run as a weird user — Termux has its own single app UID.""",
    },
    {
        "slug": "txm-03-shell-files",
        "category": "Termux",
        "title": "Termux Manual Ch.3 — Shell, Files & Editing",
        "summary": "Navigating, editing files, permissions quirks, and customizing your shell.",
        "body": """**Navigation & files (standard Linux)**
```
pwd; ls -lah; cd ~; cd -
mkdir -p projects/tool
cp -r src dst; mv a b; rm -rf dir
find . -name "*.py"
grep -RIn "token" .
```

**Editing**
```
nano file.py                  # beginner-friendly
vim file.py                   # powerful (:wq to save/quit)
pkg install micro && micro f  # modern, easy editor
```

**The storage bridge**
```
ls ~/storage/shared/Download  # files from other apps
cp report.pdf ~/storage/shared/Download/   # share out to Android
```

**Permissions quirks**
- Termux files live under its private app dir — standard `chmod`/`chown` apply within it.
- You cannot `chmod +x` scripts on `~/storage` (Android FUSE); copy them into `$HOME` first.

**Customize your shell (zsh + oh-my-zsh)**
```
pkg install zsh git
sh -c "$(curl -fsSL https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh)"
chsh -s zsh                   # make zsh default
```

**Useful ~/.bashrc / ~/.zshrc aliases**
```
alias ll='ls -lah'
alias up='pkg update && pkg upgrade -y'
alias myip='curl -s ifconfig.me'
export EDITOR=nano
```

**tmux — keep sessions alive**
```
pkg install tmux
tmux                          # start
# Ctrl-b d  detach,  tmux attach  to return
```
Essential so long-running jobs survive the app being backgrounded.

**Clipboard & sharing (Termux:API)**
```
termux-clipboard-set "hello"
termux-clipboard-get
termux-share file.txt
```""",
    },
    {
        "slug": "txm-04-networking-ssh",
        "category": "Termux",
        "title": "Termux Manual Ch.4 — Networking, SSH & Servers",
        "summary": "Run SSH in/out, transfer files, and host services from your phone.",
        "body": """**SSH out to other machines**
```
pkg install openssh
ssh user@192.168.1.10
ssh -p 2222 user@host
ssh-keygen -t ed25519         # make a key
ssh-copy-id user@host         # install it on the server
```

**SSH INTO your phone (run a server)**
```
sshd                          # start the SSH daemon (listens on 8022)
whoami                        # your Termux username
passwd                        # set a password (or use keys)
# from a laptop:
ssh -p 8022 u0_aXXX@<phone-ip>
```
Find your phone's IP with `ifconfig` or `ip a`.

**File transfer**
```
scp -P 8022 file u0_aXXX@phone-ip:~/   # to phone
scp file user@server:~/                # to server
rsync -avP dir/ user@server:~/dir/     # efficient sync
pkg install croc && croc send file     # easy cross-device transfer
```

**Quick HTTP server (share files on your LAN)**
```
cd ~/storage/shared/Download
python -m http.server 8080
# browse http://<phone-ip>:8080 from any device
```

**Networking tools**
```
pkg install nmap curl wget dnsutils net-tools
ip a; ifconfig
nmap -sn 192.168.1.0/24       # scan your LAN (your network only)
curl -s ifconfig.me           # public IP
ping -c3 1.1.1.1
dig example.com
```

**Expose a local service to the internet (dev)**
```
pkg install openssh
ssh -R 80:localhost:8080 nokey@localhost.run   # instant public URL
```

**Keep servers running**
Use `tmux` (Ch.3) and acquire a wake-lock so Android doesn't kill Termux:
```
termux-wake-lock             # prevent sleep
termux-wake-unlock           # release
```""",
    },
    {
        "slug": "txm-05-dev-automation",
        "category": "Termux",
        "title": "Termux Manual Ch.5 — Development & Automation",
        "summary": "Code in Python/Node/others, use Termux:API, and schedule tasks.",
        "body": """**Programming languages**
```
pkg install python nodejs rust golang clang ruby php
python --version; node --version
pip install requests rich
npm install -g http-server
```

**A dev workflow on the phone**
```
pkg install git neovim
git clone https://github.com/you/project
cd project && python main.py
```

**Termux:API — scripting Android**
```
pkg install termux-api
termux-battery-status            # JSON battery info
termux-location                  # GPS coordinates
termux-camera-photo out.jpg      # take a photo
termux-notification -t "Done" -c "Build finished"
termux-sms-list                  # read SMS (with permission)
termux-torch on                  # flashlight
termux-tts-speak "hello"         # text to speech
termux-sensor -s accelerometer -n 5
```

**Scheduling & automation**
```
# cron via cronie
pkg install cronie
crond                            # start the daemon
crontab -e                       # add: */30 * * * * ~/backup.sh
```
Or run at boot with **Termux:Boot**: put scripts in `~/.termux/boot/`.

**Home-screen shortcuts (Termux:Widget)**
Put executable scripts in `~/.shortcuts/` and add the widget to your launcher to run them with one tap.

**Example: a daily backup script**
```
#!/data/data/com.termux/files/usr/bin/bash
tar czf ~/storage/shared/Download/backup-$(date +%F).tgz ~/projects
termux-notification -t "Backup" -c "Projects backed up"
```
```
chmod +x ~/backup.sh
```

**Python tool example (works great in Termux)**
```
pip install requests
python -c "import requests; print(requests.get('https://ifconfig.me').text)"
```""",
    },
    {
        "slug": "txm-06-security-toolkit",
        "category": "Termux",
        "title": "Termux Manual Ch.6 — Security Toolkit (Authorized Use)",
        "summary": "Install and run common security tools in Termux — on systems you're allowed to test.",
        "body": """**Reminder:** only test systems you own or are authorized to assess.

**Core security packages**
```
pkg install nmap hydra nikto sqlmap hashcat john
pkg install git python
pip install requests
```

**Recon from your phone**
```
nmap -sV 192.168.1.10           # version scan (your LAN)
pkg install dnsutils
dig any example.com
curl -sI https://example.com    # headers
```

**Installing GitHub tools**
```
git clone https://github.com/s0md3v/XSStrike
cd XSStrike && pip install -r requirements.txt
python xsstrike.py -u "https://target/?q=1"
```

**Wordlists**
```
pkg install wordlists           # or:
git clone https://github.com/danielmiessler/SecLists
```

**Metasploit in Termux**
```
# easiest via the community installer script
pkg install wget
source <(wget -qO- https://raw.githubusercontent.com/gushmazuko/metasploit_in_termux/master/metasploit.sh)
msfconsole
```
(Heavy — expect a large download and slow first start.)

**A full Linux distro inside Termux (proot-distro)**
When a tool won't build natively, run real Debian/Kali:
```
pkg install proot-distro
proot-distro install debian
proot-distro login debian
# now you're in Debian: apt install anything
```
This gives you a near-complete Linux userland without root.

**Limitations to know**
- **No monitor mode / packet injection** without a rooted kernel + external adapter — most Wi-Fi attacks won't work on a stock phone radio.
- Raw sockets and some scans need root (`tsu`).
- Heavy GPU cracking (hashcat `-D 1`) is limited on phones.

**Safe practice**
Keep a dedicated Termux environment, snapshot important configs to `~/storage/shared`, and never run tools against networks you don't own.""",
    },
]
