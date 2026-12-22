/** A `matchMedia` stand-in for jsdom (which has none): `matches(query)` decides each answer. */
export function fakeMatchMedia(
  matches: (query: string) => boolean
): typeof window.matchMedia {
  return (query: string) => ({
    matches: matches(query),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}
