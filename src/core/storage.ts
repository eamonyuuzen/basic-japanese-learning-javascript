import { ALL_ROWS } from '../data/kana';
import type { CategoryWeights, PersistedKanaState, TrainerSettings } from './types';

export const STORAGE_KEY = 'kanaflow_state_v1';

export const WEIGHT_PRESETS: { id: string; label: string; weights: CategoryWeights; includeDakuon: boolean }[] = [
  {
    id: 'katakana-focus',
    label: '片假名强化（原版默认）',
    weights: { hiraganaBase: 3, hiraganaYouon: 1, katakanaBase: 6, katakanaYouon: 2 },
    includeDakuon: true,
  },
  {
    id: 'balanced',
    label: '均衡训练',
    weights: { hiraganaBase: 5, hiraganaYouon: 2, katakanaBase: 5, katakanaYouon: 2 },
    includeDakuon: true,
  },
  {
    id: 'beginner',
    label: '平假名清音入门',
    weights: { hiraganaBase: 10, hiraganaYouon: 0, katakanaBase: 0, katakanaYouon: 0 },
    includeDakuon: false,
  },
  {
    id: 'youon',
    label: '拗音专项',
    weights: { hiraganaBase: 0, hiraganaYouon: 5, katakanaBase: 0, katakanaYouon: 5 },
    includeDakuon: true,
  },
];

export const DEFAULT_SETTINGS: TrainerSettings = {
  mode: 'read',
  weights: { hiraganaBase: 3, hiraganaYouon: 1, katakanaBase: 6, katakanaYouon: 2 },
  includeDakuon: true,
  selectedRows: ALL_ROWS.map((r) => r.key),
  adaptiveBoost: true,
  fastMode: false,
  fastLimitMs: 2200,
  autoSpeak: false,
  theme: 'light',
};

export function createDefaultKanaState(): PersistedKanaState {
  return {
    version: 1,
    settings: {
      ...DEFAULT_SETTINGS,
      weights: { ...DEFAULT_SETTINGS.weights },
      selectedRows: [...DEFAULT_SETTINGS.selectedRows],
    },
    stats: {},
    confusions: {},
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0,
  };
}

export function loadKanaState(
  storage: Pick<Storage, 'getItem'> = window.localStorage,
): PersistedKanaState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultKanaState();
    const parsed = JSON.parse(raw) as Partial<PersistedKanaState>;
    const base = createDefaultKanaState();
    return {
      version: 1,
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        weights: {
          ...base.settings.weights,
          ...(parsed.settings?.weights ?? {}),
        },
        selectedRows:
          Array.isArray(parsed.settings?.selectedRows) && parsed.settings.selectedRows.length > 0
            ? parsed.settings.selectedRows
            : base.settings.selectedRows,
      },
      stats: parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {},
      confusions: parsed.confusions && typeof parsed.confusions === 'object' ? parsed.confusions : {},
      totalAnswered: typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      totalCorrect: typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
    };
  } catch {
    return createDefaultKanaState();
  }
}

export function saveKanaState(
  state: PersistedKanaState,
  storage: Pick<Storage, 'setItem'> = window.localStorage,
): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function parseImportedKanaBackup(raw: string): PersistedKanaState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedKanaState>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) return null;
    const base = createDefaultKanaState();
    return {
      version: 1,
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        weights: { ...base.settings.weights, ...(parsed.settings?.weights ?? {}) },
        selectedRows:
          Array.isArray(parsed.settings?.selectedRows) && parsed.settings.selectedRows.length > 0
            ? parsed.settings.selectedRows
            : base.settings.selectedRows,
      },
      stats: parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {},
      confusions: parsed.confusions && typeof parsed.confusions === 'object' ? parsed.confusions : {},
      totalAnswered: typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      totalCorrect: typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
    };
  } catch {
    return null;
  }
}
