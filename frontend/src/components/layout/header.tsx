"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Dropdown } from "@heroui/react";
import { FileText, FolderOpen, MessageSquare, Settings, LogOut } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { useAuth } from "@/hooks/use-auth";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function Header() {
  const { user, isAuthenticated, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/documents", label: "Documents", icon: FolderOpen },
    { href: "/chat", label: "Chat", icon: MessageSquare },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--app-outline-variant)] bg-[var(--app-background)]">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:h-16 sm:px-8">
        <div className="flex items-center gap-8">
          <Link
            href={isAuthenticated ? "/documents" : "/login"}
            className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-outline)] rounded-md"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--app-primary)] text-[var(--app-primary-foreground)] dark:bg-[var(--app-surface-container)] dark:text-[var(--app-foreground)]">
              <FileText size={17} aria-hidden="true" />
            </span>
            <span className="font-[family-name:var(--font-heading)] text-[18px] font-semibold tracking-tight text-[var(--app-foreground)]">
              ChatDocs
            </span>
          </Link>

          {isAuthenticated && (
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 sm:flex"
            >
              {navItems.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex items-center gap-2 rounded-[10px] px-3.5 py-1.5 text-sm font-medium transition-colors duration-120 ${
                      isActive
                        ? "bg-[var(--app-surface-container)] text-[var(--app-foreground)]"
                        : "text-[var(--app-secondary)] hover:bg-[var(--app-surface-container)]/60 hover:text-[var(--app-foreground)]"
                    }`}
                  >
                    <item.icon size={17} aria-hidden="true" />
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
              <Dropdown.Trigger aria-label="User menu">
                <span className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[var(--app-primary)] text-xs font-medium text-[var(--app-primary-foreground)] transition-opacity hover:opacity-90 dark:bg-[var(--app-surface-container)] dark:text-[var(--app-foreground)]">
                  {getInitials(user.name)}
                </span>
              </Dropdown.Trigger>
              <Dropdown.Popover>
                <Dropdown.Menu
                  aria-label="User actions"
                  onAction={(key) => {
                    if (key === "settings") router.push("/settings");
                    if (key === "logout") {
                      signOut().then(() => router.push("/login"));
                    }
                  }}
                >
                  <Dropdown.Section>
                    <Dropdown.Item id="settings" textValue="Settings">
                      <div className="flex items-center gap-2">
                        <Settings size={16} />
                        Settings
                      </div>
                    </Dropdown.Item>
                    <Dropdown.Item id="logout" textValue="Log out">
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

      {/* Mobile primary navigation bar */}
      {isAuthenticated && (
        <nav
          aria-label="Mobile primary navigation"
          className="grid grid-cols-2 gap-1 px-4 pb-2 sm:hidden"
        >
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-sm font-medium transition-colors duration-120 ${
                  isActive
                    ? "bg-[var(--app-surface-container)] text-[var(--app-foreground)]"
                    : "text-[var(--app-secondary)] hover:bg-[var(--app-surface-container)]/60 hover:text-[var(--app-foreground)]"
                }`}
              >
                <item.icon size={17} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
