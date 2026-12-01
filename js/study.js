// =========================================================================
// js/study.js — Motores de Flashcards e Perguntas Configuráveis
// =========================================================================

(function() {
  const STOPWORDS = new Set([
    'para', 'como', 'mais', 'menos', 'pelo', 'pela', 'pelos', 'pelas', 'sobre',
    'entre', 'esse', 'essa', 'isso', 'este', 'esta', 'isto', 'aquele', 'aquela',
    'quais', 'qual', 'onde', 'quando', 'porque', 'pois', 'pode', 'podem', 'sao',
    'seria', 'foram', 'sido', 'esta', 'estao', 'seus', 'suas', 'todo', 'toda',
    'todos', 'todas', 'muito', 'muita', 'apenas', 'somente', 'ainda', 'tambem',
    'cada', 'outro', 'outra', 'outros', 'outras', 'forma', 'modo', 'tipo', 'tipos',
    'caso', 'casos', 'assinale', 'alternativa', 'correta', 'correto', 'relacao',
    'partir', 'segundo', 'acordo', 'respectivamente', 'diferenca', 'principal'
  ]);

  const engine = {
    eventsBound: false,
    course: null,
    modules: [],
    questions: [],

    fc: {
      allCards: [],
      deck: [],
      index: 0,
      flipped: false,
      moduleFilter: 'all'
    },

    quiz: {
      mode: 'livre',
      moduleFilter: 'all',
      qty: '10',
      secondsPerQ: 45,
      initialLives: 3,

      active: false,
      questions: [],
      index: 0,
      selectedOption: null,
      answeredCurrent: false,
      answers: [],
      correctCount: 0,
      wrongCount: 0,
      lives: 3,
      timeLeft: 0,
      totalTime: 0,
      startedAtMs: 0,
      timerId: null,
      timerPaused: false
    }
  };

  function esc(val) {
    if (window.AppUI && typeof window.AppUI.escapeHtml === 'function') {
      return window.AppUI.escapeHtml(val);
    }
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalize(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function tokenize(str) {
    const words = normalize(str).match(/[a-z0-9]{4,}/g) || [];
    return [...new Set(words.filter(w => !STOPWORDS.has(w)))];
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatSeconds(sec) {
    const safe = Math.max(0, Math.floor(sec));
    const m = String(Math.floor(safe / 60)).padStart(2, '0');
    const s = String(safe % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function extractModuleId(moduloText) {
    const match = String(moduloText || '').match(/m[oó]dulo\s*(\d+)/i);
    if (match) {
      const id = Number(match[1]);
      if (engine.modules.some(m => Number(m.id) === id)) return id;
    }
    const norm = normalize(moduloText);
    const byTitle = engine.modules.find(m => norm.includes(normalize(m.titulo)));
    if (byTitle) return Number(byTitle.id);
    return engine.modules[0] ? Number(engine.modules[0].id) : 1;
  }

  // Encontra o subtópico mais provável dentro do módulo para consulta direta
  function findBestTopicIndex(moduleId, referenceText) {
    const mod = engine.modules.find(m => Number(m.id) === Number(moduleId));
    if (!mod || !Array.isArray(mod.topicos) || mod.topicos.length === 0) return null;

    const terms = tokenize(referenceText);
    if (terms.length === 0) return 0;

    let bestIdx = 0;
    let bestScore = -1;

    mod.topicos.forEach((topic, idx) => {
      const titleNorm = normalize(`${topic.subtopico || ''} ${topic.resumo || ''}`);
      const bodyNorm = normalize(`${topic.explicacao || ''} ${(topic.pontosChave || []).join(' ')} ${topic.alerta || ''}`);

      let score = 0;
      terms.forEach(term => {
        if (titleNorm.includes(term)) score += 4;
        else if (bodyNorm.includes(term)) score += 1;
      });

      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });

    return bestScore > 0 ? bestIdx : null;
  }

  function getTopicLabel(moduleId, topicIndex) {
    const mod = engine.modules.find(m => Number(m.id) === Number(moduleId));
    if (!mod) return `Módulo ${moduleId}`;
    if (topicIndex !== null && mod.topicos && mod.topicos[topicIndex]) {
      return mod.topicos[topicIndex].subtopico;
    }
    return `${mod.modulo || `Módulo ${mod.id}`}: ${mod.titulo}`;
  }

  // =========================================================================
  // MOTOR 1: FLASHCARDS COM CONSULTA PRÉVIA
  // =========================================================================
  function buildFlashcardsPool() {
    const cards = [];
    engine.modules.forEach(mod => {
      (mod.flashcards || []).forEach((fc, idx) => {
        const topicIndex = findBestTopicIndex(mod.id, `${fc.frente} ${fc.verso}`);
        cards.push({
          uid: `${mod.id}_${idx}`,
          moduleId: Number(mod.id),
          moduleLabel: `${mod.modulo || `Módulo ${mod.id}`} — ${mod.titulo}`,
          topicIndex,
          frente: fc.frente,
          verso: fc.verso
        });
      });
    });
    engine.fc.allCards = cards;
  }

  function populateFlashcardModuleSelect() {
    const sel = document.getElementById('fc-module-filter');
    if (!sel) return;

    const opts = [
      `<option value="all">Todos os módulos (${engine.fc.allCards.length} cartões)</option>`,
      ...engine.modules.map(m => {
        const count = (m.flashcards || []).length;
        return `<option value="${m.id}">${esc(m.modulo || `Módulo ${m.id}`)}: ${esc(m.titulo)} (${count})</option>`;
      })
    ];
    sel.innerHTML = opts.join('');
    sel.value = 'all';
    engine.fc.moduleFilter = 'all';
  }

  function applyFlashcardFilter(shouldShuffle = false) {
    const filter = engine.fc.moduleFilter;
    let filtered = filter === 'all'
      ? engine.fc.allCards.slice()
      : engine.fc.allCards.filter(c => String(c.moduleId) === String(filter));

    if (shouldShuffle) filtered = shuffleArray(filtered);

    engine.fc.deck = filtered;
    engine.fc.index = 0;
    engine.fc.flipped = false;
    renderCurrentFlashcard();
  }

  function renderCurrentFlashcard() {
    const counter = document.getElementById('fc-counter');
    const inner = document.getElementById('fc-card-inner');
    const frontMod = document.getElementById('fc-front-module');
    const backMod = document.getElementById('fc-back-module');
    const frontText = document.getElementById('fc-front-text');
    const backText = document.getElementById('fc-back-text');
    const btnPrev = document.getElementById('btn-fc-prev');
    const btnNext = document.getElementById('btn-fc-next');
    const btnConsult = document.getElementById('btn-fc-consult');

    const total = engine.fc.deck.length;
    if (inner) inner.classList.toggle('is-flipped', engine.fc.flipped);

    if (total === 0) {
      if (counter) counter.textContent = '0 / 0';
      if (frontMod) frontMod.textContent = 'Sem cartões';
      if (backMod) backMod.textContent = 'Sem cartões';
      if (frontText) frontText.textContent = 'Nenhum flashcard disponível para este filtro.';
      if (backText) backText.textContent = '';
      if (btnPrev) btnPrev.disabled = true;
      if (btnNext) btnNext.disabled = true;
      if (btnConsult) btnConsult.disabled = true;
      return;
    }

    const card = engine.fc.deck[engine.fc.index];
    if (counter) counter.textContent = `${engine.fc.index + 1} / ${total}`;
    if (frontMod) frontMod.textContent = card.moduleLabel;
    if (backMod) backMod.textContent = card.moduleLabel;
    if (frontText) frontText.textContent = card.frente;
    if (backText) backText.textContent = card.verso;
    if (btnPrev) btnPrev.disabled = engine.fc.index === 0;
    if (btnNext) btnNext.disabled = total <= 1;
    if (btnConsult) btnConsult.disabled = false;
  }

  function flipFlashcard() {
    if (engine.fc.deck.length === 0) return;
    engine.fc.flipped = !engine.fc.flipped;
    document.getElementById('fc-card-inner')?.classList.toggle('is-flipped', engine.fc.flipped);
  }

  function stepFlashcard(delta) {
    const total = engine.fc.deck.length;
    if (total === 0) return;
    const nextIdx = engine.fc.index + delta;
    if (nextIdx < 0) return;
    engine.fc.index = nextIdx >= total ? 0 : nextIdx;
    engine.fc.flipped = false;
    renderCurrentFlashcard();
  }

  // =========================================================================
  // MOTOR 2: PERGUNTAS CONFIGURÁVEIS (LIVRE, TEMPO, VIDAS)
  // =========================================================================
  function populateQuizModuleSelect() {
    const sel = document.getElementById('quiz-module-filter');
    if (!sel) return;

    const opts = [
      `<option value="all">Todos os módulos (${engine.questions.length} questões)</option>`,
      ...engine.modules.map(m => {
        const count = engine.questions.filter(q => q._moduleId === Number(m.id)).length;
        return `<option value="${m.id}">${esc(m.modulo || `Módulo ${m.id}`)}: ${esc(m.titulo)} (${count})</option>`;
      })
    ];
    sel.innerHTML = opts.join('');
    sel.value = 'all';
    engine.quiz.moduleFilter = 'all';
  }

  function getFilteredQuestionsPool() {
    if (engine.quiz.moduleFilter === 'all') return engine.questions.slice();
    return engine.questions.filter(q => String(q._moduleId) === String(engine.quiz.moduleFilter));
  }

  function updateQuizModeUI() {
    const mode = engine.quiz.mode;
    document.querySelectorAll('[data-quiz-mode]').forEach(btn => {
      const active = btn.getAttribute('data-quiz-mode') === mode;
      btn.style.borderColor = active ? 'var(--accent-border)' : 'var(--border-color)';
      btn.style.background = active ? 'var(--accent-soft)' : 'var(--bg-subtle)';
    });

    const optsWrap = document.getElementById('quiz-mode-options');
    const timeWrap = document.getElementById('quiz-time-config');
    const livesWrap = document.getElementById('quiz-lives-config');

    if (optsWrap) optsWrap.classList.toggle('hidden', mode === 'livre');
    if (timeWrap) timeWrap.classList.toggle('hidden', mode !== 'tempo');
    if (livesWrap) livesWrap.classList.toggle('hidden', mode !== 'vidas');

    updateQuizAvailableInfo();
  }

  function updateQuizAvailableInfo() {
    const infoEl = document.getElementById('quiz-available-info');
    const startBtn = document.getElementById('btn-quiz-start');
    const pool = getFilteredQuestionsPool();
    const requested = engine.quiz.qty === 'all' ? pool.length : Math.min(Number(engine.quiz.qty), pool.length);

    if (startBtn) startBtn.disabled = pool.length === 0;
    if (!infoEl) return;

    if (pool.length === 0) {
      infoEl.textContent = 'Nenhuma questão disponível para o módulo selecionado.';
      return;
    }

    let detail = `${requested} pergunta(s) sorteada(s) de ${pool.length} disponíveis`;
    if (engine.quiz.mode === 'tempo') {
      const totalSec = requested * Number(engine.quiz.secondsPerQ || 45);
      detail += ` • Tempo total: ${formatSeconds(totalSec)}`;
    } else if (engine.quiz.mode === 'vidas') {
      detail += ` • Limite: ${engine.quiz.initialLives} vida(s)`;
    }
    infoEl.textContent = detail;
  }

  function showQuizScreen(screen) {
    document.getElementById('quiz-setup')?.classList.toggle('hidden', screen !== 'setup');
    document.getElementById('quiz-active')?.classList.toggle('hidden', screen !== 'active');
    document.getElementById('quiz-result')?.classList.toggle('hidden', screen !== 'result');
  }

  function stopActiveTimer() {
    if (engine.quiz.timerId) {
      clearInterval(engine.quiz.timerId);
      engine.quiz.timerId = null;
    }
    engine.quiz.timerPaused = false;
  }

  function startTimerInterval() {
    stopActiveTimer();
    if (!engine.quiz.active || engine.quiz.mode !== 'tempo') return;

    engine.quiz.timerId = setInterval(() => {
      if (!engine.quiz.active || engine.quiz.timerPaused) return;
      engine.quiz.timeLeft -= 1;
      updateTimerBadge();
      if (engine.quiz.timeLeft <= 0) {
        stopActiveTimer();
        finishQuiz('Tempo esgotado');
      }
    }, 1000);
  }

  function pauseTimer() {
    if (engine.quiz.active && engine.quiz.mode === 'tempo') {
      engine.quiz.timerPaused = true;
    }
  }

  function resumeTimer() {
    if (engine.quiz.active && engine.quiz.mode === 'tempo') {
      engine.quiz.timerPaused = false;
    }
  }

  function updateTimerBadge() {
    const badge = document.getElementById('quiz-timer-badge');
    if (!badge) return;
    badge.textContent = `Tempo: ${formatSeconds(engine.quiz.timeLeft)}`;
    if (engine.quiz.timeLeft <= 20) {
      badge.style.background = 'var(--danger-soft)';
      badge.style.color = 'var(--danger)';
    } else {
      badge.style.background = 'var(--warn-soft)';
      badge.style.color = 'var(--warn)';
    }
  }

  function updateLivesBadge() {
    const badge = document.getElementById('quiz-lives-badge');
    if (!badge) return;
    badge.textContent = `Vidas: ${engine.quiz.lives}`;
  }

  function startQuiz() {
    const pool = getFilteredQuestionsPool();
    if (pool.length === 0) return;

    const count = engine.quiz.qty === 'all' ? pool.length : Math.min(Number(engine.quiz.qty), pool.length);
    const chosen = shuffleArray(pool).slice(0, count);

    engine.quiz.active = true;
    engine.quiz.questions = chosen;
    engine.quiz.index = 0;
    engine.quiz.selectedOption = null;
    engine.quiz.answeredCurrent = false;
    engine.quiz.answers = [];
    engine.quiz.correctCount = 0;
    engine.quiz.wrongCount = 0;
    engine.quiz.lives = Number(engine.quiz.initialLives || 3);
    engine.quiz.totalTime = count * Number(engine.quiz.secondsPerQ || 45);
    engine.quiz.timeLeft = engine.quiz.totalTime;
    engine.quiz.startedAtMs = Date.now();
    engine.quiz.timerPaused = false;

    const timerBadge = document.getElementById('quiz-timer-badge');
    const livesBadge = document.getElementById('quiz-lives-badge');
    if (timerBadge) timerBadge.classList.toggle('hidden', engine.quiz.mode !== 'tempo');
    if (livesBadge) livesBadge.classList.toggle('hidden', engine.quiz.mode !== 'vidas');

    if (engine.quiz.mode === 'tempo') {
      updateTimerBadge();
      startTimerInterval();
    } else {
      stopActiveTimer();
    }
    if (engine.quiz.mode === 'vidas') {
      updateLivesBadge();
    }

    showQuizScreen('active');
    renderCurrentQuestion();
  }

  function renderCurrentQuestion() {
    const q = engine.quiz.questions[engine.quiz.index];
    if (!q) return;

    const total = engine.quiz.questions.length;
    engine.quiz.selectedOption = null;
    engine.quiz.answeredCurrent = false;

    const progText = document.getElementById('quiz-progress-text');
    const scoreBadge = document.getElementById('quiz-score-badge');
    const progBar = document.getElementById('quiz-progress-bar');
    const modEl = document.getElementById('quiz-q-module');
    const lvlEl = document.getElementById('quiz-q-level');
    const textEl = document.getElementById('quiz-q-text');
    const optsEl = document.getElementById('quiz-options');
    const fbBox = document.getElementById('quiz-feedback');
    const btnConfirm = document.getElementById('btn-quiz-confirm');
    const btnNext = document.getElementById('btn-quiz-next');

    if (progText) progText.textContent = `Questão ${engine.quiz.index + 1} / ${total}`;
    if (scoreBadge) scoreBadge.textContent = `Acertos: ${engine.quiz.correctCount}`;
    if (progBar) progBar.style.width = `${Math.round((engine.quiz.index / total) * 100)}%`;
    if (modEl) modEl.textContent = q.modulo || `Módulo ${q._moduleId}`;
    if (lvlEl) lvlEl.textContent = q.nivel ? `Nível: ${q.nivel}` : '';
    if (textEl) textEl.textContent = q.enunciado;

    if (fbBox) fbBox.classList.add('hidden');
    if (btnConfirm) {
      btnConfirm.classList.remove('hidden');
      btnConfirm.disabled = true;
    }
    if (btnNext) btnNext.classList.add('hidden');

    if (optsEl) {
      const letters = ['A', 'B', 'C', 'D', 'E'];
      optsEl.innerHTML = (q.opcoes || []).map((opt, idx) => `
        <button type="button" data-q-opt="${idx}" class="quiz-option w-full p-3.5 sm:p-4 rounded-xl flex items-start gap-3 cursor-pointer">
          <span class="w-6 h-6 rounded-lg surface-card flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">${letters[idx] || idx + 1}</span>
          <span class="text-xs sm:text-sm leading-relaxed">${esc(opt)}</span>
        </button>
      `).join('');

      optsEl.querySelectorAll('[data-q-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (engine.quiz.answeredCurrent) return;
          engine.quiz.selectedOption = Number(btn.getAttribute('data-q-opt'));
          optsEl.querySelectorAll('[data-q-opt]').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
          if (btnConfirm) btnConfirm.disabled = false;
        });
      });
    }
  }

  function confirmCurrentAnswer() {
    if (engine.quiz.answeredCurrent || engine.quiz.selectedOption === null) return;
    const q = engine.quiz.questions[engine.quiz.index];
    if (!q) return;

    engine.quiz.answeredCurrent = true;
    const chosen = engine.quiz.selectedOption;
    const isCorrect = chosen === Number(q.correta);

    if (isCorrect) {
      engine.quiz.correctCount += 1;
    } else {
      engine.quiz.wrongCount += 1;
      if (engine.quiz.mode === 'vidas') {
        engine.quiz.lives = Math.max(0, engine.quiz.lives - 1);
        updateLivesBadge();
      }
    }

    engine.quiz.answers.push({
      question: q,
      chosen,
      isCorrect
    });

    const optsEl = document.getElementById('quiz-options');
    if (optsEl) {
      optsEl.querySelectorAll('[data-q-opt]').forEach(btn => {
        const idx = Number(btn.getAttribute('data-q-opt'));
        btn.disabled = true;
        btn.classList.remove('selected');
        if (idx === Number(q.correta)) {
          btn.classList.add('correct');
        } else if (idx === chosen && !isCorrect) {
          btn.classList.add('wrong');
        }
      });
    }

    const scoreBadge = document.getElementById('quiz-score-badge');
    if (scoreBadge) scoreBadge.textContent = `Acertos: ${engine.quiz.correctCount}`;

    const progBar = document.getElementById('quiz-progress-bar');
    if (progBar) {
      const pct = Math.round(((engine.quiz.index + 1) / engine.quiz.questions.length) * 100);
      progBar.style.width = `${pct}%`;
    }

    const fbBox = document.getElementById('quiz-feedback');
    const fbTitle = document.getElementById('quiz-feedback-title');
    const fbText = document.getElementById('quiz-feedback-text');
    if (fbBox && fbTitle && fbText) {
      fbBox.classList.remove('hidden');
      fbBox.style.background = isCorrect ? 'var(--accent-soft)' : 'var(--danger-soft)';
      fbBox.style.borderColor = isCorrect ? 'var(--accent-border)' : 'var(--danger)';
      fbTitle.style.color = isCorrect ? 'var(--accent)' : 'var(--danger)';
      fbTitle.textContent = isCorrect ? 'Resposta correta' : 'Resposta incorreta — revise o comentário';
      fbText.textContent = q.explicacao || 'Sem comentário cadastrado para esta questão.';
    }

    const btnConfirm = document.getElementById('btn-quiz-confirm');
    const btnNext = document.getElementById('btn-quiz-next');
    if (btnConfirm) btnConfirm.classList.add('hidden');
    if (btnNext) {
      btnNext.classList.remove('hidden');
      const outOfLives = engine.quiz.mode === 'vidas' && engine.quiz.lives <= 0;
      const isLast = engine.quiz.index + 1 >= engine.quiz.questions.length;
      btnNext.textContent = (outOfLives || isLast) ? 'Ver Resultado Final' : 'Próxima Pergunta';
    }
  }

  function advanceQuiz() {
    if (!engine.quiz.answeredCurrent) return;
    if (engine.quiz.mode === 'vidas' && engine.quiz.lives <= 0) {
      finishQuiz('Vidas esgotadas');
      return;
    }
    if (engine.quiz.index + 1 >= engine.quiz.questions.length) {
      finishQuiz('Bateria concluída');
      return;
    }
    engine.quiz.index += 1;
    renderCurrentQuestion();
  }

  function finishQuiz(reasonText) {
    stopActiveTimer();
    engine.quiz.active = false;

    const total = engine.quiz.questions.length;
    const answered = engine.quiz.answers.length;
    const unanswered = Math.max(0, total - answered);
    const pct = total > 0 ? Math.round((engine.quiz.correctCount / total) * 100) : 0;
    const elapsedSec = Math.max(1, Math.round((Date.now() - engine.quiz.startedAtMs) / 1000));

    const reasonEl = document.getElementById('quiz-result-reason');
    const pctEl = document.getElementById('quiz-result-percent');
    const fracEl = document.getElementById('quiz-result-fraction');
    const statsEl = document.getElementById('quiz-result-stats');
    const reviewTopicsEl = document.getElementById('quiz-review-topics');
    const reviewListEl = document.getElementById('quiz-review-list');

    if (reasonEl) reasonEl.textContent = reasonText;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fracEl) fracEl.textContent = `${engine.quiz.correctCount} de ${total} acertos`;

    if (statsEl) {
      statsEl.innerHTML = `
        <div class="surface-subtle rounded-xl p-3 text-center">
          <p class="text-[11px] text-mut font-semibold">Acertos</p>
          <p class="text-lg font-bold mt-0.5" style="color: var(--accent);">${engine.quiz.correctCount}</p>
        </div>
        <div class="surface-subtle rounded-xl p-3 text-center">
          <p class="text-[11px] text-mut font-semibold">Erros</p>
          <p class="text-lg font-bold mt-0.5" style="color: var(--danger);">${engine.quiz.wrongCount}</p>
        </div>
        <div class="surface-subtle rounded-xl p-3 text-center">
          <p class="text-[11px] text-mut font-semibold">Não respondidas</p>
          <p class="text-lg font-bold text-main mt-0.5">${unanswered}</p>
        </div>
        <div class="surface-subtle rounded-xl p-3 text-center">
          <p class="text-[11px] text-mut font-semibold">Duração</p>
          <p class="text-lg font-bold text-main mt-0.5">${formatSeconds(elapsedSec)}</p>
        </div>
      `;
    }

    // Mapeia tópicos com erros ou não respondidos para releitura
    const topicMap = new Map();
    engine.quiz.answers.forEach(item => {
      if (!item.isCorrect) {
        const key = `${item.question._moduleId}_${item.question._topicIndex ?? 'mod'}`;
        if (!topicMap.has(key)) {
          topicMap.set(key, {
            moduleId: item.question._moduleId,
            topicIndex: item.question._topicIndex,
            label: getTopicLabel(item.question._moduleId, item.question._topicIndex),
            count: 0
          });
        }
        topicMap.get(key).count += 1;
      }
    });

    for (let i = answered; i < total; i++) {
      const q = engine.quiz.questions[i];
      const key = `${q._moduleId}_${q._topicIndex ?? 'mod'}`;
      if (!topicMap.has(key)) {
        topicMap.set(key, {
          moduleId: q._moduleId,
          topicIndex: q._topicIndex,
          label: getTopicLabel(q._moduleId, q._topicIndex),
          count: 0
        });
      }
      topicMap.get(key).count += 1;
    }

    if (reviewTopicsEl) {
      const suggestions = Array.from(topicMap.values()).sort((a, b) => b.count - a.count);
      if (suggestions.length === 0) {
        reviewTopicsEl.innerHTML = `
          <div class="p-4 rounded-xl" style="background: var(--accent-soft); border: 1px solid var(--accent-border);">
            <p class="text-xs sm:text-sm font-semibold" style="color: var(--accent);">
              Desempenho completo nesta bateria. Nenhum tópico pendente de releitura imediata.
            </p>
          </div>
        `;
      } else {
        reviewTopicsEl.innerHTML = `
          <div>
            <h4 class="text-sm font-bold text-main">Tópicos sugeridos para releitura</h4>
            <p class="text-xs text-sec mt-0.5">Clique em qualquer item para ir direto ao trecho da explicação.</p>
          </div>
          <div class="space-y-2">
            ${suggestions.map(item => `
              <div class="surface-subtle rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-xs sm:text-sm font-semibold text-main truncate">${esc(item.label)}</p>
                  <p class="text-[11px] text-mut">${item.count} questão(ões) errada(s) ou pendente(s) neste tema</p>
                </div>
                <button type="button" data-res-mod="${item.moduleId}" data-res-topic="${item.topicIndex ?? ''}"
                        class="btn-ghost px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer" style="color: var(--accent); border-color: var(--accent-border);">
                  Reler tópico
                </button>
              </div>
            `).join('')}
          </div>
        `;

        reviewTopicsEl.querySelectorAll('[data-res-mod]').forEach(btn => {
          btn.addEventListener('click', () => {
            const modId = Number(btn.getAttribute('data-res-mod'));
            const tAttr = btn.getAttribute('data-res-topic');
            const tIdx = tAttr === '' ? null : Number(tAttr);
            if (window.AppUI) window.AppUI.goToExplanationTopic(modId, tIdx);
          });
        });
      }
    }

    if (reviewListEl) {
      if (engine.quiz.answers.length === 0) {
        reviewListEl.innerHTML = '<p class="text-xs text-mut">Nenhuma questão foi respondida antes do encerramento.</p>';
      } else {
        reviewListEl.innerHTML = engine.quiz.answers.map((item, idx) => {
          const q = item.question;
          const correctText = (q.opcoes && q.opcoes[q.correta]) ? q.opcoes[q.correta] : '';
          const chosenText = (q.opcoes && q.opcoes[item.chosen]) ? q.opcoes[item.chosen] : '';
          return `
            <div class="surface-subtle rounded-xl p-4 space-y-2" style="border-left: 3px solid ${item.isCorrect ? 'var(--accent)' : 'var(--danger)'};">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-[11px] font-bold uppercase tracking-wider" style="color: ${item.isCorrect ? 'var(--accent)' : 'var(--danger)'};">
                  Questão ${idx + 1} • ${item.isCorrect ? 'Acertou' : 'Errou'}
                </span>
                <button type="button" data-rev-mod="${q._moduleId}" data-rev-topic="${q._topicIndex ?? ''}"
                        class="text-[11px] font-semibold hover:underline cursor-pointer" style="color: var(--info);">
                  Ir para explicação
                </button>
              </div>
              <p class="text-xs sm:text-sm font-semibold text-main">${esc(q.enunciado)}</p>
              ${!item.isCorrect ? `<p class="text-xs" style="color: var(--danger);">Sua resposta: ${esc(chosenText)}</p>` : ''}
              <p class="text-xs" style="color: var(--accent);">Resposta correta: ${esc(correctText)}</p>
              <p class="text-xs text-sec leading-relaxed">${esc(q.explicacao || '')}</p>
            </div>
          `;
        }).join('');

        reviewListEl.querySelectorAll('[data-rev-mod]').forEach(btn => {
          btn.addEventListener('click', () => {
            const modId = Number(btn.getAttribute('data-rev-mod'));
            const tAttr = btn.getAttribute('data-rev-topic');
            const tIdx = tAttr === '' ? null : Number(tAttr);
            if (window.AppUI) window.AppUI.goToExplanationTopic(modId, tIdx);
          });
        });
      }
    }

    showQuizScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // =========================================================================
  // EVENTOS ÚNICOS
  // =========================================================================
  function bindEngineEventsOnce() {
    if (engine.eventsBound) return;
    engine.eventsBound = true;

    // Flashcards
    document.getElementById('fc-module-filter')?.addEventListener('change', (e) => {
      engine.fc.moduleFilter = e.target.value || 'all';
      applyFlashcardFilter(false);
    });

    document.getElementById('btn-fc-shuffle')?.addEventListener('click', () => {
      applyFlashcardFilter(true);
    });

    const cardInner = document.getElementById('fc-card-inner');
    cardInner?.addEventListener('click', flipFlashcard);
    cardInner?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flipFlashcard();
      }
    });

    document.getElementById('btn-fc-flip')?.addEventListener('click', flipFlashcard);
    document.getElementById('btn-fc-prev')?.addEventListener('click', () => stepFlashcard(-1));
    document.getElementById('btn-fc-next')?.addEventListener('click', () => stepFlashcard(1));

    document.getElementById('btn-fc-consult')?.addEventListener('click', () => {
      const card = engine.fc.deck[engine.fc.index];
      if (!card || !window.AppUI) return;
      window.AppUI.openTheoryModal(card.moduleId, card.topicIndex);
    });

    // Quiz Setup
    document.querySelectorAll('[data-quiz-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        engine.quiz.mode = btn.getAttribute('data-quiz-mode') || 'livre';
        updateQuizModeUI();
      });
    });

    document.getElementById('quiz-seconds-per-q')?.addEventListener('change', (e) => {
      engine.quiz.secondsPerQ = Number(e.target.value || 45);
      updateQuizAvailableInfo();
    });

    document.getElementById('quiz-lives-count')?.addEventListener('change', (e) => {
      engine.quiz.initialLives = Number(e.target.value || 3);
      updateQuizAvailableInfo();
    });

    document.getElementById('quiz-module-filter')?.addEventListener('change', (e) => {
      engine.quiz.moduleFilter = e.target.value || 'all';
      updateQuizAvailableInfo();
    });

    document.getElementById('quiz-qty-select')?.addEventListener('change', (e) => {
      engine.quiz.qty = e.target.value || '10';
      updateQuizAvailableInfo();
    });

    document.getElementById('btn-quiz-start')?.addEventListener('click', startQuiz);

    // Quiz Execução
    document.getElementById('btn-quiz-confirm')?.addEventListener('click', confirmCurrentAnswer);
    document.getElementById('btn-quiz-next')?.addEventListener('click', advanceQuiz);

    document.getElementById('btn-quiz-consult')?.addEventListener('click', () => {
      const q = engine.quiz.questions[engine.quiz.index];
      if (!q || !window.AppUI) return;
      window.AppUI.openTheoryModal(q._moduleId, q._topicIndex);
    });

    document.getElementById('btn-quiz-quit')?.addEventListener('click', () => {
      stopActiveTimer();
      if (engine.quiz.answers.length > 0) {
        finishQuiz('Encerrada manualmente');
      } else {
        engine.quiz.active = false;
        showQuizScreen('setup');
      }
    });

    // Quiz Resultado
    document.getElementById('btn-quiz-restart')?.addEventListener('click', () => {
      stopActiveTimer();
      engine.quiz.active = false;
      showQuizScreen('setup');
      updateQuizAvailableInfo();
    });

    document.getElementById('btn-quiz-go-explanations')?.addEventListener('click', () => {
      if (window.AppUI) window.AppUI.switchCourseTab('explanations');
    });
  }

  // =========================================================================
  // API PÚBLICA CHAMADA PELO app.js AO ABRIR UMA DISCIPLINA
  // =========================================================================
  function initCourse(course, modules, questions) {
    bindEngineEventsOnce();
    stopActiveTimer();

    engine.course = course;
    engine.modules = Array.isArray(modules) ? modules : [];
    engine.questions = (Array.isArray(questions) ? questions : []).map(q => {
      const modId = extractModuleId(q.modulo);
      const topicIdx = findBestTopicIndex(modId, `${q.enunciado} ${q.explicacao || ''}`);
      return {
        ...q,
        _moduleId: modId,
        _topicIndex: topicIdx
      };
    });

    // Inicializa Flashcards
    buildFlashcardsPool();
    populateFlashcardModuleSelect();
    applyFlashcardFilter(false);

    // Inicializa Quiz Setup
    engine.quiz.active = false;
    engine.quiz.mode = 'livre';
    engine.quiz.qty = '10';
    const qtySel = document.getElementById('quiz-qty-select');
    if (qtySel) qtySel.value = '10';
    populateQuizModuleSelect();
    updateQuizModeUI();
    showQuizScreen('setup');
  }

  window.StudyEngines = {
    initCourse,
    stopActiveTimer,
    pauseTimer,
    resumeTimer
  };
})();
