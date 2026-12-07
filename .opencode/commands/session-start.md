---
description: Verify the cross-machine handoff state and show the next actionable task
---

Read the current MindLoom handoff state and prepare the session safely. Follow these steps exactly:

1. Run `git status --short --branch` and inspect the output before making any change.
2. Run `git fetch origin`.
3. Read `AGENTS.md`, `README.md`, and `PROJECT_STATE.md`.
4. Read the active GitHub Issue and PR referenced by `PROJECT_STATE.md`.
5. Verify the current branch and remote head. Do not delete or overwrite unknown local changes; report them instead.
6. If the work tree is clean and the local branch tracks a remote, apply `git pull --ff-only` only when it is safe.
7. Validate the declared handoff state against the actual Git history, branch, and files. If the state file is stale or contradicts reality, report the mismatch and stop.
8. Summarize:
   - current milestone,
   - active Issue/PR,
   - completed work,
   - verification results,
   - the first unfinished atomic action in `PROJECT_STATE.md`.

Do not start a new feature before this summary is visible.
