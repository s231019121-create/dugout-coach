import { formatHour, previewLife, REGION_OPTIONS, regionFromZone, regionLabel } from "@/lib/coach/adapt.ts";
import { copy } from "@/lib/coach/copy.ts";
import type { AgeBand, GymAccess, Position, RegionId, Venue } from "@/lib/coach/types.ts";
import { useStudio } from "./studio-context";

const field = "min-h-11 w-full border border-line bg-paper px-3 text-ink";

export function AthleteCard() {
  const studio = useStudio();
  const locale = studio.profile.locale ?? "en";
  const t = (key: Parameters<typeof copy>[1]) => copy(locale, key);
  const positions: { id: Position; label: string }[] = [
    { id: "hitter", label: t("hitter") },
    { id: "pitcher", label: t("pitcher") },
    { id: "catcher", label: t("catcher") },
    { id: "runner", label: t("runner") },
    { id: "two-way", label: t("twoWay") },
  ];
  const ages: { id: AgeBand; label: string }[] = [
    { id: "youth", label: t("youth") },
    { id: "hs", label: t("hs") },
    { id: "college", label: t("college") },
    { id: "pro", label: t("pro") },
  ];
  const venues: { id: Venue; label: string }[] = [
    { id: "field", label: t("field") },
    { id: "cage", label: t("cage") },
    { id: "gym", label: t("gymPlace") },
    { id: "home", label: t("home") },
    { id: "hotel", label: t("hotel") },
  ];
  const gyms: { id: GymAccess; label: string }[] = [
    { id: "unknown", label: t("gymUnknown") },
    { id: "yes", label: t("gymYes") },
    { id: "no", label: t("gymNo") },
    { id: "already", label: t("gymAlready") },
  ];

  return (
    <section className="border border-line bg-paper p-4">
      <h2 className="text-xl">{t("athlete")}</h2>
      <p className="mt-1 text-sm text-pretty text-muted">{t("athleteLead")}</p>
      <label className="mt-4 block text-sm" htmlFor="position">
        {t("role")}
      </label>
      <select
        id="position"
        className={field}
        value={studio.profile.position}
        onChange={(event) => studio.setProfile({ position: event.target.value as Position })}
      >
        {positions.map((position) => (
          <option key={position.id} value={position.id}>
            {position.label}
          </option>
        ))}
      </select>
      <label className="mt-3 block text-sm" htmlFor="age">
        {t("age")}
      </label>
      <select
        id="age"
        className={field}
        value={studio.profile.ageBand}
        onChange={(event) => studio.setProfile({ ageBand: event.target.value as AgeBand })}
      >
        {ages.map((age) => (
          <option key={age.id} value={age.id}>
            {age.label}
          </option>
        ))}
      </select>
      <label className="mt-3 block text-sm" htmlFor="pain">
        {t("pain")}: <span className="tabular-nums">{studio.profile.pain}</span>
      </label>
      <input
        id="pain"
        suppressHydrationWarning
        className="mt-1 w-full accent-cardinal"
        type="range"
        min={0}
        max={10}
        step={1}
        value={studio.profile.pain}
        onChange={(event) => studio.setProfile({ pain: Number(event.target.value) })}
      />
      <label className="mt-3 block text-sm" htmlFor="days">
        {t("days")}
      </label>
      <select
        id="days"
        className={field}
        value={studio.profile.daysToGame}
        onChange={(event) => studio.setProfile({ daysToGame: Number(event.target.value) })}
      >
        <option value={0}>{t("gameToday")}</option>
        <option value={1}>{t("tomorrowGame")}</option>
        <option value={2}>{t("in2")}</option>
        <option value={3}>{t("in3")}</option>
      </select>

      <h3 className="mt-6 text-lg">{t("timePlace")}</h3>
      <label className="mt-3 block text-sm" htmlFor="minutes">
        {t("minutes")}
      </label>
      <select
        id="minutes"
        className={field}
        value={studio.profile.minutes ?? 75}
        onChange={(event) => studio.setProfile({ minutes: Number(event.target.value) })}
      >
        {[20, 30, 45, 60, 75, 90, 120].map((minutes) => (
          <option key={minutes} value={minutes}>
            {minutes}
          </option>
        ))}
      </select>
      <label className="mt-3 block text-sm" htmlFor="venue">
        {t("place")}
      </label>
      <select
        id="venue"
        className={field}
        value={studio.profile.venue ?? "field"}
        onChange={(event) => studio.setProfile({ venue: event.target.value as Venue })}
      >
        {venues.map((venue) => (
          <option key={venue.id} value={venue.id}>
            {venue.label}
          </option>
        ))}
      </select>
      <label className="mt-3 block text-sm" htmlFor="gym">
        {t("gym")}
      </label>
      <select
        id="gym"
        className={field}
        value={studio.profile.gym ?? "unknown"}
        onChange={(event) => studio.setProfile({ gym: event.target.value as GymAccess })}
      >
        {gyms.map((gym) => (
          <option key={gym.id} value={gym.id}>
            {gym.label}
          </option>
        ))}
      </select>
      <label className="mt-3 block text-sm" htmlFor="region">
        {t("region")}
      </label>
      <select
        id="region"
        className={field}
        value={studio.profile.region ?? "hk"}
        onChange={(event) => studio.setProfile({ region: event.target.value as RegionId })}
      >
        {REGION_OPTIONS.map((region) => (
          <option key={region.id} value={region.id}>
            {regionLabel(region.id, locale)}
          </option>
        ))}
      </select>
      <label className="mt-3 block text-sm" htmlFor="hour">
        {t("clock")}
      </label>
      <select
        id="hour"
        className={field}
        value={studio.profile.hour == null ? "" : String(studio.profile.hour)}
        onChange={(event) => studio.setProfile({ hour: event.target.value === "" ? null : Number(event.target.value) })}
      >
        <option value="">{t("clockUnset")}</option>
        {Array.from({ length: 48 }, (_, index) => index / 2).map((hour) => (
          <option key={hour} value={hour}>
            {formatHour(hour)}
          </option>
        ))}
      </select>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="min-h-11 border border-line px-3 text-sm" onClick={() => studio.setProfile({ hour: new Date().getHours() + (new Date().getMinutes() >= 30 ? 0.5 : 0) })}>
          {t("useClock")}
        </button>
        <button
          type="button"
          className="min-h-11 border border-line px-3 text-sm"
          onClick={() => {
            const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
            const now = new Date();
            studio.setProfile({
              region: regionFromZone(zone),
              hour: now.getHours() + (now.getMinutes() >= 30 ? 0.5 : 0),
            });
          }}
        >
          {t("usePlace")}
        </button>
      </div>
      <p className="mt-3 text-sm text-pretty text-muted">{previewLife(studio.profile)}</p>

      <label className="mt-4 flex min-h-11 items-center gap-2 text-sm" htmlFor="use-chart">
        <input
          id="use-chart"
          suppressHydrationWarning
          type="checkbox"
          checked={studio.useChart}
          onChange={(event) => studio.setUseChart(event.target.checked)}
        />
        {t("useChart")}
      </label>
      <label className="mt-2 block text-sm" htmlFor="chart">
        {t("chart")}
      </label>
      <textarea
        id="chart"
        suppressHydrationWarning
        className="mt-1 min-h-40 w-full border border-line bg-paper p-3 text-sm text-ink"
        value={studio.chart}
        onChange={(event) => studio.setChart(event.target.value)}
        placeholder={"Bat speed: 68 mph\nChase%: 22%\nWhiff%: 16%"}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="min-h-11 border border-line px-3 text-sm" onClick={() => studio.loadSample("power")}>
          {t("samplePower")}
        </button>
        <button type="button" className="min-h-11 border border-line px-3 text-sm" onClick={() => studio.loadSample("chase")}>
          {t("sampleChase")}
        </button>
        <button type="button" className="min-h-11 border border-line px-3 text-sm" onClick={() => studio.loadSample("catcher")}>
          {t("samplePop")}
        </button>
      </div>
    </section>
  );
}
