/**
 * Resolves once the browser is idle (at most `timeout` ms on), and at once
 * on the server. The drawn plates load their code behind it: the server has
 * already drawn them into the page, so until it arrives they are only
 * pictures, and nothing in a route's first load is spent on them.
 */
export function afterIdle(timeout = 1200): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve();
    } else if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => resolve(), { timeout });
    } else {
      setTimeout(resolve, 200);
    }
  });
}
