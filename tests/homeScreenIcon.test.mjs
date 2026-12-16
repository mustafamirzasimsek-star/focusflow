import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { addHomeScreenMetadata, butinoManifest } from '../scripts/add-home-screen-icon.mjs';

test('public home screen links are project-relative even when arriving through a deep link', () => {
  const doc = addHomeScreenMetadata('<html><head><title>Butino</title></head><body></body></html>');
  assert.match(doc, /apple-touch-icon" sizes="180x180" href="\/focusflow\/apple-touch-icon\.png"/);
  assert.match(doc, /rel="manifest" href="\/focusflow\/butino\.webmanifest"/);
  assert.match(doc, /apple-mobile-web-app-title" content="Butino"/);
  assert.throws(() => addHomeScreenMetadata(doc), /already has/);
  assert.equal(butinoManifest.display, 'standalone');
  assert.equal(butinoManifest.scope, '/focusflow/');
  assert.equal(butinoManifest.start_url, '/focusflow/');
});
test('installation PNGs are opaque and match the declared square sizes', () => {
  for (const [file, pixels] of [
    ['apple-touch-icon.png', 180],
    ['butino-icon-192.png', 192],
    ['butino-icon-512.png', 512],
    ['butino-icon-1024.png', 1024],
  ]) {
    const png = readFileSync(new URL('../assets/web-icons/' + file, import.meta.url));
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), pixels);
    assert.equal(png.readUInt32BE(20), pixels);
    assert.equal(png[25], 2);
  }
  assert.equal(butinoManifest.icons.length, 2);
  assert.ok(butinoManifest.icons.every(icon => icon.src.startsWith('/focusflow/')));
});
