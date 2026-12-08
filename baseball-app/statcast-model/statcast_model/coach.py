"""Studio teaching decision.

The order matches the web studio. A later rule does not override an
earlier one. Cuts here are teaching lines. They are not Savant leaderboard
cut lines, except where the name says the number came from the glossary.
"""

from __future__ import annotations

from dataclasses import dataclass

from .pipeline import is_barrel, is_blast, is_fast_swing, is_hard_hit, is_sweet_spot, summarize_contact


@dataclass(frozen=True)
class Chart:
    position: str = "hitter"
    age_band: str = "hs"
    pain: float = 0
    days_to_game: int | None = None
    question: str = ""
    o_swing: float | None = None
    z_whiff: float | None = None
    whiff: float | None = None
    squared_contact: float | None = None
    bat_speed: float | None = None
    gb: float | None = None
    avg_la: float | None = None
    pop_2b: float | None = None
    sprint_fps: float | None = None
    k_pct: float | None = None
    balls: tuple[tuple[float, float], ...] = ()
    swings: tuple[tuple[float, float | None], ...] = ()


@dataclass(frozen=True)
class Decision:
    deficit: str
    station: str
    med_ball: str
    why: str
    source: str


def _asks_power(question: str) -> bool:
    return any(word in question.lower() for word in ("power", "medicine", "med ball", "藥球", "爆發", "力量"))


def _pitching(chart: Chart) -> bool:
    if chart.position == "pitcher":
        return True
    return chart.position == "two-way" and any(word in chart.question.lower() for word in ("pitch", "mound", "bullpen", "投"))


def _hits(position: str) -> bool:
    return position in {"hitter", "two-way", "catcher"}


def decide(chart: Chart) -> Decision:
    if chart.pain >= 5:
        return Decision("pain", "Stop", "none", "Pain is 5 or more. The session stops.", "studio: pain before every metric")
    if chart.pain >= 3:
        return Decision("recovery", "Downshift", "none", "Pain is 3 or 4. No medicine ball.", "studio: pain before every metric")
    if chart.days_to_game == 0:
        return Decision("pregame", "Activation only", "none", "Game today. No new power.", "studio: game day")
    if _pitching(chart) and chart.days_to_game == 1:
        return Decision("eve", "Easy catch", "none", "Pitcher, game tomorrow. Easy catch only.", "studio: mound eve")

    if _pitching(chart):
        if _asks_power(chart.question):
            return Decision(
                "pitcher-power",
                "Pivot picks and downward strikes",
                "light",
                "A pitcher who asks for power does not get a hitter's scoop toss.",
                "studio",
            )
        return Decision("maintain", "Short skill day", "none", "No leak in the chart that outranks a normal day.", "studio")

    if chart.position == "runner":
        if chart.sprint_fps is not None and chart.sprint_fps >= 27.5:
            return Decision("maintain", "Short skill day", "none", "Sprint speed is at the studio line.", "studio line 27.5 ft/s, not a Savant cut")
        return Decision("speed", "First 10 yards", "none", "Train the start, not poles.", "studio line 27.5 ft/s")

    if _hits(chart.position) and chart.o_swing is not None and chart.o_swing >= 28:
        return Decision("decision", "Takes", "none", "Chase rate is at or over 28. No medicine ball.", "studio line 28%")

    contact = (
        (chart.z_whiff is not None and chart.z_whiff >= 18)
        or (chart.whiff is not None and chart.whiff >= 25 and chart.position != "pitcher")
        or (chart.squared_contact is not None and chart.squared_contact < 30)
    )
    if _hits(chart.position) and contact:
        return Decision("contact", "Contact before speed", "none", "The bat is missing the ball it should hit. No medicine ball.", "studio")

    flat = (chart.gb is not None and chart.gb >= 55) or (chart.avg_la is not None and chart.avg_la < 8)
    if _hits(chart.position) and flat:
        return Decision("attack", "Line drives", "none", "The ball is on the ground. Bat speed waits.", "studio")

    contact_ok = (
        (chart.squared_contact is None or chart.squared_contact >= 30)
        and (chart.z_whiff is None or chart.z_whiff < 18)
        and (chart.whiff is None or chart.whiff < 25)
    )
    if _hits(chart.position) and chart.bat_speed is not None and chart.bat_speed < 71 and contact_ok:
        return Decision(
            "power",
            "Rotational scoop toss, then 8 game-bat swings",
            "dosed",
            "Bat speed is under the studio's 71 mph teaching line, and contact is not the leak. Statcast's fast-swing cut is 75, which is a different number.",
            "studio line 71 mph; Statcast fast swing is 75",
        )

    if chart.position in {"catcher", "two-way"} and chart.pop_2b is not None and chart.pop_2b >= 1.98:
        return Decision("pop", "Exchange and feet", "none", "Pop time is slow. Exchange and feet before arm strength.", "studio line 1.98 s")
    hit_metric = any(
        value is not None
        for value in (chart.bat_speed, chart.o_swing, chart.z_whiff, chart.whiff, chart.squared_contact, chart.gb, chart.avg_la)
    )
    if chart.position == "catcher" and chart.pop_2b is None and not hit_metric:
        return Decision("pop", "Exchange and feet", "none", "No hit chart, so the catcher station is the pop-time work.", "studio")
    if chart.sprint_fps is not None and chart.sprint_fps < 27.5 and chart.position != "hitter":
        return Decision("speed", "First 10 yards", "none", "Sprint speed is under the studio line.", "studio line 27.5 ft/s")
    if _hits(chart.position) and chart.k_pct is not None and chart.k_pct >= 27 and chart.o_swing is None and chart.z_whiff is None:
        return Decision("need-split", "Need the split", "none", "Strikeouts are high, but chase and in-zone whiff are missing.", "studio")
    return Decision("maintain", "Short skill day", "none", "Nothing in the order outranks a normal day.", "studio")


