import { useEffect } from "react";
import { BookOpen, Clapperboard, Library, ListChecks, MessagesSquare } from "lucide-react";
import { copy, type CopyKey } from "@/lib/coach/copy.ts";
import type { Locale, TabId } from "@/lib/coach/types.ts";
import { Desk } from "./desk";
import { FilmView } from "./film-view";
import { LibraryView } from "./library-view";
import { PlanView } from "./plan-view";
import { QuizView } from "./quiz-view";
import { useStudio } from "./studio-context";

const TABS: { id: TabId; label: CopyKey; icon: typeof MessagesSquare }[] = [
  { id: "desk", label: "tabDesk", icon: MessagesSquare },
  { id: "plan", label: "tabPlan", icon: ListChecks },
  { id: "film", label: "tabFilm", icon: Clapperboard },
  { id: "quiz", label: "tabQuiz", icon: BookOpen },
  { id: "library", label: "tabLibrary", icon: Library },
];

export function StudioApp() {
  const studio = useStudio();
  const locale = studio.profile.locale ?? "en";
  const t = (key: CopyKey) => copy(locale, key);

  useEffect(() => {
    document.documentElement.lang = locale === "zh-Hant" ? "zh-Hant" : "en";
  }, [locale]);

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="border-b border-brass-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs tracking-widest text-muted uppercase">{t("kicker")}</p>
            <h1 className="text-4xl text-ink sm:text-5xl">Dugout Coach</h1>
            <p className="mt-2 max-w-2xl text-pretty text-muted">{t("lead")}</p>
          </div>
          <label className="block text-sm sm:min-w-44" htmlFor="lang">
            {t("lang")}
            <select
              id="lang"
              className="mt-1 min-h-11 w-full border border-line bg-paper px-3 text-ink"
              value={locale}
              onChange={(event) => studio.setProfile({ locale: event.target.value as Locale })}
            >
              <option value="en">English</option>
              <option value="zh-Hant">繁體中文</option>
            </select>
            <span className="mt-1 block text-xs text-muted">{t("langStandard")}</span>
          </label>
        </div>
      </header>
      <nav className="border-b border-line">
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = studio.tab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 px-3 text-sm ${active ? "bg-ink text-cream" : "text-ink"}`}
                onClick={() => studio.setTab(tab.id)}
              >
                <Icon className="size-4" aria-hidden="true" />
                {t(tab.label)}
              </button>
            );
          })}
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {studio.tab === "desk" ? <Desk /> : null}
        {studio.tab === "plan" ? <PlanView /> : null}
        {studio.tab === "film" ? <FilmView /> : null}
        {studio.tab === "quiz" ? <QuizView /> : null}
        {studio.tab === "library" ? <LibraryView /> : null}
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-10 text-sm text-pretty text-muted">{t("footer")}</footer>
    </div>
  );
}
