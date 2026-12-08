import { metricById } from "./metrics.ts";
import type { Position, Reading } from "./types.ts";

type Pattern = { id: string; re: RegExp };

const PERCENT = new Set([
  "k-pct",
  "bb-pct",
  "sb-pct",
  "fast-swing",
  "blasts-contact",
  "blasts-swing",
  "squared-contact",
  "squared-swing",
  "ideal-attack",
  "sweet-spot",
  "barrel-pct",
  "solid-contact",
  "hard-hit",
  "z-swing",
  "z-whiff",
  "o-swing",
  "o-contact",
  "meatball",
  "meatball-swing",
  "zone-pct",
  "in-zone-contact",
  "edge",
  "whiff",
  "swing-pct",
  "gb",
  "fb",
  "ld",
  "popup",
  "k-pct-pitch",
  "bb-pct-pitch",
]);

const PATTERNS: Pattern[] = [
  { id: "max-ev", re: /(?:max(?:imum)?\s*ev|peak\s*ev|最大初速)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)/gi },
  { id: "avg-ev", re: /(?:avg\.?\s*ev|exit\s*velo(?:city)?|初速|擊球初速)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)/gi },
  { id: "bat-speed", re: /(?:bat\s*speed|揮棒速|棒速)\s*(?:is|was|:|=|of)?\s*(\d+(?:\.\d+)?)/gi },
  { id: "z-whiff", re: /(?:z[-\s]?whiff\s*%?|好球帶揮空(?:率)?)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?/gi },
  { id: "whiff", re: /(?:whiff\s*%?|揮空率|揮空)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?/gi },
  { id: "o-swing", re: /(?:o[-\s]?swing\s*%?|chase\s*%?|chase\s*rate|追打率|追打|出棒追)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?/gi },
  { id: "squared-contact", re: /(?:squared[-\s]?up(?:\s*\/\s*contact)?|squared)\s*%?\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?/gi },
  { id: "hard-hit", re: /(?:hard[-\s]?hit\s*%?|強擊球率)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?/gi },
  { id: "avg-la", re: /(?:avg\.?\s*la|launch\s*angle|仰角|發射角)\s*(?:is|was|:|=)?\s*(-?\d+(?:\.\d+)?)/gi },
  { id: "gb", re: /(?:gb\s*%?|ground\s*ball\s*%?|滾地球率|滾地球)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?/gi },
  { id: "pop-2b", re: /(?:pop\s*time(?:\s*(?:2b|to\s*2nd))?|傳二壘(?:時間)?)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)/gi },
  { id: "sprint", re: /(?:sprint\s*speed|跑速)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)/gi },
  { id: "ivb", re: /(?:ivb|induced\s*vertical\s*break|誘導垂直(?:位移)?)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)/gi },
  { id: "exchange", re: /(?:exchange|換手(?:時間)?)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)/gi },
  { id: "k-pct", re: /(?:k\s*%|k\s*rate|strikeout\s*rate|三振率)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?/gi },
  { id: "sweet-spot", re: /(?:sweet[-\s]?spot\s*%?|甜區)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?/gi },
  { id: "barrel-pct", re: /(?:barrel\s*%|barrel\s*rate|出色擊球率)\s*(?:is|was|:|=)?\s*(\d+(?:\.\d+)?)\s*%?/gi },
];

function scale(id: string, value: number): number {
  if (PERCENT.has(id) && value > 0 && value <= 1) {
    return Math.round(value * 1000) / 10;
  }
  return value;
}

export function parseChart(text: string): Map<string, number> {
  const found: { id: string; value: number; at: number }[] = [];
  for (const pattern of PATTERNS) {
    for (const match of text.matchAll(pattern.re)) {
      const value = Number(match[1]);
      if (!Number.isFinite(value)) continue;
      const at = match.index ?? 0;
      if (pattern.id === "whiff") {
        const prefix = text.slice(Math.max(0, at - 3), at).toLowerCase();
        if (/z[-\s]?$/.test(prefix)) continue;
      }
      found.push({ id: pattern.id, value: scale(pattern.id, value), at });
    }
  }
  found.sort((a, b) => a.at - b.at);
  const map = new Map<string, number>();
  for (const item of found) map.set(item.id, item.value);
  return map;
}

