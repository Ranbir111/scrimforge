import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff88]/50 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#00ff88] text-[#07080d] hover:bg-[#19ff96] shadow-[0_0_20px_-6px_rgba(0,255,136,0.6)]",
        secondary:
          "bg-[#00b4ff]/15 text-[#38bdf8] border border-[#00b4ff]/35 hover:bg-[#00b4ff]/25",
        outline:
          "border border-white/15 bg-white/[0.03] text-[#f4f7fb] hover:bg-white/[0.08] hover:border-white/25",
        ghost: "text-[#98a2b3] hover:text-white hover:bg-white/[0.06]",
        destructive:
          "bg-[#ff4757]/15 text-[#ff6b7a] border border-[#ff4757]/35 hover:bg-[#ff4757]/25",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

