# お助け機能 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** フルちゃん・わんこ・タヌキのお助け機能を、モーダルのメニューから使えるようにする。

**Architecture:** 使えるルールと選び方は`js/quiz.js`に加え、名前と説明は`js/helps.js`、セリフは`js/questions.js`に置く。`js/app.js`は`<dialog>`の開閉と表示だけを受け持つ。

**Tech Stack:** HTML / CSS / JavaScript（ES Modules）、標準の`<dialog>`、`node --test`

**Spec:** `docs/superpowers/specs/2026-12-24-help-animals-design.md`

## Global Constraints

- ブランチは`feature/help-animals`。`main`には、依頼者に確認するまで取り込まない
- 外部ライブラリを追加しない。アプリ内のファイル参照は相対パス
- 名前・説明・セリフは設計書から一字一句そのまま写す
- フルちゃんが当たる確率（50%）は画面に出さない
- 淡い色を基本にし、濃い色はフルちゃん・わんこが選んだ選択肢だけに使う
- 回答後の正誤表示は、今の見た目を変えない
- 見た目は`.superpowers/brainstorm/4153-1798098891/content/help-shade-v2.html`に合わせる
- 自動テストの既存27件を通したままにする
- コミットメッセージの末尾に`Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`を付ける

## Review Focus

1. 動物を素早く2回押す、続けて別の動物を押す → 1つだけ使用済みになる（Task 1）
2. 結果をEscキーや外側を押して閉じる → 使用済みのまま、結果が問題の画面に残る（Task 2）
3. 幅320px・高さ568pxでメニューや長いセリフを開く → モーダル内でスクロールでき、閉じるボタンに届く（Task 2）
4. `<dialog>`に対応していない古いブラウザ → 「お助け」を出さず、クイズは今までどおり遊べる（Task 2）
5. 画像の読み込みが遅い・失敗する → 名前と結果は読め、ボタンの位置もずれない（Task 2）

## ファイル構成

| ファイル | 変更 |
|---|---|
| `js/helps.js` | 新規。3つのお助けの名前・説明・画像・ひとこと |
| `js/questions.js` | 各問に`tanuki`（セリフ）を追加 |
| `js/quiz.js` | お助けのルールと選び方 |
| `js/app.js`、`index.html`、`css/style.css` | ボタン、モーダル、濃淡 |
| `assets/source/help-*`、`assets/help-*.jpg` | 元画像のコピーと公開用画像 |
| `tests/help.test.js` | 新規。ルールと選び方 |
| `tests/questions.test.js`、`tests/app.test.js` | セリフと画面のテストを追加 |

---

### Task 1: お助けのルールと内容

**Files:**
- Create: `js/helps.js`, `tests/help.test.js`
- Modify: `js/questions.js`, `js/quiz.js`, `tests/questions.test.js`

**Interfaces:**
- Produces:
  - `helps: Array<{id: 'furu'|'wanko'|'tanuki', name: string, description: string, image: string, note: string|null}>`。並びはフルちゃん、わんこ、タヌキ。`image`は`assets/help-<id>.jpg`。`note`は順に「フルちゃんが選んだのは、色の濃い二つ」「わんこが選んだのは、色の濃いひとつ」`null`
  - `questions[i].tanuki: string`
  - `createQuiz`の戻り値に追加:
    - `useHelp(id): {id, picks: string[]} | null`。使えないときは`null`。`picks`は画面の並び順で、タヌキは空の配列
    - `help: {id, picks} | null`（今の問題で使ったもの。読み取り専用）
    - `isHelpUsed(id): boolean`
    - `canUseHelp: boolean`（回答前で、この問題では未使用で、残りがある。読み取り専用）

- [ ] **Step 1: 失敗するテストを書く**

```js
// tests/help.test.js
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
```

`tests/questions.test.js`には、10問の`tanuki`が設計書のセリフの表と一致するテストを、10個の文字列をそのまま書いて追加する。`helps`の名前と説明も、設計書の文字列と一致することを確かめる。

- [ ] **Step 2: 失敗を確認** — `npm test` → 追加分がFAIL
- [ ] **Step 3: 実装** — フルちゃんは`shuffle`した先頭2つを画面の並び順に戻す。わんこは`random() < 0.8`なら正解、それ以外は`others`から均等に1つ。どちらも`createQuiz`に渡された`random`を使う
- [ ] **Step 4: 成功を確認** — `npm test` → 全件PASS
- [ ] **Step 5: コミット** — `feat: add help rules and messages`

### Task 2: 画像、モーダル、濃淡

**Files:**
- Create: `assets/source/help-furu-original.png`, `assets/source/help-wanko-original.jpeg`, `assets/source/help-tanuki-original.jpeg`, `assets/help-furu.jpg`, `assets/help-wanko.jpg`, `assets/help-tanuki.jpg`
- Modify: `index.html`, `css/style.css`, `js/app.js`, `tests/app.test.js`

**Interfaces:**
- Consumes: Task 1の`helps`、`questions[i].tanuki`、`useHelp`、`help`、`isHelpUsed`、`canUseHelp`
- Produces: 画面のid。`help`（ボタン）、`help-dialog`、`help-menu`、`help-list`、`help-close`、`help-result`、`help-name`、`help-image`、`help-picks`、`help-line`、`help-return`、`help-note`、`help-note-image`、`help-note-text`。選ばれた選択肢のクラスは`picked`

