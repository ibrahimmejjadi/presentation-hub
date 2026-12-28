# Instructions for AI assistants

Read this first if you are an AI (ChatGPT, Claude, Gemini, Copilot, Claude Code, Codex, Cursor...) and a person points you to this repository.

## "Use this app and make me a presentation about X"

This is the usual request. You do **not** need to run, build or change the app.

1. Read all of [`AI-GUIDE.md`](AI-GUIDE.md). It is the only file you need. Raw address: `https://raw.githubusercontent.com/ibrahimmejjadi/presentation-hub/main/AI-GUIDE.md`
2. Make one deck file (`.json`) as the guide says: with its Python helper if you can run code, by hand if you cannot.
3. Give the file to the person and tell them: open Presentation Hub, click **Import file**, choose the file.
4. If they ask for a live quiz (played on phones, "like Kahoot"), put it in the same `.json` file: section 8 of the guide.
5. Say which facts and numbers they should check. Never invent any.

Finished decks to learn from: [`examples/`](examples). They show the format and the level expected; do not copy their texts.

If the person does not have the app yet, give them the [web version](https://ibrahimmejjadi.github.io/presentation-hub/) (nothing to install) or the [Windows app](https://github.com/ibrahimmejjadi/presentation-hub/releases/latest).

## If you are asked to change the app itself

- `npm install`, then `npm run dev` (http://localhost:5180/). `npm run build` writes one offline file, `dist/presentation-hub.html`.
- The deck format is checked in `src/store.js`: every new field needs a default there, so that older decks still open.
- A 3D object is a function in `src/scenes/` that returns `{ scene, update(t) }`, listed in `src/objects.js`. Use only the palette's materials, so that every theme can restyle it.
- A new object, theme or icon must also be added to `AI-GUIDE.md`, both in the tables and in the Python helper.
- Colors inside slides are theme roles (`fg`, `muted`, `accent`, `surface`), never hex codes. No red, yellow or orange in the interface.
