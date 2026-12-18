# AGENTS.md — Hardware Showcase Website Guide

This file documents the architecture, sync workflow, user preferences, hardware-accuracy constraints, and hero image specification for the static website in this repository. Read this before modifying the site, `README.md`, or any assets.

---

## 1. Ground Truth & Static Sync Policy

- **`README.md` (and `desktop-tuning.md`) is always the ground truth**, and the website content **must always stay 100% in sync** with it.
- **No runtime `fetch('./README.md')` and no browser ES modules (`type="module"`).** The website loads pre-generated static data via classic `<script src="./js/data.js">` (`window.__HARDWARE_DATA__`) + `<script src="./js/app.js">` so it works directly over `file://` (double-clicking `index.html` with **no local web server**), as well as on **GitLab Pages** and **GitHub Pages**.
- **Mandatory sync rule:** Whenever `README.md` or `desktop-tuning.md` is edited (whether by a user or an agent), run:
  ```bash
  node scripts/sync-data.mjs
  ```
  This regenerates `js/data.js` deterministically via `js/parser.js`.
- **Automatic CI sync (GitLab Pages & GitHub Pages):** Both `.gitlab-ci.yml` (GitLab Pages) and `.github/workflows/pages.yml` (GitHub Pages) automatically run `node scripts/sync-data.mjs` before deploying, guaranteeing that even direct edits to `README.md` in the web UI are always reflected on the live site.
- **100% local & portable:** Zero external JS frameworks/bundlers, zero external CDN image URLs, zero backend server required. All asset paths must remain relative (`./...`) so the site works cleanly via `file://`, GitLab Pages, and GitHub Pages.

---

## 2. Layout, Navigation & UX Preferences

- **Fixed Left Sidebar Navigation (`.sidebar-nav`):**
  - Navigation lives on the **left side** (`228px` fixed sidebar on desktop; collapsible drawer on mobile `<= 980px`), with no top navbar and no page footer.
  - Bottom of the sidebar links directly to the GitHub repository (`https://github.com/SpikePy/Hardware`).
  - Live **scroll-spy** highlights the currently visible main section and highlights the active desktop component in the nested sub-list while scrolling through `#pc-teardown`.
- **Section Order:**
  1. `00 Overview` (Hero)
  2. `01 Desktop` (clickable 3×3 overview grid above the full-viewport scroll-focus stage; Stack View toggle removed; keyboard navigation `←`/`→` supported)
     - **Layer order (`01.1` → `01.9`):** `CPU → RAM → GPU → Storage → Mainboard → Cooler → PSU → Case → Display`
  3. `02 Peripherals` (2 square cards per row, `aspect-ratio: 1 / 1`, Display excluded here since it has layer `01.9`)
  4. `03 Audio` (3 columns in order: **Interfaces | Headphones | Speaker**; square `1:1` `.audio-preview` boxes that swap on hover/click without layout shift; no unit count badges)
  5. `04 Tuning` (live benchmarks & stability tables from `desktop-tuning.md`)
  6. `05 Software` (concise essentials: `OS: CachyOS`, `Desktop: GNOME`, `Browser: Vivaldi`, `Mail: Thunderbird`, `Gaming: Steam`, `Notes: Obsidian`)
  7. `06 Other Devices` (2 square cards per row, `aspect-ratio: 1 / 1`, matching Peripherals)
- **Understated, factual wording:** Avoid hype or catchy marketing copy. Keep headings and descriptions concise and technical.
- **Minimal hero section:** Keep the top hero clean (`Hardware Overview.` title + scroll cue only — no eyebrow, no item count, no subtitle, no action buttons).
- **No emoji icons on cards** and **no procedural 3D / WebGL renderings**.
- **Snappy scroll transitions with long dwell time:** In `computeScrollProgress()` (`js/app.js`), keep each teardown image locked in 100% crisp focus for ~70% of its scroll span (`0..0.35` and `0.65..1.0`) and transition smoothly during the middle ~30% (`0.35..0.65`). Do not combine `transform-style: preserve-3d` with `filter: blur()`.

---

## 3. Visual Style, WebP Assets & Exact Hardware Accuracy Constraints

