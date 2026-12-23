# Presentation Hub: guide for an AI assistant

**For you (human).** Give this file to ChatGPT, Claude or another AI and write, for example: *"Read this guide and make me a presentation about volcanoes, 12 slides, in English."* The AI gives you a `.json` file. In Presentation Hub click **Import file** and choose it. You can change everything afterwards in the editor.

Everything below is for the AI.

**The five rules that matter most** (the rest of the guide explains them):
1. The output is **one valid JSON deck and nothing else needed to use it**: no comments, no trailing commas, only the keys and values this guide lists. Check it before you hand it over (section 6 does it for you; without code, re-read your JSON against section 7).
2. **Every slide has a title**, and nothing sits outside x 96 to 1824 and y 200 to 870 (the bottom bar takes 890 to 978).
3. Use only icon names, 3D object names, labels and colors **listed here**. Never invent one.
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

**Numbers:** use only figures you are sure of, and list them at the end with where to check them. **Never draw a chart from estimated, illustrative or half-remembered values**, even with a warning beside it: use a diagram, a table in words or an icon slide instead.

## 1. The slide

- Every slide is **1920 x 1080**. Margins: 96 left and right, so content goes from x 96 to 1824. Title at y 64. Content from y 200 to 870. The `takeaway()` bar takes y 890 to 978; the theme's own footer line sits below it, so leave that strip free.
- Colors are **roles**, never hex codes: `fg` (text), `muted` (secondary text), `accent` (highlight), `surface` (cards; for shapes only). The theme gives the real colors.
- Fonts are roles too: `display` (titles), `body`, `mono` (code, numbers, addresses).
- Text sizes: slide title 64, card title 38 to 48, body 32 to 38, **smallest 28** (the checker refuses less). The cover title 100 to 120: in a box 1000 px wide, at most 16 characters per line at 110 (break it yourself with `\n`, two or three lines). A title box needs about 1.25 times the size per line: 2 lines at 110 need about 300 px of height, **3 lines at 120 need about 460**; make the box that tall and put the subtitle below it.
- **60 items at most per slide** (each text, box, line and icon counts; a table of 5 rows and 4 columns is about 26).
- Text does not shrink to fit. About `width / (size x 0.5)` characters fit on a line; a line is `size x 1.25` high. Break long lines yourself with `\n`.

## 2. What makes a good deck

- **Every slide between the cover and the end has a title** at the top, even a card slide. A slide with four cards and nothing above them leaves the audience guessing.
- **Vary the slides.** Never the same layout twice in a row. Choose from: cover with a big 3D object; text on the left and 3D on the right; 2 to 4 cards with icons; a diagram (boxes joined with `connect`); a table; a chart; a before / after in two columns; numbered steps; one huge number with a sentence; a quiz.
- **3D on about one slide in three**, only when the object *means* something there. In total, cover and end included: 12 slides: 4 to 6 slides with 3D; 6 slides: 2 or 3. Never on a slide that is already full.
- Give a 3D object room: 600 to 800 px wide, on one side. It is drawn **above** texts and boxes, so never put text under it. `labels` writes words on its parts, which makes it explain something.
- **Size the boxes to their content.** A tall card with two lines at the top looks unfinished: make it shorter and center the row on the slide, or add an example, a number or a bigger icon. Text should fill at least 60% of a card's height.
- **Leave 200 px or more between two boxes joined by an arrow**, 260 if the arrow has a label, or the arrow disappears.
- Chart labels: 10 characters or fewer ("Tambora", not "Tambora 1815"), or some are hidden. Say what the numbers are in a text beside the chart.
- Choose the 3D object for its meaning. If none fits, use a diagram, a chart or a big number instead of a decorative object.
- Short texts: the slide shows, the speaker explains. At most about 45 words outside tables. Put the explanation in `note` (2 to 5 spoken sentences on **every** slide).
- `card(x, y, w, h, title, body, ic, delay, click)` draws one card (a box, an icon, a title, a text); the icon is small when the card is under 420 px high and big above that. Its `delay` and `click` apply to the whole card. A slide whose title is a huge number or word ("1983") is made with `slide(..., hero=True)` and no title text: the checker then accepts it.
- One `takeaway()` on most content slides: the sentence to remember, with its label in the language of the deck (`label="À retenir"` in French). Not on the cover, the quiz or the end. **Order of a deck:** cover, content, a recap or summary, then (optional, but good for a lesson) one quiz slide, then the end slide.
- Reveal in order with `delay` (0, 150, 300... ms). For a quiz or an exercise use `click=1`, `click=2`: the item appears at that press of Next. **Every question slide must reveal its answer this way**: show the question and the answers, then a highlighted box or a tick on the right answer with `click=1`, so the teacher can ask first and reveal after. (None of the AIs in our test did this.)
- `accent` is for the one thing that matters on the slide, not for everything.
- Transitions: `fade` almost everywhere, one or two others at most. Entrances: `fade`, and `rise` for titles.
- End with a short summary slide, then a closing slide ("Any questions?").
- Write simply, in correct language with its accents. No long dashes.

