# Agents' Last Exam acquisition validation

- Page: <https://agents-last-exam.org/leaderboard/v1.1>
- Data endpoint: <https://agents-last-exam.org/api/demo/leaderboard/v1.1>
- API evidence: `sha256:b562e4cb4ad77002b4be4171a9304352648415446eb0d3bfa65850f12ad106a0`
- Page evidence: `sha256:c7cfe226c8b3614e88a2ae01eff3103e4229147a83c3d4e0e6b64f85e5bb4ab1`
- Observed at: 2027-01-01T03:04:08.723Z
- Results updated at (source): 2026-12-17T01:14:34.563091Z
- Cost rates as of (source): 2026-11-17
- Task definitions: https://github.com/rdi-berkeley/agents-last-exam @ `2e91edd3cd26baa35a38127c90c8e5241dfbe62f` (2026-10-27T01:22:44Z)

## Exact counts

| Check | Count |
|---|---:|
| Leaderboard rows parsed | 46 |
| linux platform rows (taskCount 86) | 46 |
| windows platform rows (taskCount 36) | 46 |
| Tasks in the split | 122 |
| Cost records emitted | 46 |
| Canonically resolved rows | 43 |
| Canonically unresolved rows | 3 |
| Distinct canonically unresolved names | 3 |
| Partial-coverage rows (tasks < splitTasks) | 2 |
| Excluded candidate rows | 2 |

## Benchmark contract

- Version `1.1` is read from the page header and the leaderboard version prop; every row's split is `v1.1`.
- Score: `avgScore × 100` (average task score, percent). `passRate` is diagnostic only; it stays in each candidate provenance and is not materialized as a score. Its published denominator is not uniform on partial-coverage rows (tasks for some, splitTasks for others), so it is kept as published and never recomputed.
- Cost: `totalCostUsd / tasks` as USD per task (`AGENT_TASK`), list prices (`costSource: list`) as of the source `costRatesAsOf`.
- Effort: `harnessVariant` `reasoning-<effort>`. `reasoning-none` is an explicit setting passed to the harness, so it is always `non-reasoning`. Unrecognised variants are excluded row by row.
- Every row must have runs equal to tasks and finite numeric fields; platform task counts must be positive integers; the linux and windows platform rows of every configuration must add up to its overall passes and tasks, and to its total cost within one cent per platform of rounding.
- Who executes the runs (organizer or vendor submission) is not stated by the board or the repository README: unknown.

## Partial-coverage rows (included and disclosed)

- claude-fable-5-2 / claude_code / reasoning-max: 113 of 122 tasks
- gpt-5.6-sol / codex / reasoning-max: 121 of 122 tasks

## Excluded rows

- minimax-m3-1-flash / claude_code / reasoning-max: multiple harnesses publish this profile; not reviewed
- minimax-m3-1-flash / codex / reasoning-max: multiple harnesses publish this profile; not reviewed

## Unresolved model names

- glm-5.3
- kimi-3.1-pro
- qwen-4

## ALE v1.5 (current board)

- Page: <https://agents-last-exam.org/leaderboard>
- Page evidence: `sha256:53c62a2e8442ae7004327fa824c27882b24dc4ab990792b73f8995d493816703`
- Bundle evidence: `sha256:a5fb9749ded4c7c8ecfb2fc2bafb8876f422da08a1369e53dee53db4cc49cc2a`
- Observed at: 2027-01-01T03:04:08.723Z

| Check | Count |
|---|---:|
| v1.5 scored rows parsed | 20 |
| v1.5 rendered rows matched (best row per harness and model) | 10 |
| v1.5 cost records emitted | 19 |
| v1.5 canonically unresolved rows | 1 |
| v1.5 excluded candidate rows | 0 |
| v1.5 models listed without results (TBD) | 2 |

- Score: `score × 100`, the average score over all tasks, the same metric as v1.1. `pass90` (tasks scored at least 0.9) stays in provenance and must be a whole number of 112 tasks.
- Cost: `avgCostUsd`, the estimated cost per task shown on the board. Rows without it get no cost record.
- Runs per task, price date and who executes the runs are not stated: unknown.

### v1.5 models without results

- Gemini 4 Neon / antigravity_cli
- Qwen4-Max / codex

### v1.5 excluded rows

- None

### v1.5 unresolved model names

- GLM-5.3

## Snapshot delta

| Check | Previous | Refreshed | Delta |
|---|---:|---:|---:|
| v1.1 candidate rows | 46 | 46 | +0 |
| Cost records | 62 | 46 | -16 |
| Canonically unresolved rows | 3 | 3 | +0 |

Previous content-addressed artifacts remain preserved; this report compares the prior tracked snapshot with the refreshed snapshot.

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `agents-last-exam`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

- None.

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
