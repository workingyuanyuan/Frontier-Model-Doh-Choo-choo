# Epoch AI acquisition validation

- Retrieved at: 2026-12-22T02:16:38.486Z
- Export: https://epoch.ai/data/benchmark_data.zip
- Live comparison channel: https://epoch.ai/data/benchmarks.csv
- Page: https://epoch.ai/benchmarks/use-this-data

## Exact counts

| Check | Count |
|---|---:|
| ZIP entries | 95 |
| External-source mirrors (`_external`) | 69 |
| Epoch Capabilities Index rows | 289 |
| CandidateResults | 2126 |
| Rows without a canonical identity | 1090 |

## CandidateResults per benchmark

| Benchmark | Rows |
|---|---:|
| `aime` | 342 |
| `chess-puzzles` | 189 |
| `ebr-bench-before-practice` | 29 |
| `epoch-capabilities-index` | 289 |
| `frontiermath` | 101 |
| `frontiermath-tier-4` | 72 |
| `frontiermath-tier-4-v2` | 100 |
| `frontiermath-v2` | 145 |
| `furniture-assembly` | 57 |
| `gpqa-diamond` | 362 |
| `math-level-5` | 108 |
| `mystery-game-puzzles` | 171 |
| `simpleqa-verified` | 126 |
| `swe-bench` | 35 |

## Visible comparison

Epoch serves no countable model table in server-rendered HTML. The rendered
benchmark pages derive their "N models evaluated" line from `benchmarks.csv`,
so the export is compared against that file rather than against a typed count.

| Benchmark | Export models | Live models | Result |
|---|---:|---:|---|
| GPQA diamond | 362 | 362 | matched |
| MATH level 5 | 108 | 108 | matched |
| SWE-Bench verified | 33 | 33 | matched |
| OTIS Mock AIME 2024-2025 | 342 | 342 | matched |
| FrontierMath-2025-02-28-Private | 101 | 101 | matched |
| FrontierMath-Tier-4-2025-07-01-Private | 72 | 72 | matched |
| FrontierMath-Tiers-1-3-v2-Private | 145 | 145 | matched |
| FrontierMath-Tier-4-v2-Private | 100 | 100 | matched |
| SimpleQA Verified | 126 | 126 | matched |
| Chess Puzzles | 189 | 189 | matched |
| Furniture Assembly | 57 | 57 | matched |
| Mystery Game Puzzles | 171 | 171 | matched |

Tasks published only in `benchmarks.csv` (the export lists them with no
source file) are materialized from that file directly, one row per scored
model version; a duplicate run for one model version stops the refresh. A
task with no scored rows keeps the previous snapshot's rows unchanged, and
model versions that disappear are listed below against the previous snapshot.

| Live-only task | Benchmark ID | Previous rows | Rows | Retained | Removed versions |
|---|---|---:|---:|---:|---:|
| EBR-bench (before practice) | `ebr-bench-before-practice` | 27 | 29 | 0 | 0 |

- Every previous live-only task row is still published.

## Known unresolved

- The Epoch Capabilities Index is a composite and stays `EXCLUDED`; it is
  selection-only evidence and must not be double-counted in five-dimension
  scoring.
- `frontiermath` and `frontiermath-tier-4` (v1) are still materialized but
  Epoch marks them superseded by v2; the benchmark quality policy excludes them
  from scoring and `frontiermath-v2` / `frontiermath-tier-4-v2` are scored.
- `gpqa-diamond` is also published by Artificial Analysis. The cross-source
  selection rule is documented in `docs/SPEC.md` §4.3.1; apply source role,
  completeness and the approved equal-standing score comparison.

## Epoch-run files not promoted

These files are Epoch's own runs (no `_external` suffix) but have no approved
benchmark ID or dimension mapping. Adopting one is a user decision
(`docs/SPEC.md` §5.3).

- `ebr_bench.csv`
- `frontiermath_erdos.csv`
- `mirrorcode.csv`
- `precision_chess.csv`
- `spireclimb_sts1_a20_heart.csv`
- `spireclimb_sts2_a10.csv`
- `spireclimb.csv`

## Snapshot delta

| Check | Previous | Refreshed | Delta |
|---|---:|---:|---:|
| CandidateResults | 2085 | 2126 | +41 |
| Epoch Capabilities Index rows | 273 | 289 | +16 |
| Rows without a canonical identity | 1077 | 1090 | +13 |

