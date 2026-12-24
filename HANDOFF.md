# HANDOFF

> Where we left off. Rewritten at every wrap-up; current state only. Done work lives in git and GitHub; durable knowledge lives in `CONTEXT-MAP.md`, `docs/`, `SPEC.md` and `DESIGN-REFERENCE.md`.

## Current state (2026-12-24)

- Docs tidy (#562) merged as PR #566; no version bump.
- **Suggested order:** #547 public contact email first (walk Anthony through; it blocks #510 going live), then build #510. #383 after, or first if Google Play can wait.
- Live on Vercel at `APP_VERSION` 0.1.8 (PR #539). Not yet live-checked (see Device checks).
- **#510 privacy policy page.** Planned and reviewed, not built (`ready-for-agent`; plan in issue comments). Built in the website repo at `/funded/privacy`, fresh session, no Funded bump; merge there is ask-first and waits on #547 and the plan's pre-merge live DB checks. Unblocks Play epic.
- **Also ready: #383 change login email.** Planned and reviewed, not built (`ready-for-agent`; plan and Anthony's decisions in issue comments). A1 trip (migration plus policy). The rolled-back trigger test on a `TEST-` row is mandatory and needs Anthony's OK.
- **#568 design doc on the shared design rules.** Slice 1 (docs) approved by Anthony 2026-12-24; its PR is docs only, no version bump. **Slice 2, not started:** remove the unused italic from `src/app/layout.tsx` (Code Writer, version bump, patch note); steps are in the issue body. **Leave #568 open after both PRs merge:** the repo that raised it checks the work, then closes it. Use "Refs #568", never "Closes".
- Open: #545 tester sign-up (`needs-info`, grill first); #547 public contact email (`ready-for-human`, walk Anthony through); #548 link policy from Settings (after #510 is live); #540 dev-dependency audit (`needs-triage`); #521 bank import (`needs-info`, grill first).
- New, untriaged: #564 auto-pay bill may show a later invoice date than typed (found by reading code, not reproduced; check soon); #565 stale code comments about household clean-up (ride along with next code change). #569 design fix list: 20 gaps in existing screens, slices not planned.
- Google Play on hold: epic #543 (issue-by-issue; list and order in its body).

## Owed (Anthony)
- Confirm the two website-repo escalation items (noindex carve-out; NZ location on the legal page) and email-only contact (no postal address). Do #547.
- Supabase dashboard before #383 merges: **Confirm email ON** (already owed), **Secure email change OFF**, Redirect URLs include `/auth/callback` and `/reset-password/update` (#490), Mailjet click tracking off; paste the Change Email template once the build adds `supabase/email-templates/change-email.html`.

## Device checks (Anthony, one iPhone pass; Claude cannot log in)
- 0.1.8: Updates card shows 0.1.8; Home, Bills, Goals load; edit a bill and save (#535, #539).
- No CSP console errors in the Home Screen app; log out, in as someone else, starts empty (#478).
- Light-theme contrast, Dashboard at 375px, header; Bonus flow, Payday note, Pending pay rules (#454).
- Home Screen icon "f."; 8-char household code copies, old 6-char codes join; cron Pending pays and push reminders; logged-out avatar URL; report screenshot upload; leave and delete household (`TEST-`); Updates card shows 0.1.1-0.1.8.
- Delete my account (#509, #519): throwaway plus `TEST-` household, type DELETE, lands on Log in; only-owner case asks who takes over.
- Findings go through Intake, Code Writer, independent review.

## Process notes
- No spawned sessions: build here, or Anthony wraps and clears.
- Security findings stay in the private notes file, never in GitHub, commits or this file.
- Interaction limit (#276): renew 2027-04-09.

Next: session "Funded build", #547 contact email walk-through, first read `gh issue view 547`; then #510 (`gh issue view 510 --comments`). Small and ready any time: #568 slice 2.
