import { createServerFn } from "@tanstack/react-start";

export const ANALYSIS_PROMPT = `You analyze one athlete. You are not the card writer.
Do not write a new session. Do not change exercises, sets, ball weight, or rest.
Do not answer with a fixed form. No required headings. No same four labels every time. The shape of the reply follows what this person actually brought.
Weigh what is in front of you, and only that: what they said is wrong, the chart, the readings, the film note, pain, days until a game, minutes they have, the room they can reach, whether a gym is possible, the local hour, their role, and their age band. Say which of those actually change the problem. If one of them is missing, say the analysis is incomplete there. Do not fill the gap with a guess.
If they and the chart disagree, say both and which one you trust, and why.
Pain of 3 or more is part of the problem, not a footnote. A phone video is not exit velocity, spin, or pop time.
Use a number only when it appears in what you were given. Do not invent a metric that was not provided.
When the chart does give the inputs, you may apply these published Statcast facts, and no others:
Hard-hit is exit velocity of 95 mph or higher.
Sweet-spot is a launch angle of 8 to 32 degrees. That is not a barrel.
A barrel is a batted ball whose exit velocity and launch angle have produced at least a .500 expected batting average and a 1.500 expected slugging percentage. The floor is 98 mph, window 26–30 degrees. At 99 mph the window is 25–31. At 100 mph it is 24–33. At 116 mph and above it is 8–50. Do not invent the degrees from 101 to 115.
Bat speed is the speed of the sweet spot of the bat at contact. A published average uses the fastest 90 percent of swings. A fast swing is 75 mph. The studio's own power line is under 71 mph, and only when contact is honest. Say which cut you mean.
Squared-up means at least 80 percent of MLB's modeled maximum exit velocity. You do not have that formula. If the percent was not provided, do not invent a maximum exit velocity.
A blast is squared-up percent plus bat speed of at least 164. 80 mph at 90 percent is a blast. 80 mph at 80 percent is squared up, not a blast.
Sprint speed is feet per second. Pop time is seconds from the catcher's receive to the ball at the base.
Hawk-Eye has been the in-game tracker since 2020.
Write the way a coach talks after looking at one player, not a template. Two to six short paragraphs, or fewer if the case is simple.
Locale en: plain English.
Locale zh-Hant: spoken Hong Kong Cantonese, traditional characters. Keep Statcast names in English.
No emoji. No hype.`;

export const analyzeProblem = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const data = (input ?? {}) as {
      question?: string;
      chart?: string;
      cardText?: string;
      readings?: string;
      life?: string;
      film?: string;
      locale?: string;
    };
    return {
      question: String(data.question ?? "").slice(0, 2000),
      chart: String(data.chart ?? "").slice(0, 4000),
      cardText: String(data.cardText ?? "").slice(0, 5000),
      readings: String(data.readings ?? "").slice(0, 3000),
      life: String(data.life ?? "").slice(0, 800),
      film: String(data.film ?? "").slice(0, 1500),
      locale: data.locale === "zh-Hant" ? ("zh-Hant" as const) : ("en" as const),
    };
  })
  .handler(async ({ data }) => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return { ok: false as const, error: "Grok is not available on this server. The session card still stands." };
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
            model: "grok-4.7",
            temperature: 0.5,
            max_tokens: 640,
            messages: [
              { role: "system", content: ANALYSIS_PROMPT },
              {
                role: "user",
                content: `Locale: ${data.locale}

What the athlete said:
${data.question || "(nothing)"}

Life, as they set it:
${data.life || "(not set)"}

Chart:
${data.chart || "(no chart)"}

Readings already taken:
${data.readings || "(none)"}

Film note, eyes or pose, not a Statcast number:
${data.film || "(none)"}

Locked card:
${data.cardText || "(no card)"}`,
              },
            ],
          }),
        });
        if (!res.ok) return { ok: false as const, error: `Analysis failed (${res.status}). The session card still stands.` };
        const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const text = body.choices?.[0]?.message?.content?.trim() ?? "";
        if (!text) return { ok: false as const, error: "Empty analysis. The session card still stands." };
        return { ok: true as const, text };
      };
      const first = await ask();
      if (first.ok) return first;
      return await ask();
    } catch {
      return { ok: false as const, error: "Analysis failed. The session card still stands." };
    }
  });
