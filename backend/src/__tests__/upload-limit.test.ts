import { describe, it, expect, vi } from "vitest";
import multer from "multer";
import type { Request, Response, NextFunction } from "express";
import { MAX_FILE_SIZE } from "../services/ingestion.js";
import { errorHandler } from "../middleware/error-handler.js";

describe("Upload size limit (10 MB)", () => {
  it("sets MAX_FILE_SIZE to 10 MB", () => {
    expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
  });

  it("returns 400 when Multer rejects a file exceeding 10 MB", () => {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const res = { status } as unknown as Response;

    errorHandler(
      new multer.MulterError("LIMIT_FILE_SIZE"),
      {} as Request,
      res,
      vi.fn() as unknown as NextFunction
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: {
        message: "File exceeds 10 MB limit",
        code: "BAD_REQUEST",
      },
    });
  });
});
