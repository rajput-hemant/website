# Broadside edition

Status: NOT live-verified with chrome-devtools-axi. Checked only with local Playwright and headless Chromium (software WebGL) on a production build: shared edition e2e specs at desktop 1440 and Pixel 7, axe in both themes, screenshots at 1440 and 390 in both themes, frame sequences for the plate swap, scroll curl, kinetic type, page wipe and cursor disc. NOT exercised: a real GPU, a real touch device, the sound voices by ear. Open problems and gaps: [verification ledger](../../../../docs/verification/verification-issues.md) (shared entries apply to every edition).

Broadside (registry id `broadside`, prefs key `hr.bs.prefs`) is one of the live editions: the same content and routes as every other edition, set as one oversized printed sheet with kinetic type and a bent paper sheet in 3D. Spec: `docs/flavors/broadside.md`.

## Sub-features

- `broadside-entry` reaches the edition from the picker, the `hr_flavor` cookie and `?flavor=broadside`.
- `broadside-routes` renders every public route with one visible h1, plus the edition's own 404 (a misprint).
- `broadside-theme` flips bone and ink through the header toggle (desktop and phone) and Customize, and keeps the choice across a reload under `hr.bs.prefs`.
- `broadside-customize` opens the settings surface: Customize group "Stock", dark option "Ink".
- `broadside-command` opens the command menu from the keyboard (desktop) and from its Search button.
- `broadside-scene` shows the poster first, the live sheet when the tier allows, and the poster again with scene off. The sheet swaps its plate when a project row is hovered or focused, curls with scroll velocity and leans toward a fine pointer.
- `broadside-type` widens the hero name and page titles under a fine pointer (letters are `aria-hidden`, the plain text is in a visually hidden copy) and on scroll through CSS scroll timelines.
- `broadside-identity` names the profile everywhere it appears (see [identity-profile.md](identity-profile.md)).
- `broadside-motion-a11y` honors reduced motion, keyboard operation and focus order (see [motion-and-a11y.md](motion-and-a11y.md)).

## How to get to it (user POV)

- Open `/flavors`, choose the card named `Broadside`; the site then serves it at `/`.
- Visit any path with the cookie `hr_flavor=broadside` set.
- Add `?flavor=broadside` to any URL; the proxy sets the cookie and redirects to the clean URL.

## Recipes

Run each at desktop 1440x900 and the Pixel 7 profile, with only the cookie `hr_flavor=broadside` set.

- **Entry.** The URL becomes `/`, the page has exactly one visible `h1`, the cookie equals `broadside`. Evidence: screenshot, cookie list.
- **Routes.** Visit `/`, `/work`, `/projects`, `/projects/<slug>`, `/now`, `/resume`, `/ask`, `/lab`, `/lab/signature-field`, `/owner`. Each answers 200 with one visible `h1`. `/about` is served by this edition; `/changelog` redirects permanently to `/now#log`. Evidence: status and h1 per route, console log (the only expected message is the `THREE.Clock` deprecation warning).
- **Theme.** Press the header toggle (named "Print on ink stock (dark theme)" from light, "Print on bone stock (light theme)" from dark). `html[data-theme]` flips and survives a reload. Evidence: attribute before and after, stored prefs JSON.
- **Plate swap.** On `/`, scroll to Selected work and hover a project row. The sheet prints that project's plate with a ruffle and the row number fills lime. Moving away restores the cover plate. Evidence: screenshots of the sheet before and after.
- **Zero idle frames.** With the pointer still and nothing scrolling, count WebGL `drawElements` calls over 3 seconds: expect 0. A pointer move then settles back to 0. Evidence: the counts.
- **Page wipe.** Click a nav link: the old page lifts and dims, the new one is revealed from the foot. The header, frame and sheet stay put. With motion off it is a short fade.
- **Cursor.** On a fine pointer, a small difference dot follows the pointer. Over a link or control it grows into a lime disc whose label says what a click does (`data-cursor`). Touch shows no cursor.
- **Reduced motion.** Emulate `prefers-reduced-motion: reduce`, reload: `html[data-motion]` is `off`, letters stay at rest width, the poster is shown instead of the live sheet, the scroll rail is hidden.
- **Print.** Print `/resume`: pure black on white, header, footer, crop marks and sheet hidden.

## Gotchas

- Full-page screenshots break the fixed canvas: capture the viewport at scroll positions instead.
- Without a GPU the 3D proves only that the software path draws; say so.
- Without Sanity the visitor counter hides itself on purpose.
