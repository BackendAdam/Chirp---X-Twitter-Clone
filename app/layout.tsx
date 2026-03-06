import type { Metadata } from "next";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import { SupabaseProvider } from "@/components/providers/supabase-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Twitter Clone",
  description: "A full-stack Twitter/X clone",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-[200] focus:top-2 focus:left-2 focus:px-4 focus:py-2 focus:bg-accent focus:text-white focus:rounded-md"
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <SupabaseProvider>
            <ToastProvider>{children}</ToastProvider>
          </SupabaseProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
