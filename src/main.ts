import './styles/main.css';
import {
  ALL_ROWS,
  CLASSIC_CONFUSION_GROUPS,
  findConfusionTip,
  KANA_BY_ID,
  KANA_LIST,
} from './data/kana';
import {
  buildConfusionDrillPool,
  getEligiblePool,
  getMasteryLevel,
  getMasteryScore,
  getTopConfusionPairs,
  pickWeightedKana,
  recordKanaAttempt,
} from './core/adaptive';
import { generateListenChoices, judgeAnswer } from './core/judge';
import {
  createDefaultKanaState,
  loadKanaState,
  parseImportedKanaBackup,
  saveKanaState,
  WEIGHT_PRESETS,
} from './core/storage';
import type {
  KanaGroup,
  KanaItem,
  KanaRow,
  PersistedKanaState,
  PracticeMode,
  ScriptType,
} from './core/types';

type ActiveTab = 'practice' | 'chart' | 'insights';

interface DrillState {
  active: boolean;
  label: string;
  pool: KanaItem[];
  endsAt: number;
  answered: number;
  correct: number;
  finishedSummary?: { answered: number; correct: number; label: string };
}

const ICONS = {
  moon: `<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  sun: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  volume: `<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
};

class KanaFlowApp {
  private root: HTMLElement;
  private state: PersistedKanaState;
  private activeTab: ActiveTab = 'practice';

  private currentItem!: KanaItem;
  private listenChoices: KanaItem[] = [];
  private questionStartedAt = Date.now();
  private sessionStreak = 0;
  private lastReactionMs: number | null = null;
  private awaitingNext = false;
  private feedback: { ok: boolean; text: string; tip?: string; drillIds?: string[] } | null = null;
  private selectedListenId: string | null = null;
  private nextTimer: number | null = null;
  private fastTimer: number | null = null;
  private drillTickTimer: number | null = null;

  private drill: DrillState = {
    active: false,
    label: '',
    pool: [],
    endsAt: 0,
    answered: 0,
    correct: 0,
  };

  private chartScript: ScriptType = 'hiragana';
  private chartGroup: KanaGroup = 'seion';
  private selectedChartKanaId: string | null = null;
  private controlsExpanded = true;

  constructor(root: HTMLElement) {
    this.root = root;
    this.state = loadKanaState();
    this.applyTheme();
    this.pickNextQuestion();
    this.render();
  }

  private applyTheme(): void {
    document.documentElement.dataset.theme = this.state.settings.theme;
  }

  private persist(): void {
    saveKanaState(this.state);
  }

  private clearTimers(): void {
    if (this.nextTimer !== null) {
      window.clearTimeout(this.nextTimer);
      this.nextTimer = null;
    }
    if (this.fastTimer !== null) {
      window.clearTimeout(this.fastTimer);
      this.fastTimer = null;
    }
  }

  private stopDrillTicker(): void {
    if (this.drillTickTimer !== null) {
      window.clearInterval(this.drillTickTimer);
      this.drillTickTimer = null;
    }
  }

  private pickNextQuestion(): void {
    this.clearTimers();
    this.awaitingNext = false;
    this.feedback = null;
    this.selectedListenId = null;

    let pool: KanaItem[];
    if (this.drill.active && this.drill.pool.length > 0) {
      pool = this.drill.pool;
    } else {
      pool = getEligiblePool(this.state.settings);
      if (pool.length === 0) {
        pool = KANA_LIST.filter((k) => k.group === 'seion');
      }
    }

    this.currentItem = pickWeightedKana(
      pool,
      this.state.settings,
      this.state.stats,
      this.currentItem?.id,
    );

    if (this.state.settings.mode === 'listen') {
      this.listenChoices = generateListenChoices(this.currentItem, pool);
    } else {
      this.listenChoices = [];
    }

    this.questionStartedAt = Date.now();

    if (this.state.settings.mode === 'listen' || this.state.settings.autoSpeak) {
      this.speakKana(this.currentItem.kana);
    }

    if (this.state.settings.fastMode && !this.drill.active && this.state.settings.mode !== 'listen') {
      this.fastTimer = window.setTimeout(() => {
        if (!this.awaitingNext && this.activeTab === 'practice') {
          this.submitAnswer('');
        }
      }, this.state.settings.fastLimitMs);
    }
  }

