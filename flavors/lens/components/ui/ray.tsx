/** The arrow of an action link: a ray that lengthens on hover. */
export function Ray() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 28 10"
      className="h-2.5 w-7 fill-none stroke-current stroke-[1.1] transition-transform duration-(--duration-ui) ease-(--ease-out) motion:fine:group-hover/action:translate-x-1"
    >
      <path d="M0 5h26M22 1l4 4-4 4" />
    </svg>
  );
}
