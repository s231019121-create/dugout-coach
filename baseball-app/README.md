# Dugout Coach

Baseball coaching studio. A chart, a clock, and a place become one session card. Film is a pose screen in the browser. English is the standard language.

The plan is not written by a language model. Chase, contact, bat speed, pain, days to a game, gym doors, and the local hour are decided in `src/lib/coach/`. **Ask Grok** explains the locked card with the published Statcast rules. It is not allowed to change the card. The prompt is in [docs/PROMPT.md](docs/PROMPT.md). The server variable is `XAI_API_KEY`. Publishing this app injects that variable. It is not stored in this repository.

## Run the web studio

```bash
npm install
npm run dev
```

`npm run build` is the production build (Vite, then the database migrate step). **Ask Grok** uses `grok-4.5` only when the server has `XAI_API_KEY`. Without it the card still stands.

## Python package

```bash
cd python
pip install -r requirements.txt
python -m dugout_coach
```

Same decisions, Gradio shell, no model download. See [python/README.md](python/README.md).

## What this will not do

A camera does not produce exit velocity, spin, or pop time. Teaching bands are not official Savant cut lines. Pain that changes the motion stops the session.
