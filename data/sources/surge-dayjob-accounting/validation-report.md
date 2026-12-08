# Surge DAYJOB Accounting acquisition validation

- Source: <https://surgehq.ai/benchmarks/dayjob-accounting>
- Evidence: `sha256:9f4492aa2dd379a3c2c27eb6eaf0f899267a95dc0557cdb865a77afd403fa468`
- Main leaderboard: 23 rows; rendered browser count: 23.
- Every row contains one numeric score; empty score attributes require the published percent marker. Numeric attributes agree with displayed text; no pagination.
- Unresolved catalog identities (1): Hy Hy4 (High reasoning).

Scores are the main leaderboard Pass@1 percentages (0–100) at a 95% rubric threshold. Explicit reasoning tiers are retained; Adaptive/Max maps to max, Adaptive/High to high, Minimal reasoning to low, and No reasoning / Thinking off to non-reasoning. Thinking on and Auto reasoning do not declare an effort tier. Fast is a model variant and stays in the identity lookup. Unresolved model variants retain null canonical identity.

Like DAYJOB: Tax and Law, and unlike the Finance and Healthcare leaderboards, which display mean reward, the official DAYJOB: Accounting announcement reports pass@1 at a 95% rubric threshold: an attempt passes when it satisfies at least 95% of the assignment grading criteria, which assess calculations, supporting evidence, consequential issues and the completed deliverable. The benchmark contains 50 assignments across nine areas of accounting practice and 1,302 workspace files. The dataset card states five attempts per task in the published configuration, so attempts is 5.

The public DAYJOB-accounting dataset holds 2 sample tasks in Harbor format; the full 50-task set is available by request to Surge. The DAYJOB repository documents the family harness, but neither it nor the Accounting announcement establishes exact tools or harness metadata for each current Accounting row, so those profile fields remain null. Benchmark version, context windows and leaderboard publication dates are unpublished and remain null.

- Methodology: <https://surgehq.ai/blog/dayjob-accounting> (published 2026-12-03), <https://huggingface.co/datasets/surgeai/DAYJOB-accounting> and <https://github.com/surge-ai/dayjob>. The blog publication date is not the leaderboard publication date.

<!-- C6-EFFORT-INFERENCE:START -->
## C6 effort inference — PENDING USER REVIEW

This tagged section is generated deterministically for `surge-dayjob-accounting`. Raw `profile.effort` remains unchanged; `productProfile.effort` is the transient product decision. Policy default: `default`.

### Cross-source inferences — PENDING USER REVIEW

- None.

### Unlabelled rows assigned the outside-the-ladder default

- None.

<!-- C6-EFFORT-INFERENCE:END -->
