"use client";

import { useTheme } from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";

const themes = [
  {
    value: "dark" as const,
    label: "Dark",
    description: "Dark background with light text",
    colors: {
      bg: "#000000",
      secondary: "#16181C",
      text: "#E7E9EA",
      textSecondary: "#71767B",
      border: "#2F3336",
      accent: "#1D9BF0",
    },
  },
  {
    value: "light" as const,
    label: "Light",
    description: "Light background with dark text",
    colors: {
      bg: "#FFFFFF",
      secondary: "#F7F9F9",
      text: "#0F1419",
      textSecondary: "#536471",
      border: "#EFF3F4",
      accent: "#1D9BF0",
    },
  },
] as const;

export function SettingsDisplayForm() {
  const { theme, setTheme } = useTheme();

  return (
    <div>
      <div className="px-4 py-4 border-b border-border-default">
        <h2 className="text-lg font-bold text-text-primary mb-1">Display</h2>
        <p className="text-[13px] text-text-secondary">
          Manage your color theme preference.
        </p>
      </div>

      <div className="px-4 py-4">
        <h3 className="text-[15px] font-bold text-text-primary mb-4">Theme</h3>

        <div className="grid grid-cols-1 gap-3">
          {themes.map((t) => {
            const isSelected = theme === t.value;
            return (
              <button
                key={t.value}
                onClick={() => setTheme(t.value)}
                className={cn(
                  "flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer text-left",
                  isSelected
                    ? "border-accent bg-accent/5"
                    : "border-border-default hover:border-text-secondary/30"
                )}
              >
                {/* Preview swatch */}
                <div
                  className="shrink-0 w-[64px] h-[48px] rounded-lg overflow-hidden border"
                  style={{
                    borderColor: t.colors.border,
                    backgroundColor: t.colors.bg,
                  }}
                >
                  <div className="p-1.5 h-full flex flex-col justify-between">
                    <div
                      className="h-1.5 w-8 rounded-full"
                      style={{ backgroundColor: t.colors.text }}
                    />
                    <div
                      className="h-1 w-6 rounded-full"
                      style={{ backgroundColor: t.colors.textSecondary }}
                    />
                    <div
                      className="h-1.5 w-4 rounded-full"
                      style={{ backgroundColor: t.colors.accent }}
                    />
                  </div>
                </div>

                {/* Label and description */}
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold text-text-primary">
                    {t.label}
                  </p>
                  <p className="text-[13px] text-text-secondary">
                    {t.description}
                  </p>
                </div>

                {/* Radio indicator */}
                <div
                  className={cn(
                    "shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                    isSelected ? "border-accent" : "border-text-secondary/40"
                  )}
                >
                  {isSelected && (
                    <div className="w-2.5 h-2.5 rounded-full bg-accent" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
