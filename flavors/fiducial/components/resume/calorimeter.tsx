"use client";

import * as React from "react";
import { pad2 } from "@/flavors/fiducial/lib/collection";
import { caloGrid, litRanks } from "@/flavors/fiducial/lib/instruments";
import { cn, cssVars } from "@/flavors/fiducial/lib/utils";

export type CaloLayer = { id: string; title: string; items: readonly string[] };

/**
 * The skills as a sampling calorimeter: a tower of layers in 3D, one per
 * skill group, each a grid of cells. Every skill a group lists deposits
 * one cell of energy, from the shower's core outward, so the layers read
 * as the groups' sizes at a glance. Pick a layer (its button, the arrow
 * keys, or a tap on the layer itself) and it lifts out of the tower, its
 * cells light again in shower order and the readout lists its skills. Pick
 * it again, or press Escape, to see the whole tower.
 * At rest every deposit is drawn, so the still tower (no script, motion
 * off) holds everything; the lighting is a CSS animation that ends.
 */
export function Calorimeter({
  layers,
  className,
}: {
  layers: readonly CaloLayer[];
  className?: string;
}) {
  const [picked, setPicked] = React.useState(-1);
  const [shot, setShot] = React.useState(0);
  // The layer the toolbar's single tab stop rests on, picked or not.
  const [rove, setRove] = React.useState(0);
  const bank = React.useRef<HTMLDivElement>(null);
  const n = layers.length;
  const counts = layers.map((layer) => layer.items.length);
  const { cols, rows } = caloGrid(counts);
  const total = counts.reduce((a, b) => a + b, 0);

  const pick = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(n - 1, i));
    setPicked(next);
    setRove(next);
    setShot((s) => s + 1);
    if (focus)
      bank.current
        ?.querySelectorAll<HTMLButtonElement>("[data-calo-layer]")
        [next]?.focus({ preventScroll: true });
  };

  // A click on the picked layer puts it back: the whole tower again.
  const toggle = (i: number) => {
    if (i === picked) setPicked(-1);
    else pick(i);
  };

  if (n === 0) return null;
  const layer = picked === -1 ? null : layers[picked];

  return (
    <section
      aria-labelledby="calo-title"
      data-print="hide"
      className={cn("fd-calo", className)}
      data-phase={shot % 2 === 0 ? "a" : "b"}
      data-picked={picked === -1 ? undefined : ""}
    >
      <div className="fd-calo-head">
        <p aria-hidden className="fd-calo-tag">
          <span>Calorimeter</span>
          <span>
            {pad2(n)} layers · {total} cells deposited
          </span>
        </p>
        <h2 id="calo-title" className="fd-calo-title">
          The instruments, as deposited
        </h2>
        <p className="fd-calo-lede">
          Each skill group is a layer of the tower; every skill it lists lights
          one cell, from the shower&rsquo;s core outward. Pick a layer to lift
          it out and read it.
        </p>
      </div>

      <div className="fd-calo-body">
        <div aria-hidden className="fd-calo-view">
          <div
            className="fd-calo-stack"
            style={cssVars({
              "--cols": String(cols),
              "--rows": String(rows),
              "--n": String(n),
            })}
          >
            {layers.map((l, k) => {
              const ranks = litRanks(l.items.length, cols, rows);
              return (
                <div
                  key={l.id}
                  className="fd-calo-layer"
                  data-lit={k === picked ? "" : undefined}
                  style={cssVars({ "--k": String(k) })}
                  onClick={() => toggle(k)}
                >
                  {ranks.map((rank, c) => (
                    <span
                      key={c}
                      className="fd-calo-cell"
                      data-on={rank === -1 ? undefined : ""}
                      style={
                        rank === -1
                          ? undefined
                          : cssVars({ "--r": String(rank) })
                      }
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div className="fd-calo-side">
          <div
            ref={bank}
            role="toolbar"
            aria-label="Calorimeter layers, one per skill group"
            aria-orientation="vertical"
            className="fd-calo-bank"
            onKeyDown={(event) => {
              const at = picked === -1 ? rove : picked;
              if (event.key === "Escape") {
                if (picked === -1) return;
                event.preventDefault();
                setPicked(-1);
              } else if (
                event.key === "ArrowDown" ||
                event.key === "ArrowRight"
              ) {
                event.preventDefault();
                pick(picked === -1 ? at : at + 1, true);
              } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
                event.preventDefault();
                pick(at - 1, true);
              } else if (event.key === "Home") {
                event.preventDefault();
                pick(0, true);
              } else if (event.key === "End") {
                event.preventDefault();
                pick(n - 1, true);
              }
            }}
          >
            {layers.map((l, k) => (
              <button
                key={l.id}
                type="button"
                data-calo-layer=""
                tabIndex={k === rove ? 0 : -1}
                aria-pressed={k === picked}
                className="fd-calo-pick"
                onClick={() => toggle(k)}
              >
                <span className="fd-calo-pick-k">L{pad2(k + 1)}</span>
                <span className="fd-calo-pick-name">{l.title}</span>
                <span className="fd-calo-pick-e figures">{l.items.length}</span>
                <span
                  aria-hidden
                  className="fd-calo-pick-bar"
                  style={cssVars({
                    "--e": String(l.items.length / Math.max(1, ...counts)),
                  })}
                />
              </button>
            ))}
          </div>
          <div aria-live="polite" className="fd-calo-read">
            {layer ? (
              <>
                <p className="fd-calo-read-head">
                  Layer {pad2(picked + 1)} · {layer.title} ·{" "}
                  {layer.items.length} cells
                </p>
                <p className="fd-calo-read-items">{layer.items.join(", ")}</p>
              </>
            ) : (
              <p className="fd-calo-read-head">
                No layer picked: the whole tower is shown.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