  private submitAnswer(rawInput: string): void {
    if (this.awaitingNext) return;
    this.clearTimers();
    this.awaitingNext = true;

    const elapsedMs = Date.now() - this.questionStartedAt;
    this.lastReactionMs = elapsedMs;

    const effectiveMode: PracticeMode = this.drill.active ? 'read' : this.state.settings.mode;
    const result = judgeAnswer(this.currentItem, rawInput, effectiveMode);

    this.state = recordKanaAttempt(
      this.state,
      this.currentItem,
      result.correct,
      elapsedMs,
      result.confusedWith,
    );

    if (result.correct) {
      this.sessionStreak++;
      if (this.sessionStreak > this.state.bestStreak) {
        this.state.bestStreak = this.sessionStreak;
      }
    } else {
      this.sessionStreak = 0;
    }

    if (this.drill.active) {
      this.drill.answered++;
      if (result.correct) this.drill.correct++;
    }

    this.persist();

    let tip: string | undefined;
    let drillIds: string[] | undefined;
    if (!result.correct && result.confusedWith) {
      tip = findConfusionTip(this.currentItem.id, result.confusedWith.id);
      drillIds = [this.currentItem.id, result.confusedWith.id];
    }

    this.feedback = {
      ok: result.correct,
      text: result.correct
        ? `${this.currentItem.kana} = ${this.currentItem.romaji} · ${(elapsedMs / 1000).toFixed(1)}s`
        : result.feedbackText,
      tip,
      drillIds,
    };

    if (this.state.settings.mode === 'listen') {
      const picked = this.listenChoices.find((c) => c.kana === rawInput);
      this.selectedListenId = picked?.id ?? null;
    }

    this.render();

    const delayMs = result.correct ? 480 : tip ? 2000 : 1300;
    this.nextTimer = window.setTimeout(() => {
      if (this.drill.active && Date.now() >= this.drill.endsAt) {
        this.finishDrill();
        return;
      }
      this.pickNextQuestion();
      this.render();
      this.focusAnswerInput();
    }, delayMs);
  }

  private startConfusionDrill(specificIds?: string[], customLabel?: string): void {
    const pool = buildConfusionDrillPool(this.state.confusions, specificIds);
    const label =
      customLabel ??
      (specificIds && specificIds.length >= 2
        ? specificIds.map((id) => KANA_BY_ID.get(id)?.kana ?? '').join(' / ')
        : '易混假名');

    this.stopDrillTicker();
    this.drill = {
      active: true,
      label,
      pool,
      endsAt: Date.now() + 30_000,
      answered: 0,
      correct: 0,
    };
    this.activeTab = 'practice';
    this.pickNextQuestion();
    this.render();
    this.focusAnswerInput();

    this.drillTickTimer = window.setInterval(() => {
      if (!this.drill.active) {
        this.stopDrillTicker();
        return;
      }
      const leftSec = Math.max(0, Math.ceil((this.drill.endsAt - Date.now()) / 1000));
      const timerEl = this.root.querySelector<HTMLElement>('[data-drill-countdown]');
      if (timerEl) timerEl.textContent = `${leftSec}s`;
      if (leftSec <= 0) {
        this.finishDrill();
      }
    }, 250);
  }

  private finishDrill(): void {
    this.stopDrillTicker();
    this.clearTimers();
    const summary = {
      answered: this.drill.answered,
      correct: this.drill.correct,
      label: this.drill.label,
    };
    this.drill = {
      active: false,
      label: '',
      pool: [],
      endsAt: 0,
      answered: 0,
      correct: 0,
      finishedSummary: summary,
    };
    this.pickNextQuestion();
    this.render();
  }

