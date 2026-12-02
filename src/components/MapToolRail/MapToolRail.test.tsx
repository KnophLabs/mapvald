import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Cloud, MapPin, Upload } from "lucide-react";

import { MapToolRail } from "./MapToolRail";
import { type RailAction } from "./MapToolRail.types";

const upload: RailAction = { id: "upload", Icon: Upload, label: "Upload map" };
const gps: RailAction = { id: "gps", Icon: MapPin, label: "GPS on" };
const sync: RailAction = { id: "cloud-sync", Icon: Cloud, label: "Sync to cloud" };

describe("MapToolRail", () => {
  it("renders every action in every group", () => {
    render(<MapToolRail groups={[[upload], [gps, sync]]} />);
    expect(screen.getByRole("button", { name: "Upload map" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "GPS on" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sync to cloud" })).toBeInTheDocument();
  });

  it("separates groups but does not lead with a rule", () => {
    const { container } = render(<MapToolRail groups={[[upload], [gps], [sync]]} />);
    /* Three groups, two rules between them. A leading one would read as the rail
       being cut off at the top. */
    expect(container.querySelectorAll("span[aria-hidden='true']")).toHaveLength(2);
  });

  it("drops an empty group along with the separator it would have introduced", () => {
    /* Callers filter actions by state — no map loaded means no overlay group —
       and a stray rule would be left hanging where the group used to be. */
    const { container } = render(<MapToolRail groups={[[upload], [], [sync]]} />);
    expect(container.querySelectorAll("span[aria-hidden='true']")).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("renders nothing but itself when every group is empty", () => {
    render(<MapToolRail groups={[[], []]} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByTestId("map-tool-rail")).toBeInTheDocument();
  });

  it("floats over Leaflet as one card", () => {
    /* The point of the rail: one blurred, shadowed card rather than a ragged
       column of separately-shadowed buttons. */
    render(<MapToolRail groups={[[upload]]} />);
    const rail = screen.getByTestId("map-tool-rail");
    expect(rail.className).toContain("bg-card/95");
    expect(rail.className).toContain("backdrop-blur");
    expect(rail.className).toContain("shadow-md");
  });
});
