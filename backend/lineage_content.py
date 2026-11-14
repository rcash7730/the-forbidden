"""In-depth LineageOS for Pixel 7 (codename: panther) knowledge series.

A multi-part, command-heavy guide. Each entry is a Library article under the
"LineageOS" category. Bodies use the app's markdown-ish renderer:
  **bold**, `inline code`, and ```fenced code blocks```.
"""

LINEAGE_ARTICLES = [
    # ============================================================= PART 1
    {
        "slug": "lineage-pixel7-01-overview",
        "category": "LineageOS",
        "title": "LineageOS on Pixel 7 — Part 1: Overview & Architecture",
        "summary": "What LineageOS is, how the Pixel 7 (panther) is built, A/B slots, and why it matters before you flash.",
        "body": """**What is LineageOS?**
LineageOS is a free, open-source Android distribution descended from CyanogenMod. It strips Google's proprietary layer, ships near-stock AOSP with privacy and customization extras (Trust, Privacy Guard, per-app controls, themes), and delivers long-term security patches to devices Google has abandoned. On the Pixel 7 it runs exceptionally well because the device is a first-class AOSP reference target.

**Know your device: Pixel 7 "panther"**
- **Codename:** `panther` (Pixel 7 Pro is `cheetah`, Pixel 7a is `lynx`). Every command, factory image, and build is codename-specific. Flashing a `cheetah` image to a `panther` will brick-boot.
- **SoC:** Google Tensor G2 (`gs201`).
- **Bootloader:** Unlockable (unlike carrier-locked US Verizon units — check first).
- **Partition scheme:** Seamless **A/B** with a dedicated `init_boot` partition (Android 13+). This single detail changes how you root (see Part 4).

**A/B seamless updates explained**
The Pixel 7 has two complete copies of the OS: **slot_a** and **slot_b**. One is active; the other receives updates in the background. A reboot swaps the active slot. Benefits:
- Updates apply while you keep using the phone.
- A failed boot automatically rolls back to the last-good slot.
- There is **no separate recovery partition** — recovery is a ramdisk inside the boot image.

Check your active slot any time:
```
fastboot getvar current-slot
```
Query both slots' status (bootable / successful / retry-count):
```
fastboot getvar all | grep slot
```

**init_boot: the Android 13 game-changer**
Before Android 13, root (Magisk) patched the `boot` image ramdisk. On the Pixel 7, the ramdisk moved to a separate **`init_boot`** partition. This means:
- You patch and flash **`init_boot`**, not `boot`, for root.
- Using the old "patch boot.img" instructions from a Pixel 5 guide will fail. This is the single most common Pixel 7 rooting mistake.

**Where LineageOS fits vs the alternatives**
- **Stock Pixel OS:** most features, full Google integration, least privacy.
- **GrapheneOS:** maximum hardening, sandboxed Play, no root by design.
- **LineageOS:** the balance — clean AOSP, optional microG or GApps, optional root, deep customization. This series targets LineageOS specifically.

**Security reality check**
Unlocking the bootloader **wipes the device** and disables Verified Boot's locked state. A custom OS with an unlocked bootloader is inherently less tamper-resistant than locked stock. You can re-lock with a self-signed AVB key on some builds, but official LineageOS does not ship a re-lockable signed build for most devices. Treat an unlocked phone as a power-user tool, not a high-threat-model daily driver.

**What you will do across this series**
1. Prepare tools and back up (Part 2).
2. Unlock the bootloader and flash LineageOS recovery + the ROM (Part 3).
3. Add root with Magisk by patching `init_boot` (Part 4).
4. Master the full adb/fastboot command set (Part 5).
5. Harden, debloat, and customize (Part 6).
6. Recover from any failure and return to stock (Part 7).

**Golden rules**
- Match **every** file to codename `panther`.
- Keep the **stock factory image** for your exact build number downloaded before you start.
- Never pull the cable mid-flash.
- Charge above 60%.""",
    },

    # ============================================================= PART 2
    {
        "slug": "lineage-pixel7-02-prerequisites",
        "category": "LineageOS",
        "title": "LineageOS on Pixel 7 — Part 2: Tools, Drivers & Backups",
        "summary": "Install platform-tools, verify adb/fastboot, enable developer options, and make real backups before touching the bootloader.",
        "body": """**1. Install Android platform-tools (adb + fastboot)**
Always use the **latest official** platform-tools. Distro packages are often too old to recognize Tensor devices.

Linux:
```
cd ~/Downloads
wget https://dl.google.com/android/repository/platform-tools-latest-linux.zip
unzip platform-tools-latest-linux.zip
export PATH="$HOME/Downloads/platform-tools:$PATH"
```
macOS:
```
brew install --cask android-platform-tools
```
Windows (PowerShell, winget):
```
winget install Google.PlatformTools
```

Verify versions (need adb 34+ / fastboot 34+ for panther):
```
adb version
fastboot --version
```

**2. udev rules (Linux only)**
Without rules, `fastboot` shows `no permissions` or `waiting for device`.
```
sudo usermod -aG plugdev $USER
sudo curl -o /etc/udev/rules.d/51-android.rules \\
  https://raw.githubusercontent.com/M0Rf30/android-udev-rules/main/51-android.rules
sudo udevadm control --reload-rules && sudo udevadm trigger
```
Log out/in so the group change applies.

**3. Enable Developer Options & USB debugging**
On the phone:
- **Settings → About phone → Build number** → tap 7 times.
- **Settings → System → Developer options** → enable **USB debugging** and **OEM unlocking**.

If **OEM unlocking is greyed out**, the bootloader cannot be unlocked (carrier lock). Stop here — you cannot proceed. This is common on US Verizon/AT&T panther units.

**4. Confirm the host sees the device**
```
adb devices
```
Approve the RSA fingerprint prompt on the phone (tick "always allow"). A healthy result:
```
List of devices attached
2B081FDH2000XX    device
```
`unauthorized` = you did not accept the prompt. `no permissions` = udev/driver issue.

**5. Identify your exact build (write this down)**
```
adb shell getprop ro.product.device        # expect: panther
adb shell getprop ro.build.fingerprint
adb shell getprop ro.build.version.release
```
Download the **stock factory image for this exact build** from Google's Pixel factory image page before continuing. This is your parachute.

**6. Back up everything that matters**
LineageOS install **wipes userdata**. Back up first.

App data + full device (adb backup is deprecated/unreliable on 13 — prefer these):
```
# Pull entire internal storage to your computer
adb pull /sdcard ./pixel7-sdcard-backup

# Export installed user app list for reference
adb shell pm list packages -3 > my-apps.txt

# Save your current DPI / display settings
adb shell wm size
adb shell wm density
```
For app data with apps, use **Neo Backup** (root) later, or **seedvault** (built into LineageOS). Photos → Google Photos/immich. Authenticator → export seeds now, you will lose TOTP otherwise.

**7. Enter the bootloader to confirm fastboot works**
```
adb reboot bootloader
fastboot devices
```
You should see your serial followed by `fastboot`. If `fastboot devices` is empty but the phone is in bootloader, it is a driver/cable/port problem — fix it **now**, not mid-flash. Use a known-good USB-C data cable and a direct port (no hubs).

Return to Android:
```
fastboot reboot
```

**Checklist before Part 3**
- [ ] `fastboot --version` ≥ 34
- [ ] `adb devices` shows `device`
- [ ] OEM unlocking enabled (not greyed out)
- [ ] Stock factory image for your build downloaded
- [ ] Full `/sdcard` pulled, 2FA seeds exported
- [ ] Battery > 60%""",
    },

    # ============================================================= PART 3
    {
        "slug": "lineage-pixel7-03-unlock-flash",
        "category": "LineageOS",
        "title": "LineageOS on Pixel 7 — Part 3: Unlock Bootloader & Flash the ROM",
        "summary": "Unlock, flash LineageOS recovery into both slots, sideload the ROM, and first boot — with every exact command.",
        "body": """**Step 1 — Unlock the bootloader (this WIPES the phone)**
Boot to bootloader and unlock:
```
adb reboot bootloader
fastboot flashing unlock
```
On the phone, use Volume keys to select **Unlock the bootloader** and press Power. The device factory-resets. Confirm:
```
fastboot getvar unlocked
# expect: unlocked: yes
```

**Step 2 — Download the right files (all `panther`)**
- `lineage-21.0-YYYYMMDD-nightly-panther-signed.zip` (the ROM)
- `lineage-21.0-YYYYMMDD-recovery-panther.img` (LineageOS recovery)
Verify integrity before flashing:
```
sha256sum lineage-21.0-*-panther-signed.zip
# compare with the hash on the LineageOS download page
```

**Step 3 — Boot (not flash) the recovery first**
Temporarily boot the Lineage recovery to stage the install without committing it:
```
fastboot flash boot lineage-21.0-*-recovery-panther.img
```
> Note for panther/Android 13: LineageOS recovery is a **boot** ramdisk image. Flash it to `boot`. (Root later patches `init_boot` — different partition, do not confuse them.)

Reboot into recovery:
```
fastboot reboot recovery
```
On the phone pick **Advanced → Reboot to recovery** once if prompted, so recovery is installed to both slots.

**Step 4 — Factory reset from recovery**
In LineageOS recovery: **Factory reset → Format data / factory reset**. This clears encryption from the old OS. Required when coming from stock.

**Step 5 — Sideload the ROM over ADB**
In recovery: **Apply update → Apply from ADB**. Then on the computer:
```
adb devices        # should show your serial with 'sideload'
adb sideload lineage-21.0-*-panther-signed.zip
```
Progress climbs to ~47% then may jump to "Total xfer: 1.00x" — that is normal, the install finished.

**Step 6 — (Optional) install the SAME ROM to the second slot**
For a clean A/B install, many flash the ROM again after switching slots so both slots match:
```
# from recovery: Advanced → Reboot to recovery, then sideload again
adb sideload lineage-21.0-*-panther-signed.zip
```
This is optional but prevents "no OS on other slot" surprises after the first OTA.

**Step 7 — Add GApps or go Google-free (decide NOW)**
You must flash GApps in the **same session, before first boot**, or re-wipe later.
- **Full Google experience:** flash MindTheGapps for Android 14 (`arm64`) via the same sideload method:
```
adb sideload MindTheGapps-14.0.0-arm64-*.zip
```
- **Degoogled:** skip GApps and install **microG** later (Part 6). Do **not** mix GApps + microG.

**Step 8 — First boot**
In recovery choose **Reboot system now**. First boot takes 3–8 minutes ("Android is starting… optimizing apps"). If it is still on the logo after 15 minutes, see Part 7 (bootloop recovery).

**Step 9 — Verify you are on LineageOS**
```
adb shell getprop ro.lineage.version
adb shell getprop ro.build.version.release    # 14
adb shell getprop ro.product.device           # panther
```

**Common flashing errors**
- `FAILED (remote: 'Flashing is not allowed...')` → OEM unlock not enabled / still locked.
- `Signature verification failed` in recovery → wrong/old GApps or corrupted zip; re-download, re-check sha256.
- `adb sideload` stuck at 0% → wrong adb (update platform-tools) or bad cable.
- Boots to stock not Lineage → recovery only on one slot; reboot to recovery and sideload again.

**Do NOT re-lock the bootloader** with a custom ROM installed unless the build explicitly supports signed AVB re-locking. Re-locking on an unsupported build **hard-bricks** the Pixel 7.""",
    },

    # ============================================================= PART 4
    {
        "slug": "lineage-pixel7-04-root-magisk",
        "category": "LineageOS",
        "title": "LineageOS on Pixel 7 — Part 4: Rooting with Magisk (init_boot)",
        "summary": "Root the Pixel 7 the correct Android 13+ way by patching init_boot — plus modules, hiding root, and passing Play Integrity.",
        "body": """**The #1 Pixel 7 rooting rule**
On Android 13+ the Pixel 7 keeps its boot ramdisk in **`init_boot`**, not `boot`. You patch and flash **init_boot**. Patching `boot` (old guides) gives you a non-rooted or bootlooping device.

**Step 1 — Get the matching init_boot.img**
It must come from the **exact LineageOS build** you are running. Two ways:
- Extract `init_boot.img` from a LineageOS "fastboot/factory" package for panther, or
- Dump it from the live device (root not required for dump via payload):
```
# If Lineage ships a payload.bin in its factory zip:
python3 -m pip install protobuf
python3 extract_payload.py payload.bin        # produces init_boot.img
```

**Step 2 — Patch it with Magisk**
1. Install the latest **Magisk APK** on the phone:
```
adb install Magisk-v27.0.apk
```
2. Push the stock `init_boot.img`:
```
adb push init_boot.img /sdcard/Download/
```
3. In Magisk → **Install → Select and Patch a File** → pick `init_boot.img`. Magisk writes `magisk_patched-XXXXX.img` to Download.
4. Pull it back:
```
adb pull /sdcard/Download/magisk_patched-*.img ./
```

**Step 3 — Flash the patched init_boot**
```
adb reboot bootloader
fastboot flash init_boot magisk_patched-*.img
fastboot reboot
```
> Prefer `fastboot flash init_boot` over `fastboot boot` here — the Pixel 7 cannot reliably `fastboot boot` a ramdisk image, so flash it.

**Step 4 — Verify root**
Open Magisk → it should show an installed version (not "N/A"). Or:
```
adb shell su -c 'id'
# expect: uid=0(root) gid=0(root) ...
```

**Step 5 — Essential Magisk settings & modules**
Enable **Zygisk** (Magisk → Settings → Zygisk) then reboot. Useful modules:
- **Play Integrity Fix / PIF** — restores `MEETS_DEVICE_INTEGRITY` so banking apps and Google certification work on a rooted ROM.
- **Shamiko** — hides root from apps in the DenyList (use with DenyList enabled, "Enforce DenyList" OFF when using Shamiko).
- **Systemless hosts** — ad-blocking via hosts file.

Install a module zip from the computer:
```
adb push PlayIntegrityFix-v18.zip /sdcard/Download/
# Magisk → Modules → Install from storage → select zip → reboot
```

**Step 6 — Hide root from specific apps**
1. Magisk → **Settings → Configure DenyList** → tick your banking / DRM apps (expand to tick all processes).
2. Rename the Magisk app (Settings → "Hide the Magisk app") so detectors cannot find the package.

**Step 7 — Check Play Integrity**
Install "Play Integrity API Checker". After PIF + reboot you want:
- `MEETS_BASIC_INTEGRITY`: PASS
- `MEETS_DEVICE_INTEGRITY`: PASS
- `MEETS_STRONG_INTEGRITY`: usually FAIL on unlocked bootloader (expected — needs locked + hardware-backed).

**Surviving OTA/LineageOS updates (keep root)**
A/B updates overwrite the inactive slot and reset `init_boot`. Recommended flow:
1. Before updating, Magisk → **Uninstall → Restore Images** (optional) or just note your build.
2. Apply the LineageOS OTA (do NOT reboot yet if using Magisk's "Install to Inactive Slot").
3. Magisk → **Install → Install to Inactive Slot (After OTA)** → reboot. Magisk carries root to the new slot.
If that fails, simply re-patch the new build's `init_boot.img` and `fastboot flash init_boot` again.

**Un-rooting**
Flash the **stock LineageOS `init_boot.img`** back:
```
fastboot flash init_boot init_boot.img
fastboot reboot
```""",
    },

    # ============================================================= PART 5
    {
        "slug": "lineage-pixel7-05-adb-fastboot-ref",
        "category": "LineageOS",
        "title": "LineageOS on Pixel 7 — Part 5: Complete adb & fastboot Command Reference",
        "summary": "An exhaustive, explained reference of every adb and fastboot command you need on the Pixel 7, including partitions and logcat.",
        "body": """**adb — connection & state**
```
adb devices -l                 # list devices with product/model/transport
adb get-state                  # device | recovery | sideload | bootloader
adb wait-for-device            # block until a device is online (scripting)
adb -s 2B081FDH2000XX shell    # target a specific serial when several attached
adb kill-server && adb start-server   # fix 'device offline' / stale daemon
adb usb                        # restart adb in USB mode
adb tcpip 5555                 # switch to wireless adb on port 5555
adb connect 192.168.1.50:5555  # connect over Wi-Fi (same LAN)
```

**adb — shell & device info**
```
adb shell                      # interactive shell
adb shell getprop              # dump every system property
adb shell getprop ro.product.device        # panther
adb shell getprop ro.lineage.version        # confirm LineageOS build
adb shell dumpsys battery      # battery level/health/temp
adb shell wm size              # screen resolution
adb shell wm density           # DPI (change: adb shell wm density 400)
adb shell settings list global # every global setting
```

**adb — files**
```
adb push local.zip /sdcard/Download/        # host -> device
adb pull /sdcard/DCIM ./DCIM-backup          # device -> host
adb shell ls -lah /sdcard/                   # browse storage
adb shell rm /sdcard/Download/old.zip        # delete
```

**adb — apps (debloat & management)**
```
adb shell pm list packages                   # all packages
adb shell pm list packages -3                # third-party only
adb shell pm list packages -s                # system only
adb install app.apk                          # install
adb install-multiple base.apk split_*.apk    # install split APKs
adb uninstall com.example.app                # full uninstall
# Debloat without root (per current user, reversible):
adb shell pm uninstall -k --user 0 com.google.android.apps.youtube
adb shell cmd package install-existing com.google.android.apps.youtube   # restore it
adb shell pm clear com.example.app           # wipe app data
adb shell pm disable-user --user 0 com.example.app
```

**adb — logcat & debugging**
```
adb logcat                                   # live log
adb logcat *:E                               # errors only
adb logcat -b crash                          # crash buffer (bootloop diagnosis)
adb logcat -d > log.txt                       # dump then exit
adb bugreport ./bugreport.zip                # full bug report
adb shell dmesg                              # kernel ring buffer (needs root for full)
```

**adb — power / reboot targets**
```
adb reboot                     # normal reboot
adb reboot bootloader          # to fastboot/bootloader
adb reboot recovery            # to recovery
adb reboot sideload            # straight into sideload mode
adb reboot fastboot            # to fastbootd (userspace fastboot)
```
> **fastboot vs fastbootd:** `bootloader` is the classic bootloader; `fastbootd` is Android's userspace fastboot used to flash **logical/dynamic** partitions (system, product, vendor). Some flashes require fastbootd.

**fastboot — info & slots**
```
fastboot devices
fastboot getvar all            # everything: version, slots, partitions
fastboot getvar current-slot   # a or b
fastboot getvar unlocked       # yes/no
fastboot --set-active=a        # switch active slot to a (or b)
```

**fastboot — unlock / lock**
```
fastboot flashing unlock       # unlock bootloader (WIPES)
fastboot flashing lock         # re-lock (DANGEROUS on custom ROM — can brick)
fastboot flashing get_unlock_ability
```

**fastboot — flashing partitions (panther)**
```
fastboot flash boot      boot.img          # kernel + recovery ramdisk
fastboot flash init_boot init_boot.img     # ROOT ramdisk (Magisk target!)
fastboot flash dtbo      dtbo.img
fastboot flash vbmeta    vbmeta.img --disable-verity --disable-verification
fastboot reboot bootloader                 # hop to fastbootd for dynamic parts
fastboot flash system    system.img        # (in fastbootd)
fastboot -w                                 # wipe userdata (format data)
```

**fastboot — full factory restore in one shot**
Google's factory package ships `flash-all` scripts:
```
# from inside the extracted panther-<build> factory folder:
./flash-all.sh        # Linux/macOS  (edit out '-w' to KEEP data)
flash-all.bat         # Windows
```

**Scripting pattern (wait + flash safely)**
```
adb reboot bootloader
fastboot wait-for-device || true
fastboot getvar current-slot
fastboot flash init_boot magisk_patched.img && fastboot reboot
```

**Quick failure map**
- `waiting for any device` → driver/cable; try other port, update platform-tools.
- `FAILED (remote: 'not allowed in locked state')` → unlock first.
- `FAILED (remote: 'partition not found')` → wrong partition name (e.g. `boot` vs `init_boot`) or need fastbootd.
- `adb: device offline` → `adb kill-server`, re-accept RSA key.""",
    },

    # ============================================================= PART 6
    {
        "slug": "lineage-pixel7-06-harden-customize",
        "category": "LineageOS",
        "title": "LineageOS on Pixel 7 — Part 6: Hardening, Debloat & Customization",
        "summary": "microG vs GApps, privacy controls, firewalling, ADB debloat, performance and UI tuning for a dialled-in panther.",
        "body": """**1. Google-free with microG (optional)**
If you skipped GApps, microG re-implements Google Play Services APIs with far less tracking.
- Easiest path: flash a **microG-included** LineageOS build, or use the **MinMicroG** installer zip in recovery.
- Enable **signature spoofing** (LineageOS "Extended" builds or via the magisk module) — microG needs it to impersonate `com.google.android.gms`.
Verify microG self-check: microG app → **Self-Check**, all boxes ticked.
Do **not** install GApps and microG together.

**2. Privacy & permission hardening (LineageOS built-ins)**
- **Settings → Privacy → Trust** → keep all indicators green.
- **Privacy Guard / per-app permissions** → revoke background location, phone, SMS from anything that does not need them.
- **Network permission:** LineageOS lets you cut an app's internet entirely:
  Settings → Apps → <app> → Mobile data & Wi-Fi → turn both off.
- **Sensors permission** → deny for apps that should never read the gyroscope/mic.
- **Private DNS (DoT):** Settings → Network → Private DNS → `dns.adguard-dns.com` (blocks ads/trackers at the OS level).

**3. Debloat safely over ADB (no root)**
List then remove per-user (reversible with `install-existing`):
```
adb shell pm list packages | grep -i google
adb shell pm uninstall -k --user 0 com.google.android.apps.maps
adb shell pm uninstall -k --user 0 com.google.android.gms.location.history
```
Keep these if you use GApps: `com.google.android.gms`, `com.android.vending`. Removing GMS breaks notifications/login for Google-dependent apps.

**4. OS-level firewall**
- **Built-in:** Settings → Network → Data usage → restrict background per app.
- **AFWall+ (root):** iptables rules — allow only chosen apps online.
```
adb install AFWall+.apk
# grant root in Magisk, then set default policy to DENY and whitelist apps
```
- **NetGuard (no root):** local VPN firewall, no root needed.

**5. Ad/tracker blocking system-wide**
- Magisk **systemless hosts** module + a hosts source, or
- **AdAway** (root) → updates `/system/etc/hosts` systemlessly.
```
adb install AdAway.apk
# AdAway → enable → pick StevenBlack hosts → apply → reboot
```

**6. Performance & battery tuning**
```
# Check thermals/governor
adb shell cat /sys/class/thermal/thermal_zone0/temp
# Aggressive doze for background apps
adb shell dumpsys deviceidle force-idle
# Disable animations for a snappier feel
adb shell settings put global window_animation_scale 0.5
adb shell settings put global transition_animation_scale 0.5
adb shell settings put global animator_duration_scale 0.5
```
In LineageOS: Settings → Battery → **Adaptive** + per-app "Optimized/Restricted".

**7. UI & feature customization (LineageOS exclusives)**
- **Styles:** Settings → Styles → accent color, icon shape, font, dark theme schedule.
- **Status bar:** toggle battery percentage style, clock position, network traffic indicator.
- **Buttons/gestures:** remap long-press, enable 3-button vs gesture nav, double-tap-to-sleep.
- **Statusbar/QuickSettings rows & columns:** tune density.
- **LiveDisplay:** color temperature + reading mode scheduling (panther OLED looks great with a mild warm night profile).

**8. Backups the right way**
- **Seedvault** (built in): Settings → System → Backup → set a USB/Nextcloud target + passphrase.
- **Neo Backup** (root): per-app APK + data, scheduled.
```
adb install NeoBackup.apk   # grant root, enable "App+Data" default
```

**9. Keep it updated**
LineageOS nightly/weekly OTAs: Settings → System → Updater. If rooted, use Magisk **Install to Inactive Slot** flow (Part 4) so you do not lose root.""",
    },

    # ============================================================= PART 7
    {
        "slug": "lineage-pixel7-07-troubleshoot-restore",
        "category": "LineageOS",
        "title": "LineageOS on Pixel 7 — Part 7: Troubleshooting & Return to Stock",
        "summary": "Fix bootloops, soft-bricks and flashing errors, and fully restore the Pixel 7 to stock Google firmware.",
        "body": """**Bootloop: stuck on the LineageOS/Google logo**
1. Force reboot: hold **Power + Volume Up ~10s**.
2. If it loops again, boot to bootloader (**Power + Volume Down** from off) and check slots:
```
fastboot getvar current-slot
fastboot --set-active=other      # try the other slot
fastboot reboot
```
3. Still looping → boot recovery and **Factory reset → Format data** (clears a bad encryption/userdata state), then reboot.
4. Capture the cause for next time:
```
adb logcat -b crash -d > crash.txt
adb shell dmesg > dmesg.txt
```

**"Can't load Android system. Your data may be corrupt."**
This is a userdata/encryption mismatch — almost always from skipping **Format data** when switching OSes.
- Recovery → **Factory reset → Format data / factory reset** → reboot.

**Sideload fails / signature verification failed**
- Re-download the ROM/GApps and re-check sha256 (Part 3).
- GApps must match **Android 14 / arm64**; mismatched GApps is the top cause.
- Update platform-tools — old adb mis-handles large sideloads.

**fastboot can't find the device**
- Use a **data** USB-C cable (many are charge-only) and a direct port.
- Linux: re-apply udev rules; Windows: install Google USB driver / use the "Android Bootloader Interface" in Device Manager.
```
fastboot devices          # must list the serial
adb kill-server; adb start-server
```

**No OS after an OTA (A/B slot empty)**
Flash the ROM to the currently-inactive slot by switching and sideloading again:
```
fastboot --set-active=a    # pick the empty one
fastboot reboot recovery
adb sideload lineage-21.0-*-panther-signed.zip
```

**Soft-brick: only bootloader responds**
Use the stock factory image to recover (see full restore below). As long as `fastboot devices` lists the phone, it is **not** hard-bricked.

**Hard-brick risk (avoid!)**
Re-locking the bootloader with a custom/incomplete OS, or flashing a wrong-codename image, can hard-brick. Recovery then needs EDL/`fastboot` via Google's deep-flash, which is not always possible on Tensor. **Never `fastboot flashing lock` on LineageOS.**

**FULL RESTORE TO STOCK (clean slate)**
1. Download the **factory image** for `panther` matching the latest stock build from Google's Pixel factory image page.
2. Extract it:
```
unzip panther-<build>-factory-*.zip
cd panther-<build>
```
3. Put the phone in bootloader and run the flash-all script. **Keep `-w` to wipe** (recommended for a clean stock return):
```
adb reboot bootloader
./flash-all.sh          # Linux/macOS
# or: flash-all.bat     # Windows
```
This reflashes bootloader, radio, boot, init_boot, system, vendor, vbmeta and resets both slots to stock.
4. (Optional) **Re-lock** now that fully-stock Google firmware is installed:
```
fastboot flashing lock
```
Re-locking is **safe only on complete stock firmware**. The phone wipes again and Verified Boot returns to the green/locked state.

**Return-to-stock checklist**
- [ ] Factory image is for `panther` and verified
- [ ] `flash-all` completed with no FAILED lines
- [ ] Device boots stock Pixel setup
- [ ] (Optional) bootloader re-locked only after confirming stock boots

**Sanity commands any time**
```
adb shell getprop ro.product.device        # panther
adb shell getprop ro.build.fingerprint      # which build you're on
fastboot getvar all | grep -E 'slot|unlocked'
```""",
    },
]
