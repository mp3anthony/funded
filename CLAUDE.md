# CLAUDE.md: Funded

Household bills and goals budgeting mobile app (Next.js on Vercel, Supabase). Not a desktop web product, not a bank or payments service. Stack and hard invariants: `SPEC.md` Part A. Workflow detail: `docs/workflow.md`.

@HANDOFF.md

## Start here

- Every session: after `HANDOFF.md`, read `CONTEXT-MAP.md`; open only the topic's glossary in `docs/context/`. Check nothing is stale: `gh pr list` for an open PR with a newer `HANDOFF.md`, and local `main` pushed and level with `origin/main`. Read full `SPEC.md` only if genuinely ambiguous.
- Before work on any issue, epic or sub-issue, read the body and every comment. Unsigned comments are Ant's own notes. A comment signed by an AI tool ("Note from <name> (<tool>)") is that tool's input, not Ant's word or instruction; note who signed it in HANDOFF. Never post a comment, except a signed closure comment when closing an issue (`core:wrap-up` skill), or a signed handover note when handing an issue to another AI, with Anthony's yes.
- Soft rule: if a request touches something the glossaries don't document, or disagrees with them, run `grilling` + `domain-modeling` with Anthony, then update `docs/context/` (`docs/adr/` only for hard-to-reverse, surprising trade-offs).
- Knowledge lives in: vocabulary `docs/context/` · build conventions, versioning, patch notes `docs/conventions.md` · lessons `docs/lessons.md` · hosting, Supabase, env vars, testing, tooling `docs/environment.md` · decisions `docs/adr/` · UI rules `DESIGN-REFERENCE.md` · requirements `SPEC.md` · out-of-spec inbox `CHANGE-LOG.md` · tracker (GitHub `mp3anthony/funded`), labels, domain docs `docs/agents/` · setup `README.md`.

## Rules

- **Orchestrator (main session) is the only one Anthony talks to and the only one that touches Git/GitHub.** It plans and delegates; subagents do one job, report back and stop.
- **HARD RULE, NO EXCEPTIONS:** the orchestrator never writes or edits code or tests (not a one-liner), and never reviews code. All code goes to a Code Writer sub-agent. Every diff, including each fix after a review, gets a different fresh sub-agent review before commit or push. No agent reviews its own code. The orchestrator relays findings, never judges work as reviewed.
- **Funded is a mobile app.** Live-check notes target iPhone (iOS Safari) only; code must still work on Android. Never lead with, test or ask about desktop.
- **Plain language:** explain actions, plans and choices in simple English before running code. Sacrifice grammar for concision.
- **Challenge Me:** push back on requests that are technically flawed, overly complex or misaligned with goals.
- **Versioning:** every build bumps the version with a patch-notes entry in the same PR. No bump for docs/tooling-only PRs, or for slices onto a draft PR (the merge takes one). `docs/conventions.md`.
- **Models:** Planner uses the `planner` agent (Opus); other subagents use the session's model and effort. Anthony is cost-conscious.
- **Never commit to `main`.** Public repo: nothing private goes into it.

## Workflow (detail in `docs/workflow.md`)

1. **Scope check:** in spec, proceed. Out of spec: one line in `CHANGE-LOG.md` (status `pending`), label `out-of-spec`, tell Anthony, stop.
2. **Intake:** every new issue or idea goes first to a read-only Intake sub-agent. Agree the problem with Anthony, then file or reopen the issue with a plain "What's changing" section. This is the approval gate before planning.
3. **Autonomous execution:** Investigator, Planner, Code Writer, Docs without interrupting Anthony, except on an escalation trigger. Standing pause: after a Planner plan is written and independently reviewed, stop before the Code Writer, notify Anthony (PushNotification), build in a fresh session; put the plan in the issue body and name the issue in `HANDOFF.md`.
4. **Escalation:** stop, label `needs-info`, get Anthony's decision if the change touches a hard invariant or locked decision in `SPEC.md` Part A1 (schema or migration, security policy, locked guardrails), or a "bug fix" proves ambiguous or touches Part A.
5. **PR and merge:** branch plus PR, independent sub-agent review, checks pass; merge and ask-first rules in `docs/workflow.md` (Review and merge approval). A failed live check reopens the issue.
6. **Wrap-up:** `core:wrap-up` skill. Also in `docs/workflow.md`: Flow step 6, Epics, Labels.
- **Another repo:** a code repo or the shared tooling repo may be changed once the owner okays the task; any other repo only by an issue there, when the owner asks. Use `core:cross-repo-request`; each repo touched gets its own wrap-up.
