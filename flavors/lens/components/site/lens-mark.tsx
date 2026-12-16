/** The edition's mark: a hexagonal lens with a ray bent through it. */
export function LensMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      focusable="false"
      className={className}
    >
      <path
        d="M10 1.8 17.1 5.9v8.2L10 18.2 2.9 14.1V5.9Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M0 10.6h5.2l9.4-1.4H20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
