import { useEffect, useRef, useState } from "react";
import { cueFromChecklist, type FilmAngle, type FilmReport, type FilmRole } from "@/lib/coach/film.ts";
import { copy, type CopyKey } from "@/lib/coach/copy.ts";
import { presentCue, presentReport } from "@/lib/coach/present.ts";
import type { FilmProgress } from "./pose-client";
import { useStudio } from "./studio-context";

export function FilmView() {
  const studio = useStudio();
  const locale = studio.profile.locale ?? "en";
  const t = (key: CopyKey) => copy(locale, key);
  const [angle, setAngle] = useState<FilmAngle>("side");
  const [role, setRole] = useState<FilmRole>("hitter");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<FilmProgress | null>(null);
  const [error, setError] = useState("");
  const [report, setReport] = useState<FilmReport | null>(null);
  const [image, setImage] = useState("");
  const [head, setHead] = useState<"quiet" | "drift" | "unsure">("unsure");
  const [knee, setKnee] = useState<"posted" | "in" | "unsure">("unsure");
  const [balance, setBalance] = useState<"held" | "fell" | "unsure">("unsure");
  const stageRef = useRef<HTMLDivElement>(null);
  const [elapsed, setElapsed] = useState(0);
  const eyes = presentCue(cueFromChecklist({ head, knee, balance }), locale);
  const shown = report ? presentReport(report, locale) : null;

  useEffect(() => {
    if (!busy) return;
    const started = performance.now();
    const timer = window.setInterval(() => setElapsed(performance.now() - started), 400);
    return () => window.clearInterval(timer);
  }, [busy]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="border border-line bg-paper p-4">
        <h2 className="text-xl">{t("film")}</h2>
        <p className="mt-2 text-sm text-pretty text-muted">{t("filmLead")}</p>
        <label className="mt-4 block text-sm" htmlFor="angle">
          {t("camera")}
        </label>
        <select id="angle" className="min-h-11 w-full border border-line bg-paper px-3" value={angle} onChange={(event) => setAngle(event.target.value as FilmAngle)}>
          <option value="side">{t("side")}</option>
          <option value="front">{t("front")}</option>
        </select>
        <label className="mt-3 block text-sm" htmlFor="film-role">
          {t("who")}
        </label>
        <select id="film-role" className="min-h-11 w-full border border-line bg-paper px-3" value={role} onChange={(event) => setRole(event.target.value as FilmRole)}>
          <option value="hitter">{t("hitter")}</option>
          <option value="pitcher">{t("pitcher")}</option>
          <option value="catcher">{t("catcher")}</option>
        </select>
        <label className="mt-3 block text-sm" htmlFor="film-file">
          {t("file")}
        </label>
        <input
          id="film-file"
          suppressHydrationWarning
          className="mt-1 block w-full text-sm"
          type="file"
          accept="image/*,video/*,.mp4,.mov,.m4v,.webm"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          className="mt-4 min-h-11 bg-cardinal px-4 text-cream disabled:opacity-60"
          disabled={!file || busy}
          onClick={() => {
            if (!file) return;
            setBusy(true);
            setError("");
            setProgress({ phase: "open", value: 0, max: 1, second: 0, pass: 1, elapsed: 0 });
            void import("./pose-client.ts")
              .then((mod) => mod.analyzeMedia(file, angle, role, setProgress, stageRef.current))
              .then((result) => {
                setReport(result.report);
                setImage(result.image);
              })
              .catch((reason: unknown) => {
                setReport(null);
                setImage("");
                setError(reason instanceof Error ? reason.message : "The pose model did not load. I will not invent a mechanic.");
              })
              .finally(() => {
                setBusy(false);
                setProgress(null);
              });
          }}
        >
          {busy ? t("watching") : t("readClip")}
        </button>
        <p className="mt-2 text-sm text-pretty text-muted">{t("filmWait")}</p>
        <div ref={stageRef} className="mt-4 empty:hidden" />
        {progress ? (
          <div className="mt-3">
            <p className="text-sm tabular-nums text-muted">
              {`${Math.round(elapsed / 1000)}s · `}
              {progress.phase === "open"
                ? t("opening")
                : progress.phase === "play"
                  ? `${t("playThrough")} ${progress.second.toFixed(1)}s · ${passLabel(progress.pass, locale)}`
                  : progress.phase === "close"
                    ? `${t("secondLook")} ${progress.second.toFixed(1)}s · ${progress.value}/${progress.max}`
                    : `${t("watching")} ${progress.second.toFixed(1)}s · ${progress.value}/${progress.max} · ${passLabel(progress.pass, locale)}`}
            </p>
            <progress className="mt-2 h-2 w-full accent-cardinal" value={progress.value} max={Math.max(progress.max, 1)} />
          </div>
        ) : null}
        {error ? <p className="mt-3 text-sm text-pretty text-cardinal">{error}</p> : null}
        {image ? <img src={image} alt="Judged frame with pose marks" className="mt-4 w-full border border-line" /> : null}
        {shown ? (
          <div className="mt-4">
            <p className="text-sm text-muted">{shown.confidence === "ok" ? t("confidenceOk") : t("confidenceLow")}</p>
            <p className="mt-2 text-pretty">{shown.summary}</p>
            <ul className="mt-3 grid gap-2">
              {shown.checks.map((check) => (
                <li key={check.code} className="border border-line px-3 py-2 text-sm">
                  <span className={check.status === "watch" ? "text-cardinal" : "text-ink"}>
                    {check.label}: {statusLabel(check.status, locale)}
                  </span>
                  <span className="mt-1 block text-pretty text-muted">{check.detail}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-pretty">{shown.cue}</p>
            <p className="mt-2 text-sm text-pretty text-muted">{shown.limit}</p>
            <button type="button" className="mt-3 min-h-11 border border-line px-3 text-sm" onClick={() => studio.setFilmCue(shown.cue)}>
              {t("useCue")}
            </button>
          </div>
        ) : null}
      </section>
      <section className="border border-line bg-paper p-4">
        <h2 className="text-xl">{t("eyes")}</h2>
        <p className="mt-2 text-sm text-pretty text-muted">{t("eyesLead")}</p>
        <Choice label={t("head")} value={head} options={[["quiet", t("quiet")], ["drift", t("drift")], ["unsure", t("unsure")]]} onChange={setHead} />
        <Choice label={t("knee")} value={knee} options={[["posted", t("posted")], ["in", t("leaked")], ["unsure", t("unsure")]]} onChange={setKnee} />
        <Choice label={t("finish")} value={balance} options={[["held", t("heldBalance")], ["fell", t("fell")], ["unsure", t("unsure")]]} onChange={setBalance} />
        <p className="mt-4 text-pretty">{eyes}</p>
        <button type="button" className="mt-3 min-h-11 border border-line px-3 text-sm" onClick={() => studio.setFilmCue(eyes)}>
          {t("useEye")}
        </button>
        {studio.filmCue ? (
          <p className="mt-4 text-sm text-pretty text-muted">
            {t("cueNow")} {studio.filmCue}
          </p>
        ) : null}
      </section>
    </div>
  );
}

function passLabel(pass: number, locale: "en" | "zh-Hant"): string {
  return locale === "zh-Hant" ? `第${pass}次` : `pass ${pass}`;
}

function statusLabel(status: "clear" | "watch" | "unclear", locale: "en" | "zh-Hant"): string {
  if (locale !== "zh-Hant") return status;
  if (status === "clear") return "過";
  if (status === "watch") return "要理";
  return "睇唔清";
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="mt-4">
      <legend className="text-sm">{label}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {options.map(([id, text]) => (
          <button
            key={id}
            type="button"
            className={`min-h-11 px-3 text-sm ${value === id ? "bg-ink text-cream" : "border border-line"}`}
            onClick={() => onChange(id)}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
