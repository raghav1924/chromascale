"use client";

import { useMemo, useState } from "react";
import type { OklchStop } from "@/lib/colorEngine";

interface ContrastAreaChartProps {
  scale: OklchStop[];
}

export default function ContrastAreaChart({ scale }: ContrastAreaChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chart = useMemo(() => {
    const width = 640;
    const height = 225;
    const padL = 36;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;

    const maxRatio = 21;
    const toX = (idx: number) => padL + (idx / Math.max(1, scale.length - 1)) * innerW;
    const toY = (ratio: number) => padT + ((maxRatio - Math.min(maxRatio, ratio)) / maxRatio) * innerH;

    const whitePoints = scale
      .map((s, i) => `${toX(i).toFixed(1)},${toY(s.contrastOnWhite).toFixed(1)}`)
      .join(" ");

    const blackPoints = scale
      .map((s, i) => `${toX(i).toFixed(1)},${toY(s.contrastOnBlack).toFixed(1)}`)
      .join(" ");

    const baselineY = toY(0);
    const whiteArea = `M ${toX(0).toFixed(1)},${baselineY.toFixed(1)} L ${whitePoints} L ${toX(
      scale.length - 1
    ).toFixed(1)},${baselineY.toFixed(1)} Z`;

    const yTicks = [0, 4.5, 7, 14, 21].map((v) => ({
      val: v === 4.5 ? "4.5" : String(v),
      y: toY(v),
      isAa: v === 4.5,
    }));

    return {
      width,
      height,
      padL,
      padT,
      innerW,
      innerH,
      whitePoints,
      blackPoints,
      whiteArea,
      yTicks,
      toX,
      toY,
    };
  }, [scale]);

  const hovered = hoverIdx !== null && scale[hoverIdx] ? scale[hoverIdx] : null;
  const accentHex = scale[5]?.hex || "#2563eb";

  return (
    <div className="relative w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-zinc-900 dark:text-zinc-100">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accentHex }} />
            Contrast vs White
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-zinc-500 dark:text-zinc-400">
            <span className="h-0.5 w-3 border-t border-dashed border-emerald-500" />
            Contrast vs Obsidian
          </span>
        </div>

        {hovered ? (
          <div className="flex items-center gap-3 rounded-md border border-zinc-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-zinc-900 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
            <span>Step {hovered.step}</span>
            <span style={{ color: accentHex }}>W: {hovered.contrastOnWhite}:1</span>
            <span className="text-emerald-600 dark:text-emerald-400">
              B: {hovered.contrastOnBlack}:1
            </span>
          </div>
        ) : (
          <span className="font-mono text-[11px] text-zinc-400">
            Hover stops 50–950
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        className="h-52 w-full select-none"
        role="img"
        aria-label="WCAG 2.2 contrast area chart across OKLCH scale"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * chart.width;
          const ratio = Math.max(0, Math.min(1, (relX - chart.padL) / chart.innerW));
          setHoverIdx(Math.round(ratio * (scale.length - 1)));
        }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="contrastAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={accentHex} stopOpacity="0.28" />
            <stop offset="95%" stopColor={accentHex} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {chart.yTicks.map((t) => (
          <g key={t.val}>
            <line
              x1={chart.padL}
              y1={t.y}
              x2={chart.padL + chart.innerW}
              y2={t.y}
              stroke={t.isAa ? "#10b981" : "currentColor"}
              strokeOpacity={t.isAa ? 0.55 : 1}
              className={t.isAa ? "" : "text-zinc-200 dark:text-zinc-800"}
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <text
              x={chart.padL - 8}
              y={t.y + 3}
              textAnchor="end"
              fill={t.isAa ? "#10b981" : "currentColor"}
              className={t.isAa ? "" : "text-zinc-400 dark:text-zinc-500"}
              fontSize="10"
              fontFamily="monospace"
            >
              {t.val}
            </text>
          </g>
        ))}

        {scale.map((s, idx) => (
          <text
            key={s.step}
            x={chart.toX(idx)}
            y={chart.height - 6}
            textAnchor="middle"
            fill="currentColor"
            className="text-zinc-400 dark:text-zinc-500"
            fontSize="10"
            fontFamily="monospace"
          >
            {s.step}
          </text>
        ))}

        <path d={chart.whiteArea} fill="url(#contrastAreaGrad)" />

        <polyline
          fill="none"
          stroke="#10b981"
          strokeOpacity="0.75"
          strokeWidth="1.6"
          strokeDasharray="4 3"
          points={chart.blackPoints}
        />

        <polyline
          fill="none"
          stroke={accentHex}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={chart.whitePoints}
        />

        {hovered && hoverIdx !== null && (
          <g>
            <line
              x1={chart.toX(hoverIdx)}
              y1={chart.padT}
              x2={chart.toX(hoverIdx)}
              y2={chart.padT + chart.innerH}
              stroke="currentColor"
              className="text-zinc-300 dark:text-zinc-700"
              strokeWidth="1"
            />
            <circle
              cx={chart.toX(hoverIdx)}
              cy={chart.toY(hovered.contrastOnWhite)}
              r="4.5"
              fill={accentHex}
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
