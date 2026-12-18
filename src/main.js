import {
  DEFAULT_SERVER_URL,
  readSavedServerUrl,
  saveServerUrl,
  quizApi,
} from "./api.js";
import "./style.css";

const root = document.querySelector("#app");

const state = {
  serverUrl: readSavedServerUrl(),
  connected: false,
  connecting: false,
  quizzes: [],
  view: "home",
  draft: null,
  activeQuiz: null,
  result: null,
  notice: "",
  noticeType: "error",
};

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}

function icon(name) {
  const paths = {
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20"/>',
    edit: '<path d="M12 20h9"/><path d="m16.5 3.5 4 4L8 20l-5 1 1-5Z"/>',
    play: '<path d="m8 5 12 7-12 7z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>',
    refresh: '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/>',
    arrow: '<path d="M19 12H5m7 7-7-7 7-7"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ""}</svg>`;
}

function showNotice(message, type = "error") {
  state.notice = message;
  state.noticeType = type;
  render();
}

function blankQuestion() {
  return {
    text: "",
    options: ["", "", "", ""],
    correct_option_index: 0,
  };
}

function statusMarkup() {
  if (state.connecting) {
    return '<span class="status-pill status-pending"><i></i> Подключение…</span>';
  }
  if (state.connected) {
    return '<span class="status-pill status-online"><i></i> Сервер подключён</span>';
  }
  return '<span class="status-pill status-offline"><i></i> Нет подключения</span>';
}

function headerMarkup() {
  return `
    <header class="topbar">
      <a class="brand" href="#" data-action="home" aria-label="Quiz Studio — главная">
        <span class="brand-mark">${icon("spark")}</span>
        <span>quiz<span class="brand-light">studio</span></span>
      </a>
      <form class="connection" id="connection-form">
        <span class="connection-icon">${icon("server")}</span>
        <input id="server-url" type="url" aria-label="Адрес сервера"
          value="${escapeHtml(state.serverUrl || DEFAULT_SERVER_URL)}"
          placeholder="http://localhost:8000" required />
        <button class="button button-dark button-small" type="submit"
          ${state.connecting ? "disabled" : ""}>
          ${state.connecting ? "Подключение…" : "Подключить"}
        </button>
      </form>
      <div class="topbar-status">${statusMarkup()}</div>
    </header>`;
}

function noticeMarkup() {
  return state.notice
    ? `<div class="notice notice-${state.noticeType}" role="status">${escapeHtml(state.notice)}</div>`
    : "";
}

function quizCard(quiz) {
  return `
    <article class="quiz-card">
      <div class="quiz-card-top">
        <span class="quiz-icon">${icon("book")}</span>
        <span class="question-count">${Number(quiz.question_count) || 0} вопросов</span>
      </div>
      <h3>${escapeHtml(quiz.title)}</h3>
      <p>${escapeHtml(quiz.description || "Без описания")}</p>
      <div class="quiz-card-actions">
        <button class="button button-primary" data-action="take" data-id="${quiz.id}">
          ${icon("play")} Пройти
        </button>
        <button class="icon-button" title="Редактировать" aria-label="Редактировать"
          data-action="edit" data-id="${quiz.id}">${icon("edit")}</button>
        <button class="icon-button icon-button-danger" title="Удалить" aria-label="Удалить"
          data-action="delete" data-id="${quiz.id}">${icon("trash")}</button>
      </div>
    </article>`;
}

function homeMarkup() {
  const cards = state.quizzes.length
    ? `<div class="quiz-grid">${state.quizzes.map(quizCard).join("")}</div>`
    : `<div class="empty-state">
         <div class="empty-icon">${icon("book")}</div>
         <h3>${state.connected ? "Пока нет викторин" : "Подключи свой сервер"}</h3>
         <p>${state.connected
           ? "Создай первую викторину — это займёт всего пару минут."
           : "Введи адрес запущенного сервера выше и нажми «Подключить». Например, http://localhost:8000."}</p>
         ${state.connected
           ? `<button class="button button-primary" data-action="new">${icon("plus")} Создать викторину</button>`
           : `<span class="empty-hint">Адрес можно изменить в любой момент — он сохранится в браузере.</span>`}
       </div>`;

  return `
    <main class="page">
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow">${icon("spark")} ТВОЯ ПЛАТФОРМА ЗНАНИЙ</span>
          <h1>Викторины,<br /><em>которые хочется</em> пройти.</h1>
          <p>Создавай свои вопросы, делись знаниями и проверяй себя. Всё просто и в одном месте.</p>
          <button class="button button-white" data-action="new" ${!state.connected ? "disabled" : ""}>
            ${icon("plus")} Создать викторину
          </button>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="art-orbit orbit-one"></div>
          <div class="art-orbit orbit-two"></div>
          <div class="art-card art-card-back"><span>✦</span><b>IDEAS</b></div>
          <div class="art-card art-card-front">
            <span class="art-check">${icon("check")}</span>
            <small>ТВОЙ РЕЗУЛЬТАТ</small>
            <strong>100%</strong>
            <div class="art-progress"><i></i></div>
            <span class="art-caption">Отличная работа!</span>
          </div>
          <span class="art-star star-one">✳</span>
          <span class="art-star star-two">✦</span>
        </div>
      </section>

      <section class="library-section">
        <div class="section-heading">
          <div>
            <span class="eyebrow eyebrow-dark">БИБЛИОТЕКА</span>
            <h2>Твои викторины</h2>
          </div>
          <span class="library-count">${state.connected ? `${state.quizzes.length} всего` : "Ожидание сервера"}</span>
        </div>
        ${noticeMarkup()}
        ${cards}
      </section>
      <footer class="footer"><span>quiz<span class="brand-light">studio</span></span><span>Создавай. Играй. Узнавай.</span></footer>
    </main>`;
}

function questionEditorMarkup(question, index, total) {
  const options = Array.from({ length: 6 }, (_, optionIndex) => {
    const value = question.options?.[optionIndex] || "";
    const checked = Number(question.correct_option_index) === optionIndex;
    return `
      <div class="option-row">
        <label class="correct-choice" title="Отметить правильный ответ">
          <input type="radio" name="correct-${index}" value="${optionIndex}" ${checked ? "checked" : ""} />
          <span></span>
        </label>
        <input class="text-input option-input" data-option-text="${optionIndex}"
          value="${escapeHtml(value)}" placeholder="Вариант ${optionIndex + 1}" />
      </div>`;
  }).join("");

  return `
    <section class="question-editor">
      <div class="question-editor-heading">
        <span class="question-number">ВОПРОС ${index + 1}</span>
        ${total > 1 ? `<button type="button" class="text-button text-danger" data-action="remove-question" data-index="${index}">Удалить</button>` : ""}
      </div>
      <label class="field-label">Текст вопроса
        <input class="text-input" data-question-text value="${escapeHtml(question.text || "")}"
          placeholder="Например: Какая планета ближе всего к Солнцу?" required maxlength="500" />
      </label>
      <div class="options-heading"><span>Варианты ответа</span><small>Выбери кружком правильный</small></div>
      <div class="options-list">${options}</div>
    </section>`;
}

function editorMarkup() {
  const draft = state.draft;
  return `
    <main class="page narrow-page">
      <button class="back-link" data-action="home">${icon("arrow")} Назад к викторинам</button>
      <section class="panel">
        <div class="panel-heading">
          <span class="eyebrow eyebrow-dark">${draft.id ? "РЕДАКТОР" : "НОВАЯ ВИКТОРИНА"}</span>
          <h1>${draft.id ? "Измени викторину" : "Создай викторину"}</h1>
          <p>Добавь название, придумай вопросы и отметь правильные ответы.</p>
        </div>
        <form id="quiz-editor-form">
          <div class="form-fields">
            <label class="field-label">Название викторины
              <input class="text-input" name="title" value="${escapeHtml(draft.title)}"
                placeholder="Например: Путешествие по космосу" required maxlength="120" />
            </label>
            <label class="field-label">Описание <span class="muted">(необязательно)</span>
              <textarea class="text-input textarea" name="description" maxlength="500"
                placeholder="Коротко расскажи, о чём эта викторина">${escapeHtml(draft.description)}</textarea>
            </label>
          </div>
          <div class="questions-heading">
            <div><h2>Вопросы</h2><p>Минимум один вопрос и два варианта ответа.</p></div>
            <span class="question-total">${draft.questions.length}</span>
          </div>
          <div class="question-editors">
            ${draft.questions.map((question, index) => questionEditorMarkup(question, index, draft.questions.length)).join("")}
          </div>
          <button type="button" class="button button-outline add-question" data-action="add-question">
            ${icon("plus")} Добавить вопрос
          </button>
          ${noticeMarkup()}
          <div class="form-actions">
            <button type="button" class="button button-ghost" data-action="home">Отмена</button>
            <button type="submit" class="button button-primary">${icon("check")} Сохранить викторину</button>
          </div>
        </form>
      </section>
    </main>`;
}

function takeMarkup() {
  const quiz = state.activeQuiz;
  if (state.result) {
    return resultMarkup();
  }

  return `
    <main class="page narrow-page">
      <button class="back-link" data-action="home">${icon("arrow")} К списку викторин</button>
      <section class="panel">
        <div class="panel-heading">
          <span class="eyebrow eyebrow-dark">ПРОВЕРЬ СЕБЯ</span>
          <h1>${escapeHtml(quiz.title)}</h1>
          <p>${escapeHtml(quiz.description || "Выбери один вариант ответа для каждого вопроса.")}</p>
        </div>
        <form id="take-quiz-form">
          ${quiz.questions.map((question, index) => `
            <section class="take-question">
              <span class="question-number">ВОПРОС ${index + 1} ИЗ ${quiz.questions.length}</span>
              <h2>${escapeHtml(question.text)}</h2>
              <div class="take-options">
                ${question.options.map((option, optionIndex) => `
                  <label class="take-option">
                    <input type="radio" name="answer-${index}" value="${optionIndex}" required />
                    <span class="option-letter">${String.fromCharCode(65 + optionIndex)}</span>
                    <span>${escapeHtml(option)}</span>
                  </label>`).join("")}
              </div>
            </section>`).join("")}
          ${noticeMarkup()}
          <div class="form-actions">
            <button type="button" class="button button-ghost" data-action="home">Отмена</button>
            <button type="submit" class="button button-primary">Проверить ответы ${icon("arrow")}</button>
          </div>
        </form>
      </section>
    </main>`;
}

function resultMarkup() {
  const result = state.result;
  const percentage = Math.round(result.score_percent);
  return `
    <main class="page narrow-page">
      <section class="result-panel">
        <span class="result-icon">${icon("check")}</span>
        <span class="eyebrow eyebrow-dark">ВИКТОРИНА ЗАВЕРШЕНА</span>
        <h1>${percentage === 100 ? "Идеальный результат!" : "Результат готов"}</h1>
        <div class="score">${percentage}<span>%</span></div>
        <p class="score-caption">Правильных ответов: <b>${result.correct_count}</b> из ${result.total_questions}</p>
        <div class="result-list">
          ${result.results.map((item, index) => `
            <div class="result-item">
              <span class="result-mark ${item.is_correct ? "is-correct" : "is-wrong"}">${item.is_correct ? "✓" : "×"}</span>
              <div><b>${index + 1}. ${escapeHtml(item.question)}</b>
              <small>${item.is_correct ? "Правильно" : `Правильный ответ: ${escapeHtml(state.activeQuiz.questions[index].options[item.correct_option_index])}`}</small></div>
            </div>`).join("")}
        </div>
        <button class="button button-primary" data-action="home">${icon("arrow")} Вернуться к викторинам</button>
      </section>
    </main>`;
}

function render() {
  const content = state.view === "editor"
    ? editorMarkup()
    : state.view === "take"
      ? takeMarkup()
      : homeMarkup();

  root.innerHTML = `${headerMarkup()}${content}`;
}

async function refreshQuizzes() {
  state.quizzes = await quizApi.list(state.serverUrl);
}

async function connectToServer(value) {
  state.connecting = true;
  state.notice = "";
  render();

  try {
    state.serverUrl = saveServerUrl(value);
    await quizApi.health(state.serverUrl);
    await refreshQuizzes();
    state.connected = true;
    state.notice = "Подключение успешно. Викторины загружены.";
    state.noticeType = "success";
  } catch (error) {
    state.connected = false;
    state.notice = error.message;
    state.noticeType = "error";
  } finally {
    state.connecting = false;
    render();
  }
}

function captureDraftFromForm() {
  const form = root.querySelector("#quiz-editor-form");
  if (!form || !state.draft) return;

  state.draft.title = form.elements.title.value;
  state.draft.description = form.elements.description.value;
  state.draft.questions = [...form.querySelectorAll(".question-editor")].map(
    (card, index) => {
      const rawOptions = [...card.querySelectorAll("[data-option-text]")].map(
        (input) => input.value.trim()
      );
      const validIndexes = rawOptions
        .map((option, optionIndex) => (option ? optionIndex : -1))
        .filter((optionIndex) => optionIndex >= 0);
      const selected = card.querySelector(`input[name="correct-${index}"]:checked`);
      const correctIndex = selected
        ? validIndexes.indexOf(Number(selected.value))
        : 0;

      return {
        text: card.querySelector("[data-question-text]").value,
        options: validIndexes.map((optionIndex) => rawOptions[optionIndex]),
        correct_option_index: Math.max(0, correctIndex),
      };
    }
  );
}

function openNewQuiz() {
  if (!state.connected) {
    showNotice("Сначала подключись к серверу.");
    return;
  }
  state.draft = {
    id: null,
    title: "",
    description: "",
    questions: [blankQuestion()],
  };
  state.notice = "";
  state.view = "editor";
  render();
}

async function openEditor(id) {
  try {
    const quiz = await quizApi.getForEdit(state.serverUrl, id);
    state.draft = {
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      questions: quiz.questions.map((question) => ({
        text: question.text,
        options: [...question.options],
        correct_option_index: question.correct_option_index,
      })),
    };
    state.notice = "";
    state.view = "editor";
    render();
  } catch (error) {
    showNotice(error.message);
  }
}

async function openQuiz(id) {
  try {
    state.activeQuiz = await quizApi.get(state.serverUrl, id);
    state.result = null;
    state.notice = "";
    state.view = "take";
    render();
  } catch (error) {
    showNotice(error.message);
  }
}

async function handleEditorSubmit(form) {
  const title = form.elements.title.value.trim();
  const description = form.elements.description.value.trim();
  const cards = [...form.querySelectorAll(".question-editor")];

  if (!title) {
    showNotice("Укажи название викторины.");
    return;
  }

  const questions = [];
  for (const [index, card] of cards.entries()) {
    const text = card.querySelector("[data-question-text]").value.trim();
    const optionInputs = [...card.querySelectorAll("[data-option-text]")];
    const rawOptions = optionInputs.map((input) => input.value.trim());
    const validIndexes = rawOptions
      .map((option, optionIndex) => (option ? optionIndex : -1))
      .filter((optionIndex) => optionIndex >= 0);
    const options = validIndexes.map((optionIndex) => rawOptions[optionIndex]);
    const selected = card.querySelector(`input[name="correct-${index}"]:checked`);
    const correctIndex = selected
      ? validIndexes.indexOf(Number(selected.value))
      : -1;

    if (!text) {
      showNotice(`Заполни текст вопроса №${index + 1}.`);
      return;
    }
    if (options.length < 2) {
      showNotice(`В вопросе №${index + 1} должно быть минимум два варианта.`);
      return;
    }
    if (correctIndex < 0) {
      showNotice(`Отметь правильный вариант в вопросе №${index + 1}.`);
      return;
    }

    questions.push({
      text,
      options,
      correct_option_index: correctIndex,
    });
  }

  const payload = { title, description, questions };
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    if (state.draft.id) {
      await quizApi.update(state.serverUrl, state.draft.id, payload);
      state.notice = "Викторина обновлена.";
    } else {
      await quizApi.create(state.serverUrl, payload);
      state.notice = "Викторина создана.";
    }
    state.noticeType = "success";
    await refreshQuizzes();
    state.view = "home";
    render();
  } catch (error) {
    submitButton.disabled = false;
    showNotice(error.message);
  }
}

