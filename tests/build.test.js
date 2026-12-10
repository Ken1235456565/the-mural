import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';

test('two consecutive builds produce identical self-contained HTML with the Three.js notice', () => {
  const cwd = new URL('..', import.meta.url);
  execFileSync(process.execPath, ['build.mjs'], { cwd });
  const first = readFileSync(new URL('../the mural.html', import.meta.url));
  execFileSync(process.execPath, ['build.mjs'], { cwd });
  const second = readFileSync(new URL('../the mural.html', import.meta.url));
  assert.deepEqual(second, first);
  const html = second.toString();
  assert.ok(html.includes('Copyright © 2010-2025 three.js authors'));
  assert.doesNotMatch(html, /<(?:script|link)\b[^>]*(?:src|href)\s*=/i);
  assert.doesNotMatch(html, /<!-- (?:STYLES|GAME) -->/);
  console.log(JSON.stringify({ artifact: 'the mural.html', builds: 2, bytes: second.length,
    sha256: createHash('sha256').update(second).digest('hex') }));
});
