"""The Command Line Manual. Category: "Command Line"."""

CLI_MANUAL = [
    {
        "slug": "clm-01-shell-basics",
        "category": "Command Line",
        "title": "Command Line Ch.1 — Shell Basics & Navigation",
        "summary": "The shell, moving around, getting help, and command structure.",
        "body": """**What the shell is**
The shell (bash/zsh) reads your commands and runs programs. A command is: `program [options] [arguments]`, e.g. `ls -l /etc`.

**Navigation**
```
pwd                 # print working directory
ls -lah             # list: long, all, human sizes
cd /etc; cd ~; cd -; cd ..
pushd /var/log; popd   # directory stack
```

**Getting help (do this constantly)**
```
man ls              # full manual
ls --help           # quick usage
tldr tar            # concise examples (pkg/pip install tldr)
type cd; which nmap  # what a command is / where it lives
apropos network     # search man pages by keyword
```

**Command structure & chaining**
```
cmd1; cmd2          # run sequentially
cmd1 && cmd2        # run cmd2 only if cmd1 succeeded
cmd1 || cmd2        # run cmd2 only if cmd1 failed
cmd &               # run in background
```

**History & shortcuts**
```
history             # past commands
!!                  # repeat last command
!123                # run history item 123
Ctrl-R              # reverse search history
Ctrl-A / Ctrl-E     # jump to line start / end
Ctrl-L              # clear screen
```

**Tab completion** — press Tab to auto-complete commands, paths and (often) arguments. Your #1 speed and accuracy tool.

**Wildcards (globbing)**
```
ls *.txt            # all .txt
ls file?.log        # single-char wildcard
ls img[0-9].png     # character class
ls {a,b,c}.conf     # brace expansion
```""",
    },
    {
        "slug": "clm-02-files-text",
        "category": "Command Line",
        "title": "Command Line Ch.2 — Files, Viewing & Editing",
        "summary": "Create, copy, move, view and edit files from the terminal.",
        "body": """**Create & manage**
```
touch file.txt                 # create empty / update timestamp
mkdir -p a/b/c                 # nested dirs
cp -r src dst                  # copy (recursive)
mv old new                     # move/rename
rm file; rm -r dir; rm -rf dir # remove (careful with -rf)
ln -s /target linkname         # symlink
```

**View contents**
```
cat file                       # whole file
less file                      # scroll (q to quit, / to search)
head -n 20 file; tail -n 20 file
tail -f /var/log/syslog        # follow live
nl file                        # with line numbers
wc -l file                     # count lines
```

**Edit**
```
nano file                      # simple (Ctrl-O save, Ctrl-X exit)
vim file                       # i to insert, Esc, :wq to save+quit
```

**Permissions & ownership**
```
chmod 755 script.sh            # rwx r-x r-x
chmod +x script.sh             # add execute
chown user:group file
stat file                      # detailed metadata
umask                          # default new-file permissions
```

**Find files & disk use**
```
find . -name "*.log" -mtime -1       # .log changed in last day
find / -size +100M 2>/dev/null       # big files
du -sh *                             # size of each item here
df -h                                 # disk free by mount
```

**Archives & compression**
```
tar czf out.tgz dir/           # create gzip tarball
tar xzf out.tgz                # extract
zip -r out.zip dir/; unzip out.zip
gzip file; gunzip file.gz
```""",
    },
    {
        "slug": "clm-03-pipes-filters",
        "category": "Command Line",
        "title": "Command Line Ch.3 — Pipes, Redirection & Text Filters",
        "summary": "Compose small tools into powerful pipelines with grep, awk, sed, sort.",
        "body": """**Redirection**
```
cmd > out.txt         # stdout to file (overwrite)
cmd >> out.txt        # append
cmd 2> err.txt        # stderr to file
cmd > out.txt 2>&1    # both to one file
cmd < input.txt       # feed stdin from a file
cmd1 | cmd2           # pipe stdout of cmd1 into cmd2
```

**grep — search**
```
grep "error" log              # lines containing error
grep -i -n "fail" log         # case-insensitive, line numbers
grep -r "TODO" .              # recursive
grep -v "debug" log           # invert (exclude)
grep -E "[0-9]{3}-[0-9]{4}" f # extended regex
```

**cut / sort / uniq**
```
cut -d: -f1 /etc/passwd       # 1st field, ':' delimiter
sort file | uniq -c | sort -rn  # frequency count, most common first
sort -t, -k2 -n data.csv      # numeric sort by 2nd CSV column
```

**awk — field processing**
```
awk '{print $1}' access.log            # first column
awk -F: '{print $1, $3}' /etc/passwd   # custom delimiter
awk '$3 > 1000 {print $1}' data        # conditional
awk '{sum+=$2} END {print sum}' data   # sum a column
```

**sed — stream editing**
```
sed 's/foo/bar/g' file        # replace all foo with bar
sed -n '10,20p' file          # print lines 10-20
sed '/^#/d' config            # delete comment lines
sed -i 's/old/new/g' file     # edit in place
```

**Real pipelines**
```
cat access.log | awk '{print $1}' | sort | uniq -c | sort -rn | head  # top IPs
ps aux | grep nginx | grep -v grep                                     # find a process
cat urls.txt | sort -u | tee unique.txt | wc -l                        # dedupe + count
```

**tr, tee, xargs**
```
echo "ABC" | tr 'A-Z' 'a-z'   # lowercase
cmd | tee file                # print AND save
cat hosts.txt | xargs -I{} ping -c1 {}   # run a command per line
```""",
    },
    {
        "slug": "clm-04-processes-jobs",
        "category": "Command Line",
        "title": "Command Line Ch.4 — Processes, Jobs & System Control",
        "summary": "Manage running programs, background jobs, signals and resources.",
        "body": """**Viewing processes**
```
ps aux                 # all processes
ps aux --forest        # tree view
top / htop             # live monitor (htop is nicer)
pgrep -a ssh           # find by name
pidof nginx            # PID of a process
```

**Controlling processes**
```
kill <pid>             # polite stop (SIGTERM)
kill -9 <pid>          # force (SIGKILL)
killall firefox        # by name
pkill -f "python app"  # by command pattern
nice -n 10 cmd         # start with lower priority
renice 5 -p <pid>      # change priority
```

**Jobs & backgrounding**
```
cmd &                  # start in background
jobs                   # list jobs
fg %1; bg %1           # foreground/background job 1
Ctrl-Z                 # suspend current job
nohup cmd &            # survive logout
disown %1              # detach from shell
```
Use **tmux**/**screen** to keep sessions alive across disconnects.

**Signals**
```
kill -l                # list all signals
# common: 2=SIGINT(Ctrl-C) 9=SIGKILL 15=SIGTERM 1=SIGHUP 19=SIGSTOP
```

**Resource & system info**
```
free -h                # memory
df -h; du -sh *        # disk
uptime                 # load average
lsof -i                # open network connections
lsof -p <pid>          # files a process has open
vmstat 1; iostat 1     # live system stats
```

**Scheduling**
```
crontab -e             # edit your cron jobs
# m h dom mon dow cmd  -> 0 3 * * * /home/u/backup.sh
at 22:00               # one-off scheduled command
sleep 5; echo done     # delay
watch -n2 'df -h'      # re-run every 2s
```""",
    },
    {
        "slug": "clm-05-env-scripting",
        "category": "Command Line",
        "title": "Command Line Ch.5 — Environment, Config & Scripting",
        "summary": "Variables, PATH, aliases, dotfiles, and writing reusable shell scripts.",
        "body": """**Environment variables**
```
echo $HOME $USER $SHELL
export API_URL="https://x"     # set for this session + children
env | sort                     # list all
printenv PATH
unset API_URL
```

**PATH — how commands are found**
```
echo $PATH                     # colon-separated dirs searched
export PATH="$HOME/bin:$PATH"   # add your own bin first
```

**Aliases & functions (put in ~/.bashrc or ~/.zshrc)**
```
alias ll='ls -lah'
alias gs='git status'
mkcd(){ mkdir -p "$1" && cd "$1"; }   # function with an argument
```
Reload after editing: `source ~/.bashrc`.

**Dotfiles worth knowing**
- `~/.bashrc` / `~/.zshrc` — interactive shell config.
- `~/.profile` — login shell environment.
- `~/.ssh/config` — SSH host shortcuts.
```
# ~/.ssh/config
Host box
  HostName 10.0.0.5
  User kali
  Port 2222
```
Then just: `ssh box`.

**Scripting essentials**
```
#!/usr/bin/env bash
set -euo pipefail              # fail fast
name="${1:-world}"             # default arg
for f in *.txt; do echo "$f"; done
if [[ -f config ]]; then echo "found"; fi
count=$(ls | wc -l); echo "$count files"
```
Make it runnable:
```
chmod +x script.sh
./script.sh arg1
```

**Reading input & exit codes**
```
read -p "Target: " target
echo "scanning $target"
cmd; echo "exit code: $?"      # $? = last command's status (0 = success)
```

**Quoting rules (avoid bugs)**
- Double quotes `"$var"` — expand variables, keep spaces safe.
- Single quotes `'literal'` — no expansion.
- Always quote variables that may contain spaces/paths.""",
    },
    {
        "slug": "clm-06-remote-power",
        "category": "Command Line",
        "title": "Command Line Ch.6 — Remote Access & Power Tools",
        "summary": "SSH, file transfer, multiplexers, and productivity tools that level you up.",
        "body": """**SSH — your remote lifeline**
```
ssh user@host
ssh -p 2222 user@host
ssh-keygen -t ed25519          # make a key pair
ssh-copy-id user@host          # passwordless login
ssh user@host 'uptime'         # run one remote command
```

**SSH tunneling**
```
ssh -L 8080:localhost:80 user@host   # local forward
ssh -D 1080 user@host                 # SOCKS proxy
ssh -R 9000:localhost:3000 user@host  # remote forward
```

**File transfer**
```
scp file user@host:~/           # copy to remote
scp user@host:~/file .          # copy from remote
rsync -avP dir/ user@host:~/dir/   # efficient sync (resumable)
sftp user@host                  # interactive transfer
```

**Multiplexers (keep sessions alive)**
```
tmux                            # start
# Ctrl-b c new window, Ctrl-b d detach, tmux attach to return
screen; screen -r               # alternative
```

**Downloading & APIs**
```
curl -s https://api/x | jq .    # fetch + pretty JSON
curl -O https://host/file       # save with original name
wget -c https://host/big.iso    # resume a download
```

**Modern power tools (install once, use forever)**
```
fzf          # fuzzy finder (Ctrl-R on steroids)
ripgrep (rg) # blazing-fast recursive search
bat          # cat with syntax highlighting
fd           # friendlier find
zoxide       # smarter cd (jump to frequent dirs)
htop ncdu    # process + disk explorers
tldr         # example-first command help
```

**Productivity habits**
- Learn `Ctrl-R`, tab-completion, and `!!`/`!$`.
- Build an alias/function library in your dotfiles.
- Keep `~/.ssh/config` shortcuts for every box you touch.
- Use `tmux` so nothing dies when the connection drops.""",
    },
]
