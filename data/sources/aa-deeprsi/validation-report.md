# DeepRSI v1.1 acquisition validation

- [Artificial Analysis evaluation](https://artificialanalysis.ai/evaluations/deeprsi)
- Observed 2026-12-26T12:17:39.488Z.
- Original response evidence `sha256:91f034631f2c1fe4aaf0d04ba600cdc7d85a3a722f2685390b87ff8f50ca9869`.
- Rendered headline chart evidence `sha256:1ed730072abb25aea17c97f225d433d09a81033c7e6b5281f0bc10a1c7ee49aa`.
- All 11 embedded model labels and rounded ratings match the rendered chart.
- Unresolved catalog identities (0) none.
- Artificial Analysis runs each model once on each of 13 Hillclimb tasks in Stirrup, for up to 48 hours or 3,500 turns per task. The benchmark fits Elo from head-to-head comparisons of improvements over the starter code on private tests and credits zero improvement for reward hacking.
- The exact Elo is kept as the raw rating. The site estimates expected win probability against the starter code as 100 / (1 + 10 ** ((1000 - Elo) / 400)), using a 400-point scale assumption. The starter code is the fixed reference and has no model row.
- Cost, task category, intermediate progress, compute use, token usage, overfitting and reward-hacking diagnostics are outside this scored snapshot.

| Published model configuration | Canonical ID | Displayed Elo |
|---|---|---:|
| Claude Opus 5.6 (Max, Default Fallback) | anthropic-claude-opus-5-6 | 1987 |
| GPT-6.3 Astra (Max) | openai-gpt-6-3-astra | 1794 |
| Claude Opus 5.5 (Max, Default Fallback) | anthropic-claude-opus-5-5 | 1694 |
| Claude Fable 5.2 (Max, Default Fallback) | anthropic-claude-fable-5-2 | 1690 |
| Gemini 4 Carbon (High) | google-gemini-4-carbon | 1649 |
| Gemini 4 Neon (Xhigh) | google-gemini-4-neon | 1642 |
| GPT-6.2 Sol (Max) | openai-gpt-6-2-sol | 1570 |
| Muse Wonder Full (Max) | meta-muse-wonder-full | 1449 |
| MiniMax-M4 (Max) | minimax-minimax-m4 | 1412 |
| DeepSeek V4.1 Flash 1214 (Max) | deepseek-deepseek-v4-1-flash-1214 | 1272 |
| Kimi K3.1 Pro (Max) | moonshot-kimi-k3-1-pro | 1251 |

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `aa-deeprsi`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

- None.

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
