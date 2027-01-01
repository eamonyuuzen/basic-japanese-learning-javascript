import type { KanaGroup, KanaItem, KanaRow } from '../core/types';

interface RawKanaDef {
  h: string;
  k: string;
  romaji: string;
  alt?: string[];
  group: KanaGroup;
  row: KanaRow;
  col: number;
}

const RAW_KANA: RawKanaDef[] = [
  // 清音 Seion (46)
  { h: 'あ', k: 'ア', romaji: 'a', group: 'seion', row: 'a', col: 0 },
  { h: 'い', k: 'イ', romaji: 'i', group: 'seion', row: 'a', col: 1 },
  { h: 'う', k: 'ウ', romaji: 'u', group: 'seion', row: 'a', col: 2 },
  { h: 'え', k: 'エ', romaji: 'e', group: 'seion', row: 'a', col: 3 },
  { h: 'お', k: 'オ', romaji: 'o', group: 'seion', row: 'a', col: 4 },

  { h: 'か', k: 'カ', romaji: 'ka', group: 'seion', row: 'ka', col: 0 },
  { h: 'き', k: 'キ', romaji: 'ki', group: 'seion', row: 'ka', col: 1 },
  { h: 'く', k: 'ク', romaji: 'ku', group: 'seion', row: 'ka', col: 2 },
  { h: 'け', k: 'ケ', romaji: 'ke', group: 'seion', row: 'ka', col: 3 },
  { h: 'こ', k: 'コ', romaji: 'ko', group: 'seion', row: 'ka', col: 4 },

  { h: 'さ', k: 'サ', romaji: 'sa', group: 'seion', row: 'sa', col: 0 },
  { h: 'し', k: 'シ', romaji: 'shi', alt: ['si'], group: 'seion', row: 'sa', col: 1 },
  { h: 'す', k: 'ス', romaji: 'su', group: 'seion', row: 'sa', col: 2 },
  { h: 'せ', k: 'セ', romaji: 'se', group: 'seion', row: 'sa', col: 3 },
  { h: 'そ', k: 'ソ', romaji: 'so', group: 'seion', row: 'sa', col: 4 },

  { h: 'た', k: 'タ', romaji: 'ta', group: 'seion', row: 'ta', col: 0 },
  { h: 'ち', k: 'チ', romaji: 'chi', alt: ['ti'], group: 'seion', row: 'ta', col: 1 },
  { h: 'つ', k: 'ツ', romaji: 'tsu', alt: ['tu'], group: 'seion', row: 'ta', col: 2 },
  { h: 'て', k: 'テ', romaji: 'te', group: 'seion', row: 'ta', col: 3 },
  { h: 'と', k: 'ト', romaji: 'to', group: 'seion', row: 'ta', col: 4 },

  { h: 'な', k: 'ナ', romaji: 'na', group: 'seion', row: 'na', col: 0 },
  { h: 'に', k: 'ニ', romaji: 'ni', group: 'seion', row: 'na', col: 1 },
  { h: 'ぬ', k: 'ヌ', romaji: 'nu', group: 'seion', row: 'na', col: 2 },
  { h: 'ね', k: 'ネ', romaji: 'ne', group: 'seion', row: 'na', col: 3 },
  { h: 'の', k: 'ノ', romaji: 'no', group: 'seion', row: 'na', col: 4 },

  { h: 'は', k: 'ハ', romaji: 'ha', group: 'seion', row: 'ha', col: 0 },
  { h: 'ひ', k: 'ヒ', romaji: 'hi', group: 'seion', row: 'ha', col: 1 },
  { h: 'ふ', k: 'フ', romaji: 'fu', alt: ['hu'], group: 'seion', row: 'ha', col: 2 },
  { h: 'へ', k: 'ヘ', romaji: 'he', group: 'seion', row: 'ha', col: 3 },
  { h: 'ほ', k: 'ホ', romaji: 'ho', group: 'seion', row: 'ha', col: 4 },

  { h: 'ま', k: 'マ', romaji: 'ma', group: 'seion', row: 'ma', col: 0 },
  { h: 'み', k: 'ミ', romaji: 'mi', group: 'seion', row: 'ma', col: 1 },
  { h: 'む', k: 'ム', romaji: 'mu', group: 'seion', row: 'ma', col: 2 },
  { h: 'め', k: 'メ', romaji: 'me', group: 'seion', row: 'ma', col: 3 },
  { h: 'も', k: 'モ', romaji: 'mo', group: 'seion', row: 'ma', col: 4 },

  { h: 'や', k: 'ヤ', romaji: 'ya', group: 'seion', row: 'ya', col: 0 },
  { h: 'ゆ', k: 'ユ', romaji: 'yu', group: 'seion', row: 'ya', col: 2 },
  { h: 'よ', k: 'ヨ', romaji: 'yo', group: 'seion', row: 'ya', col: 4 },

  { h: 'ら', k: 'ラ', romaji: 'ra', group: 'seion', row: 'ra', col: 0 },
  { h: 'り', k: 'リ', romaji: 'ri', group: 'seion', row: 'ra', col: 1 },
  { h: 'る', k: 'ル', romaji: 'ru', group: 'seion', row: 'ra', col: 2 },
  { h: 'れ', k: 'レ', romaji: 're', group: 'seion', row: 'ra', col: 3 },
  { h: 'ろ', k: 'ロ', romaji: 'ro', group: 'seion', row: 'ra', col: 4 },

  { h: 'わ', k: 'ワ', romaji: 'wa', group: 'seion', row: 'wa', col: 0 },
  { h: 'を', k: 'ヲ', romaji: 'wo', alt: ['o'], group: 'seion', row: 'wa', col: 4 },
  { h: 'ん', k: 'ン', romaji: 'n', alt: ['nn'], group: 'seion', row: 'wa', col: 2 },

  // 浊音 & 半浊音 Dakuon (25)
  { h: 'が', k: 'ガ', romaji: 'ga', group: 'dakuon', row: 'ka', col: 0 },
  { h: 'ぎ', k: 'ギ', romaji: 'gi', group: 'dakuon', row: 'ka', col: 1 },
  { h: 'ぐ', k: 'グ', romaji: 'gu', group: 'dakuon', row: 'ka', col: 2 },
  { h: 'げ', k: 'ゲ', romaji: 'ge', group: 'dakuon', row: 'ka', col: 3 },
  { h: 'ご', k: 'ゴ', romaji: 'go', group: 'dakuon', row: 'ka', col: 4 },

  { h: 'ざ', k: 'ザ', romaji: 'za', group: 'dakuon', row: 'sa', col: 0 },
  { h: 'じ', k: 'ジ', romaji: 'ji', alt: ['zi'], group: 'dakuon', row: 'sa', col: 1 },
  { h: 'ず', k: 'ズ', romaji: 'zu', group: 'dakuon', row: 'sa', col: 2 },
  { h: 'ぜ', k: 'ゼ', romaji: 'ze', group: 'dakuon', row: 'sa', col: 3 },
  { h: 'ぞ', k: 'ゾ', romaji: 'zo', group: 'dakuon', row: 'sa', col: 4 },

  { h: 'だ', k: 'ダ', romaji: 'da', group: 'dakuon', row: 'ta', col: 0 },
  { h: 'ぢ', k: 'ヂ', romaji: 'ji', alt: ['di', 'zi'], group: 'dakuon', row: 'ta', col: 1 },
  { h: 'づ', k: 'ヅ', romaji: 'zu', alt: ['du'], group: 'dakuon', row: 'ta', col: 2 },
  { h: 'で', k: 'デ', romaji: 'de', group: 'dakuon', row: 'ta', col: 3 },
  { h: 'ど', k: 'ド', romaji: 'do', group: 'dakuon', row: 'ta', col: 4 },

  { h: 'ば', k: 'バ', romaji: 'ba', group: 'dakuon', row: 'ha', col: 0 },
  { h: 'び', k: 'ビ', romaji: 'bi', group: 'dakuon', row: 'ha', col: 1 },
  { h: 'ぶ', k: 'ブ', romaji: 'bu', group: 'dakuon', row: 'ha', col: 2 },
  { h: 'べ', k: 'ベ', romaji: 'be', group: 'dakuon', row: 'ha', col: 3 },
  { h: 'ぼ', k: 'ボ', romaji: 'bo', group: 'dakuon', row: 'ha', col: 4 },

  { h: 'ぱ', k: 'パ', romaji: 'pa', group: 'dakuon', row: 'ha', col: 0 },
  { h: 'ぴ', k: 'ピ', romaji: 'pi', group: 'dakuon', row: 'ha', col: 1 },
  { h: 'ぷ', k: 'プ', romaji: 'pu', group: 'dakuon', row: 'ha', col: 2 },
  { h: 'ぺ', k: 'ペ', romaji: 'pe', group: 'dakuon', row: 'ha', col: 3 },
  { h: 'ぽ', k: 'ポ', romaji: 'po', group: 'dakuon', row: 'ha', col: 4 },

  // 拗音 Youon (33)
  { h: 'きゃ', k: 'キャ', romaji: 'kya', group: 'youon', row: 'ka', col: 0 },
  { h: 'きゅ', k: 'キュ', romaji: 'kyu', group: 'youon', row: 'ka', col: 2 },
  { h: 'きょ', k: 'キョ', romaji: 'kyo', group: 'youon', row: 'ka', col: 4 },

  { h: 'しゃ', k: 'シャ', romaji: 'sha', alt: ['sya'], group: 'youon', row: 'sa', col: 0 },
  { h: 'しゅ', k: 'シュ', romaji: 'shu', alt: ['syu'], group: 'youon', row: 'sa', col: 2 },
  { h: 'しょ', k: 'ショ', romaji: 'sho', alt: ['syo'], group: 'youon', row: 'sa', col: 4 },

  { h: 'ちゃ', k: 'チャ', romaji: 'cha', alt: ['tya', 'cya'], group: 'youon', row: 'ta', col: 0 },
  { h: 'ちゅ', k: 'チュ', romaji: 'chu', alt: ['tyu', 'cyu'], group: 'youon', row: 'ta', col: 2 },
  { h: 'ちょ', k: 'チョ', romaji: 'cho', alt: ['tyo', 'cyo'], group: 'youon', row: 'ta', col: 4 },

  { h: 'にゃ', k: 'ニャ', romaji: 'nya', group: 'youon', row: 'na', col: 0 },
  { h: 'にゅ', k: 'ニュ', romaji: 'nyu', group: 'youon', row: 'na', col: 2 },
  { h: 'にょ', k: 'ニョ', romaji: 'nyo', group: 'youon', row: 'na', col: 4 },

  { h: 'ひゃ', k: 'ヒャ', romaji: 'hya', group: 'youon', row: 'ha', col: 0 },
  { h: 'ひゅ', k: 'ヒュ', romaji: 'hyu', group: 'youon', row: 'ha', col: 2 },
  { h: 'ひょ', k: 'ヒョ', romaji: 'hyo', group: 'youon', row: 'ha', col: 4 },

  { h: 'みゃ', k: 'ミャ', romaji: 'mya', group: 'youon', row: 'ma', col: 0 },
  { h: 'みゅ', k: 'ミュ', romaji: 'myu', group: 'youon', row: 'ma', col: 2 },
  { h: 'みょ', k: 'ミョ', romaji: 'myo', group: 'youon', row: 'ma', col: 4 },

  { h: 'りゃ', k: 'リャ', romaji: 'rya', group: 'youon', row: 'ra', col: 0 },
  { h: 'りゅ', k: 'リュ', romaji: 'ryu', group: 'youon', row: 'ra', col: 2 },
  { h: 'りょ', k: 'リョ', romaji: 'ryo', group: 'youon', row: 'ra', col: 4 },

  { h: 'ぎゃ', k: 'ギャ', romaji: 'gya', group: 'youon', row: 'ka', col: 0 },
  { h: 'ぎゅ', k: 'ギュ', romaji: 'gyu', group: 'youon', row: 'ka', col: 2 },
  { h: 'ぎょ', k: 'ギョ', romaji: 'gyo', group: 'youon', row: 'ka', col: 4 },

  { h: 'じゃ', k: 'ジャ', romaji: 'ja', alt: ['zya', 'jya'], group: 'youon', row: 'sa', col: 0 },
  { h: 'じゅ', k: 'ジュ', romaji: 'ju', alt: ['zyu', 'jyu'], group: 'youon', row: 'sa', col: 2 },
  { h: 'じょ', k: 'ジョ', romaji: 'jo', alt: ['zyo', 'jyo'], group: 'youon', row: 'sa', col: 4 },

  { h: 'びゃ', k: 'ビャ', romaji: 'bya', group: 'youon', row: 'ha', col: 0 },
  { h: 'びゅ', k: 'ビュ', romaji: 'byu', group: 'youon', row: 'ha', col: 2 },
  { h: 'びょ', k: 'ビョ', romaji: 'byo', group: 'youon', row: 'ha', col: 4 },

  { h: 'ぴゃ', k: 'ピャ', romaji: 'pya', group: 'youon', row: 'ha', col: 0 },
  { h: 'ぴゅ', k: 'ピュ', romaji: 'pyu', group: 'youon', row: 'ha', col: 2 },
  { h: 'ぴょ', k: 'ピョ', romaji: 'pyo', group: 'youon', row: 'ha', col: 4 },
];

