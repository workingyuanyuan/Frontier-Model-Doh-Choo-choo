# ARC Prize acquisition validation

- Leaderboard Page: <https://arcprize.org/leaderboard>
- Evaluations Export: <https://arcprize.org/media/data/evaluations.json>
- Models Export: <https://arcprize.org/media/data/models.json>
- Datasets Export: <https://arcprize.org/media/data/datasets.json>
- Evaluations evidence: `sha256:1bf5df7df95e1c99b87d1e6d71884d151e81cb92ccc7c5466a1f7583d378ead3`
- Models evidence: `sha256:7ec1928db9e57b0366b5042e75edab9d429a4c8da55154d7adf38bcb5c82f289`
- Datasets evidence: `sha256:3f546dc48e753018129ec500496c275f480a100cc6c2eb72986e30b6dd872ad6`
- Page evidence: `sha256:46f70d67ce2d69b01cb74bc21461fa0aa2f9dec6eb25db8a3c001988c289cab8`
- Observed at: 2026-12-22T02:07:29.572Z

## Exact counts

| Check | Count |
|---|---:|
| Total evaluation rows (all splits) | 1533 |
| Total models in models.json | 463 |
| Total datasets in datasets.json | 9 |
| Total v2_Semi_Private evaluations | 349 |
| Promoted v2_Semi_Private rows (display=true) | 343 |
| Promoted cost records (USD/task) | 343 |
| Canonically resolved rows | 226 |
| Canonically unresolved rows | 117 |
| Canonically unresolved models | 117 |
| Excluded candidate rows | 8 |

## CandidateResults per benchmark

| Benchmark | Split Version | Promoted Rows |
|---|---|---:|
| `arc-agi-2` | `ARC-AGI-2-v2_Semi_Private` | 343 |

## Completeness and machine cross-checks

- Model completeness: All 343/343 promoted evaluation rows matched a declared modelId in `models.json`. Missing model IDs: 0.
- Scope restriction: Only `v2_Semi_Private` (ARC-AGI-2) with `display=true` is promoted per user ruling 2026-08-22 (plan D1). Other splits (v1_*, v2_Public_Eval, v2_Private_Eval, v3_*) are preserved in raw content-addressed artifacts and not mixed into `arc-agi-2`.
- Cost coverage: 343/343 promoted rows carry numeric `costPerTask` (preserved as `AGENT_TASK` / `USD_PER_TASK`).
- Page evidence captured: `https://arcprize.org/leaderboard` captured with method `DOM` for human spot-check audit.

## Identity and effort policy

Exact catalog resolution succeeded for 226/343 promoted rows (117 unresolved rows across 117 distinct model names).
Effort tiers are derived from the model display name trailing parentheticals using the canonical effort policy (`max/xhigh/high/medium/low/non-reasoning`). Reasoning-off indicators (`(None)`, `(Thinking, None)`) are filed as `non-reasoning` per §4.4 rule 2. Non-effort parentheticals such as token budgets (`Thinking 16K`, `120K`) remain null effort without illegal profile IDs.

## Excluded rows

| Reason | Excluded Rows |
|---|---:|
| The source published both Minimal and Low for this model; minimal cannot represent low (SPEC §4.4 rule 2 exception, user decision 2026-08-22). | 7 |
| Unrecognised configuration segment "Refinement" has not been reviewed as an effort tier. | 1 |

### The source published both Minimal and Low for this model; minimal cannot represent low (SPEC §4.4 rule 2 exception, user decision 2026-08-22). (7 rows)

- Gemini 3.5 Flash-Lite (Minimal) (`google-gemini-3-5-flash-lite`)
- Gemini 3.6 Flash (Minimal) (`google-gemini-3-6-flash`)
- Gemini 3 Flash (Preview, Minimal) (unresolved)
- GPT-5 (Minimal) (unresolved)
- GPT-5 Mini (Minimal) (unresolved)
- GPT-5 Nano (Minimal) (unresolved)
- Inkling Small (Minimal) (`thinking-machines-inkling-small`)

### Unrecognised configuration segment "Refinement" has not been reviewed as an effort tier. (1 row)

- GPT-5.2 (Refinement) (`openai-gpt-5-2`)

## Unresolved model names

