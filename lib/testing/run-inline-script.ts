import { runInThisContext } from "node:vm";

/**
 * Runs an inline `<script>` source the way the browser does: as a classic
 * script in the page's global scope. Under Vitest's jsdom environment that
 * global carries `document`, `localStorage` and any stubbed `matchMedia`, so a
 * test can run the exact string a layout ships and then read the DOM.
 */
export function runInlineScript(source: string): void {
  runInThisContext(source, { filename: "inline-script.js" });
}
