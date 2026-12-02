# Source change report

Catalog observations and stored score snapshots have separate dates. Snapshot-only sources do not claim discovery of unpublished or unparsed upstream benchmarks.

## agents-last-exam

- Checked: 2026-11-30T00:03:38.747Z
- Stored score snapshot: 2026-11-30T00:03:37.372Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## anthropic-releases

- Checked: 2026-11-30T00:04:00.964Z
- Stored score snapshot: 2026-11-30T00:03:58.292Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## arc-prize

- Checked: 2026-11-30T00:03:33.090Z
- Stored score snapshot: 2026-11-30T00:03:30.808Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## artificial-analysis

- Checked: 2026-11-30T00:02:52.301Z
- Stored score snapshot: 2026-11-30T00:01:46.204Z
- Scope: live-catalog-and-snapshot

| Finding                           | Benchmark                              | Detail                                                                                                                            |
| --------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| models-lost                       | aa-briefcase                           | 96 -\> 95; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | aa-briefcase                           | 225 -\> 227; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,262144\]                                                  |
| models-lost                       | aa-lcr                                 | 86 -\> 85; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | aa-lcr                                 | 258 -\> 258; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,262144\]                                                  |
| models-lost                       | aa-omniscience                         | 72 -\> 71; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | aa-omniscience                         | 308 -\> 312; missing 2: \["A.X-K2",null,"reasoning",null,null,null,null,262144\], \["A.X-K2",null,null,null,null,null,null,null\] |
| models-lost                       | artificial-analysis-intelligence-index | 69 -\> 68; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | artificial-analysis-intelligence-index | 144 -\> 146; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,null\]                                                    |
| models-lost                       | critpt                                 | 88 -\> 87; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | critpt                                 | 260 -\> 260; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,262144\]                                                  |
| models-lost                       | frontier-code-2-0                      | 70 -\> 69; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | frontier-code-2-0                      | 145 -\> 147; missing 1: \["A.X-K2",null,"reasoning","Artificial Analysis Stirrup",true,null,3,262144\]                            |
| models-lost                       | gdp-pdf                                | 94 -\> 93; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | gdp-pdf                                | 220 -\> 222; missing 1: \["A.X-K2",null,"reasoning","Artificial Analysis GDP.pdf",null,null,5,262144\]                            |
| models-lost                       | gdpval-aa                              | 87 -\> 86; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | gdpval-aa                              | 210 -\> 211; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,262144\]                                                  |
| models-lost                       | gpqa-diamond                           | 64 -\> 63; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | gpqa-diamond                           | 184 -\> 184; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,262144\]                                                  |
| models-lost                       | hle-diamond                            | 74 -\> 73; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | hle-diamond                            | 166 -\> 168; missing 1: \["A.X-K2",null,"reasoning",null,false,null,1,262144\]                                                    |
| models-lost                       | humanitys-last-exam                    | 86 -\> 85; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | humanitys-last-exam                    | 258 -\> 258; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,262144\]                                                  |
| models-lost                       | scicode                                | 81 -\> 80; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | scicode                                | 188 -\> 188; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,262144\]                                                  |
| models-lost                       | tau3-banking                           | 60 -\> 59; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | tau3-banking                           | 127 -\> 127; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,262144\]                                                  |
| models-lost                       | terminal-bench-2-1                     | 63 -\> 62; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | terminal-bench-2-1                     | 135 -\> 135; missing 1: \["A.X-K2",null,"reasoning",null,null,null,null,262144\]                                                  |
| models-lost                       | terminal-bench-4-0                     | 94 -\> 93; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | terminal-bench-4-0                     | 220 -\> 222; missing 1: \["A.X-K2",null,"reasoning","mini-swe-agent",true,null,3,262144\]                                         |
| models-lost                       | terminal-bench-4-1                     | 94 -\> 93; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | terminal-bench-4-1                     | 219 -\> 221; missing 1: \["A.X-K2",null,"reasoning","mini-swe-agent",true,null,3,262144\]                                         |
| models-lost                       | terminal-bench-science                 | 72 -\> 71; missing 1: sk-telecom-a-x-k2                                                                                           |
| profiles-lost                     | terminal-bench-science                 | 157 -\> 159; missing 1: \["A.X-K2",null,"reasoning","mini-swe-agent",true,null,3,262144\]                                         |
| unintegrated                      | aa-3d                                  | https://artificialanalysis.ai/evaluations/aa-3d                                                                                   |
| unintegrated                      | aa-analyst-agent                       | https://artificialanalysis.ai/evaluations/aa-analyst-agent                                                                        |
| unintegrated                      | aa-personalitybench                    | https://artificialanalysis.ai/evaluations/aa-personalitybench                                                                     |
| unintegrated                      | aime-2025                              | https://artificialanalysis.ai/evaluations/aime-2025                                                                               |
| unintegrated                      | code2video-aa                          | https://artificialanalysis.ai/evaluations/code2video-aa                                                                           |
| unintegrated                      | enterprise-ops-gym-aa                  | https://artificialanalysis.ai/evaluations/enterprise-ops-gym-aa                                                                   |
| unintegrated                      | frontiercode                           | https://artificialanalysis.ai/evaluations/frontiercode                                                                            |
| unintegrated                      | global-mmlu-lite                       | https://artificialanalysis.ai/evaluations/global-mmlu-lite                                                                        |
| unintegrated                      | harvey-lab-aa                          | https://artificialanalysis.ai/evaluations/harvey-lab-aa                                                                           |
| unintegrated                      | healthbench                            | https://artificialanalysis.ai/evaluations/healthbench                                                                             |
| unintegrated                      | itbench-aa                             | https://artificialanalysis.ai/evaluations/itbench-aa                                                                              |
| unintegrated                      | math-500                               | https://artificialanalysis.ai/evaluations/math-500                                                                                |
| unintegrated                      | mlcr-aa                                | https://artificialanalysis.ai/evaluations/mlcr-aa                                                                                 |
| unintegrated                      | mmmu-pro                               | https://artificialanalysis.ai/evaluations/mmmu-pro                                                                                |
| catalog-snapshot-version-mismatch | omniscience                            | Directory v1.1; stored scores (unknown)                                                                                           |
| unintegrated                      | tau2-bench                             | https://artificialanalysis.ai/evaluations/tau2-bench                                                                              |
| unintegrated                      | terminalbench-hard                     | https://artificialanalysis.ai/evaluations/terminalbench-hard                                                                      |
| unintegrated                      | vials-aa                               | https://artificialanalysis.ai/evaluations/vials-aa                                                                                |

