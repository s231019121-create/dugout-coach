import type { AgeBand, DeficitId, GymAccess, Locale, Profile, RegionId, SessionBlock, SessionCard, Venue } from "./types.ts";

export type Life = {
  locale: Locale;
  minutes: number;
  venue: Venue;
  gym: GymAccess;
  region: RegionId;
  hour: number | null;
  month: number;
  age: AgeBand;
  askedGym: boolean;
  fromNote: boolean;
  weekday: boolean;
};

type RegionRule = {
  en: string;
  zh: string;
  /** Local hour when school-age work should already be finished. */
  youthDone: number;
  /** Inclusive start hour, exclusive end hour, outdoor hard work. */
  heat: [number, number] | null;
  /** Heat only in these months (0–11). Null means the window applies all year. */
  heatMonths: number[] | null;
  dense: boolean;
  quietAfter: number;
  /** Inclusive start, exclusive end, local hours a normal gym is open. */
  gymWindows: [number, number][];
  /** Typical one-way minutes to a gym or cage. */
  commute: number;
  /** Weekday hour when school-age players are usually free to leave. */
  schoolOut: number;
};

const REGIONS: Record<RegionId, RegionRule> = {
  hk: {
    en: "Hong Kong players usually train after school, about 16:30–22:00. Fields are scarce, so cages and rented rooms are normal. A flat is not a throwing room.",
    zh: "香港多數係放學後練，大約四點半到十點。球場少，打擊籠同租場先係日常。屋企唔係可以掟藥球嘅地方。",
    youthDone: 21.5,
    heat: [11, 16],
    heatMonths: [3, 4, 5, 6, 7, 8, 9],
    dense: true,
    quietAfter: 21.5,
    gymWindows: [[6, 23]],
    commute: 22,
    schoolOut: 16.5,
  },
  tw: {
    en: "Taiwan is similar: after school into the evening, heat in the warm months, and a lot of cage work rather than a private gym.",
    zh: "台灣都係放學後練到夜晚。熱天唔好逼喺中午室外做極速。多數係打擊籠，唔係私人健身房。",
    youthDone: 21.5,
    heat: [11, 16],
    heatMonths: [3, 4, 5, 6, 7, 8, 9],
    dense: true,
    quietAfter: 21.5,
    gymWindows: [[6, 22]],
    commute: 18,
    schoolOut: 17,
  },
  jp: {
    en: "Japan often practices late. School age still stops max-intent work after 21:00. Indoor cages are the usual room, not a living room.",
    zh: "日本部活成日練到好夜。學生年齡過咗九點就唔好再做極速。場地係室內籠，唔係客廳。",
    youthDone: 21,
    heat: [11, 15],
    heatMonths: [5, 6, 7, 8],
    dense: true,
    quietAfter: 21,
    gymWindows: [[7, 23]],
    commute: 20,
    schoolOut: 16.5,
  },
  kr: {
    en: "Korea runs late academy hours. School age still does not get a max-intent session after 21:00, and an apartment is not a medicine-ball lane.",
    zh: "韓國補習同學院時段好夜。學生過咗九點唔好再極速。公寓唔係藥球通道。",
    youthDone: 21,
    heat: [11, 16],
    heatMonths: [5, 6, 7, 8],
    dense: true,
    quietAfter: 21,
    gymWindows: [[6, 24]],
    commute: 25,
    schoolOut: 17,
  },
  us: {
    en: "In the US a high-school window is usually 15:00–18:30. College can go later inside a facility. Do not assume a cage at home. Summer afternoons punish outdoor sprint work.",
    zh: "美國高中多數係下晝三點到六點半。大學可以喺場館練得夜啲。唔好假設屋企有打擊籠。夏天中午唔好喺室外衝刺。",
    youthDone: 21,
    heat: [12, 16],
    heatMonths: [4, 5, 6, 7, 8],
    dense: false,
    quietAfter: 22,
    gymWindows: [[5, 22]],
    commute: 12,
    schoolOut: 15,
  },
  ca: {
    en: "Canada: from November through March the field is done once it is dark. School age still stops max-intent work after 21:00. Winter sessions belong indoors.",
    zh: "加拿大十一月到三月，天黑咗球場就收。學生過咗九點唔好再極速。冬天要入室內。",
    youthDone: 21,
    heat: [12, 16],
    heatMonths: [5, 6, 7],
    dense: false,
    quietAfter: 21.5,
    gymWindows: [[6, 22]],
    commute: 14,
    schoolOut: 15.5,
  },
  latam: {
    en: "Across much of Latin America and the Caribbean the useful outdoor clock is early morning or after 16:00. The session is often on a field, not in a gym.",
    zh: "拉丁美洲同加勒比好多地方，室外要趁清晨或者四點後。訓練多數喺球場，唔係健身房。",
    youthDone: 21,
    heat: [11, 16],
    heatMonths: null,
    dense: false,
    quietAfter: 22,
    gymWindows: [[6, 22]],
    commute: 18,
    schoolOut: 13.5,
  },
  eu: {
    en: "In Europe winter daylight is short. If the field closes at dusk, move the skill work indoors. Do not invent a bullpen you cannot reach.",
    zh: "歐洲冬天日光短。球場黃昏關門就改去室內做技術。去唔到嘅牛棚唔好寫入去。",
    youthDone: 21,
    heat: [12, 15],
    heatMonths: [5, 6, 7],
    dense: false,
    quietAfter: 21.5,
    gymWindows: [[6, 22]],
    commute: 15,
    schoolOut: 16,
  },
  me: {
    en: "In the Middle East, do not do outdoor sprints or a pen from late morning through mid-afternoon. Dawn or after 17:00.",
    zh: "中東由近午到下晝中段，唔好喺室外衝刺或者加牛棚。清晨或者五點後。",
    youthDone: 21,
    heat: [10, 17],
    heatMonths: null,
    dense: false,
    quietAfter: 22,
    gymWindows: [[5, 23]],
    commute: 15,
    schoolOut: 14,
  },
  sea: {
    en: "In the Philippines and much of Southeast Asia, outdoor hard work is early morning or after 16:00. Midday is shade or an indoor cage. Traffic is part of the clock.",
    zh: "菲律賓同東南亞大部分地方，室外硬課要清晨或者四點後。中午係陰位或者室內籠。塞車都係時間嘅一部分。",
    youthDone: 21,
    heat: [11, 16],
    heatMonths: null,
    dense: true,
    quietAfter: 22,
    gymWindows: [[6, 22]],
    commute: 28,
    schoolOut: 16,
  },
  cn: {
    en: "In mainland China most school-age work starts after class and runs into the evening. An apartment hallway is not a medicine-ball lane. Use a school field or a cage.",
    zh: "中國內地多數係放學後練到夜晚。公寓走廊唔係藥球通道。用學校場或者打擊籠。",
    youthDone: 21.5,
    heat: [11, 16],
    heatMonths: [4, 5, 6, 7, 8],
    dense: true,
    quietAfter: 21.5,
    gymWindows: [[6, 22]],
    commute: 25,
    schoolOut: 16.5,
  },
  au: {
    en: "Australia in the warm months: early morning or evening. Midday outdoor max work is a bad idea. Winter can use the middle of the day.",
    zh: "澳洲熱天要清晨或者夜晚。中午室外極速係壞事。冬天先可以用中午。",
    youthDone: 21,
    heat: [11, 16],
    heatMonths: [9, 10, 11, 0, 1, 2],
    dense: false,
    quietAfter: 21.5,
    gymWindows: [[5, 21]],
    commute: 12,
    schoolOut: 15.5,
  },
  other: {
    en: "Training clocks are local. A short session you can actually reach beats a perfect plan in a building that is closed.",
    zh: "每個地方嘅練波時間都唔同。去到、做完、收得工，好過一張完美但去唔到嘅課表。",
    youthDone: 21.5,
    heat: null,
    heatMonths: null,
    dense: false,
    quietAfter: 22,
    gymWindows: [[6, 22]],
    commute: 15,
    schoolOut: 16,
  },
};

