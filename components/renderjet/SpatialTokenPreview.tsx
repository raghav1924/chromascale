"use client";

import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Sparkles } from "lucide-react";
import type { OklchStop, TypeStep } from "@/lib/colorEngine";

interface SpatialTokenPreviewProps {
  scale: OklchStop[];
  typeScale: TypeStep[];
  paletteName: string;
  onInteract?: () => void;
}

/**
 * Adapted from RenderJet (renderjet-ui) spatial card physics.
 * Renders a pointer-reactive 3D preview of live OKLCH & Fluid Typography tokens
 * across Light and Dark surfaces simultaneously.
 */
export default function SpatialTokenPreview({
  scale,
  typeScale,
  paletteName,
  onInteract,
}: SpatialTokenPreviewProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const s50 = scale.find((s) => s.step === 50) || scale[0];
  const s100 = scale.find((s) => s.step === 100) || scale[1];
  const s500 = scale.find((s) => s.step === 500) || scale[5];
  const s600 = scale.find((s) => s.step === 600) || scale[6];
  const s900 = scale.find((s) => s.step === 900) || scale[9];

  const headingType = typeScale.find((t) => t.token === "text-xl") || typeScale[4];
  const bodyType = typeScale.find((t) => t.token === "text-sm") || typeScale[1];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 [perspective:1000px]">
      {/* Light Surface Card */}
      <div
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width - 0.5;
          const py = (e.clientY - rect.top) / rect.height - 0.5;
          setTilt({ rx: -py * 8, ry: px * 8 });
        }}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: tilt.rx === 0 && tilt.ry === 0 ? "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)" : "transform 60ms linear",
        }}
        className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <span
            style={{ backgroundColor: s100.hex, color: s900.hex }}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          >
            <Sparkles className="h-3 w-3" />
            Light Surface · {paletteName}
          </span>
          <span className="font-mono text-[10px] text-zinc-400">
            WCAG {s600.contrastOnWhite}:1
          </span>
        </div>

        <h3
          style={{ fontSize: `${headingType.maxPx}px`, lineHeight: headingType.lineHeight }}
          className="mt-3 font-semibold tracking-tight text-zinc-950"
        >
          Design Tokens in Sync
        </h3>
        <p
          style={{ fontSize: `${bodyType.maxPx}px`, lineHeight: bodyType.lineHeight }}
          className="mt-1.5 text-zinc-600"
        >
          Perceptually uniform OKLCH lightness paired with fluid <code className="font-mono text-xs">clamp()</code> typography.
        </p>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onInteract}
            style={{ backgroundColor: s600.hex, color: s600.recommendedText }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium shadow-xs transition-transform active:scale-95"
          >
            Primary Action
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          <span
            style={{ borderColor: s100.hex, backgroundColor: s50.hex, color: s900.hex }}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-medium"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {s600.wcagOnWhite}
          </span>
        </div>
      </div>

      {/* Dark Surface Card */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 text-zinc-50 shadow-sm">
        <div className="flex items-center justify-between">
          <span
            style={{ backgroundColor: s900.hex, color: s100.hex }}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          >
            <Sparkles className="h-3 w-3" />
            Dark Surface · {paletteName}
          </span>
          <span className="font-mono text-[10px] text-zinc-400">
            WCAG {s500.contrastOnBlack}:1
          </span>
        </div>

        <h3
          style={{ fontSize: `${headingType.maxPx}px`, lineHeight: headingType.lineHeight }}
          className="mt-3 font-semibold tracking-tight text-white"
        >
          Dark Mode Parity
        </h3>
        <p
          style={{ fontSize: `${bodyType.maxPx}px`, lineHeight: bodyType.lineHeight }}
          className="mt-1.5 text-zinc-400"
        >
          Step <code className="font-mono text-xs text-zinc-200">500</code> maintains crisp readability against <code className="font-mono text-xs text-zinc-200">#09090B</code> surfaces.
        </p>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onInteract}
            style={{ backgroundColor: s500.hex, color: s500.recommendedText }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium shadow-xs transition-transform active:scale-95"
          >
            Dark Primary
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 font-mono text-xs text-zinc-300">
            {s500.hex}
          </span>
        </div>
      </div>
    </div>
  );
}
