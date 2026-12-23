const CODES = {
  イ: '.-', ウ: '..-', カ: '.-..', ク: '...-', ス: '---.-', タ: '-.', ツ: '.--.', テ: '.-.--',
  ト: '..-..', ニ: '-.-.', ネ: '--.-', マ: '-..-', ユ: '-..--', リ: '--.', ル: '-.--.', '゛': '..',
};
const UNIT = 90;
const COMBINING_DAKUTEN = '\u3099';

export function encodeMorse(kana) {
  const letters = kana.normalize('NFD').replaceAll(COMBINING_DAKUTEN, '゛').replaceAll('ッ', 'ツ');
  return [...letters].map((letter) => {
    const code = CODES[letter];
    if (!code) throw new Error(`モールス符号が未登録の文字です: ${letter}`);
    return { kana: letter, code };
  });
}

export function buildTimeline(symbols) {
  const marks = [];
  let time = 0;
  symbols.forEach(({ code }, symbol) => {
    if (symbol > 0) time += UNIT * 3;
    [...code].forEach((signal, mark) => {
      if (mark > 0) time += UNIT;
      const duration = signal === '.' ? UNIT : UNIT * 3;
      marks.push({ symbol, mark, start: time, duration });
      time += duration;
    });
  });
  return { marks, total: time };
}
