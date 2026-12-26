# Funded — SPEC

Household bills/goals budgeting app. React/Next.js on Vercel, Supabase backend.

Binding requirements for the app: Part A holds the locked invariants and standing rules, Part B the vertical slices (one per issue; numbers are cited elsewhere, so they never change).

---

## Part A — Technical Guardrails

Part A is split into two sections, and the split is load-bearing:

* **A1 — Locked invariants** are **escalation gates**. A change touching one is
  a mandatory stop-and-ask under the escalation triggers in CLAUDE.md. A sub-agent does not
  decide these alone.
* **A2 — Standing rules** are binding on how code gets written, but there is no
  decision for the user to make. A sub-agent follows them and proceeds without
  interrupting. Violating one is a defect, not an escalation.

If a rule is a genuine "should we?" question, it belongs in A1. If it is a
"here's how this codebase does it", it belongs in A2. Process steps belong in
`CLAUDE.md`, not here.

### A1 — Locked invariants (mandatory escalation)

* **RLS mandatory:** Every Postgres table must have Row Level Security policies.
  Established pattern — see `supabase/legacy/rls_policies.sql`,
  `supabase/legacy/secure_rls_policies.sql`, and the various `fix_*_rls*.sql`
  migrations. Any new table ships with RLS from the start; no exceptions.
  (Largely subsumed by the migration escalation trigger — a new table implies a
  migration — but stated explicitly because the consequence is data exposure.)
