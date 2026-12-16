import * as React from "react";
import { cn } from "@/flavors/broadside/lib/utils";

export type ButtonVariant = "ink" | "signal" | "outline" | "quiet";
export type ButtonSize = "sm" | "md";

const variants: Record<ButtonVariant, string> = {
  /* Ink on the stock; lime on hover, as if the second colour were laid on. */
  ink: "rounded-full bg-ink px-6 text-ground fine:hover:bg-signal fine:hover:text-on-signal",
  signal:
    "rounded-full bg-signal px-6 text-on-signal fine:hover:bg-ink fine:hover:text-ground",
  outline:
    "rounded-full px-6 text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)] fine:hover:bg-ink fine:hover:text-ground aria-expanded:shadow-[inset_0_0_0_1px_var(--color-ink)]",
  quiet: "px-1.5 text-soft fine:hover:text-ink aria-expanded:text-ink",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-11 text-sm",
  md: "min-h-12 text-[0.9375rem]",
};

/** The class list, for links that look like buttons. */
export function buttonClass({
  variant = "ink",
  size = "md",
  className,
}: {
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  className?: string | undefined;
} = {}) {
  return cn(
    "press inline-flex items-center justify-center gap-3 leading-none font-medium whitespace-nowrap transition-[color,background-color,box-shadow,scale] duration-(--duration-ui) ease-out disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4",
    variants[variant],
    sizes[size],
    className
  );
}

export type ButtonProps = React.ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant,
  size,
  className,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, className })}
      {...props}
    >
      {children}
    </button>
  );
}

/** A square icon control with its name for screen readers. */
export function IconButton({
  label,
  className,
  type = "button",
  children,
  ...props
}: React.ComponentPropsWithRef<"button"> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "press inline-grid size-11 place-items-center text-soft transition-[color,scale] duration-(--duration-ui) ease-out disabled:opacity-50 fine:hover:text-ink [&_svg]:size-4.5",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
