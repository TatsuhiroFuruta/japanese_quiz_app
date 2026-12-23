const KANJI = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

export const toKanji = (n) => KANJI[n];

export const buildShareText = (score) =>
  `「日本語力検定？〜清く、正しく、美しく〜」で十問中${toKanji(score)}問正解しました！\n#日本語力検定`;

export function buildShareUrl(score, siteUrl) {
  const url = new URL('https://x.com/intent/post');
  url.searchParams.set('text', buildShareText(score));
  url.searchParams.set('url', siteUrl);
  return url.href;
}
