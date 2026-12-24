"use client";

import * as React from "react";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import { cn, cssVars } from "@/flavors/kiln/lib/utils";
import {
  draftRise,
  POT_FOOT,
  POT_W,
  potByKey,
  sayCart,
  sayDraft,
  type WareEntry,
} from "@/flavors/kiln/lib/ware-cart";

import { askEntryHref, excerpt } from "@/lib/ask/format";
import { formatDate } from "@/lib/format";

export type WarePot = WareEntry & {
  label: string;
  path: string;
  lip: { y: number; rx: number };
  glaze: { thin: string; base: string; pool: string };
};

export type DraftPot = {
  path: string;
  lip: { y: number; rx: number };
  /** The top of the pot, lip and all. */
  top: number;
};

const repliesWord = (n: number) => (n === 1 ? "1 reply" : `${n} replies`);

/**
 * The ware cart: the leaf's entries as pots on a cart, and the visitor's
 * own pot on the wheel at its head, rising as their entry is written in
 * the book above (the composer's text, read from its input events; the
 * form itself is left alone). Each pot is a native radio, so the cart is
 * one tab stop, the arrows walk it and Home and End reach its ends; a tap
 * picks a pot. The reading beside it names the chosen entry, who wrote it
 * and when, whether the maker has answered (glazed) or not yet (bisque),
 * its opening words and the way to it; for the visitor's pot, the draft
 * against the form's limits. Nothing runs at rest: the wall rises by a CSS
 * transition, at once with motion off.
 */