* **Service-role key is server-only.** `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS
  entirely. Its current uses are the cron route
  (`src/app/api/cron/push-reminders/route.ts:37`; besides reminders it rolls
  paid bills and, since R19 #406, may also create Pending pays: a `pay_history`
  insert and a `pay_schedules.next_pay_date` advance for paydays that passed
  unlogged) and the household edge functions
  (`join-household`, `delete-household`, `leave-household`, `delete-account`;
  `leave-household` moves `households.user_id` to a remaining owner or nulls
  it, ADR 0005/0006; `delete-account` deletes the caller's own auth user via
  `auth.admin.deleteUser` after removing their storage files and personal rows
  and applying the Leave household owner rules server-side, #509). Any new use, or any code path
  that reads it outside a server-side route, requires approval first. If it
  reaches client code, every user gets full read/write on the database. Highest
  consequence rule in this spec.
* **Amounts must be normalised via `convertAmount` before comparison**
  (`src/lib/utils.ts:225`). Weekly, fortnightly and monthly frequencies coexist
  throughout the app. Comparing or summing raw amounts across frequencies
  produces silently wrong money — the figures still look plausible, so tests and
  eyeballing both miss it. Locked because the failure mode is incorrect money,
  undetected.
* **Stack changes:** adding, replacing or removing a **core dependency or
  framework** requires approval. Working within the existing stack does not.
  Current stack:
  * Next.js 16 (App Router, `src/app/*`), React 19, TypeScript, Tailwind CSS 4.
  * Supabase (`@supabase/supabase-js`, `@supabase/ssr`) for auth + Postgres.
    Client wrapper lives at `src/lib/supabase.ts`.
  * PWA with a hand-written service worker at `public/sw.js` (not
    next-pwa/Workbox-generated) plus Web Push (`web-push`, `src/lib/pushClient.ts`).
  * Supabase Edge Functions for some server-side logic (e.g.
    `supabase/functions/join-household`).
  * Migrations live in `supabase/migrations/` as timestamped SQL files — schema
    changes follow that convention rather than editing `supabase/legacy/schema.sql`
    directly.
* **Branching — absolute prohibition, not a gate:** never commit directly to
  `main`; work on milestone branches. Issue closure triggers merge. There is no
  version of this to approve, so it is listed here as forbidden rather than as a
  stop-and-ask.

### A2 — Standing rules (follow, do not escalate)

* **All date parsing goes through `parseBillDate`** (`src/lib/utils.ts:18`).
  `new Date("2026-07-30")` parses as **UTC midnight**, which is the previous day
  in Sydney — raw parsing puts every bill due-date comparison off by one.
  Server-side "what day is it" logic uses `todayInZone`
  (`src/lib/notifications/timezone.ts:8`) instead. Fails silently when broken.
* **`cacheComponents: true`** (`next.config.ts:4`). This is why route handlers
  cannot use `export const runtime` — see the explanatory comment at
  `src/app/api/cron/push-reminders/route.ts:7`. Note-level rather than locked
  because it surfaces as a build error, not a silent bug: an agent that gets it
  wrong finds out immediately.
* **Notification dismissal is mark-as-read, never delete**
  (`src/context/AppContext.tsx:3503-3510`). The row must survive so its `dedupe_key`
  persists; otherwise both reminder generators resurrect dismissed reminders.
  Do not "tidy" this into a real delete.
* **The `isDataLoading` gate is centralised in `AppShell` — do not add
  per-component gates.** `src/components/AppShell.tsx:182` withholds *all*
  children while `session && isDataLoading`, so a component-level
  `if (isDataLoading)` guard inside a page or card is unreachable dead code. The
  rule for new dashboard content is therefore: rely on the AppShell gate, and if
  a derived value still renders against empty state, the defect is in the gate's
  inputs, not in the component.
  First corollary: **any state the gate depends on must be initialised
  pessimistically.** `isDataLoading` is `useState(true)` and must stay that way.
  `<AppProvider>` is mounted with **no props** (`src/app/layout.tsx:104` —
  server-side session prefetch was removed deliberately for #47, because reading
  `cookies()` in the root layout forces the whole app dynamic under
  `cacheComponents`), and every data array initialises to `[]`. So "data is
  already loaded" is never a legitimate starting assumption, and any initialiser
  that can evaluate `false` opens the gate against empty state.

  Second corollary: **an open gate is not the only way a computed display sees
  empty state.** A warm reload deliberately does not raise `isDataLoading`
  (`src/context/AppContext.tsx:838-850`) so the wheel doesn't flash over a working
  app on every token refresh — which means the gate is open for the whole
  reload. Writes during that window must not transiently empty loaded state.
  `if (res.data)` is not sufficient: `[]` is truthy, and a successful RLS query
  with no token applied returns zero rows and no error. See issue #74.

  **The canary:** an unexplained grey "Set up your pay" (formerly "Fully Funded") means something has handed the dashboard empty arrays. See `docs/lessons.md` (Testing).
* **Layout — fixed-position/overflow:** never nest a `position: fixed` element
  inside a container with `overflow: hidden`. Breaks on iOS Safari in particular.
  Note-level rather than locked because this class of change carries
  `needs-manual-test` and reaches the user on-device before merge anyway.
* **Next.js viewport API:** use the official `export const viewport: Viewport`
  export for viewport/theme-color config. Never hand-roll `<meta name="viewport">`
  or theme-color meta tags in `layout.tsx`.
* **Mobile-first, PWA-installed context:** primary usage is an installed PWA on
  mobile (iOS Safari + Android Chromium). Design mobile-first; use
  safe-area-inset padding for anything docked to a screen edge; verify touch
  targets and layout at common mobile widths before desktop. A design principle,
  not a gate — there is nothing here to approve.
* **Versioning discipline:** the in-app display version (hardcoded string,
  bottom of the Settings screen) is the source of truth — `package.json`'s
  `version` field is unused npm-tooling metadata and does not need to track it.
  Default bump is `+0.0.1` per preview build (a draft PR, epic or not, takes one
  bump at merge instead; its slices do not bump). Confirming the exact number before
  merge is a process step owned by `docs/conventions.md` (Versioning), not an escalation trigger.

---

## Part B — Vertical Slices

All slices have shipped. Each keeps only what still binds and is not recorded in `docs/context/`, `docs/adr/`, `docs/lessons.md`, `docs/conventions.md` or `DESIGN-REFERENCE.md`; history and acceptance criteria are on the linked issue.

### Slice 1: Single-household-per-user enforcement (Issue #93)

One household per user, enforced by a `UNIQUE` constraint on `household_members.user_id` and by the `join-household` edge function (not only the client), so calling the function directly cannot create a second membership (ADR 0003). No recovery UI for duplicate members (#94, folded in).

- Issue: https://github.com/mp3anthony/funded/issues/93

---

### Slice 2: Warm-reload empty-query race (Issue #74)

An empty query result over previously loaded data is re-fetched once before it overwrites state (`src/lib/warmReloadRace.ts`, see `docs/lessons.md`). A real cross-device deletion must still show, with no new loading wheel.

- Issue: https://github.com/mp3anthony/funded/issues/74

---

### Slice 3: joinHousehold stale-members-snapshot (Issue #89)

Retired: `joinHousehold` no longer cleans up old households (see `docs/lessons.md`, the "Join:" lesson).

- Issue: https://github.com/mp3anthony/funded/issues/89

---

### Slice 4: Cross-user notification write on same-tab switch (Issue #90)

Client notification generation waits for `isOnboarded` (see `docs/lessons.md`).

- Issue: https://github.com/mp3anthony/funded/issues/90

---

### Slice 5: Empty-household health score display (Issue #87)

**Retired.** Replaced by the Dashboard verdict (R25, #412); see `docs/context/money/verdict.md`.

---

### Slice 6: Remove dead HouseholdHealth.tsx (Issue #112)

**Done.** The unused `HouseholdHealth.tsx` card was removed.

---

### Slice 7: PWA cache-busting on deploy (Issue #71)

An installed app picks up a new deploy without reinstalling, old caches are purged, and offline still serves the last good shell (ADR 0001, `docs/environment.md`).

- Issue: https://github.com/mp3anthony/funded/issues/71

---

### Slice 8: Per-household timezone settings screen (Issue #37)

Every member sees the household timezone; only an owner changes it, to a valid IANA zone (searchable picker). Fallback and column default are `Australia/Sydney`; new households take the creating phone's zone (#249).

- Issue: https://github.com/mp3anthony/funded/issues/37

---

### Slice 9: Notifications overhaul — delivery time, new reminder types (Issue #97)

The notify hour is per user (`notification_settings`), independent of other members. Reminder types and dedupe rules: `docs/context/notifications/notifications.md` and Part A2.

- Issue: https://github.com/mp3anthony/funded/issues/97

---

### Slice 10: Push reliability — dead-subscription detection (Issue #96, half A)

A device with no live push subscription shows a clear, non-alarming indicator, and the user can re-enable it in one flow without reinstalling.

- Issue: https://github.com/mp3anthony/funded/issues/96

---

### Slice 11: Push reliability — per-timezone scheduled delivery (Issue #96, half B)

Reminders reach each member at their notify hour in the household timezone, with no duplicate sends. Scheduling runs on Supabase `pg_cron`, not a frequent Vercel cron (ADR 0004).

- Issue: https://github.com/mp3anthony/funded/issues/96

---

### Slice 12: Bills vs Expenses split (Issue #98)

- Expenses live in their own `expenses` table, not as a type filter on `bills`.
- A Direct Pay expense is either assigned whole to one member or split by percentage, chosen per expense.
- Category ordering (#70) covers bills and expenses.
- Definitions, Household total and verdict treatment: `docs/context/money/`.
- Issue: https://github.com/mp3anthony/funded/issues/98

---

### Slice 13: Dynamic visual/motion overhaul (Issues #99, #100)

- Motion and look rules: `DESIGN-REFERENCE.md` and `docs/conventions.md`. The four-tile Dashboard grid was replaced by Slice 23.
- Notifications is one Settings row opening one panel, with exactly one on/off switch (`all_enabled`) gating in-app and push together. There is no separate push switch: this device's push status is a status row offering "Enable on this device" only when needed, and per-type toggles sit in the same panel.
- Issues: https://github.com/mp3anthony/funded/issues/99 and https://github.com/mp3anthony/funded/issues/100

---

### Slice 14: Patch notes page (Issue #113)

The page is "Updates" (route stays `/patch-notes`). Patch notes and the newest-month display window: `docs/conventions.md` (Patch notes). No patch-note card or pop-up appears on app open; the page is reached from Settings (#578). Missing or empty entries degrade quietly.

**Known Issues tab (#152):**
- Lists open GitHub issues carrying the `known-issue` label (label only, no other filter). Claude applies the label.
- Only the issue body's "User-facing blurb" section (`##` or `###`) is shown, as plain text. Never the title or number. A labelled issue with no blurb is hidden.
- The blurb must be the LAST section of the body. The extractor uses the last matching heading, stops at the next heading or horizontal rule (which keeps the `from-app` footer with the reporter's user ID and email out), strips markup and bare `#123` / `@user` references, and caps the text at 600 characters. Blurbs hold no issue references or private details.
- Data comes from the unauthenticated GitHub API via the cached `/api/known-issues` route. Failure or offline shows "couldn't load", nothing labelled shows "Nothing known right now", never an error page. A private repo would need a server-side token.

- Issues: https://github.com/mp3anthony/funded/issues/113 and https://github.com/mp3anthony/funded/issues/152

---

### Slice 15: In-app bug reporting (Issue #114)

- A server route creates the GitHub issue synchronously with a server-only token; the token never reaches the client. Issues carry the `from-app` label.
- A failed submission shows a clear failure state, never a silent no-op.
- Member-facing wording is "issue", not "bug" (#261). The route path `/api/bug-report` and `GITHUB_BUG_REPORT_TOKEN` keep their names.
- Issue: https://github.com/mp3anthony/funded/issues/114

---

### Slice 16: Notification tap destinations (Issues #181, #182, #193)

- One shared type to destination rule (`src/lib/notifications/destination.ts`) serves both push paths and the inbox; they must never diverge. Destinations: `docs/context/notifications/notifications.md`; anything else goes home.
- Payday landing: pay still loggable opens Log Pay for that schedule; already auto-logged as pending opens the Confirm box for the pending pay matching schedule **and pay date**; a confirmation reminder opens that pending pay; done or missing lands on plain Payday with no popup and no error.
- Already-delivered pushes keep their old link (not backfilled).
- Issues: https://github.com/mp3anthony/funded/issues/181, https://github.com/mp3anthony/funded/issues/182 and https://github.com/mp3anthony/funded/issues/193

### Slice 17: Paid bills reset on their due date (Issue #187)

Terms (Paid, Roll, Undo, Paused, Dateless) are in `docs/context/money/`.

- Paid means paid for this cycle. Paying early, a one-off or a paused bill changes status only. A paid recurring bill rolls on or after its due date (household timezone), persisted server-side because reminders read DB status; `invoice_date` moves in lockstep. Non-recurring bills stay Paid.
- Autopay bills cannot be marked Paid or Unpaid. Mark as Unpaid changes no dates.
- **Instant roll (#205):** Mark as Paid on a manual, recurring, not paused bill due today or earlier rolls at once, using `computeRollover`, guarded on `due_date` still being the value read. The toast Undo (8s, pauses while touched or focused) restores the exact pre-tap row (original dates, unpaid, not Paid), guarded on the rolled `due_date` and status 'Due Soon'. The paid cycle's reminders (dedupe prefix `${id}-${oldDue}-`) are marked read, never deleted. A stale screen (DB on another cycle) re-reads, says so and writes nothing.
- **Last paid (#211):** nullable `bills.last_paid_for` is the due date of the last paid cycle. Every roll of a Paid manual bill sets it and never clears it. Autopay resets, paying early and Mark as Unpaid leave it alone, edits keep it, and toast Undo restores it exactly (including empty).
- **Undo payment (#211)** shows only when `last_paid_for` is set and the bill is manual, recurring, not paused, not Paid, with `due_date` exactly `last_paid_for` + 1 cycle. After a confirm it sets `due_date` = `last_paid_for`, `invoice_date` -1 cycle, unpaid, and clears `last_paid_for`, as a re-read plus guarded write that changes nothing if the bill moved. It writes no notifications.
- **Paused (#201):** no reminders; the cron marks unread `manual_bill` / `auto_pay` reminders read (never deleted), and pausing marks the pauser's at once. Resume on a past due date rolls to the first date on or after today (household timezone), counted from the base date, with `invoice_date` in lockstep; a Paid bill's resume roll records `last_paid_for`. Resume is a guarded write. Only pause and resume change `is_paused`; edits never do.
- **Autopay shown dates (#282, #287, #288):** the shown due date of an active recurring autopay bill is counted from the saved date with the `addCycles` clamp (Jan 31, Feb 28, Mar 31), capped at 5000 cycles. `displayedInvoiceDate` moves the invoice date by the same number of cycles. Both are display only; a one-field edit writes only the date it changes (#397). `displayedDueDate(bill, todayYmd)` is shared by cron and UI: paused shows "Paused", a passed one-off autopay shows "One-off" and gets no more reminders; the saved date stays in `due_date`. A blank invoice date has no row in the bill popup.
- Issues: https://github.com/mp3anthony/funded/issues/187, https://github.com/mp3anthony/funded/issues/201, https://github.com/mp3anthony/funded/issues/205, https://github.com/mp3anthony/funded/issues/211, https://github.com/mp3anthony/funded/issues/282, https://github.com/mp3anthony/funded/issues/287 and https://github.com/mp3anthony/funded/issues/288

### Slice 18: Onboarding rework (Issue #248)

The screen shapes here were replaced by Slice 23; see Onboarding and Setup hub in `docs/context/household/household.md`.

- Hub rows open the normal add flows (the earlier cut-down bill and goal steps are gone); their rules are in `src/lib/onboarding.ts`.
- Back never writes twice: the household is created once.
- "Getting started guide" calls `completeOnboarding()` before navigating to `/getting-started`.
- A reload mid-hub lands in the app; the Slice 19 card covers what was skipped.
- Issue: https://github.com/mp3anthony/funded/issues/248

### Slice 19: Finish setting up card (Issue #333)

- Owners only (a joiner later promoted sees it if something is missing). Placement was changed by Slice 23.
- "Missing" is household-wide: payday means no pay schedule, bill means no bills (expenses don't count, paused bills do), goal means no goals. A deleted item brings its row back unless dismissed.
- Rows open the add form via `?add=1` on Payday, Bills and Goals (param stripped once used).
- X hides it for good, per person: `user_preferences.finish_setup_dismissed_at`, one-way, never cleared. Unknown or failed load keeps the card hidden.
- Pure rules in `src/lib/finishSetup.ts`.
- Issue: https://github.com/mp3anthony/funded/issues/333


### Slice 20: Leave / Delete household (Issue #251)

Leave and Delete rules: `docs/context/household/household.md`, `docs/lessons.md` (Supabase and data), ADR 0005 and 0006.

- Accepted = has a user id and is not pending; owner = role owner and accepted. Pending rows never count as owners or candidates. The definitions must match in `src/lib/householdLeave.ts`, the `leave-household` function and the migration.
- `delete-household` refuses (403) while another accepted owner exists. The confirm needs DELETE typed (case-sensitive, trimmed) and shows the member count and what is lost.
- `updateMember` throws on failure; the profile save only shows success after it works.
- Issue: https://github.com/mp3anthony/funded/issues/251

### Slice 21: Paused bills and Counts toward totals (Issue #267)

Every bill total uses `countsTowardTotals` in `src/lib/billCycle.ts`; never inline `is_paused` / `dueLabel` checks (see `docs/context/money/owed.md`). The "N paused or finished, not counted" line under the Total bar ignores search, category, type and due filters.

- Issue: https://github.com/mp3anthony/funded/issues/267

### Slice 22: Bills with no due date (Issue #250)

Behaviour: Dateless bill in `docs/context/money/owed.md`; date-parsing trap in `docs/lessons.md`.

- A blank due date is stored as null (`bills.due_date` is nullable).
- Writes from the "When is it next due?" question are guarded on `due_date IS NULL` and not paused; a picked date is today or later.
- "30 days" is elapsed time from `created_at`. A `dueLabel` ('Paused' / 'One-off') always wins the date slot.
- Issue: https://github.com/mp3anthony/funded/issues/250

### Slice 23: Full app redesign (Issue #377)

Shipped in v0.1.0. Look and layout: `DESIGN-REFERENCE.md` and the code. It replaced the onboarding shape in Slice 18 and moved the Slice 19 card into the Dashboard stats slot.

- Pay averages are per pay schedule: last 4 confirmed pays, at least 2. `pay_history.amount` is NULL only for a Pending pay with no known amount (CHECK enforced).
- Contribution (Joint Fund only, editable by any member) and rules live in the Payday member sheet, not Settings. Compare split opens from the Payday header.
- Just tracking (Wish list) is the existing goal status `paused`. Pace uses only fixed-dollar rules on fixed-amount pay.
- Only owners change household name, payment mode, timezone and join code (database enforced); members can view and copy the code. Writes to owner-gated tables ask for the rows back and fail loudly on 0 rows (`assertRowUpdated`).
- Left out on purpose: #383 (change login email).
- Issue: https://github.com/mp3anthony/funded/issues/377