Previous content-addressed artifacts remain preserved; this report compares the prior tracked snapshot with the refreshed snapshot.

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `epoch-ai`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| Amazon Ergo | `epoch-ai:aime:amazon-ergo-1-0-default-epoch-inspect-row-17` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `epoch-ai:chess-puzzles:amazon-ergo-1-0-default-epoch-inspect-row-13` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `epoch-ai:epoch-capabilities-index:amazon-ergo-1-0-default-epoch-inspect-row-43` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `epoch-ai:frontiermath-tier-4-v2:amazon-ergo-1-0-default-epoch-inspect-row-11:tier-4-v2` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `epoch-ai:frontiermath-v2:amazon-ergo-1-0-default-epoch-inspect-row-12:tiers-1-3-v2` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `epoch-ai:gpqa-diamond:amazon-ergo-1-0-default-epoch-inspect-row-14` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `epoch-ai:mystery-game-puzzles:amazon-ergo-1-0-default-epoch-inspect-row-17` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Amazon Ergo | `epoch-ai:simpleqa-verified:amazon-ergo-1-0-default-epoch-inspect-row-16` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:ergo-1-0 |
| Beam 1.0 | `epoch-ai:epoch-capabilities-index:reflection-beam-1-0-default-epoch-inspect-row-82` | — | `max` | frontier-code | frontier-code:frontier-code-2-0:beam-1-0-max |
| Claude Fable 5 | `epoch-ai:epoch-capabilities-index:anthropic-claude-fable-5-default-epoch-inspect-row-18` | — | `max` | arc-prize | arc-prize:arc-agi-2:anthropic-claude-fable-5-max:arc-agi-2-v2-semi-private |
| Claude Fable 5.1 | `epoch-ai:epoch-capabilities-index:anthropic-claude-fable-5-1-default-epoch-inspect-row-13` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:fable51-max |
| Claude Fable 5.2 | `epoch-ai:epoch-capabilities-index:anthropic-claude-fable-5-2-default-epoch-inspect-row-3` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-claude-fable-5-2-reasoning-max:1-1 |
| Claude Haiku 5.5 | `epoch-ai:epoch-capabilities-index:anthropic-claude-haiku-5-5-default-epoch-inspect-row-29` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:claude-haiku-5-5 |
| Claude Opus 4.5 | `epoch-ai:epoch-capabilities-index:anthropic-claude-opus-4-5-default-epoch-inspect-row-79` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (16k thinking) | `epoch-ai:aime:anthropic-claude-opus-4-5-default-epoch-inspect-row-239` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (16k thinking) | `epoch-ai:frontiermath-tier-4:anthropic-claude-opus-4-5-default-epoch-inspect-row-41:tier-4` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (16k thinking) | `epoch-ai:frontiermath:anthropic-claude-opus-4-5-default-epoch-inspect-row-42` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (16k thinking) | `epoch-ai:gpqa-diamond:anthropic-claude-opus-4-5-default-epoch-inspect-row-229` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (32k thinking) | `epoch-ai:aime:anthropic-claude-opus-4-5-default-epoch-inspect-row-238` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (32k thinking) | `epoch-ai:chess-puzzles:anthropic-claude-opus-4-5-default-epoch-inspect-row-126` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (32k thinking) | `epoch-ai:frontiermath-tier-4-v2:anthropic-claude-opus-4-5-default-epoch-inspect-row-93:tier-4-v2` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (32k thinking) | `epoch-ai:frontiermath-tier-4:anthropic-claude-opus-4-5-default-epoch-inspect-row-42:tier-4` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (32k thinking) | `epoch-ai:frontiermath-v2:anthropic-claude-opus-4-5-default-epoch-inspect-row-138:tiers-1-3-v2` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (32k thinking) | `epoch-ai:frontiermath:anthropic-claude-opus-4-5-default-epoch-inspect-row-41` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (32k thinking) | `epoch-ai:gpqa-diamond:anthropic-claude-opus-4-5-default-epoch-inspect-row-230` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (32k thinking) | `epoch-ai:simpleqa-verified:anthropic-claude-opus-4-5-default-epoch-inspect-row-108` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (48k thinking) | `epoch-ai:mystery-game-puzzles:anthropic-claude-opus-4-5-default-epoch-inspect-row-164` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (59k thinking) | `epoch-ai:chess-puzzles:anthropic-claude-opus-4-5-default-epoch-inspect-row-125` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (60k thinking) | `epoch-ai:furniture-assembly:anthropic-claude-opus-4-5-default-epoch-inspect-row-50` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (no thinking) | `epoch-ai:aime:anthropic-claude-opus-4-5-default-epoch-inspect-row-237` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (no thinking) | `epoch-ai:chess-puzzles:anthropic-claude-opus-4-5-default-epoch-inspect-row-128` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (no thinking) | `epoch-ai:frontiermath-tier-4:anthropic-claude-opus-4-5-default-epoch-inspect-row-40:tier-4` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (no thinking) | `epoch-ai:frontiermath:anthropic-claude-opus-4-5-default-epoch-inspect-row-40` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (no thinking) | `epoch-ai:gpqa-diamond:anthropic-claude-opus-4-5-default-epoch-inspect-row-231` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.5 (no thinking) | `epoch-ai:swe-bench:anthropic-claude-opus-4-5-default-epoch-inspect-row-31` | — | `max` | surge-riemann | surge-riemann:riemann-bench:claude-opus-4-5-adaptive-max |
| Claude Opus 4.6 | `epoch-ai:epoch-capabilities-index:anthropic-claude-opus-4-6-default-epoch-inspect-row-54` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (32k thinking) | `epoch-ai:aime:anthropic-claude-opus-4-6-default-epoch-inspect-row-225` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (32k thinking) | `epoch-ai:frontiermath-tier-4:anthropic-claude-opus-4-6-default-epoch-inspect-row-25:tier-4` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (32k thinking) | `epoch-ai:frontiermath:anthropic-claude-opus-4-6-default-epoch-inspect-row-24` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (32k thinking) | `epoch-ai:gpqa-diamond:anthropic-claude-opus-4-6-default-epoch-inspect-row-217` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (64k thinking) | `epoch-ai:aime:anthropic-claude-opus-4-6-default-epoch-inspect-row-224` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (64k thinking) | `epoch-ai:frontiermath-tier-4:anthropic-claude-opus-4-6-default-epoch-inspect-row-24:tier-4` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (64k thinking) | `epoch-ai:frontiermath:anthropic-claude-opus-4-6-default-epoch-inspect-row-23` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (64k thinking) | `epoch-ai:gpqa-diamond:anthropic-claude-opus-4-6-default-epoch-inspect-row-218` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (no thinking) | `epoch-ai:frontiermath-tier-4:anthropic-claude-opus-4-6-default-epoch-inspect-row-26:tier-4` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (no thinking) | `epoch-ai:frontiermath:anthropic-claude-opus-4-6-default-epoch-inspect-row-25` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (no thinking) | `epoch-ai:mystery-game-puzzles:anthropic-claude-opus-4-6-default-epoch-inspect-row-133` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (no thinking) | `epoch-ai:swe-bench:anthropic-claude-opus-4-6-default-epoch-inspect-row-16` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.6 (no thinking) | `epoch-ai:swe-bench:anthropic-claude-opus-4-6-default-epoch-inspect-row-27` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-opus-4-6-thinking-120k-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.7 | `epoch-ai:epoch-capabilities-index:anthropic-claude-opus-4-7-default-epoch-inspect-row-46` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-4-7-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.7 (no thinking) | `epoch-ai:mystery-game-puzzles:anthropic-claude-opus-4-7-default-epoch-inspect-row-132` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-4-7-max:arc-agi-2-v2-semi-private |
| Claude Opus 4.8 | `epoch-ai:epoch-capabilities-index:anthropic-claude-opus-4-8-max-epoch-inspect-row-30` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:claude-opus-4-8 |
| Claude Opus 5 | `epoch-ai:aime:anthropic-claude-opus-5-default-epoch-inspect-row-170` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| Claude Opus 5 | `epoch-ai:epoch-capabilities-index:anthropic-claude-opus-5-default-epoch-inspect-row-16` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| Claude Opus 5 | `epoch-ai:gpqa-diamond:anthropic-claude-opus-5-default-epoch-inspect-row-160` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| Claude Opus 5 | `epoch-ai:mystery-game-puzzles:anthropic-claude-opus-5-default-epoch-inspect-row-131` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| Claude Opus 5.5 | `epoch-ai:epoch-capabilities-index:anthropic-claude-opus-5-5-default-epoch-inspect-row-9` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-claude-opus-5-5-reasoning-max:1-1 |
| Claude Sonnet 4.6 | `epoch-ai:epoch-capabilities-index:anthropic-claude-sonnet-4-6-default-epoch-inspect-row-75` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| Claude Sonnet 4.6 (16k thinking) | `epoch-ai:frontiermath-tier-4:anthropic-claude-sonnet-4-6-default-epoch-inspect-row-20:tier-4` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| Claude Sonnet 4.6 (16k thinking) | `epoch-ai:frontiermath:anthropic-claude-sonnet-4-6-default-epoch-inspect-row-19` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| Claude Sonnet 4.6 (32k thinking) | `epoch-ai:aime:anthropic-claude-sonnet-4-6-default-epoch-inspect-row-221` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| Claude Sonnet 4.6 (32k thinking) | `epoch-ai:gpqa-diamond:anthropic-claude-sonnet-4-6-default-epoch-inspect-row-214` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| Claude Sonnet 4.6 (no thinking) | `epoch-ai:mystery-game-puzzles:anthropic-claude-sonnet-4-6-default-epoch-inspect-row-129` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| Claude Sonnet 4.6 (no thinking) | `epoch-ai:swe-bench:anthropic-claude-sonnet-4-6-default-epoch-inspect-row-14` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| Claude Sonnet 5 | `epoch-ai:epoch-capabilities-index:anthropic-claude-sonnet-5-default-epoch-inspect-row-49` | — | `max` | anthropic-releases | anthropic-releases:sonnet-5-5:cursorbench-4:sonnet5-max |
| Claude Sonnet 5 (no thinking) | `epoch-ai:mystery-game-puzzles:anthropic-claude-sonnet-5-default-epoch-inspect-row-137` | — | `max` | anthropic-releases | anthropic-releases:sonnet-5-5:cursorbench-4:sonnet5-max |
| Claude Sonnet 5.5 | `epoch-ai:epoch-capabilities-index:anthropic-claude-sonnet-5-5-default-epoch-inspect-row-14` | — | `max` | anthropic-releases | anthropic-releases:sonnet-5-5:cursorbench-4:sonnet55-max |
| DeepSeek V4 Flash 0731 | `epoch-ai:epoch-capabilities-index:deepseek-deepseek-v4-flash-epoch-inspect-row-67` | — | `max` | arc-prize | arc-prize:arc-agi-2:deepseek-v4-flash-0731-max:arc-agi-2-v2-semi-private |
| DeepSeek V4 Pro 0813 | `epoch-ai:epoch-capabilities-index:deepseek-deepseek-v4-pro-epoch-inspect-row-56` | — | `max` | arc-prize | arc-prize:arc-agi-2:deepseek-v4-pro-0813-max:arc-agi-2-v2-semi-private |
| DeepSeek V4.1 Flash 1017 | `epoch-ai:epoch-capabilities-index:deepseek-deepseek-v4-1-flash-1017-default-epoch-inspect-row-32` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:openclaw-cli-deepseek-deepseek-v4-1-flash-1017-reasoning-max:1-1 |
| DeepSeek-V4-Flash | `epoch-ai:epoch-capabilities-index:deepseek-deepseek-v4-flash-default-epoch-inspect-row-107` | — | `max` | arc-prize | arc-prize:arc-agi-2:deepseek-v4-flash-0731-max:arc-agi-2-v2-semi-private |
| DeepSeek-V4-Pro | `epoch-ai:epoch-capabilities-index:deepseek-deepseek-v4-pro-default-epoch-inspect-row-89` | — | `max` | arc-prize | arc-prize:arc-agi-2:deepseek-v4-pro-0813-max:arc-agi-2-v2-semi-private |
| Gemini 3 Pro Preview | `epoch-ai:aime:google-gemini-3-pro-preview-default-epoch-inspect-row-240` | — | `high` | vals-ai | vals-ai:corpfin:google-gemini-3-pro-preview |
| Gemini 3 Pro Preview | `epoch-ai:frontiermath-tier-4:google-gemini-3-pro-preview-default-epoch-inspect-row-43:tier-4` | — | `high` | vals-ai | vals-ai:corpfin:google-gemini-3-pro-preview |
| Gemini 3 Pro Preview | `epoch-ai:frontiermath:google-gemini-3-pro-preview-default-epoch-inspect-row-44` | — | `high` | vals-ai | vals-ai:corpfin:google-gemini-3-pro-preview |
| Gemini 3 Pro Preview | `epoch-ai:gpqa-diamond:google-gemini-3-pro-preview-default-epoch-inspect-row-232` | — | `high` | vals-ai | vals-ai:corpfin:google-gemini-3-pro-preview |
| Gemini 3 Pro Preview | `epoch-ai:swe-bench:google-gemini-3-pro-preview-default-epoch-inspect-row-22` | — | `high` | vals-ai | vals-ai:corpfin:google-gemini-3-pro-preview |
| Gemini 3.1 Flash-Lite | `epoch-ai:epoch-capabilities-index:google-gemini-3-1-flash-lite-default-epoch-inspect-row-125` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:gemini-3-1-flash-lite-preview |
| Gemini 3.1 Pro Preview | `epoch-ai:aime:google-gemini-3-1-pro-preview-default-epoch-inspect-row-222` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `epoch-ai:frontiermath-tier-4-v2:google-gemini-3-1-pro-preview-default-epoch-inspect-row-85:tier-4-v2` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `epoch-ai:frontiermath-tier-4:google-gemini-3-1-pro-preview-default-epoch-inspect-row-21:tier-4` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `epoch-ai:frontiermath-v2:google-gemini-3-1-pro-preview-default-epoch-inspect-row-130:tiers-1-3-v2` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `epoch-ai:frontiermath:google-gemini-3-1-pro-preview-default-epoch-inspect-row-21` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `epoch-ai:gpqa-diamond:google-gemini-3-1-pro-preview-default-epoch-inspect-row-215` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.1 Pro Preview | `epoch-ai:swe-bench:google-gemini-3-1-pro-preview-default-epoch-inspect-row-13` | — | `high` | deepswe | deepswe-1-1:mini-swe-agent-gemini-3-1-pro-preview-high |
| Gemini 3.5 Flash | `epoch-ai:epoch-capabilities-index:google-gemini-3-5-flash-default-epoch-inspect-row-59` | — | `high` | arc-prize | arc-prize:arc-agi-2:gemini-3-5-flash-high:arc-agi-2-v2-semi-private |
| Gemini 3.5 Flash-Lite | `epoch-ai:epoch-capabilities-index:google-gemini-3-5-flash-lite-default-epoch-inspect-row-116` | — | `high` | arc-prize | arc-prize:arc-agi-2:gemini-3-5-flash-lite-high:arc-agi-2-v2-semi-private |
| Gemini 3.6 Flash | `epoch-ai:epoch-capabilities-index:google-gemini-3-6-flash-default-epoch-inspect-row-60` | — | `high` | arc-prize | arc-prize:arc-agi-2:gemini-3-6-flash-high:arc-agi-2-v2-semi-private |
| Gemini 3.7 Flash | `epoch-ai:epoch-capabilities-index:google-gemini-3-7-flash-default-epoch-inspect-row-35` | — | `high` | arc-prize | arc-prize:arc-agi-2:google-gemini-3-7-flash-high:arc-agi-2-v2-semi-private |
| Gemini 3.8 Flash | `epoch-ai:epoch-capabilities-index:google-gemini-3-8-flash-default-epoch-inspect-row-36` | — | `high` | arc-prize | arc-prize:arc-agi-2:google-gemini-3-8-flash-high:arc-agi-2-v2-semi-private |
| Gemini 4 Argon | `epoch-ai:epoch-capabilities-index:google-gemini-4-argon-default-epoch-inspect-row-12` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:ale-claw-gemini-4-argon-reasoning-high:1-1 |
| Gemini 4 Carbon | `epoch-ai:epoch-capabilities-index:google-gemini-4-carbon-default-epoch-inspect-row-6` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:ale-claw-gemini-4-carbon-reasoning-high:1-1 |
| Gemini 4 Hydrogen | `epoch-ai:epoch-capabilities-index:google-gemini-4-hydrogen-default-epoch-inspect-row-15` | — | `xhigh` | agents-last-exam | agents-last-exam:agents-last-exam:antigravity-cli-gemini-4-hydrogen-reasoning-xhigh:1-1 |
| Gemini 4 Neon | `epoch-ai:epoch-capabilities-index:google-gemini-4-neon-default-epoch-inspect-row-5` | — | `high` | arc-prize | arc-prize:arc-agi-2:google-gemini-4-neon-high:arc-agi-2-v2-semi-private |
| Gemma 4 31B IT | `epoch-ai:epoch-capabilities-index:google-gemma-4-31b-default-epoch-inspect-row-112` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B IT (thinking) | `epoch-ai:aime:google-gemma-4-31b-default-epoch-inspect-row-8` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B IT (thinking) | `epoch-ai:chess-puzzles:google-gemma-4-31b-default-epoch-inspect-row-8` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B IT (thinking) | `epoch-ai:frontiermath-tier-4-v2:google-gemma-4-31b-default-epoch-inspect-row-6:tier-4-v2` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B IT (thinking) | `epoch-ai:frontiermath-v2:google-gemma-4-31b-default-epoch-inspect-row-7:tiers-1-3-v2` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B IT (thinking) | `epoch-ai:gpqa-diamond:google-gemma-4-31b-default-epoch-inspect-row-6` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B IT (thinking) | `epoch-ai:mystery-game-puzzles:google-gemma-4-31b-default-epoch-inspect-row-11` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| Gemma 4 31B IT (thinking) | `epoch-ai:simpleqa-verified:google-gemma-4-31b-default-epoch-inspect-row-8` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:gemma-4-31b-max-rank-139:1-0-6 |
| GLM-5.1 | `epoch-ai:aime:zai-glm-5-1-default-epoch-inspect-row-115` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 | `epoch-ai:chess-puzzles:zai-glm-5-1-default-epoch-inspect-row-47` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 | `epoch-ai:epoch-capabilities-index:zai-glm-5-1-default-epoch-inspect-row-87` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 | `epoch-ai:frontiermath-tier-4:zai-glm-5-1-default-epoch-inspect-row-8:tier-4` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 | `epoch-ai:frontiermath-v2:zai-glm-5-1-default-epoch-inspect-row-62:tiers-1-3-v2` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 | `epoch-ai:frontiermath:zai-glm-5-1-default-epoch-inspect-row-8` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 | `epoch-ai:gpqa-diamond:zai-glm-5-1-default-epoch-inspect-row-106` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 | `epoch-ai:simpleqa-verified:zai-glm-5-1-default-epoch-inspect-row-67` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.1 | `epoch-ai:swe-bench:zai-glm-5-1-default-epoch-inspect-row-6` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| GLM-5.2 | `epoch-ai:epoch-capabilities-index:zai-glm-5-2-default-epoch-inspect-row-70` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| GLM-5.3-Flash | `epoch-ai:epoch-capabilities-index:zai-glm-5-3-flash-default-epoch-inspect-row-69` | — | `max` | arc-prize | arc-prize:arc-agi-2:zai-glm-5-3-flash-max:arc-agi-2-v2-semi-private |
| GLM-5.4 | `epoch-ai:epoch-capabilities-index:zai-glm-5-4-default-epoch-inspect-row-41` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-4 |
| GPT-5.2 | `epoch-ai:epoch-capabilities-index:openai-gpt-5-2-default-epoch-inspect-row-66` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-2-2025-12-11-thinking-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.2 Pro | `epoch-ai:epoch-capabilities-index:openai-gpt-5-2-pro-xhigh-epoch-inspect-row-45` | — | `high` | arc-prize | arc-prize:arc-agi-2:gpt-5-2-pro-2025-12-11-high:arc-agi-2-v2-semi-private |
| GPT-5.2 Pro (web) | `epoch-ai:frontiermath-tier-4:openai-gpt-5-2-pro-default-epoch-inspect-row-29:tier-4` | — | `high` | arc-prize | arc-prize:arc-agi-2:gpt-5-2-pro-2025-12-11-high:arc-agi-2-v2-semi-private |
| GPT-5.4 | `epoch-ai:epoch-capabilities-index:openai-gpt-5-4-default-epoch-inspect-row-39` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-4-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.4 Mini | `epoch-ai:epoch-capabilities-index:openai-gpt-5-4-mini-default-epoch-inspect-row-92` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-4-mini-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.4 Nano | `epoch-ai:epoch-capabilities-index:openai-gpt-5-4-nano-default-epoch-inspect-row-109` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-4-nano-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.4 Pro | `epoch-ai:epoch-capabilities-index:openai-gpt-5-4-pro-default-epoch-inspect-row-25` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-4-pro-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.4 Pro (web) | `epoch-ai:frontiermath-tier-4:openai-gpt-5-4-pro-default-epoch-inspect-row-19:tier-4` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-4-pro-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.5 | `epoch-ai:epoch-capabilities-index:openai-gpt-5-5-default-epoch-inspect-row-28` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-5-2026-04-22-thinking-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.5 Pro | `epoch-ai:epoch-capabilities-index:openai-gpt-5-5-pro-default-epoch-inspect-row-19` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-5-pro-2026-04-23-xhigh:arc-agi-2-v2-semi-private |
| GPT-5.6 Luna | `epoch-ai:epoch-capabilities-index:openai-gpt-5-6-luna-default-epoch-inspect-row-51` | — | `max` | arc-prize | arc-prize:arc-agi-2:openai-gpt-5-6-luna-max:arc-agi-2-v2-semi-private |
| GPT-5.6 Sol | `epoch-ai:epoch-capabilities-index:openai-gpt-5-6-sol-default-epoch-inspect-row-20` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-5-6-sol-reasoning-max:1-1 |
| GPT-5.6 Terra | `epoch-ai:epoch-capabilities-index:openai-gpt-5-6-terra-default-epoch-inspect-row-23` | — | `max` | arc-prize | arc-prize:arc-agi-2:openai-gpt-5-6-terra-max:arc-agi-2-v2-semi-private |
| GPT-6 Astra | `epoch-ai:epoch-capabilities-index:openai-gpt-6-astra-default-epoch-inspect-row-7` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-astra-reasoning-max:1-1 |
| GPT-6 Luna | `epoch-ai:epoch-capabilities-index:openai-gpt-6-luna-default-epoch-inspect-row-48` | — | `max` | arc-prize | arc-prize:arc-agi-2:openai-gpt-6-luna-max:arc-agi-2-v2-semi-private |
| GPT-6 Sol | `epoch-ai:epoch-capabilities-index:openai-gpt-6-sol-default-epoch-inspect-row-17` | — | `max` | anthropic-releases | anthropic-releases:sonnet-5-5:frontier-code-1-1:gpt6sol-max |
| GPT-6.1 Sol | `epoch-ai:epoch-capabilities-index:openai-gpt-6-1-sol-default-epoch-inspect-row-10` | — | `max` | arc-prize | arc-prize:arc-agi-2:openai-gpt-6-1-sol-max:arc-agi-2-v2-semi-private |
| GPT-6.1 Terra | `epoch-ai:epoch-capabilities-index:openai-gpt-6-1-terra-default-epoch-inspect-row-11` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-1-terra-reasoning-max:1-1 |
| GPT-6.2 Astra | `epoch-ai:epoch-capabilities-index:openai-gpt-6-2-astra-default-epoch-inspect-row-4` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-2-astra-reasoning-max:1-1 |
| GPT-6.2 Sol | `epoch-ai:epoch-capabilities-index:openai-gpt-6-2-sol-default-epoch-inspect-row-8` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-2-sol-reasoning-max:1-1 |
| GPT-6.3 Astra | `epoch-ai:epoch-capabilities-index:openai-gpt-6-3-astra-default-epoch-inspect-row-2` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-3-astra-reasoning-max:1-1 |
| GPT-Ada | `epoch-ai:epoch-capabilities-index:openai-gpt-ada-default-epoch-inspect-row-1` | — | `persistent` | semianalysis-gdpx | semianalysis-gdpx:gdpx:gpt-ada |
| Grok 4.5 | `epoch-ai:epoch-capabilities-index:xai-grok-4-5-default-epoch-inspect-row-61` | — | `high` | arc-prize | arc-prize:arc-agi-2:xai-grok-4-5-high:arc-agi-2-v2-semi-private |
| Grok 4.6 | `epoch-ai:epoch-capabilities-index:xai-grok-4-6-default-epoch-inspect-row-40` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:xai-grok-4-6-xhigh:arc-agi-2-v2-semi-private |
| Grok 4.7 | `epoch-ai:epoch-capabilities-index:xai-grok-4-7-default-epoch-inspect-row-53` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:xai-grok-4-7-xhigh:arc-agi-2-v2-semi-private |
| Inkling | `epoch-ai:epoch-capabilities-index:thinking-machines-inkling-default-epoch-inspect-row-98` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| Inkling 2 Mini | `epoch-ai:epoch-capabilities-index:thinking-machines-inkling-2-mini-default-epoch-inspect-row-80` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| Inkling 2 Small | `epoch-ai:epoch-capabilities-index:thinking-machines-inkling-2-small-default-epoch-inspect-row-33` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| Inkling-Small | `epoch-ai:epoch-capabilities-index:thinking-machines-inkling-small-default-epoch-inspect-row-86` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| Kimi K2.7 Code | `epoch-ai:aime:moonshot-kimi-k2-7-code-default-epoch-inspect-row-129` | — | `max` | surge-chartography | surge-chartography:chartography:kimi-k2-7-code-max-reasoning |
| Kimi K2.7 Code | `epoch-ai:chess-puzzles:moonshot-kimi-k2-7-code-default-epoch-inspect-row-54` | — | `max` | surge-chartography | surge-chartography:chartography:kimi-k2-7-code-max-reasoning |
| Kimi K2.7 Code | `epoch-ai:epoch-capabilities-index:moonshot-kimi-k2-7-code-default-epoch-inspect-row-81` | — | `max` | surge-chartography | surge-chartography:chartography:kimi-k2-7-code-max-reasoning |
| Kimi K2.7 Code | `epoch-ai:frontiermath-tier-4-v2:moonshot-kimi-k2-7-code-default-epoch-inspect-row-75:tier-4-v2` | — | `max` | surge-chartography | surge-chartography:chartography:kimi-k2-7-code-max-reasoning |
| Kimi K2.7 Code | `epoch-ai:frontiermath-v2:moonshot-kimi-k2-7-code-default-epoch-inspect-row-121:tiers-1-3-v2` | — | `max` | surge-chartography | surge-chartography:chartography:kimi-k2-7-code-max-reasoning |
| Kimi K2.7 Code | `epoch-ai:gpqa-diamond:moonshot-kimi-k2-7-code-default-epoch-inspect-row-119` | — | `max` | surge-chartography | surge-chartography:chartography:kimi-k2-7-code-max-reasoning |
| Kimi K2.7 Code | `epoch-ai:simpleqa-verified:moonshot-kimi-k2-7-code-default-epoch-inspect-row-71` | — | `max` | surge-chartography | surge-chartography:chartography:kimi-k2-7-code-max-reasoning |
| Kimi K3 | `epoch-ai:epoch-capabilities-index:moonshot-kimi-k3-default-epoch-inspect-row-34` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:kimi-code-kimi-k3-reasoning-max:1-1 |
| Kimi K3.1 Pro | `epoch-ai:epoch-capabilities-index:moonshot-kimi-k3-1-pro-default-epoch-inspect-row-22` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-1-pro |
| MiniMax-M3 | `epoch-ai:aime:minimax-minimax-m3-default-epoch-inspect-row-112` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `epoch-ai:chess-puzzles:minimax-minimax-m3-default-epoch-inspect-row-162` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `epoch-ai:epoch-capabilities-index:minimax-minimax-m3-default-epoch-inspect-row-95` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `epoch-ai:gpqa-diamond:minimax-minimax-m3-default-epoch-inspect-row-103` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| MiniMax-M3 | `epoch-ai:mystery-game-puzzles:minimax-minimax-m3-default-epoch-inspect-row-68` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| Mistral 5 Flash Preview | `epoch-ai:epoch-capabilities-index:mistral-mistral-5-flash-default-epoch-inspect-row-27` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:mistral-5-0-flash |
| Mistral 5 Nano Preview | `epoch-ai:epoch-capabilities-index:mistral-mistral-5-nano-default-epoch-inspect-row-44` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:mistral-5-0-nano |
| Mistral Large 4 | `epoch-ai:epoch-capabilities-index:mistral-mistral-large-4-default-epoch-inspect-row-68` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:mistral-large-4 |
| Mistral Large 4 Preview | `epoch-ai:epoch-capabilities-index:mistral-mistral-large-4-preview-default-epoch-inspect-row-72` | — | `high` | frontier-code | frontier-code:frontier-code-1-1:mistral-large-4-preview-high |
| Mistral Medium 3.5 | `epoch-ai:epoch-capabilities-index:mistral-mistral-medium-3-5-default-epoch-inspect-row-151` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:mistral-medium-3-5 |
| Muse Ember | `epoch-ai:epoch-capabilities-index:meta-muse-ember-default-epoch-inspect-row-38` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:muse-ember |
| Muse Ember 1.1 | `epoch-ai:epoch-capabilities-index:meta-muse-ember-1-1-default-epoch-inspect-row-26` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:muse-ember-1-1 |
| Muse Glimmer 1.5 | `epoch-ai:epoch-capabilities-index:meta-muse-glimmer-1-5-default-epoch-inspect-row-52` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:muse-glimmer-1-5 |
| Muse Spark 1.1 | `epoch-ai:epoch-capabilities-index:meta-muse-spark-1-1-default-epoch-inspect-row-64` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:muse-spark-1-1 |
| Muse Spark 1.1 | `epoch-ai:simpleqa-verified:meta-muse-spark-1-1-default-epoch-inspect-row-59` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:muse-spark-1-1 |
| Muse Spark 1.2 | `epoch-ai:epoch-capabilities-index:meta-muse-spark-1-2-default-epoch-inspect-row-63` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:muse-spark-1-2 |
| Muse Spark 1.3 | `epoch-ai:epoch-capabilities-index:meta-muse-spark-1-3-default-epoch-inspect-row-37` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:muse-spark-1-3 |
| Muse Spark Open | `epoch-ai:epoch-capabilities-index:meta-muse-spark-open-default-epoch-inspect-row-58` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:meta-muse-spark-open-xhigh:arc-agi-2-v2-semi-private |
| Muse Wonder | `epoch-ai:epoch-capabilities-index:meta-muse-wonder-default-epoch-inspect-row-21` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:muse-wonder |
| Nemotron 3 Ultra | `epoch-ai:epoch-capabilities-index:nvidia-nemotron-3-ultra-default-epoch-inspect-row-105` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nemotron-3-ultra | `epoch-ai:aime:nvidia-nemotron-3-ultra-default-epoch-inspect-row-110` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nemotron-3-ultra | `epoch-ai:gpqa-diamond:nvidia-nemotron-3-ultra-default-epoch-inspect-row-101` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nemotron-3-ultra | `epoch-ai:mystery-game-puzzles:nvidia-nemotron-3-ultra-default-epoch-inspect-row-108` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| Qwen 3.8 Max | `epoch-ai:epoch-capabilities-index:alibaba-qwen3-8-max-default-epoch-inspect-row-42` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| Qwen3.8 Max (0902) | `epoch-ai:epoch-capabilities-index:alibaba-qwen3-8-max-default-epoch-inspect-row-57` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| Qwen4-35B-A3B | `epoch-ai:epoch-capabilities-index:alibaba-qwen4-35b-a3b-default-epoch-inspect-row-83` | — | `max` | livebench | livebench-2026-12-16:livebench-browser:qwen4-35b-a3b |
| Qwen4-Max | `epoch-ai:epoch-capabilities-index:alibaba-qwen4-max-default-epoch-inspect-row-31` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen4-max |
| Tencent Hy4 | `epoch-ai:epoch-capabilities-index:tencent-hy4-default-epoch-inspect-row-24` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |

