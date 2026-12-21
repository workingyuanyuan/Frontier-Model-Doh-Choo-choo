# Artificial Analysis acquisition validation

- Evaluation pages combined: `omniscience`, `gdpval-aa`, `gdp-pdf`, `apex-agents-aa`, `aa-briefcase`, `mka`, `critpt`, `tau3-banking`, `gpqa-diamond`, `humanitys-last-exam`, `ifbench`, `scicode`, `terminalbench-v2-1`, `artificial-analysis-long-context-reasoning`, `mmmu-pro`, `aa-analyst-agent`, `automationbench-aa`, `enterprise-ops-gym-aa`, `harvey-lab-aa`, `itbench-aa`, `hle-diamond`, `terminal-bench-science`, `critpt-v2`, `frontiercode-2-0`, `terminalbench-4-0`, `terminalbench-4-1`, `frontierphysics`, `aa-calendarbench`, `atlas-finance-aa`
- Model-set composition: union every page row, keep non-deleted rows released on or after 2025-08-17 including deprecated models, then fetch `/models/<slug>` detail payloads for task cost and token-price fields.
- `$undefined` is treated as missing data together with `null`; it never creates a CandidateResult or CostRecord.

## Exact counts

| Check | Count |
|---|---:|
| Unique profile rows across all captured page payloads | 431 |
| Unique profile rows in evaluation-page payloads | 145 |
| Unique profile rows in model-detail payloads | 431 |
| Profile rows in the /models payload | 30 |
| Eligible profile rows (2025-08-17 cutoff, including deprecated) | 338 |
| Generated CandidateResults | 4260 |
| Intelligence Index candidates (EXCLUDED) | 96 |
| GDPval-AA normalized candidates | 216 |
| Canonically unresolved candidates | 525 |
| MEASURED_TASK cost rows | 94 |
| API_STANDARDIZED token-price rows | 301 |

## Page composition finding

- The rendered `/models` catalog total is checked separately by the refresh command; its RSC payload exposes 30 selected profile rows in this capture.
- The evaluation-page payload union exposes 145 profiles. `/evaluations/gdpval-aa` carries 0 `gdpvalNormalized` values, so normalized GDPval-AA is read from the model-detail payload that actually carries the field.
- The model-detail payload union exposes 431 profiles and is the source for Intelligence Index, normalized GDPval-AA, task cost, and token-price fields when present.
- Missing Index, score, or cost remains absent; it is not estimated or filled with zero.

## API cross-validation

- API source unavailable; page pipeline remains authoritative.
- No real API differences recorded beyond rounding.
- Warning: API cross-validation failed; page pipeline continued: Error: https://artificialanalysis.ai/api/v2/data/llms/models returned HTTP 410

## Scope and semantics

- Artificial Analysis composite indices remain `EXCLUDED`; direct evaluation scores are the only AA rows eligible for the eight-dimensional product score.
- Token prices are `API_STANDARDIZED` and task costs are `MEASURED_TASK`; the two cost semantics are emitted as separate records.
- No missing score, identity, or cost is inferred.

## Intelligence Index v5 evaluations

Integrated for scoring on 2026-10-28 (user decision: AA v5 additions are scored).

| Evaluation page | Field | Benchmark ID | Candidates | Canonically resolved |
|---|---|---|---:|---:|
| `terminalbench-4-0` | `terminalBench40` | `terminal-bench-4-0` | 226 | 206 |
| `terminalbench-4-1` | `terminalBench41` | `terminal-bench-4-1` | 258 | 239 |
| `hle-diamond` | `hleDiamond` | `hle-diamond` | 205 | 191 |
| `terminal-bench-science` | `terminalBenchScience` | `terminal-bench-science` | 195 | 189 |
| `critpt-v2` | `critptAgentic` | `critpt-v2` | 31 | 31 |
| `frontiercode-2-0` | `frontierCode20` | `frontier-code-2-0` | 183 | 179 |

- `frontier-code-2-0` is read from `frontierCode20` or, since AA renamed it on 2026-12-17, `frontiercode20`. It is shared with the organizer source `frontier-code` (Cognition). AA rows are INDEPENDENT/PARTIAL_SOURCE, so the ORGANIZER row wins every overlapping profile; AA rows only fill profiles Cognition did not run.
- `terminal-bench-4-1` is shared with the organizer source `terminal-bench`. AA rows are INDEPENDENT/PARTIAL_SOURCE, so the ORGANIZER row wins every overlapping profile; AA rows only fill profiles the organizer did not run.
- `critpt-v2` uses the Full Set (`critptAgentic`, the default leaderboard tab). The Index weights the 40-question Hard Subset (`critptAgenticHard`), which is not materialized.
- Not integrated: AutomationBench-AA (`automationbenchPartialScore`, formerly `automationBenchPartialScore`); CritPt v2 Hard Subset (`critptAgenticHard`); AA FrontierCode 1.1 (`frontierCode`).

## FrontierPhysics

- Integrated for scoring on 2026-11-26 (user decision). `frontierphysics` field candidates: 105; canonically resolved: 103.
- Standalone evaluation, not part of the Intelligence Index. Score is the mean over three runs per task; Pass@1 and the verifier pass rate in `frontierphysicsBreakdown` are not materialized.

## AA-CalendarBench

- Integrated for scoring on 2026-12-12 (user decision). `calendarbench` field candidates: 45; canonically resolved: 44; EXCLUDED: 0.
- Standalone evaluation, not part of the Intelligence Index. Headline pass^5: share of the 13 scenarios where all five runs pass. Mean Score, Hard Fail Rate and run-to-run SD are not materialized.

## ATLAS-Finance-AA

- Integrated for scoring on 2026-12-15 (user decision). `atlasFinance` field candidates: 17; canonically resolved: 16; EXCLUDED: 0.
- `/evaluations/atlas-finance-aa` rows with a Pass Rate `score`: 17; equal to the candidate value: 17; without a candidate or with a different value: none.
- Standalone evaluation, not part of the Intelligence Index. Headline Pass Rate: share of the attempts (100 tasks, three each) that meet every critical check and trigger no penalty. Rubric Score (partial credit) and the check-category and task-family breakdowns are not materialized.

## Minimal and Low of the same model

- SPEC §4.4 rule 2 exception (user decision 2026-08-22, same rule as ARC Prize): when AA publishes both `minimal` and `low` for one model (the same canonical model when both resolve; otherwise the identical display name without trailing parentheticals), every row of the `minimal` profile (scores, Index and costs) is kept as EXCLUDED evidence with no profile ID, so the product never attributes it to the `low` profile. A `minimal` profile without a `low` sibling is still read as `low`.
- Profiles EXCLUDED: 1 (gemini-helium-minimal, low sibling gemini-helium-low).

## Decision Index and decision evaluations

- Integrated on 2026-12-16 (user decision). `/evaluations/artificial-analysis-decision-index` (Artificial Analysis Decision Index v2.1) contestants with an index score: 41 (decisionModel 37, llm 4). The index is `EXCLUDED` and only ranks the Decision preset group.
- Contestants without a catalog identity (language models by name and effort suffix, other kinds by exact whole name): 1 (GPT-6 Luna (Decisions)).
- Each evaluation is read from its own page, where the field is the headline chart, and compared with the same contestant on the index page.

| Evaluation page | Version | Headline field | Candidates | Equal on the index page | Differs or missing |
|---|---|---|---:|---:|---|
| `aa-paperclip` | none stated | `documentDecisionDecisionScore` | 41 | 41 | none |
| `evalsafe-onet-aa` | none stated | `evalsafeOnetDecisionScore` | 41 | 41 | none |
| `when2call` | none stated | `when2callDecisionScore` | 41 | 41 | none |
| `aa-omniscience-decision` | v1.1 | `omniscienceDecisionScore` | 41 | 41 | none |
| `hle-multichoice` | v1.1 | `hleDecisionScore` | 41 | 41 | none |
| `aa-symmetry` | v1.1 | `invarianceSymmetry` | 41 | 41 | none |

- Accuracy, all-pass, non-hallucination rates, calibration bins and per-contestant cost and time are not materialized.

## AA-Briefcase leaderboard join

