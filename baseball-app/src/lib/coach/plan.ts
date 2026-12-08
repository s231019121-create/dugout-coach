import { fitToLife } from "./adapt.ts";
import type { AgeBand, DeficitId, Position, Profile, Reading, SessionBlock, SessionCard } from "./types.ts";
import { localizeCard } from "./zh.ts";

function valueOf(readings: Reading[], id: string): number | undefined {
  return readings.find((reading) => reading.id === id)?.value;
}

function asksPower(question: string): boolean {
  return /power|medicine|med ball|藥球|爆發|力量/.test(question.toLowerCase());
}

function pitchingToday(profile: Profile, question: string): boolean {
  if (profile.position === "pitcher") return true;
  return profile.position === "two-way" && /pitch|mound|bullpen|投/.test(question.toLowerCase());
}

function hits(position: Position): boolean {
  return position === "hitter" || position === "two-way" || position === "catcher";
}

export function skillDeficit(profile: Profile, readings: Reading[], question: string): DeficitId {
  const chase = valueOf(readings, "o-swing");
  const zWhiff = valueOf(readings, "z-whiff");
  const whiff = valueOf(readings, "whiff");
  const squared = valueOf(readings, "squared-contact");
  const bat = valueOf(readings, "bat-speed");
  const gb = valueOf(readings, "gb");
  const launch = valueOf(readings, "avg-la");
  const pop = valueOf(readings, "pop-2b");
  const sprint = valueOf(readings, "sprint");
  const kPct = valueOf(readings, "k-pct");
  const hasHitMetric = [bat, chase, zWhiff, whiff, squared, gb, launch].some((item) => item != null);

  if (pitchingToday(profile, question)) {
    return asksPower(question) ? "pitcher-power" : "maintain";
  }
  if (profile.position === "runner") {
    return sprint != null && sprint >= 27.5 ? "maintain" : "speed";
  }
  if (hits(profile.position) && chase != null && chase >= 28) return "decision";
  const contact =
    (zWhiff != null && zWhiff >= 18) ||
    (whiff != null && whiff >= 25 && profile.position !== "pitcher") ||
    (squared != null && squared < 30);
  if (hits(profile.position) && contact) return "contact";
  const flat = (gb != null && gb >= 55) || (launch != null && launch < 8);
  if (hits(profile.position) && flat) return "attack";
  const contactOk = (squared == null || squared >= 30) && (zWhiff == null || zWhiff < 18) && (whiff == null || whiff < 25);
  if (hits(profile.position) && bat != null && bat < 71 && contactOk) return "power";
  if ((profile.position === "catcher" || profile.position === "two-way") && pop != null && pop >= 1.98) return "pop";
  if (profile.position === "catcher" && pop == null && !hasHitMetric) return "pop";
  if (sprint != null && sprint < 27.5 && profile.position !== "hitter") return "speed";
  if (hits(profile.position) && kPct != null && kPct >= 27 && chase == null && zWhiff == null) return "need-split";
  return "maintain";
}

function dose(age: AgeBand): { ball: string; work: string; intent: string } {
  switch (age) {
    case "youth":
      return {
        ball: "2 kg",
        work: "3 sets of 3 throws each side",
        intent: "About 80 percent. Fast, not a grunt.",
      };
    case "hs":
      return {
        ball: "2–3 kg",
        work: "3 sets of 4 throws each side",
        intent: "Leave one rep in the tank. About 90 percent.",
      };
    case "college":
      return {
        ball: "3 kg",
        work: "4 sets of 3 throws each side",
        intent: "Leave one rep in the tank.",
      };
    case "pro":
      return {
        ball: "3–4 kg",
        work: "4 sets of 4 throws each side",
        intent: "Leave one rep in the tank. Never a tired max.",
      };
  }
}

function hitterPowerLines(profile: Profile): string[] {
  const d = dose(profile.ageBand);
  return [
    `Rotational scoop toss, ${d.ball}, ${d.work}.`,
    `${d.intent} Full rest, about 20 to 30 seconds.`,
    "Chest and hip finish together. The ball goes to the wall, not the sky.",
    "Stop the set if the front knee caves, the head yanks off the line, or the low back does the throw.",
  ];
}

function heldPower(profile: Profile): string[] {
  return [
    "Not today. The next real power day, on a day that is not before a game, is:",
    ...hitterPowerLines(profile),
    "Then 8 intent swings with the game bat, and stop.",
  ];
}

function mobilityHit(): string {
  return "Mid-back openers and an easy hip flexor, five breaths a side. Do not stretch into pain.";
}

function mobilityArm(): string {
  return "Shoulder external and internal rotation, easy, only through a pain-free range.";
}

