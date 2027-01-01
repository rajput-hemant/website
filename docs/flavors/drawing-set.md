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

- **Home's title block** names who drew the set first ("Drawn by", the owner's name from the profile), then status, location and contact, so the name stands on the first screen as a drawing's author does.

- **Projects index** (`app/f/drawing-set/projects/page.tsx`). The shared `ProjectList` is the drawing list: every project in register order, numbered DWG 001 on by a CSS `@counter-style dwg`, the keyboard and screen reader path and the edition contract's list (`e2e/contract-drawing-set.spec.ts` passes `listSelector: "[data-project-list]"`). Beside it, `components/projects/plan-chest.tsx` files the same drawings by status, one native `<details name="plan-chest">` drawer each (A in progress, B issued, C as built, D superseded, empty drawers left out), with the fullest drawer out at T0. A drawer pulls out by its label (click, Enter) or by dragging its handle (`drawer-pull.tsx`: a critically damped spring on `--pull` whose frame loop runs only while it moves; reduced motion snaps). The open drawer's sheets fan in CSS 3D (`.chest-fan`, `.chest-sheet-paper`) and lift on hover or focus. `chest-sync.tsx` ties the two: pointing at a drawing in the list lifts its sheet, or marks the closed drawer that files it, and `#project-<slug>` opens that drawer. No WebGL on this page.
- **Project page** (`app/f/drawing-set/projects/[slug]/page.tsx`). A sheet set (`components/sheet-set/sheet-set.tsx`) behind a tab strip of sheet codes, where every sheet carries content: A-101 Summary (viewport VP-1 on the photo or the generated elevation, beside the general notes: the first section as N.1 and, while the write-up has fewer than three sections, the rest as N.2 on), A-201 Approach (only for three sections or more: the rest as numbered notes), A-301 Stack (the `stack` view and the Stack schedule; left out with no stack). The old A-401 Result only repeated the header, so it is gone: where the drawing was issued (Source, Live) is a row of "Issued to" stamps in the title block at the foot, beside the drawing count, the register and the drawings either side. Tabs are links to `#a-101` and so on, and CSS `:target` shows the sheet, so it works with no script, URLs are shareable, and print shows every sheet. A tab never moves the page: `sheet-tabs-hold.tsx` puts the scroll back in the frame after the fragment jump, so the strip stays where it was clicked; with no script `scroll-margin-top` lands the strip above the sheet. The Redline toggle (`redline-toggle.tsx`, `aria-pressed`) turns on the remarks layer: on a generated elevation `redline-layer.tsx` draws, in the elevation's own view box and inside the pan and zoom content, a leader from each band's point to a label with the stack item it stands for, and remark 1 says why the drawing is that archetype (`archetypeReason`: the stack item or tagline words that chose it). Remarks state only facts in the content.
- **About** (`app/f/drawing-set/about/page.tsx`). One sheet: General notes (the bio, numbered N.01 on, with the dividers stepping down the gutter and a floor height so one note still shows them), Education beside it, the skills as a finish schedule across (`skills-case.tsx`, `skills-matrix.ts`: each skill against a column per drawing in register order, ticked where that project's stack lists it, with the count; matched by whole name), and the title block with contact bottom right.
- **Drawing numbers** come from register order everywhere (`drawingNumber`, `dwgLabel` in `components/projects/sheet.ts`); a project with no image draws a generated elevation from its stack (`elevation-model.ts`, deterministic per slug). Nine archetypes, keyed on the stack and, for two, the tagline's own words: phone (mobile toolkits), terminal (CLI), viewport (3D), route ladder (API frameworks, or "API" in the name), docs plan (VitePress and other docs generators), split plan with presence marks (a realtime store such as Supabase plus "real-time" or "collaboration" in the tagline), player (music, audio, video or streaming in the tagline), long section (Qwik, Astro, Eleventy landing pages) and browser for the rest. Frame proportions vary per slug. Each elevation also returns its band anchors, which the redline layer points at.
- **Posters** for the desk are projected from the live pose (`components/site/pose-projection.ts`), so the T0 poster and the scene agree.

- **Primary nav** (`components/site/sheet-index.tsx`). From 768px the `Primary` nav landmark is the set's vertical title strip down the right edge of the sheet, as on a real drawing: the page's sheet number at the top, then every sheet (00 Home to 07 Resume) with its number and its label set sideways. The shell reserves its width (`md:pr-14` on `[data-site-shell]`), so it never covers content at any size (checked at 1440x900, 1280x720 and 768x1024 on Ask, Now, Work and a project page). The header keeps only the wordmark, Resume, ⌘K and Customize; the dock is the nav below 768px: the four primary sheets and a fifth "Set" key that opens the whole drawing list above it (Escape, a tap outside or a navigation closes it), carrying the sheet number when the page is not one of the four. The scene's inspect control sits top right.
- **Index extras.** `stack-filter.tsx` is a fieldset of native radios (stacks shared by two or more projects, `stack-count.ts`) that dims, never removes, the drawings without that stack in both the list and the chest (`data-dim`), with a live count. Below 640px the drawing list folds to two compact columns so the chest is in the first screens. A chest sheet's elevation morphs into the project's VP-1 viewport (`SharedTransition`, class `sheet-morph`, `forwardTypes()` on the link). It fires from the drawing list too: the list passes `forwardTypes()`, and `chest-sync.tsx` pulls the drawing's drawer on a plain click so its sheet is on the page to morph from. Reduced motion or motion off swaps instantly.
- **Viewports pan and zoom** (`components/sheet-set/pan-zoom-view.tsx`, shared `usePanZoom`): drag, pinch, Ctrl or Cmd with the wheel, arrow keys, `+` `-` `0`, and zoom and reset buttons; bounds keep the drawing covering its viewport (`coverBounds`). A plain wheel and vertical swipes still scroll the page. **Rule** lays a drafting scale over VP-1: twenty divisions, a major tick every five, spaced in the drawing's own units (image pixels for a photo, elevation units for the generated drawing; `pxPerUnit`, `ruleStep` picks 1, 2 or 5 times a power of ten) and re-marked at every zoom, so it measures the drawing at any scale. Drag it, or focus it and use the arrow keys (Shift for bigger steps).
- **Now** is a revision sheet: the current items as revision clouds with delta tags (`.rev-cloud`, `.rev-delta`, gradients in the accent), a revision block of the latest log entries down the right edge, and the full revision history (the log, unchanged) below.
- **Ask** is an RFI form: the composer under an RFI number strip, the procedure as numbered notes and the scene's tray beside it (lg), the flight view over both, and the RFI register below.
- **Lab** is one detail sheet: studies as details in a grid of viewports sharing their rules, each with a detail title (bubble with the study number over the lab sheet, rule, title, scale, year, status) and its solid glyph in the corner. A study alone on the sheet also lists its materials (tags) and operation (the hint). Below, a detail schedule keys every study: detail number over sheet, title, materials, operation and year.
- **Resume** is sheet 07 at print scale, labelled as such, with no scene band or eyebrow.
- **404** is the chest's empty state: one drawer pulled out (`.chest-drawer[data-open]`) with nothing in the tray but the sheet index. No scene. A pulled front is narrowed by the factor perspective widens it (`scale` on `.chest-front`, perspective in rem), so it never overhangs the carcass, on the 404 or the index.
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

### Round four

- **Experience** (`work/roles-elevation.tsx`, `roles-elevation-model.ts`) opens with the roles as a dimensioned elevation across the full sheet: one month axis, each role a member from start to end with its own dimension line and tenure, overlapping tenures stacked in lanes (oldest lowest), January grid lines with the years and a "Now" datum. Each member links to the role's notes below (the fragment opens its disclosure). It scrolls sideways inside its own frame on phones. The chain dimension list follows.
- The chest sheets' "View A" caption is `aria-hidden`, so a sheet link is named by its title first.

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.

A project prints as a whiteprint set: every sheet on its own page inside a ruled double border, with a title block at its foot on the right (project, sheet, number, drawing, sheet n of N; `aria-hidden`, since it repeats the page). A-101 lays View A beside the general notes, so the summary and its title block keep to the first page under the sheet head; the viewport's chrome (the VP tag, the zoom readout and keys, the scale rule) and the redline leaders are left off, the remarks print in the notes column, and A-301 prints its schedule without the live axonometric. Every project prints on two pages, light from either theme (`e2e/drawing-set.spec.ts` checks the sheets, borders and title blocks).

Lettering inside generated elevations is hidden on paper and on narrow viewports (under 29rem), and small mono labels print at 8pt or more.

/work prints each role across the sheet: the chain dimension is screen only, and the role row drops its two-column grid on paper (it had left every entry in the chain's 2rem column, a word wide, one role a page: 7 pages, now 3).

## Layout shift and idle frames

- The body is a flow root (`display: flow-root`), so the shell's frame margin stays inside it. Without it the first paint (an empty, streamed body) put the body at the top and the arriving shell's margin then collapsed through it, moving the body 12px: CLS 0.008 on /work and /ask under load.
- The scene chunk sets GSAP's `autoSleep` to 8 frames. GSAP checks whether its ticker can sleep only every `autoSleep` frames (120 by default), so after the clock left the ticker the page still ran up to two seconds of empty frames; now it stops about eight frames after the desk settles. The chunk loads only on Drawing Set pages.

## Late faces and paper

The Archivo stand-in has one face for the condensed titles and one for text at
full width, plus one for the lab poster's word (`poster-word`). Paper drops the
plan chest and the stack filter: the drawing list is the register.
