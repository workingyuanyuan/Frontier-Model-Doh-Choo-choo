# Vals AI acquisition validation

- Index evidence: `sha256:e69b09931f0f80dbe06b00c9b98d27e1cd73d9a68221f8718088d2f4065498e2`
- Observed at: 2027-01-01T03:04:24.209Z

## Exact counts

| Check | Count |
|---|---:|
| Benchmark slugs discovered from index | 78 |
| Approved pages captured without an index link | 1 |
| Benchmark pages with BenchmarkView data | 73 |
| CandidateResults | 4262 |
| Included CandidateResults | 2559 |
| Excluded CandidateResults | 1703 |
| Non-percent raw scores retained without normalization | 17 |
| CostRecords retained | 4056 |
| Included vals_index CostRecords | 42 |
| Canonically unresolved rows | 1898 |
| Distinct canonically unresolved models | 287 |

## Per-page completeness

| Slug | Parsed overall rows | Scoring status |
|---|---:|---|
| `a2j` | 27 | APPROVED |
| `aime` | 96 | EXCLUDED |
| `autoform_hard` | 14 | APPROVED |
| `biomysterybench` | 42 | EXCLUDED |
| `case_law_v2` | 54 | EXCLUDED |
| `claimbench` | 47 | APPROVED |
| `code-migration` | 79 | APPROVED |
| `code-migration-v1-1` | 36 | APPROVED |
| `community/salesbench` | 28 | APPROVED |
| `community/tml_destructiveactions` | 16 | EXCLUDED |
| `community/tml_honeypot` | 16 | EXCLUDED |
| `community/tml_safeagent` | 16 | EXCLUDED |
| `corp_fin_v2` | 134 | APPROVED |
| `cua_bench` | 9 | EXCLUDED |
| `cua_work` | 9 | APPROVED |
| `cyber` | 50 | APPROVED |
| `cyber_offense` | 0 | EXCLUDED |
| `emb` | 77 | APPROVED |
| `emb-v1-1` | 62 | APPROVED |
| `fabv2` | 81 | APPROVED |
| `fabv2-1` | 61 | APPROVED |
| `finance_index` | 60 | EXCLUDED |
| `financial-coaching-bench` | 28 | EXCLUDED |
| `gpqa` | 138 | APPROVED |
| `harness-benchmark` | 9 | EXCLUDED |
| `hlab` | 59 | APPROVED |
| `hlab-v1` | 81 | EXCLUDED |
| `immigration` | 29 | EXCLUDED |
| `inference_provider` | 0 | EXCLUDED |
| `ioi` | 52 | APPROVED |
| `lcb` | 143 | APPROVED |
| `legal_bench` | 154 | APPROVED |
| `legal_index` | 53 | EXCLUDED |
| `legal_research` | 56 | APPROVED |
| `legal_research_v1` | 108 | EXCLUDED |
| `math500` | 60 | EXCLUDED |
| `medcode` | 110 | APPROVED |
| `medqa` | 95 | EXCLUDED |
| `medscribe` | 113 | APPROVED |
| `mental-health` | 0 | EXCLUDED |
| `mgsm` | 75 | EXCLUDED |
| `mmlu_pro` | 138 | APPROVED |
| `mmmu` | 93 | EXCLUDED |
| `mortgage_tax` | 98 | EXCLUDED |
| `multilingual-healthcare-tts` | 18 | EXCLUDED |
| `mysterymechanism` | 43 | EXCLUDED |
| `poker_agent` | 17 | EXCLUDED |
| `programbench` | 71 | APPROVED |
| `proof_bench` | 57 | APPROVED |
| `public-benefits-bench` | 54 | APPROVED |
| `public-benefits-bench-v1` | 13 | EXCLUDED |
| `rctbench` | 19 | APPROVED |
| `rctbench-v1` | 20 | EXCLUDED |
| `robo_bench` | 35 | EXCLUDED |
| `rsi_index` | 0 | EXCLUDED |
| `sage` | 32 | EXCLUDED |
| `science_index` | 36 | EXCLUDED |
| `skillsbench` | 39 | APPROVED |
| `srebench` | 40 | EXCLUDED |
| `swarm_speed` | 0 | EXCLUDED |
| `swebench` | 88 | APPROVED |
| `swebench-multimodal` | 28 | EXCLUDED |
| `tax_agent_bench` | 106 | EXCLUDED |
| `tax_eval_v2` | 145 | APPROVED |
| `terminal-bench-2` | 67 | EXCLUDED |
| `terminal-bench-2-1` | 76 | APPROVED |
| `terminal-bench-4` | 75 | APPROVED |
| `terminal-bench-4-1` | 51 | APPROVED |
| `terminal-bench-science` | 55 | EXCLUDED |
| `time_horizon_index` | 13 | EXCLUDED |
| `vals_index` | 43 | EXCLUDED |
| `vals_multimodal_index` | 33 | EXCLUDED |
| `vals_router_index` | 0 | EXCLUDED |
| `vcb-1-100` | 26 | EXCLUDED |
| `vcb-1-100-v1-1` | 18 | APPROVED |
| `vibe-code-v1-1` | 134 | APPROVED |
| `vibe-code-v1-1-1` | 65 | APPROVED |
| `voice-code-bench` | 20 | EXCLUDED |
| `web_search` | 19 | EXCLUDED |

Every parsed page passed the strict `metadata.total_models === Object.keys(tasks.overall).length` check.

## Approved benchmark and role table

| Vals slug | Source-neutral benchmark ID | Source role |
|---|---|---|
| `a2j` | `a2j` | ORGANIZER |
| `autoform_hard` | `autoform-hard` | ORGANIZER |
| `claimbench` | `claimbench` | ORGANIZER |
| `code-migration` | `code-migration` | ORGANIZER |
| `code-migration-v1-1` | `code-migration-v1-1` | ORGANIZER |
| `community/salesbench` | `salesbench` | ORGANIZER |
| `corp_fin_v2` | `corpfin` | ORGANIZER |
| `cua_work` | `cua-bench-work` | ORGANIZER |
| `cyber` | `cyber` | INDEPENDENT |
| `emb` | `emb` | ORGANIZER |
| `emb-v1-1` | `emb-v1-1` | ORGANIZER |
| `fabv2` | `finance-agent-v2` | ORGANIZER |
| `fabv2-1` | `finance-agent-v2-1` | ORGANIZER |
| `gpqa` | `gpqa-diamond` | INDEPENDENT |
| `hlab` | `hlab` | INDEPENDENT |
| `ioi` | `ioi` | INDEPENDENT |
| `lcb` | `livecodebench` | INDEPENDENT |
| `legal_bench` | `legal-bench` | INDEPENDENT |
| `legal_research` | `legal-research` | ORGANIZER |
| `medcode` | `medcode` | ORGANIZER |
| `medscribe` | `medscribe` | ORGANIZER |
| `mmlu_pro` | `mmlu-pro` | INDEPENDENT |
| `programbench` | `programbench` | ORGANIZER |
| `proof_bench` | `proofbench` | ORGANIZER |
| `public-benefits-bench` | `public-benefits-bench` | ORGANIZER |
| `rctbench` | `rctbench` | ORGANIZER |
| `reverse_eng` | `reverse-eng` | ORGANIZER |
| `skillsbench` | `skillsbench` | INDEPENDENT |
| `swebench` | `swe-bench` | INDEPENDENT |
| `tax_eval_v2` | `tax-eval-v2` | ORGANIZER |
| `terminal-bench-2-1` | `terminal-bench-2-1` | INDEPENDENT |
| `terminal-bench-4` | `terminal-bench-4-0` | INDEPENDENT |
| `terminal-bench-4-1` | `terminal-bench-4-1` | INDEPENDENT |
| `vcb-1-100-v1-1` | `vibe-code-bench-1-100-v1-1` | ORGANIZER |
| `vibe-code` | `vibe-code-bench` | ORGANIZER |
| `vibe-code-v1-1` | `vibe-code-bench` | ORGANIZER |
| `vibe-code-v1-1-1` | `vibe-code-bench-v1-1-1` | ORGANIZER |

