# HANDOFF

> Where we left off. Rewritten at every wrap-up; current state only. Done work lives in git and GitHub; durable knowledge lives in `CONTEXT-MAP.md`, `docs/`, `SPEC.md` and `DESIGN-REFERENCE.md`.

## Current state (2027-01-01)

- Live on Vercel at `APP_VERSION` 0.1.18 (in-app reports now also get `needs-triage`; nothing to check on screen beyond the Updates note). 0.1.8 to 0.1.17 not yet live-checked (see Device checks).
- **Last active: #569 design fix list, session 8** (corners and shadows; PR #591, v0.1.17, done). Sessions 6 to 8 not yet seen on signed-in screens.
- **Left on #569:** nothing to build; only the iPhone checks in both themes. Close it after they pass, then update "Fix list: #569" in `DESIGN-REFERENCE.md`.
- **Privacy follow-up:** website repo issue #234 (from #578: the policy page must not mention the seen Updates version). Remove this line once it closes.
- **#510 privacy policy page.** Planned and reviewed, not built (`ready-for-agent`; plan in issue comments). Built in the website repo at `/funded/privacy`, fresh session, no Funded bump; merge there is ask-first and waits on #547 and the plan's pre-merge live DB checks. Unblocks Play epic.
- **#383 change login email.** Planned and reviewed, not built (`ready-for-agent`; plan and Anthony's decisions in issue comments). A1 trip (migration plus policy). The rolled-back trigger test on a `TEST-` row is mandatory and needs Anthony's OK. Shares files with #569; it takes the next free version number.
- **Order (Anthony, 2026-12-26):** none set for now; reassess all open issues first. Known constraints: #547 blocks #510 going live; #510 unblocks the Play epic. #592 can wait.
- Open: #584 two minor pop-up focus-return gaps (`needs-triage`); #545 tester sign-up (`needs-info`, grill first); #547 public contact email (`ready-for-human`); #548 link policy from Settings (after #510 is live); #540 dev-dependency audit (`needs-triage`); #521 bank import (`needs-info`, grill first).
- Untriaged: #590 small-text test misses rem and conditional font sizes; #592 corner and shadow tests miss some regressions; #581 `npm run lint` fails on `main` (26 errors; #569's shared rules list lint as a check, so compare with `main`); #564 auto-pay bill may show a later invoice date than typed (found by reading code, not reproduced; check soon); #574 `SPEC.md` cites moved line ranges.
- Hand-filed issue templates (`.github/ISSUE_TEMPLATE/`) do not add `needs-triage`.
- Google Play on hold: epic #543 (issue-by-issue; list and order in its body).

## Owed (Anthony)
- Confirm the two website-repo escalation items (noindex carve-out; NZ location on the legal page) and email-only contact (no postal address). Do #547.
- Supabase dashboard before #383 merges: **Confirm email ON** (already owed), **Secure email change OFF**, Redirect URLs include `/auth/callback` and `/reset-password/update` (#490), Mailjet click tracking off; paste the Change Email template once the build adds `supabase/email-templates/change-email.html`.

## Device checks (Anthony, one iPhone pass; Claude cannot log in)
- 0.1.17: Home and a pop-up have smooth corners (older iOS looks as before); light theme, the current dot on Home cards and Add bill is darker green; Settings, Profile photo has no shadow; in the surplus pop-up, goal rows tint (no shrink) and the arrow always shows.
- 0.1.16, light then dark: Bills tags read "Auto-Pay" and "Expense", nothing overlaps amounts; the bell number is readable and sits neatly ("99+" covers more of the icon); Payday, History chart labels are readable and rows with three buttons fit; bottom menu labels fit; Remove member counts fit.
- 0.1.15: fully close and reopen until Settings shows v0.1.18, no card appears above the bottom menu; Known Issues opens.
- 0.1.14: Delete on a bill shows "Delete bill" on one line (then Cancel); the app address plus `/nope` shows "Page not found" with "Go to Home"; Bills search has one clear button; a long Home headline wraps to two lines; in airplane mode, saving a category order keeps the pop-up open with an error.
- 0.1.13: keyboard still opens by itself ("+" on a goal, edit bill amount, pay amount, household name, each Add flow); tap "+$10" with the keyboard up; closing a pop-up leaves no lime outline; VoiceOver reads name and date on a pay history bin and says "Loading" (may not).
- 0.1.12, Reduce Motion on: the loading circle fades instead of turning; opening a goal and closing a group show numbers and bars at once; Reduce Motion off moves as before.
- 0.1.11: Notifications, Settings tab switch knobs in light and dark; Payday, History bin shows "Delete pay?" and Cancel works, long names don't overlap the buttons; Home cards swipe and dots follow, last one lights; Bills and Goals rows keep no outline after a tap.
- 0.1.10, light then dark: chart lines and goal colours are clear in light; History has a point shape per person matching the list; goal and progress bars are clear, an "Other" goal shows its bar; Home dot has no glow; bill Amount and Due date show a clear outline and the date picker matches the theme.
- 0.1.9: fonts look the same as before; Home, Bills, Goals load; edit a bill and save (#535, #539, #568).
- No CSP console errors in the Home Screen app; log out, in as someone else, starts empty (#478).
- Light-theme contrast, Dashboard at 375px, header; Bonus flow, Payday note, Pending pay rules (#454).
- Home Screen icon "f."; 8-char household code copies, old 6-char codes join; cron Pending pays and push reminders; logged-out avatar URL; report screenshot upload; leave and delete household (`TEST-`); Updates page shows 0.1.18 only (newest month only).
- Delete my account (#509, #519): throwaway plus `TEST-` household, type DELETE, lands on Log in; only-owner case asks who takes over.
- Findings go through Intake, Code Writer, independent review.

## Process notes
- No spawned sessions: build here, or Anthony wraps and clears.
- Security findings stay in the private notes file, never in GitHub, commits or this file.
- Interaction limit (#276): renew 2027-04-09.

Next: session "funded, reassess open issues" (no ticket picked; go through what is open with Anthony and agree an order); first run `gh issue list --state open`.