export function WareCart({
  pots,
  draft,
  total,
  limits,
  maker,
}: {
  pots: WarePot[];
  draft: DraftPot;
  total: number;
  limits: { min: number; max: number };
  /** The maker's first name, from the site identity. */
  maker: string;
}) {
  const id = React.useId();
  const [picked, setPicked] = React.useState(0);
  const [length, setLength] = React.useState(0);
  const radios = React.useRef<(HTMLInputElement | null)[]>([]);
  const count = pots.length + 1;
  const pot = picked > 0 ? pots[picked - 1] : undefined;
  const rise = draftRise(length, limits.min, limits.max);
  const entries = pots;

  // The visitor's pot follows the entry being written in the book.
  React.useEffect(() => {
    const write = (e: Event) => {
      const field = e.target;
      if (!(field instanceof HTMLTextAreaElement)) return;
      if (!field.closest("#start")) return;
      setLength(field.value.trim().length);
    };
    document.addEventListener("input", write);
    return () => document.removeEventListener("input", write);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLFieldSetElement>) => {
    if (!(e.target instanceof HTMLInputElement)) return;
    const next = potByKey(e.key, count);
    if (next === null) return;
    e.preventDefault();
    setPicked(next);
    radios.current[next]?.focus();
  };

  return (
    <section aria-labelledby={`${id}-h`} data-print="hide" className="cart">
      <div className="min-w-0">
        <h2 id={`${id}-h`} className="label text-ink">
          The ware cart
        </h2>
        <p className="mt-1 max-w-[56ch] text-sm text-soft">
          Every entry on this leaf stands on the cart: bisque while it waits,
          glazed once {maker} has answered it. Yours is on the wheel.
        </p>
        <fieldset className="cart-shelf" onKeyDown={onKeyDown}>
          <legend className="sr-only">Pick a pot to read its entry</legend>
          <svg aria-hidden focusable="false" className="absolute size-0">
            <defs>
              <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
                <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.7" stopColor="#000" stopOpacity="0" />
                <stop offset="1" stopColor="#000" stopOpacity="0.3" />
              </linearGradient>
            </defs>
          </svg>
          <label className="cart-pot is-yours">
            <input
              ref={(el) => {
                radios.current[0] = el;
              }}
              type="radio"
              name={`${id}-pot`}
              value="yours"
              checked={picked === 0}
              onChange={() => setPicked(0)}
              className="sr-only"
            />
            <svg
              viewBox={`0 0 ${POT_W} 92`}
              aria-hidden
              focusable="false"
              className="cart-drawing"
            >
              <path
                d={`M 1 84 Q ${POT_W / 2} 96 ${POT_W - 1} 84 L ${POT_W - 4} 91 Q ${POT_W / 2} 100 4 91 Z`}
                className="cart-pan"
              />
              <ellipse
                cx={POT_W / 2}
                cy="84"
                rx="26"
                ry="4.5"
                className="cart-wheel"
              />
              <path
                d={`M ${POT_W / 2 - 15} ${POT_FOOT} C ${POT_W / 2 - 16} 70 ${POT_W / 2 + 16} 70 ${POT_W / 2 + 15} ${POT_FOOT} Z`}
                className="cart-lump"
                style={cssVars({ "--lump": String(rise >= 0.3 ? 0 : 1) })}
              />
              <defs>
                <clipPath id={`${id}-rise`}>
                  <rect
                    x="0"
                    y={(POT_FOOT - rise * (POT_FOOT - draft.top)).toFixed(2)}
                    width={POT_W}
                    height="92"
                    className="cart-rise"
                  />
                </clipPath>
              </defs>
              <g
                clipPath={`url(#${id}-rise)`}
                className="cart-wall"
                style={cssVars({ "--wall": rise > 0.25 ? "1" : "0" })}
              >
                <path d={draft.path} className="cart-wet" />
                <path
                  d={draft.path}
                  fill={`url(#${id}-shade)`}
                  className="cart-shade"
                />
                <ellipse
                  cx={POT_W / 2}
                  cy={draft.lip.y}
                  rx={draft.lip.rx}
                  ry={Math.max(1.5, draft.lip.rx * 0.22)}
                  className="cart-mouth"
                />
              </g>
            </svg>
            <span className="cart-no figures">Yours</span>
            <span className="sr-only">, on the wheel</span>
          </label>
          <div className="cart-frame">
            {pots.length === 0 ? (
              <p className="cart-empty hand">
                The cart is empty. The first entry could be yours.
              </p>
            ) : null}
            {pots.map((p, i) => (
              <label key={p.slug} className="cart-pot">
                <input
                  ref={(el) => {
                    radios.current[i + 1] = el;
                  }}
                  type="radio"
                  name={`${id}-pot`}
                  value={p.slug}
                  checked={picked === i + 1}
                  onChange={() => setPicked(i + 1)}
                  aria-label={`${p.label}, ${p.author}, ${p.answered ? "answered" : "waiting for an answer"}`}
                  className="sr-only"
                />
                <svg
                  viewBox={`0 0 ${POT_W} 92`}
                  aria-hidden
                  focusable="false"
                  className={cn(
                    "cart-drawing",
                    p.answered ? "is-glazed" : "is-bisque"
                  )}
                  style={cssVars({
                    "--g-thin": p.glaze.thin,
                    "--g-base": p.glaze.base,
                    "--g-pool": p.glaze.pool,
                  })}
                >
                  <defs>
                    <linearGradient
                      id={`${id}-g${i}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0" className="stop-thin" />
                      <stop offset="0.55" className="stop-base" />
                      <stop offset="0.78" className="stop-pool" />
                      <stop offset="0.78" className="stop-clay" />
                      <stop offset="1" className="stop-clay" />
                    </linearGradient>
                  </defs>
                  <ellipse
                    cx={POT_W / 2}
                    cy={POT_FOOT + 1}
                    rx="22"
                    ry="3"
                    className="cart-shadow"
                  />
                  <path
                    d={p.path}
                    className="cart-body"
                    fill={p.answered ? `url(#${id}-g${i})` : undefined}
                  />
                  <path
                    d={p.path}
                    fill={`url(#${id}-shade)`}
                    className="cart-shade"
                  />
                  <ellipse
                    cx={POT_W / 2}
                    cy={p.lip.y}
                    rx={p.lip.rx}
                    ry={Math.max(1.5, p.lip.rx * 0.22)}
                    className="cart-mouth"
                  />
                </svg>
                <span aria-hidden className="cart-no figures">
                  {String(p.number).padStart(3, "0")}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {entries.length > 0 ? (
          <p className="mt-3 text-sm text-soft">{sayCart(entries, total)}</p>
        ) : null}
      </div>
      <div aria-live="polite" className="cart-reading">
        {pot ? (
          <>
            <p className="font-display text-[clamp(1.75rem,1.4rem+1vw,2.25rem)] leading-none font-semibold">
              {pot.label}
            </p>
            <p className="mt-2 label">
              {pot.author} <span aria-hidden>·</span>{" "}
              <time dateTime={pot.at}>{formatDate(pot.at)}</time>
            </p>
            <p className="mt-3">
              <span className="hand text-soft">
                {pot.answered ? "Glazed, " : "Bisque, "}
              </span>
              {pot.answered
                ? `answered by ${maker}; ${repliesWord(pot.replies)} under it.`
                : pot.replies > 0
                  ? `${repliesWord(pot.replies)} under it, none yet from ${maker}.`
                  : `waiting for ${maker}'s answer.`}
            </p>
            <blockquote className="mt-3 max-w-[48ch] text-soft">
              &ldquo;{excerpt(pot.body, 140)}&rdquo;
            </blockquote>
            <p className="mt-3 text-sm">
              <a href={askEntryHref(pot.slug)} className={linkClass}>
                Read the entry
              </a>
            </p>
          </>
        ) : (
          <>
            <p className="font-display text-[clamp(1.75rem,1.4rem+1vw,2.25rem)] leading-none font-semibold">
              Yours, on the wheel
            </p>
            <p className="mt-3 figures">
              {sayDraft(length, limits.min, limits.max)}
            </p>
            <p className="mt-2 max-w-[48ch] text-soft">
              Sent, it is read by hand before it joins the cart, and it is
              glazed once {maker} answers it.
            </p>
            <p className="mt-3 text-sm">
              <a href="#start" className={linkClass}>
                Write in the book
              </a>
            </p>
          </>
        )}
      </div>
    </section>
  );
}
