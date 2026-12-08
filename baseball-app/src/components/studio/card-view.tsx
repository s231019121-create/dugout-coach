import { copy, type CopyKey } from "@/lib/coach/copy.ts";
import type { Reading, SessionCard } from "@/lib/coach/types.ts";
import { useStudio } from "./studio-context";

function tagClass(tag: Reading["tag"]): string {
  if (tag === "watch") return "text-cardinal";
  if (tag === "good") return "text-ink";
  return "text-muted";
}

export function Readings({ readings }: { readings: Reading[] }) {
  const locale = useStudio().profile.locale;
  const t = (key: CopyKey) => copy(locale, key);
  if (!readings.length) return null;
  return (
    <div className="mt-4 overflow-x-auto border border-line">
      <table className="w-full min-w-lg text-left text-sm">
        <thead className="bg-cream text-muted">
          <tr>
            <th className="px-3 py-2 font-medium">{t("metric")}</th>
            <th className="px-3 py-2 font-medium">{t("value")}</th>
            <th className="px-3 py-2 font-medium">{t("read")}</th>
          </tr>
        </thead>
        <tbody>
          {readings.map((reading) => (
            <tr key={reading.id} className="border-t border-line">
              <td className="px-3 py-2">{reading.name}</td>
              <td className="px-3 py-2 tabular-nums">
                {reading.value}
                {reading.unit === "%" ? "%" : reading.unit === "rate" || reading.unit === "count" ? "" : ` ${reading.unit}`}
              </td>
              <td className={`px-3 py-2 ${tagClass(reading.tag)}`}>{reading.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SessionCardView({ card }: { card: SessionCard }) {
  const locale = useStudio().profile.locale;
  const t = (key: CopyKey) => copy(locale, key);
  return (
    <div className="mt-4 border border-line bg-cream">
      <div className="border-b border-brass-line px-4 py-3">
        <p className="text-xs tracking-widest text-muted uppercase">{t("session")}</p>
        <h3 className="mt-1 text-2xl text-ink">{card.title}</h3>
      </div>
      <div className="grid gap-4 px-4 py-4">
        {card.blocks.map((block) => (
          <section key={block.title}>
            <h4 className="text-sm font-medium text-ink">{block.title}</h4>
            <ul className="mt-1 list-disc pl-5 text-sm text-pretty text-ink">
              {block.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        {card.held?.length ? (
          <section>
            <h4 className="text-sm font-medium text-ink">{t("held")}</h4>
            <ul className="mt-1 list-disc pl-5 text-sm text-pretty">
              {card.held.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ) : null}
        <section>
          <h4 className="text-sm font-medium text-ink">{t("after")}</h4>
          <ul className="mt-1 list-disc pl-5 text-sm text-pretty">
            {card.after.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
        <section>
          <h4 className="text-sm font-medium text-ink">{t("health")}</h4>
          <ul className="mt-1 list-disc pl-5 text-sm text-pretty">
            {card.health.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
        <p className="text-sm text-pretty">
          <span className="font-medium">{t("tomorrow")} </span>
          {card.tomorrow}
        </p>
        {card.need.length ? (
          <p className="text-sm text-pretty text-muted">
            {t("stillNeed")} {card.need.join(" ")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
