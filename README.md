# WaterAtTheDoor

Water at your door? Tap the water level. The house itself shows what to lift, what to switch off, and when to leave.

Built for **Burn the Chat** with **OpenUI**, track Application. There is no chat column anywhere in the app: the water level is the input, and the house changing is the answer.

**Live:** https://wateratthedoor.pages.dev

## What it does

Three ways in, chosen in one tap:

- **Water isn't in yet** — a ten-minute preparation walk-through: photograph documents, pack the go-bag, move the electronics up, agree a meeting point.
- **Water at the door** — ankle deep, knee deep, waist deep. Each level changes what the house tells you to do.
- **Rising fast, or told to evacuate** — straight to the evacuation screen, no checklist.

Inside the water levels, the drawing does the work. Water rises through the house over about two seconds. The things water ruins light up one after another, and tapping one lifts it to the safe shelf in the drawing. The electricity advice changes as the water climbs: from "switch the breaker off from a dry place" to a red screen that only lets you leave.

The evacuation screen is a full-screen red takeover with one message, three lines and a tap-to-call button. It never carries a checklist.

## How it is built

One static page, no backend, no account, no API key, no network calls after the first load. A service worker keeps it working with no signal, which is the normal condition during a flood.

The drawing is written as **OpenUI Lang statements**, not as a single hand-built canvas:

\`\`\`
root = $mode == "leave" ? leave : shell
shell = Shell("Water at the door? You have ten minutes.", "...", [scene, safety, panel, evacDock])
scene = Scene([house, water, doc, meds, elec, bag])
house = House($level < 2)
water = Water($level)
doc = Item("Documents", "▤", 16, 88, 16, 26, 1, $doc, $level >= 1 && $level < 3, $level == 3)
ankle = LevelBtn("Ankle deep", "10 cm", $level == 1, Action([@Set($mode, "water"), @Set($level, 1)]))
\`\`\`

\`src/app.tsx\` defines the small components those statements use (page shell, drawing area, house shell, water layer, one object, one level button, one card, one step row, the evacuation screen) and the program the renderer draws. Water height, which objects are up, the current level and the current screen all live in \`$variables\`; a tap sets one and the drawing follows. Each object in the house is its own statement, so the house is the checklist rather than a list next to a picture.

## Files

| File | What it is |
| --- | --- |
| \`index.html\` | The page. Loads the bundle, sets the theme. |
| \`app.js\` | Built bundle (React + the OpenUI renderer + the component library). |
| \`src/app.tsx\` | Source: component library, OpenUI Lang program, styles. |
| \`sw.js\` | Service worker. Network first, cache when offline. |

## Run it locally

\`\`\`
python3 -m http.server 8000
\`\`\`

Then open.

To rebuild \`app.js\` from source:

\`\`\`
npm install react react-dom @openuidev/react-lang @openuidev/lang-core esbuild
npx esbuild src/app.tsx --bundle --outfile=app.js --loader:.tsx=tsx \
 --define:process.env.NODE_ENV='"production"' --minify
\`\`\`

## Why this exists

Indonesia's national disaster agency (BNPB) counted 2,390 disaster events between 1 January and 18 November 2026. 99.24% of them were hydrometeorological, and 644 were floods. Source: BNPB, https://www.bnpb.go.id/berita/bnpb-catat-bencana-hidrometeorologi-dominasi-kejadian-sepanjang-2026, per 18 November 2026. A later wire report gives 2,397 events and 647 floods for a different date, so the date always travels with these numbers.

Floods are the most common disaster here, and the warning usually arrives as water at the door rather than as an app notification. That is the case this page is built for: the ten minutes between noticing water and leaving.

## Guidance and limits

Safety wording follows published public guidance, checked 18 December 2026:

- Indonesia's national disaster agency (BNPB): go-bag contents, what to do during a flood, and the reminder that official instructions from local officials come first.
- US CDC flood safety: never turn power on or off, or use electrical equipment, while standing in water; unplug appliances so they do not shock when power returns; do not walk or drive through flooded roads.

This is a reminder of actions. It is **not** an early-warning system. It does not predict water, and it has no "safe" level. Orders from officials always come first, and the app says so on the evacuation screen.

Indonesian is one tap away in the top corner. The app opens in English.
