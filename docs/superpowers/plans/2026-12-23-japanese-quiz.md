# 日本語力検定？ 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 全10問のネタ寄り4択クイズを作り、GitHub Pagesで公開してXでシェアできるようにする。

**Architecture:** `index.html` 1枚の中でタイトル・出題・結果を切り替える。クイズの進行、モールス変換、シェア文は画面に触れない小さなモジュールに分けてテストし、`app.js`が画面とつなぐ。

**Tech Stack:** HTML / CSS / JavaScript（ES Modules）、Web Audio API、Node.js標準の`node --test`、GitHub Pages

**Spec:** `docs/superpowers/specs/2026-12-23-japanese-quiz-design.md`

## Global Constraints

- ビルド不要、外部ライブラリなし。Google Fontsだけ外部から読み込む
- アプリ内のファイル参照はすべて相対パス。OGPの画像とURLだけ絶対URL
- 問題文は全問「下線部とニュアンスの近いものを選びなさい」
- クイズの文言は設計書の「クイズ内容」から一字一句そのまま写す
- 問題番号と正答数は漢数字。0は「零」
- 正誤は色・記号・文字の3つで示す。正解は赤 `#d92f3c`、不正解は青 `#1f66b0`
- モールスの答えは、回答前に画面にも読み上げ用の文にも出さない
- `assets/source/`の元画像は変更しない
- 見た目はモックアップ`washi-pop-v2.html`（タイトル・出題・モールス）と`washi-pop-v3.html`（回答後・結果）に合わせる。場所は`.superpowers/brainstorm/5488-1798036517/content/`
- コミットメッセージの末尾に`Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`を付ける

## Review Focus

1. 選択肢を素早く2回押す → 1回だけ数える（Task 1）
2. 音が使えない、または音の準備が終わらない → ランプと記号は動く（Task 2）
3. モールス再生中に回答・次へ進む・再生を連打 → 音が残らず、重ならない（Task 2、4）
4. 幅320pxで長い選択肢や十問目を表示 → はみ出さず、最後まで操作できる（Task 4）
5. Google Fontsを読み込めない → 端末の書体で最後まで遊べる（Task 4）

## ファイル構成

| ファイル | 役割 |
|---|---|
| `index.html` | 3画面の骨組み、OGP、favicon |
| `css/style.css` | 見た目 |
| `js/questions.js` | 10問の文言 |
| `js/quiz.js` | 出題順、回答、正答数 |
| `js/share.js` | 漢数字、投稿文、シェア用URL |
| `js/morse.js` | カナ→符号→再生タイミング |
| `js/morse-player.js` | 音とランプの再生・停止 |
| `js/app.js` | 画面とのつなぎ |
| `tests/*.test.js` | 自動テスト |
| `assets/` | 公開用の画像 |

---

### Task 1: クイズの内容と進行

**Files:**
- Create: `package.json`, `js/questions.js`, `js/quiz.js`, `js/share.js`
- Test: `tests/questions.test.js`, `tests/quiz.test.js`, `tests/share.test.js`

**Interfaces:**
- Produces:
  - `questions: Array<{text: string|null, underline: string|null, morse: string|null, answer: string, others: string[], explanation: string}>`。`text`内の改行は`\n`。八・九問目は`text`と`underline`が`null`
  - `createQuiz(questions, random = Math.random)` → `{ index: number, score: number, finished: boolean, current(): {question, choices: string[]}, answer(choice: string): {correct: boolean} | null, next(): void }`。`index`、`score`、`finished`は読み取り専用
  - `toKanji(n: number): string`（0〜10）
  - `buildShareText(score: number): string`、`buildShareUrl(score: number, siteUrl: string): string`

- [ ] **Step 1: 準備**

`git init -b main`を実行。`.gitignore`は作成済み。最初のコミット前に`git status --short --ignored`で、`.superpowers/`と`.DS_Store`が対象外になっていることを確認する。`package.json`は`"private": true`、`"type": "module"`、`"scripts": {"test": "node --test"}`。

- [ ] **Step 2: 失敗するテストを書く**

```js
// tests/questions.test.js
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

// tests/quiz.test.js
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

// tests/share.test.js
test('0から10までの漢数字', () => {
  assert.deepEqual(Array.from({ length: 11 }, (_, n) => toKanji(n)),
    ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']);
});
test('投稿文とURL', () => {
  const text = '「日本語力検定？〜清く、正しく、美しく〜」で十問中七問正解しました！\n#日本語力検定';
  assert.equal(buildShareText(7), text);
  const url = new URL(buildShareUrl(7, 'https://a.example/quiz/'));
  assert.equal(url.origin + url.pathname, 'https://x.com/intent/post');
  assert.equal(url.searchParams.get('text'), text);
  assert.equal(url.searchParams.get('url'), 'https://a.example/quiz/');
});
```

