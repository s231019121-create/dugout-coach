import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { interpretPose, type FilmAngle, type FilmReport, type FilmRole, type FrameSample, type Joint, type Pt } from "@/lib/coach/film.ts";
import { previewPathPrefix } from "@/lib/preview-path-prefix.ts";

const INDEX: Record<Joint, number> = {
  nose: 0,
  lSh: 11,
  rSh: 12,
  lEl: 13,
  rEl: 14,
  lWr: 15,
  rWr: 16,
  lHip: 23,
  rHip: 24,
  lKn: 25,
  rKn: 26,
  lAn: 27,
  rAn: 28,
};

const VIDEO_EXT = /\.(mp4|mov|m4v|webm|mkv|avi|ogg|qt|3gp)$/i;
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|heic|heif)$/i;

export type FilmProgress = {
  phase: "open" | "scan" | "play" | "close";
  value: number;
  max: number;
  second: number;
  pass: number;
  elapsed: number;
};

function asset(path: string): string {
  const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
  return `${prefix ?? ""}${path}`;
}

let landmarker: Promise<PoseLandmarker> | null = null;

function model(): Promise<PoseLandmarker> {
  if (!landmarker) {
    landmarker = (async () => {
      const files = await FilesetResolver.forVisionTasks(asset("/vendor/mediapipe"));
      const modelAssetPath = asset("/vendor/mediapipe/pose_landmarker_lite.task");
      const options = {
        runningMode: "IMAGE" as const,
        numPoses: 1,
        minPoseDetectionConfidence: 0.08,
        minPosePresenceConfidence: 0.08,
        minTrackingConfidence: 0.08,
      };
      try {
        return await PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath, delegate: "GPU" },
          ...options,
        });
      } catch {
        return PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath, delegate: "CPU" },
          ...options,
        });
      }
    })().catch((error: unknown) => {
      landmarker = null;
      throw error;
    });
  }
  return landmarker;
}

function pointsFrom(landmarks: { x: number; y: number; visibility?: number }[] | undefined): FrameSample["pts"] {
  const pts: FrameSample["pts"] = {};
  if (!landmarks) return pts;
  for (const [joint, index] of Object.entries(INDEX) as [Joint, number][]) {
    const point = landmarks[index];
    if (!point) continue;
    pts[joint] = { x: point.x, y: point.y, v: point.visibility ?? 0 };
  }
  return pts;
}

function bodyScore(pts: FrameSample["pts"]): number {
  return Object.values(pts).filter((point) => point && point.v >= 0.3).length;
}

function paint(source: CanvasImageSource, width: number, height: number, pts: FrameSample["pts"]): string {
  const max = 720;
  const scale = Math.min(1, max / Math.max(width, 1));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const style = getComputedStyle(document.documentElement);
  ctx.strokeStyle = style.getPropertyValue("--color-cardinal").trim() || "#e23d2b";
  ctx.fillStyle = style.getPropertyValue("--color-cream").trim() || "#f4f0e6";
  ctx.lineWidth = 2;
  const spot = (point: Pt | undefined) => {
    if (!point || point.v < 0.35) return;
    ctx.beginPath();
    ctx.arc(point.x * canvas.width, point.y * canvas.height, 4, 0, Math.PI * 2);
    ctx.fill();
  };
  const line = (a: Joint, b: Joint) => {
    const start = pts[a];
    const end = pts[b];
    if (!start || !end || start.v < 0.35 || end.v < 0.35) return;
    ctx.beginPath();
    ctx.moveTo(start.x * canvas.width, start.y * canvas.height);
    ctx.lineTo(end.x * canvas.width, end.y * canvas.height);
    ctx.stroke();
  };
  line("lSh", "rSh");
  line("lHip", "rHip");
  line("lSh", "lHip");
  line("rSh", "rHip");
  line("lSh", "lEl");
  line("lEl", "lWr");
  line("rSh", "rEl");
  line("rEl", "rWr");
  line("lHip", "lKn");
  line("lKn", "lAn");
  line("rHip", "rKn");
  line("rKn", "rAn");
  Object.values(pts).forEach(spot);
  return canvas.toDataURL("image/jpeg", 0.85);
}

function isVideo(file: File): boolean {
  return file.type.startsWith("video/") || VIDEO_EXT.test(file.name);
}

function isImage(file: File): boolean {
  return file.type.startsWith("image/") || IMAGE_EXT.test(file.name);
}

