const brief = document.querySelector("[data-brief]");
if (brief) {
  const questions = [...brief.querySelectorAll("[data-question]")];
  const back = brief.querySelector("[data-back]");
  const next = brief.querySelector("[data-continue]");
  const status = brief.querySelector("[data-brief-status]");
  const progress = brief.querySelector("progress");
  const count = brief.querySelector("[data-progress]");
  const review = brief.querySelector("[data-review]");
  const visual = document.querySelector("[data-brief-art]");
  const visualSummary = visual.querySelector("[data-visual-summary]");
  const brandName = visual.querySelector("[data-brief-brand]");
  const brandField = brief.elements.namedItem("Бренд");
  const pieces = [...visual.querySelectorAll("[data-piece]")];
  const decoded = new Map(pieces.map(piece => [piece.dataset.piece, piece.querySelector("img").decode().catch(() => {})]));
  const subjects = {
    "Одежда": ["hood", "glove"],
    "Обувь": ["shoe", "glasses"],
    "Аксессуары": ["bag", "glasses"],
    "Украшения": ["bracelet", "earrings"],
    "Другое": ["lipstick", "glove"]
  };
  const taskFields = [...brief.querySelectorAll("[data-task]")];
  const stages = {
    "Готовимся к запуску": "launch",
    "Работаем на рынке": "market",
    "Активно растём": "growth",
    "Обновляем бренд": "rethink"
  };
  let pendingPieces = "";
  let page = 0;
  const questionCount = questions.length - 1;
  brief.noValidate = true;
  const answers = () => [...new FormData(brief)].map(([key, value]) => [key, String(value).trim()]).filter(([, value]) => value);

  function setPieces(main, extra) {
    const key = `${main}/${extra ?? ""}`;
    if (pendingPieces === key) return;
    pendingPieces = key;
    Promise.all([decoded.get(main), decoded.get(extra)]).then(() => {
      if (pendingPieces !== key) return;
      for (const piece of pieces) {
        const name = piece.dataset.piece;
        const role = name === main ? "main" : name === extra ? "extra" : "";
        if (!role) piece.removeAttribute("data-role");
        else if (piece.dataset.role !== role) piece.dataset.role = role;
      }
    });
  }

  function updateVisual() {
    const data = new FormData(brief);
    const category = subjects[data.get("Категория")];
    const tasks = new Set(taskFields.filter(field => field.checked).map(field => field.dataset.task));
    const extra = tasks.has("visual") || tasks.has("content") || tasks.has("perception");
    setPieces(category?.[0] ?? "bag", extra ? category?.[1] : undefined);
    visual.dataset.stage = stages[data.get("Стадия развития")] ?? "default";
    for (const field of taskFields) visual.toggleAttribute(`data-${field.dataset.task}`, tasks.has(field.dataset.task));
    visual.toggleAttribute("data-reviewing", page === questionCount);

    const name = brandField.value.trim();
    brandName.textContent = name;
    brandName.toggleAttribute("data-long", name.length > 29);
    brandName.toggleAttribute("data-dense", name.length > 74);
    visualSummary.hidden = page !== questionCount;
  }

  function handleChange(event) {
    const field = event.target;
    if (field.name === "Задачи" && field.checked) {
      const undecided = field.dataset.task === "undecided";
      for (const option of taskFields) {
        if (option !== field && (undecided || option.dataset.task === "undecided")) option.checked = false;
      }
    }
    updateVisual();
  }
  function edit(index) {
    page = index;
    const last = page === questions.length - 1;
    for (const [i, question] of questions.entries()) question.hidden = i !== page;
    progress.value = Math.min(page + 1, questionCount);
    count.textContent = last ? "Проверка ответов" : `${page + 1} из ${questionCount}`;
    progress.setAttribute("aria-valuetext", count.textContent);
    next.textContent = last ? "Подготовить письмо" : page === questionCount - 1 ? "Проверить ответы" : "Далее";
    back.disabled = page === 0;
    updateVisual();
    status.textContent = "";
    if (last) {
      review.replaceChildren();
      const completedAnswers = answers();
      for (const [questionIndex, question] of questions.slice(0,-1).entries()) {
        const names = new Set([...question.querySelectorAll("input,textarea")].map(input => input.name));
        const values = completedAnswers.filter(([key]) => names.has(key));
        if (!values.length) continue;
        const row = document.createElement("div");
        row.className = "review-row";
        const text = document.createElement("dl");
        text.className = "review-answers";
        const grouped = new Map();
        for (const [label, value] of values) {
          if (!grouped.has(label)) grouped.set(label, []);
          grouped.get(label).push(value);
        }
        for (const [label, entries] of grouped) {
          const term = document.createElement("dt");
          term.textContent = label;
          const description = document.createElement("dd");
          description.textContent = entries.join(" · ");
          text.append(term, description);
        }
        const adjust = document.createElement("button");
        adjust.type = "button";
        adjust.className = "brief-edit";
        const label = `Изменить: ${question.querySelector("legend").textContent}`;
        adjust.setAttribute("aria-label", label);
        adjust.title = label;
        adjust.innerHTML = '<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m13.5 6.5 4 4M5 19l4.8-1 9.5-9.5a1.6 1.6 0 0 0 0-2.3l-1.6-1.6a1.6 1.6 0 0 0-2.3 0L6 14.2 5 19Z"/></svg>';
        adjust.addEventListener("click", () => edit(questionIndex));
        row.append(text, adjust);
        review.append(row);
      }
    }
    questions[page].querySelector("legend").focus();
  }
  back.addEventListener("click", () => edit(Math.max(0, page - 1)));
  brief.addEventListener("change", handleChange);
  brandField.addEventListener("input", updateVisual);
  brief.addEventListener("submit", event => {
    event.preventDefault();
    const last = page === questions.length - 1;
    if (!last) {
      const invalid = [...questions[page].querySelectorAll("input,textarea")].find(field => !field.checkValidity());
      if (invalid) {
        invalid.reportValidity();
        return;
      }
      if (page === 2 && !questions[page].querySelector("input:checked")) {
        status.textContent = "Выберите хотя бы одну задачу.";
        questions[page].querySelector("input").focus();
        return;
      }
      edit(page + 1);
      return;
    }
    const lines = answers().map(([key, value]) => `${key}: ${value}`);
    const url = `${brief.getAttribute("action")}?subject=${encodeURIComponent("Первичный бриф ЗНАК")}&body=${encodeURIComponent(lines.join("\n\n"))}`;
    status.textContent = "Проверьте черновик в почтовом приложении и отправьте письмо из него.";
    window.location.href = url;
  });
  for (const question of questions.slice(1)) question.hidden = true;
  count.textContent = `1 из ${questionCount}`;
  back.disabled = true;
  updateVisual();
}
