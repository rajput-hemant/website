# Design system: "Control Surface"

Last verified: 2026-12-17 on `lane/fix-surface` (fix and showcase pass).

The third edition (registry id `surface`). Code lives in `flavors/surface/` and `app/f/surface/`. It follows `docs/flavors/README.md`; the mock it started from is `docs/mocks/surface.html`.

## Thesis

Hemant builds fast, exact interfaces, so the portfolio is a precision instrument: the HR-26 (his initials, 2026 revision). Every page is a channel on its faceplate, every control does one thing, and every number on a display is real data.

| Instrument convention | Carries                                        |
| --------------------- | ---------------------------------------------- |
| Channel number        | Page order (00 Home to 07 Resume)              |
| Rotary encoder        | The page's items: channels, presets, tracks    |
| Seven-segment LCD     | Counts and indexes (projects, roles, since)    |
| Status lamp           | Project status, the current channel, available |
| Channel strip         | A project: meter (stack), fader (year), lamp   |
| Tape transport        | A case study's sections, read as a tape        |
| Patch bay             | Skills as jacks; the work that used them       |
| Multitrack tape       | Six overlapping roles on one time axis         |
| Rating plate          | Type, stack, teams, where it's made            |
| Dot-matrix line       | Now and the log                                |

**Themes:** the grey powder-coat plate (light) and the black anodised plate (dark), switched by the header's Edition switch. **Accent:** signal yellow marks only what is live (a lit lamp, the knob's index, the playhead) and is never used for text.

## Tokens (`flavors/surface/styles.css`)

| Role       | Grey      | Black     | Use                         |
| ---------- | --------- | --------- | --------------------------- |
| `plate`    | `#D5D2CA` | `#151514` | page                        |
| `plate-2`  | `#DFDCD5` | `#1C1C1A` | raised modules              |
| `plate-lo` | `#C3BFB6` | `#0C0C0B` | recesses, switch tracks     |
| `ink`      | `#1A1A18` | `#ECE9E2` | text and legends            |
| `ink-2`    | `#4B4944` | `#A3A097` | secondary text (AA)         |
| `ink-3`    | `#6F6C65` | `#7C7970` | decoration, large text only |
| `signal`   | `#F2B705` | `#F7C02A` | lamps, knob index, playhead |
| `lcd`      | `#AAB397` | `#141B12` | LCD glass                   |
| `lcd-ink`  | `#1C2217` | `#C9D7A2` | LCD segments and text       |

Component classes: `.legend` (engraved label), `.key` (hardware key for links and buttons), `.led` (`data-on`, `data-pulse`), `.glass` (LCD), `.mod` and `.rack-mod` (raised modules), `.rating-plate` (always-light aluminium), `.slide` (switch), `.screw`, `.seam-t`/`.seam-b` (milled seams), `.matrix` (dot matrix).

## Type

- **Barlow Semi Condensed 600**: legends and display, DIN-lineage engraving. Preloaded; the LCP is set in it.
- **Barlow 400/500**: text. Preloaded.
- **Doto 800**: dot-matrix lines only. Not preloaded.
- **Numerals on displays** are hand-built seven-segment SVG (`components/ui/seg.tsx`) with a screen-reader label.

## The signature: the knob (`components/knob/`)

One rotary encoder, on every page. Its detents are that page's items (the soloed project page trades it for the transport's jog wheel):

| Route         | Detents                                     | Unit    |
| ------------- | ------------------------------------------- | ------- |
| `/`           | Home and channels 01 to 04                  | Channel |
| `/projects`   | every strip on the console (turns along it) | Preset  |
| `/projects/x` | none: the jog wheel scrubs the notes        | -       |
| `/work`       | every role                                  | Track   |
| `/lab`        | every experiment                            | Study   |
| `/about`      | back panel sections                         | Section |
| `/now`        | now, then each log year                     | Page    |
| `/ask`        | listed conversations                        | Thread  |
| `/resume`     | resume sections, as tracks                  | Track   |
| `/ask/x`      | the threads on its list page (browse)       | Thread  |
| `/lab/x`      | every experiment (browse)                   | Study   |
| `/owner`      | one detent, "Locked"                        | Key     |
| 404           | the channel selector, no channel current    | Channel |

