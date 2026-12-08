import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { regionFromZone } from "./adapt.ts";
import { interpretPose, type FrameSample, type Pt } from "./film.ts";
import { ORIGIN_NAMES } from "./metrics.ts";
import { buildPlan } from "./plan.ts";
import { parseChart } from "./parse.ts";
import { QUIZ } from "./quiz.ts";
import { buildReply } from "./reply.ts";
import type { Profile } from "./types.ts";

const hitter: Profile = { position: "hitter", ageBand: "hs", pain: 0, daysToGame: 3 };

function pt(x: number, y: number, v = 0.95): Pt {
  return { x, y, v };
}

function posed(noseX: number, kneeX = 0.56, ankleX = 0.6): FrameSample["pts"] {
  return {
    nose: pt(noseX, 0.16),
    lSh: pt(0.45, 0.28),
    rSh: pt(0.55, 0.28),
    lEl: pt(0.32, 0.4),
    rEl: pt(0.68, 0.38),
    lWr: pt(0.4, 0.52),
    rWr: pt(0.6, 0.5),
    lHip: pt(0.46, 0.55),
    rHip: pt(0.54, 0.55),
    lKn: pt(0.46, 0.72),
    rKn: pt(kneeX, 0.7),
    lAn: pt(0.46, 0.9),
    rAn: pt(ankleX, 0.9),
  };
}

describe("library", () => {
  it("keeps every original datatype as its own entry", () => {
    const must = [
      "Age",
      "At Bats",
      "Plate Appearances",
      "Hits",
      "Singles",
      "Doubles",
      "Triples",
      "Home Runs",
      "Strikeouts",
      "Walks",
      "Strikeout Rate",
      "Walk Rate",
      "AVG",
      "SLG",
      "OBP",
      "OPS",
      "ISO",
      "BABIP",
      "RBI",
      "Runs",
      "Left On Base",
      "Total Bases",
      "Stolen Bases",
      "Caught Stealing",
      "Stolen Base Rate",
      "xBA",
      "xSLG",
      "xOBP",
      "wOBA",
      "xwOBA",
      "xISO",
      "wOBAcon",
      "xwOBAcon",
      "BACON",
      "xBACON",
      "BA minus xBA",
      "SLG minus xSLG",
      "wOBA minus xwOBA",
      "Bat Speed",
      "Fast Swing Rate",
      "Blasts per Contact",
      "Blasts per Swing",
      "Squared-Up per Contact",
      "Squared-Up per Swing",
      "Swing Length",
      "Swords",
      "Attack Angle",
      "Attack Direction",
      "Ideal Attack Angle Rate",
      "Swing Path Tilt",
      "Average Exit Velocity",
      "Max Exit Velocity",
      "Average Launch Angle",
      "Sweet-Spot Rate",
      "Barrels",
      "Barrel Rate",
      "Solid Contact Rate",
      "Hard-Hit Rate",
      "EV50",
      "Zone Swing Rate",
      "Zone Whiff Rate",
      "Chase Rate",
      "Out-of-Zone Contact",
      "Meatball Rate",
      "Meatball Swing Rate",
      "Zone Rate",
      "In-Zone Contact",
      "Edge Rate",
      "Whiff Rate",
      "Swing Rate",
      "Ground Ball Rate",
      "Fly Ball Rate",
      "Line Drive Rate",
      "Popup Rate",
      "Pop Time to Second",
      "Pop Time to Third",
      "Exchange",
      "Arm Strength",
      "Outs Above Average",
      "Sprint Speed",
      "Bolts",
      "Innings Pitched",
      "ERA",
      "WHIP",
      "Pitcher Strikeout Rate",
      "Pitcher Walk Rate",
      "Arm Angle",
      "Spin Rate",
      "Induced Vertical Break",
      "Horizontal Break",
      "Four-Seam",
      "Sinker",
      "Cutter",
      "Slider",
      "Sweeper",
      "Curveball",
      "Changeup",
      "Splitter",
    ];
    for (const name of must) assert.ok(ORIGIN_NAMES.includes(name), name);
    assert.equal(new Set(ORIGIN_NAMES).size, ORIGIN_NAMES.length);
  });
});

