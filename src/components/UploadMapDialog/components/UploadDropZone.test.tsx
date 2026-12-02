import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { UploadDropZone } from "./UploadDropZone";

const idle = { busy: false, progressLabel: "", progress: 0, progressMeasurable: false };

describe("UploadDropZone", () => {
  it("calls onFile when a file is picked", () => {
    const onFile = vi.fn();
    render(<UploadDropZone {...idle} onFile={onFile} />);
    const input = screen.getByLabelText("upload");
    fireEvent.change(input, {
      target: { files: [new File(["x"], "a.pdf", { type: "application/pdf" })] },
    });
    expect(onFile).toHaveBeenCalledOnce();
  });

  it("hides the file input while busy", () => {
    render(
      <UploadDropZone
        busy
        progressLabel="Reading file…"
        progress={5}
        progressMeasurable={false}
        onFile={vi.fn()}
      />,
    );
    expect(screen.queryByLabelText("upload")).not.toBeInTheDocument();
  });

  it("names the step it is on, because parsing is slow enough to look hung", () => {
    render(
      <UploadDropZone
        busy
        progressLabel="Extracting georeference…"
        progress={20}
        progressMeasurable={false}
        onFile={vi.fn()}
      />,
    );
    /* Once, not twice — the label used to render here and again in a row beneath
       the zone, so a screen reader announced the same step twice. */
    expect(screen.getAllByText("Extracting georeference…")).toHaveLength(1);
  });

  it("runs an indeterminate bar and shows no figure for an unmeasured step", () => {
    /* Parsing reports fixed waypoints (5, 20, 40, 60) on entry to each step and
       then works for an unknown length of time, so the number is not measuring
       anything. Honest motion beats a figure that stalls. */
    render(
      <UploadDropZone
        busy
        progressLabel="Extracting georeference…"
        progress={20}
        progressMeasurable={false}
        onFile={vi.fn()}
      />,
    );
    expect(screen.getByTestId("upload-progress-indeterminate")).toBeInTheDocument();
    expect(screen.queryByText("20%")).not.toBeInTheDocument();
  });

  it("shows the real figure once the step genuinely measures itself", () => {
    /* Tiling counts rectangles as it renders them. */
    render(
      <UploadDropZone
        busy
        progressLabel="Rendering map tiles…"
        progress={72}
        progressMeasurable
        onFile={vi.fn()}
      />,
    );
    expect(screen.getByText("72%")).toBeInTheDocument();
    expect(screen.queryByTestId("upload-progress-indeterminate")).not.toBeInTheDocument();
  });

  it("shows no bar at all when idle", () => {
    render(<UploadDropZone {...idle} onFile={vi.fn()} />);
    expect(screen.queryByTestId("upload-progress-indeterminate")).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });
});
