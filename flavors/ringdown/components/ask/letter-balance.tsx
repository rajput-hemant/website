"use client";

import * as React from "react";
import Link from "next/link";
import { SoundKey } from "@/flavors/ringdown/components/sound/sound-key";
import {
  balanceAngle,
  DIVISIONS,
  panDrop,
  RING_SECONDS,
  ringKeys,
  STOP_DEG,
  wordsIn,
  wordsText,
} from "@/flavors/ringdown/lib/harmonograph/balance";
import { hear } from "@/flavors/ringdown/lib/sound/ring";
import { cn } from "@/flavors/ringdown/lib/utils";

import { onSceneEvent } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

export type BalanceLetter = {
  slug: string;
  /** "Letter 014". */
  label: string;
  /** Its words with its answers'. */
  words: number;
  answers: number;
};

// The drawing, in its own units: the pivot, the quadrant and the pan.
const W = 390;
const H = 330;
const PX = 176;
const PY = 118;
const R = 124;
const BOB_AT = 78;
const PAN_Y = 44;
const ARM = 22;
/** How far a tap on the glass knocks the pendulum, degrees. */
const KNOCK = 6;
const f = (n: number) => n.toFixed(1);

/** A point on the quadrant, `deg` from plumb toward the right. */
const on = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: PX + Math.sin(a) * r, y: PY + Math.cos(a) * r };
};

/** The composer's letter, as it stands. */
const draftWords = () => {
  const el = document.querySelector("#start textarea");
  return el instanceof HTMLTextAreaElement ? wordsIn(el.value) : 0;
};

/**
 * The letter book's pendulum balance: put a letter on the pan (choose it:
 * click, tap, arrows, Home and End; one stop in the tab order) and the
 * weighted pendulum swings up the quadrant and rings down to the letter's
 * weight in words, its answers with it. "Your letter" weighs the one being
 * written in the composer, and follows it as it grows; writing puts it on
 * the pan, and sending takes it off again. A tap on the glass
 * knocks the pendulum and it rings back to its reading. The swing is a Web
 * Animation that ends; with motion off the needle stands at once. Nothing
 * is dragged, so a swipe over it always scrolls.
 */
