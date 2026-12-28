# Presentation Hub: guide for an AI assistant

**For you (human).** Give this file to ChatGPT, Claude or another AI and write, for example: *"Read this guide and make me a presentation about volcanoes, 12 slides, in English."* The AI gives you a `.json` file. In Presentation Hub click **Import file** and choose it. You can change everything afterwards in the editor.

**Want a live quiz that the audience plays on their phones?** Add it to your request, for example: *"... with a live quiz of 8 questions at the end."*

Everything below is for the AI.

**The five rules that matter most** (the rest of the guide explains them):
1. The output is **one valid JSON deck and nothing else needed to use it**: no comments, no trailing commas, only the keys and values this guide lists. Check it before you hand it over (section 6 does it for you; without code, re-read your JSON against section 7).
2. **Every slide between the cover and the end has a title** (y 64; or one huge number or word that is the title, `hero=True`), and the content stays between x 96 and 1824, y 190 and 870. Only the bottom bar goes lower (890 to 978).
3. Use only icon names, 3D object names, labels and colors **listed here**. Never invent one. You cannot see the 3D objects: section 3 tells you how each one moves and ends.
4. Minimum text size 28. No chart from numbers you are not sure of.
5. If you cannot make a file, give the whole JSON in **one code block**, never in parts.

---

## Your job

Presentation Hub is an offline app that presents slides with live 3D objects. You cannot open or click in the app: you make **one deck file (.json)** and the user imports it. Aim for the level of a professional designer: every slide has a visual idea, not a list of bullets.

