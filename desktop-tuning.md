# Desktop – Tuning & Settings

_Last updated: 2026-12-02 · OS: CachyOS (Linux 7.3) · values read live where possible_

## BIOS (Gigabyte X870 Gaming WIFI6)
| Setting | Value | Note |
|---|---|---|
| BIOS version | F14e (2026-10-19, AGESA 1.3.0.1e) | F13 caused RAM bit flips even at stock – fixed by F14e |
| EXPO | 6000 MT/s profile | |
| FCLK | 2100 MHz | UCLK = MCLK = 3000 MHz (1:1) |
| PBO | default | |
| Curve Optimizer | −45 all-core | −50 crashed in daily use; firmware clamps anything below −50 |
| Curve Shaper | 0 (all bands) | −30 tested stable |
| Memory Context Restore | Auto | |
| Integrated graphics | disabled | |

## CPU – AMD Ryzen 7 9800X3D
| Item | Value |
|---|---|
| Max boost | ~5.25 GHz (all cores reach 5.22–5.24 GHz single-core) |
| Voltage | Curve Optimizer −45 (est. −135 to −225 mV vs. stock curve; Vcore not readable under Linux) |
| All-core load (16 threads) | 85 W · 55 °C |
| Peak (CPU + RAM + cache) | 99 W · 61 °C |
| Idle | ~31 W · 42 °C |
| Cooler | Noctua NH-D15 G2 LBC |

Curve Optimizer / Shaper comparison (all-core load):

| Setting | Power | Temp | Stability |
|---|---|---|---|
| CO −15 | 102 W | 61 °C | stable |
| Curve Shaper −30, CO 0 | 92 W | 57 °C | stable incl. load changes |
| **CO −45 (current)** | 85 W | 55 °C | stable incl. load changes (daily use pending) |
| CO −50 | 83 W | 51 °C | unstable in daily use: crashes/hangs at low or changing load, after resume |
| Shaper −30 + CO −20 | ~81 W | ~48 °C | stable (limit) – CO −25 crashed |

Fallback if CO −45 misbehaves: CO −40, or Curve Shaper −30 + CO −10.

## RAM – 2× 16 GB Patriot Viper Venom DDR5-6000 CL30 (PVV532G600C30K)
| Item | Value |
|---|---|
| Memory ICs | **SK Hynix** |
| Speed | 6000 MT/s (MCLK 3000 MHz), FCLK 2100 MHz |
| Voltage | 1.35 V (EXPO) |
| Primary timings | 30-40-40-76, tRC 117 |
| tRFC1 | **600 (200 ns)** – stock 884 (295 ns); 510 (170 ns) passed tests but crashed after boot |
| tREFI | **32767 (10.9 µs)** – stock 11677 (3.9 µs); set via AMD Overclocking menu; stable in daily use 29.11.–02.12. + full re-test 02.12. |
| tRDRDSCL / tWRWRSCL | **4 / 4** – stock 8 / 23; set 06.12. (AMD Overclocking menu), full tests incl. GPU passed; no measurable gain |
| tWR | 90 |
| Command rate / GDM | 1T / on |
| DIMM temperature | readable since 05.12. (`spd5118`, needs kernel param `acpi_enforce_resources=lax`) · idle ~36 °C · max **55 °C** in 6-min RAM stress (06.12.), ~48 °C in CPU/mixed load |

Memory benchmark (latency = random access over 1 GiB, lower is better; bandwidth = 16 threads; `%` relative to EXPO stock = 100%):

| Config | Latency | Read | Copy | Triad |
|---|---|---|---|---|
| EXPO stock (tRFC1 884, tREFI 11677) | 77.4 ns (100.0%) | 61.4 GB/s (100.0%) | 41.7 GB/s (100.0%) | 46.3 GB/s (100.0%) |
| tRFC1 750 | 75.2 ns (97.2%) | 62.3 GB/s (101.5%) | 42.5 GB/s (101.9%) | 47.2 GB/s (101.9%) |
| tRFC1 600 | 73.4 ns (94.8%) | 63.5 GB/s (103.4%) | 43.6 GB/s (104.6%) | 48.4 GB/s (104.5%) |
| tRFC1 510 (unstable) | 71.5 ns (92.4%) | 64.0 GB/s (104.2%) | 44.0 GB/s (105.5%) | 48.8 GB/s (105.4%) |
| tRFC1 600 + tREFI 32767 | 69.9 ns (90.3%) | 65.0 GB/s (105.9%) | 45.5 GB/s (109.1%) | 50.1 GB/s (108.2%) |
| **+ tRDRDSCL/tWRWRSCL 4/4 (current)** | **69.9 ns (90.3%)** | **65.1 GB/s (106.0%)** | **45.9 GB/s (110.1%)** | **50.5 GB/s (109.1%)** |

## GPU – AMD Radeon RX 9070 XT (XFX Swift Triple Fan Gaming Edition)
| Item | Value |
|---|---|
| VBIOS | 113-EXT108832-100 (ver 023.008.000.068.000001, build 00131175, 2024-12-04) |
| Voltage offset | **−75 mV** (LACT; verified 12 min OCCT 3D Adaptive Ultra, 0 errors; +5.7% 4K Vulkan / −11 W avg vs. 0 mV; −120 mV froze, −150 mV threw 4 errors in OCCT) |
| Power limit | 304 W (default; max 374 W) |
| Clock offset | 0 MHz |
| VRAM | 16 GB GDDR6, memory clock 1258 MHz (≈20 Gbps effective), no memory OC |
| Power profile | VR (LACT, manual performance level) |
| Link | PCIe 5.0 x16 |
| Idle | ~29 W · ~36 °C, fans stopped (zero-RPM) |

## Full-system test 2026-12-06 (+ tRDRDSCL/tWRWRSCL 4/4, kernel 7.3.7)
| Test | Result |
|---|---|
| RAM 18 GB, CPU 16 threads, CPU+RAM+cache, 8× single core | ✅ 0 errors · CPU max 62 °C / 94 W · RAM max 52 °C |
| GPU 4K full load 8 min | ✅ · hotspot 83 °C · 305 W · RAM 44 °C |
| GPU load changes 30× (light ↔ heavy) | ✅ no GPU hang |
| GPU + CPU + RAM combined 8 min | ✅ · hotspot 82 °C / 312 W, CPU 62 °C, RAM 46 °C |
| CPU load-change test | ✅ |

## Full-system test 2026-12-02 (CO −45, tREFI 32767, GPU −75 mV)
| Test | Result |
|---|---|
| RAM 18 GB, CPU 16 threads, CPU+RAM+cache, 8× single core | ✅ 0 errors · CPU max 63 °C / 106 W |
| GPU 4K full load 8 min | ✅ · hotspot 83 °C · 304 W (power limit) |
| GPU load changes 30× (light ↔ heavy) | ✅ no GPU hang |
| GPU + CPU + RAM combined 8 min | ✅ · ~400 W CPU+GPU · hotspot 83 °C, CPU 61 °C |
| CPU load-change test | ✅ |

## Storage
| Drive | Link |
|---|---|
| Samsung 9100 PRO 4 TB (system) | PCIe 5.0 x4 |
| Samsung 9100 PRO 4 TB (data) | PCIe 4.0 x2 (chipset slot shared lanes) |
