# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| --------------------------- | --------------------- | ----------------------------------------- |
| `needs-triage`               | `needs-triage`         | Maintainer needs to evaluate this issue   |
| `needs-info`                 | `needs-info`           | Waiting on reporter for more information  |
| `ready-for-agent`            | `ready-for-agent`      | Fully specified, ready for an AFK agent   |
| `ready-for-human`            | `ready-for-human`      | Requires human implementation             |
| `wontfix`                    | `wontfix`              | Will not be actioned                      |

All five already exist verbatim as GitHub labels on this repo, no renames needed.

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

This repo also has four project-specific labels outside these five canonical roles (see `docs/agents/issue-tracker.md`'s "Project-specific labels" section, and `CLAUDE.md` "Workflow" and `docs/workflow.md` Labels), for `epic`, `needs-manual-test` (on request only) / `needs-merge-approval` / `out-of-spec`.
