import type { Locator } from "@playwright/test";

/** The locator's bounding box; fails the test when it has none (not rendered). */
export async function boxOf(locator: Locator, name = "element") {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`${name} has no bounding box`);
  return box;
}