def ball_lines(chart: Chart) -> list[str]:
    lines: list[str] = []
    for index, (ev, la) in enumerate(chart.balls, start=1):
        tags = []
        if is_hard_hit(ev):
            tags.append("hard-hit")
        else:
            tags.append("not hard-hit")
        if is_sweet_spot(la):
            tags.append("sweet-spot")
        else:
            tags.append("not sweet-spot")
        tags.append("barrel" if is_barrel(ev, la) else "not a barrel")
        lines.append(f"Ball {index}: {ev:g} mph, {la:g}° — {', '.join(tags)}.")
    for index, (speed, pct) in enumerate(chart.swings, start=1):
        if pct is None:
            fast = "fast swing" if is_fast_swing(speed) else "under the 75 mph fast-swing cut"
            lines.append(f"Swing {index}: bat {speed:g} mph, {fast}. Squared-up was not provided, so blast is not called.")
            continue
        blast = "blast" if is_blast(speed, pct) else "not a blast"
        fast = "fast swing" if is_fast_swing(speed) else "under the 75 mph fast-swing cut"
        lines.append(f"Swing {index}: bat {speed:g} mph, squared-up {pct:g} — {fast}, {blast}.")
    return lines


def report(chart: Chart) -> str:
    decision = decide(chart)
    summary = summarize_contact(list(chart.balls), list(chart.swings))
    rows = [
        f"Station: {decision.station}",
        f"Deficit: {decision.deficit}",
        f"Medicine ball: {decision.med_ball}",
        f"Why: {decision.why}",
        f"Rule source: {decision.source}",
    ]
    derived = []
    for key in ("barrel_rate", "hard_hit_rate", "sweet_spot_rate", "bat_speed_avg", "squared_up_rate", "blast_rate"):
        value = summary[key]
        if value is None:
            continue
        derived.append(f"{key} {value:.1f}")
    if derived:
        rows.append("Derived from the balls and swings you passed: " + "; ".join(derived) + ".")
        rows.append("Sweet-spot is 8–32°. A barrel also needs the exit-velocity window. Those two are not the same word.")
    rows.extend(ball_lines(chart))
    rows.append("This did not call a language-model API. It will not invent exit velocity from a video.")
    return "\n".join(rows)