async function seek(video: HTMLVideoElement, time: number): Promise<void> {
  const duration = Number.isFinite(video.duration) ? video.duration : time + 0.1;
  const target = Math.min(Math.max(0, time), Math.max(0, duration - 0.04));
  if (Math.abs(video.currentTime - target) < 0.03 && video.readyState >= 2) {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return;
  }
  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener("seeked", finish);
      resolve();
    };
    const timer = window.setTimeout(finish, 1400);
    video.addEventListener(
      "seeked",
      () => {
        window.clearTimeout(timer);
        finish();
      },
      { once: true },
    );
    try {
      video.currentTime = target;
    } catch {
      window.clearTimeout(timer);
      finish();
    }
  });
  if (video.readyState < 2) await wait(180);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

function frameCanvas(video: HTMLVideoElement): HTMLCanvasElement | null {
  if (video.videoWidth < 2 || video.videoHeight < 2) return null;
  const maxW = 640;
  const scale = Math.min(1, maxW / video.videoWidth);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(2, Math.round(video.videoHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function mount(video: HTMLVideoElement, stage: HTMLElement | null): void {
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "true");
  video.preload = "auto";
  if (stage) {
    stage.replaceChildren(video);
    video.controls = false;
    video.style.width = "100%";
    video.style.height = "auto";
    video.style.maxHeight = "420px";
    video.style.objectFit = "contain";
    video.style.background = "black";
    video.style.opacity = "1";
    video.style.position = "static";
    return;
  }
  video.style.position = "fixed";
  video.style.left = "0";
  video.style.top = "0";
  video.style.width = "220px";
  video.style.height = "124px";
  video.style.opacity = "0.02";
  video.style.pointerEvents = "none";
  video.style.zIndex = "1";
  document.body.appendChild(video);
}

async function loadVideo(file: File, stage: HTMLElement | null): Promise<{ video: HTMLVideoElement; url: string }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  mount(video, stage);
  video.src = url;
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error("I waited on this file and the browser never painted a picture. Phone HEVC .mov files often do that. Export an H.264 mp4 and read it again. I have not guessed the swing. The eye check under this panel still works."));
    }, 45000);
    const ready = () => {
      if (video.videoWidth > 0 && (video.readyState >= 2 || video.currentTime > 0)) {
        window.clearTimeout(timer);
        resolve();
      }
    };
    video.addEventListener("loadedmetadata", ready);
    video.addEventListener("loadeddata", ready);
    video.addEventListener("canplay", ready);
    video.addEventListener("resize", ready);
    video.addEventListener("error", () => {
      window.clearTimeout(timer);
      reject(new Error("I could not decode this video after waiting on it. Phone HEVC .mov files often fail here. Export an H.264 mp4. I have not guessed the swing. The eye check under this panel still works."));
    });
    video.load();
  });
  try {
    await video.play();
    await wait(180);
    video.pause();
  } catch {
    /* a blocked play is fine once a frame exists */
  }
  if (video.videoWidth < 2) {
    await wait(600);
  }
  return { video, url };
}

function sampleTimes(duration: number): number[] {
  const finite = Number.isFinite(duration) && duration > 0.2 ? duration : 8;
  const span = Math.min(finite, 90);
  const step = span > 45 ? 0.45 : span > 15 ? 0.22 : 0.12;
  const times: number[] = [];
  for (let t = 0.04; t < span - 0.03; t += step) times.push(Number(t.toFixed(2)));
  if (!times.length) times.push(0);
  return times.slice(0, 72);
}

function denseAround(center: number, duration: number): number[] {
  const times: number[] = [];
  for (let t = center - 0.8; t <= center + 0.8; t += 0.1) {
    if (t >= 0 && t < duration) times.push(Number(t.toFixed(2)));
  }
  return times;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function painted(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  const size = 12;
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(Math.floor(canvas.width / 2) - 4, Math.floor(canvas.height / 2) - 4, size, size).data;
  } catch {
    return true;
  }
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += (data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0);
  return sum > 80;
}

