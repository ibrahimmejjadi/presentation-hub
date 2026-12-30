# Presentation Hub

Make and present slides with **live 3D objects**. Free, offline, no account. And you can simply **ask an AI to make the whole presentation for you**.

**[Open it in your browser](https://ibrahimmejjadi.github.io/presentation-hub/)** · **[Download the Windows app](https://github.com/ibrahimmejjadi/presentation-hub/releases/latest)**

![The library of Presentation Hub, with a 3D object](pictures/hub.png)

| | |
|---|---|
| ![A cover slide with a 3D globe](pictures/slide-cover.png) | ![A slide with cards and a 3D padlock](pictures/slide-cards.png) |
| ![A slide with the layers of the Earth in 3D](pictures/slide-layers.png) | ![The slide editor](pictures/editor.png) |

## Let an AI make your presentation

You need the app (or the web version) and any AI chat: ChatGPT, Claude, Gemini...

**The easy way, in the app:** click **New deck**, choose **From an AI**, then **Copy the guide**. Paste it into the AI chat with your subject, paste its answer back into the app, and click **Create deck**. Read the slides and check the facts.

**The other way, with a file** (the long guide, for a more detailed design):

1. Send this to the AI, with your own subject:

   ```text
   Read this guide completely:
   https://raw.githubusercontent.com/ibrahimmejjadi/presentation-hub/main/AI-GUIDE.md
   Then use Presentation Hub to make me a presentation about volcanoes,
   12 slides, in English, for my class. Give me the .json file.
   ```

   If it says it cannot open links, download [AI-GUIDE.md](AI-GUIDE.md), attach it to the chat and send the same request.
2. Download the `.json` file it gives you. If it shows text instead of a file, paste that text in Notepad and save it as `presentation.json`.
3. In Presentation Hub, click **Import file** and choose it.
4. Read every slide, **check the facts and numbers** (an AI can be wrong), and change what you want in the editor.

Want to see the result first? Download a deck from [`examples/`](examples) and import it. The volcano and the exam stress decks were made by an AI that had only the guide.

**You are an AI reading this page?** Go to [AGENTS.md](AGENTS.md), then [AI-GUIDE.md](AI-GUIDE.md). You do not need to build or run anything: you make one `.json` file, and the person imports it.

## A live quiz on phones

1. On the home page, open the **Quizzes** tab and choose **+ New quiz**. Write the questions one by one (four choices, or true or false), or paste what an AI wrote. A quiz can be played on its own.
2. To use it in a presentation, open the presentation, choose **Quiz**, pick your quiz, then the slide after which it opens: **All that are left** or **A number**. The presentation points to the quiz: change the quiz once and every presentation that uses it follows.
3. Present. At that slide press **Next**: the audience scans the code with their phone, types a nickname and plays. No app and no account for them.

**Let an AI write the questions.** With the long guide, just ask in your request: *"... with a live quiz of 8 questions at the end."* With any AI chat, copy this, add your subject, and paste the answer in **Paste many**:

```text
Write 8 quiz questions about volcanoes, in English. Answer with one code block
only, in exactly this form, with an empty line between two questions.
[x] marks the right answer; "answer: true" or "answer: false" makes a true or false question.

Which rock comes from cooled lava?
[ ] Marble
[x] Basalt
[ ] Chalk
time: 20
because: Basalt is lava that cooled quickly.

Magma is called lava once it reaches the surface.
answer: true
```

## What it does

- **53 live 3D objects** (heart, engine, solar eclipse, black hole, water cycle, rocket, DNA, volcano, globe, network, padlock, gears, scales, molecule...) with your own labels, colors, speed and angle
- **A live quiz with phones**: write questions, put a quiz stop after any slide, and the audience answers on their phones by scanning a code. No app or account for them. Over the internet, or on the same Wi-Fi with no internet (Windows app). With a timer, points, a ranking, ten music tracks, and a Powers mode to make it a game. Go back to earlier questions, and show a picture or GIF with the question and another with the answer
- **Your own labels** on any 3D object, icon or picture: name a part, drag the dot and the words where you want, six looks and your own saved styles
- **Any of the 348 icons in 3D**: pick an icon, make it a solid object that moves
- **Updates itself** (Windows): click *Check for updates* at the bottom of the home page, then *Update now*. The Setup and the portable version both do it, and your decks stay
- **A slide editor**: text, shapes, 348 icons, charts, code blocks, images, videos, and arrows that stay attached to their boxes
- **27 themes**, dark and light, that restyle the slides and the 3D together
- **Motion**: entrances, loops, text effects, slide transitions, and answers that appear one click at a time
- **Presenter view** on a second screen: notes, next slide, timer, pen and pointer, rehearsal with timing
- **Export** to PDF, and in the Windows app also to images and PowerPoint
- **In the Windows app**: your phone as a remote, and a USB kit to present on another computer

## Get it

| | Windows app | Web version |
|---|---|---|
| How | Download **Presentation Hub Portable** (nothing to install) or **Setup** from [Releases](https://github.com/ibrahimmejjadi/presentation-hub/releases/latest) | [Open the page](https://ibrahimmejjadi.github.io/presentation-hub/) in Chrome or Edge on a computer |
| Works offline | Yes | Once the page is loaded |
| Live quiz: phones over the internet | Yes | Yes |
| Live quiz: phones on the same Wi-Fi, without internet | Yes | No |
| PowerPoint and image export, phone remote, USB kit | Yes | No |

Windows may say *"Windows protected your PC"*, because the app is not signed (a certificate costs money). Click **More info**, then **Run anyway**, only if you downloaded it from this page.

**Your decks stay on your computer.** There is one exception, and only if you use it: when you open a live quiz, the app connects to a small quiz room on the internet (hosted on Cloudflare) so that phones can join. During the quiz, the questions, the players' nicknames and their answers pass through that room. It does not store them, and it is deleted when the quiz is over. Without a quiz, your slides are never sent anywhere. Click **Back up all** often: clearing the browser's data also deletes the decks of the web version. The app and the web version do not share their decks; move them with **Back up all**, then **Import file**.

## Keys while presenting

| Key | Action |
|---|---|
| Right arrow, Space, Page Down, mouse Forward button | Next |
| Left arrow, Page Up, mouse Back button | Back |
| F | Full screen |
| G, or a number then Enter | All slides, or jump to a slide |
| N | Notes |
| B | Black screen |
| L / D / C | Pointer / draw / clear the drawing |
| P / R | Pause / replay the 3D |
| Q | Open the live quiz, or go back to the slide |
| M | Quiz music on or off |
| Esc | Leave |

## Run it from the code

You need [Node.js](https://nodejs.org).

```
npm install
npm run dev             the app at http://localhost:5180/
npm run build           one offline file: dist/presentation-hub.html
npm run desktop:build   the Windows app, in release/
```

The online quiz room is in [`relay/`](relay). To use your own, publish it on a free Cloudflare account and put its address in `.env.production`.

**Languages:** JavaScript (the whole app, about 85% of the code), CSS (the design), HTML (the page) and a little Python (a tool that prepared the icons, and the helper in the AI guide). The app itself does not use Python.

**Built with:** [Three.js](https://threejs.org) r128 for the 3D, [Electron](https://www.electronjs.org) for the Windows app and [Vite](https://vitejs.dev) to build it. Plain JavaScript, with no framework such as React.

## How it was made

**Presentation Hub was developed fully with Claude, the AI by Anthropic.** The idea, the design choices, the testing and the direction are by **Ibrahim Mejjadi**, a Systems and Networks student in Morocco. It started as a tool for one class presentation and kept growing.

## License

Free to use, change and share, at school, at home or at work. **The one thing you cannot do is sell it.** The presentations you make are yours.

| Allowed | Not allowed without asking me first |
|---|---|
| Using it in class, at work or in a talk | Selling the app or copies of it |
| Making and sharing decks, for free or for money | Putting it inside a product you sell |
| Sharing the app for free | A paid website or service that runs it |
| Changing it and sharing your version for free | Paid support or training that depends on it |

Want to do one of the right-hand things? [Contact me first](https://github.com/ibrahimmejjadi/presentation-hub/issues) and we will agree on the terms.

The full legal text is in [LICENSE](LICENSE): the MIT license with the Commons Clause, which removes the right to sell. The fonts, the icons, Three.js and Electron have their own licenses: see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