export function LetterBalance({
  letters,
  className,
}: {
  letters: readonly BalanceLetter[];
  className?: string;
}) {
  const motion = useMotionOn();
  const motionRef = React.useRef(motion);
  React.useEffect(() => {
    motionRef.current = motion;
  }, [motion]);
  // The pans: every letter on this page of the book, then the reader's own.
  const own = letters.length;
  const [at, setAt] = React.useState(0);
  const [draft, setDraft] = React.useState(0);
  const needleRef = React.useRef<SVGGElement>(null);
  const panRef = React.useRef<SVGGElement>(null);
  const radioRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const words = at === own ? draft : (letters[at]?.words ?? 0);
  const angle = balanceAngle(words);
  const angleRef = React.useRef(angle);

  /** Rings the pendulum from `from` degrees down to `to`. */
  const ring = React.useCallback((from: number, to: number) => {
    const needle = needleRef.current;
    const pan = panRef.current;
    [needle, pan].forEach((el) =>
      el?.getAnimations().forEach((a) => a.cancel())
    );
    if (!motionRef.current || !needle || !pan) return;
    // With sound on, the pivot ticks as the pendulum turns at each end.
    hear((m) => m.ringBalance(from, to));
    const keys = ringKeys(from, to);
    const timing = { duration: RING_SECONDS * 1000, easing: "linear" };
    needle.animate(
      keys.map((k) => ({
        offset: k.offset,
        transform: `rotate(${-k.deg}deg)`,
      })),
      timing
    );
    pan.animate(
      keys.map((k) => ({
        offset: k.offset,
        transform: `translateY(${f(panDrop(k.deg, ARM))}px)`,
      })),
      timing
    );
  }, []);

  const choose = (i: number) => {
    const next = (i + own + 1) % (own + 1);
    const nextWords = next === own ? draftWords() : (letters[next]?.words ?? 0);
    if (next === own) setDraft(nextWords);
    setAt(next);
    ring(angleRef.current, balanceAngle(nextWords));
    angleRef.current = balanceAngle(nextWords);
  };

  // Writing puts the reader's own letter on the pan (one of the book's may
  // be there), and while it is there the pan follows the composer.
  const onDraft = React.useEffectEvent(() => {
    if (at !== own) {
      choose(own);
      return;
    }
    const w = draftWords();
    setDraft(w);
    angleRef.current = balanceAngle(w);
  });
  // Sent: the card is cleared and the letter leaves the pan, which rings
  // back to its reading.
  const onSent = React.useEffectEvent(() => {
    if (at !== own) return;
    const w = draftWords();
    setDraft(w);
    ring(angleRef.current, balanceAngle(w));
    angleRef.current = balanceAngle(w);
  });
  React.useEffect(() => {
    const read = (e: Event) => {
      if (!(e.target instanceof HTMLTextAreaElement)) return;
      if (!e.target.closest("#start")) return;
      onDraft();
    };
    let timer = 0;
    const off = onSceneEvent((event) => {
      if (event.type !== "ask:sent") return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => onSent(), 0);
    });
    document.addEventListener("input", read);
    return () => {
      document.removeEventListener("input", read);
      off();
      window.clearTimeout(timer);
    };
  }, []);

  React.useEffect(() => {
    angleRef.current = angle;
  }, [angle]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const to =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? i + 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? i - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? own
              : null;
    if (to === null) return;
    e.preventDefault();
    const next = (to + own + 1) % (own + 1);
    radioRefs.current[next]?.focus();
    choose(next);
  };

  // A tap on the glass knocks the pendulum; it rings back to its reading.
  const glassRef = React.useRef<HTMLDivElement>(null);
  const knock = React.useEffectEvent(() =>
    ring(Math.min(STOP_DEG, angleRef.current + KNOCK), angleRef.current)
  );
  React.useEffect(() => {
    const el = glassRef.current;
    if (!el) return;
    const tap = () => knock();
    el.addEventListener("click", tap);
    return () => el.removeEventListener("click", tap);
  }, []);

  const letter = at === own ? null : letters[at];
  const drop = panDrop(angle, ARM);
  const thick = Math.min(18, 8 + words / 30);

  return (
    <figure
      className={cn("rd-bal", className)}
      aria-labelledby="balance-caption"
    >
      <div ref={glassRef} className="rd-bal-frame" data-balance-glass="">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          focusable="false"
          aria-hidden
          className="rd-bal-drawing"
        >
          {/* The quadrant: an engraved band with its divisions in words. */}
          <path
            className="rd-bal-quadrant"
            d={`M${f(on(0, R).x)} ${f(on(0, R).y)}A${R} ${R} 0 0 0 ${f(on(STOP_DEG, R).x)} ${f(on(STOP_DEG, R).y)}L${f(on(STOP_DEG, R + 22).x)} ${f(on(STOP_DEG, R + 22).y)}A${R + 22} ${R + 22} 0 0 1 ${f(on(0, R + 22).x)} ${f(on(0, R + 22).y)}Z`}
          />
          {Array.from({ length: 21 }, (_, i) => {
            const w = i * 25;
            const d = balanceAngle(w);
            const a = on(d, R);
            const b = on(d, R + (i % 2 === 0 ? 8 : 5));
            return (
              <line
                key={w}
                className="rd-bal-tick"
                x1={f(a.x)}
                y1={f(a.y)}
                x2={f(b.x)}
                y2={f(b.y)}
              />
            );
          })}
          {DIVISIONS.map((w) => {
            const d = balanceAngle(w);
            const a = on(d, R);
            const b = on(d, R + 22);
            // Up the quadrant the numerals stand off to the right.
            const high = d > 40;
            const t = on(d, high ? R + 28 : R + 36);
            return (
              <g key={w}>
                <line
                  className="rd-bal-division"
                  x1={f(a.x)}
                  y1={f(a.y)}
                  x2={f(b.x)}
                  y2={f(b.y)}
                />
                <text
                  className="rd-bal-numeral"
                  x={f(t.x)}
                  y={f(t.y)}
                  textAnchor={high ? "start" : "middle"}
                  dominantBaseline="middle"
                >
                  {w}
                </text>
              </g>
            );
          })}
          <text
            className="rd-bal-unit"
            x={f(on(balanceAngle(500), R + 28).x)}
            y={f(on(balanceAngle(500), R + 28).y - 20)}
            textAnchor="start"
            dominantBaseline="middle"
          >
            words
          </text>
          {/* The foot, the pillar to the left and its bracket to the pivot. */}
          <path
            className="rd-bal-wood"
            d={`M${PX - 140} ${H - 6}h232v-16h-232zM${PX - 112} ${H - 22}h150v-10h-150z`}
          />
          <rect
            className="rd-bal-pillar"
            x={PX - 60}
            y={PY - 12}
            width={14}
            height={H - 32 - PY + 12}
          />
          <path
            className="rd-bal-pillar"
            d={`M${PX - 46} ${PY - 5}H${PX}v10H${PX - 46}z`}
          />
          {/* The pan, on its stem, sinking as the pendulum rises. */}
          <g
            ref={panRef}
            className="rd-bal-pan"
            style={{ transform: `translateY(${f(drop)}px)` }}
          >
            <rect
              className="rd-bal-stem"
              x={PX - 2.5}
              y={PAN_Y}
              width={5}
              height={PY - PAN_Y - 12}
            />
            <path
              className="rd-bal-dish"
              d={`M${PX - 66} ${PAN_Y}h132l-10 7h-112z`}
            />
            {words > 0 ? (
              <g className="rd-bal-letter">
                <rect
                  x={PX - 38}
                  y={f(PAN_Y - thick)}
                  width={76}
                  height={f(thick)}
                />
                <path
                  d={`M${PX - 38} ${f(PAN_Y - thick)}l38 ${f(Math.min(thick, 9))}l38 ${f(-Math.min(thick, 9))}`}
                />
              </g>
            ) : null}
          </g>
          {/* The pendulum: needle, weighted bob, and the pivot over them. */}
          <g
            ref={needleRef}
            className="rd-bal-needle"
            style={{
              transform: `rotate(${f(-angle)}deg)`,
              transformOrigin: `${PX}px ${PY}px`,
            }}
          >
            <line
              className="rd-bal-pointer"
              x1={PX}
              y1={PY}
              x2={PX}
              y2={PY + R + 4}
            />
            <path
              className="rd-bal-arrow"
              d={`M${PX - 4} ${PY + R - 6}L${PX} ${PY + R + 14}L${PX + 4} ${PY + R - 6}z`}
            />
            <circle className="rd-bal-bob" cx={PX} cy={PY + BOB_AT} r={15} />
            <circle
              className="rd-bal-shine"
              cx={PX - 4.5}
              cy={PY + BOB_AT - 5}
              r={3}
            />
          </g>
          <circle className="rd-bal-pivot" cx={PX} cy={PY} r={6} />
          <circle className="rd-bal-pin" cx={PX} cy={PY} r={2} />
        </svg>
      </div>
      <div
        className="rd-bal-pans"
        role="radiogroup"
        aria-label="Put a letter on the pan"
      >
        {letters.map((l, i) => (
          <button
            key={l.slug}
            ref={(el) => {
              radioRefs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={i === at}
            tabIndex={i === at ? 0 : -1}
            aria-label={`${l.label}, ${wordsText(l.words)}`}
            className="rd-bal-chit figures"
            data-voice="tap"
            onClick={() => choose(i)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {l.label.replace(/^Letter 0*/, "")}
          </button>
        ))}
        <button
          ref={(el) => {
            radioRefs.current[own] = el;
          }}
          type="button"
          role="radio"
          aria-checked={at === own}
          tabIndex={at === own ? 0 : -1}
          className="rd-bal-chit rd-bal-own"
          data-voice="tap"
          onClick={() => choose(own)}
          onKeyDown={(e) => onKey(e, own)}
        >
          Your letter
        </button>
      </div>
      <figcaption id="balance-caption" className="rd-bal-caption">
        <span className="label">Fig. 8. The letter balance</span>
        <SoundKey />
        <span className="rd-bal-read" aria-live="polite">
          {letter ? (
            <>
              <em>{letter.label}</em> weighs{" "}
              <span className="figures">{wordsText(letter.words)}</span>
              {letter.answers > 0
                ? ` with its ${letter.answers === 1 ? "answer" : `${letter.answers} answers`}`
                : ", unanswered"}
              .
            </>
          ) : (
            <>
              <em>Your letter</em> weighs{" "}
              <span className="figures">{wordsText(words)}</span>
              {words === 0 ? " so far" : ""}.
            </>
          )}
        </span>
        {letter ? (
          <Link
            href={`/ask/${letter.slug}`}
            className="rd-bal-link text-sm"
            data-print="hide"
          >
            Read {letter.label.toLowerCase()}
          </Link>
        ) : null}
        <span className="text-sm text-soft">
          A letter on the pan lifts the weighted pendulum up the quadrant until
          the two balance, and the needle reads its words, the answers beneath
          it counted in.
        </span>
        <span className="text-sm text-soft" data-print="hide">
          {own > 0
            ? "Choose a letter, or your own as you write it. Tap the glass to knock the pendulum."
            : "No letter is in the book yet: yours goes on the pan as you write it. Tap the glass to knock the pendulum."}
        </span>
      </figcaption>
    </figure>
  );
}
