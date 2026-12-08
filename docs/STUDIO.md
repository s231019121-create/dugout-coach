# Dugout Coach

A coaching studio for a chart, a session, and a film screen. Two forms share the decisions:

| Form | Where | How you run it |
|---|---|---|
| Web studio | This repository, the pages under `src/` | Open the app. It deploys as a normal site. |
| GitHub Python | `python/` | `pip install -r requirements.txt` then `python -m dugout_coach` |
| Colab | `colab/Dugout_Coach.ipynb` | Run all cells. No local model download. |

The old file loaded a 0.5B text model, stuffed the whole library into the prompt, and never passed earlier turns back to the model. Photo and video were not read. The medicine ball was a sentence the model might say.

## How a session is chosen

The order is fixed. A later step does not override an earlier one.

1. Pain at 5 or more: stop. Pain at 3 or 4: downshift. No medicine ball.
2. Game today: activation only.
3. Pitcher, game tomorrow: easy catch only.
4. Chase rate at 28% or more: takes. No medicine ball, even if they asked for power.
5. In-zone whiff, high overall whiff, or squared-up contact under 30%: contact. No medicine ball.
6. Ground balls at 55% or more, or launch under 8°: line drives. Bat speed waits.
7. Bat speed under 71 mph, and contact is not the leak: rotational scoop toss, then 8 swings with the game bat, then stop. Never the day before a game.
8. Slow pop time: exchange and feet before arm strength.
9. Sprint speed: the first 10 yards, not poles.
10. Otherwise a short skill day.

A pitcher who asks for power gets pivot picks and downward strikes, not a hitter's scoop toss. School-age doses stay on a light ball. Bands in the library are teaching bands, not official Savant cut lines.

Every card ends with the same kind of finish: a few easy minutes, mobility that matches the day, food and water if the day was hard, and a log of effort, pain, and one cue.

## Memory

The desk stores the thread on the device. The next reply parses earlier user notes as well as the new one. Newer numbers replace older ones. The model, if you use "Phrase with Grok," is told the card is locked.

## Film

The web studio runs a pose model in the browser and draws it on the judged frame. It will say when the head wanders, the chest leaves the pelvis, the front knee leaks in, or the arm jams. It will not report exit velocity, spin, or pop time. A still photo cannot judge a quiet head. If the model fails, the eye checklist is labeled as your eyes.

## Library and quiz

Ninety-eight entries, split out of the original grouped lines, including both the hitter and pitcher rate stats and every pitch type in that list. The barrel question no longer treats 8°–32° as a barrel. That window is sweet-spot. A barrel also needs at least 98 mph.

## Engineer notes worth keeping

- Do not put the plan in a prompt. Keep it in code and test it.
- Do not load a model at import time. This package does not load one at all.
- One metric table feeds search, quiz, and both apps. Regenerate the notebook with `python/build_notebook.py` after an engine edit.
- "Phrase with Grok" is optional, user-started, and not allowed to change sets or ball weight.
