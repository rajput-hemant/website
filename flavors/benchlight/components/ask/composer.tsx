"use client";

import * as React from "react";
import { PadGauge } from "@/flavors/benchlight/components/ask/pad-gauge";
import { Button } from "@/flavors/benchlight/components/ui/button";
import { Kbd } from "@/flavors/benchlight/components/ui/kbd";
import { counterLine, letterLoad } from "@/flavors/benchlight/lib/letter-load";
import {
  lineReading,
  loadOf,
  loadReading,
  type Line,
  type Load,
} from "@/flavors/benchlight/lib/panel";
import { voices } from "@/flavors/benchlight/lib/sound/voices";
import { cn } from "@/flavors/benchlight/lib/utils";
import { ArrowUp, CircleAlert, LoaderCircle } from "lucide-react";

import type { PostStatus } from "@/lib/ask/client";
import { askFieldLimits } from "@/lib/ask/fields";
import { emit } from "@/lib/scene/store";
import { playVoice } from "@/lib/sound";
import {
  bodyMax,
  bodyMin,
  describedBy,
  useAskComposer,
  useIsApple,
} from "@/components/semantic/ask/use-composer";

const lineOff = (): Line => "off";
const loadLamp: Record<Load, "off" | "amber" | "on"> = {
  empty: "off",
  short: "amber",
  ready: "on",
  over: "amber",
};

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string | undefined;
}) {
  if (!message) return null;
  return (
    <p id={id} className="flex items-start gap-2 text-sm text-danger">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  );
}

/**
 * The note slip: new questions and replies. Visitors' messages wait for
 * approval and echo for the sender; the author's publish at once.
 */
