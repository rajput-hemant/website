"use client";

import * as React from "react";
import Image from "next/image";
import {
  initialRecipe,
  onRecipe,
  recipeState,
} from "@/flavors/ebru/lib/marbling/recipe-store";
import { request } from "@/flavors/ebru/lib/marbling/requests";

/**
 * The end of the recipe: lay the paper on the size and lift it. The bath
 * copies whatever is floating (the recipe's sheet, or the reader's own if
 * they worked it), lifts it off, and the pull is hung here to keep.
 */
export function PullBench({ name, file }: { name: string; file: string }) {
  const { pulled, aspect, empty } = React.useSyncExternalStore(
    onRecipe,
    recipeState,
    initialRecipe
  );
  return (
    <div className="eb-pull-bench grid gap-5">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          data-voice="pluck"
          disabled={empty}
          onClick={() => request("pull")}
          className="eb-open press disabled:opacity-50"
        >
          Pull the sheet
        </button>
        {pulled ? (
          <a href={pulled} download={file} className="eb-open press">
            Save your sheet
          </a>
        ) : null}
      </div>
      {pulled ? (
        <figure className="eb-your-pull">
          <span className="eb-mount block p-[5%]">
            <span
              className="eb-tipped relative block"
              style={{ aspectRatio: String(aspect) }}
            >
              <Image
                src={pulled}
                alt={`Your pull of the ${name} sheet, as it lay in the bath`}
                fill
                unoptimized
                sizes="(min-width: 64rem) 40vw, 100vw"
                className="object-cover"
              />
            </span>
          </span>
          <figcaption className="mt-3 text-sm text-soft">
            Your pull, hung to dry: the sheet as it lay in the bath when you
            lifted it.
          </figcaption>
        </figure>
      ) : null}
    </div>
  );
}
