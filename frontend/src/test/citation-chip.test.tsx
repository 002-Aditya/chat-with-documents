import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CitationChip } from "@/components/chat/citation-chip";
import type { Citation } from "@/types";

const citation: Citation = {
  id: 1,
  documentId: "doc_1",
  documentName: "Employee Handbook",
  page: 12,
  quote: "Full-time employees are entitled to 20 days PTO.",
};

const deletedCitation: Citation = {
  ...citation,
  id: 2,
  isDeleted: true,
};

describe("CitationChip", () => {
  it("renders citation number", () => {
    render(<CitationChip citation={citation} onClick={() => {}} />);
    expect(screen.getByText("[1]")).toBeInTheDocument();
  });

  it("calls onClick when clicked", () => {
    const onClick = vi.fn();
    render(<CitationChip citation={citation} onClick={onClick} />);
    fireEvent.click(screen.getByText("[1]"));
    expect(onClick).toHaveBeenCalledWith(citation);
  });

  it("shows source deleted for deleted citations", () => {
    render(<CitationChip citation={deletedCitation} onClick={() => {}} />);
    expect(screen.getByText(/source deleted/i)).toBeInTheDocument();
  });
});
