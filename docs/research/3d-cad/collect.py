"""Research only. Print JSON after validating all four source extracts."""
import argparse
import hashlib
import html
import json
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path

URLS = {
    "aa": "https://artificialanalysis.ai/evaluations/aa-3d/",
    "cad": "https://benchcad.com/leaderboard",
    "vendor": "https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6",
    "arena": "https://arena.ai/leaderboard/code/3d",
}


def check(ok, message):
    if not ok:
        raise ValueError(message)


def cells(row, tag):
    return [html.unescape(re.sub("<[^>]+>", "", c)).strip()
            for c in re.findall(fr"<{tag}\b[^>]*>(.*?)</{tag}>", row, re.S)]


def aa(page):
    check("AA-3D v2:" in page and "Stirrup" in page, "AA method")
    data = page.replace(r'\"', '"')
    models = json.JSONDecoder().raw_decode(data.split('"initialModels":')[1])[0]
    board = data.split('"AA-3D v2 Leaderboard"')[1].split('"models":')[1]
    elo = json.JSONDecoder().raw_decode(board)[0]
    check(len(models) == len(elo) == len({m["id"] for m in models}) > 0, "AA count")
    rendered = {}
    for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", page, re.S):
        values = cells(row, "td")
        if values:
            rank, span, name, score = values
            rendered[name] = (int(rank), span, score)
    check(len(rendered) == len(models), "AA rendered count")
    rows = []
    for m in models:
        rank, span, score = rendered[m["name"]]
        check(int(re.match(r"\d+", score)[0]) == round(m["score"]), "AA displayed Elo")
        e, = [x for x in elo if x["id"] == m["id"]]
        check(m["score"] == e["elo"] and m["name"] == e["displayName"], "AA score")
        check(isinstance(m["effort"], dict) or m["effort"] in (None, "$undefined"), "AA effort")
        rows.append(dict(model=m["name"], rank=rank, rankRange=span, id=m["id"], slug=m["slug"],
                         effort=m["effort"]["slug"] if isinstance(m["effort"], dict) else None, elo=e["elo"],
                         lower95=e["lower95ci"], upper95=e["upper95ci"]))
    return dict(version="AA-3D v2", harness="Stirrup", rows=sorted(rows, key=lambda x: x["rank"]))


def cad(page):
    check("BenchCAD 2.1 Core" in page, "CAD version")
    groups = {}
    for key in ("harness", "own"):
        table = page.split(f'data-lb21="{key}"')[1].split("</table>")[0]
        cells_raw = re.findall(r"<tr\b[^>]*>(.*?)</tr>", table, re.S)[1:]
        check(cells_raw, "empty CAD")
        for idx, row in enumerate(cells_raw, 1):
            rank, _, *tool, score, ci, cost = cells(row, "td")
            name, = cells(row.split("</td>")[1], "b")
            note, = cells(row, "small")
            tool_name, = tool if key == "own" else ["Standard 2.1"]
            check(int(rank) == idx and 0 <= float(score.removeprefix("≈")) <= 1, name)
            effort = re.search(r"\((max|xhigh|high|medium|low)\)$", name)
            if "2.0 scorer" in note:
                tool_name += " / 2.0 scorer"
            groups.setdefault(tool_name, []).append(dict(
                model=name, effort=effort[1] if effort else None, boardRank=idx,
                scoreRaw=score, plusMinus95=None if ci == "—" else ci,
                costPerCaseRaw=cost, credit=note))
    return dict(version="BenchCAD 2.1 Core", byHarness=groups)


def vendor(page, groups):
    results = {}
    for table in re.findall(r"<table\b[^>]*>(.*?)</table>", page, re.S):
        header = cells(table.split("</thead>")[0], "th")
        for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", table, re.S):
            values = cells(row, "td")
            if "BenchCAD 2.1 (with tools)" not in row or not values:
                continue
            for name, value in zip(header, values, strict=True):
                val = None if value == "–" else value
                check(results.setdefault(name, val) == val, name)
                if val is not None:
                    model = ("Claude " if name.startswith(("Opus", "Sonnet", "Fable")) else "") + name
                    matches = [(tool, x) for tool in ("Claude Code", "Codex")
                               for x in groups[tool] if x["model"] == model + " (max)"]
                    (_, x), = matches
                    check(f'{float(x["scoreRaw"]):.1%}' == val, model)
    check(results and None in results.values(), "vendor table or missing-value marker changed")
    return dict(version="BenchCAD 2.1 (with tools)", published=re.search(
        r'<time dateTime="([0-9-]+)"', page)[1], percentRaw=results)


def arena(page):
    url, timestamp, title, date, votes, count, category, ranking, *lines = page.splitlines()
    check((url, title, category, ranking) == (URLS["arena"], "# Code Arena | WebDev",
          "🧊3D", "Model Ranking"), "Arena category")
    split = lines.index("On the frontier Score$/task")
    rows = {}

    def entry(name):
        effort = re.search(r"\(([^()]+)\)$", name)
        return rows.setdefault(name, dict(model=name, effort=effort[1] if effort else None,
                                          rank=None, arenaScore=None, costPerTaskRaw=None))

    for i, line in enumerate(lines[:split], 1):
        match = re.fullmatch(r"(\d+)\. (\d+)\[(.+)\]", line)
        check(match and int(match[1]) == i, line)
        check(entry(match[3])["rank"] is None, "duplicate Arena ranking")
        entry(match[3])["rank"] = int(match[2])
    for line in lines[split+1:]:
        match = re.fullmatch(r"\d+\. \[(.+)\]([\d,]+)(\$[\d.]+)", line)
        check(match, line)
        check(entry(match[1])["arenaScore"] is None, "duplicate Arena score")
        entry(match[1]).update(arenaScore=int(match[2].replace(",", "")), costPerTaskRaw=match[3])
    check(split and len(lines) > split+1, "Arena incomplete")
    return dict(version=None, category="Code Arena WebDev / 3D", harness=None,
                asOf=date, votes=votes, models=count, partial=True, rows=list(rows.values()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch", action="store_true", help="download into a new directory")
    parser.add_argument("--arena", type=Path, default=Path(__file__).with_name("arena.txt"))
    args = parser.parse_args()
    if args.fetch:
        args.cache.mkdir(parents=True, exist_ok=False)
    output = {}
    for key, url in URLS.items():
        path = args.arena if key == "arena" else args.cache / key
        if args.fetch and key != "arena":
            subprocess.run(["curl", "-fsSL", "--proto", "=https", "--compressed", "--max-time",
                            "60", url, "-o", str(path)], check=True)
        raw = path.read_bytes()
        page = raw.decode()
        stamp = datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).strftime("%FT%TZ")
        if key == "arena":
            stamp = page.splitlines()[1]
            datetime.strptime(stamp, "%Y-%m-%dT%H:%M:%SZ")
        data = (vendor(page, output["cad"]["byHarness"]) if key == "vendor"
                else {"aa": aa, "cad": cad, "arena": arena}[key](page))
        output[key] = dict(url=url, retrievedUTC=stamp, inputSha256=hashlib.sha256(raw).hexdigest(),
                           provisional=None, **data)
    print(json.dumps(output, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
