"use client";

import * as React from "react";
import {
  sortRows,
  type MatrixRow,
  type MatrixSort,
} from "@/flavors/jacquard/lib/matrix";

/** How long a pointer rests on a row before the cloth re-weaves from it. */
const DWELL_MS = 220;

const SORTS: Record<string, MatrixSort> = {
  accession: { by: "accession" },
  ends: { by: "ends" },
  name: { by: "name" },
};

function sortLabel(sort: MatrixSort, techs: Map<number, string>): string {
  switch (sort.by) {
    case "accession":
      return "";
    case "ends":
      return "Fullest stack first";
    case "name":
      return "By name";
    case "end":
      return `Using ${techs.get(sort.end) ?? "it"} first`;
  }
}

/**
 * The drawdown matrix's page script, no markup of its own: the order
 * buttons and the column buttons re-sort the rows in place (the server's
 * table is the data), and resting on a row, or focusing its link, re-weaves
 * the cloth from that project's pick alone until the reader leaves the table.
 */
export function MatrixControls() {
  React.useEffect(() => {
    const table = document.querySelector<HTMLTableElement>("[data-matrix]");
    const body = table?.tBodies[0];
    const wrap = table?.closest<HTMLElement>(".matrix-wrap");
    if (!table || !body || !wrap) return;

    const rows = new Map<string, HTMLTableRowElement>();
    const data: MatrixRow[] = [];
    [...body.rows].forEach((tr, order) => {
      const slug = tr.dataset.row ?? "";
      rows.set(slug, tr);
      const ends: number[] = [];
      for (const cell of tr.querySelectorAll<HTMLElement>(".cell[data-e]")) {
        ends.push(Number(cell.dataset.e));
      }
      data.push({ slug, name: tr.dataset.name ?? slug, order, ends });
    });
    const techs = new Map<number, string>();
    for (const th of table.querySelectorAll<HTMLElement>(
      "th[data-weave-end]"
    )) {
      techs.set(
        Number(th.dataset.weaveEnd),
        th.querySelector("[aria-hidden]")?.textContent ?? ""
      );
    }
    const status = wrap.querySelector<HTMLElement>("[data-sort-status]");

    let sort: MatrixSort = { by: "accession" };
    const apply = (next: MatrixSort) => {
      sort = next;
      for (const row of sortRows(data, sort)) {
        const tr = rows.get(row.slug);
        if (tr) body.appendChild(tr);
      }
      for (const button of wrap.querySelectorAll<HTMLElement>("[data-sort]")) {
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.sort === sort.by)
        );
      }
      for (const th of table.querySelectorAll<HTMLElement>(
        "th[data-sort-col]"
      )) {
        const col = th.dataset.sortCol;
        const on =
          (sort.by === "end" && col === String(sort.end)) ||
          (sort.by === "accession" && col === "accession");
        if (on)
          th.setAttribute(
            "aria-sort",
            sort.by === "end" ? "descending" : "ascending"
          );
        else th.removeAttribute("aria-sort");
        th.querySelector("button")?.setAttribute(
          "aria-pressed",
          String(sort.by === "end" && col === String(sort.end))
        );
      }
      if (status) status.textContent = sortLabel(sort, techs);
    };

    const click = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const order = target?.closest<HTMLElement>("[data-sort]");
      if (order && wrap.contains(order)) {
        apply(SORTS[order.dataset.sort ?? ""] ?? { by: "accession" });
        return;
      }
      const column = target?.closest<HTMLElement>("[data-sort-end]");
      if (column && table.contains(column)) {
        const end = Number(column.dataset.sortEnd);
        apply(
          sort.by === "end" && sort.end === end
            ? { by: "accession" }
            : { by: "end", end }
        );
      }
    };

    // Re-weaving the cloth from one row: the slot's board is the weave the
    // scene reads, so swapping it re-weaves from the rod down.
    const slot = document.querySelector<HTMLElement>(
      '[data-scene-slot][data-scene-route="projects"]'
    );
    const rest = slot?.dataset.sceneBoard;
    let timer = 0;
    const weaveFrom = (tr: HTMLTableRowElement | null) => {
      window.clearTimeout(timer);
      if (!slot) return;
      const board = tr?.dataset.board ?? rest;
      if (board && slot.dataset.sceneBoard !== board)
        slot.dataset.sceneBoard = board;
    };
    const over = (event: PointerEvent) => {
      const tr =
        event.target instanceof Element
          ? event.target.closest<HTMLTableRowElement>("tbody tr")
          : null;
      if (!tr || !body.contains(tr)) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => weaveFrom(tr), DWELL_MS);
    };
    const leave = () => weaveFrom(null);
    const focus = (event: FocusEvent) => {
      const tr =
        event.target instanceof Element
          ? event.target.closest<HTMLTableRowElement>("tbody tr")
          : null;
      weaveFrom(tr && body.contains(tr) ? tr : null);
    };
    const blur = (event: FocusEvent) => {
      if (
        event.relatedTarget instanceof Node &&
        table.contains(event.relatedTarget)
      )
        return;
      weaveFrom(null);
    };

    wrap.addEventListener("click", click);
    body.addEventListener("pointerover", over);
    table.addEventListener("pointerleave", leave);
    table.addEventListener("focusin", focus);
    table.addEventListener("focusout", blur);
    return () => {
      window.clearTimeout(timer);
      wrap.removeEventListener("click", click);
      body.removeEventListener("pointerover", over);
      table.removeEventListener("pointerleave", leave);
      table.removeEventListener("focusin", focus);
      table.removeEventListener("focusout", blur);
      if (slot && rest) slot.dataset.sceneBoard = rest;
    };
  }, []);
  return null;
}
