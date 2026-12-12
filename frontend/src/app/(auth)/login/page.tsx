"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import { Spinner } from "@heroui/react";
import { Mail, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";
import { login } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";

const schema = z.object({
  email: z.email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");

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
      const result = await login(data);
      setUser(result.user);
      router.push("/documents");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Login failed");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-heading)] text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-[var(--app-foreground)]">
          Welcome back
        </h1>
        <p className="text-sm text-[var(--app-secondary)]">
          Sign in to access your workspace and indexed documents.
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
              autoComplete="email"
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

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="signin-password"
              className="text-xs font-medium text-[var(--app-foreground)]"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[var(--app-primary)] hover:underline dark:text-[var(--app-foreground)]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative flex items-center">
            <Lock
              size={17}
              className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]"
              aria-hidden="true"
            />
            <input
              id="signin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={!!errors.password}
              className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2.5 pl-10 pr-10 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 text-[var(--app-secondary)] hover:text-[var(--app-foreground)]"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {errors.password && (
            <span className="text-xs text-[var(--app-danger)]">
              {errors.password.message}
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--app-primary)] px-6 py-2.5 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-outline)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? <Spinner size="sm" /> : "Sign in"}
        </button>
      </form>

      <p className="text-center text-[13px] text-[var(--app-secondary)] lg:text-left">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="font-medium text-[var(--app-primary)] hover:underline dark:text-[var(--app-foreground)]"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
