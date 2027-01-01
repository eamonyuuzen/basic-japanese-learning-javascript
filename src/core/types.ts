export type ScriptType = 'hiragana' | 'katakana';
export type KanaGroup = 'seion' | 'dakuon' | 'youon';
export type KanaRow = 'a' | 'ka' | 'sa' | 'ta' | 'na' | 'ha' | 'ma' | 'ya' | 'ra' | 'wa';
export type PracticeMode = 'read' | 'write' | 'listen';
export type MasteryLevel = 'unseen' | 'weak' | 'learning' | 'mastered';

export interface KanaItem {
  id: string;
  kana: string;
  script: ScriptType;
  group: KanaGroup;
  row: KanaRow;
  col: number; // 0=a, 1=i, 2=u, 3=e, 4=o
  romaji: string;
  acceptedRomaji: string[];
  pairKana: string;
}

export interface CategoryWeights {
  hiraganaBase: number;   // 平假名（清音/浊音）
  hiraganaYouon: number;  // 平假拗音
  katakanaBase: number;   // 片假名（清音/浊音）
  katakanaYouon: number;  // 片假拗音
}

export interface KanaStat {
  seen: number;
  correct: number;
  totalMs: number;
  streak: number;
  lastSeenAt: number;
}

export interface ConfusionPairSummary {
  leftId: string;
  rightId: string;
  count: number;
  tip?: string;
}

export interface TrainerSettings {
  mode: PracticeMode;
  weights: CategoryWeights;
  includeDakuon: boolean;
  selectedRows: KanaRow[];
  adaptiveBoost: boolean;
  fastMode: boolean;
  fastLimitMs: number;
  autoSpeak: boolean;
  theme: 'light' | 'dark';
}

export interface PersistedKanaState {
  version: number;
  settings: TrainerSettings;
  stats: Record<string, KanaStat>;
  confusions: Record<string, number>; // key: "expectedId|confusedId"
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
}

export interface JudgeResult {
  correct: boolean;
  expectedDisplay: string;
  matchedItem?: KanaItem;
  confusedWith?: KanaItem;
  feedbackText: string;
}