export const REGION_OPTIONS: { id: RegionId }[] = [
  { id: "hk" },
  { id: "tw" },
  { id: "jp" },
  { id: "kr" },
  { id: "cn" },
  { id: "sea" },
  { id: "us" },
  { id: "ca" },
  { id: "latam" },
  { id: "eu" },
  { id: "me" },
  { id: "au" },
  { id: "other" },
];

const REGION_LABEL: Record<RegionId, { en: string; zh: string }> = {
  hk: { en: "Hong Kong", zh: "香港" },
  tw: { en: "Taiwan", zh: "台灣" },
  jp: { en: "Japan", zh: "日本" },
  kr: { en: "Korea", zh: "韓國" },
  cn: { en: "Mainland China", zh: "中國內地" },
  sea: { en: "Southeast Asia", zh: "東南亞" },
  us: { en: "United States", zh: "美國" },
  ca: { en: "Canada", zh: "加拿大" },
  latam: { en: "Latin America / Caribbean", zh: "拉丁美洲／加勒比" },
  eu: { en: "Europe", zh: "歐洲" },
  me: { en: "Middle East", zh: "中東" },
  au: { en: "Australia", zh: "澳洲" },
  other: { en: "Somewhere else", zh: "其他地方" },
};

export function regionLabel(id: RegionId, locale: Locale): string {
  const row = REGION_LABEL[id];
  return locale === "zh-Hant" ? row.zh : row.en;
}

