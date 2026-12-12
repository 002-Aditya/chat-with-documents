import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CitationChip } from "@/components/chat/citation-chip";
import type { MessageCitation } from "@/types";

const citation: MessageCitation = {
  id: "cit_1",
  pageNumber: 12,
  quotedSnippet: "Full-time employees are entitled to 20 days PTO.",
};

describe("CitationChip", () => {
  it("renders citation number", () => {
    render(<CitationChip index={1} citation={citation} onClick={() => {}} />);
    expect(screen.getByText("[1]")).toBeInTheDocument();
  });

  it("calls onClick when clicked", () => {
    const onClick = vi.fn();
    render(<CitationChip index={1} citation={citation} onClick={onClick} />);
    fireEvent.click(screen.getByText("[1]"));
    expect(onClick).toHaveBeenCalledWith(citation);
  });
});
