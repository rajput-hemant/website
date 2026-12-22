/**
 * One 3D part mounts at a time. Each job loads a part's chunk, warms its
 * shaders and draws it, across several idle tasks; the next job starts only
 * once the last one has settled and the browser is idle again. So a page with
 * the knob and three instruments never puts all four first mounts (and their
 * shader compiles) into one long main-thread task. Lower `priority` runs
 * first: the knob, the page's signature control, is 0.
 */
type Job = { run: () => Promise<unknown>; priority: number; order: number };

const jobs: Job[] = [];
let running = false;
let order = 0;

function nextIdle(): Promise<void> {
  return new Promise((resolve) => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => resolve(), { timeout: 1200 });
    } else globalThis.setTimeout(resolve, 60);
  });
}

async function drain() {
  running = true;
  while (jobs.length > 0) {
    await nextIdle();
    jobs.sort((a, b) => a.priority - b.priority || a.order - b.order);
    const job = jobs.shift();
    if (!job) break;
    // A failed chunk or compile leaves that part on its poster; the queue goes on.
    await job.run().catch(() => {});
  }
  running = false;
}

/** Queue `run` (it should bail early once its host is gone). */
export function queueMount(run: () => Promise<unknown>, priority = 1): void {
  jobs.push({ run, priority, order: order++ });
  if (!running) void drain();
}
