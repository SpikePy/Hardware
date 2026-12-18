(() => {
const { HARDWARE_MODEL, TUNING_DATA, RAW_README } = window.__HARDWARE_DATA__ || {};

const CATEGORY_ICONS = {
  display: '🖥️',
  mouse: '🖱️',
  keyboard: '⌨️',
  desk: '🪵',
  chair: '🪑',
  laptops: '💻',
  raspberry: '🫐',
  smartphones: '📱',
  smartwatch: '⌚',
  tablets: '📲',
  ebook: '📖',
  consoles: '🎮',
  actioncam: '📷',
  drone: '🚁',
};

function pickIcon(category) {
  const key = (category || '').toLowerCase().replace(/[^a-z]/g, '');
  for (const [prefix, icon] of Object.entries(CATEGORY_ICONS)) {
    if (key.includes(prefix)) return icon;
  }
  return '⚙️';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Render Hero quick-glance pills directly from README.md ground truth.
 */
function renderHero(model) {
  const countEl = document.getElementById('heroCount');
  if (countEl) {
    countEl.textContent = `${model.counts} TRACKED ITEMS`;
  }
}

/**
 * Render Act I — Peripherals (Outer Layer).
 */
function renderPeripherals(model) {
  const grid = document.getElementById('peripheralsGrid');
  if (!grid) return;

  grid.innerHTML = model.peripherals
    .filter((item) => item.category.toLowerCase() !== 'display')
    .map((item) => {
      const detailsHtml = item.details.length
        ? `<ul class="hw-detail-list">${item.details
            .map((d) => `<li>${escapeHtml(d.text)}</li>`)
            .join('')}</ul>`
        : '';

      const media = !item.empty ? findOfficialDeviceImage(item) : null;
      const mediaClass =
        media?.mode === 'contain'
          ? 'hw-card-media hw-card-media-contain'
          : media?.mode === 'dark-blend'
          ? 'hw-card-media hw-card-media-darkblend'
          : 'hw-card-media';
      const mediaHtml = media
        ? `<div class="${mediaClass}"><img src="${escapeHtml(media.url)}" alt="${escapeHtml(
            media.alt
          )}" loading="lazy" onerror="this.parentElement.remove()" /></div>`
        : '';

      return `
        <article class="hw-card reveal ${item.empty ? 'is-empty' : ''}">
          ${mediaHtml}
          <div class="hw-card-top">
            <span class="hw-tag">${escapeHtml(item.category)}</span>
          </div>
          <h3>${item.empty ? 'Unassigned Slot' : escapeHtml(item.name)}</h3>
          ${
            item.empty
              ? '<p>Add a value after <code>Desk:</code> in <code>README.md</code> to populate this card automatically.</p>'
              : detailsHtml
          }
        </article>`;
    })
    .join('');
}

/**
 * Render Act I-B — Audio Studio Chain with interactive hover/click device preview.
 */
function renderAudio(model) {
  const grid = document.getElementById('audioGrid');
  if (!grid) return;

  const modeToClass = (mode) =>
    mode === 'contain'
      ? 'hw-card-media hw-card-media-contain audio-preview'
      : mode === 'dark-blend'
      ? 'hw-card-media hw-card-media-darkblend audio-preview'
      : 'hw-card-media audio-preview';

  grid.innerHTML = model.audioGroups
    .map((group) => {
      const buckets = new Map();
      let firstMedia = null;
      let firstLabel = '';

      for (const item of group.items) {
        const key = item.subGroup || '__default__';
        if (!buckets.has(key)) buckets.set(key, []);
        const itemMedia = findOfficialDeviceImage({ category: group.group, name: item.name, details: [] });
        if (!firstMedia && itemMedia) {
          firstMedia = itemMedia;
          firstLabel = item.name;
        }
        buckets.get(key).push({ ...item, media: itemMedia });
      }

      const mediaHtml = firstMedia
        ? `<div class="${modeToClass(firstMedia.mode)}">
            <img src="${escapeHtml(firstMedia.url)}" alt="${escapeHtml(firstMedia.alt)}" loading="lazy" />
            <span class="audio-preview-caption mono">${escapeHtml(firstLabel)}</span>
          </div>`
        : '';

      let bodyHtml = '';
      let markedFirst = false;
      for (const [subKey, items] of buckets.entries()) {
        if (subKey !== '__default__') {
          bodyHtml += `<div class="audio-subgroup-label">${escapeHtml(subKey)}</div>`;
        }
        bodyHtml += `<ul class="audio-items">${items
          .map((i) => {
            const hasMedia = Boolean(i.media);
            const isActive = hasMedia && !markedFirst;
            if (isActive) markedFirst = true;
            const attrs = hasMedia
              ? `class="is-previewable ${isActive ? 'is-selected' : ''}" tabindex="0" data-preview-url="${escapeHtml(
                  i.media.url
                )}" data-preview-mode="${escapeHtml(i.media.mode)}" data-preview-name="${escapeHtml(i.name)}"`
              : '';
            return `<li ${attrs}><span>${escapeHtml(i.name)}${
              i.optional ? '<span class="hw-badge-optional">optional</span>' : ''
            }</span>${hasMedia ? '<span class="audio-item-dot" aria-hidden="true"></span>' : ''}</li>`;
          })
          .join('')}</ul>`;
      }

      return `
        <article class="audio-group-card reveal">
          ${mediaHtml}
          <h3>
            <span>${escapeHtml(group.group)}</span>
          </h3>
          ${bodyHtml}
        </article>`;
    })
    .join('');

  // Wire hover, click, and keyboard focus to swap the card's preview image smoothly
  grid.querySelectorAll('.audio-group-card').forEach((card) => {
    const previewBox = card.querySelector('.audio-preview');
    const previewImg = previewBox?.querySelector('img');
    const previewCap = previewBox?.querySelector('.audio-preview-caption');
    if (!previewBox || !previewImg) return;

    const items = [...card.querySelectorAll('li.is-previewable')];
    const activate = (li) => {
      const url = li.dataset.previewUrl;
      const mode = li.dataset.previewMode;
      const name = li.dataset.previewName;
      if (!url) return;

      items.forEach((el) => el.classList.toggle('is-selected', el === li));
      previewBox.className = modeToClass(mode);
      if (previewImg.getAttribute('src') !== url) {
        previewImg.classList.add('is-swapping');
        previewImg.src = url;
        previewImg.alt = name || '';
        previewImg.onload = () => previewImg.classList.remove('is-swapping');
        setTimeout(() => previewImg.classList.remove('is-swapping'), 180);
      }
      if (previewCap) previewCap.textContent = name || '';
    };

    items.forEach((li) => {
      li.addEventListener('pointerenter', () => activate(li));
      li.addEventListener('click', () => activate(li));
      li.addEventListener('focus', () => activate(li));
    });
  });
}

/**
 * Render Act II — 3D PC Teardown Steps + Pill Navigation.
 */
function renderTeardown(model, tuning) {
  const stepsEl = document.getElementById('teardownSteps');
  const pillsEl = document.getElementById('stagePills');
  const overviewGridEl = document.getElementById('desktopOverviewGrid');
  if (!stepsEl || !pillsEl) return;

  const d = model.desktop;

  const chapters = [
    {
      stage: 'cpu',
      short: 'CPU',
      image: './assets/images/pc-cpu.webp?v=2',
      contain: true,
      kicker: '01.1 / PROCESSOR',
      action: '3D V-CACHE',
      title: d.cpu?.name || 'Processor',
      story:
        '8-core / 16-thread AM5 processor with 2nd-gen 3D V-Cache, running an all-core Curve Optimizer offset.',
      specs: [
        'Official spec: 4.7 GHz base / 5.2 GHz max boost · 120 W TDP · 96 MB L3',
        ...(d.cpu?.details.map((x) => x.text) || []),
        ...(tuning?.cpuSpecs?.['Peak (CPU + RAM + cache)']
          ? [`Peak load: ${tuning.cpuSpecs['Peak (CPU + RAM + cache)']}`]
          : []),
      ],
    },
    {
      stage: 'ram',
      short: 'RAM',
      image: './assets/images/pc-ram.webp?v=2',
      contain: true,
      kicker: '01.2 / SYSTEM MEMORY',
      action: 'SK HYNIX DDR5',
      title: d.ram?.name || 'System Memory',
      story:
        '32 GB (2×16 GB) SK Hynix DDR5 kit running at 6000 MT/s (1:1 UCLK=MCLK, FCLK 2100 MHz) with tightened secondary timings.',
      specs: [
        ...(d.ram?.details.map((x) => x.text) || []),
        ...(tuning?.ramSpecs?.['DIMM temperature']
          ? [`Thermals: ${tuning.ramSpecs['DIMM temperature'].split('·').slice(1).join('·').trim()}`]
          : []),
      ],
    },
    {
      stage: 'gpu',
      short: 'GPU',
      image: './assets/images/pc-gpu.webp?v=2',
      contain: true,
      kicker: '01.3 / GRAPHICS ENGINE',
      action: 'TRIPLE-FAN RDNA 4',
      title: d.gpu?.name || 'Graphics Card',
      story:
        'Triple-fan RDNA 4 graphics card with 16 GB GDDR6, zero-RPM idle mode, and a −75 mV voltage offset at stock 304 W power limit.',
      specs: [
        ...(d.gpu?.details.map((x) => x.text) || []),
        ...(tuning?.gpuSpecs?.['VRAM'] ? [`VRAM: ${tuning.gpuSpecs['VRAM']}`] : []),
        ...(tuning?.gpuSpecs?.['Idle'] ? [`Idle: ${tuning.gpuSpecs['Idle']}`] : []),
      ],
    },
    {
      stage: 'storage',
      short: 'Storage',
      image: './assets/images/pc-storage.webp?v=2',
      contain: true,
      kicker: '01.4 / NVME ARRAY',
      action: 'PCIE 5.0 M.2 DUO',
      title:
        d.storage?.name && d.storage.name.toLowerCase() !== 'storage'
          ? d.storage.name
          : d.storage?.details?.length
          ? `${d.storage.details.length}× NVMe Storage Array`
          : 'NVMe Storage',
      story:
        'Two 4 TB Samsung 9100 PRO M.2 NVMe drives (system drive on PCIe 5.0 x4, data drive on PCIe 4.0 x2).',
      specs: [
        ...(d.storage?.details.map((x) => x.text) || []),
      ],
    },
    {
      stage: 'mainboard',
      short: 'Mainboard',
      image: './assets/images/pc-mainboard.webp',
      contain: true,
      kicker: '01.5 / MAINBOARD',
      action: 'AM5 PLATFORM',
      title: d.mainboard?.name || 'Mainboard',
      story:
        'ATX AM5 motherboard with grooved VRM heatsinks, armored PCIe 5.0 x16 slot, four DDR5 DIMM slots, and M.2 thermal guards.',
      specs: [
        ...(d.mainboard?.details.map((x) => x.text) || []),
        ...(tuning?.cpuSpecs?.['All-core load (16 threads)']
          ? [`Platform OS: ${tuning.metaLine}`]
          : []),
      ],
    },
    {
      stage: 'cooler',
      short: 'Cooler',
      image: './assets/images/pc-cooler.webp?v=3',
      contain: true,
      kicker: '01.6 / THERMAL TOWER',
      action: 'DUAL-TOWER COOLING',
      title: d.cooler?.name || 'CPU Cooler',
      story:
        'Dual-tower 8-heatpipe air cooler with dual speed-offset NF-A14x25r G2 140mm fans and a Low Base Convexity (LBC) base tailored for AM5.',
      specs: [
        ...(d.cooler?.details.map((x) => x.text) || []),
        ...(tuning?.cpuSpecs?.['Idle'] ? [`Idle: ${tuning.cpuSpecs['Idle']}`] : []),
        ...(tuning?.cpuSpecs?.['All-core load (16 threads)']
          ? [`All-core load: ${tuning.cpuSpecs['All-core load (16 threads)']}`]
          : []),
      ],
    },
    {
      stage: 'psu',
      short: 'PSU',
      image: './assets/images/pc-psu.webp?v=3',
      contain: true,
      kicker: '01.7 / POWER DELIVERY',
      action: '850W PLATINUM',
      title: d.psu?.name || 'Power Supply',
      story:
        '850 W 80 PLUS Platinum fully modular power supply with low-noise fan and wire-bar grille.',
      specs: [
        ...(d.psu?.details.map((x) => x.text) || []),
        'Efficiency: 80 PLUS Platinum · Fully Modular · 850 W',
      ],
    },
    {
      stage: 'case',
      short: 'Case',
      image: './assets/images/pc-case.webp',
      contain: true,
      kicker: '01.8 / CHASSIS',
      action: 'SOLID MID-TOWER',
      title: d.case?.name || 'PC Chassis',
      story:
        'Mid-tower case with a perforated steel front mesh panel, triple front intake fans, and a solid steel side panel.',
      specs: [
        ...(d.case?.details.map((x) => x.text) || []),
        'Front: Perforated steel mesh · 3× 120mm intake fans',
        'Layout: Full-length bottom PSU shroud · tool-free panels',
      ],
    },
    {
      stage: 'display',
      short: 'Display',
      image: './assets/images/peripheral-monitor.webp',
      contain: true,
      kicker: '01.9 / DISPLAY',
      action: '4K 240HZ QD-OLED',
      title: model.peripherals.find((p) => p.category.toLowerCase() === 'display')?.name || 'AOC AG276UZD (27" 4K OLED)',
      story:
        '27-inch 4K UHD QD-OLED monitor with 240 Hz refresh rate, 0.03 ms GtG response time, and DisplayHDR True Black 400.',
      specs: [
        ...(model.peripherals.find((p) => p.category.toLowerCase() === 'display')?.details.map((x) => x.text) || [
          'Resolution: 3840 × 2160 (4K UHD)',
          'Refresh Rate: 240 Hz',
          'Panel: 27" QD-OLED · 0.03 ms GtG · DisplayHDR True Black 400',
          'Ports: DisplayPort 2.1 · HDMI 2.1 · USB-C',
        ]),
      ],
    },
  ];

  stepsEl.innerHTML = chapters
    .map(
      (ch, idx) => `
      <article class="teardown-step ${idx === 0 ? 'is-active' : ''}" data-stage="${ch.stage}" data-label="${escapeHtml(
        `${ch.short.toUpperCase()} · ${ch.title}`
      )}">
        <div class="step-kicker mono">
          <span>${escapeHtml(ch.kicker)}</span>
          <span class="step-action-badge">${escapeHtml(ch.action)}</span>
        </div>
        <h3>${escapeHtml(ch.title)}</h3>
        <p class="step-story">${escapeHtml(ch.story)}</p>
        ${
          ch.specs.length
            ? `<ul class="step-specs">${ch.specs.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>`
            : ''
        }
      </article>`
    )
    .join('');

  pillsEl.innerHTML = chapters
    .map(
      (ch, idx) =>
        `<button type="button" class="stage-pill ${idx === 0 ? 'is-active' : ''}" data-jump="${ch.stage}">${escapeHtml(
          ch.short
        )}</button>`
    )
    .join('');

  if (overviewGridEl) {
    overviewGridEl.innerHTML = chapters
      .map(
        (ch, idx) => `
        <button type="button" class="overview-tile reveal" data-overview-index="${idx}">
          <div class="overview-tile-media${ch.contain ? ' is-contain' : ''}">
            <img src="${escapeHtml(ch.image)}" alt="${escapeHtml(ch.title)}" loading="lazy" />
          </div>
          <div class="overview-tile-meta">
            <span class="overview-tile-cat">${String(idx + 1).padStart(2, '0')} · ${escapeHtml(ch.short)}</span>
            <span class="overview-tile-name" title="${escapeHtml(ch.title)}">${escapeHtml(ch.title)}</span>
          </div>
        </button>`
      )
      .join('');
  }

  // Render any extra desktop entries that may be added to README.md later
  const extraContainer = document.getElementById('extraDesktopContainer');
  const extraGrid = document.getElementById('extraDesktopGrid');
  if (extraContainer && extraGrid && d.extra.length > 0) {
    extraContainer.hidden = false;
    extraGrid.innerHTML = d.extra
      .map(
        (item) => `
        <div class="hw-card">
          <div class="hw-tag">${escapeHtml(item.category)}</div>
          <h3 style="margin-top:10px">${escapeHtml(item.name)}</h3>
          ${
            item.details.length
              ? `<ul class="hw-detail-list">${item.details
                  .map((x) => `<li>${escapeHtml(x.text)}</li>`)
                  .join('')}</ul>`
              : ''
          }
        </div>`
      )
      .join('');
  }

  return chapters;
}

/**
 * Render Act III — Live Tuning & Benchmark Telemetry from desktop-tuning.md.
 */
function renderTelemetry(tuning) {
  const section = document.getElementById('telemetry');
  if (!tuning) {
    if (section) section.style.display = 'none';
    return;
  }

  const metaEl = document.getElementById('telemetryMeta');
  if (metaEl && tuning.metaLine) {
    metaEl.innerHTML = `${escapeHtml(tuning.metaLine)} · parsed live from <code>desktop-tuning.md</code>.`;
  }

  // DDR5 Latency Benchmark Bars (shorter latency = faster, map relative to stock)
  const ramList = document.getElementById('ramBenchList');
  if (ramList && tuning.ramBenchmarks.length) {
    const maxNs = Math.max(...tuning.ramBenchmarks.map((b) => b.latencyNs || 0), 80);
    ramList.innerHTML = tuning.ramBenchmarks
      .map((b) => {
        const pct = Math.max(15, Math.min(100, (b.latencyNs / maxNs) * 100));
        return `
          <div class="bench-row ${b.current ? 'is-current' : ''}">
            <div class="bench-row-top">
              <span class="label">${escapeHtml(b.config)}</span>
              <span class="val">${escapeHtml(b.latencyRaw)} · Read ${escapeHtml(b.readRaw.split(' ')[0])} GB/s</span>
            </div>
            <div class="bench-bar-track">
              <div class="bench-bar-fill" style="width:${pct.toFixed(1)}%"></div>
            </div>
          </div>`;
      })
      .join('');
  }

  // CPU Curve Optimizer Power/Temp Bars
  const cpuList = document.getElementById('cpuTuningList');
  if (cpuList && tuning.cpuTuning.length) {
    const maxW = Math.max(...tuning.cpuTuning.map((c) => c.powerW || 0), 105);
    cpuList.innerHTML = tuning.cpuTuning
      .map((c) => {
        const pct = Math.max(20, Math.min(100, (c.powerW / maxW) * 100));
        return `
          <div class="bench-row ${c.current ? 'is-current' : ''}">
            <div class="bench-row-top">
              <span class="label">${escapeHtml(c.setting)}</span>
              <span class="val">${escapeHtml(c.powerRaw)} · ${escapeHtml(c.tempRaw)}</span>
            </div>
            <div class="bench-bar-track">
              <div class="bench-bar-fill" style="width:${pct.toFixed(1)}%"></div>
            </div>
          </div>`;
      })
      .join('');
  }

  // Latest Full-system Stability Tests
  const stabTitle = document.getElementById('stabilityTitle');
  const stabGrid = document.getElementById('stabilityGrid');
  if (stabTitle && tuning.latestTests?.title) {
    stabTitle.textContent = tuning.latestTests.title.toUpperCase();
  }
  if (stabGrid && tuning.latestTests?.rows?.length) {
    stabGrid.innerHTML = tuning.latestTests.rows
      .map(
        (r) => `
        <div class="stability-item">
          <div class="t">${escapeHtml(r.test)}</div>
          <div class="r">${escapeHtml(r.result)}</div>
        </div>`
      )
      .join('');
  }
}

const OFFICIAL_DEVICE_IMAGES = [
  // Peripherals
  {
    match: /ag276uzd|aoc/i,
    url: './assets/images/peripheral-monitor.webp',
    mode: 'contain',
    alt: 'AOC AG276UZD 27" 4K OLED Monitor',
  },
  {
    match: /superlight\s*2|logitech\s+pro\s+x/i,
    url: './assets/images/peripheral-mouse.webp?v=3',
    mode: 'contain',
    alt: 'Logitech G PRO X SUPERLIGHT 2 Black',
  },
  {
    match: /deathstalker\s+v2\s+pro/i,
    url: './assets/images/keyboard-razer.webp?v=2',
    mode: 'contain',
    alt: 'Razer DeathStalker V2 Pro TKL',
  },
  {
    match: /herman\s+miller\s+aeron/i,
    url: './assets/images/chair-aeron.webp',
    mode: 'contain',
    alt: 'Herman Miller Aeron Black',
  },
  {
    match: /flexispot|\bdesk\b/i,
    url: './assets/images/peripheral-desk.webp',
    mode: 'contain',
    alt: 'FlexiSpot Basic Standing Desk (White Frame, Maple Tabletop)',
  },
  {
    match: /quest\s*3|meta\s+quest/i,
    url: './assets/images/peripheral-quest3.webp',
    mode: 'contain',
    alt: 'Meta Quest 3',
  },
  // Audio (all local transparent PNGs or pure dark-obsidian studio shots — zero white backgrounds!)
  {
    match: /7050c|8030c|genelec/i,
    url: './assets/images/audio-genelec.webp',
    mode: 'contain',
    alt: 'Genelec 8030C + 7050C Subwoofer',
  },
  {
    match: /nubert|sp-?500/i,
    url: './assets/images/audio-nubert.webp?v=3',
    mode: 'contain',
    alt: 'Nubert nuPro SP-500 Floorstanding Speakers',
  },
  {
    match: /rode\s+ai-?1/i,
    url: './assets/images/audio-rode-ai1.webp',
    mode: 'contain',
    alt: 'Rode AI-1 USB Audio Interface',
  },
  {
    match: /protocol\s+max/i,
    url: './assets/images/audio-protocol_max.webp',
    mode: 'contain',
    alt: 'CrinEar Protocol Max',
  },
  {
    match: /protocol\s+micro/i,
    url: './assets/images/audio-protocol_micro.webp?v=2',
    mode: 'contain',
    alt: 'CrinEar Protocol Micro',
  },
  {
    match: /hd\s*480\s*pro|sennheiser/i,
    url: './assets/images/headphones-hd480.webp?v=3',
    mode: 'contain',
    alt: 'Sennheiser HD 480 Pro (Closed Back)',
  },
  {
    match: /crinear\s+reference/i,
    url: './assets/images/audio-reference.webp',
    mode: 'contain',
    alt: 'CrinEar Reference',
  },
  {
    match: /crinear\s+daybreak/i,
    url: './assets/images/audio-daybreak.webp',
    mode: 'contain',
    alt: 'CrinEar Daybreak',
  },
  {
    match: /crinear\s+nightfall/i,
    url: './assets/images/audio-nightfall.webp',
    mode: 'contain',
    alt: 'CrinEar Nightfall',
  },
  {
    match: /zero:\s*2|7hz/i,
    url: './assets/images/audio-zero2.webp',
    mode: 'contain',
    alt: '7HZ x Crinacle Zero: 2',
  },
  {
    match: /chu\s*2|moondrop/i,
    url: './assets/images/audio-chu2.webp',
    mode: 'contain',
    alt: 'Moondrop Chu 2',
  },
  {
    match: /bose\s+quietcomfort/i,
    url: './assets/images/audio-bose.webp',
    mode: 'contain',
    alt: 'Bose QuietComfort Earbuds II (Triple Black)',
  },
  {
    match: /aeroclip/i,
    url: './assets/images/audio-aeroclip.webp',
    mode: 'contain',
    alt: 'Anker Soundcore AeroClip 2',
  },
  // Ecosystem
  {
    match: /nothing\s+phone\s*\(?3\)?/i,
    url: './assets/images/device-phone.webp?v=3',
    mode: 'contain',
    alt: 'Nothing Phone (3) Black',
  },
  {
    match: /garmin\s+instinct\s*3/i,
    url: './assets/images/device-garmin.webp?v=2',
    mode: 'contain',
    alt: 'Garmin Instinct 3 Solar Tactical 50mm',
  },
  {
    match: /casio|bx5600|g-shock/i,
    url: './assets/images/device-casio.webp',
    mode: 'contain',
    alt: 'Casio G-Shock GW-BX5600-1A1 (Black, Negative Display)',
  },
  {
    match: /galaxy\s+tab\s+a11/i,
    url: './assets/images/device-tablet.webp?v=2',
    mode: 'contain',
    alt: 'Samsung Galaxy Tab A11+ Grau',
  },
  {
    match: /steam\s+deck/i,
    url: './assets/images/device-steamdeck.webp?v=2',
    mode: 'contain',
    alt: 'Steam Deck OLED',
  },
  {
    match: /controllers|steam\s+controller|xbox/i,
    url: './assets/images/device-controllers.webp?v=2',
    mode: 'contain',
    alt: 'Steam Controller (2026) & Xbox Wireless Controllers (Orange & Pink)',
  },
  {
    match: /dji\s+mini\s*4k/i,
    url: './assets/images/device-camera.webp?v=7',
    mode: 'contain',
    alt: 'DJI Mini 4K',
  },
  {
    match: /osmo\s+action\s*6/i,
    url: './assets/images/device-drone.webp?v=4',
    mode: 'contain',
    alt: 'DJI Osmo Action 6',
  },
  {
    match: /s95c|gq65s95c|\btv\b/i,
    url: './assets/images/device-tv.webp',
    mode: 'contain',
    alt: 'Samsung OLED S95C 65" TV',
  },
  {
    match: /tuxedo\s+infinitybook/i,
    url: './assets/images/device-laptop.webp?v=3',
    mode: 'contain',
    alt: 'TUXEDO InfinityBook Pro AMD Gen10',
  },
  {
    match: /raspberry\s+pi\s*5/i,
    url: './assets/images/device-rpi5.webp',
    mode: 'contain',
    alt: 'Raspberry Pi 5 (8GB)',
  },
  {
    match: /kindle\s+paperwhite|ebook/i,
    url: './assets/images/device-kindle.webp?v=3',
    mode: 'contain',
    alt: 'Kindle Paperwhite (11th Gen)',
  },
];

function findOfficialDeviceImage(item) {
  const haystack = [
    item.category,
    item.name,
    ...(item.details || []).map((d) => d.text),
  ].join(' ');
  return OFFICIAL_DEVICE_IMAGES.find((entry) => entry.match.test(haystack)) || null;
}

/**
 * Render Act IV — Portable Compute & Field Gear.
 */
function renderEcosystem(model) {
  const grid = document.getElementById('ecosystemGrid');
  if (!grid) return;

  const renderCard = (item) => {
    const detailsHtml = item.details.length
      ? `<ul class="hw-detail-list">${item.details
          .map(
            (d) =>
              `<li>${escapeHtml(d.text)}${
                d.optional ? '<span class="hw-badge-optional">planned</span>' : ''
              }</li>`
          )
          .join('')}</ul>`
      : '';

    const title =
      item.name ||
      (/ebook/i.test(item.category)
        ? 'E-Readers'
        : /controller/i.test(item.category)
        ? 'Game Controllers'
        : item.category);
    const tag =
      item.category && item.category !== title
        ? item.category
        : /raspberry/i.test(title)
        ? 'Single-Board Server'
        : 'Device';
    const media = findOfficialDeviceImage(item);
    const mediaClass =
      media?.mode === 'contain'
        ? 'hw-card-media hw-card-media-contain'
        : media?.mode === 'light'
        ? 'hw-card-media hw-card-media-light'
        : 'hw-card-media';
    const officialMediaHtml = media
      ? `<div class="${mediaClass}"><img src="${escapeHtml(media.url)}" alt="${escapeHtml(
          media.alt
        )}" loading="lazy" onerror="this.parentElement.remove()" /></div>`
      : '';
    return `
      <article class="hw-card reveal">
        ${officialMediaHtml}
        <div class="hw-card-top">
          <span class="hw-tag">${escapeHtml(tag)}</span>
        </div>
        <h3>${escapeHtml(title)}</h3>
        ${detailsHtml}
      </article>`;
  };

  grid.innerHTML = model.ecosystem.map(renderCard).join('');
}

