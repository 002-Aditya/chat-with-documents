"use client";

import {
  useState,
  useRef,
  useEffect,
  type KeyboardEvent,
  type ClipboardEvent,
} from "react";
import { useTheme } from "next-themes";
import { Spinner } from "@heroui/react";
import {
  Sun,
  Moon,
  Monitor,
  KeyRound,
  AlertCircle,
  CheckCircle,
  Mail,
  Shield,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  Check,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { sendOtp, resetPassword } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import {
  isPasswordValid,
  PASSWORD_POLICY_MESSAGE,
} from "@/lib/password-policy";
import { PasswordRequirements } from "@/components/auth/password-requirements";

const THEME_OPTIONS = [
  { id: "light", label: "Light", description: "Crisp daylight palette", Icon: Sun },
  { id: "dark", label: "Dark", description: "Low-glare dark mode", Icon: Moon },
  { id: "system", label: "System", description: "Match device setting", Icon: Monitor },
] as const;

function getInitials(name?: string): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function formatMemberSince(dateStr?: string): string {
  if (!dateStr) return "Active account";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Active account";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTheme = mounted ? (theme ?? "system") : "system";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
      {/* Page Header */}
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-heading)] text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-[var(--app-foreground)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--app-secondary)]">
          Manage your profile, workspace appearance, and account security.
        </p>
      </div>

      {/* Top Grid: Profile + Appearance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile Card */}
        <section
          aria-labelledby="settings-profile-heading"
          className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6"
        >
          <div className="flex items-center gap-4">
            <div className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--app-primary)] font-[family-name:var(--font-heading)] text-lg font-semibold text-[var(--app-primary-foreground)]">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="settings-profile-heading"
                  className="truncate font-[family-name:var(--font-heading)] text-base font-semibold text-[var(--app-foreground)]"
                >
                  {user?.name || "Workspace Member"}
                </h2>
                <span className="inline-flex items-center rounded-full bg-[var(--app-success-container)] px-2 py-0.5 text-[11px] font-medium text-[var(--app-on-success-container)]">
                  Active
                </span>
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[var(--app-secondary)]">
                <Mail size={13} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{user?.email || "—"}</span>
              </p>
            </div>
          </div>

          <dl className="flex flex-col gap-2.5 border-t border-[var(--app-outline-variant)]/60 pt-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[var(--app-secondary)]">Display name</dt>
              <dd className="truncate font-medium text-[var(--app-foreground)]">
                {user?.name || "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[var(--app-secondary)]">Email address</dt>
              <dd className="truncate font-medium text-[var(--app-foreground)]">
                {user?.email || "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[var(--app-secondary)]">Member since</dt>
              <dd className="font-medium text-[var(--app-foreground)] tabular-nums">
                {formatMemberSince(user?.createdAt)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Appearance Card */}
        <section
          aria-labelledby="settings-appearance-heading"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6"
        >
          <div className="flex flex-col gap-1">
            <h2
              id="settings-appearance-heading"
              className="font-[family-name:var(--font-heading)] text-[15px] font-semibold text-[var(--app-foreground)]"
            >
              Appearance
            </h2>
            <p className="text-xs leading-5 text-[var(--app-secondary)]">
              Choose how PaperTalk looks on this device.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Select theme"
            className="grid grid-cols-3 gap-2.5"
          >
            {THEME_OPTIONS.map(({ id, label, description, Icon }) => {
              const selected = activeTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTheme(id)}
                  className={`relative flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-primary)] ${
                    selected
                      ? "border-[var(--app-primary)] bg-[var(--app-surface-container)]/60 text-[var(--app-foreground)]"
                      : "border-[var(--app-outline-variant)] bg-[var(--app-background)] text-[var(--app-secondary)] hover:border-[var(--app-primary)] hover:text-[var(--app-foreground)]"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                        selected
                          ? "bg-[var(--app-primary)] text-[var(--app-primary-foreground)]"
                          : "bg-[var(--app-surface-container)] text-[var(--app-foreground)]"
                      }`}
                    >
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    {selected && (
                      <Check
                        size={14}
                        className="text-[var(--app-primary)]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--app-foreground)]">
                      {label}
                    </p>
                    <p className="mt-0.5 hidden text-[11px] leading-4 text-[var(--app-secondary)] sm:block">
                      {description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Security & Password */}
      <ResetPasswordSection email={user?.email} />

      {/* Session Card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-[family-name:var(--font-heading)] text-[15px] font-semibold text-[var(--app-foreground)]">
            Session
          </h2>
          <p className="text-xs text-[var(--app-secondary)]">
            Sign out of your current workspace session on this browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--app-danger)]/40 bg-[var(--app-danger-container)]/40 px-4 py-2 text-sm font-medium text-[var(--app-danger)] transition-colors hover:bg-[var(--app-danger-container)]"
        >
          <LogOut size={15} aria-hidden="true" />
          Sign out
        </button>
      </section>
    </div>
  );
}

const OTP_LENGTH = 6;

function OtpInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
}) {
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
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    onChange(pasted);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputs.current[focusIdx]?.focus();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: OTP_LENGTH }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            inputs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          disabled={disabled}
          value={value[i] || ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          className="h-11 w-10 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-background)] text-center text-lg font-semibold text-[var(--app-foreground)] transition-colors focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)] disabled:opacity-60"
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
  const [showPassword, setShowPassword] = useState(false);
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
      setError(
        err instanceof Error ? err.message : "Failed to reset password"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleCancel() {
    setStep("idle");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setError("");
    setCountdown(0);
  }

  const passwordsMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <section
      aria-labelledby="settings-security-heading"
      className="rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6"
    >
      <div className="mb-4 flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--app-surface-container)] text-[var(--app-primary)]">
          <Shield size={17} aria-hidden="true" />
        </span>
        <div>
          <h2
            id="settings-security-heading"
            className="font-[family-name:var(--font-heading)] text-[15px] font-semibold text-[var(--app-foreground)]"
          >
            Security
          </h2>
          <p className="mt-0.5 text-xs text-[var(--app-secondary)]">
            Update your password using a 6-digit verification code sent to your
            email.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-[var(--app-danger)]/30 bg-[var(--app-danger-container)] px-3.5 py-2.5 text-[13px] text-[var(--app-on-danger-container)]"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {step === "idle" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--app-outline-variant)]/70 bg-[var(--app-background)] px-4 py-3.5">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-[var(--app-foreground)]">
              Account password
            </span>
            <span className="text-xs text-[var(--app-secondary)]">
              Protected by strong complexity rules
            </span>
          </div>
          <button
            type="button"
            onClick={handleSendOtp}
            disabled={loading || !email}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-4 py-2 text-sm font-medium text-[var(--app-foreground)] transition-colors hover:border-[var(--app-primary)] hover:bg-[var(--app-surface-container)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Spinner size="sm" /> : <KeyRound size={15} aria-hidden="true" />}
            Reset password
          </button>
        </div>
      )}

      {step === "otp" && (
        <div className="flex flex-col gap-4 rounded-xl border border-[var(--app-outline-variant)]/70 bg-[var(--app-background)] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-[var(--app-secondary)]">
              Code sent to{" "}
              <span className="font-medium text-[var(--app-foreground)]">
                {email}
              </span>
            </p>
            {countdown > 0 && (
              <span className="rounded-full bg-[var(--app-surface-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-foreground)] tabular-nums">
                Expires in {countdown}s
              </span>
            )}
          </div>

          <OtpInput value={otp} onChange={setOtp} disabled={loading} />

          <div className="flex max-w-md flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="settings-new-password"
                className="text-xs font-medium text-[var(--app-foreground)]"
              >
                New password
              </label>
              <div className="relative flex items-center">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]"
                  aria-hidden="true"
                />
                <input
                  id="settings-new-password"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password"
                  className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2.5 pl-10 pr-10 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 cursor-pointer text-[var(--app-secondary)] hover:text-[var(--app-foreground)]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <PasswordRequirements password={newPassword} />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="settings-confirm-password"
                className="text-xs font-medium text-[var(--app-foreground)]"
              >
                Confirm new password
              </label>
              <div className="relative flex items-center">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 text-[var(--app-secondary)]"
                  aria-hidden="true"
                />
                <input
                  id="settings-confirm-password"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
                />
              </div>
              {passwordsMismatch && (
                <span className="text-xs text-[var(--app-danger)]">
                  Passwords do not match
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleReset}
              disabled={
                otp.length < OTP_LENGTH ||
                !isPasswordValid(newPassword) ||
                passwordsMismatch ||
                loading
              }
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--app-primary)] px-5 py-2 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Spinner size="sm" /> : "Confirm"}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={loading}
              className="cursor-pointer rounded-full px-3 py-2 text-sm text-[var(--app-secondary)] hover:bg-[var(--app-surface-container)] hover:text-[var(--app-foreground)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={countdown > 0 || loading}
              className="ml-auto cursor-pointer text-xs font-medium text-[var(--app-primary)] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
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