export function Composer({
  handle,
  slug,
  label,
  hideLabel = false,
  placeholder,
  collapsible = false,
  expandedPlaceholder = placeholder,
  autoFocus = false,
  onSent,
  onCancel,
  className,
}: {
  /** The author's name as the site shows it (not the handle), passed in so this client file never imports site config. */
  handle: string;
  slug?: string;
  label: string;
  hideLabel?: boolean;
  placeholder: string;
  collapsible?: boolean;
  expandedPlaceholder?: string;
  autoFocus?: boolean;
  onSent?: (status: PostStatus) => void;
  onCancel?: (() => void) | undefined;
  className?: string;
}) {
  const apple = useIsApple();
  // The pad folds a moment after the tap that sent it, too late to count
  // as the reader's doing: the folded pad and the receipt under it keep
  // the open pad's height until the pad is next opened, so nothing under
  // it jumps up when the answer lands.
  const [hold, setHold] = React.useState<number | null>(null);
  const padRef = React.useRef<HTMLDivElement>(null);
  const {
    body,
    bodyError,
    clearFieldError,
    errorRef,
    expanded,
    formRef,
    handleBlur,
    handleBodyChange,
    handleKeyDown,
    handleSubmit,
    ids,
    isReply,
    isSending,
    justFiled,
    nameError,
    nameRef,
    owner,
    setExpanded,
    status,
    summary,
    textareaRef,
  } = useAskComposer({
    slug,
    collapsible,
    autoFocus,
    onSent: (sent) => {
      // Still the open pad: the fold lands with this render.
      const open = padRef.current?.offsetHeight;
      if (collapsible && open) setHold(open);
      emit({ type: "ask:sent" });
      if (!slug) counterLine.set(sent === "pending" ? "held" : "up");
      // A rare confirmation, so it plays on touch too: the shutter closing on a frame.
      if (document.documentElement.dataset.sound === "on") {
        playVoice(voices.hang);
      }
      onSent?.(sent);
    },
    onCancel,
  });

  const line = React.useSyncExternalStore(
    counterLine.subscribe,
    counterLine.get,
    lineOff
  );
  const throwing = !isReply && line === "sending";
  const held = !isReply && (line === "held" || line === "up");

  // The new letter's length reaches the counter's test panel; a reply's does not.
  React.useEffect(() => {
    if (isReply) return;
    letterLoad.set(body.length);
  }, [body, isReply]);
  React.useEffect(
    () => () => {
      if (!isReply) letterLoad.set(0);
    },
    [isReply]
  );
  // Send throws the counter's line; a failed send drops it again, and a
  // new letter begun after one went puts it back to off.
  React.useEffect(() => {
    if (isReply) return;
    if (isSending) counterLine.set("sending");
    else if (counterLine.get() === "sending") counterLine.set("off");
  }, [isSending, isReply]);
  React.useEffect(() => {
    if (isReply || body.length === 0) return;
    const now = counterLine.get();
    if (now === "held" || now === "up") counterLine.set("off");
  }, [body.length, isReply]);

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onBlur={handleBlur}
      noValidate
      aria-busy={isSending}
      className={cn("relative min-w-0", className)}
    >
      <fieldset disabled={isSending} className="grid min-w-0 gap-3">
        <label
          htmlFor={ids.body}
          className={
            hideLabel || collapsible
              ? "sr-only"
              : "text-[1.375rem] font-medium tracking-[-0.03em]"
          }
        >
          {label}
        </label>
        <div style={hold ? { minHeight: hold } : undefined}>
          <div
            ref={padRef}
            onClick={() => {
              if (!expanded) textareaRef.current?.focus();
            }}
            className={cn(
              "bg-raise shadow-[inset_0_0_0_1px_var(--color-line)] transition-[shadow,translate,opacity] duration-(--duration-ui) ease-out",
              !expanded && "cursor-text",
              "has-[textarea:focus-visible]:shadow-[inset_0_0_0_2px_var(--color-focus)] fine:hover:shadow-[inset_0_0_0_1px_var(--color-ink)]",
              bodyError && "shadow-[inset_0_0_0_2px_var(--color-danger)]",
              owner && "shadow-[inset_3px_0_0_var(--color-accent)]",
              justFiled && "motion:translate-y-1 motion:opacity-80"
            )}
          >
            <textarea
              ref={textareaRef}
              id={ids.body}
              name="body"
              rows={expanded ? (isReply ? 2 : 3) : 1}
              required
              maxLength={bodyMax}
              value={body}
              onChange={handleBodyChange}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                setHold(null);
                setExpanded(true);
              }}
              placeholder={expanded ? expandedPlaceholder : placeholder}
              aria-invalid={bodyError ? true : undefined}
              aria-describedby={describedBy(
                ids.bodyHint,
                bodyError && ids.bodyError
              )}
              className={cn(
                "block [field-sizing:content] max-h-80 w-full resize-none bg-transparent px-4 text-ink placeholder:text-soft focus-visible:outline-none",
                expanded ? "min-h-24 pt-3 pb-1 text-lead" : "min-h-12 py-3"
              )}
            />
            <p id={ids.bodyHint} className="sr-only">
              Between {bodyMin} and {bodyMax} characters. Press Control or
              Command with Enter to send.{" "}
              {owner
                ? "Your message is published immediately."
                : "Messages appear after they are approved."}
            </p>
            <div
              hidden={!expanded}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2 pt-1 pb-2 sm:pl-4"
            >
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
                    onChange={() => clearFieldError("name")}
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
                {body.length > 0 ? (
                  <span
                    aria-hidden
                    className={cn(
                      "bn-pad-count label tabular-nums",
                      body.length >= bodyMax * 0.9 && "text-danger!"
                    )}
                  >
                    {/* Under 64rem the test panel is out of view while typing:
                      its meter docks here, small, beside the count. It reads
                      the load as the letter is written and the line once
                      Send throws it. */}
                    {isReply ? null : (
                      <PadGauge
                        job={throwing ? "line" : "load"}
                        reading={
                          throwing
                            ? lineReading.sending
                            : loadReading(body.length, bodyMax)
                        }
                        lamp={
                          throwing
                            ? "on"
                            : loadLamp[loadOf(body.length, bodyMin, bodyMax)]
                        }
                      />
                    )}
                    <span>
                      {body.length}
                      <span className="bn-pad-max">/{bodyMax}</span>
                    </span>
                  </span>
                ) : null}
                <span
                  className="hidden items-center gap-1 fine:flex"
                  aria-hidden
                >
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
            </div>
          </div>
          {/* Always rendered: a live region added together with its text is often not announced. */}
          <div aria-live="polite" className="text-sm">
            {summary ? (
              <p
                ref={errorRef}
                tabIndex={-1}
                className="mt-3 flex items-start gap-2 text-danger outline-none"
              >
                <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                {summary}
              </p>
            ) : null}
            {status.kind === "sent" ? (
              <p className="bn-pad-sent mt-3 text-soft">
                {/* The pad's meter after the pad folds, under 64rem: it comes up
                    from the throw and drops to where the line holds. */}
                {held ? (
                  <span aria-hidden className="bn-pad-line">
                    <PadGauge
                      job="line"
                      reading={lineReading[line]}
                      lamp={line === "held" ? "amber" : "on"}
                      swing
                    />
                    <span className="label">
                      {line === "held" ? "Line held" : "Line up"}
                    </span>
                  </span>
                ) : null}
                <span>
                  {status.status === "published"
                    ? "Published."
                    : isReply
                      ? "Reply received. It will appear for everyone once it's approved."
                      : "Question received. It goes in a panel once it's approved."}
                </span>
              </p>
            ) : null}
          </div>
        </div>
        {/* Hidden from people; anything typed here marks the request as automated. */}
        <div
          aria-hidden
          className="absolute -left-[9999px] size-px overflow-hidden"
        >
          <label htmlFor={ids.website}>Website</label>
          <input
            id={ids.website}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </div>
        <FieldError id={ids.bodyError} message={bodyError} />
        <FieldError id={ids.nameError} message={nameError} />
        <p className="label">
          Every note is read by hand. Nothing is public until it&rsquo;s
          approved.
        </p>
      </fieldset>
    </form>
  );
}
