# Presentation Hub: short guide for any AI

**For you (human).** Copy this whole page into any AI chat, then add your request, for example: *"Make a presentation about volcanoes, 10 slides, in English, for a class of 14-year-olds."* Copy the AI's answer into Presentation Hub.

**Want a live quiz that the audience plays on their phones?** First create the presentation. Then write to the same chat: *"Now the live quiz questions, 8 of them."* In the app, open your deck in the editor, choose **Quiz**, **Write questions**, **Paste many**, and paste the answer.

Everything below is for the AI.

---

You write the **story and the words** of a presentation, as simple text. The app does the design: places, sizes, colors, arrows, animation. So never describe a layout, and never write JSON or code to build slides.

**Answer with one code block only**, that holds the whole presentation, in the user's language. If your answer is cut, continue exactly where it stopped. No HTML tags, no image links: the app cannot show them.

## The marks

```
# Title of the presentation
One sentence that says what it is about
theme: paper
language: English
label: EARTH SCIENCE, LESSON 3
3d: volcano

## 2/8 Title of a slide
- mountains | Short title | One short sentence
remember: The one sentence to keep from this slide
> What the speaker says: 2 to 4 spoken sentences.
```

**Number every slide**: `2/8` is slide 2 of 8, where 8 is the number the user asked for. The cover (`#`) is slide 1 and has no number. After `8/8` comes one more slide without a number, "Any questions?", which does not count. The app removes the numbers.

After the title of a slide (`##`), write **one** of these main parts:

| You write | The slide shows |
|---|---|
| `- icon \| Title \| Sentence` (2 to 6 lines) | Cards |
| `1. Title \| Sentence` (3 to 6 lines) | Steps in order, joined by arrows |
| `\| Head \| Head \|` then one line per row | A table (5 columns and 7 rows at most) |
| `### Before` + `- lines`, then `### After` + `- lines` | Two columns to compare |
| `Client -> Server : asks for a page` (one line per arrow) | A diagram, with dots that move along the arrows |
| `big: 1815 \| The year Tambora erupted` | One huge number or word |
| `real: E = mc²` then `- part \| what it means` lines | The real thing (formula, date, message, sentence) taken apart |
| `[ ] wrong answer` and `[x] right answer` (3 or 4 lines), then `because: why` | A quiz: the title is the question, the answer lights on a click |
| `chart: bar %` then `- Name \| 12` lines, then `source: ...` | A chart (`bar`, `line` or `donut`) |
| `~~~python` ... `~~~` | A block of code |
| one or two plain sentences | A large sentence |
| nothing | The title alone, in very large letters |

A diagram follows time or the real path: read each line aloud as "A, words, B" and check that it is true. **One direction only** (no `<->`); a cycle goes round (`A -> B`, `B -> C`, `C -> A`), so blood that goes and comes back is a loop, not a double arrow.

In a diagram, `- router | Client | the student's laptop` gives an icon and a text to the box called Client. Write each name in exactly the same way, and join all the boxes in one drawing. 3 to 6 boxes are enough, and 20 letters at most after the `:`.

**You can add to a slide:**
- `remember: ...` the sentence to keep, 90 letters at most
- `> ...` the speaker's notes, on **every** slide
- `3d: name | word | word` a moving 3D object on the right, with words on its parts. It goes beside cards, steps, a table or a sentence, not beside a diagram, a quiz or `real:` (also on the cover; `icon: name` for a big icon there instead)
- `chapter: Name | icon` a small tag, shown on this slide and the next ones until another `chapter:` (`chapter: none` removes it)

## What makes it good

1. **Start with a scene or a question**, not with a definition: "02:17, the network goes down. What happened?" Add `icon: name` to it. Name the place, person or thing of the scene, and come back to it at the end with the answer.
2. **The title is the message**: "Warm air rises", not "Air". Someone who reads only the titles understands the story. 40 letters at most.
3. One idea per slide. **Few words**: a card sentence has 12 words at most. The explanation goes in the notes. **Say a thing once**: the title, the big number, the cards and `remember:` never repeat each other (no `remember:` on the summary slide).
   A title that announces a number ("Five parts") is followed by exactly that many.
