# Prompt sent to Grok

The session is chosen in code first. **Ask Grok** (`src/lib/coach/polish.ts`) explains that locked card with the published Statcast rules. It is not allowed to change sets or ball weight.

Model: `grok-4.5`. Temperature `0.2`. Max tokens `520`. Endpoint `https://api.x.ai/v1/chat/completions`.

The key is `XAI_API_KEY`, server only. This platform injects it in the preview and again when the app is published, including a GitHub-backed deploy from here. The key is not a file in the repository. A zip someone clones onto a server that does not have the variable will refuse the call and leave the card as written. Do not commit a key to make that clone "work".

## System

The system message is the string `SYSTEM` in `src/lib/coach/polish.ts`. It carries the hard-hit, sweet-spot, barrel, bat-speed, blast, squared-up, sprint, and pop-time rules, and it tells the model a phone video is not exit velocity.

## User turn

Locale, the athlete's question, the chart if they asked to use it, the locked card, and the draft note. Up to six earlier turns are sent first.
