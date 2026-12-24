# The showcase layer

Edition-neutral pieces that let each edition present the work its own way over one semantic page. They live in `lib/` and `components/semantic/`, import no edition, carry no styles and pick no labels beyond the shared ones. The plan behind them: every projects index server-renders the same ordered list first, and an edition's pattern (canvas, ring, deck, drawers, console) is a layer that arranges, replaces or drives that list. First paint stays DOM text, and every visual control is backed by a native one.

New interaction code still enters through each edition's `deferred-layers.tsx` after idle, and scenes through `useSceneMount`, as in `docs/flavors/README.md`.

## Project content: `splitSections`, `sections`, `figures`

`lib/data/sections.ts` (pure, client safe):

- `splitSections(description: RichText): ProjectSection[]` splits rich text at its heading blocks (`h1` to `h6`); text before the first heading is a section without a heading. With no headings it splits at paragraphs, keeping list items with the paragraph that introduces them. It never invents text: a section without a heading has `heading` undefined, and every block lands in exactly one section, in order.
- `ProjectSection` is `{ id, heading?, body }`. Ids are stable: the heading's slug (`problem`), else `section-<first block _key>`, else `section-<n>`, made unique with `-2`, `-3`. Use them as element ids and `#` targets.
- `projectSections(project)` returns the authored `project.sections` when there are any, else `splitSections(project.description)`. `projectFigures(project)` returns `project.figures` or `[]`. Always read through these two, never `project.sections` directly.
- `withSectionIds(drafts)` is the id rule on its own, for an edition that builds sections some other way.

The Sanity `project` type has two optional, additive fields: `sections` (ordered `{ heading, body }`, heading required) and `figures` (images with required alt text and an optional caption). `mapProject` sets `Project.sections` and `Project.figures` only when the document has some, so a project without them has exactly the shape it had before. No content was written; until it is, every project falls back to its paragraph split.

`loadProjectShowcase(slug, order?)` in `lib/data/project-page.ts` is `loadProjectPage` plus `sections` and `figures`:

```tsx
const page = await loadProjectShowcase(slug);
if (!page) notFound();
const { project, sections, figures, previous, next } = page;
```

## `ProjectList`

`components/semantic/showcase/project-list.tsx`, a server component:

```tsx
<ProjectList
  projects={projects}
  label="Projects"
  className={styles.list}
  classNames={{ link: styles.row }}
  transitionTypes={forwardTypes()}
/>
```

It renders `ol#projects[data-project-list][data-count]`, one `li#project-<slug>[data-project]` per project with `data-slug`, `data-index`, `data-status`, `data-year` and `data-featured`, and inside it a `next/link` to `/projects/<slug>` (`a[data-project-link]`) holding `[data-project-name]`, `[data-project-tagline]`, `[data-project-year]` and `[data-project-status]`. Props: `id`, `label`, `className`, `classNames` (per part), `transitionTypes`, `statusLabel` (the shared labels by default) and `renderExtra(project, index)` for content after the link. `projectItemId(slug)` and `projectHref(slug)` give the ids and URLs.

Keep it in the DOM as the T0, screen reader, no-WebGL and reduced-motion page. A presentation layer may hide it visually behind its pattern, but must keep its links in the tab order (or reveal them with one action, such as a list toggle).

## Headless hooks

All in `components/semantic/showcase/`, client only, cleaned up on unmount, and none allocates objects per pointer move.

### `usePanZoom(options)` for a canvas, map or board

```tsx
const pz = usePanZoom({ minScale: 0.5, maxScale: 3, bounds: (s) => ({ minX: -800 * s, maxX: 0, minY: -600 * s, maxY: 0 }) });
<div ref={pz.viewportRef} {...pz.viewportProps} role="group" aria-label="Project map">
  <div ref={pz.contentRef}>{/* real DOM */}</div>
</div>
<button onClick={pz.reset}>Reset view</button>
```

Drag pans (mouse, pen, finger), pinch and Ctrl or Cmd plus wheel (trackpad pinch) zoom around the pointer, and on the focused viewport the arrow keys pan, `+` `-` zoom and `0` or Home resets. The content's `transform` is written directly, never through React state. Options: `initial`, `minScale`, `maxScale`, `bounds` (an object or a function of scale), `keyStep`, `keyZoom`, `touch` (`scroll`, the default, keeps vertical swipes as page scroll; `capture` for a full-screen canvas), `wheel` (`modifier`, the default, leaves a plain wheel to the page; `pan`) and `onChange` (receives the live transform; copy it to keep it). Returns `get`, `set`, `reset`, `zoomBy`. Links inside open on a click or a tap: a press pans only past 3 px (10 px for a finger) and the pointer is captured only then, never on `pointerdown` (a capture there retargets the click to the viewport, so the link would not open). The click right after a mouse or pen pan is swallowed, so dragging never opens a project; nothing is swallowed after a finger pan. The press is heard on the window until it ends, on a release or cancel anywhere or a move with no button held (a lost release); while it lasts the page selects no text, and a native dragstart inside is cancelled.

