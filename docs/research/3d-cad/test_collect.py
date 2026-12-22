import json
import unittest

import collect


class ResearchChecks(unittest.TestCase):
    def test_aa_cross_check_by_id(self):
        model = dict(id="a", slug="m", name="M", effort="$undefined", score=1234)
        elo = dict(id="a", displayName="M", elo=1234, lower95ci=1200, upper95ci=1250)

        def extract():
            table = "<tr><td>1</td><td>1-2</td><td>M</td><td>1234±10</td></tr>"
            return collect.aa("AA-3D v2: Stirrup " + table + json.dumps(
                dict(initialModels=[model], title="AA-3D v2 Leaderboard", models=[elo]),
                separators=(",", ":")))

        self.assertIsNone(extract()["rows"][0]["effort"])
        elo["elo"] += 1
        with self.assertRaises(ValueError):
            extract()

    def test_arena_partial(self):
        page = collect.URLS["arena"] + """
2026-12-20T00:00:00Z
# Code Arena | WebDev
Dec 19, 2026
30 votes
3 models
🧊3D
Model Ranking
1. 1[M (Max)]
On the frontier Score$/task
1. [M (High)]1,200$0.50"""
        first, second = collect.arena(page)["rows"]
        self.assertIsNone(first["arenaScore"])
        self.assertIsNone(second["rank"])
        self.assertEqual(second["arenaScore"], 1200)
        with self.assertRaises(ValueError):
            collect.arena(page.replace("🧊3D", "Overall"))

    def test_harness_and_vendor(self):
        row = ('<tr><td>1</td><td><b>Claude Opus X (max)</b><small>credit</small></td>'
               '{}<td>{}</td><td>—</td><td>$1</td></tr></table>')
        groups = collect.cad(
            'BenchCAD 2.1 Core data-lb21="harness"><tr></tr>' + row.format("", "≈0.5") +
            'data-lb21="own"><tr></tr>' + row.format("<td>Claude Code</td>", "0.625")
        )["byHarness"]
        self.assertEqual(groups["Standard 2.1"][0]["scoreRaw"], "≈0.5")
        page = ('<time dateTime="2026-01-01"><table><thead><th>Opus X</th><th>B</th></thead>'
                '<tr><th>BenchCAD 2.1 (with tools)</th><td>62.5%</td><td>–</td></tr></table>')
        groups["Codex"] = []
        self.assertIsNone(collect.vendor(page, groups)["percentRaw"]["B"])
        with self.assertRaises(ValueError):
            collect.vendor(page.replace("62.5%", "50%"), groups)


if __name__ == "__main__":
    unittest.main()
