import { describe, expect, it } from 'vitest';
import { KANA_BY_ID, KANA_LIST } from '../src/data/kana';
import { generateListenChoices, judgeAnswer } from '../src/core/judge';

describe('judgeAnswer', () => {
  it('accepts both Hepburn and Kunrei romaji variants in read mode', () => {
    const shi = KANA_BY_ID.get('k-シ')!;
    const tsu = KANA_BY_ID.get('k-ツ')!;
    const fu = KANA_BY_ID.get('h-ふ')!;

    expect(judgeAnswer(shi, 'shi', 'read').correct).toBe(true);
    expect(judgeAnswer(shi, 'si', 'read').correct).toBe(true);
    expect(judgeAnswer(tsu, 'tu', 'read').correct).toBe(true);
    expect(judgeAnswer(fu, 'hu', 'read').correct).toBe(true);
  });

  it('detects confusion pair when user mixes up シ and ツ', () => {
    const shi = KANA_BY_ID.get('k-シ')!;
    const res = judgeAnswer(shi, 'tsu', 'read');
    expect(res.correct).toBe(false);
    expect(res.confusedWith?.id).toBe('k-ツ');
    expect(res.feedbackText).toContain('ツ');
  });

  it('fixes legacy write-mode bug for equivalent kana (じ/ぢ -> ji, ず/づ -> zu)', () => {
    const hJi = KANA_BY_ID.get('h-じ')!;
    const hDji = KANA_BY_ID.get('h-ぢ')!;
    const hZu = KANA_BY_ID.get('h-ず')!;
    const hDzu = KANA_BY_ID.get('h-づ')!;

    expect(judgeAnswer(hJi, 'ぢ', 'write').correct).toBe(true);
    expect(judgeAnswer(hDji, 'じ', 'write').correct).toBe(true);
    expect(judgeAnswer(hZu, 'づ', 'write').correct).toBe(true);
    expect(judgeAnswer(hDzu, 'ず', 'write').correct).toBe(true);
  });

  it('rejects wrong script in write mode with a helpful message', () => {
    const hKa = KANA_BY_ID.get('h-か')!;
    const res = judgeAnswer(hKa, 'カ', 'write');
    expect(res.correct).toBe(false);
    expect(res.feedbackText).toContain('平假名');
  });
});

describe('generateListenChoices', () => {
  it('returns 4 unique same-script choices including the target', () => {
    const target = KANA_BY_ID.get('k-シ')!;
    const choices = generateListenChoices(target, KANA_LIST);
    expect(choices).toHaveLength(4);
    expect(choices.some((c) => c.id === target.id)).toBe(true);
    expect(choices.every((c) => c.script === 'katakana')).toBe(true);
    expect(new Set(choices.map((c) => c.romaji)).size).toBe(4);
  });
});
