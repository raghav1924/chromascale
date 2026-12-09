# ChromaScale

> **OKLCH Design Token, WCAG 2.2 Contrast & Fluid Typography Studio** — Generate perceptually uniform 11-step `oklch()` color scales, audit WCAG 2.2 AA/AAA contrast across Light & Dark surfaces, synthesize fluid `clamp()` typography, and export **Tailwind v4 `@theme`**, **`shadcn/ui` CSS variables**, **W3C Design Tokens JSON**, and **TypeScript** constants.

Built with **TypeScript** (Next.js 15 + React 19 + Tailwind CSS), reusable components from **RenderJoy** (`sound-engine.ts`) and **RenderJet** (`SpatialTokenPreview.tsx`), and a lightweight **FastAPI** (`Python`) backend.

---

## Screenshots

### Studio Overview
![ChromaScale Studio Overview](docs/screenshots/01-studio-overview.png)

### Full Workbench & Production Token Export
![ChromaScale Full Workbench](docs/screenshots/02-full-workbench.png)

---

## Key Features

- **Perceptual OKLCH Scale Engine (`lib/colorEngine.ts`)**:
  - Converts `(L, C, H)` through OKLab → Linear sRGB → clamped sRGB Hex with zero hue drift.
  - Computes **WCAG 2.2 Contrast Ratios** (`AA ≥ 4.5:1`, `AAA ≥ 7.0:1`) against both `#FFFFFF` and `#09090B` across all 11 stops (`50`–`950`).
- **Fluid Typography `clamp()` Generator**:
  - Computes modular type scales (`text-xs` to `text-3xl`) smoothly interpolating between `375px` and `1440px` viewports.
- **Reusable Personal Packages Integrated**:
  - **RenderJoy** (`lib/renderjoy/sound-engine.ts`): Web Audio API tactile micro-feedback synthesizer & haptic helper.
  - **RenderJet** (`components/renderjet/SpatialTokenPreview.tsx`): Pointer-reactive 3D dual-surface preview verifying Light & Dark mode parity simultaneously.
- **`shadcn/ui` Contrast Area Chart (`components/ContrastAreaChart.tsx`)**:
  - Interactive SVG area chart plotting contrast curves across stops `50`–`950` with hover crosshair inspection.
- **Multi-Target Token Export**:
  - One-click copy & download for **Tailwind v4 `@theme`**, **`shadcn/ui` CSS**, **W3C JSON**, and **TypeScript**.
- **Lightweight FastAPI Backend (`backend/main.py`)**:
  - Serves curated & custom palettes (`GET /api/palettes`, `POST /api/palettes`, `DELETE /api/palettes/{id}`) and server-side WCAG 2.2 contrast audits (`POST /api/audit`).

---

## Quick Start

### 1. Frontend (Next.js + TypeScript)
```bash
npm install
npm run dev
# Open http://localhost:8090
```

### 2. Backend (FastAPI + Python, optional)
```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
backend/.venv/bin/uvicorn backend.main:app --host 127.0.0.1 --port 8091
```

### 3. Run Tests & Typecheck
```bash
npm run typecheck
npm test
npm run build
backend/.venv/bin/python -m unittest backend/test_api.py
```

---

## Author

Built by **Jatin Sharma** ([https://jatinsh.netlify.app/](https://jatinsh.netlify.app/)) • MIT License
