const root = document.documentElement;
const byId = (id) => document.getElementById(id);
const icon = (name) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  svg.classList.add("icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", `#i-${name}`);
  svg.append(use);
  return svg;
};

const kinds = {
  fixed: { group: "recurring", label: "Apoio fixo", icon: "repeat" },
  review: { group: "recurring", label: "Revisão contínua", icon: "repeat" },
  makeup: { group: "oneoff", label: "Reposição", icon: "single" },
  extra: { group: "oneoff", label: "Reforço pontual", icon: "single" },
};

const statuses = {
  planned: { label: "Prevista", icon: null },
  done: { label: "Realizada", icon: "check" },
  absent: { label: "Falta", icon: "absent" },
  cancelled: { label: "Cancelada", icon: "cancel" },
};

const greetings = {
  day: "Bom dia",
  afternoon: "Boa tarde",
  night: "Boa noite",
};

const toast = { timer: 0, start: () => {}, stop: () => clearTimeout(toast.timer) };

function notify(message, undo) {
  const box = document.createElement("div");
  const text = document.createElement("p");
  box.className = "toast";
  text.textContent = message;
  box.append(icon("check"), text);
  const dismiss = () => {
    toast.stop();
    box.remove();
  };
  if (undo) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button button-quiet button-compact";
    button.textContent = "Desfazer";
    button.addEventListener("click", () => {
      dismiss();
      undo();
    });
    box.append(button);
  }
  toast.stop();
  toast.start = () => {
    toast.stop();
    toast.timer = setTimeout(dismiss, parseFloat(getComputedStyle(root).getPropertyValue("--duration-toast")));
  };
  for (const type of ["pointerenter", "focusin"]) box.addEventListener(type, toast.stop);
  for (const type of ["pointerleave", "focusout"]) box.addEventListener(type, toast.start);
  byId("toast").replaceChildren(box);
  toast.start();
}

