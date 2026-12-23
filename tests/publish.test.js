import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const meta = (p) => html.match(new RegExp(`<meta property="${p}" content="([^"]+)"`))[1];

test('公開URLが設定されている', () => {
  assert.match(meta('og:url'), /^https:\/\/[^/]+\.github\.io\/.*\/$/);
  assert.equal(meta('og:image'), meta('og:url') + 'assets/ogp.jpg');
});
