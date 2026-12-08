import { useMemo } from "react";
import { buildReply } from "@/lib/coach/reply.ts";
import { copy } from "@/lib/coach/copy.ts";
import { AthleteCard } from "./athlete-card";
import { SessionCardView } from "./card-view";
import { useStudio } from "./studio-context";

export function PlanView() {
  const studio = useStudio();
  const reply = useMemo(
    () =>
      buildReply({
        question: "Build today's session from this chart.",
        chart: studio.chart,
        useChart: true,
        profile: studio.profile,
        history: studio.messages.map((message) => ({ role: message.role, content: message.content })),
        filmCue: studio.filmCue,
      }),
    [studio.chart, studio.profile, studio.messages, studio.filmCue],
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-4">
      <div className="lg:col-span-1">
        <AthleteCard />
      </div>
      <section className="border border-line bg-paper p-4 lg:col-span-3">
        <h2 className="text-xl">{copy(studio.profile.locale, "today")}</h2>
        <p className="mt-2 max-w-2xl text-pretty text-muted">{reply.prose}</p>
        {reply.card ? <SessionCardView card={reply.card} /> : null}
        <button type="button" className="mt-4 min-h-11 bg-cardinal px-4 text-cream" onClick={studio.adoptPlan}>
          {copy(studio.profile.locale, "keep")}
        </button>
      </section>
    </div>
  );
}
