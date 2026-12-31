"use client";

import * as React from "react";
import { SoundKey } from "@/flavors/ringdown/components/sound/sound-key";
import {
  bobsFor,
  DRIVE_DEG,
  loudest,
  pullDeg,
  responses,
  sharedText,
  SWING_SECONDS,
  swingKeys,
  type SympathyRole,
} from "@/flavors/ringdown/lib/harmonograph/sympathy";
import { hear } from "@/flavors/ringdown/lib/sound/ring";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

import { useMotionOn } from "@/components/semantic/use-root-data";

export type PendulumRole = SympathyRole & {
  /** "2024 to 2026". */
  years: string;
};

// The drawing, in its own units: the cord across the top, a pendulum
// under the middle of each column.
const W = 720;
const PIVOT = 34;
const ROD_MIN = 64;
const ROD_SPAN = 168;
const H = PIVOT + ROD_MIN + ROD_SPAN + 30;
const BOB = 14;
/** A press must travel this far (CSS px) before it pulls a bob: mouse, finger. */
const SLOP_MOUSE = 4;
const SLOP_TOUCH = 10;
const f = (n: number) => n.toFixed(1);

const rodOf = (length: number) => ROD_MIN + (ROD_SPAN * (length - 0.42)) / 0.58;

/** The arc a bob sweeps at `deg` either side of the vertical. */
function arcPath(x: number, rod: number, deg: number): string {
  const a = (deg * Math.PI) / 180;
  const sx = x - Math.sin(a) * rod;
  const ex = x + Math.sin(a) * rod;
  const y = PIVOT + Math.cos(a) * rod;
  return `M${f(sx)} ${f(y)}A${f(rod)} ${f(rod)} 0 0 0 ${f(ex)} ${f(y)}`;
}

/**
 * Experience's sympathetic pendulums: every role hung from one slack cord,
 * each rod as long as the role ran, oldest on the left. Set one swinging
 * (pull its bob aside and let go, or choose it below: click, tap, arrows,
 * Home and End) and the cord carries the swing to the others, each taking
 * up as much as its own months ran beside the driver's. The swings are Web
 * Animations that ring down to rest and end, so nothing runs at rest; the
 * arcs each bob reaches are engraved, so the still drawing (motion off,
 * paper) says the same. A vertical swipe scrolls (`touch-action: pan-y`),
 * the release is heard on the window, a buttonless move ends a lost press,
 * a touch drag swallows no click and the drawing takes no selection.
 */
