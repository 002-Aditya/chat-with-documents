"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import { Spinner } from "@heroui/react";
import { Mail, ArrowLeft, CheckCircle, AlertCircle } from "lucide-react";

// forgotPassword is not yet implemented in the backend
async function forgotPassword(_email: string): Promise<void> {
  await new Promise((r) => setTimeout(r, 500));
}

const schema = z.object({
  email: z.email("Please enter a valid email"),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setServerError("");
    try {
      await forgotPassword(data.email);
      setSuccess(true);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Failed to send reset email"
      );
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-6 py-10 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--app-success-container)] text-[var(--app-on-success-container)]">
          <CheckCircle size={24} />
        </div>
        <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold text-[var(--app-foreground)]">
          Check your email
        </h2>
        <p className="text-sm text-[var(--app-secondary)]">
          We&apos;ve sent a password reset link to your email address.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--app-primary)] hover:underline dark:text-[var(--app-foreground)]"
        >
          <ArrowLeft size={14} />
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-heading)] text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-[var(--app-foreground)]">
          Reset password
        </h1>
        <p className="text-sm text-[var(--app-secondary)]">
          Enter your email and we&apos;ll send you a reset link.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[var(--app-danger)]/30 bg-[var(--app-danger-container)] px-4 py-3 text-[13px] text-[var(--app-on-danger-container)]"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-4"
      >
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-[var(--app-foreground)]">
            Email
          </span>
          <div className="relative flex items-center">
            <Mail
              size={17}
              className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]"
              aria-hidden="true"
            />
            <input
              type="email"
              inputMode="email"
              placeholder="you@company.com"
              aria-invalid={!!errors.email}
              className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
              {...register("email")}
            />
          </div>
          {errors.email && (
            <span className="text-xs text-[var(--app-danger)]">
              {errors.email.message}
            </span>
          )}
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--app-primary)] px-6 py-2.5 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-outline)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? <Spinner size="sm" /> : "Send reset link"}
        </button>
      </form>

      <p className="text-center text-[13px] text-[var(--app-secondary)] lg:text-left">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-medium text-[var(--app-primary)] hover:underline dark:text-[var(--app-foreground)]"
        >
          <ArrowLeft size={14} />
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
