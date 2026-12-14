# ARC Prize acquisition validation

- Leaderboard Page: <https://arcprize.org/leaderboard>
- Evaluations Export: <https://arcprize.org/media/data/evaluations.json>
- Models Export: <https://arcprize.org/media/data/models.json>
- Datasets Export: <https://arcprize.org/media/data/datasets.json>
- Evaluations evidence: `sha256:b0b9000168f9a943d5c6802be872be43651bea4829d7b96f8cb750d65ed5c4b4`
- Models evidence: `sha256:87baf3f08a5a98a4682a7f67bb94a68c6fdeb140501bd228ae405748576c50c9`
- Datasets evidence: `sha256:ad1595f5e707a715afe36f49d918c5de085a11246ae53029dfead5ecc17731b6`
- Page evidence: `sha256:5fd2c7dfaf7110b25ec2c5b0c7aeea9d0963148fdcfe71b12acf1860802e477d`
- Observed at: 2026-12-14T13:33:20.195Z

## Exact counts

| Check | Count |
|---|---:|
| Total evaluation rows (all splits) | 1421 |
| Total models in models.json | 428 |
| Total datasets in datasets.json | 8 |
| Total v2_Semi_Private evaluations | 330 |
| Promoted v2_Semi_Private rows (display=true) | 324 |
| Promoted cost records (USD/task) | 324 |
| Canonically resolved rows | 206 |
| Canonically unresolved rows | 118 |
| Canonically unresolved models | 118 |
| Excluded candidate rows | 8 |

## CandidateResults per benchmark

| Benchmark | Split Version | Promoted Rows |
|---|---|---:|
| `arc-agi-2` | `ARC-AGI-2-v2_Semi_Private` | 324 |

## Completeness and machine cross-checks

- Model completeness: All 324/324 promoted evaluation rows matched a declared modelId in `models.json`. Missing model IDs: 0.
- Scope restriction: Only `v2_Semi_Private` (ARC-AGI-2) with `display=true` is promoted per user ruling 2026-08-22 (plan D1). Other splits (v1_*, v2_Public_Eval, v2_Private_Eval, v3_*) are preserved in raw content-addressed artifacts and not mixed into `arc-agi-2`.
- Cost coverage: 324/324 promoted rows carry numeric `costPerTask` (preserved as `AGENT_TASK` / `USD_PER_TASK`).
- Page evidence captured: `https://arcprize.org/leaderboard` captured with method `DOM` for human spot-check audit.

## Identity and effort policy

Exact catalog resolution succeeded for 206/324 promoted rows (118 unresolved rows across 118 distinct model names).
Effort tiers are derived from the model display name trailing parentheticals using the canonical effort policy (`max/xhigh/high/medium/low/non-reasoning`). Reasoning-off indicators (`(None)`, `(Thinking, None)`) are filed as `non-reasoning` per §4.4 rule 2. Non-effort parentheticals such as token budgets (`Thinking 16K`, `120K`) remain null effort without illegal profile IDs.

## Excluded rows

| Reason | Excluded Rows |
|---|---:|
| ARC published both Minimal and Low labels for this model; minimal cannot represent low. | 7 |
| Unrecognised configuration segment "Refinement" has not been reviewed as an effort tier. | 1 |

### ARC published both Minimal and Low labels for this model; minimal cannot represent low. (7 rows)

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
- Yi-Chia Chen @ Fields Model

## Snapshot delta

| Check | Previous | Refreshed | Delta |
|---|---:|---:|---:|
| Candidate rows | 324 | 324 | +0 |
| Cost records | 324 | 324 | +0 |
| Canonically unresolved models | 118 | 118 | +0 |

Previous content-addressed artifacts remain preserved; this report compares the prior tracked snapshot with the refreshed snapshot.

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `arc-prize`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| Claude Opus 4.5 (Thinking, 16K) | `arc-prize:arc-agi-2:claude-opus-4-5-20251101-thinking-16k:arc-agi-2-v2-semi-private` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (Thinking, 64K) | `arc-prize:arc-agi-2:claude-opus-4-5-20251101-thinking-64k:arc-agi-2-v2-semi-private` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (Thinking, 8K) | `arc-prize:arc-agi-2:claude-opus-4-5-20251101-thinking-8k:arc-agi-2-v2-semi-private` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| GLM-5.2 | `arc-prize:arc-agi-2:glm-5-2:arc-agi-2-v2-semi-private` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| GPT-5.2 | `arc-prize:arc-agi-2:gpt-5-2-2025-12-11-thinking-none:arc-agi-2-v2-semi-private` | — | `xhigh` | biobasicsbench | biobasicsbench:openai-gpt-5-2-xhigh |
| GPT-5.2 (Refinement) | `arc-prize:arc-agi-2:johan-land-gpt-5-2-refine:arc-agi-2-v2-semi-private` | — | `xhigh` | biobasicsbench | biobasicsbench:openai-gpt-5-2-xhigh |
| Inkling | `arc-prize:arc-agi-2:thinky-inkling:arc-agi-2-v2-semi-private` | — | `max` | livebench | livebench-2026-11-06:livebench-browser:inkling |

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
