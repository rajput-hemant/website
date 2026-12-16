"use client";

import * as React from "react";
import Link from "next/link";
import { Button, buttonClass } from "@/flavors/device/components/ui/button";
import { CircleAlert, LoaderCircle } from "lucide-react";

import { useOwnerSignIn } from "@/components/semantic/ask/use-owner-sign-in";

/**
 * Service mode: the author's sign-in for the support log, or sign-out when
 * already signed in. The passphrase field has no `name`, so a submit before
 * hydration can never put it in a URL; the shared hook reads it by ref.
 */
export function OwnerSignIn() {
  const id = React.useId();
  const {
    busy,
    clearError,
    error,
    handleSignIn,
    handleSignOut,
    inputRef,
    owner,
    ready,
  } = useOwnerSignIn();

  if (ready && owner) {
    return (
      <div className="module max-w-xl rounded-[10px] p-6">
        <p className="flex items-center gap-2.5 text-lead font-medium">
          <span aria-hidden className="led" data-on="" />
          Service mode on
        </p>
        <p className="mt-3 text-soft">
          Your replies on the{" "}
          <Link href="/ask" className="font-medium text-ink underline">
            support log
          </Link>{" "}
          publish at once, and the moderation queue sits above the tickets.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/ask" className={buttonClass()}>
            Open the support log
          </Link>
          <Button
            variant="outline"
            onClick={() => void handleSignOut()}
            disabled={busy}
          >
            {busy ? (
              <LoaderCircle aria-hidden className="animate-spin" />
            ) : null}
            Sign out
          </Button>
        </div>
        <div aria-live="polite">
          {error ? <p className="mt-4 text-sm text-danger">{error}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void handleSignIn(event)}
      noValidate
      aria-busy={busy}
      className="grid max-w-sm gap-5"
    >
      <fieldset disabled={busy} className="grid min-w-0 gap-2">
        <label htmlFor={`${id}-passphrase`} className="font-medium">
          Passphrase
        </label>
        <input
          ref={inputRef}
          id={`${id}-passphrase`}
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={clearError}
          className="block h-12 w-full rounded-[6px] bg-raise px-3 font-mono text-base shadow-[inset_0_0_0_1px_var(--color-line-strong)] focus-visible:outline-offset-1 aria-invalid:shadow-[inset_0_0_0_2px_var(--color-danger)]"
        />
        <div aria-live="polite">
          {error ? (
            <p
              id={`${id}-error`}
              className="flex items-start gap-2 pt-1 text-sm text-danger"
            >
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          ) : null}
        </div>
      </fieldset>
      <div>
        <Button type="submit" className="min-w-32" disabled={busy}>
          {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : null}
          Sign in
        </Button>
      </div>
    </form>
  );
}