const CANADA_ZONES = /america\/(toronto|vancouver|winnipeg|edmonton|halifax|st_johns|regina|whitehorse|yellowknife|iqaluit|moncton|goose_bay|thunder_bay|dawson|atikokan|glace_bay|blanc-sablon|pangnirtung|cambridge_bay|inuvik|creston|swift_current|rainy_river|rankin_inlet|resolute|coral_harbour|miquelon)/;

export function regionFromZone(timeZone: string): RegionId {
  const zone = timeZone.toLowerCase();
  if (zone.includes("hong_kong") || zone.includes("hongkong")) return "hk";
  if (zone.includes("taipei")) return "tw";
  if (zone.includes("tokyo")) return "jp";
  if (zone.includes("seoul")) return "kr";
  if (zone.includes("shanghai") || zone.includes("chongqing") || zone.includes("urumqi") || zone.includes("harbin") || zone.includes("kashgar")) return "cn";
  if (/manila|bangkok|jakarta|ho_chi_minh|saigon|singapore|kuala_lumpur|brunei|makassar|pontianak|jayapura/.test(zone)) return "sea";
  if (CANADA_ZONES.test(zone)) return "ca";
  if (/america\/(mexico|cancun|merida|monterrey|tijuana|hermosillo|mazatlan|chihuahua|bahia_banderas|ciudad_juarez|ojinaga|matamoros|santa_isabel|santo_domingo|havana|puerto_rico|port-au-prince|jamaica|panama|bogota|lima|sao_paulo|argentina|santiago|caracas|la_paz|managua|costa_rica|guatemala|tegucigalpa|el_salvador|barbados|martinique|guadeloupe|cayenne|montevideo|asuncion|paramaribo|guyana)/.test(zone)) {
    return "latam";
  }
  if (zone.startsWith("america/") || zone.startsWith("us/")) return "us";
  if (/dubai|qatar|riyadh|kuwait|bahrain|muscat|baghdad|tehran|jerusalem|beirut|amman|aden|gaza|bahrain/.test(zone)) return "me";
  if (zone.startsWith("australia/") || zone.includes("lord_howe")) return "au";
  if (zone.startsWith("europe/") || zone.startsWith("atlantic/")) return "eu";
  return "other";
}

export function regionNote(id: RegionId, locale: Locale): string {
  const row = REGIONS[id];
  return locale === "zh-Hant" ? row.zh : row.en;
}

function L(locale: Locale, en: string, zh: string): string {
  return locale === "zh-Hant" ? zh : en;
}

