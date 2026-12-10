"use client";

import { useTheme } from "next-themes";
import { useState, useEffect } from "react";
import { Button, Tooltip } from "@heroui/react";
import { Sun, Moon, Monitor } from "lucide-react";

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
    <Tooltip delay={0}>
      <Tooltip.Trigger>
        <Button
          isIconOnly
          variant="ghost"
          size="sm"
          onPress={() => setTheme(next.key)}
          aria-label={`Switch to ${next.label} theme`}
        >
          <current.icon size={18} />
        </Button>
      </Tooltip.Trigger>
      <Tooltip.Content>Switch to {next.label} theme</Tooltip.Content>
    </Tooltip>
  );
}
