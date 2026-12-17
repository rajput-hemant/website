import Link from "next/link";
import { STATUS_NAME, type Card } from "@/flavors/benchlight/lib/collection";
import { signItem } from "@/flavors/benchlight/lib/neon/board";
import {
  fillName,
  lightName,
  signNo,
  specLine,
} from "@/flavors/benchlight/lib/neon/sign";
import { cn } from "@/flavors/benchlight/lib/utils";

import { SignDrawing } from "./sign-drawing";

/**
 * One job: the sign drawn on its card (lit by night, cold by day, struck
 * when pointed at), its number, and under it the work, the gas and glass,
 * the tube and how it is bent, and the status and year. The whole card is
 * the link to the project; pointing at it fires its sign up on the bench.
 */
export function SignCard({
  card,
  current = false,
  uid,
}: {
  card: Card;
  current?: boolean;
  uid?: string | undefined;
}) {
  const { sign } = card;
  return (
    <Link
      href={card.href}
      data-scene-item={signItem(sign.index)}
      aria-current={current ? "page" : undefined}
      className="bn-card-link group block"
    >
      <span className="bn-plate relative block aspect-[8/5]">
        <SignDrawing
          sign={sign}
          uid={`${uid ?? "card"}-${sign.index}`}
          className="absolute top-[7%] left-[6%] h-[81%] w-[88%]"
        />
        <span aria-hidden className="bn-plate-no">
          No. {signNo(sign.index)}
        </span>
      </span>
      <span className="mt-4 grid gap-1.5 font-sans">
        <h3 className="bn-card-name font-display text-h3">
          <span className="sr-only">Sign {signNo(sign.index)}: </span>
          {sign.name || "Untitled"}
        </h3>
        {card.tagline ? (
          <span className="text-sm text-soft">{card.tagline}</span>
        ) : null}
        <span className="mt-1 flex items-center gap-2 text-sm text-ink">
          <span
            aria-hidden
            className="bn-gas-dot"
            style={{ backgroundColor: sign.fill.lit }}
          />
          {fillName(sign.fill)}, {lightName(sign.fill)}
        </span>
        <span className="bn-numbers">{specLine(sign)}</span>
        <span className="label">
          {STATUS_NAME[sign.status] ?? sign.status} ·{" "}
          {card.year ?? "Undated"}
        </span>
      </span>
    </Link>
  );
}

/** The jobs in the shop's order. */
export function SignCards({
  cards,
  current = -1,
  className,
  uid,
}: {
  cards: readonly Card[];
  current?: number;
  className?: string;
  uid?: string | undefined;
}) {
  return (
    <ol className={cn("bn-cards grid", className)}>
      {cards.map((card) => (
        <li key={`${card.sign.index}-${card.sign.slug}`}>
          <SignCard
            card={card}
            current={card.sign.index === current}
            uid={uid}
          />
        </li>
      ))}
    </ol>
  );
}
