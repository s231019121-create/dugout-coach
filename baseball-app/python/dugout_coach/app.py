"""Gradio shell for the GitHub / Colab form. The engine does the coaching."""

from __future__ import annotations

import os

import gradio as gr

from .engine import QUIZ, answer_quiz, build_reply, card_text, search_metrics

POSITIONS = ["hitter", "pitcher", "catcher", "runner", "two-way"]
AGES = ["youth", "hs", "college", "pro"]


def _profile(position, age, pain, days):
    return {
        "position": position,
        "age_band": age,
        "pain": int(pain),
        "days_to_game": int(days),
    }


def chat(message, chart, use_chart, position, age, pain, days, history):
    history = history or []
    asked = (message or "").strip()
    if not asked and use_chart and (chart or "").strip():
        asked = "Read this chart and write today's session."
    if not asked:
        return history, ""
    reply = build_reply(asked, chart or "", bool(use_chart), _profile(position, age, pain, days), history)
    text = reply["prose"]
    if reply["card"]:
        text = text + "\n\n" + card_text(reply["card"])
    history = history + [
        {"role": "user", "content": asked},
        {"role": "assistant", "content": text},
    ]
    return history, ""


def quiz_submit(index, choice):
    return answer_quiz(int(index), choice)


def quiz_next(index):
    nxt = (int(index) + 1) % len(QUIZ)
    question = QUIZ[nxt]
    return question["prompt"], gr.update(choices=question["options"], value=None), "", nxt


def library_search(query):
    hits = search_metrics(query or "")
    if query and not hits:
        return "Nothing matches. Try bat speed, pop time, IVB, or barrel."
    lines = []
    for metric in hits[:40]:
        lines.append(f"### {metric['name']} / {metric['zh']}\n{metric['about']}\n\nTeaching band: {metric['band']}")
    more = "" if len(hits) <= 40 else f"\n\n{len(hits) - 40} more. Narrow the search."
    return f"{len(hits)} metrics.\n\n" + "\n\n".join(lines) + more


def film_cue(head, knee, balance):
    if knee == "Leaked in":
        return "One cue: post the front knee. Your eyes saw it leak in. This is not a pose model."
    if head == "Drifted":
        return "One cue: keep the head quiet. Your eyes saw it drift. This is not a pose model."
    if balance == "Fell off":
        return "One cue: finish balanced. Your eyes saw you fall off. This is not a pose model."
    return "No leak named. Do not invent one. The phone pose screen lives in the web studio, not in this notebook."


def build_demo():
    first = QUIZ[0]
    with gr.Blocks(title="Dugout Coach") as demo:
        gr.Markdown(
            "# Dugout Coach\n"
            "The session is calculated from your chart. This app does not load a local language model, "
            "and it will not invent a medicine-ball day when chase or contact is the leak.\n\n"
            "The thread in this window is the memory. Say what you need after training and it stays on the same numbers."
        )
        with gr.Row():
            position = gr.Dropdown(POSITIONS, value="hitter", label="Role")
            age = gr.Dropdown(AGES, value="hs", label="Age band")
            pain = gr.Slider(0, 10, value=0, step=1, label="Pain 0–10")
            days = gr.Dropdown([0, 1, 2, 3], value=3, label="Days until game (3 means three or more)")
        with gr.Tabs():
            with gr.Tab("Desk"):
                bot = gr.Chatbot(type="messages", label="Desk", height=460)
                chart = gr.Textbox(lines=6, label="Chart, any messy format")
                use_chart = gr.Checkbox(value=True, label="Use the chart")
                message = gr.Textbox(lines=2, label="Ask, or answer the last note")
                gr.Button("Send").click(
                    chat,
                    [message, chart, use_chart, position, age, pain, days, bot],
                    [bot, message],
                )
            with gr.Tab("Quiz"):
                index = gr.State(0)
                prompt = gr.Markdown(first["prompt"])
                choice = gr.Radio(first["options"], label="Answer")
                result = gr.Markdown()
                gr.Button("Submit").click(quiz_submit, [index, choice], result)
                gr.Button("Next").click(quiz_next, index, [prompt, choice, result, index])
            with gr.Tab("Library"):
                query = gr.Textbox(label="Search")
                found = gr.Markdown(library_search(""))
                query.change(library_search, query, found)
            with gr.Tab("Film note"):
                gr.Markdown(
                    "A still or a clip cannot produce exit velocity or pop time. "
                    "The web studio runs an on-device pose screen. Here, use your eyes and do not dress it up as a model."
                )
                head = gr.Radio(["Stayed quiet", "Drifted", "Not sure"], value="Not sure", label="Head")
                knee = gr.Radio(["Posted", "Leaked in", "Not sure"], value="Not sure", label="Front knee")
                balance = gr.Radio(["Held balance", "Fell off", "Not sure"], value="Not sure", label="Finish")
                cue = gr.Markdown()
                gr.Button("Name one cue").click(film_cue, [head, knee, balance], cue)
    return demo


def main():
    demo = build_demo()
    demo.queue(max_size=8)
    demo.launch(
        server_name="127.0.0.1",
        server_port=int(os.environ.get("PORT", "7860")),
        share=os.environ.get("DUGOUT_SHARE") == "1",
    )


if __name__ == "__main__":
    main()