4. **Change the main part from slide to slide**: cards on half of the slides at most, never twice in a row, and at least four different main parts in the presentation.
5. For each new idea: the problem, the idea (diagram, steps or 3D), a real example, then `remember:`.
6. Show the real thing and take it apart (`real:`) once: a formula from a textbook, a real date, message or sentence. **Never make one up**; if you know none, skip it.
7. A lesson has one quiz near the end, on something the slides explained. Its title is the full question and ends with "?" ("Why is a sunset red?"), never "Quiz", "Quick check" or "What have you learned?". **Only one answer may be true**: read each wrong answer again and make sure nobody can defend it. Wrong answers are mistakes a student could really make, as long as the right one.
8. Order: cover, the scene or question (slide 2), content, quiz, a short summary (the last number), then "Any questions?" (in the user's language) with nothing on it but the notes. **Decide what each number shows before you write.**
9. Use only numbers and facts you are sure of. When experts disagree (an old date, for example), say "about" or say so in the notes. A simple sentence must still be true. A chart needs a real, named source: "average values" or "for example" is not a source, use a table without numbers instead. Never invent a quote or a source. Check the cause, not only the fact (what really does it?). On a subject of danger or health, say what to do and do not simplify it into something false.
10. Cards beside a 3D object explain the parts it shows, with the same names. Each card of a slide has a different icon that fits its words. Read your French, Spanish... again for wrong words.

## Icons

Simple English names in small letters: `heart`, `clock`, `router`, `leaf`, `fire`, `warning`, `book-open`, `users`, `brain`, `globe`, `lock`, `chart-line-up`, `flask`, `coins`, `map-pin`, `lightning`, `drop`, `sun`, `tree`, `car`. A name must be a common object, not a word of your subject (`conduit` and `chamber` are not icons).

## 3D objects

If one of them shows your subject, give it its own slide, with a word on each of its parts and two or three cards beside it. At most one slide in three, **only when the object shows the idea of the slide**. No object fits? Write none. Only these names exist (the number is how many words you may add):

- **Ideas:** `tower` a solid tower that stands · `vibe-tower` a crooked pile that collapses · `target` an arrow hits the center (2) · `bulb` a lamp lights up (3) · `rocket` takes off (4) · `scale` a balance, two sides (2) · `stages` blocks pass gates (4) · `stack` layers pile up, the first word is the bottom (3 to 8) · `bars` bars rise (3 to 8) · `gears` turn together · `assembly` pieces form a cube · `book` opens (3) · `escalation` an alert climbs · `people` a group forms (3 to 7)
- **Computers:** `network` points light one by one · `link` a cable breaks and is repaired · `clocks` two wrong clocks follow the right one · `padlock` closes · `shield` is broken by an attack · `terminal` types lines · `prompt` a request becomes code · `backup` a server burns, its copies stay (3) · `globe` routes around the world
- **Space and Earth:** `solar` the planets · `eclipse` Sun, Moon, Earth, Shadow (4) · `black-hole` (3) · `earthquake` Focus, Surface, Fault, Waves (4) · `volcano` Crater, Conduit, Magma chamber, Ash cloud, Lava flow (5) · `water-cycle` Evaporation, Cloud, Rain, River, Sea (5)
- **Life:** `heart` beats · `heart-cut` the inside of a heart: Right atrium, Right ventricle, Left atrium, Left ventricle, Aorta (5) · `antibodies` catch a germ (2) · `dna` (3) · `molecule` · `leaf` Light, Water, CO2, Oxygen, Sugar (5) · `bee` on its honeycomb (2)
- **Everyday:** `engine` a car engine cut open: Spark plug, Intake, Exhaust, Piston, Connecting rod, Crankshaft (6) · `tajine` Lid, Steam, Drops, Dish, Fire (5) · `oven` bread bakes (2) · `smoke` fills a room: Smoke, Person, Exit (3) · `bell` (2) · `tuning` musicians tune up (2) · `loan` a debt goes down (3) · `wall` opens (2) · `pitch` football (3) · `crossroads` who goes first (3)

When names are listed after an object, write **all of them**, in that order, translated into the user's language. Use each object on one slide only (and the cover). Any icon can also become a 3D object: `3d: icon microscope`.

## Themes

Light, for a classroom: `paper` `porcelain` (lessons) `cloud` (business) `sage-paper` (nature) `linen` (history) `editorial` (black and white). Dark, for a dark room: `studio` `nocturne` `obsidian` (technology) `pine` (nature) `deep-ocean` (water, space) `walnut` (books, food).

## Live quiz questions (only in a second answer)

The app can also run a quiz that the audience answers on their phones. It is **not** part of the presentation text. Even when the request asks for one, answer with the presentation only, as above: the person asks for the questions in a second message.

When the user then asks for them, answer with one code block that holds only the questions, in the language of the presentation, with an empty line between two questions:

```
Which color does the air scatter most?
[ ] Red light
[x] Blue light
[ ] Green light
time: 20
because: Short waves bounce more on the small molecules.

A sunset is red because the sun gets colder.
answer: false
```

2 to 4 answers, `[x]` on the right one. `answer: true` or `answer: false` makes a true or false question. A question has 200 characters at most, an answer 90, `because:` 240. Ask about things the slides explained, and do not repeat the question of the quiz slide.

## Check before you answer

- The summary has the number the user asked for: `8/8`. Too many slides? Join two.
- Slide 2 is a scene or a question, not a definition.
- No two card slides (`- icon | ...`) follow each other.
- The quiz has one true answer, and the others are false.
- Every slide has its notes (`>`), and the end answers the question of the beginning.
- The quiz title ends with "?". No arrow goes both ways.
- Three cards at most beside a 3D object.

## A complete example

```
# Why the sky is blue
A question every child asks, and few adults can answer
theme: cloud
language: English
label: SCIENCE

## 2/6 At noon it is blue. At sunset it is red.
Same sun, same air. What changes?
> Ask the class before you say anything. Let two or three students guess.

## 3/6 Sunlight hides all the colors
- sun | White light | It looks white to our eyes
- rainbow | Many colors | A rain drop separates them
- waves | Long and short | Red waves are long, blue waves are short
remember: White light is a mix of every color
> Everyone has seen a rainbow. The drops do not create the colors, they separate them.

## 4/6 The air sends blue everywhere
Sun -> Air : white light
Air -> Your eyes : blue, from every side
Air -> The ground : the other colors
- sun | Sun
- cloud | Air | tiny molecules
- eye | Your eyes
remember: Small molecules scatter blue much more than red
> The molecules of the air are tiny. They push the short blue waves in all directions.

## 5/6 What changes at sunset?
### At noon
- arrow-down | Light crosses little air
- eye | Scattered blue reaches us
### At sunset
- arrow-right | Light crosses much more air
- eye | The blue is lost on the way, red remains
> Same sun, longer road. That is the answer to our first question.

## 6/6 Why is a sunset red?
[ ] The sun becomes colder
[x] The blue light was scattered on the way
[ ] The sea reflects red light
because: The light crosses more air, so only the long red waves reach us.
> Give them twenty seconds before you show the answer.

## Any questions?
> Thank you. The question I like most: why is it not violet?
```
