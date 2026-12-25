# HANDOFF

> Where we left off. Rewritten at every wrap-up; current state only. Done work lives in git and GitHub; durable knowledge lives in `CONTEXT-MAP.md`, `docs/`, `SPEC.md` and `DESIGN-REFERENCE.md`.

## Current state (2026-12-26)

- Live on Vercel at `APP_VERSION` 0.1.9. 0.1.8 and 0.1.9 not yet live-checked (see Device checks).
- **Last active: #569 design fix list.** 8 sessions agreed. **Session 1 (colour and contrast) planned and reviewed, not built** (`ready-for-agent`; plan, its additions, corrections and Anthony's decisions are all in the issue body). Includes #565. Choices for later sessions are asked when each starts.
- **#510 privacy policy page.** Planned and reviewed, not built (`ready-for-agent`; plan in issue comments). Built in the website repo at `/funded/privacy`, fresh session, no Funded bump; merge there is ask-first and waits on #547 and the plan's pre-merge live DB checks. Unblocks Play epic.
- **#383 change login email.** Planned and reviewed, not built (`ready-for-agent`; plan and Anthony's decisions in issue comments). A1 trip (migration plus policy). The rolled-back trigger test on a `TEST-` row is mandatory and needs Anthony's OK. Shares files with #569; merging it first is preferred, not required.
- **Suggested order:** #569 session 1, then #547 (walk Anthony through; it blocks #510 going live), then #510. #383 after, or earlier if Google Play can wait.
- Open: #545 tester sign-up (`needs-info`, grill first); #547 public contact email (`ready-for-human`); #548 link policy from Settings (after #510 is live); #540 dev-dependency audit (`needs-triage`); #521 bank import (`needs-info`, grill first).
- New, untriaged: #564 auto-pay bill may show a later invoice date than typed (found by reading code, not reproduced; check soon).
- Google Play on hold: epic #543 (issue-by-issue; list and order in its body).

## Owed (Anthony)
- Confirm the two website-repo escalation items (noindex carve-out; NZ location on the legal page) and email-only contact (no postal address). Do #547.
- Supabase dashboard before #383 merges: **Confirm email ON** (already owed), **Secure email change OFF**, Redirect URLs include `/auth/callback` and `/reset-password/update` (#490), Mailjet click tracking off; paste the Change Email template once the build adds `supabase/email-templates/change-email.html`.

## Device checks (Anthony, one iPhone pass; Claude cannot log in)
- 0.1.9: Updates card shows 0.1.9; text looks the same as before; Home, Bills, Goals load; edit a bill and save (#535, #539, #568).
- No CSP console errors in the Home Screen app; log out, in as someone else, starts empty (#478).
- Light-theme contrast, Dashboard at 375px, header; Bonus flow, Payday note, Pending pay rules (#454).
- Home Screen icon "f."; 8-char household code copies, old 6-char codes join; cron Pending pays and push reminders; logged-out avatar URL; report screenshot upload; leave and delete household (`TEST-`); Updates page lists 0.1.8 and 0.1.9 only (it shows this month only).
- Delete my account (#509, #519): throwaway plus `TEST-` household, type DELETE, lands on Log in; only-owner case asks who takes over.
- Findings go through Intake, Code Writer, independent review.

## Process notes
- No spawned sessions: build here, or Anthony wraps and clears.
- Security findings stay in the private notes file, never in GitHub, commits or this file.
- Interaction limit (#276): renew 2027-04-09.

Next: session "funded, #569, slice 1: colour and contrast", first read `gh issue view 569` (plan is in the body), then brief the Code Writer.