- `/evaluations/aa-briefcase` leaderboard rows (display name and internal UUID, no slug): 334.
- Joined to exactly one captured profile row with the identical `name` and release day: 264.
- Rubric rows read from the leaderboard because no captured row of the profile carries `briefcaseBreakdown.rubricPassRate`: 264 (agnes-2-5-pro-theta, amazon-ergo, apodex-1-1, claude-fable-5, claude-fable-5-1, claude-fable-5-1-high, claude-fable-5-1-low, claude-fable-5-1-medium, claude-fable-5-1-xhigh, claude-fable-5-2, claude-fable-5-2-high, claude-fable-5-2-low, claude-fable-5-2-medium, claude-fable-5-2-xhigh, claude-haiku-5-5, claude-haiku-5-5-high, claude-haiku-5-5-low, claude-haiku-5-5-medium, claude-haiku-5-5-xhigh, claude-opus-4-7, claude-opus-4-7-non-reasoning, claude-opus-4-8, claude-opus-5, claude-opus-5-5, claude-opus-5-5-high, claude-opus-5-5-low, claude-opus-5-5-medium, claude-opus-5-5-xhigh, claude-opus-5-high, claude-opus-5-low, claude-opus-5-medium, claude-opus-5-xhigh, claude-sonnet-4-6-adaptive, claude-sonnet-5, claude-sonnet-5-5, claude-sonnet-5-5-high, claude-sonnet-5-5-low, claude-sonnet-5-5-medium, claude-sonnet-5-5-xhigh, claude-sonnet-5-high, claude-sonnet-5-low, claude-sonnet-5-medium, claude-sonnet-5-xhigh, command-a-plus, deepseek-v4-1-flash, deepseek-v4-1-flash-0910, deepseek-v4-1-flash-1017, deepseek-v4-1-flash-1017-high, deepseek-v4-1-flash-1017-non-reasoning, deepseek-v4-1-flash-1214-high, deepseek-v4-1-flash-non-reasoning, deepseek-v4-flash, deepseek-v4-flash-0420, deepseek-v4-flash-0420-high, deepseek-v4-flash-vision, deepseek-v4-pro, deepseek-v4-pro-0424, deepseek-v4-pro-high, deepseek-v4-pro-non-reasoning, ernie-5-5-flash, gemini-3-1-flash-lite-preview, gemini-3-1-pro-preview, gemini-3-5-flash, gemini-3-5-flash-lite, gemini-3-5-flash-medium, gemini-3-6-flash, gemini-3-7-flash, gemini-3-8-flash, gemini-3-8-flash-low, gemini-3-8-flash-medium, gemini-4-argon, gemini-4-argon-medium, gemini-4-carbon, gemini-4-carbon-low, gemini-4-carbon-medium, gemini-4-hydrogen, gemini-4-hydrogen-high, gemini-4-hydrogen-low, gemini-4-hydrogen-medium, gemini-4-neon, gemini-4-neon-high, gemini-4-neon-low, gemini-4-neon-medium, gemini-helium, gemini-helium-high, gemini-helium-low, gemini-helium-medium, gemini-helium-minimal, gemma-4-12b, gemma-4-26b-a4b, gemma-4-31b, gemma-4-e4b, glm-5-1, glm-5-2, glm-5-3, glm-5-3-flash, glm-5-3-low, glm-5-4, glm-5-4-high, glm-5-4-low, gpt-5-4-mini, gpt-5-4-nano, gpt-5-5, gpt-5-5-high, gpt-5-5-medium, gpt-5-6-luna, gpt-5-6-luna-high, gpt-5-6-luna-low, gpt-5-6-luna-medium, gpt-5-6-luna-non-reasoning, gpt-5-6-luna-xhigh, gpt-5-6-sol, gpt-5-6-sol-high, gpt-5-6-sol-low, gpt-5-6-sol-medium, gpt-5-6-sol-non-reasoning, gpt-5-6-sol-xhigh, gpt-5-6-terra, gpt-5-6-terra-high, gpt-5-6-terra-low, gpt-5-6-terra-medium, gpt-5-6-terra-non-reasoning, gpt-5-6-terra-xhigh, gpt-6-1-sol, gpt-6-1-sol-high, gpt-6-1-sol-low, gpt-6-1-sol-medium, gpt-6-1-sol-xhigh, gpt-6-1-terra, gpt-6-1-terra-high, gpt-6-1-terra-low, gpt-6-1-terra-medium, gpt-6-1-terra-non-reasoning, gpt-6-1-terra-xhigh, gpt-6-2-astra, gpt-6-2-astra-high, gpt-6-2-astra-low, gpt-6-2-astra-medium, gpt-6-2-astra-xhigh, gpt-6-2-sol, gpt-6-2-sol-high, gpt-6-2-sol-low, gpt-6-2-sol-medium, gpt-6-2-sol-xhigh, gpt-6-3-astra, gpt-6-3-astra-high, gpt-6-3-astra-low, gpt-6-3-astra-medium, gpt-6-3-astra-persistent, gpt-6-3-astra-xhigh, gpt-6-astra, gpt-6-astra-high, gpt-6-astra-low, gpt-6-astra-medium, gpt-6-astra-xhigh, gpt-6-luna, gpt-6-luna-high, gpt-6-luna-low, gpt-6-luna-medium, gpt-6-luna-non-reasoning, gpt-6-luna-xhigh, gpt-6-sol, gpt-6-sol-high, gpt-6-sol-low, gpt-6-sol-medium, gpt-6-sol-non-reasoning, gpt-6-sol-xhigh, granite-4-2-30b, granite-4-2-8b, grok-4-3, grok-4-3-non-reasoning, grok-4-5, grok-4-6, grok-4-6-low, grok-4-6-medium, grok-4-6-xhigh, grok-4-7, grok-4-7-high, grok-4-7-low, hypernova-60b, inkling, inkling-2-mini, inkling-2-small, inkling-high, inkling-small, inkling-small-high, k2-horizon-32b, k2-horizon-375b-a23b, k2-horizon-7b, k2-horizon-mova-36b-a4b, kimi-k2-6, kimi-k3, kimi-k3-1-pro, kimi-k3-low, ling-3-0-flash-fin, ling-3-0-flash-vl, ling-3-1-flash, ling-3-2-air, ling-3-2-flash, mimo-v2-5-pro, mimo-v2-6-flash, mimo-v2-6-pro, minimax-m2-7, minimax-m3, minimax-m3-1-flash, minimax-m4, minimax-m4-high, minimax-m4-low, minimax-m4-medium, minimax-m4-xhigh, mistral-5-0-flash, mistral-5-0-nano, mistral-large-4, mistral-large-4-medium, mistral-large-4-preview, mistral-medium-3-5, mistral-small-4, muse-ember, muse-ember-1-1, muse-ember-xhigh, muse-glimmer, muse-glimmer-1-5, muse-spark, muse-spark-1-1, muse-spark-1-2, muse-spark-1-3, muse-spark-1-3-xhigh, muse-spark-open, muse-wonder, muse-wonder-full, muse-wonder-high, nanbeige4-3-33b, nemotron-3-5-bolt-74b-a9b, nemotron-3-5-lightning, nemotron-3-5-super-vl, north-mini-code, nvidia-nemotron-3-nano-30b-a3b-reasoning, nvidia-nemotron-3-ultra-550b-a55b, quasar-1-2-358b, qwen3-5-122b-a10b, qwen3-5-397b-a17b, qwen3-5-9b, qwen3-7-max, qwen3-7-plus, qwen3-8-2-4t-a95b, qwen3-8-27b, qwen3-8-27b-low, qwen3-8-27b-medium, qwen3-8-27b-non-reasoning, qwen3-8-flash-next, qwen3-8-max, qwen3-8-max-0803, qwen4-35b-a3b, qwen4-35b-a3b-high, qwen4-35b-a3b-low, qwen4-35b-a3b-non-reasoning, qwen4-max, reflection-beam, solar-mini-4-5, solar-pro4, step-5, step-5-preview, tencent-hy4, tencent-hy4-flash).
- Profile-row rubric and leaderboard rubric disagree: 0. The profile-row value is kept.
- Not joined: 70 names match no captured profile (no identity is inferred); 0 ambiguous; 0 release-day mismatches or missing release days.

## AA-Briefcase rows retained from the previous snapshot

- AA-Briefcase rubric rows: 264 observed in this capture; 0 retained unchanged from the previous snapshot because the profile is still listed but neither its profile row nor the AA-Briefcase leaderboard (joined by exact name) exposes rubricPassRate (original score, observedAt and Evidence kept; not re-observed).
- Retention rule: a previous `aa-briefcase` rubric row is kept only when this capture has no row with the same ID, the same profile slug is still an eligible (non-deleted, in-window, newest-build) profile, and no current rubric row covers the same canonical model and effort. Values present in this capture always win.
- Retained rows re-resolved against the current model catalog (score and Evidence unchanged): none.

## CritPt v2 rows retained from the previous snapshot

