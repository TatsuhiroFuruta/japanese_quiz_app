import test from 'node:test';
import assert from 'node:assert/strict';
import { questions } from '../js/questions.js';
import { createQuiz } from '../js/quiz.js';

test('正解なら加点し、同じ問題への2回目の回答は無視する', () => {
  const quiz = createQuiz(questions);
  assert.deepEqual(quiz.answer(questions[0].answer), { correct: true });
  assert.equal(quiz.answer(questions[0].answer), null);
  assert.equal(quiz.score, 1);
});
test('不正解は加点しない', () => {
  const quiz = createQuiz(questions);
  assert.deepEqual(quiz.answer(questions[0].others[0]), { correct: false });
  assert.equal(quiz.score, 0);
});
test('回答前は次へ進めない', () => {
  const quiz = createQuiz(questions);
  quiz.next();
  assert.equal(quiz.index, 0);
});
test('全問正解で終わると10点', () => {
  const quiz = createQuiz(questions);
  for (const q of questions) { assert.equal(quiz.finished, false); quiz.answer(q.answer); quiz.next(); }
  assert.equal(quiz.finished, true);
  assert.equal(quiz.score, 10);
});
test('並び順は乱数で変わり、同じ問題の表示中は変わらない', () => {
  const a = createQuiz(questions, () => 0), b = createQuiz(questions, () => 0.999);
  assert.notDeepEqual(a.current().choices, b.current().choices);
  assert.deepEqual(a.current().choices, a.current().choices);
  assert.deepEqual([...a.current().choices].sort(), [questions[0].answer, ...questions[0].others].sort());
});
