import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const isMobile = vi.hoisted(() => ({ value: false }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => isMobile.value }));

import { OverlayPickerDialog } from "./OverlayPickerDialog";
import type { StoredMap } from "@/types/GeoPdf.types";

const map = (id: string, name: string, mb: number): StoredMap =>
  ({ id, name, fileSizeBytes: mb * 1024 * 1024 }) as StoredMap;

describe("OverlayPickerDialog", () => {
  it("lists each map with its size", () => {
    render(
      <OverlayPickerDialog
        open
        onOpenChange={vi.fn()}
        maps={[map("a", "Chart A", 12.4)]}
        onPick={vi.fn()}
      />,
    );
    expect(screen.getByText("Chart A")).toBeInTheDocument();
    expect(screen.getByText("12.4 MB")).toBeInTheDocument();
  });

  it("explains an empty list instead of showing a blank panel", () => {
    /* Every stored map is already on screen, which is not an error — it just
       needs saying. */
    render(<OverlayPickerDialog open onOpenChange={vi.fn()} maps={[]} onPick={vi.fn()} />);
    expect(screen.getByText("noOtherMaps")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("hands back the map that was chosen", async () => {
    const onPick = vi.fn();
    const user = userEvent.setup();
    const second = map("b", "Chart B", 3);
    render(
      <OverlayPickerDialog
        open
        onOpenChange={vi.fn()}
        maps={[map("a", "Chart A", 1), second]}
        onPick={onPick}
      />,
    );

    await user.click(screen.getByTestId("overlay-option-b"));
    expect(onPick).toHaveBeenCalledWith(second);
  });

  it("keeps its id on both surfaces", () => {
    /* Callers address the prompt without knowing whether they got the Dialog or
       the Drawer. */
    const { unmount } = render(
      <OverlayPickerDialog open onOpenChange={vi.fn()} maps={[]} onPick={vi.fn()} />,
    );
    expect(document.querySelector("#OverlayPickerDialog")).toBeInTheDocument();
    unmount();

    isMobile.value = true;
    render(<OverlayPickerDialog open onOpenChange={vi.fn()} maps={[]} onPick={vi.fn()} />);
    expect(document.querySelector("#OverlayPickerDialog")).toBeInTheDocument();
    isMobile.value = false;
  });
});
