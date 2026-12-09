/**
 * ChromaScale Color & Typography Engine (TypeScript)
 * Implements OKLCH -> OKLab -> Linear sRGB conversion, gamut clamping,
 * WCAG 2.2 contrast ratios, fluid clamp() type scales, and multi-target token export.
 */

export interface OklchStop {
  step: number;
  l: number;
  c: number;
  h: number;
  oklch: string;
  hex: string;
  contrastOnWhite: number;
  contrastOnBlack: number;
  wcagOnWhite: "AAA" | "AA" | "AA Large" | "Fail";
  wcagOnBlack: "AAA" | "AA" | "AA Large" | "Fail";
  recommendedText: "#ffffff" | "#09090b";
}

export interface TypeStep {
  token: string;
  label: string;
  minPx: number;
  maxPx: number;
  clampCss: string;
  lineHeight: number;
}

const SCALE_STEPS = [
  { step: 50, l: 0.975, cFactor: 0.16 },
  { step: 100, l: 0.945, cFactor: 0.30 },
  { step: 200, l: 0.885, cFactor: 0.50 },
  { step: 300, l: 0.805, cFactor: 0.72 },
  { step: 400, l: 0.705, cFactor: 0.90 },
  { step: 500, l: 0.605, cFactor: 1.00 },
  { step: 600, l: 0.525, cFactor: 0.98 },
  { step: 700, l: 0.445, cFactor: 0.88 },
  { step: 800, l: 0.365, cFactor: 0.72 },
  { step: 900, l: 0.285, cFactor: 0.54 },
  { step: 950, l: 0.205, cFactor: 0.38 },
];