### `useRovingIndex(options)` for rings, decks, filmstrips and choosers

```tsx
const ring = useRovingIndex({ count: projects.length, role: "carousel", label: "Projects", loop: true });
<div {...ring.getContainerProps()}>
  {projects.map((p, i) => <article key={p.id} {...ring.getItemProps(i)}>...</article>)}
</div>
<button onClick={() => ring.next()}>Next</button>
```

One tab stop for the set; the arrow keys for the `orientation` (`horizontal`, `vertical` or `both`), Home and End move it and focus the item. Roles: `listbox` (options with `aria-selected`), `carousel` (a region with `aria-roledescription="carousel"` and slides labelled "n of m") or `toolbar`. Controlled with `index` and `onChange`, or uncontrolled with `defaultIndex`. Returns `index`, `select(i, focus?)`, `next(focus?)`, `previous(focus?)` and `itemId(i)`. The current item carries `data-current`, the container `data-roving-index`.

### `useDragValue(options)` under any dial, crown, fader, jog wheel or plane

```tsx
const crown = useDragValue({ min: 0, max: projects.length - 1, axis: "angle", angleSpan: 360, defaultValue: 0 });
<label className="sr-only">Project <input {...crown.inputProps} /></label>
<div ref={crown.surfaceRef} aria-hidden style={{ rotate: `${crown.fraction * 360}deg` }} />
```

The value belongs to a native `<input type="range">` (keyboard, screen readers); hide it visually if you like, never with `display: none`. The surface drives it by drag: `axis` `x`, `y` or `angle` for a mouse or pen, always `x` for a finger. The surface gets `touch-action: pan-y` and gives up when a finger moves mostly vertically, so a vertical swipe always scrolls the page. A press becomes a drag only past `threshold` (4 px mouse, 10 px finger), so a tap stays a click, and the click after a mouse or pen drag is swallowed (never after a finger drag). The press is heard on the window until it ends, on a release or cancel anywhere or a move with no button held (a lost release), so a press released off the surface never leaves it following the pointer; while it lasts the page selects no text, and a native dragstart on the surface is cancelled. Options: `min`, `max`, `step`, `value` and `onChange` or `defaultValue`, `span` (px for the whole range) and `angleSpan` (degrees). Returns `value`, `fraction` (0 to 1), `dragging` and `setValue`.

### `useRangeScrub(options)` for a native range or drawn slider under a finger

```tsx
const scrub = useRangeScrub({
  onScrub: (share) => setValue(valueAt(share, min, max, step)),
  half: 8,
});
<div {...scrub} className="touch-pan-y">
  <input type="range" className="pointer-events-none" {...rest} />
</div>;
```

A native range jumps to the finger on `touchstart`, so a scroll swipe that starts on it changes its value. Turn the range's own pointer input off (`pointer-events: none`; keys and screen readers still drive it) and spread these handlers on a `touch-action: pan-y` host. A finger then acts only on a tap or a sideways drag past 8 px; an upright swipe scrolls and leaves the value alone. A mouse or pen sets the value from the press on and drags it (`fine: "skip"` leaves mouse and pen to the host's own handlers, for a hover scrub). The share is read along the host's range input, or the host itself, with `half` the thumb's half width. The press ends on a release or cancel (on the window too), on lost capture and on a move with no button held; no click is swallowed, dragstart is cancelled and the page selects no text meanwhile. `scrubIntent`, `travelAt` and `valueAt` are exported as pure helpers.

### `useSectionProgress(ids, options)` for a reading model tied to an object

```tsx
const { current, index, progress, overall } = useSectionProgress(
  sections.map((s) => s.id)
);
```

Which section holds the activation line (`line`, 0.35 of the viewport height by default) and how far through it the reader is, in steps of `1 / steps` (20 by default). An IntersectionObserver keeps the set of sections near the viewport, and a passive scroll listener measures only those, at most once per frame, and only while one is near. State changes only when a reported value does, so a still page does nothing. For continuous scroll-linked visuals, use a CSS scroll-driven animation (`animation-timeline: view()`) and keep this for the discrete state (which part of the object to light).

### `useDisclosureGroup(options)` for drawers, bridges and sliding screens

```tsx
const drawers = useDisclosureGroup({ closedAs: "inert" });
<button {...drawers.getTriggerProps(project.slug)}>{project.name}</button>
<div {...drawers.getPanelProps(project.slug)}>...</div>
```

Triggers are `<button aria-expanded aria-controls>`, panels are regions labelled by their trigger, and Escape inside an open panel closes it and returns focus to the trigger. One open at a time unless `multiple`. `closedAs`: `hidden` (the default) or `inert`, which keeps a closed panel rendered for a CSS close animation. Controlled with `open` and `onChange`, or uncontrolled with `defaultOpen`. Returns `open`, `isOpen`, `openPanel`, `closePanel`, `toggle` and `closeAll`. Both parts carry `data-open`.

