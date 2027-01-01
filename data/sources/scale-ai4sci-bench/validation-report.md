# Scale AI4Sci-Bench acquisition validation

- Source https://labs.scale.com/leaderboard/ai4sci
- Observed 2027-01-01T02:57:26.631Z
- Evidence `sha256:d34b49071457a6a7263298ed352d234cbc65480647543b1b0215139ad8a1285a`
- Rendered rows 9; embedded rows 9; candidates 9.
- Unresolved catalog identities (0): none.
- Methodology: Pass@1, the share of single attempts that pass, over 100 end-to-end scientific analysis tasks with three attempts per task. Each model runs in its developer's harness. No benchmark version is published, so it remains null.
- The leaderboard page is the only source. Effort and harness come from labels of the form "<model> (<harness>) <effort>", and the model part must match the catalog exactly. The run stops when a label does not name both. The organizer repository chart is not read: it can list arms the leaderboard omits, and the reverse.
- Published confidenceInterval_upper fields are retained verbatim in artifact metadata and field provenance, not in scores. No confidence level or lower bound is inferred.

## Exact model identities

| Source model | Canonical identity | Effort | Harness | Pass@1 |
|---|---|---|---|---:|
| Claude Fable 5.1 (Claude Code) high | anthropic-claude-fable-5-1 | high | Claude Code | 3.7 |
| Claude Fable 5.2 (Claude Code) max | anthropic-claude-fable-5-2 | max | Claude Code | 20.3 |
| Claude Opus 5.5 (Claude Code) high | anthropic-claude-opus-5-5 | high | Claude Code | 7.3 |
| Claude Opus 5.6 (Claude Code) max | anthropic-claude-opus-5-6 | max | Claude Code | 32.7 |
| Gemini 4 Carbon (Antigravity CLI) high | google-gemini-4-carbon | high | Antigravity CLI | 11.7 |
| Gemini 4 Neon (Gemini CLI) xhigh | google-gemini-4-neon | xhigh | Gemini CLI | 14.3 |
| GPT 6.2 Astra (Codex) max | openai-gpt-6-2-astra | max | Codex | 24.3 |
| GPT 6.3 Astra (Codex) max | openai-gpt-6-3-astra | max | Codex | 34 |
| GPT 6 Astra (Codex) high | openai-gpt-6-astra | high | Codex | 5.7 |

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `scale-ai4sci-bench`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

- None.

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
