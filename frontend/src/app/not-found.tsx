import Link from "next/link";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-[family-name:var(--font-heading)] text-6xl font-bold text-[var(--app-primary)]">
        404
      </h1>
      <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">
        Page not found
      </h2>
      <p className="max-w-md text-[var(--app-secondary)]">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-lg bg-[var(--app-primary)] px-4 py-2 font-[family-name:var(--font-heading)] font-semibold text-[var(--app-primary-foreground)]"
      >
        <Home size={16} />
        Go home
      </Link>
    </div>
  );
}
