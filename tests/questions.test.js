import test from 'node:test';
import assert from 'node:assert/strict';
import { questions } from '../js/questions.js';

test('全10問で、選択肢は重複のない4つ', () => {
  assert.equal(questions.length, 10);
  for (const q of questions) assert.equal(new Set([q.answer, ...q.others]).size, 4);
});
test('下線部は出題文に含まれ、モールスは八・九問目だけ', () => {
  questions.forEach((q, i) => {
    if (i === 7 || i === 8) {
      assert.equal(q.text, null); assert.equal(q.underline, null);
    } else {
      assert.equal(q.morse, null); assert.ok(q.text.includes(q.underline));
    }
    assert.ok(q.explanation.length > 0);
  });
  assert.equal(questions[7].morse, 'テスウガカカリマスネ');
  assert.equal(questions[8].morse, 'ユウガタトリニイッテクル');
});
test('原案からの修正が入っている', () => {
  assert.match(questions[1].explanation, /手間の多さではないため、不正解$/);
  assert.ok(!questions[2].others.includes('ハマったわ'));
  assert.ok(questions[2].others.includes('えっ！！！カレールー切れてる？'));
  assert.equal(questions[4].answer, '精一杯頑張らせていただきます');
  assert.equal(questions[6].explanation, 'ちょっとくらいサボってもいいよね！いやダメでしょ！');
  assert.equal(questions[9].text.split('\n').length, 10);
});
