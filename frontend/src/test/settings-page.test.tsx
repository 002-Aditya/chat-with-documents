import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import SettingsPage from "@/app/(app)/settings/page";

const mockSetTheme = vi.fn();
const mockSignOut = vi.fn();
const mockSendOtp = vi.fn();
const mockResetPassword = vi.fn();

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: "light",
    setTheme: mockSetTheme,
  }),
}));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: {
      id: "u1",
      name: "Prateek Kumar",
      email: "prateek@example.com",
      createdAt: "2026-01-10T00:00:00.000Z",
    },
    signOut: mockSignOut,
  }),
}));

vi.mock("@/lib/api", () => ({
  sendOtp: (...args: unknown[]) => mockSendOtp(...args),
  resetPassword: (...args: unknown[]) => mockResetPassword(...args),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  }),
}));

describe("SettingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSendOtp.mockResolvedValue({ expirySeconds: 60 });
  });

  it("renders profile details, theme options, and signs out", () => {
    render(<SettingsPage />);

    expect(screen.getAllByText("Prateek Kumar").length).toBeGreaterThan(0);
    expect(screen.getAllByText("prateek@example.com").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("radio", { name: /dark/i }));
    expect(mockSetTheme).toHaveBeenCalledWith("dark");

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it("opens password reset flow with live password checklist", async () => {
    render(<SettingsPage />);

    fireEvent.click(screen.getByRole("button", { name: /reset password/i }));

    await waitFor(() => {
      expect(mockSendOtp).toHaveBeenCalledWith("prateek@example.com");
      expect(screen.getByLabelText("New password")).toBeInTheDocument();
    });

    expect(
      screen.getByRole("list", { name: /password requirements/i })
    ).toBeInTheDocument();
  });
});
