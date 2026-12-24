import test from 'node:test';
import assert from 'node:assert/strict';
import { questions } from '../js/questions.js';
import { createQuiz } from '../js/quiz.js';

// 結果が毎回同じになる乱数
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hitRate(id) {
  const random = seeded(1);
  let hits = 0;
  for (let i = 0; i < 10000; i++) {
    if (createQuiz(questions, random).useHelp(id).picks.includes(questions[0].answer)) hits++;
  }
  return hits / 10000;
}
const answerAndNext = (quiz) => { quiz.answer(quiz.current().question.answer); quiz.next(); };

test('フルちゃんは異なる2つを画面の並び順で選び、約50%で正解を含む', () => {
  const quiz = createQuiz(questions, seeded(2));
  const { choices } = quiz.current();
  const { picks } = quiz.useHelp('furu');
  assert.equal(new Set(picks).size, 2);
  assert.deepEqual(picks, choices.filter((choice) => picks.includes(choice)));
  const rate = hitRate('furu');
  assert.ok(rate > 0.48 && rate < 0.52, `${rate}`);
});
test('わんこは1つ選び、約80%で正解する', () => {
  assert.equal(createQuiz(questions).useHelp('wanko').picks.length, 1);
  const rate = hitRate('wanko');
  assert.ok(rate > 0.78 && rate < 0.82, `${rate}`);
});
test('わんこが外すときは、ハズレ3つのどれも選ばれる', () => {
  const random = seeded(3), missed = new Set();
  for (let i = 0; i < 1000; i++) missed.add(createQuiz(questions, random).useHelp('wanko').picks[0]);
  missed.delete(questions[0].answer);
  assert.deepEqual([...missed].sort(), [...questions[0].others].sort());
});
test('タヌキは選択肢を選ばない', () => {
  assert.deepEqual(createQuiz(questions).useHelp('tanuki'), { id: 'tanuki', picks: [] });
});
test('1問につき1つだけ使える', () => {
  const quiz = createQuiz(questions);
  const first = quiz.useHelp('furu');
  assert.equal(quiz.useHelp('furu'), null);
  assert.equal(quiz.useHelp('wanko'), null);
  assert.deepEqual(quiz.help, first);
  assert.equal(quiz.isHelpUsed('wanko'), false);
  assert.equal(quiz.canUseHelp, false);
});
test('次の問題では、使っていないものだけ使える', () => {
  const quiz = createQuiz(questions);
  quiz.useHelp('furu');
  answerAndNext(quiz);
  assert.equal(quiz.help, null);
  assert.equal(quiz.canUseHelp, true);
  assert.equal(quiz.useHelp('furu'), null);
  assert.ok(quiz.useHelp('wanko'));
});
test('3つとも使うと、もう使えない', () => {
  const quiz = createQuiz(questions);
  for (const id of ['furu', 'wanko', 'tanuki']) { quiz.useHelp(id); answerAndNext(quiz); }
  assert.equal(quiz.canUseHelp, false);
});
test('回答後は使えない', () => {
  const quiz = createQuiz(questions);
  quiz.answer(questions[0].answer);
  assert.equal(quiz.canUseHelp, false);
  assert.equal(quiz.useHelp('wanko'), null);
  assert.equal(quiz.isHelpUsed('wanko'), false);
});
