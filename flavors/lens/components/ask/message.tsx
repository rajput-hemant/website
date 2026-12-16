import * as React from "react";
import Link from "next/link";
import { cn } from "@/flavors/lens/lib/utils";

import type { MessageAuthor } from "@/lib/data/types";
import { formatTimestamp } from "@/lib/format";

import { MessageBody } from "./message-body";

/**
 * One message in a thread. A visitor's question sits in a hairline frame;
 * the author's reply is set beside it, along a rule in the beam.
 */
export function Message({
  by,
  name,
  body,
  createdAt,
  size = "reply",
  pending = false,
  href,
  actions,
}: {
  by: MessageAuthor;
  /** Who wrote it, as shown: the author's handle or the visitor's name. */
  name: string;
  body: string;
  createdAt: string;
  size?: "lead" | "reply";
  pending?: boolean;
  href?: string | undefined;
  actions?: React.ReactNode;
}) {
  const owner = by === "owner";
  const time = <time dateTime={createdAt}>{formatTimestamp(createdAt)}</time>;
  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex min-h-11 flex-wrap items-center gap-x-2.5 gap-y-1">
        {owner ? (
          <span aria-hidden className="micro text-beam">
            Reply
          </span>
        ) : null}
        <span className="text-sm font-medium">{name}</span>
        {pending ? (
          <span className="micro text-beam">Awaiting approval</span>
        ) : null}
        <span aria-hidden className="text-soft">
          /
        </span>
        {href ? (
          <Link
            href={href}
            className="micro underline decoration-transparent underline-offset-[0.28em] fine:hover:decoration-current"
          >
            {time}
          </Link>
        ) : (
          <span className="micro">{time}</span>
        )}
        {actions}
      </div>
      <div
        className={cn(
          "max-w-full px-4",
          size === "lead" ? "py-4 sm:px-5" : "py-3",
          pending
            ? "rounded-[10px] border border-dashed border-line-strong text-soft"
            : owner
              ? "border-l border-beam"
              : "sheet rounded-[10px]"
        )}
      >
        <MessageBody
          className={
            size === "lead" ? "text-lead leading-snug" : "leading-relaxed"
          }
        >
          {body}
        </MessageBody>
      </div>
      {pending ? (
        <p className="text-sm text-soft">
          Only you can see this until it&rsquo;s approved.
        </p>
      ) : null}
    </div>
  );
}