function after(kind: "hit" | "arm" | "run" | "calm", threw: boolean): string[] {
  const lines = [
    "Three to five easy minutes. Walk, or soft catch if the arm is calm.",
    kind === "arm" ? mobilityArm() : kind === "run" ? "Easy hip flexor and calf. Do not force a stretch." : kind === "calm" ? "Five minutes of easy breathing. Do not stretch into the sore spot." : mobilityHit(),
  ];
  if (threw) lines.push("Forearm eccentrics: 3 sets of 8 slow wrist extensions.");
  lines.push("If the day was hard, the next meal has some protein, some carbohydrate, and water.");
  lines.push("Log three numbers before you leave: effort 1–10, pain 0–10, and the one cue you used.");
  return lines;
}

function health(profile: Profile): string[] {
  const lines = [
    "If pain changes the way you move, stop. This studio does not diagnose, and it does not tell you to push through.",
    "Teaching bands are not a verdict on you. They only pick today's station.",
    "Do not put a medicine-ball power day on top of a mound day.",
  ];
  if (profile.ageBand === "youth" || profile.ageBand === "hs") {
    lines.push("School age: light ball, fast reps. No heavy-ball programs and no daily max-intent throwing.");
  }
  return lines;
}

function prep(): SessionBlock {
  return {
    title: "Prep",
    lines: [
      "Hip circles, mid-back openers, scap push-ups.",
      "Four easy step-behind throws at half speed if the shoulder is quiet. Then stop warming up and start the station.",
    ],
  };
}

function blocksFor(deficit: DeficitId, profile: Profile, short: boolean): SessionBlock[] {
  const cut = short ? "Game tomorrow, so cut this in half and add no new cue." : null;
  const note = (block: SessionBlock): SessionBlock =>
    cut ? { ...block, lines: [cut, ...block.lines] } : block;

  switch (deficit) {
    case "power":
      return [
        prep(),
        { title: "Power", lines: hitterPowerLines(profile) },
        {
          title: "Transfer",
          lines: [
            "Right after the last throw: 8 swings with the game bat.",
            "Intent, not a home-run show. Then put the bat down.",
          ],
        },
        {
          title: "Skill",
          lines: ["Ten swings at the contact depth you actually miss. One cue only."],
        },
      ];
    case "decision":
      return [
        note(prep()),
        {
          title: "Decision",
          lines: [
            "No medicine ball. Chase is not a strength problem.",
            "Front toss or flips: call ball or strike before you swing. A wrong call is a miss even if you hit it.",
            "Ten takes in a row on pitches just off the plate, then eight swings only in the zone.",
          ],
        },
      ];
    case "contact":
      return [
        note(prep()),
        {
          title: "Contact",
          lines: [
            "No medicine ball. We do not speed up a swing that is not squaring it up.",
            "Tee at three depths: out front, even with the body, and deep. Six swings each.",
            "Grade the sound and the line drive, not a radar number.",
            "Finish with eight game-bat swings at the depth that was best. Then stop.",
          ],
        },
      ];
    case "attack":
      return [
        note(prep()),
        {
          title: "Line drives",
          lines: [
            "High tee, belt to chest. Intent is a line drive, about 10° to 25°, not a bigger uppercut.",
            "Side toss, middle-away, eight swings.",
            "If bat speed is also low, it waits. We do not speed up a flat swing.",
          ],
        },
      ];
    case "pop":
      return [
        {
          title: "Exchange",
          lines: [
            short ? "Short version. No distance throws." : "No distance throws until the exchange is clean.",
            "Glove to ear, 3 sets of 6, dry.",
            "Then 3 sets of 6 into a net from the knees, so the feet are the next layer, not the excuse.",
            "Ten throws from the stance at about 80 percent. Time the exchange. Ignore the radar.",
          ],
        },
      ];
    case "speed":
      return [
        {
          title: "First 10 yards",
          lines: [
            short ? "Four starts, not six. Stop while you are tall." : "Six starts of 10 yards. Full rest between them.",
            "Stay tall. Do not reach with the head.",
            profile.pain === 0 && !short
              ? "One flying 20 yards only if nothing hurts. Then stop."
              : "No flying sprint today.",
          ],
        },
      ];
    case "pitcher-power":
      return [
        {
          title: "Direction, not a hitter toss",
          lines: [
            "This is not a hitter scoop toss. That pattern teaches an early trunk you do not want on the mound.",
            "Pivot picks, 3 sets of 4, light.",
            "Downward strikes into a wall, 3 sets of 3. Stop if the front side flies open.",
            "Then easy catch at 60 to 80 feet. No pen on top of this.",
          ],
        },
      ];
    case "need-split":
      return [
        note({
          title: "Do not guess",
          lines: [
            "Strikeout rate is high and I cannot see whether it is chase or miss-in-zone.",
            "Today is a short decision station: call ball or strike, eight swings, then stop.",
            "No medicine ball until the split is on the card.",
          ],
        }),
      ];
    case "maintain":
      if (profile.position === "pitcher") {
        return [
          {
            title: "Easy mound-adjacent day",
            lines: [
              "Catch play, build only as far as the arm stays loose.",
              "One mechanic focus, 15 throws at 80 percent, into a net if you have one.",
              "No hitter medicine-ball menu.",
            ],
          },
        ];
      }
      if (profile.position === "runner") {
        return [
          {
            title: "Touch of speed",
            lines: ["Four easy 10-yard starts. Full rest. Stop while the posture is still tall."],
          },
        ];
      }
      if (profile.position === "catcher") {
        return [
          {
            title: "Short receive and exchange",
            lines: ["Block a few, then 3 sets of 5 easy exchanges. No max throws."],
          },
        ];
      }
      return [
        note({
          title: "Short skill",
          lines: [
            "Twenty swings or fewer, one tee point, one cue.",
            "No full medicine-ball day. If you are fresh and the game is not tomorrow, two light step-behinds are enough.",
          ],
        }),
      ];
    default:
      return [];
  }
}

