# VANTA R — Track Coupe Configurator

A full-viewport, interactive sports-car configurator for the fictional **VANTA R** track coupe, built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and a custom **`requestAnimationFrame` + `performance.now()`** animation engine.

The application runs inside a single fixed viewport with scripted camera zooms, canvas-processed wheel/caliper separation, radial circle-reveal masks, and a 1-deep queued state machine.

<img width="1919" height="890" alt="image" src="https://github.com/user-attachments/assets/e2ec0c91-f61c-4b16-afa3-f70d27a07430" />

---

## Features

- **Power & Aero Configuration**
  - **Power**: Switch between `Standard Drive` (`640 hp · 620 km`), `Track Calibration` (`695 hp · 585 km`), and `Endurance Spec` (`610 hp · 660 km`).
  - **Aero**: Choose `Active Splitter`, `Track Handling Package` (`+15 hp / −20 kg`), or `Carbon GT Wing` (`+180 kg DF · −28 kg`).
  - Live price (`$ 189,000` base + package deltas), range, and upgrade specs propagate automatically to the header, Finish summary, and Checkout allocation sheet.
- **Exterior Colours**
  - Four finishes (`Crimson`, `Ember`, `Carbon`, `Bone`) paired with individual stage tones (`#1a0809`, `#1c0e08`, `#111214`, `#27231f`), `mix-blend-mode: screen` compositing, and feathered edge masks.
  - Selecting a paint triggers a log-interpolated circular reveal from the car's centre (`0.53 s`), synchronized with a sliding horizontal colour ticker and a directional pointer-following arrow on desktop.
- **Wheels & Brake Physics**
  - Entering the **Wheels** step smoothly zooms the camera `2.23×` onto the front wheel hub and runs a counter-clockwise landing spin.
  - Switching between `Aero Spoke`, `Track Mesh`, and `Turbine` spins the outgoing rim into directional blur/brightness fade while pulsing a dark hub disc (`#050404`) and decelerating the incoming rim to a dead stop—while keeping the red brake calipers completely stationary.
- **Interior Cabin & Trim Reveals**
  - Opens through an expanding circular portal anchored to the live front-hub screen position, scaling the cabin photography down from ~`3.2×` to `1×` as five material cards (`Carbon Fibre Racing Buckets`, `Leather Sport Seats`, `Alcantara Track Package`, `Nappa Leather Luxury Seats`, `Leather + Alcantara Performance Trim`) stagger into view.
  - Selecting a material cuts to alternating close-up framings and expands the new trim from a centre dot.
- **Finish Summary & Allocation Checkout**
  - Wipes in a pale summary panel (`#f0ece9`) from the right edge using a measured wipe curve while sliding in a feathered top-down view of the configured paint and a specification grid.
  - Clicking **Checkout** opens an allocation summary drawer to review and lock a build reference code.
- **Responsive Design**
  - Adaptive geometry calculations and breakpoints for desktop (`1440×900`), tablet (`≤ 1100 px`), and mobile (`≤ 600 px`).

---

## Browser-Side Canvas Asset Pipeline

All imagery is loaded with `crossOrigin="anonymous"` via `lib/vanta-assets.ts` and processed in-browser at startup before the viewport fades in (`document.fonts.ready` + `img.decode()`):

1. **Side Views (`3840×2160` → JPEG `0.92`)**: Applies a per-channel levels LUT `round((v - 10) * 255 / 245)` clamped to `0–255` so the stage behind each car becomes pure black for screen blending.
2. **Wheel & Caliper Separation (`680×680` crops → WebP `0.9`)**: Computes pixel redness `clamp((R - 1.5 * max(G, B) - 25) / 40, 0, 1)`, expands it with a weighted `7×7` max filter, and exports:
   - **Rotating Rim Layer**: Blends red caliper pixels into disc grey `rgb(34, 33, 34)` within a feathered round alpha.
   - **Static Caliper Layer**: Preserves original caliper pixels masked by `roundAlpha * grownRed`.
3. **Wheel Thumbnails (`780×780` → `300×300` WebP)**: Circular feathered crops used in wheel cards and Finish specs.
4. **Material Swatches (`700×700` → `240×240` WebP)**: Cropped seat-texture tiles rendered as dual-scale split swatches.

---

## Navigation & Input Controls

- **Step Changes**: Clicking header tabs (`Power`, `Aero`, `Colours`, `Wheels`, `Interior`, `Finish`) or the `Next step` button are the only actions that change configuration steps.
- **Option Stepping**: Mouse wheel gestures (debounced with a `1.1 s` step cooldown), vertical touch swipes (`≥ 50 px`), and keyboard navigation (`ArrowUp` / `ArrowDown` / `PageUp` / `PageDown` / `Space`, plus `ArrowLeft` / `ArrowRight` in **Colours**) step through options within the active step and stop at the first and last option.
- **Stage Clicks (Colours)**: Clicking the left or right half of the dark stage steps to the previous or next paint finish.

---

## Project Structure

```text
.
├── app/
│   ├── globals.css          # Inter @font-face, CSS tokens, layout & responsive styles
│   ├── layout.tsx           # Root HTML document and OpenGraph/Twitter metadata
│   └── page.tsx             # Home route rendering VantaConfigurator
├── components/
│   └── VantaConfigurator.tsx # Full-viewport configurator UI, rAF tween engine & transitions
├── hooks/
│   └── use-mobile.ts        # Responsive media-query hook
├── lib/
│   ├── utils.ts             # Class name merge utilities
│   ├── vanta-assets.ts      # Canvas image processor & Blob URL lifecycle manager
│   └── vanta-data.ts        # Options, asset URLs, geometry constants, easings & radius tables
├── .vscode/
│   └── launch.json          # VS Code client, server, and full-stack debug configurations
├── .env.example             # Environment variable template
├── metadata.json            # App identity metadata
├── next.config.ts           # Next.js configuration
├── package.json             # Scripts and dependencies
└── tsconfig.json            # TypeScript compiler options
```

---

## Getting Started

### Prerequisites

- **Node.js 20+** (or **Bun**)

### Installation

```bash
npm install
```

### Development

Start the development server on port `3000`:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm run start
```

### Linting

```bash
npm run lint
```

---

## Debugging in VS Code

A `.vscode/launch.json` file is included with ready-to-use configurations:

- **Next.js: debug server-side** — Launches `next dev` attached to the Node.js inspector.
- **Next.js: debug client-side** — Launches Chrome/Edge against `http://localhost:3000` for inspecting DOM animations and canvas processing.
- **Next.js: debug full stack** — Runs `npm run dev` in a debug terminal and automatically attaches a browser debugger once port `3000` is ready.

---

## Environment Variables

See `.env.example` for optional runtime variables (`GEMINI_API_KEY`, `APP_URL`). The configurator runs entirely in the browser using the configured image CDN assets and does not require API keys to run locally.
