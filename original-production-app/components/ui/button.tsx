import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "danger" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <button
        className={cn(
          "inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:pointer-events-none disabled:opacity-50",
          variant === "default" && "bg-orange-500 text-white hover:bg-orange-600",
          variant === "secondary" && "border border-gray-300 bg-gray-100 text-gray-900 hover:bg-gray-200",
          variant === "danger" && "border border-red-500 text-red-600 hover:bg-red-500 hover:text-white",
          variant === "outline" && "border border-orange-500 bg-orange-50 text-orange-600 hover:bg-orange-500 hover:text-white",
          variant === "ghost" && "hover:bg-gray-100",
          size === "default" && "h-10 px-4 py-2",
          size === "sm" && "h-8 rounded-md px-3 text-sm",
          size === "lg" && "h-12 rounded-lg px-6 text-base",
          size === "icon" && "h-9 w-9",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
export { Button };
