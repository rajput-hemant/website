"use client";

import * as React from "react";
import { cn } from "@/flavors/mission/lib/utils";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

export type Stage = { id: string; code: string; name: string };

/**
 * The flight sequence's rail: the stages as the page's own navigation, each
 * with a lamp (ahead, in progress in red, or done), and a fuel line beside
 * them that fills as the page is read. A stage is done once the reader has
 * read past it or answered its go/no-go poll; answering GO also carries the
 * reader to the next stage. On a phone the rail folds to a strip pinned
 * under the header: the stage in progress and the line.
 */
export function SequenceRail({
  stages,
  head,
  foot,
  className,
}: {
  stages: Stage[];
  head?: React.ReactNode;
  foot?: React.ReactNode;
  className?: string;
}) {
  const ids = React.useMemo(() => stages.map((s) => s.id), [stages]);
  const { index, overall } = useSectionProgress(ids, { line: 0.4 });
  const [go, setGo] = React.useState<ReadonlySet<string>>(() => new Set());

  // The polls are plain checkboxes in each stage; GO moves on to the next.
  React.useEffect(() => {
    const change = (e: Event) => {
      const box = e.target;
      if (!(box instanceof HTMLInputElement) || !box.dataset.go) return;
      const id = box.dataset.go;
      const checked = box.checked;
      setGo((prev) => {
        const next = new Set(prev);
        if (checked) next.add(id);
        else next.delete(id);
        return next;
      });
      if (!checked) return;
      const at = ids.indexOf(id);
      const target = ids[at + 1];
      const el = target ? document.getElementById(target) : null;
      if (!el) return;
      const motion =
        document.documentElement.dataset.motion !== "off" &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: motion ? "smooth" : "auto" });
      el.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    };
    document.addEventListener("change", change);
    return () => document.removeEventListener("change", change);
  }, [ids]);

  const fill = Math.max(overall, go.size / Math.max(1, stages.length - 1));
  const current = stages[Math.max(0, index)];

  return (
    <aside
      aria-label="Mission rail"
      data-deep={index >= 1 ? "" : undefined}
      className={cn("seq-rail", className)}
    >
      <div className="seq-rail-inner">
        {head ? <div className="seq-head max-lg:hidden">{head}</div> : null}
        <nav aria-label="Flight sequence" className="seq-nav">
          <svg
            aria-hidden
            className="seq-fuel"
            preserveAspectRatio="none"
            viewBox="0 0 24 100"
          >
            <path d="M12 0V100" pathLength={1} className="seq-fuel-bed" />
            <path
              d="M12 0V100"
              pathLength={1}
              className="seq-fuel-fill"
              style={{ strokeDasharray: `${fill} 1` }}
            />
          </svg>
          <ol>
            {stages.map((stage, i) => {
              const state =
                go.has(stage.id) || i < index
                  ? "done"
                  : i === index
                    ? "on"
                    : "ahead";
              return (
                <li key={stage.id} data-state={state}>
                  <a
                    href={`#${stage.id}`}
                    aria-current={i === index ? "step" : undefined}
                  >
                    <i aria-hidden />
                    <b>{stage.code}</b>
                    <span>{stage.name}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
        <p aria-hidden className="seq-strip lg:hidden">
          <b>{current?.code}</b> {current?.name}
          <span style={{ transform: `scaleX(${fill})` }} />
        </p>
        {foot ? <div className="seq-foot">{foot}</div> : null}
      </div>
    </aside>
  );
}