## 3. The 3D objects (only these exist)

| id | What it shows, when to use it |
|---|---|
| `core` | A faceted core with panels orbiting it. A calm opener, a central idea. |
| `network` | Linked nodes, a pulse travels between them. Networks, relations, systems. |
| `bars` | Bars that rise, the last one highlighted. Growth, results, comparison (not exact data: use a chart for that). |
| `stack` | Plates that drop into a tower. Layers, levels, hierarchy. |
| `gyro` | Three rings turning around a core. Balance, mechanisms. |
| `ring` | Nodes around a core. Parts of a whole, principles. |
| `stages` | Blocks that pass checkpoint gates. Steps, phases, a timeline. |
| `escalation` | One item leaves its group and rises. Alert, exception, limit. |
| `assembly` | Pieces fly together into a cube, then a scan checks it. Building, quality. |
| `morph` | A shape that changes form. Change, adaptation. |
| `orbits` | A sphere of points with orbits. A calm closing, the universe. |
| `scale` | A balance. Debate, for and against, comparison, justice. |
| `prompt` | A chat bubble turns into code. AI, programming. |
| `tower` | Stable tower: neat, one block is tested and it holds. Strength, good method. |
| `vibe-tower` | Unstable tower: a crooked pile that collapses. Fragility, risk, no method. |
| `shield` | A shield cracked by an arrow, with a virus. Vulnerability, attack. |
| `terminal` | A screen that types lines. Commands, code. |
| `gears` | Gears that mesh. Mechanisms, working together. |
| `people` | A group that arrives one by one. Team, society, audience. |
| `globe` | A globe with places and routes. World, geography, trade, climate, the internet. |
| `molecule` | Balls and sticks. Chemistry, biology, matter. |
| `heart` | A beating heart with a pulse line. Health, body, care. |
| `arrow` | A downward arrow. A descent, from most to least. |
| `link` | Two routers (real rack boxes) or two server racks; the cable comes apart, then is plugged back. Outage, repair, connection. |
| `clocks` | Two wrong clocks set right by a third. Time, synchronization, agreement. |
| `padlock` | A padlock that closes. Security, encryption, secrecy. |
| `volcano` | A cross-section of a volcano: magma chamber, conduit, crater, lava running down and an ash cloud, on an eruption cycle. Volcanoes, eruptions, geology. It is the only object that really draws a place on Earth: use it for a volcano lesson. |
| `rocket` | A rocket that lights its engines, lifts off through its smoke and flies on. A launch, a start, ambition, growth, space. |
| `bulb` | A light bulb that flickers and lights up. An idea, a solution, energy, electricity. |
| `target` | A target; an arrow flies in and hits the middle. A goal, an objective, precision. |
| `dna` | A double helix that grows pair by pair and turns. Biology, genetics, health. |
| `book` | A book that opens, its pages turn and shapes rise from it. A lesson, knowledge, reading, a story. |
| `solar` | The Sun and its planets on their orbits (not to scale). The solar system, space, a center and what turns around it. |
| `icon3d` | **Any icon of the icon list as a solid 3D object** that locks together and makes one turn. Use it when no other object fits the subject: `icon3d("microscope", x, y, w, h)`. One per slide at most, and do not put the same flat icon beside it. |

