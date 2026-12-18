# AGENTS.md — Hardware Showcase Website Guide

This file documents the architecture, sync workflow, user preferences, and hardware-accuracy constraints for the static GitHub Pages website in this repository. Read this before modifying the site, `README.md`, or any assets.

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
- **Static & portable:** Zero external JS frameworks/bundlers, zero backend server required. All asset paths must remain relative (`./...`) so the site works cleanly via `file://`, GitLab Pages, and GitHub Pages.

---

## 2. Layout, Navigation & UX Preferences

- **Fixed Left Sidebar Navigation (`.sidebar-nav`):**
  - Navigation lives on the **left side** (`228px` fixed sidebar on desktop; collapsible drawer on mobile `<= 980px`), not in a top navbar.
  - Live **scroll-spy** highlights the currently visible main section (`00 Overview` through `06 Software`) with an amber indicator bar, and highlights the exact active desktop component (`Case` through `PSU`) in the nested sub-list while scrolling through `#pc-teardown`.
- **Understated, factual wording:** Avoid hype or catchy marketing copy. Keep headings and descriptions concise and technical.
- **Minimal hero section:** Keep the top hero clean (title + item count + scroll cue only — no subtitle, no action buttons, no summary stat boxes).
- **No emoji icons on cards** and **no unit count badges** (e.g., `1 UNIT` / `8 UNITS`) in the Audio section.
- **No procedural 3D / WebGL renderings:** Never use Three.js or procedural 3D meshes. Use high-resolution product images stacked in a full-viewport stage (`100vw × 100vh`) with frosted-glass spec cards floating on the left.
- **Snappy scroll transitions with long dwell time:** In `computeScrollProgress()` (`js/app.js`), keep each teardown image locked in 100% crisp focus for ~70% of its scroll span (`0..0.35` and `0.65..1.0`) and transition smoothly during the middle ~30% (`0.35..0.65`). Do not combine `transform-style: preserve-3d` with `filter: blur()`.
- **Interactive Audio previews:** Hovering/clicking any device in **Interfaces**, **Speaker**, or **Headphones** swaps that card's fixed-height (`230px`) preview image without causing layout shifts.
- **Software section (`06 / SOFTWARE`):** Keep it concise and focused on the essentials from `README.md` (`CachyOS`, `GNOME`, `Vivaldi`, `Steam`, `Obsidian`) with minimal inline SVG emblems.

---

## 3. Visual Style & Exact Hardware Accuracy Constraints

- **Zero white backgrounds on any image.** Every product image must either be a true transparent PNG cutout (centered cleanly with `object-fit: contain`) or a cohesive dark-obsidian studio photograph (`#06080c` / `#080a0e`).
- **Individual cards over group photos** in `Other Devices` (`.ecosystem-grid`).
- **Exact physical hardware appearance:**
  - **Case — Fractal Design Epoch (Black Solid):** Solid matte-black steel side panel (**no window / no tempered glass**), **no visible fans** behind the front panel, fine perspective-accurate steel perforations (*Lochplatte*). Applies to both `assets/images/pc-case.jpg` and the desk tower in `assets/images/battlestation-hero.jpg`.
  - **Graphics Card — XFX Swift AMD Radeon RX 9070 XT Triple Fan Gaming Edition:** Official XFX product cutout showing the exact black Triple-Fan front and backplate (`assets/images/pc-gpu.png`).
  - **RAM — 2×16GB Patriot VIPER VENOM DDR5-6000 CL30:** Official Patriot Viper Venom cutout (`assets/images/pc-ram.png`).
  - **Storage — 2× Samsung SSD 9100 PRO 4TB:** Official factory-straight Samsung 9100 PRO transparent cutout (`assets/images/pc-storage.png`) with `4TB` labels, no packaging, no PS5 logo, no background.
  - **Keyboard — Razer DeathStalker V2 Pro TKL:** TKL (no numpad) transparent cutout with understated monochrome backlighting (`assets/images/keyboard-razer.png`).
  - **Chair — Herman Miller Aeron (Black):** Onyx Black transparent cutout with transparent Pellicle mesh (`assets/images/chair-aeron.png`).
  - **VR — Meta Quest 3:** Official transparent cutout (`assets/images/peripheral-quest3.png`).
  - **Speaker — Genelec 8030C + 7050C (Subwoofer):** Transparent 2.1 cutout showing both `8030C` monitors flanking the `7050C` subwoofer (`assets/images/audio-genelec.png`).
  - **Bose QuietComfort Earbuds II:** Triple Black variant transparent cutout (`assets/images/audio-bose.png`).
  - **Smartphones — Nothing Phone (3):** Black variant of Phone (3) with circular Glyph Matrix (not Phone 1/2 strips).
  - **Laptop — TUXEDO InfinityBook Pro AMD Gen10:** Real official black TUXEDO InfinityBook Pro transparent cutout (`assets/images/device-laptop.png`).
  - **Controllers — Steam Controller (2026) & 2× Xbox Wireless Controllers (Orange & Pink):** Valve's 2026 Steam Controller (dual sticks + dual trackpads) flanked by clean Orange and Pink Xbox controllers (`assets/images/device-controllers.png`).

---

## 4. Repository Structure

```
.
├── README.md                    # Ground truth hardware & software inventory
├── desktop-tuning.md            # Ground truth tuning & benchmark tables
├── AGENTS.md                    # This file
├── index.html                   # Static entry point
├── css/styles.css               # Dark-obsidian layout, left sidebar, full-bleed stack stage
├── js/
│   ├── parser.js                # Markdown parsers used by scripts/sync-data.mjs
│   ├── data.js                  # Auto-generated static data bundle (synced from README.md)
│   └── app.js                   # UI rendering, scroll-spy sidebar, stacked image focus
├── scripts/
│   └── sync-data.mjs            # Regenerates js/data.js from README.md & desktop-tuning.md
├── assets/images/               # Local dark-studio & transparent PNG hardware assets
├── .nojekyll                    # Disable Jekyll on GitHub Pages
└── .github/workflows/pages.yml  # Auto-syncs js/data.js and deploys to GitHub Pages
```