### Unlabelled rows assigned the outside-the-ladder default

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| Gemma 4 26B A4B | `epoch-ai:epoch-capabilities-index:google-gemma-4-26b-a4b-default-epoch-inspect-row-141` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:aime:moonshot-kimi-k2-6-default-epoch-inspect-row-213` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:chess-puzzles:moonshot-kimi-k2-6-default-epoch-inspect-row-52` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:epoch-capabilities-index:moonshot-kimi-k2-6-default-epoch-inspect-row-77` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:frontiermath-tier-4-v2:moonshot-kimi-k2-6-default-epoch-inspect-row-97:tier-4-v2` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:frontiermath-tier-4:moonshot-kimi-k2-6-default-epoch-inspect-row-10:tier-4` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:frontiermath-v2:moonshot-kimi-k2-6-default-epoch-inspect-row-142:tiers-1-3-v2` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:frontiermath:moonshot-kimi-k2-6-default-epoch-inspect-row-9` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:furniture-assembly:moonshot-kimi-k2-6-default-epoch-inspect-row-38` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:gpqa-diamond:moonshot-kimi-k2-6-default-epoch-inspect-row-205` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:mystery-game-puzzles:moonshot-kimi-k2-6-default-epoch-inspect-row-171` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:simpleqa-verified:moonshot-kimi-k2-6-default-epoch-inspect-row-124` | — | `default` | — | — |
| Kimi K2.6 | `epoch-ai:swe-bench:moonshot-kimi-k2-6-default-epoch-inspect-row-8` | — | `default` | — | — |
| Muse Spark | `epoch-ai:aime:meta-muse-spark-default-epoch-inspect-row-219` | — | `default` | — | — |
| Muse Spark | `epoch-ai:epoch-capabilities-index:meta-muse-spark-default-epoch-inspect-row-74` | — | `default` | — | — |
| Muse Spark | `epoch-ai:frontiermath-tier-4:meta-muse-spark-default-epoch-inspect-row-17:tier-4` | — | `default` | — | — |
| Muse Spark | `epoch-ai:frontiermath:meta-muse-spark-default-epoch-inspect-row-16` | — | `default` | — | — |
| Muse Spark | `epoch-ai:gpqa-diamond:meta-muse-spark-default-epoch-inspect-row-211` | — | `default` | — | — |
| Qwen3.6 27B | `epoch-ai:aime:alibaba-qwen3-6-27b-default-epoch-inspect-row-134` | — | `default` | — | — |
| Qwen3.6 27B | `epoch-ai:epoch-capabilities-index:alibaba-qwen3-6-27b-default-epoch-inspect-row-106` | — | `default` | — | — |
| Qwen3.6 27B | `epoch-ai:frontiermath-v2:alibaba-qwen3-6-27b-default-epoch-inspect-row-64:tiers-1-3-v2` | — | `default` | — | — |
| Qwen3.6 27B | `epoch-ai:gpqa-diamond:alibaba-qwen3-6-27b-default-epoch-inspect-row-124` | — | `default` | — | — |
| Qwen3.7 Max | `epoch-ai:aime:alibaba-qwen3-7-max-default-epoch-inspect-row-126` | — | `default` | — | — |
| Qwen3.7 Max | `epoch-ai:chess-puzzles:alibaba-qwen3-7-max-default-epoch-inspect-row-154` | — | `default` | — | — |
| Qwen3.7 Max | `epoch-ai:frontiermath-tier-4-v2:alibaba-qwen3-7-max-default-epoch-inspect-row-72:tier-4-v2` | — | `default` | — | — |
| Qwen3.7 Max | `epoch-ai:frontiermath-v2:alibaba-qwen3-7-max-default-epoch-inspect-row-118:tiers-1-3-v2` | — | `default` | — | — |
| Qwen3.7 Max | `epoch-ai:gpqa-diamond:alibaba-qwen3-7-max-default-epoch-inspect-row-116` | — | `default` | — | — |
| Qwen3.7 Max | `epoch-ai:mystery-game-puzzles:alibaba-qwen3-7-max-default-epoch-inspect-row-157` | — | `default` | — | — |
| Qwen3.7 Max | `epoch-ai:simpleqa-verified:alibaba-qwen3-7-max-default-epoch-inspect-row-74` | — | `default` | — | — |
| Qwen3.7 Max | `epoch-ai:swe-bench:alibaba-qwen3-7-max-default-epoch-inspect-row-2` | — | `default` | — | — |
| Qwen3.7 Plus | `epoch-ai:aime:alibaba-qwen3-7-plus-default-epoch-inspect-row-143` | — | `default` | — | — |
| Qwen3.7 Plus | `epoch-ai:gpqa-diamond:alibaba-qwen3-7-plus-default-epoch-inspect-row-134` | — | `default` | — | — |
| Qwen3.7 Plus | `epoch-ai:mystery-game-puzzles:alibaba-qwen3-7-plus-default-epoch-inspect-row-58` | — | `default` | — | — |
| Qwen3.7-Max | `epoch-ai:epoch-capabilities-index:alibaba-qwen3-7-max-default-epoch-inspect-row-65` | — | `default` | — | — |
| Qwen3.7-Plus | `epoch-ai:epoch-capabilities-index:alibaba-qwen3-7-plus-default-epoch-inspect-row-99` | — | `default` | — | — |

<!-- C6-EFFORT-INFERENCE:END -->
