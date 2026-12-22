# Drawing Set

The architect's drawing-set edition (`flavors/drawing-set`, `app/f/drawing-set`). Its scene contract is `docs/guides/m2-scene-spec.md` (the desk, the slot, the tags); the visual language is `docs/flavors/design.md`. This page holds what the Wave 4 slices added.

## 3D: tracked views and glyphs

The edition runs on the shared viewport session (`lib/scene/session.tsx`): one fixed canvas, the slot's desk as view 0, and one drei `View` per `[data-scene-view]` placeholder. `components/scene/scene-root.tsx` registers the views in `components/scene/views/index.tsx`. At most four views are live on a page, the slot included, in document order; a placeholder past the cap, or with no view, keeps its poster.

- **Placeholders.** `components/site/scene-view.tsx` (`SceneView`) renders the box, its `data-*` inputs and the poster. Posters are server-rendered SVG: `view-posters.tsx` for the sized views, `glyph-posters.tsx` for the glyphs, `scene-posters.tsx` (`StackPoster`) for the stack. They hold the box (CLS 0), stay at T0 and fade once the view has drawn.
- **Views are factories** (`views/kit.tsx`): `createX()` returns `{ group, aim, frame, bind }` and `TrackedView` draws it through its own orthographic camera in CSS pixels (1 world unit = 1px). `frame` uses the damped `approach` from `ViewFrame`, so the clock sleeps once a view settles. Reduced motion draws them still or snapped.

| View              | Where                               | What it does                                                                                                             |
| ----------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `scale` (H2)      | home, under the hero dimension      | Architect's scale on the dimension; drag or click turns it to one of three faces (years, months, plain 10px)             |
| `stack` (J1)      | project sheet A-301                 | Exploded axonometric of the stack; slabs part on scroll, a Stack schedule row (`stack:<i>`) redlines and slides its slab |
| `year-scale` (W1) | work, the year rail (lg)            | Sticky scale beside the year links, turning with the active year                                                         |
| `dividers` (B1)   | about, the notes gutter (md)        | Dividers that step down the General notes with scroll                                                                    |
| `piles` (N2)      | now, the year index (lg)            | A pile of sheets per year (one per entry); hover lifts, the category filter redlines                                     |
| `flight` (K1)     | ask, over the composer and the slot | A sent RFI folds off the composer and flies to the tray (`views/flight-bus.ts`); no tray or no motion: it drops in       |
| `glyph-a/b/c`     | see below                           | Small objects that answer to the nearest `[data-glyph-host]`                                                             |

### Glyphs (`views/glyph-view.ts`, `site/scene-glyph.tsx`)

`<SceneGlyph kind slot>` places a glyph. `slot` picks one of three ids (`glyph-a`, `-b`, `-c`) because the session tracks views by id, so a page uses each at most once. A glyph is driven by its host element: pointer or focus lifts it, a click steps it, a form submit turns the dial, `aria-invalid` shakes it, and the scene's active item (`data-scene-item` on the host) locks the pin. `data-press` sets when a stamp presses ("hover" while pointed at, "enter" once as it scrolls into view, otherwise on click).

| Kind      | Where                                                                                                          | Behaviour                                                                     |
| --------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `sheet`   | home, the first two selected sheets (H3)                                                                       | The title block lifts 0.12 and the sheet tilts 4 degrees                      |
| `stamp`   | projects legend (P3), about copy email (B2, with an ink pad), answered threads in the ask feed (K2, first two) | Presses on hover, click or scroll-in; the sound stays on the existing click   |
| `pin`     | work, the first two roles (W2)                                                                                 | The links straighten (lock) as the role goes active; hover spins the pin      |
| `clip`    | an RFI thread page (R2)                                                                                        | The inner loop opens 15 degrees on hover                                      |
| `solid`   | lab study cards, up to three (L2)                                                                              | The study's solid turns at 0.6 rad/s only while hovered                       |
| `plotter` | resume Print button (U2)                                                                                       | The carriage steps along its rail on a click, never delaying `window.print()` |
| `dial`    | owner sign-in (O2)                                                                                             | A notch per submit; shakes back on a failed attempt                           |

