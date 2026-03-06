"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type ToastType = "success" | "error" | "info";

interface ToastData {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastProps {
  toast: ToastData;
  onDismiss: (id: string) => void;
}

const typeStyles: Record<ToastType, string> = {
  success: "bg-retweet",
  error: "bg-danger",
  info: "bg-accent",
};

export function Toast({ toast, onDismiss }: ToastProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setExiting(true), 2700);
    const removeTimer = setTimeout(() => onDismiss(toast.id), 3000);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, [toast.id, onDismiss]);

  return (
    <div
      className={cn(
        "px-4 py-3 rounded-lg text-white text-sm font-medium shadow-lg",
        exiting
          ? "animate-[toastOut_300ms_ease-in_forwards]"
          : "animate-[toastIn_200ms_ease-out]",
        typeStyles[toast.type]
      )}
      role="alert"
    >
      {toast.message}
    </div>
  );
}

export type { ToastData, ToastType };
