// Source guard for the pop-up shells (R05, #392): Dialog props, the three shells,
// the CSS hooks and the native-confirm ratchet. These are string checks on source
// files; they prove the pieces are wired, not how they behave on a device.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("..", import.meta.url));
const read = (rel) => readFileSync(join(SRC, rel), "utf8");

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\./.test(name)) out.push(full);
  }
  return out;
}

const FILES = [
  "lib/sheetSave.ts",
  "hooks/useSheetSave.ts",
  "components/ui/Dialog.tsx",
  "components/ui/Field.tsx",
  "components/ui/ConfirmDialog.tsx",
  "components/ui/SingleCard.tsx",
  "components/ui/DetailSheet.tsx",
];

test("shell files exist", () => {
  assert.deepEqual(FILES.filter((rel) => !existsSync(join(SRC, rel))), []);
});

test("Dialog carries the sheet radius and the new props", () => {
  const t = read("components/ui/Dialog.tsx");
  assert.ok(t.includes("rounded-sheet") && !t.includes("rounded-[2px]"));
  for (const needle of [
    "modal-backdrop",
    "createPortal",
    "document.body",
    "CloseCircle",
    "placement",
    "busy",
    'role="alert"',
    "modal-backdrop--bottom",
    "modal-backdrop--confirm",
    "sheet-card-animate",
    "useId",
  ]) {
    assert.ok(t.includes(needle), `Dialog missing ${needle}`);
  }
});

test("shells sit on Dialog and the save hook", () => {
  for (const name of ["ConfirmDialog", "SingleCard", "DetailSheet"]) {
    const t = read(`components/ui/${name}.tsx`);
    assert.ok(t.includes('from "./Dialog"'), `${name} must import ./Dialog`);
  }
  for (const name of ["ConfirmDialog", "SingleCard"]) {
    assert.ok(read(`components/ui/${name}.tsx`).includes("useSheetSave"), `${name} must use useSheetSave`);
  }
  assert.ok(read("components/ui/DetailSheet.tsx").includes("ConfirmDialog"));
  assert.ok(read("components/ui/ConfirmDialog.tsx").includes("keepBusyOnSuccess"));
});

test("globals.css has the placement hooks, sheet animation and keyboard gap", () => {
  const css = read("app/globals.css");
  for (const needle of [
    "modal-backdrop--bottom",
    "modal-backdrop--confirm",
    "sheet-card-in",
    "--keyboard-inset, 0px) + 8px",
  ]) {
    assert.ok(css.includes(needle), `globals.css missing ${needle}`);
  }
  const norm = css.replace(/\r\n/g, "\n");
  const j = norm.indexOf("@media (prefers-reduced-motion: reduce) {\n  .dialog-card-animate");
  assert.ok(j >= 0, "reduced-motion rule for the dialog card missing");
  const block = norm.slice(j, norm.indexOf("\n}\n", j));
  assert.ok(block.includes(".sheet-card-animate"), "reduced-motion rule must name .sheet-card-animate");
});

test("Row has an opt-in tall prop", () => {
  const t = read("components/ui/Row.tsx");
  assert.ok(t.includes("tall?: boolean") && t.includes("min-h-11"));
});

// Native confirm() ratchet: every file has moved to ConfirmDialog, so the list is
// empty and must stay empty. Checked per file, not per call.
const CONFIRM_ALLOWLIST = new Set([]);

