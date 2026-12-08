export type Joint =
  | "nose"
  | "lSh"
  | "rSh"
  | "lEl"
  | "rEl"
  | "lWr"
  | "rWr"
  | "lHip"
  | "rHip"
  | "lKn"
  | "rKn"
  | "lAn"
  | "rAn";

export type Pt = { x: number; y: number; v: number };

export type FrameSample = {
  t: number;
  pts: Partial<Record<Joint, Pt>>;
};

export type FilmAngle = "side" | "front";
export type FilmRole = "hitter" | "pitcher" | "catcher";

export type CheckStatus = "clear" | "watch" | "unclear";

export type FilmCode = "body" | "head" | "stack" | "knee" | "arm" | "exchange";

export type FilmCheck = {
  code: FilmCode;
  label: string;
  status: CheckStatus;
  detail: string;
};

export type FilmWatch = {
  seconds: number;
  sampled: number;
  kept: number;
  /** How many full looks the clip got. One is not enough to say the body was missing. */
  passes: number;
  /** Wall-clock milliseconds actually spent on the file. */
  elapsedMs?: number;
};

export type FilmReport = {
  confidence: "low" | "ok";
  summary: string;
  checks: FilmCheck[];
  cue: string;
  limit: string;
  judgedIndex: number;
  watch?: FilmWatch;
};

const LIMIT =
  "This is a pose screen from a phone camera. It is not exit velocity, spin rate, pop time, or a medical opinion.";

function vis(point: Pt | undefined): point is Pt {
  return !!point && point.v >= 0.45;
}

function mid(a: Pt | undefined, b: Pt | undefined): Pt | undefined {
  if (!vis(a) || !vis(b)) return undefined;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) };
}