An empty list never drops the rail: `/now` without a log keeps its "Now" detent and `/ask` with no threads keeps one "Queue empty" detent that opens nothing, so the layout and the knob's canvas stay put. `Panel` requires a knob.

- **Turn to select, push to open.** Drag (with notched detents and soft end stops), arrow keys, Home/End and PageUp/PageDown turn it; a click or Enter opens what the detent points at. It is a real `role="slider"` with `aria-valuetext`.
- **Linked to the page.** Hovering or focusing an element with `data-knob-item="<n>"` leans the knob to it; turning the knob lights the item (`data-knob-active`) and scrolls it to the centre; scrolling the page turns the knob. `data-knob-mirror` is a second view of an item that lights up and previews but does not scroll (the multitrack on `/work`). On home, `data-channel` on the select bank's keys and the selector legends does the same. The knob takes `layout` (`{ attr, within }`) to find items by another attribute (the console's strips by `data-index`) and `axis="inline"` to scroll them along a row instead of the page.
- **Keyboard channels.** `0` to `4` anywhere switch channel (outside fields and sliders). WCAG 2.1.4: the footer's Keys 0-4 switch and ⌘K ("Turn number keys off") turn them off; the choice is the `keys` pref.
- **Store.** `lib/knob/store.ts` (zustand vanilla): `owner`, `count`, `index`, `preview`, `drag`, `pressed`, `tiltX`, `tiltY`. Geometry is pure and tested in `lib/knob/geometry.ts`.
- **The knob's grip on touch.** A knob on a phone takes the drag that lands on it (it is direct manipulation, `touch-action: none`), so on coarse pointers its grip is ringed: a dashed ring in the signal colour with an arrow turning each way, brighter while it is held. It never prints and fine pointers never see it.

## 3D (`components/scene/`)

