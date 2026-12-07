import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension');
const manifest = JSON.parse(readFileSync(join(EXT, 'manifest.json'), 'utf8'));

test('semua file di manifest ada', () => {
  const files = [
    manifest.background.service_worker,
    manifest.action.default_popup,
    manifest.options_page,
    ...Object.values(manifest.icons),
    ...manifest.content_scripts.flatMap(c => [...(c.js || []), ...(c.css || [])]),
    ...manifest.web_accessible_resources.flatMap(w => w.resources)
  ];
  for (const f of files) assert.ok(existsSync(join(EXT, f)), `hilang: ${f}`);
});

test('setiap halaman HTML mereferensikan file yang ada', () => {
  const dir = join(EXT, 'src', 'pages');
  for (const f of readdirSync(dir).filter(f => f.endsWith('.html'))) {
    const html = readFileSync(join(dir, f), 'utf8');
    for (const [, ref] of html.matchAll(/(?:src|href)="([^"#:]+\.(?:js|css|png))"/g)) {
      assert.ok(existsSync(join(dir, ref)), `${f} → ${ref}`);
    }
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(html), `${f}: skrip inline dilarang CSP MV3`);
  }
});
