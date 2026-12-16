export type FlightRect = { x: number; y: number; w: number; h: number };

export function hasFlightRect(rect: FlightRect | null): rect is FlightRect {
  return !!rect && Number.isFinite(rect.x) && Number.isFinite(rect.y) && rect.w > 2 && rect.h > 2;
}

export function sourceInHost(source: FlightRect, host: FlightRect): FlightRect {
  return { x: source.x - host.x, y: source.y - host.y, w: source.w, h: source.h };
}

// A measurement taken as the page slides must land at the resting position.
export function targetInHost(target: FlightRect, movingPane: FlightRect, host: FlightRect): FlightRect {
  const sx = movingPane.w / host.w;
  const sy = movingPane.h / host.h;
  return {
    x: (target.x - movingPane.x) / sx,
    y: (target.y - movingPane.y) / sy,
    w: target.w / sx,
    h: target.h / sy,
  };
}

export function isVisibleFlightRect(rect: FlightRect, host: FlightRect) {
  return rect.x >= -2 && rect.y >= -2 && rect.x + rect.w <= host.w + 2 && rect.y + rect.h <= host.h + 2;
}
