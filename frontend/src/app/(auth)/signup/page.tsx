"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import { Spinner } from "@heroui/react";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { signup } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import {
  isPasswordValid,
  PASSWORD_POLICY_MESSAGE,
} from "@/lib/password-policy";
import { PasswordRequirements } from "@/components/auth/password-requirements";

const schema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.email("Please enter a valid email"),
    password: z.string().refine(isPasswordValid, PASSWORD_POLICY_MESSAGE),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type FormData = z.infer<typeof schema>;

export default function SignupPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const passwordValue = watch("password") ?? "";

  async function onSubmit(data: FormData) {
    setServerError("");
    try {
      const result = await signup({
        name: data.name,
        email: data.email,
        password: data.password,
      });
      setUser(result.user);
      setSuccess(true);
      setTimeout(() => router.push("/documents"), 1500);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Signup failed");
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-6 py-10 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--app-success-container)] text-[var(--app-on-success-container)]">
          <CheckCircle size={24} />
        </div>
        <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold text-[var(--app-foreground)]">
          Account created!
        </h2>
        <p className="text-sm text-[var(--app-secondary)]">
          Redirecting you to your document workspace...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-heading)] text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-[var(--app-foreground)]">
          Create an account
        </h1>
        <p className="text-sm text-[var(--app-secondary)]">
          Start chatting with your PDF, DOCX, and Markdown documents.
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
            Name
          </span>
          <div className="relative flex items-center">
            <User
              size={17}
              className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder="Elena Rostova"
              aria-invalid={!!errors.name}
              className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
              {...register("name")}
            />
          </div>
          {errors.name && (
            <span className="text-xs text-[var(--app-danger)]">
              {errors.name.message}
            </span>
          )}
        </label>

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
          <label
            htmlFor="signup-password"
            className="text-xs font-medium text-[var(--app-foreground)]"
          >
            Password
          </label>
          <div className="relative flex items-center">
            <Lock
              size={17}
              className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]"
              aria-hidden="true"
            />
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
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
          <PasswordRequirements password={passwordValue} />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="signup-confirm"
            className="text-xs font-medium text-[var(--app-foreground)]"
          >
            Confirm password
          </label>
          <div className="relative flex items-center">
            <RotateCcw
              size={17}
              className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]"
              aria-hidden="true"
            />
            <input
              id="signup-confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repeat your password"
              aria-invalid={!!errors.confirmPassword}
              className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
              {...register("confirmPassword")}
            />
          </div>
          {errors.confirmPassword && (
            <span className="text-xs text-[var(--app-danger)]">
              {errors.confirmPassword.message}
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--app-primary)] px-6 py-2.5 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-outline)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? <Spinner size="sm" /> : "Create account"}
        </button>
      </form>

      <p className="text-center text-[13px] text-[var(--app-secondary)] lg:text-left">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-[var(--app-primary)] hover:underline dark:text-[var(--app-foreground)]"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