async function detectFrame(
  pose: PoseLandmarker,
  video: HTMLVideoElement,
  time: number,
  deep: boolean,
): Promise<{ sample: FrameSample; canvas: HTMLCanvasElement | null }> {
  const tries = deep ? 4 : 2;
  let canvas: HTMLCanvasElement | null = null;
  for (let attempt = 0; attempt < tries; attempt += 1) {
    await seek(video, time);
    canvas = frameCanvas(video);
    if (canvas && painted(canvas)) break;
    await wait(200 + attempt * 180);
    canvas = frameCanvas(video);
    if (canvas && painted(canvas)) break;
  }
  if (!canvas) return { sample: { t: time, pts: {} }, canvas: null };
  let pts = readPose(pose, canvas, video);
  if (deep && bodyScore(pts) < 4) {
    const boosted = boost(canvas);
    const again = readPose(pose, boosted, null);
    if (bodyScore(again) > bodyScore(pts)) pts = again;
  }
  if (deep && bodyScore(pts) < 4) {
    const crop = centerCrop(canvas);
    const again = readPose(pose, crop, null);
    if (bodyScore(again) > bodyScore(pts)) pts = again;
  }
  return { sample: { t: time, pts }, canvas };
}

function readPose(pose: PoseLandmarker, source: HTMLCanvasElement | HTMLVideoElement, video: HTMLVideoElement | null): FrameSample["pts"] {
  let pts: FrameSample["pts"] = {};
  try {
    pts = pointsFrom(pose.detect(source).landmarks[0]);
  } catch {
    pts = {};
  }
  if (video && bodyScore(pts) < 4) {
    try {
      const direct = pointsFrom(pose.detect(video).landmarks[0]);
      if (bodyScore(direct) > bodyScore(pts)) pts = direct;
    } catch {
      /* the canvas read stands */
    }
  }
  return pts;
}

function boost(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const next = document.createElement("canvas");
  next.width = canvas.width;
  next.height = canvas.height;
  const ctx = next.getContext("2d");
  if (!ctx) return canvas;
  ctx.filter = "contrast(1.45) brightness(1.2)";
  ctx.drawImage(canvas, 0, 0);
  return next;
}

function centerCrop(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const next = document.createElement("canvas");
  next.width = Math.max(canvas.width, 960);
  next.height = Math.round(next.width * (canvas.height / Math.max(canvas.width, 1)));
  const ctx = next.getContext("2d");
  if (!ctx) return canvas;
  const side = 0.62;
  const sx = canvas.width * (1 - side) / 2;
  const sy = canvas.height * (1 - side) / 2;
  ctx.drawImage(canvas, sx, sy, canvas.width * side, canvas.height * side, 0, 0, next.width, next.height);
  return next;
}

const SCREEN_LIMIT = "This is a pose screen from a phone camera. It is not exit velocity, spin rate, pop time, or a medical opinion.";

function missedReport(detail: string, watch: FilmReport["watch"]): { report: FilmReport; image: string } {
  return {
    image: "",
    report: {
      confidence: "low",
      summary: "",
      checks: [{ code: "body", label: "Body in frame", status: "unclear", detail }],
      cue: "Reshoot so the whole athlete is in the picture, head to feet, one swing, camera still.",
      limit: SCREEN_LIMIT,
      judgedIndex: 0,
      watch,
    },
  };
}

export async function analyzeMedia(
  file: File,
  angle: FilmAngle,
  role: FilmRole,
  onProgress?: (progress: FilmProgress) => void,
  stage?: HTMLElement | null,
): Promise<{ report: FilmReport; image: string }> {
  const started = performance.now();
  const pose = await model();
  try {
    if (isImage(file) && !isVideo(file)) return await analyzeStill(pose, file, angle, role, onProgress, started);
    if (isVideo(file) || !file.type) return await analyzeVideo(pose, file, angle, role, onProgress, stage ?? null, started);
    return await analyzeStill(pose, file, angle, role, onProgress, started);
  } catch (error) {
    if (isImage(file)) {
      try {
        return await analyzeStill(pose, file, angle, role, onProgress, started);
      } catch {
        /* the video error is the one to keep */
      }
    }
    const detail = error instanceof Error ? error.message : "This file never painted a frame, so I will not invent a mechanic.";
    return missedReport(detail, {
      seconds: 0,
      sampled: 0,
      kept: 0,
      passes: 1,
      elapsedMs: Math.round(performance.now() - started),
    });
  }
}

function noteProgress(
  onProgress: ((progress: FilmProgress) => void) | undefined,
  started: number,
  phase: FilmProgress["phase"],
  value: number,
  max: number,
  second: number,
  pass: number,
): void {
  onProgress?.({ phase, value, max, second, pass, elapsed: Math.round(performance.now() - started) });
}