- [ ] **Step 1: 画像を用意** — 依頼者の3枚を上の名前で`assets/source/`にコピーし、元と一致することを`cmp`で確かめる。公開用は`magick <元> -strip -resize 640x640 -quality 82 assets/help-<id>.jpg`

- [ ] **Step 2: 失敗するテストを`tests/app.test.js`に書く** — 簡易DOMに`showModal()`と`close()`（`open`を切り替える）を足す

| テスト名 | 確認すること |
|---|---|
| お助けを使うと、選ばれた選択肢だけ濃くなる | `help`を押すと`help-dialog.open`。`help-list`の1番目（フルちゃん）を押すと、`picked`の付いた選択肢がちょうど2つ、`help-note`が表示、`help`が`disabled`、`help-result`が表示 |
| タヌキはセリフだけを残す | `picked`が0個、`help-note-text`と`help-line`が一問目のセリフ |
| 回答すると濃淡とひとことが消える | 回答後に`picked`が0個、`help-note.hidden === true`、`help.disabled === true` |
| 使ったものは次の問題で選べない | 次の問題で`help.disabled === false`、メニューのフルちゃんだけ`disabled`で「使用済み」を含む |
| もう一度挑戦すると3つとも復活する | `retry`の後、メニューの3つとも`disabled`でない |
| モールス再生中にお助けを開くと音が止まる | `help`を押した後、鳴っている音が0、`play`が「再生」 |
| `<dialog>`に対応していなければボタンを出さない | `showModal`がない状態で始めると`help.hidden === true`で、回答できる |

- [ ] **Step 3: 失敗を確認** — `npm test` → 追加分がFAIL

- [ ] **Step 4: `index.html`と`js/app.js`を実装**
  - `help`は見出しの中央。`<dialog>`は`aria-labelledby`で見出しと結びつける
  - メニューの各項目は`<button>`で、画像の`alt`は空。使用済みは`disabled`にし、名前の下に「使用済み」
  - お助けを選んだ時点で`useHelp`を呼び、問題の画面も更新する。そのため、どう閉じても結果は残る
  - 外側を押したら閉じる（`event.target`が`<dialog>`自身のとき）
  - 結果に切り替えたら`help-name`へフォーカスを移す
  - `picked`の選択肢に、読み上げ用の「フルちゃんが選択」または「わんこが選択」を付け、回答時に消す
  - `showModal`の有無は`showQuestion`のたびに調べる

- [ ] **Step 5: `css/style.css`を実装**
  - 選択肢は淡い色を基本にし、`picked`で今の濃い色にする。古いブラウザでも出るよう、`color-mix`は使わず次の値を書く

| 色 | 濃い色 | 淡い背景 | 縁と影 | 文字 |
|---|---|---|---|---|
| 赤 | `#d92f3c` | `#fae2e0` | `#eea1a7` | `#b22731` |
| 緑 | `#237d63` | `#e2ece5` | `#9cc4b9` | `#1d6651` |
| 青 | `#1f66b0` | `#e2e9ef` | `#9abadb` | `#195490` |
| 紫 | `#7636ea` | `#ede3f6` | `#c1a4f5` | `#612cc0` |

  - お助けボタンは背景`#fff1c4`、縁`#d9a520`、影`#e3bd58`、文字`#6b4e00`。押せないときは背景`#ebe6da`、縁`#d3ccbe`、文字`#6f6a62`で影なし
  - `<dialog>`は最大幅440px、高さは画面内に収め、あふれたら中でスクロールする。開いている間は後ろの画面をスクロールさせない
  - 画像は枠の大きさを先に決め、読み込み前後で位置がずれないようにする

- [ ] **Step 6: 成功を確認** — `npm test` → 全件PASS

- [ ] **Step 7: ブラウザで確認**（`python3 -m http.server 8000 --bind 127.0.0.1`）

| 操作 | 期待する結果 |
|---|---|
| 一問目でフルちゃん、二問目でわんこ、三問目でタヌキ | モックアップどおり。四問目以降はお助けが灰色 |
| 淡い選択肢を選んで回答 | 回答でき、正誤表示は今までと同じ |
| 結果をEscキーで閉じる、外側を押して閉じる | 結果が問題の画面に残る |
| メニューを何も使わず閉じる | どれも使用済みにならない |
| 320×568で一・八・十問目のメニューと結果 | 横にはみ出さず、下のボタンまで届く |
| キーボードだけで開く、選ぶ、戻る、回答する | できる。閉じると`help`か問題の画面にフォーカスが戻る |
| 画像のURLを一時的に壊す | 名前と結果が読め、操作できる |
| お助けを使わず最後まで | 今までどおり遊べる |
| コンソール | エラーなし |

- [ ] **Step 8: コミット** — `feat: add help dialog and choice shading`

### Task 3: レビューとブランチのプッシュ

- [ ] **Step 1:** ブランチ全体を別のエージェントがレビューし、重要な指摘はテストを先に書いて直す
- [ ] **Step 2:** 載せるファイルに個人情報や鍵が含まれていないことを確認する
- [ ] **Step 3:** `git push -u origin feature/help-animals`
- [ ] **Step 4:** 依頼者に手元で遊んでもらい、`main`への取り込み方を確認する。返事があるまで取り込まない
