# Scale AI4Sci-Bench acquisition validation

- Source https://labs.scale.com/leaderboard/ai4sci (scores); https://raw.githubusercontent.com/scaleapi/ai4sci-benchmark-public/main/assets/charts/leaderboard_light.svg (effort and harness)
- Observed 2026-12-12T03:02:57.891Z
- Evidence page `sha256:0d190e31c2fd487470c40c1134d1d2b6c594f584187ed30b7578f50f94a850d7`; chart `sha256:e7e790bb5fca70b4d319ffd63ed4ee03fef6e9ae5033ea30646a5429ffc80969`
- Rendered rows 10; embedded rows 10; chart arms 10; candidates 10.
- Unresolved catalog identities (0): none.
- Methodology: Pass@1, the share of single attempts that pass, over 100 end-to-end scientific analysis tasks with three attempts per task. Each model runs in its developer's harness; three models also ran at a higher reasoning effort. No benchmark version is published, so it remains null.
- The Scale page names each arm by model only. Effort and harness come from the organizer's repository chart; each page row is joined to the unused chart arm with the same model name and the same score to 0.1. The run stops when the page and chart row counts differ, a page row has no chart arm or a chart arm is left unmatched.
- Arms sharing model and score are paired in listed order; the pairing preserves every published score either way (1): GPT-6.2 Astra 24.3: page row 0 paired with chart arm 0 (high); remaining 1 (max).
- Published confidenceInterval_upper fields are retained verbatim in artifact metadata and field provenance, not in scores. No confidence level or lower bound is inferred.

## Exact model identities

| Source model | Canonical identity | Effort | Harness | Pass@1 |
|---|---|---|---|---:|
| Fable-5.1 | anthropic-claude-fable-5-1 | high | Claude Code | 3.7 |
| Fable-5.2 | anthropic-claude-fable-5-2 | high | Claude Code | 16.7 |
| Fable-5.2 | anthropic-claude-fable-5-2 | max | Claude Code | 20.3 |
| Gemini-4 Carbon | google-gemini-4-carbon | high | Antigravity CLI | 11.7 |
| Gemini-4 Neon | google-gemini-4-neon | high | Gemini CLI | 11.7 |
| Gemini-4 Neon | google-gemini-4-neon | xhigh | Gemini CLI | 14.3 |
| GPT-6.2 Astra | openai-gpt-6-2-astra | high | Codex | 24.3 |
| GPT-6.2 Astra | openai-gpt-6-2-astra | max | Codex | 24.3 |
| GPT-6 Astra | openai-gpt-6-astra | high | Codex | 5.7 |
| Opus-5.5 | anthropic-claude-opus-5-5 | high | Claude Code | 7.3 |

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `scale-ai4sci-bench`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

- None.

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
