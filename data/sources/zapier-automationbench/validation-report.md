# Zapier AutomationBench acquisition validation

- Page: <https://zapier.com/benchmarks>
- Discovered route module: <https://framerusercontent.com/sites/4WTSl4BNjd1q9QFEFibC6h/MNsf504AbrREP6SvJr34fgVxXDRwbazdBMGdg53E1is.CVE9NHts.mjs>
- Module evidence: `sha256:4346c285d815c57bcc6af3211473d75160c166249d25322ce8b4359551009ef4`
- Page evidence: `sha256:e162d28ba880c3f4327fc6515734a98c6e462fa61f6f91e791a8465ee41ef7f2`
- Observed at: 2026-12-22T02:07:33.513Z
- Framer .mjs modules discovered from page HTML: 10

## Exact counts

### AutomationBench 1.0.6 (`automationbench`, the page's "1.0 archive" tab since 1.5)

| Check | Count |
|---|---:|
| Leaderboard rows parsed | 151 |
| Maximum visible rank | 151 |
| Cost records emitted | 150 |
| Missing-cost rows (—) | 0 |
| Starred standard-price rows | 5 |
| Fallback-composite rows with excluded fallback cost (§) | 0 |
| Provisional launch-version rows adopted (model name §) | 5 |
| Fireworks-marked standard-price rows (‡) | 1 |
| Dedicated-deployment cost rows excluded from costs | 1 |
| Canonically resolved rows | 143 |
| Canonically unresolved rows | 8 |
| Distinct canonically unresolved names | 8 |
| Excluded candidate rows | 3 |
| Excluded cost records | 3 |

### AutomationBench 1.5.3 (`automationbench-1-5`, the page's default "1.5" tab)

| Check | Count |
|---|---:|
| Tasks | 100 |
| Trials per task | 5 |
| Leaderboard rows parsed | 135 |
| Maximum visible rank | 135 |
| Cost records emitted | 135 |
| Missing-cost rows (—) | 0 |
| Starred standard-price rows | 9 |
| Fallback-composite rows with excluded fallback cost (§) | 0 |
| Provisional launch-version rows adopted (model name §) | 0 |
| Fireworks-marked standard-price rows (‡) | 0 |
| Dedicated-deployment cost rows excluded from costs | 0 |
| Canonically resolved rows | 132 |
| Canonically unresolved rows | 3 |
| Distinct canonically unresolved names | 3 |
| Excluded candidate rows | 0 |
| Excluded cost records | 0 |

## Benchmark contract and visible comparison

