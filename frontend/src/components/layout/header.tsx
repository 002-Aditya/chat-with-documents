"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button, Dropdown, Avatar } from "@heroui/react";
import { FileText, MessageSquare, Settings, LogOut } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { useAuth } from "@/hooks/use-auth";

export function Header() {
  const { user, isAuthenticated, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/documents", label: "Documents", icon: FileText },
    { href: "/chat", label: "Chat", icon: MessageSquare },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--app-border)] bg-[var(--app-background)]/80 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link
            href={isAuthenticated ? "/documents" : "/login"}
            className="font-[family-name:var(--font-heading)] text-lg font-bold text-[var(--app-primary)]"
          >
            ChatDocs
          </Link>

          {isAuthenticated && (
            <nav className="hidden items-center gap-1 sm:flex">
              {navItems.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--app-primary)]/10 text-[var(--app-primary)]"
                        : "text-[var(--app-secondary)] hover:bg-[var(--app-surface)]"
                    }`}
                  >
                    <item.icon size={16} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {isAuthenticated && user && (
            <Dropdown>
              <Dropdown.Trigger>
                <Button isIconOnly variant="ghost" size="sm" aria-label="User menu">
                  <Avatar size="sm" className="h-7 w-7">
                    <Avatar.Fallback>{user.name.charAt(0)}</Avatar.Fallback>
                  </Avatar>
                </Button>
              </Dropdown.Trigger>
              <Dropdown.Popover>
                <Dropdown.Menu
                  aria-label="User actions"
                  onAction={(key) => {
                    if (key === "settings") router.push("/settings");
                    if (key === "logout") {
                      signOut();
                      router.push("/login");
                    }
                  }}
                >
                  <Dropdown.Section>
                    <Dropdown.Item key="settings" textValue="Settings">
                      <div className="flex items-center gap-2">
                        <Settings size={16} />
                        Settings
                      </div>
                    </Dropdown.Item>
                    <Dropdown.Item key="logout" textValue="Log out">
                      <div className="flex items-center gap-2 text-[var(--app-danger)]">
                        <LogOut size={16} />
                        Log out
                      </div>
                    </Dropdown.Item>
                  </Dropdown.Section>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>
          )}
        </div>
      </div>
    </header>
  );
}
