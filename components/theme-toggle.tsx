"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type Theme = "light" | "dark";

/**
 * Works with the inline boot script in app/layout.tsx: the class is already on
 * <html> before first paint, so there is no light/dark flash. The icon is chosen
 * with CSS rather than React state so the server and client markup match.
 */
export function ThemeToggle({ labels, className }: { labels: { light: string; dark: string }; className?: string }) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  function toggle() {
    const next: Theme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem("bazari-theme", next);
    } catch {
      /* storage can be unavailable in private mode; the toggle still works */
    }
    setTheme(next);
  }

  const nextLabel = theme === "dark" ? labels.light : labels.dark;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={nextLabel}
      title={nextLabel}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-full text-ink/80 transition hover:bg-brand-soft hover:text-brand",
        className,
      )}
    >
      <Sun className="hidden h-[18px] w-[18px] dark:block" aria-hidden="true" />
      <Moon className="h-[18px] w-[18px] dark:hidden" aria-hidden="true" />
    </button>
  );
}