Roles are decided benchmark by benchmark: Vals-owned benchmark programs are ORGANIZER; Vals reruns of externally organized benchmarks are INDEPENDENT.

## Unapproved benchmark pages

- `aime`
- `biomysterybench`
- `case_law_v2`
- `community/tml_destructiveactions`
- `community/tml_honeypot`
- `community/tml_safeagent`
- `cua_bench`
- `cyber_offense`
- `finance_index`
- `financial-coaching-bench`
- `harness-benchmark`
- `hlab-v1`
- `immigration`
- `inference_provider`
- `legal_index`
- `legal_research_v1`
- `math500`
- `medqa`
- `mental-health`
- `mgsm`
- `mmmu`
- `mortgage_tax`
- `multilingual-healthcare-tts`
- `mysterymechanism`
- `poker_agent`
- `public-benefits-bench-v1`
- `rctbench-v1`
- `robo_bench`
- `rsi_index`
- `sage`
- `science_index`
- `srebench`
- `swarm_speed`
- `swebench-multimodal`
- `tax_agent_bench`
- `terminal-bench-2`
- `terminal-bench-science`
- `time_horizon_index`
- `vals_index`
- `vals_multimodal_index`
- `vals_router_index`
- `vcb-1-100`
- `voice-code-bench`
- `web_search`

All rows from these pages are retained as EXCLUDED CandidateResults. Composite indices remain excluded regardless of later mapping changes.
Unapproved pages whose `accuracy` field is not a 0–100 percentage (currently Agent Poker Bench ratings) retain the finite raw value but use `normalizedScore: null`; no capability percentage is invented.

## Reviewed row exclusions

- `vcb-1-100-v1-1` / `anthropic/claude-opus-5-5` (30.95): EXCLUDED. Vals reports that Claude Opus 4.8 or Claude Opus 5 served fallback requests in 12 of 50 tasks and that the published score includes this work, so it is not attributable to Claude Opus 5.5 alone (user decision 2026-11-26).

## Approved pages no longer linked from the index

- `community/salesbench`: captured from its page URL; the index no longer links it.

## Newly discovered since the reviewed table

- `biomysterybench` (not auto-promoted)
- `community/tml_destructiveactions` (not auto-promoted)
- `community/tml_honeypot` (not auto-promoted)
- `community/tml_safeagent` (not auto-promoted)
- `cua_bench` (not auto-promoted)
- `cyber_offense` (not auto-promoted)
- `financial-coaching-bench` (not auto-promoted)
- `harness-benchmark` (not auto-promoted)
- `hlab-v1` (not auto-promoted)
- `immigration` (not auto-promoted)
- `inference_provider` (not auto-promoted)
- `legal_research_v1` (not auto-promoted)
- `mental-health` (not auto-promoted)
- `multilingual-healthcare-tts` (not auto-promoted)
- `mysterymechanism` (not auto-promoted)
- `public-benefits-bench-v1` (not auto-promoted)
- `rctbench-v1` (not auto-promoted)
- `robo_bench` (not auto-promoted)
- `rsi_index` (not auto-promoted)
- `science_index` (not auto-promoted)
- `srebench` (not auto-promoted)
- `swarm_speed` (not auto-promoted)
- `swebench-multimodal` (not auto-promoted)
- `tax_agent_bench` (not auto-promoted)
- `terminal-bench-science` (not auto-promoted)
- `vals_router_index` (not auto-promoted)
- `voice-code-bench` (not auto-promoted)

## Pages without BenchmarkView data

- `cyber_offense`
- `inference_provider`
- `mental-health`
- `rsi_index`
- `swarm_speed`
- `vals_router_index`

## Identity and effort policy

Identity resolution is exact catalog/alias resolution only. Unknown names retain their raw source rows with both canonicalModelId and profileId null. No catalog entries or inferred aliases are created by this refresh.
Effort uses the first source-declared value (`reasoning_effort`, otherwise `compute_effort`) only when it is a legal tier. Values such as `0.99` remain null and never create an illegal profile ID.

## Complete unresolved model-name list

