import { cn } from "@/flavors/raking/lib/utils";

/** The initials a seal is cut with: the first letter of the first two words. */
export function sealLetters(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const letters = words
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? "")
    .join("");
  return letters.toUpperCase() || "·";
}

/**
 * A seal (hanko) in the one red: a square stamp with the person's initials
 * cut white into it, its edge a little worn, as the last mark on a scroll.
 * Decorative; the name is always written out beside it.
 */
export function Seal({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const letters = sealLetters(name);
  const [a = "", b = ""] = Array.from(letters);
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      focusable="false"
      className={cn("rl-seal", className)}
    >
      <path
        d="M4.5 5.2 L58.8 3.9 L60.2 58.6 L5.1 60.3 Z"
        className="rl-seal-body"
      />
      <path
        d="M9.2 9.4 L54.6 8.8 L55.3 54.9 L9.6 55.6 Z"
        className="rl-seal-edge"
      />
      {b ? (
        <>
          <text x="32" y="29" className="rl-seal-letter">
            {a}
          </text>
          <text x="32" y="50" className="rl-seal-letter">
            {b}
          </text>
        </>
      ) : (
        <text x="32" y="41" className="rl-seal-letter rl-seal-one">
          {a}
        </text>
      )}
    </svg>
  );
}
