"use client";

import * as React from "react";
import { cn } from "@/flavors/lens/lib/utils";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

/** Exclusive options as a row of stops on a ring; radio-group semantics. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onValueChange,
  className,
  ...props
}: {
  options: { value: T; label: React.ReactNode }[];
  value: T;
  onValueChange: (value: T) => void;
  "aria-labelledby"?: string;
  className?: string;
}) {
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => {
        const option = options.find((entry) => entry.value === next);
        if (option) onValueChange(option.value);
      }}
      className={cn(
        "inline-flex flex-wrap gap-0.5 rounded-full p-0.5 shadow-[inset_0_0_0_1px_var(--color-line)]",
        className
      )}
      {...props}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="relative flex h-10 min-w-11 cursor-pointer items-center justify-center rounded-full px-3.5 text-sm text-soft transition-colors duration-(--duration-ui) has-focus-visible:outline-[1.5px] has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-data-checked:bg-ink has-data-checked:text-ground fine:hover:text-ink has-data-checked:fine:hover:text-ground"
        >
          <Radio.Root value={option.value} className="sr-only" />
          {option.label}
        </label>
      ))}
    </RadioGroup>
  );
}
