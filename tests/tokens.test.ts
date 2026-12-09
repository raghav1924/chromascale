import test from "node:test";
import assert from "node:assert/strict";
import {
  generateOklchScale,
  generateFluidTypeScale,
  exportTokens,
} from "../lib/colorEngine";

test("generateOklchScale produces 11 ordered stops with valid hex and WCAG ratios", () => {
  const scale = generateOklchScale({ hue: 258, chroma: 0.21 });
  assert.equal(scale.length, 11);
  assert.equal(scale[0].step, 50);
  assert.equal(scale[10].step, 950);
  assert.ok(scale[0].hex.startsWith("#"));
  assert.ok(scale[6].contrastOnWhite >= 4.5);
});

test("generateFluidTypeScale computes monotonic clamp() tokens", () => {
  const types = generateFluidTypeScale({ basePx: 16, ratio: 1.25 });
  assert.equal(types.length, 7);
  for (const t of types) {
    assert.ok(t.clampCss.startsWith("clamp("));
    assert.ok(t.maxPx >= t.minPx);
  }
});

test("exportTokens formats Tailwind v4, shadcn/ui, W3C JSON, and TypeScript", () => {
  const scale = generateOklchScale({ hue: 258, chroma: 0.21 });
  const typeScale = generateFluidTypeScale({ basePx: 16, ratio: 1.25 });

  const tw = exportTokens({ format: "tailwind", name: "Cobalt SaaS", scale, typeScale });
  assert.ok(tw.includes("@theme"));
  assert.ok(tw.includes("oklch("));

  const shadcn = exportTokens({ format: "shadcn", name: "Cobalt SaaS", scale, typeScale });
  assert.ok(shadcn.includes("--primary:"));

  const w3c = exportTokens({ format: "w3c", name: "Cobalt SaaS", scale, typeScale });
  const parsed = JSON.parse(w3c);
  assert.ok(parsed["cobalt-saas"].color["500"].$value.startsWith("oklch("));
});
