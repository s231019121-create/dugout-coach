import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { buildReply, cardToText } from "@/lib/coach/reply.ts";
import { SAMPLE_CATCHER, SAMPLE_CHASE, SAMPLE_POWER } from "@/lib/coach/samples.ts";
import { polishNote } from "@/lib/coach/polish.ts";
import { analyzeProblem } from "@/lib/coach/analyze.ts";
import { localRead } from "@/lib/coach/local-read.ts";
import { DEFAULT_PROFILE, type Profile, type Reading, type SessionCard, type TabId } from "@/lib/coach/types.ts";

const KEY = "dugout-coach-v1";

export type DeskMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  card: SessionCard | null;
  readings: Reading[];
  polishError?: string;
  analysis?: string;
  analysisFrom?: "private" | "local";
  analysisError?: string;
};

type Store = {
  ready: boolean;
  tab: TabId;
  setTab: (tab: TabId) => void;
  profile: Profile;
  setProfile: (patch: Partial<Profile>) => void;
  chart: string;
  setChart: (chart: string) => void;
  useChart: boolean;
  setUseChart: (useChart: boolean) => void;
  messages: DeskMessage[];
  filmCue: string | null;
  setFilmCue: (cue: string | null) => void;
  send: (question: string) => void;
  analyzeFresh: (question: string) => Promise<void>;
  analyzeFreshLocal: (question: string) => void;
  polish: (id: string) => Promise<void>;
  analyze: (id: string) => Promise<void>;
  analyzeLocal: (id: string) => void;
  polishingId: string | null;
  analyzingId: string | null;
  loadSample: (which: "power" | "chase" | "catcher") => void;
  clearChat: () => void;
  adoptPlan: () => void;
};

const Ctx = createContext<Store | null>(null);