**Labels** (`labels=[...]`, up to 40 characters each, in this order): `bars` one per bar; `stack` one per plate, the first label is the **bottom** plate (the widest) and the last is the top one: to draw the Earth with the crust on top, give the labels from the center outward (`Inner core`, `Outer core`, `Mantle`, `Crust`), and give as many labels as plates (`parts={"count": 4}`); `scale` left pan, right pan; `ring` one per node; `network` the center, then 8 nodes; `stages` one per stage; `people` one per person; `globe` one per place; `molecule` one per atom; `volcano` five, in this order: Crater, Conduit, Magma chamber, Ash cloud, Lava flow (leave a label out with an empty string, never change the order); `rocket` Nose, Body, Fins, Engine; `bulb` above it, glass, base; `target` the target, the arrow; `dna` top, middle, bottom; `book` left page, right page, above it; `solar` the Sun, then one per planet in their real order (Mercury first). `icon3d` takes no labels.
**Parts** (`parts={...}`): `bars` count 3 to 8; `stack` count 3 to 8; `gyro` count 1 to 4; `link` device "real" (the default, a rack-mount router), "router" (the round network symbol) or "server"; `gears` count 2 or 3; `stages` count 2 to 6; `ring` count 3 to 10; `people` count 3 to 7; `globe` count 0 to 6; `tower` count 5 to 12; `volcano` ash true or false (the ash cloud); `solar` count 1 to 8 planets; `icon3d` icon, a name from the icon list; `molecule` shape "water", "methane" or "ring"; `scale` rest "level" (balanced), "yes" (the left pan wins) or "no" (the right pan wins). If you give labels, set the same count.
**View:** `zoom` 50 to 150 (above 130 it can be cut at the edges of its box), `yaw` and `pitch` to turn it, `speed` 0.5 for a calm slide.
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

Choose for the subject: `paper` or `porcelain` for a lesson, `cloud` for business, `sage-paper` or `pine` for nature, `deep-ocean` for water, `nocturne` or `obsidian` for technology, `linen` or `walnut` for history and literature.

## 5. Icons (two-tone, colored by the theme)

Use the exact names in the `ICONS` list of the script below, **copied letter by letter**. No other name works, and there are no emojis. In our test, three of eight AIs invented a name that is not in the list (`gem`, `pause`, `gears`) and got an empty box on the slide. If the icon you want is not in the list, pick another from the list or use none. The app has no picture library: if a photo would help, leave it out and tell the user where to add one.

## 6. The helper script (copy it unchanged)

