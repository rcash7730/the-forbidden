"""LineageOS Pixel 7 (panther) — Advanced / Midnight Panther Manual.
Category: "LineageOS" (extends the 7-part core series).
"""

LINEAGE_ADVANCED = [
    {
        "slug": "lgm-adv-01-microg-degoogle",
        "category": "LineageOS",
        "title": "LineageOS Panther Advanced Ch.1 — microG & De-Googling",
        "summary": "Run LineageOS fully Google-free with microG, signature spoofing and push via UnifiedPush.",
        "body": """**Why microG**
microG re-implements Google Play Services with minimal tracking, so apps that need GCM/FCM, location or Maps APIs still work — without Google's full stack.

**Prerequisite: signature spoofing**
microG must impersonate `com.google.android.gms`, which needs signature spoofing. Options on panther:
- Flash a **LineageOS for microG** build (ships spoofing enabled), or
- Use the **FakeStore + microG** installer (MinMicroG) in recovery on stock LineageOS, or
- Enable spoofing via a Magisk module if rooted.

**Install (MinMicroG in recovery)**
```
adb sideload MinMicroG-Standard.zip
# reboot, open microG Settings -> Self-Check -> all ticks green
```

**Verify**
microG → **Self-Check**: "System grants signature spoofing" must be ticked, plus "Google device registration" and "Cloud Messaging".

**Push notifications without Google**
- microG's **Cloud Messaging** handles FCM-dependent apps.
- For FOSS apps, use **UnifiedPush** with a self-hosted/ntfy distributor — no Google at all.

**App stores, Google-free**
```
# Aurora Store = anonymous Play Store client
# F-Droid = FOSS apps
```
Install Aurora Store (sideload or F-Droid), log in anonymously, and install Play apps without a Google account.

**Do NOT** install GApps and microG together — pick one. If you flashed GApps earlier, you must wipe and reflash without them to switch to microG.""",
    },
    {
        "slug": "lgm-adv-02-firewall-dns",
        "category": "LineageOS",
        "title": "LineageOS Panther Advanced Ch.2 — Firewall, DNS & Network Control",
        "summary": "Per-app network control, private DNS, and VPN-based blocking on panther.",
        "body": """**LineageOS native network permission**
Unique to LineageOS/Graphene: revoke an app's internet entirely.
```
Settings -> Apps -> <app> -> Mobile data & Wi-Fi -> disable both
```

**Private DNS (DNS-over-TLS, no root)**
```
Settings -> Network & internet -> Private DNS -> Hostname:
  dns.adguard-dns.com      # blocks ads/trackers
  dns.quad9.net            # blocks malware
```

**Firewall options**
- **NetGuard** (no root) — local-VPN firewall, per-app allow/deny, logs connections, can block trackers via hosts.
- **AFWall+** (root) — iptables rules, default-deny + whitelist.
- **RethinkDNS** — combined DNS + firewall + optional WireGuard.

**System-wide blocking with a VPN slot**
Only one local-VPN app can run at a time (NetGuard OR RethinkDNS OR a real VPN). Choose one strategy.

**Real VPN (WireGuard)**
```
# Install WireGuard, import a .conf, toggle on.
# Pair with 'Always-on VPN' + 'Block connections without VPN':
Settings -> Network -> VPN -> WireGuard -> enable both toggles
```

**Verify what leaks**
- NetGuard/RethinkDNS logs show exactly which app phoned where.
- Use it to catch chatty apps and cut their network permission.

**Captive portals & Wi-Fi privacy**
```
Settings -> Network -> Wi-Fi -> (per network) Privacy -> "Use randomized MAC"
```
Keep MAC randomization on to reduce tracking across networks.""",
    },
    {
        "slug": "lgm-adv-03-updates-addonsu",
        "category": "LineageOS",
        "title": "LineageOS Panther Advanced Ch.3 — Updates, addonsu & Recovery",
        "summary": "OTA updates while keeping root, LineageOS addonsu, and recovery backups.",
        "body": """**LineageOS OTA updates**
```
Settings -> System -> Updater -> check & download -> install -> reboot
```
A/B seamless: the update installs to the inactive slot, a reboot switches to it.

**Keeping root through an OTA (Magisk)**
1. Download the OTA in the Updater but **don't reboot** after install.
2. Magisk → **Install → Install to Inactive Slot (After OTA)** → reboot.
Magisk carries root to the freshly-updated slot. If it ever fails, re-patch the new build's `init_boot.img` and `fastboot flash init_boot`.

**addonsu — LineageOS's own root (alternative to Magisk)**
LineageOS offers an `addonsu` package for basic root without Magisk:
```
adb sideload addonsu-<ver>-arm64-signed.zip
# then: Settings -> System -> Developer options -> Root access
```
Use Magisk instead if you need modules/DenyList/integrity.

**Recovery backups (LineageOS recovery is limited)**
LineageOS recovery can't do full Nandroid backups like TWRP. Back up partitions manually:
```
adb shell su -c 'dd if=/dev/block/by-name/init_boot of=/sdcard/init_boot.img'
adb pull /sdcard/init_boot.img
```
For app+data, use **Seedvault** or **Neo Backup** (Rooted Pixel 7 Manual Ch.3).

**If an update soft-bricks**
```
fastboot --set-active=other && fastboot reboot   # boot last-good slot
```
Then re-sideload the ROM or restore the stock factory image (LineageOS Manual Part 7).""",
    },
    {
        "slug": "lgm-adv-04-hardening-privacy",
        "category": "LineageOS",
        "title": "LineageOS Panther Advanced Ch.4 — Hardening & Privacy Tuning",
        "summary": "Trust, per-app permissions, sensors control, and sensible threat-model choices.",
        "body": """**Trust interface**
```
Settings -> Privacy -> Trust
```
Keep all indicators green: encryption on, secure patch level, SELinux enforcing.

**Per-app permissions (aggressive)**
- Revoke background location; set location to "While using".
- Deny microphone/camera to anything that doesn't strictly need them.
- Use **one-time** permissions where offered.

**Sensors permission (LineageOS extra)**
Deny the **sensors** permission to apps that shouldn't read the accelerometer/gyroscope/barometer — blocks a sneaky tracking/fingerprinting vector.

**Lock-screen & encryption hygiene**
- 6+ digit PIN or passphrase (not pattern).
- Enable **auto-reboot** (returns device to Before-First-Unlock, evicting keys).
- Hide sensitive notification content on the lock screen.

**Network privacy**
- MAC randomization per network (Ch.2).
- Private DNS (DoT) always on.
- A firewall that default-denies new apps.

**App sourcing**
- Prefer **F-Droid** (FOSS) and **Aurora Store** (anonymous).
- Avoid apps that demand Google Play Services unless via microG.

**Threat-model reality**
LineageOS with an **unlocked bootloader** is less tamper-resistant than locked stock or GrapheneOS. For a high threat model, GrapheneOS (locked, verified boot, no root) is stronger. LineageOS is the best balance of openness + customization for most users.

**Panther-specific note**
The Titan M2 security chip still backs key storage, but an unlocked bootloader means you lose the locked Verified Boot guarantee — accept this trade-off consciously.""",
    },
    {
        "slug": "lgm-adv-05-restore-relock",
        "category": "LineageOS",
        "title": "LineageOS Panther Advanced Ch.5 — Full Restore & Re-Locking",
        "summary": "Return panther to pristine stock and safely re-lock the bootloader.",
        "body": """**When to restore stock**
- Selling the device, warranty, or you want locked Verified Boot back.
- Recovering from a serious soft-brick.

**Step 1 — Get the factory image (panther)**
Download the latest **stock factory image** for `panther` from Google's Pixel factory image page. Match or exceed your current build.

**Step 2 — Flash everything**
```
unzip panther-<build>-factory-*.zip
cd panther-<build>
adb reboot bootloader
./flash-all.sh        # Linux/macOS  (keep -w to wipe for a clean restore)
# flash-all.bat on Windows
```
This reflashes bootloader, radio, boot, **init_boot**, system, vendor, vbmeta and resets both A/B slots to stock.

**Step 3 — Verify stock boots**
Let it boot into the stock Pixel setup. Confirm:
```
adb shell getprop ro.product.device      # panther
adb shell getprop ro.build.fingerprint    # google/panther stock
```

**Step 4 — Re-lock the bootloader (ONLY on full stock)**
```
adb reboot bootloader
fastboot flashing lock
```
Confirm on-device with Volume+Power. The phone wipes again and Verified Boot returns to the green/locked state.

**CRITICAL warnings**
- **Never** `fastboot flashing lock` with LineageOS/custom or partial firmware — it can **hard-brick** panther.
- Re-locking requires a complete, unmodified stock image already booted successfully.
- Keep the phone charged > 60% and never unplug mid-flash.

**Sanity any time**
```
fastboot getvar all | grep -E 'slot|unlocked'
```

With this, you can move freely between LineageOS, rooted setups, and pristine locked stock — and recover from anything short of a hardware fault.""",
    },
]