function whyFor(deficit: DeficitId, readings: Reading[], profile: Profile): string {
  const bits = readings.map((reading) => `${reading.name} ${reading.value}${reading.unit === "%" ? "%" : reading.unit === "rate" ? "" : " " + reading.unit} — ${reading.note}`);
  const lead = bits.slice(0, 4).join(" ");
  const tail: Record<DeficitId, string> = {
    pain: "Pain is high enough that training this pattern is the wrong decision.",
    recovery: "Pain is already a 3 or more. Today is a downshift, not a workout to push.",
    pregame: "It is a game day. We activate. We do not install a new swing, a new pop time, or a medicine-ball day.",
    eve: "The game is tomorrow. A pitcher does not add a power day or a pen on top of that.",
    decision: "The leak is chase. More rotational power will not make you take a ball.",
    contact: "Contact quality is the leak. Speed comes after the ball is squared up more often.",
    attack: "The ball is leaving on the ground or too flat. We build the line drive before we build speed.",
    power: "Bat speed is under the average band and the contact you gave me is not the limiter. This is the rare day a medicine ball belongs.",
    pop: "Pop time is a feet-and-exchange problem before it is an arm-strength problem.",
    speed: "Sprint speed moves from the first 10 yards and posture, not from running poles tired.",
    "pitcher-power": "You asked for power as a pitcher. You get deceleration and direction, not a hitter's rotational toss.",
    maintain: "Nothing you entered is a clear leak, or I do not have the number that would name one. Today stays short.",
    "need-split": "A high strikeout rate without chase and in-zone whiff would be a guess. I will not guess.",
  };
  const age = profile.ageBand === "youth" ? " Load stays at a youth dose." : "";
  return [lead, tail[deficit] + age].filter(Boolean).join(" ");
}

function needs(deficit: DeficitId, readings: Reading[]): string[] {
  const has = (id: string) => readings.some((reading) => reading.id === id);
  const list: string[] = [];
  if (!has("o-swing") && (deficit === "power" || deficit === "maintain" || deficit === "need-split")) {
    list.push("Chase rate (O-Swing%), so I know this is not a take problem.");
  }
  if (!has("squared-contact") && !has("z-whiff") && (deficit === "power" || deficit === "maintain")) {
    list.push("Squared-up per contact, or in-zone whiff, so I know contact can survive more speed.");
  }
  if (!has("bat-speed") && deficit === "attack") list.push("Bat speed, later. Not for today.");
  if (deficit === "pop" && !has("pop-2b")) list.push("Pop time to second, so the next session can be measured.");
  if (deficit === "speed" && !has("sprint")) list.push("A sprint speed, if you have one. The starts still happen without it.");
  if (deficit === "need-split") list.push("Chase rate and zone whiff on the next card.");
  return list;
}

export function buildPlan(profile: Profile, readings: Reading[], question: string, now = new Date()): SessionCard {
  const drafted = draftPlan(profile, readings, question);
  const fitted = fitToLife(drafted, profile, question, now);
  return localizeCard(fitted, profile.locale ?? "en");
}