function dist(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function angleAt(a: Pt, b: Pt, c: Pt): number {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const denom = Math.hypot(abx, aby) * Math.hypot(cbx, cby);
  if (denom < 1e-6) return 180;
  const cos = Math.min(1, Math.max(-1, dot / denom));
  return (Math.acos(cos) * 180) / Math.PI;
}

function std(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function fastestIndex(samples: FrameSample[]): number {
  if (samples.length < 2) return 0;
  let best = 0;
  let bestSpeed = -1;
  for (let i = 1; i < samples.length; i += 1) {
    const a = mid(samples[i - 1].pts.lWr, samples[i - 1].pts.rWr);
    const b = mid(samples[i].pts.lWr, samples[i].pts.rWr);
    if (!a || !b) continue;
    const speed = dist(a, b) / Math.max(0.05, samples[i].t - samples[i - 1].t);
    if (speed > bestSpeed) {
      bestSpeed = speed;
      best = i;
    }
  }
  return best;
}

function leadLeg(pts: FrameSample["pts"]): { hip: Pt; knee: Pt; ankle: Pt } | null {
  const sides = [
    { hip: pts.lHip, knee: pts.lKn, ankle: pts.lAn },
    { hip: pts.rHip, knee: pts.rKn, ankle: pts.rAn },
  ].filter((side) => vis(side.hip) && vis(side.knee) && vis(side.ankle)) as {
    hip: Pt;
    knee: Pt;
    ankle: Pt;
  }[];
  if (!sides.length) return null;
  sides.sort((a, b) => angleAt(a.hip, a.knee, a.ankle) - angleAt(b.hip, b.knee, b.ankle));
  return sides[0];
}

export function interpretPose(samples: FrameSample[], angle: FilmAngle, role: FilmRole): FilmReport {
  const checks: FilmCheck[] = [];
  if (!samples.length) {
    return {
      confidence: "low",
      summary: "No frame to read.",
      checks: [{ code: "body", label: "Body in frame", status: "unclear", detail: "Nothing was captured." }],
      cue: "Reshoot so the whole athlete is in the picture, head to feet.",
      limit: LIMIT,
      judgedIndex: 0,
    };
  }

  const visibility: number[] = [];
  for (const sample of samples) {
    for (const point of Object.values(sample.pts)) {
      if (point) visibility.push(point.v);
    }
  }
  const meanVis = visibility.length ? visibility.reduce((sum, value) => sum + value, 0) / visibility.length : 0;
  if (meanVis < 0.4) {
    checks.push({
      label: "Body in frame",
      status: "unclear",
      detail: "The landmarks are too faint. Light the athlete and keep the whole body inside the frame.",
      code: "body",
    });
  } else {
    checks.push({
      label: "Body in frame",
      status: "clear",
      detail: "A body is visible enough to screen, not enough to invent a Statcast number.",
      code: "body",
    });
  }

  const noses = samples.map((sample) => sample.pts.nose).filter(vis);
  const widths = samples
    .map((sample) => {
      const left = sample.pts.lSh;
      const right = sample.pts.rSh;
      if (!vis(left) || !vis(right)) return undefined;
      return Math.max(0.04, dist(left, right));
    })
    .filter((width): width is number => width != null);
  const scale = widths.length ? widths.reduce((sum, width) => sum + width, 0) / widths.length : 0.1;

  if (samples.length < 3 || noses.length < 3) {
    checks.push({
      label: "Head quiet",
      status: "unclear",
      detail:
        samples.length < 3
          ? "A still photo cannot show whether the head stays quiet. Use a short clip."
          : "The head was not visible often enough.",
      code: "head",
    });
  } else {
    const drift = std(noses.map((nose) => nose.x)) / scale;
    checks.push(
      drift > 0.16
        ? {
            label: "Head quiet",
            status: "watch",
            detail: `The head wanders off the midline across the clip (${angle} view).`,
            code: "head",
          }
        : {
            label: "Head quiet",
            status: "clear",
            detail: "The head stays relatively quiet from frame to frame.",
            code: "head",
          },
    );
  }

  const judgedIndex = fastestIndex(samples);
  const judged = samples[judgedIndex]?.pts ?? {};
  const shoulders = mid(judged.lSh, judged.rSh);
  const hips = mid(judged.lHip, judged.rHip);
  if (!shoulders || !hips) {
    checks.push({
      label: "Chest over pelvis",
      status: "unclear",
      detail: "Shoulders or hips dropped out of the read.",
      code: "stack",
    });
  } else {
    const torso = Math.max(0.08, Math.abs(shoulders.y - hips.y));
    const lean = Math.abs(shoulders.x - hips.x) / torso;
    checks.push(
      lean > 0.28
        ? {
            label: "Chest over pelvis",
            status: "watch",
            detail: "At the fastest frame, the chest has drifted off the pelvis.",
            code: "stack",
          }
        : {
            label: "Chest over pelvis",
            status: "clear",
            detail: "At the fastest frame, the chest is stacked near the pelvis.",
            code: "stack",
          },
    );
  }

  const hipMid = hips;
  const leg = leadLeg(judged);
  if (!leg || !hipMid) {
    checks.push({ code: "knee", label: "Front knee", status: "unclear", detail: "The legs were not clear at the judged frame." });
  } else {
    const hipWidth = vis(judged.lHip) && vis(judged.rHip) ? Math.max(0.06, dist(judged.lHip, judged.rHip)) : 0.1;
    const inward = Math.abs(leg.ankle.x - hipMid.x) - Math.abs(leg.knee.x - hipMid.x);
    checks.push(
      inward > hipWidth * 0.55
        ? {
            label: "Front knee",
            status: "watch",
            detail: "The bent knee is leaking toward the middle instead of posting over the foot.",
            code: "knee",
          }
        : {
            label: "Front knee",
            status: "clear",
            detail: "The bent knee is not collapsing toward the midline in this frame.",
            code: "knee",
          },
    );
  }

  const elbows: number[] = [];
  if (vis(judged.lSh) && vis(judged.lEl) && vis(judged.lWr)) elbows.push(angleAt(judged.lSh, judged.lEl, judged.lWr));
  if (vis(judged.rSh) && vis(judged.rEl) && vis(judged.rWr)) elbows.push(angleAt(judged.rSh, judged.rEl, judged.rWr));
  if (!elbows.length) {
    checks.push({ code: "arm", label: "Arm slot", status: "unclear", detail: "An elbow was not visible." });
  } else if (elbows.some((elbow) => elbow < 45 || elbow > 170)) {
    checks.push({
      label: "Arm slot",
      status: "watch",
      detail: "An arm looks jammed shut or locked straight at the fastest frame.",
      code: "arm",
    });
  } else {
    checks.push({
      label: "Arm slot",
      status: "clear",
      detail: "Neither arm is jammed shut or locked straight in the judged frame.",
      code: "arm",
    });
  }

  if (role === "catcher") {
    const gaps = samples
      .map((sample) => {
        if (!vis(sample.pts.lWr) || !vis(sample.pts.rWr) || !sample.pts.lSh || !sample.pts.lHip) return undefined;
        const torso = Math.max(0.08, Math.abs(sample.pts.lSh.y - sample.pts.lHip.y));
        return dist(sample.pts.lWr, sample.pts.rWr) / torso;
      })
      .filter((gap): gap is number => gap != null);
    if (!gaps.length) {
      checks.push({ code: "exchange", label: "Exchange path", status: "unclear", detail: "The hands were not both visible." });
    } else if (Math.min(...gaps) > 0.7) {
      checks.push({
        label: "Exchange path",
        status: "watch",
        detail: "The hands never meet. Exchange is the station, not more arm strength.",
        code: "exchange",
      });
    } else {
      checks.push({
        label: "Exchange path",
        status: "clear",
        detail: "The hands come together at least once in the clip. Still time it with a watch, not this screen.",
        code: "exchange",
      });
    }
  }

  const watch = checks.find((check) => check.status === "watch");
  const cue = !watch
    ? "Change nothing mechanical off this clip. Train the plan on the desk."
    : watch.label === "Front knee"
      ? "One cue: post the front knee. It is leaking in."
      : watch.label === "Head quiet"
        ? "One cue: keep the head quiet over the belt through the move."
        : watch.label === "Chest over pelvis"
          ? "One cue: stack the chest back over the pelvis before you add speed."
          : watch.label === "Arm slot"
            ? "One cue: find the arm slot again before any power day."
            : "One cue: glove and throwing hand meet before you worry about velocity.";

  const unclearOnly = checks.every((check) => check.status === "unclear");
  return {
    confidence: meanVis >= 0.5 && !unclearOnly ? "ok" : "low",
    summary: watch
      ? `${watch.label} is the one thing I would coach off this ${angle} clip. Ignore the rest today.`
      : "Nothing on this screen failed. Do not go hunting for a flaw.",
    checks,
    cue,
    limit: LIMIT,
    judgedIndex,
  };
}

export function cueFromChecklist(input: {
  head: "quiet" | "drift" | "unsure";
  knee: "posted" | "in" | "unsure";
  balance: "held" | "fell" | "unsure";
}): string {
  if (input.knee === "in") return "One cue: post the front knee. Your eyes saw it leak in.";
  if (input.head === "drift") return "One cue: keep the head quiet. Your eyes saw it drift.";
  if (input.balance === "fell") return "One cue: finish balanced. Your eyes saw you fall off the finish.";
  if (input.head === "unsure" && input.knee === "unsure") {
    return "Not enough to name a cue. Reshoot the whole body, side-on, one rep.";
  }
  return "Your eyes did not flag a leak. Keep the desk plan and do not add a cue.";
}