describe("parse and plan", () => {
  it("reads a messy chart and a Cantonese line", () => {
    const values = parseChart("揮棒速 76.2mph，揮空率 31%，初速 102mph");
    assert.equal(values.get("bat-speed"), 76.2);
    assert.equal(values.get("whiff"), 31);
    assert.equal(values.get("avg-ev"), 102);
  });

  it("does not treat zone whiff as overall whiff", () => {
    const values = parseChart("Z-Whiff%: 12%\nWhiff%: 16%");
    assert.equal(values.get("z-whiff"), 12);
    assert.equal(values.get("whiff"), 16);
  });

  it("prescribes a hitter medicine ball only for a true power leak", () => {
    const chart = "Bat speed: 68 mph\nWhiff%: 16%\nChase%: 22%\nSquared-up / Contact: 38%";
    const readings = buildReply({ question: "Build today", chart, useChart: true, profile: hitter, history: [] });
    assert.equal(readings.card?.deficit, "power");
    assert.equal(readings.card?.medBall, "hitter");
  });

  it("refuses a medicine ball when chase is the leak", () => {
    const chart = "Bat speed: 74 mph\nChase%: 36%\nZ-Whiff%: 12%";
    const reply = buildReply({
      question: "Let's throw medicine balls for power",
      chart,
      useChart: true,
      profile: hitter,
      history: [],
    });
    assert.equal(reply.card?.deficit, "decision");
    assert.equal(reply.card?.medBall, "none");
  });

  it("puts a flat swing ahead of bat speed", () => {
    const values = parseChart("Bat speed: 68 mph\nGB%: 60%");
    const readings = [...values].map(([id, value]) => ({
      id,
      name: id,
      value,
      unit: "",
      tag: "info" as const,
      note: "",
      from: "now" as const,
    }));
    assert.equal(buildPlan(hitter, readings, "plan").deficit, "attack");
  });

  it("stops a session when pain is high", () => {
    const reply = buildReply({
      question: "power day",
      chart: "Bat speed: 68",
      useChart: true,
      profile: { ...hitter, pain: 6 },
      history: [],
    });
    assert.equal(reply.card?.deficit, "pain");
    assert.equal(reply.card?.medBall, "none");
  });

  it("remembers an earlier bat speed when asked what to do after training", () => {
    const reply = buildReply({
      question: "What should I do after training?",
      chart: "",
      useChart: false,
      profile: hitter,
      history: [{ role: "user", content: "Bat speed: 68 mph\nWhiff%: 16%\nSquared-up / Contact: 38%" }],
    });
    assert.equal(reply.card?.deficit, "power");
    assert.match(reply.memoryNote ?? "", /Bat Speed 68/);
    assert.match(reply.prose, /Before you leave/);
  });

  it("gives a pitcher a different power day", () => {
    const reply = buildReply({
      question: "I need a power day",
      chart: "",
      useChart: false,
      profile: { position: "pitcher", ageBand: "hs", pain: 0, daysToGame: 3 },
      history: [],
    });
    assert.equal(reply.card?.medBall, "pitcher");
    assert.match(reply.card?.why ?? "", /not a hitter/i);
  });
});

const powerChart = "Bat speed: 68 mph\nWhiff%: 16%\nChase%: 22%\nSquared-up / Contact: 38%";