1. If the subject, audience, language or length is missing, use sensible defaults (12 slides, the user's language) and say which. Ask only if you cannot start.
2. Plan the story first: one idea per slide.
3. **If you can run Python:** make one Python file: the helper script of section 6 **unchanged** at the top, your slides below it. Run it, fix everything `check()` reports, run it again until it says OK, and give the user the `.json` file it saved (in the current folder) to download.
   If you can turn pages into pictures, do not bother: the app is the only thing that draws the slides.
   **If you cannot run code:** write the JSON yourself (section 7). Give it as a downloadable file; if you cannot make files, put it in one code block and tell the user to paste it in Notepad and save it as `presentation.json` (type: All files, encoding: UTF-8). If it is too long for one answer, make fewer slides rather than poorer ones.
4. End with two lines: how to import it (**Import file** in the app), and any fact or number the user should verify. Never invent statistics, quotes or sources.

**Numbers:** use only figures you are sure of, and list them at the end with where to check them. An invented example is fine in a table or an exercise if the slide says it is invented. **Never draw a chart from estimated, illustrative or half-remembered values**, even with a warning beside it: use a diagram, a table in words or an icon slide instead.

## 1. The slide

- Every slide is **1920 x 1080**. Margins: 96 left and right, so content goes from x 96 to 1824. Title at y 64. Content from y 190 to 870. The `takeaway()` bar takes y 890 to 978; the theme's own footer line sits below it, so leave that strip free.
- Colors are **roles**, never hex codes: `fg` (text), `muted` (secondary text), `accent` (highlight), `surface` (cards; for shapes only). The theme gives the real colors.
- Fonts are roles too: `display` (titles), `body`, `mono` (code, numbers, addresses).
- Text sizes: slide title 64, card title 38 to 48, body 32 to 38, **smallest 28** (the checker refuses less). The cover title 100 to 120: in a box 1000 px wide, at most 15 characters per line at 110 (break it yourself with `\n`, two or three lines). A title box needs about 1.25 times the size per line: 2 lines at 110 need about 300 px of height, **3 lines at 120 need about 460**; make the box that tall and put the subtitle below it.
- **60 items at most per slide** (each text, box, line and icon counts; a table of 5 rows and 4 columns is about 26).
- A title at size 64 holds 47 characters on its line, 38 when the slide has a `chip`.
- **Arabic** works in `text()`: the letters join correctly. Write short words or lines, one text per line, `align="right"` or `"center"`. Leave out the final full stop, the app puts it on the wrong side.
- Never put a text directly on a dark shape (`fill="muted"` or `"accent"`): there is no white text. Put a small `surface` box under it, or write beside the shape.
- To draw a subject yourself, `box(..., kind="circle", radius=0)` makes a disc: `accent` is the theme's color, `muted` looks grey, `surface` is close to the background (faint on it, visible on another shape). Draw the names **after** the discs and beside them.
- Text does not shrink to fit. About `width / (size x 0.5)` characters fit on a line; a line is `size x 1.25` high. Break long lines yourself with `\n`.

## 2. What makes a good deck

- **Every slide between the cover and the end has a title** at the top, even a card slide. A slide with four cards and nothing above them leaves the audience guessing.
- **Vary the slides.** Never the same layout twice in a row. Choose from: cover with a big 3D object; text on the left and 3D on the right; 2 to 4 cards with icons; a diagram (boxes joined with `connect`); a table; a chart; a before / after in two columns; numbered steps; one huge number with a sentence; a quiz.
- **3D only where it means something.** At most one slide in three. **None at all is a good answer**, on the cover too: a big icon in a circle, or shapes that draw the subject, are better than an object that only fills the space. When you wanted an object that does not exist, do not replace it with one that looks close: draw a diagram, and tell the user at the end which 3D object was missing and what it should show. Never put 3D on a slide that is already full.
- Give a 3D object room: 600 to 800 px wide **and high**, on one side. Its size follows the **shorter** side of its box: a box 1700 wide and 400 high gives a small object lost in the middle. It is drawn **above** texts and boxes, so never put text under it. `labels` writes words on its parts, which makes it explain something.
- **Size the boxes to their content.** A tall card with two lines at the top looks unfinished: make it shorter and center the row on the slide, or add an example, a number or a bigger icon. Text should fill at least 60% of a card's height.
- **Leave 200 px or more between two boxes joined by an arrow**, 260 if the arrow has a label. (The checker refuses only what is really too short: 90 px, or 60 plus 15 per letter of the label.)
- Chart labels: 10 characters or fewer ("Tambora", not "Tambora 1815"), or some are hidden. Say what the numbers are in a text beside the chart.
- Choose the 3D object for its meaning. If none fits, use a diagram, a chart or a big number instead of a decorative object.
- Short texts: the slide shows, the speaker explains. At most about 45 words outside tables. Put the explanation in `note` (2 to 5 spoken sentences on **every** slide).
- `card(x, y, w, h, title, body, ic, delay, click)` draws one card (a box, an icon, a title, a text); the icon is small when the card is under 420 px high and big above that. Its `delay` and `click` apply to the whole card. A slide whose title is a huge number or word ("1983") is made with `slide(..., hero=True)` and no title text: the checker then accepts it.
- One `takeaway()` on most content slides: the sentence to remember, with its label in the language of the deck (`label="À retenir"` in French). Not on the cover, the quiz or the end. **Order of a deck:** cover, content, one quiz slide (optional, good for a lesson), a recap, then "Any questions?". In a deck of 8 slides or fewer, the recap and "Any questions?" share the last slide. **Put the right answer of a quiz in a different place each time** (A, B, C or D, drawn at random): in our tests 11 quizzes out of 12 had it at B, and a class notices.
- Reveal in order with `delay` (0, 150, 300... ms). For a quiz or an exercise use `click=1`, `click=2`: the item appears at that press of Next. **Every question slide must reveal its answer this way**: show the question and the answers, then a highlighted box or a tick on the right answer with `click=1`, so the teacher can ask first and reveal after. (None of the AIs in our test did this.)
- `accent` is for the one thing that matters on the slide, not for everything.
- Transitions: `fade` almost everywhere, one or two others at most. Entrances: `fade`, and `rise` for titles.
- End with a short summary, then "Any questions?" (on one slide in a deck of 8 slides or fewer, on two in a longer one).
- Write simply, in correct language with its accents. No long dashes.

### The method of a deck that worked

This comes from a real 23-slide lesson (network monitoring) that its author judged very good. Copy the method, not the subject.

1. **Start with a scene, not a definition.** Slide 4 says: "02:17, the link between two routers goes down. How do we know what happened?" with the `link` object. Every chapter then answers one part of that question, and the conclusion returns to 02:17 with the answer.
2. **Give each chapter one icon and one word** (`chip="Syslog", chip_icon="file-text"`). The same icon stands for the same idea in the plan, on the chapter's slides and in the conclusion.
3. **The title is the message**, not a heading: "The padlock changes everything", not "Security". Someone who reads only the titles should understand the story.
4. **One order for each notion:** the problem (what goes wrong without it), the idea (a diagram or a 3D object), a real example (a real line, real values), then the takeaway.
5. **Show the real thing and take it apart.** Put the real sentence, formula, message or date at the top in `mono`, and under it one card per part, revealed from left to right (`delay` 200, 550, 900...). This is often the clearest slide of the deck.
6. **Before / after side by side** with the same table twice: only the values that change are different.
7. **Draw what talks to what.** Boxes and `connect(..., label=...)`: the dots move in the direction of the message. One accent box: the one you are talking about.
8. **Compare only at the end,** in one table, once each thing is known: one column per thing, one question per row.
9. **Make them work:** one exercise on a *new* example, each answer on its own click (`click=1`, `click=2`...).
10. **Rhythm:** never three slides of cards or tables in a row. After a full slide, an airy one: a 3D object, a big number, one sentence.

**Five layouts to combine** (all fit between y 200 and 870):
- *Text + 3D:* three or four lines or cards from x 96 to 1106, the object at x 1190, 620 wide.
- *Problem + questions:* one large card on the left (840 wide) with the scene and the object, three small cards on the right.
- *Taken apart:* the real thing in a bar (y 200, height 130), then 4 or 5 cards of different widths at y 400, height 460.
- *Two ends:* a tall box at x 96 and another at x 1494 (330 wide each), labelled arrows between them.
- *Table + meaning:* the table on the left (1300 wide at most), one 3D object on the right that says how to read it (`arrow` beside a list from worst to mildest, `padlock` beside the safest row).

## 3. The 3D objects (only these exist)

You cannot see them, so here is what the audience sees. An object is a short **story told by a movement**. Choose it because its movement is the idea of the slide, not because its name sounds close.

**How they play.** While presenting, an object repeats its loop (5 to 12 seconds) again and again. In a PDF, a picture or when the speaker pauses, it stops on its **resting picture**: check that this picture also says the right thing. `pose=0..100` chooses another resting picture (a % of the loop); it does not change the loop shown live.

### Objects that tell a story, for many subjects

| id | What the audience sees, in order | Resting picture | Use it to say | Do not use it for |
|---|---|---|---|---|
| `tower` | Blocks drop in layers of three and make a straight tower. One block is slid out as a test, **the tower does not fall**, the block goes back. | The whole, straight tower | A solid method, good foundations, a tested system | Growth or numbers (`bars`) |
| `vibe-tower` | Blocks land crooked, the pile leans more and more, one block is pulled out and **everything collapses**. | The heap of fallen blocks | No plan, technical debt, a fragile system, a risk that ends badly | A good result: it always falls (`parts={"move": False}` keeps it standing, leaning) |
| `link` | Two routers joined by a cable, packets cross. The cable **comes apart** with sparks and hangs, then it is plugged back. | The **broken** cable (`pose=95`: repaired) | An outage, a failure, a repair, a lost connection | A connection that simply works, unless `pose=95` and you talk about the repair |
| `shield` | (Computer security, not health: for health see `antibodies`.) A shield with a padlock. An arrow hits it and **cracks it**, then a small virus carrying code goes through. | The cracked shield | A vulnerability, an attack, why protection is not enough | "We are protected": it always breaks (use `padlock`) |
| `padlock` | An open padlock turns to face us and **clicks shut**, a ring of light spreads. | Closed | Encryption, access control, privacy, a safe choice | A break-in |
| `clocks` | One big clock is right, two small ones are wrong (one late, one ahead). The big one sends a signal, the two **turn to the same time**. | Three clocks in agreement | Synchronization, agreement, a common reference | A deadline or a duration (icon `timer`) |
| `scale` | A balance tips to the left, then to the right, then settles. | Level (`parts={"rest": "yes"}` left side down, `"no"` right side down) | For and against, a fair comparison, a verdict | More than two sides |
| `prompt` | Three lines are written in a chat bubble, a stream leaves it, and code writes itself in a window. | Bubble and full window | Asking an AI, a request that becomes a result | Code to read (use `code()`) |
| `terminal` | A screen types its lines one by one with a cursor. The lines are drawn bars, **not real text**. | The full screen | Programming, commands, in general | A command to learn: write it with `code()` |
| `bars` | Bars rise one after the other from a plate, the last one is the highest and lit. Their heights are fixed and **uneven: the third is lower than the second**. | All the bars, up | Progress, growth, a result that improves | Real figures, or "a little more each month" (use `chart()`); something that goes down |
| `stack` | Plates fall one by one and pile up, wide at the bottom, narrow at the top. | The finished pyramid | Layers, levels, a hierarchy, foundations | Steps in time (`stages`) |
| `stages` | A line with gates. Blocks appear one by one, each one passes its gate; the last block is lit. | All the blocks in line | Phases with a check between them, a process, a timeline | Things that happen together |
| `assembly` | Small cubes fly in from everywhere and form one big cube, a frame of light **scans it from bottom to top**, then it comes apart. | The checked cube | Building from parts, quality control, integration | One single thing |
| `escalation` | Balls turn inside a glass box. One lights up, reaches the edge, and a signal climbs to the disc above, which lights. The ball itself stays below. | The calm box | An alert sent to a higher level, a limit passed, support levels | Growth, promotion |
| `volcano` | A mountain cut in half: magma climbs the pipe, reaches the crater, lava runs down, an ash cloud drifts away. | In the middle of the eruption | Volcanoes, geology. The only object that draws a place | A crisis at work: too literal |
| `rocket` | On its pad, the engines light, smoke spreads, it leaves and flies on, tilted. | In flight | A launch, a start, ambition, space | A finished project (`target`) |
| `bulb` | A dark bulb flickers, lights up, and rays spring out. | Lit | An idea, a solution, energy | A slide with a `takeaway()`, which already has a lightbulb icon |
| `target` | Rings lock together, an arrow flies in from the left and hits the center. | The arrow in the center | A goal reached, precision | A threat (`shield`) |
| `book` | A closed book opens from right to left (like a French or English book), a page turns, small shapes rise from it. | Open, with the shapes above | A lesson, reading, a story | A database or a log |
| `dna` | Two strands grow from the bottom, pair by pair, and turn. | The whole helix | Genetics, biology, heredity | Chemistry (`molecule`) |
| `solar` | The Sun, then the planets one by one on their orbits; they keep turning. Not to scale. | All the planets | The solar system; one center and what depends on it | Real sizes and distances |
| `globe` | A turning globe with a grid and points; routes draw themselves from point to point. **No continents are drawn.** | All the routes | The internet, trade, travel, "worldwide" | Showing where a country is |
| `people` | Figures grow one by one around a lit one in the middle. | The whole group | A team, users, society, a leader and a group | One person (icon `user`) |
| `network` | Joined points; a spark runs along the lines and **lights the points one by one**. | Almost all lit | A network, an idea that spreads, relations | A precise topology (use `box()` and `connect()`) |
| `arrow` | A big arrow grows downward, bands of light slide down it. It always points **down** | The whole arrow | From most to least, a descent, next to a list or a table | Growth |
| `icon3d` | **Any icon of the list, as a solid object**: its pieces lock together, it makes one turn. | The whole icon, facing us | A concrete subject that no other object shows: `icon3d("microscope", x, y, w, h)` | More than one per slide, or beside the same flat icon |

### Objects made for one subject

Each of these shows a real thing at work. Use it when your slide is about that thing, never as a decoration.

| id | What the audience sees, in order | Resting picture | Use it to say | Topics | Do not use it for |
|---|---|---|---|---|---|
| `heart-cut` | A heart cut from top to bottom, like a textbook drawing: four chambers, valve leaves held by fine strings, the big vessels, and small vessels on the muscle. Red cells come in at the top, the upper chambers squeeze, the valves open, the lower chambers squeeze, the valves shut, the blood leaves. The left of the picture is the RIGHT side of the heart. Dark blood has no oxygen, light blood has some. | Lower chambers full, valves closing | How the heart pumps, why blood goes one way | Biology, medicine, first aid, sport | Love or feelings (`heart`) |
| `engine` | One engine cylinder cut open: a piston, a rod, a crankshaft that turns, a toothed flywheel, two valves pushed down by turning cams with their springs, a spark plug. Gas comes in on the left, is squeezed, a flash, the piston is pushed down, the gas leaves on the right. | The start of the push, just after the spark | The four strokes, how a push becomes a rotation, a cycle with one useful moment | Mechanics, cars, physics, energy, industry | "Teamwork" (`gears`), an electric motor |
| `leaf` | A leaf on its stem in a pot cut open, with its roots, and a small sun. A beam of light falls on it, drops climb from the roots, CO2 (three balls) arrives from the right, oxygen (two balls) leaves at the top right, sugar (a ring of six) goes down the stem. | Everything in motion at once | What goes in, what comes out | Photosynthesis, plants, ecology, climate, farming | A tree, or nature in general (`icon3d` leaf) |
| `tajine` | A painted tajine cut open on a brazier full of coals: carrots, potatoes and peas around the meat, steam rises, touches the pointed lid and runs back down as drops. With `parts={"lift": True}` it is closed, then the lid lifts and shows the dish. | Steam and drops | Why it cooks with little water; condensation | Moroccan cooking, heat, evaporation and condensation, culture | Another dish |
| `water-cycle` | A block of landscape: sea with a small boat on the left, trees and a snowy mountain on the right, a sun, a layer of water under the ground. Vapour rises from the sea, a cloud forms, drifts over the mountain, rains, and a river runs back to the sea. | Rain on the mountain, river flowing | Where rain comes from, a loop that never stops | Geography, climate, drought, water management, any natural cycle | The weather of one day |
| `smoke` | A room with its front open: a table, a chair, a picture, an extinguisher, a lit door on the right with a sign. A bin catches fire on the left, the smoke climbs, fills the ceiling and comes down; a person stands, bends low under the smoke, walks to the door and is gone. | Thick smoke above, the person bent low | Why you stay low, how fast smoke fills a room | Fire safety, first aid, prevention | Pollution, a cloud, "chaos" |
| `oven` | A round brick oven with an arch, a smoking chimney, logs and a fire inside. Three pale loaves on a baker's peel slide in, swell, take color, and slide out steaming. | The baked loaves, out | A transformation by heat, a craft, "it is ready" | Bakery, food, crafts, a small business | Speed, industry |
| `eclipse` | A big Sun on the left, the Earth on the right, the Moon turning around it on its ring. The Moon slides between them, a dark cone in a pale one reaches the Earth and a dark spot appears on it. A round window above the Earth shows what people see: the Sun eaten little by little, then black with a bright crown. With `parts={"tilt": True}` the ring is tilted: the shadow passes above, then below, then hits. Not to scale. | The three in line, the shadow on the Earth | Why the Sun disappears; with tilt, why it is rare | Astronomy, light and shadow | A lunar eclipse, the seasons |
| `black-hole` | A black ball with a bright edge, a glowing disc seen almost from the side and bent around it; grains spiral in and vanish, two beams of light leave above and below, stars around. With `parts={"merge": True}` two of them circle faster and faster, join, and rings leave. | The disc full, grains falling | Something we see only by what turns around it | Astronomy, gravity, relativity | "A big problem" or a debt: too vague |
| `earthquake` | A block of ground cut open, in four layers, houses, trees, a tall building and a road on top, a slanting fault. The two sides push, then slip at once: one goes up, rings leave from a bright point underground, the houses shake, and the line of a seismograph below jumps. | The ground shifted, the rings spreading | A long tension, then a sudden break; where the waves come from | Geology, natural risks, prevention | A crisis at work: too literal |
| `pitch` | A football pitch seen from above, two teams of six. The attackers spread, the defenders follow, a gap opens in the middle, the ball goes through it to the goal. | The gap, open | Make space, then use it; a team that moves together | Sport, tactics, strategy, teamwork | Exact positions of a real match |
| `crossroads` | A crossroads from above with houses at the corners. Three cars arrive and stop; a ring of light shows whose turn it is; the car with nobody on its right goes first. With `parts={"kind": "round"}` it is a roundabout: the car that arrives waits, then joins. Traffic keeps to the right. | The three cars waiting | Who goes first, taking turns | Driving rules, traffic, queues | A choice between two ways (draw arrows) |
| `bell` | A polished bell under a wooden beam swings from side to side, arcs of sound leave on both sides. | The bell with its arcs | An alarm, "attention", the end of the time | Safety, alarms, school, deadlines | Music (`tuning`) |
| `tuning` | Four waves, one under the other, each with a small picture on its left: a microphone, a guitar, piano keys, music notes. The top wave is steady; the three others wobble, then take its shape one after the other and light up. | The four waves in step | Everyone agrees with one reference | Music, sound, leadership, synchronization | Exact sound waves; clocks and hours (`clocks`) |
| `bee` | A furry bee with striped body and clear wings hovers above a honeycomb full of honey, with a flower behind. It flies a figure of eight and shakes its body on the straight line. | On the straight line, seen from the side | How a bee tells the others where to go | Insects, nature, farming, communication | "Busy work" in general |
| `antibodies` | A round germ with spikes. One Y-shaped antibody finds a spike and locks on it, then many arrive and cover it; at the end a big clear white cell comes and swallows it. Blood cells float around. | The germ covered, the white cell closing around it | Recognition, then a massive answer; what a vaccine prepares | Vaccines, immunity, biology | Computer viruses (`shield`) |
| `wall` | A row of six painted concrete panels, people in front. One panel cracks, tips over and falls; light comes through; people from behind walk through, meet the others and raise their arms. | The gap, the people together | A barrier that falls | Berlin Wall, freedom, reunification | A building under construction |
| `backup` | Two servers side by side on the left, a third one alone on a small island under a glass dome. Data flies to both copies. A storm comes, lightning strikes: the two on the left lean and go dark. Data flies back from the right and they stand again. | The left side down, the far copy lit | Why one copy must be far away | Backups, the 3-2-1 rule, continuity, risk | The cloud in general |
| `loan` | A tall tower of coins (the debt) and five equal piles that land one after the other. In each pile the dark part at the bottom (interest) gets thinner; the tower goes down to nothing. The proportions are an image, not a calculation. | Three payments made, the tower half down | Equal payments, but not the same content | Loans, budget, savings | Exact amounts (use `table()`) |

### Calm objects (they turn, nothing happens)

They set a mood on a cover, a chapter opening or a closing slide. They explain nothing: do not put them beside an explanation.

| id | What the audience sees | Use it for |
|---|---|---|
| `core` | A dark cut stone in a cage of lines, small panels turn around it | A central idea, a system and what surrounds it |
| `ring` | A center and nodes on a circle around it, some lit and pulsing | A fixed number of principles or parts (with `labels`) |
| `gyro` | Three big rings that swing around a small core | Balance, things that adjust to each other |
| `gears` | Three gears that drive each other | Parts that depend on each other, mechanics (the only one of this table that may stand beside an explanation: of a transmission) |
| `morph` | A ball that becomes a cube, then a diamond, then a ball | Change, adaptation |
| `orbits` | A cloud of fine points around a small ball, with orbits | A calm end, space, data |
| `molecule` | Balls joined by sticks, trembling slightly | Chemistry, matter |
| `heart` | A heart that beats above a pulse line | Health, care, the body |

### Which object for which topic

Start from your topic, then read the object's line above before you use it. A topic that is not here probably has no object: draw a diagram, or use `icon3d` on the cover only.

| Topic of the slide | Look at |
|---|---|
| Computer networks, telecoms | `backup` (why one copy must be far), `link` (a failure, a repair), `network` (many linked points), `clocks` (synchronization), `globe` (worldwide) |
| Computer security | `shield` (an attack succeeds), `padlock` (protected) |
| Programming, AI | `prompt`, `terminal` |
| Projects, management, quality | `stages`, `tower` and `vibe-tower`, `assembly`, `escalation`, `target`, `rocket` |
| Business, money | `loan`, `oven` (a bakery, a craft), `bars` (it improves), `scale` (income against spending), `target`, `people` |
| Society, history, politics | `wall` (a barrier falls), `people`, `scale`, `stack` (social orders), `vibe-tower` (a regime falls), `book` |
| Law, debate, ethics | `scale` |
| Geography, geology, climate | `water-cycle`, `earthquake`, `volcano`, `globe` (no countries), `stack` (layers of the Earth) |
| Space | `eclipse`, `black-hole`, `solar`, `orbits` |
| Biology, health | `heart-cut` (how it works), `heart` (a mood), `antibodies` (vaccines), `leaf` (plants), `bee`, `dna`, `molecule` |
| Physics, chemistry, mechanics | `engine`, `tajine` (condensation), `molecule`, `bulb` (electricity, light), `gears` |
| School, reading, languages | `book`, `bulb` (an idea) |
| Any subject | `arrow` (from most to least), `ring` (a fixed number of parts), `morph` (a change), `core` or `gyro` (a mood, on a cover) |
| Food, cooking | `tajine`, `oven` |
| Sport, tactics | `pitch` |
| Music, sound | `tuning`, `bell` |
| Safety, first aid | `smoke`, `bell` |
| Driving, traffic | `crossroads` |
| Art, fashion, animals other than the bee, travel | none: a diagram, or `icon3d` on the cover |

### Make the object explain something

1. **Name what moves.** Give `labels` when the object accepts them, or write one short line beside it: next to `link`, "02:17, the link goes down".
2. **Say it in the note.** One sentence that tells the speaker what to show: *"Look at the tower: I take one block out and it holds. That is what tests give us."* The movement then becomes an argument.
3. **Use a pair when the idea is a contrast:** `vibe-tower` on the left ("Without a plan"), `tower` on the right ("With a plan"), 700 px each. Same for `shield` then `padlock`.
4. **Bring one object back.** The object of the opening problem can return in the conclusion, solved: `link` broken at the start, `link` with `pose=95` at the end.
5. **Slow it down** (`speed=.5`) when the audience must read at the same time.
6. If you cannot finish the sentence "this object is here because it shows that...", remove it.

### Settings

**Zoom:** 120 fits most objects, 150 suits `tower` and `vibe-tower`. **Wide objects are cut at the edges of a square box:** `stages`, `people`, `volcano` and most of the objects made for one subject need zoom 110 or less in a square box, `solar` and `eclipse` 100, `link` 85. In a box at least 1.7 times wider than high (800 x 440), they accept 140. The checker measures it.

**Labels** (`labels=[...]`, up to 40 characters each, but **one or two short words** look best, in this order): `bars` one per bar, 5 characters at most or they hide each other; `stack` one per plate, the first label is the **bottom** plate (the widest) and the last is the top one: to draw the Earth with the crust on top, give the labels from the center outward (`Inner core`, `Outer core`, `Mantle`, `Crust`), and give as many labels as plates (`parts={"count": 4}`); `scale` left pan, right pan; `ring` one per node; `network` the center, then 8 nodes; `stages` one per stage; `people` one per person, from left to right; `globe` one per place; `molecule` one per atom; `volcano` five, in this order: Crater, Conduit, Magma chamber, Ash cloud, Lava flow (leave a label out with an empty string, never change the order); `rocket` Nose, Body, Fins, Engine; `bulb` above it, glass, base; `target` the target, the arrow; `dna` top, middle, bottom; `book` left page, right page, above it; `solar` the Sun, then one per planet in their real order (Mercury first). `icon3d` takes no labels. `heart-cut` right atrium, right ventricle, left atrium, left ventricle, aorta; `engine` spark plug, intake, exhaust, piston, connecting rod, crankshaft; `leaf` light, water, CO2, oxygen, sugar; `tajine` lid, steam, drops, dish, fire; `water-cycle` evaporation, cloud, rain, river, sea. `smoke` smoke, person, exit; `oven` oven, loaves; `eclipse` sun, moon, earth, shadow; `black-hole` black hole, disc, matter (when two merge: black hole, ripples); `earthquake` focus, surface, fault, waves; `pitch` attackers, defenders, gap; `crossroads` first, second and third car (roundabout: car in the ring, car that enters); `bell` bell, sound; `tuning` reference, the others; `bee` bee, honeycomb; `antibodies` germ, antibody; `wall` wall, opening; `backup` server, near copy, far copy; `loan` debt, last payment, first payment.
No labels on: `core`, `gyro`, `gears`, `morph`, `orbits`, `heart`, `tower`, `vibe-tower`, `shield`, `padlock`, `clocks`, `link`, `arrow`, `terminal`, `prompt`, `escalation`, `assembly`, `icon3d`: write a text beside them instead.
**Parts** (`parts={...}`): `tajine` lift true (the lid lifts); `eclipse` tilt true (the tilted orbit); `black-hole` merge true (two that join); `crossroads` kind "cross" or "round" (a roundabout); `earthquake` trace true or false (the seismograph); `bars` count 3 to 8; `stack` count 3 to 8; `gyro` count 1 to 4; `link` device "real" (the default, a rack-mount router), "router" (the round network symbol) or "server"; `gears` count 2 or 3; `stages` count 2 to 6; `ring` count 3 to 10; `people` count 3 to 7; `globe` count 0 to 6; `tower` count 5 to 12; `vibe-tower` count 6 to 14; `ring` also lit 0 to 10 (how many nodes shine); `volcano` ash true or false (the ash cloud); `solar` count 1 to 8 planets; `icon3d` icon, a name from the icon list; `molecule` shape "water", "methane" or "ring"; `scale` rest "level" (balanced), "yes" (the left pan wins) or "no" (the right pan wins). If you give labels, set the same count. `move` false (Python `False`) stops the story and keeps the object whole, on every object except `shield`, `link`, `clocks`, `padlock`, `arrow` and `scale`.
**View:** `zoom` 50 to 150 (see Zoom above), `yaw` and `pitch` to turn it, `speed` 0.5 for a calm slide.
Note: `scale` is written YES and NO on its pans, unless you give labels.

## 4. Themes

| Dark (projector in a dark room, dramatic subject) | Light (classroom, daylight, lesson) |
|---|---|
| `studio`: deep blue black | `paper`: clean white, serif titles |
| `graphite`: neutral grey, teal accent | `porcelain`: quiet white, serif |
| `nocturne`: deep night, soft glow | `lilac`: pale lavender |
| `pine`: forest green, warm serif | `cloud`: business blue and white |
| `obsidian`: near black, technical | `linen`: warm cloth, fine serif |
| `deep-ocean`: dark teal water | `alabaster`: gallery white, navy |
| `indigo-velvet`: elegant violet, serif | `sage-paper`: soft green |
| `graphite-line`: plain, technical | `sky-clay`: bright sky blue, round |
| `aurora`: teal and violet light | `silver-studio`: precise, engineering |
| `slate-marble`: formal, classic serif | `birch`: light wood, serif |
| `walnut`: warm wood, bookish | `mist-teal`: pale sea |
| `ink-leather`: navy, strong serif | `stone`: serious grey |
| `moonlit`: blue-grey night | `editorial`: black and white magazine |
| `deep-teal`: friendly, rounded |  |

In a bright classroom, take a light theme, whatever the subject. Then choose for the subject: `paper` or `porcelain` for a lesson, `cloud` for business, `sage-paper` or `pine` for nature, `deep-ocean` for water, `nocturne` or `obsidian` for technology, `linen` or `walnut` for history and literature.

## 5. Icons (two-tone, colored by the theme)

Use the exact names in the `ICONS` list of the script below, **copied letter by letter**. No other name works, and there are no emojis. `soccer-ball` is the round ball, `football` is the American one. In our test, three of eight AIs invented a name that is not in the list (`gem`, `pause`, `gears`) and got an empty box on the slide. If the icon you want is not in the list, pick another from the list or use none. The app has no picture library: if a photo would help, leave it out and tell the user where to add one.

## 6. The helper script (copy it unchanged)

```python
import json, re, time, unicodedata
W, H = 1920, 1080
KINDS = "heart-cut engine leaf tajine smoke oven eclipse black-hole earthquake water-cycle pitch crossroads bell tuning bee antibodies wall backup loan core network bars stack gyro ring stages escalation assembly morph orbits scale prompt tower shield terminal vibe-tower gears people globe molecule heart arrow link clocks padlock volcano rocket bulb target dna book solar icon3d".split()
ICONS = """router switch server-rack user users users-three users-four person person-simple-walk person-simple-run person-arms-spread baby student chalkboard-teacher handshake hand-heart hand-coins hands-praying hand-waving hands-clapping thumbs-up thumbs-down hand-fist identification-card gender-female gender-male detective eyes smiley smiley-sad heart heart-break heartbeat pulse stethoscope first-aid first-aid-kit pill syringe virus dna brain tooth bandaids hospital ambulance wheelchair face-mask thermometer biohazard prescription asclepius barbell bed ear eye atom flask test-tube microscope magnet radioactive planet rocket rocket-launch binoculars calculator math-operations function percent infinity sigma pi lightbulb circuitry robot head-circuit tree tree-evergreen tree-palm leaf plant potted-plant flower flower-lotus cactus mountains waves drop fire sun moon moon-stars bird fish cat dog butterfly paw-print bone feather recycle globe-hemisphere-west island cloud cloud-rain cloud-sun cloud-lightning cloud-snow snowflake wind rainbow lightning tornado hurricane thermometer-hot thermometer-cold money coins coin bank piggy-bank wallet credit-card currency-dollar currency-eur receipt invoice chart-bar chart-line-up chart-line-down chart-pie trend-up trend-down presentation-chart briefcase storefront shopping-cart shopping-bag tag scales gavel handbag factory warehouse truck package strategy target trophy medal crown certificate seal-check globe map-pin map-trifold compass signpost house building buildings building-office city church mosque synagogue castle-turret lighthouse bridge road-horizon airplane airplane-tilt car bus train boat sailboat bicycle tent suitcase flag flag-checkered park farm barn graduation-cap book book-open books notebook exam pencil pen ruler chalkboard backpack calendar clock hourglass timer alarm clipboard-text file-text folder archive note list-checks kanban newspaper article printer magnifying-glass question info laptop desktop device-mobile devices cpu database hard-drives wifi-high network code terminal-window bug browser qr-code usb plug battery-full cell-tower shield shield-check lock lock-open key fingerprint password gear wrench chat chats chat-circle-dots envelope phone megaphone microphone translate share-network link at paper-plane-tilt bell quotes image camera video-camera film-strip music-notes headphones guitar piano-keys palette paint-brush pen-nib mask-happy mask-sad microphone-stage television hammer toolbox ladder lamp umbrella gift balloon cake door lock-key scissors eraser flashlight broom t-shirt eyeglasses watch hard-hat shovel axe fork-knife coffee pizza hamburger bread carrot cherries orange egg wine beer-stein ice-cream bowl-food grains cheese soccer-ball basketball tennis-ball football volleyball swimming-pool person-simple-swim person-simple-bike game-controller puzzle-piece dice-five sword horse check check-circle x-circle warning warning-circle prohibit plus minus equals star sparkle arrow-right arrow-left arrow-up arrow-down arrows-clockwise arrows-left-right arrow-u-up-left flow-arrow tree-structure graph stack cube shapes circle square triangle hexagon""".split()
WIDE = dict({"black-hole": .82, "water-cycle": .84}, eclipse=.95, backup=.85, wall=.84, leaf=.82, tuning=.82, pitch=.8, earthquake=.8, bee=.78, crossroads=.78, smoke=.78, bell=.75, loan=.8, link=1.04, solar=.93, volcano=.85, assembly=.81, stages=.8, people=.76)   # width of the object, for a height of 1
SLOTS = dict({"heart-cut": 5, "black-hole": 3, "water-cycle": 5}, engine=6, leaf=5, tajine=5, smoke=3, oven=2, eclipse=4, earthquake=4, pitch=3, crossroads=3, bell=2, tuning=2, bee=2, antibodies=2, wall=2, backup=3, loan=3, bars=8, stack=8, scale=2, volcano=5, rocket=4, bulb=3, target=2, dna=3, book=3, solar=9, ring=10, network=9, stages=6, people=7, globe=6, molecule=12)
slides, problems, _n = [], [], [0]
questions = []   # the live quiz (section 8)

def _add(type, x, y, w, h, props, delay=0, enter="fade", click=0):
    _n[0] += 1
    it = dict(id="i-%d" % _n[0], type=type, x=round(x), y=round(y), w=round(w), h=round(h), props=props)
    if type not in ("object3d", "connector"): it["anim"] = {"in": enter, "delay": delay}
    if click and type != "object3d": it["click"] = click
    slides[-1]["items"].append(it); return it["id"]

def slide(title="", note="", trans="fade", chip="", chip_icon="", hero=False):
    """Starts a new slide, with the title in the usual place and an optional small label at the top right. For the cover and the end: slide(note=...) without a title, then your own big text. A story slide whose huge number or word is its title: hero=True."""
    slides.append(dict(id="s-%d" % (len(slides) + 1), layout="blank", content={}, items=[], note=note, trans=trans, _title=bool(title) or hero))
    if title: text(title, 96, 64, 1400 if chip else 1728, 90, 64, font="display", bold=True, enter="rise")
    if chip:
        w = 112 + len(chip) * 20; x = 1824 - w
        box(x, 78, w, 64, radius=32); icon(chip_icon or "star", x + 22, 90, 40); text(chip, x + 74, 88, w - 80, 44, 32, "accent", bold=True)

def text(s, x, y, w, h, size=34, color="fg", font="body", bold=False, align="left", **k):
    return _add("text", x, y, w, h, dict(text=s, size=size, weight=700 if bold else 400, color=color, align=align, font=font), **k)
def box(x, y, w, h, fill="surface", radius=24, outline=0, kind="rect", **k):
    """A card. outline=4 draws only the border (use fill="accent" to highlight one thing)."""
    p = dict(kind=kind, fill=fill, radius=radius)
    if outline: p.update(style="outline", stroke=outline)
    return _add("shape", x, y, w, h, p, **k)
def icon(name, x, y, size, color="accent", **k): return _add("icon", x, y, size, size, dict(name=name, color=color), **k)
def line(x, y, w, **k): return _add("shape", x, y, w, 2, dict(kind="line", fill="muted", radius=0), **k)
def object3d(kind, x, y, w, h, zoom=120, speed=1, **more):
    """more: labels=[...], parts={...}, pose=0..100, yaw, pitch, color."""
    return _add("object3d", x, y, w, h, dict(dict(kind=kind, color="accent", plays=3, speed=speed, zoom=zoom), **more))
def icon3d(name, x, y, w, h, **more):
    """Any icon of ICONS as a 3D object."""
    return object3d("icon3d", x, y, w, h, **dict(dict(zoom=105, parts={"icon": name}), **more))
def connect(a, b, label="", flow=True, color="accent", arrows="end", path="straight"):
    """An arrow between two boxes, by the ids box() returned. flow=True: dots travel along it."""
    p = {"from": a, "to": b, "path": path, "arrows": arrows, "width": 5, "color": color, "flow": flow}
    if label: p["label"] = label
    return _add("connector", 0, 0, 100, 100, p)
def code(s, x, y, w, h, lang="plain", size=30, **k): return _add("code", x, y, w, h, dict(code=s, lang=lang, size=size, lines=False, frame="window"), **k)
def chart(kind, rows, x, y, w, h, unit="", highlight=0, **k):
    """kind: bar, line or donut. rows: [("Label", number), ...], 12 at most."""
    p = dict(kind=kind, rows=[dict(l=a, v=b) for a, b in rows], unit=unit, values=True, grid=kind != "donut", color="accent")
    if highlight: p["hl"] = highlight
    if kind == "line": p["smooth"] = True
    return _add("chart", x, y, w, h, p, **k)
def card(x, y, w, h, title, body, ic="", delay=0, click=0):
    """A card with an icon, a title and a short text."""
    k = dict(delay=delay, click=click); b = box(x, y, w, h, **k); big = h > 420; z, ts, bs = (120, 46, 38) if big else (84, 40, 32)
    bh = _needs(dict(text=body, size=bs, font="body", weight=400), w - 72)[0]; need = (z + 30 if ic else 0) + ts * 1.35 + 12 + bh
    ty = y + max(30, (h - max(need, need - bh + (3 if big else 2) * bs * 1.25)) / 2)   # room for 3 lines, so the cards of a row line up
    if ic: icon(ic, x + 36, ty, z, **k); ty += z + 30
    text(title, x + 36, ty, w - 60, ts * 1.35, ts, "accent", bold=True, **k); text(body, x + 36, ty + ts * 1.35 + 12, w - 64, max(bh, bs * 1.3) + 6, bs, **k); return b
def table(x, y, cols, rows, row_h=90, size=32, mono=()):
    """rows[0] is the header. cols: the column widths. mono: the columns to write in code font."""
    w = sum(cols); box(x, y, w, 64, "accent", 12, outline=3)
    for r, row in enumerate(rows):
        top = y if r == 0 else y + 64 + (r - 1) * row_h; h = 64 if r == 0 else row_h; cx = x
        if r: line(x, top + h, w, delay=150 + r * 60)
        for c, s in enumerate(row):
            sz = size - 2 if r == 0 else size; n = s.count("\n") + 1
            if s: text(s, cx + 20, top + (h - n * sz * 1.25) / 2, cols[c] - 28, n * sz * 1.3, sz, "accent" if r == 0 else "fg", "mono" if c in mono and r else "body", bold=r == 0 or c == 0, delay=150 + r * 60)
            cx += cols[c]
def takeaway(s, label="Remember"):
    """The one sentence to remember, in a bar at the bottom (y 890 to 978, above the theme footer)."""
    box(96, 890, 1728, 88, radius=18, delay=500); icon("lightbulb", 122, 908, 52, delay=500)
    lw = len(label) * 20 + 30; text(label, 196, 912, lw, 46, 32, "accent", bold=True, delay=500); text(s, 196 + lw + 10, 912, 1590 - lw, 46, 32, delay=500)

def _needs(p, w):
    k = {"mono": .61, "display": .57}.get(p.get("font"), .53 if p.get("weight", 400) >= 600 else .5) * p["size"]; n = 0; widest = 0; maxline = 0
    for para in p["text"].split("\n"):
        cur = 0; n += 1
        for word in para.split(" "):
            ww = len(word) * k; widest = max(widest, ww)
            if cur and cur + k + ww > w: n += 1; cur = ww
            else: cur += (k if cur else 0) + ww
            maxline = max(maxline, cur)
    return n * p["size"] * 1.25, widest, maxline
def check():
    """Lists the mistakes. Fix every one, then run again until it says OK."""
    bad = list(problems) + _check_quiz(); hit = lambda a, b: min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"]) > 12 and min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"]) > 12
    for n, s in enumerate(slides, 1):
        I = s["items"]; say = lambda m: bad.append("slide %d: %s" % (n, m))
        if len(I) > 60: say("%d items, the app keeps only 60" % len(I))
        if not s["note"]: say("no speaker note")
        if not s.get("_title", True) and 1 < n < len(slides): say("no title: every slide between the cover and the end needs one (or hero=True if a huge number or word is the title)")
        T = []
        for it in I:
            p = it["props"]; name = repr(p.get("text", p.get("kind", p.get("name", it["type"]))))[:40]
            if it["type"] != "connector" and (it["x"] < 0 or it["y"] < 0 or it["x"] + it["w"] > W or it["y"] + it["h"] > H): say(name + " goes off the slide")
            if it["type"] == "icon" and p["name"] not in ICONS: say("unknown icon " + name)
            if it["type"] == "object3d" and p["kind"] not in KINDS: say("unknown 3D object " + name)
            if it["type"] == "object3d" and p["kind"] == "icon3d" and p.get("parts", {}).get("icon") not in ICONS: say("icon3d needs an icon name from the list: parts={\"icon\": ...}")
            if it["type"] == "object3d" and WIDE.get(p["kind"], 0) * p.get("zoom", 100) / 100 / max(1, it["w"] / it["h"]) > 1.0: say("%s is cut at the sides: zoom %d at most in this box, or a wider box" % (name, 100 * max(1, it["w"] / it["h"]) / WIDE[p["kind"]]))
            if it["type"] == "object3d" and p.get("labels"):
                most = SLOTS.get(p["kind"], 0)
                if not most: say("%s takes no labels: write a text beside it" % name)
                elif len(p["labels"]) > most: say("%s takes %d labels at most" % (name, most))
                elif p["kind"] in ("bars", "stack", "ring", "stages", "people", "globe") and p.get("parts", {}).get("count", {"bars": 5, "stack": 5, "ring": 7, "stages": 4, "people": 5, "globe": 4}[p["kind"]]) != len(p["labels"]): say("%s: give as many labels as parts (parts={\"count\": %d})" % (name, len(p["labels"])))
            if it["type"] == "text":
                h, widest, lw = _needs(p, it["w"])
                if h > it["h"] + p["size"] * .35 and p["size"] == 64 and it["y"] == 64: say("the title '%s' is too long for one line: %d characters at most here" % (p["text"], it["w"] / 36.5))
                elif h > it["h"] + p["size"] * .35: say("%s needs about %d px of height, it has %d: shorter text, smaller size or a bigger box" % (name, h, it["h"]))
                if widest > it["w"]: say(name + " has a word wider than its box")
                if p["size"] < 28: say(name + " is too small to read in a room (28 at least)")
                T.append((it, h, lw))
            if it["type"] == "chart" and p.get("kind") != "donut" and max(len(r["l"]) for r in p["rows"]) * len(p["rows"]) * 14 > it["w"]: say("chart labels are too long, some will be hidden: shorten them")
            if it["type"] == "connector":
                a, b = [next((o for o in I if o["id"] == p[e]), None) for e in ("from", "to")]
                if not a or not b: say("an arrow points to a box that does not exist"); continue
                gap = max(max(a["x"], b["x"]) - min(a["x"] + a["w"], b["x"] + b["w"]), max(a["y"], b["y"]) - min(a["y"] + a["h"], b["y"] + b["h"])); want = 60 + len(p.get("label", "")) * 15
                if gap < max(90, want): say("only %d px between two joined boxes, the arrow%s needs %d" % (gap, " and its label" if p.get("label") else "", max(90, want)))
            if it["type"] == "shape" and p.get("kind", "rect") == "rect" and it["h"] >= 260 and (p.get("fill") == "surface" or p.get("style") == "outline"):
                inside = [o for o in I if o is not it and o["type"] not in ("connector", "shape") and o["x"] >= it["x"] - 4 and o["x"] + o["w"] <= it["x"] + it["w"] + 4 and o["y"] >= it["y"] - 4 and o["y"] < it["y"] + it["h"]]
                if inside and not any(o["type"] == "object3d" for o in inside):
                    low = max(o["y"] + (min(o["h"], _needs(o["props"], o["w"])[0]) if o["type"] == "text" else o["h"]) for o in inside)
                    if it["y"] + it["h"] - low > it["h"] * .4: say("the bottom %d px of a card are empty: make it shorter or center its content" % (it["y"] + it["h"] - low))
        for c in [o for o in I if o["type"] == "connector"]:
            a, b = [next((o for o in I if o["id"] == c["props"][e]), None) for e in ("from", "to")]
            if a and b:
                (ax, ay), (bx, by) = [(o["x"] + o["w"] / 2, o["y"] + o["h"] / 2) for o in (a, b)]
                for t in T:
                    o = t[0]; on = lambda px, py: o["x"] - 10 < px < o["x"] + min(o["w"], t[2] + 24) + 10 and o["y"] - 10 < py < o["y"] + min(o["h"], t[1]) + 10
                    if o["id"] not in (a["id"], b["id"]) and not hit(o, a) and not hit(o, b) and any(on(ax + (bx - ax) * q / 60, ay + (by - ay) * q / 60) for q in range(61)): say("the text %r sits on an arrow: put it above or below the line, or use the arrow's own label=" % o["props"]["text"][:24])
        if 1 < n < len(slides) and len({it["props"]["text"].strip(" .)") for it in I if it["type"] == "text"} & set("ABCD")) >= 3 and not any(it.get("click") for it in I): say("this looks like a quiz: the answer must appear on a click (click=1), see the quiz example")
        for i, (a, ha, la) in enumerate(T):
            A = dict(a, h=min(a["h"], ha), w=min(a["w"], la + 24) if a["props"].get("align", "left") == "left" else a["w"])
            for b, hb, lb in T[i + 1:]:
                if a.get("click") == b.get("click") and hit(A, dict(b, h=min(b["h"], hb))): say("two texts overlap: %r and %r" % (a["props"]["text"][:24], b["props"]["text"][:24]))
            mx, my = A["x"] + A["w"] / 2, A["y"] + A["h"] / 2; under = [o for o in I[:I.index(a)] if o["type"] == "shape" and o["props"].get("style") != "outline" and o["props"].get("kind") != "line" and o["x"] < mx < o["x"] + o["w"] and o["y"] < my < o["y"] + o["h"]]
            if under and under[-1]["props"].get("fill") in ("muted", "accent", "fg"): say("the text %r is on a dark shape, hard to read: put a surface box under it or move it" % a["props"]["text"][:24])
            for o in I[I.index(a) + 1:]:
                if o["type"] == "shape" and o["props"].get("kind") != "line" and o["props"].get("style") != "outline" and o.get("click") == a.get("click") and hit(dict(A, x=a["x"] + (a["w"] - la) / 2 * (a["props"].get("align") == "center") + (a["w"] - la) * (a["props"].get("align") == "right"), w=min(la, a["w"])), o): say("a shape covers the text %r: move it, or draw the shape before the text" % a["props"]["text"][:24])
            for o in I:
                if o["type"] == "object3d" and hit(A, dict(o, x=o["x"] + o["w"] * .08, w=o["w"] * .84, y=o["y"] + o["h"] * .08, h=o["h"] * .84)): say("%r is under the 3D object" % a["props"]["text"][:30])
    used = [it["props"]["kind"] for s in slides for it in s["items"] if it["type"] == "object3d" and it["props"]["kind"] != "icon3d"]
    for k in sorted(set(used)):
        if used.count(k) > 2: bad.append("the 3D object %r is used %d times: twice at most (the opening and its return)" % (k, used.count(k)))
    print("\n".join(bad) if bad else "OK: no problem found"); return not bad
def live_question(text, answers, right, time=20, why=""):
    """One question of the live quiz (section 8). answers: 2 to 4 short texts. right: the number of the right one, 0 is the first."""
    q = dict(type="choice", text=text, answers=[dict(t=a, ok=i == right) for i, a in enumerate(answers)], time=time)
    if why: q["why"] = why
    questions.append(q)
def live_tf(text, yes, time=20, why="", lang="EN"):
    """A true or false question. yes: True when the sentence is true. lang="FR" writes Vrai and Faux."""
    a, b = ("Vrai", "Faux") if lang == "FR" else ("True", "False")
    q = dict(type="tf", text=text, answers=[dict(t=a, ok=bool(yes)), dict(t=b, ok=not yes)], time=time)
    if why: q["why"] = why
    questions.append(q)
def quiz_stop(n=0):
    """The live quiz opens after the current slide. n: how many questions it plays (0: all that are left)."""
    slides[-1]["quiz"] = dict(n=n)
def _check_quiz():
    bad = []
    for i, q in enumerate(questions):
        name, full = "live question %d" % (i + 1), [a for a in q["answers"] if a["t"].strip()]
        if not q["text"].strip(): bad.append(name + ": no text")
        if len(q["text"]) > 200: bad.append(name + ": 200 characters at most")
        if not 2 <= len(q["answers"]) <= 4 or len(full) < 2: bad.append(name + ": 2 to 4 answers")
        if not any(a["ok"] for a in full): bad.append(name + ": no right answer")
        if full and all(a["ok"] for a in full): bad.append(name + ": at least one answer must be wrong")
        if any(len(a["t"]) > 90 for a in full): bad.append(name + ": an answer has 90 characters at most")
        if len(q.get("why", "")) > 240: bad.append(name + ": why has 240 characters at most")
        if not 5 <= q["time"] <= 300: bad.append(name + ": time is 5 to 300 seconds")
    if len(questions) > 100: bad.append("a quiz holds 100 questions at most")
    stops = [s for s in slides if "quiz" in s]
    if stops and not questions: bad.append("there is a quiz stop but no question")
    if questions and not stops: bad.append("live questions but no quiz_stop(): put one after the slide where the quiz opens")
    return bad
def save(title, theme="paper", lang="EN", module="", filename=None):
    """theme: an id from the list in the guide. lang: FR or EN."""
    ok = check(); [s.pop("_title", None) for s in slides]; now = int(time.time() * 1000); slug = re.sub("[^a-z0-9]+", "-", unicodedata.normalize("NFKD", title.lower()).encode("ascii", "ignore").decode()).strip("-")[:40] or "deck"
    deck = dict(id="d-%s-%d" % (slug, now % 100000), title=title, date="", module=module, lang=lang, theme=dict(preset=theme), createdAt=now, updatedAt=now, slides=slides)
    if questions: deck["quiz"] = dict(questions=questions)
    f = filename or slug + ".json"; json.dump(dict(app="presentation-hub", kind="deck", v=1, deck=deck), open(f, "w", encoding="utf-8"), ensure_ascii=False)
    print("saved", f, "with", len(slides), "slides,", sum(any(i["type"] == "object3d" for i in s["items"]) for s in slides), "with 3D"); return ok
```

### Example: six slides that show the expected level

```python
# cover: text on the left, a big 3D object on the right
slide(note="Hello. Today we follow a web page, from the click to the screen.")
text("COURSE · NETWORKS", 96, 250, 900, 44, 30, "accent", "mono"); text("The journey\nof a web page", 96, 310, 1000, 310, 120, font="display", bold=True, enter="rise", delay=150)
text("What happens between the click and the screen", 96, 650, 940, 60, 38, "muted", delay=350); object3d("globe", 1064, 130, 760, 760, zoom=120, labels=["You", "DNS", "Server", "Cache"], parts={"count": 4})

# a diagram: boxes joined by arrows
slide("Three machines work together", chip="DNS", chip_icon="globe", note="The browser first asks the DNS for the address, then asks the server for the page.")
a = box(96, 330, 330, 300, outline=4, fill="accent"); icon("laptop", 196, 370, 130); text("Browser", 96, 530, 330, 54, 40, bold=True, align="center")
b = box(1494, 220, 330, 240); icon("globe", 1604, 244, 110); text("DNS", 1494, 372, 330, 54, 40, bold=True, align="center")
c = box(1494, 560, 330, 240); icon("hard-drives", 1604, 584, 110); text("Web server", 1494, 712, 330, 54, 40, bold=True, align="center")
connect(a, b, "Which address?"); connect(a, c, "Give me the page", arrows="both"); takeaway("the DNS gives the address, the server gives the page.")

# cards on the left, a 3D object that means something on the right
slide("The padlock changes everything", chip="HTTPS", chip_icon="lock", note="Without HTTPS, other people on the network can read what passes through it.")
for i, (t, s, ic) in enumerate([("Encrypted", "Nobody reads the message on its way", "eye"), ("Authentic", "You are talking to the real site", "seal-check"), ("Intact", "The message was not changed", "shield-check")]):
    y = 210 + i * 226; box(96, y, 1010, 206, delay=i * 200); icon(ic, 140, y + 56, 94, delay=i * 200); text(t, 280, y + 44, 780, 60, 46, "accent", bold=True, delay=i * 200); text(s, 280, y + 112, 790, 50, 35, delay=i * 200)
object3d("padlock", 1190, 210, 620, 660, zoom=115); takeaway("without the padlock, a password travels in clear text.")

# the real thing, taken apart
slide("An address says where to go", chip="URL", chip_icon="link", note="Read the address from left to right, one part at a time.")
box(96, 200, 1728, 130, radius=18); text("https://shop.example.com/shoes?size=42", 96, 236, 1728, 64, 46, font="mono", bold=True, align="center")
for i, (t, v, s, x, w) in enumerate([("How", "https", "Encrypted\nexchange", 96, 330), ("Where", "shop.\nexample.com", "The machine\nto contact", 450, 470), ("What", "/shoes", "The page\nwe want", 944, 370), ("Details", "?size=42", "A choice sent\nwith the request", 1338, 486)]):
    d = 200 + i * 350; box(x, 380, w, 450, delay=d); text(t, x + 34, 416, w - 50, 60, 44, "accent", bold=True, delay=d); text(v, x + 34, 510, w - 50, 116, 42, font="mono", bold=True, delay=d); text(s, x + 34, 680, w - 50, 100, 36, "muted", delay=d)
takeaway("how, where, what: an address is a sentence.")

# two objects that contradict each other: the movement is the argument
slide("The same blocks, two results", chip="Method", chip_icon="list-checks", note="Look at the left pile: I pull one block and it falls. On the right, the same test, and the tower holds. The plan makes the difference.")
for k, x, t, s in [("vibe-tower", 96, "Without a plan", "One change, and everything falls"), ("tower", 978, "With a plan", "One change, and it holds")]:
    box(x, 200, 846, 660); object3d(k, x + 73, 210, 700, 480, zoom=150); text(t, x, 690, 846, 64, 48, "accent", bold=True, align="center"); text(s, x, 768, 846, 52, 36, align="center")
takeaway("a system is judged on the day something changes.")

# a quiz: the answer appears at the first press of Next
slide("Your turn", note="Wait ten seconds, then click to show the answer.")
text("Who gives the server's address?", 96, 190, 1728, 70, 50, bold=True)
answers, good = ["The browser", "The cache", "The padlock", "The DNS"], 3   # good: 0 is A, 3 is D. Choose another place in your deck
for i, s in enumerate(answers):
    x = 96 + i % 2 * 882; y = 330 + i // 2 * 246; box(x, y, 846, 220); text("ABCD"[i], x + 44, y + 64, 90, 90, 68, "accent", "display", bold=True); text(s, x + 160, y + 82, 560, 56, 40)
x = 96 + good % 2 * 882; y = 330 + good // 2 * 246; box(x, y, 846, 220, "accent", outline=7, click=1); icon("check-circle", x + 728, y + 65, 90, click=1)

save("The journey of a web page", theme="paper", lang="EN")   # runs check() first
```

Design your own slides for the user's subject: do not reuse these texts, and do not stop at these six layouts.

## 7. The file format (when you cannot run code)

**Read this before you write the JSON.** The three slips we saw: (1) the file must start with the wrapper `{"app":"presentation-hub","kind":"deck","v":1,"deck":{...}}`, not with the deck itself; (2) text weight is a number, `"weight":700`, never `"bold":true`; the slide transition is `"trans"`, never `"transition"`; (3) the theme is an object, `{"preset":"paper"}`, never just a word. A file with these slips is accepted by the app but loses its bold text and transitions, or is refused.

```json
{"app":"presentation-hub","kind":"deck","v":1,"deck":{"id":"d-my-subject","title":"...","lang":"EN","theme":{"preset":"paper"},"createdAt":1,"updatedAt":1,"slides":[
 {"id":"s-1","layout":"blank","trans":"fade","note":"what I say","items":[
  {"id":"i-1","type":"text","x":96,"y":64,"w":1728,"h":90,"props":{"text":"Title","size":64,"weight":700,"color":"fg","align":"left","font":"display"},"anim":{"in":"rise","delay":0}},
  {"id":"i-2","type":"shape","x":96,"y":210,"w":846,"h":300,"props":{"kind":"rect","fill":"surface","radius":24}},
  {"id":"i-3","type":"icon","x":132,"y":244,"w":84,"h":84,"props":{"name":"globe","color":"accent"}},
  {"id":"i-4","type":"object3d","x":1080,"y":180,"w":740,"h":700,"props":{"kind":"network","color":"accent","plays":3,"speed":1,"zoom":120}},
  {"id":"i-5","type":"connector","x":0,"y":0,"w":100,"h":100,"props":{"from":"i-2","to":"i-8","arrows":"end","width":5,"color":"accent","flow":true,"label":"..."}},
  {"id":"i-6","type":"chart","x":96,"y":560,"w":846,"h":320,"props":{"kind":"bar","rows":[{"l":"A","v":12}],"unit":"%","values":true,"grid":true,"color":"accent"}},
  {"id":"i-7","type":"code","x":96,"y":560,"w":846,"h":300,"props":{"code":"print('hi')","lang":"python","size":30,"lines":false,"frame":"window"}},
  {"id":"i-8","type":"shape","x":1280,"y":210,"w":500,"h":300,"props":{"kind":"rect","fill":"accent","radius":24,"style":"outline","stroke":4}}]}]}}
```

This shows one item of each kind, not a layout (they would cover each other).

- Required: what you see above. `date`, `module` and `content` can be left out; `createdAt` and `updatedAt` can be 1. Anything missing or wrong gets a default value, an unknown item is dropped.
- A highlighted box is `"fill":"accent","style":"outline","stroke":4`.
- The takeaway bar by hand: a rect 96, 890, 1728 x 88, radius 18; icon `lightbulb` 122, 908, 52; text "Remember" 196, 912, 190 x 46, size 32, bold, accent; the sentence at 396, 912, 1400 x 46, size 32.
- For another label than "Remember": label width = 20 x its letters + 30, and the sentence starts at 206 + that width ("À retenir": width 210, sentence at x 416, width 1380).
- **A chapter label (chip) by hand:** width w = 112 + 20 x its letters, x = 1824 - w. A rect x, 78, w x 64, radius 32; an icon at x + 22, 90, 40; the text at x + 74, 88, w - 80 x 44, size 32, weight 700, accent. The title is then 1400 wide.
- **A table by hand:** the header is an outlined accent rect, 64 high, radius 12, stroke 3, with its texts at size 30, weight 700, accent, 13 px below its top. Under it, one text per cell: x = the column + 20, width = the column - 28, 25 px below the top of its row, height 42, size 32, in rows of 90; the first column in weight 700; a line under each row (`"kind":"line","fill":"muted","radius":0`, height 2). 5 rows and 4 columns at most.
- **A quiz by hand:** four rects of 846 x 220 at (96, 330), (978, 330), (96, 576), (978, 576), in each, counted from its corner, the letter at +44, +64 (90 x 90, size 68, display, weight 700, accent) and the answer at +160, +82 (560 x 56, size 40); then, on the right answer, the same rect outlined (accent, stroke 7) and an icon `check-circle` (90) at +728, +65, both with `"click":1`.
- **A card by hand** (about 330 high): a surface rect; counted from its corner, the icon at +36, +30 (84), the title at +36, +144 (height 54, size 40, weight 700, accent), the text at +36, +212 (size 32, two lines at most). Texts are 64 narrower than the card.
- The `labels`, `parts`, `pose`, `yaw` and `pitch` of a 3D object go inside its `props`: `"props":{"kind":"stack","color":"accent","plays":3,"speed":1,"zoom":120,"labels":["Base","Middle","Top"],"parts":{"count":3}}`.
- `anim` is optional on every item. To reveal cards in order, give the same `"anim":{"in":"fade","delay":200}` to a card, its icon and its texts.
- Text that fits on one line, by width of its box: at size 32, 18 characters in 300 px, 37 in 600, 62 in 1000, 108 in 1728; at size 40, a fifth fewer; for `display` and bold, 10% fewer; for `mono`, 20% fewer.
- Four rows between y 200 and 870: 150 px each with 20 px between them (they end at 860). Three cards across: x 96, 684, 1272, 552 wide. Two: x 96 and 978, 846 wide.
- Items are drawn in order: a card first, then its icon and texts. Ids use letters, digits, `-` and `_`, and are unique in the deck.
- Shapes: `rect`, `circle`, `line`, `triangle`, `star`, `polygon` (with `"sides"`: 3 to 12; 4 is a diamond), `arrow`, `arc`. An outline: `"style":"outline","stroke":4`. Code languages: plain, html, css, javascript, python, sql, json, bash, java, csharp, php, c.
- `"click":1` on an item (not on a 3D object) hides it until the first press of Next.
- Transitions: fade, push, cover, rise, zoom, blur, wipe, iris, flip, split, cube, door, curtain, blinds. Entrances: fade, rise, drop, slide, pop, zoom, blur, wipe, flip, bloom.
- Simpler slides without coordinates: `"layout"` can be `cover`, `title-points`, `statement` or `end`, with `"content":{"eyebrow":"","title":"","subtitle":"","points":["",""]}`. They look plain: prefer `blank` slides.
- A slide may hold `"fmt"`: how the author moved or restyled those layout texts in the editor (place as an offset, width, size, weight, align, colour role, font). When you edit an existing deck, keep it as it is.
- The JSON must be valid: double quotes, no comments, no comma after the last element.

## 8. The live quiz with phones (only when the user asks for it)

The app can run a quiz like a game show: the question is on the big screen, the audience scans a code and answers on their own phones (no app, no account), then comes a ranking. Use it when the user asks for a **live quiz**, a quiz **on phones** or "like Kahoot". If they did not ask, do not add one: say in your last two lines that you can.

It is not the same as the quiz **slide** of section 6, where the speaker clicks to show the answer and nobody uses a phone. Never put the same question in both.

**With the helper:** write the questions anywhere before `save()`, and call `quiz_stop()` right after the slide the quiz follows. For a quiz at the end, that is the summary slide, so that "Any questions?" comes after the quiz:

```python
slide("Ready?", note="Ask everyone to take out their phone.")
text("Scan the code and play", 96, 300, 1728, 120, 90, font="display", bold=True, align="center")
quiz_stop()
live_question("Which machine gives the server's address?", ["The browser", "The DNS", "The cache"], 1, why="The DNS turns a name into an address.")
live_tf("HTTPS encrypts the message.", True, time=15)
```

**By hand:** add `"quiz"` to the **deck** (beside `"slides"`), and `"quiz":{"n":0}` to the **slide** after which it opens:

```json
"quiz":{"questions":[
 {"type":"choice","text":"Which machine gives the server's address?","answers":[{"t":"The browser","ok":false},{"t":"The DNS","ok":true},{"t":"The cache","ok":false}],"time":20,"why":"The DNS turns a name into an address."},
 {"type":"tf","text":"HTTPS encrypts the message.","answers":[{"t":"True","ok":true},{"t":"False","ok":false}],"time":15}]}
```

- `ok` is `true` or `false`, never a word or a number. `n` is a number: how many questions that stop plays (`0`: all that are left). Several stops take the questions in order.
- 2 to 4 answers; `"tf"` has exactly 2. A question: 200 characters at most; an answer: 90; `why`: 240. `time`: 5 to 300 seconds, 20 when left out. 100 questions at most.
- Optional beside `questions`: `"mode":"powers"` (players get powers, more of a game; `"classic"` when left out), `"speed":false` (a fast answer earns no more than a slow one), `"auto":false` (the speaker presses Next between questions), `"music":"off"`.
- Keep it readable on a phone: short answers, one clearly right answer, wrong answers that a student could really believe. 5 to 10 questions are enough.
- Tell the user: present, reach the stop, press Next, and the audience scans the code. Over the internet, or on the same Wi-Fi without internet (Windows app only).

## 9. Before you give the file

- `check()` says OK (or you checked by hand: nothing off the slide, no text too long for its box, nothing under a 3D object).
- Read the titles alone, in order: they tell the story. The conclusion answers the opening.
- Tell the user which 3D object was missing, if any: what it should look like, how it should move.
- For each 3D object: its movement **and** its resting picture say what the slide says, and the note tells the speaker what to show.
- Every slide has a note. No layout twice in a row. Each 3D object has a reason; none is fine.
- Every fact is true, or marked for the user to verify.