export function readLife(profile: Profile, question: string, now = new Date()): Life {
  let minutes = profile.minutes ?? 75;
  let venue = profile.venue ?? "field";
  let gym = profile.gym ?? "unknown";
  let region = profile.region ?? "other";
  let hour = profile.hour == null ? null : profile.hour;
  let fromNote = false;
  const q = question.toLowerCase();

  const minuteHit = q.match(/(\d{1,3})\s*(?:min|mins|minutes|分鐘)/i);
  if (minuteHit) {
    minutes = clampMinutes(Number(minuteHit[1]));
    fromNote = true;
  } else if (/半個鐘|半小時|half an hour|half hour/.test(q)) {
    minutes = 30;
    fromNote = true;
  } else if (/二十分鐘/.test(question)) {
    minutes = 20;
    fromNote = true;
  } else if (/三十分鐘|四十分鐘/.test(question)) {
    minutes = /四十/.test(question) ? 40 : 30;
    fromNote = true;
  } else if (/一個鐘|一小時|\ban hour\b/.test(q)) {
    minutes = 60;
    fromNote = true;
  } else if (/兩個鐘|兩小時|two hours/.test(q)) {
    minutes = 120;
    fromNote = true;
  }

  if (/no gym|without a gym|can't get to (?:a |the )?gym|cannot go to (?:a |the )?gym|不去健身房|去唔到健身|去不了健身|冇健身室|沒有健身房|沒有健身室/.test(q)) {
    gym = "no";
    fromNote = true;
  } else if (/already at (?:a |the )?gym|at the gym|in the gym|喺健身室|在健身房|已經喺健身房/.test(q)) {
    gym = "already";
    venue = "gym";
    fromNote = true;
  }

  if (/hotel|酒店|飯店/.test(q)) {
    venue = "hotel";
    fromNote = true;
  } else if (/at home|in my room|in the apartment|屋企|在家|家裡|家中|公寓/.test(q)) {
    venue = "home";
    fromNote = true;
  } else if (/打擊籠|batting cage|\bcage\b/.test(q)) {
    venue = "cage";
    fromNote = true;
  } else if (/on the field|at the field|棒球場|球場/.test(q)) {
    venue = "field";
    fromNote = true;
  }

  if (/hong kong|香港|\bhk\b/.test(q)) {
    region = "hk";
    fromNote = true;
  } else if (/taiwan|台灣|臺灣/.test(q)) {
    region = "tw";
    fromNote = true;
  } else if (/japan|日本|tokyo|東京|osaka|大阪/.test(q)) {
    region = "jp";
    fromNote = true;
  } else if (/korea|韓國|首爾|seoul/.test(q)) {
    region = "kr";
    fromNote = true;
  } else if (/philippines|菲律賓|manila|馬尼拉|singapore|新加坡|thailand|泰國|vietnam|越南|indonesia|印尼|jakarta|雅加達/.test(q)) {
    region = "sea";
    fromNote = true;
  } else if (/mainland china|中國內地|中国内地|shanghai|上海|beijing|北京|guangzhou|廣州|广州|shenzhen|深圳/.test(q)) {
    region = "cn";
    fromNote = true;
  } else if (/canada|加拿大|toronto|vancouver|montreal|多倫多|多伦多|溫哥華|温哥华/.test(q)) {
    region = "ca";
    fromNote = true;
  } else if (/mexico|dominican|caribbean|latin america|墨西哥|多明尼加|加勒比|拉丁/.test(q)) {
    region = "latam";
    fromNote = true;
  } else if (/middle east|dubai|中東|杜拜/.test(q)) {
    region = "me";
    fromNote = true;
  } else if (/australia|澳洲|sydney|melbourne|悉尼|墨爾本/.test(q)) {
    region = "au";
    fromNote = true;
  } else if (/europe|london|歐洲|英國|倫敦/.test(q)) {
    region = "eu";
    fromNote = true;
  } else if (/united states|\busa\b|\bu\.s\.|美國|美国/.test(q)) {
    region = "us";
    fromNote = true;
  }

  const clock = q.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  const spoken = spokenHour(question);
  if (clock) {
    let h = Number(clock[1]) % 12;
    if (clock[3] === "pm") h += 12;
    if (clock[2] && Number(clock[2]) >= 30) h += 0.5;
    hour = h;
    fromNote = true;
  } else if (spoken != null) {
    hour = spoken;
    fromNote = true;
  } else if (/放學|放学|after school/.test(question)) {
    hour = REGIONS[region].schoolOut;
    fromNote = true;
  } else if (/而家|現在|现在|right now|at the moment/.test(q)) {
    hour = now.getHours() + (now.getMinutes() >= 30 ? 0.5 : 0);
    fromNote = true;
  } else if (/凌晨/.test(question)) {
    hour = 0;
    fromNote = true;
  } else if (/半夜|夜晚|晚上/.test(question) && hour == null) {
    hour = 22;
    fromNote = true;
  }

  let weekday = now.getDay() >= 1 && now.getDay() <= 5;
  if (/weekend|saturday|sunday|週末|周末|星期六|星期日|禮拜六|禮拜日/.test(q)) weekday = false;
  if (/weekday|school day|平日|上課日|星期一|星期二|星期三|星期四|星期五/.test(question)) weekday = true;

  const askedGym = /gym|健身室|健身房|gymnasium/.test(q);

  return {
    locale: profile.locale ?? "en",
    minutes,
    venue,
    gym,
    region,
    hour,
    month: now.getMonth(),
    age: profile.ageBand,
    askedGym,
    fromNote,
    weekday,
  };
}

function clampMinutes(value: number): number {
  if (!Number.isFinite(value)) return 75;
  return Math.min(180, Math.max(10, Math.round(value)));
}

const ZH_HOUR: Record<string, number> = {
  一: 1,
  二: 2,
  兩: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
  十一: 11,
  十二: 12,
};

function spokenHour(question: string): number | null {
  const h24 = question.match(/(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)(?!\s*(?:am|pm))/i);
  if (h24 && !/mph|km\/h|kph/i.test(question.slice(Math.max(0, (h24.index ?? 0) - 8), (h24.index ?? 0) + 16))) {
    const hour = Number(h24[1]);
    const minute = Number(h24[2]);
    if (hour <= 23) return hour + (minute >= 30 ? 0.5 : 0);
  }
  const zh = question.match(
    /(凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|夜晚|晚間|半夜)?\s*(十[一二]|[0-9]{1,2}|[一二三四五六七八九十兩两])\s*[點点時时](半)?/,
  );
  if (!zh) return null;
  const token = zh[2] ?? "";
  const raw = /^\d+$/.test(token) ? Number(token) : ZH_HOUR[token];
  if (raw == null || raw > 23) return null;
  const period = zh[1] ?? "";
  if (!period && raw <= 12) return null;
  const frac = zh[3] ? 0.5 : 0;
  return applyPeriod(raw, period) + frac;
}

