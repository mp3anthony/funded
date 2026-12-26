// Guard for the R01 (#388) design tokens: fonts, radii and motion.
// Reads source files only; no imports from the app.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("..", import.meta.url));

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx|css)$/.test(name) && !/\.test\./.test(name)) out.push(full);
  }
  return out;
}

const files = walk(SRC).map((full) => ({
  rel: relative(SRC, full).split("\\").join("/"),
  text: readFileSync(full, "utf8"),
}));

function offenders(pattern) {
  return files.filter((f) => pattern.test(f.text)).map((f) => f.rel);
}

test("no monospace font left", () => {
  assert.deepEqual(offenders(/font-mono|JetBrains/), []);
});

test("old motion tokens are gone", () => {
  assert.deepEqual(offenders(/--ease-standard|--duration-(fast|base|slow)\b/), []);
});

test("no lime hover fills (press feedback uses :active)", () => {
  assert.deepEqual(offenders(/(hover|focus|group-hover):bg-(primary|secondary)/), []);
});

test("Syne (font-heading) is only used on page headers", () => {
  const allowed = new Set([
    "components/PageHeader.tsx",
    "components/OnboardingWelcome.tsx",
    "components/OnboardingHub.tsx",
    "components/AuthScreen.tsx",
    "app/getting-started/getting-started-client.tsx",
    "app/globals.css",
    "app/layout.tsx",
  ]);
  const bad = offenders(/font-heading/).filter((rel) => !allowed.has(rel));
  assert.deepEqual(bad, []);
});

test("globals.css defines the new tokens and no forced 2px radius", () => {
  const css = files.find((f) => f.rel === "app/globals.css").text;
  for (const token of [
    "--radius-card",
    "--radius-sheet",
    "--radius-input",
    "--duration-quick",
    "--duration-feedback",
    "--duration-structural",
    "--ease-enter",
    "--ease-exit",
  ]) {
    assert.ok(css.includes(token + ":"), `missing ${token}`);
  }
  assert.ok(!/border-radius:\s*2px\s*!important/.test(css));
});

test("coloured text uses the text-safe ink utilities (light-theme contrast, R35)", () => {
  // text-primary/accent/success/destructive are ~2.5-3.3:1 on light surfaces.
  assert.deepEqual(
    offenders(/(?<![\w-])(?:[a-z-]+:)*text-(primary|accent|success|destructive)(?![-\w/])/),
    [],
  );
});

/* ── Colour and contrast (#569) ─────────────── */

const globals = files.find((f) => f.rel === "app/globals.css").text.replace(/\r\n/g, "\n");

/** The declarations of the rule that starts with this selector line: { "--color-x": "#hex", "color-scheme": "dark" }. */
function block(opening) {
  const start = globals.indexOf(opening);
  assert.ok(start >= 0, `missing block ${opening}`);
  const body = globals.slice(start + opening.length, globals.indexOf("}", start + opening.length));
  const out = {};
  for (const m of body.matchAll(/^\s*(--color-[\w-]+|color-scheme):\s*([^;]+);/gm)) out[m[1]] = m[2].trim();
  return out;
}

const root = block(":root {");
const dark = block(".dark,\n[data-theme='dark'] {");
const light = block(".light,\n[data-theme='light'] {");
const lightAuto = block(":root:not(.dark):not([data-theme='dark']) {");

function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ["background", "surface", "surface-raised", "surface-elevated"];
const TEXT = ["foreground", "muted", "subtle", "primary-ink", "accent-ink", "success-ink", "destructive-ink"];
const DATA = ["data-sky", "data-pink", "data-violet", "data-teal", "data-rose", "data-slate"];

for (const [theme, tokens] of [["dark", root], ["light", { ...root, ...light }]]) {
  test(`${theme}: text and ink colours reach 4.5:1 on every surface`, () => {
    for (const text of TEXT) {
      for (const surface of SURFACES) {
        const ratio = contrast(tokens[`--color-${text}`], tokens[`--color-${surface}`]);
        assert.ok(ratio >= 4.5, `${text} on ${surface}: ${ratio.toFixed(2)}`);
      }
    }
  });

  test(`${theme}: data colours reach 3:1 on the page and card`, () => {
    for (const data of DATA) {
      for (const surface of ["background", "surface"]) {
        const ratio = contrast(tokens[`--color-${data}`], tokens[`--color-${surface}`]);
        assert.ok(ratio >= 3, `${data} on ${surface}: ${ratio.toFixed(2)}`);
      }
    }
  });
}

test("both light blocks match, and .dark matches :root for every token it repeats", () => {
  assert.deepEqual(lightAuto, light);
  for (const [name, value] of Object.entries(dark)) assert.equal(value, root[name], name);
});

test("color-scheme is set in all four theme blocks", () => {
  assert.equal(root["color-scheme"], "dark");
  assert.equal(dark["color-scheme"], "dark");
  assert.equal(light["color-scheme"], "light");
  assert.equal(lightAuto["color-scheme"], "light");
});

