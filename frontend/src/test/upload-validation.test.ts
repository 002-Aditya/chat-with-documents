import { describe, it, expect } from "vitest";
import {
  MAX_FILE_SIZE,
  ALLOWED_FILE_TYPES,
  ALLOWED_EXTENSIONS,
  validateUploadFile,
} from "@/lib/api";

describe("Upload validation constants and helper", () => {
  it("max file size is 10MB", () => {
    expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
  });

  it("allows PDF, DOCX and Markdown types", () => {
    expect(ALLOWED_FILE_TYPES).toContain("application/pdf");
    expect(ALLOWED_FILE_TYPES).toContain("text/markdown");
    expect(ALLOWED_FILE_TYPES).toContain(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    expect(ALLOWED_FILE_TYPES).toHaveLength(3);
  });

  it("allows .pdf, .docx and .md extensions", () => {
    expect(ALLOWED_EXTENSIONS).toContain(".pdf");
    expect(ALLOWED_EXTENSIONS).toContain(".docx");
    expect(ALLOWED_EXTENSIONS).toContain(".md");
  });

  it("accepts files up to 10MB and rejects larger or unsupported files", () => {
    const valid = new File(["ok"], "notes.md", { type: "text/markdown" });
    Object.defineProperty(valid, "size", { value: 10 * 1024 * 1024 });
    expect(validateUploadFile(valid)).toBeNull();

    const tooBig = new File(["x"], "huge.pdf", { type: "application/pdf" });
    Object.defineProperty(tooBig, "size", { value: 10 * 1024 * 1024 + 1 });
    expect(validateUploadFile(tooBig)).toContain("10 MB");

    const badType = new File(["x"], "image.png", { type: "image/png" });
    expect(validateUploadFile(badType)).toContain("unsupported");
  });
});