function uid(): string {
  return crypto.randomUUID();
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<TabId>("desk");
  const [profile, setProfileState] = useState<Profile>(DEFAULT_PROFILE);
  const [chart, setChart] = useState("");
  const [useChart, setUseChart] = useState(true);
  const [messages, setMessages] = useState<DeskMessage[]>([]);
  const [filmCue, setFilmCue] = useState<string | null>(null);
  const [polishingId, setPolishingId] = useState<string | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<{
          profile: Profile;
          chart: string;
          useChart: boolean;
          messages: DeskMessage[];
          filmCue: string | null;
        }>;
        if (saved.profile) setProfileState({ ...DEFAULT_PROFILE, ...saved.profile });
        if (typeof saved.chart === "string") setChart(saved.chart);
        if (typeof saved.useChart === "boolean") setUseChart(saved.useChart);
        if (Array.isArray(saved.messages)) setMessages(saved.messages.slice(-30));
        if (typeof saved.filmCue === "string" || saved.filmCue === null) setFilmCue(saved.filmCue ?? null);
      }
    } catch {
      /* ignore a bad save */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(
      KEY,
      JSON.stringify({ profile, chart, useChart, messages: messages.slice(-30), filmCue }),
    );
  }, [ready, profile, chart, useChart, messages, filmCue]);

  const api = useMemo<Store>(() => {
    const setProfile = (patch: Partial<Profile>) => setProfileState((current) => ({ ...current, ...patch }));

    const pushReply = (question: string, history: DeskMessage[]) => {
      const reply = buildReply({
        question,
        chart,
        useChart,
        profile,
        history: history.map((message) => ({ role: message.role, content: message.content })),
        filmCue,
      });
      const next: DeskMessage[] = [
        ...history,
        { id: uid(), role: "user", content: question, card: null, readings: [] },
        {
          id: uid(),
          role: "assistant",
          content: reply.prose,
          card: reply.card,
          readings: reply.readings,
        },
      ];
      setMessages(next.slice(-30));
      setTab("desk");
    };

    return {
      ready,
      tab,
      setTab,
      profile,
      setProfile,
      chart,
      setChart,
      useChart,
      setUseChart,
      messages,
      filmCue,
      setFilmCue,
      polishingId,
      analyzingId,
      send: (question: string) => {
        const trimmed = question.trim();
        const fallback = chart.trim() && useChart ? "Read this chart and write today's session." : "";
        const asked = trimmed || fallback;
        if (!asked) return;
        pushReply(asked, messages);
      },
      analyzeFresh: async (question: string) => {
        const trimmed = question.trim();
        const fallback = chart.trim() && useChart ? "Read this chart and name the problem." : "";
        const asked = trimmed || fallback;
        if (!asked || analyzingId) return;
        const reply = buildReply({
          question: asked,
          chart,
          useChart,
          profile,
          history: messages.map((message) => ({ role: message.role, content: message.content })),
          filmCue,
        });
        const assistantId = uid();
        const next: DeskMessage[] = [
          ...messages,
          { id: uid(), role: "user", content: asked, card: null, readings: [] },
          {
            id: assistantId,
            role: "assistant",
            content: reply.prose,
            card: reply.card,
            readings: reply.readings,
          },
        ];
        setMessages(next.slice(-30));
        setTab("desk");
        setAnalyzingId(assistantId);
        const life = [
          `role ${profile.position}`,
          `age ${profile.ageBand}`,
          `pain ${profile.pain}`,
          `days to game ${profile.daysToGame}`,
          profile.minutes != null ? `minutes ${profile.minutes}` : "",
          profile.venue ? `place ${profile.venue}` : "",
          profile.gym ? `gym ${profile.gym}` : "",
          profile.region ? `region ${profile.region}` : "",
          profile.hour != null ? `local hour ${profile.hour}` : "clock not set",
        ]
          .filter(Boolean)
          .join(", ");
        const result = await analyzeProblem({
          data: {
            question: asked,
            chart: useChart ? chart : "",
            cardText: reply.card ? cardToText(reply.card) : "",
            readings: reply.readings.map((reading) => `${reading.name} ${reading.value} ${reading.unit}. ${reading.note}`).join("\n"),
            life,
            film: filmCue ?? "",
            locale: profile.locale ?? "en",
          },
        });
        setMessages((current) =>
          current.map((item) =>
            item.id !== assistantId
              ? item
              : result.ok
                ? { ...item, analysis: result.text, analysisFrom: "private" as const, analysisError: undefined }
                : {
                    ...item,
                    analysis: localRead({
                      locale: profile.locale ?? "en",
                      question: asked,
                      readings: reply.readings,
                      profile,
                      film: filmCue,
                      cardWhy: reply.card?.why ?? null,
                    }),
                    analysisFrom: "local" as const,
                    analysisError: result.error,
                  },
          ),
        );
        setAnalyzingId(null);
      },
      analyzeFreshLocal: (question: string) => {
        const trimmed = question.trim();
        const fallback = chart.trim() && useChart ? "Read this chart and name the problem." : "";
        const asked = trimmed || fallback;
        if (!asked) return;
        const reply = buildReply({
          question: asked,
          chart,
          useChart,
          profile,
          history: messages.map((message) => ({ role: message.role, content: message.content })),
          filmCue,
        });
        const text = localRead({
          locale: profile.locale ?? "en",
          question: asked,
          readings: reply.readings,
          profile,
          film: filmCue,
          cardWhy: reply.card?.why ?? null,
        });
        const next: DeskMessage[] = [
          ...messages,
          { id: uid(), role: "user", content: asked, card: null, readings: [] },
          {
            id: uid(),
            role: "assistant",
            content: reply.prose,
            card: reply.card,
            readings: reply.readings,
            analysis: text,
            analysisFrom: "local",
          },
        ];
        setMessages(next.slice(-30));
        setTab("desk");
      },
      polish: async (id: string) => {
        const index = messages.findIndex((message) => message.id === id);
        const message = messages[index];
        if (!message || message.role !== "assistant") return;
        setPolishingId(id);
        const prior = messages.slice(0, index).map((item) => ({ role: item.role, content: item.content }));
        const question = [...messages.slice(0, index)].reverse().find((item) => item.role === "user")?.content ?? "";
        const result = await polishNote({
          data: {
            question,
            cardText: message.card ? cardToText(message.card) : "",
            prose: message.content,
            chart: useChart ? chart : "",
            locale: profile.locale ?? "en",
            history: prior,
          },
        });
        setMessages((current) =>
          current.map((item) =>
            item.id !== id
              ? item
              : result.ok
                ? { ...item, content: result.text, polishError: undefined }
                : { ...item, polishError: result.error },
          ),
        );
        setPolishingId(null);
      },
      analyze: async (id: string) => {
        const index = messages.findIndex((message) => message.id === id);
        const message = messages[index];
        if (!message || message.role !== "assistant") return;
        setAnalyzingId(id);
        const question = [...messages.slice(0, index)].reverse().find((item) => item.role === "user")?.content ?? "";
        const life = [
          `role ${profile.position}`,
          `age ${profile.ageBand}`,
          `pain ${profile.pain}`,
          `days to game ${profile.daysToGame}`,
          profile.minutes != null ? `minutes ${profile.minutes}` : "",
          profile.venue ? `place ${profile.venue}` : "",
          profile.gym ? `gym ${profile.gym}` : "",
          profile.region ? `region ${profile.region}` : "",
          profile.hour != null ? `local hour ${profile.hour}` : "clock not set",
        ]
          .filter(Boolean)
          .join(", ");
        const result = await analyzeProblem({
          data: {
            question,
            chart: useChart ? chart : "",
            cardText: message.card ? cardToText(message.card) : "",
            readings: message.readings.map((reading) => `${reading.name} ${reading.value} ${reading.unit}. ${reading.note}`).join("\n"),
            life,
            film: filmCue ?? "",
            locale: profile.locale ?? "en",
          },
        });
        setMessages((current) =>
          current.map((item) =>
            item.id !== id
              ? item
              : result.ok
                ? { ...item, analysis: result.text, analysisFrom: "private" as const, analysisError: undefined }
                : {
                    ...item,
                    analysis: localRead({
                      locale: profile.locale ?? "en",
                      question,
                      readings: message.readings,
                      profile,
                      film: filmCue,
                      cardWhy: message.card?.why ?? null,
                    }),
                    analysisFrom: "local" as const,
                    analysisError: result.error,
                  },
          ),
        );
        setAnalyzingId(null);
      },
      analyzeLocal: (id: string) => {
        const index = messages.findIndex((message) => message.id === id);
        const message = messages[index];
        if (!message || message.role !== "assistant") return;
        const question = [...messages.slice(0, index)].reverse().find((item) => item.role === "user")?.content ?? "";
        const text = localRead({
          locale: profile.locale ?? "en",
          question,
          readings: message.readings,
          profile,
          film: filmCue,
          cardWhy: message.card?.why ?? null,
        });
        setMessages((current) =>
          current.map((item) => (item.id === id ? { ...item, analysis: text, analysisFrom: "local", analysisError: undefined } : item)),
        );
      },
      loadSample: (which) => {
        setChart(which === "power" ? SAMPLE_POWER : which === "chase" ? SAMPLE_CHASE : SAMPLE_CATCHER);
        setUseChart(true);
        if (which === "catcher") setProfile({ position: "catcher" });
        if (which === "power" || which === "chase") setProfile({ position: "hitter" });
      },
      clearChat: () => setMessages([]),
      adoptPlan: () => pushReply("Build today's session from this chart.", messages),
    };
  }, [ready, tab, profile, chart, useChart, messages, filmCue, polishingId, analyzingId]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStudio(): Store {
  const value = useContext(Ctx);
  if (!value) throw new Error("Studio is not mounted");
  return value;
}
