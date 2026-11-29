"""The Networking Field Manual — chaptered networking-for-hackers manual.
Category: "Networking".
"""

NETWORKING_MANUAL = [
    {
        "slug": "netm-01-osi-tcpip",
        "category": "Networking",
        "title": "Networking Manual Ch.1 — OSI & TCP/IP Models",
        "summary": "The two models every tester must map attacks onto, layer by layer.",
        "body": """**Why models matter**
Every attack lives at a layer. Knowing the layer tells you the tool and the fix.

**The OSI 7-layer model (top to bottom)**
7. **Application** — HTTP, DNS, SMTP (web attacks, DNS spoofing)
6. **Presentation** — TLS/SSL, encoding (cert attacks, downgrade)
5. **Session** — session setup/teardown (session hijacking)
4. **Transport** — TCP/UDP, ports (port scans, SYN floods)
3. **Network** — IP, ICMP, routing (spoofing, MITM via routing)
2. **Data Link** — MAC, ARP, switches (ARP spoofing, VLAN hopping)
1. **Physical** — cables, radio (tapping, rogue devices)

**The TCP/IP 4-layer model (practical)**
- **Application** (OSI 5–7): HTTP, DNS, SSH…
- **Transport** (OSI 4): TCP, UDP
- **Internet** (OSI 3): IP, ICMP
- **Link** (OSI 1–2): Ethernet, Wi-Fi, ARP

**TCP vs UDP**
- **TCP:** connection-oriented, reliable, ordered. 3-way handshake: `SYN → SYN/ACK → ACK`. Used by HTTP, SSH, SMTP.
- **UDP:** connectionless, fast, no guarantee. Used by DNS, DHCP, SNMP, VoIP.

**Encapsulation**
Data is wrapped layer by layer: `[Ethernet [IP [TCP [HTTP data]]]]`. Each layer adds a header. Wireshark lets you peel these back (Ch.4).

**Mapping tools to layers**
- L2: `arpspoof`, `bettercap`, `macchanger`
- L3: `ping`, `traceroute`, `nmap -sn`
- L4: `nmap -sS/-sU`, `nc`
- L7: `curl`, `burpsuite`, `sqlmap`

**Scanning the handshake**
```
nmap -sS host     # SYN scan: send SYN, get SYN/ACK = open, never completes
nmap -sT host     # full connect (noisier)
nmap -sU host     # UDP (slow, DNS/SNMP live here)
```""",
    },
    {
        "slug": "netm-02-subnetting",
        "category": "Networking",
        "title": "Networking Manual Ch.2 — IP Addressing & Subnetting",
        "summary": "IPv4/IPv6, CIDR, subnet math, and reading a network range at a glance.",
        "body": """**IPv4 basics**
32 bits, four octets: `192.168.1.10`. Private ranges (RFC1918):
- `10.0.0.0/8`
- `172.16.0.0/12`
- `192.168.0.0/16`
Loopback `127.0.0.0/8`, link-local `169.254.0.0/16` (cloud metadata lives at `169.254.169.254`).

**CIDR & subnet masks**
`/24` = `255.255.255.0` = 256 addresses (254 usable).
```
/30  = 4 addrs   (2 usable)   mask 255.255.255.252
/29  = 8         (6)          .248
/28  = 16        (14)         .240
/27  = 32        (30)         .224
/26  = 64        (62)         .192
/25  = 128       (126)        .128
/24  = 256       (254)        .0
```
Usable hosts = 2^(32−prefix) − 2 (network + broadcast).

**Reading a range fast**
`192.168.10.0/26` → block size 64 → subnets: `.0–.63`, `.64–.127`, `.128–.191`, `.192–.255`. Network `.0`, broadcast `.63`, hosts `.1–.62`.

**Subnet tooling**
```
ipcalc 192.168.1.0/26          # prints network, broadcast, hosts
sipcalc 10.0.0.0/22
nmap 10.0.0.0/24 -sn           # enumerate a subnet
```

**IPv6 (the short version)**
128 bits, hex groups: `2001:db8::1`. `::` compresses zeros. Link-local `fe80::/10`. Scanning differs (huge space) — rely on neighbor discovery:
```
ping6 ff02::1%eth0             # all-nodes multicast
nmap -6 2001:db8::/120
```

**Why testers care**
- Scope is given in CIDR — compute exactly which hosts are in/out.
- Pivoting reveals new internal subnets (`ip r`, `arp -a`) to enumerate.
- Broadcast/multicast addresses enable discovery and some attacks.""",
    },
    {
        "slug": "netm-03-protocols-ports",
        "category": "Networking",
        "title": "Networking Manual Ch.3 — Core Protocols & Ports",
        "summary": "The protocols and port numbers you must know cold, and how each is attacked.",
        "body": """**Must-know ports (memorize these)**
```
20/21  FTP        22  SSH        23  Telnet
25     SMTP       53  DNS        67/68 DHCP
80     HTTP       110 POP3       143 IMAP
161    SNMP       389 LDAP       443 HTTPS
445    SMB        636 LDAPS      1433 MSSQL
3306   MySQL      3389 RDP       5432 Postgres
5900   VNC        6379 Redis     8080 HTTP-alt
27017  MongoDB    9200 Elastic   11211 Memcached
```

**Protocol notes & attack angles**
- **DNS (53):** zone transfer (`dig axfr @ns target.com`), spoofing, tunneling.
- **HTTP/HTTPS (80/443):** the whole of web hacking (Ethical Hacking Manual Ch.7).
- **SMB (445):** null sessions, EternalBlue-class RCE, share looting.
- **SNMP (161/udp):** community strings (`public`/`private`) leak device info.
- **SMTP (25):** user enumeration (`VRFY`/`EXPN`), open relay.
- **RDP (3389):** brute force, BlueKeep-class CVEs.
- **Redis/Mongo/Elastic:** frequently exposed with **no auth** — instant data access.

**Grabbing banners / versions**
```
nc 10.0.0.5 22                       # SSH banner
curl -sI http://10.0.0.5             # HTTP server header
nmap -sV -p- 10.0.0.5                # version everything
snmpwalk -v2c -c public 10.0.0.5     # SNMP dump
dig axfr @10.0.0.5 target.com        # attempt zone transfer
```

**Stateful vs stateless & why scans behave**
TCP scans observe handshake behavior (open/closed/filtered). `filtered` usually means a firewall dropped the probe. Use `-Pn` when ICMP is blocked, `--reason` to see why nmap classified a port.

**Encrypted vs plaintext**
Telnet(23), FTP(21), HTTP(80), SNMPv1/2 send **credentials in clear** — sniffable on a shared segment (Ch.4/Ch.6). Recommend their encrypted replacements (SSH, FTPS/SFTP, HTTPS, SNMPv3).""",
    },
    {
        "slug": "netm-04-packet-analysis",
        "category": "Networking",
        "title": "Networking Manual Ch.4 — Packet Analysis (tcpdump & Wireshark)",
        "summary": "Capture and read traffic: filters, following streams, and extracting secrets.",
        "body": """**Capturing with tcpdump (CLI, lightweight)**
```
sudo tcpdump -i eth0                       # live
sudo tcpdump -i eth0 -w cap.pcap           # to file
sudo tcpdump -i eth0 port 80               # filter by port
sudo tcpdump -i eth0 host 10.0.0.5         # by host
sudo tcpdump -i eth0 'tcp port 80 and host 10.0.0.5' -A   # show ASCII
sudo tcpdump -r cap.pcap                   # read back
```
BPF filters: `port`, `host`, `net 10.0.0.0/24`, `src`/`dst`, `and`/`or`/`not`.

**Wireshark display filters (read-back power)**
```
ip.addr == 10.0.0.5
tcp.port == 445
http.request.method == "POST"
dns
tcp.flags.syn == 1 && tcp.flags.ack == 0    # SYN scans
ftp || telnet || http                        # cleartext protocols
```
Right-click a packet → **Follow → TCP Stream** to reconstruct a whole session (logins, files).

**Extracting secrets from a capture**
- **File → Export Objects → HTTP** to pull transferred files/images.
- Cleartext creds: filter `http.request` or `ftp`, read the stream.
- Credentials tool: `sudo tshark -r cap.pcap -Y http.authorization`.

**tshark (Wireshark CLI for scripting)**
```
tshark -i eth0 -f "port 53" -T fields -e dns.qry.name     # live DNS queries
tshark -r cap.pcap -Y "http.request" -T fields -e http.host -e http.request.uri
```

**Sniffing realities**
On a switched LAN you only see your own + broadcast traffic — you must MITM (ARP spoof, Ch.6) or use a SPAN/mirror port to see others. On Wi-Fi monitor mode you see the air (Ethical Hacking Manual Ch.11).

**Defender value**
Packet captures prove an attack path, reveal exfiltration, and baseline "normal" traffic so anomalies stand out. Recommend TLS everywhere so captures yield nothing useful.""",
    },
    {
        "slug": "netm-05-routing-nat-firewalls",
        "category": "Networking",
        "title": "Networking Manual Ch.5 — Routing, NAT & Firewalls",
        "summary": "How packets find their way, how NAT hides hosts, and how firewalls shape attacks.",
        "body": """**Routing basics**
```
ip r                     # routing table
ip r get 8.8.8.8         # which route/interface a dest uses
traceroute 8.8.8.8       # hop-by-hop path
```
Default gateway handles anything not on your local subnet. Compromising a router = MITM everything.

**NAT (Network Address Translation)**
Private hosts share one public IP. Types:
- **SNAT/Masquerade:** many inside → one outside (home routers).
- **DNAT/Port forwarding:** outside:port → inside host (exposes internal services).
Implication: an exposed service you hit externally is often a **port-forward** to an internal box — note it for pivoting.

**Linux firewalling (iptables / nftables)**
```
sudo iptables -L -n -v                 # list rules
sudo iptables -A INPUT -p tcp --dport 22 -j ACCEPT
sudo iptables -A INPUT -s 10.0.0.5 -j DROP
# nftables (modern)
sudo nft list ruleset
# ufw (friendly front-end)
sudo ufw allow 443/tcp; sudo ufw deny 23
```

**Reading firewall behavior during a scan**
- `filtered` (nmap) = probe dropped (stateful firewall).
- Different results for `-sS` vs `-sA` reveal stateful vs stateless filtering.
```
nmap -sA 10.0.0.5        # ACK scan maps firewall rules (filtered/unfiltered)
nmap --reason -p- 10.0.0.5
```

**Evasion (authorized testing)**
```
nmap -f 10.0.0.5                 # fragment packets
nmap --data-length 50 ...        # pad payload
nmap -D RND:10 10.0.0.5          # decoys
nmap --source-port 53 ...        # masquerade as DNS
nmap -T2 ...                     # slow to dodge rate-based IDS
```

**Defender notes**
- Default-deny inbound; allow-list only needed ports.
- Egress filtering stops reverse shells and exfiltration.
- Segment networks (VLANs) so one compromise doesn't reach everything.
- Log drops and feed an IDS/IPS (Suricata/Snort).""",
    },
    {
        "slug": "netm-06-attacks-defenses",
        "category": "Networking",
        "title": "Networking Manual Ch.6 — Network Attacks & Defenses",
        "summary": "ARP/DNS spoofing, MITM, sniffing, and the controls that stop them.",
        "body": """**ARP spoofing / MITM (Layer 2)**
Poison the ARP caches so traffic flows through you.
```
sudo sysctl -w net.ipv4.ip_forward=1       # forward so victim stays online
sudo bettercap -iface eth0
# in bettercap:
net.probe on
set arp.spoof.targets 10.0.0.50
arp.spoof on
net.sniff on
```
Now you can sniff cleartext and attempt SSL-strip (increasingly blocked by HSTS).

**DNS spoofing**
Redirect a victim's name lookups to your host (within a MITM). bettercap `dns.spoof` module or `ettercap`. Defense: DNSSEC, DoH/DoT, static trusted resolvers.

**Sniffing cleartext credentials**
With a MITM in place, filter for `http`, `ftp`, `telnet`, `pop3` in Wireshark/tshark and read the stream. Defense: encrypt everything (TLS, SSH, SFTP).

**Rogue DHCP / rogue AP**
Hand out your box as the gateway/DNS to new clients. Defense: DHCP snooping, 802.1X, wireless IPS.

**Denial of service (concept — rarely in RoE)**
SYN floods, amplification (DNS/NTP/memcached). Usually **out of scope**; mention risk, don't execute. Defense: rate limiting, SYN cookies, upstream scrubbing.

**VLAN hopping**
Double-tagging or switch-spoofing to cross VLANs. Defense: disable DTP, set proper native VLAN, lock trunk ports.

**NTLM relay / responder (Windows LANs)**
```
sudo responder -I eth0 -wv            # poison LLMNR/NBT-NS, capture NetNTLM
ntlmrelayx.py -tf targets.txt -smb2support
```
Defense: disable LLMNR/NBT-NS, enable SMB signing, segment.

**The defensive summary (report checklist)**
- Encrypt all traffic (TLS/SSH); kill Telnet/FTP/HTTP/SNMPv1-2.
- L2 protections: DHCP snooping, dynamic ARP inspection, port security, 802.1X.
- Disable LLMNR/NBT-NS; enforce SMB signing.
- Segment with VLANs + firewalls; egress-filter.
- Deploy IDS/IPS and monitor for ARP anomalies and new MACs.""",
    },
]
