# Dugout Coach — GitHub Python form

This is the package form of the studio. It is the same decisions as the web app: a chart goes in, a session card comes out. Nothing here downloads a language model.

## Run

```bash
cd python
pip install -r requirements.txt
python -m dugout_coach
```

The desk opens on port 7860. Set `DUGOUT_SHARE=1` only if you want a public Gradio tunnel.

## Layout

- `dugout_coach/engine.py` — parser, bands, plan, quiz, memory
- `dugout_coach/metrics.json` — every metric from the original library, one entry each
- `dugout_coach/app.py` — Gradio shell
- `../colab/Dugout_Coach.ipynb` — the Colab form, generated from these files

`python build_notebook.py` rewrites the notebook after an engine change.

## What this will not do

It will not turn a photo into exit velocity. The web studio runs an on-device pose screen. This package asks what your eyes saw and labels that as eyes, not as a model.
