import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MapPin } from "lucide-react";

import { RailButton } from "./RailButton";
import { RailTone, type RailAction } from "../MapToolRail.types";

const action = (overrides: Partial<RailAction> = {}): RailAction => ({
  id: "gps",
  Icon: MapPin,
  label: "GPS on",
  hint: "Follow your position as you move.",
  ...overrides,
});

afterEach(() => {
  vi.useRealTimers();
});

describe("RailButton", () => {
  it("names itself for assistive tech, since it shows no text", () => {
    render(<RailButton action={action()} />);
    expect(screen.getByRole("button", { name: "GPS on" })).toBeInTheDocument();
  });

  it("announces a toggle only when it is one, in both states", () => {
    /* A one-shot action must not claim a pressed state it does not have... */
    const { unmount: unmountPlain } = render(<RailButton action={action()} />);
    expect(screen.getByRole("button", { name: "GPS on" })).not.toHaveAttribute("aria-pressed");
    unmountPlain();

    /* ...and a real toggle has to announce "off" as well as "on". Dropping the
       attribute when off would make it read as a button that cannot be
       switched at all. */
    const { unmount: unmountOff } = render(<RailButton action={action({ active: false })} />);
    expect(screen.getByRole("button", { name: "GPS on" })).toHaveAttribute("aria-pressed", "false");
    unmountOff();

    render(<RailButton action={action({ active: true })} />);
    expect(screen.getByRole("button", { name: "GPS on" })).toHaveAttribute("aria-pressed", "true");
  });

  it("calls back when clicked", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<RailButton action={action({ onClick })} />);

    await user.click(screen.getByRole("button", { name: "GPS on" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("blocks the click while busy, and spins instead of showing the glyph", () => {
    const onClick = vi.fn();
    const { container } = render(<RailButton action={action({ busy: true, onClick })} />);

    const button = screen.getByRole("button", { name: "GPS on" });
    expect(button).toBeDisabled();
    /* The spinner is aria-hidden, so aria-busy is the only thing telling a
       screen-reader user this is working rather than simply unavailable. */
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();

    /* Disabled means the browser never dispatches the click at all, so firing it
       directly is the only way to prove the handler is unreachable. */
    button.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("explains itself on focus, for keyboard users", async () => {
    const user = userEvent.setup();
    render(<RailButton action={action()} />);

    await user.tab();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Follow your position as you move.");
  });

  it("opens the popover on a long press, and does not fire the action", async () => {
    /* The reason this exists: hover does not happen on touch, so without it the
       rail is unlabelled glyphs on the device Mapvald is mostly used on. And a
       press-and-release fires a click, so holding "Record track" to read what it
       does would start a recording. */
    vi.useFakeTimers();
    const onClick = vi.fn();
    render(<RailButton action={action({ onClick })} />);
    const button = screen.getByRole("button", { name: "GPS on" });

    button.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole("tooltip")).toHaveTextContent("GPS on");

    /* The release, then the click the browser synthesises from it. */
    button.dispatchEvent(new PointerEvent("pointerup", { pointerType: "touch", bubbles: true }));
    button.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("still fires on a short tap", () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    render(<RailButton action={action({ onClick })} />);
    const button = screen.getByRole("button", { name: "GPS on" });

    button.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
    act(() => {
      vi.advanceTimersByTime(120);
    });
    button.dispatchEvent(new PointerEvent("pointerup", { pointerType: "touch", bubbles: true }));
    button.click();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("carries the hint as the button's description while open", async () => {
    const user = userEvent.setup();
    render(<RailButton action={action()} />);

    await user.tab();
    expect(screen.getByRole("button", { name: "GPS on" })).toHaveAttribute(
      "aria-describedby",
      "gps-hint",
    );
  });

  it("fills by tone", () => {
    const { unmount } = render(<RailButton action={action({ tone: RailTone.Primary })} />);
    expect(screen.getByRole("button", { name: "GPS on" }).className).toContain("bg-primary");
    unmount();

    render(<RailButton action={action({ tone: RailTone.Danger })} />);
    expect(screen.getByRole("button", { name: "GPS on" }).className).toContain("bg-destructive");
  });
});