export const KANA_LIST: KanaItem[] = RAW_KANA.flatMap((raw) => {
  const accepted = [raw.romaji, ...(raw.alt ?? [])];
  const hItem: KanaItem = {
    id: `h-${raw.h}`,
    kana: raw.h,
    script: 'hiragana',
    group: raw.group,
    row: raw.row,
    col: raw.col,
    romaji: raw.romaji,
    acceptedRomaji: accepted,
    pairKana: raw.k,
  };
  const kItem: KanaItem = {
    id: `k-${raw.k}`,
    kana: raw.k,
    script: 'katakana',
    group: raw.group,
    row: raw.row,
    col: raw.col,
    romaji: raw.romaji,
    acceptedRomaji: accepted,
    pairKana: raw.h,
  };
  return [hItem, kItem];
});

export const KANA_BY_ID = new Map<string, KanaItem>(KANA_LIST.map((item) => [item.id, item]));
export const KANA_BY_CHAR = new Map<string, KanaItem>(KANA_LIST.map((item) => [item.kana, item]));

export const ALL_ROWS: { key: KanaRow; label: string }[] = [
  { key: 'a', label: 'あ行' },
  { key: 'ka', label: 'か行' },
  { key: 'sa', label: 'さ行' },
  { key: 'ta', label: 'た行' },
  { key: 'na', label: 'な行' },
  { key: 'ha', label: 'は行' },
  { key: 'ma', label: 'ま行' },
  { key: 'ya', label: 'や行' },
  { key: 'ra', label: 'ら行' },
  { key: 'wa', label: 'わ行' },
];

