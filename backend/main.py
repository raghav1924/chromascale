from __future__ import annotations

import json
import math
from pathlib import Path
from typing import List
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

APP_DIR = Path(__file__).resolve().parent
CUSTOM_PALETTES_FILE = APP_DIR / "custom_palettes.json"

app = FastAPI(
    title="ChromaScale Token & Contrast API",
    version="1.0.0",
    description="Lightweight FastAPI palette storage and WCAG 2.2 contrast auditor for ChromaScale.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BUILTIN_PALETTES = [
    {"id": "cobalt-saas", "name": "Cobalt SaaS", "category": "Enterprise UI", "hue": 258, "chroma": 0.21, "ratio": 1.25, "basePx": 16, "builtin": True},
    {"id": "emerald-fintech", "name": "Emerald Fintech", "category": "Banking & Pay", "hue": 158, "chroma": 0.17, "ratio": 1.2, "basePx": 16, "builtin": True},
    {"id": "violet-ai", "name": "Violet AI", "category": "Agentic Studio", "hue": 288, "chroma": 0.22, "ratio": 1.25, "basePx": 16, "builtin": True},
    {"id": "rose-commerce", "name": "Rose Commerce", "category": "Consumer Brand", "hue": 14, "chroma": 0.20, "ratio": 1.333, "basePx": 16, "builtin": True},
    {"id": "amber-editorial", "name": "Amber Editorial", "category": "Publishing", "hue": 68, "chroma": 0.16, "ratio": 1.25, "basePx": 17, "builtin": True},
    {"id": "slate-mono", "name": "Slate Neutral", "category": "shadcn Base", "hue": 250, "chroma": 0.02, "ratio": 1.2, "basePx": 16, "builtin": True},
]


class PaletteCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=48)
    category: str = Field("Custom", min_length=2, max_length=32)
    hue: float = Field(..., ge=0, le=360)
    chroma: float = Field(..., ge=0, le=0.37)
    ratio: float = Field(1.25, ge=1.08, le=1.5)
    basePx: float = Field(16, ge=12, le=22)


class AuditRequest(BaseModel):
    hue: float = Field(258, ge=0, le=360)
    chroma: float = Field(0.21, ge=0, le=0.37)


def _load_custom() -> List[dict]:
    if not CUSTOM_PALETTES_FILE.exists():
        return []
    try:
        return json.loads(CUSTOM_PALETTES_FILE.read_text(encoding="utf-8"))
    except Exception:
        return []


def _save_custom(items: List[dict]) -> None:
    CUSTOM_PALETTES_FILE.write_text(json.dumps(items, indent=2), encoding="utf-8")


def _linear_to_srgb(v: float) -> float:
    c = max(0.0, min(1.0, v))
    return 12.92 * c if c <= 0.0031308 else 1.055 * (c ** (1.0 / 2.4)) - 0.055


def _srgb_to_linear(c255: int) -> float:
    v = c255 / 255.0
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def audit_oklch_wcag(hue: float, chroma: float) -> dict:
    steps = [
        (50, 0.975, 0.16), (100, 0.945, 0.30), (200, 0.885, 0.50),
        (300, 0.805, 0.72), (400, 0.705, 0.90), (500, 0.605, 1.00),
        (600, 0.525, 0.98), (700, 0.445, 0.88), (800, 0.365, 0.72),
        (900, 0.285, 0.54), (950, 0.205, 0.38),
    ]
    aa_pass = 0
    aaa_pass = 0
    h_rad = math.radians(hue % 360)
    results = []

    for step, l, cf in steps:
        c = chroma * cf
        a = c * math.cos(h_rad)
        b = c * math.sin(h_rad)
        l_ = l + 0.3963377774 * a + 0.2158037573 * b
        m_ = l - 0.1055613458 * a - 0.0638541728 * b
        s_ = l - 0.0894841775 * a - 1.2914855480 * b
        r_lin = +4.0767416621 * (l_ ** 3) - 3.3077115913 * (m_ ** 3) + 0.2309699292 * (s_ ** 3)
        g_lin = -1.2684380046 * (l_ ** 3) + 2.6097574011 * (m_ ** 3) - 0.3413193965 * (s_ ** 3)
        b_lin = -0.0041960863 * (l_ ** 3) - 0.7034186147 * (m_ ** 3) + 1.7076147010 * (s_ ** 3)

        r = round(_linear_to_srgb(r_lin) * 255)
        g = round(_linear_to_srgb(g_lin) * 255)
        b_c = round(_linear_to_srgb(b_lin) * 255)
        lum = 0.2126 * _srgb_to_linear(r) + 0.7152 * _srgb_to_linear(g) + 0.0722 * _srgb_to_linear(b_c)
        on_white = round((1.05) / (lum + 0.05), 2)
        on_black = round((lum + 0.05) / (0.004 + 0.05), 2)
        best = max(on_white, on_black)
        if best >= 4.5:
            aa_pass += 1
        if best >= 7.0:
            aaa_pass += 1
        results.append({"step": step, "contrastWhite": on_white, "contrastBlack": on_black})

    return {"aaCompliantStops": aa_pass, "aaaCompliantStops": aaa_pass, "totalStops": len(steps), "stops": results}


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "chromascale-api", "version": "1.0.0"}


@app.get("/api/palettes")
def list_palettes():
    return {"palettes": BUILTIN_PALETTES + _load_custom()}


@app.post("/api/palettes", status_code=201)
def create_palette(payload: PaletteCreateRequest):
    custom = _load_custom()
    item = {
        "id": f"custom-{uuid4().hex[:8]}",
        "name": payload.name.strip(),
        "category": payload.category.strip(),
        "hue": payload.hue,
        "chroma": payload.chroma,
        "ratio": payload.ratio,
        "basePx": payload.basePx,
        "builtin": False,
    }
    custom.append(item)
    _save_custom(custom)
    return item


@app.delete("/api/palettes/{palette_id}")
def delete_palette(palette_id: str):
    custom = _load_custom()
    remaining = [p for p in custom if p.get("id") != palette_id]
    if len(remaining) == len(custom):
        raise HTTPException(status_code=404, detail="Custom palette not found")
    _save_custom(remaining)
    return {"deleted": palette_id}


@app.post("/api/audit")
def audit(payload: AuditRequest):
    return audit_oklch_wcag(hue=payload.hue, chroma=payload.chroma)
