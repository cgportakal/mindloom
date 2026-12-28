---
name: ds-v41-guardrails
description: "DeepSeek V4.1 Flash'ın bilinen hata biçimlerine karşı korumalar: sonsuz doğrulama, tekrarlayan ifadeler veya araç çağrıları, araç çağırmadan durma, kapsam taşması, yıkıcı yeniden denemeler ve uzun çalışmalarda sapma. Önemsiz olmayan V4.1 işlerinde, bir çalışma döngüye girmeye başladığında veya tamamlandı demeden önce kullanın."
---

# DeepSeek V4.1 Flash guardrails

Reported V4.1 Flash failure modes on coding agents and the countermeasures. Apply these on nontrivial tasks. They are hard stops, not suggestions.

## 1. Endless verification

Reported: adding one config setting took 33-50 turns; the answer was already in hand by turn 12.

- Edit first, then verify once with a fixed command list. Do not re-verify the same fact.
- Finish gate: at most 2 rounds of (run gate -> fix a real failure). A passing check is never repeated.
- Prefer one project gate command. Otherwise run the smallest relevant tests plus typecheck/lint, once.
- If checks pass and the diff matches the request, stop and report.

## 2. Repeated phrase or tool-call loop

Reported: turns repeating "Let me run." until the token limit with no answer.

- Never call the same tool with the same arguments twice expecting a different result.
- If a phrase, tool call, or reasoning point repeats twice, stop. State what looped, what was tried, what evidence exists, and what blocks progress.
- A partial, evidenced answer is better than a third identical attempt.
- On long runs, after ~15 turns without new evidence, checkpoint and reassess.

## 3. Stops at a colon

Reported: writes "Now I will list the files:" and ends the turn with no tool call.

- Call the tool immediately; no lead-in sentence before a tool call.
- For several independent reads, issue one parallel batch instead of announcing them.
- If a tool is unavailable or denied, say so in one line and continue with the best available path.

## 4. Scope creep

Reported: does unrequested work; in one memory test wrote 12x more than asked, mostly logs and recomputation.

- Every changed line must trace to the user's request. No opportunistic refactors, renames, new abstractions, logging, or dependencies.
- Do not create extra files (summaries, logs, docs) unless asked. Use the conversation or one explicitly named state file.
- Put out-of-scope findings in a short "Follow-ups" list, not in the diff.
- Scope gate before done: list each changed file and why its lines exist. If the diff is larger than needed, shrink it.

## 5. Destructive retries

Reported on earlier V4.1 builds: a wrong argument name led to deleting and recreating files.

- On a failed tool call, read the error and fix the arguments in place. Never delete or recreate files, reset git, or wipe directories to recover.
- Retry a failed call at most once, and only with a changed approach.
- Ask before anything irreversible: deletion, force-push, reset, dropping data, deploy.

## 6. Evidence before "done"

- Run the real check and paste the command and result in the same message as the claim.
- If a check was not run or failed, say so plainly. Never call unverified work complete.
- Label claims as measured, inferred, or guessed.

## 7. Reasoning loss and long-run drift

- Long sessions lose attention: after ~12-15 turns or when context passes ~60-70%, write state to `PROGRESS.md`/`STATE.md` and continue in a fresh session (`ds-context-reset`, `ds-ledger`).
- OpenCode's DeepSeek defaults restore `reasoning_content` on tool-call turns. If a gateway drops it, the model re-derives everything each turn; start fresh with the state file instead of repeating the loop.
- Never try to reconstruct hidden reasoning. Keep decisions in the visible state file.

## Hard stops

- Same fix fails twice -> stop and use `ds-unstick`.
- Same tool call repeats -> stop and report.
- 2 verify rounds without a pass -> report the blocker with evidence.
- Any destructive action -> ask first.
- Checks pass and scope matches -> finish; do not keep polishing.