async function analyzeVideo(
  pose: PoseLandmarker,
  file: File,
  angle: FilmAngle,
  role: FilmRole,
  onProgress: ((progress: FilmProgress) => void) | undefined,
  stage: HTMLElement | null,
  started: number,
): Promise<{ report: FilmReport; image: string }> {
  noteProgress(onProgress, started, "open", 0, 1, 0, 1);
  const { video, url } = await loadVideo(file, stage);
  try {
    const duration = Number.isFinite(video.duration) && video.duration > 0.25 ? video.duration : 12;
    const bag = emptyBag();
    let passes = 1;
    const bodies = () => bag.samples.filter((sample) => bodyScore(sample.pts) >= 4).length;

    const played = await playThrough(pose, video, duration, bag, (second, value, max) => {
      noteProgress(onProgress, started, "play", value, max, second, passes);
    });

    if (played < 4 || bodies() < 8) {
      passes += 1;
      const times = sampleTimes(duration);
      await scanTimes(pose, video, times, bag, true, (index, time) => {
        noteProgress(onProgress, started, "scan", index + 1, times.length, time, passes);
      });
    } else if (bag.motion >= 0) {
      passes += 1;
      const extra = denseAround(bag.motionAt, duration);
      await scanTimes(pose, video, extra, bag, true, (index, time) => {
        noteProgress(onProgress, started, "close", index + 1, Math.max(extra.length, 1), time, passes);
      });
    }

    if (bodies() < 6) {
      passes += 1;
      const center = bag.motion >= 0 ? bag.motionAt : Math.min(duration * 0.4, 3);
      const extra = denseAround(center, duration);
      await scanTimes(pose, video, extra, bag, true, (index, time) => {
        noteProgress(onProgress, started, "close", index + 1, Math.max(extra.length, 1), time, passes);
      });
    }

    if (bodies() < 3) {
      passes += 1;
      await contrastPass(pose, video, bag, (index, total, time) => {
        noteProgress(onProgress, started, "close", index, total, time, passes);
      });
    }

    if (bodies() < 3 && played < 4) {
      passes += 1;
      await playThrough(pose, video, Math.min(duration, 20), bag, (second, value, max) => {
        noteProgress(onProgress, started, "play", value, max, second, passes);
      });
    }

    const ranked = bag.samples.filter((sample) => bodyScore(sample.pts) >= 4);
    const usable = ranked.length ? ranked : bag.samples.filter((sample) => bodyScore(sample.pts) >= 2);
    const watched = Number(Math.min(duration, Math.max(...bag.samples.map((sample) => sample.t), 0)).toFixed(1));
    const elapsedMs = Math.round(performance.now() - started);
    const watch = { seconds: watched, sampled: bag.samples.length, kept: usable.length, passes, elapsedMs };
    const shot = bag.bestCanvas ?? bag.lastCanvas;
    const image = shot ? paint(shot, shot.width, shot.height, usable.length ? bag.bestPts : {}) : "";

    if (!usable.length) {
      const empty = missedReport(
        `I stayed with this file for ${Math.max(1, Math.round(elapsedMs / 1000))} seconds, ${passes} passes, and ${bag.samples.length} frames covering ${watched}s of the clip. A body never stayed visible, so I will not invent a swing. Light the athlete, keep head to feet in frame, and hold the camera still.`,
        watch,
      );
      return { ...empty, image };
    }

    const report = interpretPose(usable, angle, role);
    report.watch = watch;
    if (ranked.length === 0) report.confidence = "low";
    return { report, image };
  } finally {
    URL.revokeObjectURL(url);
    video.pause();
    video.remove();
  }
}

type Bag = {
  samples: FrameSample[];
  bestScore: number;
  bestCanvas: HTMLCanvasElement | null;
  bestPts: FrameSample["pts"];
  lastCanvas: HTMLCanvasElement | null;
  motionAt: number;
  motion: number;
};

function emptyBag(): Bag {
  return { samples: [], bestScore: -1, bestCanvas: null, bestPts: {}, lastCanvas: null, motionAt: 0, motion: -1 };
}

