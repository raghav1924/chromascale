export interface PalettePreset {
  id: string;
  name: string;
  category: string;
  hue: number;
  chroma: number;
  ratio: number;
  basePx: number;
  builtin?: boolean;
}

export const BUILTIN_PALETTES: PalettePreset[] = [
  {
    id: "cobalt-saas",
    name: "Cobalt SaaS",
    category: "Enterprise UI",
    hue: 258,
    chroma: 0.21,
    ratio: 1.25,
    basePx: 16,
    builtin: true,
  },
  {
    id: "emerald-fintech",
    name: "Emerald Fintech",
    category: "Banking & Pay",
    hue: 158,
    chroma: 0.17,
    ratio: 1.2,
    basePx: 16,
    builtin: true,
  },
  {
    id: "violet-ai",
    name: "Violet AI",
    category: "Agentic Studio",
    hue: 288,
    chroma: 0.22,
    ratio: 1.25,
    basePx: 16,
    builtin: true,
  },
  {
    id: "rose-commerce",
    name: "Rose Commerce",
    category: "Consumer Brand",
    hue: 14,
    chroma: 0.2,
    ratio: 1.333,
    basePx: 16,
    builtin: true,
  },
  {
    id: "amber-editorial",
    name: "Amber Editorial",
    category: "Publishing",
    hue: 68,
    chroma: 0.16,
    ratio: 1.25,
    basePx: 17,
    builtin: true,
  },
  {
    id: "slate-mono",
    name: "Slate Neutral",
    category: "shadcn Base",
    hue: 250,
    chroma: 0.02,
    ratio: 1.2,
    basePx: 16,
    builtin: true,
  },
];
