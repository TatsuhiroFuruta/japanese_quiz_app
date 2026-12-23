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
