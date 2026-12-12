# Scale RSI Bench acquisition validation

- Source https://labs.scale.com/leaderboard/rsi-bench
- Observed 2026-12-12T03:02:55.742Z
- Evidence `sha256:e84fa38833d3f7430a165cf66140ad850da77ddb2d80b295f0998aa0fca18f76`
- Rendered rows 13; embedded rows 13; candidates 13.
- Unresolved catalog identities (2): DeepSeek V4.1 Flash (terminus-2) max; GLM-5.3 (terminus-2) max.
- Methodology: 45 LLM R&D tasks. Each attempt's normalized score is the share of the gap closed between the task's calibrated baseline and its theoretical best on a hidden test; the headline averages a model's attempts within each task, then across tasks. Scale schedules three attempts per model and task (a few model-task results use two while reruns are pending), so attempts is 3. No benchmark version is published, so it remains null.
- Each model runs in one harness at the effort shown in its label; effort and harness are taken only from labels of the form "<model> (<harness>) <effort>", and the model part must match the catalog exactly. Unpublished tools, thinking, context and quantization remain null. Row createdAt is retained in provenance and is not treated as a score publication timestamp.
- Attempt scores may be negative (floor -100). A mean outside 0-100 stops materialization until a scoring decision is recorded.
- Published confidenceInterval_upper fields are retained verbatim in artifact metadata and field provenance. No confidence level or lower bound is inferred.

## Exact model identities

| Source model | Canonical identity | Source effort | Source harness |
|---|---|---|---|
| Claude Fable 5.2 (claude-code) max | anthropic-claude-fable-5-2 | max | claude-code |
| Claude Opus 5.5 (claude-code) max | anthropic-claude-opus-5-5 | max | claude-code |
| Claude Sonnet 5.5 (claude-code) max | anthropic-claude-sonnet-5-5 | max | claude-code |
| DeepSeek V4.1 Flash (terminus-2) max | null | max | terminus-2 |
| Gemini 4 Carbon (antigravity-sdk) high | google-gemini-4-carbon | high | antigravity-sdk |
| GLM-5.3 (terminus-2) max | null | max | terminus-2 |
| GPT-6.1 Sol (codex) max | openai-gpt-6-1-sol | max | codex |
| GPT-6.2 Astra (codex) max | openai-gpt-6-2-astra | max | codex |
| GPT-6 Astra (codex) max | openai-gpt-6-astra | max | codex |
| Grok 4.7 (grok-build) xhigh | xai-grok-4-7 | xhigh | grok-build |
| Kimi K3 (terminus-2) max | moonshot-kimi-k3 | max | terminus-2 |
| Muse Wonder (muse-code) xhigh | meta-muse-wonder | xhigh | muse-code |
| Qwen3.8-Max (terminus-2) max | alibaba-qwen3-8-max | max | terminus-2 |

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `scale-rsi-bench`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

- None.

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
