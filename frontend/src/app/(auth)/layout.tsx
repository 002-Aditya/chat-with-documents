"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  FileText,
  CheckCircle,
  Upload,
  FileSearch,
} from "lucide-react";
import { Spinner } from "@heroui/react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { BrandLogo } from "@/components/layout/brand-logo";
import { useAuth } from "@/hooks/use-auth";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isSignup = pathname.startsWith("/signup");
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.replace("/documents");
    }
  }, [loading, isAuthenticated, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--app-background)]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isAuthenticated) return null;

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[var(--app-background)] lg:grid-cols-2">
      {/* Left Split Panel: Brand & RAG Preview (Desktop) */}
      <section
        aria-label={isSignup ? "PaperTalk workspace highlights" : "PaperTalk overview"}
        className="hidden flex-col justify-between border-r border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] p-8 dark:bg-[var(--app-surface-low)] lg:flex"
      >
        <Link
          href="/login"
          className="flex w-fit items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-outline)]"
        >
          <BrandLogo />
        </Link>

        {isSignup ? (
          <div className="flex max-w-lg flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h2 className="font-[family-name:var(--font-heading)] text-[36px] font-semibold leading-[44px] tracking-[-0.5px] text-[var(--app-foreground)] text-balance">
                Build your searchable knowledge base.
              </h2>
              <p className="text-[15px] leading-[24px] text-[var(--app-secondary)] text-pretty">
                Upload PDFs, Word documents, and Markdown notes once—then ask
                questions across your entire library in seconds.
              </p>
            </div>

            <ul className="flex flex-col gap-4">
              <li className="flex items-start gap-4 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-4 dark:bg-[var(--app-background)]">
                <Upload
                  size={20}
                  className="mt-0.5 shrink-0 text-[var(--app-primary)] dark:text-[var(--app-foreground)]"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-[var(--app-foreground)]">
                    Multi-format indexing
                  </span>
                  <span className="text-[13px] leading-5 text-[var(--app-secondary)]">
                    Native parsing for .pdf, .docx, and .md files up to 10MB.
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-4 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-4 dark:bg-[var(--app-background)]">
                <FileSearch
                  size={20}
                  className="mt-0.5 shrink-0 text-[var(--app-primary)] dark:text-[var(--app-foreground)]"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-[var(--app-foreground)]">
                    Grounded RAG answers
                  </span>
                  <span className="text-[13px] leading-5 text-[var(--app-secondary)]">
                    Every answer is synthesized strictly from your indexed corpus.
                  </span>
                </div>
              </li>
            </ul>
          </div>
        ) : (
          <div className="flex max-w-lg flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h2 className="font-[family-name:var(--font-heading)] text-[36px] font-semibold leading-[44px] tracking-[-0.5px] text-[var(--app-foreground)] text-balance">
                Direct answers from your document corpus.
              </h2>
              <p className="text-[15px] leading-[24px] text-[var(--app-secondary)] text-pretty">
                Query policies, engineering specs, and handbooks in
                seconds—every answer is grounded in your uploaded files.
              </p>
            </div>

            <div className="flex flex-col gap-4 rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6 dark:bg-[var(--app-background)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--app-secondary)]">
                  Sample retrieval
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--app-success-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-on-success-container)]">
                  <CheckCircle size={12} aria-hidden="true" />
                  Verified
                </span>
              </div>
              <p className="text-sm leading-[22px] text-[var(--app-foreground)]">
                &ldquo;Full-time employees receive 20 days of paid time off per
                year, with up to 5 unused days carried over.&rdquo;
              </p>
              <div className="flex items-center gap-1.5 border-t border-[var(--app-outline-variant)]/60 pt-2 text-xs text-[var(--app-secondary)]">
                <FileText size={14} aria-hidden="true" />
                <span>Employee Handbook 2026.pdf</span>
              </div>
            </div>
          </div>
        )}

        <p className="text-[13px] text-[var(--app-secondary)]">
          Supported formats: .pdf, .docx, and .md
        </p>
      </section>

      {/* Right Split Panel: Auth Form */}
      <div className="flex flex-col bg-[var(--app-background)] p-4 sm:p-8">
        <header className="flex items-center justify-between lg:justify-end">
          <Link
            href="/login"
            className="flex items-center gap-2 lg:hidden"
          >
            <BrandLogo />
          </Link>

          <ThemeToggle />
        </header>

        <main className="mx-auto my-auto flex w-full max-w-md flex-col gap-6 py-6 sm:py-8">
          {/* Mobile Compact Value Banner */}
          <div className="flex flex-col gap-1 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] p-4 dark:bg-[var(--app-surface-low)] lg:hidden">
            <h2 className="font-[family-name:var(--font-heading)] text-[22px] font-semibold leading-[30px] text-[var(--app-foreground)] text-balance">
              {isSignup
                ? "Build your searchable knowledge base."
                : "Direct answers from your documents."}
            </h2>
            <p className="text-[13px] text-[var(--app-secondary)]">
              {isSignup
                ? "Native indexing for .pdf, .docx, and .md files."
                : "Query .pdf, .docx, and .md files in seconds."}
            </p>
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