- CritPt v2 Full Set rows: 31 observed in this capture; 54 retained unchanged from the previous snapshot because the profile is still listed but, since 2026-12-10, only the CritPt evaluation page's own list (slug=critpt-v2) carries the Full Set score and it does not list this profile (original score, observedAt and Evidence kept; not re-observed).
- Retention rule: same as AA-Briefcase. A previous `critpt-v2` accuracy row is kept only when this capture has no row with the same ID, the same profile slug is still an eligible (non-deleted, in-window, newest-build) profile, and no current `critpt-v2` row covers the same canonical model and effort. Values present in this capture always win.
- artificial-analysis:critpt-v2:agnes-2-5-pro-theta: 0.471428571428571; observed 2026-12-08T14:51:11.882Z; Evidence sha256:fc2f2aa60624ba10d38ee70c673705e6208cb0dfc5a906abffd3f99b1ad518c5.
- artificial-analysis:critpt-v2:apodex-1-1: 0.4; observed 2026-12-08T14:51:11.882Z; Evidence sha256:757ec2f52c00028da7a8bf1146aeae2b7af8f6c364369f2d9cafb645847a7b4c.
- artificial-analysis:critpt-v2:claude-fable-5-1: 0.728571428571429; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0d79b6b8ff263d06a1f6913908530f3538448d4f4d1c4e8caa1a205b1f21ea24.
- artificial-analysis:critpt-v2:claude-fable-5-1-xhigh: 0.765714285714286; observed 2026-12-08T14:51:11.882Z; Evidence sha256:b710afc77e7a0544f8cdc3b7f2881e528ed4cc1bf6d324b512d5b18c7b5d1cd3.
- artificial-analysis:critpt-v2:claude-opus-5: 0.714285714285714; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0d79b6b8ff263d06a1f6913908530f3538448d4f4d1c4e8caa1a205b1f21ea24.
- artificial-analysis:critpt-v2:deepseek-v4-1-flash-1017: 0.505714285714286; observed 2026-12-15T02:51:42.097Z; Evidence sha256:029a97b1ba0d3fc6b9616bb4e4e828cdf1657d50302fe3ccfbfbbb1014a84073.
- artificial-analysis:critpt-v2:deepseek-v4-pro: 0.457142857142857; observed 2026-12-08T14:51:11.882Z; Evidence sha256:60fcfb1eb90116a79e44a519175cfdacd72f13d41c7d1408adc6cddd977709bc.
- artificial-analysis:critpt-v2:ernie-5-5-flash: 0.577142857142857; observed 2026-12-08T14:51:11.882Z; Evidence sha256:6ebd96771a53c990ef5dd55fbbfa7e94a837190f23339db152196015122297b6.
- artificial-analysis:critpt-v2:gemini-3-1-flash-lite-preview: 0.12; observed 2026-12-08T14:51:11.882Z; Evidence sha256:4f3a5e367d377f9922d7532f454a2ea0c2de0f7432a12f836dfae164a7d572d3.
- artificial-analysis:critpt-v2:gemini-3-5-flash-lite: 0.16; observed 2026-12-08T14:51:11.882Z; Evidence sha256:60fcfb1eb90116a79e44a519175cfdacd72f13d41c7d1408adc6cddd977709bc.
- artificial-analysis:critpt-v2:gemini-3-8-flash: 0.651428571428571; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0d79b6b8ff263d06a1f6913908530f3538448d4f4d1c4e8caa1a205b1f21ea24.
- artificial-analysis:critpt-v2:gemini-3-8-flash-medium: 0.645714285714286; observed 2026-12-08T14:51:11.882Z; Evidence sha256:fc2f2aa60624ba10d38ee70c673705e6208cb0dfc5a906abffd3f99b1ad518c5.
- artificial-analysis:critpt-v2:gemini-4-argon: 0.728571428571429; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0d79b6b8ff263d06a1f6913908530f3538448d4f4d1c4e8caa1a205b1f21ea24.
- artificial-analysis:critpt-v2:gemini-4-argon-medium: 0.717142857142857; observed 2026-12-08T14:51:11.882Z; Evidence sha256:f50eb5cf97c91663dc7602c0f6b2ec418d7d34725e6d1bf88f25c4c6b642f5de.
- artificial-analysis:critpt-v2:gemini-4-carbon-medium: 0.822857142857143; observed 2026-12-08T14:51:11.882Z; Evidence sha256:f50eb5cf97c91663dc7602c0f6b2ec418d7d34725e6d1bf88f25c4c6b642f5de.
- artificial-analysis:critpt-v2:gemini-4-hydrogen: 0.805714285714286; observed 2026-12-18T14:04:02.345Z; Evidence sha256:90cb5915e600a850a3d77714673879a54f05fd9bfa35d81be8cd5115adfa49be.
- artificial-analysis:critpt-v2:gemini-4-neon-high: 0.765714285714286; observed 2026-12-08T14:51:11.882Z; Evidence sha256:24a2f50eed8cd6e8c7033131c01ca4844f2ed7163ce3d780a7bc36a9ae9599c1.
- artificial-analysis:critpt-v2:gemini-4-neon-low: 0.78; observed 2026-12-08T14:51:11.882Z; Evidence sha256:24a2f50eed8cd6e8c7033131c01ca4844f2ed7163ce3d780a7bc36a9ae9599c1.
- artificial-analysis:critpt-v2:gemini-4-neon-medium: 0.78; observed 2026-12-08T14:51:11.882Z; Evidence sha256:24a2f50eed8cd6e8c7033131c01ca4844f2ed7163ce3d780a7bc36a9ae9599c1.
- artificial-analysis:critpt-v2:gemma-4-31b: 0.117142857142857; observed 2026-12-08T14:51:11.882Z; Evidence sha256:4f3a5e367d377f9922d7532f454a2ea0c2de0f7432a12f836dfae164a7d572d3.
- artificial-analysis:critpt-v2:glm-5-3: 0.574285714285714; observed 2026-12-08T14:51:11.882Z; Evidence sha256:27e3a72d698dbe6460241722fbab83433b8a7aa60b5a47149f2929b683cd2b75.
- artificial-analysis:critpt-v2:glm-5-3-flash: 0.462857142857143; observed 2026-12-08T14:51:11.882Z; Evidence sha256:d0f4940bcffab7965d67f5bb8ad07783289749aa8e0f505b598ecd75ee1db695.
- artificial-analysis:critpt-v2:gpt-5-6-luna: 0.562857142857143; observed 2026-12-08T14:51:11.882Z; Evidence sha256:757ec2f52c00028da7a8bf1146aeae2b7af8f6c364369f2d9cafb645847a7b4c.
- artificial-analysis:critpt-v2:gpt-5-6-sol: 0.771428571428571; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0d79b6b8ff263d06a1f6913908530f3538448d4f4d1c4e8caa1a205b1f21ea24.
- artificial-analysis:critpt-v2:gpt-5-6-terra: 0.697142857142857; observed 2026-12-08T14:51:11.882Z; Evidence sha256:757ec2f52c00028da7a8bf1146aeae2b7af8f6c364369f2d9cafb645847a7b4c.
- artificial-analysis:critpt-v2:gpt-6-1-sol: 0.825714285714286; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0d79b6b8ff263d06a1f6913908530f3538448d4f4d1c4e8caa1a205b1f21ea24.
- artificial-analysis:critpt-v2:gpt-6-1-sol-low: 0.785714285714286; observed 2026-12-08T14:51:11.882Z; Evidence sha256:fc2f2aa60624ba10d38ee70c673705e6208cb0dfc5a906abffd3f99b1ad518c5.
- artificial-analysis:critpt-v2:gpt-6-2-astra: 0.837142857142857; observed 2026-12-10T01:08:52.234Z; Evidence sha256:170058a9ca46a4a5ba94a26c59427e93d712115f270a2763a984b5d246d6ff5d.
- artificial-analysis:critpt-v2:gpt-6-astra: 0.831428571428571; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0d79b6b8ff263d06a1f6913908530f3538448d4f4d1c4e8caa1a205b1f21ea24.
- artificial-analysis:critpt-v2:gpt-6-astra-high: 0.837142857142857; observed 2026-12-08T14:51:11.882Z; Evidence sha256:f41fab3dcebe8ed523b5f2cddc2676139640e67257ed9e32f5891edc1129cbf3.
- artificial-analysis:critpt-v2:gpt-6-astra-xhigh: 0.834285714285714; observed 2026-12-08T14:51:11.882Z; Evidence sha256:27e3a72d698dbe6460241722fbab83433b8a7aa60b5a47149f2929b683cd2b75.
- artificial-analysis:critpt-v2:gpt-6-sol: 0.808571428571429; observed 2026-12-08T14:51:11.882Z; Evidence sha256:fc2f2aa60624ba10d38ee70c673705e6208cb0dfc5a906abffd3f99b1ad518c5.
- artificial-analysis:critpt-v2:grok-4-6-xhigh: 0.622857142857143; observed 2026-12-08T14:51:11.882Z; Evidence sha256:6ebd96771a53c990ef5dd55fbbfa7e94a837190f23339db152196015122297b6.
- artificial-analysis:critpt-v2:inkling-2-mini: 0.314285714285714; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0d79b6b8ff263d06a1f6913908530f3538448d4f4d1c4e8caa1a205b1f21ea24.
- artificial-analysis:critpt-v2:inkling-small: 0.34; observed 2026-12-08T14:51:11.882Z; Evidence sha256:60fcfb1eb90116a79e44a519175cfdacd72f13d41c7d1408adc6cddd977709bc.
- artificial-analysis:critpt-v2:kimi-k3: 0.62; observed 2026-12-08T14:51:11.882Z; Evidence sha256:757ec2f52c00028da7a8bf1146aeae2b7af8f6c364369f2d9cafb645847a7b4c.
- artificial-analysis:critpt-v2:ling-3-1-flash: 0.577142857142857; observed 2026-12-08T14:51:11.882Z; Evidence sha256:6ebd96771a53c990ef5dd55fbbfa7e94a837190f23339db152196015122297b6.
- artificial-analysis:critpt-v2:ling-3-2-air: 0.448571428571429; observed 2026-12-08T14:51:11.882Z; Evidence sha256:d0f4940bcffab7965d67f5bb8ad07783289749aa8e0f505b598ecd75ee1db695.
- artificial-analysis:critpt-v2:ling-3-2-flash: 0.542857142857143; observed 2026-12-18T14:04:02.345Z; Evidence sha256:90cb5915e600a850a3d77714673879a54f05fd9bfa35d81be8cd5115adfa49be.
- artificial-analysis:critpt-v2:mimo-v2-6-pro: 0.568571428571429; observed 2026-12-08T14:51:11.882Z; Evidence sha256:fc2f2aa60624ba10d38ee70c673705e6208cb0dfc5a906abffd3f99b1ad518c5.
- artificial-analysis:critpt-v2:minimax-m3: 0.454285714285714; observed 2026-12-08T14:51:11.882Z; Evidence sha256:27e3a72d698dbe6460241722fbab83433b8a7aa60b5a47149f2929b683cd2b75.
- artificial-analysis:critpt-v2:minimax-m3-1-flash: 0.514285714285714; observed 2026-12-08T14:51:11.882Z; Evidence sha256:9734d274eea7cc74bb5a1221206b3efd971898b7cbf21eec385f087fe90f99cc.
- artificial-analysis:critpt-v2:mistral-large-4: 0.502857142857143; observed 2026-12-16T13:32:32.899Z; Evidence sha256:88f59da925993468bf30dfefbe4599d4a05e4bed9e386ad12295bb9a49d15dcd.
- artificial-analysis:critpt-v2:mistral-large-4-preview: 0.437142857142857; observed 2026-12-08T14:51:11.882Z; Evidence sha256:d0f4940bcffab7965d67f5bb8ad07783289749aa8e0f505b598ecd75ee1db695.
- artificial-analysis:critpt-v2:muse-ember: 0.622857142857143; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0bac6322dbe540e43e85d85e52aa5c6ac8f7c37ce7948b2861359536854f7c2b.
- artificial-analysis:critpt-v2:muse-spark-1-3: 0.68; observed 2026-12-08T14:51:11.882Z; Evidence sha256:6ebd96771a53c990ef5dd55fbbfa7e94a837190f23339db152196015122297b6.
- artificial-analysis:critpt-v2:muse-spark-open: 0.525714285714286; observed 2026-12-08T14:51:11.882Z; Evidence sha256:08052064e67dff0c77ecdcfbefd6afe48502e0ca2f53b3c76ae6c6d9d32b7427.
- artificial-analysis:critpt-v2:muse-wonder-high: 0.708571428571429; observed 2026-12-08T14:51:11.882Z; Evidence sha256:f50eb5cf97c91663dc7602c0f6b2ec418d7d34725e6d1bf88f25c4c6b642f5de.
- artificial-analysis:critpt-v2:nvidia-nemotron-3-ultra-550b-a55b: 0.288571428571429; observed 2026-12-08T14:51:11.882Z; Evidence sha256:4f3a5e367d377f9922d7532f454a2ea0c2de0f7432a12f836dfae164a7d572d3.
- artificial-analysis:critpt-v2:qwen3-8-27b: 0.105714285714286; observed 2026-12-08T14:51:11.882Z; Evidence sha256:60fcfb1eb90116a79e44a519175cfdacd72f13d41c7d1408adc6cddd977709bc.
- artificial-analysis:critpt-v2:qwen3-8-flash-next: 0.457142857142857; observed 2026-12-08T14:51:11.882Z; Evidence sha256:27e3a72d698dbe6460241722fbab83433b8a7aa60b5a47149f2929b683cd2b75.
- artificial-analysis:critpt-v2:qwen3-8-max: 0.514285714285714; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0d79b6b8ff263d06a1f6913908530f3538448d4f4d1c4e8caa1a205b1f21ea24.
- artificial-analysis:critpt-v2:step-5: 0.671428571428571; observed 2026-12-08T14:51:11.882Z; Evidence sha256:0bac6322dbe540e43e85d85e52aa5c6ac8f7c37ce7948b2861359536854f7c2b.
- artificial-analysis:critpt-v2:step-5-preview: 0.545714285714286; observed 2026-12-08T14:51:11.882Z; Evidence sha256:757ec2f52c00028da7a8bf1146aeae2b7af8f6c364369f2d9cafb645847a7b4c.
- Retained rows re-resolved against the current model catalog (score and Evidence unchanged): none.

## Visible comparison