- ARChitects
- Claude Haiku 4.5
- Claude Haiku 4.5 (Thinking 16K)
- Claude Haiku 4.5 (Thinking 1K)
- Claude Haiku 4.5 (Thinking 32K)
- Claude Haiku 4.5 (Thinking 8K)
- Claude Opus 4
- Claude Opus 4 (Thinking 16K)
- Claude Opus 4 (Thinking 1K)
- Claude Opus 4 (Thinking 8K)
- Claude Sonnet 3.7
- Claude Sonnet 3.7 (16K)
- Claude Sonnet 3.7 (1K)
- Claude Sonnet 3.7 (8K)
- Claude Sonnet 4
- Claude Sonnet 4 (Thinking 16K)
- Claude Sonnet 4 (Thinking 1K)
- Claude Sonnet 4 (Thinking 8K)
- Claude Sonnet 4.5
- Claude Sonnet 4.5 (Thinking 16K)
- Claude Sonnet 4.5 (Thinking 1K)
- Claude Sonnet 4.5 (Thinking 32K)
- Claude Sonnet 4.5 (Thinking 8K)
- Codex Mini (Latest)
- DeepSeek R1
- DeepSeek R1 (05/28)
- DeepSeek V3.2
- DeepSeek V4.1 Flash (High)
- DeepSeek V4.1 Flash (Low)
- DeepSeek V4.1 Flash (Max)
- DeepSeek V4.1 Flash (None)
- Dots3-Note Preview (Max)
- Gemini 1.5 Pro
- Gemini 2.0 Flash
- Gemini 2.5 Flash (Preview, Thinking 16K)
- Gemini 2.5 Flash (Preview, Thinking 1K)
- Gemini 2.5 Flash (Preview, Thinking 24K)
- Gemini 2.5 Flash (Preview, Thinking 8K)
- Gemini 2.5 Flash (Preview)
- Gemini 2.5 Pro (Thinking 16K)
- Gemini 2.5 Pro (Thinking 1K)
- Gemini 2.5 Pro (Thinking 32K)
- Gemini 2.5 Pro (Thinking 8K)
- Gemini 3 Deep Think (2/26)
- Gemini 3 Deep Think (Preview) ²
- Gemini 3 Flash (Preview, High)
- Gemini 3 Flash (Preview, Low)
- Gemini 3 Flash (Preview, Medium)
- Gemini 3 Flash (Preview, Minimal)
- Gemini 3 Pro
- Gemini 3 Pro (Refinement)
- Gemini 3.1 Pro (Preview)
- GLM-5
- GPT-4.1
- GPT-4.1 Mini
- GPT-4.1 Nano
- GPT-4.5
- GPT-4o
- GPT-4o Mini
- GPT-5 (High)
- GPT-5 (Low)
- GPT-5 (Medium)
- GPT-5 (Minimal)
- GPT-5 Mini (High)
- GPT-5 Mini (Low)
- GPT-5 Mini (Medium)
- GPT-5 Mini (Minimal)
- GPT-5 Nano (High)
- GPT-5 Nano (Low)
- GPT-5 Nano (Medium)
- GPT-5 Nano (Minimal)
- GPT-5 Pro
- GPT-5.1 (Thinking, High)
- GPT-5.1 (Thinking, Low)
- GPT-5.1 (Thinking, Medium)
- GPT-5.1 (Thinking, None)
- GPT-5.6 Luna 2026-07-30 (High)
- GPT-5.6 Luna 2026-07-30 (Low)
- GPT-5.6 Luna 2026-07-30 (Max)
- GPT-5.6 Luna 2026-07-30 (Medium)
- GPT-5.6 Luna 2026-07-30 (None)
- GPT-5.6 Luna 2026-07-30 (XHigh)
- Grok 3
- Grok 3 Mini (Low)
- Grok 4 (Fast Reasoning)
- Grok 4 (Refinement)
- Grok 4 (Thinking)
- Grok 4.20 (Reasoning)
- Human Panel
- Icecuber
- Kimi K2.5
- Llama 4 Maverick
- Llama 4 Scout
- Magistral Medium
- Magistral Medium (Thinking)
- Magistral Small
- Mercury 3 Preview (High)
- Mercury 3 Preview (Instant)
- Mercury 3 Preview (Low)
- Mercury 3 Preview (Medium)
- MiniMax M2.5
- NVARC
- o1-mini
- o1-preview
- o3 (High)
- o3 (Low)
- o3 (Medium)
- o3-mini (Low)
- o3-mini (Medium)
- o3-pro (High)
- o3-pro (Low)
- o3-pro (Medium)
- o4-mini (High)
- o4-mini (Low)
- o4-mini (Medium)
- Qwen3-235B-A22B Instruct (25/07)
- Tiny Recursion Model (TRM)

## Snapshot delta

| Check | Previous | Refreshed | Delta |
|---|---:|---:|---:|
| Candidate rows | 333 | 343 | +10 |
| Cost records | 333 | 343 | +10 |
| Canonically unresolved models | 117 | 117 | +0 |

Previous content-addressed artifacts remain preserved; this report compares the prior tracked snapshot with the refreshed snapshot.

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `arc-prize`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| Amazon Ergo 1.0 | `arc-prize:arc-agi-2:amazon-ergo-1-0-standard:arc-agi-2-v2-semi-private` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Claude Opus 4.5 (Thinking, 16K) | `arc-prize:arc-agi-2:claude-opus-4-5-20251101-thinking-16k:arc-agi-2-v2-semi-private` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (Thinking, 64K) | `arc-prize:arc-agi-2:claude-opus-4-5-20251101-thinking-64k:arc-agi-2-v2-semi-private` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (Thinking, 8K) | `arc-prize:arc-agi-2:claude-opus-4-5-20251101-thinking-8k:arc-agi-2-v2-semi-private` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| GLM-5.2 | `arc-prize:arc-agi-2:glm-5-2:arc-agi-2-v2-semi-private` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| GPT-5.2 | `arc-prize:arc-agi-2:gpt-5-2-2025-12-11-thinking-none:arc-agi-2-v2-semi-private` | — | `xhigh` | biobasicsbench | biobasicsbench:openai-gpt-5-2-xhigh |
| GPT-5.2 (Refinement) | `arc-prize:arc-agi-2:johan-land-gpt-5-2-refine:arc-agi-2-v2-semi-private` | — | `xhigh` | biobasicsbench | biobasicsbench:openai-gpt-5-2-xhigh |
| Inkling | `arc-prize:arc-agi-2:thinky-inkling:arc-agi-2-v2-semi-private` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