export interface ClassicConfusionGroup {
  ids: string[];
  label: string;
  tip: string;
}

export const CLASSIC_CONFUSION_GROUPS: ClassicConfusionGroup[] = [
  {
    ids: ['k-シ', 'k-ツ'],
    label: 'シ / ツ',
    tip: 'シ (shi) 两点偏竖排、长撇从下往上提；ツ (tsu) 两点偏横排、长撇从上往下扫。',
  },
  {
    ids: ['k-ソ', 'k-ン'],
    label: 'ソ / ン',
    tip: 'ソ (so) 点在上方往下撇；ン (n) 点在左侧往上提（和 シ/ツ 规律完全一致）。',
  },
  {
    ids: ['h-ぬ', 'h-め'],
    label: 'ぬ / め',
    tip: 'ぬ (nu) 结尾多一个小圆圈打结（像面条 noodle）；め (me) 结尾开放无圈。',
  },
  {
    ids: ['h-わ', 'h-れ', 'h-ね'],
    label: 'わ / れ / ね',
    tip: 'わ (wa) 圆弧收尾；れ (re) 向外翘起；ね (ne) 结尾打一个小圈。',
  },
  {
    ids: ['h-さ', 'h-ち'],
    label: 'さ / ち',
    tip: 'さ (sa) 开口朝左；ち (chi) 开口朝右，很像数字 5。',
  },
  {
    ids: ['h-あ', 'h-お'],
    label: 'あ / お',
    tip: 'あ (a) 内部交织成环无外点；お (o) 右上角多出独立一点。',
  },
  {
    ids: ['k-ク', 'k-ケ', 'k-タ'],
    label: 'ク / ケ / タ',
    tip: 'ク (ku) 最简洁无横无点；タ (ta) 中间多一点；ケ (ke) 顶部出头并带横笔。',
  },
  {
    ids: ['k-ウ', 'k-ワ', 'k-ラ'],
    label: 'ウ / ワ / ラ',
    tip: 'ワ (wa) 顶部平整无点；ウ (u) 顶上多一点；ラ (ra) 上横独立不相连。',
  },
];

export function findConfusionTip(idA: string, idB: string): string | undefined {
  return CLASSIC_CONFUSION_GROUPS.find((g) => g.ids.includes(idA) && g.ids.includes(idB))?.tip;
}
