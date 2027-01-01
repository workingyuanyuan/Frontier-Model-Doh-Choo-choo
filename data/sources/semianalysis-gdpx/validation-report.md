# SemiAnalysis GDPx acquisition validation

- Source https://gdpx.semianalysis.com/; version 1.0; results updated 2026-12-31
- Observed 2027-01-01T02:57:29.535Z
- Evidence `sha256:34c013f4c01d89cd977c01b18b4f3aa19bd8e167125ca481c42e9944e9056344` (results), `sha256:e67eccf7cea54ceda7d8c894f2ba9809aad085570c51ed1efa47209fbabda990` (page)
- Models 34; rendered model count 34; one-domain specialist models omitted 6 (Kimi K3.1 Pro Abliterated, DeepSeek 4.1 Flash 1017 Abliterated, HO1, GPT-6 Cyber, GPT 5.6 Cyber, GPT 6.2 Cyber).
- Materialized costs 32; models without a public price 2.
- The GDPx score is recomputed from the published partner scores with the page's stated weights (11 equal domains, equal partners within a domain). It equals the displayed score on all 16 server-rendered leaderboard rows.
- `Persistent` is the effort tier above `max` (user decision 2026-12-22).
- `Highest` names no effort tier, so those rows carry no effort and use the cross-source vote. The source label stays in provenance.

## Rows

