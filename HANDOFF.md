# HANDOFF

> Where we left off. Rewritten at every wrap-up; current state only. Done work lives in git and GitHub; durable knowledge lives in `CONTEXT-MAP.md`, `docs/` (conventions, lessons, environment, context, adr, workflow), `SPEC.md` and `DESIGN-REFERENCE.md`.

## Current state (2026-12-21)

- Live on Vercel at `APP_VERSION` 0.1.8 (PR #539: Next.js 16.4.6 security upgrade #536, user ids dropped from `push-reminders` cron error logs #537). Not yet live-checked: #539 (Updates card shows 0.1.8; Home, Bills, Goals load; editing a bill saves), plus #509/#519 Delete my account (need throwaway accounts) and #535.
- PR #546 merged: privacy-policy upkeep rule. Every code PR description carries `Privacy policy: no change` or `Privacy policy: needs update: <what>`; the reviewer checks it; "needs update" files an HS issue before merge; docs-only PRs exempt. Rule lives in `docs/conventions.md` and `docs/workflow.md`.
- **Active ticket: #510 privacy policy page. Planned and independently reviewed, build not started.** Plan plus review amendments are issue comments on #510 (label `ready-for-agent`). Build happens in the HS website repo (sibling checkout of `mp3anthony/hazardous-schematics-website`, tracked by HS#158) at `/funded/privacy`, in a fresh session; no Funded version bump. Merge there is ask-first (HS A1 #11 noindex carve-out, tone-guide location exception) and waits on #547 (contact email) and the pre-merge live DB checks listed in the plan. #510 is next because it unblocks the Play epic.
- Other ready ticket: #383 change login email, planned and independently reviewed, build not started. A1 tripped (new migration + policy change); Anthony approved a DB trigger sync, confirm new address only, and asking for the current password before sending the link. Plan, review amendments and decisions are issue comments on #383 (label `ready-for-agent`). Migration read-only checks already done: Postgres 17, TRIGGER privilege true, no existing `auth.users` triggers, backfill count 0 (drop the backfill section). The rolled-back trigger test on a TEST- row needs Anthony's OK. Orchestrator picks #510 or #383 first with Anthony.
- New tickets: #545 Android tester sign-up acknowledgement and count (out-of-spec, `needs-info`, needs a grilling session; Play counts testers by Google email on its closed-test list, not in-app sign-ups). #547 set up a public contact email on the HS domain (`ready-for-human`; Claude walks Anthony through it). #548 link the privacy policy from Settings (Play go-live blocker, after #510 is live). #540 dev-tooling dependencies flagged by `npm audit` (`needs-triage`, not shipped code).
- Google Play (#510-#513, #515) on hold, tracked as epic #543 (issue-by-issue, no draft PR; see `docs/workflow.md` Epics, PR #542); epic body now lists #547 and #548. #521 bank statement import: out of spec, `needs-info`, starts with a grilling session.
- Carry: `SPEC.md` Slices 1-22 untrimmed (optional); about 91 em dashes in `SPEC.md` (optional).
- #552 repo hygiene done (PRs #553 and #554 merged, docs-only, no version bump): anon key role is `anon` in both local and Vercel production; `.claude/settings.json` baseline committed; local `settings.local.json` trimmed (not in git); stale skill references fixed; private tooling mention removed from `CLAUDE.md`; the `docs/handoff-*` no-review exception dropped, so every PR, `HANDOFF.md`-only included, gets an independent sub-agent review before merge. Issue #552 stays open until Anthony says to close it.
- #556 harness R3 done (PR #557 merged, docs/tooling only, no version bump): sign-off wording, epic rule moved into `docs/workflow.md` Epics, `epic-add` skill removed, `.claude/settings.json` baseline with nine env deny rules and the private plugin off. Epic label description updated. Anthony's fresh-session checks 1 to 6 passed (private plugin off, `epic-add` gone, `pr-browser-triage` kept, nine deny rules listed, `.env.local.example` readable, `.env.test` deny proof passed and no dummy file remains). Issue #556 closed. Playbook change recorded: epic rule now lives in `docs/workflow.md` Epics, not a skill.

## Owed (Anthony)
- Confirm the two HS escalation items (noindex carve-out; NZ location exception on the legal page) and email-only contact (no postal address). Do #547 with Claude's walkthrough.
- Supabase dashboard before #383 merges: Auth > Providers > Email: **Confirm email ON** (also already owed), **Secure email change OFF**; check Redirect URLs include `/auth/callback` (and `/reset-password/update`, #490); Mailjet click tracking off; paste the Change Email template once the build adds `supabase/email-templates/change-email.html`.
- Decide whether `SPEC.md` Part A lines ~30 and ~63 (locked) should point at `supabase/legacy/`.

## Device checks (Anthony, one iPhone pass; Claude cannot log in)
- 0.1.8 (#539): Updates card shows 0.1.8; Home, Bills, Goals load; edit a bill and save (#535).
- No CSP console errors in the Home Screen app; log out then in as someone else starts empty (#478).
- Light-theme contrast, Dashboard at 375px, header; Bonus flow, Payday note, Pending pay rules (#454).
- Home Screen icon "f."; 8-char household code copies, old 6-char codes join; cron Pending pays and push reminders. Logged-out avatar URL; report screenshot upload; leave and delete household (seed `TEST-`); Updates card shows 0.1.1-0.1.8.
- Delete my account (#509, #519): throwaway plus `TEST-` household, type DELETE, lands on Log in; only-owner case asks who takes over.

## Next session, in order
1. Build #510 in the HS website repo from the plan on the issue: Code Writer then independent reviewer for every diff; merge is ask-first and waits on #547 and the pre-merge live DB checks. Or build #383 from its plan (Code Writer then independent reviewer; migration applied by the orchestrator after review, once Anthony has done the dashboard steps; Anthony live-checks on iPhone after merge: change email to a second address, tap the link in Mail, reopen the Home Screen app, still Owner).
2. Walk Anthony through #547; then #548 once #510 is live. Triage #540. Delete my account checks once a throwaway account exists; device-check findings go through Intake, Code Writer, independent review. #545 and #521 start with a grilling session. Interaction limit (#276) renew 2027-04-09.

## Process notes
- No spawned sessions: build here, or Anthony wraps and clears. Orchestrator never writes code; every diff goes Code Writer then independent reviewer. A `HANDOFF.md`-only wrap-up goes on its own `docs/handoff-*` PR and still gets an independent sub-agent review before merge.
- Code PRs carry a `Privacy policy:` line (see `docs/conventions.md`).
- Security findings stay in the private notes file, never in GitHub, commits or this file.