function draftPlan(profile: Profile, readings: Reading[], question: string): SessionCard {
  const skill = skillDeficit(profile, readings, question);
  const base = health(profile);

  if (profile.pain >= 5) {
    return {
      deficit: "pain",
      title: "Do not train through this",
      why: whyFor("pain", readings, profile),
      blocks: [
        {
          title: "Stop",
          lines: [
            "Do not throw, swing, or sprint this pattern today.",
            "Tell a coach or a physio what changed. A chart cannot clear you.",
            "Easy walk and breathing only, and only if that does not spike the pain.",
          ],
        },
      ],
      after: after("calm", false),
      health: base,
      tomorrow: "No this pattern until a person you trust has seen it.",
      need: ["Where it hurts, 0–10, and whether the pain changes the motion."],
      held: null,
      medBall: "none",
    };
  }

  if (profile.pain >= 3) {
    return {
      deficit: "recovery",
      title: "Downshift",
      why: whyFor("recovery", readings, profile),
      blocks: [
        {
          title: "Recovery",
          lines: [
            "No medicine ball, no max swings, no pen, no flying sprints.",
            "Ten easy dry swings or twenty easy catches, only if the pain stays flat.",
            "If the pain climbs, you are done.",
          ],
        },
      ],
      after: after("calm", false),
      health: base,
      tomorrow: "Easy or off. Re-check pain before any station.",
      need: needs(skill, readings),
      held: null,
      medBall: "none",
    };
  }

  if (profile.daysToGame === 0) {
    return {
      deficit: "pregame",
      title: "Game day — activation only",
      why: whyFor("pregame", readings, profile) + ` The training leak on file is ${skill}. It waits.`,
      blocks: [
        {
          title: "Activation",
          lines: [
            "Movement prep until you feel warm, not tired.",
            profile.position === "pitcher" ? "Easy catch. No extra pen." : "Four to eight dry swings, then stop while it still feels easy.",
            "No medicine ball.",
          ],
        },
      ],
      after: after("calm", false).slice(0, 3),
      health: base,
      tomorrow: "You played. Tomorrow is easy skill or off, based on pain and effort.",
      need: [],
      held: skill === "power" ? heldPower(profile) : null,
      medBall: "none",
    };
  }

  if (pitchingToday(profile, question) && profile.daysToGame === 1) {
    return {
      deficit: "eve",
      title: "Day before you pitch",
      why: whyFor("eve", readings, profile),
      blocks: [
        {
          title: "Stay ready",
          lines: ["Easy catch. One or two innings of feel at most if your real coach already planned it. No medicine-ball power on top."],
        },
      ],
      after: after("arm", true),
      health: base,
      tomorrow: "Game day. Activation only.",
      need: [],
      held: asksPower(question)
        ? ["The deceleration day (pivot picks and downward strikes) belongs two days away from a start, not tonight."]
        : null,
      medBall: "none",
    };
  }

  if (skill === "power" && profile.daysToGame === 1) {
    return {
      deficit: "power",
      title: "Power waits — game tomorrow",
      why: whyFor("power", readings, profile) + " A power day is never the day before a game.",
      blocks: [
        prep(),
        {
          title: "Today instead",
          lines: ["Ten easy swings at game speed, one cue, then stop. No medicine ball."],
        },
      ],
      after: after("hit", false),
      health: base,
      tomorrow: "Game day. Activation only.",
      need: needs(skill, readings),
      held: heldPower(profile),
      medBall: "none",
    };
  }

  const short = profile.daysToGame === 1 && skill !== "pitcher-power";
  const threw = skill === "pop" || skill === "pitcher-power" || (skill === "maintain" && (profile.position === "pitcher" || profile.position === "catcher"));
  const kind = skill === "speed" ? "run" : skill === "pop" || skill === "pitcher-power" ? "arm" : "hit";
  const titles: Record<DeficitId, string> = {
    pain: "Do not train through this",
    recovery: "Downshift",
    pregame: "Game day",
    eve: "Day before you pitch",
    decision: "Decision day — no medicine ball",
    contact: "Contact day — no medicine ball",
    attack: "Line-drive day",
    power: "Power day, light ball, then the real bat",
    pop: "Exchange before arm",
    speed: "First-step day",
    "pitcher-power": "Pitcher power is direction and deceleration",
    maintain: "Short skill day",
    "need-split": "I will not guess the station",
  };

  return {
    deficit: skill,
    title: titles[skill],
    why: whyFor(skill, readings, profile),
    blocks: blocksFor(skill, profile, short),
    after: after(kind, threw),
    health: base,
    tomorrow:
      skill === "power" || skill === "pitcher-power"
        ? "No second power day. Easy skill or off."
        : "You can repeat the skill shorter. Do not add a medicine-ball day on top.",
    need: needs(skill, readings),
    held: null,
    medBall: skill === "power" ? "hitter" : skill === "pitcher-power" ? "pitcher" : "none",
  };
}
