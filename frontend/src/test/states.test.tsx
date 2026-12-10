import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";

describe("EmptyState", () => {
  it("renders title and description", () => {
    render(
      <EmptyState
        icon={<span data-testid="icon" />}
        title="No documents"
        description="Upload a document to get started."
      />
    );
    expect(screen.getByText("No documents")).toBeInTheDocument();
    expect(
      screen.getByText("Upload a document to get started.")
    ).toBeInTheDocument();
  });

  it("renders action button when provided", () => {
    const onAction = vi.fn();
    render(
      <EmptyState
        icon={<span />}
        title="Empty"
        description="Nothing here"
        actionLabel="Upload"
        onAction={onAction}
      />
    );
    const btn = screen.getByText("Upload");
    expect(btn).toBeInTheDocument();
    fireEvent.click(btn);
    expect(onAction).toHaveBeenCalled();
  });
});

describe("ErrorState", () => {
  it("renders error message", () => {
    render(<ErrorState message="Failed to load" />);
    expect(screen.getByText("Failed to load")).toBeInTheDocument();
  });

  it("renders retry button", () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} />);
    const btn = screen.getByText("Try again");
    fireEvent.click(btn);
    expect(onRetry).toHaveBeenCalled();
  });

  it("toggles details when clicked", () => {
    render(<ErrorState details="Stack trace here" />);
    expect(screen.queryByText("Stack trace here")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText(/show details/i));
    expect(screen.getByText("Stack trace here")).toBeInTheDocument();
  });
});
