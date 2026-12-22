import { safeHref } from "@/lib/safe-href";

/**
 * The fragment packet glued to a sheet: a folded paper envelope that holds
 * what fell off the specimen. Here it holds the habitat (the stack, whose
 * count set the nodes on the stem) and the ways to see the plant growing.
 * A native `<details>`: it opens without script, and its flap folds back in
 * 3D when it does (motion on).
 */
export function FragmentPacket({
  stack,
  links,
}: {
  stack: readonly string[];
  links: readonly { label: string; href: string }[];
}) {
  return (
    <details className="packet">
      <summary className="packet__front">
        <span aria-hidden className="packet__envelope">
          <span className="packet__flap" />
          <span className="packet__pocket" />
        </span>
        <span className="packet__label">
          <span className="label text-ink">Fragment packet</span>
          <span className="block text-sm text-soft">
            Habitat: {stack.length} associated species
            {links.length > 0
              ? `, ${links.length} ${links.length === 1 ? "link" : "links"}`
              : ""}
          </span>
        </span>
      </summary>
      <div className="packet__contents">
        <p className="label">Habitat &middot; the stack</p>
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {stack.map((item) => (
            <li key={item} className="text-lead">
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-soft">
          Their count sets the nodes on the stem.
        </p>
        {links.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-x-5 border-t border-line pt-2">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={safeHref(link.href)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-accent underline decoration-current underline-offset-[0.3em] fine:hover:text-ink"
                >
                  {link.label} <span aria-hidden>↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </details>
  );
}
