# 開発メモ

HTML / CSS / JavaScriptだけで動き、ビルドは不要です。

## 手元で動かす

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

http://127.0.0.1:8000/ を開きます。`index.html`を直接開いても動きません。

## テスト

Node.jsが必要です。追加のパッケージは要りません。

```bash
npm test
```

## 内容を直す場所

| 直したいもの | ファイル |
|---|---|
| 問題文、選択肢、解説、タヌキのセリフ | `js/questions.js` |
| お助けの名前と説明 | `js/helps.js` |
| わんこの正答率、お助けのルール | `js/quiz.js` |
| Xの投稿文 | `js/share.js` |

## 公開

`main`にプッシュすると、GitHub Pagesに反映されます。
