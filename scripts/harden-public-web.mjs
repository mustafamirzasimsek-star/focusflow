import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Public browser transport endpoints only. No privileged Supabase credentials.
const authOrigin = 'https://cxfccpmgdxycfsgsolti.supabase.co';

export function hardenPublicHtml(html, emailAuth = false) {
  if (!/<head(?:\s[^>]*)?>/i.test(html)) throw new Error('Missing HTML head in the public export.');
  if (/<meta[^>]+(?:content-security-policy|name=["']referrer["'])/i.test(html)) {
    throw new Error('Public export already defines a browser security policy.');
  }
  for (const [, attrs] of html.matchAll(/<script\b([^>]*)>/gi)) {
    const sources = [...attrs.matchAll(/\s+src\s*=\s*(["'])([^"']+)\1/gi)];
    const src = sources[0]?.[2];
    if (sources.length !== 1 || !src || !/^\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.js$/.test(src) ||
        src.split('/').some(segment => segment === '.' || segment === '..')) {
      throw new Error('Expected the Expo public shell to use external scripts from this site only.');
    }
  }
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    // React Native Web uses inline styles; this does not authorize inline scripts.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src 'self' data: blob:",
    `connect-src 'self'${emailAuth ? ' ' + authOrigin : ''}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ');
  return html.replace(/<head(?:\s[^>]*)?>/i, head =>
    `${head}\n  <meta http-equiv="Content-Security-Policy" content="${policy}">\n  <meta name="referrer" content="no-referrer">`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const path = resolve(process.argv[2] ?? 'dist/index.html');
  const input = await readFile(path, 'utf8');
  await writeFile(path, hardenPublicHtml(input, process.env.EXPO_PUBLIC_BUTINO_EMAIL_AUTH === 'true'));
}
