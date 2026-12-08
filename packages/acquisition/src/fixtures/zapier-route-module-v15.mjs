// Reduced synthetic fixture shaped like the 2026-12-08 route module: the
// AutomationBench 1.5 board (eight columns) followed by the 1.0 archive (four
// columns), with the footnote paragraphs of both tabs. Not a source artifact.
const officialMetric = `task_completed_correctly`;
const v15Version = `1.5.3`,
  v15Tasks = 100,
  v15Trials = 5,
  v15Domains = { Sales: 15, Finance: 30 },
  v15Board = [
    [
      1,
      `Gemini 4 Neon (XHigh)`,
      `79.40%`,
      `71%`,
      `89%`,
      `$2.15`,
      `26.38%`,
      166.2,
    ],
    [
      2,
      `Gemini 3.8 Flash (High)`,
      `30.20%`,
      `18%`,
      `44%`,
      `$0.62*`,
      `10.50%`,
      70.4,
    ],
    [3, `GPT-6 Astra (None)`, `4.60%`, `0%`, `10%`, `$0.52`, `0.00%`, 48.5],
  ],
  archiveVersion = `1.0.6`,
  archiveTasks = 657,
  archiveBoard = [
    [1, `Gemini 4 Neon (XHigh)`, `56.32%`, `$1.69`],
    [2, `Gemini 3.8 Flash (High)`, `29.68%`, `$0.62*`],
    [3, `DeepSeek V4 Flash (Max)`, `18.11%`, `$0.04‡`],
    [4, `Claude Opus 5.5 (default fallbacks, Max)§`, `12.02%`, `$0.10`],
    [5, `Gemma 4 31B (Max)`, `1.7%`, `$0.09†`],
  ];
const marker = `*`;
const v15Footnote = `Cost / task reflects cached API list pricing. *Promotional pricing; ranked at standard list price. Unannounced early-access models are withheld until public release.`;
const archiveFootnote = `Default fallbacks route refused steps to the provider's fallback model. *Promotional Gemini pricing; ranked at list price.`;
const archiveMarks = `‡DeepSeek V4 Flash at Fireworks rates ($0.04 cached). †Dedicated-deployment pricing. §Initial launch-version Opus 5.5 results.`;
export {
  archiveBoard,
  archiveFootnote,
  archiveMarks,
  archiveTasks,
  archiveVersion,
  marker,
  officialMetric,
  v15Board,
  v15Domains,
  v15Footnote,
  v15Tasks,
  v15Trials,
  v15Version,
};
