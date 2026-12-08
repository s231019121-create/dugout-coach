import { searchMetrics, type Metric } from "./metrics.ts";
import { buildPlan } from "./plan.ts";
import { mergeReadings } from "./parse.ts";
import type { CoachReply, DeficitId, Profile, SessionCard } from "./types.ts";

const ZH: Record<DeficitId, string> = {
  pain: "痛已經影響動作，今日唔好練呢個pattern。同教練或者治療師講。呢度唔會叫你頂硬上。",
  recovery: "痛楚唔低，今日只可以減量。藥球、極速揮棒、牛棚都唔好做。痛升就停。",
  pregame: "比賽日只做啟動，做到覺得輕就停。藥球同新動作留待之後。",
  eve: "聽日要投，今日只輕接。唔好加打者式藥球，亦唔好再加一堂牛棚。",
  decision: "今日唔係藥球問題。出棒追壞球，就要先叫到好球先打。叫錯都算錯，就算打中。",
  contact: "今日練擊球點同聲音，唔加藥球。未打實之前，唔好先把揮棒加快。",
  attack: "今日要平飛，仰角大約十至二十五度，唔好刻意加大上揮。揮棒速慢都係之後先處理。",
  power: "今日先藥球，做完立刻用比賽棒打八下有意圖嘅揮棒，然後停。膝頭內扣、個頭扯開、或者下背發力，就停嗰組。",
  pop: "傳二壘先練換手同腳，唔好先鬥臂力同距離。",
  speed: "先練頭十碼起步同姿勢，休息夠。唔好用繞圈跑代替。",
  "pitcher-power": "投手唔好用打者嗰套旋轉藥球。今日只做方向同減速，做完唔好再加牛棚。",
  maintain: "今日短技術就夠。冇清晰漏洞，就唔加藥球力量日。",
  "need-split": "三振率高，但未分到係追打定係好球帶揮空。今日唔估，亦唔做藥球。",
};

function wantsPlan(question: string, readings: number): boolean {
  if (readings > 0) return true;
  return /plan|train|workout|drill|session|medicine|med ball|power|gym|minutes|at home|cage|hotel|藥|how should i|how do i|what should i|練習|點練|點樣練|健身|分鐘|屋企|去唔去|夜晚|晚上/.test(
    question.toLowerCase(),
  );
}

const STOP = new Set(["what", "whats", "is", "are", "the", "a", "an", "does", "do", "did", "mean", "means", "explain", "define", "how", "my", "your", "about", "please", "tell", "me"]);

function lookupMetrics(question: string): Metric[] {
  const defining = /what is|what's|explain|define|意思|係咩|是什麼|什麼是|benchmark|teaching band/.test(question.toLowerCase());
  if (!defining && question.split(/\s+/).length > 6) return [];
  const direct = searchMetrics(question);
  if (direct.length > 0 && direct.length <= 4) return direct;
  const words = question
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff%+.-]+/g, " ")
    .split(" ")
    .filter((word) => word.length > 2 && !STOP.has(word));
  const scores = new Map<string, { metric: Metric; score: number }>();
  for (const word of words) {
    for (const metric of searchMetrics(word)) {
      const name = metric.name.toLowerCase();
      const alias = metric.aliases.some((item) => item.toLowerCase() === word || item.toLowerCase().includes(word));
      const score = name === word || alias ? 5 : name.includes(word) ? 3 : metric.zh.includes(word) ? 4 : 1;
      const prev = scores.get(metric.id);
      scores.set(metric.id, { metric, score: (prev?.score ?? 0) + score });
    }
  }
  return [...scores.values()]
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((item) => item.metric);
}

export function cardToText(card: SessionCard): string {
  const lines = [card.title, card.why, ""];
  for (const block of card.blocks) {
    lines.push(block.title);
    for (const line of block.lines) lines.push(`- ${line}`);
  }
  if (card.held?.length) {
    lines.push("Held for later");
    for (const line of card.held) lines.push(`- ${line}`);
  }
  lines.push("After training");
  for (const line of card.after) lines.push(`- ${line}`);
  lines.push("Stay healthy");
  for (const line of card.health) lines.push(`- ${line}`);
  lines.push(`Tomorrow: ${card.tomorrow}`);
  return lines.join("\n");
}

