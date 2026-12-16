"use client";

import { voices } from "@/flavors/broadside/lib/sound/voices";
import { cn } from "@/flavors/broadside/lib/utils";
import { CircleAlert } from "lucide-react";

import type { PostStatus } from "@/lib/ask/client";
import { emit } from "@/lib/scene/store";
import { isSoundOn, playVoice } from "@/lib/sound";
import {
  bodyMax,
  bodyMin,
  describedBy,
  useAskComposer,
} from "@/components/semantic/ask/use-composer";

import { ComposerActions } from "./composer-actions";
import { FieldError } from "./field-error";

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
  note = true,
  className,
}: {
  /** The author's handle, passed in so this client file never imports site config. */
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
  /** The moderation note under a visitor's slip; off where the page already says it. */
  note?: boolean;
  className?: string;
}) {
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
      emit({ type: "ask:sent" });
      // A rare confirmation, so it plays on touch too: the sheet folded and laid down.
      if (isSoundOn()) playVoice(voices.fold);
      onSent?.(sent);
    },
    onCancel,
  });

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
        <div
          onClick={() => {
            if (!expanded) textareaRef.current?.focus();
          }}
          className={cn(
            "rounded-[3px] bg-raise shadow-[inset_0_0_0_1px_var(--color-line)] transition-[box-shadow,translate,opacity] duration-(--duration-ui) ease-out",
            !expanded && "cursor-text",
            "has-[textarea:focus-visible]:shadow-[inset_0_0_0_2px_var(--color-focus)] fine:hover:shadow-[inset_0_0_0_1px_var(--color-ink)]",
            // The author's slip keeps its hairline and gains a lime edge.
            owner &&
              "shadow-[inset_3px_0_0_var(--color-signal),inset_0_0_0_1px_var(--color-line)]",
            bodyError && "shadow-[inset_0_0_0_2px_var(--color-danger)]",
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
            onFocus={() => setExpanded(true)}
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
            Between {bodyMin} and {bodyMax} characters. Press Control or Command
            with Enter to send.{" "}
            {owner
              ? "Your message is published immediately."
              : "Messages appear after they are approved."}
          </p>
          <div
            hidden={!expanded}
            className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2 pt-1 pb-2 sm:pl-4"
          >
            <ComposerActions
              owner={owner}
              handle={handle}
              length={body.length}
              isReply={isReply}
              isSending={isSending}
              ids={ids}
              nameRef={nameRef}
              nameError={nameError}
              onNameChange={() => clearFieldError("name")}
              onCancel={onCancel}
            />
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
        {owner || !note ? null : (
          <p className="meta">
            Every note is read by hand. Nothing is public until it&rsquo;s
            approved.
          </p>
        )}
      </fieldset>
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
          <p className="mt-3 text-soft">
            {status.status === "published"
              ? "Published."
              : isReply
                ? "Reply received. It will appear for everyone once it's approved."
                : "Question received. It goes in a plate once it's approved."}
          </p>
        ) : null}
      </div>
    </form>
  );
}
