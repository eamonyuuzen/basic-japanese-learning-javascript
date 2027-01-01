import { KANA_BY_CHAR, KANA_LIST } from '../data/kana';
import type { JudgeResult, KanaItem, PracticeMode } from './types';

/**
 * Evaluates a user's answer in Read, Write, or Listen mode.
 *
 * Key improvements over legacy script.js:
 * 1) Supports Hepburn + Kunrei romaji variants (shi/si, chi/ti, tsu/tu, fu/hu, wo/o, etc.).
 * 2) Fixes the legacy じ/ぢ (ji) and ず/づ (zu) write-mode bug by accepting any valid kana
 *    in the same script that maps to the prompted romaji.
 * 3) Identifies the exact kana the user confused it with, powering the confusion-pair tracker.
 */
export function judgeAnswer(
  promptItem: KanaItem,
  rawInput: string,
  mode: PracticeMode,
): JudgeResult {
  const input = rawInput.trim();

  if (mode === 'write') {
    if (!input) {
      return {
        correct: false,
        expectedDisplay: formatEquivalentKana(promptItem),
        feedbackText: `未作答，正确答案：${formatEquivalentKana(promptItem)}`,
      };
    }

    // Accept any kana in the same script whose acceptedRomaji contains promptItem.romaji
    const equivalents = KANA_LIST.filter(
      (k) => k.script === promptItem.script && k.acceptedRomaji.includes(promptItem.romaji),
    );
    const matched = equivalents.find((k) => k.kana === input);

    if (matched) {
      return {
        correct: true,
        expectedDisplay: matched.kana,
        matchedItem: matched,
        feedbackText: '正确！',
      };
    }

    const typedItem = KANA_BY_CHAR.get(input);
    if (typedItem) {
      const sameScript = typedItem.script === promptItem.script;
      return {
        correct: false,
        expectedDisplay: formatEquivalentKana(promptItem),
        confusedWith: sameScript ? typedItem : undefined,
        feedbackText: sameScript
          ? `你输入的是 ${typedItem.kana} (${typedItem.romaji})，应为 ${formatEquivalentKana(promptItem)}`
          : `你输入了${typedItem.script === 'hiragana' ? '平假名' : '片假名'} ${typedItem.kana}，本题要求${promptItem.script === 'hiragana' ? '平假名' : '片假名'} ${formatEquivalentKana(promptItem)}`,
      };
    }

    return {
      correct: false,
      expectedDisplay: formatEquivalentKana(promptItem),
      feedbackText: `答案应为 ${formatEquivalentKana(promptItem)}`,
    };
  }

  // Read mode or Listen mode (input is romaji or exact kana char from choice button)
  const normalized = input.toLowerCase();
  if (!normalized) {
    return {
      correct: false,
      expectedDisplay: `${promptItem.kana} (${promptItem.romaji})`,
      feedbackText: `正确答案：${promptItem.kana} → ${promptItem.romaji}`,
    };
  }

  if (promptItem.acceptedRomaji.includes(normalized) || input === promptItem.kana) {
    return {
      correct: true,
      expectedDisplay: promptItem.romaji,
      matchedItem: promptItem,
      feedbackText: '正确！',
    };
  }

  // Try to identify which kana the user mistook it for (prefer same script & same group)
  const typedByChar = KANA_BY_CHAR.get(input);
  const confused =
    typedByChar ??
    KANA_LIST.find(
      (k) =>
        k.script === promptItem.script &&
        k.group === promptItem.group &&
        k.acceptedRomaji.includes(normalized),
    ) ??
    KANA_LIST.find(
      (k) => k.script === promptItem.script && k.acceptedRomaji.includes(normalized),
    );

  return {
    correct: false,
    expectedDisplay: promptItem.romaji,
    confusedWith: confused && confused.id !== promptItem.id ? confused : undefined,
    feedbackText: confused
      ? `你输入的 ${normalized} 对应的是「${confused.kana}」，本题「${promptItem.kana}」读作 ${promptItem.romaji}`
      : `「${promptItem.kana}」读作 ${promptItem.romaji}`,
  };
}

export function formatEquivalentKana(item: KanaItem): string {
  const equivalents = KANA_LIST.filter(
    (k) => k.script === item.script && k.acceptedRomaji.includes(item.romaji),
  );
  if (equivalents.length <= 1) return item.kana;
  return equivalents.map((e) => e.kana).join(' / ');
}

/**
 * Generates 4 multiple-choice options for Listen mode, prioritizing same-script distractors.
 */
export function generateListenChoices(target: KanaItem, pool: KanaItem[]): KanaItem[] {
  const sameScript = pool.filter(
    (k) => k.id !== target.id && k.script === target.script && k.romaji !== target.romaji,
  );
  const fallback = KANA_LIST.filter(
    (k) => k.id !== target.id && k.script === target.script && k.romaji !== target.romaji,
  );
  const source = sameScript.length >= 3 ? sameScript : fallback;

  const picked: KanaItem[] = [target];
  const usedRomaji = new Set([target.romaji]);
  const shuffled = [...source].sort(() => Math.random() - 0.5);

  for (const item of shuffled) {
    if (picked.length >= 4) break;
    if (usedRomaji.has(item.romaji)) continue;
    usedRomaji.add(item.romaji);
    picked.push(item);
  }

  return picked.sort(() => Math.random() - 0.5);
}
