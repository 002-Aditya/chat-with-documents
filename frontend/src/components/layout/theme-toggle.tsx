"use client";

import { useTheme } from "next-themes";
import { useState, useEffect } from "react";
import { Sun, Moon, Monitor } from "lucide-react";
import { InstantTooltip } from "@/components/ui/instant-tooltip";

const themes = [
  { key: "light", icon: Sun, label: "Light" },
  { key: "dark", icon: Moon, label: "Dark" },
  { key: "system", icon: Monitor, label: "System" },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-9 w-9" />;

  const current = themes.find((t) => t.key === theme) || themes[2];
  const next = themes[(themes.indexOf(current) + 1) % themes.length];

  return (
    <InstantTooltip
      content={`Switch to ${next.label} theme`}
      placement="bottom"
      align="end"
    >
      <button
        type="button"
        onClick={() => setTheme(next.key)}
        aria-label={`Switch to ${next.label} theme`}
        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-[var(--app-secondary)] transition-colors duration-120 hover:bg-[var(--app-surface-container)] hover:text-[var(--app-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-outline)]"
      >
        <current.icon size={17} aria-hidden="true" />
      </button>
    </InstantTooltip>
  );
}
