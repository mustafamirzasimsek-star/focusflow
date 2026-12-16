/** Screen-space rounded glass bevel. SVG R/G encode sample offsets at 1/255 precision. */
export const PRISM_SCALE = 38;
export interface PrismShape { width: number; height: number; radius: number; bevel: number; strength: number }

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

export function prismSample(x: number, y: number, s: PrismShape): [number, number] {
  const hx = s.width * .5;
  const hy = s.height * .5;
  const r = Math.min(s.radius, hx, hy);
  const px = x - hx;
  const py = y - hy;
  const qx = Math.abs(px) - (hx - r);
  const qy = Math.abs(py) - (hy - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  const corner = Math.hypot(ox, oy);
  const depth = r - (corner + Math.min(0, Math.max(qx, qy)));
  if (depth >= s.bevel || depth < -2) return [0, 0];
  const edge = 1 - clamp(depth / s.bevel, 0, 1);
  // A smooth, straight center and more compression near grazing angles.
  const amplitude = s.strength * edge * edge * (3 - 2 * edge);
  const nx = corner ? ox / corner : Number(qx > qy);
  const ny = corner ? oy / corner : Number(qx <= qy);
  // Sample toward the center so straight contours bow along the rounded rim.
  return [-Math.sign(px) * nx * amplitude, -Math.sign(py) * ny * amplitude];
}

export function encodePrismOffset(value: number): number {
  return Math.round(clamp(.5 + value / PRISM_SCALE, 0, 1) * 255);
}

/** Nearest point on a rounded rectangle perimeter, for the tracked Fresnel highlight. */
export function prismRimPoint(x: number, y: number, width: number, height: number, radius: number): [number, number] {
  const r = Math.min(radius, width / 2, height / 2);
  const cx = clamp(x, r, width - r);
  const cy = clamp(y, r, height - r);
  const dx = x - cx;
  const dy = y - cy;
  const distance = Math.hypot(dx, dy);
  if (distance > 0.001) return [cx + r * dx / distance, cy + r * dy / distance];
  const distances = [y, width - x, height - y, x];
  switch (distances.indexOf(Math.min(...distances))) {
    case 0: return [x, 0];
    case 1: return [width, y];
    case 2: return [x, height];
    default: return [0, y];
  }
}

/**
 * Rasterize the same vector field as sampling every texel. Whole rows start neutral;
 * the flat interior never needs a distance calculation or individual pixel writes.
 */
export function fillPrismTexture(data: Uint8ClampedArray, columns: number, rows: number, shape: PrismShape) {
  const neutral = encodePrismOffset(0);
  const stride = columns * 4;
  const row = new Uint8ClampedArray(stride);
  for (let i = 0; i < stride; i += 4) {
    row[i] = row[i + 1] = neutral;
    row[i + 2] = 128;
    row[i + 3] = 255;
  }
  const sx = shape.width / columns;
  const sy = shape.height / rows;
  // This rectangle is inside the zero-displacement core, even at the rounded ends.
  const margin = Math.max(shape.bevel, Math.min(shape.radius, shape.width / 2, shape.height / 2));
  const coreStart = Math.max(0, Math.ceil(margin / sx - .5));
  const coreEnd = Math.min(columns, Math.floor((shape.width - margin) / sx - .5) + 1);

  for (let y = 0; y < rows; y++) {
    const rowOffset = y * stride;
    const py = (y + .5) * sy;
    const canSkip = coreStart < coreEnd && py >= shape.bevel && py <= shape.height - shape.bevel;
    data.set(row, rowOffset);
    for (let x = 0; x < columns; x++) {
      if (canSkip && x === coreStart) {
        x = coreEnd - 1;
        continue;
      }
      const [dx, dy] = prismSample((x + .5) * sx, py, shape);
      const i = rowOffset + 4 * x;
      data[i] = encodePrismOffset(dx);
      data[i + 1] = encodePrismOffset(dy);
    }
  }
}

export function ultraRegion(x: number, y: number, width: number, height: number) {
  const xx = Math.max(0, Math.min(width, x));
  const yy = Math.max(0, Math.min(height, y));
  const [rx, ry] = prismRimPoint(xx, yy, width, height, Math.min(28, height / 2));
  const clamp3 = (value: number) => Math.max(-3, Math.min(3, value));
  return { x: xx, y: yy, rx, ry,
    angle: Math.atan2(ry - height / 2, rx - width / 2) * 180 / Math.PI + 90,
    mx: clamp3((xx / width - .5) * 6), my: clamp3((yy / height - .5) * 6) };
}
