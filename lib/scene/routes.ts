/**
 * Whether `route` is one of `table`'s own keys. The shared store holds any
 * edition's route as a plain string; each edition narrows it with its pose
 * table. Own keys only, so `constructor` or `toString` never pass.
 */
export function isRouteIn<R extends string>(
  table: Readonly<Record<R, unknown>>,
  route: string
): route is R {
  return Object.hasOwn(table, route);
}