| Source catalog entry                                                                                                              | Capture registered | Integration       | Benchmark ID                           | Review note                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [AA-3D](https://artificialanalysis.ai/evaluations/aa-3d)                                                                          | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [AA-AnalystAgent](https://artificialanalysis.ai/evaluations/aa-analyst-agent)                                                     | yes                | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [AA-Briefcase v1.1](https://artificialanalysis.ai/evaluations/aa-briefcase)                                                       | yes                | scored            | aa-briefcase                           |                                                                                                                                                                                                                                                                                                      |
| [AA-PersonalityBench](https://artificialanalysis.ai/evaluations/aa-personalitybench)                                              | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [AIME 2025](https://artificialanalysis.ai/evaluations/aime-2025)                                                                  | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [APEX-Agents-AA](https://artificialanalysis.ai/evaluations/apex-agents-aa)                                                        | yes                | scored            | apex-agents                            |                                                                                                                                                                                                                                                                                                      |
| [Artificial Analysis Intelligence Index v5.0.2](https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index) | yes                | reviewed-deferred | artificial-analysis-intelligence-index | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                  |
| [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning)                               | yes                | scored            | aa-lcr                                 |                                                                                                                                                                                                                                                                                                      |
| [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa)                                                | yes                | reviewed-deferred | —                                      | 2026-10-29 user decision: not scored. AA's headline (automationBenchPartialScore) is the average share of objectives completed, while Zapier's organizer leaderboard (automationbench) scores strict task completion; the metrics differ.                                                            |
| [Code2Video-AA](https://artificialanalysis.ai/evaluations/code2video-aa)                                                          | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [CritPt](https://artificialanalysis.ai/evaluations/critpt)                                                                        | yes                | scored            | critpt                                 |                                                                                                                                                                                                                                                                                                      |
| [CritPt v2](https://artificialanalysis.ai/evaluations/critpt-v2)                                                                  | yes                | scored            | critpt-v2                              | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field critptAgentic (Full Set, default leaderboard tab) -\> critpt-v2; the Index's Hard Subset (critptAgenticHard) is not materialized; critpt (v1) is kept as evidence and excluded from scoring (superseded, 2026-10-28). |
| [EnterpriseOps-Gym-AA](https://artificialanalysis.ai/evaluations/enterprise-ops-gym-aa)                                           | yes                | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [FrontierCode 1.1](https://artificialanalysis.ai/evaluations/frontiercode)                                                        | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0)                                                 | yes                | scored            | frontier-code-2-0                      | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field frontierCode20 -\> frontier-code-2-0, shared with the Cognition organizer source; the organizer row wins every overlapping profile.                                                                                   |
| [FrontierPhysics](https://artificialanalysis.ai/evaluations/frontierphysics)                                                      | yes                | scored            | frontierphysics                        |                                                                                                                                                                                                                                                                                                      |
| [GDP.pdf](https://artificialanalysis.ai/evaluations/gdp-pdf)                                                                      | yes                | scored            | gdp-pdf                                |                                                                                                                                                                                                                                                                                                      |
| [GDPval-AA v2.1](https://artificialanalysis.ai/evaluations/gdpval-aa)                                                             | yes                | scored            | gdpval-aa                              |                                                                                                                                                                                                                                                                                                      |
| [Global-MMLU-Lite](https://artificialanalysis.ai/evaluations/global-mmlu-lite)                                                    | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [GPQA Diamond](https://artificialanalysis.ai/evaluations/gpqa-diamond)                                                            | yes                | scored            | gpqa-diamond                           |                                                                                                                                                                                                                                                                                                      |
| [Harvey LAB-AA v1.1](https://artificialanalysis.ai/evaluations/harvey-lab-aa)                                                     | yes                | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [HealthBench](https://artificialanalysis.ai/evaluations/healthbench)                                                              | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [HLE-Diamond](https://artificialanalysis.ai/evaluations/hle-diamond)                                                              | yes                | scored            | hle-diamond                            | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field hleDiamond -\> hle-diamond; humanitys-last-exam is kept as evidence and excluded from scoring (superseded, 2026-10-28).                                                                                               |
| [Humanity's Last Exam](https://artificialanalysis.ai/evaluations/humanitys-last-exam)                                             | yes                | scored            | humanitys-last-exam                    |                                                                                                                                                                                                                                                                                                      |
| [IFBench](https://artificialanalysis.ai/evaluations/ifbench)                                                                      | yes                | scored            | ifbench                                |                                                                                                                                                                                                                                                                                                      |
| [ITBench-AA](https://artificialanalysis.ai/evaluations/itbench-aa)                                                                | yes                | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [LiveCodeBench](https://artificialanalysis.ai/evaluations/livecodebench)                                                          | yes                | scored            | livecodebench                          |                                                                                                                                                                                                                                                                                                      |
| [MATH-500](https://artificialanalysis.ai/evaluations/math-500)                                                                    | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [MKA](https://artificialanalysis.ai/evaluations/mka)                                                                              | yes                | scored            | mka                                    | 2026-11-12 user decision: score MKA Climb WSR as mka; primary comprehension, secondary agentic, knowledge and reasoning. Unknown version remains null.                                                                                                                                               |
| [MLCR-AA](https://artificialanalysis.ai/evaluations/mlcr-aa)                                                                      | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [MMLU-Pro](https://artificialanalysis.ai/evaluations/mmlu-pro)                                                                    | yes                | scored            | mmlu-pro                               |                                                                                                                                                                                                                                                                                                      |
| [MMMU-Pro](https://artificialanalysis.ai/evaluations/mmmu-pro)                                                                    | yes                | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [AA-Omniscience v1.1](https://artificialanalysis.ai/evaluations/omniscience)                                                      | yes                | scored            | aa-omniscience                         |                                                                                                                                                                                                                                                                                                      |
| [SciCode](https://artificialanalysis.ai/evaluations/scicode)                                                                      | yes                | scored            | scicode                                |                                                                                                                                                                                                                                                                                                      |
| [𝜏²-Bench Telecom](https://artificialanalysis.ai/evaluations/tau2-bench)                                                          | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [𝜏³-Banking](https://artificialanalysis.ai/evaluations/tau3-banking)                                                              | yes                | scored            | tau3-banking                           |                                                                                                                                                                                                                                                                                                      |
| [Terminal-Bench-Science 0.1](https://artificialanalysis.ai/evaluations/terminal-bench-science)                                    | yes                | scored            | terminal-bench-science                 | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field terminalBenchScience -\> terminal-bench-science (v0.1, mini-swe-agent, 3 repeats).                                                                                                                                    |
| [Terminal-Bench 2.1](https://artificialanalysis.ai/evaluations/terminalbench-2-1)                                                 | yes                | scored            | terminal-bench-2-1                     |                                                                                                                                                                                                                                                                                                      |
| [Terminal-Bench 4.0](https://artificialanalysis.ai/evaluations/terminalbench-4-0)                                                 | yes                | scored            | terminal-bench-4-0                     | 2026-10-29 user decision: Terminal-Bench 4.0 is scored. Field terminalBench40 -\> terminal-bench-4-0 (66 tasks, mini-swe-agent, pass@1 over 3 repeats), shared with Vals terminal-bench-4; separate from terminal-bench-2-1.                                                                         |
| [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1)                                                 | yes                | scored            | terminal-bench-4-1                     |                                                                                                                                                                                                                                                                                                      |
| [Terminal-Bench Hard](https://artificialanalysis.ai/evaluations/terminalbench-hard)                                               | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |
| [VIALS-AA](https://artificialanalysis.ai/evaluations/vials-aa)                                                                    | no                 | unintegrated      | —                                      |                                                                                                                                                                                                                                                                                                      |

## biobasicsbench

- Checked: 2026-11-19T02:19:21.933Z
- Stored score snapshot: 2026-11-09T01:51:32.016Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## cwe-bench

- Checked: 2026-11-30T00:04:08.401Z
- Stored score snapshot: 2026-11-30T00:04:07.566Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## deepswe

- Checked: 2026-11-30T00:02:57.920Z
- Stored score snapshot: 2026-11-30T00:02:57.652Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## epoch-ai

- Checked: 2026-11-30T00:03:29.152Z
- Stored score snapshot: 2026-11-30T00:03:27.086Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## frontier-code

- Checked: 2026-12-02T12:40:31.518Z
- Stored score snapshot: 2026-12-02T12:40:28.911Z
- Scope: snapshot-only

| Finding                 | Benchmark         | Detail                                                                                                 |
| ----------------------- | ----------------- | ------------------------------------------------------------------------------------------------------ |
| retained-rows-increased | frontier-code-1-1 | 7 -\> 141 included rows carried forward from earlier observations (0 of 141 observed in this snapshot) |

## frontier-swe

- Checked: 2026-11-30T00:03:10.708Z
- Stored score snapshot: 2026-11-30T00:03:07.281Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## gbench

- Checked: 2026-11-30T00:04:17.015Z
- Stored score snapshot: 2026-11-30T00:04:13.759Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## google-releases

- Checked: 2026-11-19T02:19:21.933Z
- Stored score snapshot: 2026-10-04T04:31:00.008Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## livebench

- Checked: 2026-11-30T00:02:56.274Z
- Stored score snapshot: 2026-11-30T00:02:54.787Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## maxxbench

- Checked: 2026-11-30T00:03:01.068Z
- Stored score snapshot: 2026-11-30T00:02:59.192Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## openai-releases

- Checked: 2026-11-30T00:04:00.964Z
- Stored score snapshot: 2026-10-04T04:31:17.114Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## scale-swe-atlas

- Checked: 2026-11-30T00:03:03.274Z
- Stored score snapshot: 2026-11-30T00:03:02.350Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## surge-chartography

- Checked: 2026-11-30T00:03:12.343Z
- Stored score snapshot: 2026-11-30T00:03:11.970Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark | Detail                                |
| ------------ | --------- | ------------------------------------- |
| unintegrated | gdp-pdf   | https://surgehq.ai/benchmarks/gdp-pdf |
| unintegrated | sudo-l7   | https://surgehq.ai/benchmarks/sudo-l7 |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-complex-constraints

- Checked: 2026-11-30T00:03:14.311Z
- Stored score snapshot: 2026-11-30T00:03:14.003Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark | Detail                                |
| ------------ | --------- | ------------------------------------- |
| unintegrated | gdp-pdf   | https://surgehq.ai/benchmarks/gdp-pdf |
| unintegrated | sudo-l7   | https://surgehq.ai/benchmarks/sudo-l7 |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-corecraft

- Checked: 2026-11-30T00:03:16.222Z
- Stored score snapshot: 2026-11-30T00:03:15.829Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark | Detail                                |
| ------------ | --------- | ------------------------------------- |
| unintegrated | gdp-pdf   | https://surgehq.ai/benchmarks/gdp-pdf |
| unintegrated | sudo-l7   | https://surgehq.ai/benchmarks/sudo-l7 |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-dayjob-finance

- Checked: 2026-11-30T00:03:20.281Z
- Stored score snapshot: 2026-11-30T00:03:19.858Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark | Detail                                |
| ------------ | --------- | ------------------------------------- |
| unintegrated | gdp-pdf   | https://surgehq.ai/benchmarks/gdp-pdf |
| unintegrated | sudo-l7   | https://surgehq.ai/benchmarks/sudo-l7 |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-dayjob-healthcare

- Checked: 2026-11-30T00:03:22.097Z
- Stored score snapshot: 2026-11-30T00:03:21.830Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark | Detail                                |
| ------------ | --------- | ------------------------------------- |
| unintegrated | gdp-pdf   | https://surgehq.ai/benchmarks/gdp-pdf |
| unintegrated | sudo-l7   | https://surgehq.ai/benchmarks/sudo-l7 |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-dayjob-law

- Checked: 2026-11-30T00:04:05.774Z
- Stored score snapshot: 2026-11-30T00:04:05.345Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark | Detail                                |
| ------------ | --------- | ------------------------------------- |
| unintegrated | gdp-pdf   | https://surgehq.ai/benchmarks/gdp-pdf |
| unintegrated | sudo-l7   | https://surgehq.ai/benchmarks/sudo-l7 |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-dayjob-tax

- Checked: 2026-11-30T00:03:23.801Z
- Stored score snapshot: 2026-11-30T00:03:23.531Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark | Detail                                |
| ------------ | --------- | ------------------------------------- |
| unintegrated | gdp-pdf   | https://surgehq.ai/benchmarks/gdp-pdf |
| unintegrated | sudo-l7   | https://surgehq.ai/benchmarks/sudo-l7 |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-gdp-xlsx

- Checked: 2026-11-30T00:03:25.522Z
- Stored score snapshot: 2026-11-30T00:03:25.288Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark | Detail                                |
| ------------ | --------- | ------------------------------------- |
| unintegrated | gdp-pdf   | https://surgehq.ai/benchmarks/gdp-pdf |
| unintegrated | sudo-l7   | https://surgehq.ai/benchmarks/sudo-l7 |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-riemann

- Checked: 2026-11-30T00:03:18.165Z
- Stored score snapshot: 2026-11-30T00:03:17.741Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark | Detail                                |
| ------------ | --------- | ------------------------------------- |
| unintegrated | gdp-pdf   | https://surgehq.ai/benchmarks/gdp-pdf |
| unintegrated | sudo-l7   | https://surgehq.ai/benchmarks/sudo-l7 |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## terminal-bench

- Checked: 2026-11-30T00:04:12.440Z
- Stored score snapshot: 2026-11-30T00:04:09.746Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## vals-ai

- Checked: 2026-11-30T00:03:55.138Z
- Stored score snapshot: 2026-11-30T00:03:40.404Z
- Scope: live-catalog-and-snapshot

| Finding             | Benchmark                | Detail                                                  |
| ------------------- | ------------------------ | ------------------------------------------------------- |
| captured-not-scored | aime                     | https://www.vals.ai/benchmarks/aime                     |
| captured-not-scored | biomysterybench          | https://www.vals.ai/benchmarks/biomysterybench          |
| captured-not-scored | case_law_v2              | https://www.vals.ai/benchmarks/case_law_v2              |
| captured-not-scored | claimbench               | https://www.vals.ai/benchmarks/claimbench               |
| captured-not-scored | code-migration-v1-1      | https://www.vals.ai/benchmarks/code-migration-v1-1      |
| captured-not-scored | cua_bench                | https://www.vals.ai/benchmarks/cua_bench                |
| unintegrated        | cyber_offense            | https://www.vals.ai/benchmarks/cyber_offense            |
| captured-not-scored | emb-v1-1                 | https://www.vals.ai/benchmarks/emb-v1-1                 |
| captured-not-scored | fabv2-1                  | https://www.vals.ai/benchmarks/fabv2-1                  |
| captured-not-scored | financial-coaching-bench | https://www.vals.ai/benchmarks/financial-coaching-bench |
| captured-not-scored | hlab-v1                  | https://www.vals.ai/benchmarks/hlab-v1                  |
| captured-not-scored | immigration              | https://www.vals.ai/benchmarks/immigration              |
| unintegrated        | inference_provider       | https://www.vals.ai/benchmarks/inference_provider       |
| captured-not-scored | math500                  | https://www.vals.ai/benchmarks/math500                  |
| captured-not-scored | medqa                    | https://www.vals.ai/benchmarks/medqa                    |
| unintegrated        | mental-health            | https://www.vals.ai/benchmarks/mental-health            |
| captured-not-scored | mgsm                     | https://www.vals.ai/benchmarks/mgsm                     |
| captured-not-scored | mmmu                     | https://www.vals.ai/benchmarks/mmmu                     |
| captured-not-scored | mortgage_tax             | https://www.vals.ai/benchmarks/mortgage_tax             |
| captured-not-scored | mysterymechanism         | https://www.vals.ai/benchmarks/mysterymechanism         |
| captured-not-scored | poker_agent              | https://www.vals.ai/benchmarks/poker_agent              |
| captured-not-scored | public-benefits-bench-v1 | https://www.vals.ai/benchmarks/public-benefits-bench-v1 |
| captured-not-scored | rctbench                 | https://www.vals.ai/benchmarks/rctbench                 |
| captured-not-scored | robo_bench               | https://www.vals.ai/benchmarks/robo_bench               |
| unintegrated        | rsi_index                | https://www.vals.ai/benchmarks/rsi_index                |
| captured-not-scored | sage                     | https://www.vals.ai/benchmarks/sage                     |
| captured-not-scored | science_index            | https://www.vals.ai/benchmarks/science_index            |
| captured-not-scored | srebench                 | https://www.vals.ai/benchmarks/srebench                 |
| unintegrated        | swarm_speed              | https://www.vals.ai/benchmarks/swarm_speed              |
| captured-not-scored | swebench-multimodal      | https://www.vals.ai/benchmarks/swebench-multimodal      |
| captured-not-scored | tax_agent_bench          | https://www.vals.ai/benchmarks/tax_agent_bench          |
| captured-not-scored | terminal-bench-2         | https://www.vals.ai/benchmarks/terminal-bench-2         |
| captured-not-scored | terminal-bench-science   | https://www.vals.ai/benchmarks/terminal-bench-science   |
| unintegrated        | vals_router_index        | https://www.vals.ai/benchmarks/vals_router_index        |
| captured-not-scored | vcb-1-100                | https://www.vals.ai/benchmarks/vcb-1-100                |
| captured-not-scored | voice-code-bench         | https://www.vals.ai/benchmarks/voice-code-bench         |

| Source catalog entry                                                                | Capture registered | Integration         | Benchmark ID               | Review note                                                                                                                    |
| ----------------------------------------------------------------------------------- | ------------------ | ------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| [Access to Justice Benchmark](https://www.vals.ai/benchmarks/a2j)                   | yes                | scored              | a2j                        | 2026-11-12 user decision: score Access to Justice source accuracy as a2j; primary knowledge, secondary reasoning and language. |
| [AIME](https://www.vals.ai/benchmarks/aime)                                         | yes                | captured-not-scored | aime                       |                                                                                                                                |
| [Autoform-Hard](https://www.vals.ai/benchmarks/autoform_hard)                       | yes                | scored              | autoform-hard              |                                                                                                                                |
| [BioMysteryBench](https://www.vals.ai/benchmarks/biomysterybench)                   | yes                | captured-not-scored | biomysterybench            |                                                                                                                                |
| [CaseLaw v2](https://www.vals.ai/benchmarks/case_law_v2)                            | yes                | captured-not-scored | case-law-v2                |                                                                                                                                |
| [ClaimBench](https://www.vals.ai/benchmarks/claimbench)                             | yes                | captured-not-scored | claimbench                 |                                                                                                                                |
| [Code Migration](https://www.vals.ai/benchmarks/code-migration)                     | yes                | scored              | code-migration             |                                                                                                                                |
| [Code Migration v1.1](https://www.vals.ai/benchmarks/code-migration-v1-1)           | yes                | captured-not-scored | code-migration-v1-1        |                                                                                                                                |
| [CorpFin v2](https://www.vals.ai/benchmarks/corp_fin_v2)                            | yes                | scored              | corpfin                    |                                                                                                                                |
| [CUA-bench](https://www.vals.ai/benchmarks/cua_bench)                               | yes                | captured-not-scored | cua-bench                  |                                                                                                                                |
| [CyberBench v1.1](https://www.vals.ai/benchmarks/cyber)                             | yes                | scored              | cyber                      |                                                                                                                                |
| [CyberOffense](https://www.vals.ai/benchmarks/cyber_offense)                        | yes                | unintegrated        | —                          |                                                                                                                                |
| [Excel Modeling Benchmark](https://www.vals.ai/benchmarks/emb)                      | yes                | scored              | emb                        |                                                                                                                                |
| [Excel Modeling Benchmark v1.1](https://www.vals.ai/benchmarks/emb-v1-1)            | yes                | captured-not-scored | emb-v1-1                   |                                                                                                                                |
| [Finance Agent v2](https://www.vals.ai/benchmarks/fabv2)                            | yes                | scored              | finance-agent-v2           |                                                                                                                                |
| [Finance Agent v2.1](https://www.vals.ai/benchmarks/fabv2-1)                        | yes                | captured-not-scored | fabv2-1                    |                                                                                                                                |
| [Vals Finance Index](https://www.vals.ai/benchmarks/finance_index)                  | yes                | reviewed-deferred   | finance-index              | Composite retained separately; excluded from capability scoring by existing policy.                                            |
| [Financial Coaching Bench](https://www.vals.ai/benchmarks/financial-coaching-bench) | yes                | captured-not-scored | financial-coaching-bench   |                                                                                                                                |
| [GPQA Diamond](https://www.vals.ai/benchmarks/gpqa)                                 | yes                | scored              | gpqa-diamond               |                                                                                                                                |
| [HLAB-Vals-1.1](https://www.vals.ai/benchmarks/hlab)                                | yes                | scored              | hlab                       |                                                                                                                                |
| [Harvey's Legal Agent Benchmark v1](https://www.vals.ai/benchmarks/hlab-v1)         | yes                | captured-not-scored | hlab-v1                    |                                                                                                                                |
| [Immigration Bench](https://www.vals.ai/benchmarks/immigration)                     | yes                | captured-not-scored | immigration                |                                                                                                                                |
| [Vals Inference Provider Index](https://www.vals.ai/benchmarks/inference_provider)  | yes                | unintegrated        | —                          |                                                                                                                                |
| [IOI v2](https://www.vals.ai/benchmarks/ioi)                                        | yes                | scored              | ioi                        |                                                                                                                                |
| [LiveCodeBench](https://www.vals.ai/benchmarks/lcb)                                 | yes                | scored              | livecodebench              |                                                                                                                                |
| [LegalBench](https://www.vals.ai/benchmarks/legal_bench)                            | yes                | scored              | legal-bench                |                                                                                                                                |
| [Vals Legal Index](https://www.vals.ai/benchmarks/legal_index)                      | yes                | reviewed-deferred   | legal-index                | Composite retained separately; excluded from capability scoring by existing policy.                                            |
| [Legal Research Bench](https://www.vals.ai/benchmarks/legal_research)               | yes                | scored              | legal-research             |                                                                                                                                |
| [MATH 500](https://www.vals.ai/benchmarks/math500)                                  | yes                | captured-not-scored | math500                    |                                                                                                                                |
| [MedCode](https://www.vals.ai/benchmarks/medcode)                                   | yes                | scored              | medcode                    |                                                                                                                                |
| [MedQA](https://www.vals.ai/benchmarks/medqa)                                       | yes                | captured-not-scored | medqa                      |                                                                                                                                |
| [MedScribe](https://www.vals.ai/benchmarks/medscribe)                               | yes                | scored              | medscribe                  |                                                                                                                                |
| [SAFE-Teen](https://www.vals.ai/benchmarks/mental-health)                           | yes                | unintegrated        | —                          |                                                                                                                                |
| [MGSM](https://www.vals.ai/benchmarks/mgsm)                                         | yes                | captured-not-scored | mgsm                       |                                                                                                                                |
| [MMLU Pro](https://www.vals.ai/benchmarks/mmlu_pro)                                 | yes                | scored              | mmlu-pro                   |                                                                                                                                |
| [MMMU Pro](https://www.vals.ai/benchmarks/mmmu)                                     | yes                | captured-not-scored | mmmu                       |                                                                                                                                |
| [MortgageTax](https://www.vals.ai/benchmarks/mortgage_tax)                          | yes                | captured-not-scored | mortgage-tax               |                                                                                                                                |
| [MysteryMechanism](https://www.vals.ai/benchmarks/mysterymechanism)                 | yes                | captured-not-scored | mysterymechanism           |                                                                                                                                |
| [Poker Agent](https://www.vals.ai/benchmarks/poker_agent)                           | yes                | captured-not-scored | poker-agent                |                                                                                                                                |
| [ProgramBench](https://www.vals.ai/benchmarks/programbench)                         | yes                | scored              | programbench               |                                                                                                                                |
| [ProofBench v1.1](https://www.vals.ai/benchmarks/proof_bench)                       | yes                | scored              | proofbench                 |                                                                                                                                |
| [Public Benefits Bench v1.1](https://www.vals.ai/benchmarks/public-benefits-bench)  | yes                | scored              | public-benefits-bench      |                                                                                                                                |
| [Public Benefits Bench v1](https://www.vals.ai/benchmarks/public-benefits-bench-v1) | yes                | captured-not-scored | public-benefits-bench-v1   |                                                                                                                                |
| [RollerCoasterTycoonBench](https://www.vals.ai/benchmarks/rctbench)                 | yes                | captured-not-scored | rctbench                   |                                                                                                                                |
| [Robo-bench](https://www.vals.ai/benchmarks/robo_bench)                             | yes                | captured-not-scored | robo-bench                 |                                                                                                                                |
| [Vals RSI Index](https://www.vals.ai/benchmarks/rsi_index)                          | yes                | unintegrated        | —                          |                                                                                                                                |
| [SAGE](https://www.vals.ai/benchmarks/sage)                                         | yes                | captured-not-scored | sage                       |                                                                                                                                |
| [Vals Science Index](https://www.vals.ai/benchmarks/science_index)                  | yes                | captured-not-scored | science-index              |                                                                                                                                |
| [SkillsBench](https://www.vals.ai/benchmarks/skillsbench)                           | yes                | scored              | skillsbench                |                                                                                                                                |
| [SRE Bench](https://www.vals.ai/benchmarks/srebench)                                | yes                | captured-not-scored | srebench                   |                                                                                                                                |
| [Vals Swarm Speed](https://www.vals.ai/benchmarks/swarm_speed)                      | yes                | unintegrated        | —                          |                                                                                                                                |
| [SWE-bench Verified](https://www.vals.ai/benchmarks/swebench)                       | yes                | scored              | swe-bench                  |                                                                                                                                |
| [SWE-bench Multimodal](https://www.vals.ai/benchmarks/swebench-multimodal)          | yes                | captured-not-scored | swebench-multimodal        |                                                                                                                                |
| [Tax Agent Bench](https://www.vals.ai/benchmarks/tax_agent_bench)                   | yes                | captured-not-scored | tax-agent-bench            |                                                                                                                                |
| [TaxEval v2](https://www.vals.ai/benchmarks/tax_eval_v2)                            | yes                | scored              | tax-eval-v2                |                                                                                                                                |
| [Terminal-Bench 2.0](https://www.vals.ai/benchmarks/terminal-bench-2)               | yes                | captured-not-scored | terminal-bench-2           |                                                                                                                                |
| [Terminal-Bench 2.1](https://www.vals.ai/benchmarks/terminal-bench-2-1)             | yes                | scored              | terminal-bench-2-1         |                                                                                                                                |
| [Terminal-Bench 4.0](https://www.vals.ai/benchmarks/terminal-bench-4)               | yes                | scored              | terminal-bench-4-0         |                                                                                                                                |
| [Terminal-Bench-Science](https://www.vals.ai/benchmarks/terminal-bench-science)     | yes                | captured-not-scored | terminal-bench-science     |                                                                                                                                |
| [Time Horizon Index: KSP](https://www.vals.ai/benchmarks/time_horizon_index)        | yes                | reviewed-deferred   | time-horizon-index         | Composite retained separately; excluded from capability scoring by existing policy.                                            |
| [Vals Index](https://www.vals.ai/benchmarks/vals_index)                             | yes                | reviewed-deferred   | vals-index                 | Composite retained separately; excluded from capability scoring by existing policy.                                            |
| [Vals Multimodal Index](https://www.vals.ai/benchmarks/vals_multimodal_index)       | yes                | reviewed-deferred   | vals-multimodal-index      | Composite retained separately; excluded from capability scoring by existing policy.                                            |
| [Vals Router Index](https://www.vals.ai/benchmarks/vals_router_index)               | yes                | unintegrated        | —                          |                                                                                                                                |
| [Vibe Code Bench 1-100](https://www.vals.ai/benchmarks/vcb-1-100)                   | yes                | captured-not-scored | vcb-1-100                  |                                                                                                                                |
| [Vibe Code Bench 1-100 v1.1](https://www.vals.ai/benchmarks/vcb-1-100-v1-1)         | yes                | scored              | vibe-code-bench-1-100-v1-1 |                                                                                                                                |
| [Vibe Code Bench v1.1](https://www.vals.ai/benchmarks/vibe-code)                    | yes                | scored              | vibe-code-bench            |                                                                                                                                |
| [Vibe Code Bench v1.1.1](https://www.vals.ai/benchmarks/vibe-code-v1-1-1)           | yes                | scored              | vibe-code-bench-v1-1-1     |                                                                                                                                |
| [VoiceCodeBench](https://www.vals.ai/benchmarks/voice-code-bench)                   | yes                | captured-not-scored | voice-code-bench           |                                                                                                                                |
| [Vals Web Search Index](https://www.vals.ai/benchmarks/web_search)                  | yes                | reviewed-deferred   | web-search                 | Composite retained separately; excluded from capability scoring by existing policy.                                            |

## xai-releases

- Checked: 2026-11-19T02:19:21.933Z
- Stored score snapshot: 2026-10-04T04:31:01.893Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## zapier-automationbench

- Checked: 2026-11-30T00:03:36.004Z
- Stored score snapshot: 2026-11-30T00:03:34.450Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |
