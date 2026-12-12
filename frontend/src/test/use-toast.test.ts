import { describe, it, expect, vi, beforeEach } from "vitest";
import { TOAST_TIMEOUT_MS, useToast } from "@/hooks/use-toast";

const mockSuccess = vi.fn();
const mockDanger = vi.fn();
const mockWarning = vi.fn();
const mockInfo = vi.fn();

vi.mock("@heroui/react", () => ({
  Toast: {
    toast: {
      success: (...args: unknown[]) => mockSuccess(...args),
      danger: (...args: unknown[]) => mockDanger(...args),
      warning: (...args: unknown[]) => mockWarning(...args),
      info: (...args: unknown[]) => mockInfo(...args),
    },
  },
}));

describe("useToast", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("configures a 3000ms auto-dismiss timeout for every toast variant", () => {
    expect(TOAST_TIMEOUT_MS).toBe(3000);

    const toast = useToast();
    toast.success("Saved");
    toast.error("Failed");
    toast.warning("Careful");
    toast.info("Note");

    expect(mockSuccess).toHaveBeenCalledWith("Saved", { timeout: 3000 });
    expect(mockDanger).toHaveBeenCalledWith("Failed", { timeout: 3000 });
    expect(mockWarning).toHaveBeenCalledWith("Careful", { timeout: 3000 });
    expect(mockInfo).toHaveBeenCalledWith("Note", { timeout: 3000 });
  });
});
