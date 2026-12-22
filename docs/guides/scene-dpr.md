# Scene resolution on phones

Decided 2026-12-17 on `lane/craft-4`. Covers `lib/scene/session.tsx` (the
shared session scene) and `components/semantic/scene/scene-monitor.tsx`.

## What changed

A viewport canvas (one fixed, full-screen canvas for the whole session)
rendered at DPR 1 below 768px, whatever the device. On a 2x or 3x phone that
is a third or less of the screen's pixels, so linework and type in the scene
looked soft next to the page's own text.

`createSessionScene` now takes `narrowDpr`. Below 768px a viewport canvas
renders at `min(devicePixelRatio, narrowDpr)` while the store's `sharp` flag
is set. The default is 1, which is the old behaviour.

`SceneMonitor` gains one step. Its order on a slow run is now:

1. T2: drop to T1 at DPR 1 (as before), and clear `sharp`.
2. T1 still above DPR 1 (only possible with `narrowDpr`): drop to DPR 1,
   clear `sharp`, stay at T1.
3. Otherwise: off to the poster (T0, as before).

Each step is for good in the session: `sharp` never comes back, and
`mountScene` reads it, so a later slot or a new root stays at DPR 1.

Opted in, at 1.5: Drawing Set, Timetable and Press (the editions whose
session scene runs in viewport mode). Minimal does not pass `narrowDpr`, so
its output is unchanged: at T1 it is at DPR 1 and the monitor's new step 2
never applies.

Not covered at first: Calibre, Darkroom and Maquette use slot canvases
(phones are T1 through the coarse-pointer rule, so DPR 1 from
`DEFAULT_DPR`); Surface, Survey, Jacquard and Mission have their own scene
roots.

## Slot mode (`narrowSlot`)

Added 2026-12-22 on `lane/shared-2`. `narrowDpr` alone only applies in
viewport mode. A slot-mode scene that also passes `narrowSlot: true` gets
the same rule below 768px: `min(devicePixelRatio, narrowDpr)` while `sharp`
is set, and the monitor's step 2 drops it to DPR 1 first. MSAA is unchanged
(it stays off below 768px only in viewport mode), so the slot keeps its
antialiasing at T2.

Opted in, at 1.5: Calibre, Darkroom and Maquette. At 390 on a 2.625x phone
their slots went from DPR 1 to 1.5 (Maquette's home plinth 390 to 585
device px wide, Darkroom's light box 358 to 537, Calibre's movement 265 to
397); screenshots before and after show the same scene with crisper edges
and no other change. Minimal passes neither option, so it is unchanged.

## Why 1.5 and not 2

Pixels per frame on a 390 x 844 phone: DPR 1 is 0.33 MP, 1.5 is 0.74 MP
(2.25x), 2 is 1.32 MP (4x). A viewport canvas fills every pixel of every
frame it draws, without MSAA on phones, and the extra cost is fill rate.
1.5 takes most of the softness away (the edges land on a grid half as
coarse) for about half the cost of 2.

The cost is only paid on frames the clock draws. The clock still sleeps
when nothing moves, so idle frames stay at zero; DPR does not change draw
calls or the per-frame budget (`lib/scene/budget.ts`), only fragment work.

## Measured

Headless Chromium, 390 x 844 at deviceScaleFactor 3, touch (so T1), 3 s of
scripted scrolling, frame interval p50 / p90. This is SwiftShader, a CPU
rasteriser: much slower at fill than any phone GPU, so read it as a worst
case, not a phone figure.

| Edition (home) | DPR 1 (390 x 844) | narrowDpr 1.5 (585 x 1266) |
| -------------- | ----------------- | -------------------------- |
| Timetable      | 16.7 / 16.7 ms    | 16.7 / 16.7 ms             |
| Drawing Set    | 16.7 / 16.7 ms    | 16.7 / 16.7 ms             |
| Press          | 16.7 / 16.7 ms    | 16.7 / 33.4 ms             |

Press home is the heaviest (clipping planes and several views). On a device
that slow the monitor's step 2 takes it back to DPR 1, which is what it ran
at before, rather than to the poster.

## Not verified

Real phones. Check a 2x and a 3x device (one low-end Android among them):
the scene should look crisp, scroll at the refresh rate, and on the
low-end device either hold 1.5 or step to DPR 1 within a second or two of
motion, never straight to the poster.
