import type { Profile, Reading } from "./types.ts";

export function localRead(input: {
  locale: "en" | "zh-Hant";
  question: string;
  readings: Reading[];
  profile: Profile;
  film: string | null;
  cardWhy: string | null;
}): string {
  const zh = input.locale === "zh-Hant";
  const parts: string[] = [];
  const said = input.question.trim();
  if (said) {
    parts.push(zh ? `你講嘅係：${said}` : `You said: ${said}`);
  }
  if (input.profile.pain >= 3) {
    parts.push(
      zh
        ? `痛有 ${input.profile.pain}。呢個係問題嘅一部分，唔係圖表後面嘅註腳。痛改變動作就停，同真人講。`
        : `Pain is ${input.profile.pain}. That is part of the problem, not a footnote under the chart. If it changes the motion, stop and tell a person.`,
    );
  }
  const life: string[] = [];
  if (input.profile.minutes != null) life.push(zh ? `${input.profile.minutes} 分鐘` : `${input.profile.minutes} minutes`);
  if (input.profile.venue) life.push(input.profile.venue);
  if (input.profile.gym === "no") life.push(zh ? "去唔到健身室" : "cannot get to a gym");
  if (input.profile.gym === "yes") life.push(zh ? "去到健身室" : "can get to a gym");
  if (input.profile.gym === "already") life.push(zh ? "已經喺健身室" : "already at the gym");
  if (input.profile.hour != null) life.push(zh ? `當地 ${input.profile.hour} 點` : `local hour ${input.profile.hour}`);
  if (input.profile.daysToGame <= 1) life.push(zh ? "比賽好近" : "a game is close");
  if (life.length) {
    parts.push(zh ? `時間同地方：${life.join("，")}。呢幾樣會改到今日做咩，唔係裝飾。` : `Time and place: ${life.join(", ")}. Those change what today can be. They are not decoration.`);
  }
  if (input.readings.length) {
    const lines = input.readings.map((reading) => `${reading.name} ${reading.value}${reading.unit ? " " + reading.unit : ""}. ${reading.note}`);
    parts.push(zh ? `圖表入面有嘅數先用。冇寫嘅數我唔估。\n${lines.join("\n")}` : `Only numbers that are actually here. Nothing missing gets invented.\n${lines.join("\n")}`);
  } else {
    parts.push(zh ? "呢度未見到圖表數字。本地分析到此為止，唔會估初速、轉速或者 pop time。" : "No chart numbers are on this note. The local read stops there. It will not guess exit velocity, spin, or pop time.");
  }
  if (input.film) {
    parts.push(zh ? `片上只係姿勢口令，唔係 Statcast：${input.film}` : `The film is a movement cue, not a Statcast number: ${input.film}`);
  }
  if (input.cardWhy) {
    parts.push(zh ? `課表已經揀咗一個方向：${input.cardWhy} 本地讀法唔會改組數或者球重。` : `The card already picked a direction: ${input.cardWhy} This local read does not change the sets or the ball.`);
  }
  parts.push(zh ? "呢段係呢部機計出嚟，冇打去 Grok。" : "This was written on this device. It did not call Grok.");
  return parts.join("\n\n");
}
