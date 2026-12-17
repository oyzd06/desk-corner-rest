# Desk Corner Rest · 桌角小憩

**Desk Corner Rest (桌角小憩) is a free, open-source lightweight desktop productivity and mood-support app for Windows 10 and 11 (x64).** It combines task scheduling, a visual daily timeline, focus timers with statistics, offline local archiving, and a low-distraction companion bear in one calm workspace — built for students preparing for exams, coursework, and focused office work.

**桌角小憩**是一款面向备考、课业与办公自律的轻量化 Windows 桌面心境效率空间，把任务调度、日程可视化、专注统计、本地归档与低干扰情绪支持整合于一体，实现"高效自律 + 温柔治愈"的双向平衡。[阅读中文指南](README.zh-CN.md)

[Download for Windows x64](https://github.com/oyzd06/desk-corner-rest/releases/download/v1.0.0/DeskCornerRest-1.0.0-x64-setup.exe) · [Build from source](#build-from-source) · [FAQ](#frequently-asked-questions) · [oyzd06/desk-corner-rest](https://github.com/oyzd06/desk-corner-rest)

---

## How do I plan my day in Desk Corner Rest?

1. Open **今日 (Today)** — the single screen that starts your rational workflow: quick capture → top-three daily focus → today's focus timer → today's timeline → current mood → weekly review.
2. Press **Ctrl+K** to capture a task instantly. Give it a P0–P2 priority, a due date, and a cognitive load (light / medium / heavy).
3. Star up to **three** tasks into **今日聚焦 (Today's Focus)**. A fourth star is blocked with a gentle reminder — the app deliberately keeps your attention narrow.

Your tasks live in a three-layer structure: **Inbox → Project → Goal**, so scattered to-dos resolve into outcomes.

## How do I put tasks on a timeline?

Open **日程 (Schedule)**. Drag any task from the **unscheduled pool** onto the 24-hour timeline. Drag a block to move it, drag its bottom edge to resize, and snap to 15-minute steps. Overlapping blocks are highlighted as a soft **conflict warning**. Switch to **week view** to see the whole week. Task ↔ time-block binding is bidirectional: changing one updates the other.

## How do I start a focus session?

Open **统计 (Focus)**, pick a duration, press start, then pause / resume as needed. If you break concentration, record an interruption reason (preset or custom) — the app keeps it light, no judgment. The **日/周 statistics** show completion rate, total minutes, interruption count, a duration chart, and a mood heatmap so your data feeds the next round of planning rather than just sitting there.

## What is the bear in the corner?

**轻松熊 (the "easy bear")** is the visual anchor of the emotional side-link — a 3D-rendered, clay-textured desktop-pet bear with a warm-brown round head, cream inner ears and muzzle, bean eyes, and a relaxed seated pose hugging a yellow snack bag. It rests in the bottom-right corner as a 60px half-hidden companion by default; click to expand. Lighting, pose, and palette are gently tuned to fit the Morandi workspace.

| Mood / event | Bear's response |
| --- | --- |
| `calm` | Sits upright hugging the snack, gentle breathing |
| `focus` | Quiet half-hidden companion, soft nod |
| `tired` | Eyes closed, dozing with a floating "z" |
| `anxious` | Offers the snack, soft glow of reassurance |
| Task completed | Nods with a small heart and glow (2.6 s) |
| Low-distraction mode | Dozes quietly, no popups, never covers the work area |

### It follows your mouse and imitates your typing

The bear is a real desktop pet, not a static image. A dedicated **transparent, always-on-top, click-through** window carries a second bear that softly chases your cursor anywhere on the desktop. The main process polls the global cursor with Electron's native `screen.getCursorScreenPoint()` (no native hook modules, no admin rights, no network) and eases the window toward it with a lerp, flipping to the opposite side near screen edges so it never leaves the display.

On top of that, every bear in the app:

- **Leans toward the cursor** — body offset, tilt, and eye highlights are driven by `--look-*` CSS variables updated with `requestAnimationFrame`
- **Types when you type** — `keydown` triggers a small pecking bob plus a tiny keyboard badge
- **Clicks when you click** — `mousedown` triggers a press-down bob and a ripple

Input events in the main window are forwarded to the pet window over IPC (throttled to 70 ms), so the desktop bear mirrors your typing even while you work. Toggle it any time from the mood card (**桌宠跟随鼠标**) or the tray menu (**桌宠跟随鼠标** checkbox); the setting persists in `%APPDATA%\桌角小憩\pet-settings.json`. Follow/peck animations respect `prefers-reduced-motion`. Note that key/click mirroring is scoped to the app window — global input hooks would require a native module, which this build deliberately avoids.

> This role is a **non-commercial course concept prototype** used as an IP-fusion character. The 3D bear art is generated and processed into a transparent PNG by [`scripts/process-bear-image.py`](scripts/process-bear-image.py); state animations are in [`src/components/RilakkumaSprite.tsx`](src/components/RilakkumaSprite.tsx).

## Mood support without the noise

The bottom-right **mood card** records `calm / focus / tired / anxious` in one click. It also offers **low-distraction mode** (desaturates and hides decoration), a **4-4-6 breathing rhythm**, and **white noise** (rain / ocean / forest / cafe) synthesized locally with the Web Audio API — no audio files, no network, no tracking. Focus mode hides the sidebar and status bar automatically so only the task in front of you remains.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + K` | Open the command palette (create task / jump to view) |
| `Ctrl/Cmd + S` | Save immediately |
| `Esc` | Close palette or dialog |
| Drag | Reorder tasks; schedule onto the timeline |
| Double-click | Open task details |

Shortcuts are customizable in Preferences (P2).

## Frequently asked questions

**Is Desk Corner Rest offline? Where is my data stored?**

Yes, fully offline. All data is saved silently as local JSON in `%APPDATA%\桌角小憩\data.json`; snapshots live in `%APPDATA%\桌角小憩\snapshots\`. Writes are atomic and debounced by 500 ms. The app makes **no network requests**. Export to JSON or Markdown any time from **归档 (Archive)**.

**Does it need administrator rights?**

No. The NSIS installer is per-user, and the portable build writes nothing to the registry. The app requires only local file access, a system tray icon, and (optionally) Windows notifications.

**Why is the installer flagged as an unknown publisher?**

The builds are unsigned. Windows may show SmartScreen — choose **More info → Run anyway**. For public release, sign the installer with a code-signing certificate.

**Why does window close hide the app instead of exiting?**

By design: closing hides the window to the system tray so your session stays warm. Double-click the tray leaf icon to bring it back; right-click → **Exit** to quit.

**Does it work on Windows 7 or macOS?**

The officially supported target is **Windows 10 and later (x64)**. It is an Electron app, so other platforms can be targeted by changing the electron-builder config, but only Windows builds are tested and shipped.

**Can I migrate to another machine?**

Yes. Export JSON from **归档**, then import it on the other machine — a snapshot is created automatically before import so you can roll back.

## Downloads and verification

Download the latest Windows installers directly from [v1.0.0 Releases](https://github.com/oyzd06/desk-corner-rest/releases/tag/v1.0.0):

| File | Description | SHA256 |
|------|-------------|--------|
| [DeskCornerRest-1.0.0-x64-setup.exe](https://github.com/oyzd06/desk-corner-rest/releases/download/v1.0.0/DeskCornerRest-1.0.0-x64-setup.exe) | NSIS installer (recommended) | `6efa8292ad35779ffeb3ab03330ab690f30281587b518be4b2d3acf50aebe67d` |
| [DeskCornerRest-1.0.0-portable.exe](https://github.com/oyzd06/desk-corner-rest/releases/download/v1.0.0/DeskCornerRest-1.0.0-portable.exe) | Portable, no install required | `7212749a06e2ca4f945de384e6206dca4a233f31709de51b9e3a6c0c1a81bc8f` |

The installers are unsigned; to verify a download, compare its hash:

```powershell
Get-FileHash .\DeskCornerRest-1.0.0-x64-setup.exe -Algorithm SHA256
```

## Build from source

Requirements: **Windows 10+ x64**, **Node.js 18 LTS+** (18.20+ or 20.x recommended), npm 9+. The first build needs internet access for dependencies and the Electron binary.

```bash
git clone https://github.com/oyzd06/desk-corner-rest.git
cd desk-corner-rest
npm install
npm run typecheck
npm run dev          # Vite + Electron; a window appears
```

Quit the development app before packaging. Then:

```bash
npm run build        # renderer + main process
npm run dist         # NSIS installer + portable build in release/
```

For slower networks, `node scripts/build-installer.js` configures npmmirror mirrors automatically.

- [Main process](electron/) — window, tray, IPC, local storage, notifications
- [Renderer](src/) — React UI, Zustand store, 3D desktop-pet sprite with cursor-follow and input-mirroring hooks ([`src/lib/petInteraction.ts`](src/lib/petInteraction.ts), [`src/components/PetOverlay.tsx`](src/components/PetOverlay.tsx))
- [Main process](electron/main.ts) — window/tray/IPC/storage plus the global cursor loop and transparent pet window
- [Scripts](scripts/) — icon generation, cleaning, mirror-aware packaging

See [README.zh-CN.md](README.zh-CN.md) for the full verification checklist, uninstall/update guide, and troubleshooting table.

## Tech stack

Electron 28 · React 18 · TypeScript 5 · Vite 5 · Zustand 4 · electron-builder 24 · Web Audio API. Local JSON storage over IPC with atomic writes. No backend, no telemetry.

## License and credits

Released under the [MIT License](LICENSE). Copyright © 2026 轻境工作室. The companion bear is an original 3D-style character image created for a non-commercial course concept prototype.

[Report a bug](https://github.com/oyzd06/desk-corner-rest/issues) with your Windows version and steps to reproduce.
