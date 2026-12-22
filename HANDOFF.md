# HANDOFF

> Where we left off. Rewritten at every wrap-up; current state only. Done work lives in git and GitHub; durable knowledge lives in `CONTEXT-MAP.md`, `docs/` (conventions, lessons, environment, context, adr, workflow), `SPEC.md` and `DESIGN-REFERENCE.md`.

## Current state (2026-12-22)

- **#559 shared wrap-up (docs/tooling only, no version bump), in the PR carrying this file.** Wrap-up now uses the `core:wrap-up` skill (playbook change); `.claude/code-repo` marker added; comment rules (only signed closure comments; plans go in issue bodies), cross-repo and repo-type rules added; `sessions/` deleted; squash merge. New HANDOFF rule: it is committed on the work's own PR; a separate `docs/handoff-*` PR only when there is no open PR. After merge: write the merge-with-branch-delete result into the #559 body; #559 stays open. Leftover branches/worktree cleanup awaits Anthony's go.
- Live on Vercel at `APP_VERSION` 0.1.8 (PR #539: Next.js 16.4.6 security upgrade #536, user ids dropped from `push-reminders` cron error logs #537). Not yet live-checked: #539 (Updates card shows 0.1.8; Home, Bills, Goals load; editing a bill saves), plus #509/#519 Delete my account (need throwaway accounts) and #535.
- PR #546 merged: privacy-policy upkeep rule. Every code PR description carries `Privacy policy: no change` or `Privacy policy: needs update: <what>`; the reviewer checks it; "needs update" files an HS issue before merge; docs-only PRs exempt. Rule lives in `docs/conventions.md` and `docs/workflow.md`.
- **Active ticket: #510 privacy policy page. Planned and independently reviewed, build not started.** Plan plus review amendments are issue comments on #510 (label `ready-for-agent`). Build happens in the HS website repo (sibling checkout of `mp3anthony/hazardous-schematics-website`, tracked by HS#158) at `/funded/privacy`, in a fresh session; no Funded version bump. Merge there is ask-first (HS A1 #11 noindex carve-out, tone-guide location exception) and waits on #547 (contact email) and the pre-merge live DB checks listed in the plan. #510 is next because it unblocks the Play epic.
- Other ready ticket: #383 change login email, planned and independently reviewed, build not started. A1 tripped (new migration + policy change); Anthony approved a DB trigger sync, confirm new address only, and asking for the current password before sending the link. Plan, review amendments and decisions are issue comments on #383 (label `ready-for-agent`). Migration read-only checks already done: Postgres 17, TRIGGER privilege true, no existing `auth.users` triggers, backfill count 0 (drop the backfill section). The rolled-back trigger test on a TEST- row needs Anthony's OK. Orchestrator picks #510 or #383 first with Anthony.
- New tickets: #545 Android tester sign-up acknowledgement and count (out-of-spec, `needs-info`, needs a grilling session; Play counts testers by Google email on its closed-test list, not in-app sign-ups). #547 set up a public contact email on the HS domain (`ready-for-human`; Claude walks Anthony through it). #548 link the privacy policy from Settings (Play go-live blocker, after #510 is live). #540 dev-tooling dependencies flagged by `npm audit` (`needs-triage`, not shipped code).
- Google Play (#510-#513, #515) on hold, tracked as epic #543 (issue-by-issue, no draft PR; see `docs/workflow.md` Epics, PR #542); epic body now lists #547 and #548. #521 bank statement import: out of spec, `needs-info`, starts with a grilling session.
- Carry: `SPEC.md` Slices 1-22 untrimmed (optional); about 91 em dashes in `SPEC.md` (optional).
- #552 repo hygiene and #556 harness R3 done (PRs #553, #554, #557; docs/tooling only, no version bump). #552 is closed.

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
- No spawned sessions: build here, or Anthony wraps and clears. Orchestrator never writes code; every diff goes Code Writer then independent reviewer. `HANDOFF.md` is committed on the work's PR before review; with no open PR, it goes on its own `docs/handoff-*` PR, independently reviewed before merge.
- Code PRs carry a `Privacy policy:` line (see `docs/conventions.md`).
- Security findings stay in the private notes file, never in GitHub, commits or this file.

Library notice to raise (standing permission, do not ask): changed shared tool entry, 2026-12-22. The next session that reads this raises it, or adds it to the open issue titled "Library: entry to check" (wrap-up skill, "Library notice"), deletes this line and says so in its first reply.

Next: session "Funded build", #510 (privacy policy page build) or #383 (change login email build), Anthony picks; first read `gh issue view 510 --comments` or `gh issue view 383 --comments` for the plan.
