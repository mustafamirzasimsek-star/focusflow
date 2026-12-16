import test from 'node:test';
import assert from 'node:assert/strict';
import { PRISM_SCALE, encodePrismOffset, fillPrismTexture, prismRimPoint, prismSample } from '../src/theme/prismField.ts';

const dock = { width: 360, height: 70, radius: 35, bevel: 12, strength: 13.5 };
const panel = { width: 320, height: 600, radius: 30, bevel: 20, strength: 13.5 };

test('prism leaves the center untouched and bends the left and right rims in opposite directions', () => {
  assert.deepEqual(prismSample(180, 35, dock), [0, 0]);
  assert.deepEqual(prismSample(180, 20, dock), [0, 0]);
  for (const shape of [dock, panel]) {
    const [left, ly] = prismSample(1, shape.height / 2, shape);
    const [right, ry] = prismSample(shape.width - 1, shape.height / 2, shape);
    assert.ok(left > 10 && right < -10);
    assert.equal(left, -right);
    assert.ok(!ly && !ry);
  }
});

test('lens direction follows the rounded corner instead of using rectangular distortion', () => {
  const [x, y] = prismSample(12, 12, dock);
  assert.ok(x > 3 && y > 3);
  assert.equal(x, y);
  assert.deepEqual(prismSample(0, 0, dock), [0, 0]);
  assert.ok(prismSample(180, 3, dock)[1] > prismSample(180, 9, dock)[1]);
});

test('encoded displacement maps decode within subpixel tolerance', () => {
  for (const value of [-13.5, -2, 0, 2, 13.5]) {
    const decoded = (encodePrismOffset(value) / 255 - .5) * PRISM_SCALE;
    assert.ok(Math.abs(decoded - value) < .08);
  }
});

test('specular glint projects to nearest straight rim or curved corner', () => {
  assert.deepEqual(prismRimPoint(160, 2, 320, 64, 32), [160, 0]);
  assert.deepEqual(prismRimPoint(157, 62, 320, 64, 32), [157, 64]);
  const [x, y] = prismRimPoint(2, 2, 320, 64, 32);
  assert.ok(x > 8 && y > 8 && x < 10 && y < 10, `corner: ${x}, ${y}`);
});

test('optimized texture keeps every byte identical for dock, panel, search and narrow layouts', () => {
  const shapes = [
    dock, panel,
    { width: 288, height: 602, radius: 30, bevel: 20, strength: 13.5 },
    { width: 513, height: 31, radius: 15.5, bevel: 7, strength: 9 },
    { width: 24, height: 18, radius: 9, bevel: 7, strength: 9 },
  ];
  for (const shape of shapes) {
    const factor = Math.min(1, 300 / Math.max(shape.width, shape.height));
    const columns = Math.round(shape.width * factor);
    const rows = Math.round(shape.height * factor);
    const actual = new Uint8ClampedArray(columns * rows * 4);
    const expected = new Uint8ClampedArray(actual.length);
    fillPrismTexture(actual, columns, rows, shape);
    const sx = shape.width / columns;
    const sy = shape.height / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const [dx, dy] = prismSample((x + .5) * sx, (y + .5) * sy, shape);
        expected.set([encodePrismOffset(dx), encodePrismOffset(dy), 128, 255], (y * columns + x) * 4);
      }
    }
    assert.deepEqual(actual, expected, `${shape.width}x${shape.height}`);
  }
});
