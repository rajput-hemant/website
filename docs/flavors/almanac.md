# Almanac

Last updated: 2026-12-17.

The Almanac edition (registry id `almanac`) presents the portfolio as a star atlas and its almanac. Every project is a named constellation on one night sky; the pages around the sky are set like the tables of a nautical almanac: catalogue designations, an ephemeris of roles, an epoch, fine double rules and tabular figures. In the light theme the sky is a printed atlas plate (ink on paper); in the dark theme it is the night sky itself. Nothing on a plate is drawn by hand: one pure generator (`lib/sky.ts`) makes the sky from the data, and both the live scene and the static plate draw from it.

| Almanac convention | Carries                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| Constellation      | One per project, in catalogue order, with a unique three-letter abbreviation and designation `C 01` |
| Stars              | One per stack item, lettered alpha, beta, gamma by brightness; an empty stack gives one star        |
| Magnitude          | From status: active (Rising) brightest, then maintained (Fixed), in progress (Nova), archived (Set) |
| Right ascension    | From the start year: one slot of the 24 hours per year, undated projects in a last slot             |
| Declination        | A band per status (risen figures stand high, set ones below the equator), with seeded jitter        |
| Ephemeris          | One row per role: rising, setting, months above the horizon (`transit`)                             |
| Visibility chart   | Each role as a band across the years it was up, this year at the right                              |
| Plates             | Header nav as plates I to VII in roman numerals; `g` then 1 to 7 jumps, `g h` home                  |
| Epoch              | Today as a decimal Julian year (`J2026.96`), in the corner of each plate                            |

## Tokens (`flavors/almanac/styles.css`)

Light: paper `#f2ede1`, ink `#191f2e`, a vermilion accent `#a3361f` for the chosen figure (the red of a printed chart's overprint). Dark: night `#0b1120`, starlight `#ebe4d1`, a lamplit gold `#e0b15a`. The sky has its own tokens (`--color-sky-ink`, `--color-sky-ground`, `--color-sky-accent`) read by both the SVG plate and the shaders (`tokenColor`), so live and static match. Print forces ink on white from either theme.

## Type

EB Garamond (roman preloaded, italic not) for text and figures, with `tabular-nums` and old-style figures in prose; Fragment Mono, small, for coordinates and designations. Small caps (`caps`) for running heads and table heads.

## Layout and chrome

A running head with the name and "Almanac for {year}" over a double rule; nav as numbered plates. Pages open with a kicker (plate number), a title and a lede; tables are ruled with hairlines and set in tabular figures. At 390px the plate goes square and tables become stacked rows.

## Pages

- Home: the frontispiece (name, headline, counts from the data), a plate centred on the latest featured figure with a finder, the ephemeris, and the figures in view (featured projects) as cards with their glyphs.
- Projects: the catalogue of figures, with a wide plate and a finder over every figure.
- A project: a plate centred on its figure, the star table (Bayer letter, stack item, magnitude, coordinates), its neighbours in the catalogue.
- Experience: the visibility chart and the ephemeris table.
- About, Now, Lab, Ask, Resume and Owner follow the shared hooks. The 404 is a static plate of an empty patch of sky below every figure, with every plate of the almanac listed.

## Motion and interaction

- The finder is a fieldset of radios (visually hidden, labelled with each figure's name): choosing one slews the sky to it and announces the figure and its coordinates once in a polite status region. The plate re-centres instantly for anyone without the live sky.
- Hovering a figure's name lights its lines (`data-scene-item="con:<slug>"`).
- The pointer leans the observer a little (parallax); no drag, no wheel handlers, so the page always scrolls.
- Reduced motion, 3D off, low power, no WebGL, a lost context and print all get the static plate (`components/plate/plate-svg.tsx`), drawn by `layoutPlate` from the same sky and the same gnomonic projection the camera uses.

## 3D: the sky

`components/scene/sky-world.ts` is framework-free; `world.tsx` mounts it in the shared viewport session (view 0 of the session canvas).

- One `Points` draw for every star: figure stars first, then the field (3,600 stars, brightest first; T1 draws the brightest 1,600), so a lower tier draws a prefix (`FIELD_PER_TIER`). A size-attenuation shader sizes each star from its magnitude and distance.
- One `LineSegments` for every figure; each vertex carries its figure and its order along the figure, so the chosen figure draws itself in from a uniform.
- One `LineSegments` for the graticule: hour circles, parallels, the equator and the ecliptic (dashed, as on the plate).
- Geometry is built once per catalogue; frames write a few uniforms and the camera, and allocate nothing. The slew drives the two axes of an equatorial mount, right ascension the shorter way round (across 0h when nearer) and declination straight, so north stays up and no path crosses a pole, where a look-at camera would spin; the shared clock's tween is not used for it, and the clock sleeps on arrival.
- Every shader ends with `colorspace_fragment` and premultiplied alpha.
- Subscriptions (scene store, sky store, theme) attach on mount and detach on cleanup; `dispose` frees every geometry and material.
- Constellation labels are HTML spans positioned on settle only, never per frame.

## Figure names

`placeLabels` (`lib/plate.ts`) sets every name the way an atlas does: under its figure, else over it, else beside it, always wholly inside the view, clear of the corner prints and of every other name, and off the figure lines where it can be. The chosen figure is named first and always; a name with no clear place is left off. The poster sets two sets of names (the 4:3 plate from `sm` up and its middle square on phones, at a larger size so they read at the live sky's size), and CSS shows the one that matches the slot. The live sky measures its spans and the corner prints on settle and runs the same function. Names carry a knock-out in the sky's ground colour.

## Sound

Six voices in `lib/sound/voices.ts`: quill (links), vernier (sliders), clamp (toggles and the finder), shutter, chime (copy) and seal (sending a letter).

## Budgets

Measured with `bun run build && bun run budget` (fallback content, no Sanity env) on `8a75859` plus this edition (re-measured after the review fixes):

| Route                         | Initial JS (gz) | Ceiling |
| ----------------------------- | --------------: | ------: |
| Text pages (about, now, work) |        161.3 KB |  180 KB |
| Home and `/projects`          |        167.2 KB |  180 KB |
| `/projects/<slug>`            |        172.3 KB |  180 KB |
| `/resume`                     |        161.9 KB |  180 KB |
| `/owner`                      |        165.6 KB |  180 KB |
| `/ask`                        |        176.5 KB |  240 KB |
| `/lab/signature-field`        |        164.1 KB |  170 KB |
| Fonts                         |      2 preloads |       3 |

- The plate (generator, layout and finder) ships only with the pages that show it. The 404 prints its plate on the server (`components/plate/static-plate.tsx`): `not-found.tsx` sits in the layout's boundary, so a client plate there would ship with every page.
- The scene chunk, the moderation queue, the message menu and the ⌘K dialog are lazy.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.al.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog` and `use-command-menu`, `ClickSound` with `voiceFor`, `TouchHaptics`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook, `use-link-preview`, `use-visitor-count` and `use-copy-email`. It adds nothing to shared code.
