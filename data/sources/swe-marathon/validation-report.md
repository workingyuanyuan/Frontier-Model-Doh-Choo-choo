# SWE-Marathon v1.2 acquisition validation

- Source https://www.swe-marathon.org/#leaderboard
- Observed 2027-01-02T10:32:07.906Z
- Evidence `sha256:0c1b92a325060ec6549b5408f91302e55137c6dfb81f0a35b241454425e3c528` (application script with the results), `sha256:62af88cc1cbf473b63ae7ac874ad7606a5a47774e94f0a9ebfbaf8b1b947cf74` (page)
- Rows 19. 16 equal the mean pass rate recomputed from 20 tasks with 6 trials each.
- Rows published without per-task trials, taken as displayed: Grok 5 Beta, MiniMax M4, Baidu Ernie 5.5 Flash Preview.
- Only the pass@1 rate is materialized. Partial scores and token counts stay in raw evidence; v1.0 and v1.1 boards are archived by the organizer and are not read.

## Rows

| Source model | Canonical identity | Harness | Effort | pass@1 | Checked against trials |
|---|---|---|---|---:|---|
| Baidu Ernie 5.5 Flash Preview | baidu-ernie-5-5-flash-preview | Claude Code | high | 25.00 | no |
| Claude Fable 5.2 | anthropic-claude-fable-5-2 | Claude Code | max | 73.33 | yes |
| Claude Haiku 5.5 | anthropic-claude-haiku-5-5 | Claude Code | max | 43.33 | yes |
| Claude Opus 5.5 | anthropic-claude-opus-5-5 | Claude Code | max | 72.50 | yes |
| Claude Sonnet 5.5 | anthropic-claude-sonnet-5-5 | Claude Code | max | 62.50 | yes |
| DeepSeek V4.1 Flash | null | Claude Code | max | 29.17 | yes |
| Gemini 4 Argon | google-gemini-4-argon | Antigravity CLI | high | 48.33 | yes |
| Gemini 4 Carbon | google-gemini-4-carbon | Antigravity CLI | high | 55.83 | yes |
| Gemini 4 Hydrogen | google-gemini-4-hydrogen | Antigravity CLI | xhigh | 46.67 | yes |
| Gemini 4 Neon | google-gemini-4-neon | Antigravity CLI | xhigh | 58.33 | yes |
| GPT-6.1 Sol | openai-gpt-6-1-sol | Codex | max | 56.67 | yes |
| GPT-6.2 Astra | openai-gpt-6-2-astra | Codex | max | 80.83 | yes |
| GPT-6.2 Sol | openai-gpt-6-2-sol | Codex | max | 69.17 | yes |
| GPT-6.3 Astra | openai-gpt-6-3-astra | Codex | max | 81.67 | yes |
| GPT-6 Astra | openai-gpt-6-astra | Codex | max | 57.50 | yes |
| Grok 5 Beta | xai-grok-5-beta | Grok Build | max | 85.00 | no |
| Kimi K3.1 Pro | moonshot-kimi-k3-1-pro | Claude Code | max | 39.17 | yes |
| MiniMax M4 | minimax-minimax-m4 | Claude Code | max | 44.00 | no |
| Muse Wonder | meta-muse-wonder | Muse Code | max | 30.00 | yes |
