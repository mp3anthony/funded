# Issue tracker: GitHub

Issues and PRDs for this repo live as GitHub issues (`mp3anthony/funded`). Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Write multi-line bodies to a file and pass `--body-file <file>`; no heredocs.
- **Read an issue**: `gh issue view <number> --comments`, filtering comments by `jq` and also fetching labels.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Record progress**: edit the issue body (`gh issue edit <number> --body-file <file>`). Never post a comment, except a signed closure comment or a signed handover note (handing an issue to another AI, with Anthony's yes).
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --comment "..."`, using only the signed closure comment (the `core:wrap-up` skill). The handover note is posted with `gh issue comment`.

Infer the repo from `git remote -v`, `gh` does this automatically when run inside a clone.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; the orchestrator reads this flag when triaging.)_

When set to `yes`, PRs run through the same labels and states as issues, using the `gh pr` equivalents:

- **Read a PR**: `gh pr view <number> --comments` and `gh pr diff <number>` for the diff.
- **List external PRs for triage**: `gh pr list --state open --json number,title,body,labels,author,authorAssociation,comments` then keep only `authorAssociation` of `CONTRIBUTOR`, `FIRST_TIME_CONTRIBUTOR`, or `NONE` (drop `OWNER`/`MEMBER`/`COLLABORATOR`).
- **Label / close**: `gh pr edit --add-label`/`--remove-label`, `gh pr close`. Never comment on a PR; edit its description.

GitHub shares one number space across issues and PRs, so a bare `#42` may be either, resolve with `gh pr view 42` and fall back to `gh issue view 42`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number> --comments`.

## Project-specific labels beyond the canonical five

`epic`, `needs-manual-test`, `needs-merge-approval` and `out-of-spec`: apply them per `docs/workflow.md` (Labels), not via the `triage` skill.


## Issue body rule

Every issue, however it is filed (orchestrator, QA skill, `from-app`), has a **"What's changing"** section in plain, non-technical terms: what the user will see or what behaviour differs. Intake findings (related context, related or duplicate issues) go in the body too. No testing checklist on the issue (an epic's plain progress list is allowed).
