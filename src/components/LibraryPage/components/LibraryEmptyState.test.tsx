import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { LibraryEmptyState } from "./LibraryEmptyState";

describe("LibraryEmptyState", () => {
  it("explains the empty library and offers the way out of it", () => {
    render(<LibraryEmptyState onUpload={vi.fn()} />);
    expect(screen.getByText("noMapsYet")).toBeInTheDocument();
    expect(screen.getByText("noMapsHint")).toBeInTheDocument();
  });

  it("repeats the upload action where the eye already is", async () => {
    /* The header button is a long way from an empty grid. */
    const onUpload = vi.fn();
    const user = userEvent.setup();
    render(<LibraryEmptyState onUpload={onUpload} />);

    await user.click(screen.getByTestId("dashboard-upload-empty"));
    expect(onUpload).toHaveBeenCalledTimes(1);
  });

  it("uses a dashed border so it reads as a space, not a failed card", () => {
    render(<LibraryEmptyState onUpload={vi.fn()} />);
    expect(screen.getByTestId("no-maps").className).toContain("border-dashed");
  });
});