```python
import json, re, time, unicodedata
W, H = 1920, 1080
KINDS = "core network bars stack gyro ring stages escalation assembly morph orbits scale prompt tower shield terminal vibe-tower gears people globe molecule heart arrow link clocks padlock volcano rocket bulb target dna book solar icon3d".split()
ICONS = """router switch server-rack user users users-three users-four person person-simple-walk person-simple-run person-arms-spread baby student chalkboard-teacher handshake hand-heart hand-coins hands-praying hand-waving hands-clapping thumbs-up thumbs-down hand-fist identification-card gender-female gender-male detective eyes smiley smiley-sad heart heart-break heartbeat pulse stethoscope first-aid first-aid-kit pill syringe virus dna brain tooth bandaids hospital ambulance wheelchair face-mask thermometer biohazard prescription asclepius barbell bed ear eye atom flask test-tube microscope magnet radioactive planet rocket rocket-launch binoculars calculator math-operations function percent infinity sigma pi lightbulb circuitry robot head-circuit tree tree-evergreen tree-palm leaf plant potted-plant flower flower-lotus cactus mountains waves drop fire sun moon moon-stars bird fish cat dog butterfly paw-print bone feather recycle globe-hemisphere-west island cloud cloud-rain cloud-sun cloud-lightning cloud-snow snowflake wind rainbow lightning tornado hurricane thermometer-hot thermometer-cold money coins coin bank piggy-bank wallet credit-card currency-dollar currency-eur receipt invoice chart-bar chart-line-up chart-line-down chart-pie trend-up trend-down presentation-chart briefcase storefront shopping-cart shopping-bag tag scales gavel handbag factory warehouse truck package strategy target trophy medal crown certificate seal-check globe map-pin map-trifold compass signpost house building buildings building-office city church mosque synagogue castle-turret lighthouse bridge road-horizon airplane airplane-tilt car bus train boat sailboat bicycle tent suitcase flag flag-checkered park farm barn graduation-cap book book-open books notebook exam pencil pen ruler chalkboard backpack calendar clock hourglass timer alarm clipboard-text file-text folder archive note list-checks kanban newspaper article printer magnifying-glass question info laptop desktop device-mobile devices cpu database hard-drives wifi-high network code terminal-window bug browser qr-code usb plug battery-full cell-tower shield shield-check lock lock-open key fingerprint password gear wrench chat chats chat-circle-dots envelope phone megaphone microphone translate share-network link at paper-plane-tilt bell quotes image camera video-camera film-strip music-notes headphones guitar piano-keys palette paint-brush pen-nib mask-happy mask-sad microphone-stage television hammer toolbox ladder lamp umbrella gift balloon cake door lock-key scissors eraser flashlight broom t-shirt eyeglasses watch hard-hat shovel axe fork-knife coffee pizza hamburger bread carrot cherries orange egg wine beer-stein ice-cream bowl-food grains cheese soccer-ball basketball tennis-ball football volleyball swimming-pool person-simple-swim person-simple-bike game-controller puzzle-piece dice-five sword horse check check-circle x-circle warning warning-circle prohibit plus minus equals star sparkle arrow-right arrow-left arrow-up arrow-down arrows-clockwise arrows-left-right arrow-u-up-left flow-arrow tree-structure graph stack cube shapes circle square triangle hexagon""".split()
slides, problems, _n = [], [], [0]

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
    ty = y + max(30, (h - need) / 2)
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
    bad = list(problems); hit = lambda a, b: min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"]) > 12 and min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"]) > 12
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
            if it["type"] == "text":
                h, widest, lw = _needs(p, it["w"])
                if h > it["h"] + p["size"] * .35: say("%s needs about %d px of height, it has %d: shorter text, smaller size or a bigger box" % (name, h, it["h"]))
                if widest > it["w"]: say(name + " has a word wider than its box")
                if p["size"] < 28: say(name + " is too small to read in a room (28 at least)")
                T.append((it, h, lw))
            if it["type"] == "chart" and p.get("kind") != "donut" and max(len(r["l"]) for r in p["rows"]) * len(p["rows"]) * 14 > it["w"]: say("chart labels are too long, some will be hidden: shorten them")
            if it["type"] == "connector":
                a, b = [next((o for o in I if o["id"] == p[e]), None) for e in ("from", "to")]
                if not a or not b: say("an arrow points to a box that does not exist"); continue
                gap = max(max(a["x"], b["x"]) - min(a["x"] + a["w"], b["x"] + b["w"]), max(a["y"], b["y"]) - min(a["y"] + a["h"], b["y"] + b["h"])); want = 60 + len(p.get("label", "")) * 15
                if gap < max(90, want): say("only %d px between two joined boxes, the arrow%s needs %d" % (gap, " and its label" if p.get("label") else "", max(90, want)))
            if it["type"] == "shape" and p.get("kind", "rect") == "rect" and it["h"] >= 260:
                inside = [o for o in I if o is not it and o["type"] not in ("connector", "shape") and o["x"] >= it["x"] - 4 and o["x"] + o["w"] <= it["x"] + it["w"] + 4 and o["y"] >= it["y"] - 4 and o["y"] < it["y"] + it["h"]]
                if inside and not any(o["type"] == "object3d" for o in inside):
                    low = max(o["y"] + (min(o["h"], _needs(o["props"], o["w"])[0]) if o["type"] == "text" else o["h"]) for o in inside)
                    if it["y"] + it["h"] - low > it["h"] * .4: say("the bottom %d px of a card are empty: make it shorter or center its content" % (it["y"] + it["h"] - low))
        for c in [o for o in I if o["type"] == "connector"]:
            a, b = [next((o for o in I if o["id"] == c["props"][e]), None) for e in ("from", "to")]
            if a and b:
                x0, x1 = sorted([a["x"] + a["w"] / 2, b["x"] + b["w"] / 2]); y0, y1 = sorted([a["y"] + a["h"] / 2, b["y"] + b["h"] / 2])
                for t in T:
                    o = t[0]
                    if o["id"] not in (a["id"], b["id"]) and o["x"] < x1 and o["x"] + o["w"] > x0 and o["y"] < y1 + 50 and o["y"] + min(o["h"], t[1]) > y0 - 50 and not hit(o, a) and not hit(o, b): say("the text %r sits on an arrow: put it above or below the line, or use the arrow's own label=" % o["props"]["text"][:24])
        if 1 < n < len(slides) and any(it["type"] == "text" and it["props"]["text"].strip().endswith("?") and 34 <= it["props"]["size"] <= 56 for it in I) and sum(it["type"] == "shape" for it in I) >= 3 and not any(it.get("click") for it in I): say("this looks like a quiz: the answer must appear on a click (click=1), see the quiz example")
        for i, (a, ha, la) in enumerate(T):
            A = dict(a, h=min(a["h"], ha), w=min(a["w"], la + 24) if a["props"].get("align", "left") == "left" else a["w"])
            for b, hb, lb in T[i + 1:]:
                if a.get("click") == b.get("click") and hit(A, dict(b, h=min(b["h"], hb))): say("two texts overlap: %r and %r" % (a["props"]["text"][:24], b["props"]["text"][:24]))
            for o in I:
                if o["type"] == "object3d" and hit(A, dict(o, x=o["x"] + o["w"] * .08, w=o["w"] * .84, y=o["y"] + o["h"] * .08, h=o["h"] * .84)): say("%r is under the 3D object" % a["props"]["text"][:30])
    print("\n".join(bad) if bad else "OK: no problem found"); return not bad
def save(title, theme="paper", lang="EN", module="", filename=None):
    """theme: an id from the list in the guide. lang: FR or EN."""
    ok = check(); [s.pop("_title", None) for s in slides]; now = int(time.time() * 1000); slug = re.sub("[^a-z0-9]+", "-", unicodedata.normalize("NFKD", title.lower()).encode("ascii", "ignore").decode()).strip("-")[:40] or "deck"
    deck = dict(id="d-%s-%d" % (slug, now % 100000), title=title, date="", module=module, lang=lang, theme=dict(preset=theme), createdAt=now, updatedAt=now, slides=slides)
    f = filename or slug + ".json"; json.dump(dict(app="presentation-hub", kind="deck", v=1, deck=deck), open(f, "w", encoding="utf-8"), ensure_ascii=False)
    print("saved", f, "with", len(slides), "slides,", sum(any(i["type"] == "object3d" for i in s["items"]) for s in slides), "with 3D"); return ok
```