function applyPeriod(raw: number, period: string): number {
  if (raw >= 13) return raw;
  if (/下午|傍晚/.test(period)) return raw < 12 ? raw + 12 : raw;
  if (/晚上|夜晚|晚間/.test(period)) {
    if (raw === 12) return 0;
    return raw < 12 ? raw + 12 : raw;
  }
  if (/中午/.test(period)) {
    if (raw === 12 || raw === 0) return 12;
    if (raw <= 2) return raw + 12;
    return raw;
  }
  if (/凌晨|半夜/.test(period)) return raw === 12 ? 0 : raw;
  if (/早上|上午|清晨/.test(period)) return raw === 12 ? 0 : raw;
  return raw;
}

export function formatHour(hour: number): string {
  if (hour >= 24) return "24:00";
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function doorText(id: RegionId, locale: Locale): string {
  return REGIONS[id].gymWindows
    .map(([start, end]) => `${formatHour(start)}–${formatHour(end)}`)
    .join(locale === "zh-Hant" ? "、" : ", ");
}

function gymOpen(life: Life): boolean {
  if (life.hour == null) return true;
  return REGIONS[life.region].gymWindows.some(([start, end]) => life.hour != null && life.hour >= start && life.hour < end);
}

function schoolIn(life: Life): boolean {
  if (!life.weekday || life.hour == null) return false;
  if (life.age !== "youth" && life.age !== "hs") return false;
  return life.hour >= 7.5 && life.hour < REGIONS[life.region].schoolOut;
}

function tripCost(life: Life): number {
  return REGIONS[life.region].commute * 2 + 40;
}

function heatOn(life: Life): boolean {
  const rule = REGIONS[life.region];
  if (life.hour == null || !rule.heat) return false;
  if (rule.heatMonths && !rule.heatMonths.includes(life.month)) return false;
  return life.hour >= rule.heat[0] && life.hour < rule.heat[1];
}

function coldOn(life: Life): boolean {
  if (life.region !== "ca" || life.hour == null || life.venue !== "field") return false;
  const winter = life.month === 10 || life.month === 11 || life.month <= 2;
  return winter && life.hour >= 16;
}

function schoolLate(life: Life): boolean {
  if (life.hour == null) return false;
  if (life.age !== "youth" && life.age !== "hs") return false;
  return life.hour >= REGIONS[life.region].youthDone || life.hour < 5;
}

function apartment(life: Life): boolean {
  return life.venue === "home" || life.venue === "hotel";
}

function throwRoom(life: Life, goGym: boolean): boolean {
  if (goGym) return true;
  if (life.gym === "already" || life.venue === "gym" || life.venue === "cage" || life.venue === "field") return true;
  return false;
}

export function previewLife(profile: Profile, now = new Date()): string {
  const life = readLife(profile, "", now);
  const rule = REGIONS[life.region];
  const place = venueName(life);
  const clock =
    life.hour == null
      ? L(life.locale, "Clock not set.", "未設定時鐘。")
      : L(life.locale, `Local time ${formatHour(life.hour)}.`, `本地時間 ${formatHour(life.hour)}。`);
  const late = schoolLate(life)
    ? L(life.locale, " School age is past the local cutoff, so this is not a power hour.", " 學生年齡已過當地收工時間，呢個鐘唔寫力量課。")
    : "";
  const heat = heatOn(life)
    ? L(life.locale, " Outdoor hard work is in the heat window.", " 而家係室外熱時段。")
    : "";
  const doors =
    life.hour == null
      ? L(
          life.locale,
          ` Gym doors are usually ${doorText(life.region, "en")}. Set the hour before I tell you to go.`,
          ` 健身室通常 ${doorText(life.region, "zh-Hant")} 開。未設定時鐘之前，我唔會叫你去。`,
        )
      : gymOpen(life)
        ? L(life.locale, ` A normal gym is open (${doorText(life.region, "en")}).`, ` 一般健身室開住（${doorText(life.region, "zh-Hant")}）。`)
        : L(
            life.locale,
            ` A normal gym is shut at this hour (doors ${doorText(life.region, "en")}).`,
            ` 呢個鐘一般健身室關咗（開門 ${doorText(life.region, "zh-Hant")}）。`,
          );
  const ride = L(
    life.locale,
    ` One-way ride about ${REGIONS[life.region].commute} minutes.`,
    ` 單程大約 ${REGIONS[life.region].commute} 分鐘。`,
  );
  return L(
    life.locale,
    `${life.minutes} minutes · ${place} · ${regionLabel(life.region, "en")}. ${clock}${late}${heat}${doors}${ride} ${rule.en} A sentence in the thread can override this card.`,
    `${life.minutes} 分鐘 · ${place} · ${regionLabel(life.region, "zh-Hant")}。${clock}${late}${heat}${doors}${ride} ${rule.zh} 你喺對話講嘅時間同地點，會蓋過呢張卡。`,
  );
}

function venueName(life: Life): string {
  const zh = life.locale === "zh-Hant";
  switch (life.venue) {
    case "field":
      return zh ? "球場" : "field";
    case "cage":
      return zh ? "打擊籠" : "cage";
    case "gym":
      return zh ? "健身室" : "gym";
    case "home":
      return zh ? "屋企" : "home";
    case "hotel":
      return zh ? "酒店" : "hotel";
  }
}

const NEEDS_ROOM = new Set<DeficitId>(["power", "pitcher-power", "speed", "pop"]);

export function fitToLife(card: SessionCard, profile: Profile, question: string, now = new Date()): SessionCard {
  const life = readLife(profile, question, now);
  const locale = life.locale;
  const rule = REGIONS[life.region];
  const locked = card.deficit === "pain" || card.deficit === "recovery" || card.deficit === "pregame" || card.deficit === "eve";
  const late = schoolLate(life);
  const heat = heatOn(life) && life.venue === "field";
  const cold = coldOn(life);
  const wantsRoom = card.medBall !== "none" || NEEDS_ROOM.has(card.deficit);
  const tripWorth =
    life.gym === "yes" &&
    life.venue !== "gym" &&
    gymOpen(life) &&
    !schoolIn(life) &&
    life.minutes >= tripCost(life) &&
    wantsRoom &&
    !locked &&
    !late;
  const canThrow = throwRoom(life, tripWorth);
  const quiet =
    apartment(life) &&
    !tripWorth &&
    (rule.dense || life.venue === "hotel" || (life.hour != null && life.hour >= rule.quietAfter));
  const dropThrow = !locked && card.medBall !== "none" && (!canThrow || quiet || life.minutes < 40 || late);
  const volume: "micro" | "short" | "normal" = life.minutes < 30 ? "micro" : life.minutes < 50 ? "short" : "normal";

  let next: SessionCard = { ...card, blocks: card.blocks.map((block) => ({ ...block, lines: [...block.lines] })) };

  if (!locked && late) {
    next = {
      ...next,
      title: "This hour is a shutdown",
      medBall: "none",
      held: holdThrows(card),
      blocks: [
        {
          title: "Close the day",
          lines: [
            "School age, and the local clock says the training day is over.",
            "Easy walk only if you are already out. No throws, no max swings, no trip to a gym.",
            "If you are a pro or a college arm with a coach who set this hour, ignore this line and follow that person.",
          ],
        },
      ],
      tomorrow: "Next session inside the local window, not another late one stacked on this.",
    };
  } else if (!locked && heat && !tripWorth && (card.deficit === "speed" || card.deficit === "pitcher-power" || card.medBall !== "none")) {
    next = {
      ...next,
      title: "Too hot for this station outside",
      medBall: "none",
      held: holdThrows(card),
      blocks: [
        {
          title: "Shade",
          lines: [
            "This region, this month, this hour: do not do the hard outdoor station.",
            "Move to a cage, a gym, or shade. If you cannot, the day becomes easy dry work and you leave.",
            "Water first. A chart does not outrank the heat.",
          ],
        },
      ],
    };
  } else if (!locked && cold && !tripWorth && (card.deficit === "speed" || card.deficit === "pitcher-power" || card.medBall !== "none")) {
    next = {
      ...next,
      title: "Too cold for this station outside",
      medBall: "none",
      held: holdThrows(card),
      blocks: [
        {
          title: "Indoors",
          lines: [
            "Canada, winter, and this hour: the field is not the station.",
            "Move indoors. If you cannot, easy dry work and you leave.",
            "Cold does not make a chart more important.",
          ],
        },
      ],
    };
  } else if (dropThrow) {
    next = {
      ...next,
      title: card.deficit === "power" ? "Power waits — no room in this window" : next.title,
      medBall: "none",
      held: holdThrows(card),
      blocks: next.blocks.map((block) =>
        block.title === "Power" || block.title === "Direction, not a hitter toss"
          ? {
              title: "Instead",
              lines: [
                "No medicine ball. This window or this room cannot take a throw.",
                "Eight to ten dry swings, or easy catch if you are a pitcher and the arm is calm. Then stop.",
              ],
            }
          : block,
      ),
    };
  }

  if (!locked && !late && volume === "micro") {
    const core =
      next.blocks.find((block) =>
        /Power|Instead|Decision|Contact|Line drives|Exchange|First 10|Direction|Shade|Close|Stop|Recovery|Activation|Short|Do not guess|Touch of speed/.test(
          block.title,
        ),
      ) ?? next.blocks[0];
    next = { ...next, blocks: core ? [core] : [] };
  } else if (!locked && !late && volume === "short") {
    next = { ...next, blocks: next.blocks.slice(0, 2) };
  }

  const where = whereBlock(life, next, { tripWorth, late, heat, cold, dropThrow, volume, locked });
  next = { ...next, blocks: [where, ...next.blocks] };
  return next;
}

function holdThrows(card: SessionCard): string[] {
  const power = card.blocks.find((block) => block.title === "Power" || block.title === "Direction, not a hitter toss");
  const kept = power ? power.lines : [];
  const prior = card.held ?? [];
  return [
    ...prior,
    "The throw day is parked until you have space and at least 45 minutes that are not the day before a game.",
    ...kept,
  ];
}

function whereBlock(
  life: Life,
  card: SessionCard,
  flags: { tripWorth: boolean; late: boolean; heat: boolean; cold: boolean; dropThrow: boolean; volume: "micro" | "short" | "normal"; locked: boolean },
): SessionBlock {
  const locale = life.locale;
  const rule = REGIONS[life.region];
  const lines = [
    opening(life, card, flags),
    L(
      locale,
      `${life.minutes} minutes at a ${venueName({ ...life, locale: "en" })}. ${regionNote(life.region, "en")}`,
      `${life.minutes} 分鐘，地點係${venueName({ ...life, locale: "zh-Hant" })}。${regionNote(life.region, "zh-Hant")}`,
    ),
    clockLine(life),
    L(
      locale,
      `Gym doors in ${regionLabel(life.region, "en")} are usually ${doorText(life.region, "en")}. One-way ride about ${rule.commute} minutes, so the trip needs ${tripCost(life)} minutes before it is worth leaving.`,
      `${regionLabel(life.region, "zh-Hant")}健身室通常 ${doorText(life.region, "zh-Hant")} 開。單程大約 ${rule.commute} 分鐘，所以來回加埋入面四十分鐘，要有 ${tripCost(life)} 分鐘先值得出門。`,
    ),
    volumeLine(life, flags.volume, flags.locked),
  ];
  if (life.fromNote) {
    lines.push(
      L(
        locale,
        "I used the time and place in your note. That overrides the card on the left for this reply.",
        "我用咗你呢句入面嘅時間同地點，呢次答覆蓋過左邊張卡。",
      ),
    );
  }
  return {
    title: L(locale, "Where and when", "時間同地點"),
    lines: lines.filter((line) => line.length > 0),
  };
}

function opening(
  life: Life,
  card: SessionCard,
  flags: { tripWorth: boolean; late: boolean; heat: boolean; cold: boolean; dropThrow: boolean; locked: boolean },
): string {
  const locale = life.locale;
  const place = regionLabel(life.region, locale);
  const doors = doorText(life.region, locale);
  const rule = REGIONS[life.region];
  if (card.deficit === "pain" || card.deficit === "recovery") {
    return L(locale, "Do not go to the gym. Stay put. The body already ended the hard session.", "唔好去健身室。留低。身體已經叫停硬課。");
  }
  if (card.deficit === "pregame" || card.deficit === "eve") {
    return L(locale, "Go where the game needs you. Do not add a gym stop.", "去比賽需要你嘅地方。唔好加多一站健身室。");
  }
  if (flags.late) {
    return L(
      locale,
      "Do not go. This hour is past the school-age cutoff for this place.",
      "唔好去。呢個鐘數已過呢度學生嘅收工時間。",
    );
  }
  if (flags.cold && flags.tripWorth) {
    return L(
      locale,
      `Go to the gym. In Canada this month the field is finished by ${formatHour(16)}. Do the hard station indoors. Leave about ${rule.commute} minutes each way.`,
      `去健身室。加拿大呢個月 ${formatHour(16)} 之後球場唔適合硬課。入室內做。單程大約 ${rule.commute} 分鐘。`,
    );
  }
  if (flags.cold && !flags.tripWorth) {
    return L(
      locale,
      "Do not stay on the field for this station. It is a Canadian winter evening. Indoors, or an easy walk only.",
      "唔好留喺球場做呢課。加拿大冬天夜晚。入室內，或者只可以輕行。",
    );
  }
  if (flags.heat && flags.tripWorth) {
    return L(
      locale,
      `Go to the gym. At this hour the field in ${place} is too hot for the hard station. Do it indoors, and leave about ${rule.commute} minutes each way.`,
      `去健身室。呢個鐘${place}嘅球場太熱，唔好喺室外做硬課。入室內做，單程預 ${rule.commute} 分鐘。`,
    );
  }
  if (flags.heat && life.venue === "field" && !flags.tripWorth) {
    return L(
      locale,
      "Do not do this station on the open field at this hour. Shade, a cage, or a gym — or skip the hard work.",
      "呢個鐘唔好喺空曠球場做呢課。陰位、打擊籠或者健身室，否則硬課取消。",
    );
  }
  if (life.hour != null && !gymOpen(life) && life.gym !== "already" && life.venue !== "gym" && life.gym !== "no") {
    return L(
      locale,
      `Do not go. At ${formatHour(life.hour)} a normal gym in ${place} is shut. Doors are usually ${doors}. Train where you are, or wait until they open.`,
      `唔好去。${formatHour(life.hour)} ${place}一般健身室已經關門。通常開門係 ${doors}。喺原地練，或者等到開門。`,
    );
  }
  if (life.gym === "no") {
    return L(
      locale,
      "You cannot get to a gym today. The session stays where you already are.",
      "你今日去唔到健身室。課表寫你而家喺嘅地方。",
    );
  }
  if (schoolIn(life) && life.venue !== "field" && life.venue !== "cage") {
    return L(
      locale,
      `Do not add a gym trip. On a school day in ${place}, class is still on until about ${formatHour(rule.schoolOut)}. If you are already at practice, stay there.`,
      `唔好加健身室行程。${place}上課日大約 ${formatHour(rule.schoolOut)} 先放學。如果你已經喺練習，留喺練習。`,
    );
  }
  if (flags.tripWorth) {
    return L(
      locale,
      `Go to the gym. In ${place} this window fits the ride and still leaves time inside. Leave about ${rule.commute} minutes each way.`,
      `去健身室。喺${place}呢段時間夠來回，入到去仲有時間。單程大約 ${rule.commute} 分鐘。`,
    );
  }
  if (life.gym === "already" || life.venue === "gym") {
    return L(locale, "You are at the gym. Use it, then leave. Do not add a second workout after.", "你喺健身室。用完就走，唔好再加多一課。");
  }
  if (life.gym === "yes" && life.minutes < tripCost(life)) {
    return L(
      locale,
      `Do not go. In ${place} the ride both ways is about ${rule.commute * 2} minutes, and you still need 40 minutes inside. ${life.minutes} minutes does not fit. Train where you are.`,
      `唔好去。${place}來回大約 ${rule.commute * 2} 分鐘，入面仲要四十分鐘。你得 ${life.minutes} 分鐘，唔夠。喺原地練。`,
    );
  }
  if (life.minutes < 50 && life.gym === "yes") {
    return L(
      locale,
      "Stay. Do not spend this window on a trip. Train where you are.",
      "留低。唔好將呢段時間花喺路上。喺原地練。",
    );
  }
  if (life.askedGym && gymOpen(life) && !schoolIn(life) && (life.hour == null || life.minutes >= tripCost(life))) {
    return L(
      locale,
      `Yes, you can go, if the door is open and you still have 40 minutes inside after the ride. In ${place} doors are usually ${doors}.`,
      `可以去，前提係門開住，行完路入面仲有四十分鐘。${place}通常開門係 ${doors}。`,
    );
  }
  if (life.askedGym) {
    return L(
      locale,
      `Only go if the door is open and 40 minutes remain inside. In ${place} doors are usually ${doors}. Otherwise stay and do the short version here.`,
      `淨係門開住、入面仲有四十分鐘先好去。${place}通常 ${doors}。否則留低做短版。`,
    );
  }
  return L(
    locale,
    "Stay with the place on the card. I am not inventing a commute.",
    "留喺卡上寫嘅地方。我唔會憑空加一段車程。",
  );
}

function clockLine(life: Life): string {
  if (life.hour == null) {
    return L(
      life.locale,
      "No clock is set, so I am not cutting the day for heat or a late night. Set the hour if you want that.",
      "未設定時鐘，所以我未用熱天或者深夜嚟砍今日。想我判斷就設定小時。",
    );
  }
  return L(
    life.locale,
    `Local time on the card is ${formatHour(life.hour)}. Rules follow that hour in ${regionLabel(life.region, "en")}, not a generic evening.`,
    `卡上嘅本地時間係 ${formatHour(life.hour)}。規則跟${regionLabel(life.region, "zh-Hant")}呢個鐘，唔係一個含糊嘅「夜晚」。`,
  );
}

function volumeLine(life: Life, volume: "micro" | "short" | "normal", locked: boolean): string {
  if (locked) return "";
  if (volume === "micro") {
    return L(
      life.locale,
      "About twenty minutes. One station, then the after-care. Do not add a second drill.",
      "大約二十分鐘。一課，然後收工。唔好再加第二個練習。",
    );
  }
  if (volume === "short") {
    return L(
      life.locale,
      "Under fifty minutes. Keep the first station and cut the extras.",
      "少過五十分鐘。留第一課，其餘剪走。",
    );
  }
  return L(
    life.locale,
    "The window fits one full station. It does not fit a second workout after.",
    "呢段時間夠一課完整訓練。唔夠做完再加多一課。",
  );
}