function keepGrab(bag: Bag, grabbed: { sample: FrameSample; canvas: HTMLCanvasElement | null }): void {
  const prev = bag.samples[bag.samples.length - 1];
  bag.samples.push(grabbed.sample);
  if (grabbed.canvas) bag.lastCanvas = grabbed.canvas;
  const score = bodyScore(grabbed.sample.pts);
  if (score > bag.bestScore && grabbed.canvas) {
    bag.bestScore = score;
    bag.bestCanvas = grabbed.canvas;
    bag.bestPts = grabbed.sample.pts;
  }
  const a = prev?.pts.rWr ?? prev?.pts.lWr;
  const b = grabbed.sample.pts.rWr ?? grabbed.sample.pts.lWr;
  if (a && b && a.v >= 0.25 && b.v >= 0.25 && prev) {
    const speed = Math.hypot(a.x - b.x, a.y - b.y) / Math.max(0.05, grabbed.sample.t - prev.t);
    if (speed > bag.motion) {
      bag.motion = speed;
      bag.motionAt = grabbed.sample.t;
    }
  }
}

async function scanTimes(
  pose: PoseLandmarker,
  video: HTMLVideoElement,
  times: number[],
  bag: Bag,
  deep: boolean,
  onStep: (index: number, time: number) => void,
): Promise<void> {
  for (let index = 0; index < times.length; index += 1) {
    const time = times[index] ?? 0;
    onStep(index, time);
    keepGrab(bag, await detectFrame(pose, video, time, deep && index % 4 === 0));
    await wait(0);
  }
}

async function playThrough(
  pose: PoseLandmarker,
  video: HTMLVideoElement,
  duration: number,
  bag: Bag,
  onStep: (second: number, value: number, max: number) => void,
): Promise<number> {
  const span = Math.min(Math.max(duration, 1), 40);
  const maxSteps = Math.max(12, Math.round(span / 0.15));
  let mode: "VIDEO" | "IMAGE" = "IMAGE";
  try {
    await pose.setOptions({ runningMode: "VIDEO" });
    mode = "VIDEO";
  } catch {
    mode = "IMAGE";
  }
  try {
    video.currentTime = 0;
  } catch {
    /* some files only move once play() starts */
  }
  try {
    await video.play();
  } catch {
    if (mode === "VIDEO") {
      try {
        await pose.setOptions({ runningMode: "IMAGE" });
      } catch {
        /* leave it; the scan pass uses canvas detect and will recreate if needed */
      }
    }
    return 0;
  }
  const deadline = performance.now() + span * 1000 + 4000;
  const started = performance.now();
  let steps = 0;
  let lastGrab = -1;
  let emptyStreak = 0;
  let sawAdvance = false;
  try {
    while (performance.now() < deadline && steps < maxSteps + 6) {
      await nextPresentedFrame(video);
      if (!sawAdvance && video.paused && performance.now() - started > 1200) {
        try {
          await video.play();
        } catch {
          break;
        }
      }
      const now = video.currentTime;
      if (now > 0.04) sawAdvance = true;
      if (video.ended || (video.paused && sawAdvance)) break;
      if (now >= span - 0.04) break;
      if (now - lastGrab < 0.14) continue;
      lastGrab = now;
      steps += 1;
      onStep(now, steps, maxSteps);
      const canvas = frameCanvas(video);
      let pts: FrameSample["pts"] = {};
      try {
        if (mode === "VIDEO") {
          pts = pointsFrom(pose.detectForVideo(video, performance.now()).landmarks[0]);
        } else if (canvas) {
          pts = pointsFrom(pose.detect(canvas).landmarks[0]);
        }
      } catch {
        pts = {};
      }
      if (bodyScore(pts) < 3 && canvas && mode === "IMAGE") {
        pts = readPose(pose, canvas, null);
      }
      if (bodyScore(pts) < 3) emptyStreak += 1;
      else emptyStreak = 0;
      if (emptyStreak >= 5 && mode === "VIDEO") {
        try {
          await pose.setOptions({ runningMode: "IMAGE" });
          mode = "IMAGE";
          video.pause();
          try {
            await video.play();
          } catch {
            break;
          }
        } catch {
          mode = "VIDEO";
        }
        emptyStreak = 0;
      }
      keepGrab(bag, { sample: { t: Number(now.toFixed(2)), pts }, canvas });
    }
  } finally {
    video.pause();
    if (mode === "VIDEO") {
      try {
        await pose.setOptions({ runningMode: "IMAGE" });
      } catch {
        landmarker = null;
      }
    }
  }
  return steps;
}

function nextPresentedFrame(video: HTMLVideoElement): Promise<void> {
  const withFrame = video as HTMLVideoElement & {
    requestVideoFrameCallback?: (callback: () => void) => number;
  };
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, 480);
    if (typeof withFrame.requestVideoFrameCallback === "function") {
      withFrame.requestVideoFrameCallback(() => {
        window.clearTimeout(timer);
        resolve();
      });
      return;
    }
    requestAnimationFrame(() => {
      window.clearTimeout(timer);
      resolve();
    });
  });
}