async function handleTakeSubmit(form) {
  const answers = state.activeQuiz.questions.map((_, index) => {
    const selected = form.querySelector(`input[name="answer-${index}"]:checked`);
    return selected ? Number(selected.value) : null;
  });

  if (answers.some((answer) => answer === null)) {
    showNotice("Ответь на каждый вопрос.");
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    state.result = await quizApi.submit(
      state.serverUrl,
      state.activeQuiz.id,
      answers
    );
    state.notice = "";
    render();
  } catch (error) {
    submitButton.disabled = false;
    showNotice(error.message);
  }
}

root.addEventListener("submit", async (event) => {
  if (event.target.id === "connection-form") {
    event.preventDefault();
    const value = root.querySelector("#server-url").value;
    await connectToServer(value);
  }

  if (event.target.id === "quiz-editor-form") {
    event.preventDefault();
    await handleEditorSubmit(event.target);
  }

  if (event.target.id === "take-quiz-form") {
    event.preventDefault();
    await handleTakeSubmit(event.target);
  }
});

root.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const { action, id, index } = button.dataset;

  if (action === "home") {
    state.view = "home";
    state.draft = null;
    state.activeQuiz = null;
    state.result = null;
    state.notice = "";
    if (state.connected) {
      try {
        await refreshQuizzes();
      } catch (error) {
        state.notice = error.message;
      }
    }
    render();
  }

  if (action === "new") openNewQuiz();
  if (action === "edit") await openEditor(id);
  if (action === "take") await openQuiz(id);

  if (action === "add-question") {
    captureDraftFromForm();
    state.draft.questions.push(blankQuestion());
    render();
  }

  if (action === "remove-question") {
    captureDraftFromForm();
    if (state.draft.questions.length > 1) {
      state.draft.questions.splice(Number(index), 1);
      render();
    }
  }

  if (action === "delete") {
    if (!window.confirm("Удалить эту викторину?")) return;
    try {
      await quizApi.remove(state.serverUrl, id);
      await refreshQuizzes();
      showNotice("Викторина удалена.", "success");
    } catch (error) {
      showNotice(error.message);
    }
  }
});

render();