function proseForPlan(card: SessionCard, memoryNote: string | null, question: string, filmCue: string | null, locale: "en" | "zh-Hant"): string {
  const afterFirst = /after training|post[- ]session|cooldown|完訓|練完|做完/.test(question.toLowerCase());
  const where = card.blocks.find((block) => block.title === "Where and when" || block.title === "時間同地點");
  const decision = where?.lines[0];
  const parked = /shutdown|no room|Too hot|Too cold|收工|冇空間|室外|太凍/.test(card.title);
  if (locale === "zh-Hant") {
    const parts: string[] = [];
    if (memoryNote) parts.push(memoryNote);
    if (decision) parts.push(decision);
    if (!parked) parts.push(ZH[card.deficit]);
    if (filmCue) parts.push(`上次片上嘅口令：${filmCue}`);
    if (afterFirst) parts.push(`走之前：${card.after.join(" ")}`);
    parts.push("下面張卡先係今日課表，時間同地點已經算入去。傾偈繼續，我都唔會改重量。");
    return parts.join("\n\n");
  }
  const parts: string[] = [];
  if (memoryNote) parts.push(memoryNote);
  if (decision) parts.push(decision);
  if (!parked) parts.push(card.why);
  else if (where) parts.push(where.lines.join(" "));
  if (filmCue) parts.push(`Last film cue on this desk: ${filmCue}`);
  if (afterFirst) {
    parts.push(`Before you leave: ${card.after.join(" ")}`);
  }
  parts.push("The card under this note is the session, including whether you should go to the gym and how long you actually have. I will not change the loads just because the conversation continues.");
  return parts.join("\n\n");
}

export function buildReply(input: {
  question: string;
  chart: string;
  useChart: boolean;
  profile: Profile;
  history: { role: "user" | "assistant"; content: string }[];
  filmCue?: string | null;
  now?: Date;
}): CoachReply {
  const question = input.question.trim();
  const earlier = input.history.filter((turn) => turn.role === "user").map((turn) => turn.content);
  const now = [question];
  if (input.useChart && input.chart.trim()) now.push(input.chart);
  const readings = mergeReadings(
    [...earlier.map((text) => ({ text, from: "earlier" as const })), ...now.map((text) => ({ text, from: "now" as const }))],
    input.profile.position,
  );
  const locale = input.profile.locale ?? "en";
  const remembered = readings.filter((reading) => reading.from === "earlier");
  const memoryNote = remembered.length
    ? locale === "zh-Hant"
      ? `早前你喺呢張檯講過：${remembered.map((reading) => `${reading.name} ${reading.value}`).join("、")}。我仍然用緊。`
      : `From earlier on this desk, I am still using ${remembered.map((reading) => `${reading.name} ${reading.value}`).join(", ")}.`
    : null;

  const metrics = !wantsPlan(question, readings.length) && question.length > 0 ? lookupMetrics(question) : [];

  if (!readings.length && metrics.length && !wantsPlan(question, 0)) {
    const prose = metrics
      .map((metric) => `${metric.name} (${metric.zh}). ${metric.about} Teaching band: ${metric.band}`)
      .join("\n\n");
    return {
      kind: "library",
      prose: `${prose}\n\nBands are for picking a station. They are not official Savant cut lines, and they are not a grade on the player.`,
      card: null,
      readings: [],
      memoryNote,
    };
  }

  if (!readings.length && !wantsPlan(question, 0)) {
    const en = [
      memoryNote,
      "Paste a chart or ask for a session. I keep what you already told me on this device, and I use it on the next reply.",
      "Tell me the place and the clock if they matter: how many minutes, whether you can get to a gym, and which country you are training in. Those change the session.",
      "I will write the plan from the numbers: chase, contact, the shape of the batted ball, bat speed, pop time, or the first step. A medicine ball shows up only when bat speed is the leak and contact is not.",
      "After every session there is a fixed finish: easy minutes, the mobility that matches the day, a log of effort and pain, and a rule for tomorrow.",
      "If something hurts in a way that changes the motion, say so and stop. I do not diagnose.",
    ];
    const zh = [
      memoryNote,
      "貼一張圖表，或者叫我寫今日課。你喺呢部機講過嘅數，下一句我仍然用。",
      "時間同地點有分別：你有幾多分鐘、今日去唔去到健身室、你喺邊個地方練。呢幾樣會改課表。",
      "藥球只係揮棒速先係漏洞、而且擊球冇漏，先至出現。",
      "每課都有收工：輕鬆幾分鐘、配合當日嘅活動、記低出力同痛、同聽日嘅規則。",
      "痛改變咗動作就講，然後停。我唔會診斷。",
    ];
    return {
      kind: "chat",
      prose: (locale === "zh-Hant" ? zh : en).filter(Boolean).join("\n\n"),
      card: null,
      readings: [],
      memoryNote,
    };
  }

  const card = buildPlan(input.profile, readings, question, input.now ?? new Date());
  return {
    kind: "plan",
    prose: proseForPlan(card, memoryNote, question, input.filmCue ?? null, locale),
    card,
    readings,
    memoryNote,
  };
}