- Fresh rendered models page catalog total: 812
- Unique profiles across the captured models, evaluation, and model-detail payloads: 431
- Result: scopes differ. The catalog total includes models outside the selected evaluation pages; it is recorded for visual validation but is not used to synthesize missing score rows.
- Release pages the release list embedded in model pages gives an Intelligence Index while no other captured page lists them: 0 requested, 0 captured.
- Fresh rendered Decision Index decision models (the page's "of N models"): 37; `decisionModel` contestants captured: 37. Result: equal.

## Snapshot delta

| Check | Previous | Refreshed | Delta |
|---|---:|---:|---:|
| Unique source profiles | 431 | 431 | +0 |
| Active source profiles | 338 | 338 | +0 |
| Candidate results | 4314 | 4314 | +0 |
| Materialized costs | 395 | 395 | +0 |

Previous content-addressed artifacts remain preserved; this report compares the prior tracked snapshot with the refreshed snapshot.

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `artificial-analysis`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| Amazon Ergo | `artificial-analysis:aa-briefcase:amazon-ergo` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:aa-omniscience:amazon-ergo` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:aa-omniscience:amazon-ergo:index` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:amazon-ergo-1-0-aa-index:intelligence-index-v5-1` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:critpt-v2:amazon-ergo` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:frontier-code-2-0:amazon-ergo` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:frontierphysics:amazon-ergo` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:gdp-pdf:amazon-ergo` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:hle-diamond:amazon-ergo` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:terminal-bench-4-1:amazon-ergo` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `artificial-analysis:terminal-bench-science:amazon-ergo` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Beam 1.0 | `artificial-analysis:aa-briefcase:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:aa-calendarbench:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:aa-lcr:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:aa-omniscience:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:aa-omniscience:reflection-beam:index` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:critpt-v2:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:critpt:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:frontier-code-2-0:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:frontierphysics:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:gdp-pdf:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:gdpval-aa:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:hle-diamond:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:humanitys-last-exam:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:reflection-beam-1-0-aa-index:intelligence-index-v5-1` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:scicode:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:terminal-bench-4-0:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:terminal-bench-4-1:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Beam 1.0 | `artificial-analysis:terminal-bench-science:reflection-beam` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Gemini 3.1 Pro Preview | `artificial-analysis:aa-briefcase:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:aa-lcr:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:apex-agents:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:critpt:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:gdpval-aa:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:gpqa-diamond:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:hle-diamond:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:humanitys-last-exam:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:ifbench:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:scicode:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:tau3-banking:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:terminal-bench-2-1:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:terminal-bench-4-0:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `artificial-analysis:terminal-bench-4-1:gemini-3-1-pro-preview` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:aa-briefcase:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:aa-lcr:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:aa-omniscience:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:aa-omniscience:gemma-4-26b-a4b:index` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:critpt:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:frontier-code-2-0:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:gdpval-aa:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:gpqa-diamond:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:hle-diamond:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:humanitys-last-exam:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:ifbench:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:scicode:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:tau3-banking:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:terminal-bench-2-1:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:terminal-bench-4-0:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:terminal-bench-4-1:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 26B A4B (Reasoning) | `artificial-analysis:terminal-bench-science:gemma-4-26b-a4b` | — | `low` | epoch-ai | epoch-ai:aime:google-gemma-4-26b-a4b-default-epoch-inspect-row-79 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:aa-briefcase:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:aa-lcr:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:aa-omniscience:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:aa-omniscience:gemma-4-31b:index` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:critpt-v2:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:critpt:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:frontier-code-2-0:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:gdpval-aa:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:gpqa-diamond:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:hle-diamond:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:humanitys-last-exam:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:ifbench:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:scicode:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:tau3-banking:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:terminal-bench-2-1:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:terminal-bench-4-0:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:terminal-bench-4-1:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B (Reasoning) | `artificial-analysis:terminal-bench-science:gemma-4-31b` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:aa-briefcase:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:aa-lcr:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:critpt:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:gdpval-aa:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:gpqa-diamond:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:humanitys-last-exam:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:ifbench:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:scicode:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:tau3-banking:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:terminal-bench-2-1:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:terminal-bench-4-0:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 (Reasoning) | `artificial-analysis:terminal-bench-4-1:glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GPT-6.3 Astra (Persistent) | `artificial-analysis:aa-briefcase:gpt-6-3-astra-persistent` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-3-astra-reasoning-max:1-1 |
| GPT-6.3 Astra (Persistent) | `artificial-analysis:aa-omniscience:gpt-6-3-astra-persistent` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-3-astra-reasoning-max:1-1 |
| GPT-6.3 Astra (Persistent) | `artificial-analysis:aa-omniscience:gpt-6-3-astra-persistent:index` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-3-astra-reasoning-max:1-1 |
| GPT-6.3 Astra (Persistent) | `artificial-analysis:frontier-code-2-0:gpt-6-3-astra-persistent` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-3-astra-reasoning-max:1-1 |
| GPT-6.3 Astra (Persistent) | `artificial-analysis:gdp-pdf:gpt-6-3-astra-persistent` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-3-astra-reasoning-max:1-1 |
| GPT-6.3 Astra (Persistent) | `artificial-analysis:hle-diamond:gpt-6-3-astra-persistent` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-3-astra-reasoning-max:1-1 |
| GPT-6.3 Astra (Persistent) | `artificial-analysis:terminal-bench-4-1:gpt-6-3-astra-persistent` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-3-astra-reasoning-max:1-1 |
| GPT-6.3 Astra (Persistent) | `artificial-analysis:terminal-bench-science:gpt-6-3-astra-persistent` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-3-astra-reasoning-max:1-1 |
| Inkling 2 Mini | `artificial-analysis:aa-briefcase:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:aa-omniscience:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:aa-omniscience:inkling-2-mini:index` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:critpt-v2:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:frontier-code-2-0:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:frontierphysics:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:gdp-pdf:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:gdpval-aa:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:hle-diamond:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:terminal-bench-4-0:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:terminal-bench-4-1:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:terminal-bench-science:inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Mini | `artificial-analysis:thinking-machines-inkling-2-mini-aa-index:intelligence-index-v5-1` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:aa-briefcase:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:aa-calendarbench:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:aa-lcr:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:aa-omniscience:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:aa-omniscience:inkling-2-small:index` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:critpt-v2:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:frontier-code-2-0:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:frontierphysics:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:gdp-pdf:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:gdpval-aa:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:hle-diamond:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:humanitys-last-exam:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:scicode:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:tau3-banking:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:terminal-bench-2-1:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:terminal-bench-4-0:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:terminal-bench-4-1:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:terminal-bench-science:inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `artificial-analysis:thinking-machines-inkling-2-small-aa-index:intelligence-index-v5-1` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:aa-briefcase:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:aa-lcr:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:aa-omniscience:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:aa-omniscience:inkling-small:index` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:critpt-v2:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:critpt:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:frontier-code-2-0:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:gdpval-aa:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:gpqa-diamond:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:hle-diamond:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:humanitys-last-exam:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:scicode:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:tau3-banking:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:terminal-bench-2-1:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:terminal-bench-4-0:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:terminal-bench-4-1:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling Small | `artificial-analysis:terminal-bench-science:inkling-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-xhigh:arc-agi-2-v2-semi-private |
| MiniMax-M3 | `artificial-analysis:aa-briefcase:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:aa-lcr:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:aa-omniscience:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:aa-omniscience:minimax-m3:index` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:critpt-v2:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:critpt:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:frontier-code-2-0:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:gdpval-aa:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:gpqa-diamond:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:hle-diamond:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:humanitys-last-exam:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:ifbench:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:scicode:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:tau3-banking:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:terminal-bench-2-1:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:terminal-bench-4-0:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:terminal-bench-4-1:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `artificial-analysis:terminal-bench-science:minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| Mistral Large 4 Preview | `artificial-analysis:aa-briefcase:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:aa-lcr:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:aa-omniscience:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:aa-omniscience:mistral-large-4-preview:index` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:critpt-v2:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:critpt:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:frontier-code-2-0:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:gdpval-aa:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:hle-diamond:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:humanitys-last-exam:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:scicode:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:terminal-bench-4-0:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:terminal-bench-4-1:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Mistral Large 4 Preview | `artificial-analysis:terminal-bench-science:mistral-large-4-preview` | — | `high` | epoch-ai | epoch-ai:aime:mistral-mistral-large-4-preview-high-epoch-inspect-row-37 |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:aa-briefcase:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:aa-lcr:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:aa-omniscience:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:aa-omniscience:nvidia-nemotron-3-ultra-550b-a55b:index` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:critpt-v2:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:critpt:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:frontier-code-2-0:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:gdp-pdf:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:gdpval-aa:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:gpqa-diamond:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:hle-diamond:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:humanitys-last-exam:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:ifbench:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:scicode:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:tau3-banking:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:terminal-bench-2-1:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:terminal-bench-4-0:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:terminal-bench-4-1:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Nemotron 3 Ultra 550B A55B (Reasoning) | `artificial-analysis:terminal-bench-science:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Qwen3.8 Max | `artificial-analysis:aa-briefcase:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:aa-lcr:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:critpt:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:gdpval-aa:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:gpqa-diamond:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:humanitys-last-exam:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:scicode:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:tau3-banking:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:terminal-bench-2-1:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:terminal-bench-4-0:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8 Max | `artificial-analysis:terminal-bench-4-1:qwen3-8-max-0803` | — | `xhigh` | deepswe | deepswe-1-1:mini-swe-agent-qwen3-8-max-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:aa-briefcase:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:aa-lcr:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:aa-omniscience:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:aa-omniscience:qwen3-8-flash-next:index` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:critpt-v2:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:critpt:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:frontier-code-2-0:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:gdpval-aa:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:gpqa-diamond:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:hle-diamond:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:humanitys-last-exam:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:scicode:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:tau3-banking:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:terminal-bench-2-1:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:terminal-bench-4-0:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:terminal-bench-4-1:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Qwen3.8-Flash-Next | `artificial-analysis:terminal-bench-science:qwen3-8-flash-next` | — | `xhigh` | maxxbench | maxxbench:maxxbench:qwen-xhigh |
| Tencent Hy4 | `artificial-analysis:aa-briefcase:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:aa-omniscience:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:aa-omniscience:tencent-hy4:index` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:critpt-v2:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:frontier-code-2-0:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:frontierphysics:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:gdp-pdf:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:hle-diamond:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:tencent-hy4-aa-index:intelligence-index-v5-1` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:terminal-bench-4-0:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:terminal-bench-4-1:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| Tencent Hy4 | `artificial-analysis:terminal-bench-science:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |

### Unlabelled rows assigned the outside-the-ladder default

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| Agnes 2.5 Pro Theta | `artificial-analysis:aa-briefcase:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:aa-lcr:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:aa-omniscience:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:aa-omniscience:agnes-2-5-pro-theta:index` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:critpt-v2:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:critpt:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:frontier-code-2-0:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:gdpval-aa:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:hle-diamond:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:humanitys-last-exam:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:scicode:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:terminal-bench-4-0:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:terminal-bench-4-1:agnes-2-5-pro-theta` | — | `default` | — | — |
| Agnes 2.5 Pro Theta | `artificial-analysis:terminal-bench-science:agnes-2-5-pro-theta` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:aa-briefcase:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:aa-lcr:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:aa-omniscience:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:aa-omniscience:apodex-1-1:index` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:apex-agents:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:critpt-v2:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:critpt:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:frontier-code-2-0:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:gdpval-aa:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:gpqa-diamond:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:hle-diamond:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:humanitys-last-exam:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:scicode:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:tau3-banking:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:terminal-bench-2-1:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:terminal-bench-4-0:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:terminal-bench-4-1:apodex-1-1` | — | `default` | — | — |
| Apodex 1.1 | `artificial-analysis:terminal-bench-science:apodex-1-1` | — | `default` | — | — |
| Bison 31B | `artificial-analysis:aa-omniscience-decision:bison-31b` | — | `default` | — | — |
| Bison 31B | `artificial-analysis:aa-paperclip:bison-31b` | — | `default` | — | — |
| Bison 31B | `artificial-analysis:aa-symmetry:bison-31b` | — | `default` | — | — |
| Bison 31B | `artificial-analysis:bison-31b:decision-index-v2-1` | — | `default` | — | — |
| Bison 31B | `artificial-analysis:evalsafe-onet-aa:bison-31b` | — | `default` | — | — |
| Bison 31B | `artificial-analysis:hle-multichoice:bison-31b` | — | `default` | — | — |
| Bison 31B | `artificial-analysis:when2call:bison-31b` | — | `default` | — | — |
| Celeris-1.1 Decision | `artificial-analysis:aa-omniscience-decision:celeris-1-1-decision` | — | `default` | — | — |
| Celeris-1.1 Decision | `artificial-analysis:aa-paperclip:celeris-1-1-decision` | — | `default` | — | — |
| Celeris-1.1 Decision | `artificial-analysis:aa-symmetry:celeris-1-1-decision` | — | `default` | — | — |
| Celeris-1.1 Decision | `artificial-analysis:celeris-1-1-decision:decision-index-v2-1` | — | `default` | — | — |
| Celeris-1.1 Decision | `artificial-analysis:evalsafe-onet-aa:celeris-1-1-decision` | — | `default` | — | — |
| Celeris-1.1 Decision | `artificial-analysis:hle-multichoice:celeris-1-1-decision` | — | `default` | — | — |
| Celeris-1.1 Decision | `artificial-analysis:when2call:celeris-1-1-decision` | — | `default` | — | — |
| Clef | `artificial-analysis:aa-omniscience-decision:clef` | — | `default` | — | — |
| Clef | `artificial-analysis:aa-paperclip:clef` | — | `default` | — | — |
| Clef | `artificial-analysis:aa-symmetry:clef` | — | `default` | — | — |
| Clef | `artificial-analysis:clef:decision-index-v2-1` | — | `default` | — | — |
| Clef | `artificial-analysis:evalsafe-onet-aa:clef` | — | `default` | — | — |
| Clef | `artificial-analysis:hle-multichoice:clef` | — | `default` | — | — |
| Clef | `artificial-analysis:when2call:clef` | — | `default` | — | — |
| Clef-Omni | `artificial-analysis:aa-omniscience-decision:clef-omni` | — | `default` | — | — |
| Clef-Omni | `artificial-analysis:aa-paperclip:clef-omni` | — | `default` | — | — |
| Clef-Omni | `artificial-analysis:aa-symmetry:clef-omni` | — | `default` | — | — |
| Clef-Omni | `artificial-analysis:clef-omni:decision-index-v2-1` | — | `default` | — | — |
| Clef-Omni | `artificial-analysis:evalsafe-onet-aa:clef-omni` | — | `default` | — | — |
| Clef-Omni | `artificial-analysis:hle-multichoice:clef-omni` | — | `default` | — | — |
| Clef-Omni | `artificial-analysis:when2call:clef-omni` | — | `default` | — | — |
| Command A+ | `artificial-analysis:aa-briefcase:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:aa-lcr:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:aa-omniscience:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:aa-omniscience:command-a-plus:index` | — | `default` | — | — |
| Command A+ | `artificial-analysis:cohere-command-a-plus-aa-index:intelligence-index-v5-1` | — | `default` | — | — |
| Command A+ | `artificial-analysis:critpt:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:frontier-code-2-0:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:frontierphysics:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:gdp-pdf:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:gdpval-aa:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:gpqa-diamond:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:hle-diamond:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:humanitys-last-exam:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:ifbench:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:scicode:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:tau3-banking:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:terminal-bench-2-1:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:terminal-bench-4-0:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:terminal-bench-4-1:command-a-plus` | — | `default` | — | — |
| Command A+ | `artificial-analysis:terminal-bench-science:command-a-plus` | — | `default` | — | — |
| d1 | `artificial-analysis:aa-omniscience-decision:d1` | — | `default` | — | — |
| d1 | `artificial-analysis:aa-paperclip:d1` | — | `default` | — | — |
| d1 | `artificial-analysis:aa-symmetry:d1` | — | `default` | — | — |
| d1 | `artificial-analysis:d1:decision-index-v2-1` | — | `default` | — | — |
| d1 | `artificial-analysis:evalsafe-onet-aa:d1` | — | `default` | — | — |
| d1 | `artificial-analysis:hle-multichoice:d1` | — | `default` | — | — |
| d1 | `artificial-analysis:when2call:d1` | — | `default` | — | — |
| d1-ultra | `artificial-analysis:aa-omniscience-decision:d1-ultra` | — | `default` | — | — |
| d1-ultra | `artificial-analysis:aa-paperclip:d1-ultra` | — | `default` | — | — |
| d1-ultra | `artificial-analysis:aa-symmetry:d1-ultra` | — | `default` | — | — |
| d1-ultra | `artificial-analysis:d1-ultra:decision-index-v2-1` | — | `default` | — | — |
| d1-ultra | `artificial-analysis:evalsafe-onet-aa:d1-ultra` | — | `default` | — | — |
| d1-ultra | `artificial-analysis:hle-multichoice:d1-ultra` | — | `default` | — | — |
| d1-ultra | `artificial-analysis:when2call:d1-ultra` | — | `default` | — | — |
| d1.1 | `artificial-analysis:aa-omniscience-decision:d1-1` | — | `default` | — | — |
| d1.1 | `artificial-analysis:aa-paperclip:d1-1` | — | `default` | — | — |
| d1.1 | `artificial-analysis:aa-symmetry:d1-1` | — | `default` | — | — |
| d1.1 | `artificial-analysis:d1-1:decision-index-v2-1` | — | `default` | — | — |
| d1.1 | `artificial-analysis:evalsafe-onet-aa:d1-1` | — | `default` | — | — |
| d1.1 | `artificial-analysis:hle-multichoice:d1-1` | — | `default` | — | — |
| d1.1 | `artificial-analysis:when2call:d1-1` | — | `default` | — | — |
| d1.2 | `artificial-analysis:aa-omniscience-decision:d1-2` | — | `default` | — | — |
| d1.2 | `artificial-analysis:aa-paperclip:d1-2` | — | `default` | — | — |
| d1.2 | `artificial-analysis:aa-symmetry:d1-2` | — | `default` | — | — |
| d1.2 | `artificial-analysis:d1-2:decision-index-v2-1` | — | `default` | — | — |
| d1.2 | `artificial-analysis:evalsafe-onet-aa:d1-2` | — | `default` | — | — |
| d1.2 | `artificial-analysis:hle-multichoice:d1-2` | — | `default` | — | — |
| d1.2 | `artificial-analysis:when2call:d1-2` | — | `default` | — | — |
| d1.2-ultra | `artificial-analysis:aa-omniscience-decision:d1-2-ultra` | — | `default` | — | — |
| d1.2-ultra | `artificial-analysis:aa-paperclip:d1-2-ultra` | — | `default` | — | — |
| d1.2-ultra | `artificial-analysis:aa-symmetry:d1-2-ultra` | — | `default` | — | — |
| d1.2-ultra | `artificial-analysis:d1-2-ultra:decision-index-v2-1` | — | `default` | — | — |
| d1.2-ultra | `artificial-analysis:evalsafe-onet-aa:d1-2-ultra` | — | `default` | — | — |
| d1.2-ultra | `artificial-analysis:hle-multichoice:d1-2-ultra` | — | `default` | — | — |
| d1.2-ultra | `artificial-analysis:when2call:d1-2-ultra` | — | `default` | — | — |
| d1.3 | `artificial-analysis:aa-omniscience-decision:d1-3` | — | `default` | — | — |
| d1.3 | `artificial-analysis:aa-paperclip:d1-3` | — | `default` | — | — |
| d1.3 | `artificial-analysis:aa-symmetry:d1-3` | — | `default` | — | — |
| d1.3 | `artificial-analysis:d1-3:decision-index-v2-1` | — | `default` | — | — |
| d1.3 | `artificial-analysis:evalsafe-onet-aa:d1-3` | — | `default` | — | — |
| d1.3 | `artificial-analysis:hle-multichoice:d1-3` | — | `default` | — | — |
| d1.3 | `artificial-analysis:when2call:d1-3` | — | `default` | — | — |
| d1.3-ultra | `artificial-analysis:aa-omniscience-decision:d1-3-ultra` | — | `default` | — | — |
| d1.3-ultra | `artificial-analysis:aa-paperclip:d1-3-ultra` | — | `default` | — | — |
| d1.3-ultra | `artificial-analysis:aa-symmetry:d1-3-ultra` | — | `default` | — | — |
| d1.3-ultra | `artificial-analysis:d1-3-ultra:decision-index-v2-1` | — | `default` | — | — |
| d1.3-ultra | `artificial-analysis:evalsafe-onet-aa:d1-3-ultra` | — | `default` | — | — |
| d1.3-ultra | `artificial-analysis:hle-multichoice:d1-3-ultra` | — | `default` | — | — |
| d1.3-ultra | `artificial-analysis:when2call:d1-3-ultra` | — | `default` | — | — |
| Decider Flash v1.2 | `artificial-analysis:aa-omniscience-decision:pplx-decider-flash-v1-2` | — | `default` | — | — |
| Decider Flash v1.2 | `artificial-analysis:aa-paperclip:pplx-decider-flash-v1-2` | — | `default` | — | — |
| Decider Flash v1.2 | `artificial-analysis:aa-symmetry:pplx-decider-flash-v1-2` | — | `default` | — | — |
| Decider Flash v1.2 | `artificial-analysis:evalsafe-onet-aa:pplx-decider-flash-v1-2` | — | `default` | — | — |
| Decider Flash v1.2 | `artificial-analysis:hle-multichoice:pplx-decider-flash-v1-2` | — | `default` | — | — |
| Decider Flash v1.2 | `artificial-analysis:pplx-decider-flash-v1-2:decision-index-v2-1` | — | `default` | — | — |
| Decider Flash v1.2 | `artificial-analysis:when2call:pplx-decider-flash-v1-2` | — | `default` | — | — |
| Decider Flash v1.3 | `artificial-analysis:aa-omniscience-decision:pplx-decider-flash-v1-3` | — | `default` | — | — |
| Decider Flash v1.3 | `artificial-analysis:aa-paperclip:pplx-decider-flash-v1-3` | — | `default` | — | — |
| Decider Flash v1.3 | `artificial-analysis:aa-symmetry:pplx-decider-flash-v1-3` | — | `default` | — | — |
| Decider Flash v1.3 | `artificial-analysis:evalsafe-onet-aa:pplx-decider-flash-v1-3` | — | `default` | — | — |
| Decider Flash v1.3 | `artificial-analysis:hle-multichoice:pplx-decider-flash-v1-3` | — | `default` | — | — |
| Decider Flash v1.3 | `artificial-analysis:pplx-decider-flash-v1-3:decision-index-v2-1` | — | `default` | — | — |
| Decider Flash v1.3 | `artificial-analysis:when2call:pplx-decider-flash-v1-3` | — | `default` | — | — |
| Decider v1.2 | `artificial-analysis:aa-omniscience-decision:pplx-decider-v1-2` | — | `default` | — | — |
| Decider v1.2 | `artificial-analysis:aa-paperclip:pplx-decider-v1-2` | — | `default` | — | — |
| Decider v1.2 | `artificial-analysis:aa-symmetry:pplx-decider-v1-2` | — | `default` | — | — |
| Decider v1.2 | `artificial-analysis:evalsafe-onet-aa:pplx-decider-v1-2` | — | `default` | — | — |
| Decider v1.2 | `artificial-analysis:hle-multichoice:pplx-decider-v1-2` | — | `default` | — | — |
| Decider v1.2 | `artificial-analysis:pplx-decider-v1-2:decision-index-v2-1` | — | `default` | — | — |
| Decider v1.2 | `artificial-analysis:when2call:pplx-decider-v1-2` | — | `default` | — | — |
| Decider v1.3 | `artificial-analysis:aa-omniscience-decision:pplx-decider-v1-3` | — | `default` | — | — |
| Decider v1.3 | `artificial-analysis:aa-paperclip:pplx-decider-v1-3` | — | `default` | — | — |
| Decider v1.3 | `artificial-analysis:aa-symmetry:pplx-decider-v1-3` | — | `default` | — | — |
| Decider v1.3 | `artificial-analysis:evalsafe-onet-aa:pplx-decider-v1-3` | — | `default` | — | — |
| Decider v1.3 | `artificial-analysis:hle-multichoice:pplx-decider-v1-3` | — | `default` | — | — |
| Decider v1.3 | `artificial-analysis:pplx-decider-v1-3:decision-index-v2-1` | — | `default` | — | — |
| Decider v1.3 | `artificial-analysis:when2call:pplx-decider-v1-3` | — | `default` | — | — |
| Drex 2.0 | `artificial-analysis:aa-omniscience-decision:drex-v2-0` | — | `default` | — | — |
| Drex 2.0 | `artificial-analysis:aa-paperclip:drex-v2-0` | — | `default` | — | — |
| Drex 2.0 | `artificial-analysis:aa-symmetry:drex-v2-0` | — | `default` | — | — |
| Drex 2.0 | `artificial-analysis:drex-v2-0:decision-index-v2-1` | — | `default` | — | — |
| Drex 2.0 | `artificial-analysis:evalsafe-onet-aa:drex-v2-0` | — | `default` | — | — |
| Drex 2.0 | `artificial-analysis:hle-multichoice:drex-v2-0` | — | `default` | — | — |
| Drex 2.0 | `artificial-analysis:when2call:drex-v2-0` | — | `default` | — | — |
| Drex Max v1.1 | `artificial-analysis:aa-omniscience-decision:drex-max-v1-1` | — | `default` | — | — |
| Drex Max v1.1 | `artificial-analysis:aa-paperclip:drex-max-v1-1` | — | `default` | — | — |
| Drex Max v1.1 | `artificial-analysis:aa-symmetry:drex-max-v1-1` | — | `default` | — | — |
| Drex Max v1.1 | `artificial-analysis:drex-max-v1-1:decision-index-v2-1` | — | `default` | — | — |
| Drex Max v1.1 | `artificial-analysis:evalsafe-onet-aa:drex-max-v1-1` | — | `default` | — | — |
| Drex Max v1.1 | `artificial-analysis:hle-multichoice:drex-max-v1-1` | — | `default` | — | — |
| Drex Max v1.1 | `artificial-analysis:when2call:drex-max-v1-1` | — | `default` | — | — |
| Drex Max v1.2 | `artificial-analysis:aa-omniscience-decision:drex-max-v1-2` | — | `default` | — | — |
| Drex Max v1.2 | `artificial-analysis:aa-paperclip:drex-max-v1-2` | — | `default` | — | — |
| Drex Max v1.2 | `artificial-analysis:aa-symmetry:drex-max-v1-2` | — | `default` | — | — |
| Drex Max v1.2 | `artificial-analysis:drex-max-v1-2:decision-index-v2-1` | — | `default` | — | — |
| Drex Max v1.2 | `artificial-analysis:evalsafe-onet-aa:drex-max-v1-2` | — | `default` | — | — |
| Drex Max v1.2 | `artificial-analysis:hle-multichoice:drex-max-v1-2` | — | `default` | — | — |
| Drex Max v1.2 | `artificial-analysis:when2call:drex-max-v1-2` | — | `default` | — | — |
| Drex Max v2 | `artificial-analysis:aa-omniscience-decision:drex-max-v2` | — | `default` | — | — |
| Drex Max v2 | `artificial-analysis:aa-paperclip:drex-max-v2` | — | `default` | — | — |
| Drex Max v2 | `artificial-analysis:aa-symmetry:drex-max-v2` | — | `default` | — | — |
| Drex Max v2 | `artificial-analysis:drex-max-v2:decision-index-v2-1` | — | `default` | — | — |
| Drex Max v2 | `artificial-analysis:evalsafe-onet-aa:drex-max-v2` | — | `default` | — | — |
| Drex Max v2 | `artificial-analysis:hle-multichoice:drex-max-v2` | — | `default` | — | — |
| Drex Max v2 | `artificial-analysis:when2call:drex-max-v2` | — | `default` | — | — |
| Elephant 9B | `artificial-analysis:aa-omniscience-decision:elephant-9b` | — | `default` | — | — |
| Elephant 9B | `artificial-analysis:aa-paperclip:elephant-9b` | — | `default` | — | — |
| Elephant 9B | `artificial-analysis:aa-symmetry:elephant-9b` | — | `default` | — | — |
| Elephant 9B | `artificial-analysis:elephant-9b:decision-index-v2-1` | — | `default` | — | — |
| Elephant 9B | `artificial-analysis:evalsafe-onet-aa:elephant-9b` | — | `default` | — | — |
| Elephant 9B | `artificial-analysis:hle-multichoice:elephant-9b` | — | `default` | — | — |
| Elephant 9B | `artificial-analysis:when2call:elephant-9b` | — | `default` | — | — |
| Gemini Decision 1 | `artificial-analysis:aa-omniscience-decision:gemini-decision-1` | — | `default` | — | — |
| Gemini Decision 1 | `artificial-analysis:aa-paperclip:gemini-decision-1` | — | `default` | — | — |
| Gemini Decision 1 | `artificial-analysis:aa-symmetry:gemini-decision-1` | — | `default` | — | — |
| Gemini Decision 1 | `artificial-analysis:evalsafe-onet-aa:gemini-decision-1` | — | `default` | — | — |
| Gemini Decision 1 | `artificial-analysis:gemini-decision-1:decision-index-v2-1` | — | `default` | — | — |
| Gemini Decision 1 | `artificial-analysis:hle-multichoice:gemini-decision-1` | — | `default` | — | — |
| Gemini Decision 1 | `artificial-analysis:when2call:gemini-decision-1` | — | `default` | — | — |
| Gemini Decision 2 | `artificial-analysis:aa-omniscience-decision:gemini-decision-2` | — | `default` | — | — |
| Gemini Decision 2 | `artificial-analysis:aa-paperclip:gemini-decision-2` | — | `default` | — | — |
| Gemini Decision 2 | `artificial-analysis:aa-symmetry:gemini-decision-2` | — | `default` | — | — |
| Gemini Decision 2 | `artificial-analysis:evalsafe-onet-aa:gemini-decision-2` | — | `default` | — | — |
| Gemini Decision 2 | `artificial-analysis:gemini-decision-2:decision-index-v2-1` | — | `default` | — | — |
| Gemini Decision 2 | `artificial-analysis:hle-multichoice:gemini-decision-2` | — | `default` | — | — |
| Gemini Decision 2 | `artificial-analysis:when2call:gemini-decision-2` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:aa-briefcase:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:aa-lcr:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:aa-omniscience:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:aa-omniscience:gemma-4-12b:index` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:critpt:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:frontier-code-2-0:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:gdpval-aa:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:gpqa-diamond:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:hle-diamond:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:humanitys-last-exam:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:ifbench:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:terminal-bench-2-1:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:terminal-bench-4-0:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:terminal-bench-4-1:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 12B (Reasoning) | `artificial-analysis:terminal-bench-science:gemma-4-12b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:aa-briefcase:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:aa-lcr:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:aa-omniscience:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:aa-omniscience:gemma-4-e4b:index` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:critpt:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:frontier-code-2-0:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:gdpval-aa:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:gpqa-diamond:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:hle-diamond:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:humanitys-last-exam:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:ifbench:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:scicode:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:terminal-bench-2-1:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:terminal-bench-4-0:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:terminal-bench-4-1:gemma-4-e4b` | — | `default` | — | — |
| Gemma 4 E4B (Reasoning) | `artificial-analysis:terminal-bench-science:gemma-4-e4b` | — | `default` | — | — |
| GLiDE v1.2 | `artificial-analysis:aa-omniscience-decision:glide-v1-2` | — | `default` | — | — |
| GLiDE v1.2 | `artificial-analysis:aa-paperclip:glide-v1-2` | — | `default` | — | — |
| GLiDE v1.2 | `artificial-analysis:aa-symmetry:glide-v1-2` | — | `default` | — | — |
| GLiDE v1.2 | `artificial-analysis:evalsafe-onet-aa:glide-v1-2` | — | `default` | — | — |
| GLiDE v1.2 | `artificial-analysis:glide-v1-2:decision-index-v2-1` | — | `default` | — | — |
| GLiDE v1.2 | `artificial-analysis:hle-multichoice:glide-v1-2` | — | `default` | — | — |
| GLiDE v1.2 | `artificial-analysis:when2call:glide-v1-2` | — | `default` | — | — |
| GLiDE v1.3 | `artificial-analysis:aa-omniscience-decision:glide-v1-3` | — | `default` | — | — |
| GLiDE v1.3 | `artificial-analysis:aa-paperclip:glide-v1-3` | — | `default` | — | — |
| GLiDE v1.3 | `artificial-analysis:aa-symmetry:glide-v1-3` | — | `default` | — | — |
| GLiDE v1.3 | `artificial-analysis:evalsafe-onet-aa:glide-v1-3` | — | `default` | — | — |
| GLiDE v1.3 | `artificial-analysis:glide-v1-3:decision-index-v2-1` | — | `default` | — | — |
| GLiDE v1.3 | `artificial-analysis:hle-multichoice:glide-v1-3` | — | `default` | — | — |
| GLiDE v1.3 | `artificial-analysis:when2call:glide-v1-3` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:aa-briefcase:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:aa-lcr:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:aa-omniscience:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:aa-omniscience:granite-4-2-30b:index` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:critpt:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:gdpval-aa:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:gpqa-diamond:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:hle-diamond:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:humanitys-last-exam:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:scicode:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:tau3-banking:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:terminal-bench-2-1:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:terminal-bench-4-0:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:terminal-bench-4-1:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 30B | `artificial-analysis:terminal-bench-science:granite-4-2-30b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:aa-briefcase:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:aa-lcr:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:aa-omniscience:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:aa-omniscience:granite-4-2-8b:index` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:critpt:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:gdpval-aa:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:gpqa-diamond:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:hle-diamond:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:humanitys-last-exam:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:scicode:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:tau3-banking:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:terminal-bench-2-1:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:terminal-bench-4-0:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:terminal-bench-4-1:granite-4-2-8b` | — | `default` | — | — |
| Granite 4.2 8B | `artificial-analysis:terminal-bench-science:granite-4-2-8b` | — | `default` | — | — |
| Jev 1.14 | `artificial-analysis:aa-omniscience-decision:jev-1-14` | — | `default` | — | — |
| Jev 1.14 | `artificial-analysis:aa-paperclip:jev-1-14` | — | `default` | — | — |
| Jev 1.14 | `artificial-analysis:aa-symmetry:jev-1-14` | — | `default` | — | — |
| Jev 1.14 | `artificial-analysis:evalsafe-onet-aa:jev-1-14` | — | `default` | — | — |
| Jev 1.14 | `artificial-analysis:hle-multichoice:jev-1-14` | — | `default` | — | — |
| Jev 1.14 | `artificial-analysis:jev-1-14:decision-index-v2-1` | — | `default` | — | — |
| Jev 1.14 | `artificial-analysis:when2call:jev-1-14` | — | `default` | — | — |
| Jev 1.16 | `artificial-analysis:aa-omniscience-decision:jev-1-16` | — | `default` | — | — |
| Jev 1.16 | `artificial-analysis:aa-paperclip:jev-1-16` | — | `default` | — | — |
| Jev 1.16 | `artificial-analysis:aa-symmetry:jev-1-16` | — | `default` | — | — |
| Jev 1.16 | `artificial-analysis:evalsafe-onet-aa:jev-1-16` | — | `default` | — | — |
| Jev 1.16 | `artificial-analysis:hle-multichoice:jev-1-16` | — | `default` | — | — |
| Jev 1.16 | `artificial-analysis:jev-1-16:decision-index-v2-1` | — | `default` | — | — |
| Jev 1.16 | `artificial-analysis:when2call:jev-1-16` | — | `default` | — | — |
| K2 Horizon 32B | `artificial-analysis:aa-briefcase:k2-horizon-32b` | — | `default` | — | — |
| K2 Horizon 32B | `artificial-analysis:aa-omniscience:k2-horizon-32b` | — | `default` | — | — |
| K2 Horizon 32B | `artificial-analysis:aa-omniscience:k2-horizon-32b:index` | — | `default` | — | — |
| K2 Horizon 32B | `artificial-analysis:frontier-code-2-0:k2-horizon-32b` | — | `default` | — | — |
| K2 Horizon 32B | `artificial-analysis:hle-diamond:k2-horizon-32b` | — | `default` | — | — |
| K2 Horizon 32B | `artificial-analysis:terminal-bench-4-0:k2-horizon-32b` | — | `default` | — | — |
| K2 Horizon 32B | `artificial-analysis:terminal-bench-4-1:k2-horizon-32b` | — | `default` | — | — |
| K2 Horizon 32B | `artificial-analysis:terminal-bench-science:k2-horizon-32b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:aa-briefcase:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:aa-lcr:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:aa-omniscience:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:aa-omniscience:k2-horizon-7b:index` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:critpt:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:frontier-code-2-0:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:gdpval-aa:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:gpqa-diamond:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:hle-diamond:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:humanitys-last-exam:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:scicode:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:tau3-banking:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:terminal-bench-2-1:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:terminal-bench-4-0:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:terminal-bench-4-1:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon 7B | `artificial-analysis:terminal-bench-science:k2-horizon-7b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:aa-briefcase:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:aa-lcr:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:aa-omniscience:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:aa-omniscience:k2-horizon-mova-36b-a4b:index` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:critpt:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:frontier-code-2-0:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:gdpval-aa:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:gpqa-diamond:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:hle-diamond:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:humanitys-last-exam:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:scicode:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:tau3-banking:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:terminal-bench-2-1:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:terminal-bench-4-0:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:terminal-bench-4-1:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| K2 Horizon MoVA 36B A4B | `artificial-analysis:terminal-bench-science:k2-horizon-mova-36b-a4b` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:aa-briefcase:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:aa-lcr:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:apex-agents:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:critpt:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:gdpval-aa:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:gpqa-diamond:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:humanitys-last-exam:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:ifbench:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:scicode:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:tau3-banking:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:terminal-bench-2-1:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:terminal-bench-4-0:kimi-k2-6` | — | `default` | — | — |
| Kimi K2.6 (Reasoning) | `artificial-analysis:terminal-bench-4-1:kimi-k2-6` | — | `default` | — | — |
| Koa Decisions (Preview) | `artificial-analysis:aa-omniscience-decision:koa-decisions` | — | `default` | — | — |
| Koa Decisions (Preview) | `artificial-analysis:aa-paperclip:koa-decisions` | — | `default` | — | — |
| Koa Decisions (Preview) | `artificial-analysis:aa-symmetry:koa-decisions` | — | `default` | — | — |
| Koa Decisions (Preview) | `artificial-analysis:evalsafe-onet-aa:koa-decisions` | — | `default` | — | — |
| Koa Decisions (Preview) | `artificial-analysis:hle-multichoice:koa-decisions` | — | `default` | — | — |
| Koa Decisions (Preview) | `artificial-analysis:koa-decisions:decision-index-v2-1` | — | `default` | — | — |
| Koa Decisions (Preview) | `artificial-analysis:when2call:koa-decisions` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:aa-briefcase:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:aa-lcr:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:aa-omniscience:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:aa-omniscience:ling-3-1-flash:index` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:critpt-v2:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:critpt:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:frontier-code-2-0:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:gdpval-aa:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:hle-diamond:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:humanitys-last-exam:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:scicode:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:terminal-bench-4-0:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:terminal-bench-4-1:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.1 Flash 1019 | `artificial-analysis:terminal-bench-science:ling-3-1-flash` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:aa-briefcase:ling-3-2-flash` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:aa-omniscience:ling-3-2-flash` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:aa-omniscience:ling-3-2-flash:index` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:critpt-v2:ling-3-2-flash` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:frontier-code-2-0:ling-3-2-flash` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:frontierphysics:ling-3-2-flash` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:gdp-pdf:ling-3-2-flash` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:hle-diamond:ling-3-2-flash` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:inclusionai-ling-3-2-flash-aa-index:intelligence-index-v5-1` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:terminal-bench-4-1:ling-3-2-flash` | — | `default` | — | — |
| Ling 3.2 Flash | `artificial-analysis:terminal-bench-science:ling-3-2-flash` | — | `default` | — | — |
| Ling-3.2-air | `artificial-analysis:aa-briefcase:ling-3-2-air` | — | `default` | — | — |
| Ling-3.2-air | `artificial-analysis:aa-omniscience:ling-3-2-air` | — | `default` | — | — |
| Ling-3.2-air | `artificial-analysis:aa-omniscience:ling-3-2-air:index` | — | `default` | — | — |
| Ling-3.2-air | `artificial-analysis:critpt-v2:ling-3-2-air` | — | `default` | — | — |
| Ling-3.2-air | `artificial-analysis:frontier-code-2-0:ling-3-2-air` | — | `default` | — | — |
| Ling-3.2-air | `artificial-analysis:hle-diamond:ling-3-2-air` | — | `default` | — | — |
| Ling-3.2-air | `artificial-analysis:terminal-bench-4-0:ling-3-2-air` | — | `default` | — | — |
| Ling-3.2-air | `artificial-analysis:terminal-bench-4-1:ling-3-2-air` | — | `default` | — | — |
| Ling-3.2-air | `artificial-analysis:terminal-bench-science:ling-3-2-air` | — | `default` | — | — |
| Mammoth 27B | `artificial-analysis:aa-omniscience-decision:mammoth-27b` | — | `default` | — | — |
| Mammoth 27B | `artificial-analysis:aa-paperclip:mammoth-27b` | — | `default` | — | — |
| Mammoth 27B | `artificial-analysis:aa-symmetry:mammoth-27b` | — | `default` | — | — |
| Mammoth 27B | `artificial-analysis:evalsafe-onet-aa:mammoth-27b` | — | `default` | — | — |
| Mammoth 27B | `artificial-analysis:hle-multichoice:mammoth-27b` | — | `default` | — | — |
| Mammoth 27B | `artificial-analysis:mammoth-27b:decision-index-v2-1` | — | `default` | — | — |
| Mammoth 27B | `artificial-analysis:when2call:mammoth-27b` | — | `default` | — | — |
| Mercury Decide | `artificial-analysis:aa-omniscience-decision:mercury-decide` | — | `default` | — | — |
| Mercury Decide | `artificial-analysis:aa-paperclip:mercury-decide` | — | `default` | — | — |
| Mercury Decide | `artificial-analysis:aa-symmetry:mercury-decide` | — | `default` | — | — |
| Mercury Decide | `artificial-analysis:evalsafe-onet-aa:mercury-decide` | — | `default` | — | — |
| Mercury Decide | `artificial-analysis:hle-multichoice:mercury-decide` | — | `default` | — | — |
| Mercury Decide | `artificial-analysis:mercury-decide:decision-index-v2-1` | — | `default` | — | — |
| Mercury Decide | `artificial-analysis:when2call:mercury-decide` | — | `default` | — | — |
| Microsoft-Decision-1 | `artificial-analysis:aa-omniscience-decision:microsoft-decision-1` | — | `default` | — | — |
| Microsoft-Decision-1 | `artificial-analysis:aa-paperclip:microsoft-decision-1` | — | `default` | — | — |
| Microsoft-Decision-1 | `artificial-analysis:aa-symmetry:microsoft-decision-1` | — | `default` | — | — |
| Microsoft-Decision-1 | `artificial-analysis:evalsafe-onet-aa:microsoft-decision-1` | — | `default` | — | — |
| Microsoft-Decision-1 | `artificial-analysis:hle-multichoice:microsoft-decision-1` | — | `default` | — | — |
| Microsoft-Decision-1 | `artificial-analysis:microsoft-decision-1:decision-index-v2-1` | — | `default` | — | — |
| Microsoft-Decision-1 | `artificial-analysis:when2call:microsoft-decision-1` | — | `default` | — | — |
| Microsoft-Decision-1.1 | `artificial-analysis:aa-omniscience-decision:microsoft-decision-1-1` | — | `default` | — | — |
| Microsoft-Decision-1.1 | `artificial-analysis:aa-paperclip:microsoft-decision-1-1` | — | `default` | — | — |
| Microsoft-Decision-1.1 | `artificial-analysis:aa-symmetry:microsoft-decision-1-1` | — | `default` | — | — |
| Microsoft-Decision-1.1 | `artificial-analysis:evalsafe-onet-aa:microsoft-decision-1-1` | — | `default` | — | — |
| Microsoft-Decision-1.1 | `artificial-analysis:hle-multichoice:microsoft-decision-1-1` | — | `default` | — | — |
| Microsoft-Decision-1.1 | `artificial-analysis:microsoft-decision-1-1:decision-index-v2-1` | — | `default` | — | — |
| Microsoft-Decision-1.1 | `artificial-analysis:when2call:microsoft-decision-1-1` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:aa-briefcase:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:aa-lcr:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:apex-agents:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:critpt:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:gdpval-aa:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:gpqa-diamond:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:humanitys-last-exam:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:ifbench:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:scicode:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:tau3-banking:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:terminal-bench-2-1:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:terminal-bench-4-0:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.5-Pro (Reasoning) | `artificial-analysis:terminal-bench-4-1:mimo-v2-5-pro` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:aa-briefcase:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:aa-lcr:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:aa-omniscience:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:aa-omniscience:mimo-v2-6-flash:index` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:critpt:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:frontier-code-2-0:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:gdpval-aa:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:hle-diamond:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:humanitys-last-exam:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:scicode:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:terminal-bench-4-0:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:terminal-bench-4-1:mimo-v2-6-flash` | — | `default` | — | — |
| MiMo-V2.6-Flash | `artificial-analysis:terminal-bench-science:mimo-v2-6-flash` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:aa-briefcase:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:aa-lcr:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:aa-omniscience:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:aa-omniscience:mistral-small-4:index` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:critpt:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:frontier-code-2-0:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:gdpval-aa:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:gpqa-diamond:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:hle-diamond:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:humanitys-last-exam:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:ifbench:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:scicode:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:tau3-banking:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:terminal-bench-2-1:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:terminal-bench-4-0:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:terminal-bench-4-1:mistral-small-4` | — | `default` | — | — |
| Mistral Small 4 (Reasoning) | `artificial-analysis:terminal-bench-science:mistral-small-4` | — | `default` | — | — |
| Muse Spark | `artificial-analysis:aa-briefcase:muse-spark` | — | `default` | — | — |
| Muse Spark | `artificial-analysis:aa-lcr:muse-spark` | — | `default` | — | — |
| Muse Spark | `artificial-analysis:critpt:muse-spark` | — | `default` | — | — |
| Muse Spark | `artificial-analysis:gdpval-aa:muse-spark` | — | `default` | — | — |
| Muse Spark | `artificial-analysis:gpqa-diamond:muse-spark` | — | `default` | — | — |
| Muse Spark | `artificial-analysis:humanitys-last-exam:muse-spark` | — | `default` | — | — |
| Muse Spark | `artificial-analysis:ifbench:muse-spark` | — | `default` | — | — |
| Muse Spark | `artificial-analysis:terminal-bench-2-1:muse-spark` | — | `default` | — | — |
| Nanbeige4.3-33B | `artificial-analysis:aa-briefcase:nanbeige4-3-33b` | — | `default` | — | — |
| Nanbeige4.3-33B | `artificial-analysis:aa-omniscience:nanbeige4-3-33b` | — | `default` | — | — |
| Nanbeige4.3-33B | `artificial-analysis:aa-omniscience:nanbeige4-3-33b:index` | — | `default` | — | — |
| Nanbeige4.3-33B | `artificial-analysis:frontier-code-2-0:nanbeige4-3-33b` | — | `default` | — | — |
| Nanbeige4.3-33B | `artificial-analysis:hle-diamond:nanbeige4-3-33b` | — | `default` | — | — |
| Nanbeige4.3-33B | `artificial-analysis:terminal-bench-4-0:nanbeige4-3-33b` | — | `default` | — | — |
| Nanbeige4.3-33B | `artificial-analysis:terminal-bench-4-1:nanbeige4-3-33b` | — | `default` | — | — |
| Nanbeige4.3-33B | `artificial-analysis:terminal-bench-science:nanbeige4-3-33b` | — | `default` | — | — |
| Nemotron 3.5 Decision | `artificial-analysis:aa-omniscience-decision:nemotron-3-5-decision` | — | `default` | — | — |
| Nemotron 3.5 Decision | `artificial-analysis:aa-paperclip:nemotron-3-5-decision` | — | `default` | — | — |
| Nemotron 3.5 Decision | `artificial-analysis:aa-symmetry:nemotron-3-5-decision` | — | `default` | — | — |
| Nemotron 3.5 Decision | `artificial-analysis:evalsafe-onet-aa:nemotron-3-5-decision` | — | `default` | — | — |
| Nemotron 3.5 Decision | `artificial-analysis:hle-multichoice:nemotron-3-5-decision` | — | `default` | — | — |
| Nemotron 3.5 Decision | `artificial-analysis:nemotron-3-5-decision:decision-index-v2-1` | — | `default` | — | — |
| Nemotron 3.5 Decision | `artificial-analysis:when2call:nemotron-3-5-decision` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:aa-briefcase:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:aa-lcr:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:aa-omniscience:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:aa-omniscience:nemotron-3-5-lightning:index` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:critpt:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:frontier-code-2-0:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:gdpval-aa:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:gpqa-diamond:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:hle-diamond:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:humanitys-last-exam:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:scicode:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:tau3-banking:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:terminal-bench-2-1:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:terminal-bench-4-0:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:terminal-bench-4-1:nemotron-3-5-lightning` | — | `default` | — | — |
| Nemotron 3.5 Lightning | `artificial-analysis:terminal-bench-science:nemotron-3-5-lightning` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:aa-briefcase:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:aa-lcr:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:aa-omniscience:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:aa-omniscience:north-mini-code:index` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:cohere-north-mini-code-1-0-aa-index:intelligence-index-v5-1` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:critpt:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:frontier-code-2-0:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:frontierphysics:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:gdp-pdf:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:gdpval-aa:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:gpqa-diamond:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:hle-diamond:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:humanitys-last-exam:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:ifbench:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:scicode:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:tau3-banking:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:terminal-bench-2-1:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:terminal-bench-4-0:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:terminal-bench-4-1:north-mini-code` | — | `default` | — | — |
| North Mini Code | `artificial-analysis:terminal-bench-science:north-mini-code` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:aa-briefcase:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:aa-lcr:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:critpt:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:gdpval-aa:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:gpqa-diamond:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:humanitys-last-exam:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:ifbench:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:scicode:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:tau3-banking:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:terminal-bench-2-1:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:terminal-bench-4-0:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Max | `artificial-analysis:terminal-bench-4-1:qwen3-7-max` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:aa-briefcase:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:aa-lcr:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:apex-agents:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:critpt:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:gdpval-aa:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:gpqa-diamond:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:hle-diamond:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:humanitys-last-exam:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:ifbench:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:scicode:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:tau3-banking:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:terminal-bench-2-1:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:terminal-bench-4-0:qwen3-7-plus` | — | `default` | — | — |
| Qwen3.7 Plus | `artificial-analysis:terminal-bench-4-1:qwen3-7-plus` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:aa-briefcase:solar-mini-4-5` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:aa-omniscience:solar-mini-4-5` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:aa-omniscience:solar-mini-4-5:index` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:critpt-v2:solar-mini-4-5` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:frontier-code-2-0:solar-mini-4-5` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:frontierphysics:solar-mini-4-5` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:gdp-pdf:solar-mini-4-5` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:hle-diamond:solar-mini-4-5` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:terminal-bench-4-1:solar-mini-4-5` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:terminal-bench-science:solar-mini-4-5` | — | `default` | — | — |
| Solar Mini 4.5 | `artificial-analysis:upstage-solar-mini-4-5-aa-index:intelligence-index-v5-1` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:aa-briefcase:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:aa-lcr:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:aa-omniscience:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:aa-omniscience:solar-pro4:index` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:critpt:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:frontier-code-2-0:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:gdpval-aa:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:gpqa-diamond:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:hle-diamond:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:humanitys-last-exam:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:scicode:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:tau3-banking:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:terminal-bench-2-1:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:terminal-bench-4-0:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:terminal-bench-4-1:solar-pro4` | — | `default` | — | — |
| Solar Pro 4 | `artificial-analysis:terminal-bench-science:solar-pro4` | — | `default` | — | — |
| Solon 1.0 | `artificial-analysis:aa-omniscience-decision:solon-1-0` | — | `default` | — | — |
| Solon 1.0 | `artificial-analysis:aa-paperclip:solon-1-0` | — | `default` | — | — |
| Solon 1.0 | `artificial-analysis:aa-symmetry:solon-1-0` | — | `default` | — | — |
| Solon 1.0 | `artificial-analysis:evalsafe-onet-aa:solon-1-0` | — | `default` | — | — |
| Solon 1.0 | `artificial-analysis:hle-multichoice:solon-1-0` | — | `default` | — | — |
| Solon 1.0 | `artificial-analysis:solon-1-0:decision-index-v2-1` | — | `default` | — | — |
| Solon 1.0 | `artificial-analysis:when2call:solon-1-0` | — | `default` | — | — |
| Step 5 | `artificial-analysis:aa-briefcase:step-5` | — | `default` | — | — |
| Step 5 | `artificial-analysis:aa-calendarbench:step-5` | — | `default` | — | — |
| Step 5 | `artificial-analysis:aa-omniscience:step-5` | — | `default` | — | — |
| Step 5 | `artificial-analysis:aa-omniscience:step-5:index` | — | `default` | — | — |
| Step 5 | `artificial-analysis:critpt-v2:step-5` | — | `default` | — | — |
| Step 5 | `artificial-analysis:frontier-code-2-0:step-5` | — | `default` | — | — |
| Step 5 | `artificial-analysis:frontierphysics:step-5` | — | `default` | — | — |
| Step 5 | `artificial-analysis:gdp-pdf:step-5` | — | `default` | — | — |
| Step 5 | `artificial-analysis:hle-diamond:step-5` | — | `default` | — | — |
| Step 5 | `artificial-analysis:stepfun-step-5-aa-index:intelligence-index-v5-1` | — | `default` | — | — |
| Step 5 | `artificial-analysis:terminal-bench-4-1:step-5` | — | `default` | — | — |
| Step 5 | `artificial-analysis:terminal-bench-science:step-5` | — | `default` | — | — |
| SubQ Snap 1.1 | `artificial-analysis:aa-omniscience-decision:subq-snap-1-1` | — | `default` | — | — |
| SubQ Snap 1.1 | `artificial-analysis:aa-paperclip:subq-snap-1-1` | — | `default` | — | — |
| SubQ Snap 1.1 | `artificial-analysis:aa-symmetry:subq-snap-1-1` | — | `default` | — | — |
| SubQ Snap 1.1 | `artificial-analysis:evalsafe-onet-aa:subq-snap-1-1` | — | `default` | — | — |
| SubQ Snap 1.1 | `artificial-analysis:hle-multichoice:subq-snap-1-1` | — | `default` | — | — |
| SubQ Snap 1.1 | `artificial-analysis:subq-snap-1-1:decision-index-v2-1` | — | `default` | — | — |
| SubQ Snap 1.1 | `artificial-analysis:when2call:subq-snap-1-1` | — | `default` | — | — |
| SubQ Snap 1.2 | `artificial-analysis:aa-omniscience-decision:subq-snap-1-2` | — | `default` | — | — |
| SubQ Snap 1.2 | `artificial-analysis:aa-paperclip:subq-snap-1-2` | — | `default` | — | — |
| SubQ Snap 1.2 | `artificial-analysis:aa-symmetry:subq-snap-1-2` | — | `default` | — | — |
| SubQ Snap 1.2 | `artificial-analysis:evalsafe-onet-aa:subq-snap-1-2` | — | `default` | — | — |
| SubQ Snap 1.2 | `artificial-analysis:hle-multichoice:subq-snap-1-2` | — | `default` | — | — |
| SubQ Snap 1.2 | `artificial-analysis:subq-snap-1-2:decision-index-v2-1` | — | `default` | — | — |
| SubQ Snap 1.2 | `artificial-analysis:when2call:subq-snap-1-2` | — | `default` | — | — |
| SubQ Snap 1.3 | `artificial-analysis:aa-omniscience-decision:subq-snap-1-3` | — | `default` | — | — |
| SubQ Snap 1.3 | `artificial-analysis:aa-paperclip:subq-snap-1-3` | — | `default` | — | — |
| SubQ Snap 1.3 | `artificial-analysis:aa-symmetry:subq-snap-1-3` | — | `default` | — | — |
| SubQ Snap 1.3 | `artificial-analysis:evalsafe-onet-aa:subq-snap-1-3` | — | `default` | — | — |
| SubQ Snap 1.3 | `artificial-analysis:hle-multichoice:subq-snap-1-3` | — | `default` | — | — |
| SubQ Snap 1.3 | `artificial-analysis:subq-snap-1-3:decision-index-v2-1` | — | `default` | — | — |
| SubQ Snap 1.3 | `artificial-analysis:when2call:subq-snap-1-3` | — | `default` | — | — |

<!-- C6-EFFORT-INFERENCE:END -->