export function SympatheticPendulums({
  roles,
  first,
  className,
}: {
  /** Oldest first, as `byStart` orders them. */
  roles: readonly PendulumRole[];
  /** The role set swinging when the page opens. */
  first: number;
  className?: string;
}) {
  const motion = useMotionOn();
  const motionRef = React.useRef(motion);
  React.useEffect(() => {
    motionRef.current = motion;
  }, [motion]);
  const bobs = React.useMemo(() => bobsFor(roles), [roles]);
  const [driver, setDriver] = React.useState(
    Math.min(Math.max(0, first), Math.max(0, roles.length - 1))
  );
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const swingRefs = React.useRef<(SVGGElement | null)[]>([]);
  const radioRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const n = bobs.length;
  const xOf = React.useCallback((i: number) => (W * (i + 0.5)) / n, [n]);

  const still = React.useCallback(() => {
    swingRefs.current.forEach((el) => {
      if (!el) return;
      el.getAnimations().forEach((a) => a.cancel());
      el.style.transform = "";
    });
  }, []);

  /** Sets role `i` swinging from `amp` degrees, and the rest through the cord. */
  const drive = React.useCallback(
    (i: number, amp: number) => {
      setDriver(i);
      still();
      if (!motionRef.current) return;
      // With sound on, the weight knocks as it goes and the cord takes it.
      const period = bobs[i]?.period;
      if (period) {
        hear((m) => m.releaseWeight(period, Math.abs(amp) / DRIVE_DEG));
      }
      const rs = responses(roles, i);
      bobs.forEach((b, j) => {
        const el = swingRefs.current[j];
        const share = rs[j]?.share ?? 0;
        const a = j === i ? amp : Math.abs(amp) * share;
        if (!el || Math.abs(a) < 0.3) return;
        const keys = swingKeys(a, b.period, j === i).map((k) => ({
          offset: k.offset,
          transform: `rotate(${k.deg}deg)`,
        }));
        el.animate(keys, {
          duration: SWING_SECONDS * 1000,
          easing: "linear",
        });
      });
    },
    [bobs, roles, still]
  );

  // A bob pulled aside and let go: mouse, pen or finger.
  React.useEffect(() => {
    const surface = surfaceRef.current;
    const svg = svgRef.current;
    if (!surface || !svg || n === 0) return;
    let id = -1;
    let touch = false;
    let x0 = 0;
    let y0 = 0;
    let target = 0;
    let pulling = false;
    let pull = 0;
    let scale = 1;
    const nearest = (clientX: number) => {
      const r = svg.getBoundingClientRect();
      const u = ((clientX - r.left) / Math.max(1, r.width)) * W;
      return Math.min(n - 1, Math.max(0, Math.floor((u / W) * n)));
    };
    const stop = () => {
      id = -1;
      pulling = false;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
    const finish = () => {
      const wasPulling = pulling;
      const amount = pull;
      const at = target;
      const mouse = !touch;
      stop();
      if (wasPulling) {
        const el = swingRefs.current[at];
        if (el) el.style.transform = "";
        // The bob leans opposite to the rotation's sign (y runs down).
        const lean = Math.abs(amount) < 2 ? Math.sign(amount || 1) * 2 : amount;
        drive(at, -lean);
      } else if (mouse) {
        // A click on a bob sets it swinging, as the keys do.
        drive(at, DRIVE_DEG);
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // No button down: the release was lost (outside the window).
      if (e.buttons === 0) {
        finish();
        return;
      }
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!pulling) {
        if (Math.hypot(dx, dy) < (touch ? SLOP_TOUCH : SLOP_MOUSE)) return;
        // A finger moving up or down is the page's scroll, not a pull.
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          stop();
          return;
        }
        pulling = true;
        still();
      }
      const b = bobs[target];
      if (!b) return;
      pull = pullDeg(dx / scale, rodOf(b.length));
      const el = swingRefs.current[target];
      if (el) el.style.transform = `rotate(${f(-pull)}deg)`;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === id) finish();
    };
    // A cancelled touch is the page scrolling: the bob goes back to rest.
    const cancel = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const el = swingRefs.current[target];
      if (el && pulling) el.style.transform = "";
      stop();
    };
    const down = (e: PointerEvent) => {
      if (id !== -1 || e.button !== 0) return;
      id = e.pointerId;
      touch = e.pointerType === "touch";
      x0 = e.clientX;
      y0 = e.clientY;
      pull = 0;
      pulling = false;
      target = nearest(e.clientX);
      scale = svg.getBoundingClientRect().width / W || 1;
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
    };
    const noDrag = (e: Event) => e.preventDefault();
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("dragstart", noDrag);
    return () => {
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("dragstart", noDrag);
      stop();
    };
  }, [bobs, drive, n, still]);

  // Motion turned off mid-swing: everything hangs at rest at once.
  React.useEffect(() => {
    if (!motion) still();
  }, [motion, still]);

  const rs = responses(roles, driver);
  const current = bobs[driver];
  const loud = loudest(rs, driver);
  const loudBob = bobs[loud];
  const loudResponse = rs[loud];
  if (!current) return null;

  const choose = (i: number) => {
    const next = (i + n) % n;
    radioRefs.current[next]?.focus();
    drive(next, DRIVE_DEG);
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const to =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? i + 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? i - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (to === null) return;
    e.preventDefault();
    choose(to);
  };

  return (
    <figure
      className={cn("rd-sym", className)}
      aria-labelledby="sym-caption"
      style={cssVars({ "--sym-n": String(n) })}
    >
      <div
        ref={surfaceRef}
        className="rd-sym-frame"
        data-sym-surface=""
        aria-hidden
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          focusable="false"
          className="rd-sym-drawing"
        >
          <path
            className="rd-sym-cord"
            d={`M6 ${PIVOT - 10}Q${W / 2} ${PIVOT + 10} ${W - 6} ${PIVOT - 10}`}
          />
          <rect
            className="rd-sym-post"
            x={0}
            y={PIVOT - 22}
            width={8}
            height={26}
          />
          <rect
            className="rd-sym-post"
            x={W - 8}
            y={PIVOT - 22}
            width={8}
            height={26}
          />
          {bobs.map((b, j) => {
            const x = xOf(j);
            const rod = rodOf(b.length);
            const r = rs[j];
            const reach =
              j === driver ? DRIVE_DEG : DRIVE_DEG * (r?.share ?? 0);
            const on = j === driver;
            return (
              <g
                key={b.id}
                className="rd-sym-hang"
                data-driver={on ? "" : undefined}
                data-running={b.running ? "" : undefined}
              >
                {reach >= 0.3 ? (
                  <>
                    <path className="rd-sym-arc" d={arcPath(x, rod, reach)} />
                    {[-1, 1].map((side) => {
                      const a = (side * reach * Math.PI) / 180;
                      return (
                        <circle
                          key={side}
                          className="rd-sym-ghost"
                          cx={f(x + Math.sin(a) * rod)}
                          cy={f(PIVOT + Math.cos(a) * rod)}
                          r={on ? BOB + 2.5 : BOB}
                        />
                      );
                    })}
                  </>
                ) : null}
                <line
                  className="rd-sym-plumb"
                  x1={f(x)}
                  y1={PIVOT + rod + BOB + 4}
                  x2={f(x)}
                  y2={PIVOT + rod + BOB + 12}
                />
                <g
                  ref={(el) => {
                    swingRefs.current[j] = el;
                  }}
                  className="rd-sym-swing"
                  style={{ transformOrigin: `${f(x)}px ${PIVOT}px` }}
                >
                  <line
                    className="rd-sym-rod"
                    x1={f(x)}
                    y1={PIVOT}
                    x2={f(x)}
                    y2={f(PIVOT + rod)}
                  />
                  <circle
                    className="rd-sym-bob"
                    cx={f(x)}
                    cy={f(PIVOT + rod)}
                    r={on ? BOB + 2.5 : BOB}
                  />
                  <circle
                    className="rd-sym-shine"
                    cx={f(x - 3.5)}
                    cy={f(PIVOT + rod - 4)}
                    r={2.6}
                  />
                </g>
                <circle className="rd-sym-knot" cx={f(x)} cy={PIVOT} r={2.6} />
              </g>
            );
          })}
        </svg>
      </div>
      <div
        className="rd-sym-roles"
        role="radiogroup"
        aria-label="Set a role swinging"
      >
        {bobs.map((b, j) => {
          const r = rs[j];
          const on = j === driver;
          return (
            <button
              key={b.id}
              ref={(el) => {
                radioRefs.current[j] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              aria-label={`${b.company}, ${roles[j]?.years ?? ""}${on ? ", swinging" : r ? `, ${sharedText(r)} beside the swinging role` : ""}`}
              className="rd-sym-role"
              data-voice="instrument"
              onClick={() => drive(j, DRIVE_DEG)}
              onKeyDown={(e) => onKey(e, j)}
            >
              <span className="rd-sym-name">{b.company}</span>
              <span className="rd-sym-share figures">
                {on ? "driven" : r ? `${r.shared}/${r.months}` : ""}
              </span>
            </button>
          );
        })}
      </div>
      <figcaption id="sym-caption" className="rd-sym-caption">
        <span className="label">Fig. 5. The weights in sympathy</span>
        <SoundKey />
        <span className="rd-sym-read" aria-live="polite">
          <em>{current.company}</em> set swinging.{" "}
          {loudBob && loudResponse ? (
            <>
              <em>{loudBob.company}</em> answers widest:{" "}
              <span className="figures">{sharedText(loudResponse)}</span> ran
              beside it.
            </>
          ) : (
            <>No other role ran beside it, and the rest hang still.</>
          )}
        </span>
        <span className="text-sm text-soft">
          Every role hangs from one cord, its rod as long as the role ran. Set
          one swinging and each of the others takes up as much of the swing as
          its own months ran beside it.
        </span>
        <span className="text-sm text-soft" data-print="hide">
          Pull a bob aside and let it go, or choose a role.
        </span>
      </figcaption>
    </figure>
  );
}
