"""Public Statcast cuts.

These functions classify a chart the way the published definitions do.
They do not estimate expected batting average, and they do not invent
a max-exit-velocity formula MLB has not published as a closed form.
"""

from __future__ import annotations

HARD_HIT_MPH = 95.0
BARREL_FLOOR_MPH = 98.0
BARREL_CAP_MPH = 116.0
SWEET_SPOT_LOW = 8.0
SWEET_SPOT_HIGH = 32.0
FAST_SWING_MPH = 75.0
SQUARED_UP_FLOOR = 80.0
BLAST_SUM = 164.0


def barrel_window(exit_velocity: float) -> tuple[float, float] | None:
    """Inclusive launch-angle window, or None below 98 mph.

    Published points, from the MLB barrel glossary:
    98 mph is 26–30, 99 mph is 25–31, 100 mph is 24–33, and 116 mph
    and above is 8–50. Whole mph uses the floor. From 100 to 115 the
    lower edge drops one degree per mph and the upper edge rises one.
    The extra upper degree that lands on 50 is applied at 116, which is
    the next published point. 101–115 are that interpolation, not a
    row MLB printed one by one.
    """
    if exit_velocity < BARREL_FLOOR_MPH:
        return None
    if exit_velocity >= BARREL_CAP_MPH:
        return (8.0, 50.0)
    mph = int(exit_velocity)
    if mph <= 98:
        return (26.0, 30.0)
    if mph == 99:
        return (25.0, 31.0)
    steps = mph - 100
    return (24.0 - steps, 33.0 + steps)


def is_barrel(exit_velocity: float, launch_angle: float) -> bool:
    window = barrel_window(exit_velocity)
    if window is None:
        return False
    low, high = window
    return low <= launch_angle <= high


def is_hard_hit(exit_velocity: float) -> bool:
    return exit_velocity >= HARD_HIT_MPH


def is_sweet_spot(launch_angle: float) -> bool:
    return SWEET_SPOT_LOW <= launch_angle <= SWEET_SPOT_HIGH


def is_fast_swing(bat_speed: float) -> bool:
    """75 mph is the reported Statcast fast-swing cut, not the studio's 71."""
    return bat_speed >= FAST_SWING_MPH


def squared_up_percent(value: float) -> float:
    """Accept 0–1 or 0–100 and return the 0–100 scale."""
    if value < 0:
        raise ValueError("squared-up cannot be negative")
    if value <= 1:
        return value * 100.0
    if value <= 100:
        return value
    raise ValueError("squared-up must be a fraction or a percent")


def is_squared_up(percent: float) -> bool:
    """True at or above 80 on the 0–100 scale.

    MLB's 80 percent rule compares real exit velocity with a modeled
    maximum. This package does not rebuild that maximum. Pass the
    percent you already have, or leave it out.
    """
    return squared_up_percent(percent) >= SQUARED_UP_FLOOR


def is_blast(bat_speed: float, percent: float) -> bool:
    """Glossary rule: percent-squared-up + bat speed >= 164.

    80 mph at 90 percent is 170, which is a blast. 80 at 80 percent is
    160, which is not, even though 80 percent still counts as squared up.
    """
    return squared_up_percent(percent) + bat_speed >= BLAST_SUM


def average_bat_speed(speeds: list[float]) -> float | None:
    """Mean of the fastest 90 percent, matching the published average.

    One swing is kept. Ten swings keep the nine fastest.
    """
    if not speeds:
        return None
    ordered = sorted(speeds, reverse=True)
    keep = max(1, -(-(len(ordered) * 9) // 10))
    chosen = ordered[:keep]
    return sum(chosen) / len(chosen)


def rate(flags: list[bool]) -> float | None:
    if not flags:
        return None
    return 100.0 * sum(1 for flag in flags if flag) / len(flags)


def summarize_contact(
    balls: list[tuple[float, float]],
    swings: list[tuple[float, float | None]] | None = None,
) -> dict[str, float | None]:
    """balls are (exit velocity, launch angle). swings are (bat speed, squared-up or None)."""
    barrels = [is_barrel(ev, la) for ev, la in balls]
    hard = [is_hard_hit(ev) for ev, _la in balls]
    sweet = [is_sweet_spot(la) for _ev, la in balls]
    speeds = [speed for speed, _pct in (swings or [])]
    blast_flags: list[bool] = []
    square_flags: list[bool] = []
    for speed, pct in swings or []:
        if pct is None:
            continue
        square_flags.append(is_squared_up(pct))
        blast_flags.append(is_blast(speed, pct))
    return {
        "batted_balls": float(len(balls)),
        "barrel_rate": rate(barrels),
        "hard_hit_rate": rate(hard),
        "sweet_spot_rate": rate(sweet),
        "bat_speed_avg": average_bat_speed(speeds),
        "squared_up_rate": rate(square_flags),
        "blast_rate": rate(blast_flags),
    }
