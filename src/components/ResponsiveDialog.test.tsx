import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const isMobile = vi.hoisted(() => ({ value: false }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => isMobile.value }));

import { ResponsiveDialog } from "./ResponsiveDialog";

beforeEach(() => {
  isMobile.value = false;
});

describe("ResponsiveDialog", () => {
  it("puts the id on the desktop dialog", () => {
    render(<ResponsiveDialog open onOpenChange={vi.fn()} id="UploadMapDialog" title="Upload" />);
    expect(document.querySelector("#UploadMapDialog")).toBeInTheDocument();
  });

  it("puts the same id on the mobile sheet", () => {
    /* The id has to survive the switch: callers address the prompt without
       knowing which surface they got, and e2e page objects wait on it. Dropping
       it on one branch times out every spec that opens the dialog on that
       viewport — which is exactly how this was found. */
    isMobile.value = true;
    render(<ResponsiveDialog open onOpenChange={vi.fn()} id="UploadMapDialog" title="Upload" />);
    expect(document.querySelector("#UploadMapDialog")).toBeInTheDocument();
  });

  it.each([
    ["desktop", false],
    ["mobile", true],
  ])("renders title, description, content and footer on %s", (_label, mobile) => {
    /* All four, on both surfaces. The previous version named the footer in its
       title and never passed one, so a footer that stopped rendering — which is
       exactly what a Dialog/Drawer swap can drop — still passed. */
    isMobile.value = mobile;
    render(
      <ResponsiveDialog
        open
        onOpenChange={vi.fn()}
        title="Upload"
        description="Pick a file"
        /* Not "Close": the Dialog ships its own sr-only Close button and the
           two names would collide. */
        footer={<button type="button">Upload file</button>}
      >
        <p>body</p>
      </ResponsiveDialog>,
    );

    expect(screen.getByText("Upload")).toBeInTheDocument();
    expect(screen.getByText("Pick a file")).toBeInTheDocument();
    expect(screen.getByText("body")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload file" })).toBeInTheDocument();
  });
});
