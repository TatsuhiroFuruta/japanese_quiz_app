import test from 'node:test';
import assert from 'node:assert/strict';
import { createMorsePlayer } from '../js/morse-player.js';

const timeline = {
  marks: [
    { symbol: 0, mark: 0, start: 0, duration: 90 },
    { symbol: 0, mark: 1, start: 180, duration: 270 },
    { symbol: 1, mark: 0, start: 720, duration: 90 },
  ],
  total: 810,
};

// 音を出せないNode.jsの代わりに、発振器の開始と停止だけを記録する
function fakeAudio({ resume = () => Promise.resolve() } = {}) {
  const log = { started: 0, stopped: 0, contexts: 0 };
  const param = () => ({ value: 0, setTargetAtTime() {} });
  const createContext = () => {
    log.contexts++;
    return {
      currentTime: 0,
      destination: {},
      resume,
      createGain: () => ({ gain: param(), connect: (node) => node }),
      createOscillator: () => ({
        frequency: param(),
        connect: (node) => node,
        start() { log.started++; },
        stop() { log.stopped++; },
      }),
    };
  };
  return { log, createContext };
}

function setup(t, createContext) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const events = [];
  let ended = 0;
  const player = createMorsePlayer({
    timeline,
    createContext,
    onMark: (mark) => events.push(mark),
    onEnd: () => { ended++; },
  });
  return { player, events, ended: () => ended, tick: (ms) => t.mock.timers.tick(ms) };
}

function assertPlaysThrough({ player, events, ended, tick }) {
  player.play();
  assert.equal(player.playing, true);
  tick(809);
  assert.equal(ended(), 0);
  tick(1);
  assert.deepEqual(events.filter(Boolean), timeline.marks);
  assert.equal(events.at(-1), null);
  assert.equal(ended(), 1);
  assert.equal(player.playing, false);
}

test('符号の順に点灯し、最後に終わる', (t) => {
  const { log, createContext } = fakeAudio();
  assertPlaysThrough(setup(t, createContext));
  assert.equal(log.started, 1);
  assert.equal(log.stopped, 1);
});

test('音が作れなくても点灯する', (t) => {
  assertPlaysThrough(setup(t, () => { throw new Error('unsupported'); }));
});

test('音の準備が終わらなくても点灯する', (t) => {
  assertPlaysThrough(setup(t, fakeAudio({ resume: () => new Promise(() => {}) }).createContext));
});

test('音の準備に失敗しても点灯する', (t) => {
  assertPlaysThrough(setup(t, fakeAudio({ resume: () => Promise.reject(new Error('blocked')) }).createContext));
});

test('停止すると音も点灯も残らない', (t) => {
  const { log, createContext } = fakeAudio();
  const { player, events, ended, tick } = setup(t, createContext);
  player.play();
  tick(200);
  player.stop();
  assert.equal(log.stopped, 1);
  assert.equal(events.at(-1), null);
  assert.equal(ended(), 1);
  assert.equal(player.playing, false);
  const count = events.length;
  tick(5000);
  player.stop();
  assert.equal(events.length, count);
  assert.equal(ended(), 1);
});

test('再生中のplay()は重ならない', (t) => {
  const { log, createContext } = fakeAudio();
  const { player } = setup(t, createContext);
  player.play();
  player.play();
  assert.equal(log.started, 1);
});

test('もう一度再生でき、AudioContextは使い回す', (t) => {
  const { log, createContext } = fakeAudio();
  const { player, tick } = setup(t, createContext);
  player.play();
  tick(810);
  player.play();
  assert.equal(log.started, 2);
  assert.equal(log.contexts, 1);
});
