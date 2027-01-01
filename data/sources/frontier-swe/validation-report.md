# FrontierSWE V2 acquisition validation

- Source: <https://www.frontierswe.com/>
- Evidence: `sha256:d7a67ea22683d046d5c85d83dbaf2f8f81d3b64c4f8b07011e27b8c5566e8549`
- Complete mean@5 configurations: 30; coverage matrix identities matched.
- Server-rendered leaderboard rows cross-checked at displayed precision: 10.
- Methodology: Scores across all 34 tasks. Each model runs 5 trials per task with a 20-hour budget.
- Unresolved catalog names: DeepSeek V4 Flash Vision Exp, GLM-5.3, Qwen3.8-Max-0902.

The embedded entries.abs.mean array supplies all configurations, including models hidden by the default Best filter. Scores are already percentages (0–100). Raw effort remains null because the source does not publish it. Harness and five trials are retained as provenance. The benchmark mapping limits these results to manual profile comparisons.

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `frontier-swe`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| Claude Fable 5 | `frontier-swe:frontier-swe-v2:claude-fable-5-proximus` | — | `max` | arc-prize | arc-prize:arc-agi-2:anthropic-claude-fable-5-max:arc-agi-2-v2-semi-private |
| Claude Fable 5.1 | `frontier-swe:frontier-swe-v2:claude-fable-5-1-proximus` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:fable51-max |
| Claude Fable 5.2 | `frontier-swe:frontier-swe-v2:claude-fable-5-2-proximus` | — | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:claude-fable-5-2-max-default-fallback |
| Claude Haiku 5.5 | `frontier-swe:frontier-swe-v2:claude-haiku-5-5-proximus` | — | `max` | artificial-analysis | artificial-analysis:aa-3d-v2:claude-haiku-5-5 |
| Claude Opus 5 | `frontier-swe:frontier-swe-v2:claude-opus-5-proximus` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| Claude Opus 5.5 | `frontier-swe:frontier-swe-v2:claude-opus-5-5-proximus` | — | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:claude-opus-5-5-max-default-fallback |
| Claude Sonnet 5.5 | `frontier-swe:frontier-swe-v2:claude-sonnet-5-5-proximus` | — | `max` | anthropic-releases | anthropic-releases:sonnet-5-5:cursorbench-4:sonnet55-max |
| Gemini 3.7 Flash | `frontier-swe:frontier-swe-v2:gemini-3-7-flash-proximus` | — | `high` | arc-prize | arc-prize:arc-agi-2:google-gemini-3-7-flash-high:arc-agi-2-v2-semi-private |
| Gemini 3.8 Flash | `frontier-swe:frontier-swe-v2:gemini-3-8-flash-proximus` | — | `high` | arc-prize | arc-prize:arc-agi-2:google-gemini-3-8-flash-high:arc-agi-2-v2-semi-private |
| Gemini 4 Argon | `frontier-swe:frontier-swe-v2:gemini-4-argon-proximus` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:ale-claw-gemini-4-argon-reasoning-high:1-1 |
| Gemini 4 Carbon | `frontier-swe:frontier-swe-v2:gemini-4-carbon-proximus` | — | `high` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:gemini-4-carbon-high |
| Gemini 4 Hydrogen | `frontier-swe:frontier-swe-v2:gemini-4-hydrogen-proximus` | — | `xhigh` | agents-last-exam | agents-last-exam:agents-last-exam:antigravity-cli-gemini-4-hydrogen-reasoning-xhigh:1-1 |
| Gemini 4 Neon | `frontier-swe:frontier-swe-v2:gemini-4-neon-proximus` | — | `high` | arc-prize | arc-prize:arc-agi-2:google-gemini-4-neon-high:arc-agi-2-v2-semi-private |
| Gemini Helium | `frontier-swe:frontier-swe-v2:gemini-helium-proximus` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:gemini-helium |
| GLM-5.3 Flash | `frontier-swe:frontier-swe-v2:glm-5-3-flash-proximus` | — | `max` | arc-prize | arc-prize:arc-agi-2:zai-glm-5-3-flash-max:arc-agi-2-v2-semi-private |
| GPT-5.6 Sol | `frontier-swe:frontier-swe-v2:gpt-5-6-sol-proximus` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-5-6-sol-reasoning-max:1-1 |
| GPT-6 Astra | `frontier-swe:frontier-swe-v2:gpt-6-astra-proximus` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-astra-reasoning-max:1-1 |
| Grok 4.6 | `frontier-swe:frontier-swe-v2:grok-4-6-proximus` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:xai-grok-4-6-xhigh:arc-agi-2-v2-semi-private |
| Grok 4.7 | `frontier-swe:frontier-swe-v2:grok-4-7-proximus` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:xai-grok-4-7-xhigh:arc-agi-2-v2-semi-private |
| Grok 5 | `frontier-swe:frontier-swe-v2:grok-5-proximus` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:grok-5 |
| Inkling | `frontier-swe:frontier-swe-v2:inkling-proximus` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| Inkling 2 Small | `frontier-swe:frontier-swe-v2:inkling-2-small-proximus` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Kimi K3 | `frontier-swe:frontier-swe-v2:kimi-k3-proximus` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:kimi-code-kimi-k3-reasoning-max:1-1 |
| Muse Spark 1.2 | `frontier-swe:frontier-swe-v2:muse-spark-1-2-proximus` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:muse-spark-1-2 |
| Muse Spark 1.3 | `frontier-swe:frontier-swe-v2:muse-spark-1-3-proximus` | — | `max` | artificial-analysis | artificial-analysis:aa-3d-v2:muse-spark-1-3 |
| Muse Wonder | `frontier-swe:frontier-swe-v2:muse-wonder-proximus` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:muse-wonder |
| Qwen3.8-Max | `frontier-swe:frontier-swe-v2:qwen3-8-max-proximus` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