- [ ] **Step 3: 失敗を確認** — `npm test` → モジュールが見つからずFAIL
- [ ] **Step 4: 3つのモジュールを実装** — 並べ替えはFisher–Yatesで、問題ごとに`createQuiz`の時点で1回だけ行う
- [ ] **Step 5: 成功を確認** — `npm test` → 全件PASS
- [ ] **Step 6: 設計書と文言を見比べる** — 10問の出題文・選択肢・解説が一致していること
- [ ] **Step 7: コミット** — 設計書・計画書・元画像も含め、`feat: add quiz content and logic`

### Task 2: モールス信号の変換と再生

**Files:**
- Create: `js/morse.js`, `js/morse-player.js`
- Test: `tests/morse.test.js`, `tests/morse-player.test.js`

**Interfaces:**
- Produces:
  - `encodeMorse(kana: string): Array<{kana: string, code: string}>`。`code`は`.`と`-`。未対応の文字は`Error`
  - `buildTimeline(symbols): {marks: Array<{symbol: number, mark: number, start: number, duration: number}>, total: number}`（ミリ秒）
  - `createMorsePlayer({timeline, onMark, onEnd, createContext})` → `{ playing: boolean, play(): void, stop(): void }`。`onMark(mark | null)`は点灯時に符号、消灯時に`null`。`onEnd()`は自然終了と`stop()`のどちらでも1回呼ぶ。`createContext`の既定値は`() => new AudioContext()`

- [ ] **Step 1: 失敗するテストを書く**

```js
// tests/morse.test.js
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
```

`tests/morse-player.test.js`は`mock.timers.enable({ apis: ['setTimeout'] })`と偽の`createContext`を使い、次を確かめる。

| テスト名 | 確認すること |
|---|---|
| 符号の順に点灯し、最後に終わる | `onMark`の順番が`marks`と一致し、`total`経過後に`onEnd`が1回、`playing === false` |
| 音が作れなくても点灯する | `createContext`が例外を投げても、点灯と`onEnd`が上と同じ |
| 音の準備が終わらなくても点灯する | `resume()`が解決しないPromiseでも、点灯が上と同じ |
| 停止すると音も点灯も残らない | 途中の`stop()`で発振器の`stop`が呼ばれ、`onMark(null)`が届き、以後は何も呼ばれない |
| 再生中の`play()`は重ならない | `play()`を2回呼んでも発振器は1つ |

- [ ] **Step 2: 失敗を確認** — `npm test` → 新しいテストがFAIL
- [ ] **Step 3: `js/morse.js`を実装** — 濁点は`normalize('NFD')`で分け、U+3099を`゛`に置き換える。符号表は設計書のとおり
- [ ] **Step 4: `js/morse-player.js`を実装** — 650Hzの正弦波。音量は0.18と0を時定数4msで切り替え、プツ音を防ぐ。ランプは`setTimeout`で動かし、`resume()`を待たずに始める。`AudioContext`は使い回す
- [ ] **Step 5: 成功を確認** — `npm test` → 全件PASS
- [ ] **Step 6: コミット** — `feat: add Japanese morse encoder and player`

### Task 3: 公開用の画像

**Files:**
- Create: `assets/ogp.jpg`, `assets/art.jpg`, `assets/favicon-32.png`, `assets/favicon-16.png`, `assets/apple-touch-icon.png`

- [ ] **Step 1: 画像を作る**

```bash
S=assets/source
magick $S/ogp-original.jpeg -strip -resize 1200x -gravity center -crop 1200x630+0+0 +repage -quality 88 assets/ogp.jpg
magick $S/ogp-original.jpeg -strip -quality 85 assets/art.jpg
magick $S/favicon-original.jpeg -strip -gravity center -crop 720x720+0+0 +repage -resize 32x32 assets/favicon-32.png
magick $S/favicon-original.jpeg -strip -gravity center -crop 720x720+0+0 +repage -resize 16x16 assets/favicon-16.png
magick $S/favicon-original.jpeg -strip -resize 180x180 assets/apple-touch-icon.png
```

- [ ] **Step 2: 大きさを確認** — `magick identify assets/*.jpg assets/*.png` → 1200×630、1344×756、32×32、16×16、180×180
- [ ] **Step 3: 目で確認** — OGPの文字が欠けていない。faviconの「日？」が読める
- [ ] **Step 4: コミット** — `feat: add share image and icons`

### Task 4: 画面

**Files:**
- Create: `index.html`, `css/style.css`, `js/app.js`

**Interfaces:**
- Consumes: Task 1、2の全関数、Task 3の画像
- Produces: `<meta property="og:url">`の`content`が公開URLの唯一の置き場所。`app.js`はこれを`buildShareUrl`に渡す