- 3D-light on purpose: the plate is flat and printed, and the 3D objects are the instruments bolted to it (the knob, then the small parts below). Nothing else on a page is a model. The knob: a lathe-turned body with turning marks in its roughness map, 150 instanced knurl ribs, an inlaid signal-yellow index and a soft contact shadow, lit by a `RoomEnvironment` and one directional light. Plain three.js (no R3F): one object does not need a reconciler.
- **The bench** (`components/scene/bench.ts`, the shared blit-glyph engine `lib/scene/blit.ts` under Surface's names, see `docs/guides/m2-scene-spec.md`, "Blit glyphs"): one off-screen `WebGLRenderer` per session, shared by every instrument. An instrument (`components/scene/instruments/*.ts`, the knob first) owns its scene, camera and springs; the bench gives each DOM slot a plain 2D canvas, and when an instrument is kicked it steps it, renders it into a corner of the GL canvas and copies that corner into the slot in the same task. So one GL context serves any number of instruments, the pixels scroll with the page like an image, and nothing renders at rest or off screen. Context loss sends every slot, and any later one, back to its poster; when the browser restores the context the bench makes a new renderer and the knob comes back.
- The knob is built once per session and moves between slots on navigation, so it keeps its angle and turns to the new page's detent.

### Instruments on the bench

Sixteen parts in `components/scene/instruments/` (lamp, screws, reels, rotary, toggle, bargraph, meter, printhead, spindle, patch, roll, pushbutton, keyswitch, and the console's fader, jog wheel and patch field; `cable.ts` is the shared catenary cable), each with a React host in `components/instruments/` that renders its printed poster (SVG or CSS) first and mounts the 3D part after idle. The shared pieces:

- `components/scene/workshop.ts`: the room light, materials, `turned()` (a lathe profile drawn like a section, axis first) and the soft shadow. Every part uses it, so the lighting matches.
- `components/instruments/use-instrument.ts`: waits for idle, skips tier 0, imports the part's chunk, mounts it in `[data-bench-host]` and sets `data-bench-live` on the root once the part has drawn, which cross-fades the poster (`[data-bench-poster]`) out. Context loss puts the poster back until the context is restored.
- **First mount (audit H5).** Mounts go through `components/instruments/mount-queue.ts`: one part per idle task, the knob first. Each part's first frame waits for `renderer.compileAsync` and a rehearsal draw (a 96px render fenced with `fenceSync`, polled every 16ms), so shader linking and the driver's first rasterisation happen off the task that copies pixels into the page. Measured on this container (SwiftShader, so read relatively; three runs each, longest main-thread task): `/` 2343/2078/3409 ms before, 1790/1603/1533 ms after the queue and async compile; `/projects/infinitunes` 3058/2648/2906 before, 1797/1516/1613 after; `/work` 1931/2037/2088 before, 1526/1741/1659 after; `/about` 2363/1977/2153 before, 1635/1512 after. With the rehearsal and the stepped lamp blink (final build, load average about 28 from other builds): `/` 584/1303/491 ms, `/projects` 839/1210/1108, `/projects/infinitunes` 217/208/193, `/work` 356/255/292, `/about` 349/554/368. With the scene off every route stays under about 100 ms, so what remains is software GL.
- **Round 2.** The room's PMREM is built at 128px (the parts are small and satin, so the map's detail never showed), the rehearsal draw resizes a fresh bench canvas to at least 96px first (a draw into a 1px canvas left the driver's work for the first real copy), and parts below the fold mount only once they come within 200px of the viewport (`IntersectionObserver` in `use-instrument.ts`). `/projects` measured 980/563/855 ms (was 839/1210/1108) with load average about 26; the other routes: `/` 565/384/556, `/projects/infinitunes` 292/159/172, `/work` 365/222/271, `/about` 349/221/448, `/lab` 296/243/523, `/ask` 429/645/538, `/resume` 470/324/351.
- **Back restores the knob (audit M6).** The knob remembers its detent per page and label for the session; a Back or Forward within three seconds of the popstate returns to that detent and scrolls its item to the centre instantly, so the reader lands on the strip they opened.
- Parts are lazy chunks. The React hosts are small and eager; nothing under `components/scene/` is imported by a page. The 404 page sits in the layout tree, so it loads its knob, patch cable and meter through `next/dynamic` (`components/site/lost-instruments.tsx`) to keep them out of every route.
- Every instrument is `aria-hidden` and decorative: the text, links and keys beside it say and do the same. Where it is also an input it wears or wraps a real control (the Send key, the lab power `role="switch"`).
- A page runs at most four instruments plus the knob (the engine's cap). Lamps, bar-graphs and levers that share a `name` are one object that keeps its state across pages.

| Page          | Instruments                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `/`           | Jewel status lamp (click copies the email), rating plate screws (hover and drag turn them), tape reels (follow rows)  |
| `/projects`   | The console: a 3D fader cap on the master section's Since fader, one travelling jewel lamp in the auditioned strip    |
| `/projects/x` | Jog wheel (drag to scrub the notes; a range input underneath), prev/next bat toggle (flick to navigate, springs back) |
| `/work`       | Tape reels (follow the knob, drag to scrub it), needle meter (tenure as a share of the longest role)                  |
| `/now`        | Dot-matrix print head (shuttles and strikes at the knob's stop), paper spindle (advances per detent, drag to wind)    |
| `/about`      | Patch field (every skill a jack; a catenary cable runs from the Bus into the plugged one), contact patch bay          |
| `/resume`     | Thermal paper roll beside Print (hover nudges, press feeds then prints), availability lamp                            |
| `/ask`        | Queue bar-graph (one segment per message of yours awaiting approval), arcade send button (also the thread reply)      |
| `/ask/x`      | Answered or awaiting jewel lamp (pulses while awaiting)                                                               |
| `/lab`        | Bypass bank of study toggles (up for live or in progress, down for archived; click selects the study)                 |
| `/lab/x`      | Power toggle (off unmounts the experiment and leaves its poster), bezel screws                                        |
| `/owner`      | Key switch (turns on sign-in, rattles on an error), status lamp (idle, busy, error)                                   |
| 404           | Patch cable to Home, Projects or Experience, needle meter pinned at zero (trembles on hover)                          |

The jog platter is dark anodised satin metal with a bead-blasted aluminium centre cap and a finger dimple cut into it (polished faces read as a white disc). The bat toggles are drawn larger than in round 1 (the project nav toggle 128 by 72 px, the lab bypass bank 52 px a lever, the lab power toggle 64 by 76 px) and seen from the side the lever does not throw to (from the left for up and down levers, from above for sideways ones), so the lever reads in profile instead of as a bare nut. The project nav toggle carries Prev and Next legends.

Reduced motion renders each part's final pose with no lean or spring. Sounds reuse the existing voices: a plug seating or a lever latching is the Latch (`playLatch`), a thrown bat lever is Slide plus Latch, and the nav toggle then plays Relay; the lamp click and the Send key play Beeper OK through the existing handlers.

**Built later, deferred:** the lab's trim-pot row (decorative), the real `paused` prop for lab experiments (see below), and a jewel lamp per thread in the feed (the feed keeps its printed lamps; only the permalink page has the 3D one).

**Zoom and 360 candidates** (reviewed, not wired; recipe in `docs/guides/m2-scene-spec.md`, "Inspect controls", through the `inspectGlyph` adapter): the patch bay (plug drag), the bat toggle (flick), the key switch (turn), the needle meter, and the tape reels (drag scrubs the knob) are small instruments, mostly with their own gestures, so a drag turn would fight them and a turned plate would leave its engraving behind. Each part's group is a single root, so a larger host (and a decision about the gestures) is all `inspectGlyph` would need.

**Lab power.** The audit has the power toggle pause the experiment through a `paused` prop on `ExperimentSceneProps` (`lib/lab/types`). That is a shared file, so the toggle unmounts the experiment instead (the poster stays and the power-on remounts it). Proposed shared patch: add `paused?: boolean` to `ExperimentSceneProps`, pass it through `experiment-stage.tsx`, and have each scene stop its loop while it is true.

- **Zero idle frames.** A spring loop (`lib/knob/frame-loop.ts` and `lib/knob/spring.ts`, both tested) renders only while the angle, lean or press is settling, and not while the slot is off screen. The springs step by real elapsed time, so they settle the same at any frame rate.
- Loads after `load` plus `requestIdleCallback`. Tier 0 (scene off, no WebGL2, Save-Data, reduced data) never imports it; tier 1 (low setting, 4GB or less, coarse pointer) runs at DPR 1 without antialiasing; context loss falls back to the printed knob until the context is restored.
- The printed SVG knob is server-rendered and always works: it turns with a sprung CSS transition and supports the same drag and keys.

## Layout

- **Home.** A faceplate sized to the viewport less the header and the select bank (`--bank-height`), so the module strip is never cut by the bank at 1440x900; the headline scales with the viewport height too. On phones the channel knob follows the headline, above the bio, so it sits above the fold: legend row, the headline as the h1, the channel selector, and a strip of modules (readout LCD with CH, since, projects and roles, a status module with the copyable email, the rating plate). Then the multitrack (experience, linking to `/work`), preset bank A (four selected projects), and the Now and Ask modules.
- **Projects: the console** (`components/projects/console.tsx`, `console-master.tsx`). Every project is a channel strip side by side, built on the shared `ProjectList` (its link is the white scribble strip and covers the strip, so a click anywhere solos it): the channel number and status lamp, a meter lit one segment per tool in the stack, a fader cap at the project's year on the console's year scale (each tick lettered with its year in two figures, `'22` to `'25`; the cap sits on its own year), and Mute and Solo keys. The console key beside the status lamps says what the fader and meter read ("Fader: year built, 2022 at the foot to 2025 at the top", "Meter: one segment per tool, up to 6"; the years come from the projects). The row scrolls sideways with snap on phones. It stays flat. The master column beside it (sticky) shows the auditioned strip (preset number, year, name, tagline, status, stack) and holds the knob (turning it walks along the strips). Under the strips runs the master row: the Mute group keys (Live, In progress, Archived; `aria-pressed`, a muted strip dims and drops its fader but keeps its link) and the Since fader (a native range under a 3D cap), with a status line "N of M live", and a hint that says hover on a mouse and swipe or tap on touch. Scribble names wrap only at spaces; the type steps down with the strip width (container units) so a one-word name such as a domain stays on its line.
- **Project: the soloed channel** (`app/f/surface/projects/[slug]/page.tsx`). The strip morphs (shared view transition `preset-<slug>`) into the rack on the left with the spec sheet; on the right the title card, the tape transport and the notes as numbered takes (`projectSections`, never invented headings). The transport (`components/projects/transport.tsx`, `useSectionProgress` and `useDragValue`): Play runs the tape in real time from the head: each take lasts its reading time (230 words a minute), the counter, the seven-segment take number and the jog wheel move with it, the take being played is lit (its number glows, the other takes dim) and the page follows a take only when it is off screen; it stops at the end, on Stop, or when the reader scrolls, presses a key or clicks elsewhere, and the head then follows the scroll again (with motion off the counter ticks once a second); previous and next section keys; Locate keys 1 to N (`aria-current="location"`); the seven-segment section number and the mm:ss tape counter are the reading position; the jog wheel is a range input scrubbing the notes, hidden visually (the wheel shows its focus ring) with the head's time printed beside it. Head maths: `components/projects/tape-head.ts` (tested). On phones the notes come first and the rack follows them. The preset nav prints hidden, and Source and Live print as URLs.
- **About: the back panel.** The knob and the rating plate in the sticky rail, the bio, then the patch bay (a jack field in rows, each group a labelled row of jacks; the Outputs column sticks beside it on wide screens; on phones and tablets a docked line over the select bank names what the patched jack lit, with Show to jump to the Outputs; jack legends sit over the cable on a slip of panel colour) (`components/about/skill-patch.tsx`, wiring from `patch-map.ts`): every skill is a toggle button jack grouped by kind; plugging one runs the cable from the Bus and lights every project that lists it in its stack and every role whose own words name it (short names such as Go must match their case). On wide screens, where the Outputs stand beside the jacks, a thinner cable in the signal colour also runs from the patched jack to the lamp of every lit output (`outputWires`, measured on the patch, on the bay's reflow and on scroll while something is patched, since the Outputs stick; nothing listens while nothing is patched). Stacked (under 1280px), the outputs sit below the jacks, so the cables drop off the patched jack into the bay's left gutter and run down it as a loom, each leaving it at its own lamp: the link is drawn at every width. Then education and the contact patch.
- **Experience** (`app/f/surface/work/page.tsx`). The role strips on the left; the rail holds the track knob, the tenure meter and the multitrack stood on end (`components/work/vertical-tape.tsx`: today at the top, a lane per role, the clip of the track in view lit). On phones the horizontal multitrack runs above the strips instead.
- **Now.** The rail holds the log knob and the strip chart turned vertical (pens as columns, today at the top); in Black the chart paper is a darker backlit film rather than bright stock. A strip-chart recorder over the log (`components/now/strip-chart.tsx`): one pen per category, a blip per entry at its date, year lines, today at the right edge; the counts are in a screen-reader list.
- **Ask: the talkback** (`app/f/surface/ask/page.tsx`). A talkback module with a red Talk key (`components/ask/talk-key.tsx`: it focuses the message field, like keying the mic) and an On air lamp that is lit while the field has focus (CSS `:has`, no script), then the moderation strip and the channel log (the approved conversations). The intercom on the right holds the Answered count, the queue bar-graph and the thread knob (`components/site/channel-page.tsx`, `KnobModule`).
- **Lab: the effects rack** (`app/f/surface/lab/page.tsx`, `components/lab/rack-unit.tsx`). Every study is a 2U unit bolted into the rack (ears with slotted holes, unit number, status lamp, poster screen, name, spec), opened by its Engage key; blank vented panels fill the rack to four units. The rack control on the right is the bypass bank (one lever per study, up while live) and the study knob.
- **Rails** (`components/site/channel-page.tsx`: `ChannelHead`, `ChannelBody`, `Rail`, `KnobModule`). Every inner page but the project page has its own rail: sticky, never taller than the space between the header and the select bank, and its last module fills what is left. The compact knob LCD uses smaller digits and lets the name wrap onto two lines, so no digit or name is clipped.
- **Resume: the track sheet** (`components/resume/`). The sheet is ruled on screen, opens with a session header (model, sheet, tracks, format) and labels every section as a boxed track (Trk 01 to Trk NN); the track knob sits beside it. In print the header, rules and track boxes give way to plain numbered sections on one A4 page at 8pt, with projects in two columns.
- **Other inner pages** (`components/site/panel.tsx`). Legend row, h1, lede and readouts on the left 8 columns; the knob module in the right 4, sticky on wide screens. On phones the knob sits beside its LCD under the header.
- **Header.** "Hemant Rajput" with the HR-26 badge, the channel LCD (Ch NN and the channel's name), Search (⌘K; a magnifier key named "Search" on phones, so the header fits at 390px), and the Edition and Motion switches; on narrow screens each switch shows the legend of its active side.
- **Select bank** (`components/site/select-bank.tsx`). A `nav` "Channels" fixed along the bottom edge, like a mixer's select keys: one key per channel with its lamp lit on the current one (`aria-current="page"`). Phones carry the first five; the rest are in the footer and ⌘K. The page reserves its height (`--bank-height`, `scroll-padding-bottom`), and it is hidden in print.
- **Footer (rear panel).** Auxiliary channels (Now, Ask, Resume, RSS), the visit counter as six seven-segment digits (dark under "Counting" until it knows, and under "No carrier" with no counter service), the Service switches (3D parts, Sound, Keys 0-4, and Haptics on coarse pointers) and the serial line with Change edition.
- The edition has `/about` and redirects `/changelog` to `/now#log`. Unknown paths render "No signal on this channel".

Below 640px the Projects key folds into a "Key" disclosure. In print the console strips wrap five to a row.

## Motion

- Sprung detents with slight overshoot (knob and CSS), 150ms lamp fades, a 1.8s blink only for work in progress (stepped, not faded: a smooth pulse repainted every frame and, on software GL, held the bench's first pixel copy for seconds), 80ms key presses, a short fade on route change.
- Anchor jumps and knob scrolls glide (CSS `scroll-behavior: smooth` with motion on); route changes jump to the top (`data-scroll-behavior="smooth"` on `<html>` lets Next turn smooth scroll off while it navigates).
- ⌘K opened from the keyboard appears at once, without its open animation.
- The knob's spring is time-based (same feel at 60 and 120 Hz). On the SVG poster a hover preview (header keys, legends) turns in 260ms `--ease-out`; a commit keeps the weighty 550ms `--ease-detent`. A press sinks the poster to 0.985 over 80ms and releases over 160ms on `--ease-spring`.
- The active ring on preset, study and role modules fades over 150ms (`--ease-out`), and it stays when motion is off, since it is a shadow change and not a displacement. The slide switch thumb squeezes to 0.94 on press (80ms), like a key sinking.
- The knob readout LCD blanks for 30ms when its value changes and fades the new digits and label in over 50ms (WAAPI, no React state). Nothing runs on first paint.
- The ⌘K key reserves the width of "Ctrl K", so the server's "⌘K" swapping to "Ctrl K" on hydration shifts nothing. Home and the inner pages measure CLS 0 with 3D on and under reduced motion; the dynamic 404 shell shift is a shared issue tracked in the to-do.
- **Cursor** (fine pointers only). A probe follows beside the native cursor: a scale ring with a signal pip that turns a detent over a control, with an engraved legend naming what a click does (`Open`, `Visit`, `Turn` on the knob). It steps aside over text fields; touch never sees it; focus rings are untouched.
- Instruments settle on springs and render only while moving (the lever overshoots, the needle springs with overshoot, the print head strikes on arrival, a plug swings home). The Motion switch (or the OS setting) stops all of it: the knob snaps, lamps stop pulsing, scrolling is instant, and instruments take their final pose at once.

## Sound: electromechanical (`lib/sound/`, tested)

On by default (the footer's Sound switch, or ⌘K, turns it off); nothing plays before the first click. Every sound is a mechanism rather than a tone, synthesized by the shared engine (`lib/sound.ts`) with no samples, and every voice peaks below 0.15 so it sits under speech. The recipes and the click mapping live in `flavors/surface/lib/sound/voices.ts`, the knob's pooled detents in `lib/sound/detents.ts`.

| Voice         | Where it plays                                                                                     | Recipe                                                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Detent        | The knob crosses a detent (drag), or an arrow key selects one                                      | 10ms noise, bandpass 3.2kHz Q 8, gain 0.12, plus a 180Hz sine thump at half gain over 12ms. Detuned 0.97x to 1.03x by detent index, so a spin ratchets. |
| End stop      | A drag meets either end (once per contact, re-armed after leaving it), an arrow pressed at an end  | 30ms noise lowpassed at 900Hz, gain 0.1, plus a triangle 110 to 80Hz over 40ms at 0.08.                                                                 |
| Relay         | Knob push to open, the 0 to 4 shortcuts, a channel key to another channel                          | Two noise clicks 18ms apart: bandpass 1.6kHz Q 6 over 6ms at 0.1, then 2.4kHz Q 6 over 5ms at 0.07.                                                     |
| Key leaf      | Links and `.key` controls: down on press, up on a release inside; other buttons play the down leaf | Down: 6ms noise, bandpass 2.2kHz Q 4, gain 0.07, plus a 900Hz triangle over 12ms at 0.04. Up: 2.8kHz over 5ms, gain 0.04.                               |
| Slide + latch | Slide switches (Edition, 3D knob), the bat toggles, and the sound-on preview                       | A 60ms scrape, noise bandpass swept 1.2 to 4kHz peaking at 0.035, then the latch at 110ms (the thumb's overshoot): 1.9kHz Q 8 over 8ms, gain 0.09.      |
| Latch         | The Motion switch, every switch with motion off, a new radio option, a plug or lever seating       | The latch alone, with no delay.                                                                                                                         |
| Beeper OK     | Email copied, ask filed, owner signed in (success only)                                            | Square 1318Hz for 45ms, then 1760Hz for 60ms, lowpass 2.5kHz Q 0.7, gain 0.05.                                                                          |
| Beeper alarm  | A new ask error, a sign-in error                                                                   | Square 440Hz, twice 70ms with a 50ms gap, lowpass 1.2kHz, gain 0.045.                                                                                   |

- **Wiring.** `PrefsSync` mounts `ClickSound` with `voiceFor` and `KeySounds` (a pointerdown/pointerup capture listener for the key leaves) while sound is on. `data-voice="<name>"` picks a voice by name and `data-voice="none"` silences a control. The ⌘K menu stays silent; the ⌘K key itself is a key and plays its leaves.
- **Budgets.** Detents and the end stop play from grain pools (`createGrainPool`) rather than the click limiter, so a fast spin keeps one detent per 25ms instead of losing most of them to the 40ms and 80ms gates. Key leaves and the beeps have their own pools too, so a quick press keeps its up leaf and the send click never starves the confirmation.
- **Guards.** Direct calls (knob, keys, relay, beeps) check `isSoundOn()` and `document.hidden`. Turning sound off, or hiding the tab, suspends the audio context (`PrefsSync`); it resumes on the next sound.
- **Loading.** No page carries the synth in its first chunks. Controls reach the voices through `lib/sound/on-demand.ts`, which `DeferredLayers` warms at idle: confirmations, relays and the switch slide play as soon as it loads; a detent or end stop asked for before then plays once it loads (only the latest, so a quick turn does not burst).
- **Touch.** Key leaves stay silent on touch (they double the OS haptic and mis-fire on scroll starts). The knob's detents, end stop and relay play, because the knob is direct manipulation; switches play (they are named with `data-voice`); the beeps play.
- **Keyboard.** Link activation stays silent; a keyboard press on a key button plays the down leaf; switches sound; arrow keys on the knob play detents and the end stop.
- **Reduced motion.** Click sounds stay; switches play only the latch, because the thumb no longer slides. Scroll-driven knob turns stay silent in every mode: the hand didn't turn it, and a fling would machine-gun.

## Shared code it uses

Data (`lib/data`, including the project page loader), metadata, format, the ask client and page loaders (`lib/ask`), command core (`lib/command`, `useCommandMenu` and `useCommandData`), prefs store factory (`lib/prefs/store.ts`), resume loader (`lib/resume/load.ts`), tier detection (`lib/scene/tier.ts`), lab core (`lib/lab`, `components/semantic/lab`), and the headless hooks in `components/semantic` (visitor count, copy email, root data, ask owner and pending echoes).

## Preferences (`hr.cs.prefs`)

Theme (grey, black or auto), motion, 3D parts (auto, low or off), sound and number keys (`keys`, on by default). Its own schema, not the shared standard one. Plus haptics (on by default): `TouchHaptics` mounts in `prefs-sync.tsx`, and a Haptics plate switch sits beside Sound in the footer on coarse pointers.

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.

## Late faces and paper

`styles.css` declares stand-in faces ("Surface ... Fit") over the common
Arial-metric and monospace names, so a late web font moves nothing where Arial
is missing; the lab poster's word has its own (`poster-word`). The work tracks
print every role title in full.
