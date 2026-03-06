"use client";

import {
  forwardRef,
  useState,
  useId,
  type InputHTMLAttributes,
  type FocusEvent,
} from "react";
import { cn } from "@/lib/utils";

interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "placeholder"> {
  label: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, onFocus, onBlur, value, id: externalId, ...props }, ref) => {
    const generatedId = useId();
    const inputId = externalId ?? generatedId;
    const [focused, setFocused] = useState(false);
    const filled =
      value !== undefined && value !== null && String(value).length > 0;
    const isActive = focused || filled;

    return (
      <div className={cn("relative w-full", className)}>
        <div
          className={cn(
            "relative rounded-md border transition-colors duration-150",
            error
              ? "border-danger"
              : focused
                ? "border-accent"
                : "border-border-default"
          )}
        >
          <label
            htmlFor={inputId}
            className={cn(
              "absolute left-3 transition-all duration-150 pointer-events-none",
              isActive
                ? "top-1.5 text-xs"
                : "top-1/2 -translate-y-1/2 text-base",
              error
                ? "text-danger"
                : focused
                  ? "text-accent"
                  : "text-text-secondary"
            )}
          >
            {label}
          </label>
          <input
            ref={ref}
            id={inputId}
            value={value}
            onFocus={(e: FocusEvent<HTMLInputElement>) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e: FocusEvent<HTMLInputElement>) => {
              setFocused(false);
              onBlur?.(e);
            }}
            className={cn(
              "w-full bg-transparent px-3 pt-5 pb-1.5 text-base text-text-primary outline-none"
            )}
            {...props}
          />
        </div>
        {error && <p className="mt-1 px-1 text-xs text-danger">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";

export { Input, type InputProps };
