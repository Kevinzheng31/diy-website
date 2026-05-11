import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_8px_24px_rgba(0,102,255,0.25)] hover:-translate-y-0.5 hover:bg-primary/95 hover:shadow-[0_14px_32px_rgba(0,102,255,0.28)]",
        destructive:
          "bg-destructive text-destructive-foreground shadow-[0_8px_20px_rgba(220,38,38,0.22)] hover:-translate-y-0.5 hover:bg-destructive/92",
        outline:
          "border border-border/80 bg-white/90 text-foreground shadow-[0_2px_10px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:border-border hover:bg-white",
        secondary:
          "bg-secondary text-secondary-foreground shadow-[0_2px_10px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 hover:bg-secondary/88",
        ghost: "text-muted-foreground hover:bg-accent/80 hover:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-9 px-4 text-xs",
        lg: "h-11 px-8 text-sm",
        icon: "h-10 w-10 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