export function describeReading(id: string, value: number, position: Position): Pick<Reading, "tag" | "note"> {
  const pitching = position === "pitcher";
  switch (id) {
    case "bat-speed":
      if (value >= 75) return { tag: "good", note: "In the fast-swing band, 75 mph and up." };
      if (value >= 71) return { tag: "info", note: "Around the teaching average, 71–74 mph." };
      return { tag: "watch", note: "Under the average band. Check contact before you add power." };
    case "o-swing":
      if (value < 25) return { tag: "good", note: "Chase is inside the elite teaching band." };
      if (value < 28) return { tag: "info", note: "Chase is near the band, not a crisis." };
      return { tag: "watch", note: "Chase is the leak. Takes come before medicine balls." };
    case "z-whiff":
      if (value < 15) return { tag: "good", note: "In-zone miss is in a good teaching band." };
      if (value < 18) return { tag: "info", note: "In-zone miss is a little high." };
      return { tag: "watch", note: "Missing in the zone. That is contact, not power." };
    case "whiff":
      if (pitching) {
        if (value >= 30) return { tag: "good", note: "For a pitcher, this whiff rate is an elite teaching band." };
        return { tag: "info", note: "Pitcher whiff. Do not read it with a hitter's cut line." };
      }
      if (value < 20) return { tag: "good", note: "Overall whiff is in a good hitter band." };
      if (value < 25) return { tag: "info", note: "Whiff is a bit high. Split chase from in-zone miss if you can." };
      return { tag: "watch", note: "Whiff is high for a hitter. Do not add bat speed on top of it yet." };
    case "squared-contact":
      if (value >= 35) return { tag: "good", note: "Squared-up contact is in the elite teaching band." };
      if (value >= 30) return { tag: "info", note: "Squared-up contact is acceptable, not a badge." };
      return { tag: "watch", note: "You are not getting the exit velocity your swing could produce." };
    case "avg-ev":
      if (value >= 90) return { tag: "good", note: "Average exit velocity is in the elite teaching band." };
      if (value >= 85) return { tag: "info", note: "Exit velocity is ordinary." };
      return { tag: "watch", note: "Exit velocity is light. Need bat speed and squared-up before a power day." };
    case "max-ev":
      return { tag: "info", note: "A peak. It does not write the session." };
    case "avg-la":
      if (value >= 10 && value <= 25) return { tag: "good", note: "Average launch sits in the line-drive window." };
      if (value < 8) return { tag: "watch", note: "Flat. Line drives before any attempt to swing harder." };
      if (value > 35) return { tag: "watch", note: "Too steep to live on line drives." };
      return { tag: "info", note: "Launch is off the heart of the line-drive window." };
    case "gb":
      if (value >= 55) return { tag: "watch", note: "Ground-ball heavy. Pair it with launch angle." };
      return { tag: "info", note: "Ground-ball rate is not, by itself, the station." };
    case "pop-2b":
      if (value < 1.9) return { tag: "good", note: "Pop time to second is in the elite teaching band." };
      if (value <= 2) return { tag: "info", note: "Pop time is ordinary, near 2.00 seconds." };
      return { tag: "watch", note: "Pop time is slow. Exchange and feet before arm strength." };
    case "sprint":
      if (value >= 30) return { tag: "good", note: "Bolt band, 30 ft/s and up." };
      if (value >= 27) return { tag: "info", note: "Around the 27 ft/s teaching average." };
      return { tag: "watch", note: "Under average sprint speed. First 10 yards, not more poles." };
    case "ivb":
      if (value >= 18) return { tag: "info", note: "High ride. Only a target if the arm slot is already a high one." };
      return { tag: "info", note: "Do not chase 18 inches of ride from a slot that cannot produce it." };
    case "hard-hit":
      if (value >= 40) return { tag: "good", note: "Hard-hit rate is in the elite teaching band." };
      if (value >= 33) return { tag: "info", note: "Hard-hit rate is ordinary." };
      return { tag: "watch", note: "Not enough balls at 95 mph or harder." };
    case "k-pct":
      if (pitching) return { tag: "info", note: "If this K% is a pitcher's, higher is better. Say so if this chart is from the mound." };
      if (value >= 27) return { tag: "watch", note: "Strikeout rate is a result. I still need chase and in-zone whiff." };
      if (value < 18) return { tag: "good", note: "K% is inside the elite hitter teaching band." };
      return { tag: "info", note: "K% is ordinary. It does not name the station by itself." };
    case "barrel-pct":
      if (value >= 10) return { tag: "good", note: "Barrel rate is in the power teaching band. It is not the same thing as sweet-spot." };
      return { tag: "info", note: "Barrel rate needs exit velocity, not just a launch window." };
    case "sweet-spot":
      if (value >= 35) return { tag: "good", note: "Sweet-spot rate is launch angle 8–32°, not a barrel." };
      return { tag: "info", note: "Sweet-spot is a launch bucket. It is not a barrel." };
    case "exchange":
      if (value < 0.7) return { tag: "good", note: "Exchange is in the elite teaching band." };
      return { tag: "watch", note: "Exchange is slow. Do that before you throw for velocity." };
    default:
      return { tag: "info", note: "Recorded. Not a session by itself." };
  }
}

export function toReadings(
  values: Map<string, number>,
  position: Position,
  from: Reading["from"],
): Reading[] {
  const readings: Reading[] = [];
  for (const [id, value] of values) {
    const metric = metricById(id);
    if (!metric) continue;
    const described = describeReading(id, value, position);
    readings.push({
      id,
      name: metric.name,
      value,
      unit: metric.unit,
      from,
      ...described,
    });
  }
  return readings;
}

export function mergeReadings(parts: { text: string; from: Reading["from"] }[], position: Position): Reading[] {
  const winner = new Map<string, Reading>();
  for (const part of parts) {
    const values = parseChart(part.text);
    for (const reading of toReadings(values, position, part.from)) {
      winner.set(reading.id, reading);
    }
  }
  return [...winner.values()];
}
