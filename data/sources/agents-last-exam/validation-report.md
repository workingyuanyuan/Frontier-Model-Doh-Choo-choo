# Agents' Last Exam acquisition validation

- Page: <https://agents-last-exam.org/leaderboard/v1.1>
- Data endpoint: <https://agents-last-exam.org/api/demo/leaderboard/v1.1>
- API evidence: `sha256:b562e4cb4ad77002b4be4171a9304352648415446eb0d3bfa65850f12ad106a0`
- Page evidence: `sha256:4e791e698cb8dd43b30c2d57131fe8dfdd6b56f9d617e3e4c2f61bfd3627a038`
- Observed at: 2026-12-31T14:30:47.649Z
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
- Page evidence: `sha256:fc82d63debf5bcf1c45348e88fd7015b622c49e93b93d3ca74a52aca76ae0f83`
- Bundle evidence: `sha256:db072d6d296fa6f345028f36f816b460e7ca63971b4970d55e7b36da945dd9bb`
- Observed at: 2026-12-31T14:30:47.649Z

| Check | Count |
|---|---:|
| v1.5 scored rows parsed | 17 |
| v1.5 rendered rows matched (best row per harness and model) | 8 |
| v1.5 cost records emitted | 16 |
| v1.5 canonically unresolved rows | 1 |
| v1.5 excluded candidate rows | 0 |
| v1.5 models listed without results (TBD) | 4 |

- Score: `score × 100`, the average score over all tasks, the same metric as v1.1. `pass90` (tasks scored at least 0.9) stays in provenance and must be a whole number of 113 tasks.
- Cost: `avgCostUsd`, the estimated cost per task shown on the board. Rows without it get no cost record.
- Runs per task, price date and who executes the runs are not stated: unknown.

### v1.5 models without results

- Gemini 4 Neon / antigravity_cli
- Claude Sonnet 5.6 / claude_code
- Qwen4-Max / codex
- Hy4.1 flash / codex

### v1.5 excluded rows

- None

### v1.5 unresolved model names

- GLM-5.3

## Snapshot delta

| Check | Previous | Refreshed | Delta |
|---|---:|---:|---:|
| v1.1 candidate rows | 46 | 46 | +0 |
| Cost records | 46 | 46 | +0 |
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
