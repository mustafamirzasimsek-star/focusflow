import assert from 'node:assert/strict';
import test from 'node:test';
import { hardenPublicHtml } from '../scripts/harden-public-web.mjs';

const html = '<html><head><title>Butino</title><style>body{margin:0}</style></head><body><script src="/focusflow/entry.js" defer></script></body></html>';

test('guest export limits script and connection origins and never forwards a referrer', () => {
  const out = hardenPublicHtml(html);
  assert.match(out, /script-src 'self'; style-src 'self' 'unsafe-inline'/);
  assert.match(out, /connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'/);
  assert.match(out, /name="referrer" content="no-referrer"/);
  assert.ok(out.indexOf('Content-Security-Policy') < out.indexOf('<style>'));
  assert.doesNotMatch(out, /supabase\.co/);
});

test('account export allows only the approved HTTPS auth origin', () => {
  const out = hardenPublicHtml(html, true);
  assert.match(out, /connect-src 'self' https:\/\/cxfccpmgdxycfsgsolti\.supabase\.co;/);
  assert.doesNotMatch(out, /'unsafe-eval'|script-src [^;]*'unsafe-inline'/);
});

test('unexpected inline scripts or a duplicate policy stop the build instead of weakening the policy', () => {
  assert.throws(() => hardenPublicHtml(html.replace('<title>', '<script>0</script><title>')), /external scripts/);
  assert.throws(() => hardenPublicHtml(hardenPublicHtml(html)), /already defines/);
});

test('public exports only accept same-site JavaScript asset paths', () => {
  assert.throws(() => hardenPublicHtml(html.replace('/focusflow/entry.js', 'https://example.com/entry.js')), /from this site/);
  assert.throws(() => hardenPublicHtml(html.replace('/focusflow/entry.js', '/focusflow/entry.txt')), /from this site/);
});
