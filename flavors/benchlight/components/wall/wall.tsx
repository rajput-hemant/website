import { SignDrawing } from "@/flavors/benchlight/components/bench/sign-drawing";
import type { Collection } from "@/flavors/benchlight/lib/collection";
import { fillName, signNo } from "@/flavors/benchlight/lib/neon/sign";
import { cssVars } from "@/flavors/benchlight/lib/utils";
import { hangOf } from "@/flavors/benchlight/lib/wall";

import { forwardTypes, transitionName } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

import { PullChain } from "./pull-chain";

/**
 * The wall at the back of the shop, at night: every job hung close as a
 * sign, unlit, each with its paper tag tied on. The tags are the shared
 * project list (server rendered, a link per project, the T0 and screen
 * reader page); the signs are drawn beside them from the same model the
 * bench bends. The one light in the room is the reader's: the sign under
 * the pointer, the keyboard's focus or (on a touch screen) the middle of
 * the screen strikes with its gas's behaviour and holds; the pull chain
 * lights the whole wall. Opening a sign lifts it down onto its bench, a
 * view transition into the project page's stage.
 */
export function Wall({
  c,
  headingId,
  children,
}: {
  c: Collection;
  /** The heading that names the wall (the page's h1). */
  headingId: string;
  /** The wall's own lettering: the page's title and its note. */
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={headingId}
      data-bn-wall=""
      className="bn-wall relative isolate overflow-hidden"
    >
      <span aria-hidden data-bn-torch="" className="bn-torch" />
      <div className="relative mx-auto w-full max-w-[96rem] px-gutter">
        <div className="bn-wall-head">
          <div className="min-w-0">{children}</div>
          {c.signs.length > 0 ? <PullChain className="bn-wall-chain" /> : null}
        </div>
        {c.signs.length > 0 ? (
          <ProjectList
            projects={c.projects}
            label="Signs on the wall"
            className="bn-wall-list"
            classNames={{
              item: "bn-hang",
              link: "bn-tag",
              name: "bn-tag-name",
              tagline: "bn-tag-line",
              year: "bn-tag-year",
              status: "bn-tag-status",
            }}
            transitionTypes={forwardTypes()}
            renderExtra={(project, index) => {
              const sign = c.signs[index];
              if (!sign) return null;
              const hang = hangOf(sign, index);
              return (
                <>
                  {/* Opened, the sign is lifted off the wall and laid on
                      its bench: the project page's stage, same name. */}
                  <SharedTransition
                    name={transitionName("bn-sign", project.slug)}
                    share="bn-lift"
                  >
                    <span
                      aria-hidden
                      data-span={hang.span}
                      data-small={hang.small}
                      data-gas={sign.fill.key}
                      className="bn-hung"
                      style={cssVars({
                        "--bn-aspect": String(hang.aspect),
                        "--bn-glow": sign.fill.lit,
                        "--bn-delay": `${hang.delay}ms`,
                      })}
                    >
                      <span className="bn-bounce" />
                      <SignDrawing
                        sign={sign}
                        uid={`wall-${sign.index}`}
                        className="bn-hung-sign"
                      />
                    </span>
                  </SharedTransition>
                  <span aria-hidden className="bn-tag-stamp">
                    No. {signNo(sign.index)} · {fillName(sign.fill)}
                  </span>
                </>
              );
            }}
          />
        ) : (
          <p className="bn-wall-empty">
            No jobs yet: the hooks on the wall are bare.
          </p>
        )}
      </div>
    </section>
  );
}
