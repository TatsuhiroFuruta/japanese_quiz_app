import { questions } from './questions.js';
import { createQuiz } from './quiz.js';
import { buildTimeline, encodeMorse } from './morse.js';
import { createMorsePlayer } from './morse-player.js';
import { buildShareUrl, toKanji } from './share.js';

const $ = (id) => document.getElementById(id);
const siteUrl = document.querySelector('meta[property="og:url"]').content;

let quiz;
let symbols = [];
let player = null;
let audioContext = null;

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function show(screenId, focusTarget) {
  for (const id of ['title', 'question', 'result']) $(id).hidden = id !== screenId;
  window.scrollTo(0, 0);
  focusTarget.focus({ preventScroll: true });
}

function renderText({ text, underline }) {
  const start = text.indexOf(underline);
  $('text').replaceChildren(
    text.slice(0, start),
    element('u', '', underline),
    text.slice(start + underline.length),
  );
  $('text').classList.toggle('long', text.includes('\n'));
}

function renderMorse(kana) {
  symbols = encodeMorse(kana);
  const signals = symbols.map(({ code }) =>
    [...code].map((signal) => element('i', signal === '.' ? 'dot' : 'dash')));
  $('code').replaceChildren(...signals.map((group) => {
    const span = element('span');
    span.append(...group);
    return span;
  }));

  let lit = null;
  player = createMorsePlayer({
    timeline: buildTimeline(symbols),
    createContext: () => (audioContext ??= new AudioContext()),
    onMark(mark) {
      lit?.classList.remove('on');
      lit = mark && signals[mark.symbol][mark.mark];
      lit?.classList.add('on');
      $('lamp').classList.toggle('on', Boolean(mark));
    },
    onEnd() { $('play').textContent = '再生'; },
  });
}

function renderDecoded() {
  $('decoded').replaceChildren(...symbols.map(({ kana, code }) =>
    element('li', '', `${kana} ${code.replaceAll('.', '・').replaceAll('-', '－')}`)));
}

function showQuestion() {
  const { question, choices } = quiz.current();
  const isMorse = question.morse !== null;
  player?.stop();
  symbols = [];
  player = null;

  $('number').textContent = `第${toKanji(quiz.index + 1)}問`;
  $('instruction').textContent = `${isMorse ? 'この信号' : '下線部'}とニュアンスの近いものを選びなさい`;
  $('text').hidden = isMorse;
  $('morse').hidden = !isMorse;
  if (isMorse) renderMorse(question.morse);
  else renderText(question);

  $('choices').replaceChildren(...choices.map((choice) => {
    const button = element('button', 'pop choice', choice);
    button.type = 'button';
    button.addEventListener('click', () => answer(choice));
    const item = element('li');
    item.append(button);
    return item;
  }));
  $('feedback').hidden = true;
  $('explanation').textContent = '';
  $('decoded').replaceChildren();
  show('question', $('number'));
}

function answer(choice) {
  const { question, choices } = quiz.current();
  const result = quiz.answer(choice);
  if (!result) return;
  player?.stop();

  [...$('choices').querySelectorAll('button')].forEach((button, i) => {
    button.disabled = true;
    if (choices[i] === question.answer) {
      button.classList.add('correct');
      button.append(element('span', 'tag', '◯ 正解'));
    } else if (choices[i] === choice) {
      button.classList.add('wrong');
      button.append(element('span', 'tag', '✕ あなたの回答'));
    }
  });

  $('verdict').classList.toggle('is-correct', result.correct);
  $('verdict-label').textContent = result.correct ? '正解！' : '不正解';
  $('explanation').textContent = question.explanation;
  renderDecoded();
  $('decoded').hidden = symbols.length === 0;
  $('next').textContent = quiz.index === questions.length - 1 ? '結果を見る' : '次の問題へ';
  $('feedback').hidden = false;
  $('verdict').focus({ preventScroll: true });
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('feedback').scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
}

function showResult() {
  $('score-number').textContent = toKanji(quiz.score);
  $('share').href = buildShareUrl(quiz.score, siteUrl);
  show('result', $('score'));
}

function startQuiz() {
  quiz = createQuiz(questions);
  showQuestion();
}

$('start').addEventListener('click', startQuiz);
$('retry').addEventListener('click', startQuiz);
$('home').addEventListener('click', () => show('title', $('start')));
$('next').addEventListener('click', () => {
  quiz.next();
  if (quiz.finished) showResult();
  else showQuestion();
});
$('play').addEventListener('click', () => {
  if (player.playing) {
    player.stop();
  } else {
    $('play').textContent = '停止';
    player.play();
  }
});
