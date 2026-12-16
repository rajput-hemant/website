import * as React from "react";
import { cn } from "@/flavors/device/lib/utils";

export type ButtonVariant = "ink" | "outline" | "quiet";
export type ButtonSize = "sm" | "md";

const variants: Record<ButtonVariant, string> = {
  /* The enter key: signal orange with ink legend, the one loud control. */
  ink: "rounded-[6px] bg-signal px-4.5 text-on-signal shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)] fine:hover:brightness-105",
  outline:
    "hw-key px-4.5 text-ink fine:hover:bg-ground aria-expanded:bg-ground",
  quiet: "px-1.5 text-soft fine:hover:text-ink aria-expanded:text-ink",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-11 font-mono text-label-lg uppercase tracking-[0.06em]",
  md: "min-h-12 font-mono text-label-lg uppercase tracking-[0.06em]",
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
    "press inline-flex items-center justify-center gap-3 leading-none whitespace-nowrap transition-[color,background-color,box-shadow,scale] duration-(--duration-ui) ease-out disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4",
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
