"""Linux Manual — Advanced chapters (extends the 6-chapter core). Category: "Linux"."""

LINUX_ADVANCED = [
    {
        "slug": "lxm-07-advanced-bash",
        "category": "Linux",
        "title": "Linux Manual Ch.7 — Advanced Bash & Text-Fu",
        "summary": "Arrays, parameter expansion, process substitution and heavy awk/sed pipelines.",
        "body": """**Parameter expansion (no extra processes)**
```
f="/tmp/scan.txt"
echo "${f##*/}"       # basename -> scan.txt
echo "${f%.*}"         # strip extension -> /tmp/scan
echo "${f/txt/log}"    # replace -> /tmp/scan.log
echo "${name:-default}"   # default if unset
echo "${#name}"        # string length
```

**Arrays**
```
hosts=(10.0.0.1 10.0.0.2 10.0.0.3)
echo "${hosts[0]}"; echo "${hosts[@]}"; echo "${#hosts[@]}"
for h in "${hosts[@]}"; do ping -c1 "$h"; done
```

**Process substitution & here-strings**
```
diff <(sort a.txt) <(sort b.txt)      # compare without temp files
grep -f <(cut -d, -f1 ids.csv) log
awk '{print}' <<< "$myvar"             # feed a var as stdin
```

**Heredocs**
```
cat > config.ini <<'EOF'
[server]
host=10.0.0.5
EOF
```

**Advanced awk**
```
awk -F, 'NR>1 {a[$2]++} END{for(k in a) print k, a[k]}' data.csv  # group count
awk '$3+0 > 100' file                                            # numeric filter
awk 'length($0) > 80' file                                       # long lines
```

**Advanced sed**
```
sed -E 's/([0-9]+)\\.([0-9]+)/\\2.\\1/' file   # swap with groups
sed '0,/foo/s//bar/' file                      # replace first match only
```

**Robust scripts**
```
set -euo pipefail
trap 'echo "error on line $LINENO"' ERR
IFS=$'\\n'
```""",
    },
    {
        "slug": "lxm-08-systemd-services",
        "category": "Linux",
        "title": "Linux Manual Ch.8 — Writing systemd Services & Timers",
        "summary": "Create your own daemons and scheduled timers the modern way.",
        "body": """**A custom service unit**
```
# /etc/systemd/system/myapp.service
[Unit]
Description=My App
After=network.target

[Service]
ExecStart=/usr/bin/python3 /opt/myapp/app.py
Restart=on-failure
User=myapp
WorkingDirectory=/opt/myapp
Environment=ENV=prod

[Install]
WantedBy=multi-user.target
```
Enable and run:
```
sudo systemctl daemon-reload
sudo systemctl enable --now myapp
systemctl status myapp
journalctl -u myapp -f        # live logs
```

**Timers (cron replacement)**
```
# /etc/systemd/system/backup.service  -> ExecStart=/opt/backup.sh  (Type=oneshot)
# /etc/systemd/system/backup.timer
[Timer]
OnCalendar=*-*-* 03:00:00
Persistent=true
[Install]
WantedBy=timers.target
```
```
sudo systemctl enable --now backup.timer
systemctl list-timers
```

**Managing units**
```
systemctl start/stop/restart/reload myapp
systemctl disable myapp
systemctl cat myapp              # show the unit file
systemctl daemon-reload          # after editing units
```

**Security hardening keys (add under [Service])**
```
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/opt/myapp/data
```

**Why it matters for security**
Writable unit files or `ExecStart` targets owned by a low-priv user = privilege escalation. Audit with:
```
find /etc/systemd -writable 2>/dev/null
```""",
    },
    {
        "slug": "lxm-09-containers-namespaces",
        "category": "Linux",
        "title": "Linux Manual Ch.9 — Containers, Namespaces & Isolation",
        "summary": "Docker/Podman basics, how containers work, and container escape awareness.",
        "body": """**What a container really is**
A process isolated with **namespaces** (pid, net, mnt, user...) and limited by **cgroups**. Not a VM — it shares the host kernel.

**Docker essentials**
```
docker run --rm -it ubuntu bash        # throwaway shell
docker ps; docker ps -a                 # running / all
docker images                           # local images
docker exec -it <id> bash               # shell into a container
docker logs -f <id>                     # follow logs
docker build -t myimg .                 # build from a Dockerfile
docker stop <id>; docker rm <id>
```

**Podman (rootless, daemonless alternative)**
```
podman run --rm -it alpine sh
podman ps
```

**Volumes & networking**
```
docker run -v $(pwd):/data myimg        # bind mount
docker run -p 8080:80 nginx             # publish port
docker network ls
```

**A minimal Dockerfile**
```
FROM python:3.12-slim
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["python", "app.py"]
```

**Container security awareness**
- `--privileged` or a mounted `/var/run/docker.sock` = effectively host root (escape path).
- Check from inside a container:
```
capsh --print                          # capabilities
ls -la /var/run/docker.sock             # mounted docker socket?
mount | grep -i host                    # suspicious host mounts
```
- Harden: drop capabilities (`--cap-drop ALL`), run as non-root user, read-only rootfs, no socket mounts.

**Namespaces by hand**
```
unshare --fork --pid --mount-proc bash  # new PID namespace
lsns                                     # list namespaces
```""",
    },
    {
        "slug": "lxm-10-troubleshooting",
        "category": "Linux",
        "title": "Linux Manual Ch.10 — Troubleshooting & Performance",
        "summary": "Diagnose boot, disk, memory, network and process problems systematically.",
        "body": """**Boot & service failures**
```
journalctl -b                 # logs from this boot
journalctl -p err -b          # errors only
systemctl --failed            # failed units
dmesg -T | tail               # kernel messages (human timestamps)
```

**Disk full / I/O**
```
df -h                         # which mount is full
du -sh /* 2>/dev/null | sort -rh | head   # biggest dirs
ncdu /                        # interactive explorer
lsof | grep deleted           # space held by deleted-but-open files
iostat -x 1                   # per-disk I/O load
```

**Memory & OOM**
```
free -h
ps aux --sort=-%mem | head    # top memory users
dmesg | grep -i "oom"         # out-of-memory kills
vmstat 1
```

**CPU & load**
```
uptime                        # load averages
top -o %CPU                   # sort by CPU
pidstat 1                     # per-process CPU
```

**Network issues**
```
ip a; ip r                    # addresses & routes
ss -tulnp                     # listening sockets
ping -c3 1.1.1.1; ping -c3 google.com   # L3 vs DNS
dig google.com                # DNS resolution
curl -v https://site          # TLS/HTTP handshake detail
traceroute 1.1.1.1
```

**Find what's using a port / file**
```
sudo lsof -i :8080
sudo fuser -k 8080/tcp        # kill whatever holds the port
```

**Tracing a misbehaving process**
```
strace -p <pid>               # syscalls in real time
strace -f -e trace=open ./app # which files it opens
ltrace ./app                  # library calls
```

**A systematic method**
1. Reproduce. 2. Check logs (`journalctl`, `dmesg`). 3. Isolate the layer (disk/mem/net/app). 4. Change one thing. 5. Verify. Document the fix.""",
    },
]
