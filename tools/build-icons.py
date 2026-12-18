"""Builds src/icons-data.js: the app's icon library (0.7.0), a chosen part of Phosphor Icons in the
two-tone ("duotone") style, the author's pick of 7 December 2026 (Decisions board card 8b).

Phosphor Icons: MIT license, Copyright (c) 2023 Phosphor Icons. The notice travels with the icons:
it is written into icons-data.js (shown in the editor's Icons panel) and into
THIRD-PARTY-NOTICES.md.

Run (the package is only read as text, nothing from it is run):
  npm pack @phosphor-icons/core            (in a temporary folder, then unpack the .tgz)
  python tools/build-icons.py <path to the unpacked "package" folder>

The list below is the choice: about 400 icons in 15 groups, no brand logos. To add an icon, add
its Phosphor name to a group and run this again.
"""
import json, pathlib, re, sys

GROUPS = [
 ('People', 'user users users-three users-four person person-simple-walk person-simple-run person-arms-spread baby student chalkboard-teacher handshake hand-heart hand-coins hands-praying hand-waving hands-clapping thumbs-up thumbs-down hand-fist identification-card gender-female gender-male detective eyes smiley smiley-sad heart heart-break'),
 ('Health', 'heartbeat pulse stethoscope first-aid first-aid-kit pill syringe virus dna brain tooth bandaids hospital ambulance wheelchair face-mask thermometer biohazard prescription asclepius barbell bed ear eye'),
 ('Science', 'atom flask test-tube microscope magnet radioactive planet rocket rocket-launch binoculars calculator math-operations function percent infinity sigma pi lightbulb circuitry robot head-circuit'),
 ('Nature', 'tree tree-evergreen tree-palm leaf plant potted-plant flower flower-lotus cactus mountains waves drop fire sun moon moon-stars bird fish cat dog butterfly paw-print bone feather recycle globe-hemisphere-west island'),
 ('Weather', 'cloud cloud-rain cloud-sun cloud-lightning cloud-snow snowflake wind rainbow lightning tornado hurricane thermometer-hot thermometer-cold'),
 ('Money and business', 'money coins coin bank piggy-bank wallet credit-card currency-dollar currency-eur receipt invoice chart-bar chart-line-up chart-line-down chart-pie trend-up trend-down presentation-chart briefcase storefront shopping-cart shopping-bag tag scales gavel handbag factory warehouse truck package strategy target trophy medal crown certificate seal-check'),
 ('Places and travel', 'globe map-pin map-trifold compass signpost house building buildings building-office city church mosque synagogue castle-turret lighthouse bridge road-horizon airplane airplane-tilt car bus train boat sailboat bicycle tent suitcase flag flag-checkered park farm barn'),
 ('School and office', 'graduation-cap book book-open books notebook exam pencil pen ruler chalkboard backpack calendar clock hourglass timer alarm clipboard-text file-text folder archive note list-checks kanban newspaper article printer magnifying-glass question info'),
 ('Technology', 'laptop desktop device-mobile devices cpu database hard-drives wifi-high network code terminal-window bug browser qr-code usb plug battery-full cell-tower shield shield-check lock lock-open key fingerprint password gear wrench'),
 ('Communication', 'chat chats chat-circle-dots envelope phone megaphone microphone translate share-network link at paper-plane-tilt bell quotes'),
 ('Media and art', 'image camera video-camera film-strip music-notes headphones guitar piano-keys palette paint-brush pen-nib mask-happy mask-sad microphone-stage television'),
 ('Objects and tools', 'hammer toolbox ladder lamp umbrella gift balloon cake door lock-key scissors eraser flashlight broom t-shirt eyeglasses watch hard-hat shovel axe'),
 ('Food', 'fork-knife coffee pizza hamburger bread carrot cherries orange egg wine beer-stein ice-cream bowl-food grains cheese'),
 ('Sport and games', 'soccer-ball basketball tennis-ball football volleyball swimming-pool person-simple-swim person-simple-bike game-controller puzzle-piece dice-five sword horse'),
 ('Signs and arrows', 'check check-circle x x-circle warning warning-circle prohibit plus minus equals star sparkle arrow-right arrow-left arrow-up arrow-down arrows-clockwise arrows-left-right arrow-u-up-left flow-arrow tree-structure graph stack cube shapes circle square triangle hexagon'),
]

NOTICE = '''Icons: Phosphor Icons (https://phosphoricons.com), two-tone style.

MIT License

Copyright (c) 2023 Phosphor Icons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.'''

def main():
    pkg = pathlib.Path(sys.argv[1])
    root = pathlib.Path(__file__).resolve().parent.parent
    # The package's own search tags, read as text from its list.
    listing = (pkg / 'dist' / 'index.mjs').read_text(encoding='utf-8')
    tags = {}
    for m in re.finditer(r'name: "([a-z0-9-]+)",\s*pascal_name: "[^"]*",(?:\s*alias: \{[^}]*\},)?\s*categories: \[[^\]]*\],\s*figma_category: [^,]*,\s*tags: \[([^\]]*)\]', listing):
        tags[m.group(1)] = [t.lower() for t in re.findall(r'"([^"]*)"', m.group(2)) if not t.startswith('*')]
    icons, seen, missing = {}, set(), []
    for gi, (group, names) in enumerate(GROUPS):
        for name in names.split():
            if name in seen: continue
            f = pkg / 'assets' / 'duotone' / (name + '-duotone.svg')
            if not f.exists(): missing.append(name); continue
            svg = f.read_text(encoding='utf-8')
            m = re.match(r'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor">(.*)</svg>\s*$', svg, re.S)
            inner = m.group(1) if m else None
            # Only plain drawing elements are accepted (no scripts, links or styles).
            if not inner or re.search(r'<(?!/?(?:path|circle|rect|line|polyline|polygon|ellipse|g)\b)', inner) or re.search(r'\bon\w+=|href|style=|url\(', inner):
                missing.append(name + ' (unexpected content)'); continue
            seen.add(name)
            words = sorted(set(' '.join(tags.get(name, [])).replace('-', ' ').split()) - set(name.split('-')))
            icons[name] = [gi, ' '.join(words), inner]
    out = ('/* The icon library (0.7.0): a chosen part of Phosphor Icons, two-tone style. Made by\n'
           '   tools/build-icons.py; do not edit by hand. Each icon: [group, search words, SVG inside a\n'
           '   0 0 256 256 box drawn in currentColor]. ICON_NOTICE is the license notice, which must\n'
           '   stay with the icons (it is shown in the editor\'s Icons panel). */\n'
           'export const ICON_GROUPS = ' + json.dumps([g for g, _ in GROUPS]) + ';\n'
           'export const ICON_NOTICE = ' + json.dumps(NOTICE) + ';\n'
           'export const ICONS = ' + json.dumps(icons, ensure_ascii=False, separators=(',', ':')) + ';\n')
    (root / 'src' / 'icons-data.js').write_text(out, encoding='utf-8', newline='\n')
    (root / 'THIRD-PARTY-NOTICES.md').write_text('# Third-party notices\n\nPresentation Hub includes a part of the following work.\n\n## Phosphor Icons\n\nUsed for the icon library (`src/icons-data.js`, about %d icons in the two-tone style).\n\n```\n%s\n```\n' % (len(icons), NOTICE), encoding='utf-8', newline='\n')
    print(len(icons), 'icons |', round(len(out) / 1024), 'KB | missing:', ', '.join(missing) or 'none')

main()
