import type * as React from "react";
import { cn } from "@/flavors/calibre/lib/utils";

/**
 * An inner page's head, set as a line on the dial: the kicker (with the
 * page's hour, when it has one), a large Bodoni title on the left, and the
 * lede and its figures on the right, over one hairline. No case, no scene:
 * each page's own figure follows it.
 */
export function PageHead({
  hour,
  kicker,
  title,
  lede,
  meta,
  className,
}: {
  hour?: string | undefined;
  kicker: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  meta?: readonly { label: string; value: React.ReactNode }[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid items-end gap-x-14 gap-y-6 border-b border-line pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]",
        className
      )}
    >
      <div className="min-w-0">
        <p className="spec">
          {hour ? (
            <>
              <span className="font-display-italic text-base tracking-normal normal-case">
                {hour}
              </span>{" "}
              ·{" "}
            </>
          ) : null}
          {kicker}
        </p>
        <h1 className="mt-4 font-display text-[clamp(2.75rem,1.8rem+4.4vw,7rem)] leading-[0.92] text-balance">
          {title}
        </h1>
      </div>
      {lede || (meta && meta.length > 0) ? (
        <div>
          {lede ? <div className="text-lead text-soft">{lede}</div> : null}
          {meta && meta.length > 0 ? (
            <dl
              className="mt-6 grid gap-4 border-t border-line pt-4"
              style={{
                gridTemplateColumns: `repeat(${Math.min(3, meta.length)}, minmax(0, 1fr))`,
              }}
            >
              {meta.map((item) => (
                <div key={item.label} className="min-w-0">
                  <dt className="spec">{item.label}</dt>
                  <dd className="mt-1 font-medium tabular-nums">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
