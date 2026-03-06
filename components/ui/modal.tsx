"use client";

import {
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export function Modal({ open, onClose, children, className }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  // Focus trap
  const handleTab = useCallback((e: KeyboardEvent) => {
    if (e.key !== "Tab" || !contentRef.current) return;

    const focusable = contentRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }, []);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleEscape);
      document.addEventListener("keydown", handleTab);

      // Focus first focusable element
      requestAnimationFrame(() => {
        const first = contentRef.current?.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        first?.focus();
      });
    }

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("keydown", handleTab);
      previousFocusRef.current?.focus();
    };
  }, [open, handleEscape, handleTab]);

  const handleOverlayClick = (e: MouseEvent) => {
    if (e.target === overlayRef.current) onClose();
  };

  if (!open) return null;

  return createPortal(
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-50 flex items-start tablet:items-center justify-center bg-overlay animate-[fadeIn_200ms_ease-out]"
    >
      <div
        ref={contentRef}
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative w-full max-w-[600px] overflow-y-auto bg-bg-primary",
          "min-h-screen rounded-none tablet:min-h-0 tablet:max-h-[90vh] tablet:rounded-2xl tablet:mx-4",
          "animate-[modalIn_200ms_ease-out]",
          className
        )}
      >
        <button
          onClick={onClose}
          className="absolute top-3 left-3 z-10 flex h-11 w-11 items-center justify-center rounded-full hover:bg-bg-tertiary transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="h-5 w-5 text-text-primary" />
        </button>
        {children}
      </div>
    </div>,
    document.body
  );
}

export type { ModalProps };
