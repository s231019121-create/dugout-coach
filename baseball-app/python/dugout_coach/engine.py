"""Rule engine shared by the GitHub app and the Colab notebook.

The session card is computed here. A language model is not allowed to invent
loads, and this package does not download one.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
METRICS = json.loads((ROOT / "metrics.json").read_text(encoding="utf-8"))
QUIZ = json.loads((ROOT / "quiz.json").read_text(encoding="utf-8"))
BY_ID = {item["id"]: item for item in METRICS}

PERCENT = {
    "k-pct", "bb-pct", "sb-pct", "fast-swing", "blasts-contact", "blasts-swing",
    "squared-contact", "squared-swing", "ideal-attack", "sweet-spot", "barrel-pct",
    "solid-contact", "hard-hit", "z-swing", "z-whiff", "o-swing", "o-contact",
    "meatball", "meatball-swing", "zone-pct", "in-zone-contact", "edge", "whiff",
    "swing-pct", "gb", "fb", "ld", "popup", "k-pct-pitch", "bb-pct-pitch",
}

PATTERNS = [
    ("max-ev", re.compile(r"(?:max(?:imum)?\s*ev|peak\s*ev|最大初速)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)", re.I)),
    ("avg-ev", re.compile(r"(?:avg\.?\s*ev|exit\s*velo(?:city)?|初速|擊球初速)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)", re.I)),
    ("bat-speed", re.compile(r"(?:bat\s*speed|揮棒速|棒速)\s*(?:is|was|:|=|of)?\s*(\d+(?:\.\d+)?)", re.I)),
    ("z-whiff", re.compile(r"(?:z[-\s]?whiff\s*%?|好球帶揮空(?:率)?)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?", re.I)),
    ("whiff", re.compile(r"(?:whiff\s*%?|揮空率|揮空)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?", re.I)),
    ("o-swing", re.compile(r"(?:o[-\s]?swing\s*%?|chase\s*%?|chase\s*rate|追打率|追打|出棒追)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?", re.I)),
    ("squared-contact", re.compile(r"(?:squared[-\s]?up(?:\s*/\s*contact)?|squared)\s*%?\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?", re.I)),
    ("hard-hit", re.compile(r"(?:hard[-\s]?hit\s*%?|強擊球率)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?", re.I)),
    ("avg-la", re.compile(r"(?:avg\.?\s*la|launch\s*angle|仰角|發射角)\s*(?:is|was|:|=)?\s*(-?\d+(?:\.\d+)?)", re.I)),
    ("gb", re.compile(r"(?:gb\s*%?|ground\s*ball\s*%?|滾地球率|滾地球)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?", re.I)),
    ("pop-2b", re.compile(r"(?:pop\s*time(?:\s*(?:2b|to\s*2nd))?|傳二壘(?:時間)?)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)", re.I)),
    ("sprint", re.compile(r"(?:sprint\s*speed|跑速)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)", re.I)),
    ("ivb", re.compile(r"(?:ivb|induced\s*vertical\s*break|誘導垂直(?:位移)?)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)", re.I)),
    ("exchange", re.compile(r"(?:exchange|換手(?:時間)?)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)", re.I)),
    ("k-pct", re.compile(r"(?:k\s*%|k\s*rate|strikeout\s*rate|三振率)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?", re.I)),
    ("sweet-spot", re.compile(r"(?:sweet[-\s]?spot\s*%?|甜區)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?", re.I)),
    ("barrel-pct", re.compile(r"(?:barrel\s*%|barrel\s*rate|出色擊球率)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?", re.I)),
]


def _scale(metric_id: str, value: float) -> float:
    if metric_id in PERCENT and 0 < value <= 1:
        return round(value * 1000) / 10
    return value


def parse_chart(text: str) -> dict[str, float]:
    found = []
    for metric_id, pattern in PATTERNS:
        for match in pattern.finditer(text or ""):
            value = float(match.group(1))
            at = match.start()
            if metric_id == "whiff" and re.search(r"z[-\s]?$", text[max(0, at - 3):at], re.I):
                continue
            found.append((at, metric_id, _scale(metric_id, value)))
    found.sort()
    return {metric_id: value for _, metric_id, value in found}


def search_metrics(query: str) -> list[dict]:
    needle = (query or "").strip().lower()
    if not needle:
        return list(METRICS)
    hits = []
    for metric in METRICS:
        hay = "\n".join([
            metric["id"], metric["name"], metric["zh"], metric["about"], metric["band"],
            metric["category"], *metric.get("aliases", []),
        ]).lower()
        if needle in hay:
            hits.append(metric)
    return hits


def _val(readings: list[dict], metric_id: str):
    for reading in readings:
        if reading["id"] == metric_id:
            return reading["value"]
    return None


def _asks_power(question: str) -> bool:
    return bool(re.search(r"power|medicine|med ball|藥球|爆發|力量", question or "", re.I))


def _pitching_today(profile: dict, question: str) -> bool:
    if profile["position"] == "pitcher":
        return True
    return profile["position"] == "two-way" and bool(re.search(r"pitch|mound|bullpen|投", question or "", re.I))


def _hits(position: str) -> bool:
    return position in {"hitter", "two-way", "catcher"}


def skill_deficit(profile: dict, readings: list[dict], question: str) -> str:
    chase, z_whiff, whiff = _val(readings, "o-swing"), _val(readings, "z-whiff"), _val(readings, "whiff")
    squared, bat = _val(readings, "squared-contact"), _val(readings, "bat-speed")
    gb, launch, pop = _val(readings, "gb"), _val(readings, "avg-la"), _val(readings, "pop-2b")
    sprint, k_pct = _val(readings, "sprint"), _val(readings, "k-pct")
    has_hit = any(item is not None for item in (bat, chase, z_whiff, whiff, squared, gb, launch))
    if _pitching_today(profile, question):
        return "pitcher-power" if _asks_power(question) else "maintain"
    if profile["position"] == "runner":
        return "maintain" if sprint is not None and sprint >= 27.5 else "speed"
    if _hits(profile["position"]) and chase is not None and chase >= 28:
        return "decision"
    contact = (z_whiff is not None and z_whiff >= 18) or (whiff is not None and whiff >= 25) or (squared is not None and squared < 30)
    if _hits(profile["position"]) and contact:
        return "contact"
    if _hits(profile["position"]) and ((gb is not None and gb >= 55) or (launch is not None and launch < 8)):
        return "attack"
    contact_ok = (squared is None or squared >= 30) and (z_whiff is None or z_whiff < 18) and (whiff is None or whiff < 25)
    if _hits(profile["position"]) and bat is not None and bat < 71 and contact_ok:
        return "power"
    if profile["position"] in {"catcher", "two-way"} and pop is not None and pop >= 1.98:
        return "pop"
    if profile["position"] == "catcher" and pop is None and not has_hit:
        return "pop"
    if sprint is not None and sprint < 27.5 and profile["position"] != "hitter":
        return "speed"
    if _hits(profile["position"]) and k_pct is not None and k_pct >= 27 and chase is None and z_whiff is None:
        return "need-split"
    return "maintain"


def _dose(age: str) -> tuple[str, str, str]:
    return {
        "youth": ("2 kg", "3 sets of 3 throws each side", "About 80 percent. Fast, not a grunt."),
        "hs": ("2–3 kg", "3 sets of 4 throws each side", "Leave one rep in the tank. About 90 percent."),
        "college": ("3 kg", "4 sets of 3 throws each side", "Leave one rep in the tank."),
        "pro": ("3–4 kg", "4 sets of 4 throws each side", "Leave one rep in the tank. Never a tired max."),
    }[age]


def _power_lines(profile: dict) -> list[str]:
    ball, work, intent = _dose(profile["age_band"])
    return [
        f"Rotational scoop toss, {ball}, {work}.",
        f"{intent} Full rest, about 20 to 30 seconds.",
        "Chest and hip finish together. The ball goes to the wall, not the sky.",
        "Stop the set if the front knee caves, the head yanks off the line, or the low back does the throw.",
    ]


def _after(kind: str, threw: bool) -> list[str]:
    mobility = {
        "arm": "Shoulder external and internal rotation, easy, only through a pain-free range.",
        "run": "Easy hip flexor and calf. Do not force a stretch.",
        "calm": "Five minutes of easy breathing. Do not stretch into the sore spot.",
        "hit": "Mid-back openers and an easy hip flexor, five breaths a side. Do not stretch into pain.",
    }[kind]
    lines = ["Three to five easy minutes. Walk, or soft catch if the arm is calm.", mobility]
    if threw:
        lines.append("Forearm eccentrics: 3 sets of 8 slow wrist extensions.")
    lines.append("If the day was hard, the next meal has some protein, some carbohydrate, and water.")
    lines.append("Log three numbers before you leave: effort 1–10, pain 0–10, and the one cue you used.")
    return lines


def _health(profile: dict) -> list[str]:
    lines = [
        "If pain changes the way you move, stop. This studio does not diagnose, and it does not tell you to push through.",
        "Teaching bands are not a verdict on you. They only pick today's station.",
        "Do not put a medicine-ball power day on top of a mound day.",
    ]
    if profile["age_band"] in {"youth", "hs"}:
        lines.append("School age: light ball, fast reps. No heavy-ball programs and no daily max-intent throwing.")
    return lines


def _blocks(deficit: str, profile: dict, short: bool) -> list[dict]:
    cut = "Game tomorrow, so cut this in half and add no new cue." if short else None

    def note(title: str, lines: list[str]) -> dict:
        return {"title": title, "lines": ([cut] if cut else []) + lines}

    if deficit == "power":
        return [
            {"title": "Prep", "lines": ["Hip circles, mid-back openers, scap push-ups.", "Four easy step-behind throws at half speed if the shoulder is quiet."]},
            {"title": "Power", "lines": _power_lines(profile)},
            {"title": "Transfer", "lines": ["Right after the last throw: 8 swings with the game bat.", "Intent, not a home-run show. Then put the bat down."]},
            {"title": "Skill", "lines": ["Ten swings at the contact depth you actually miss. One cue only."]},
        ]
    if deficit == "decision":
        return [note("Decision", ["No medicine ball. Chase is not a strength problem.", "Call ball or strike before you swing. A wrong call is a miss even if you hit it.", "Ten takes just off the plate, then eight swings only in the zone."])]
    if deficit == "contact":
        return [note("Contact", ["No medicine ball. We do not speed up a swing that is not squaring it up.", "Tee at three depths, six swings each. Grade the sound, not a radar.", "Eight game-bat swings at the best depth, then stop."])]
    if deficit == "attack":
        return [note("Line drives", ["High tee, belt to chest. A line drive, about 10 to 25 degrees, not a bigger uppercut.", "If bat speed is also low, it waits."])]
    if deficit == "pop":
        return [{"title": "Exchange", "lines": ["No distance throws until the exchange is clean.", "Glove to ear, 3 sets of 6, dry, then into a net from the knees.", "Ten throws at about 80 percent. Time the exchange. Ignore the radar."]}]
    if deficit == "speed":
        return [{"title": "First 10 yards", "lines": ["Starts of 10 yards with full rest. Stay tall.", "No flying sprint if anything hurts or the game is tomorrow."]}]
    if deficit == "pitcher-power":
        return [{"title": "Direction, not a hitter toss", "lines": ["This is not a hitter scoop toss.", "Pivot picks, 3 sets of 4, light.", "Downward strikes into a wall, 3 sets of 3. Stop if the front side flies open.", "Easy catch after. No pen on top of this."]}]
    if deficit == "need-split":
        return [note("Do not guess", ["Strikeout rate is high and I cannot see chase versus miss-in-zone.", "Short decision station only. No medicine ball."])]
    if profile["position"] == "pitcher":
        return [{"title": "Easy day", "lines": ["Catch play. One mechanic focus, 15 throws at 80 percent.", "No hitter medicine-ball menu."]}]
    if profile["position"] == "runner":
        return [{"title": "Touch of speed", "lines": ["Four easy 10-yard starts. Full rest."]}]
    if profile["position"] == "catcher":
        return [{"title": "Short exchange", "lines": ["3 sets of 5 easy exchanges. No max throws."]}]
    return [note("Short skill", ["Twenty swings or fewer, one tee point, one cue.", "No full medicine-ball day."])]


WHY = {
    "pain": "Pain is high enough that training this pattern is the wrong decision.",
    "recovery": "Pain is already a 3 or more. Today is a downshift.",
    "pregame": "It is a game day. We activate. We do not install a new pattern.",
    "eve": "The game is tomorrow. A pitcher does not add a power day or a pen on top of that.",
    "decision": "The leak is chase. More rotational power will not make you take a ball.",
    "contact": "Contact quality is the leak. Speed comes after the ball is squared up more often.",
    "attack": "The ball is leaving on the ground or too flat. We build the line drive before we build speed.",
    "power": "Bat speed is under the average band and contact is not the limiter. This is the rare day a medicine ball belongs.",
    "pop": "Pop time is a feet-and-exchange problem before it is an arm-strength problem.",
    "speed": "Sprint speed moves from the first 10 yards, not from running poles tired.",
    "pitcher-power": "You asked for power as a pitcher. You get deceleration and direction, not a hitter's rotational toss.",
    "maintain": "Nothing you entered is a clear leak, or I do not have the number that would name one. Today stays short.",
    "need-split": "A high strikeout rate without chase and in-zone whiff would be a guess. I will not guess.",
}

ZH = {
    "pain": "痛已經影響動作，今日唔好練呢個pattern。同教練或者治療師講。",
    "recovery": "痛楚唔低，今日只可以減量。藥球同極速都唔好做。",
    "pregame": "比賽日只做啟動。藥球同新動作留待之後。",
    "eve": "聽日要投，今日只輕接。唔好加打者式藥球。",
    "decision": "今日唔係藥球問題。出棒追壞球，就要先叫到好球先打。",
    "contact": "今日練擊球點，唔加藥球。未打實之前唔好先加快。",
    "attack": "今日要平飛，唔好刻意加大上揮。",
    "power": "今日先藥球，做完立刻用比賽棒打八下，然後停。膝頭內扣或者下背發力就停。",
    "pop": "傳二壘先練換手同腳，唔好先鬥臂力。",
    "speed": "先練頭十碼起步同姿勢。",
    "pitcher-power": "投手唔好用打者嗰套旋轉藥球。今日只做方向同減速。",
    "maintain": "今日短技術就夠。",
    "need-split": "三振率高，但未分到係追打定揮空。今日唔估。",
}

TITLES = {
    "decision": "Decision day — no medicine ball",
    "contact": "Contact day — no medicine ball",
    "attack": "Line-drive day",
    "power": "Power day, light ball, then the real bat",
    "pop": "Exchange before arm",
    "speed": "First-step day",
    "pitcher-power": "Pitcher power is direction and deceleration",
    "maintain": "Short skill day",
    "need-split": "I will not guess the station",
}


def _card(deficit: str, profile: dict, readings: list[dict], extra: str = "", blocks=None, held=None, med="none", after=None, tomorrow=""):
    bits = [f"{item['name']} {item['value']} — {item['note']}" for item in readings[:4]]
    why = " ".join(bits + [WHY[deficit] + extra]).strip()
    return {
        "deficit": deficit,
        "title": TITLES.get(deficit, deficit),
        "why": why,
        "blocks": blocks if blocks is not None else _blocks(deficit, profile, False),
        "after": after if after is not None else _after("hit", False),
        "health": _health(profile),
        "tomorrow": tomorrow,
        "held": held,
        "med_ball": med,
    }


def build_plan(profile: dict, readings: list[dict], question: str) -> dict:
    skill = skill_deficit(profile, readings, question)
    if profile["pain"] >= 5:
        card = _card("pain", profile, readings, blocks=[{"title": "Stop", "lines": ["Do not throw, swing, or sprint this pattern today.", "Tell a coach or a physio. A chart cannot clear you."]}], after=_after("calm", False), tomorrow="No this pattern until a person you trust has seen it.", med="none")
        card["title"] = "Do not train through this"
        return card
    if profile["pain"] >= 3:
        card = _card("recovery", profile, readings, blocks=[{"title": "Recovery", "lines": ["No medicine ball, no max swings, no pen.", "Stop if the pain climbs."]}], after=_after("calm", False), tomorrow="Easy or off.", med="none")
        card["title"] = "Downshift"
        return card
    if profile["days_to_game"] == 0:
        card = _card("pregame", profile, readings, extra=f" The training leak on file is {skill}. It waits.", blocks=[{"title": "Activation", "lines": ["Warm up, then stop while it still feels easy.", "No medicine ball."]}], after=_after("calm", False), tomorrow="You played. Tomorrow is easy or off.", med="none")
        card["title"] = "Game day — activation only"
        return card
    if _pitching_today(profile, question) and profile["days_to_game"] == 1:
        card = _card("eve", profile, readings, blocks=[{"title": "Stay ready", "lines": ["Easy catch. No medicine-ball power on top."]}], after=_after("arm", True), tomorrow="Game day. Activation only.", med="none")
        card["title"] = "Day before you pitch"
        return card
    if skill == "power" and profile["days_to_game"] == 1:
        card = _card("power", profile, readings, extra=" A power day is never the day before a game.", blocks=[{"title": "Today instead", "lines": ["Ten easy swings, one cue, then stop. No medicine ball."]}], after=_after("hit", False), tomorrow="Game day. Activation only.", held=["Not today."] + _power_lines(profile), med="none")
        card["title"] = "Power waits — game tomorrow"
        return card
    short = profile["days_to_game"] == 1 and skill != "pitcher-power"
    threw = skill in {"pop", "pitcher-power"} or (skill == "maintain" and profile["position"] in {"pitcher", "catcher"})
    kind = "run" if skill == "speed" else "arm" if skill in {"pop", "pitcher-power"} else "hit"
    med = "hitter" if skill == "power" else "pitcher" if skill == "pitcher-power" else "none"
    tomorrow = "No second power day. Easy skill or off." if skill in {"power", "pitcher-power"} else "You can repeat the skill shorter. Do not add a medicine-ball day on top."
    card = _card(skill, profile, readings, blocks=_blocks(skill, profile, short), after=_after(kind, threw), tomorrow=tomorrow, med=med)
    card["title"] = TITLES[skill]
    return card


def _describe(metric_id: str, value: float, position: str) -> tuple[str, str]:
    if metric_id == "bat-speed":
        if value >= 75: return "good", "In the fast-swing band, 75 mph and up."
        if value >= 71: return "info", "Around the teaching average, 71–74 mph."
        return "watch", "Under the average band. Check contact before you add power."
    if metric_id == "o-swing":
        if value < 25: return "good", "Chase is inside the elite teaching band."
        if value < 28: return "info", "Chase is near the band."
        return "watch", "Chase is the leak. Takes come before medicine balls."
    if metric_id == "z-whiff":
        return ("watch", "Missing in the zone.") if value >= 18 else ("good", "In-zone miss is acceptable.")
    if metric_id == "whiff":
        if position == "pitcher":
            return "info", "Pitcher whiff. Do not read it with a hitter cut line."
        return ("watch", "Whiff is high for a hitter.") if value >= 25 else ("info", "Whiff recorded.")
    if metric_id == "squared-contact":
        return ("watch", "Not squared up often enough.") if value < 30 else ("good", "Squared-up contact is acceptable or better.")
    if metric_id == "gb":
        return ("watch", "Ground-ball heavy.") if value >= 55 else ("info", "Ground-ball rate recorded.")
    if metric_id == "avg-la":
        return ("watch", "Flat launch.") if value < 8 else ("info", "Launch recorded.")
    if metric_id == "pop-2b":
        return ("watch", "Pop time is slow. Exchange before arm strength.") if value >= 1.98 else ("info", "Pop time recorded.")
    if metric_id == "ivb":
        return "info", "Do not chase 18 inches of ride from a slot that cannot produce it."
    metric = BY_ID.get(metric_id, {})
    return "info", metric.get("band", "Recorded.")


def readings_from(parts: list[tuple[str, str]], position: str) -> list[dict]:
    winner = {}
    for text, source in parts:
        for metric_id, value in parse_chart(text).items():
            metric = BY_ID.get(metric_id)
            if not metric:
                continue
            tag, note = _describe(metric_id, value, position)
            winner[metric_id] = {"id": metric_id, "name": metric["name"], "value": value, "unit": metric["unit"], "tag": tag, "note": note, "from": source}
    return list(winner.values())


def _wants_plan(question: str, count: int) -> bool:
    if count:
        return True
    return bool(re.search(r"plan|train|workout|drill|session|medicine|med ball|power|藥|how should i|how do i|what should i|練習|點練", question or "", re.I))


def build_reply(question: str, chart: str, use_chart: bool, profile: dict, history: list[dict] | None = None, film_cue: str | None = None) -> dict:
    history = history or []
    question = (question or "").strip()
    earlier = [turn["content"] for turn in history if turn.get("role") == "user"]
    now = [question]
    if use_chart and (chart or "").strip():
        now.append(chart)
    readings = readings_from([(text, "earlier") for text in earlier] + [(text, "now") for text in now], profile["position"])
    remembered = [item for item in readings if item["from"] == "earlier"]
    memory = None
    if remembered:
        memory = "From earlier on this desk, I am still using " + ", ".join(f"{item['name']} {item['value']}" for item in remembered) + "."
    if not readings and not _wants_plan(question, 0):
        hits = search_metrics(question)[:2] if len(question.split()) <= 6 else []
        if hits:
            prose = "\n\n".join(f"{item['name']} ({item['zh']}). {item['about']} Teaching band: {item['band']}" for item in hits)
            return {"kind": "library", "prose": prose, "card": None, "readings": [], "memory": memory}
        return {
            "kind": "chat",
            "prose": "Paste a chart or ask for a session. I keep earlier numbers on this desk and use them next time. A medicine ball is only for a real bat-speed leak. If pain changes the motion, stop.",
            "card": None,
            "readings": [],
            "memory": memory,
        }
    card = build_plan(profile, readings, question)
    parts = [p for p in [memory, card["why"], f"Last film cue on this desk: {film_cue}" if film_cue else "", ZH[card["deficit"]]] if p]
    if re.search(r"after training|cooldown|完訓|練完", question, re.I):
        parts.insert(2, "Before you leave: " + " ".join(card["after"]))
    return {"kind": "plan", "prose": "\n\n".join(parts), "card": card, "readings": readings, "memory": memory}


def card_text(card: dict | None) -> str:
    if not card:
        return ""
    lines = [card["title"], card["why"], ""]
    for block in card["blocks"]:
        lines.append(block["title"])
        lines.extend(f"- {line}" for line in block["lines"])
    lines.append("After training")
    lines.extend(f"- {line}" for line in card["after"])
    lines.append("Stay healthy")
    lines.extend(f"- {line}" for line in card["health"])
    lines.append("Tomorrow: " + card["tomorrow"])
    return "\n".join(lines)


def answer_quiz(index: int, choice: str) -> str:
    if not choice:
        return "Pick an answer first."
    question = QUIZ[index % len(QUIZ)]
    if choice == question["answer"]:
        return f"Right. {question['explanation']}"
    return f"Not that one. {question['answer']}. {question['explanation']}"
