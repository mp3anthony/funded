# HANDOFF

> Where we left off. Rewritten at every wrap-up; current state only. Done work lives in git and GitHub; durable knowledge lives in `CONTEXT-MAP.md`, `docs/` (conventions, lessons, environment, context, adr, workflow), `SPEC.md` and `DESIGN-REFERENCE.md`.

## Current state (2026-12-01)

- Live on Vercel at `APP_VERSION` 0.1.8 (PR #539: Next.js 16.4.6 security upgrade #536, user ids dropped from `push-reminders` cron error logs #537). Not yet live-checked: #539 (Updates card shows 0.1.8; Home, Bills, Goals load; editing a bill saves), plus #509/#519 Delete my account (need throwaway accounts) and #535.
- **Active ticket: #383 change login email. Planned and independently reviewed, build not started.** A1 tripped (new migration + policy change); Anthony approved a DB trigger sync, confirm new address only, and asking for the current password before sending the link. The full plan, review amendments and decisions are issue comments on #383 (label `ready-for-agent`). Migration read-only checks already done: Postgres 17, TRIGGER privilege true, no existing `auth.users` triggers, backfill count 0 (drop the backfill section). Build in a fresh session; the rolled-back trigger test on a TEST- row needs Anthony's OK.
- New: #540 dev-tooling dependencies flagged by `npm audit` (`needs-triage`, not shipped code).
- Carry: `SPEC.md` Slices 1-22 untrimmed (optional); about 91 em dashes in `SPEC.md` (optional). Google Play (#510-#513, #515) on hold, now tracked as epic #543 (issue-by-issue, no draft PR; `epic-add` skill, PR #542). #521 bank statement import: out of spec, `needs-info`, starts with a grilling session.
- Key rotation not done; tracked privately. Private security note needs Anthony's decision.

## Owed (Anthony)
- Supabase dashboard before #383 merges: Auth > Providers > Email: **Confirm email ON** (also already owed), **Secure email change OFF**; check Redirect URLs include `/auth/callback` (and `/reset-password/update`, #490); Mailjet click tracking off; paste the Change Email template once the build adds `supabase/email-templates/change-email.html`.
- Delete a stale git-ignored local worktree under `.claude/worktrees/` (105MB; delete was blocked for Claude). Decide whether `SPEC.md` Part A lines ~30 and ~63 (locked) should point at `supabase/legacy/`.

## Device checks (Anthony, one iPhone pass; Claude cannot log in)
- 0.1.8 (#539): Updates card shows 0.1.8; Home, Bills, Goals load; edit a bill and save (#535).
- No CSP console errors in the Home Screen app; log out then in as someone else starts empty (#478).
- Light-theme contrast, Dashboard at 375px, header; Bonus flow, Payday note, Pending pay rules (#454).
- Home Screen icon "f."; 8-char household code copies, old 6-char codes join; cron Pending pays and push reminders. Logged-out avatar URL; report screenshot upload; leave and delete household (seed `TEST-`); Updates card shows 0.1.1-0.1.8.
- Delete my account (#509, #519): throwaway plus `TEST-` household, type DELETE, lands on Log in; only-owner case asks who takes over.

## Next session, in order
1. Build #383 from the plan on the issue: Code Writer then independent reviewer for every diff; migration applied by the orchestrator after review (once Anthony has done the dashboard steps); Anthony live-checks on iPhone after merge (change email to a second address, tap the link in Mail, reopen the Home Screen app, still Owner).
2. Triage #540. Delete my account checks once a throwaway account exists; device-check findings go through Intake, Code Writer, independent review. Other open issues: #510-#513, #515, #521. Interaction limit (#276) renew 2027-04-09.

## Process notes
- No spawned sessions: build here, or Anthony wraps and clears. Orchestrator never writes code; every diff goes Code Writer then independent reviewer. A `HANDOFF.md`-only wrap-up goes on its own `docs/handoff-*` PR, merged straight away.
- Security findings stay in the private notes file, never in GitHub, commits or this file.
