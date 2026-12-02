import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmProvider, useConfirm, type ConfirmOptions } from "./ConfirmDialog";

/* Drives the provider through a button so the promise-based API can be exercised
 * end to end, capturing what each confirm() call resolves to. */
function Harness({ opts, onResult }: { opts: ConfirmOptions; onResult: (v: boolean) => void }) {
  const confirm = useConfirm();
  return (
    <button
      onClick={(): void => {
        void confirm(opts).then(onResult);
      }}
    >
      ask
    </button>
  );
}

const renderWith = (opts: ConfirmOptions, onResult = vi.fn()): ((v: boolean) => void) => {
  render(
    <ConfirmProvider>
      <Harness opts={opts} onResult={onResult} />
    </ConfirmProvider>,
  );
  return onResult;
};

describe("ConfirmDialog", () => {
  beforeEach(() => {
    /* jsdom is desktop-width by default, so the Dialog branch renders. */
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  });

  it("resolves true on a plain confirm with no keyword gate", async () => {
    const user = userEvent.setup();
    const onResult = renderWith({ title: "Sure?" });

    await user.click(screen.getByText("ask"));
    await user.click(await screen.findByTestId("confirm-accept"));

    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true));
  });

  it("keeps confirm disabled until the keyword is typed exactly", async () => {
    const user = userEvent.setup();
    const onResult = renderWith({
      title: "Delete account?",
      destructive: true,
      confirmationKeyword: "DELETE",
      confirmationPrompt: "Type DELETE to confirm.",
    });

    await user.click(screen.getByText("ask"));

    const accept = await screen.findByTestId("confirm-accept");
    expect(accept).toBeDisabled();

    await user.type(screen.getByTestId("confirm-keyword-input"), "wrong");
    expect(accept).toBeDisabled();

    await user.clear(screen.getByTestId("confirm-keyword-input"));
    await user.type(screen.getByTestId("confirm-keyword-input"), "DELETE");
    expect(accept).toBeEnabled();

    await user.click(accept);
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true));
  });

  it("resolves false when cancelled", async () => {
    const user = userEvent.setup();
    const onResult = renderWith({ title: "Sure?", cancelLabel: "No" });

    await user.click(screen.getByText("ask"));
    await user.click(await screen.findByText("No"));

    await waitFor(() => expect(onResult).toHaveBeenCalledWith(false));
  });
});