function showView(moveFocus) {
  const views = [...document.querySelectorAll(".view")];
  const target = views.find((view) => `#${view.id}` === location.hash) ?? views[0];
  if (target.id.startsWith("pro-")) root.dataset.module = "professional";
  if (target.id.startsWith("aca-")) root.dataset.module = "academic";
  for (const view of views) view.hidden = view !== target;
  for (const link of document.querySelectorAll(".nav-link, .tab[href]")) {
    if (link.hash === `#${target.id}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  for (const link of document.querySelectorAll("[data-module-link]")) {
    if (link.dataset.moduleLink === root.dataset.module) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  const heading = target.querySelector("h1");
  const moduleName = root.dataset.module === "professional" ? "Profissional" : "Acadêmico";
  document.title = `${target.dataset.title ?? heading.textContent}, ${moduleName}`;
  for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
  if (moveFocus) {
    scrollTo({ top: 0, behavior: "instant" });
    heading.focus({ preventScroll: true });
  }
}

const wideNav = matchMedia("(min-width: 70rem)");

function setNav(state) {
  const open = state === "open";
  root.dataset.nav = state;
  for (const button of document.querySelectorAll("[data-action='toggle-nav']")) {
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Recolher navegação" : "Expandir navegação");
  }
}

function setTime(time) {
  root.dataset.time = time;
  for (const title of document.querySelectorAll("[data-greeting]")) title.textContent = greetings[time];
}

const slotAt = (day, hour) => document.querySelector(`#pro-week .slot[data-day="${day}"][data-hour="${hour}"]`);

function drawSlot(slot, session) {
  const place = `${slot.dataset.day}, ${slot.dataset.hour}h`;
  const hour = document.createElement("span");
  hour.className = "slot-hour";
  hour.setAttribute("aria-hidden", "true");
  hour.textContent = `${slot.dataset.hour}h`;
  slot.replaceChildren(hour);
  if (!session) {
    const label = document.createElement("span");
    label.textContent = "Livre";
    slot.dataset.state = "free";
    delete slot.dataset.kind;
    delete slot.dataset.status;
    slot.setAttribute("aria-label", `${place}, livre. Marcar monitoria`);
    slot.append(icon("plus"), label);
  } else {
    const kind = kinds[session.kind];
    const status = statuses[session.status];
    const [first, ...rest] = session.name.split(" ");
    const name = document.createElement("span");
    const last = document.createElement("span");
    const marks = document.createElement("span");
    const text = document.createElement("span");
    name.className = "slot-name";
    last.className = "slot-last";
    marks.className = "slot-marks";
    text.className = "slot-text";
    last.textContent = rest.join(" ");
    text.textContent = kind.label;
    name.append(`${first} `, last);
    marks.append(icon(kind.icon), text);
    if (status.icon) marks.append(icon(status.icon));
    slot.dataset.state = "booked";
    slot.dataset.kind = kind.group;
    slot.dataset.status = session.status;
    slot.setAttribute("aria-label", `${place}, ${session.name} ${kind.label}, ${status.label.toLowerCase()}. Abrir monitoria`);
    slot.append(name, " ", marks);
  }
  summarizeWeek();
}

function readSlot(slot) {
  if (slot.dataset.state !== "booked") return null;
  const label = slot.querySelector(".slot-text").textContent;
  return {
    name: slot.querySelector(".slot-name").textContent.trim(),
    kind: Object.keys(kinds).find((key) => kinds[key].label === label),
    status: slot.dataset.status,
  };
}

function summarizeWeek() {
  const count = (state) => document.querySelectorAll(`#pro-week .slot[data-state="${state}"]`).length;
  byId("week-summary").textContent = `${count("booked")} monitorias, ${count("free")} horários livres e ${count("blocked")} bloqueados.`;
}

const sessionForm = byId("session-form");

function refreshHours() {
  const day = sessionForm.elements.day.value;
  const hours = [...sessionForm.elements.hour];
  for (const input of hours) input.disabled = slotAt(day, input.value).dataset.state !== "free";
  const checked = hours.find((input) => input.checked && !input.disabled);
  const next = checked ?? hours.find((input) => !input.disabled);
  for (const input of hours) input.checked = input === next;
}

function refreshKind() {
  const group = kinds[sessionForm.elements.kind.value].group;
  for (const part of sessionForm.querySelectorAll("[data-when]")) part.hidden = part.dataset.when !== group;
}

function setStudentError(visible) {
  byId("student-error").hidden = !visible;
  sessionForm.elements.student.setAttribute("aria-invalid", String(visible));
}

function openSessionForm(slot) {
  sessionForm.reset();
  setStudentError(false);
  if (slot) {
    sessionForm.elements.day.value = slot.dataset.day;
    sessionForm.elements.hour.value = slot.dataset.hour;
  }
  refreshHours();
  refreshKind();
  byId("new-session").showModal();
  sessionForm.elements.student.focus();
}

sessionForm.addEventListener("change", () => {
  refreshHours();
  refreshKind();
});

sessionForm.addEventListener("input", (event) => {
  if (event.target.name === "student" && event.target.value.trim()) setStudentError(false);
});

sessionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const { day, hour, student, kind } = sessionForm.elements;
  const name = student.value.trim();
  if (!name) {
    setStudentError(true);
    student.focus();
    return;
  }
  const slot = slotAt(day.value, hour.value);
  drawSlot(slot, { name, kind: kind.value, status: "planned" });
  byId("new-session").close();
  notify(`Monitoria marcada: ${day.value.toLowerCase()}, ${hour.value}h, ${name}.`, () => drawSlot(slot, null));
});

let openedSlot = null;

function openSlot(slot) {
  const session = readSlot(slot);
  openedSlot = slot;
  byId("detail-name").textContent = session.name;
  byId("detail-text").textContent = `${slot.dataset.day}, ${slot.dataset.hour}h. ${kinds[session.kind].label}, ${statuses[session.status].label.toLowerCase()}.`;
  byId("session-detail").showModal();
}

function recordSlot(status) {
  const slot = openedSlot;
  const before = readSlot(slot);
  drawSlot(slot, status === "cancelled" ? null : { ...before, status });
  byId("session-detail").close();
  notify(`${before.name}: ${statuses[status].label.toLowerCase()}.`, () => drawSlot(slot, before));
}

function recordCard(card, status) {
  const before = card.dataset.status;
  const name = card.dataset.name;
  const footer = card.querySelector(".session-footer");
  card.dataset.status = status;
  if (status === "planned") {
    const group = document.createElement("div");
    group.className = "record-actions";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", `Registrar a monitoria de ${name}`);
    for (const key of ["done", "absent", "cancelled"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-secondary button-compact";
      button.dataset.record = key;
      button.textContent = statuses[key].label;
      group.append(button);
    }
    footer.replaceChildren(group);
  } else {
    const text = document.createElement("p");
    const change = document.createElement("button");
    text.className = "session-status";
    text.append(icon(statuses[status].icon), statuses[status].label);
    change.type = "button";
    change.className = "button button-quiet button-compact";
    change.dataset.record = "planned";
    change.textContent = "Alterar";
    change.setAttribute("aria-label", `Alterar a situação da monitoria de ${name}`);
    footer.replaceChildren(text, change);
  }
  footer.querySelector("button").focus();
  if (status !== "planned") notify(`${name}: ${statuses[status].label.toLowerCase()}.`, () => recordCard(card, before));
}

const planDates = [
  { day: "Qui, 30 abr", hour: "Realizada" },
  { day: "Qui, 14 mai", hour: "Hoje, 18h" },
  { day: "Qui, 28 mai", hour: "18h" },
  { day: "Qui, 11 jun", hour: "18h" },
  { day: "Qui, 25 jun", hour: "18h" },
];

let plan = [
  "Vocabulário de viagem",
  "Conditionals, primeira parte",
  "Conditionals, segunda parte",
  "Leitura: achar a ideia principal",
  "Conversa: pedir e dar conselhos",
  "Revisão para a prova oral",
];

const planHistory = [];

function drawPlan(focusTopic) {
  const template = byId("plan-row").content.firstElementChild;
  const total = Math.max(plan.length, planDates.length);
  const rows = Array.from({ length: total }, (_, index) => {
    const row = template.cloneNode(true);
    const topic = plan[index];
    const date = planDates[index];
    const button = row.querySelector("button");
    row.querySelector(".plan-date span").textContent = date?.day ?? "Sem data";
    row.querySelector(".plan-date small").textContent = date?.hour ?? "";
    row.querySelector(".plan-topic span").textContent = topic ?? "Livre";
    row.toggleAttribute("data-undated", !date);
    row.toggleAttribute("data-gap", !topic);
    if (index === 0) {
      row.toggleAttribute("data-done", true);
      button.replaceWith(icon("check"));
    } else if (!topic) {
      button.remove();
    } else {
      button.dataset.push = String(index);
      button.setAttribute("aria-label", `Empurrar ${topic}`);
    }
    return row;
  });
  byId("plan").replaceChildren(...rows);
  byId("plan-undo").disabled = planHistory.length === 0;
  if (focusTopic) rows[plan.indexOf(focusTopic)]?.querySelector("button")?.focus();
}

function slidePlan(from, direction) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const style = getComputedStyle(root);
  const rows = [...byId("plan").children];
  const step = rows[1].offsetTop - rows[0].offsetTop;
  rows.slice(from).forEach((row) => {
    row.querySelector(".plan-topic").animate([{ translate: `0 ${step * direction}px` }, { translate: "0 0" }], {
      duration: parseFloat(style.getPropertyValue("--duration-fill")),
      easing: style.getPropertyValue("--ease-soft"),
    });
  });
}

function undoPush() {
  const last = planHistory.pop();
  if (!last) return;
  plan = last.plan;
  drawPlan(last.topic);
  slidePlan(last.index, 1);
  byId("toast").replaceChildren();
}

function pushTopic(index) {
  const topic = plan[index];
  planHistory.push({ plan: [...plan], topic, index });
  plan.splice(index, 0, null);
  drawPlan(topic);
  slidePlan(index + 1, -1);
  notify(`${topic} e os conteúdos seguintes foram empurrados.`, undoPush);
}

const actions = {
  "toggle-nav": () => setNav(root.dataset.nav === "open" ? "rail" : "open"),
  "open-session": () => openSessionForm(),
  "open-more": () => byId("more").showModal(),
  "new-todo": () => {
    if (location.hash === "#aca-todos") byId("aca-todos-new").focus();
    else {
      addEventListener("hashchange", () => byId("aca-todos-new").focus(), { once: true });
      location.hash = "#aca-todos";
    }
  },
  "demo-toast": () => notify("Monitoria marcada: sábado, 17h, Ana Prado.", () => {}),
  close: (button) => button.closest("dialog").close(),
};

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) {
    if (event.target.matches("dialog")) event.target.close();
    return;
  }
  const { action, record, slotStatus, push } = button.dataset;
  if (action) actions[action](button);
  else if (record) recordCard(button.closest(".session"), record);
  else if (slotStatus) recordSlot(slotStatus);
  else if (push) pushTopic(Number(push));
  else if (button.matches("#pro-week .slot")) (button.dataset.state === "free" ? openSessionForm : openSlot)(button);
});

for (const form of document.querySelectorAll("[data-todo-form]")) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = form.elements.text;
    const text = input.value.trim();
    input.value = "";
    input.focus();
    if (!text) return;
    const row = byId("todo-row").content.firstElementChild.cloneNode(true);
    row.querySelector("span").textContent = text;
    form.nextElementSibling.prepend(row);
    notify("Afazer adicionado.", () => row.remove());
  });
}

byId("plan-undo").addEventListener("click", undoPush);
byId("demo-theme").addEventListener("change", (event) => {
  if (event.target.value) root.dataset.theme = event.target.value;
  else delete root.dataset.theme;
});
byId("demo-time").addEventListener("change", (event) => setTime(event.target.value));
wideNav.addEventListener("change", () => setNav(wideNav.matches ? "open" : "rail"));
addEventListener("hashchange", () => showView(true));

setNav(wideNav.matches ? "open" : "rail");
setTime(byId("demo-time").value);
summarizeWeek();
drawPlan();
showView(false);
