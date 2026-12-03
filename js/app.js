// =========================================================================
// js/app.js — Controlador de Views, Carregamento de Cursos, Mapa Mental e Teoria
// =========================================================================

(function() {
  const EXAM_DATE_ISO = '2026-12-07';
  const EXAM_DATE_LABEL = '07/12/2026';

  const appState = {
    initialized: false,
    homeSearch: '',
    homeCategory: 'Todas',
    homeTag: 'Todas',
    currentCourse: null,
    currentModules: [],
    currentQuestions: [],
    activeTab: 'mindmap',
    expSearch: '',
    expModuleFilter: 'all',
    modalTarget: { moduleId: null, topicIndex: null },
    loadToken: 0
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Sanitiza HTML básico das explicações e converte resíduos de LaTeX simples
  function formatExplanationHtml(raw) {
    if (!raw) return '';
    let text = String(raw)
      .replace(/\$Na\^\+\$/g, 'Na<sup>+</sup>')
      .replace(/\$Ca\^\{2\+\}\$/g, 'Ca<sup>2+</sup>')
      .replace(/\$Cl\^-\$/g, 'Cl<sup>-</sup>')
      .replace(/\$t_\{1\/2\}\$/g, 't<sub>1/2</sub>');

    const tpl = document.createElement('template');
    tpl.innerHTML = text;
    const allowedTags = new Set(['STRONG', 'B', 'EM', 'I', 'BR', 'SUP', 'SUB', 'P', 'UL', 'OL', 'LI', 'SPAN']);

    function cleanNode(node) {
      Array.from(node.childNodes).forEach(child => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          if (!allowedTags.has(child.tagName)) {
            const replacement = document.createTextNode(child.textContent || '');
            child.replaceWith(replacement);
          } else {
            Array.from(child.attributes).forEach(attr => child.removeAttribute(attr.name));
            cleanNode(child);
          }
        }
      });
    }

    cleanNode(tpl.content);
    return tpl.innerHTML;
  }

  function isSafeExternalUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (e) {
      return false;
    }
  }

  function normalizeText(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  // =========================================================================
  // CONTAGEM REGRESSIVA DA PROVA
  // =========================================================================
  function renderExamBadge() {
    const labelEl = document.getElementById('home-exam-text');
    if (!labelEl) return;

    const [y, m, d] = EXAM_DATE_ISO.split('-').map(Number);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const exam = new Date(y, m - 1, d);
    const diff = Math.round((exam - today) / (1000 * 60 * 60 * 24));

    if (diff > 1) {
      labelEl.textContent = `Prova em ${EXAM_DATE_LABEL} (${diff} dias restantes)`;
    } else if (diff === 1) {
      labelEl.textContent = `Prova amanhã (${EXAM_DATE_LABEL})`;
    } else if (diff === 0) {
      labelEl.textContent = `Dia da prova (${EXAM_DATE_LABEL})`;
    } else {
      labelEl.textContent = `Base de revisão (${EXAM_DATE_LABEL})`;
    }
  }

  // =========================================================================
  // HOME: CATEGORIAS, BUSCA E GRADE DE CURSOS
  // =========================================================================
  function renderHomeTags() {
    const host = document.getElementById('home-tag-filters');
    if (!host) return;

    const tags = ['Todas', ...new Set((window.STUDY_CATALOG || []).map(c => c.tag).filter(Boolean))];
    host.innerHTML = tags.map(tag => {
      const active = appState.homeTag === tag;
      return `
        <button type="button" data-home-tag="${escapeHtml(tag)}"
                class="tab-btn ${active ? 'active' : ''} px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer">
          ${escapeHtml(tag)}
        </button>
      `;
    }).join('');

    host.querySelectorAll('[data-home-tag]').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.homeTag = btn.getAttribute('data-home-tag') || 'Todas';
        renderHomeTags();
        renderCoursesGrid();
      });
    });
  }

  function renderHomeCategories() {
    const host = document.getElementById('home-category-filters');
    if (!host) return;

    const categories = ['Todas', ...new Set((window.STUDY_CATALOG || []).map(c => c.category))];
    host.innerHTML = categories.map(cat => {
      const active = appState.homeCategory === cat;
      return `
        <button type="button" data-home-cat="${escapeHtml(cat)}"
                class="tab-btn ${active ? 'active' : ''} px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer">
          ${escapeHtml(cat)}
        </button>
      `;
    }).join('');

    host.querySelectorAll('[data-home-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.homeCategory = btn.getAttribute('data-home-cat') || 'Todas';
        renderHomeCategories();
        renderCoursesGrid();
      });
    });
  }

  function renderCoursesGrid() {
    const grid = document.getElementById('courses-grid');
    if (!grid) return;

    const query = normalizeText(appState.homeSearch.trim());
    const filtered = (window.STUDY_CATALOG || []).filter(course => {
      const matchesTag = appState.homeTag === 'Todas' || course.tag === appState.homeTag;
      if (!matchesTag) return false;
      const matchesCat = appState.homeCategory === 'Todas' || course.category === appState.homeCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      const hay = normalizeText(`${course.title} ${course.category} ${course.tag || ''} ${course.summary}`);
      return hay.includes(query);
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full surface-card rounded-2xl p-8 text-center space-y-2">
          <p class="text-sm font-semibold text-main">Nenhuma disciplina encontrada para esse filtro.</p>
          <p class="text-xs text-sec">Limpe a busca ou selecione a categoria "Todas".</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(course => {
      const iconSvg = (window.COURSE_ICONS && window.COURSE_ICONS[course.icon]) || window.COURSE_ICONS.book;
      return `
        <article data-open-course="${escapeHtml(course.id)}" role="button" tabindex="0"
                 class="course-card surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 cursor-pointer">
          <div class="space-y-3">
            <div class="flex items-start justify-between gap-3">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                   style="background: var(--accent-soft); border: 1px solid var(--accent-border); color: var(--accent);">
                ${iconSvg}
              </div>
              <div class="flex flex-wrap items-center justify-end gap-1.5">
                ${course.tag ? `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap" style="background: rgba(245, 158, 11, 0.12); border-color: rgba(245, 158, 11, 0.35); color: var(--warn);">${escapeHtml(course.tag)}</span>` : ''}
                <span class="text-[11px] font-semibold px-2.5 py-1 rounded-lg surface-subtle text-sec whitespace-nowrap">
                  ${escapeHtml(course.category)}
                </span>
              </div>
            </div>
            <div>
              <h2 class="text-base font-bold text-main leading-snug">${escapeHtml(course.title)}</h2>
              <p class="text-xs text-sec mt-1.5 leading-relaxed line-clamp-3">${escapeHtml(course.summary)}</p>
            </div>
          </div>

          <div class="pt-3 border-t flex items-center justify-between text-xs" style="border-color: var(--border-color);">
            <span class="text-mut font-medium">${course.modulesCount} módulos</span>
            <span class="font-semibold flex items-center gap-1" style="color: var(--accent);">
              Abrir disciplina
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
              </svg>
            </span>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-open-course]').forEach(card => {
      const courseId = card.getAttribute('data-open-course');
      card.addEventListener('click', () => openCourse(courseId));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCourse(courseId);
        }
      });
    });
  }

  // =========================================================================
  // CARREGAMENTO DINÂMICO ISOLADO DOS ARQUIVOS DE CURSO
  // =========================================================================
  function loadExternalScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.dataset.dynamicCourse = 'true';
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Não foi possível carregar o arquivo: ${src}`));
      document.body.appendChild(script);
    });
  }

  function clearPreviousCourseScripts() {
    document.querySelectorAll('script[data-dynamic-course="true"]').forEach(s => s.remove());
    window.DT_MODULES = [];
    window.QUESTIONS_DB = [];
  }

  // =========================================================================
  // NAVEGAÇÃO ENTRE HOME E WORKSPACE DO CURSO
  // =========================================================================
  function showHomeView(updateHash = true) {
    if (window.StudyEngines && typeof window.StudyEngines.stopActiveTimer === 'function') {
      window.StudyEngines.stopActiveTimer();
    }
    closeTheoryModal(false);

    appState.currentCourse = null;
    document.getElementById('view-course')?.classList.add('hidden');
    document.getElementById('view-home')?.classList.remove('hidden');
    document.getElementById('btn-back-home')?.classList.add('hidden');

    const ctxLabel = document.getElementById('header-context-label');
    if (ctxLabel) ctxLabel.textContent = 'Central de Disciplinas';

    if (updateHash && window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function openCourse(courseId, initialTab = 'mindmap') {
    const course = (window.STUDY_CATALOG || []).find(c => c.id === courseId);
    if (!course) {
      showHomeView(true);
      return;
    }

    if (window.StudyEngines && typeof window.StudyEngines.stopActiveTimer === 'function') {
      window.StudyEngines.stopActiveTimer();
    }
    closeTheoryModal(false);

    const token = ++appState.loadToken;
    appState.currentCourse = course;
    appState.expSearch = '';
    appState.expModuleFilter = 'all';

    const expSearchInput = document.getElementById('exp-search-input');
    if (expSearchInput) expSearchInput.value = '';

    document.getElementById('view-home')?.classList.add('hidden');
    document.getElementById('view-course')?.classList.remove('hidden');
    document.getElementById('btn-back-home')?.classList.remove('hidden');

    const ctxLabel = document.getElementById('header-context-label');
    if (ctxLabel) ctxLabel.textContent = course.title;

    // Cabeçalho da disciplina
    const iconBox = document.getElementById('course-icon-box');
    if (iconBox) {
      iconBox.innerHTML = (window.COURSE_ICONS && window.COURSE_ICONS[course.icon]) || window.COURSE_ICONS.book;
    }
    const catLabel = document.getElementById('course-category-label');
    if (catLabel) catLabel.textContent = course.category;
    const tagBadge = document.getElementById('course-tag-badge');
    if (tagBadge) {
      if (course.tag) {
        tagBadge.textContent = course.tag;
        tagBadge.classList.remove('hidden');
      } else {
        tagBadge.classList.add('hidden');
      }
    }
    const titleEl = document.getElementById('course-title');
    if (titleEl) titleEl.textContent = course.title;
    const summaryEl = document.getElementById('course-summary');
    if (summaryEl) summaryEl.textContent = course.summary;

    const metaBadges = document.getElementById('course-meta-badges');
    if (metaBadges) metaBadges.innerHTML = '';

    // Estado de carregamento
    document.querySelectorAll('.course-tab-panel').forEach(p => p.classList.add('hidden'));
    document.getElementById('course-error')?.classList.add('hidden');
    document.getElementById('course-loading')?.classList.remove('hidden');

    const targetHash = `#curso=${encodeURIComponent(course.id)}`;
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash);
    }

    try {
      clearPreviousCourseScripts();
      await loadExternalScript(course.dtPath);
      await loadExternalScript(course.qPath);

      if (token !== appState.loadToken) return;

      const modules = Array.isArray(window.DT_MODULES) ? window.DT_MODULES : [];
      const questions = Array.isArray(window.QUESTIONS_DB) ? window.QUESTIONS_DB : [];

      if (modules.length === 0) {
        throw new Error('A base teórica desta disciplina está vazia ou mal formatada.');
      }

      appState.currentModules = modules;
      appState.currentQuestions = questions;

      const totalTopics = modules.reduce((acc, m) => acc + (Array.isArray(m.topicos) ? m.topicos.length : 0), 0);
      const totalCards = modules.reduce((acc, m) => acc + (Array.isArray(m.flashcards) ? m.flashcards.length : 0), 0);

      if (metaBadges) {
        metaBadges.innerHTML = `
          <span class="text-[11px] font-semibold px-2.5 py-1 rounded-lg surface-subtle text-sec">${modules.length} módulos</span>
          <span class="text-[11px] font-semibold px-2.5 py-1 rounded-lg surface-subtle text-sec">${totalTopics} tópicos</span>
          <span class="text-[11px] font-semibold px-2.5 py-1 rounded-lg surface-subtle text-sec">${totalCards} flashcards</span>
          <span class="text-[11px] font-semibold px-2.5 py-1 rounded-lg surface-subtle text-sec">${questions.length} questões</span>
        `;
      }

      renderMindmap();
      renderExplanationModulePills();
      renderExplanations();
      renderReferences();

      if (window.StudyEngines && typeof window.StudyEngines.initCourse === 'function') {
        window.StudyEngines.initCourse(course, modules, questions);
      }

      document.getElementById('course-loading')?.classList.add('hidden');
      switchCourseTab(initialTab);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (err) {
      if (token !== appState.loadToken) return;
      document.getElementById('course-loading')?.classList.add('hidden');
      const errBox = document.getElementById('course-error');
      const errMsg = document.getElementById('course-error-msg');
      if (errMsg) errMsg.textContent = err.message || 'Falha ao carregar os arquivos do curso.';
      if (errBox) errBox.classList.remove('hidden');
    }
  }

  function switchCourseTab(tabName) {
    const validTabs = ['mindmap', 'flashcards', 'quiz', 'explanations'];
    const target = validTabs.includes(tabName) ? tabName : 'mindmap';

    if (appState.activeTab === 'quiz' && target !== 'quiz') {
      if (window.StudyEngines && typeof window.StudyEngines.pauseTimer === 'function') {
        window.StudyEngines.pauseTimer();
      }
    } else if (target === 'quiz' && appState.activeTab !== 'quiz') {
      if (window.StudyEngines && typeof window.StudyEngines.resumeTimer === 'function') {
        window.StudyEngines.resumeTimer();
      }
    }

    appState.activeTab = target;

    document.querySelectorAll('[data-course-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-course-tab') === target);
    });

    document.querySelectorAll('.course-tab-panel').forEach(panel => {
      panel.classList.toggle('hidden', panel.id !== `tab-${target}`);
    });
  }

  // =========================================================================
  // ABA 1: MAPA MENTAL (PROGRESSÃO CONCEITUAL)
  // =========================================================================
  function renderMindmap() {
    const container = document.getElementById('mindmap-container');
    if (!container) return;

    const modules = appState.currentModules;
    const links = appState.currentCourse?.mindmapLinks || [];

    container.innerHTML = modules.map((mod, mIdx) => {
      const topicsHtml = (mod.topicos || []).map((topic, tIdx) => `
        <button type="button" data-mm-mod="${mod.id}" data-mm-topic="${tIdx}"
                class="text-left p-3.5 rounded-xl surface-subtle hover:border-emerald-400/50 transition flex flex-col justify-between gap-2 cursor-pointer">
          <div class="flex items-start justify-between gap-2">
            <span class="text-xs sm:text-sm font-bold text-main leading-snug">${escapeHtml(topic.subtopico)}</span>
            <svg class="w-3.5 h-3.5 shrink-0 mt-0.5 text-mut" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
            </svg>
          </div>
          <p class="text-[11px] sm:text-xs text-sec leading-relaxed">${escapeHtml(topic.resumo || '')}</p>
        </button>
      `).join('');

      const bridgeText = links[mIdx];
      const connectorHtml = (mIdx < modules.length - 1) ? `
        <div class="mindmap-connector">
          <span class="mindmap-bridge">
            ${escapeHtml(bridgeText || `Progressão para o Módulo ${modules[mIdx + 1].id}: ${modules[mIdx + 1].titulo}`)}
          </span>
        </div>
      ` : '';

      return `
        <div class="surface-card rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0"
                    style="background: var(--accent-soft); color: var(--accent); border: 1px solid var(--accent-border);">
                ${escapeHtml(mod.modulo || `Módulo ${mod.id}`)}
              </span>
              <h3 class="text-sm sm:text-base font-bold text-main leading-snug">${escapeHtml(mod.titulo)}</h3>
            </div>
            <button type="button" data-mm-mod-all="${mod.id}" class="text-xs font-semibold hover:underline cursor-pointer shrink-0" style="color: var(--accent);">
              Ler módulo completo
            </button>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${topicsHtml}
          </div>
        </div>
        ${connectorHtml}
      `;
    }).join('');

    container.querySelectorAll('[data-mm-mod]').forEach(btn => {
      btn.addEventListener('click', () => {
        const modId = Number(btn.getAttribute('data-mm-mod'));
        const tIdx = Number(btn.getAttribute('data-mm-topic'));
        goToExplanationTopic(modId, tIdx);
      });
    });

    container.querySelectorAll('[data-mm-mod-all]').forEach(btn => {
      btn.addEventListener('click', () => {
        const modId = Number(btn.getAttribute('data-mm-mod-all'));
        goToExplanationTopic(modId, null);
      });
    });
  }

  // =========================================================================
  // ABA 4: EXPLICAÇÕES COMPLETAS E REFERÊNCIAS
  // =========================================================================
  function renderExplanationModulePills() {
    const host = document.getElementById('exp-module-pills');
    if (!host) return;

    const pills = [
      { id: 'all', label: 'Todos os módulos' },
      ...appState.currentModules.map(m => ({ id: String(m.id), label: m.modulo || `Módulo ${m.id}` }))
    ];

    host.innerHTML = pills.map(p => {
      const active = appState.expModuleFilter === p.id;
      return `
        <button type="button" data-exp-mod="${escapeHtml(p.id)}"
                class="tab-btn ${active ? 'active' : ''} px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer">
          ${escapeHtml(p.label)}
        </button>
      `;
    }).join('');

    host.querySelectorAll('[data-exp-mod]').forEach(btn => {
      btn.addEventListener('click', () => {
        appState.expModuleFilter = btn.getAttribute('data-exp-mod') || 'all';
        renderExplanationModulePills();
        renderExplanations();
      });
    });
  }

  function renderTopicCardHtml(mod, topic, tIdx) {
    const cardId = `exp-topic-${mod.id}-${tIdx}`;
    const pointsHtml = Array.isArray(topic.pontosChave) && topic.pontosChave.length > 0 ? `
      <div class="space-y-1.5 pt-2">
        <p class="text-[11px] font-bold uppercase tracking-wider text-main">Pontos-chave</p>
        <ul class="space-y-1.5 text-xs sm:text-sm text-sec list-disc pl-5">
          ${topic.pontosChave.map(pt => `<li>${escapeHtml(pt)}</li>`).join('')}
        </ul>
      </div>
    ` : '';

    const exampleHtml = topic.exemplo ? `
      <div class="p-3.5 rounded-xl text-xs sm:text-sm space-y-1" style="background: var(--info-soft); border: 1px solid var(--border-color);">
        <p class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--info);">Exemplo aplicado</p>
        <p class="text-main leading-relaxed">${escapeHtml(topic.exemplo)}</p>
      </div>
    ` : '';

    const alertHtml = topic.alerta ? `
      <div class="p-3.5 rounded-xl text-xs sm:text-sm space-y-1" style="background: var(--warn-soft); border: 1px solid var(--border-color);">
        <p class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--warn);">Ponto de atenção para prova</p>
        <p class="text-main leading-relaxed">${escapeHtml(topic.alerta)}</p>
      </div>
    ` : '';

    return `
      <article id="${cardId}" class="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div class="space-y-1.5 pb-3 border-b" style="border-color: var(--border-color);">
          <span class="text-[11px] font-semibold text-mut">${escapeHtml(mod.modulo || `Módulo ${mod.id}`)} • ${escapeHtml(mod.titulo)}</span>
          <h4 class="text-base sm:text-lg font-bold text-main leading-snug">${escapeHtml(topic.subtopico)}</h4>
          ${topic.resumo ? `<p class="text-xs sm:text-sm font-medium" style="color: var(--accent);">${escapeHtml(topic.resumo)}</p>` : ''}
        </div>
        <div class="prose-content text-sm text-sec leading-relaxed">
          ${formatExplanationHtml(topic.explicacao)}
        </div>
        ${pointsHtml}
        ${exampleHtml}
        ${alertHtml}
      </article>
    `;
  }

  function renderExplanations() {
    const container = document.getElementById('explanations-container');
    if (!container) return;

    const query = normalizeText(appState.expSearch.trim());
    const blocks = [];

    appState.currentModules.forEach(mod => {
      if (appState.expModuleFilter !== 'all' && String(mod.id) !== appState.expModuleFilter) {
        return;
      }

      const matchingTopics = [];
      (mod.topicos || []).forEach((topic, tIdx) => {
        if (!query) {
          matchingTopics.push({ topic, tIdx });
          return;
        }
        const hay = normalizeText([
          mod.titulo,
          topic.subtopico,
          topic.resumo,
          topic.explicacao,
          ...(topic.pontosChave || []),
          topic.exemplo,
          topic.alerta
        ].join(' '));
        if (hay.includes(query)) {
          matchingTopics.push({ topic, tIdx });
        }
      });

      if (matchingTopics.length > 0) {
        blocks.push(`
          <section id="exp-module-${mod.id}" class="space-y-4">
            <div class="flex items-center gap-2.5 pt-2">
              <span class="text-xs font-bold px-2.5 py-1 rounded-lg" style="background: var(--accent-soft); color: var(--accent); border: 1px solid var(--accent-border);">
                ${escapeHtml(mod.modulo || `Módulo ${mod.id}`)}
              </span>
              <h3 class="text-base sm:text-lg font-bold text-main">${escapeHtml(mod.titulo)}</h3>
            </div>
            <div class="space-y-4">
              ${matchingTopics.map(item => renderTopicCardHtml(mod, item.topic, item.tIdx)).join('')}
            </div>
          </section>
        `);
      }
    });

    if (blocks.length === 0) {
      container.innerHTML = `
        <div class="surface-card rounded-2xl p-8 text-center space-y-2">
          <p class="text-sm font-semibold text-main">Nenhum trecho encontrado para essa busca.</p>
          <p class="text-xs text-sec">Tente outro termo ou redefina o filtro de módulo.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = blocks.join('');
  }

  function renderReferences() {
    const list = document.getElementById('references-container');
    if (!list) return;

    const refs = appState.currentCourse?.references || [];
    if (refs.length === 0) {
      list.innerHTML = '<li class="text-mut">Nenhuma referência cadastrada para esta disciplina.</li>';
      return;
    }

    list.innerHTML = refs.map(ref => {
      if (isSafeExternalUrl(ref.url)) {
        return `
          <li class="flex items-start gap-2">
            <span class="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style="background: var(--accent);"></span>
            <a href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer"
               class="hover:underline break-words" style="color: var(--info);">
              ${escapeHtml(ref.label)}
            </a>
          </li>
        `;
      }
      return `
        <li class="flex items-start gap-2">
          <span class="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style="background: var(--text-muted);"></span>
          <span>${escapeHtml(ref.label)}</span>
        </li>
      `;
    }).join('');
  }

  function goToExplanationTopic(moduleId, topicIndex = null) {
    closeTheoryModal(false);

    if (appState.expSearch !== '' || appState.expModuleFilter !== 'all') {
      appState.expSearch = '';
      appState.expModuleFilter = 'all';
      const input = document.getElementById('exp-search-input');
      if (input) input.value = '';
      renderExplanationModulePills();
      renderExplanations();
    }

    switchCourseTab('explanations');

    requestAnimationFrame(() => {
      const targetId = topicIndex !== null ? `exp-topic-${moduleId}-${topicIndex}` : `exp-module-${moduleId}`;
      const el = document.getElementById(targetId) || document.getElementById(`exp-module-${moduleId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.remove('topic-highlight');
        void el.offsetWidth;
        el.classList.add('topic-highlight');
      }
    });
  }

  // =========================================================================
  // MODAL DE CONSULTA RÁPIDA (SEM PERDER ESTADO DOS FLASHCARDS / QUIZ)
  // =========================================================================
  function openTheoryModal(moduleId, topicIndex = null) {
    const mod = appState.currentModules.find(m => Number(m.id) === Number(moduleId)) || appState.currentModules[0];
    if (!mod) return;

    if (window.StudyEngines && typeof window.StudyEngines.pauseTimer === 'function') {
      window.StudyEngines.pauseTimer();
    }

    appState.modalTarget = { moduleId: mod.id, topicIndex };

    const modal = document.getElementById('theory-modal');
    const titleEl = document.getElementById('theory-modal-title');
    const bodyEl = document.getElementById('theory-modal-body');
    if (!modal || !titleEl || !bodyEl) return;

    const topics = mod.topicos || [];
    if (topicIndex !== null && topics[topicIndex]) {
      const t = topics[topicIndex];
      titleEl.textContent = `${mod.modulo || `Módulo ${mod.id}`} — ${t.subtopico}`;
      bodyEl.innerHTML = renderTopicCardHtml(mod, t, topicIndex);
    } else {
      titleEl.textContent = `${mod.modulo || `Módulo ${mod.id}`} — ${mod.titulo}`;
      bodyEl.innerHTML = topics.map((t, idx) => renderTopicCardHtml(mod, t, idx)).join('');
    }

    bodyEl.scrollTop = 0;
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeTheoryModal(shouldResumeTimer = true) {
    const modal = document.getElementById('theory-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    document.body.style.overflow = '';

    if (shouldResumeTimer && appState.activeTab === 'quiz') {
      if (window.StudyEngines && typeof window.StudyEngines.resumeTimer === 'function') {
        window.StudyEngines.resumeTimer();
      }
    }
  }

  // =========================================================================
  // INICIALIZAÇÃO E EVENTOS GLOBAIS
  // =========================================================================
  function bindGlobalEvents() {
    document.getElementById('btn-back-home')?.addEventListener('click', () => showHomeView(true));
    document.getElementById('btn-brand-home')?.addEventListener('click', () => showHomeView(true));

    document.getElementById('home-search-input')?.addEventListener('input', (e) => {
      appState.homeSearch = e.target.value || '';
      renderCoursesGrid();
    });

    document.getElementById('exp-search-input')?.addEventListener('input', (e) => {
      appState.expSearch = e.target.value || '';
      renderExplanations();
    });

    document.querySelectorAll('[data-course-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchCourseTab(btn.getAttribute('data-course-tab')));
    });

    document.getElementById('btn-mindmap-open-exp')?.addEventListener('click', () => {
      switchCourseTab('explanations');
    });

    document.getElementById('btn-course-retry')?.addEventListener('click', () => {
      if (appState.currentCourse) openCourse(appState.currentCourse.id, appState.activeTab);
    });

    document.getElementById('btn-theory-close')?.addEventListener('click', () => closeTheoryModal(true));
    document.getElementById('btn-theory-done')?.addEventListener('click', () => closeTheoryModal(true));
    document.getElementById('btn-theory-open-tab')?.addEventListener('click', () => {
      goToExplanationTopic(appState.modalTarget.moduleId, appState.modalTarget.topicIndex);
    });

    const modal = document.getElementById('theory-modal');
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeTheoryModal(true);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeTheoryModal(true);
    });
  }

  function handleInitialHashRoute() {
    const match = window.location.hash.match(/^#curso=([a-z0-9_]+)$/i);
    if (match && match[1]) {
      const exists = (window.STUDY_CATALOG || []).some(c => c.id === match[1]);
      if (exists) {
        openCourse(match[1]);
        return;
      }
    }
    showHomeView(false);
  }

  window.AppUI = {
    escapeHtml,
    openCourse,
    showHomeView,
    switchCourseTab,
    openTheoryModal,
    closeTheoryModal,
    goToExplanationTopic
  };

  window.onAuthReady = function() {
    document.getElementById('auth-loading')?.classList.add('hidden');
    document.getElementById('app-shell')?.classList.remove('hidden');

    if (appState.initialized) return;
    appState.initialized = true;

    renderExamBadge();
    renderHomeTags();
    renderHomeCategories();
    renderCoursesGrid();
    bindGlobalEvents();
    handleInitialHashRoute();
  };
})();
