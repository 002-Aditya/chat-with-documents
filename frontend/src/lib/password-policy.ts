export interface PasswordRule {
  id: "minLength" | "uppercase" | "lowercase" | "number" | "special";
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: "minLength",
    label: "At least 8 characters",
    test: (pw) => pw.length >= 8,
  },
  {
    id: "uppercase",
    label: "At least 1 uppercase letter (A-Z)",
    test: (pw) => /[A-Z]/.test(pw),
  },
  {
    id: "lowercase",
    label: "At least 1 lowercase letter (a-z)",
    test: (pw) => /[a-z]/.test(pw),
  },
  {
    id: "number",
    label: "At least 1 number (0-9)",
    test: (pw) => /[0-9]/.test(pw),
  },
  {
    id: "special",
    label: "At least 1 special character (e.g. !@#$%)",
    test: (pw) => /[^A-Za-z0-9]/.test(pw),
  },
];

export interface PasswordCheckResult extends PasswordRule {
  met: boolean;
}

export function getPasswordChecks(password: string): PasswordCheckResult[] {
  return PASSWORD_RULES.map((rule) => ({
    ...rule,
    met: rule.test(password),
  }));
}

export function isPasswordValid(password: string): boolean {
  return password.length <= 128 && PASSWORD_RULES.every((rule) => rule.test(password));
}

export const PASSWORD_POLICY_MESSAGE =
  "Password must be 8+ characters and include uppercase, lowercase, number, and special character";
