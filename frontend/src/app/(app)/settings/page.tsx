"use client";

import { useState, useRef, useEffect, type KeyboardEvent, type ClipboardEvent } from "react";
import { useTheme } from "next-themes";
import { Select, Label, ListBox, ListBoxItem, Spinner } from "@heroui/react";
import { Sun, Moon, Monitor, KeyRound, AlertCircle, CheckCircle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { sendOtp, resetPassword } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import {
  isPasswordValid,
  PASSWORD_POLICY_MESSAGE,
} from "@/lib/password-policy";
import { PasswordRequirements } from "@/components/auth/password-requirements";

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
      <div>
        <h1 className="font-[family-name:var(--font-heading)] text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-[var(--app-foreground)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--app-secondary)]">
          Manage your profile details and workspace appearance.
        </p>
      </div>

      <section className="rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-[15px] font-medium text-[var(--app-foreground)]">
          Profile
        </h2>
        <div className="flex flex-col gap-2.5 text-sm">
          <div className="flex items-center justify-between border-b border-[var(--app-outline-variant)]/50 pb-2.5">
            <span className="text-[var(--app-secondary)]">Name</span>
            <span className="font-medium text-[var(--app-foreground)]">
              {user?.name}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--app-secondary)]">Email</span>
            <span className="font-medium text-[var(--app-foreground)]">
              {user?.email}
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-[15px] font-medium text-[var(--app-foreground)]">
          Appearance
        </h2>
        <Select
          selectedKey={theme ?? "system"}
          onSelectionChange={(key) => setTheme(key as string)}
          className="max-w-xs"
          aria-label="Select theme"
        >
          <Label>Theme</Label>
          <Select.Trigger className="h-9 min-h-9 w-full items-center justify-between rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-background)] px-3.5 pe-9 text-sm text-[var(--app-foreground)] shadow-none transition-colors hover:border-[var(--app-primary)]">
            <Select.Value className="text-sm text-[var(--app-foreground)]" />
            <Select.Indicator className="end-3 text-[var(--app-secondary)]" />
          </Select.Trigger>
          <Select.Popover className="rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-1 shadow-lg">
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
      </section>

      <ResetPasswordSection email={user?.email} />
    </div>
  );
}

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
    <div className="flex gap-2">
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
          className="h-11 w-10 rounded-lg border border-[var(--app-outline-variant)] bg-[var(--app-background)] text-center text-lg font-semibold text-[var(--app-foreground)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)] disabled:opacity-60"
          aria-label={`Digit ${i + 1}`}
        />
      ))}
    </div>
  );
}

function ResetPasswordSection({ email }: { email?: string }) {
  const { signOut } = useAuth();
  const toast = useToast();
  const [step, setStep] = useState<"idle" | "otp" | "done">("idle");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  async function handleSendOtp() {
    if (!email) return;
    setError("");
    setLoading(true);
    try {
      const { expirySeconds } = await sendOtp(email);
      setCountdown(expirySeconds);
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send code");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!email) return;
    setError("");
    setLoading(true);
    try {
      const { expirySeconds } = await sendOtp(email);
      setCountdown(expirySeconds);
      setOtp("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend code");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    if (!email) return;
    setError("");
    if (!isPasswordValid(newPassword)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email, otp, newPassword);
      setStep("done");
      toast.success("Password changed! Please sign in again.");
      setTimeout(() => signOut(), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setLoading(false);
    }
  }

  function handleCancel() {
    setStep("idle");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setCountdown(0);
  }

  return (
    <section className="rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6">
      <h2 className="mb-4 font-[family-name:var(--font-heading)] text-[15px] font-medium text-[var(--app-foreground)]">
        Security
      </h2>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-[var(--app-danger)]/30 bg-[var(--app-danger-container)] px-3 py-2.5 text-[13px] text-[var(--app-on-danger-container)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {step === "idle" && (
        <button
          onClick={handleSendOtp}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--app-outline-variant)] bg-[var(--app-background)] px-4 py-2 text-sm font-medium text-[var(--app-foreground)] transition-colors hover:bg-[var(--app-surface-container)] disabled:opacity-60"
        >
          {loading ? <Spinner size="sm" /> : <KeyRound size={16} />}
          Reset password
        </button>
      )}

      {step === "otp" && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[var(--app-secondary)]">
            A 6-digit code has been sent to <span className="font-medium text-[var(--app-foreground)]">{email}</span>
            {countdown > 0 && (
              <span className="ml-1 tabular-nums">({countdown}s)</span>
            )}
          </p>

          <OtpInput value={otp} onChange={setOtp} disabled={loading} />

          <div className="flex flex-col gap-3">
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-background)] py-2.5 px-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
            />
            <PasswordRequirements password={newPassword} />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-background)] py-2.5 px-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleReset}
              disabled={otp.length < OTP_LENGTH || !isPasswordValid(newPassword) || loading}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--app-primary)] px-5 py-2 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Spinner size="sm" /> : "Confirm"}
            </button>
            <button
              onClick={handleCancel}
              disabled={loading}
              className="text-sm text-[var(--app-secondary)] hover:underline"
            >
              Cancel
            </button>
            <button
              onClick={handleResend}
              disabled={countdown > 0 || loading}
              className="ml-auto text-xs font-medium text-[var(--app-primary)] hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-[var(--app-foreground)]"
            >
              Resend code
            </button>
          </div>
        </div>
      )}

      {step === "done" && (
        <div className="flex items-center gap-2 text-sm text-[var(--app-success)]">
          <CheckCircle size={16} />
          <span>Password changed. Redirecting to sign in...</span>
        </div>
      )}
    </section>
  );
}
