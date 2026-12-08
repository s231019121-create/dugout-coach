import { useState } from "react";
import { QUIZ, quizAt } from "@/lib/coach/quiz.ts";
import { copy } from "@/lib/coach/copy.ts";
import { useStudio } from "./studio-context";

export function QuizView() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [result, setResult] = useState("");
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState(0);
  const question = quizAt(index);
  const locale = useStudio().profile.locale;
  const t = (key: Parameters<typeof copy>[1]) => copy(locale, key);

  return (
    <section className="mx-auto max-w-2xl border border-line bg-paper p-4 sm:p-6">
      <p className="text-sm text-muted">
        {index + 1} {t("quizOf")} {QUIZ.length}
        {answered ? ` · ${correct} ${t("quizRight")} ${answered}` : ""}
      </p>
      {locale === "zh-Hant" ? <p className="mt-1 text-sm text-muted">{t("quizNote")}</p> : null}
      <h2 className="mt-2 text-2xl text-pretty">{question.prompt}</h2>
      <div className="mt-4 grid gap-2">
        {question.options.map((option) => (
          <label key={option} className="flex min-h-11 items-start gap-3 border border-line px-3 py-3 text-sm">
            <input
              type="radio"
              suppressHydrationWarning
              name="quiz"
              className="mt-1"
              checked={choice === option}
              onChange={() => setChoice(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="min-h-11 bg-cardinal px-4 text-cream"
          onClick={() => {
            if (!choice) {
              setResult(t("pick"));
              return;
            }
            const right = choice === question.answer;
            setAnswered((count) => count + 1);
            if (right) setCorrect((count) => count + 1);
            setResult(right ? `${t("right")} ${question.explanation}` : `${t("notThat")} ${question.answer}. ${question.explanation}`);
          }}
        >
          {t("submit")}
        </button>
        <button
          type="button"
          className="min-h-11 border border-line px-4"
          onClick={() => {
            setIndex((current) => (current + 1) % QUIZ.length);
            setChoice(null);
            setResult("");
          }}
        >
          {t("next")}
        </button>
      </div>
      {result ? <p className="mt-4 text-pretty text-sm">{result}</p> : null}
    </section>
  );
}
