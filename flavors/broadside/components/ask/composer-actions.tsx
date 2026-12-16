"use client";

import * as React from "react";
import { Button } from "@/flavors/broadside/components/ui/button";
import { Kbd } from "@/flavors/broadside/components/ui/kbd";
import { cn } from "@/flavors/broadside/lib/utils";
import { ArrowUp, LoaderCircle } from "lucide-react";

import { askFieldLimits } from "@/lib/ask/fields";
import {
  bodyMax,
  describedBy,
  useIsApple,
} from "@/components/semantic/ask/use-composer";

/**
 * The foot of an open slip: who it is from (the author's handle, or an
 * optional name for a visitor), the count, the shortcut and the send.
 */
export function ComposerActions({
  owner,
  handle,
  length,
  isReply,
  isSending,
  ids,
  nameRef,
  nameError,
  onNameChange,
  onCancel,
}: {
  owner: boolean;
  handle: string;
  /** Characters in the body so far. */
  length: number;
  isReply: boolean;
  isSending: boolean;
  ids: { name: string; nameHint: string; nameError: string };
  nameRef: React.RefObject<HTMLInputElement | null>;
  nameError: string | undefined;
  onNameChange: () => void;
  onCancel?: (() => void) | undefined;
}) {
  const apple = useIsApple();
  return (
    <>
      {owner ? (
        <p className="min-w-0 flex-1 pl-2 text-sm text-soft sm:pl-0">
          Replying as <b className="font-medium text-ink">{handle}</b>,
          published at once
        </p>
      ) : (
        <div className="min-w-0 flex-1 basis-40">
          <label htmlFor={ids.name} className="sr-only">
            Your name (optional)
          </label>
          <input
            ref={nameRef}
            id={ids.name}
            name="name"
            type="text"
            autoComplete="name"
            maxLength={askFieldLimits.name.max}
            placeholder="Your name (optional)"
            onChange={onNameChange}
            aria-invalid={nameError ? true : undefined}
            aria-describedby={describedBy(
              ids.nameHint,
              nameError && ids.nameError
            )}
            className="h-11 w-full min-w-0 bg-transparent px-2 text-sm text-ink placeholder:text-soft focus-visible:outline-offset-0 sm:-ml-2"
          />
          <p id={ids.nameHint} className="sr-only">
            Shown with your message. Leave it empty to stay anonymous.
          </p>
        </div>
      )}
      <div className="ml-auto flex items-center gap-3">
        {length > 0 ? (
          <span
            aria-hidden
            className={cn(
              "meta tabular-nums",
              length >= bodyMax * 0.9 && "text-danger!"
            )}
          >
            {length}/{bodyMax}
          </span>
        ) : null}
        <span className="hidden items-center gap-1 fine:flex" aria-hidden>
          <Kbd>{apple ? "⌘" : "Ctrl"}</Kbd>
          <Kbd>Enter</Kbd>
        </span>
        {onCancel ? (
          <Button variant="quiet" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" size="sm" className="min-w-28">
          {isSending ? (
            <>
              <LoaderCircle aria-hidden className="animate-spin" />
              Sending
            </>
          ) : (
            <>
              {isReply ? "Reply" : "Send"}
              <ArrowUp aria-hidden strokeWidth={2} />
            </>
          )}
        </Button>
      </div>
    </>
  );
}