| Source model | Canonical identity | Harness | Source reasoning | Effort | GDPx | $ / task | Partially scored task sets |
|---|---|---|---|---|---:|---:|---|
| Claude Fable 5.2 | anthropic-claude-fable-5-2 | Claude Code | Max | max | 16.44 | 88.15 | — |
| Muse Wonder Full | meta-muse-wonder-full | Muse Code | Highest | null | 9.00 | — | beautiful-machines 19/21 |
| Claude Opus 5.5 | anthropic-claude-opus-5-5 | Claude Code | Max | max | 11.90 | 51.87 | — |
| GPT-6 Luna | openai-gpt-6-luna | Codex | Max | max | 5.11 | 0.92 | beautiful-machines 20/21 |
| GPT-6 Astra | openai-gpt-6-astra | Codex | Max | max | 9.60 | 54.53 | — |
| Gemini 4 Argon | google-gemini-4-argon | Antigravity | High | high | 7.34 | 12.79 | beautiful-machines 19/21 |
| GPT 6.1 Sol | openai-gpt-6-1-sol | Codex | Max | max | 8.43 | 9.8 | extrapolate 9/10 |
| Claude Sonnet 5.5 | anthropic-claude-sonnet-5-5 | Claude Code | Max | max | 8.22 | 45.27 | — |
| Inkling | thinking-machines-inkling | OpenCode | Highest | null | 2.34 | 6.7 | beautiful-machines 20/21 |
| Gemini 4 Carbon | google-gemini-4-carbon | Antigravity | High | high | 10.87 | 16.29 | ergodex 13/14; beautiful-machines 19/21 |
| Claude Haiku 5.5 | anthropic-claude-haiku-5-5 | Claude Code | Max | max | 4.94 | 3.98 | fleet 17/18 |
| Muse Wonder | meta-muse-wonder | Muse Code | Highest | null | 6.82 | 15.63 | beautiful-machines 19/21 |
| Claude Fable 5.1 | anthropic-claude-fable-5-1 | Claude Code | Max | max | 8.53 | 67.16 | — |
| GPT 6.1 Terra | openai-gpt-6-1-terra | Codex | Max | max | 8.48 | 15.02 | fleet 15/18; extrapolate 9/10 |
| Grok 4.7 | xai-grok-4-7 | Grok Build | xHigh | xhigh | 3.87 | 16.34 | beautiful-machines 20/21 |
| Muse Spark Open | meta-muse-spark-open | Muse Code | Highest | null | 1.67 | 4.35 | living-context 21/24; emulated 9/10 |
| DeepSeek 4.1 Flash 1017 | deepseek-deepseek-v4-1-flash-1017 | DeepSeek Harness | Highest | null | 5.39 | 0.94 | fleet 15/18; beautiful-machines 20/21 |
| Kimi K3 | moonshot-kimi-k3 | Kimi Code | Highest | null | 3.70 | 28.38 | fleet 17/18; beautiful-machines 20/21 |
| MiniMax M3.1 Flash | minimax-minimax-m3-1-flash | MCode | Highest | null | 4.01 | 1.61 | fleet 17/18 |
| Qwen 3.8 Max | alibaba-qwen3-8-max | OpenCode | Highest | null | 3.47 | 11.53 | fleet 17/18 |
| GLM 5.3 | null | ZCode | Max | max | 2.78 | 11.85 | fleet 17/18; beautiful-machines 20/21 |
| GPT 6.2 Astra | openai-gpt-6-2-astra | Codex | Max | max | 19.26 | 46.76 | — |
| GPT 6.2 Sol | openai-gpt-6-2-sol | Codex | Max | max | 11.47 | 9.22 | beautiful-machines 20/21 |
| Qwen 4 Max | alibaba-qwen4-max | Claude Code | XHigh | xhigh | 7.44 | 11.72 | — |
| Kimi K3.1 Pro | moonshot-kimi-k3-1-pro | Kimi Code | Max | max | 6.32 | 19.83 | — |
| Gemini 4 Neon | google-gemini-4-neon | Antigravity | XHigh | xhigh | 10.14 | 29.04 | — |
| MiniMax M4 | minimax-minimax-m4 | Claude Code | Max | max | 5.29 | 7.18 | fleet 16/18 |
| GPT 6.3 Astra | openai-gpt-6-3-astra | Codex | Persistent | persistent | 29.31 | 117.89 | — |
| Amazon Ergo | amazon-ergo-1-0 | Claude Code | Max | max | 5.14 | 4.77 | fleet 17/18 |
| DeepSeek 4.1 Flash 1214 | deepseek-deepseek-v4-1-flash-1214 | Claude Code | Max | max | 6.55 | 1.32 | fleet 17/18 |
| GPT-Ada | openai-gpt-ada | Codex | Persistent | persistent | 33.56 | — | — |
| Claude Opus 5.6 | anthropic-claude-opus-5-6 | Claude Code | Max | max | 33.70 | 48.36 | — |
| Claude Sonnet 5.6 | anthropic-claude-sonnet-5-6 | Claude Code | Max | max | 22.08 | 28.27 | — |
| Grok 5 | xai-grok-5-beta | Grok Build | Max | max | 29.93 | 51.28 | fleet 17/18; beautiful-machines 20/21 |

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `semianalysis-gdpx`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| DeepSeek 4.1 Flash 1017 | `semianalysis-gdpx:gdpx:deepseek-4-1-flash` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:openclaw-cli-deepseek-deepseek-v4-1-flash-1017-reasoning-max:1-1 |
| Inkling | `semianalysis-gdpx:gdpx:inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| Kimi K3 | `semianalysis-gdpx:gdpx:kimi-k3` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:kimi-code-kimi-k3-reasoning-max:1-1 |
| MiniMax M3.1 Flash | `semianalysis-gdpx:gdpx:minimax-m3-1-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:minimax-m3-1-flash |
| Muse Spark Open | `semianalysis-gdpx:gdpx:muse-spark-open` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:meta-muse-spark-open-xhigh:arc-agi-2-v2-semi-private |
| Muse Wonder | `semianalysis-gdpx:gdpx:muse-wonder` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:muse-wonder |
| Muse Wonder Full | `semianalysis-gdpx:gdpx:muse-wonder-full` | — | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:muse-wonder-full-max |
| Qwen 3.8 Max | `semianalysis-gdpx:gdpx:qwen-3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
