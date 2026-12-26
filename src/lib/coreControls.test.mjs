// Guard for the R02 (#389) core controls: shared primitives in components/ui,
// the cn() radius-token merge, destructive label contrast, and the square-corner ratchet.
// Reads source files; tailwind-merge is configured the same way as lib/utils.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { extendTailwindMerge } from "tailwind-merge";
import { clsx } from "clsx";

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

const read = (rel) => readFileSync(join(SRC, rel), "utf8");
const UI = [
  "Button.tsx",
  "IconCircle.tsx",
  "BackCircle.tsx",
  "CloseCircle.tsx",
  "Chip.tsx",
  "Card.tsx",
  "fieldClasses.ts",
  "Input.tsx",
  "Select.tsx",
  "Textarea.tsx",
].map((n) => `components/ui/${n}`);

test("all core control files exist", () => {
  assert.deepEqual(UI.filter((rel) => !existsSync(join(SRC, rel))), []);
});

test("controls carry their press, shape and size classes", () => {
  for (const rel of ["components/ui/Button.tsx", "components/ui/Chip.tsx", "components/ui/IconCircle.tsx"]) {
    const t = read(rel);
    assert.ok(/\bpress\b/.test(t), `${rel} missing press`);
    assert.ok(t.includes("rounded-full"), `${rel} missing rounded-full`);
  }
  assert.ok(read("components/ui/Button.tsx").includes("min-h-11"));
  const circle = read("components/ui/IconCircle.tsx");
  assert.ok(circle.includes("h-11 w-11") && circle.includes("h-9 w-9"));
  const card = read("components/ui/Card.tsx");
  assert.ok(card.includes("rounded-card") && card.includes("press-tint"));
  assert.ok(read("components/ui/fieldClasses.ts").includes("rounded-input"));
});

test("no hover: classes in components/ui", () => {
  const bad = walk(join(SRC, "components/ui"))
    .filter((f) => /hover:/.test(readFileSync(f, "utf8")))
    .map((f) => relative(SRC, f).split("\\").join("/"));
  assert.deepEqual(bad, []);
});

test("Dialog uses the shared controls and the pressed token exists", () => {
  const dialog = read("components/ui/Dialog.tsx");
  assert.ok(dialog.includes("CloseCircle") && dialog.includes("buttonClasses"));
  const css = read("app/globals.css");
  assert.ok(css.includes("--color-primary-pressed:"));
  assert.ok(css.includes("--color-destructive-pressed:"));
});

test("destructive label colour is defined in dark and in both light blocks", () => {
  const css = read("app/globals.css").replace(/\r\n/g, "\n");
  const block = (start) => {
    const i = css.indexOf(start);
    assert.ok(i >= 0, `missing ${start}`);
    return css.slice(i, css.indexOf("\n}", i));
  };
  assert.ok(/--color-destructive-fg:\s*#000000/.test(block(":root {")));
  assert.ok(/--color-destructive-fg:\s*#000000/.test(block(".dark")));
  assert.ok(/--color-destructive-fg:\s*#ffffff/.test(block(".light,")));
  const mq = css.indexOf("@media (prefers-color-scheme: light)");
  assert.ok(mq >= 0);
  assert.ok(/--color-destructive-fg:\s*#ffffff/.test(css.slice(mq, css.indexOf("\n}\n", mq))));
});

test("cn resolves radius tokens against rounded-full", () => {
  const utils = read("lib/utils.ts");
  assert.ok(utils.includes('radius: ["card", "sheet", "input"]'));
  // Same config as lib/utils.ts (which cannot be imported here).
  const twMerge = extendTailwindMerge({ extend: { theme: { radius: ["card", "sheet", "input"] } } });
  assert.equal(twMerge(clsx("rounded-card rounded-full")), "rounded-full");
  assert.equal(twMerge(clsx("rounded-full rounded-card")), "rounded-card");
});

// Square-corner ratchet: only these files may still contain rounded-[2px].
// The list is empty and must stay empty (#569).
const SQUARE_ALLOWLIST = new Set([]);

test("no new square corners (rounded-[2px] ratchet)", () => {
  const offenders = walk(SRC)
    .filter((f) => /rounded-\[2px\]/.test(readFileSync(f, "utf8")))
    .map((f) => relative(SRC, f).split("\\").join("/"));
  const added = offenders.filter((rel) => !SQUARE_ALLOWLIST.has(rel));
  assert.deepEqual(added, [], `new rounded-[2px] in: ${added.join(", ")}`);
  const stale = [...SQUARE_ALLOWLIST].filter((rel) => !offenders.includes(rel));
  assert.deepEqual(stale, [], `remove from allowlist (now clean): ${stale.join(", ")}`);
});

const tsxWith = (pattern) =>
  walk(SRC)
    .filter((f) => f.endsWith(".tsx") && pattern.test(readFileSync(f, "utf8")))
    .map((f) => relative(SRC, f).split("\\").join("/"));

test("corners use the three sizes, not other rounded-* sizes", () => {
  assert.deepEqual(tsxWith(/(?<![\w-])rounded-(?:[trblse]{1,2}-)?(?:(?:lg|xl|2xl|3xl|4xl)(?![\w-])|\[)/), []);
});

test("only floating things have a shadow", () => {
  const floating = new Set(["components/BottomNav.tsx", "components/ui/Dialog.tsx", "components/ui/Toast.tsx"]);
  assert.deepEqual(tsxWith(/(?<![\w-])shadow-/).filter((rel) => !floating.has(rel)), []);
});

test("chips and pay schedule tabs reach a 44px tap area", () => {
  assert.ok(read("components/ui/Chip.tsx").includes("before:-inset-y-[5px]"));
  const pay = read("components/MemberPayCard.tsx");
  assert.ok(pay.includes("before:-inset-y-[7px]"));
  assert.ok(pay.includes("gap-y-3"));
});

test("no 36px button override and no 0.95 press anywhere", () => {
  const offenders = walk(SRC)
    .filter((f) => /min-h-9(?![-\w])|active:scale-95/.test(readFileSync(f, "utf8")))
    .map((f) => relative(SRC, f).split("\\").join("/"));
  assert.deepEqual(offenders, []);
});

test("the notification switch is a real switch and stops moving under reduced motion", () => {
  const t = read("components/NotificationCenter.tsx");
  assert.ok(t.includes('role="switch"'));
  assert.ok(t.includes("aria-checked"));
  assert.ok(t.includes("motion-reduce:transition-none"));
  assert.ok(!t.includes('type="checkbox"'));
});

test("screenshot controls and Finish setting up rows are tappable and visible on focus", () => {
  const bug = read("components/BugReportSheet.tsx");
  assert.ok(bug.includes("before:-inset-2.5"));
  assert.ok(bug.includes("has-[:focus-visible]:outline-2"));
  const card = read("components/FinishSetupCard.tsx");
  assert.ok(card.includes("press-tint"));
  assert.ok(!card.includes("overflow-hidden"));
});
