import { describe, it, expect } from "vitest";
import { strongPasswordSchema } from "../utils/password.js";

describe("strongPasswordSchema", () => {
  it("accepts passwords meeting all 5 requirements", () => {
    expect(strongPasswordSchema.safeParse("Secret1!").success).toBe(true);
    expect(strongPasswordSchema.safeParse("MyPass#2026").success).toBe(true);
  });

  it("rejects passwords shorter than 8 characters", () => {
    expect(strongPasswordSchema.safeParse("Ab1!xyz").success).toBe(false);
  });

  it("rejects passwords missing uppercase, lowercase, number, or special char", () => {
    expect(strongPasswordSchema.safeParse("lowercase1!").success).toBe(false);
    expect(strongPasswordSchema.safeParse("UPPERCASE1!").success).toBe(false);
    expect(strongPasswordSchema.safeParse("NoNumber!!").success).toBe(false);
    expect(strongPasswordSchema.safeParse("NoSpecial123").success).toBe(false);
  });
});
