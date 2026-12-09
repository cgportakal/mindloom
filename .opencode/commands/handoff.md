---
description: Validate changes, run the close automation, and prepare a clean cross-machine handoff
---

Prepare MindLoom for a safe handoff to another machine. Follow this order exactly:

1. Read `HANDOFF.md`, `AGENTS.md`, and `PROJECT_STATE.md`.
2. Review the complete diff with `git status --short --branch`, `git diff`, and `git diff --cached`.
3. Update `PROJECT_STATE.md` before closing:
   - active status, milestone, branch, Issue, and PR,
   - completed work,
   - exact verification results (`PASSED` / `NOT_RUN`),
   - the next three atomic actions,
   - blockers and new-machine setup changes.
4. Do not write secrets, personal note content, or machine-specific absolute paths into `PROJECT_STATE.md`.
5. Commit the work in logical atomic commits and push the feature branch.
6. Run the closing automation:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-close.ps1
   ```
   Use `-KeepSupabase` if a local database is still needed for follow-up work.
7. Fix every failure. `HANDOFF_CLOSE_GATES_PASSED` means the gates and `verify-handoff.ps1` passed.
8. Open or update the PR, wait for all six CI checks, then merge. Never push to `main` directly.
9. Update the GitHub Issue/PR descriptions with final scope and verification results.
10. After merge: delete the feature branch, pull `main`, create the handoff tag if applicable, and confirm `git status --porcelain` is empty.

Report the final branch, PR URL, commit hash, tag, and any blockers.