- Required content feature: `task_completed_correctly`. The route module is selected by content, never by its deployment hash.
- `automationbench`: AutomationBench version `1.0.6` (four-column rows; 1.0.x only). Visible comparison: maximum rank 151 equals 151 parsed rows. Headline metric: API-mode `task_completed_correctly` (strict pass/fail, one trial). `partial_credit` is diagnostic-only and is not materialized.
- `automationbench-1-5`: AutomationBench version `1.5.3` (eight-column rows; 1.5.x only), 100 reviewed tasks × 5 trials. Visible comparison: maximum rank 135 equals 135 parsed rows (the page's "All" view). Headline metric: pass^5, the share of tasks solved on all 5 trials. pass@1, pass@5, Mastery and tool calls per task stay in each rawScore locator and are not materialized.
- Zapier reports 1.5 separately from 1.0 ("1.5 runs a different, smaller, harder task set"), so the two versions never share a benchmark ID.

## Adoption status

- User ruling 2026-08-23: Adopted for product scoring and cost aggregation by user ruling on 2026-08-23. Rows are excluded only for a row-specific reason.
- Superseded ruling 2026-08-22: Zapier is retained as reviewed source data but is not approved for product scoring or cost aggregation until the post-N source-adoption review.
- Parsed scores and comparable costs now feed capability dimensions, Overall Score, leaderboard eligibility, ranking, and cost charts.
- Rows still excluded carry a row-specific reason (unreviewed effort segment, or a Minimal label that cannot represent Low). Excluded candidate rows: 3.
- `automationbench-1-5` follows the AutomationBench 1.5 revision (agent decision 2026-12-08 under the version-follow rule in AGENTS.md); `automationbench` stays scored because 1.5 is a new task set, not a regrade of the 1.0 tasks.

## Cost policy

- Starred raw value (e.g. `$0.61*`) → numeric standard list-price cost by user ruling 2026-08-22. Source note(s): *Promotional pricing; ranked at standard list price. Unannounced early-access models are withheld until public release. | *Promotional Gemini pricing; ranked at list price.
- Fallback-composite raw value (e.g. `$2.45§`) → no CostRecord because the displayed amount excludes fallback tokens. Source note: none on this capture
- Fireworks-marked raw value (e.g. `$0.14‡`) → numeric per-task cost, with the source's Fireworks pricing note preserved. Source note: ‡DeepSeek V4 Flash at Fireworks rates ($0.04 cached).
- Missing raw value: `—` → no CostRecord; it is never written as zero.
- Dedicated raw value (e.g. `$0.09†`) → no CostRecord by user ruling 2026-08-22. Source note: †Dedicated-deployment pricing.
- Provisional rows: a § after the model name marks initial launch-version results that Zapier will update. Scores are adopted as published and the footnote is kept in each rawScore locator. Source note: §Initial launch-version Haiku 5.5 results.
- Every raw Cost / task string remains in the CandidateResult provenance locator, including `*`, `§`, `‡`, `†`, and `—`.
- `automationbench-1-5` costs are emitted under their own benchmark ID; the cost chart's Zapier group pairs `automationbench` scores and costs only.

## Excluded rows

### `automationbench`

| Reason | Rows | Examples |
|---|---:|---|
| Unrecognised configuration segment "with Opus 5 Fallback" has not been reviewed as an effort tier. | 1 | Claude Fable 5.1 (with Opus 5 Fallback) |
| Unrecognised configuration segment "default fallbacks, Between tools" has not been reviewed as an effort tier. | 1 | Claude Sonnet 5.5 (default fallbacks, Between tools) |
| The source published both Minimal and Low for this model; minimal cannot represent low (SPEC §4.4 rule 2 exception, user decision 2026-08-22). | 1 | Gemini 3.5 Flash (Minimal) |

### `automationbench-1-5`

- None

## Unresolved model names

### `automationbench`

- Claude Haiku 4.5
- Gemini 3.1 Pro (preview) (High)
- Gemini 3.1 Pro (preview) (Low)
- Gemini 3.1 Pro (preview) (Medium)
- GPT-OSS 120B (High)
- Minimax M2.7 (High)
- Qwen 3.6+ (High)
- Qwen 3.7+

### `automationbench-1-5`

- DeepSeek V4.1 Flash (High)
- DeepSeek V4.1 Flash (Max)
- DeepSeek V4.1 Flash (None)

## Snapshot delta

| Check | Previous | Refreshed | Delta |
|---|---:|---:|---:|
| Candidate rows | 276 | 286 | +10 |
| Candidate rows (automationbench) | 151 | 151 | +0 |
| Candidate rows (automationbench-1-5) | 125 | 135 | +10 |
| Cost records | 275 | 285 | +10 |
| Canonically unresolved rows | 11 | 11 | +0 |

Previous content-addressed artifacts remain preserved; this report compares the prior tracked snapshot with the refreshed snapshot.

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `zapier-automationbench`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| Claude Fable 5.1 (with Opus 5 Fallback) | `zapier-automationbench:automationbench:claude-fable-5-1-with-opus-5-fallback-rank-37:1-0-6` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:fable51-max |
| Claude Sonnet 5.5 (default fallbacks, Between tools) | `zapier-automationbench:automationbench:claude-sonnet-5-5-default-fallbacks-between-tools-rank-67:1-0-6` | — | `max` | anthropic-releases | anthropic-releases:sonnet-5-5:cursorbench-4:sonnet55-max |
| GPT-5.4 | `zapier-automationbench:automationbench:gpt-5-4-rank-150:1-0-6` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-4-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.5 | `zapier-automationbench:automationbench:gpt-5-5-rank-143:1-0-6` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-5-2026-04-22-thinking-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.6 Luna | `zapier-automationbench:automationbench:gpt-5-6-luna-rank-149:1-0-6` | — | `max` | arc-prize | arc-prize:arc-agi-2:openai-gpt-5-6-luna-max:arc-agi-2-v2-semi-private |
| GPT-5.6 Sol | `zapier-automationbench:automationbench:gpt-5-6-sol-rank-129:1-0-6` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-5-6-sol-reasoning-max:1-1 |
| GPT-5.6 Terra | `zapier-automationbench:automationbench:gpt-5-6-terra-rank-144:1-0-6` | — | `max` | arc-prize | arc-prize:arc-agi-2:openai-gpt-5-6-terra-max:arc-agi-2-v2-semi-private |
| Kimi K2.7 Code | `zapier-automationbench:automationbench:kimi-k2-7-code-rank-134:1-0-6` | — | `max` | surge-chartography | surge-chartography:chartography:kimi-k2-7-code-max-reasoning |
| Kimi K3 | `zapier-automationbench:automationbench:kimi-k3-rank-58:1-0-6` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:kimi-code-kimi-k3-reasoning-max:1-1 |

### Unlabelled rows assigned the outside-the-ladder default

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| Kimi K2.6 | `zapier-automationbench:automationbench:kimi-k2-6-rank-136:1-0-6` | — | `default` | — | — |

<!-- C6-EFFORT-INFERENCE:END -->
