# Source change report

Catalog observations and stored score snapshots have separate dates. Snapshot-only sources do not claim discovery of unpublished or unparsed upstream benchmarks.

## agents-last-exam

- Checked: 2026-12-19T04:55:14.214Z
- Stored score snapshot: 2026-12-19T04:55:13.177Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## anthropic-releases

- Checked: 2026-12-19T04:55:33.299Z
- Stored score snapshot: 2026-12-19T04:55:30.809Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## arc-prize

- Checked: 2026-12-19T04:55:08.540Z
- Stored score snapshot: 2026-12-19T04:55:06.150Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## artificial-analysis

- Checked: 2026-12-19T05:25:37.861Z
- Stored score snapshot: 2026-12-19T05:24:26.970Z
- Scope: live-catalog-and-snapshot

| Finding                           | Benchmark             | Detail                                                                                                 |
| --------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------ |
| retained-rows-increased           | critpt-v2             | 52 -\> 54 included rows carried forward from earlier observations (31 of 85 observed in this snapshot) |
| catalog-added                     | tinkerbench-aa        | https://artificialanalysis.ai/evaluations/tinkerbench-aa                                               |
| unintegrated                      | aa-3d                 | https://artificialanalysis.ai/evaluations/aa-3d                                                        |
| unintegrated                      | aa-analyst-agent      | https://artificialanalysis.ai/evaluations/aa-analyst-agent                                             |
| unintegrated                      | aa-personalitybench   | https://artificialanalysis.ai/evaluations/aa-personalitybench                                          |
| unintegrated                      | aime-2025             | https://artificialanalysis.ai/evaluations/aime-2025                                                    |
| unintegrated                      | code2video-aa         | https://artificialanalysis.ai/evaluations/code2video-aa                                                |
| unintegrated                      | enterprise-ops-gym-aa | https://artificialanalysis.ai/evaluations/enterprise-ops-gym-aa                                        |
| unintegrated                      | frontiercode          | https://artificialanalysis.ai/evaluations/frontiercode                                                 |
| unintegrated                      | global-mmlu-lite      | https://artificialanalysis.ai/evaluations/global-mmlu-lite                                             |
| unintegrated                      | harvey-lab-aa         | https://artificialanalysis.ai/evaluations/harvey-lab-aa                                                |
| unintegrated                      | healthbench           | https://artificialanalysis.ai/evaluations/healthbench                                                  |
| unintegrated                      | itbench-aa            | https://artificialanalysis.ai/evaluations/itbench-aa                                                   |
| unintegrated                      | math-500              | https://artificialanalysis.ai/evaluations/math-500                                                     |
| unintegrated                      | mlcr-aa               | https://artificialanalysis.ai/evaluations/mlcr-aa                                                      |
| supported-no-scores               | mmlu-pro              | https://artificialanalysis.ai/evaluations/mmlu-pro                                                     |
| unintegrated                      | mmmu-pro              | https://artificialanalysis.ai/evaluations/mmmu-pro                                                     |
| catalog-snapshot-version-mismatch | omniscience           | Directory v1.1; stored scores (unknown)                                                                |
| unintegrated                      | tau2-bench            | https://artificialanalysis.ai/evaluations/tau2-bench                                                   |
| unintegrated                      | terminalbench-hard    | https://artificialanalysis.ai/evaluations/terminalbench-hard                                           |
| unintegrated                      | tinkerbench-aa        | https://artificialanalysis.ai/evaluations/tinkerbench-aa                                               |
| unintegrated                      | vials-aa              | https://artificialanalysis.ai/evaluations/vials-aa                                                     |