function linearToSrgb(val: number): number {
  const clamped = Math.max(0, Math.min(1, val));
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

function srgbToLinear(c255: number): number {
  const v = c255 / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function oklchToRgb(l: number, c: number, hDeg: number): [number, number, number] {
  const hRad = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const rLin = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const gLin = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bLin = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  return [
    Math.round(linearToSrgb(rLin) * 255),
    Math.round(linearToSrgb(gLin) * 255),
    Math.round(linearToSrgb(bLin) * 255),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(lum1: number, lum2: number): number {
  const hi = Math.max(lum1, lum2);
  const lo = Math.min(lum1, lum2);
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
}

export function wcagBadge(ratio: number): "AAA" | "AA" | "AA Large" | "Fail" {
  if (ratio >= 7.0) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3.0) return "AA Large";
  return "Fail";
}

export function generateOklchScale({
  hue = 258,
  chroma = 0.21,
  lightnessShift = 0,
}: {
  hue?: number;
  chroma?: number;
  lightnessShift?: number;
} = {}): OklchStop[] {
  const h = ((hue % 360) + 360) % 360;
  const baseC = Math.max(0, Math.min(0.37, chroma));
  const whiteLum = 1.0;
  const blackLum = relativeLuminance(9, 9, 11); // #09090b

  return SCALE_STEPS.map(({ step, l, cFactor }) => {
    const adjL = Math.max(0.12, Math.min(0.99, l + lightnessShift));
    const adjC = Number((baseC * cFactor).toFixed(3));
    const [r, g, b] = oklchToRgb(adjL, adjC, h);
    const hex = rgbToHex(r, g, b);
    const lum = relativeLuminance(r, g, b);

    const onWhite = contrastRatio(whiteLum, lum);
    const onBlack = contrastRatio(lum, blackLum);

    return {
      step,
      l: Number(adjL.toFixed(3)),
      c: adjC,
      h: Math.round(h),
      oklch: `oklch(${adjL.toFixed(3)} ${adjC.toFixed(3)} ${Math.round(h)})`,
      hex,
      contrastOnWhite: onWhite,
      contrastOnBlack: onBlack,
      wcagOnWhite: wcagBadge(onWhite),
      wcagOnBlack: wcagBadge(onBlack),
      recommendedText: onWhite >= onBlack ? "#ffffff" : "#09090b",
    };
  });
}

export function generateFluidTypeScale({
  basePx = 16,
  ratio = 1.25,
  minViewport = 375,
  maxViewport = 1440,
}: {
  basePx?: number;
  ratio?: number;
  minViewport?: number;
  maxViewport?: number;
} = {}): TypeStep[] {
  const definitions = [
    { token: "text-xs", label: "Caption / Meta", exp: -1.5, lh: 1.4 },
    { token: "text-sm", label: "UI Label", exp: -0.75, lh: 1.45 },
    { token: "text-base", label: "Body Copy", exp: 0, lh: 1.6 },
    { token: "text-lg", label: "Lead / Card Title", exp: 1, lh: 1.45 },
    { token: "text-xl", label: "Section Heading", exp: 2, lh: 1.3 },
    { token: "text-2xl", label: "Page Title", exp: 3, lh: 1.2 },
    { token: "text-3xl", label: "Display Hero", exp: 4, lh: 1.1 },
  ];

  const minRatio = Math.max(1.08, ratio - 0.08);
  return definitions.map((d) => {
    const rawMin = basePx * Math.pow(minRatio, d.exp);
    const rawMax = basePx * Math.pow(ratio, d.exp);
    const minPx = Number(Math.min(rawMin, rawMax).toFixed(1));
    const maxPx = Number(Math.max(rawMin, rawMax).toFixed(1));
    const slope = ((maxPx - minPx) / (maxViewport - minViewport)) * 100;
    const intercept = minPx - (slope * minViewport) / 100;
    const minRem = (minPx / 16).toFixed(3);
    const maxRem = (maxPx / 16).toFixed(3);
    const intRem = (intercept / 16).toFixed(3);
    const clampCss = `clamp(${minRem}rem, ${intRem}rem + ${slope.toFixed(2)}vw, ${maxRem}rem)`;

    return {
      token: d.token,
      label: d.label,
      minPx,
      maxPx,
      clampCss,
      lineHeight: d.lh,
    };
  });
}

export type ExportFormat = "tailwind" | "shadcn" | "w3c" | "typescript";

export function exportTokens({
  format,
  name,
  scale,
  typeScale,
}: {
  format: ExportFormat;
  name: string;
  scale: OklchStop[];
  typeScale: TypeStep[];
}): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  if (format === "tailwind") {
    const colorLines = scale
      .map((s) => `  --color-${slug}-${s.step}: ${s.oklch}; /* ${s.hex} */`)
      .join("\n");
    const typeLines = typeScale
      .map((t) => `  --${t.token}: ${t.clampCss};`)
      .join("\n");
    return `/* ChromaScale Tailwind v4 @theme — ${name} */\n@theme {\n${colorLines}\n\n${typeLines}\n}`;
  }

  if (format === "shadcn") {
    const s600 = scale.find((s) => s.step === 600) || scale[6];
    const s500 = scale.find((s) => s.step === 500) || scale[5];
    const s100 = scale.find((s) => s.step === 100) || scale[1];
    const s950 = scale.find((s) => s.step === 950) || scale[10];
    return `/* shadcn/ui Semantic Tokens — ${name} */\n:root {\n  --primary: ${s600.oklch};\n  --primary-foreground: ${s600.recommendedText === "#ffffff" ? "oklch(0.985 0 0)" : "oklch(0.145 0 0)"};\n  --accent: ${s100.oklch};\n  --accent-foreground: ${s950.oklch};\n  --ring: ${s500.oklch};\n}\n\n.dark {\n  --primary: ${s500.oklch};\n  --primary-foreground: ${s500.recommendedText === "#ffffff" ? "oklch(0.985 0 0)" : "oklch(0.145 0 0)"};\n  --ring: ${s500.oklch};\n}`;
  }

  if (format === "w3c") {
    const colors: Record<string, { $value: string; $type: string }> = {};
    for (const s of scale) {
      colors[String(s.step)] = { $value: s.oklch, $type: "color" };
    }
    return JSON.stringify({ [slug]: { color: colors } }, null, 2);
  }

  // typescript
  const entries = scale
    .map((s) => `  ${s.step}: "${s.oklch}", // ${s.hex} (WCAG white: ${s.contrastOnWhite}:1)`)
    .join("\n");
  return `export const ${slug.replace(/-/g, "_")}Scale = {\n${entries}\n} as const;\n`;
}
