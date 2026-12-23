import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline, encodeMorse } from '../js/morse.js';

const codes = (s) => encodeMorse(s).map((x) => x.code).join(' ');
test('八問目の符号', () => assert.equal(codes('テスウガカカリマスネ'),
  '.-.-- ---.- ..- .-.. .. .-.. .-.. --. -..- ---.- --.-'));
test('九問目の符号', () => assert.equal(codes('ユウガタトリニイッテクル'),
  '-..-- ..- .-.. .. -. ..-.. --. -.-. .- .--. .-.-- ...- -.--.'));
test('濁点は独立し、ッはツとして送る', () => {
  assert.deepEqual(encodeMorse('ガッ'), [
    { kana: 'カ', code: '.-..' }, { kana: '゛', code: '..' }, { kana: 'ツ', code: '.--.' }]);
});
test('未対応の文字はエラー', () => assert.throws(() => encodeMorse('A')));
test('短点90ms、長点270ms、符号内90ms、文字間270ms', () => {
  const { marks, total } = buildTimeline([{ kana: 'イ', code: '.-' }, { kana: '゛', code: '..' }]);
  assert.deepEqual(marks.map((m) => [m.symbol, m.mark, m.start, m.duration]),
    [[0, 0, 0, 90], [0, 1, 180, 270], [1, 0, 720, 90], [1, 1, 900, 90]]);
  assert.equal(total, 990);
});