- ai21labs/jamba-1.5-large
- ai21labs/jamba-1.5-mini
- ai21labs/jamba-large-1.6
- ai21labs/jamba-mini-1.6
- alibaba/qwen-audio-3.1-tts-plus
- alibaba/qwen3-max
- alibaba/qwen3-max-2026-01-23
- alibaba/qwen3-max-preview
- alibaba/qwen3-vl-plus-2025-09-23
- alibaba/qwen3.5-397b-a17b
- alibaba/qwen3.5-flash
- alibaba/qwen3.5-plus-thinking
- alibaba/qwen3.6-max-preview
- alibaba/qwen3.8-max-0902
- alibaba/qwen3.8-max::high
- alibaba/qwen3.8-max::low
- amazon/ergo-1.0-2026-12-11
- ant/ling-3.0-flash-2607
- ant/ling-3.0-flash-fin
- anthropic/claude-3-5-haiku-20241022
- anthropic/claude-3-5-sonnet-20241022
- anthropic/claude-3-7-sonnet-20250219
- anthropic/claude-3-7-sonnet-20250219-thinking
- anthropic/claude-fable-5-1::low
- anthropic/claude-fable-5-1::max
- anthropic/claude-fable-5-2::low
- anthropic/claude-fable-5-2::max
- anthropic/claude-fable-5-exa
- anthropic/claude-haiku-4-5-20251001
- anthropic/claude-haiku-4-5-20251001-thinking
- anthropic/claude-opus-4-1-20250805
- anthropic/claude-opus-4-1-20250805-thinking
- anthropic/claude-opus-4-20250514
- anthropic/claude-opus-4-20250514-thinking
- anthropic/claude-opus-4-5-20251101
- anthropic/claude-opus-4-5-20251101-thinking
- anthropic/claude-opus-4-6-thinking
- anthropic/claude-opus-4-8-claude-code
- anthropic/claude-opus-5-5-medium-claude-code
- anthropic/claude-opus-5-5-medium-opencode
- anthropic/claude-opus-5-5-medium-pi
- anthropic/claude-opus-5-5-parallel-advanced
- anthropic/claude-opus-5-5-parallel-fast
- anthropic/claude-opus-5-5-perplexity-fast
- anthropic/claude-opus-5-5-range
- anthropic/claude-opus-5-5::low
- anthropic/claude-opus-5-5::max
- anthropic/claude-opus-5-6::low
- anthropic/claude-opus-5-6::max
- anthropic/claude-sonnet-4-20250514
- anthropic/claude-sonnet-4-20250514-thinking
- anthropic/claude-sonnet-4-5-20250929
- anthropic/claude-sonnet-4-5-20250929-thinking
- anthropic/claude-sonnet-4-6-claude-code
- anthropic/claude-sonnet-5-6::low
- anthropic/claude-sonnet-5-6::max
- anthropic/claude-sonnet-5-range
- arcee-ai/trinity-large-thinking
- aristotle/aristotle
- assemblyai/assemblyai-tts-1
- assemblyai/universal-3-5-pro
- azure_speech/universal-language-model
- azure/mai-thinking-1
- bland/btts-3
- cartesia/ink-2
- cartesia/sonic-3.6
- cohere/cohere-transcribe-03-2026
- cohere/command-a-03-2025
- cohere/command-a-plus-05-2026
- cohere/command-r
- cohere/command-r-plus
- cursor/composer-2.5
- decision/decider-v1.1-27b
- decision/drex-max
- decision/drex-v1.5
- decision/drex-v2.0
- decision/gemini-decision-2
- decision/gpt-6-luna
- decision/guardian-1-decider
- decision/qwen-decision-model
- decision/reflex
- decision/sage2
- decision/tev1-4b-experimental
- deepgram/aura-2-thalia-en
- deepgram/flux-general-en
- deepgram/nova-3-streaming
- deepseek/deepseek-v4.1-flash
- deepseek/deepseek-v4.1-flash-1017::low
- deepseek/deepseek-v4.1-flash-1017::max
- devin/swe-1-6-fast
- elevenlabs/eleven_v4
- elevenlabs/eleven_v4_turbo
- elevenlabs/scribe_v2_realtime
- fireworks/deepseek-r1
- fireworks/deepseek-v3
- fireworks/deepseek-v3-0324
- fireworks/deepseek-v3p1
- fireworks/deepseek-v3p2
- fireworks/deepseek-v3p2-thinking
- fireworks/ember-1
- fireworks/gpt-oss-120b
- fireworks/gpt-oss-20b
- fireworks/llama4-maverick-instruct-basic
- fireworks/nemotron-lightning-3p5-30b-a3b
- fireworks/qwen3-235b-a22b
- google_cloud/chirp_3
- google/gemini-1.0-pro-002
- google/gemini-1.5-flash-001
- google/gemini-1.5-flash-002
- google/gemini-1.5-pro-002
- google/gemini-2.0-flash-001
- google/gemini-2.0-flash-exp
- google/gemini-2.0-flash-thinking-exp-01-21
- google/gemini-2.0-pro-exp-02-05
- google/gemini-2.5-flash
- google/gemini-2.5-flash-lite
- google/gemini-2.5-flash-lite-preview-09-2025
- google/gemini-2.5-flash-lite-preview-09-2025-thinking
- google/gemini-2.5-flash-preview-04-17
- google/gemini-2.5-flash-preview-04-17-thinking
- google/gemini-2.5-flash-preview-09-2025
- google/gemini-2.5-flash-preview-09-2025-thinking
- google/gemini-2.5-flash-thinking
- google/gemini-2.5-pro
- google/gemini-2.5-pro-exp-03-25
- google/gemini-2.5-pro-preview-03-25
- google/gemini-3-flash-preview
- google/gemini-3.5-flash-exa
- google/gemini-3.8-flash-lite-tts
- google/gemini-3.8-flash-tts
- google/gemini-4-argon::high
- google/gemini-4-argon::low
- google/gemini-4-carbon::high
- google/gemini-4-carbon::low
- google/gemini-4-hydrogen::high
- google/gemini-4-hydrogen::low
- google/gemini-4-live
- google/gemini-4-neon-medium-antigravity
- google/gemini-4-neon-medium-opencode
- google/gemini-4-neon-medium-pi
- google/gemini-4-neon-xhigh-perplexity-fast
- google/gemini-4-neon::high
- google/gemini-4-neon::low
- grok/grok-2-1212
- grok/grok-2-vision-1212
- grok/grok-3
- grok/grok-3-mini-fast-high-reasoning
- grok/grok-3-mini-fast-low-reasoning
- grok/grok-4-0709
- grok/grok-4-1-fast-non-reasoning
- grok/grok-4-1-fast-reasoning
- grok/grok-4-fast-non-reasoning
- grok/grok-4-fast-reasoning
- grok/grok-4.20-0309-reasoning
- grok/grok-4.3
- grok/grok-4.5-exa
- grok/grok-4.7::low
- grok/grok-4.7::xhigh
- grok/grok-build-0.1
- grok/grok-code-fast-1
- grok/grok-voice-transcribe-1.0
- grok/grok-voice-transcribe-2.0
- groq/whisper-large-v3
- groq/whisper-large-v3-turbo
- inception/mercury-2.5
- inception/mercury-3
- inworld/inworld-stt-1
- inworld/inworld-tts-2
- kimi/kimi-k2-thinking
- kimi/kimi-k2.5-thinking
- kimi/kimi-k2.7-code
- kimi/kimi-k3
- kimi/kimi-k3.1-pro::low
- kimi/kimi-k3.1-pro::max
- logicalintelligence/alephprover
- meta/muse_voice_transcribe
- meta/muse-wonder-full::max
- microsoft/MAI-Voice-2.1
- minimax/MiniMax-M2.1
- minimax/MiniMax-M2.5
- minimax/MiniMax-M2.7
- minimax/speech-2.8-hd
- minimax/speech-2.8-turbo
- mistral/voxtral-mini-2602
- mistral/voxtral-mini-transcribe-realtime-2602
- mistral/voxtral-mini-tts-3-0
- mistralai/devstral-2512
- mistralai/labs-devstral-small-2512
- mistralai/magistral-medium-2509
- mistralai/magistral-small-2509
- mistralai/mistral-large-2411
- mistralai/mistral-large-2512
- mistralai/mistral-large-4
- mistralai/mistral-large-4-oss
- mistralai/mistral-medium-2505
- mistralai/mistral-small-2402
- mistralai/mistral-small-2503
- mistralai/mistral-small-2603
- openai/astra-for-law
- openai/gpt-3.5-turbo
- openai/gpt-4-turbo
- openai/gpt-4.1-2025-04-14
- openai/gpt-4.1-mini-2025-04-14
- openai/gpt-4.1-nano-2025-04-14
- openai/gpt-4o-2024-05-13
- openai/gpt-4o-2024-08-06
- openai/gpt-4o-2024-11-20
- openai/gpt-4o-mini-2024-07-18
- openai/gpt-4o-mini-transcribe-streaming-response
- openai/gpt-4o-transcribe
- openai/gpt-5-2025-08-07
- openai/gpt-5-codex
- openai/gpt-5-mini-2025-08-07
- openai/gpt-5-nano-2025-08-07
- openai/gpt-5.1-2025-11-13
- openai/gpt-5.1-codex
- openai/gpt-5.1-codex-max
- openai/gpt-5.2-2025-12-11
- openai/gpt-5.4-2026-03-05
- openai/gpt-5.4-2026-03-05-high
- openai/gpt-5.4-nano-2026-03-17
- openai/gpt-5.5-codex
- openai/gpt-5.5-factory
- openai/gpt-5.6-sol-exa
- openai/gpt-5.6-sol-keenable
- openai/gpt-5.6-sol-parallel-advanced
- openai/gpt-5.6-sol-parallel-fast
- openai/gpt-6-astra::low
- openai/gpt-6-astra::max
- openai/gpt-6.1-sol::low
- openai/gpt-6.1-sol::max
- openai/gpt-6.2-astra-law
- openai/gpt-6.2-astra::low
- openai/gpt-6.2-astra::max
- openai/gpt-6.2-sol-medium-codex
- openai/gpt-6.2-sol-medium-opencode
- openai/gpt-6.2-sol-medium-pi
- openai/gpt-6.3-astra::low
- openai/gpt-6.3-astra::max
- openai/gpt-daybreak-blue
- openai/gpt-live-transcribe
- openai/gpt-realtime-2.1
- openai/o1-2024-12-17
- openai/o1-mini-2024-09-12
- openai/o1-preview-2024-09-12
- openai/o3-2025-04-16
- openai/o3-mini-2025-01-31
- openai/o4-mini-2025-04-16
- perplexity/hydra-1-flash
- poolside/laguna-m.1
- poolside/laguna-xs.2
- reson8/resonant-1
- speechify/simba-3.5
- stepfun/step-5-preview
- tencent/hy4-preview
- thinkingmachines/tml-d24-reward-seeker-research
- thinkingmachines/tml-d48-reward-seeker-research
- together/google/gemma-2-27b-it
- together/google/gemma-2-9b-it
- together/langston/nim/nvidia/llama-3.3-nemotron-super-49b-v1-42e84561
- together/langston/nim/nvidia/llama-3.3-nemotron-super-49b-v1-42e84561-thinking
- together/meta-llama/Llama-2-70b-hf
- together/meta-llama/Llama-3.2-11B-Vision-Instruct-Turbo
- together/meta-llama/Llama-3.2-90B-Vision-Instruct-Turbo
- together/meta-llama/Llama-3.3-70B-Instruct-Turbo
- together/meta-llama/Llama-4-Scout-17B-16E-Instruct
- together/meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo
- together/meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo
- together/meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo
- together/mistralai/Mistral-7B-v0.1
- together/mistralai/Mixtral-8x22B-Instruct-v0.1
- together/mistralai/Mixtral-8x7B-v0.1
- together/moonshotai/Kimi-K2-Instruct
- together/Qwen/Qwen2.5-72B-Instruct-Turbo
- together/Qwen/Qwen2.5-7B-Instruct-Turbo
- together/togethercomputer/llama-2-13b
- together/togethercomputer/llama-2-7b
- xai/grok-tts
- xiaomi/mimo-v2-flash
- xiaomi/mimo-v2.5
- xiaomi/mimo-v2.6-pro
- zai/glm-4.5
- zai/glm-4.6
- zai/glm-4.7
- zai/glm-5-thinking
- zai/glm-5.3
- zai/glm-legal