async function contrastPass(
  pose: PoseLandmarker,
  video: HTMLVideoElement,
  bag: Bag,
  onStep: (index: number, total: number, time: number) => void,
): Promise<void> {
  const picks = bag.samples.filter((_, index) => index % Math.max(1, Math.floor(bag.samples.length / 8)) === 0).slice(0, 8);
  const times = picks.length ? picks.map((sample) => sample.t) : [0, Math.min(1, (video.duration || 2) / 2)];
  for (let index = 0; index < times.length; index += 1) {
    const time = times[index] ?? 0;
    onStep(index + 1, times.length, time);
    await seek(video, time);
    const canvas = frameCanvas(video);
    if (!canvas) continue;
    const boosted = document.createElement("canvas");
    boosted.width = canvas.width;
    boosted.height = canvas.height;
    const ctx = boosted.getContext("2d");
    if (!ctx) continue;
    ctx.filter = "contrast(1.4) brightness(1.18)";
    ctx.drawImage(canvas, 0, 0);
    let pts: FrameSample["pts"] = {};
    try {
      pts = pointsFrom(pose.detect(boosted).landmarks[0]);
    } catch {
      pts = {};
    }
    if (bodyScore(pts) < 4) {
      const wide = document.createElement("canvas");
      wide.width = Math.max(canvas.width, 960);
      wide.height = Math.round(canvas.height * (wide.width / canvas.width));
      wide.getContext("2d")?.drawImage(canvas, 0, 0, wide.width, wide.height);
      try {
        const again = pointsFrom(pose.detect(wide).landmarks[0]);
        if (bodyScore(again) > bodyScore(pts)) pts = again;
      } catch {
        /* keep the boosted read */
      }
    }
    keepGrab(bag, { sample: { t: time, pts }, canvas: boosted });
  }
}

async function analyzeStill(
  pose: PoseLandmarker,
  file: File,
  angle: FilmAngle,
  role: FilmRole,
  onProgress?: (progress: FilmProgress) => void,
  started = performance.now(),
): Promise<{ report: FilmReport; image: string }> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = url;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Could not read that picture. Use a jpg or png. I have not guessed a mechanic."));
    });
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 960 / Math.max(image.naturalWidth, 1));
    canvas.width = Math.max(2, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(2, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const sources: (HTMLImageElement | HTMLCanvasElement)[] = [image];
    if (ctx) {
      sources.push(canvas);
      sources.push(boost(canvas));
      sources.push(centerCrop(canvas));
      const bright = document.createElement("canvas");
      bright.width = canvas.width;
      bright.height = canvas.height;
      const brightCtx = bright.getContext("2d");
      if (brightCtx) {
        brightCtx.filter = "brightness(1.35) contrast(1.1)";
        brightCtx.drawImage(canvas, 0, 0);
        sources.push(bright);
      }
    }
    const looks: FrameSample["pts"][] = [];
    for (let index = 0; index < sources.length; index += 1) {
      noteProgress(onProgress, started, index === 0 ? "scan" : "close", index + 1, sources.length, 0, index + 1);
      const source = sources[index];
      if (!source) continue;
      try {
        looks.push(pointsFrom(pose.detect(source).landmarks[0]));
      } catch {
        looks.push({});
      }
      await wait(160);
    }
    let pts: FrameSample["pts"] = {};
    for (const look of looks) {
      if (bodyScore(look) > bodyScore(pts)) pts = look;
    }
    const sample = { t: 0, pts };
    const report = interpretPose(bodyScore(pts) >= 2 ? [sample] : [sample], angle, role);
    report.watch = {
      seconds: 0,
      sampled: looks.length,
      kept: bodyScore(pts) >= 2 ? 1 : 0,
      passes: looks.length,
      elapsedMs: Math.round(performance.now() - started),
    };
    if (report.watch.kept === 0) {
      report.summary = "";
      report.confidence = "low";
      report.checks = [
        {
          code: "body",
          label: "Body in frame",
          status: "unclear",
          detail: `I looked at this still ${looks.length} different ways over ${Math.max(1, Math.round((report.watch.elapsedMs ?? 0) / 1000))} seconds. A body never registered, so I will not invent a mechanic.`,
        },
      ];
    }
    return { report, image: paint(image, image.naturalWidth, image.naturalHeight, pts) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
