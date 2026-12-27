import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import MapCanvas from "../../src/pages/map/components/MapCanvas.jsx";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function renderMap({ isMjInThisCampaign = true, onMapContextMenu = vi.fn() } = {}) {
  const result = render(
    <MapCanvas
      img="/map.jpg"
      mapName="Night City"
      zones={[{ id: 12, topPercent: 10, leftPercent: 10, widthPercent: 20, heightPercent: 20, name: "Harbor" }]}
      loadingZones={false}
      isEditing={false}
      isMjInThisCampaign={isMjInThisCampaign}
      activeZoneId={null}
      resolveUrl={(path) => path}
      onMapContextMenu={onMapContextMenu}
    />
  );
  return { ...result, onMapContextMenu };
}

describe("campaign map context menu gestures", () => {
  it("opens the selected zone context from a desktop right-click", () => {
    const { onMapContextMenu } = renderMap();
    fireEvent.contextMenu(screen.getByRole("button"), { clientX: 120, clientY: 240 });

    expect(onMapContextMenu).toHaveBeenCalledWith({ clientX: 120, clientY: 240, zoneId: "12" });
  });

  it("opens the context after a long touch press and cancels it after movement", () => {
    vi.useFakeTimers();
    const { onMapContextMenu } = renderMap();
    const zone = screen.getByRole("button");

    fireEvent.pointerDown(zone, { pointerType: "touch", clientX: 120, clientY: 240 });
    act(() => vi.advanceTimersByTime(550));
    expect(onMapContextMenu).toHaveBeenCalledWith({ clientX: 120, clientY: 240, zoneId: "12" });

    onMapContextMenu.mockClear();
    fireEvent.pointerDown(zone, { pointerType: "touch", clientX: 120, clientY: 240 });
    fireEvent.pointerMove(zone, { pointerType: "touch", clientX: 150, clientY: 260 });
    act(() => vi.advanceTimersByTime(600));
    expect(onMapContextMenu).not.toHaveBeenCalled();
  });

  it("does not expose the GM context menu to a player", () => {
    const { onMapContextMenu } = renderMap({ isMjInThisCampaign: false });
    fireEvent.contextMenu(screen.getByRole("button"), { clientX: 40, clientY: 80 });

    expect(onMapContextMenu).not.toHaveBeenCalled();
  });
});
