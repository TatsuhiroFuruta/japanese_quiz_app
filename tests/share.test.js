import test from 'node:test';
import assert from 'node:assert/strict';
import { buildShareText, buildShareUrl, toKanji } from '../js/share.js';

test('0から10までの漢数字', () => {
  assert.deepEqual(Array.from({ length: 11 }, (_, n) => toKanji(n)),
    ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']);
});
test('投稿文とURL', () => {
  const text = '「日本語力検定？〜清く、正しく、美しく〜」で十問中七問正解しました！\n#日本語力検定';
  assert.equal(buildShareText(7), text);
  const url = new URL(buildShareUrl(7, 'https://a.example/quiz/'));
  assert.equal(url.origin + url.pathname, 'https://x.com/intent/post');
  assert.equal(url.searchParams.get('text'), text);
  assert.equal(url.searchParams.get('url'), 'https://a.example/quiz/');
});
