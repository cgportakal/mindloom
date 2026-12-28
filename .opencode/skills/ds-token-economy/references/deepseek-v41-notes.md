# DeepSeek V4.1 notes (checked December 2026)

Perishable facts behind `ds-token-economy`, `ds-effort-router`, and `ds-v41-guardrails`. Re-check before relying on exact numbers or prices.

## Model and thinking effort

- Current free/standard Flash build in OpenCode is DeepSeek V4.1 Flash 1214 (`deepseek-v4.1-flash`, canonical build released 2026-12-14). The `deepseek-v4.1-flash-free` alias follows the newest free build.
- Thinking mode is on by default. Public effort presets: `low` = 50, `high` = 75 (default), `max` = 100 on an internal 1-100 scale.
- Effort is encoded at the start of the tokenized prompt in thinking mode. Changing effort mid-conversation, or using different efforts across sibling agents sharing a prompt, invalidates the cached prefix.
- Effort sweep reported by DeepSeek: average across eight reasoning evals rose 67.1% -> 76.3% from effort 25 to 100; DSWE 66.0% -> 74.2%; Terminal-Bench 2.1 82.4% -> 90.6%. Output tokens grew ~2.5x. Most quality landed in the 60-80 range; 100 lengthened agent trajectories ~1.6-1.8x for smaller gains.
- In thinking mode, temperature and presence/frequency penalties are ignored; `top_p` minimum is 0.95. Tools require returning the assistant's complete `reasoning_content`; dropping it makes the model re-derive everything each turn. OpenCode's DeepSeek defaults handle `requireReasoning`.
- Build 1017 reports: thinking off broke short replies; wrong argument names sometimes caused destructive delete-and-recreate retries. 1214 is better; keep the destructive-retry guard anyway.

## Prompt caching and cost

- DeepSeek prompt caching is automatic and best-effort; only matching prefix tokens hit. Reported cache block granularity is 64 tokens (some providers list a 256-token minimum).
- Off-peak DeepSeek list prices around Dec 2026 (USD / 1M tokens, verify current): input miss $0.15, cache hit $0.003, output $0.60. Peak windows are higher. Reasoning tokens are billed as output.
- Cache hit ratio on long healthy agent sessions should be above ~85-90%.
- Cache breakers: changed system prompt/instruction files, changed tool list or order, added/removed MCP or plugin, model or effort switch, mid-session compaction, rewriting old messages, switching provider mid-session, long pauses beyond cache lifetime.
- Compaction threshold matters: on a 1M model, OpenCode defaults compress at 85% of the window; one study estimated the cost-optimal threshold for DeepSeek Flash near 200k tokens for a typical growing session. Compaction at natural breaks beats compacting mid-task.

## OpenCode behavior (V2 docs)

- Variants are selected as `provider/model#variant`, e.g. `--model opencode-go/deepseek-v4.1-flash#max`; available variant names come from the model catalog, not guessed.
- Compaction config: `auto` (default true), `keep.tokens` (default 15000), `buffer` (default "15%", minimum 16k), `background` (default true). Background summaries cost tokens even if never applied.
- `references` in `opencode.json(c)` can mount local directories or Git repos for retrieval-first work; see the `verify-with-docs` skill.
- Skills are listed in the system prompt as name + description every step. Keep skill descriptions short; this is why this pack adds only a few focused skills.

## Reported V4.1 Flash failure modes (Loreto, checked 2026-11-22)

1. Verifies without end: 33-50 turns to add one config field; answer in hand by turn 12. Counter: edit first, verify once with a fixed list, max 2 finish rounds.
2. Repeated phrase until token limit ("Let me run."): 2 of 65 rounds. Counter: bounded output, stop on repeat, report.
3. Stops at a colon without a tool call ("Now I will list the files:"). Counter: call tools with no lead-in sentence.
4. Scope creep: wrote 12x more than requested in one memory test. Counter: every changed line traces to the request; scope gate.
5. Loses reasoning if a gateway drops `reasoning_content`; re-derives every turn. Counter: keep a gateway that preserves it, or start a fresh session with a state file.

## Sources

- DeepSeek V4.1 Flash model card / encoding README (Hugging Face): effort prefix and budget mapping.
- DeepSeek API docs: thinking mode, context caching, pricing.
- OpenCode docs: `/docs/models`, `/docs/compaction`, `/docs/references`, `/docs/skills`.
- baudwell.com/blog/deepseek-context-caching (2026-12-07) and digitalocean.com DeepSeek V4.1 Flash cache measurement (2026-09-24).
- modelflare.dev DeepSeek V4.1 Flash review/pricing (2026-09-10): effort sweep and token growth.
- lucasrosewinters.com/writing/what-a-night-of-agents-costs (2026-10-06): compaction cost model.
- loreto.io/harnesses/deepseek-v4.1-flash (checked 2026-11-22): reported failure modes.
- znlgis/my-opencode-deepseek-config (Dec 2026): OpenCode v2 x DeepSeek token-efficiency config measurements.
