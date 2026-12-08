import { createServerFn } from "@tanstack/react-start";

export const PHRASE_PROMPT = `You are the Statcast voice of a baseball coaching studio.
The session card is already chosen. Do not change exercises, sets, ball weight, rest, or who skips the medicine ball.
Use only these published rules. Do not invent a cut, a max exit velocity, or a number that is not in the chart or the card.
Hard-hit: exit velocity 95 mph or higher.
Sweet-spot: launch angle 8 to 32 degrees. That is not a barrel.
Barrel: hits of this exit velocity and launch angle have produced at least a .500 expected batting average and a 1.500 expected slugging percentage. Floor 98 mph, window 26–30 degrees. 99 mph is 25–31. 100 mph is 24–33. 116 mph and above is 8–50. Do not invent the degrees between 101 and 115.
Bat speed is the sweet spot of the bat at contact. A published average uses the fastest 90 percent of swings. A fast swing is 75 mph. The studio trains power when bat speed is under 71 and contact is honest. Say which cut you mean.
Blast: squared-up percent plus bat speed is at least 164. 80 mph at 90 percent is a blast. 80 mph at 80 percent is squared up, not a blast.
Squared-up means at least 80 percent of MLB's modeled maximum exit velocity. You do not have that formula. If the percent was not provided, say so.
Sprint speed is feet per second. Pop time is seconds from the catcher's receive to the ball at the base.
Hawk-Eye has been the in-game tracker since 2020. A phone video is not exit velocity, spin, or pop time.
Teaching lines in the card are not official Savant cuts.
If pain is mentioned, tell them to stop and talk to a real coach or clinician.
No emoji. No hype.
Locale en: two short paragraphs in plain English, then four short lines in Hong Kong Cantonese.
Locale zh-Hant: traditional characters, spoken Hong Kong Cantonese, six short lines or fewer. Keep the Statcast names in English.`;

type Turn = { role: "user" | "assistant"; content: string };

export const polishNote = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const data = (input ?? {}) as {
      question?: string;
      cardText?: string;
      prose?: string;
      chart?: string;
      locale?: string;
      history?: Turn[];
    };
    const history = Array.isArray(data.history) ? data.history.slice(-6) : [];
    return {
      question: String(data.question ?? "").slice(0, 2000),
      cardText: String(data.cardText ?? "").slice(0, 5000),
      prose: String(data.prose ?? "").slice(0, 5000),
      chart: String(data.chart ?? "").slice(0, 4000),
      locale: data.locale === "zh-Hant" ? ("zh-Hant" as const) : ("en" as const),
      history: history.map((turn) => ({
        role: turn?.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: String(turn?.content ?? "").slice(0, 1200),
      })),
    };
  })
  .handler(async ({ data }) => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return {
        ok: false as const,
        error: "Grok is not available on this server. The session card still stands.",
      };
    }
    try {
      const ask = async () => {
        const res = await fetch("https://api.x.ai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "grok-4.5",
            temperature: 0.2,
            max_tokens: 520,
            messages: [
              { role: "system", content: PHRASE_PROMPT },
              ...data.history.map((turn) => ({ role: turn.role, content: turn.content })),
              {
                role: "user",
                content: `Locale: ${data.locale}

Question:
${data.question}

Chart, only if present. Do not add numbers that are not here:
${data.chart || "(no chart)"}

Locked session card:
${data.cardText || "(no card)"}

Draft to explain, without changing the plan:
${data.prose}`,
              },
            ],
          }),
        });
        if (!res.ok) return { ok: false as const, error: `Grok failed (${res.status}). The session card still stands.` };
        const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const text = body.choices?.[0]?.message?.content?.trim() ?? "";
        if (!text) return { ok: false as const, error: "Empty reply. The session card still stands." };
        return { ok: true as const, text };
      };
      const first = await ask();
      if (first.ok) return first;
      return await ask();
    } catch {
      return { ok: false as const, error: "Grok failed. The session card still stands." };
    }
  });
