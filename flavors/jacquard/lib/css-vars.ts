import type * as React from "react";

/**
 * Custom properties as an inline style. React's style type has no custom
 * properties, so they go through an index-signed object, which it accepts.
 */
export function cssVars(
  values: Record<`--${string}`, number | string>
): React.CSSProperties {
  return Object.fromEntries(Object.entries(values));
}
