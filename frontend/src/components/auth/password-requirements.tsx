"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { getPasswordChecks } from "@/lib/password-policy";

interface Props {
  password: string;
}

/**
 * Live checklist showing password complexity requirements as the user types.
 */
export function PasswordRequirements({ password }: Props) {
  const checks = getPasswordChecks(password);

  return (
    <ul
      aria-label="Password requirements"
      aria-live="polite"
      className="mt-1.5 flex flex-col gap-1 rounded-xl border border-[var(--app-outline-variant)]/70 bg-[var(--app-surface-low)] px-3 py-2.5"
    >
      {checks.map((rule) => (
        <li
          key={rule.id}
          data-rule-id={rule.id}
          data-met={rule.met ? "true" : "false"}
          className={`flex items-center gap-2 text-xs transition-colors duration-120 ${
            rule.met
              ? "font-medium text-[var(--app-success)]"
              : "text-[var(--app-secondary)]"
          }`}
        >
          {rule.met ? (
            <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
          ) : (
            <Circle size={14} className="shrink-0 opacity-60" aria-hidden="true" />
          )}
          <span>{rule.label}</span>
        </li>
      ))}
    </ul>
  );
}
