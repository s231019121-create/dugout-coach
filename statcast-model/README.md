# Statcast model

A small Python package. It classifies a chart with the published Statcast rules, then picks a station with the same order as the Dugout Coach studio. It does not download a model, and it does not call an API.

## GitHub and the phrasing API

Putting the web studio on GitHub does not delete the session card. The card is code. The only call that fails on a fresh clone is **Phrase with Grok**.

That call lives in the web app at `src/lib/coach/polish.ts`. It posts to `https://api.x.ai/v1/chat/completions` with model `grok-4.5` and the server environment variable `XAI_API_KEY`. The key is not in the repository, and it should not be committed. With no key, the button returns "Phrasing is not available" and the card stays as written.

To turn phrasing back on after you deploy, set `XAI_API_KEY` in the host's secret settings (Vercel, or whatever runs the server). Do not put it in a file that git tracks.

This package does not have that button. `python -m statcast_model` cannot fail for lack of a key.

## Run

```bash
cd statcast-model
python -m statcast_model
python -m statcast_model examples/chart.json
python -m unittest discover -s tests
```

Python 3.10 or newer. No third-party packages.

## What a run is doing

1. Each batted ball is marked hard-hit (95 mph), sweet-spot (8–32°), and barrel (the 98 mph window). Sweet-spot is not a barrel.
2. Each swing with a squared-up percent is marked fast (75 mph) and blast (`squared-up percent + bat speed >= 164`). If you do not pass the percent, blast is not guessed. MLB's max exit velocity is not a formula this file is allowed to invent.
3. The station is chosen in the studio's order: pain, game day, mound eve, chase, contact, ground balls, bat speed under 71, pop time, sprint speed. A later rule does not override an earlier one.

Teaching lines (28% chase, 71 mph bat speed, 1.98 s pop time, 27.5 ft/s) are the studio's. They are labeled in the output. They are not official Savant cuts. The glossary numbers are in [FINDINGS.md](FINDINGS.md).

## What it will not do

It will not turn a phone video into exit velocity. It will not change a medicine-ball dose because a sentence sounded confident. It will not report xwOBA.
