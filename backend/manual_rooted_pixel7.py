"""Rooted Pixel 7 Playbook. Category: "Rooted Pixel 7"."""

ROOTED_PIXEL7_MANUAL = [
    {
        "slug": "rpx-01-root-foundation",
        "category": "Rooted Pixel 7",
        "title": "Rooted Pixel 7 Ch.1 — Root Foundations & Magisk",
        "summary": "What root gives you on panther, confirming Magisk, and the init_boot rule.",
        "body": """**What root unlocks on the Pixel 7 (panther)**
Root = full control: systemless mods, firewalls that see every app, full backups, ad-blocking, automation, and deep customization impossible on stock.

**The panther rule (Android 13+)**
Root comes from patching the **`init_boot`** partition with Magisk — NOT `boot`. See the LineageOS Manual Part 4 for the full flashing steps.
```
adb reboot bootloader
fastboot flash init_boot magisk_patched.img
fastboot reboot
```

**Confirm root**
```
adb shell su -c 'id'        # uid=0(root)
```
Or open Magisk → it shows an installed version.

**Grant root to apps safely**
In Magisk → **Superuser**, approve apps one at a time. Deny anything you don't recognize.

**Zygisk + DenyList (keep banking/DRM working)**
Magisk → Settings → enable **Zygisk** → reboot. Then **Configure DenyList** and tick sensitive apps (expand to all processes). Add **Shamiko** for stronger hiding.

**Pass Play Integrity on a rooted ROM**
Install the **Play Integrity Fix (PIF)** Magisk module → reboot → check with "Play Integrity API Checker". Aim for BASIC + DEVICE integrity (STRONG needs a locked bootloader).

**Golden safety rules**
- Keep the **stock `init_boot.img`** for your build to un-root instantly.
- Keep the full **factory image** downloaded (your recovery parachute).
- Never `fastboot flashing lock` on a custom/rooted ROM — it can hard-brick panther.
- Snapshot/export configs before big changes.""",
    },
    {
        "slug": "rpx-02-debloat-privacy",
        "category": "Rooted Pixel 7",
        "title": "Rooted Pixel 7 Ch.2 — Debloat, Firewall & Privacy",
        "summary": "Remove bloat, control every app's network, and lock down tracking.",
        "body": """**Debloat without root (reversible, per-user)**
```
adb shell pm list packages | grep -i google
adb shell pm uninstall -k --user 0 com.google.android.apps.maps
adb shell cmd package install-existing com.google.android.apps.maps   # restore
```
Keep `com.google.android.gms` + `com.android.vending` if you rely on Google apps.

**Debloat WITH root (full removal via modules)**
Flagship tool: a **debloat Magisk module** or manual removal of `/system/app` and `/system/priv-app` entries (systemless — reversible by disabling the module).

**App-level firewall (root)**
- **AFWall+** — iptables front-end; default-deny, whitelist only what needs internet.
```
# grant AFWall+ root, set default policy DENY, allow your chosen apps
```
- **NetGuard** (no root) — local-VPN firewall alternative.

**System-wide ad/tracker blocking (root)**
- **AdAway** — edits a systemless `hosts` file.
```
# AdAway -> enable -> StevenBlack hosts -> apply -> reboot
```
- Or Magisk **systemless hosts** + a blocklist.

**DNS privacy (no root needed)**
Settings → Network → **Private DNS** → `dns.adguard-dns.com` (blocks ads/trackers at the OS level).

**Granular permission control**
- Revoke background location, mic, camera from apps that don't need them.
- On LineageOS/GrapheneOS: cut an app's **network** or **sensors** permission entirely.

**Profiles & isolation**
Use a separate Android **user profile** or **Shelter** (work profile) to sandbox Google/invasive apps away from your main profile.""",
    },
    {
        "slug": "rpx-03-backup-automation",
        "category": "Rooted Pixel 7",
        "title": "Rooted Pixel 7 Ch.3 — Backups, Automation & Performance",
        "summary": "Full app+data backups, scripting with Tasker/Termux, and tuning performance.",
        "body": """**Full backups (root)**
- **Neo Backup** (successor to OAndBackupX) — per-app APK **+ data**, scheduled, encrypted.
```
# install Neo Backup, grant root, set default to App+Data, schedule nightly
```
- **Seedvault** (built into many AOSP ROMs) — system backup to USB/Nextcloud with a passphrase.
- **adb backup** is deprecated/unreliable on Android 13 — prefer the above.

**Backup partitions before risky changes**
```
adb shell su -c 'dd if=/dev/block/by-name/init_boot of=/sdcard/init_boot.img'
adb pull /sdcard/init_boot.img
```

**Automation**
- **Tasker** (+ root) — automate anything: toggle firewall on Wi-Fi, auto-rotate logs, scripted backups.
- **Termux + Termux:Boot** — run shell scripts at boot; schedule with `cronie`.
```
pkg install cronie tsu && crond
# crontab: 0 3 * * * su -c '/data/local/tmp/backup.sh'
```

**Performance & battery tuning (root)**
```
# CPU governor / thermals
adb shell su -c 'cat /sys/class/thermal/thermal_zone0/temp'
# Kill animations for snappiness
adb shell settings put global window_animation_scale 0.5
adb shell settings put global transition_animation_scale 0.5
adb shell settings put global animator_duration_scale 0.5
```
- **Kernel managers** (e.g. for custom kernels) tune governors, under/over-clock, and I/O schedulers.
- **Greenify/native Doze** to curb background drain.

**Storage hygiene**
```
adb shell su -c 'du -sh /data/data/* | sort -rh | head'   # biggest app data
```""",
    },
    {
        "slug": "rpx-04-customization-kernels",
        "category": "Rooted Pixel 7",
        "title": "Rooted Pixel 7 Ch.4 — Customization, Kernels & Modules",
        "summary": "Theming, custom kernels, and the must-have Magisk modules for panther.",
        "body": """**Magisk modules worth installing**
- **Play Integrity Fix** — pass integrity on a rooted ROM.
- **Shamiko** — hide root from DenyList apps.
- **Systemless hosts / AdAway** — ad blocking.
- **LSPosed** (via Zygisk) — framework for Xposed modules.
- **Universal SafetyNet Fix** (legacy) / PIF (current).
Install: Magisk → Modules → Install from storage → reboot.

**LSPosed + modules (deep app tweaks)**
```
# enable Zygisk, flash LSPosed zip, reboot, open LSPosed manager
```
Popular modules: hide mock location, remove app ads, tweak UI.

**Custom kernels (panther)**
A custom kernel adds governors, KernelSU options, better thermals, and sometimes external Wi-Fi adapter support.
```
# flash a panther kernel's AnyKernel3 zip in recovery, or:
adb reboot bootloader
fastboot flash boot kernel-boot.img    # some kernels patch boot/init_boot
```
Always match the kernel to your exact ROM/Android version; keep stock images to revert.

**Theming & UI**
- **LineageOS Styles** — accent, icon shape, fonts, dark schedule.
- **Substratum/overlay** themes (ROM-dependent).
- **KWGT/Nova Launcher** for custom home screens and widgets.

**External hardware via OTG (where root/kernel allows)**
- USB Ethernet, external Wi-Fi adapters (for monitor mode with a compatible chipset + kernel), USB storage, keyboards.
```
adb shell su -c 'dmesg | tail'    # watch the kernel recognize OTG devices
```

**Reversibility first**
Every module/kernel change should be undoable: modules disable from Magisk, kernels revert by flashing the stock boot/init_boot. Keep backups (Ch.3).""",
    },
    {
        "slug": "rpx-05-security-recovery",
        "category": "Rooted Pixel 7",
        "title": "Rooted Pixel 7 Ch.5 — Security Trade-offs & Recovery",
        "summary": "Understand the risks of root, harden anyway, and recover from any mistake.",
        "body": """**The honest security trade-off**
Unlocking + rooting disables locked Verified Boot and weakens tamper resistance. A rooted phone is a power tool, not a high-threat-model device. Mitigate, don't pretend the risk is zero.

**Harden a rooted phone anyway**
- Strong 6+ digit PIN / passphrase; enable **auto-reboot** (returns to Before-First-Unlock, evicting keys).
- Keep DenyList + Shamiko tight so sensitive apps can't see root.
- Minimize which apps get root (Magisk Superuser log).
- Firewall (AFWall+) default-deny; block telemetry.
- Private DNS + ad/tracker blocking.
- Don't sideload random "root" APKs — they can abuse su.

**Everyday safety**
- Review Magisk Superuser grants monthly.
- Avoid banking on the same profile as experimental mods if integrity matters.
- Back up before every risky change (Ch.3).

**Recovery toolkit**
```
# Un-root: restore stock init_boot
fastboot flash init_boot init_boot.img && fastboot reboot
# Bootloop: try the other A/B slot
fastboot --set-active=other && fastboot reboot
# Last resort: full factory image (keeps/wipes per -w)
./flash-all.sh
```

**Return to a clean, secure state**
1. Flash the full **stock factory image** for panther.
2. Verify it boots stock.
3. Optionally `fastboot flashing lock` — **only** on complete stock firmware (this wipes and restores locked Verified Boot).

**If something breaks mid-change**
As long as `fastboot devices` lists the phone, you're recoverable. Keep calm, boot to bootloader, and reflash the stock image or the stock init_boot. The LineageOS Manual Part 7 has the full troubleshooting + restore flow.""",
    },
]
