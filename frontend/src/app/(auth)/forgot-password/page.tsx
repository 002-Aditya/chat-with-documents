"use client";

import { useState, useRef, useEffect, type KeyboardEvent, type ClipboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import { Spinner } from "@heroui/react";
import { Mail, ArrowLeft, Lock, AlertCircle, CheckCircle } from "lucide-react";
import { sendOtp, resetPassword } from "@/lib/api";
import {
  isPasswordValid,
  PASSWORD_POLICY_MESSAGE,
} from "@/lib/password-policy";
import { PasswordRequirements } from "@/components/auth/password-requirements";

const emailSchema = z.object({
  email: z.email("Please enter a valid email"),
});

const resetSchema = z.object({
  newPassword: z.string().refine(isPasswordValid, PASSWORD_POLICY_MESSAGE),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type EmailForm = z.infer<typeof emailSchema>;
type ResetForm = z.infer<typeof resetSchema>;

const OTP_LENGTH = 6;

function OtpInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled: boolean }) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function handleChange(idx: number, char: string) {
    if (!/^\d?$/.test(char)) return;
    const arr = value.split("");
    arr[idx] = char;
    const next = arr.join("").slice(0, OTP_LENGTH);
    onChange(next);
    if (char && idx < OTP_LENGTH - 1) {
      inputs.current[idx + 1]?.focus();
    }
  }

  function handleKeyDown(idx: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !value[idx] && idx > 0) {
      inputs.current[idx - 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    onChange(pasted);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputs.current[focusIdx]?.focus();
  }

  return (
    <div className="flex justify-center gap-2">
      {Array.from({ length: OTP_LENGTH }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { inputs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          disabled={disabled}
          value={value[i] || ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          className="h-12 w-11 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-center text-xl font-semibold text-[var(--app-foreground)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)] disabled:opacity-60"
          aria-label={`Digit ${i + 1}`}
        />
      ))}
    </div>
  );
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp" | "done">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [serverError, setServerError] = useState("");
  const [sending, setSending] = useState(false);

  const emailForm = useForm<EmailForm>({ resolver: zodResolver(emailSchema) });
  const resetForm = useForm<ResetForm>({ resolver: zodResolver(resetSchema) });

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  async function onSendOtp(data: EmailForm) {
    setServerError("");
    setSending(true);
    try {
      const { expirySeconds } = await sendOtp(data.email);
      setEmail(data.email);
      setCountdown(expirySeconds);
      setStep("otp");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to send code");
    } finally {
      setSending(false);
    }
  }

  async function onResend() {
    setServerError("");
    setSending(true);
    try {
      const { expirySeconds } = await sendOtp(email);
      setCountdown(expirySeconds);
      setOtp("");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to resend code");
    } finally {
      setSending(false);
    }
  }

  async function onResetPassword(data: ResetForm) {
    setServerError("");
    try {
      await resetPassword(email, otp, data.newPassword);
      setStep("done");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to reset password");
    }
  }

  if (step === "done") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-6 py-10 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--app-success-container)] text-[var(--app-on-success-container)]">
          <CheckCircle size={24} />
        </div>
        <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold text-[var(--app-foreground)]">
          Password reset successful
        </h2>
        <p className="text-sm text-[var(--app-secondary)]">
          You can now sign in with your new password.
        </p>
        <button
          onClick={() => router.push("/login")}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--app-primary)] px-5 py-2.5 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity hover:opacity-90"
        >
          Go to sign in
        </button>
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
          {step === "email"
            ? "Enter your email and we'll send you a verification code."
            : "Enter the 6-digit code sent to your email."}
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

      {step === "email" && (
        <form noValidate onSubmit={emailForm.handleSubmit(onSendOtp)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--app-foreground)]">Email</span>
            <div className="relative flex items-center">
              <Mail size={17} className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]" aria-hidden="true" />
              <input
                type="email"
                inputMode="email"
                placeholder="you@company.com"
                aria-invalid={!!emailForm.formState.errors.email}
                className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
                {...emailForm.register("email")}
              />
            </div>
            {emailForm.formState.errors.email && (
              <span className="text-xs text-[var(--app-danger)]">{emailForm.formState.errors.email.message}</span>
            )}
          </label>
          <button
            type="submit"
            disabled={sending}
            className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--app-primary)] px-6 py-2.5 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending ? <Spinner size="sm" /> : "Send verification code"}
          </button>
        </form>
      )}

      {step === "otp" && (
        <div className="flex flex-col gap-5">
          <div className="rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-4 py-3">
            <p className="text-center text-sm text-[var(--app-secondary)]">
              Code sent to <span className="font-medium text-[var(--app-foreground)]">{email}</span>
            </p>
            {countdown > 0 && (
              <p className="mt-1 text-center text-xs text-[var(--app-secondary)]">
                Expires in <span className="font-semibold tabular-nums text-[var(--app-foreground)]">{countdown}s</span>
              </p>
            )}
          </div>

          <OtpInput value={otp} onChange={setOtp} disabled={resetForm.formState.isSubmitting} />

          <form noValidate onSubmit={resetForm.handleSubmit(onResetPassword)} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--app-foreground)]">New password</span>
              <div className="relative flex items-center">
                <Lock size={17} className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]" aria-hidden="true" />
                <input
                  type="password"
                  placeholder="Min. 8 characters"
                  className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
                  {...resetForm.register("newPassword")}
                />
              </div>
              {resetForm.formState.errors.newPassword && (
                <span className="text-xs text-[var(--app-danger)]">{resetForm.formState.errors.newPassword.message}</span>
              )}
              <PasswordRequirements password={resetForm.watch("newPassword") ?? ""} />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--app-foreground)]">Confirm password</span>
              <div className="relative flex items-center">
                <Lock size={17} className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]" aria-hidden="true" />
                <input
                  type="password"
                  placeholder="Repeat your password"
                  className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
                  {...resetForm.register("confirmPassword")}
                />
              </div>
              {resetForm.formState.errors.confirmPassword && (
                <span className="text-xs text-[var(--app-danger)]">{resetForm.formState.errors.confirmPassword.message}</span>
              )}
            </label>

            <button
              type="submit"
              disabled={otp.length < OTP_LENGTH || resetForm.formState.isSubmitting}
              className="mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--app-primary)] px-6 py-2.5 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resetForm.formState.isSubmitting ? <Spinner size="sm" /> : "Reset password"}
            </button>
          </form>

          <div className="flex items-center justify-between text-[13px]">
            <button
              type="button"
              onClick={onResend}
              disabled={countdown > 0 || sending}
              className="font-medium text-[var(--app-primary)] hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-[var(--app-foreground)]"
            >
              {sending ? "Sending..." : "Resend code"}
            </button>
            <button
              type="button"
              onClick={() => { setStep("email"); setOtp(""); setServerError(""); }}
              className="text-[var(--app-secondary)] hover:underline"
            >
              Change email
            </button>
          </div>
        </div>
      )}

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