- **All product images are local transparent WebP cutouts (`assets/images/*.webp`)** with zero white backgrounds and zero external CDN links. Keep `og-preview.jpg` and `battlestation-hero.jpg` as optimized progressive JPEGs.
- **Exact physical hardware appearance:**
  - **CPU — AMD Ryzen 7 9800X3D:** Clean top-down AM5 heatspreader cutout (`pc-cpu.webp`); specs include official TDP (120 W) and base/boost clocks (4.7 / 5.2 GHz).
  - **RAM — 2×16GB Patriot VIPER VENOM DDR5-6000 CL30:** Official Patriot Viper Venom cutout (`pc-ram.webp`).
  - **Graphics Card — XFX Swift AMD Radeon RX 9070 XT Triple Fan Gaming Edition:** Official black Triple-Fan cutout (`pc-gpu.webp`).
  - **Storage — 2× Samsung SSD 9100 PRO 4TB:** Clean factory-straight cutout (`pc-storage.webp`) with `4TB` labels, no packaging, no PS5 logo.
  - **Mainboard — Gigabyte X870 Gaming WIFI6:** Clean high-res cutout (`pc-mainboard.webp`).
  - **Cooler — Noctua NH-D15 G2 LBC:** Clean cutout (`pc-cooler.webp`).
  - **PSU — be quiet! STRAIGHT POWER 11 PLATINUM 850W:** Clean cutout (`pc-psu.webp`).
  - **Case — Fractal Design Epoch (Black Solid):** Solid matte-black steel side panel (**no window / no tempered glass**), fine perforated front steel mesh (*Lochplatte*) (`pc-case.webp`).
  - **Display — AOC AG276UZD (27" 4K OLED):** 3840 × 2160 (4K UHD), 240 Hz, 27" QD-OLED, 0.03 ms GtG, DisplayHDR True Black 400, DP 2.1 / HDMI 2.1 / USB-C (`peripheral-monitor.webp`).
  - **Desk — FlexiSpot Basic:** White T-frame metal legs, light maple wood tabletop (`100 × 60 cm`) (`peripheral-desk.webp`).
  - **Chair — Herman Miller Aeron (Black):** Onyx Black transparent cutout (`chair-aeron.webp`).
  - **Keyboard — Razer DeathStalker V2 Pro TKL:** Low-profile TKL transparent cutout (`keyboard-razer.webp`).
  - **Mouse — Logitech PRO X SUPERLIGHT 2:** Black vertical transparent cutout (`peripheral-mouse.webp`).
  - **VR — Meta Quest 3:** Official transparent cutout (`peripheral-quest3.webp`).
  - **Headphones — Sennheiser HD 480 Pro (Closed Back):** High-res transparent cutout with coiled cable (`headphones-hd480.webp`).
  - **Speaker — Genelec 8030C + 7050C (Subwoofer):** 2.1 cutout (`audio-genelec.webp`).
  - **Speaker — Nubert nuPro SP-500:** Stereo pair of **white** floorstanding speakers (`audio-nubert.webp`).
  - **Bose QuietComfort Earbuds II:** Triple Black variant (`audio-bose.webp`).
  - **Laptop — TUXEDO InfinityBook Pro AMD Gen10 (Infinity Gray):** Shadow-free transparent cutout (`device-laptop.webp`), Ryzen AI 9 365, Omnia 3K 120 Hz display, 32 GB DDR5-5600, 1 TB WD_Black SN7100, EN-US ANSI backlit keyboard.
  - **Smartphones — Nothing Phone (3):** Black variant (`device-phone.webp`).
  - **SmartWatch — Garmin Instinct 3 (50 mm, Solar, Tactical Edition):** Vertical cutout (`device-garmin.webp`).
  - **Watch — Casio G-Shock GW-BX5600-1A1:** Black with negative MIP display (`device-casio.webp`).
  - **Controllers — Steam Controller (2026) & 2× Xbox Wireless Controllers (Orange & Pink):** (`device-controllers.webp`).
  - **TV — Samsung OLED S95C 65" (`GQ65S95CATXZG`):** 65" 4K QD-OLED, 144 Hz, One Connect Box (`device-tv.webp`).

---

## 4. Hero Background & OpenGraph Preview Specification

Both `assets/images/battlestation-hero.jpg` (16:9 hero background) and `assets/images/og-preview.jpg` (1200×630 WhatsApp/OpenGraph social preview, kept under 150 KB) depict the user's actual workspace in a moody dark obsidian room (matte charcoal walls, subtle warm amber indirect bias lighting behind the desk, clean darker lower-left area for white hero text):

- **Perspective & Framing:** Nearly straight-on, slightly elevated frontal view of the desk (not heavily angled from behind). In `css/styles.css`, `.hero .parallax-bg img` uses `object-position: 82% center` with `inset: -6% 0` so the right side of the desk is never clipped on narrower viewports.
- **Desk & Chair:** Compact `100 × 60 cm` FlexiSpot Basic electric standing desk (white T-frame legs, light maple wood tabletop, small front-right keypad) with a black Herman Miller Aeron chair tucked slightly left-of-center.
- **Monitor & Speakers:** 27" thin-bezel OLED monitor mounted on a sleek matte-black rear-edge desk-clamp arm (no tabletop stand); pair of dark anthracite Genelec 8030C studio monitors mounted on slim vertical matte-black desk-clamp pole stands clamped to the rear edge of the desk; black Genelec 7050C subwoofer on the floor underneath the desk.
- **Wall Pegboard:** Matte-black IKEA Skådis pegboard mounted on the dark wall above/right of the monitor with matte-black studio headphones (Sennheiser HD 480 Pro) and white Meta Quest 3 VR headset hanging on hooks.
- **Desk Surface:** Large matte-black XXL mousepad/deskmat in front of the monitor underneath the slim black TKL keyboard and black wireless mouse; black smartphone resting to the right of the left Genelec speaker above the left side of the keyboard; rugged black Garmin smartwatch resting on the right side above the mouse.

---

## 5. Repository Structure

```
.
├── README.md                    # Ground truth hardware & software inventory
├── desktop-tuning.md            # Ground truth tuning & benchmark tables
├── AGENTS.md                    # This file
├── index.html                   # Static entry point (favicon, apple-touch-icon, OG tags)
├── css/styles.css               # Dark-obsidian layout, left sidebar, full-bleed stack stage
├── js/
│   ├── parser.js                # Markdown parsers used by scripts/sync-data.mjs
│   ├── data.js                  # Auto-generated static data bundle (synced from README.md)
│   └── app.js                   # UI rendering, scroll-spy sidebar, stacked image focus
├── scripts/
│   └── sync-data.mjs            # Regenerates js/data.js from README.md & desktop-tuning.md
├── assets/
│   ├── favicon.svg              # Custom CPU SVG favicon
│   ├── apple-touch-icon.png     # 180x180 touch icon
│   └── images/                  # Local transparent WebP hardware assets + hero/OG JPEGs
├── .nojekyll                    # Disable Jekyll on GitHub Pages
├── .gitlab-ci.yml               # Auto-syncs js/data.js and deploys to GitLab Pages
└── .github/workflows/pages.yml  # Auto-syncs js/data.js and deploys to GitHub Pages
```
