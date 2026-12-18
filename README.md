# WaterAtTheDoor

Water at your door? Tap the water level. The house itself shows what to lift, what to switch off, and when to leave.

Built for Burn the Chat with OpenUI. No chat column, no backend, no account, no API key: a single static page that keeps working after the first load, even with no signal.

**Status: early build.** The drawing layer and the water-level interaction are in place. Screens are being filled in.

## Run it locally

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## How it is put together

The page mounts one OpenUI renderer. The scene is written as OpenUI Lang statements, not as a single hand-built canvas:

```
root = Stage("Water at the door? You have ten minutes.", [scene, controls])
scene = Scene([house, water, docs, meds, laptop])
house = House()
water = Water($level)
docs = HouseObject("Documents", 14, 80, 14, 20, $docs)
ankle = LevelButton("Ankle deep", Action([@Set($level, 1)]))
```

`src/app.tsx` defines the small components those statements use (the house shell, the water layer, one object, one level button) and the program the renderer draws. Water height and object positions are `$variables`; a tap sets one, and the drawing follows.

## Limits

This is a reminder of actions based on public guidance, not an early-warning system. It does not predict water. Official evacuation orders always come first.

Guidance is cited in the app with the date it was checked.