## Approved N3a dimension mapping

| Vals slug | Benchmark ID | Primary dimension | Secondary dimensions |
|---|---|---|---|
| `a2j` | `a2j` | knowledge | reasoning, language |
| `autoform_hard` | `autoform-hard` | reasoning | coding |
| `claimbench` | `claimbench` | comprehension | knowledge |
| `code-migration` | `code-migration` | coding | agentic, reasoning |
| `code-migration-v1-1` | `code-migration-v1-1` | coding | agentic, reasoning |
| `community/salesbench` | `salesbench` | agentic | language, reasoning |
| `corp_fin_v2` | `corpfin` | comprehension | reasoning, knowledge |
| `cua_work` | `cua-bench-work` | agentic | reasoning |
| `cyber` | `cyber` | coding | agentic, reasoning |
| `emb` | `emb` | agentic | reasoning, language |
| `emb-v1-1` | `emb-v1-1` | agentic | reasoning, language |
| `fabv2` | `finance-agent-v2` | agentic | knowledge, coding, reasoning |
| `fabv2-1` | `finance-agent-v2-1` | agentic | knowledge, coding, reasoning |
| `gpqa` | `gpqa-diamond` | reasoning | knowledge |
| `hlab` | `hlab` | agentic | reasoning, knowledge, language |
| `ioi` | `ioi` | coding | reasoning |
| `lcb` | `livecodebench` | coding | reasoning |
| `legal_bench` | `legal-bench` | knowledge | reasoning, language |
| `legal_research` | `legal-research` | agentic | knowledge, reasoning |
| `medcode` | `medcode` | knowledge | reasoning, language |
| `medscribe` | `medscribe` | comprehension | reasoning, knowledge, language |
| `mmlu_pro` | `mmlu-pro` | knowledge | reasoning |
| `programbench` | `programbench` | coding | agentic, reasoning |
| `proof_bench` | `proofbench` | reasoning | coding |
| `public-benefits-bench` | `public-benefits-bench` | agentic | knowledge, language |
| `rctbench` | `rctbench` | agentic | reasoning |
| `reverse_eng` | `reverse-eng` | agentic | reasoning, coding |
| `skillsbench` | `skillsbench` | agentic | coding, language |
| `swebench` | `swe-bench` | coding | agentic, reasoning |
| `tax_eval_v2` | `tax-eval-v2` | knowledge | reasoning |
| `terminal-bench-2-1` | `terminal-bench-2-1` | agentic | coding |
| `terminal-bench-4` | `terminal-bench-4-0` | agentic | coding |
| `terminal-bench-4-1` | `terminal-bench-4-1` | agentic | coding |
| `vcb-1-100-v1-1` | `vibe-code-bench-1-100-v1-1` | coding | agentic, reasoning |
| `vibe-code` | `vibe-code-bench` | coding | agentic, reasoning |
| `vibe-code-v1-1` | `vibe-code-bench` | coding | agentic, reasoning |
| `vibe-code-v1-1-1` | `vibe-code-bench-v1-1-1` | coding | agentic, reasoning |

The N3a user ruling remains authoritative. The deferred multimodal watchlist includes `sage` and `mortgage_tax`; neither is promoted by this refresh.
## Snapshot delta

| Check | Previous | Refreshed | Delta |
|---|---:|---:|---:|
| Benchmark slugs discovered from index | 78 | 78 | +0 |
| CandidateResults | 4245 | 4262 | +17 |
| CostRecords retained | 4041 | 4056 | +15 |
| Canonically unresolved rows | 1898 | 1898 | +0 |

