"use client";

import type * as React from "react";

/**
 * A link to the composer that puts the caret in it: the textarea of the
 * `#start` slip gets focus (and so scrolls into view). Without script it is
 * a plain jump to the slip.
 */
export function OpenChannel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href="#start"
      className={className}
      onClick={(e) => {
        const field =
          document.querySelector<HTMLTextAreaElement>("#start textarea");
        if (!field) return;
        e.preventDefault();
        field.focus();
      }}
    >
      {children}
    </a>
  );
}