/**
 * Render Act V — Software (OS & Desktop Environment) from README.md.
 */
function renderSoftware(model) {
  const section = document.getElementById('software');
  const grid = document.getElementById('softwareGrid');
  if (!section || !grid) return;

  if (!model.software || model.software.length === 0) {
    section.style.display = 'none';
    return;
  }

  const pickSvg = (item) => {
    const text = `${item.category} ${item.name}`.toLowerCase();
    if (text.includes('cachy')) {
      // Minimal geometric CachyOS-inspired crystal/chevron emblem
      return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="10,6 24,6 18,16 24,26 10,26 4,16"/><polyline points="10,6 16,16 10,26"/></svg>`;
    }
    if (text.includes('gnome')) {
      // Minimal geometric GNOME footprint emblem
      return `<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><ellipse cx="22.5" cy="7.5" rx="2.8" ry="3.8" transform="rotate(14 22.5 7.5)"/><ellipse cx="16.2" cy="8.2" rx="2.1" ry="3.1" transform="rotate(4 16.2 8.2)"/><ellipse cx="11.2" cy="10.8" rx="1.8" ry="2.6" transform="rotate(-12 11.2 10.8)"/><ellipse cx="8.2" cy="14.8" rx="1.5" ry="2.1" transform="rotate(-26 8.2 14.8)"/><path d="M18.2 13.8c-4.2 0-7.8 2.9-7.8 6.8 0 3.2 2.3 5.6 5.6 5.6 2.8 0 4.5-1.5 5.2-3.4.5-1.3-.3-2.5-1.6-2.3-1.1.2-2 .7-3 .7-1.4 0-2.1-.8-2.1-1.9 0-1.6 1.7-2.6 3.9-2.6 2.3 0 4.1-.7 4.1-2.1 0-.9-1.7-.8-4.3-.8z"/></svg>`;
    }
    if (text.includes('vivaldi')) {
      // Minimal geometric Vivaldi V-mark
      return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="16" r="12"/><path d="M10.5 11.5 16 22.5l5.5-11"/></svg>`;
    }
    if (text.includes('steam')) {
      // Minimal geometric Steam linkage emblem
      return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="21" cy="11" r="4.2"/><circle cx="11" cy="21" r="3.4"/><line x1="17.8" y1="14.2" x2="13.5" y2="18.5"/><line x1="5" y1="17.5" x2="8.2" y2="19.5"/></svg>`;
    }
    if (text.includes('obsidian')) {
      // Minimal geometric Obsidian faceted crystal emblem
      return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="16,4 25,12 21,27 11,27 7,14"/><polyline points="16,4 14,17 21,27"/><line x1="7" y1="14" x2="14" y2="17"/><line x1="25" y1="12" x2="14" y2="17"/></svg>`;
    }
    if (text.includes('thunderbird') || text.includes('mail')) {
      // Minimal geometric mail envelope emblem
      return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="7" width="24" height="18" rx="3"/><polyline points="5,9 16,17.5 27,9"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 20h8M12 18v2"/></svg>`;
  };

  grid.innerHTML = model.software
    .map((item) => {
      const detailsHtml = item.details.length
        ? `<ul class="hw-detail-list">${item.details
            .map((d) => `<li>${escapeHtml(d.text)}</li>`)
            .join('')}</ul>`
        : '';
      return `
        <article class="hw-card software-card reveal">
          <div class="software-mark">${pickSvg(item)}</div>
          <div class="software-body">
            <span class="hw-tag">${escapeHtml(item.category)}</span>
            <h3>${escapeHtml(item.name)}</h3>
            ${detailsHtml}
          </div>
        </article>`;
    })
    .join('');
}

/**
 * Smooth GPU-accelerated parallax for background imagery.
 */
function initParallax() {
  const layers = [...document.querySelectorAll('[data-parallax]')];
  if (!layers.length) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    for (const el of layers) {
      const speed = parseFloat(el.dataset.parallax) || 0.25;
      const parentRect = el.parentElement.getBoundingClientRect();
      if (parentRect.bottom < -100 || parentRect.top > vh + 100) continue;
      const progress = (parentRect.top + parentRect.height / 2 - vh / 2) / vh;
      const offset = progress * speed * -120;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    }
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  update();
}

/**
 * Scroll-reveal observer for editorial cards.
 */
function initReveals() {
  const obs = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          obs.unobserve(e.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  document.querySelectorAll('.reveal').forEach((el) => obs.observe(el));
}

/**
 * Stacked high-resolution hardware image stage with continuous scroll-driven
 * layer peeling, depth-of-field focus, subtle mouse tilt, and fanned stack view.
 */
function initStackedFocusStage(chapters) {
  const stageEl = document.getElementById('stackStage');
  if (!stageEl || !chapters.length) return;

  const deck = document.createElement('div');
  deck.className = 'stack-deck';

  const layerEls = chapters.map((ch, idx) => {
    const layer = document.createElement('div');
    layer.className = `stack-layer${ch.contain ? ' stack-layer-contain' : ''}${
      ch.darkBlend ? ' stack-layer-darkblend' : ''
    }`;
    layer.dataset.index = String(idx);
    layer.dataset.stage = ch.stage;
    layer.style.zIndex = String(20 - idx);
    layer.innerHTML = `
      <img src="${escapeHtml(ch.image)}" alt="${escapeHtml(ch.title)}" loading="eager" decoding="async" />
      <div class="stack-layer-chip">${String(idx + 1).padStart(2, '0')} · ${escapeHtml(ch.short.toUpperCase())}</div>
    `;
    deck.appendChild(layer);
    return layer;
  });

  stageEl.innerHTML = '';
  stageEl.appendChild(deck);

  const stepEls = [...document.querySelectorAll('.teardown-step')];
  const pillEls = [...document.querySelectorAll('.stage-pill')];
  const overviewTiles = [...document.querySelectorAll('[data-overview-index]')];
  const sideSubLinks = [...document.querySelectorAll('#sideSublinks [data-toc-stage]')];
  const activeLabelEl = document.getElementById('stageActiveLabel');
  const depthCounterEl = document.getElementById('stageDepthCounter');

  let currentProgress = 0;
  let activeIdx = -1;

  const jumpToIndex = (idx) => {
    const targetStep = stepEls[idx];
    if (targetStep) {
      targetStep.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  pillEls.forEach((pill, idx) => {
    pill.addEventListener('click', () => jumpToIndex(idx));
  });

  overviewTiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      const idx = Number(tile.dataset.overviewIndex);
      if (!Number.isNaN(idx)) jumpToIndex(idx);
    });
  });

  // Left sidebar direct component links
  document.querySelectorAll('[data-toc-stage]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const targetStage = link.dataset.tocStage;
      const idx = stepEls.findIndex((el) => el.dataset.stage === targetStage);
      if (idx >= 0) {
        e.preventDefault();
        jumpToIndex(idx);
      }
    });
  });

  // Compute continuous scroll progress (0 .. N-1) based on step card centers vs viewport center
  const computeScrollProgress = () => {
    const anchorY = window.innerHeight * 0.5;
    const centers = stepEls.map((el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height * 0.5;
    });

    if (centers.length === 0) return 0;
    if (anchorY <= centers[0]) return 0;
    if (anchorY >= centers[centers.length - 1]) return centers.length - 1;

    for (let i = 0; i < centers.length - 1; i++) {
      if (anchorY >= centers[i] && anchorY <= centers[i + 1]) {
        const span = Math.max(1, centers[i + 1] - centers[i]);
        const raw = (anchorY - centers[i]) / span;
        // Hold each image fully in focus for 70% of its scroll span (0..0.35 and 0.65..1),
        // then perform a brisk, smooth cubic transition in the middle 30% window.
        const edge0 = 0.35;
        const edge1 = 0.65;
        const t = Math.max(0, Math.min(1, (raw - edge0) / (edge1 - edge0)));
        const eased = t * t * (3 - 2 * t);
        return i + eased;
      }
    }
    return 0;
  };

  const renderStack = (progress) => {
    const n = layerEls.length;
    const nearest = Math.max(0, Math.min(n - 1, Math.round(progress)));

    if (nearest !== activeIdx) {
      activeIdx = nearest;
      stepEls.forEach((el, i) => el.classList.toggle('is-active', i === activeIdx));
      pillEls.forEach((el, i) => el.classList.toggle('is-active', i === activeIdx));
      const activeStageName = stepEls[activeIdx]?.dataset.stage;
      sideSubLinks.forEach((el) => el.classList.toggle('is-active', el.dataset.tocStage === activeStageName));
      if (activeLabelEl && stepEls[activeIdx]) {
        activeLabelEl.textContent = stepEls[activeIdx].dataset.label;
      }
      if (depthCounterEl) {
        depthCounterEl.textContent = `LAYER ${String(activeIdx + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
      }
    }

    layerEls.forEach((layer, i) => {
      const delta = i - progress; // < 0: peeled off above; 0: razor-sharp focus; > 0: stacked behind
      const isFocused = Math.abs(delta) < 0.4;
      layer.classList.toggle('is-focused', isFocused);
      layer.style.zIndex = String(20 - i);

      let opacity = 0;
      let scale = 1;
      let ty = 0;
      let blur = 0;

      if (delta < 0) {
        // Outer layer peels upward & scales gently forward as it dissolves out of focus
        const d = Math.abs(delta);
        opacity = Math.max(0, 1 - d * 1.25);
        scale = 1 + Math.min(0.18, d * 0.1);
        ty = -Math.min(180, d * 95);
        blur = Math.min(14, Math.pow(d, 1.2) * 10);
      } else {
        // Active layer (d = 0) & upcoming layers stacked cleanly behind in depth
        const d = delta;
        opacity = Math.max(0, 1 - d * 0.42);
        scale = Math.max(0.76, 1 - d * 0.08);
        ty = Math.min(120, d * 34);
        blur = Math.min(10, Math.pow(d, 1.35) * 4.5);
      }

      const visible = opacity > 0.01;
      layer.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) return;

      layer.style.opacity = opacity.toFixed(3);
      layer.style.filter = blur > 0.15 ? `blur(${blur.toFixed(1)}px)` : 'none';
      layer.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    });
  };

  let rafPending = false;
  const onScroll = () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      currentProgress = computeScrollProgress();
      renderStack(currentProgress);
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  // Keyboard navigation (ArrowLeft / ArrowRight) when Desktop stage is in view
  const teardownSection = document.getElementById('pc-teardown');
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!teardownSection) return;
    const rect = teardownSection.getBoundingClientRect();
    const inView = rect.top < window.innerHeight * 0.6 && rect.bottom > window.innerHeight * 0.4;
    if (!inView) return;
    const cur = Math.round(currentProgress);
    const next = Math.max(0, Math.min(chapters.length - 1, cur + (e.key === 'ArrowRight' ? 1 : -1)));
    if (next !== cur) {
      e.preventDefault();
      steps[next]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  currentProgress = computeScrollProgress();
  renderStack(currentProgress);
}

/**
 * Scroll-spy for the left sidebar navigation + mobile drawer toggle.
 */
function initSidebarNavigation() {
  const sidebar = document.getElementById('sidebarNav');
  const menuBtn = document.getElementById('mobileMenuBtn');
  const sideLinks = [...document.querySelectorAll('.side-link[data-section]')];
  const sideSubLinks = [...document.querySelectorAll('#sideSublinks [data-toc-stage]')];
  const sections = sideLinks
    .map((link) => ({ id: link.dataset.section, el: document.getElementById(link.dataset.section), link }))
    .filter((s) => s.el);

  const closeMobile = () => {
    sidebar?.classList.remove('is-open');
    menuBtn?.setAttribute('aria-expanded', 'false');
  };

  menuBtn?.addEventListener('click', () => {
    const open = sidebar?.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', String(Boolean(open)));
  });

  sidebar?.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMobile));

  let raf = false;
  const updateActiveSection = () => {
    raf = false;
    const probeY = window.innerHeight * 0.35;
    let current = sections[0]?.id || 'top';

    for (const s of sections) {
      const rect = s.el.getBoundingClientRect();
      if (rect.top <= probeY) {
        current = s.id;
      }
    }

    // If scrolled near the very bottom of the page, highlight the last visible section
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
      const visible = sections.filter((s) => s.el.style.display !== 'none');
      if (visible.length) current = visible[visible.length - 1].id;
    }

    for (const s of sections) {
      s.link.classList.toggle('is-active', s.id === current);
    }

    // Only keep desktop component sublinks highlighted while inside the Desktop section
    if (current !== 'pc-teardown') {
      sideSubLinks.forEach((el) => el.classList.remove('is-active'));
    }
  };

  const onScroll = () => {
    if (!raf) {
      raf = true;
      requestAnimationFrame(updateActiveSection);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateActiveSection();
}

/**
 * Wire up the live README.md source inspector drawer.
 */
function initSourceDrawer(rawReadme) {
  const drawer = document.getElementById('sourceDrawer');
  const codeEl = document.getElementById('rawReadmeCode');
  if (codeEl) codeEl.textContent = rawReadme;

  const open = () => {
    if (drawer) drawer.hidden = false;
  };
  const close = () => {
    if (drawer) drawer.hidden = true;
  };

  document.getElementById('openSourceBtn')?.addEventListener('click', open);
  document.getElementById('footerSourceBtn')?.addEventListener('click', open);
  document.getElementById('closeSourceBtn')?.addEventListener('click', close);
  drawer?.addEventListener('click', (e) => {
    if (e.target === drawer) close();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
}

function bootstrap() {
  renderHero(HARDWARE_MODEL);
  renderPeripherals(HARDWARE_MODEL);
  renderAudio(HARDWARE_MODEL);
  const chapters = renderTeardown(HARDWARE_MODEL, TUNING_DATA);
  renderTelemetry(TUNING_DATA);
  renderEcosystem(HARDWARE_MODEL);
  renderSoftware(HARDWARE_MODEL);
  initSourceDrawer(RAW_README);
  initParallax();
  initReveals();
  initStackedFocusStage(chapters);
  initSidebarNavigation();
}

bootstrap();
})();