  private speakKana(kana: string): void {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(kana);
      utter.lang = 'ja-JP';
      utter.rate = 0.88;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore
    }
  }

  private focusAnswerInput(): void {
    const input = this.root.querySelector<HTMLInputElement>('#kanaAnswerInput');
    if (input) input.focus();
  }

  private render(): void {
    const totalMastered = KANA_LIST.filter(
      (k) => getMasteryLevel(this.state.stats[k.id]) === 'mastered',
    ).length;

    let bodyHtml = '';
    if (this.activeTab === 'practice') {
      bodyHtml = this.renderPracticeView();
    } else if (this.activeTab === 'chart') {
      bodyHtml = this.renderChartView();
    } else {
      bodyHtml = this.renderInsightsView(totalMastered);
    }

    this.root.innerHTML = `
      <div class="app">
        <header class="topbar">
          <div class="brand">
            <span class="brand-kana">あ</span>
            <span class="brand-title">KanaFlow</span>
          </div>

          <nav class="nav-tabs" aria-label="视图切换">
            <button type="button" class="nav-tab ${this.activeTab === 'practice' ? 'active' : ''}" data-tab="practice">练习</button>
            <button type="button" class="nav-tab ${this.activeTab === 'chart' ? 'active' : ''}" data-tab="chart">五十音图</button>
            <button type="button" class="nav-tab ${this.activeTab === 'insights' ? 'active' : ''}" data-tab="insights">统计</button>
          </nav>

          <button type="button" class="icon-btn" data-action="toggle-theme" title="切换主题" aria-label="切换主题">
            ${this.state.settings.theme === 'dark' ? ICONS.sun : ICONS.moon}
          </button>
        </header>

        ${bodyHtml}
      </div>
    `;

    this.bindEvents();
  }

  private renderPracticeView(): string {
    const mode: PracticeMode = this.drill.active ? 'read' : this.state.settings.mode;
    const item = this.currentItem;
    const scriptLabel = item.script === 'hiragana' ? '平假名' : '片假名';
    const groupLabel =
      item.group === 'seion' ? '清音' : item.group === 'dakuon' ? '浊音' : '拗音';

    const promptSub =
      mode === 'write'
        ? `输入对应${scriptLabel}`
        : mode === 'listen'
          ? `听发音，选${scriptLabel}`
          : `${scriptLabel} · ${groupLabel}`;

    const glyphState = this.feedback ? (this.feedback.ok ? 'ok' : 'wrong') : '';
    const leftSec = this.drill.active
      ? Math.max(0, Math.ceil((this.drill.endsAt - Date.now()) / 1000))
      : 0;

    const drillBannerHtml = this.drill.active
      ? `
        <div class="drill-bar">
          <span>30秒专练 · ${escapeHtml(this.drill.label)}（${this.drill.correct}/${this.drill.answered}）</span>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="mono-muted" data-drill-countdown>${leftSec}s</span>
            <button type="button" class="btn" style="padding:4px 10px;font-size:.78rem" data-action="stop-drill">结束</button>
          </div>
        </div>`
      : this.drill.finishedSummary
        ? `
          <div class="note-line">
            <span>专练结束（${escapeHtml(this.drill.finishedSummary.label)}）：答对 <strong>${this.drill.finishedSummary.correct} / ${this.drill.finishedSummary.answered}</strong></span>
            <button type="button" class="btn" style="padding:4px 9px;font-size:.78rem" data-action="dismiss-summary">关闭</button>
          </div>`
        : '';

    const stageMainHtml =
      mode === 'listen'
        ? `<button type="button" class="listen-trigger" data-action="speak" aria-label="播放发音">${ICONS.volume}</button>`
        : `<div class="kana-glyph ${mode === 'write' ? 'romaji-prompt' : ''} ${glyphState}">
             ${escapeHtml(mode === 'write' ? item.romaji : item.kana)}
           </div>`;

    const inputAreaHtml =
      mode === 'listen'
        ? `
          <div class="choice-grid">
            ${this.listenChoices
              .map((choice) => {
                let cls = 'choice-btn';
                if (this.awaitingNext) {
                  if (choice.id === item.id) cls += ' correct';
                  else if (choice.id === this.selectedListenId) cls += ' wrong';
                }
                return `<button type="button" class="${cls}" data-listen-choice="${escapeAttr(choice.kana)}" ${this.awaitingNext ? 'disabled' : ''}>${escapeHtml(choice.kana)}</button>`;
              })
              .join('')}
          </div>`
        : `
          <form class="answer-form" id="answerForm" autocomplete="off">
            <input
              id="kanaAnswerInput"
              class="answer-input"
              type="text"
              placeholder="${mode === 'write' ? `输入${scriptLabel}` : '输入罗马音'}"
              ${this.awaitingNext ? 'disabled' : ''}
              autocapitalize="off"
              spellcheck="false"
            />
            <button type="submit" class="btn btn-primary" ${this.awaitingNext ? 'disabled' : ''}>提交</button>
          </form>`;

    const w = this.state.settings.weights;
    const totalWeight = w.hiraganaBase + w.hiraganaYouon + w.katakanaBase + w.katakanaYouon;
    const pct = (val: number) => (totalWeight > 0 ? Math.round((val / totalWeight) * 100) : 0);

    return `
      <div class="toolbar-row">
        <div class="seg-group">
          <button type="button" class="seg-btn ${!this.drill.active && this.state.settings.mode === 'read' ? 'active' : ''}" data-mode="read">看假名</button>
          <button type="button" class="seg-btn ${!this.drill.active && this.state.settings.mode === 'write' ? 'active' : ''}" data-mode="write">拼假名</button>
          <button type="button" class="seg-btn ${!this.drill.active && this.state.settings.mode === 'listen' ? 'active' : ''}" data-mode="listen">听音</button>
        </div>
        <button type="button" class="seg-btn drill ${this.drill.active ? 'active' : ''}" data-action="start-drill">30秒易混专练</button>
      </div>

      ${drillBannerHtml}

      <section class="practice-sheet">
        <div class="sheet-meta">
          <div class="sheet-meta-left">
            <span>连对 ${this.sessionStreak}</span>
            ${this.lastReactionMs !== null ? `<span class="meta-sep">/</span><span>${(this.lastReactionMs / 1000).toFixed(1)}s</span>` : ''}
          </div>
          <button type="button" class="icon-btn" data-action="speak" title="朗读" aria-label="朗读">${ICONS.volume}</button>
        </div>

        <div class="kana-stage">
          ${stageMainHtml}
          <div class="kana-subhint">${escapeHtml(promptSub)}</div>
        </div>

        ${inputAreaHtml}

        <div class="feedback-slot ${this.feedback ? (this.feedback.ok ? 'ok' : 'wrong') : ''}">
          ${this.feedback ? escapeHtml(this.feedback.text) : ''}
        </div>

        ${
          this.feedback && !this.feedback.ok && (this.feedback.tip || this.feedback.drillIds)
            ? `<div class="note-line">
                <span>${this.feedback.tip ? escapeHtml(this.feedback.tip) : '可以针对这组易混假名做 30 秒专项练习'}</span>
                ${
                  this.feedback.drillIds
                    ? `<button type="button" class="btn btn-primary" style="padding:4px 10px;font-size:.78rem" data-drill-pair="${escapeAttr(this.feedback.drillIds.join(','))}">专练这组</button>`
                    : ''
                }
              </div>`
            : ''
        }
      </section>

      <section class="section-block">
        <div class="section-head">
          <span class="section-title">出题权重与范围</span>
          <button type="button" class="seg-btn" data-action="toggle-controls">
            ${this.controlsExpanded ? '收起' : '展开'}
          </button>
        </div>

        ${
          this.controlsExpanded
            ? `
              <div class="row-chips">
                ${WEIGHT_PRESETS.map(
                  (p) =>
                    `<button type="button" class="row-chip" data-preset="${escapeAttr(p.id)}">${escapeHtml(p.label.replace('（原版默认）', ''))}</button>`,
                ).join('')}
              </div>

              <div class="sliders-grid">
                <div class="slider-item">
                  <div class="slider-label">
                    <span>平假名</span>
                    <span class="slider-val">${w.hiraganaBase} · ${pct(w.hiraganaBase)}%</span>
                  </div>
                  <input type="range" min="0" max="10" value="${w.hiraganaBase}" data-weight="hiraganaBase" />
                </div>
                <div class="slider-item">
                  <div class="slider-label">
                    <span>平假拗音</span>
                    <span class="slider-val">${w.hiraganaYouon} · ${pct(w.hiraganaYouon)}%</span>
                  </div>
                  <input type="range" min="0" max="10" value="${w.hiraganaYouon}" data-weight="hiraganaYouon" />
                </div>
                <div class="slider-item">
                  <div class="slider-label">
                    <span>片假名</span>
                    <span class="slider-val">${w.katakanaBase} · ${pct(w.katakanaBase)}%</span>
                  </div>
                  <input type="range" min="0" max="10" value="${w.katakanaBase}" data-weight="katakanaBase" />
                </div>
                <div class="slider-item">
                  <div class="slider-label">
                    <span>片假拗音</span>
                    <span class="slider-val">${w.katakanaYouon} · ${pct(w.katakanaYouon)}%</span>
                  </div>
                  <input type="range" min="0" max="10" value="${w.katakanaYouon}" data-weight="katakanaYouon" />
                </div>
              </div>

              <div>
                <div class="slider-label" style="margin-bottom:6px;">
                  <span>行筛选（${this.state.settings.selectedRows.length}/${ALL_ROWS.length}）</span>
                  <button type="button" class="row-chip" style="padding:2px 8px;font-size:.74rem" data-action="rows-all">全选</button>
                </div>
                <div class="row-chips">
                  ${ALL_ROWS.map(
                    (row) => `
                    <button type="button" class="row-chip ${this.state.settings.selectedRows.includes(row.key) ? 'active' : ''}" data-row="${row.key}">
                      ${row.label}
                    </button>`,
                  ).join('')}
                </div>
              </div>

              <div class="toggle-bar">
                <label class="toggle-item">
                  <input type="checkbox" data-setting="includeDakuon" ${this.state.settings.includeDakuon ? 'checked' : ''} />
                  含浊音/半浊音
                </label>
                <label class="toggle-item">
                  <input type="checkbox" data-setting="adaptiveBoost" ${this.state.settings.adaptiveBoost ? 'checked' : ''} />
                  薄弱项加权
                </label>
                <label class="toggle-item">
                  <input type="checkbox" data-setting="fastMode" ${this.state.settings.fastMode ? 'checked' : ''} />
                  限时速记 (2.2s)
                </label>
                <label class="toggle-item">
                  <input type="checkbox" data-setting="autoSpeak" ${this.state.settings.autoSpeak ? 'checked' : ''} />
                  自动朗读
                </label>
              </div>
            `
            : ''
        }
      </section>
    `;
  }

  private renderChartView(): string {
    const items = KANA_LIST.filter(
      (k) => k.script === this.chartScript && k.group === this.chartGroup,
    );

    let gridHtml = '';
    if (this.chartGroup === 'youon') {
      gridHtml = `<div class="chart-grid youon">${items.map((item) => this.renderHeatCell(item)).join('')}</div>`;
    } else {
      const rows = Array.from(new Set(items.map((i) => i.row)));
      const cells: string[] = [];
      for (const row of rows) {
        const rowItems = items.filter((i) => i.row === row);
        if (this.chartGroup === 'dakuon' && row === 'ha') {
          const ba = rowItems.slice(0, 5);
          const pa = rowItems.slice(5, 10);
          for (const sub of [ba, pa]) {
            for (let col = 0; col < 5; col++) {
              const found = sub.find((i) => i.col === col);
              cells.push(found ? this.renderHeatCell(found) : `<div class="kana-cell empty"></div>`);
            }
          }
        } else {
          for (let col = 0; col < 5; col++) {
            const found = rowItems.find((i) => i.col === col);
            cells.push(found ? this.renderHeatCell(found) : `<div class="kana-cell empty"></div>`);
          }
        }
      }
      gridHtml = `<div class="chart-grid">${cells.join('')}</div>`;
    }

    const inspected = this.selectedChartKanaId ? KANA_BY_ID.get(this.selectedChartKanaId) : null;
    const inspectedStat = inspected ? this.state.stats[inspected.id] : undefined;

    return `
      <div class="toolbar-row">
        <div class="seg-group">
          <button type="button" class="seg-btn ${this.chartScript === 'hiragana' ? 'active' : ''}" data-chart-script="hiragana">平假名</button>
          <button type="button" class="seg-btn ${this.chartScript === 'katakana' ? 'active' : ''}" data-chart-script="katakana">片假名</button>
        </div>
        <div class="seg-group">
          <button type="button" class="seg-btn ${this.chartGroup === 'seion' ? 'active' : ''}" data-chart-group="seion">清音</button>
          <button type="button" class="seg-btn ${this.chartGroup === 'dakuon' ? 'active' : ''}" data-chart-group="dakuon">浊音</button>
          <button type="button" class="seg-btn ${this.chartGroup === 'youon' ? 'active' : ''}" data-chart-group="youon">拗音</button>
        </div>
      </div>

      <div class="heatmap-legend">
        <span><i class="legend-dot" style="background:var(--heat-unseen)"></i>未练</span>
        <span><i class="legend-dot" style="background:var(--heat-weak)"></i>易错</span>
        <span><i class="legend-dot" style="background:var(--heat-learning)"></i>巩固中</span>
        <span><i class="legend-dot" style="background:var(--heat-mastered)"></i>熟练</span>
      </div>

      ${
        inspected
          ? `<div class="note-line">
              <div>
                <span style="font-family:var(--font-kana);font-size:1.25rem;font-weight:700">${escapeHtml(inspected.kana)}</span>
                <span style="margin-left:8px;font-family:var(--font-mono);font-weight:600">${escapeHtml(inspected.romaji)}</span>
                <span style="margin-left:10px;color:var(--text-muted)">对应：${escapeHtml(inspected.pairKana)}</span>
                ${
                  inspectedStat && inspectedStat.seen > 0
                    ? `<span style="margin-left:10px;color:var(--text-muted)">${inspectedStat.correct}/${inspectedStat.seen} · ${(inspectedStat.totalMs / inspectedStat.seen / 1000).toFixed(1)}s</span>`
                    : ''
                }
              </div>
              <button type="button" class="btn" style="padding:4px 9px;font-size:.78rem" data-speak-char="${escapeAttr(inspected.kana)}">${ICONS.volume} 读音</button>
            </div>`
          : ''
      }

      ${gridHtml}
    `;
  }

  private renderHeatCell(item: KanaItem): string {
    const stat = this.state.stats[item.id];
    const level = getMasteryLevel(stat);
    const accText = stat && stat.seen > 0 ? `${Math.round((stat.correct / stat.seen) * 100)}%` : '';
    return `
      <button type="button" class="kana-cell ${level}" data-chart-cell="${escapeAttr(item.id)}">
        <span class="cell-char">${escapeHtml(item.kana)}</span>
        <span class="cell-romaji">${escapeHtml(item.romaji)}</span>
        ${accText ? `<span class="cell-acc">${accText}</span>` : ''}
      </button>
    `;
  }

  private renderInsightsView(totalMastered: number): string {
    const acc =
      this.state.totalAnswered > 0
        ? Math.round((this.state.totalCorrect / this.state.totalAnswered) * 100)
        : 0;
    const allStats = Object.entries(this.state.stats).filter(([, s]) => s.seen > 0);
    const avgMs =
      allStats.length > 0
        ? allStats.reduce((sum, [, s]) => sum + s.totalMs, 0) /
          allStats.reduce((sum, [, s]) => sum + s.seen, 0)
        : 0;

    const weakItems = allStats
      .map(([id, stat]) => ({
        item: KANA_BY_ID.get(id)!,
        stat,
        score: getMasteryScore(stat),
        accuracy: Math.round((stat.correct / stat.seen) * 100),
      }))
      .filter((x) => Boolean(x.item))
      .sort((a, b) => a.accuracy - b.accuracy || b.stat.totalMs / b.stat.seen - a.stat.totalMs / a.stat.seen)
      .slice(0, 8);

    const confusions = getTopConfusionPairs(this.state.confusions, 6);

    return `
      <div class="kpi-strip">
        <div class="kpi-cell"><div class="kpi-val">${this.state.totalAnswered}</div><div class="kpi-lbl">答题数</div></div>
        <div class="kpi-cell"><div class="kpi-val">${acc}%</div><div class="kpi-lbl">正确率</div></div>
        <div class="kpi-cell"><div class="kpi-val">${avgMs > 0 ? `${(avgMs / 1000).toFixed(1)}s` : '-'}</div><div class="kpi-lbl">平均用时</div></div>
        <div class="kpi-cell"><div class="kpi-val">${totalMastered}/${KANA_LIST.length}</div><div class="kpi-lbl">已熟练</div></div>
      </div>

      <section class="section-block">
        <div class="section-head">
          <span class="section-title">易混淆记录</span>
          <button type="button" class="btn btn-primary" style="padding:5px 10px;font-size:.8rem" data-action="start-drill">30秒专练</button>
        </div>
        ${
          confusions.length > 0
            ? `<div class="data-list">
                ${confusions
                  .map((pair) => {
                    const left = KANA_BY_ID.get(pair.leftId)!;
                    const right = KANA_BY_ID.get(pair.rightId)!;
                    return `
                      <div class="list-row">
                        <div>
                          <span style="font-family:var(--font-kana);font-size:1.1rem;font-weight:700">${escapeHtml(left.kana)}</span>
                          <span class="mono-muted">(${escapeHtml(left.romaji)})</span>
                          <span style="margin:0 6px;color:var(--text-muted)">/</span>
                          <span style="font-family:var(--font-kana);font-size:1.1rem;font-weight:700">${escapeHtml(right.kana)}</span>
                          <span class="mono-muted">(${escapeHtml(right.romaji)})</span>
                          <span class="mono-muted" style="margin-left:10px;">×${pair.count}</span>
                          ${pair.tip ? `<div style="font-size:.79rem;color:var(--text-muted);margin-top:3px;">${escapeHtml(pair.tip)}</div>` : ''}
                        </div>
                        <button type="button" class="btn" style="padding:4px 9px;font-size:.78rem" data-drill-pair="${escapeAttr(`${left.id},${right.id}`)}">专练</button>
                      </div>`;
                  })
                  .join('')}
              </div>`
            : `<div style="font-size:.84rem;color:var(--text-muted);">暂无混淆记录，也可以直接练常见易混组：</div>
               <div class="row-chips">
                 ${CLASSIC_CONFUSION_GROUPS.slice(0, 5)
                   .map(
                     (g) =>
                       `<button type="button" class="row-chip" data-drill-pair="${escapeAttr(g.ids.join(','))}" data-drill-label="${escapeAttr(g.label)}">${escapeHtml(g.label)}</button>`,
                   )
                   .join('')}
               </div>`
        }
      </section>

      <section class="section-block">
        <div class="section-head">
          <span class="section-title">薄弱假名</span>
        </div>
        ${
          weakItems.length > 0
            ? `<div class="data-list">
                ${weakItems
                  .map(
                    (w) => `
                    <div class="list-row">
                      <div>
                        <span style="font-family:var(--font-kana);font-size:1.2rem;font-weight:700">${escapeHtml(w.item.kana)}</span>
                        <span style="margin-left:8px;font-family:var(--font-mono)">${escapeHtml(w.item.romaji)}</span>
                        <span style="margin-left:8px;font-size:.78rem;color:var(--text-muted)">${w.item.script === 'hiragana' ? '平假名' : '片假名'}</span>
                      </div>
                      <div class="mono-muted">${w.accuracy}% (${w.stat.correct}/${w.stat.seen}) · ${(w.stat.totalMs / w.stat.seen / 1000).toFixed(1)}s</div>
                    </div>`,
                  )
                  .join('')}
              </div>`
            : `<div style="font-size:.84rem;color:var(--text-muted);">暂无练习记录。</div>`
        }
      </section>

      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;border-top:1px solid var(--border);padding-top:14px;">
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn" data-action="export-backup">导出 JSON</button>
          <button type="button" class="btn" data-action="trigger-import">恢复备份</button>
          <input type="file" id="kanaBackupInput" accept=".json" style="display:none" />
        </div>
        <button type="button" class="btn btn-danger" data-action="reset-all">重置记录</button>
      </div>
    `;
  }

  private bindEvents(): void {
    this.root.querySelectorAll<HTMLElement>('[data-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        this.activeTab = el.dataset.tab as ActiveTab;
        if (this.activeTab !== 'practice') {
          this.clearTimers();
        } else {
          this.pickNextQuestion();
        }
        this.render();
        if (this.activeTab === 'practice') this.focusAnswerInput();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        if (this.drill.active) {
          this.stopDrillTicker();
          this.drill.active = false;
        }
        this.state.settings.mode = el.dataset.mode as PracticeMode;
        this.persist();
        this.pickNextQuestion();
        this.render();
        this.focusAnswerInput();
      });
    });

    this.root.querySelector<HTMLFormElement>('#answerForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = this.root.querySelector<HTMLInputElement>('#kanaAnswerInput');
      this.submitAnswer(input?.value ?? '');
    });

    this.root.querySelectorAll<HTMLElement>('[data-listen-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.submitAnswer(btn.dataset.listenChoice ?? '');
      });
    });

    this.root.querySelectorAll<HTMLInputElement>('[data-weight]').forEach((slider) => {
      slider.addEventListener('input', () => {
        const key = slider.dataset.weight as keyof typeof this.state.settings.weights;
        this.state.settings.weights[key] = Number(slider.value);
        this.persist();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = WEIGHT_PRESETS.find((p) => p.id === btn.dataset.preset);
        if (!preset) return;
        this.state.settings.weights = { ...preset.weights };
        this.state.settings.includeDakuon = preset.includeDakuon;
        this.persist();
        this.pickNextQuestion();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-row]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = btn.dataset.row as KanaRow;
        const set = new Set(this.state.settings.selectedRows);
        if (set.has(row)) {
          if (set.size > 1) set.delete(row);
        } else {
          set.add(row);
        }
        this.state.settings.selectedRows = ALL_ROWS.map((r) => r.key).filter((k) => set.has(k));
        this.persist();
        this.pickNextQuestion();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLInputElement>('[data-setting]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const key = cb.dataset.setting as 'includeDakuon' | 'adaptiveBoost' | 'fastMode' | 'autoSpeak';
        this.state.settings[key] = cb.checked;
        this.persist();
        this.pickNextQuestion();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-chart-script]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.chartScript = btn.dataset.chartScript as ScriptType;
        this.selectedChartKanaId = null;
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-chart-group]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.chartGroup = btn.dataset.chartGroup as KanaGroup;
        this.selectedChartKanaId = null;
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-chart-cell]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.chartCell;
        if (!id) return;
        this.selectedChartKanaId = id;
        const item = KANA_BY_ID.get(id);
        if (item) this.speakKana(item.kana);
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-speak-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = btn.dataset.speakChar;
        if (ch) this.speakKana(ch);
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-drill-pair]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ids = (btn.dataset.drillPair ?? '').split(',').filter(Boolean);
        this.startConfusionDrill(ids, btn.dataset.drillLabel);
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = el.dataset.action;
        if (act === 'toggle-theme') {
          this.state.settings.theme = this.state.settings.theme === 'dark' ? 'light' : 'dark';
          this.applyTheme();
          this.persist();
          this.render();
        } else if (act === 'speak') {
          this.speakKana(this.currentItem.kana);
        } else if (act === 'toggle-controls') {
          this.controlsExpanded = !this.controlsExpanded;
          this.render();
        } else if (act === 'rows-all') {
          this.state.settings.selectedRows = ALL_ROWS.map((r) => r.key);
          this.persist();
          this.pickNextQuestion();
          this.render();
        } else if (act === 'start-drill') {
          this.startConfusionDrill();
        } else if (act === 'stop-drill') {
          this.finishDrill();
        } else if (act === 'dismiss-summary') {
          this.drill.finishedSummary = undefined;
          this.render();
        } else if (act === 'export-backup') {
          const blob = new Blob([JSON.stringify(this.state, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `kanaflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
        } else if (act === 'trigger-import') {
          this.root.querySelector<HTMLInputElement>('#kanaBackupInput')?.click();
        } else if (act === 'reset-all') {
          const theme = this.state.settings.theme;
          this.state = createDefaultKanaState();
          this.state.settings.theme = theme;
          this.sessionStreak = 0;
          this.lastReactionMs = null;
          this.persist();
          this.pickNextQuestion();
          this.render();
        }
      });
    });

    this.root.querySelector<HTMLInputElement>('#kanaBackupInput')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const imported = parseImportedKanaBackup(String(reader.result ?? ''));
        if (!imported) return;
        this.state = imported;
        this.applyTheme();
        this.persist();
        this.pickNextQuestion();
        this.render();
      };
      reader.readAsText(file);
    });
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(text: string): string {
  return escapeHtml(text).replace(/'/g, '&#39;');
}

const mount = document.getElementById('app');
if (mount) {
  new KanaFlowApp(mount);
}