test("no new native confirm() calls (ratchet)", () => {
  const offenders = walk(SRC)
    .filter((f) => /(^|[^\w])confirm\(/.test(readFileSync(f, "utf8")))
    .map((f) => relative(SRC, f).split("\\").join("/"));
  const added = offenders.filter((rel) => !CONFIRM_ALLOWLIST.has(rel));
  assert.deepEqual(added, [], `new confirm() in: ${added.join(", ")} (use ConfirmDialog)`);
  const stale = [...CONFIRM_ALLOWLIST].filter((rel) => !offenders.includes(rel));
  assert.deepEqual(stale, [], `remove from allowlist (now clean): ${stale.join(", ")}`);
});

test("R13 pop-ups sit on the shells", () => {
  const nc = read("components/NotificationCenter.tsx");
  assert.ok(/ui\/Row/.test(nc) && /ui\/Chip/.test(nc) && /ui\/IconCircle/.test(nc));
  assert.ok(nc.includes("Push on this device") && nc.includes("Needs attention"));
  const ps = read("components/PushStatusDialog.tsx");
  assert.ok(ps.includes("SingleCard") && ps.includes("Enable push notifications") && ps.includes("Not now"));
  assert.ok(read("components/ui/SingleCard.tsx").includes("showThrownMessage"));
  assert.ok(read("components/AvatarUpload.tsx").includes("ConfirmDialog"));
  assert.ok(read("components/RemoveMemberModal.tsx").includes("ConfirmDialog"));
  const sc = read("app/settings/settings-client.tsx");
  assert.ok(!sc.includes("LeaveError"));
  assert.ok((sc.match(/<ConfirmDialog/g) ?? []).length >= 2);
  assert.ok(read("components/PaymentModeSheet.tsx").includes("useSheetSave("), "Switch payment mode saves through the shared hook");
  assert.ok(read("components/OnboardingJoinFlow.tsx").includes("onboarding-join-form"));
  assert.ok(!existsSync(join(SRC, "components/JoinHouseholdSheet.tsx")), "join is a full-screen flow, not a sheet");
  assert.ok(read("components/EmailVerifiedModal.tsx").includes('placement="confirm"'));
  const uc = read("components/UpdatesCard.tsx");
  assert.ok(uc.includes("rounded-card") && uc.includes("IconCircle"));
});

test("Dialog keeps Tab inside, focuses the card and returns focus quietly", () => {
  const t = read("components/ui/Dialog.tsx");
  for (const needle of ["trapTarget", "useLayoutEffect", "data-quiet-focus", "queueMicrotask", "compareDocumentPosition"]) {
    assert.ok(t.includes(needle), `Dialog missing ${needle}`);
  }
});

test("pick-one controls are toggle buttons, not tabs or radios", () => {
  for (const full of walk(SRC)) {
    const t = readFileSync(full, "utf8");
    for (const banned of ['role="tab"', 'role="radio"', "radiogroup", "text-muted-foreground"]) {
      assert.ok(!t.includes(banned), `${relative(SRC, full)} has ${banned}`);
    }
  }
});

test("errors, loading and section titles are exposed to screen readers", () => {
  assert.ok(read("components/ui/Field.tsx").includes('role="alert"'));
  assert.ok(read("components/AppShell.tsx").includes('role="status"'));
  const header = read("components/ui/SectionHeader.tsx");
  assert.ok(header.includes('"h2"') && header.includes('"h4"'));
});

test("red confirm buttons name the thing and never turn into Try again", () => {
  const bad = walk(SRC)
    .filter((f) => /confirmLabel(=|:\s*)"(Delete|Leave|Remove)"/.test(readFileSync(f, "utf8")))
    .map((f) => f.slice(SRC.length));
  assert.deepEqual(bad, []);
  for (const name of ["ui/ConfirmDialog", "PaymentModeSheet", "RemoveMemberModal"]) {
    assert.ok(!read(`components/${name}.tsx`).includes("primaryPillLabel"), name);
  }
});

test("a failed category order save is reported to the card", () => {
  assert.ok(read("lib/categoryOrderPreferences.ts").includes("throw error"));
  for (const rel of ["app/bills/bills-client.tsx", "app/funds/funds-client.tsx"]) {
    assert.ok(!/saveCategoryOrder\([^)]*\)\.catch/.test(read(rel)), rel);
    assert.ok(/await saveCategoryOrder\(/.test(read(rel)), rel);
    // No user means nothing was saved, so the card must not close as saved.
    assert.ok(
      /onSave=\{async \(newOrder\) => \{\s*if \(!session\?\.user\?\.id\) return false;/.test(read(rel)),
      rel,
    );
  }
});

test("a failed category order load does not overwrite the saved order", () => {
  assert.ok(
    /if \(localOrder\.length > 0 && !error\) \{\s*await supabase\s*\.from\("user_preferences"\)\s*\.upsert\(/.test(
      read("lib/categoryOrderPreferences.ts"),
    ),
  );
});
