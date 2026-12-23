# 日本語力検定？〜清く、正しく、美しく〜

丁寧な言い回しとくだけた言葉の「ニュアンスの近さ」を当てる、全十問のネタ寄り4択クイズです。

遊ぶ: https://tatsuhirofuruta.github.io/japanese_quiz_app/

- 八問目と九問目はモールス信号です。「再生」を押すと音が鳴ります。
- iPhoneのマナーモードでは音が鳴らないことがあります。その場合もランプと記号で遊べます。

## 開発

HTML / CSS / JavaScriptだけで動き、ビルドは不要です。

```bash
python3 -m http.server 8000 --bind 127.0.0.1   # http://127.0.0.1:8000/ で開く
npm test                                       # テスト（Node.jsが必要）
```

クイズの文言は`js/questions.js`にあります。