test("the focus outline uses the ink lime, and no focus ring or border uses plain lime", () => {
  assert.match(globals, /:focus-visible \{\s*outline: 2px solid var\(--color-primary-ink\);/);
  assert.deepEqual(offenders(/focus(-visible)?:(ring|border)-primary(?![-\w])/), []);
});

test("no secondary colour, dark: variant or raw palette class", () => {
  assert.deepEqual(offenders(/--color-secondary|(?<![\w-])(?:text|bg|border|ring|from|to|stroke|fill)-secondary/), []);
  const code = files.filter((f) => /\.tsx?$/.test(f.rel));
  assert.deepEqual(code.filter((f) => /(?<![\w-])dark:[\w[-]/.test(f.text)).map((f) => f.rel), []);
  assert.deepEqual(offenders(/-(gray|rose|emerald|amber|indigo|cyan|yellow|purple|pink)-\d{2,3}/), []);
});

test("progress bars use the ink fills, so they reach 3:1 in light", () => {
  const text = (rel) => files.find((f) => f.rel === rel).text;
  assert.doesNotMatch(text("context/AppContext.tsx"), /barColor:\s*"bg-(primary|accent)"/);
  assert.doesNotMatch(text("components/SuggestSplitSheet.tsx"), /h-full rounded-full bg-primary(?![-\w])/);
  assert.doesNotMatch(text("components/DashboardStats.tsx"), /barColour = [^\n]*"bg-primary"/);
});

test("only fields draw their own focus ring; everything else uses the global outline", () => {
  assert.deepEqual(offenders(/focus:ring-/).filter((rel) => rel !== "components/ui/fieldClasses.ts"), []);
});

test("status and filter dots use the ink lime", () => {
  const text = (rel) => files.find((f) => f.rel === rel).text;
  assert.doesNotMatch(text("app/page-client.tsx"), /className: "bg-primary"/);
  assert.doesNotMatch(text("app/bills/bills-client.tsx"), /rounded-full bg-primary"/);
  assert.doesNotMatch(text("app/funds/funds-client.tsx"), /rounded-full bg-primary"/);
});

/* ── Motion (#569) ─────────────── */

const source = (rel) => files.find((f) => f.rel === rel).text;

test("Reduce Motion fades spinners instead of turning them", () => {
  assert.match(
    globals,
    /@media \(prefers-reduced-motion: reduce\) \{\s*\.animate-spin \{\s*animation: spinner-fade 1200ms ease-in-out infinite alternate;/,
  );
  assert.match(globals, /@keyframes spinner-fade \{/);
});

test("no shake, and no spinner is switched off under Reduce Motion", () => {
  assert.deepEqual(offenders(/animate-shake/), []);
  assert.deepEqual(
    offenders(/animate-spin[^"'`\n]*motion-reduce:animate-none|motion-reduce:animate-none[^"'`\n]*animate-spin/),
    [],
  );
});

test("count-up shows the final number under Reduce Motion", () => {
  const hook = source("hooks/useCountUp.ts");
  assert.match(hook, /const reduced = useReducedMotion\(\);/);
  assert.match(hook, /return reduced \? target : displayValue;/);
});

test("the ring, goal bar and goal group do not glide under Reduce Motion", () => {
  for (const [rel, glide] of [
    ["components/ui/ProgressRing.tsx", "transition-[stroke-dashoffset]"],
    ["components/GoalDetailSheet.tsx", "transition-[width]"],
    ["app/funds/funds-client.tsx", "transition-[grid-template-rows]"],
  ]) {
    const lines = source(rel).split("\n").filter((line) => line.includes(glide));
    assert.ok(lines.length > 0, `${rel}: missing ${glide}`);
    for (const line of lines) assert.ok(line.includes("motion-reduce:transition-none"), rel);
  }
});

test("the toast uses a motion token", () => {
  assert.doesNotMatch(source("components/ui/Toast.tsx"), /duration-200/);
});

test("no long dashes in text people see (old patch notes aside)", () => {
  // Drop comments but keep strings, so "image/*" or a URL is not read as a comment.
  const tokens = /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
  const bad = files
    .filter((f) => /\.tsx?$/.test(f.rel) && f.rel !== "lib/patch-notes.ts")
    .filter((f) => /[\u2013\u2014]|&[mn]dash;/.test(f.text.replace(tokens, (_, str) => str ?? "")))
    .map((f) => f.rel);
  assert.deepEqual(bad, []);
});

test("no text under 12px", () => {
  const bad = files
    .filter((f) => f.rel.endsWith(".tsx"))
    .filter((f) => {
      const classes = [...f.text.matchAll(/text-\[(\d*\.?\d+)px\]/g)];
      const sizes = [...f.text.matchAll(/fontSize\s*[=:]\s*[{"']*(\d*\.?\d+)(?:px)?(?![\w.%])/g)];
      return [...classes, ...sizes].some((m) => Number(m[1]) < 12);
    })
    .map((f) => f.rel);
  assert.deepEqual(bad, []);
});

test("the unused Recent activity card is gone", () => {
  assert.ok(!files.some((f) => f.rel === "components/RecentActivityCard.tsx"));
});

test("cards and pop-ups use Apple-style corners where supported", () => {
  const start = globals.indexOf("@supports (corner-shape");
  assert.ok(start >= 0, "missing @supports (corner-shape block");
  const supported = globals.slice(start);
  assert.match(supported, /\.rounded-card \{/);
  assert.match(supported, /\.rounded-sheet \{/);
});

test("the current position dot uses ink, not lime", () => {
  for (const rel of [
    "components/ui/Carousel.tsx",
    "components/ui/StepFlow.tsx",
    "components/OnboardingCreateFlow.tsx",
  ]) {
    const { text } = files.find((f) => f.rel === rel);
    assert.ok(!text.includes('rounded-full bg-primary"'), rel);
    assert.ok(!text.includes('w-[18px] bg-primary"'), rel);
  }
});
