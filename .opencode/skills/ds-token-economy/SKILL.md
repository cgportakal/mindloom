---
name: ds-token-economy
description: "OpenCode'da DeepSeek V4.1 için token ve maliyet disiplini: önbellek güvenli oturumlar, en az bağlam okuma, sınırlı araç çıktısı, ucuz sıkıştırma ve kısa raporlar. Uzun oturumlarda, büyük depolarda, maliyet veya bağlam penceresi endişesi olduğunda ya da kullanıcı token tasarrufu istediğinde kullanın."
---

# DeepSeek V4.1 token economy

Spend fewer input, reasoning, and output tokens without lowering quality. Order of leverage: don't send it > reuse it from the prompt cache > summarize it > read it once.

## 1. Protect the prompt cache

DeepSeek caches matching prompt prefixes automatically, and cache hits cost a small fraction of missed input (about 50x cheaper on DeepSeek list prices; cached input is the cheapest token class). Anything that changes the start of a request turns the next call into a cold miss.

- Pick model, reasoning effort/variant, tools, and MCP servers at the start of a task. Do not switch them mid-session or across sibling workers that share a prompt.
- Keep the fixed prefix stable: do not edit `AGENTS.md`/instructions or add/remove tools, plugins, or MCP servers during a session.
- Never put timestamps, random IDs, per-turn counters, or freshly generated summaries at the top of a prompt. Put dynamic context last.
- Append, do not rewrite. Corrections go in a new message, not edits to earlier turns.
- Keep a session on one provider. Avoid gateways or routers that rotate upstream per request.
- New task, new session. One cold start is cheaper than carrying unrelated history and compacting repeatedly.

If the cache hit rate drops, inspect prefix mutations first: tool-order or tool-set change, date/time line, effort switch, model switch, instruction-file edit, or compaction.

## 2. Context diet

- Search before reading: `grep`/`glob` to locate, then `read` only the needed range with offset/limit. Do not load whole large files or entire logs "to be safe".
- If `.opencode/codemap.md` exists, read it first. Use the `codemap` skill to create one for an unfamiliar repo.
- Batch independent read-only calls in parallel; keep edits and dependent calls serial.
- Cap shell output at the command, not after it enters context. PowerShell: `... | Select-Object -First 80`; git: `--oneline -20`, `--no-pager`; tests: quiet/summary flags and only the failing tail.
- If output might exceed ~200 lines, save it to a temp file and read slices. Keep the path and relevant lines in context, not the whole dump.
- Send broad exploration, audits, and wide searches to subagents. Ask for "short conclusion + file paths only" and do not paste raw subagent output back.
- Do not re-read files you just edited. Keep a short state note for facts you need later.
- Reuse existing code, fixtures, and docs instead of generating new boilerplate.

## 3. Compact on purpose

- OpenCode auto-compaction is lossy. Compact at task boundaries, not mid-edit; a rewritten conversation starts with a cold cache.
- Before compaction, when context is roughly 60-70% full, or after ~10-15 turns: write `PROGRESS.md` with goal, done, changed files, decisions, invariants, next 3 steps, and open questions. Then continue with `ds-context-reset` or `ds-ledger`; a fresh session reading that file is usually cheaper and more accurate than an oversized stale one.
- OpenCode defaults: `compaction.auto: true`, `keep.tokens: 15000`, `buffer: "15%"`, `background: true`. Background summaries cost tokens even when unused. Only tune these at the user's request after reading the OpenCode docs; do not edit config unasked.

## 4. Output discipline

- Report in short bullets: goal (one line), changes with paths, checks with actual output, blockers. No restating the request, no narrating obvious tool calls, no essays.
- For code, show the diff or changed function, not the whole file.
- Never repeat a passing test or rerun the same search.
- Do not end with a long recap of what the user already saw.

## 5. Measure, don't guess

- When usage data is available, watch: cache hit rate (`prompt_cache_hit_tokens / prompt_tokens`, or `usage.prompt_tokens_details.cached_tokens` on OpenAI-compatible routes), output/reasoning tokens, turns per accepted task.
- Healthy long session: above 85-90% cached input on steady turns. If lower, fix prefix mutation before blaming the model.
- Cost order on DeepSeek list prices: cache hit << missed input < output/reasoning (reasoning is billed as output). Reduce misses and needless turns first; do not cut the one real verification step to save tokens.

## Do not

- Do not change reasoning effort mid-session to "save tokens".
- Do not default to `max` effort; use `ds-effort-router`.
- Do not skip verification; a false "done" costs more than the check.

See `references/deepseek-v41-notes.md` for the dated facts and sources behind these rules.