## Labels over a scene: `lib/scene/project-point.ts`

```ts
const out = createCssPoint();
useFrame(({ camera }) => {
  projectToCss(anchor, camera, size.width, size.height, out);
  placeAt(labelEl, out);
});
```

`projectToCss(point, camera, width, height, out?)` maps a world-space point to CSS px inside a view drawn by any three.js camera, perspective or orthographic: it reads only `matrixWorldInverse` and `projectionMatrix` (call `camera.updateMatrixWorld()` first if the camera moved since the last render) and imports nothing from three. `out` gets `x`, `y`, `depth` (-1 near to 1 far) and `visible` (in front of the camera and inside the frustum). In the shared session's viewport mode, the size is the view element's size, and labels are placed against `useSceneSlot().current` as siblings of the host. `placeAt(el, point)` writes one transform and hides the label when the point is off-view; `leaderLine(ax, ay, bx, by, out?)` gives the length and angle for a CSS line element. Keep the `out` objects and reuse them every frame.

## Index to detail continuity: view transitions

Read `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` first. The shared parts:

- `lib/showcase/view-transition.ts`: `transitionName(part, id)` (a valid, unique `view-transition-name` for any slug, such as `transitionName("project", slug)`), `NAV_FORWARD`, `NAV_BACK`, `forwardTypes()` and `backTypes()` for `Link transitionTypes`, and `directionalClasses(allowed, { forward, back })`.
- `components/semantic/showcase/view-transition.tsx`: `useViewTransitionsAllowed()` (the edition's `data-motion` is on and the OS allows motion), `SharedTransition` (`name`, `share` class, one child that is a single box) for the morph, and `DirectionalTransition` (`forward`, `back` classes) as the content wrapper in each participating `page.tsx` (not a layout).

```tsx
// index
<ProjectList projects={projects} transitionTypes={forwardTypes()} renderExtra={(p) => (
  <SharedTransition name={transitionName("project", p.slug)} share={styles.morph}><img ... /></SharedTransition>
)} />
// detail
<SharedTransition name={transitionName("project", project.slug)} share={styles.morph}><img ... /></SharedTransition>
<Link href="/projects" transitionTypes={backTypes()}>All projects</Link>
```

Both components animate only during a transition (`default="none"`) and set every class to `none` with reduced motion or the motion switch off, so the page swaps instantly. Browsers without the View Transitions API swap pages as before. The edition owns the CSS (`::view-transition-group(.<class>)`), its duration and its reduced-motion rule. Name only real pairs; every named element is lifted out of the page snapshot.

## The edition contract (Playwright)

`e2e/support/edition-contract.ts` holds every edition to one standard, whatever its layout. Add `e2e/contract-<id>.spec.ts`:

```ts
import { editionContract } from "./support/edition-contract";

editionContract("press", {
  revealList: (page) => page.getByRole("button", { name: "List" }).click(),
});
```

The file name matters: `playwright.config.ts` runs `contract-*.spec.ts` in every edition's projects, and the helper skips all but its own edition's desktop project, except the sideways-scroll check, which also runs on its mobile project (it sets the viewports itself). It checks:

1. **List at T0.** With JavaScript off, each project's link (`/projects/<slug>`, with its name) is inside a list, table or grid in the server HTML (`listSelector`; an edition on `ProjectList` can pass `"[data-project-list]"`).
2. **Two actions.** On the index, after `revealList` if given (one action), each project has a link in the tab order (not inert, `aria-hidden` or `hidden`, tabindex not negative) that is visible when focused, and Enter on it (the second action) reaches the project.
3. **Landmark nav.** Links inside `nav` or `role="navigation"` cover every page the edition has (`editionPages(id)`: every `content/site.ts` page without `only`, plus its own); home may instead be the site name link in the banner.
4. **No sideways scroll** at 390 and 1440 px (desktop project) and at 390 px (mobile project, touch and device scale) on every edition page and the first project, and `window.innerWidth` equals the viewport width there (a layout wider than the viewport makes a mobile browser zoom out instead of scrolling).
5. **Axe** finds nothing serious or critical on home, the index and the first project, with reduced motion.

Options: `indexPath`, `projects` (the fallback content by default, which e2e builds use), `detailHref`, `revealList`, `listSelector`, `scrollPaths` and `axePaths`. `e2e/contract-drawing-set.spec.ts` is the example, passing on the Drawing Set as it stands.

Run one edition's contract with one worker, on its desktop project. On a shared machine, use a throwaway config that extends `playwright.config.ts` with your own `next start` on a free port, after a build:

```sh
bunx playwright test e2e/contract-press.spec.ts --project=desktop-press --workers=1
```
