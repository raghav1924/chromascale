"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BookmarkPlus,
  Check,
  Github,
  Mail,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  generateFluidTypeScale,
  generateOklchScale,
  type OklchStop,
} from "@/lib/colorEngine";
import { BUILTIN_PALETTES, type PalettePreset } from "@/lib/presets";
import { playRenderJoySound } from "@/lib/renderjoy/sound-engine";
import SpatialTokenPreview from "@/components/renderjet/SpatialTokenPreview";
import ContrastAreaChart from "@/components/ContrastAreaChart";
import TokenExportPanel from "@/components/TokenExportPanel";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8091";

function ChromaScaleLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="4.5" width="5" height="15" rx="2.5" fill="currentColor" fillOpacity="0.3" />
      <rect x="9.5" y="4.5" width="5" height="15" rx="2.5" fill="currentColor" fillOpacity="0.65" />
      <rect x="16.5" y="4.5" width="5" height="15" rx="2.5" fill="#2563eb" />
    </svg>
  );
}

const NAV_ITEMS = [
  { id: "palette", label: "OKLCH Scale" },
  { id: "preview", label: "Spatial Preview" },
  { id: "contrast", label: "Contrast Chart" },
  { id: "export", label: "Export" },
];

export default function ChromaScalePage() {
  const [darkMode, setDarkMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeNav, setActiveNav] = useState("palette");

  const [palettes, setPalettes] = useState<PalettePreset[]>(BUILTIN_PALETTES);
  const [selectedId, setSelectedId] = useState<string>(BUILTIN_PALETTES[0].id);
  const [hue, setHue] = useState<number>(BUILTIN_PALETTES[0].hue);
  const [chroma, setChroma] = useState<number>(BUILTIN_PALETTES[0].chroma);
  const [lightnessShift, setLightnessShift] = useState<number>(0);
  const [ratio, setRatio] = useState<number>(BUILTIN_PALETTES[0].ratio);
  const [basePx, setBasePx] = useState<number>(BUILTIN_PALETTES[0].basePx);

  const [copiedStep, setCopiedStep] = useState<number | null>(null);
  const [apiOnline, setApiOnline] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/palettes`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.palettes)) {
          setPalettes(data.palettes);
          setApiOnline(true);
        }
      })
      .catch(() => {
        if (active) setApiOnline(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentPalette = useMemo(
    () => palettes.find((p) => p.id === selectedId) || palettes[0],
    [palettes, selectedId]
  );

  const scale = useMemo(
    () => generateOklchScale({ hue, chroma, lightnessShift }),
    [hue, chroma, lightnessShift]
  );

  const typeScale = useMemo(
    () => generateFluidTypeScale({ basePx, ratio }),
    [basePx, ratio]
  );

  const stats = useMemo(() => {
    let aaCount = 0;
    let aaaCount = 0;
    for (const s of scale) {
      const best = Math.max(s.contrastOnWhite, s.contrastOnBlack);
      if (best >= 4.5) aaCount++;
      if (best >= 7.0) aaaCount++;
    }
    const primary600 = scale.find((s) => s.step === 600) || scale[6];
    return { aaCount, aaaCount, primary600 };
  }, [scale]);

  const selectPreset = (p: PalettePreset) => {
    setSelectedId(p.id);
    setHue(p.hue);
    setChroma(p.chroma);
    setRatio(p.ratio);
    setBasePx(p.basePx);
    setLightnessShift(0);
    playRenderJoySound("select", soundEnabled);
  };

  const handleCopySwatch = async (stop: OklchStop) => {
    try {
      await navigator.clipboard.writeText(stop.oklch);
      setCopiedStep(stop.step);
      playRenderJoySound("click", soundEnabled);
      setTimeout(() => setCopiedStep(null), 1300);
    } catch {
      setCopiedStep(null);
    }
  };

  const handleSavePalette = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    setSaving(true);
    const payload = {
      name: trimmed,
      category: "Custom",
      hue,
      chroma,
      ratio,
      basePx,
    };

    try {
      if (apiOnline) {
        const res = await fetch(`${API_BASE}/api/palettes`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const created = (await res.json()) as PalettePreset;
          setPalettes((prev) => [...prev, created]);
          setSelectedId(created.id);
          setNewName("");
          setSaving(false);
          playRenderJoySound("success", soundEnabled);
          return;
        }
      }
    } catch {
      // fallback
    }

    const localItem: PalettePreset = {
      ...payload,
      id: `local-${Date.now()}`,
      builtin: false,
    };
    setPalettes((prev) => [...prev, localItem]);
    setSelectedId(localItem.id);
    setNewName("");
    setSaving(false);
    playRenderJoySound("success", soundEnabled);
  };

  const handleDeletePalette = async (id: string) => {
    if (apiOnline && !id.startsWith("local-")) {
      try {
        await fetch(`${API_BASE}/api/palettes/${id}`, { method: "DELETE" });
      } catch {
        // ignore
      }
    }
    setPalettes((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) selectPreset(BUILTIN_PALETTES[0]);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950 transition-colors dark:bg-[#09090B] dark:text-zinc-50">
      {/* Planes-inspired Centered Floating Pill Navbar */}
      <div className="sticky top-0 z-40 flex justify-center px-4 pt-4 pb-2">
        <header className="flex w-full max-w-4xl items-center justify-between gap-4 rounded-full border border-zinc-200/90 bg-white/90 px-4 py-2 shadow-[0_4px_24px_rgba(0,0,0,0.04)] backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/90">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-950 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
              <ChromaScaleLogo className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight">ChromaScale</span>
          </div>

          <nav className="hidden items-center gap-1 sm:flex">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  playRenderJoySound("click", soundEnabled);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  activeNav === item.id
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                    : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiOnline ? "bg-emerald-500" : "bg-zinc-400"
                }`}
              />
              {apiOnline ? "FastAPI" : "Local"}
            </span>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              title="Toggle RenderJoy Web Audio feedback"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setDarkMode((v) => !v);
                playRenderJoySound(darkMode ? "toggleOff" : "toggleOn", soundEnabled);
              }}
              aria-label="Toggle theme"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </header>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Editorial Title Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              OKLCH Perceptual Tokens · TypeScript · RenderJoy + RenderJet
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
              OKLCH Design Token &amp; Contrast Studio
            </h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Synthesize perceptually uniform 11-step <code className="font-mono text-xs text-zinc-800 dark:text-zinc-200">oklch()</code> scales, audit WCAG 2.2 contrast, and pair fluid <code className="font-mono text-xs text-zinc-800 dark:text-zinc-200">clamp()</code> typography.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              H:{Math.round(hue)}° · C:{chroma.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={() => selectPreset(currentPalette)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Scale
            </button>
          </div>
        </div>

        {/* shadcn/ui 4-Column KPI Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span>WCAG AA Stops</span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums">
              {stats.aaCount} / 11
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Contrast ≥ 4.5:1 on white or dark
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span>WCAG AAA Stops</span>
              <Activity className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums">
              {stats.aaaCount} / 11
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Enhanced contrast ≥ 7.0:1
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span>Primary 600 Ratio</span>
              <span
                className="h-3 w-3 rounded-full border border-zinc-200"
                style={{ backgroundColor: stats.primary600.hex }}
              />
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums">
              {stats.primary600.contrastOnWhite}:1
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Badge: {stats.primary600.wcagOnWhite} on #FFFFFF
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span>Fluid Type Ratio</span>
              <Type className="h-3.5 w-3.5 text-zinc-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums">
              {ratio.toFixed(3)}×
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Base {basePx}px · 375px → 1440px
            </p>
          </div>
        </div>

        {/* 11-Step Interactive OKLCH Swatch Strip */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold">11-Step OKLCH Scale (50–950)</h2>
            </div>
            <span className="text-xs text-zinc-400">
              Click any swatch to copy <code className="font-mono">oklch()</code>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-11">
            {scale.map((stop) => (
              <button
                key={stop.step}
                type="button"
                onClick={() => handleCopySwatch(stop)}
                className="group flex flex-col overflow-hidden rounded-lg border border-zinc-200/80 text-left transition-transform hover:-translate-y-0.5 dark:border-zinc-800"
              >
                <div
                  style={{ backgroundColor: stop.hex, color: stop.recommendedText }}
                  className="flex h-16 w-full items-end justify-between p-2"
                >
                  <span className="font-mono text-[11px] font-semibold">{stop.step}</span>
                  {copiedStep === stop.step && <Check className="h-3.5 w-3.5" />}
                </div>
                <div className="w-full bg-white p-1.5 dark:bg-zinc-950">
                  <div className="font-mono text-[10px] font-medium text-zinc-900 dark:text-zinc-100">
                    {stop.hex}
                  </div>
                  <div className="font-mono text-[9px] text-zinc-400">
                    {stop.contrastOnWhite}:1
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Main Studio Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Controls (4 cols) */}
          <div className="space-y-6 lg:col-span-4">
            {/* Presets */}
            <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <h2 className="text-sm font-semibold">System Presets</h2>
                </div>
                <span className="font-mono text-xs text-zinc-400">{palettes.length} themes</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {palettes.map((p) => {
                  const active = p.id === selectedId;
                  return (
                    <div
                      key={p.id}
                      onClick={() => selectPreset(p)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === "Enter" && selectPreset(p)}
                      className={`group relative cursor-pointer rounded-lg border p-2.5 transition-all ${
                        active
                          ? "border-zinc-950 bg-zinc-950 text-white shadow-xs dark:border-white dark:bg-white dark:text-zinc-950"
                          : "border-zinc-200 bg-zinc-50/70 text-zinc-900 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold">{p.name}</span>
                        {!p.builtin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePalette(p.id);
                            }}
                            className="opacity-70 hover:text-rose-500 hover:opacity-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <div
                        className={`mt-1 flex items-center justify-between font-mono text-[10px] ${
                          active ? "text-zinc-300 dark:text-zinc-600" : "text-zinc-500 dark:text-zinc-400"
                        }`}
                      >
                        <span className="truncate">{p.category}</span>
                        <span>H:{p.hue}°</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSavePalette} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Save custom theme..."
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <button
                  type="submit"
                  disabled={saving || !newName.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Save
                </button>
              </form>
            </div>

            {/* OKLCH & Fluid Type Tuners */}
            <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="mb-4 flex items-center gap-2">
                <Sliders className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
                <h2 className="text-sm font-semibold">OKLCH &amp; Type Controls</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-zinc-600 dark:text-zinc-300">Hue (H)</span>
                    <span className="font-mono font-semibold">{hue}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={1}
                    value={hue}
                    onChange={(e) => setHue(Number(e.target.value))}
                    className="token-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-zinc-600 dark:text-zinc-300">Peak Chroma (C)</span>
                    <span className="font-mono font-semibold">{chroma.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.32}
                    step={0.005}
                    value={chroma}
                    onChange={(e) => setChroma(Number(e.target.value))}
                    className="token-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-zinc-600 dark:text-zinc-300">Lightness Shift (ΔL)</span>
                    <span className="font-mono font-semibold">
                      {lightnessShift >= 0 ? `+${lightnessShift.toFixed(2)}` : lightnessShift.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-0.1}
                    max={0.1}
                    step={0.01}
                    value={lightnessShift}
                    onChange={(e) => setLightnessShift(Number(e.target.value))}
                    className="token-slider w-full"
                  />
                </div>

                <div className="border-t border-zinc-100 pt-3 dark:border-zinc-800">
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-zinc-600 dark:text-zinc-300">Type Scale Ratio</span>
                    <span className="font-mono font-semibold">{ratio.toFixed(3)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1.125}
                    max={1.414}
                    step={0.005}
                    value={ratio}
                    onChange={(e) => setRatio(Number(e.target.value))}
                    className="token-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-zinc-600 dark:text-zinc-300">Base Body Size</span>
                    <span className="font-mono font-semibold">{basePx}px</span>
                  </div>
                  <input
                    type="range"
                    min={14}
                    max={20}
                    step={1}
                    value={basePx}
                    onChange={(e) => setBasePx(Number(e.target.value))}
                    className="token-slider w-full"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Workspace (8 cols) */}
          <div className="space-y-6 lg:col-span-8">
            {/* RenderJet Spatial Token Preview */}
            <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Spatial Dual-Surface Preview (RenderJet)</h2>
                <span className="font-mono text-xs text-zinc-400">Light + Dark Parity</span>
              </div>
              <SpatialTokenPreview
                scale={scale}
                typeScale={typeScale}
                paletteName={currentPalette.name}
                onInteract={() => playRenderJoySound("click", soundEnabled)}
              />
            </div>

            {/* Contrast Area Chart + Fluid Typography */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold">WCAG 2.2 Contrast Area Chart</h2>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                    AA ≥ 4.5:1
                  </span>
                </div>
                <ContrastAreaChart scale={scale} />
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Fluid Typography Scale</h2>
                  <span className="font-mono text-[11px] text-zinc-400">clamp()</span>
                </div>
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {typeScale.slice().reverse().map((t) => (
                    <div key={t.token} className="flex items-center justify-between py-2">
                      <div>
                        <span className="font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                          {t.token}
                        </span>
                        <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">
                          {t.label}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                        {t.minPx}px → {t.maxPx}px
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Production Token Export */}
            <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Production Token Export</h2>
                <span className="font-mono text-xs text-zinc-400">
                  {currentPalette.name} · 11 stops + 7 type tokens
                </span>
              </div>
              <TokenExportPanel
                name={currentPalette.name}
                scale={scale}
                typeScale={typeScale}
                onCopySound={() => playRenderJoySound("success", soundEnabled)}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Planes-style Halftone / Metallic Giant Wordmark Footer */}
      <footer className="mt-14 border-t border-zinc-200 bg-white pt-14 dark:border-zinc-800 dark:bg-[#09090B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-8 pb-12 md:grid-cols-6">
            <div className="col-span-2 space-y-3">
              <div className="flex items-center gap-2">
                <ChromaScaleLogo className="h-5 w-5" />
                <span className="text-sm font-semibold tracking-tight">ChromaScale</span>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                Perceptual <code className="font-mono text-zinc-700 dark:text-zinc-300">oklch()</code> color scales, WCAG 2.2 contrast auditing, and fluid <code className="font-mono text-zinc-700 dark:text-zinc-300">clamp()</code> typography for Next.js &amp; shadcn/ui.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">Color Engine</h4>
              <ul className="mt-3 space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li>OKLCH → sRGB</li>
                <li>11-Step Scale</li>
                <li>WCAG 2.2 Audit</li>
                <li>Light/Dark Parity</li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">Typography</h4>
              <ul className="mt-3 space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li>Modular Ratio</li>
                <li>Fluid clamp()</li>
                <li>Line-Height Pairs</li>
                <li>Viewport Bounds</li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">Ecosystem</h4>
              <ul className="mt-3 space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li>Tailwind v4</li>
                <li>shadcn/ui Tokens</li>
                <li>RenderJoy Audio</li>
                <li>RenderJet Spatial</li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">Project</h4>
              <ul className="mt-3 space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li>FastAPI Backend</li>
                <li>TypeScript Strict</li>
                <li>MIT License</li>
                <li>Open Source</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200/80 py-6 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <span>© 2026 ChromaScale. Built by Jatin Sharma.</span>
            <div className="flex items-center gap-4">
              <a
                href="https://github.com/raghav1924/chromascale"
                target="_blank"
                rel="noreferrer"
                className="hover:text-zinc-950 dark:hover:text-white"
                aria-label="GitHub"
              >
                <Github className="h-4 w-4" />
              </a>
              <a
                href="https://jatinsh.netlify.app/"
                target="_blank"
                rel="noreferrer"
                className="hover:text-zinc-950 dark:hover:text-white"
                aria-label="Contact"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Sculptural Metallic Giant Wordmark (Planes style) */}
        <div className="relative w-full overflow-hidden pt-4">
          <svg
            viewBox="0 0 1200 170"
            className="block w-full select-none"
            aria-label="CHROMASCALE"
          >
            <defs>
              <linearGradient id="chromaMetallic" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#18181b" />
                <stop offset="18%" stopColor="#a1a1aa" />
                <stop offset="32%" stopColor="#09090b" />
                <stop offset="50%" stopColor="#e4e4e7" />
                <stop offset="68%" stopColor="#18181b" />
                <stop offset="85%" stopColor="#a1a1aa" />
                <stop offset="100%" stopColor="#09090b" />
              </linearGradient>
              <linearGradient id="chromaFade" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="white" stopOpacity="1" />
                <stop offset="72%" stopColor="white" stopOpacity="0.88" />
                <stop offset="100%" stopColor="white" stopOpacity="0.06" />
              </linearGradient>
              <mask id="chromaMask">
                <rect width="1200" height="170" fill="url(#chromaFade)" />
              </mask>
            </defs>
            <g mask="url(#chromaMask)">
              <text
                x="600"
                y="150"
                textAnchor="middle"
                fill="url(#chromaMetallic)"
                fontSize="148"
                fontWeight="900"
                letterSpacing="-6"
                fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              >
                CHROMASCALE
              </text>
            </g>
          </svg>
        </div>
      </footer>
    </div>
  );
}
