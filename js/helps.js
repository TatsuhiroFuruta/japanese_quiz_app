// note は、使った後に選択肢の上へ残すひとこと。タヌキは代わりに問題ごとのセリフを出す。
export const helps = [
  {
    id: 'furu',
    name: 'フルちゃんの気まぐれ',
    description: 'フルちゃんが気分で正解だと思う選択肢を二つ選択。間違っていることがあるので注意！',
    image: 'assets/help-furu.jpg',
    note: 'フルちゃんが選んだのは、色の濃い二つ',
  },
  {
    id: 'wanko',
    name: 'わんこの直感',
    description: '正解と思う選択肢をわんこが一つ選択。正答率は80%',
    image: 'assets/help-wanko.jpg',
    note: 'わんこが選んだのは、色の濃いひとつ',
  },
  {
    id: 'tanuki',
    name: 'タヌキのつぶやき',
    description: 'クイズを見たタヌキがセリフをつぶやく。ヒントになるのかはクイズ次第',
    image: 'assets/help-tanuki.jpg',
    note: null,
  },
];
