import { describe, expect, it } from 'vitest';
import { KANA_BY_ID } from '../src/data/kana';
import {
  buildConfusionDrillPool,
  computeItemWeight,
  getEligiblePool,
  getMasteryLevel,
  getTopConfusionPairs,
  recordKanaAttempt,
} from '../src/core/adaptive';
import { createDefaultKanaState } from '../src/core/storage';

describe('adaptive weighting & confusion tracking', () => {
  it('boosts weak kana weight when adaptiveBoost is enabled', () => {
    const state = createDefaultKanaState();
    const shi = KANA_BY_ID.get('k-シ')!;
    const a = KANA_BY_ID.get('k-ア')!;

    state.stats[shi.id] = { seen: 5, correct: 2, totalMs: 14000, streak: 0, lastSeenAt: 1000 };
    state.stats[a.id] = { seen: 6, correct: 6, totalMs: 4200, streak: 6, lastSeenAt: 1000 };

    const weakWeight = computeItemWeight(shi, state.settings, state.stats);
    const strongWeight = computeItemWeight(a, state.settings, state.stats);

    expect(weakWeight).toBeGreaterThan(strongWeight * 4);
    expect(getMasteryLevel(state.stats[shi.id])).toBe('weak');
    expect(getMasteryLevel(state.stats[a.id])).toBe('mastered');
  });

  it('tracks confusion pairs symmetrically and builds targeted drill pool', () => {
    let state = createDefaultKanaState();
    const shi = KANA_BY_ID.get('k-シ')!;
    const tsu = KANA_BY_ID.get('k-ツ')!;

    state = recordKanaAttempt(state, shi, false, 2400, tsu, 1000);
    state = recordKanaAttempt(state, tsu, false, 2100, shi, 2000);

    const pairs = getTopConfusionPairs(state.confusions);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].count).toBe(2);
    expect(pairs[0].tip).toContain('シ');

    const drillPool = buildConfusionDrillPool(state.confusions);
    const ids = drillPool.map((i) => i.id);
    expect(ids).toContain('k-シ');
    expect(ids).toContain('k-ツ');
  });

  it('respects row and dakuon filters in getEligiblePool', () => {
    const state = createDefaultKanaState();
    state.settings.selectedRows = ['a'];
    state.settings.includeDakuon = false;
    state.settings.weights = { hiraganaBase: 5, hiraganaYouon: 0, katakanaBase: 0, katakanaYouon: 0 };

    const pool = getEligiblePool(state.settings);
    expect(pool).toHaveLength(5);
    expect(pool.map((p) => p.kana)).toEqual(['あ', 'い', 'う', 'え', 'お']);
  });
});
