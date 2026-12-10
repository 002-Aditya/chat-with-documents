import { describe, it, expect } from "vitest";
import { MAX_FILE_SIZE, ALLOWED_FILE_TYPES, ALLOWED_EXTENSIONS } from "@/lib/api/documents";

describe("Upload validation constants", () => {
  it("max file size is 10MB", () => {
    expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
  });

  it("allows PDF and TXT types", () => {
    expect(ALLOWED_FILE_TYPES).toContain("application/pdf");
    expect(ALLOWED_FILE_TYPES).toContain("text/plain");
    expect(ALLOWED_FILE_TYPES).toHaveLength(2);
  });

  it("allows .pdf and .txt extensions", () => {
    expect(ALLOWED_EXTENSIONS).toContain(".pdf");
    expect(ALLOWED_EXTENSIONS).toContain(".txt");
  });
});