Deferred (see `../TODO.md`): P2 (the register preview's mini sheet), S2 (the study page's drawer glyph, since `/lab/[slug]` has no slot), S1 (the view cube, since the experiment's camera belongs to the shared lab scene), and a 3D stamp for every answered thread past the first two.

## Showcase: plan chest, sheet sets, one-sheet About

The edition presents the work its own way (SHOWCASE.md section 6.1) on the shared showcase layer (`docs/guides/showcase-layer.md`).

- **Projects index** (`app/f/drawing-set/projects/page.tsx`). The shared `ProjectList` is the drawing list: every project in register order, numbered DWG 001 on by a CSS `@counter-style dwg`, the keyboard and screen reader path and the edition contract's list (`e2e/contract-drawing-set.spec.ts` passes `listSelector: "[data-project-list]"`). Beside it, `components/projects/plan-chest.tsx` files the same drawings by status, one native `<details name="plan-chest">` drawer each (A in progress, B issued, C as built, D superseded, empty drawers left out), with the fullest drawer out at T0. A drawer pulls out by its label (click, Enter) or by dragging its handle (`drawer-pull.tsx`: a critically damped spring on `--pull` whose frame loop runs only while it moves; reduced motion snaps). The open drawer's sheets fan in CSS 3D (`.chest-fan`, `.chest-sheet-paper`) and lift on hover or focus. `chest-sync.tsx` ties the two: pointing at a drawing in the list lifts its sheet, or marks the closed drawer that files it, and `#project-<slug>` opens that drawer. No WebGL on this page.
- **Project page** (`app/f/drawing-set/projects/[slug]/page.tsx`). A sheet set (`components/sheet-set/sheet-set.tsx`) behind a tab strip of sheet codes: A-101 Summary (viewport VP-1 on the photo or the generated elevation, and the first section as note N.1), A-201 Approach (the remaining `projectSections` as numbered general notes; left out when there are none), A-301 Stack (the `stack` view and the Stack schedule; left out with no stack), A-401 Result (the issue schedule and where it was issued). Tabs are links to `#a-101` and so on, and CSS `:target` shows the sheet, so it works with no script, URLs are shareable, and print shows every sheet. The Redline toggle (`redline-toggle.tsx`, `aria-pressed`) turns on the remarks layer (`[data-redline]` asides, always read by screen readers). Remarks state only facts in the content (stack bands, status, year). The title block at the foot links the register and the drawings either side, by DWG number.
- **About** (`app/f/drawing-set/about/page.tsx`). One sheet: General notes (the bio, numbered N.01 on, with the dividers stepping down the gutter and a floor height so one note still shows them), Education beside it, the Skills schedule across, and the title block with contact bottom right.
- **Drawing numbers** come from register order everywhere (`drawingNumber`, `dwgLabel` in `components/projects/sheet.ts`); a project with no image draws a generated elevation from its stack (`elevation-model.ts`, deterministic per slug).
- **Posters** for the desk are projected from the live pose (`components/site/pose-projection.ts`), so the T0 poster and the scene agree.

- **Primary nav** (`components/site/sheet-index.tsx`). From 768px the `Primary` nav landmark is the set's title block, fixed bottom right: "Drawing list" (a disclosure button, Escape closes it and returns focus) over the four primary sheets, with the sheet number of the page. Opening it lists the rest of the index (00 Home, 05 Now, 06 Ask, 07 Resume) above. The header keeps only the wordmark, Resume, ⌘K and Customize; the dock is the nav below 768px. The footer has bottom padding from 768px so its own title block clears the index at the page end, and the scene's inspect control moved to the top right.
- **Index extras.** `stack-filter.tsx` is a fieldset of native radios (stacks shared by two or more projects, `stack-count.ts`) that dims, never removes, the drawings without that stack in both the list and the chest (`data-dim`), with a live count. Below 640px the drawing list folds to two compact columns so the chest is in the first screens. A chest sheet's elevation morphs into the project's VP-1 viewport (`SharedTransition`, class `sheet-morph`, `forwardTypes()` on the sheet link); reduced motion or motion off swaps instantly.
- **Viewports pan and zoom** (`components/sheet-set/pan-zoom-view.tsx`, shared `usePanZoom`): drag, pinch, Ctrl or Cmd with the wheel, arrow keys, `+` `-` `0`, and zoom and reset buttons; bounds keep the drawing covering its viewport (`coverBounds`). A plain wheel and vertical swipes still scroll the page.
- **Now** is a revision sheet: the current items as revision clouds with delta tags (`.rev-cloud`, `.rev-delta`, gradients in the accent), a revision block of the latest log entries down the right edge, and the full revision history (the log, unchanged) below.
- **Ask** is an RFI form: the composer under an RFI number strip, the procedure as numbered notes and the scene's tray beside it (lg), the flight view over both, and the RFI register below.
- **Lab** is one detail sheet: studies as details in a grid of viewports sharing their rules, each with a detail title (bubble with the study number over the lab sheet, rule, title, scale, year, status) and its solid glyph in the corner.
- **Resume** is sheet 07 at print scale, labelled as such, with no scene band or eyebrow.
- **404** is the chest's empty state: one drawer pulled out (`.chest-drawer[data-open]`) with nothing in the tray but the sheet index. No scene.
- **Scene slots** now appear on home, work and Ask (the tray) only; projects, project pages, about, now, lab, resume and the 404 are CSS and DOM, with the tracked views (stack, dividers, piles, glyphs, flight) for their 3D.

## Inspect controls (wired)

Zoom and 360 degree turn from `lib/scene/inspect.ts` (recipe: "Inspect controls" in `docs/guides/m2-scene-spec.md`) on two objects:

- **The home desk and chest** (view 0, the hero): the eye orbits the desk, so a drag, pinch, ctrl/cmd + scroll or the keyboard twin turns it all the way round, tips it 0.6 radian either way and zooms 0.8 to 1.8 (`World` reads the pose off a stand-in object in `createWorld`, since the desk is instanced linework and nothing turns). This replaces the old clamped drag orbit and the lab's free turntable drag (the lab desk now orbits like every other route); a route change resets the viewer's turn and zoom to the page's pose. Hover leaders, tags and part clicks are unchanged (a drag does not click). The keyboard twin and hint sit beside the host in `scene-loader.tsx`.
- **The `stack` axonometric** (View B on a project page): the same inspect drives the view's `aim` (yaw about the stack, pitch -0.4 to 0.6) and scales its group (0.8 to 2); `site/inspect-view.tsx` renders the placeholder with the keyboard twin and hint beside it.

Skipped: the `scale` view (a 36px strip that already turns on click or drag), the `solid` glyph on the lab cards (32px) and the list glyphs and strips.

## Motion

Every view and glyph is damped through `approach`, so an idle page draws zero frames and a hover or click settles back to zero. Reduced motion keeps the redline and the click response but drops tilts, lifts, spins and flights.

Wave 5 (audit Appendix B, section 4). The edition's motion is CSS, WAAPI and view transitions on the tokens in `styles.css` (`--ease-glide`, `--ease-enter`, `--ease-exit`, `--ease-flick`, `--duration-press` 120ms, `--duration-ui` 260ms); no new dependency, and nothing imports `lib/scene/clock` or gsap from a page component. Reduced motion (`data-motion="off"`) is gentler, not zero: the global rule zeroes keyframe animations only, so opacity and colour transitions and the view-transition fades survive. Idle pages draw zero frames.

| Audit # | Where                                              | What it does                                                                                                                                                                                                             | Reduced motion               |
| ------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| A1, D1  | Register row tick (`ui/schedule.tsx`)              | A drawn 8px redline rule scales in from the left (120ms glide); already landed                                                                                                                                           | Not drawn                    |
| A2      | ANSWERED stamp (`ask/answered-stamp.tsx`)          | First time it scrolls in: from `scale(1.12) rotate(-3.5deg)` (plus the stamp's own tilt) to rest over 180ms `--ease-flick`                                                                                               | Opacity fade, 160ms          |
| A3      | Footer Copy email (`site/copy-email.tsx`)          | A COPIED `Stamp` presses in beside the label with A2's values, holds the hook's 1600ms and fades in 160ms on `--ease-exit`. It is `display: none` between uses (an allow-discrete transition), so it holds no space      | Opacity fade                 |
| A4      | Nav current-sheet tick (`site/nav-links.tsx`)      | One element named `sheet-tick` inside the current link. The route view transition slides and resizes its group over `--duration-ui` on `--ease-glide`; the old image is hidden, so the live bar stretches with the group | New tick fades in over 160ms |
| A5      | Text buttons (`ui/button.tsx`)                     | 1px press translate; already landed                                                                                                                                                                                      | Colour only                  |
| A6, D3  | Theme change (`lib/interaction/theme-reveal.ts`)   | Root crossfade with the scene tween; already landed. The nav tick joins the chrome's old-image fade                                                                                                                      | Unchanged                    |
| A7      | Composer slip after send (`ask/chat-composer.tsx`) | Dips (4px, scale .985, opacity .8) as the scene's slip drops, then settles; already landed                                                                                                                               | Opacity dip only (was none)  |

Rejected stays rejected (header split on scroll, chest breathing, animated command menu, count-up, tilt on register rows).

### Layout shift on font swap

Archivo and Azeret Mono are preloaded, but Newsreader is not, and a preloaded face still swaps after first paint. next/font's generated fallback is off (`adjustFontFallback: false` in `lib/fonts.ts`) because it needs `local(Arial)`, ignores Archivo's width axis (the display caps run at 62 to 72%) and sizes Azeret Mono as proportional. `styles.css` declares `Archivo Stand-in` (77%), `Newsreader Stand-in` (101.5%) and `Azeret Stand-in` (104.5%) over Liberation, Arimo, Courier-metric and the usual system names, with the real faces' ascent and descent. The size-adjust values are the width ratios measured on this edition's own text (display caps with tracking, 18px prose, tracked mono labels), so a heading can wrap a line differently on a very different system font but a header no longer moves. The command hint is also sized for "Ctrl K" (`fine:lg:min-w`), because the server renders the Apple "⌘K" and the client swaps it on hydration; that swap was the only shift left at 1440 (0.00015 on every route).
