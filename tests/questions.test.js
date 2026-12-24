import test from 'node:test';
import assert from 'node:assert/strict';
import { helps } from '../js/helps.js';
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

test('タヌキのセリフが設計書どおり', () => {
  assert.deepEqual(questions.map((q) => q.tanuki), [
    '絶対やっちゃーダメなことになるのかな？',
    '面倒だなと表現する時にも使うのかな？',
    '英単語を調べると、なになに、「interesting」と「interested」。このあたり、関連がありそうですね',
    'メールや紙の書類でよく見るやつだ。確認すればいいってことですよね',
    'わしにもわからん。これは難しすぎる。お主の力で頑張るのじゃ',
    '下線部について、前の問題のどこかで解説してたの見たことあるぞ',
    '「差し支えない」は「支障がない」、「問題ない」という意味なのかぁ〜！へぇ〜',
    'この問題を見た今の感想は？',
    'また、モールス信号...。今回は真面目なのを選ぶか...',
    '古文難しい〜！これまでの問題で選択肢の一部に違和感がありましたよね。まさか...そんなことがあるというのか？',
  ]);
});

test('お助けの名前と説明が設計書どおり', () => {
  assert.deepEqual(helps.map(({ id, name, description }) => [id, name, description]), [
    ['furu', 'フルちゃんの気まぐれ', 'フルちゃんが気分で正解だと思う選択肢を二つ選択。間違っていることがあるので注意！'],
    ['wanko', 'わんこの直感', '正解と思う選択肢をわんこが一つ選択。正答率は80%'],
    ['tanuki', 'タヌキのつぶやき', 'クイズを見たタヌキがセリフをつぶやく。ヒントになるのかはクイズ次第'],
  ]);
});