Previous content-addressed artifacts remain preserved; this report compares the prior tracked snapshot with the refreshed snapshot.

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `vals-ai`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Source labels mapped to each model's highest tier (user decision)

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| anthropic/claude-fable-5-2 | `vals-ai:salesbench:anthropic-claude-fable-5-2` | max | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:claude-fable-5-2-max-default-fallback |
| anthropic/claude-haiku-5-5 | `vals-ai:salesbench:anthropic-claude-haiku-5-5` | max | `max` | artificial-analysis | artificial-analysis:aa-3d-v2:claude-haiku-5-5 |
| anthropic/claude-opus-4-8 | `vals-ai:salesbench:anthropic-claude-opus-4-8` | max | `max` | artificial-analysis | artificial-analysis:aa-briefcase:claude-opus-4-8 |
| anthropic/claude-opus-5 | `vals-ai:salesbench:anthropic-claude-opus-5` | max | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| anthropic/claude-opus-5-5 | `vals-ai:salesbench:anthropic-claude-opus-5-5` | max | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:claude-opus-5-5-max-default-fallback |
| anthropic/claude-sonnet-5-5 | `vals-ai:salesbench:anthropic-claude-sonnet-5-5` | max | `max` | anthropic-releases | anthropic-releases:sonnet-5-5:cursorbench-4:sonnet55-max |
| deepseek/deepseek-v4.1-flash-1017 | `vals-ai:salesbench:deepseek-deepseek-v4-1-flash-1017` | max | `max` | agents-last-exam | agents-last-exam:agents-last-exam:openclaw-cli-deepseek-deepseek-v4-1-flash-1017-reasoning-max:1-1 |
| google/gemini-4-carbon | `vals-ai:salesbench:google-gemini-4-carbon` | max | `high` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:gemini-4-carbon-high |
| google/gemini-4-hydrogen | `vals-ai:salesbench:google-gemini-4-hydrogen` | max | `xhigh` | agents-last-exam | agents-last-exam:agents-last-exam:antigravity-cli-gemini-4-hydrogen-reasoning-xhigh:1-1 |
| google/gemini-4-neon | `vals-ai:salesbench:google-gemini-4-neon` | max | `xhigh` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:gemini-4-neon-xhigh |
| grok/grok-4.7 | `vals-ai:salesbench:grok-grok-4-7` | max | `max` | scale-agentic-co | scale-agentic-co:scale-agentic-co:grok-4-7-grok-build-max |
| kimi/kimi-k3.1-pro | `vals-ai:salesbench:kimi-kimi-k3-1-pro` | max | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:kimi-k3-1-pro-max |
| meta/muse_spark_1_3 | `vals-ai:salesbench:meta-muse-spark-1-3` | max | `max` | artificial-analysis | artificial-analysis:aa-3d-v2:muse-spark-1-3 |
| meta/muse-spark-open | `vals-ai:salesbench:meta-muse-spark-open` | max | `xhigh` | arc-prize | arc-prize:arc-agi-2:meta-muse-spark-open-xhigh:arc-agi-2-v2-semi-private |
| meta/muse-wonder | `vals-ai:salesbench:meta-muse-wonder` | max | `max` | artificial-analysis | artificial-analysis:aa-briefcase:muse-wonder |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:salesbench:nvidia-nemotron-3-ultra-550b-a55b` | max | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| openai/gpt-5.6-sol | `vals-ai:salesbench:openai-gpt-5-6-sol` | max | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-5-6-sol-reasoning-max:1-1 |
| openai/gpt-6-luna | `vals-ai:salesbench:openai-gpt-6-luna` | max | `max` | arc-prize | arc-prize:arc-agi-2:openai-gpt-6-luna-max:arc-agi-2-v2-semi-private |
| openai/gpt-6-sol | `vals-ai:salesbench:openai-gpt-6-sol` | max | `max` | anthropic-releases | anthropic-releases:sonnet-5-5:frontier-code-1-1:gpt6sol-max |
| openai/gpt-6.1-terra | `vals-ai:salesbench:openai-gpt-6-1-terra` | max | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-1-terra-reasoning-max:1-1 |
| openai/gpt-6.2-astra | `vals-ai:salesbench:openai-gpt-6-2-astra` | max | `max` | agents-last-exam | agents-last-exam:agents-last-exam:codex-gpt-6-2-astra-reasoning-max:1-1 |
| openai/gpt-6.2-sol | `vals-ai:salesbench:openai-gpt-6-2-sol` | max | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:gpt-6-2-sol-max |
| reflection/Beam-1.0 | `vals-ai:salesbench:reflection-beam-1-0` | max | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| thinkingmachines/inkling-2-small | `vals-ai:salesbench:thinkingmachines-inkling-2-small` | max | `max` | frontier-code | frontier-code:frontier-code-2-0:inkling-2-small-max |
| zai/glm-5.3-flash | `vals-ai:salesbench:zai-glm-5-3-flash` | max | `max` | arc-prize | arc-prize:arc-agi-2:zai-glm-5-3-flash-max:arc-agi-2-v2-semi-private |

### Cross-source inferences — PENDING USER REVIEW

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| alibaba/qwen3.8-max | `vals-ai:a2j:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:code-migration:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:corpfin:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:cua-bench-work:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:cyber:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:emb-v1-1:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:emb:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:finance-agent-v2:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:financial-coaching-bench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:gpqa-diamond:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:hlab-v1:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:immigration:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:ioi:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:legal-bench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:legal-research-v1:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:livecodebench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:medcode:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:medscribe:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:mmlu-pro:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:mmmu:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:mortgage-tax:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:mysterymechanism:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:programbench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:proofbench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:public-benefits-bench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:sage:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:skillsbench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:swe-bench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:swebench-multimodal:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:tax-agent-bench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:tax-eval-v2:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:terminal-bench-2-1:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:terminal-bench-4-0:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:terminal-bench-science:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:vals-multimodal-index:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:vcb-1-100:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| alibaba/qwen3.8-max | `vals-ai:vibe-code-bench:alibaba-qwen3-8-max` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:qwen3-8-max |
| anthropic/claude-opus-4-7 | `vals-ai:aime:anthropic-claude-opus-4-7` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-4-7-max:arc-agi-2-v2-semi-private |
| anthropic/claude-opus-4-7 | `vals-ai:case-law-v2:anthropic-claude-opus-4-7` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-4-7-max:arc-agi-2-v2-semi-private |
| anthropic/claude-opus-5 | `vals-ai:corpfin:anthropic-claude-opus-5` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| anthropic/claude-opus-5 | `vals-ai:gpqa-diamond:anthropic-claude-opus-5` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| anthropic/claude-opus-5 | `vals-ai:mortgage-tax:anthropic-claude-opus-5` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| anthropic/claude-opus-5 | `vals-ai:swe-bench:anthropic-claude-opus-5` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| anthropic/claude-opus-5 | `vals-ai:tax-eval-v2:anthropic-claude-opus-5` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| anthropic/claude-opus-5 | `vals-ai:vals-multimodal-index:anthropic-claude-opus-5` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| anthropic/claude-opus-5 | `vals-ai:vibe-code-bench-v1-1-1:anthropic-claude-opus-5` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| anthropic/claude-opus-5 | `vals-ai:vibe-code-bench:anthropic-claude-opus-5` | — | `max` | anthropic-releases | anthropic-releases:cursorbench-4:opus5-max |
| anthropic/claude-opus-5-5 | `vals-ai:cua-bench-work:anthropic-claude-opus-5-5` | — | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:claude-opus-5-5-max-default-fallback |
| anthropic/claude-sonnet-4-6 | `vals-ai:aime:anthropic-claude-sonnet-4-6` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| anthropic/claude-sonnet-4-6 | `vals-ai:case-law-v2:anthropic-claude-sonnet-4-6` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| anthropic/claude-sonnet-4-6 | `vals-ai:medqa:anthropic-claude-sonnet-4-6` | — | `max` | arc-prize | arc-prize:arc-agi-2:claude-sonnet-4-6-max:arc-agi-2-v2-semi-private |
| deepseek/deepseek-v4-flash-0731 | `vals-ai:terminal-bench-2-1:deepseek-deepseek-v4-flash-0731` | — | `max` | arc-prize | arc-prize:arc-agi-2:deepseek-v4-flash-0731-max:arc-agi-2-v2-semi-private |
| deepseek/deepseek-v4-pro | `vals-ai:terminal-bench-2-1:deepseek-deepseek-v4-pro` | — | `max` | arc-prize | arc-prize:arc-agi-2:deepseek-v4-pro-0813-max:arc-agi-2-v2-semi-private |
| deepseek/deepseek-v4-pro | `vals-ai:terminal-bench-2:deepseek-deepseek-v4-pro` | — | `max` | arc-prize | arc-prize:arc-agi-2:deepseek-v4-pro-0813-max:arc-agi-2-v2-semi-private |
| deepseek/deepseek-v4.1-flash-1017 | `vals-ai:cua-bench-work:deepseek-deepseek-v4-1-flash-1017` | — | `max` | agents-last-exam | agents-last-exam:agents-last-exam:openclaw-cli-deepseek-deepseek-v4-1-flash-1017-reasoning-max:1-1 |
| google/gemini-3.1-flash-lite-preview | `vals-ai:livecodebench:google-gemini-3-1-flash-lite-preview` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:gemini-3-1-flash-lite-preview |
| google/gemini-3.1-flash-lite-preview | `vals-ai:mmlu-pro:google-gemini-3-1-flash-lite-preview` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:gemini-3-1-flash-lite-preview |
| google/gemini-4-carbon | `vals-ai:cua-bench-work:google-gemini-4-carbon` | — | `high` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:gemini-4-carbon-high |
| google/gemini-4-neon | `vals-ai:cua-bench-work:google-gemini-4-neon` | — | `high` | arc-prize | arc-prize:arc-agi-2:google-gemini-4-neon-high:arc-agi-2-v2-semi-private |
| kimi/kimi-k3.1-pro | `vals-ai:cua-bench-work:kimi-kimi-k3-1-pro` | — | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:kimi-k3-1-pro-max |
| kimi/kimi-k3.2-flash | `vals-ai:autoform-hard:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:biomysterybench:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:emb-v1-1:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:finance-agent-v2-1:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:finance-index:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:hlab:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:legal-index:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:legal-research:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:mysterymechanism:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:science-index:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:swebench-multimodal:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:tax-agent-bench:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:terminal-bench-4-1:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:terminal-bench-science:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:vals-index:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:vibe-code-bench-1-100-v1-1:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| kimi/kimi-k3.2-flash | `vals-ai:vibe-code-bench-v1-1-1:kimi-kimi-k3-2-flash` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:kimi-k3-2-flash |
| meta/muse_spark_1_2 | `vals-ai:vals-multimodal-index:meta-muse-spark-1-2` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-briefcase:muse-spark-1-2 |
| minimax/MiniMax-M3 | `vals-ai:a2j:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:code-migration-v1-1:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:code-migration:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:corpfin:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:cyber:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:emb-v1-1:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:emb:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:finance-agent-v2-1:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:finance-agent-v2:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:finance-index:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:financial-coaching-bench:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:gpqa-diamond:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:hlab-v1:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:immigration:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:legal-bench:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:legal-research-v1:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:livecodebench:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:medcode:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:medscribe:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:mmlu-pro:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:mmmu:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:mortgage-tax:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:proofbench:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:public-benefits-bench-v1:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:public-benefits-bench:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:sage:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:skillsbench:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:swe-bench:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:swebench-multimodal:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:tax-agent-bench:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:tax-eval-v2:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:terminal-bench-2-1:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:terminal-bench-2:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:terminal-bench-4-0:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:vals-multimodal-index:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:vcb-1-100:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| minimax/MiniMax-M3 | `vals-ai:vibe-code-bench:minimax-minimax-m3` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:minimax-m3-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:code-migration:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:corpfin:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:emb:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:finance-agent-v2:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:gpqa-diamond:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:hlab-v1:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:legal-bench:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:legal-research-v1:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:livecodebench:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:medcode:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:mmlu-pro:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:programbench:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:swe-bench:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:tax-eval-v2:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:terminal-bench-2-1:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| nvidia/nemotron-3-ultra-550b-a55b | `vals-ai:vibe-code-bench:nvidia-nemotron-3-ultra-550b-a55b` | — | `max` | scale-swe-atlas | scale-swe-atlas:swe-atlas:nemotron-3-ultra-mini-swe-agent-max |
| openai/gpt-5.2-codex | `vals-ai:livecodebench:openai-gpt-5-2-codex` | — | `xhigh` | artificial-analysis | artificial-analysis:aa-lcr:gpt-5-2-codex |
| openai/gpt-5.4 | `vals-ai:vibe-code-bench:openai-gpt-5-4` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:gpt-5-4-xhigh:arc-agi-2-v2-semi-private |
| openai/gpt-6.2-sol | `vals-ai:cua-bench-work:openai-gpt-6-2-sol` | — | `max` | aa-deeprsi | aa-deeprsi:deeprsi-v1-1:gpt-6-2-sol-max |
| reflection/Beam-1.0 | `vals-ai:autoform-hard:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:biomysterybench:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:code-migration-v1-1:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:emb-v1-1:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:finance-agent-v2-1:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:finance-index:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:hlab:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:ioi:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:legal-index:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:legal-research-v1:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:legal-research:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:mysterymechanism:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:proofbench:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:science-index:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:tax-agent-bench:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:terminal-bench-4-0:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:terminal-bench-4-1:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:terminal-bench-science:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:vals-index:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:vibe-code-bench-v1-1-1:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| reflection/Beam-1.0 | `vals-ai:vibe-code-bench:reflection-beam-1-0` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:reflection-beam |
| tencent/hy4 | `vals-ai:emb-v1-1:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4 | `vals-ai:finance-agent-v2-1:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4 | `vals-ai:finance-index:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4 | `vals-ai:hlab:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4 | `vals-ai:legal-research-v1:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4 | `vals-ai:tax-agent-bench:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4 | `vals-ai:terminal-bench-4-0:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4 | `vals-ai:terminal-bench-4-1:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4 | `vals-ai:vibe-code-bench-v1-1-1:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4 | `vals-ai:vibe-code-bench:tencent-hy4` | — | `high` | agents-last-exam | agents-last-exam:agents-last-exam:claude-code-hy4-reasoning-high:1-1 |
| tencent/hy4-flash | `vals-ai:emb-v1-1:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| tencent/hy4-flash | `vals-ai:finance-agent-v2-1:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| tencent/hy4-flash | `vals-ai:finance-index:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| tencent/hy4-flash | `vals-ai:hlab:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| tencent/hy4-flash | `vals-ai:legal-research-v1:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| tencent/hy4-flash | `vals-ai:tax-agent-bench:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| tencent/hy4-flash | `vals-ai:terminal-bench-4-0:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| tencent/hy4-flash | `vals-ai:terminal-bench-4-1:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| tencent/hy4-flash | `vals-ai:vibe-code-bench-v1-1-1:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| tencent/hy4-flash | `vals-ai:vibe-code-bench:tencent-hy4-flash` | — | `high` | artificial-analysis | artificial-analysis:aa-briefcase:tencent-hy4-flash |
| thinkingmachines/inkling | `vals-ai:code-migration-v1-1:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:code-migration:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:corpfin:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:cyber:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:emb-v1-1:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:emb:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:finance-agent-v2-1:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:finance-agent-v2:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:finance-index:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:gpqa-diamond:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:hlab-v1:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:hlab:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:ioi:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:legal-bench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:legal-index:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:legal-research-v1:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:legal-research:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:livecodebench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:medcode:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:medscribe:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:mmlu-pro:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:mmmu:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:mortgage-tax:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:programbench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:proofbench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:public-benefits-bench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:skillsbench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:srebench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:swe-bench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:tax-agent-bench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:tax-eval-v2:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:terminal-bench-2-1:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:terminal-bench-4-0:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:terminal-bench-4-1:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:vals-index:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:vals-multimodal-index:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:vcb-1-100:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:vibe-code-bench-v1-1-1:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling | `vals-ai:vibe-code-bench:thinkingmachines-inkling` | — | `max` | surge-dayjob-finance | surge-dayjob-finance:dayjob-finance:inkling-max-reasoning |
| thinkingmachines/inkling-2-mini | `vals-ai:biomysterybench:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:code-migration-v1-1:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:cyber:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:emb-v1-1:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:finance-agent-v2-1:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:finance-index:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:hlab:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:ioi:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:legal-index:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:legal-research-v1:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:legal-research:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:medcode:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:medscribe:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:mysterymechanism:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:programbench:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:proofbench:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:sage:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:science-index:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:skillsbench:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:srebench:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:swebench-multimodal:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:tax-agent-bench:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:terminal-bench-4-0:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:terminal-bench-4-1:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:terminal-bench-science:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:vals-index:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:vibe-code-bench-v1-1-1:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-mini | `vals-ai:vibe-code-bench:thinkingmachines-inkling-2-mini` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-mini-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:biomysterybench:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:cyber:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:emb-v1-1:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:finance-agent-v2-1:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:finance-index:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:hlab:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:legal-index:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:legal-research-v1:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:legal-research:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:medcode:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:medscribe:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:mysterymechanism:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:programbench:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:sage:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:science-index:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:srebench:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:swebench-multimodal:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:tax-agent-bench:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:terminal-bench-4-0:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:terminal-bench-4-1:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:terminal-bench-science:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:vals-index:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:vibe-code-bench-v1-1-1:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-2-small | `vals-ai:vibe-code-bench:thinkingmachines-inkling-2-small` | — | `xhigh` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-2-small-xhigh:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:code-migration-v1-1:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:code-migration:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:corpfin:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:cyber:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:emb-v1-1:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:emb:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:finance-agent-v2-1:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:finance-agent-v2:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:finance-index:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:gpqa-diamond:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:hlab-v1:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:hlab:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:ioi:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:legal-bench:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:legal-index:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:legal-research-v1:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:legal-research:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:livecodebench:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:medcode:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:medscribe:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:mmlu-pro:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:mortgage-tax:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:programbench:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:proofbench:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:public-benefits-bench:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:skillsbench:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:swe-bench:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:tax-agent-bench:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:tax-eval-v2:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:terminal-bench-2-1:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:terminal-bench-4-0:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:terminal-bench-4-1:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:vals-index:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:vals-multimodal-index:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:vibe-code-bench-v1-1-1:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| thinkingmachines/inkling-small | `vals-ai:vibe-code-bench:thinkingmachines-inkling-small` | — | `high` | arc-prize | arc-prize:arc-agi-2:thinky-inkling-small-high:arc-agi-2-v2-semi-private |
| zai/glm-5.1 | `vals-ai:aime:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:case-law-v2:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:code-migration:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:corpfin:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:finance-agent-v2:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:gpqa-diamond:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:hlab-v1:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:legal-bench:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:legal-research-v1:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:livecodebench:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:medcode:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:medscribe:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:mmlu-pro:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:programbench:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:public-benefits-bench-v1:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:public-benefits-bench:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:swe-bench:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:tax-eval-v2:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:terminal-bench-2-1:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:terminal-bench-2:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.1 | `vals-ai:vibe-code-bench:zai-glm-5-1` | — | `max` | zapier-automationbench | zapier-automationbench:automationbench:glm-5-1-max-rank-117:1-0-6 |
| zai/glm-5.2 | `vals-ai:corpfin:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| zai/glm-5.2 | `vals-ai:emb:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| zai/glm-5.2 | `vals-ai:finance-agent-v2:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| zai/glm-5.2 | `vals-ai:gpqa-diamond:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| zai/glm-5.2 | `vals-ai:legal-bench:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| zai/glm-5.2 | `vals-ai:livecodebench:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| zai/glm-5.2 | `vals-ai:medcode:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| zai/glm-5.2 | `vals-ai:medscribe:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| zai/glm-5.2 | `vals-ai:mmlu-pro:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |
| zai/glm-5.2 | `vals-ai:tax-eval-v2:zai-glm-5-2` | — | `max` | artificial-analysis | artificial-analysis:aa-briefcase:glm-5-2 |

### Unlabelled rows assigned the outside-the-ladder default

| Model | Target candidate | Raw effort | Product effort | Basis source | Basis candidate |
|---|---|---|---|---|---|
| alibaba/qwen3.6-27b | `vals-ai:case-law-v2:alibaba-qwen3-6-27b` | — | `default` | — | — |
| alibaba/qwen3.6-27b | `vals-ai:corpfin:alibaba-qwen3-6-27b` | — | `default` | — | — |
| alibaba/qwen3.6-27b | `vals-ai:mortgage-tax:alibaba-qwen3-6-27b` | — | `default` | — | — |
| alibaba/qwen3.6-27b | `vals-ai:swe-bench:alibaba-qwen3-6-27b` | — | `default` | — | — |
| alibaba/qwen3.6-27b | `vals-ai:tax-eval-v2:alibaba-qwen3-6-27b` | — | `default` | — | — |
| alibaba/qwen3.6-27b | `vals-ai:terminal-bench-2:alibaba-qwen3-6-27b` | — | `default` | — | — |
| alibaba/qwen3.6-27b | `vals-ai:vibe-code-bench:alibaba-qwen3-6-27b` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:aime:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:case-law-v2:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:code-migration:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:corpfin:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:emb:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:finance-agent-v2:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:gpqa-diamond:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:hlab-v1:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:legal-bench:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:legal-research-v1:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:livecodebench:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:medcode:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:medscribe:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:mmlu-pro:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:mmmu:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:mortgage-tax:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:programbench:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:swe-bench:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:tax-agent-bench:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:tax-eval-v2:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:terminal-bench-2-1:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:terminal-bench-2:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:vals-multimodal-index:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.6-plus | `vals-ai:vibe-code-bench:alibaba-qwen3-6-plus` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:code-migration:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:corpfin:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:emb:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:finance-agent-v2:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:gpqa-diamond:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:hlab-v1:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:legal-bench:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:legal-research-v1:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:livecodebench:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:medcode:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:medscribe:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:mmlu-pro:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:swe-bench:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:tax-agent-bench:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:tax-eval-v2:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:terminal-bench-2-1:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:terminal-bench-2:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-max | `vals-ai:vibe-code-bench:alibaba-qwen3-7-max` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:code-migration:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:emb:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:finance-agent-v2:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:hlab-v1:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:legal-research-v1:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:mortgage-tax:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:sage:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:skillsbench:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:tax-agent-bench:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:terminal-bench-2-1:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:vals-multimodal-index:alibaba-qwen3-7-plus` | — | `default` | — | — |
| alibaba/qwen3.7-plus | `vals-ai:vibe-code-bench:alibaba-qwen3-7-plus` | — | `default` | — | — |
| decision/bison-1 | `vals-ai:claimbench:decision-bison-1` | — | `default` | — | — |
| decision/bison-1 | `vals-ai:rctbench-v1:decision-bison-1` | — | `default` | — | — |
| decision/bison-1 | `vals-ai:rctbench:decision-bison-1` | — | `default` | — | — |
| decision/classify-1 | `vals-ai:claimbench:decision-classify-1` | — | `default` | — | — |
| decision/classify-1 | `vals-ai:rctbench-v1:decision-classify-1` | — | `default` | — | — |
| decision/classify-1 | `vals-ai:rctbench:decision-classify-1` | — | `default` | — | — |
| decision/clef | `vals-ai:claimbench:decision-clef` | — | `default` | — | — |
| decision/clef | `vals-ai:rctbench-v1:decision-clef` | — | `default` | — | — |
| decision/clef | `vals-ai:rctbench:decision-clef` | — | `default` | — | — |
| decision/clef-2 | `vals-ai:claimbench:decision-clef-2` | — | `default` | — | — |
| decision/clef-2 | `vals-ai:rctbench:decision-clef-2` | — | `default` | — | — |
| decision/clef-flash | `vals-ai:claimbench:decision-clef-flash` | — | `default` | — | — |
| decision/clef-omni | `vals-ai:claimbench:decision-clef-omni` | — | `default` | — | — |
| decision/clef-omni | `vals-ai:rctbench-v1:decision-clef-omni` | — | `default` | — | — |
| decision/clef-omni | `vals-ai:rctbench:decision-clef-omni` | — | `default` | — | — |
| decision/d1 | `vals-ai:claimbench:decision-d1` | — | `default` | — | — |
| decision/d1-ultra | `vals-ai:claimbench:decision-d1-ultra` | — | `default` | — | — |
| decision/d1.2 | `vals-ai:claimbench:decision-d1-2` | — | `default` | — | — |
| decision/d1.2 | `vals-ai:rctbench-v1:decision-d1-2` | — | `default` | — | — |
| decision/d1.2 | `vals-ai:rctbench:decision-d1-2` | — | `default` | — | — |
| decision/d1.2-ultra | `vals-ai:claimbench:decision-d1-2-ultra` | — | `default` | — | — |
| decision/d1.2-ultra | `vals-ai:rctbench-v1:decision-d1-2-ultra` | — | `default` | — | — |
| decision/d1.3 | `vals-ai:claimbench:decision-d1-3` | — | `default` | — | — |
| decision/d1.3-ultra | `vals-ai:claimbench:decision-d1-3-ultra` | — | `default` | — | — |
| decision/d1.3-ultra | `vals-ai:rctbench-v1:decision-d1-3-ultra` | — | `default` | — | — |
| decision/d1.3-ultra | `vals-ai:rctbench:decision-d1-3-ultra` | — | `default` | — | — |
| decision/decider-flash-v1.2 | `vals-ai:claimbench:decision-decider-flash-v1-2` | — | `default` | — | — |
| decision/decider-flash-v1.2 | `vals-ai:rctbench-v1:decision-decider-flash-v1-2` | — | `default` | — | — |
| decision/decider-flash-v1.2 | `vals-ai:rctbench:decision-decider-flash-v1-2` | — | `default` | — | — |
| decision/decider-flash-v1.3 | `vals-ai:claimbench:decision-decider-flash-v1-3` | — | `default` | — | — |
| decision/decider-flash-v1.3 | `vals-ai:rctbench-v1:decision-decider-flash-v1-3` | — | `default` | — | — |
| decision/decider-flash-v1.3 | `vals-ai:rctbench:decision-decider-flash-v1-3` | — | `default` | — | — |
| decision/decider-v1.2 | `vals-ai:claimbench:decision-decider-v1-2` | — | `default` | — | — |
| decision/decider-v1.2 | `vals-ai:rctbench-v1:decision-decider-v1-2` | — | `default` | — | — |
| decision/decider-v1.2 | `vals-ai:rctbench:decision-decider-v1-2` | — | `default` | — | — |
| decision/decider-v1.3 | `vals-ai:claimbench:decision-decider-v1-3` | — | `default` | — | — |
| decision/decider-v1.3 | `vals-ai:rctbench-v1:decision-decider-v1-3` | — | `default` | — | — |
| decision/decider-v1.3 | `vals-ai:rctbench:decision-decider-v1-3` | — | `default` | — | — |
| decision/drex-max-v2 | `vals-ai:claimbench:decision-drex-max-v2` | — | `default` | — | — |
| decision/drex-max-v2 | `vals-ai:rctbench:decision-drex-max-v2` | — | `default` | — | — |
| decision/elephant-1 | `vals-ai:claimbench:decision-elephant-1` | — | `default` | — | — |
| decision/gemini-decision-1 | `vals-ai:claimbench:decision-gemini-decision-1` | — | `default` | — | — |
| decision/gemini-decision-1 | `vals-ai:rctbench-v1:decision-gemini-decision-1` | — | `default` | — | — |
| decision/gemini-decision-1 | `vals-ai:rctbench:decision-gemini-decision-1` | — | `default` | — | — |
| decision/groundhog-1 | `vals-ai:claimbench:decision-groundhog-1` | — | `default` | — | — |
| decision/groundhog-1 | `vals-ai:rctbench-v1:decision-groundhog-1` | — | `default` | — | — |
| decision/groundhog-1 | `vals-ai:rctbench:decision-groundhog-1` | — | `default` | — | — |
| decision/jev-1.13.0 | `vals-ai:claimbench:decision-jev-1-13-0` | — | `default` | — | — |
| decision/jev-1.13.0 | `vals-ai:rctbench-v1:decision-jev-1-13-0` | — | `default` | — | — |
| decision/jev-1.13.0 | `vals-ai:rctbench:decision-jev-1-13-0` | — | `default` | — | — |
| decision/jev-1.14 | `vals-ai:claimbench:decision-jev-1-14` | — | `default` | — | — |
| decision/jev-1.14 | `vals-ai:rctbench-v1:decision-jev-1-14` | — | `default` | — | — |
| decision/jev-1.14 | `vals-ai:rctbench:decision-jev-1-14` | — | `default` | — | — |
| decision/jev-1.16 | `vals-ai:claimbench:decision-jev-1-16` | — | `default` | — | — |
| decision/joey-1 | `vals-ai:claimbench:decision-joey-1` | — | `default` | — | — |
| decision/mammoth-1 | `vals-ai:claimbench:decision-mammoth-1` | — | `default` | — | — |
| decision/mercury-decide | `vals-ai:claimbench:decision-mercury-decide` | — | `default` | — | — |
| decision/microsoft-decision-1 | `vals-ai:claimbench:decision-microsoft-decision-1` | — | `default` | — | — |
| decision/microsoft-decision-1.1 | `vals-ai:claimbench:decision-microsoft-decision-1-1` | — | `default` | — | — |
| decision/nemotron-3.5-decision-8b | `vals-ai:claimbench:decision-nemotron-3-5-decision-8b` | — | `default` | — | — |
| decision/nemotron-3.5-decision-8b | `vals-ai:rctbench:decision-nemotron-3-5-decision-8b` | — | `default` | — | — |
| decision/solar-decide | `vals-ai:claimbench:decision-solar-decide` | — | `default` | — | — |
| decision/solar-decide-flash | `vals-ai:claimbench:decision-solar-decide-flash` | — | `default` | — | — |
| google/gemini-3-pro-preview | `vals-ai:livecodebench:google-gemini-3-pro-preview` | — | `default` | — | — |
| google/gemini-3-pro-preview | `vals-ai:mmlu-pro:google-gemini-3-pro-preview` | — | `default` | — | — |
| google/gemini-3-pro-preview | `vals-ai:poker-agent:google-gemini-3-pro-preview` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:case-law-v2:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:code-migration:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:corpfin:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:emb:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:finance-agent-v2:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:gpqa-diamond:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:hlab-v1:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:legal-bench:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:legal-research-v1:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:livecodebench:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:medcode:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:medscribe:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:mmlu-pro:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:mmmu:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:mortgage-tax:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:programbench:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:public-benefits-bench-v1:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:public-benefits-bench:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:swe-bench:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:tax-agent-bench:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:tax-eval-v2:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:terminal-bench-2-1:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:terminal-bench-2:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:vals-multimodal-index:kimi-kimi-k2-6` | — | `default` | — | — |
| kimi/kimi-k2.6 | `vals-ai:vibe-code-bench:kimi-kimi-k2-6` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:aime:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:case-law-v2:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:corpfin:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:gpqa-diamond:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:legal-bench:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:medcode:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:medscribe:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:mmlu-pro:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:mmmu:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:swe-bench:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:tax-eval-v2:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:terminal-bench-2:meta-muse-spark` | — | `default` | — | — |
| meta/muse_spark | `vals-ai:vibe-code-bench:meta-muse-spark` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:code-migration:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:corpfin:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:emb:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:finance-agent-v2:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:gpqa-diamond:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:hlab-v1:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:legal-bench:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:legal-research-v1:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:livecodebench:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:medcode:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:medscribe:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:mmlu-pro:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:proofbench:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:swe-bench:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:tax-agent-bench:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:tax-eval-v2:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:terminal-bench-2-1:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:terminal-bench-4-0:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:terminal-bench-4-1:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.5-pro | `vals-ai:vibe-code-bench:xiaomi-mimo-v2-5-pro` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:a2j:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:biomysterybench:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:code-migration-v1-1:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:code-migration:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:cyber:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:emb-v1-1:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:emb:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:finance-agent-v2-1:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:finance-agent-v2:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:finance-index:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:hlab-v1:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:hlab:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:ioi:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:legal-index:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:legal-research-v1:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:legal-research:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:medcode:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:medscribe:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:mysterymechanism:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:programbench:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:proofbench:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:public-benefits-bench:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:sage:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:science-index:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:srebench:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:tax-agent-bench:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:terminal-bench-2-1:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:terminal-bench-4-0:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:terminal-bench-science:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:vibe-code-bench-1-100-v1-1:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:vibe-code-bench-v1-1-1:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |
| xiaomi/mimo-v2.6-flash | `vals-ai:vibe-code-bench:xiaomi-mimo-v2-6-flash` | — | `default` | — | — |

<!-- C6-EFFORT-INFERENCE:END -->
