"use client";

import {
  forwardRef,
  useState,
  useEffect,
  useRef,
  useCallback,
  type TextareaHTMLAttributes,
  type FocusEvent,
} from "react";
import { cn } from "@/lib/utils";

interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "placeholder"> {
  label: string;
  error?: string;
  maxLength?: number;
  showCounter?: boolean;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      maxLength,
      showCounter = false,
      className,
      onFocus,
      onBlur,
      value,
      onChange,
      ...props
    },
    ref
  ) => {
    const [focused, setFocused] = useState(false);
    const internalRef = useRef<HTMLTextAreaElement | null>(null);
    const filled =
      value !== undefined && value !== null && String(value).length > 0;
    const isActive = focused || filled;
    const currentLength = String(value ?? "").length;

    const resize = useCallback(() => {
      const el = internalRef.current;
      if (el) {
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight}px`;
      }
    }, []);

    useEffect(() => {
      resize();
    }, [value, resize]);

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
            className={cn(
              "absolute left-3 transition-all duration-150 pointer-events-none",
              isActive
                ? "top-1.5 text-xs"
                : "top-4 text-base",
              error
                ? "text-danger"
                : focused
                  ? "text-accent"
                  : "text-text-secondary"
            )}
          >
            {label}
          </label>
          <textarea
            ref={(node) => {
              internalRef.current = node;
              if (typeof ref === "function") ref(node);
              else if (ref) ref.current = node;
            }}
            value={value}
            maxLength={maxLength}
            onChange={(e) => {
              onChange?.(e);
              resize();
            }}
            onFocus={(e: FocusEvent<HTMLTextAreaElement>) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e: FocusEvent<HTMLTextAreaElement>) => {
              setFocused(false);
              onBlur?.(e);
            }}
            className={cn(
              "w-full bg-transparent px-3 pt-6 pb-2 text-base text-text-primary outline-none resize-none min-h-[80px]"
            )}
            {...props}
          />
        </div>
        <div className="flex justify-between mt-1 px-1">
          {error && <p className="text-xs text-danger">{error}</p>}
          {showCounter && maxLength && (
            <p
              className={cn(
                "text-xs ml-auto",
                currentLength >= maxLength
                  ? "text-danger"
                  : "text-text-secondary"
              )}
            >
              {currentLength}/{maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

export { Textarea, type TextareaProps };
