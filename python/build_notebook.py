"""Write a single Colab notebook that vendors this package and launches it."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "colab" / "Dugout_Coach.ipynb"
FILES = [
    "dugout_coach/__init__.py",
    "dugout_coach/engine.py",
    "dugout_coach/app.py",
    "dugout_coach/metrics.json",
    "dugout_coach/quiz.json",
]


def cell_md(source: str) -> dict:
    return {"cell_type": "markdown", "metadata": {}, "source": source.splitlines(keepends=True)}


def cell_code(source: str) -> dict:
    return {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": source.splitlines(keepends=True),
    }


def main() -> None:
    writes = ["from pathlib import Path", ""]
    for name in FILES:
        text = (ROOT / name).read_text(encoding="utf-8")
        writes.append(f"Path({name!r}).parent.mkdir(parents=True, exist_ok=True)")
        writes.append(f"Path({name!r}).write_text({text!r}, encoding='utf-8')")
    writes.append("print('Dugout Coach package written.')")
    notebook = {
        "nbformat": 4,
        "nbformat_minor": 5,
        "metadata": {
            "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
            "language_info": {"name": "python", "pygments_lexer": "ipython3"},
        },
        "cells": [
            cell_md(
                "# Dugout Coach\n\n"
                "Colab form of the studio. The session card is computed in `engine.py`. "
                "This notebook does **not** download a local language model.\n\n"
                "A medicine ball is only for a hitter whose bat speed is the leak and whose contact is not. "
                "Pitchers do not get that menu. Pain that changes the motion ends the day.\n\n"
                "Run the cells top to bottom. The last cell opens a Gradio link."
            ),
            cell_code("%pip install -q gradio==4.44.1\n"),
            cell_code("\n".join(writes) + "\n"),
            cell_code(
                "import os\n"
                "os.environ['DUGOUT_SHARE'] = '1'\n"
                "from dugout_coach.app import build_demo\n"
                "demo = build_demo()\n"
                "demo.queue(max_size=8)\n"
                "demo.launch(share=True)\n"
            ),
        ],
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(notebook, ensure_ascii=False, indent=1), encoding="utf-8")
    print(OUT, OUT.stat().st_size)


if __name__ == "__main__":
    main()
