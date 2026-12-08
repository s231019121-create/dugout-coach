import { useState } from "react";
import { copy, type CopyKey } from "@/lib/coach/copy.ts";
import { ANALYSIS_PROMPT } from "@/lib/coach/analyze.ts";
import { PHRASE_PROMPT } from "@/lib/coach/polish.ts";
import { Readings, SessionCardView } from "./card-view";
import { AthleteCard } from "./athlete-card";
import { useStudio } from "./studio-context";

export function Desk() {
  const studio = useStudio();
  const [draft, setDraft] = useState("");
  const form = studio.profile.deskForm ?? "private";
  const t = (key: CopyKey) => copy(studio.profile.locale, key);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-4">
      <div className="lg:col-span-1">
        <AthleteCard />
      </div>
      <section className="border border-line bg-paper lg:col-span-3">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="text-xl">{t("desk")}</h2>
          <button type="button" className="min-h-11 px-3 text-sm text-muted" onClick={studio.clearChat}>
            {t("clear")}
          </button>
        </div>
        <div className="grid min-h-96 content-start gap-5 px-4 py-4">
          {studio.messages.length === 0 ? (
            <p className="max-w-xl text-pretty text-muted">{t("empty")}</p>
          ) : null}
          {studio.messages.map((message) => (
            <article key={message.id} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
              <p className="text-xs tracking-widest text-muted uppercase">{message.role === "user" ? t("you") : t("coach")}</p>
              <p className="mt-2 whitespace-pre-wrap text-pretty">{message.content}</p>
              {message.role === "assistant" ? <Readings readings={message.readings} /> : null}
              {message.card ? <SessionCardView card={message.card} /> : null}
              {message.analysis ? (
                <div className="mt-3 border border-line p-3">
                  <p className="text-xs tracking-widest text-muted uppercase">
                    {message.analysisFrom === "local" ? t("fromLocal") : t("fromPrivate")}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-pretty">{message.analysis}</p>
                </div>
              ) : null}
              {message.role === "assistant" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="min-h-11 border border-line px-3 text-sm"
                    disabled={studio.analyzingId === message.id || studio.polishingId === message.id}
                    onClick={() => void studio.analyze(message.id)}
                  >
                    {studio.analyzingId === message.id ? t("analyzing") : t("analyze")}
                  </button>
                  <button
                    type="button"
                    className="min-h-11 border border-line px-3 text-sm"
                    disabled={studio.polishingId === message.id || studio.analyzingId === message.id}
                    onClick={() => void studio.polish(message.id)}
                  >
                    {studio.polishingId === message.id ? t("phrasing") : t("phrase")}
                  </button>
                  <button
                    type="button"
                    className="min-h-11 border border-line px-3 text-sm"
                    disabled={studio.polishingId === message.id || studio.analyzingId === message.id}
                    onClick={() => studio.analyzeLocal(message.id)}
                  >
                    {t("local")}
                  </button>
                  <p className="w-full text-sm text-muted">{t("analyzeNote")}</p>
                  {message.analysisError ? (
                    <div className="flex w-full flex-wrap items-center gap-2">
                      <p className="text-sm text-cardinal">{message.analysisError}</p>
                      <button
                        type="button"
                        className="min-h-11 border border-line px-3 text-sm"
                        disabled={studio.analyzingId === message.id}
                        onClick={() => void studio.analyze(message.id)}
                      >
                        {t("retryGrok")}
                      </button>
                    </div>
                  ) : null}
                  {message.polishError ? (
                    <div className="flex w-full flex-wrap items-center gap-2">
                      <p className="text-sm text-cardinal">{message.polishError}</p>
                      <button
                        type="button"
                        className="min-h-11 border border-line px-3 text-sm"
                        disabled={studio.polishingId === message.id}
                        onClick={() => void studio.polish(message.id)}
                      >
                        {t("retryGrok")}
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}
        </div>
        <form
          className="border-t border-line p-4"
          onSubmit={(event) => {
            event.preventDefault();
            studio.send(draft);
            setDraft("");
          }}
        >
          <label className="text-sm" htmlFor="ask">
            {t("ask")}
          </label>
          <textarea
            id="ask"
            suppressHydrationWarning
            className="mt-1 min-h-24 w-full border border-line bg-paper p-3 text-ink"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                studio.send(draft);
                setDraft("");
              }
            }}
            placeholder={t("askPlaceholder")}
          />
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("analyzeNote")}>
            <button
              type="button"
              className={`min-h-11 border px-3 text-sm ${form === "local" ? "border-ink" : "border-line text-muted"}`}
              onClick={() => studio.setProfile({ deskForm: "local" })}
            >
              {t("local")}
            </button>
            <button
              type="button"
              className={`min-h-11 border px-3 text-sm ${form === "private" ? "border-ink" : "border-line text-muted"}`}
              onClick={() => studio.setProfile({ deskForm: "private" })}
            >
              {t("analyze")}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="submit" className="min-h-11 bg-cardinal px-4 text-cream">
              {t("send")}
            </button>
            <button
              type="button"
              className="min-h-11 border border-line px-4 text-sm"
              disabled={studio.analyzingId != null}
              onClick={() => {
                if (form === "local") studio.analyzeFreshLocal(draft);
                else void studio.analyzeFresh(draft);
                setDraft("");
              }}
            >
              {studio.analyzingId != null ? t("analyzing") : t("analyze")}
            </button>
            <button
              type="button"
              className="min-h-11 border border-line px-4 text-sm"
              onClick={() => {
                studio.analyzeFreshLocal(draft);
                setDraft("");
              }}
            >
              {t("local")}
            </button>
          </div>
          <p className="mt-2 text-sm text-muted">{t("analyzeNote")}</p>
          <details className="mt-4 border border-line p-3">
            <summary className="cursor-pointer text-sm">{t("promptOpen")}</summary>
            <p className="mt-3 text-xs tracking-widest text-muted uppercase">{t("promptAnalyze")}</p>
            <pre className="mt-2 whitespace-pre-wrap text-sm">{ANALYSIS_PROMPT}</pre>
            <p className="mt-4 text-xs tracking-widest text-muted uppercase">{t("promptPhrase")}</p>
            <pre className="mt-2 whitespace-pre-wrap text-sm">{PHRASE_PROMPT}</pre>
          </details>
        </form>
      </section>
    </div>
  );
}
