import { useMemo, useState } from "react";
import { CATEGORIES, searchMetrics, type Category } from "@/lib/coach/metrics.ts";
import { copy } from "@/lib/coach/copy.ts";
import { useStudio } from "./studio-context";

export function LibraryView() {
  const locale = useStudio().profile.locale;
  const t = (key: Parameters<typeof copy>[1]) => copy(locale, key);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "All">("All");
  const metrics = useMemo(() => {
    const found = searchMetrics(query);
    return category === "All" ? found : found.filter((metric) => metric.category === category);
  }, [query, category]);

  return (
    <section>
      <div className="border border-line bg-paper p-4">
        <h2 className="text-xl">{t("library")}</h2>
        <p className="mt-1 max-w-2xl text-sm text-pretty text-muted">{t("libraryLead")}</p>
        <label className="mt-4 block text-sm" htmlFor="metric-search">
          {t("search")}
        </label>
        <input
          id="metric-search"
          suppressHydrationWarning
          className="mt-1 min-h-11 w-full border border-line bg-paper px-3"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
        />
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <Filter label={t("all")} active={category === "All"} onClick={() => setCategory("All")} />
          {CATEGORIES.map((item) => (
            <Filter key={item} label={item} active={category === item} onClick={() => setCategory(item)} />
          ))}
        </div>
        <p className="mt-3 text-sm tabular-nums text-muted">{metrics.length} {t("shown")}</p>
      </div>
      <div className="mt-4 grid gap-3">
        {metrics.map((metric) => (
          <article key={metric.id} className="border border-line bg-paper p-4">
            <p className="text-xs tracking-widest text-muted uppercase">{metric.category}</p>
            <h3 className="mt-1 text-2xl">
              {metric.name} <span className="text-lg text-muted">{metric.zh}</span>
            </h3>
            <p className="mt-2 text-pretty text-sm">{metric.about}</p>
            <p className="mt-2 text-pretty text-sm text-muted">{metric.band}</p>
          </article>
        ))}
        {metrics.length === 0 ? <p className="text-sm text-muted">{t("noMatch")}</p> : null}
      </div>
    </section>
  );
}

function Filter({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 shrink-0 px-3 text-sm ${active ? "bg-ink text-cream" : "border border-line bg-paper text-ink"}`}
    >
      {label}
    </button>
  );
}
