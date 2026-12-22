// Verifies WCAG contrast for the semantic color pairs used by the design system.
// Usage: node scripts/check-contrast.mjs
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const palette = Object.fromEntries(
  [...css.matchAll(/--color-([a-z]+-\d+|white):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
);
const hex = (name) => palette[name] ?? name;

function luminance(h) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function ratio(a, b) {
  const [l1, l2] = [luminance(hex(a)), luminance(hex(b))].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// [foreground, background, minimum ratio, usage]
const pairs = [
  ["ink-800", "mochi-50", 4.5, "body text on canvas"],
  ["ink-900", "mochi-50", 4.5, "headings on canvas"],
  ["ink-600", "mochi-50", 4.5, "muted text on canvas"],
  ["ink-600", "mochi-100", 4.5, "muted text on surface-muted"],
  ["ink-500", "white", 4.5, "subtle text on surface"],
  ["white", "sakura-700", 4.5, "primary button label"],
  ["white", "sakura-800", 4.5, "primary button hover"],
  ["sakura-800", "sakura-100", 4.5, "primary-soft badge"],
  ["matcha-800", "matcha-100", 4.5, "success badge"],
  ["matcha-700", "white", 4.5, "success text"],
  ["matcha-700", "matcha-100", 4.5, "success on success-soft (form alert)"],
  ["yuzu-900", "yuzu-200", 4.5, "promo badge"],
  ["yuzu-800", "yuzu-100", 4.5, "warning text"],
  ["fuji-800", "fuji-100", 4.5, "seasonal badge"],
  ["sora-800", "sora-100", 4.5, "info badge"],
  ["#b83a44", "white", 4.5, "danger text"],
  ["#b83a44", "#fde8e9", 4.5, "danger on danger-soft"],
  ["ink-800", "sakura-200", 4.5, "text on sakura tint"],
  ["ink-800", "matcha-200", 4.5, "text on matcha tint"],
  ["ink-800", "yuzu-300", 4.5, "announcement bar text"],
  ["matcha-900", "matcha-100", 4.5, "footer text"],
  ["sakura-800", "white", 4.5, "low-stock label"],
  ["sora-600", "mochi-50", 3, "focus ring (non-text)"],
  ["ink-400", "white", 3, "input border (non-text, WCAG 1.4.11)"],
  ["ink-400", "mochi-50", 3, "input border on canvas"],
];

let failed = 0;
for (const [fg, bg, min, usage] of pairs) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1  (min ${min})  ${fg} on ${bg} — ${usage}`);
}
process.exit(failed ? 1 : 0);
