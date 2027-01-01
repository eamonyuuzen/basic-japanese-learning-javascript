import { CLASSIC_CONFUSION_GROUPS, findConfusionTip, KANA_BY_ID, KANA_LIST } from '../data/kana';
import type {
  ConfusionPairSummary,
  KanaItem,
  KanaStat,
  MasteryLevel,
  PersistedKanaState,
  TrainerSettings,
} from './types';

export function getMasteryScore(stat: KanaStat | undefined): number {
  if (!stat || stat.seen === 0) return 0;
  const accuracy = stat.correct / stat.seen;
  const avgMs = stat.totalMs / stat.seen;
  const speedBonus = avgMs <= 1400 ? 1 : avgMs <= 2600 ? 0.85 : 0.65;
  const confidence = Math.min(1, stat.seen / 4);
  return Math.round(accuracy * speedBonus * confidence * 100);
}

export function getMasteryLevel(stat: KanaStat | undefined): MasteryLevel {
  if (!stat || stat.seen === 0) return 'unseen';
  const accuracy = stat.correct / stat.seen;
  if (accuracy < 0.7) return 'weak';
  if (stat.seen >= 4 && accuracy >= 0.88 && stat.totalMs / stat.seen <= 2200) {
    return 'mastered';
  }
  return 'learning';
}

export function getEligiblePool(settings: TrainerSettings): KanaItem[] {
  const rowSet = new Set(settings.selectedRows);
  return KANA_LIST.filter((item) => {
    if (!rowSet.has(item.row)) return false;
    if (item.group === 'dakuon' && !settings.includeDakuon) return false;
    const catWeight = getCategoryWeight(item, settings);
    return catWeight > 0;
  });
}

export function getCategoryWeight(item: KanaItem, settings: TrainerSettings): number {
  const w = settings.weights;
  if (item.script === 'hiragana') {
    return item.group === 'youon' ? w.hiraganaYouon : w.hiraganaBase;
  }
  return item.group === 'youon' ? w.katakanaYouon : w.katakanaBase;
}

/**
 * Computes sampling weight combining user category sliders + optional adaptive weakness boost.
 */
export function computeItemWeight(
  item: KanaItem,
  settings: TrainerSettings,
  stats: Record<string, KanaStat>,
): number {
  const baseWeight = getCategoryWeight(item, settings);
  if (baseWeight <= 0) return 0;

  if (!settings.adaptiveBoost) {
    return baseWeight;
  }

  const stat = stats[item.id];
  if (!stat || stat.seen === 0) {
    return baseWeight * 1.4; // gently prioritize unseen kana
  }

  const accuracy = stat.correct / stat.seen;
  const avgMs = stat.totalMs / stat.seen;
  let multiplier = 1;
  if (accuracy < 0.6) multiplier = 3.2;
  else if (accuracy < 0.8) multiplier = 2.0;
  else if (avgMs > 2500) multiplier = 1.6;
  else if (stat.seen >= 4 && accuracy >= 0.92 && avgMs <= 1600) multiplier = 0.45;

  return baseWeight * multiplier;
}

/**
 * Weighted random selection across the eligible pool (avoids immediate repeat when possible).
 */
export function pickWeightedKana(
  pool: KanaItem[],
  settings: TrainerSettings,
  stats: Record<string, KanaStat>,
  avoidId?: string,
  rng: () => number = Math.random,
): KanaItem {
  const candidates = pool.length > 1 && avoidId ? pool.filter((k) => k.id !== avoidId) : pool;
  if (candidates.length === 0) {
    return KANA_LIST[0];
  }

  const weights = candidates.map((item) => Math.max(0.05, computeItemWeight(item, settings, stats)));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let cursor = rng() * total;

  for (let i = 0; i < candidates.length; i++) {
    cursor -= weights[i];
    if (cursor <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

export function makeConfusionKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
}

export function getTopConfusionPairs(
  confusions: Record<string, number>,
  limit = 6,
): ConfusionPairSummary[] {
  return Object.entries(confusions)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => {
      const [leftId, rightId] = key.split('|');
      return {
        leftId,
        rightId,
        count,
        tip: findConfusionTip(leftId, rightId),
      };
    })
    .filter((pair) => KANA_BY_ID.has(pair.leftId) && KANA_BY_ID.has(pair.rightId));
}

/**
 * Builds the item pool for a 30-second targeted confusion drill:
 * uses the user's actual top confused pairs when available, or classic tricky pairs (シ/ツ, ソ/ン, ぬ/め...).
 */
export function buildConfusionDrillPool(
  confusions: Record<string, number>,
  specificPairIds?: string[],
): KanaItem[] {
  const ids = new Set<string>();

  if (specificPairIds && specificPairIds.length >= 2) {
    specificPairIds.forEach((id) => ids.add(id));
  } else {
    const top = getTopConfusionPairs(confusions, 4);
    for (const pair of top) {
      ids.add(pair.leftId);
      ids.add(pair.rightId);
    }
    if (ids.size < 4) {
      for (const group of CLASSIC_CONFUSION_GROUPS.slice(0, 3)) {
        group.ids.forEach((id) => ids.add(id));
      }
    }
  }

  return Array.from(ids)
    .map((id) => KANA_BY_ID.get(id))
    .filter((item): item is KanaItem => Boolean(item));
}

export function recordKanaAttempt(
  state: PersistedKanaState,
  item: KanaItem,
  correct: boolean,
  elapsedMs: number,
  confusedWith?: KanaItem,
  now = Date.now(),
): PersistedKanaState {
  const clampedMs = Math.max(150, Math.min(12000, Math.round(elapsedMs)));
  const prev = state.stats[item.id] ?? {
    seen: 0,
    correct: 0,
    totalMs: 0,
    streak: 0,
    lastSeenAt: 0,
  };

  const nextConfusions = { ...state.confusions };
  if (!correct && confusedWith && confusedWith.id !== item.id) {
    const key = makeConfusionKey(item.id, confusedWith.id);
    nextConfusions[key] = (nextConfusions[key] ?? 0) + 1;
  }

  const nextStat: KanaStat = {
    seen: prev.seen + 1,
    correct: prev.correct + (correct ? 1 : 0),
    totalMs: prev.totalMs + clampedMs,
    streak: correct ? prev.streak + 1 : 0,
    lastSeenAt: now,
  };

  return {
    ...state,
    stats: {
      ...state.stats,
      [item.id]: nextStat,
    },
    confusions: nextConfusions,
    totalAnswered: state.totalAnswered + 1,
    totalCorrect: state.totalCorrect + (correct ? 1 : 0),
  };
}
