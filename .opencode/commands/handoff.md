---
description: Validate changes, update PROJECT_STATE.md, and prepare a clean cross-machine handoff
---

Prepare the MindLoom work for a safe handoff to another machine. Follow these steps exactly:

1. Review the complete diff with `git status --short --branch`, `git diff`, and `git diff --cached`.
2. Read the active GitHub Issue and PR referenced by `PROJECT_STATE.md`.
3. Run the checks required by `AGENTS.md` for the changed files. Never report an unrun check as passed; use `NOT_RUN` and explain why.
4. Run `powershell -ExecutionPolicy Bypass -File scripts/verify-handoff.ps1` after the work is committed and pushed. Fix every failure it reports.
5. Update GitHub Issue and PR descriptions with the final scope and verification results.
6. Update `PROJECT_STATE.md`:
   - active status, milestone, branch, Issue, and PR,
   - completed work,
   - exact verification results,
   - the next three atomic actions,
   - blockers and new-machine setup changes.
7. Do not write secrets, personal note content, or machine-specific absolute paths into `PROJECT_STATE.md`.
8. Commit the work, then commit or amend the handoff state only if it belongs to the same logical change.
9. Push the feature branch and ensure the local and remote heads match.
10. Confirm `git status --porcelain` is empty. If it is not, the handoff is not ready.

Report the final branch, PR URL, commit hash, and any blockers.
