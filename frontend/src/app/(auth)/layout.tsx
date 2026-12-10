import { ThemeToggle } from "@/components/layout/theme-toggle";
import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-4 py-3">
        <Link
          href="/login"
          className="font-[family-name:var(--font-heading)] text-lg font-bold text-[var(--app-primary)]"
        >
          ChatDocs
        </Link>
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
