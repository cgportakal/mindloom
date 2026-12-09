---
description: Verify the cross-machine handoff state and open the session safely
---

Open a MindLoom session on this computer. Follow this order exactly:

1. Read `HANDOFF.md`, `AGENTS.md`, `README.md`, and `PROJECT_STATE.md`.
2. Run the opening automation:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1
   ```
   Use `-Device` only when a physical device is connected. Use `-SkipSupabase` only when Docker is unavailable.
3. If the script reports `DIRTY_TREE` or fails, stop and report the exact output. Do not delete or overwrite unknown changes.
4. Read the active GitHub Issue and PR referenced by `PROJECT_STATE.md`; verify them with `gh`.
5. Validate the declared handoff state against the actual Git history, branch, and files. If `PROJECT_STATE.md` is stale or contradicts reality, report the mismatch and stop.
6. Summarize for the user:
   - current milestone,
   - active Issue/PR,
   - completed work,
   - verification results,
   - Supabase/device/env status from the script,
   - the first unfinished atomic action in `PROJECT_STATE.md`.

Do not start a new feature before this summary is visible.