| Source catalog entry                                                                                                            | Capture registered | Integration         | Benchmark ID                           | Review note                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [AA-3D v2](https://artificialanalysis.ai/evaluations/aa-3d)                                                                     | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-AnalystAgent](https://artificialanalysis.ai/evaluations/aa-analyst-agent)                                                   | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-Briefcase v1.1](https://artificialanalysis.ai/evaluations/aa-briefcase)                                                     | yes                | scored              | aa-briefcase                           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-CalendarBench](https://artificialanalysis.ai/evaluations/aa-calendarbench)                                                  | yes                | scored              | aa-calendarbench                       |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-PersonalityBench](https://artificialanalysis.ai/evaluations/aa-personalitybench)                                            | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AIME 2025](https://artificialanalysis.ai/evaluations/aime-2025)                                                                | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [APEX-Agents-AA](https://artificialanalysis.ai/evaluations/apex-agents-aa)                                                      | yes                | scored              | apex-agents                            |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Artificial Analysis Intelligence Index v5.1](https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index) | yes                | reviewed-deferred   | artificial-analysis-intelligence-index | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                                                                                                                                                              |
| [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning)                             | yes                | scored              | aa-lcr                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [ATLAS-Finance-AA](https://artificialanalysis.ai/evaluations/atlas-finance-aa)                                                  | yes                | scored              | atlas-finance-aa                       | 2026-12-15 user decision: score ATLAS-Finance-AA Pass Rate (share of attempts that meet every critical rubric check with no penalty; 100 investment-banking modeling tasks, three attempts each in Stirrup) as atlas-finance-aa; primary agentic, secondary knowledge and reasoning, like dayjob-finance. Field atlasFinance on the model pages; the evaluation page's generic score is only cross-checked. Rubric Score is not scored. No version is published. |
| [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa)                                              | yes                | reviewed-deferred   | —                                      | 2026-10-29 user decision: not scored. AA's headline (automationBenchPartialScore) is the average share of objectives completed, while Zapier's organizer leaderboard (automationbench) scores strict task completion; the metrics differ.                                                                                                                                                                                                                        |
| [Code2Video-AA](https://artificialanalysis.ai/evaluations/code2video-aa)                                                        | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [CritPt](https://artificialanalysis.ai/evaluations/critpt)                                                                      | yes                | scored              | critpt                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [CritPt v2](https://artificialanalysis.ai/evaluations/critpt-v2)                                                                | yes                | scored              | critpt-v2                              | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field critptAgentic (Full Set, default leaderboard tab) -\> critpt-v2; the Index's Hard Subset (critptAgenticHard) is not materialized; critpt (v1) is kept as evidence and excluded from scoring (superseded, 2026-10-28).                                                                                                                                                             |
| [EnterpriseOps-Gym-AA](https://artificialanalysis.ai/evaluations/enterprise-ops-gym-aa)                                         | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [FrontierCode 1.1](https://artificialanalysis.ai/evaluations/frontiercode)                                                      | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0)                                               | yes                | scored              | frontier-code-2-0                      | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field frontierCode20 -\> frontier-code-2-0, shared with the Cognition organizer source; the organizer row wins every overlapping profile.                                                                                                                                                                                                                                               |
| [FrontierPhysics](https://artificialanalysis.ai/evaluations/frontierphysics)                                                    | yes                | scored              | frontierphysics                        |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [GDP.pdf v1.1](https://artificialanalysis.ai/evaluations/gdp-pdf)                                                               | yes                | scored              | gdp-pdf                                |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [GDPval-AA v2.1](https://artificialanalysis.ai/evaluations/gdpval-aa)                                                           | yes                | scored              | gdpval-aa                              |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Global-MMLU-Lite](https://artificialanalysis.ai/evaluations/global-mmlu-lite)                                                  | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [GPQA Diamond](https://artificialanalysis.ai/evaluations/gpqa-diamond)                                                          | yes                | scored              | gpqa-diamond                           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Harvey LAB-AA v1.1](https://artificialanalysis.ai/evaluations/harvey-lab-aa)                                                   | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [HealthBench](https://artificialanalysis.ai/evaluations/healthbench)                                                            | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [HLE-Diamond](https://artificialanalysis.ai/evaluations/hle-diamond)                                                            | yes                | scored              | hle-diamond                            | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field hleDiamond -\> hle-diamond; humanitys-last-exam is kept as evidence and excluded from scoring (superseded, 2026-10-28).                                                                                                                                                                                                                                                           |
| [Humanity's Last Exam](https://artificialanalysis.ai/evaluations/humanitys-last-exam)                                           | yes                | scored              | humanitys-last-exam                    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [IFBench](https://artificialanalysis.ai/evaluations/ifbench)                                                                    | yes                | scored              | ifbench                                |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [ITBench-AA](https://artificialanalysis.ai/evaluations/itbench-aa)                                                              | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [LiveCodeBench](https://artificialanalysis.ai/evaluations/livecodebench)                                                        | yes                | scored              | livecodebench                          |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [MATH-500](https://artificialanalysis.ai/evaluations/math-500)                                                                  | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [MKA](https://artificialanalysis.ai/evaluations/mka)                                                                            | yes                | scored              | mka                                    | 2026-11-12 user decision: score MKA Climb WSR as mka; primary comprehension, secondary agentic, knowledge and reasoning. Unknown version remains null.                                                                                                                                                                                                                                                                                                           |
| [MLCR-AA](https://artificialanalysis.ai/evaluations/mlcr-aa)                                                                    | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [MMLU-Pro](https://artificialanalysis.ai/evaluations/mmlu-pro)                                                                  | yes                | supported-no-scores | mmlu-pro                               |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [MMMU-Pro](https://artificialanalysis.ai/evaluations/mmmu-pro)                                                                  | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-Omniscience v1.1](https://artificialanalysis.ai/evaluations/omniscience)                                                    | yes                | scored              | aa-omniscience                         |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [SciCode](https://artificialanalysis.ai/evaluations/scicode)                                                                    | yes                | scored              | scicode                                |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [𝜏²-Bench Telecom](https://artificialanalysis.ai/evaluations/tau2-bench)                                                        | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [𝜏³-Banking](https://artificialanalysis.ai/evaluations/tau3-banking)                                                            | yes                | scored              | tau3-banking                           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Terminal-Bench-Science 0.1](https://artificialanalysis.ai/evaluations/terminal-bench-science)                                  | yes                | scored              | terminal-bench-science                 | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field terminalBenchScience -\> terminal-bench-science (v0.1, mini-swe-agent, 3 repeats).                                                                                                                                                                                                                                                                                                |
| [Terminal-Bench 2.1](https://artificialanalysis.ai/evaluations/terminalbench-2-1)                                               | yes                | scored              | terminal-bench-2-1                     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Terminal-Bench 4.0](https://artificialanalysis.ai/evaluations/terminalbench-4-0)                                               | yes                | scored              | terminal-bench-4-0                     | 2026-10-29 user decision: Terminal-Bench 4.0 is scored. Field terminalBench40 -\> terminal-bench-4-0 (66 tasks, mini-swe-agent, pass@1 over 3 repeats), shared with Vals terminal-bench-4; separate from terminal-bench-2-1.                                                                                                                                                                                                                                     |
| [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1)                                               | yes                | scored              | terminal-bench-4-1                     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Terminal-Bench Hard](https://artificialanalysis.ai/evaluations/terminalbench-hard)                                             | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [TinkerBench-AA](https://artificialanalysis.ai/evaluations/tinkerbench-aa)                                                      | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [VIALS-AA](https://artificialanalysis.ai/evaluations/vials-aa)                                                                  | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## biobasicsbench

- Checked: 2026-11-19T02:19:21.933Z
- Stored score snapshot: 2026-11-09T01:51:32.016Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## cwe-bench

- Checked: 2026-12-19T04:55:39.753Z
- Stored score snapshot: 2026-12-19T04:55:38.792Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## deepswe

- Checked: 2026-12-19T04:54:35.251Z
- Stored score snapshot: 2026-12-19T04:54:34.977Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## epoch-ai

- Checked: 2026-12-19T04:55:04.544Z
- Stored score snapshot: 2026-12-19T04:55:02.783Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## frontier-code

- Checked: 2026-12-19T04:54:43.025Z
- Stored score snapshot: 2026-12-19T04:54:42.743Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## frontier-swe

- Checked: 2026-12-19T04:54:48.521Z
- Stored score snapshot: 2026-12-19T04:54:44.308Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## gbench

- Checked: 2026-12-19T04:55:46.538Z
- Stored score snapshot: 2026-12-19T04:55:44.520Z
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

- Checked: 2026-12-19T04:54:33.552Z
- Stored score snapshot: 2026-12-19T04:54:32.304Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## maxxbench

- Checked: 2026-12-19T04:54:38.219Z
- Stored score snapshot: 2026-12-19T04:54:36.490Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## openai-releases

- Checked: 2026-12-19T04:55:33.299Z
- Stored score snapshot: 2026-10-04T04:31:17.114Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## scale-ai4sci-bench

- Checked: 2026-12-16T07:48:14.267Z
- Stored score snapshot: 2026-12-16T07:48:13.225Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## scale-rsi-bench

- Checked: 2026-12-19T04:55:48.542Z
- Stored score snapshot: 2026-12-19T04:55:47.787Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## scale-swe-atlas

- Checked: 2026-12-19T04:54:40.396Z
- Stored score snapshot: 2026-12-19T04:54:39.438Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## surge-chartography

- Checked: 2026-12-19T04:54:49.974Z
- Stored score snapshot: 2026-12-19T04:54:49.753Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                  |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-complex-constraints

- Checked: 2026-12-19T04:54:51.586Z
- Stored score snapshot: 2026-12-19T04:54:51.382Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                  |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-corecraft

- Checked: 2026-12-19T04:54:53.250Z
- Stored score snapshot: 2026-12-19T04:54:52.985Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                  |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-dayjob-accounting

- Checked: 2026-12-19T04:55:51.767Z
- Stored score snapshot: 2026-12-19T04:55:51.536Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark.                                                                                                                                             |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                                                                                                                                                              |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                                                                                                                                                              |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         | 2026-12-08 user decision: score DAYJOB: Accounting Pass@1 at a 95% rubric threshold (50 assignments, five attempts) as dayjob-accounting; primary agentic, secondary reasoning and knowledge, like the other DAYJOB domains. |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                                                                                                                                                              |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                                                                                                                                                              |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                                                                                                                                                              |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                                                                                                                                                              |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                                                                                                                                                              |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                                                                                                                                                              |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                                                                                                                                                              |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark.                                                                                                                                             |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark.                                                                                                                                             |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                                                                                                                                                              |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                                                                                                                                                              |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                                                                                                                                                              |

## surge-dayjob-finance

- Checked: 2026-12-19T04:54:56.493Z
- Stored score snapshot: 2026-12-19T04:54:56.261Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                  |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-dayjob-healthcare

- Checked: 2026-12-19T04:54:58.061Z
- Stored score snapshot: 2026-12-19T04:54:57.842Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                  |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-dayjob-law

- Checked: 2026-12-19T04:55:37.391Z
- Stored score snapshot: 2026-12-19T04:55:37.171Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                  |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-dayjob-tax

- Checked: 2026-12-19T04:54:59.652Z
- Stored score snapshot: 2026-12-19T04:54:59.411Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                  |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-gdp-xlsx

- Checked: 2026-12-19T04:55:01.316Z
- Stored score snapshot: 2026-12-19T04:55:01.055Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                  |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## surge-riemann

- Checked: 2026-12-19T04:54:54.914Z
- Stored score snapshot: 2026-12-19T04:54:54.698Z
- Scope: live-catalog-and-snapshot

| Finding      | Benchmark    | Detail                                     |
| ------------ | ------------ | ------------------------------------------ |
| unintegrated | gdp-pdf      | https://surgehq.ai/benchmarks/gdp-pdf      |
| unintegrated | newtonometry | https://surgehq.ai/benchmarks/newtonometry |
| unintegrated | sudo-l7      | https://surgehq.ai/benchmarks/sudo-l7      |

| Source catalog entry                                                                                        | Capture registered | Integration       | Benchmark ID              | Review note                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ----------------- | ------------------------- | -------------------------------------------------------------------------------- |
| [View Antidote: Everyday Edition benchmark](https://surgehq.ai/benchmarks/antidote)                         | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Chartography benchmark](https://surgehq.ai/benchmarks/chartography)                                   | yes                | scored            | chartography              |                                                                                  |
| [View ComplexConstraints benchmark](https://surgehq.ai/benchmarks/complex-constraints)                      | no                 | scored            | complex-constraints       |                                                                                  |
| [View DAYJOB: Accounting benchmark](https://surgehq.ai/benchmarks/dayjob-accounting)                        | yes                | scored            | dayjob-accounting         |                                                                                  |
| [View DAYJOB: Finance benchmark](https://surgehq.ai/benchmarks/dayjob-finance)                              | yes                | scored            | dayjob-finance            |                                                                                  |
| [View DAYJOB: Healthcare benchmark](https://surgehq.ai/benchmarks/dayjob-healthcare)                        | yes                | scored            | dayjob-healthcare         |                                                                                  |
| [View DAYJOB: Law benchmark](https://surgehq.ai/benchmarks/dayjob-law)                                      | yes                | scored            | dayjob-law                |                                                                                  |
| [View DAYJOB: Tax benchmark](https://surgehq.ai/benchmarks/dayjob-tax)                                      | yes                | scored            | dayjob-tax                |                                                                                  |
| [View EnterpriseBench: CoreCraft Agents benchmark](https://surgehq.ai/benchmarks/enterprisebench-corecraft) | yes                | scored            | enterprisebench-corecraft |                                                                                  |
| [View GDP.pdf benchmark](https://surgehq.ai/benchmarks/gdp-pdf)                                             | no                 | unintegrated      | —                         |                                                                                  |
| [View GDP.xlsx benchmark](https://surgehq.ai/benchmarks/gdp-xlsx)                                           | yes                | scored            | gdp-xlsx                  |                                                                                  |
| [View HANDBOOK.md Agents benchmark](https://surgehq.ai/benchmarks/handbook)                                 | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Hemingway-bench benchmark](https://surgehq.ai/benchmarks/hemingway-bench)                             | no                 | reviewed-deferred | —                         | User decision: prioritize current frontier model coverage; defer this benchmark. |
| [View Newtonometry benchmark](https://surgehq.ai/benchmarks/newtonometry)                                   | no                 | unintegrated      | —                         |                                                                                  |
| [View Riemann-bench benchmark](https://surgehq.ai/benchmarks/riemann-bench)                                 | yes                | scored            | riemann-bench             |                                                                                  |
| [View sudo L7 benchmark](https://surgehq.ai/benchmarks/sudo-l7)                                             | no                 | unintegrated      | —                         |                                                                                  |

## terminal-bench

- Checked: 2026-12-19T04:55:43.276Z
- Stored score snapshot: 2026-12-19T04:55:40.974Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## vals-ai

- Checked: 2026-12-19T05:28:18.833Z
- Stored score snapshot: 2026-12-19T05:28:10.269Z
- Scope: live-catalog-and-snapshot

| Finding                  | Benchmark                   | Detail                                                                  |
| ------------------------ | --------------------------- | ----------------------------------------------------------------------- |
| benchmark-materialized   | community-recruiterbench    | 2 rows; 0 included                                                      |
| catalog-added            | community/recruiterbench    | https://www.vals.ai/community/recruiterbench                            |
| catalog-link-disappeared | community/salesbench        | No longer linked by directory: https://www.vals.ai/community/salesbench |
| captured-not-scored      | aime                        | https://www.vals.ai/benchmarks/aime                                     |
| captured-not-scored      | biomysterybench             | https://www.vals.ai/benchmarks/biomysterybench                          |
| captured-not-scored      | case_law_v2                 | https://www.vals.ai/benchmarks/case_law_v2                              |
| captured-not-scored      | code-migration-v1-1         | https://www.vals.ai/benchmarks/code-migration-v1-1                      |
| captured-not-scored      | community/cyberdualeval     | https://www.vals.ai/community/cyberdualeval                             |
| captured-not-scored      | community/enterprise_bench  | https://www.vals.ai/community/enterprise_bench                          |
| captured-not-scored      | community/recruiterbench    | https://www.vals.ai/community/recruiterbench                            |
| captured-not-scored      | cua_bench                   | https://www.vals.ai/benchmarks/cua_bench                                |
| unintegrated             | cyber_offense               | https://www.vals.ai/benchmarks/cyber_offense                            |
| captured-not-scored      | emb-v1-1                    | https://www.vals.ai/benchmarks/emb-v1-1                                 |
| captured-not-scored      | fabv2-1                     | https://www.vals.ai/benchmarks/fabv2-1                                  |
| captured-not-scored      | financial-coaching-bench    | https://www.vals.ai/benchmarks/financial-coaching-bench                 |
| captured-not-scored      | harness-benchmark           | https://www.vals.ai/benchmarks/harness-benchmark                        |
| captured-not-scored      | hlab-v1                     | https://www.vals.ai/benchmarks/hlab-v1                                  |
| captured-not-scored      | immigration                 | https://www.vals.ai/benchmarks/immigration                              |
| unintegrated             | inference_provider          | https://www.vals.ai/benchmarks/inference_provider                       |
| captured-not-scored      | legal_research_v1           | https://www.vals.ai/benchmarks/legal_research_v1                        |
| captured-not-scored      | math500                     | https://www.vals.ai/benchmarks/math500                                  |
| captured-not-scored      | medqa                       | https://www.vals.ai/benchmarks/medqa                                    |
| unintegrated             | mental-health               | https://www.vals.ai/benchmarks/mental-health                            |
| captured-not-scored      | mgsm                        | https://www.vals.ai/benchmarks/mgsm                                     |
| captured-not-scored      | mmmu                        | https://www.vals.ai/benchmarks/mmmu                                     |
| captured-not-scored      | mortgage_tax                | https://www.vals.ai/benchmarks/mortgage_tax                             |
| captured-not-scored      | multilingual-healthcare-tts | https://www.vals.ai/benchmarks/multilingual-healthcare-tts              |
| captured-not-scored      | mysterymechanism            | https://www.vals.ai/benchmarks/mysterymechanism                         |
| captured-not-scored      | poker_agent                 | https://www.vals.ai/benchmarks/poker_agent                              |
| captured-not-scored      | public-benefits-bench-v1    | https://www.vals.ai/benchmarks/public-benefits-bench-v1                 |
| captured-not-scored      | robo_bench                  | https://www.vals.ai/benchmarks/robo_bench                               |
| unintegrated             | rsi_index                   | https://www.vals.ai/benchmarks/rsi_index                                |
| captured-not-scored      | sage                        | https://www.vals.ai/benchmarks/sage                                     |
| captured-not-scored      | science_index               | https://www.vals.ai/benchmarks/science_index                            |
| captured-not-scored      | srebench                    | https://www.vals.ai/benchmarks/srebench                                 |
| unintegrated             | swarm_speed                 | https://www.vals.ai/benchmarks/swarm_speed                              |
| captured-not-scored      | swebench-multimodal         | https://www.vals.ai/benchmarks/swebench-multimodal                      |
| captured-not-scored      | tax_agent_bench             | https://www.vals.ai/benchmarks/tax_agent_bench                          |
| captured-not-scored      | terminal-bench-2            | https://www.vals.ai/benchmarks/terminal-bench-2                         |
| captured-not-scored      | terminal-bench-science      | https://www.vals.ai/benchmarks/terminal-bench-science                   |
| unintegrated             | vals_router_index           | https://www.vals.ai/benchmarks/vals_router_index                        |
| captured-not-scored      | vcb-1-100                   | https://www.vals.ai/benchmarks/vcb-1-100                                |
| captured-not-scored      | voice-code-bench            | https://www.vals.ai/benchmarks/voice-code-bench                         |

| Source catalog entry                                                                      | Capture registered | Integration         | Benchmark ID                | Review note                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------------- | ------------------ | ------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Access to Justice Benchmark](https://www.vals.ai/benchmarks/a2j)                         | yes                | scored              | a2j                         | 2026-11-12 user decision: score Access to Justice source accuracy as a2j; primary knowledge, secondary reasoning and language.                                                                                                                                                                                              |
| [AIME](https://www.vals.ai/benchmarks/aime)                                               | yes                | captured-not-scored | aime                        |                                                                                                                                                                                                                                                                                                                             |
| [Autoform-Hard](https://www.vals.ai/benchmarks/autoform_hard)                             | yes                | scored              | autoform-hard               |                                                                                                                                                                                                                                                                                                                             |
| [BioMysteryBench](https://www.vals.ai/benchmarks/biomysterybench)                         | yes                | captured-not-scored | biomysterybench             |                                                                                                                                                                                                                                                                                                                             |
| [CaseLaw v2](https://www.vals.ai/benchmarks/case_law_v2)                                  | yes                | captured-not-scored | case-law-v2                 |                                                                                                                                                                                                                                                                                                                             |
| [ClaimBench](https://www.vals.ai/benchmarks/claimbench)                                   | yes                | scored              | claimbench                  | 2026-12-16 user decision: score Vals ClaimBench accuracy (1,960 claims, each judged as supported, contradicted or not addressed by a 10-K excerpt) as claimbench v1; dimensions proposed by the agent and approved by the user the same day: primary comprehension, secondary knowledge. Vals-owned, ORGANIZER.             |
| [Code Migration](https://www.vals.ai/benchmarks/code-migration)                           | yes                | scored              | code-migration              |                                                                                                                                                                                                                                                                                                                             |
| [Code Migration v1.1](https://www.vals.ai/benchmarks/code-migration-v1-1)                 | yes                | captured-not-scored | code-migration-v1-1         |                                                                                                                                                                                                                                                                                                                             |
| [CyberDualEval Cyber](https://www.vals.ai/community/cyberdualeval)                        | yes                | captured-not-scored | community-cyberdualeval     |                                                                                                                                                                                                                                                                                                                             |
| [NeoSigma Enterprise Bench Index](https://www.vals.ai/community/enterprise_bench)         | yes                | captured-not-scored | community-enterprise-bench  |                                                                                                                                                                                                                                                                                                                             |
| [RecruiterBench Index](https://www.vals.ai/community/recruiterbench)                      | yes                | captured-not-scored | community-recruiterbench    |                                                                                                                                                                                                                                                                                                                             |
| [CorpFin v2](https://www.vals.ai/benchmarks/corp_fin_v2)                                  | yes                | scored              | corpfin                     |                                                                                                                                                                                                                                                                                                                             |
| [CUA-bench Game](https://www.vals.ai/benchmarks/cua_bench)                                | yes                | captured-not-scored | cua-bench                   |                                                                                                                                                                                                                                                                                                                             |
| [CUA-bench Work](https://www.vals.ai/benchmarks/cua_work)                                 | yes                | scored              | cua-bench-work              | 2026-12-08 user decision: score CUA-bench Work accuracy (share of valid tasks passed; 40 desktop-application tasks, one attempt) as cua-bench-work v1; primary agentic, secondary reasoning, like OSWorld. CUA-bench Game (cua_bench) is not adopted.                                                                       |
| [CyberBench v1.1](https://www.vals.ai/benchmarks/cyber)                                   | yes                | scored              | cyber                       |                                                                                                                                                                                                                                                                                                                             |
| [CyberOffense](https://www.vals.ai/benchmarks/cyber_offense)                              | yes                | unintegrated        | —                           |                                                                                                                                                                                                                                                                                                                             |
| [Excel Modeling Benchmark](https://www.vals.ai/benchmarks/emb)                            | yes                | scored              | emb                         |                                                                                                                                                                                                                                                                                                                             |
| [Excel Modeling Benchmark v1.1](https://www.vals.ai/benchmarks/emb-v1-1)                  | yes                | captured-not-scored | emb-v1-1                    |                                                                                                                                                                                                                                                                                                                             |
| [Finance Agent v2](https://www.vals.ai/benchmarks/fabv2)                                  | yes                | scored              | finance-agent-v2            |                                                                                                                                                                                                                                                                                                                             |
| [Finance Agent v2.1](https://www.vals.ai/benchmarks/fabv2-1)                              | yes                | captured-not-scored | fabv2-1                     |                                                                                                                                                                                                                                                                                                                             |
| [Vals Finance Index](https://www.vals.ai/benchmarks/finance_index)                        | yes                | reviewed-deferred   | finance-index               | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                         |
| [Financial Coaching Bench](https://www.vals.ai/benchmarks/financial-coaching-bench)       | yes                | captured-not-scored | financial-coaching-bench    |                                                                                                                                                                                                                                                                                                                             |
| [GPQA Diamond](https://www.vals.ai/benchmarks/gpqa)                                       | yes                | scored              | gpqa-diamond                |                                                                                                                                                                                                                                                                                                                             |
| [Harness Benchmark](https://www.vals.ai/benchmarks/harness-benchmark)                     | yes                | captured-not-scored | harness-benchmark           |                                                                                                                                                                                                                                                                                                                             |
| [HLAB-Vals-1.1](https://www.vals.ai/benchmarks/hlab)                                      | yes                | scored              | hlab                        |                                                                                                                                                                                                                                                                                                                             |
| [Harvey's Legal Agent Benchmark v1](https://www.vals.ai/benchmarks/hlab-v1)               | yes                | captured-not-scored | hlab-v1                     |                                                                                                                                                                                                                                                                                                                             |
| [Immigration Bench](https://www.vals.ai/benchmarks/immigration)                           | yes                | captured-not-scored | immigration                 |                                                                                                                                                                                                                                                                                                                             |
| [Vals Inference Provider Index](https://www.vals.ai/benchmarks/inference_provider)        | yes                | unintegrated        | —                           |                                                                                                                                                                                                                                                                                                                             |
| [IOI v2](https://www.vals.ai/benchmarks/ioi)                                              | yes                | scored              | ioi                         |                                                                                                                                                                                                                                                                                                                             |
| [LiveCodeBench](https://www.vals.ai/benchmarks/lcb)                                       | yes                | scored              | livecodebench               |                                                                                                                                                                                                                                                                                                                             |
| [LegalBench](https://www.vals.ai/benchmarks/legal_bench)                                  | yes                | scored              | legal-bench                 |                                                                                                                                                                                                                                                                                                                             |
| [Vals Legal Index](https://www.vals.ai/benchmarks/legal_index)                            | yes                | reviewed-deferred   | legal-index                 | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                         |
| [Legal Research Bench v2](https://www.vals.ai/benchmarks/legal_research)                  | yes                | scored              | legal-research              |                                                                                                                                                                                                                                                                                                                             |
| [Legal Research Bench](https://www.vals.ai/benchmarks/legal_research_v1)                  | yes                | captured-not-scored | legal-research-v1           |                                                                                                                                                                                                                                                                                                                             |
| [MATH 500](https://www.vals.ai/benchmarks/math500)                                        | yes                | captured-not-scored | math500                     |                                                                                                                                                                                                                                                                                                                             |
| [MedCode](https://www.vals.ai/benchmarks/medcode)                                         | yes                | scored              | medcode                     |                                                                                                                                                                                                                                                                                                                             |
| [MedQA](https://www.vals.ai/benchmarks/medqa)                                             | yes                | captured-not-scored | medqa                       |                                                                                                                                                                                                                                                                                                                             |
| [MedScribe](https://www.vals.ai/benchmarks/medscribe)                                     | yes                | scored              | medscribe                   |                                                                                                                                                                                                                                                                                                                             |
| [SAFE-Teen](https://www.vals.ai/benchmarks/mental-health)                                 | yes                | unintegrated        | —                           |                                                                                                                                                                                                                                                                                                                             |
| [MGSM](https://www.vals.ai/benchmarks/mgsm)                                               | yes                | captured-not-scored | mgsm                        |                                                                                                                                                                                                                                                                                                                             |
| [MMLU Pro](https://www.vals.ai/benchmarks/mmlu_pro)                                       | yes                | scored              | mmlu-pro                    |                                                                                                                                                                                                                                                                                                                             |
| [MMMU Pro](https://www.vals.ai/benchmarks/mmmu)                                           | yes                | captured-not-scored | mmmu                        |                                                                                                                                                                                                                                                                                                                             |
| [MortgageTax](https://www.vals.ai/benchmarks/mortgage_tax)                                | yes                | captured-not-scored | mortgage-tax                |                                                                                                                                                                                                                                                                                                                             |
| [Multilingual Healthcare TTS](https://www.vals.ai/benchmarks/multilingual-healthcare-tts) | yes                | captured-not-scored | multilingual-healthcare-tts |                                                                                                                                                                                                                                                                                                                             |
| [MysteryMechanism](https://www.vals.ai/benchmarks/mysterymechanism)                       | yes                | captured-not-scored | mysterymechanism            |                                                                                                                                                                                                                                                                                                                             |
| [Poker Agent](https://www.vals.ai/benchmarks/poker_agent)                                 | yes                | captured-not-scored | poker-agent                 |                                                                                                                                                                                                                                                                                                                             |
| [ProgramBench](https://www.vals.ai/benchmarks/programbench)                               | yes                | scored              | programbench                |                                                                                                                                                                                                                                                                                                                             |
| [ProofBench v1.1](https://www.vals.ai/benchmarks/proof_bench)                             | yes                | scored              | proofbench                  |                                                                                                                                                                                                                                                                                                                             |
| [Public Benefits Bench v1.1](https://www.vals.ai/benchmarks/public-benefits-bench)        | yes                | scored              | public-benefits-bench       |                                                                                                                                                                                                                                                                                                                             |
| [Public Benefits Bench v1](https://www.vals.ai/benchmarks/public-benefits-bench-v1)       | yes                | captured-not-scored | public-benefits-bench-v1    |                                                                                                                                                                                                                                                                                                                             |
| [RollerCoasterTycoonBench](https://www.vals.ai/benchmarks/rctbench)                       | yes                | scored              | rctbench                    | 2026-12-16 user decision: score Vals RollerCoasterTycoonBench accuracy (mean run score over three RollerCoaster Tycoon 2 park runs of 96 weekly multiple-choice turns) as rctbench v1; dimensions proposed by the agent and approved by the user the same day: primary agentic, secondary reasoning. Vals-owned, ORGANIZER. |
| [Robo-bench](https://www.vals.ai/benchmarks/robo_bench)                                   | yes                | captured-not-scored | robo-bench                  |                                                                                                                                                                                                                                                                                                                             |
| [Vals RSI Index](https://www.vals.ai/benchmarks/rsi_index)                                | yes                | unintegrated        | —                           |                                                                                                                                                                                                                                                                                                                             |
| [SAGE](https://www.vals.ai/benchmarks/sage)                                               | yes                | captured-not-scored | sage                        |                                                                                                                                                                                                                                                                                                                             |
| [Vals Science Index](https://www.vals.ai/benchmarks/science_index)                        | yes                | captured-not-scored | science-index               |                                                                                                                                                                                                                                                                                                                             |
| [SkillsBench](https://www.vals.ai/benchmarks/skillsbench)                                 | yes                | scored              | skillsbench                 |                                                                                                                                                                                                                                                                                                                             |
| [SRE Bench](https://www.vals.ai/benchmarks/srebench)                                      | yes                | captured-not-scored | srebench                    |                                                                                                                                                                                                                                                                                                                             |
| [Vals Swarm Speed](https://www.vals.ai/benchmarks/swarm_speed)                            | yes                | unintegrated        | —                           |                                                                                                                                                                                                                                                                                                                             |
| [SWE-bench Verified](https://www.vals.ai/benchmarks/swebench)                             | yes                | scored              | swe-bench                   |                                                                                                                                                                                                                                                                                                                             |
| [SWE-bench Multimodal](https://www.vals.ai/benchmarks/swebench-multimodal)                | yes                | captured-not-scored | swebench-multimodal         |                                                                                                                                                                                                                                                                                                                             |
| [Tax Agent Bench](https://www.vals.ai/benchmarks/tax_agent_bench)                         | yes                | captured-not-scored | tax-agent-bench             |                                                                                                                                                                                                                                                                                                                             |
| [TaxEval v2](https://www.vals.ai/benchmarks/tax_eval_v2)                                  | yes                | scored              | tax-eval-v2                 |                                                                                                                                                                                                                                                                                                                             |
| [Terminal-Bench 2.0](https://www.vals.ai/benchmarks/terminal-bench-2)                     | yes                | captured-not-scored | terminal-bench-2            |                                                                                                                                                                                                                                                                                                                             |
| [Terminal-Bench 2.1](https://www.vals.ai/benchmarks/terminal-bench-2-1)                   | yes                | scored              | terminal-bench-2-1          |                                                                                                                                                                                                                                                                                                                             |
| [Terminal-Bench 4.0](https://www.vals.ai/benchmarks/terminal-bench-4)                     | yes                | scored              | terminal-bench-4-0          |                                                                                                                                                                                                                                                                                                                             |
| [Terminal-Bench 4.1](https://www.vals.ai/benchmarks/terminal-bench-4-1)                   | yes                | scored              | terminal-bench-4-1          |                                                                                                                                                                                                                                                                                                                             |
| [Terminal-Bench-Science](https://www.vals.ai/benchmarks/terminal-bench-science)           | yes                | captured-not-scored | terminal-bench-science      |                                                                                                                                                                                                                                                                                                                             |
| [Time Horizon Index: KSP](https://www.vals.ai/benchmarks/time_horizon_index)              | yes                | reviewed-deferred   | time-horizon-index          | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                         |
| [Vals Index](https://www.vals.ai/benchmarks/vals_index)                                   | yes                | reviewed-deferred   | vals-index                  | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                         |
| [Vals Multimodal Index](https://www.vals.ai/benchmarks/vals_multimodal_index)             | yes                | reviewed-deferred   | vals-multimodal-index       | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                         |
| [Vals Router Index](https://www.vals.ai/benchmarks/vals_router_index)                     | yes                | unintegrated        | —                           |                                                                                                                                                                                                                                                                                                                             |
| [Vibe Code Bench 1-100](https://www.vals.ai/benchmarks/vcb-1-100)                         | yes                | captured-not-scored | vcb-1-100                   |                                                                                                                                                                                                                                                                                                                             |
| [Vibe Code Bench 1-100 v1.1](https://www.vals.ai/benchmarks/vcb-1-100-v1-1)               | yes                | scored              | vibe-code-bench-1-100-v1-1  |                                                                                                                                                                                                                                                                                                                             |
| [Vibe Code Bench v1.1](https://www.vals.ai/benchmarks/vibe-code-v1-1)                     | yes                | scored              | vibe-code-bench             |                                                                                                                                                                                                                                                                                                                             |
| [Vibe Code Bench v1.1.1](https://www.vals.ai/benchmarks/vibe-code-v1-1-1)                 | yes                | scored              | vibe-code-bench-v1-1-1      |                                                                                                                                                                                                                                                                                                                             |
| [VoiceCodeBench](https://www.vals.ai/benchmarks/voice-code-bench)                         | yes                | captured-not-scored | voice-code-bench            |                                                                                                                                                                                                                                                                                                                             |
| [Vals Web Search Index](https://www.vals.ai/benchmarks/web_search)                        | yes                | reviewed-deferred   | web-search                  | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                         |

## xai-releases

- Checked: 2026-11-19T02:19:21.933Z
- Stored score snapshot: 2026-10-04T04:31:01.893Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## zapier-automationbench

- Checked: 2026-12-19T04:55:11.871Z
- Stored score snapshot: 2026-12-19T04:55:09.875Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |
