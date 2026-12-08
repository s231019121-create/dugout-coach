import type { FilmCheck, FilmCode, FilmReport } from "./film.ts";
import type { Locale } from "./types.ts";

const LABEL: Record<FilmCode, string> = {
  body: "成個身",
  head: "個頭穩唔穩",
  stack: "胸喺盤骨上面",
  knee: "前膝",
  arm: "手臂槽",
  exchange: "換手路線",
};

const CUE: Record<string, string> = {
  "Change nothing mechanical off this clip. Train the plan on the desk.": "呢條片唔改動作。跟返檯上嘅課表。",
  "One cue: post the front knee. It is leaking in.": "一個口令：前膝頂住。佢向內漏。",
  "One cue: keep the head quiet over the belt through the move.": "一個口令：成個動作個頭保持喺腰帶上方，唔好亂。",
  "One cue: stack the chest back over the pelvis before you add speed.": "一個口令：加快之前，胸先疊返上盤骨。",
  "One cue: find the arm slot again before any power day.": "一個口令：任何力量日之前，先搵返手臂槽。",
  "One cue: glove and throwing hand meet before you worry about velocity.": "一個口令：未好理球速之前，手套同持球手要埋。",
  "Reshoot so the whole athlete is in the picture, head to feet.": "再拍。成個人要入鏡，由頭到腳。",
  "Reshoot so the whole athlete is in the picture, head to feet, one swing, camera still.": "再拍。成個人入鏡，由頭到腳，一下揮棒，相機唔好郁。",
  "One cue: post the front knee. Your eyes saw it leak in.": "一個口令：前膝頂住。你對眼見到佢向內漏。",
  "One cue: keep the head quiet. Your eyes saw it drift.": "一個口令：個頭保持穩。你對眼見到佢走位。",
  "One cue: finish balanced. Your eyes saw you fall off the finish.": "一個口令：收棒要企得穩。你對眼見到收棒衝開。",
  "Not enough to name a cue. Reshoot the whole body, side-on, one rep.": "未夠名一個口令。再拍成個身，側面，一下。",
  "Your eyes did not flag a leak. Keep the desk plan and do not add a cue.": "你對眼冇見到漏。跟檯上課表，唔加口令。",
};

function detail(check: FilmCheck): string {
  const map: Record<FilmCode, Record<FilmCheck["status"], string>> = {
    body: {
      clear: "睇到一個人，夠做篩查。唔夠發明一個 Statcast 數字。",
      watch: "身體入鏡不完整。",
      unclear: "landmarks 太淡。照亮運動員，成個人留喺畫面入面。",
    },
    head: {
      clear: "格與格之間，個頭相對穩定。",
      watch: "成段片個頭離開中線。",
      unclear: "靜態相睇唔到個頭穩唔穩。用一段短片。如果已經係片，個頭出現得唔夠多次。",
    },
    stack: {
      clear: "最快嗰格，胸大致疊喺盤骨上。",
      watch: "最快嗰格，胸離開咗盤骨。",
      unclear: "肩或者髖讀唔到。",
    },
    knee: {
      clear: "呢一格，屈膝冇向中線塌。",
      watch: "屈膝向中間漏，冇頂喺腳上面。",
      unclear: "判斷嗰格，腳唔清楚。",
    },
    arm: {
      clear: "判斷嗰格，兩臂都唔係夾死或者鎖直。",
      watch: "最快嗰格，有一條臂夾死或者鎖直。",
      unclear: "手肘睇唔到。",
    },
    exchange: {
      clear: "片入面雙手至少埋過一次。時間要用錶，唔好用呢個畫面。",
      watch: "雙手冇埋到。先練換手，唔好加臂力。",
      unclear: "兩隻手唔係同時睇到。",
    },
  };
  return map[check.code][check.status];
}

export function presentCue(cue: string, locale: Locale): string {
  if (locale !== "zh-Hant") return cue;
  return CUE[cue] ?? cue;
}

export function presentReport(report: FilmReport, locale: Locale): FilmReport {
  const watchLine = watchSentence(report, locale);
  if (locale !== "zh-Hant") {
    return {
      ...report,
      summary: [report.summary, watchLine].filter(Boolean).join(" "),
    };
  }
  const missed = (report.watch?.kept ?? 1) === 0;
  const watchCheck = report.checks.find((check) => check.status === "watch");
  const summary = missed
    ? ""
    : watchCheck
      ? `${LABEL[watchCheck.code]}係我今日會喺呢條片教嘅一樣。其他唔好理。`
      : "呢個畫面冇一樣不及格。唔好去搵一個唔存在嘅缺點。";
  return {
    ...report,
    summary: [summary, watchLine].filter(Boolean).join(" "),
    cue: presentCue(report.cue, locale),
    limit: "呢個係手機鏡頭嘅姿勢篩查。唔係初速、轉速、傳二壘時間，亦唔係醫學意見。",
    checks: report.checks.map((check) => ({
      ...check,
      label: LABEL[check.code] ?? check.label,
      detail: detail(check),
    })),
  };
}

function watchSentence(report: FilmReport, locale: Locale): string {
  if (!report.watch) return "";
  const { seconds, sampled, kept, passes, elapsedMs } = report.watch;
  if (sampled < 1 && !(elapsedMs && elapsedMs >= 500)) return "";
  const spent =
    elapsedMs && elapsedMs >= 500
      ? locale === "zh-Hant"
        ? `實際用咗 ${Math.max(1, Math.round(elapsedMs / 1000))} 秒睇。`
        : `That took ${Math.max(1, Math.round(elapsedMs / 1000))} seconds of real time. `
      : "";
  const extra =
    passes > 1
      ? locale === "zh-Hant"
        ? ` 我睇咗 ${passes} 次，唔係一眼就話睇唔到。`
        : `I went through it ${passes} times. I did not quit after a glance.`
      : "";
  if (seconds === 0 && sampled > 0) {
    if (locale === "zh-Hant") {
      return spent + (kept === 0 ? `呢張相我睇咗 ${sampled} 次，都冇一個穩定嘅身體，所以我唔會估動作。` : `呢張相我睇咗 ${sampled} 次。`) + extra;
    }
    return (
      spent +
      (kept === 0
        ? `I looked at the still ${sampled} ${sampled === 1 ? "time" : "times"}. A body never registered, so I will not invent a mechanic.`
        : `I looked at the still ${sampled === 1 ? "once" : `${sampled} times`}.`) +
      extra
    );
  }
  if (sampled < 1) {
    return locale === "zh-Hant" ? `${spent}檔案冇播出畫面，所以我唔會估動作。${extra}` : `${spent}The file never painted a frame, so I will not invent a mechanic. ${extra}`;
  }
  if (locale === "zh-Hant") {
    const line =
      kept === 0
        ? `我睇咗 ${seconds} 秒、${sampled} 格。畫面入面一直冇一個穩定嘅身體，所以我唔會估你嘅動作。`
        : `我睇咗 ${seconds} 秒、${sampled} 格，用咗其中 ${kept} 格有身體嘅畫面。`;
    return spent + line + extra;
  }
  if (kept === 0) {
    return `${spent}I watched ${seconds} seconds and ${sampled} frames. A body never stayed in frame, so I will not invent a mechanic. ${extra}`;
  }
  return `${spent}I watched ${seconds} seconds across ${sampled} frames and used the ${kept} where a body was actually visible. ${extra}`;
}