describe("time and place", () => {
  it("does not send a short home session with no gym to throw", () => {
    const reply = buildReply({
      question: "I only have 20 minutes at home and no gym",
      chart: powerChart,
      useChart: true,
      profile: hitter,
      history: [],
    });
    assert.equal(reply.card?.medBall, "none");
    assert.match(reply.card?.blocks.map((block) => block.lines.join(" ")).join("\n") ?? "", /cannot get to a gym/i);
  });

  it("shuts a school-age Hong Kong night down", () => {
    const reply = buildReply({
      question: "power",
      chart: powerChart,
      useChart: true,
      profile: { ...hitter, hour: 22, region: "hk", venue: "home", gym: "no", minutes: 60 },
      history: [],
    });
    assert.equal(reply.card?.medBall, "none");
    assert.match(reply.card?.title ?? "", /shutdown/i);
    assert.match(reply.card?.blocks[0]?.lines.join(" ") ?? "", /Do not go/i);
  });

  it("sends a long power day to the gym when the athlete can go", () => {
    const reply = buildReply({
      question: "Build today",
      chart: powerChart,
      useChart: true,
      profile: { ...hitter, minutes: 90, gym: "yes", venue: "field", region: "us", hour: 16 },
      history: [],
    });
    assert.equal(reply.card?.medBall, "hitter");
    assert.match(reply.card?.blocks[0]?.lines[0] ?? "", /Go to the gym/i);
  });

  it("keeps a runner out of midday Middle East sun", () => {
    const card = buildPlan(
      { ...hitter, position: "runner", region: "me", hour: 13, venue: "field", gym: "no", minutes: 60 },
      [],
      "speed",
    );
    assert.match(card.title, /hot/i);
    assert.equal(card.medBall, "none");
  });

  it("writes the shutdown in Chinese when that language is selected", () => {
    const reply = buildReply({
      question: "力量",
      chart: powerChart,
      useChart: true,
      profile: { ...hitter, locale: "zh-Hant", hour: 22, region: "hk", venue: "home", gym: "no" },
      history: [],
    });
    assert.match(reply.card?.title ?? "", /收工/);
    assert.match(reply.prose, /收工|學生|痛|力量/);
    assert.doesNotMatch(reply.prose, /The card under this note/);
  });

  it("will not send a college arm into a Hong Kong gym that is already shut", () => {
    const reply = buildReply({
      question: "晚上十一點可唔可以去健身室",
      chart: powerChart,
      useChart: true,
      profile: { ...hitter, ageBand: "college", region: "hk", minutes: 90, gym: "unknown", hour: null, venue: "home" },
      history: [],
      now: new Date("2026-07-08T04:00:00Z"),
    });
    const text = reply.card?.blocks[0]?.lines.join(" ") ?? "";
    assert.match(text, /Do not go/i);
    assert.match(text, /shut/i);
    assert.match(text, /23:00/);
  });

  it("keeps a short Hong Kong window at home when the ride does not fit", () => {
    const reply = buildReply({
      question: "Build today",
      chart: powerChart,
      useChart: true,
      profile: { ...hitter, region: "hk", hour: 18, minutes: 60, gym: "yes", venue: "home" },
      history: [],
      now: new Date("2026-11-14T10:00:00Z"),
    });
    assert.equal(reply.card?.medBall, "none");
    assert.match(reply.card?.blocks[0]?.lines[0] ?? "", /Do not go/i);
    assert.match(reply.card?.blocks[0]?.lines.join(" ") ?? "", /44 minutes/i);
  });

  it("sends a hot Middle East afternoon indoors when the gym is reachable", () => {
    const card = buildPlan(
      { ...hitter, position: "runner", region: "me", hour: 13, venue: "field", gym: "yes", minutes: 90, ageBand: "college" },
      [],
      "speed",
      new Date("2026-07-08T10:00:00Z"),
    );
    assert.match(card.blocks[0]?.lines[0] ?? "", /Go to the gym/i);
    assert.match(card.blocks[0]?.lines[0] ?? "", /too hot/i);
  });

  it("moves a Canadian winter evening off the field", () => {
    const card = buildPlan(
      { ...hitter, position: "runner", region: "ca", hour: 17, venue: "field", gym: "no", minutes: 60 },
      [],
      "speed",
      new Date("2026-01-15T12:00:00Z"),
    );
    assert.match(card.title, /cold/i);
    assert.match(card.blocks[0]?.lines[0] ?? "", /Do not stay on the field/i);
  });

  it("keeps a Manila midday sprint off the open field", () => {
    const card = buildPlan(
      { ...hitter, position: "runner", region: "sea", hour: 13, venue: "field", gym: "no", minutes: 60 },
      [],
      "speed",
      new Date("2026-03-02T05:00:00Z"),
    );
    assert.match(card.title, /hot/i);
  });

  it("reads a phone timezone into a training region", () => {
    assert.equal(regionFromZone("Asia/Hong_Kong"), "hk");
    assert.equal(regionFromZone("America/Los_Angeles"), "us");
    assert.equal(regionFromZone("America/Toronto"), "ca");
    assert.equal(regionFromZone("Asia/Manila"), "sea");
    assert.equal(regionFromZone("Asia/Shanghai"), "cn");
    assert.equal(regionFromZone("Europe/London"), "eu");
  });
});

describe("quiz", () => {
  it("does not call 8 to 32 a barrel", () => {
    const barrel = QUIZ.find((question) => question.id === "barrel");
    assert.ok(barrel);
    assert.match(barrel.answer, /98 mph/);
    assert.equal(barrel.options.includes("A barrel is any batted ball with launch angle from 8° to 32°"), true);
    assert.notEqual(barrel.answer, barrel.options[0]);
  });
});

describe("film screen", () => {
  it("flags a wandering head and a knee that leaks in", () => {
    const calm: FrameSample[] = [0, 1, 2].map((index) => ({ t: index * 0.1, pts: posed(0.5) }));
    const calmReport = interpretPose(calm, "side", "hitter");
    assert.equal(calmReport.checks.find((check) => check.label === "Head quiet")?.status, "clear");

    const wild: FrameSample[] = [0.42, 0.58, 0.4].map((nose, index) => ({
      t: index * 0.1,
      pts: posed(nose, 0.5, 0.66),
    }));
    const wildReport = interpretPose(wild, "side", "hitter");
    assert.equal(wildReport.checks.find((check) => check.label === "Head quiet")?.status, "watch");
    assert.equal(wildReport.checks.find((check) => check.label === "Front knee")?.status, "watch");
    assert.match(wildReport.limit, /not exit velocity/i);
  });
});
