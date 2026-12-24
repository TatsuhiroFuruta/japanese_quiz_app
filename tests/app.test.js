import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { questions } from '../js/questions.js';

// app.js が使う範囲だけの簡易DOM
class FakeElement {
  constructor() {
    this.children = [];
    this.listeners = {};
    this.textContent = '';
    this.classes = new Set();
    this.classList = {
      add: (name) => this.classes.add(name),
      remove: (name) => this.classes.delete(name),
      toggle: (name, on) => (on ? this.classes.add(name) : this.classes.delete(name)),
    };
  }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  querySelectorAll() { return this.children.map((item) => item.children[0]); }
  click() { if (!this.disabled) this.listeners.click(); }
  setAttribute() {}
  focus() {}
  scrollIntoView() {}
  showModal() { this.open = true; }
  close() { this.open = false; this.listeners.close?.(); }
}

const nodes = {};
const $ = (id) => (nodes[id] ??= new FakeElement());
let sounding = 0;
globalThis.document = {
  getElementById: $,
  createElement: () => new FakeElement(),
  querySelector: () => ({ content: 'https://a.example/' }),
};
globalThis.window = { scrollTo() {} };
globalThis.matchMedia = () => ({ matches: true });
globalThis.AudioContext = class {
  currentTime = 0;
  resume() { return Promise.resolve(); }
  createGain() { return { gain: { setTargetAtTime() {} }, connect: (node) => node }; }
  createOscillator() {
    return { frequency: {}, connect: (node) => node, start() { sounding++; }, stop() { sounding--; } };
  }
};
await import('../js/app.js');

function answer() {
  const text = questions.find((_, i) => $('number').textContent === `第${'一二三四五六七八九十'[i]}問`).answer;
  $('choices').querySelectorAll().find((button) => button.textContent === text).click();
}

const buttons = (id) => $(id).querySelectorAll();
const picked = () => buttons('choices').filter((button) => button.classes.has('picked'));
const allText = (node) => [node.textContent, ...node.children.map(allText)].join(' ');
const useHelp = (order) => { $('help').click(); buttons('help-list')[order].click(); };

test('お助けを使うと、選ばれた選択肢だけ濃くなる', () => {
  $('start').click();
  assert.equal(picked().length, 0);
  $('help').click();
  assert.equal($('help-dialog').open, true);
  assert.equal($('help-menu').hidden, false);
  assert.equal($('help-result').hidden, true);

  buttons('help-list')[0].click();
  assert.equal($('help-menu').hidden, true);
  assert.equal($('help-result').hidden, false);
  assert.equal($('help-name').textContent, 'フルちゃんの気まぐれ');
  assert.equal(picked().length, 2);
  assert.deepEqual(
    $('help-picks').children.map((item) => item.textContent),
    picked().map((button) => button.textContent),
  );
  assert.equal($('help-note').hidden, false);
  assert.equal($('help-note-text').textContent, 'フルちゃんが選んだのは、色の濃い二つ');
  assert.equal($('help').disabled, true);

  $('help-return').click();
  assert.equal($('help-dialog').open, false);
  assert.equal(picked().length, 2);
});

test('タヌキはセリフだけを残す', () => {
  $('start').click();
  useHelp(2);
  assert.equal(picked().length, 0);
  assert.equal($('help-line').textContent, questions[0].tanuki);
  assert.equal($('help-line').hidden, false);
  assert.equal($('help-note-text').textContent, questions[0].tanuki);
});

test('回答すると濃淡とひとことが消える', () => {
  $('start').click();
  useHelp(1);
  assert.equal(picked().length, 1);
  answer();
  assert.equal(picked().length, 0);
  assert.equal($('help-note').hidden, true);
  assert.equal($('help').disabled, true);
});

test('使ったものは次の問題で選べず、もう一度挑戦すると復活する', () => {
  const used = () => buttons('help-list').map((button) => [button.disabled, allText(button).includes('使用済み')]);
  $('start').click();
  useHelp(0);
  answer();
  $('next').click();
  assert.equal($('help').disabled, false);
  assert.equal($('help-note').hidden, true);
  assert.deepEqual(used(), [[true, true], [false, false], [false, false]]);

  $('retry').click();
  assert.deepEqual(used(), [[false, false], [false, false], [false, false]]);
});

test('<dialog>に対応していなければ、お助けボタンを出さない', () => {
  $('help-dialog').showModal = undefined;
  $('start').click();
  assert.equal($('help').hidden, true);
  answer();
  assert.equal($('feedback').hidden, false);

  delete $('help-dialog').showModal;
  $('start').click();
  assert.equal($('help').hidden, false);
});

test('モールス再生中にお助けを開くと、音が止まる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  $('start').click();
  for (let i = 0; i < 7; i++) { answer(); $('next').click(); }
  $('play').click();
  assert.equal(sounding, 1);
  $('help').click();
  assert.equal(sounding, 0);
  assert.equal($('play').textContent, '再生');
});

test('モールス再生中に次へ進むと、音もランプも止まる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  $('start').click();
  for (let i = 0; i < 7; i++) { answer(); $('next').click(); }
  assert.equal($('number').textContent, '第八問');

  answer();
  $('play').click(); // 回答後にもう一度聴く
  t.mock.timers.tick(10);
  assert.equal(sounding, 1);
  assert.ok($('lamp').classes.has('on'));

  $('next').click();
  assert.equal($('number').textContent, '第九問');
  assert.equal(sounding, 0);
  assert.equal($('lamp').classes.has('on'), false);
  assert.equal($('play').textContent, '再生');
});

test('問題文は、モールスの八・九問目だけ「この信号と」になる', () => {
  $('start').click();
  for (let i = 0; i < 10; i++) {
    const target = i === 7 || i === 8 ? 'この信号' : '下線部';
    assert.equal($('instruction').textContent, `${target}とニュアンスの近いものを選びなさい`);
    answer();
    $('next').click();
  }
});

test('結果からタイトルに戻り、一問目から始め直せる', () => {
  $('start').click();
  for (let i = 0; i < 10; i++) { answer(); $('next').click(); }
  assert.equal($('result').hidden, false);
  assert.equal($('score-number').textContent, '十');

  $('home').click();
  assert.equal($('title').hidden, false);
  assert.equal($('result').hidden, true);

  $('start').click();
  assert.equal($('title').hidden, true);
  assert.equal($('number').textContent, '第一問');
});

test('Google Fontsの読み込みを待たずに画面を表示する', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const link = html.match(/<link rel="stylesheet" href="https:\/\/fonts[^>]+>/)[0];
  assert.match(link, /media="print"/);
  assert.match(link, /onload="this\.media='all'"/);
});

test('<dialog>に対応していないブラウザでも、閉じたモーダルの中身は見えない', () => {
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.help-dialog:not\(\[open\]\) \{ display: none; \}/);
});
