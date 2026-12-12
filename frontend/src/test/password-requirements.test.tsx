import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PasswordRequirements } from "@/components/auth/password-requirements";
import { isPasswordValid } from "@/lib/password-policy";
import SignupPage from "@/app/(auth)/signup/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/lib/api", () => ({
  signup: vi.fn(),
}));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ setUser: vi.fn() }),
}));

describe("PasswordRequirements & password policy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates all 5 password rules accurately", () => {
    expect(isPasswordValid("Abcdef1!")).toBe(true);
    expect(isPasswordValid("Abc1!")).toBe(false);
    expect(isPasswordValid("abcdef1!")).toBe(false);
    expect(isPasswordValid("ABCDEF1!")).toBe(false);
    expect(isPasswordValid("Abcdefgh!")).toBe(false);
    expect(isPasswordValid("Abcdef12")).toBe(false);
  });

  it("updates requirement indicators live as password changes", () => {
    const { rerender, container } = render(<PasswordRequirements password="" />);

    const getMet = (id: string) =>
      container.querySelector(`[data-rule-id="${id}"]`)?.getAttribute("data-met");

    expect(getMet("minLength")).toBe("false");
    expect(getMet("uppercase")).toBe("false");
    expect(getMet("lowercase")).toBe("false");
    expect(getMet("number")).toBe("false");
    expect(getMet("special")).toBe("false");

    rerender(<PasswordRequirements password="aB1" />);
    expect(getMet("minLength")).toBe("false");
    expect(getMet("uppercase")).toBe("true");
    expect(getMet("lowercase")).toBe("true");
    expect(getMet("number")).toBe("true");
    expect(getMet("special")).toBe("false");

    rerender(<PasswordRequirements password="aB1!efgh" />);
    expect(getMet("minLength")).toBe("true");
    expect(getMet("uppercase")).toBe("true");
    expect(getMet("lowercase")).toBe("true");
    expect(getMet("number")).toBe("true");
    expect(getMet("special")).toBe("true");
  });

  it("shows live password checklist updates on the signup page", () => {
    const { container } = render(<SignupPage />);
    const input = screen.getByLabelText("Password");

    expect(
      screen.getByRole("list", { name: /password requirements/i })
    ).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Strong1!" } });

    expect(
      container.querySelector('[data-rule-id="minLength"]')?.getAttribute("data-met")
    ).toBe("true");
    expect(
      container.querySelector('[data-rule-id="special"]')?.getAttribute("data-met")
    ).toBe("true");
  });
});
