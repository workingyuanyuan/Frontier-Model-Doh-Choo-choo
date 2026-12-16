# Source change report

Catalog observations and stored score snapshots have separate dates. Snapshot-only sources do not claim discovery of unpublished or unparsed upstream benchmarks.

## agents-last-exam

- Checked: 2026-12-16T07:47:35.960Z
- Stored score snapshot: 2026-12-16T07:47:35.019Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## anthropic-releases

- Checked: 2026-12-16T07:47:56.719Z
- Stored score snapshot: 2026-12-16T07:47:53.852Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## arc-prize

- Checked: 2026-12-16T07:47:30.713Z
- Stored score snapshot: 2026-12-16T07:47:28.949Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## artificial-analysis

- Checked: 2026-12-16T13:33:43.574Z
- Stored score snapshot: 2026-12-16T13:32:32.899Z
- Scope: live-catalog-and-snapshot

| Finding                           | Benchmark                          | Detail                                                          |
| --------------------------------- | ---------------------------------- | --------------------------------------------------------------- |
| benchmark-materialized            | aa-omniscience-decision            | 38 rows; 38 included                                            |
| benchmark-materialized            | aa-paperclip                       | 38 rows; 38 included                                            |
| benchmark-materialized            | aa-symmetry                        | 38 rows; 38 included                                            |
| benchmark-materialized            | artificial-analysis-decision-index | 38 rows; 0 included                                             |
| benchmark-materialized            | evalsafe-onet-aa                   | 38 rows; 38 included                                            |
| benchmark-materialized            | hle-multichoice                    | 38 rows; 38 included                                            |
| benchmark-materialized            | when2call                          | 38 rows; 38 included                                            |
| unintegrated                      | aa-3d                              | https://artificialanalysis.ai/evaluations/aa-3d                 |
| unintegrated                      | aa-analyst-agent                   | https://artificialanalysis.ai/evaluations/aa-analyst-agent      |
| unintegrated                      | aa-personalitybench                | https://artificialanalysis.ai/evaluations/aa-personalitybench   |
| unintegrated                      | aime-2025                          | https://artificialanalysis.ai/evaluations/aime-2025             |
| unintegrated                      | code2video-aa                      | https://artificialanalysis.ai/evaluations/code2video-aa         |
| unintegrated                      | enterprise-ops-gym-aa              | https://artificialanalysis.ai/evaluations/enterprise-ops-gym-aa |
| unintegrated                      | frontiercode                       | https://artificialanalysis.ai/evaluations/frontiercode          |
| unintegrated                      | global-mmlu-lite                   | https://artificialanalysis.ai/evaluations/global-mmlu-lite      |
| unintegrated                      | harvey-lab-aa                      | https://artificialanalysis.ai/evaluations/harvey-lab-aa         |
| unintegrated                      | healthbench                        | https://artificialanalysis.ai/evaluations/healthbench           |
| unintegrated                      | itbench-aa                         | https://artificialanalysis.ai/evaluations/itbench-aa            |
| unintegrated                      | math-500                           | https://artificialanalysis.ai/evaluations/math-500              |
| unintegrated                      | mlcr-aa                            | https://artificialanalysis.ai/evaluations/mlcr-aa               |
| supported-no-scores               | mmlu-pro                           | https://artificialanalysis.ai/evaluations/mmlu-pro              |
| unintegrated                      | mmmu-pro                           | https://artificialanalysis.ai/evaluations/mmmu-pro              |
| catalog-snapshot-version-mismatch | omniscience                        | Directory v1.1; stored scores (unknown)                         |
| unintegrated                      | tau2-bench                         | https://artificialanalysis.ai/evaluations/tau2-bench            |
| unintegrated                      | terminalbench-hard                 | https://artificialanalysis.ai/evaluations/terminalbench-hard    |
| unintegrated                      | vials-aa                           | https://artificialanalysis.ai/evaluations/vials-aa              |

