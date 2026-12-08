"""Read a chart JSON from disk, or run the built-in demo. No API key."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from .coach import Chart, report

DEMO = {
    "position": "hitter",
    "age_band": "hs",
    "pain": 0,
    "days_to_game": 3,
    "question": "power",
    "rates": {
        "o_swing": 22,
        "z_whiff": 14,
        "whiff": 20,
        "squared_contact": 36,
        "bat_speed": 68,
        "gb": 41,
        "avg_la": 12,
        "sprint_fps": 27.8,
        "k_pct": 19,
    },
    "batted_balls": [
        {"exit_velocity": 99, "launch_angle": 28},
        {"exit_velocity": 100, "launch_angle": 20},
        {"exit_velocity": 97, "launch_angle": 28},
    ],
    "swings": [
        {"bat_speed": 80, "squared_up_pct": 90},
        {"bat_speed": 80, "squared_up_pct": 80},
        {"bat_speed": 68, "squared_up_pct": 95},
    ],
}


def chart_from(data: dict) -> Chart:
    rates = data.get("rates") or {}
    balls = tuple((float(b["exit_velocity"]), float(b["launch_angle"])) for b in data.get("batted_balls") or [])
    swings = []
    for swing in data.get("swings") or []:
        pct = swing.get("squared_up_pct")
        swings.append((float(swing["bat_speed"]), None if pct is None else float(pct)))
    days = data.get("days_to_game")
    return Chart(
        position=str(data.get("position") or "hitter"),
        age_band=str(data.get("age_band") or "hs"),
        pain=float(data.get("pain") or 0),
        days_to_game=None if days is None else int(days),
        question=str(data.get("question") or ""),
        o_swing=_opt(rates, "o_swing"),
        z_whiff=_opt(rates, "z_whiff"),
        whiff=_opt(rates, "whiff"),
        squared_contact=_opt(rates, "squared_contact"),
        bat_speed=_opt(rates, "bat_speed"),
        gb=_opt(rates, "gb"),
        avg_la=_opt(rates, "avg_la"),
        pop_2b=_opt(rates, "pop_2b"),
        sprint_fps=_opt(rates, "sprint_fps"),
        k_pct=_opt(rates, "k_pct"),
        balls=balls,
        swings=tuple(swings),
    )


def _opt(rates: dict, key: str) -> float | None:
    value = rates.get(key)
    if value is None:
        return None
    return float(value)


def main(argv: list[str] | None = None) -> None:
    args = list(sys.argv[1:] if argv is None else argv)
    if not args or args == ["--demo"]:
        print(report(chart_from(DEMO)))
        return
    path = Path(args[0])
    print(report(chart_from(json.loads(path.read_text()))))


if __name__ == "__main__":
    main()