### Example: four slides that show the expected level

```python
# cover: text on the left, a big 3D object on the right
slide(note="Hello. Today we follow a web page, from the click to the screen.")
text("COURSE · NETWORKS", 96, 250, 900, 44, 30, "accent", "mono"); text("The journey\nof a web page", 96, 310, 1000, 310, 120, font="display", bold=True, enter="rise", delay=150)
text("What happens between the click and the screen", 96, 650, 940, 60, 38, "muted", delay=350); object3d("globe", 1080, 130, 760, 760, zoom=120, labels=["You", "DNS", "Server", "Cache"], parts={"count": 4})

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

# a quiz: the answer appears at the first press of Next
slide("Your turn", note="Wait ten seconds, then click to show the answer.")
text("Who gives the server's address?", 96, 190, 1728, 70, 50, bold=True)
for i, s in enumerate(["The browser", "The DNS", "The cache", "The padlock"]):
    x = 96 + i % 2 * 882; y = 330 + i // 2 * 246; box(x, y, 846, 220); text("ABCD"[i], x + 44, y + 64, 90, 90, 68, "accent", "display", bold=True); text(s, x + 160, y + 82, 560, 56, 40)
box(978, 330, 846, 220, "accent", outline=7, click=1); icon("check-circle", 1706, 395, 90, click=1)

save("The journey of a web page", theme="paper", lang="EN")   # runs check() first
```

Design your own slides for the user's subject: do not reuse these texts, and do not stop at these four layouts.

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
- Text that fits on one line, by width of its box: at size 32, 18 characters in 300 px, 37 in 600, 62 in 1000, 108 in 1728; at size 40, a fifth fewer; for `display` and bold, 10% fewer; for `mono`, 20% fewer.
- Four rows between y 200 and 870: 150 px each with 20 px between them (they end at 860). Three cards across: x 96, 684, 1272, 552 wide. Two: x 96 and 978, 846 wide.
- Items are drawn in order: a card first, then its icon and texts. Ids use letters, digits, `-` and `_`, and are unique in the deck.
- Shapes: `rect`, `circle`, `line`, `triangle`, `star`, `polygon`, `arrow`, `arc`. An outline: `"style":"outline","stroke":4`. Code languages: plain, html, css, javascript, python, sql, json, bash, java, csharp, php, c.
- `"click":1` on an item (not on a 3D object) hides it until the first press of Next.
- Transitions: fade, push, cover, rise, zoom, blur, wipe, iris, flip, split, cube, door, curtain, blinds. Entrances: fade, rise, drop, slide, pop, zoom, blur, wipe, flip, bloom.
- Simpler slides without coordinates: `"layout"` can be `cover`, `title-points`, `statement` or `end`, with `"content":{"eyebrow":"","title":"","subtitle":"","points":["",""]}`. They look plain: prefer `blank` slides.
- A slide may hold `"fmt"`: how the author moved or restyled those layout texts in the editor (place as an offset, width, size, weight, align, colour role, font). When you edit an existing deck, keep it as it is.
- The JSON must be valid: double quotes, no comments, no comma after the last element.

## 8. Before you give the file

- `check()` says OK (or you checked by hand: nothing off the slide, no text too long for its box, nothing under a 3D object).
- Every slide has a note. No layout twice in a row. 3D on about a third of the slides, and each object has a reason.
- Every fact is true, or marked for the user to verify.