| Source catalog entry                                                                                                              | Capture registered | Integration         | Benchmark ID                           | Review note                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [AA-3D](https://artificialanalysis.ai/evaluations/aa-3d)                                                                          | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-AnalystAgent](https://artificialanalysis.ai/evaluations/aa-analyst-agent)                                                     | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-Briefcase v1.1](https://artificialanalysis.ai/evaluations/aa-briefcase)                                                       | yes                | scored              | aa-briefcase                           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-CalendarBench](https://artificialanalysis.ai/evaluations/aa-calendarbench)                                                    | yes                | scored              | aa-calendarbench                       |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-PersonalityBench](https://artificialanalysis.ai/evaluations/aa-personalitybench)                                              | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AIME 2025](https://artificialanalysis.ai/evaluations/aime-2025)                                                                  | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [APEX-Agents-AA](https://artificialanalysis.ai/evaluations/apex-agents-aa)                                                        | yes                | scored              | apex-agents                            |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Artificial Analysis Intelligence Index v5.0.2](https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index) | yes                | reviewed-deferred   | artificial-analysis-intelligence-index | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                                                                                                                                                              |
| [AA-LCR v1.1](https://artificialanalysis.ai/evaluations/artificial-analysis-long-context-reasoning)                               | yes                | scored              | aa-lcr                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [ATLAS-Finance-AA](https://artificialanalysis.ai/evaluations/atlas-finance-aa)                                                    | yes                | scored              | atlas-finance-aa                       | 2026-12-15 user decision: score ATLAS-Finance-AA Pass Rate (share of attempts that meet every critical rubric check with no penalty; 100 investment-banking modeling tasks, three attempts each in Stirrup) as atlas-finance-aa; primary agentic, secondary knowledge and reasoning, like dayjob-finance. Field atlasFinance on the model pages; the evaluation page's generic score is only cross-checked. Rubric Score is not scored. No version is published. |
| [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa)                                                | yes                | reviewed-deferred   | —                                      | 2026-10-29 user decision: not scored. AA's headline (automationBenchPartialScore) is the average share of objectives completed, while Zapier's organizer leaderboard (automationbench) scores strict task completion; the metrics differ.                                                                                                                                                                                                                        |
| [Code2Video-AA](https://artificialanalysis.ai/evaluations/code2video-aa)                                                          | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [CritPt](https://artificialanalysis.ai/evaluations/critpt)                                                                        | yes                | scored              | critpt                                 |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [CritPt v2](https://artificialanalysis.ai/evaluations/critpt-v2)                                                                  | yes                | scored              | critpt-v2                              | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field critptAgentic (Full Set, default leaderboard tab) -\> critpt-v2; the Index's Hard Subset (critptAgenticHard) is not materialized; critpt (v1) is kept as evidence and excluded from scoring (superseded, 2026-10-28).                                                                                                                                                             |
| [EnterpriseOps-Gym-AA](https://artificialanalysis.ai/evaluations/enterprise-ops-gym-aa)                                           | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [FrontierCode 1.1](https://artificialanalysis.ai/evaluations/frontiercode)                                                        | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [FrontierCode-AA 2.0](https://artificialanalysis.ai/evaluations/frontiercode-2-0)                                                 | yes                | scored              | frontier-code-2-0                      | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field frontierCode20 -\> frontier-code-2-0, shared with the Cognition organizer source; the organizer row wins every overlapping profile.                                                                                                                                                                                                                                               |
| [FrontierPhysics](https://artificialanalysis.ai/evaluations/frontierphysics)                                                      | yes                | scored              | frontierphysics                        |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [GDP.pdf](https://artificialanalysis.ai/evaluations/gdp-pdf)                                                                      | yes                | scored              | gdp-pdf                                |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [GDPval-AA v2.1](https://artificialanalysis.ai/evaluations/gdpval-aa)                                                             | yes                | scored              | gdpval-aa                              |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Global-MMLU-Lite](https://artificialanalysis.ai/evaluations/global-mmlu-lite)                                                    | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [GPQA Diamond](https://artificialanalysis.ai/evaluations/gpqa-diamond)                                                            | yes                | scored              | gpqa-diamond                           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Harvey LAB-AA v1.1](https://artificialanalysis.ai/evaluations/harvey-lab-aa)                                                     | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [HealthBench](https://artificialanalysis.ai/evaluations/healthbench)                                                              | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [HLE-Diamond](https://artificialanalysis.ai/evaluations/hle-diamond)                                                              | yes                | scored              | hle-diamond                            | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field hleDiamond -\> hle-diamond; humanitys-last-exam is kept as evidence and excluded from scoring (superseded, 2026-10-28).                                                                                                                                                                                                                                                           |
| [Humanity's Last Exam](https://artificialanalysis.ai/evaluations/humanitys-last-exam)                                             | yes                | scored              | humanitys-last-exam                    |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [IFBench](https://artificialanalysis.ai/evaluations/ifbench)                                                                      | yes                | scored              | ifbench                                |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [ITBench-AA](https://artificialanalysis.ai/evaluations/itbench-aa)                                                                | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [LiveCodeBench](https://artificialanalysis.ai/evaluations/livecodebench)                                                          | yes                | scored              | livecodebench                          |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [MATH-500](https://artificialanalysis.ai/evaluations/math-500)                                                                    | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [MKA](https://artificialanalysis.ai/evaluations/mka)                                                                              | yes                | scored              | mka                                    | 2026-11-12 user decision: score MKA Climb WSR as mka; primary comprehension, secondary agentic, knowledge and reasoning. Unknown version remains null.                                                                                                                                                                                                                                                                                                           |
| [MLCR-AA](https://artificialanalysis.ai/evaluations/mlcr-aa)                                                                      | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [MMLU-Pro](https://artificialanalysis.ai/evaluations/mmlu-pro)                                                                    | yes                | supported-no-scores | mmlu-pro                               |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [MMMU-Pro](https://artificialanalysis.ai/evaluations/mmmu-pro)                                                                    | yes                | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [AA-Omniscience v1.1](https://artificialanalysis.ai/evaluations/omniscience)                                                      | yes                | scored              | aa-omniscience                         |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [SciCode](https://artificialanalysis.ai/evaluations/scicode)                                                                      | yes                | scored              | scicode                                |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [𝜏²-Bench Telecom](https://artificialanalysis.ai/evaluations/tau2-bench)                                                          | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [𝜏³-Banking](https://artificialanalysis.ai/evaluations/tau3-banking)                                                              | yes                | scored              | tau3-banking                           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Terminal-Bench-Science 0.1](https://artificialanalysis.ai/evaluations/terminal-bench-science)                                    | yes                | scored              | terminal-bench-science                 | 2026-10-28 user decision: AA Intelligence Index v5 additions are scored. Field terminalBenchScience -\> terminal-bench-science (v0.1, mini-swe-agent, 3 repeats).                                                                                                                                                                                                                                                                                                |
| [Terminal-Bench 2.1](https://artificialanalysis.ai/evaluations/terminalbench-2-1)                                                 | yes                | scored              | terminal-bench-2-1                     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Terminal-Bench 4.0](https://artificialanalysis.ai/evaluations/terminalbench-4-0)                                                 | yes                | scored              | terminal-bench-4-0                     | 2026-10-29 user decision: Terminal-Bench 4.0 is scored. Field terminalBench40 -\> terminal-bench-4-0 (66 tasks, mini-swe-agent, pass@1 over 3 repeats), shared with Vals terminal-bench-4; separate from terminal-bench-2-1.                                                                                                                                                                                                                                     |
| [Terminal-Bench 4.1](https://artificialanalysis.ai/evaluations/terminalbench-4-1)                                                 | yes                | scored              | terminal-bench-4-1                     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [Terminal-Bench Hard](https://artificialanalysis.ai/evaluations/terminalbench-hard)                                               | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [VIALS-AA](https://artificialanalysis.ai/evaluations/vials-aa)                                                                    | no                 | unintegrated        | —                                      |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## biobasicsbench

- Checked: 2026-11-19T02:19:21.933Z
- Stored score snapshot: 2026-11-09T01:51:32.016Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## cwe-bench

- Checked: 2026-12-16T07:48:03.115Z
- Stored score snapshot: 2026-12-16T07:48:02.270Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## deepswe

- Checked: 2026-12-16T07:46:58.838Z
- Stored score snapshot: 2026-12-16T07:46:58.579Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## epoch-ai

- Checked: 2026-12-16T07:47:27.348Z
- Stored score snapshot: 2026-12-16T07:47:25.639Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## frontier-code

- Checked: 2026-12-16T07:47:06.340Z
- Stored score snapshot: 2026-12-16T07:47:06.082Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## frontier-swe

- Checked: 2026-12-16T07:47:11.281Z
- Stored score snapshot: 2026-12-16T07:47:07.615Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## gbench

- Checked: 2026-12-16T07:48:09.976Z
- Stored score snapshot: 2026-12-16T07:48:07.919Z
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

- Checked: 2026-12-16T07:46:57.234Z
- Stored score snapshot: 2026-12-16T07:46:56.107Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## maxxbench

- Checked: 2026-12-16T07:47:01.754Z
- Stored score snapshot: 2026-12-16T07:47:00.074Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## openai-releases

- Checked: 2026-12-16T07:47:56.719Z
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

- Checked: 2026-12-16T07:48:11.978Z
- Stored score snapshot: 2026-12-16T07:48:11.215Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## scale-swe-atlas

- Checked: 2026-12-16T07:47:03.745Z
- Stored score snapshot: 2026-12-16T07:47:02.960Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## surge-chartography

- Checked: 2026-12-16T07:47:12.737Z
- Stored score snapshot: 2026-12-16T07:47:12.505Z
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

- Checked: 2026-12-16T07:47:14.389Z
- Stored score snapshot: 2026-12-16T07:47:14.166Z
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

- Checked: 2026-12-16T07:47:16.152Z
- Stored score snapshot: 2026-12-16T07:47:15.898Z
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

- Checked: 2026-12-16T07:48:15.689Z
- Stored score snapshot: 2026-12-16T07:48:15.451Z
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

- Checked: 2026-12-16T07:47:19.412Z
- Stored score snapshot: 2026-12-16T07:47:19.198Z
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

- Checked: 2026-12-16T07:47:20.990Z
- Stored score snapshot: 2026-12-16T07:47:20.773Z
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

- Checked: 2026-12-16T07:48:00.876Z
- Stored score snapshot: 2026-12-16T07:48:00.647Z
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

- Checked: 2026-12-16T07:47:22.582Z
- Stored score snapshot: 2026-12-16T07:47:22.345Z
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

- Checked: 2026-12-16T07:47:24.180Z
- Stored score snapshot: 2026-12-16T07:47:23.958Z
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

- Checked: 2026-12-16T07:47:17.808Z
- Stored score snapshot: 2026-12-16T07:47:17.591Z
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

- Checked: 2026-12-16T07:48:06.544Z
- Stored score snapshot: 2026-12-16T07:48:04.426Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## vals-ai

- Checked: 2026-12-16T07:47:50.602Z
- Stored score snapshot: 2026-12-16T07:47:37.532Z
- Scope: live-catalog-and-snapshot

| Finding             | Benchmark                            | Detail                                                   |
| ------------------- | ------------------------------------ | -------------------------------------------------------- |
| captured-not-scored | aime                                 | https://www.vals.ai/benchmarks/aime                      |
| captured-not-scored | biomysterybench                      | https://www.vals.ai/benchmarks/biomysterybench           |
| captured-not-scored | case_law_v2                          | https://www.vals.ai/benchmarks/case_law_v2               |
| captured-not-scored | claimbench                           | https://www.vals.ai/benchmarks/claimbench                |
| captured-not-scored | code-migration-v1-1                  | https://www.vals.ai/benchmarks/code-migration-v1-1       |
| captured-not-scored | community/audio_deepfake_detection   | https://www.vals.ai/community/audio_deepfake_detection   |
| captured-not-scored | community/collaborative_intelligence | https://www.vals.ai/community/collaborative_intelligence |
| captured-not-scored | cua_bench                            | https://www.vals.ai/benchmarks/cua_bench                 |
| unintegrated        | cyber_offense                        | https://www.vals.ai/benchmarks/cyber_offense             |
| captured-not-scored | emb-v1-1                             | https://www.vals.ai/benchmarks/emb-v1-1                  |
| captured-not-scored | fabv2-1                              | https://www.vals.ai/benchmarks/fabv2-1                   |
| captured-not-scored | financial-coaching-bench             | https://www.vals.ai/benchmarks/financial-coaching-bench  |
| captured-not-scored | harness-benchmark                    | https://www.vals.ai/benchmarks/harness-benchmark         |
| captured-not-scored | hlab-v1                              | https://www.vals.ai/benchmarks/hlab-v1                   |
| captured-not-scored | immigration                          | https://www.vals.ai/benchmarks/immigration               |
| unintegrated        | inference_provider                   | https://www.vals.ai/benchmarks/inference_provider        |
| captured-not-scored | legal_research_v1                    | https://www.vals.ai/benchmarks/legal_research_v1         |
| captured-not-scored | math500                              | https://www.vals.ai/benchmarks/math500                   |
| captured-not-scored | medqa                                | https://www.vals.ai/benchmarks/medqa                     |
| unintegrated        | mental-health                        | https://www.vals.ai/benchmarks/mental-health             |
| captured-not-scored | mgsm                                 | https://www.vals.ai/benchmarks/mgsm                      |
| captured-not-scored | mmmu                                 | https://www.vals.ai/benchmarks/mmmu                      |
| captured-not-scored | mortgage_tax                         | https://www.vals.ai/benchmarks/mortgage_tax              |
| captured-not-scored | mysterymechanism                     | https://www.vals.ai/benchmarks/mysterymechanism          |
| captured-not-scored | poker_agent                          | https://www.vals.ai/benchmarks/poker_agent               |
| captured-not-scored | public-benefits-bench-v1             | https://www.vals.ai/benchmarks/public-benefits-bench-v1  |
| captured-not-scored | rctbench                             | https://www.vals.ai/benchmarks/rctbench                  |
| captured-not-scored | robo_bench                           | https://www.vals.ai/benchmarks/robo_bench                |
| unintegrated        | rsi_index                            | https://www.vals.ai/benchmarks/rsi_index                 |
| captured-not-scored | sage                                 | https://www.vals.ai/benchmarks/sage                      |
| captured-not-scored | science_index                        | https://www.vals.ai/benchmarks/science_index             |
| captured-not-scored | srebench                             | https://www.vals.ai/benchmarks/srebench                  |
| unintegrated        | swarm_speed                          | https://www.vals.ai/benchmarks/swarm_speed               |
| captured-not-scored | swebench-multimodal                  | https://www.vals.ai/benchmarks/swebench-multimodal       |
| captured-not-scored | tax_agent_bench                      | https://www.vals.ai/benchmarks/tax_agent_bench           |
| captured-not-scored | terminal-bench-2                     | https://www.vals.ai/benchmarks/terminal-bench-2          |
| captured-not-scored | terminal-bench-science               | https://www.vals.ai/benchmarks/terminal-bench-science    |
| unintegrated        | vals_router_index                    | https://www.vals.ai/benchmarks/vals_router_index         |
| captured-not-scored | vcb-1-100                            | https://www.vals.ai/benchmarks/vcb-1-100                 |
| captured-not-scored | voice-code-bench                     | https://www.vals.ai/benchmarks/voice-code-bench          |

| Source catalog entry                                                                                      | Capture registered | Integration         | Benchmark ID                         | Review note                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------- | ------------------ | ------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Access to Justice Benchmark](https://www.vals.ai/benchmarks/a2j)                                         | yes                | scored              | a2j                                  | 2026-11-12 user decision: score Access to Justice source accuracy as a2j; primary knowledge, secondary reasoning and language.                                                                                                                                                                                                                    |
| [AIME](https://www.vals.ai/benchmarks/aime)                                                               | yes                | captured-not-scored | aime                                 |                                                                                                                                                                                                                                                                                                                                                   |
| [Autoform-Hard](https://www.vals.ai/benchmarks/autoform_hard)                                             | yes                | scored              | autoform-hard                        |                                                                                                                                                                                                                                                                                                                                                   |
| [BioMysteryBench](https://www.vals.ai/benchmarks/biomysterybench)                                         | yes                | captured-not-scored | biomysterybench                      |                                                                                                                                                                                                                                                                                                                                                   |
| [CaseLaw v2](https://www.vals.ai/benchmarks/case_law_v2)                                                  | yes                | captured-not-scored | case-law-v2                          |                                                                                                                                                                                                                                                                                                                                                   |
| [ClaimBench](https://www.vals.ai/benchmarks/claimbench)                                                   | yes                | captured-not-scored | claimbench                           |                                                                                                                                                                                                                                                                                                                                                   |
| [Code Migration](https://www.vals.ai/benchmarks/code-migration)                                           | yes                | scored              | code-migration                       |                                                                                                                                                                                                                                                                                                                                                   |
| [Code Migration v1.1](https://www.vals.ai/benchmarks/code-migration-v1-1)                                 | yes                | captured-not-scored | code-migration-v1-1                  |                                                                                                                                                                                                                                                                                                                                                   |
| [Audio Deepfake Detection Voice](https://www.vals.ai/community/audio_deepfake_detection)                  | yes                | captured-not-scored | community-audio-deepfake-detection   |                                                                                                                                                                                                                                                                                                                                                   |
| [Collaborative Intelligence Benchmark Academic](https://www.vals.ai/community/collaborative_intelligence) | yes                | captured-not-scored | community-collaborative-intelligence |                                                                                                                                                                                                                                                                                                                                                   |
| [SalesBench Finance](https://www.vals.ai/community/salesbench)                                            | yes                | scored              | salesbench                           | 2026-12-10 user decision: score the Vals Community benchmark SalesBench (built by Actively AI, hosted on Vals; 275 sales tasks: deal review, buyer emails, internal and external artifacts) accuracy as salesbench; primary agentic, secondary language and reasoning. The version is taken from the page. Other community pages are not adopted. |
| [CorpFin v2](https://www.vals.ai/benchmarks/corp_fin_v2)                                                  | yes                | scored              | corpfin                              |                                                                                                                                                                                                                                                                                                                                                   |
| [CUA-bench Game](https://www.vals.ai/benchmarks/cua_bench)                                                | yes                | captured-not-scored | cua-bench                            |                                                                                                                                                                                                                                                                                                                                                   |
| [CUA-bench Work](https://www.vals.ai/benchmarks/cua_work)                                                 | yes                | scored              | cua-bench-work                       | 2026-12-08 user decision: score CUA-bench Work accuracy (share of valid tasks passed; 40 desktop-application tasks, one attempt) as cua-bench-work v1; primary agentic, secondary reasoning, like OSWorld. CUA-bench Game (cua_bench) is not adopted.                                                                                             |
| [CyberBench v1.1](https://www.vals.ai/benchmarks/cyber)                                                   | yes                | scored              | cyber                                |                                                                                                                                                                                                                                                                                                                                                   |
| [CyberOffense](https://www.vals.ai/benchmarks/cyber_offense)                                              | yes                | unintegrated        | —                                    |                                                                                                                                                                                                                                                                                                                                                   |
| [Excel Modeling Benchmark](https://www.vals.ai/benchmarks/emb)                                            | yes                | scored              | emb                                  |                                                                                                                                                                                                                                                                                                                                                   |
| [Excel Modeling Benchmark v1.1](https://www.vals.ai/benchmarks/emb-v1-1)                                  | yes                | captured-not-scored | emb-v1-1                             |                                                                                                                                                                                                                                                                                                                                                   |
| [Finance Agent v2](https://www.vals.ai/benchmarks/fabv2)                                                  | yes                | scored              | finance-agent-v2                     |                                                                                                                                                                                                                                                                                                                                                   |
| [Finance Agent v2.1](https://www.vals.ai/benchmarks/fabv2-1)                                              | yes                | captured-not-scored | fabv2-1                              |                                                                                                                                                                                                                                                                                                                                                   |
| [Vals Finance Index](https://www.vals.ai/benchmarks/finance_index)                                        | yes                | reviewed-deferred   | finance-index                        | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                                               |
| [Financial Coaching Bench](https://www.vals.ai/benchmarks/financial-coaching-bench)                       | yes                | captured-not-scored | financial-coaching-bench             |                                                                                                                                                                                                                                                                                                                                                   |
| [GPQA Diamond](https://www.vals.ai/benchmarks/gpqa)                                                       | yes                | scored              | gpqa-diamond                         |                                                                                                                                                                                                                                                                                                                                                   |
| [Harness Benchmark](https://www.vals.ai/benchmarks/harness-benchmark)                                     | yes                | captured-not-scored | harness-benchmark                    |                                                                                                                                                                                                                                                                                                                                                   |
| [HLAB-Vals-1.1](https://www.vals.ai/benchmarks/hlab)                                                      | yes                | scored              | hlab                                 |                                                                                                                                                                                                                                                                                                                                                   |
| [Harvey's Legal Agent Benchmark v1](https://www.vals.ai/benchmarks/hlab-v1)                               | yes                | captured-not-scored | hlab-v1                              |                                                                                                                                                                                                                                                                                                                                                   |
| [Immigration Bench](https://www.vals.ai/benchmarks/immigration)                                           | yes                | captured-not-scored | immigration                          |                                                                                                                                                                                                                                                                                                                                                   |
| [Vals Inference Provider Index](https://www.vals.ai/benchmarks/inference_provider)                        | yes                | unintegrated        | —                                    |                                                                                                                                                                                                                                                                                                                                                   |
| [IOI v2](https://www.vals.ai/benchmarks/ioi)                                                              | yes                | scored              | ioi                                  |                                                                                                                                                                                                                                                                                                                                                   |
| [LiveCodeBench](https://www.vals.ai/benchmarks/lcb)                                                       | yes                | scored              | livecodebench                        |                                                                                                                                                                                                                                                                                                                                                   |
| [LegalBench](https://www.vals.ai/benchmarks/legal_bench)                                                  | yes                | scored              | legal-bench                          |                                                                                                                                                                                                                                                                                                                                                   |
| [Vals Legal Index](https://www.vals.ai/benchmarks/legal_index)                                            | yes                | reviewed-deferred   | legal-index                          | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                                               |
| [Legal Research Bench v2](https://www.vals.ai/benchmarks/legal_research)                                  | yes                | scored              | legal-research                       |                                                                                                                                                                                                                                                                                                                                                   |
| [Legal Research Bench](https://www.vals.ai/benchmarks/legal_research_v1)                                  | yes                | captured-not-scored | legal-research-v1                    |                                                                                                                                                                                                                                                                                                                                                   |
| [MATH 500](https://www.vals.ai/benchmarks/math500)                                                        | yes                | captured-not-scored | math500                              |                                                                                                                                                                                                                                                                                                                                                   |
| [MedCode](https://www.vals.ai/benchmarks/medcode)                                                         | yes                | scored              | medcode                              |                                                                                                                                                                                                                                                                                                                                                   |
| [MedQA](https://www.vals.ai/benchmarks/medqa)                                                             | yes                | captured-not-scored | medqa                                |                                                                                                                                                                                                                                                                                                                                                   |
| [MedScribe](https://www.vals.ai/benchmarks/medscribe)                                                     | yes                | scored              | medscribe                            |                                                                                                                                                                                                                                                                                                                                                   |
| [SAFE-Teen](https://www.vals.ai/benchmarks/mental-health)                                                 | yes                | unintegrated        | —                                    |                                                                                                                                                                                                                                                                                                                                                   |
| [MGSM](https://www.vals.ai/benchmarks/mgsm)                                                               | yes                | captured-not-scored | mgsm                                 |                                                                                                                                                                                                                                                                                                                                                   |
| [MMLU Pro](https://www.vals.ai/benchmarks/mmlu_pro)                                                       | yes                | scored              | mmlu-pro                             |                                                                                                                                                                                                                                                                                                                                                   |
| [MMMU Pro](https://www.vals.ai/benchmarks/mmmu)                                                           | yes                | captured-not-scored | mmmu                                 |                                                                                                                                                                                                                                                                                                                                                   |
| [MortgageTax](https://www.vals.ai/benchmarks/mortgage_tax)                                                | yes                | captured-not-scored | mortgage-tax                         |                                                                                                                                                                                                                                                                                                                                                   |
| [MysteryMechanism](https://www.vals.ai/benchmarks/mysterymechanism)                                       | yes                | captured-not-scored | mysterymechanism                     |                                                                                                                                                                                                                                                                                                                                                   |
| [Poker Agent](https://www.vals.ai/benchmarks/poker_agent)                                                 | yes                | captured-not-scored | poker-agent                          |                                                                                                                                                                                                                                                                                                                                                   |
| [ProgramBench](https://www.vals.ai/benchmarks/programbench)                                               | yes                | scored              | programbench                         |                                                                                                                                                                                                                                                                                                                                                   |
| [ProofBench v1.1](https://www.vals.ai/benchmarks/proof_bench)                                             | yes                | scored              | proofbench                           |                                                                                                                                                                                                                                                                                                                                                   |
| [Public Benefits Bench v1.1](https://www.vals.ai/benchmarks/public-benefits-bench)                        | yes                | scored              | public-benefits-bench                |                                                                                                                                                                                                                                                                                                                                                   |
| [Public Benefits Bench v1](https://www.vals.ai/benchmarks/public-benefits-bench-v1)                       | yes                | captured-not-scored | public-benefits-bench-v1             |                                                                                                                                                                                                                                                                                                                                                   |
| [RollerCoasterTycoonBench](https://www.vals.ai/benchmarks/rctbench)                                       | yes                | captured-not-scored | rctbench                             |                                                                                                                                                                                                                                                                                                                                                   |
| [Robo-bench](https://www.vals.ai/benchmarks/robo_bench)                                                   | yes                | captured-not-scored | robo-bench                           |                                                                                                                                                                                                                                                                                                                                                   |
| [Vals RSI Index](https://www.vals.ai/benchmarks/rsi_index)                                                | yes                | unintegrated        | —                                    |                                                                                                                                                                                                                                                                                                                                                   |
| [SAGE](https://www.vals.ai/benchmarks/sage)                                                               | yes                | captured-not-scored | sage                                 |                                                                                                                                                                                                                                                                                                                                                   |
| [Vals Science Index](https://www.vals.ai/benchmarks/science_index)                                        | yes                | captured-not-scored | science-index                        |                                                                                                                                                                                                                                                                                                                                                   |
| [SkillsBench](https://www.vals.ai/benchmarks/skillsbench)                                                 | yes                | scored              | skillsbench                          |                                                                                                                                                                                                                                                                                                                                                   |
| [SRE Bench](https://www.vals.ai/benchmarks/srebench)                                                      | yes                | captured-not-scored | srebench                             |                                                                                                                                                                                                                                                                                                                                                   |
| [Vals Swarm Speed](https://www.vals.ai/benchmarks/swarm_speed)                                            | yes                | unintegrated        | —                                    |                                                                                                                                                                                                                                                                                                                                                   |
| [SWE-bench Verified](https://www.vals.ai/benchmarks/swebench)                                             | yes                | scored              | swe-bench                            |                                                                                                                                                                                                                                                                                                                                                   |
| [SWE-bench Multimodal](https://www.vals.ai/benchmarks/swebench-multimodal)                                | yes                | captured-not-scored | swebench-multimodal                  |                                                                                                                                                                                                                                                                                                                                                   |
| [Tax Agent Bench](https://www.vals.ai/benchmarks/tax_agent_bench)                                         | yes                | captured-not-scored | tax-agent-bench                      |                                                                                                                                                                                                                                                                                                                                                   |
| [TaxEval v2](https://www.vals.ai/benchmarks/tax_eval_v2)                                                  | yes                | scored              | tax-eval-v2                          |                                                                                                                                                                                                                                                                                                                                                   |
| [Terminal-Bench 2.0](https://www.vals.ai/benchmarks/terminal-bench-2)                                     | yes                | captured-not-scored | terminal-bench-2                     |                                                                                                                                                                                                                                                                                                                                                   |
| [Terminal-Bench 2.1](https://www.vals.ai/benchmarks/terminal-bench-2-1)                                   | yes                | scored              | terminal-bench-2-1                   |                                                                                                                                                                                                                                                                                                                                                   |
| [Terminal-Bench 4.0](https://www.vals.ai/benchmarks/terminal-bench-4)                                     | yes                | scored              | terminal-bench-4-0                   |                                                                                                                                                                                                                                                                                                                                                   |
| [Terminal-Bench 4.1](https://www.vals.ai/benchmarks/terminal-bench-4-1)                                   | yes                | scored              | terminal-bench-4-1                   |                                                                                                                                                                                                                                                                                                                                                   |
| [Terminal-Bench-Science](https://www.vals.ai/benchmarks/terminal-bench-science)                           | yes                | captured-not-scored | terminal-bench-science               |                                                                                                                                                                                                                                                                                                                                                   |
| [Time Horizon Index: KSP](https://www.vals.ai/benchmarks/time_horizon_index)                              | yes                | reviewed-deferred   | time-horizon-index                   | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                                               |
| [Vals Index](https://www.vals.ai/benchmarks/vals_index)                                                   | yes                | reviewed-deferred   | vals-index                           | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                                               |
| [Vals Multimodal Index](https://www.vals.ai/benchmarks/vals_multimodal_index)                             | yes                | reviewed-deferred   | vals-multimodal-index                | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                                               |
| [Vals Router Index](https://www.vals.ai/benchmarks/vals_router_index)                                     | yes                | unintegrated        | —                                    |                                                                                                                                                                                                                                                                                                                                                   |
| [Vibe Code Bench 1-100](https://www.vals.ai/benchmarks/vcb-1-100)                                         | yes                | captured-not-scored | vcb-1-100                            |                                                                                                                                                                                                                                                                                                                                                   |
| [Vibe Code Bench 1-100 v1.1](https://www.vals.ai/benchmarks/vcb-1-100-v1-1)                               | yes                | scored              | vibe-code-bench-1-100-v1-1           |                                                                                                                                                                                                                                                                                                                                                   |
| [Vibe Code Bench v1.1](https://www.vals.ai/benchmarks/vibe-code-v1-1)                                     | yes                | scored              | vibe-code-bench                      |                                                                                                                                                                                                                                                                                                                                                   |
| [Vibe Code Bench v1.1.1](https://www.vals.ai/benchmarks/vibe-code-v1-1-1)                                 | yes                | scored              | vibe-code-bench-v1-1-1               |                                                                                                                                                                                                                                                                                                                                                   |
| [VoiceCodeBench](https://www.vals.ai/benchmarks/voice-code-bench)                                         | yes                | captured-not-scored | voice-code-bench                     |                                                                                                                                                                                                                                                                                                                                                   |
| [Vals Web Search Index](https://www.vals.ai/benchmarks/web_search)                                        | yes                | reviewed-deferred   | web-search                           | Composite retained separately; excluded from capability scoring by existing policy.                                                                                                                                                                                                                                                               |

## xai-releases

- Checked: 2026-11-19T02:19:21.933Z
- Stored score snapshot: 2026-10-04T04:31:01.893Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |

## zapier-automationbench

- Checked: 2026-12-16T07:47:33.718Z
- Stored score snapshot: 2026-12-16T07:47:32.032Z
- Scope: snapshot-only

| Finding | Benchmark | Detail                                           |
| ------- | --------- | ------------------------------------------------ |
| None    | —         | No differences detected within the stated scope. |
