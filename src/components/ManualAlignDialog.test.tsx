import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ManualAlignDialog } from "./ManualAlignDialog";

/* With parsed=null the Leaflet-building effect bails immediately, so we can
 * exercise the dialog chrome and the confirm/cancel guards without a real map
 * (and without dynamically importing leaflet in jsdom). */
describe("ManualAlignDialog", () => {
  it("renders the dialog and cancels without confirming", async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ManualAlignDialog
        open
        parsed={null}
        fileName="map.pdf"
        onConfirm={onConfirm}
        onOpenChange={onOpenChange}
      />,
    );

    expect(screen.getByText("alignTitle")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "actions.cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("does not confirm while there are no bounds yet", async () => {
    const onConfirm = vi.fn();
    render(
      <ManualAlignDialog
        open
        parsed={null}
        fileName="map.pdf"
        onConfirm={onConfirm}
        onOpenChange={() => {}}
      />,
    );

    await userEvent.click(screen.getByTestId("align-save"));
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
