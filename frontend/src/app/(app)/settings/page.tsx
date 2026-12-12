"use client";

import { useTheme } from "next-themes";
import { Select, Label, ListBox, ListBoxItem } from "@heroui/react";
import { Sun, Moon, Monitor } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
      <div>
        <h1 className="font-[family-name:var(--font-heading)] text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-[var(--app-foreground)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--app-secondary)]">
          Manage your profile details and workspace appearance.
        </p>
      </div>

      <section className="rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-[15px] font-medium text-[var(--app-foreground)]">
          Profile
        </h2>
        <div className="flex flex-col gap-2.5 text-sm">
          <div className="flex items-center justify-between border-b border-[var(--app-outline-variant)]/50 pb-2.5">
            <span className="text-[var(--app-secondary)]">Name</span>
            <span className="font-medium text-[var(--app-foreground)]">
              {user?.name}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--app-secondary)]">Email</span>
            <span className="font-medium text-[var(--app-foreground)]">
              {user?.email}
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-[15px] font-medium text-[var(--app-foreground)]">
          Appearance
        </h2>
        <Select
          selectedKey={theme ?? "system"}
          onSelectionChange={(key) => setTheme(key as string)}
          className="max-w-xs"
          aria-label="Select theme"
        >
          <Label>Theme</Label>
          <Select.Trigger className="h-9 min-h-9 w-full items-center justify-between rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-background)] px-3.5 pe-9 text-sm text-[var(--app-foreground)] shadow-none transition-colors hover:border-[var(--app-primary)]">
            <Select.Value className="text-sm text-[var(--app-foreground)]" />
            <Select.Indicator className="end-3 text-[var(--app-secondary)]" />
          </Select.Trigger>
          <Select.Popover className="rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-1 shadow-lg">
            <ListBox>
              <ListBoxItem id="light" textValue="Light">
                <div className="flex items-center gap-2">
                  <Sun size={16} />
                  Light
                </div>
              </ListBoxItem>
              <ListBoxItem id="dark" textValue="Dark">
                <div className="flex items-center gap-2">
                  <Moon size={16} />
                  Dark
                </div>
              </ListBoxItem>
              <ListBoxItem id="system" textValue="System">
                <div className="flex items-center gap-2">
                  <Monitor size={16} />
                  System
                </div>
              </ListBoxItem>
            </ListBox>
          </Select.Popover>
        </Select>
      </section>
    </div>
  );
}
