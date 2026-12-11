import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
const variants = cva("inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors", { variants: { variant: { default:"bg-moss text-white hover:bg-ink", outline:"border border-moss text-moss hover:bg-rosewater", light:"bg-paper text-ink hover:bg-rosewater" } }, defaultVariants:{variant:"default"} });
export function Button({ asChild, variant, className, ...props }: ComponentProps<"button"> & VariantProps<typeof variants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return <Component className={twMerge(clsx(variants({variant}),className))} {...props} />;
}
