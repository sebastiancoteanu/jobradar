import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
import { clsx } from "clsx";

const styles = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-emerald-800 text-white px-4 h-10 hover:bg-emerald-900",
        ghost: "p-2 hover:bg-black/5",
      },
    },
  },
);
export function Button({
  asChild,
  variant = "default",
  className,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "default" | "ghost";
}) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      className={twMerge(clsx(styles({ variant }), className))}
      {...props}
    />
  );
}
