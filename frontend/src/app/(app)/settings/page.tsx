"use client";

import { useTheme } from "next-themes";
import {
  Card,
  Select,
  Label,
  ListBox,
  ListBoxItem,
} from "@heroui/react";
import { Sun, Moon, Monitor } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="mb-6 font-[family-name:var(--font-heading)] text-2xl font-bold">
        Settings
      </h1>

      <Card className="mb-6">
        <Card.Header>
          <Card.Title className="font-[family-name:var(--font-heading)] font-semibold">
            Profile
          </Card.Title>
        </Card.Header>
        <Card.Content>
          <div className="flex flex-col gap-2 text-sm">
            <div>
              <span className="text-[var(--app-secondary)]">Name: </span>
              <span className="font-medium">{user?.name}</span>
            </div>
            <div>
              <span className="text-[var(--app-secondary)]">Email: </span>
              <span className="font-medium">{user?.email}</span>
            </div>
          </div>
        </Card.Content>
      </Card>

      <Card className="mb-6">
        <Card.Header>
          <Card.Title className="font-[family-name:var(--font-heading)] font-semibold">
            Appearance
          </Card.Title>
        </Card.Header>
        <Card.Content>
          <Select
            selectedKey={theme ?? "system"}
            onSelectionChange={(key) => setTheme(key as string)}
            className="max-w-xs"
            aria-label="Select theme"
          >
            <Label>Theme</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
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
        </Card.Content>
      </Card>
    </div>
  );
}