- [ ] **Step 1: `index.html`を作る**
  - `lang="ja"`、viewport、`<title>`と`og:title`は「日本語力検定？〜清く、正しく、美しく〜」
  - `og:description`は「下線部とニュアンスの近いものを選びなさい。全十問。」、`og:type`は`website`、`twitter:card`は`summary_large_image`
  - `og:url`は`https://example.invalid/`、`og:image`は`https://example.invalid/assets/ogp.jpg`（Task 5で実際のURLに置き換える）
  - favicon 2種と`apple-touch-icon`
  - `#title`、`#question`、`#result`の3つの`<section>`。表示中以外は`hidden`
  - タイトルのロゴは`<h1>`にし、読み上げ用に全文を入れる

- [ ] **Step 2: `css/style.css`を作る** — モックアップの値を使う。画面は最大幅480pxで中央に置き、高さは固定しない。`:focus-visible`の枠と`prefers-reduced-motion`に対応。各書体には端末の書体を続けて指定する

- [ ] **Step 3: `js/app.js`を作る**
  - 選択肢は`<button>`。色は並び位置の順に赤・緑・青・紫
  - 出題文は`textContent`で組み立て、`underline`だけ`<u>`に入れる。改行は残す
  - 回答後: 全選択肢を`disabled`にし、札「◯ 正解」「✕ あなたの回答」と解説欄を表示。解説欄へフォーカスを移し、画面外ならスクロールする
  - 次へ進むボタンは「次の問題へ」、十問目だけ「結果を見る」
  - モールス: 記号、ランプ、「再生」/「停止」。回答時と次へ進むときに`player.stop()`を呼ぶ。記号の`aria-label`は回答前「モールス信号」。回答後は解説の下に「テ ・－・－－」の形で対応を並べる
  - 結果: 「十問中」「七」「問正解」。「Xでシェア」は`target="_blank" rel="noopener"`のリンク
  - 「もう一度挑戦する」は`createQuiz`を作り直し、一問目を表示する

- [ ] **Step 4: ブラウザで確認** — `python3 -m http.server 8000 --bind 127.0.0.1`で起動し、幅360pxで見る

| 操作 | 期待する結果 |
|---|---|
| 全問正解で最後まで | 「十問中 十問正解」 |
| もう一度挑戦し、全問不正解 | 正答数が0に戻って始まり、「十問中 零問正解」 |
| 選択肢を続けて2回クリック | 1回だけ数える |
| 八・九問目で再生、停止、再生中に回答 | 記号とランプが同期し、回答すると止まる |
| 八・九問目の回答前 | 解説・カナ・文の内容が、画面にも`aria-label`にもない。九問目は選択肢の文言を除く |
| キーボードだけで一問 | Tabで選択、Enterで回答、解説へフォーカスが移る |
| 「Xでシェア」のリンク先 | 投稿文とURLが正しい（投稿はしない） |
| 幅320pxとパソコン幅で一・八・十問目 | 横スクロールなし、文字やボタンのはみ出しなし |
| Google Fontsの`<link>`を一時的に外す | 最後まで遊べる。確認後に戻す |
| コンソール | エラーなし |

- [ ] **Step 5: `npm test`** — 全件PASS
- [ ] **Step 6: コミット** — `feat: add quiz screens`

### Task 5: GitHub Pagesで公開

**Files:**
- Create: `.nojekyll`, `README.md`, `tests/publish.test.js`
- Modify: `index.html`（`og:url`、`og:image`）

- [ ] **Step 1: 依頼者に確認する。返事があるまで進めない**
  - GitHubのアカウントとリポジトリ名（案: `japanese_quiz_app`）
  - 公開リポジトリにすること。コード、設計書、計画書、元画像も誰でも見られる
  - コミットに記録される名前とメールアドレス（`git log -1 --format='%an <%ae>'`）が公開されてよいか

- [ ] **Step 2: 失敗するテストを書く**

```js
// tests/publish.test.js
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const meta = (p) => html.match(new RegExp(`<meta property="${p}" content="([^"]+)"`))[1];
test('公開URLが設定されている', () => {
  assert.match(meta('og:url'), /^https:\/\/[^/]+\.github\.io\/.*\/$/);
  assert.equal(meta('og:image'), meta('og:url') + 'assets/ogp.jpg');
});
```

- [ ] **Step 3: 失敗を確認** — `npm test` → `example.invalid`のためFAIL
- [ ] **Step 4: 実際のURLに置き換え、READMEを書く** — READMEは概要、公開URL、ローカルでの起動とテストの方法。`npm test` → 全件PASS
- [ ] **Step 5: コミット** — `feat: prepare for GitHub Pages`
- [ ] **Step 6: 公開する**

```bash
gh auth status
gh repo create <確認した名前> --public --source . --push
gh api -X POST "repos/{owner}/{repo}/pages" -f "source[branch]=main" -f "source[path]=/"
```

- [ ] **Step 7: 公開後の確認** — 公開URLと`og:image`のURLが200を返す。公開ページで八問目まで進み、再生できる。Xの投稿画面とカードは依頼者に確認してもらう（代わりに投稿しない）
