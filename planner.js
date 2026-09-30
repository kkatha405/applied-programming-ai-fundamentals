/* ============================================================
   To-do-Liste, Tagesplan und Notizen
   (nutzt load/save aus script.js)
   ============================================================ */

// Datum als "JJJJ-MM-TT" in Ortszeit (so speichert es auch <input type="date">)
function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDay(key) {
  return parseDateKey(key).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });
}

function formatHour(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

/* ============================================================
   4. To-do-Liste mit Deadlines
   ============================================================ */

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoDeadline = document.getElementById("todo-deadline");
const todoList = document.getElementById("todo-list");
const todoCount = document.getElementById("todo-count");
const todoClear = document.getElementById("todo-clear");

// Aufgabe: { id, text, done, deadline: "JJJJ-MM-TT" | "", plan: { date, hour } | null }
let todos = load("todos", []);

function markDeadline(li, todo) {
  const today = dateKey(new Date());
  const open = Boolean(todo.deadline) && !todo.done;
  li.classList.toggle("overdue", open && todo.deadline < today);
  li.classList.toggle("due-today", open && todo.deadline === today);
  li.classList.toggle("no-deadline", !todo.deadline);
}

function renderTodos() {
  todoList.replaceChildren();
  for (const todo of todos) {
    const li = document.createElement("li");
    li.classList.toggle("done", todo.done);
    markDeadline(li, todo);

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = todo.done;
    checkbox.addEventListener("change", () => {
      todo.done = checkbox.checked;
      saveTodos();
    });

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    // Zeile für die Deadline – lässt sich jederzeit ändern
    const deadlineLabel = document.createElement("label");
    deadlineLabel.className = "deadline";
    const deadline = document.createElement("input");
    deadline.type = "date";
    deadline.value = todo.deadline || "";
    deadline.addEventListener("change", () => {
      todo.deadline = deadline.value;
      // Nur speichern und einfärben: Neuzeichnen würde die Eingabe unterbrechen
      save("todos", todos);
      markDeadline(li, todo);
    });
    deadlineLabel.append("Fällig ", deadline);

    const body = document.createElement("div");
    body.className = "todo-body";
    body.append(text, deadlineLabel);

    if (todo.plan) {
      const plan = document.createElement("div");
      plan.className = "plan";
      plan.textContent = `Geplant: ${formatDay(todo.plan.date)}, ${formatHour(todo.plan.hour)}`;
      body.append(plan);
    }

    const remove = document.createElement("button");
    remove.className = "delete";
    remove.textContent = "✕";
    remove.title = "Löschen";
    remove.addEventListener("click", () => {
      todos = todos.filter((item) => item.id !== todo.id);
      saveTodos();
    });

    li.append(checkbox, body, remove);
    todoList.append(li);
  }

  const open = todos.filter((todo) => !todo.done).length;
  todoCount.textContent = open > 0 ? `(${open})` : "";
  todoClear.hidden = !todos.some((todo) => todo.done);
}

function saveTodos() {
  save("todos", todos);
  renderTodos();
  renderCalendar();
}

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;
  todos.push({ id: Date.now(), text, done: false, deadline: todoDeadline.value, plan: null });
  todoInput.value = "";
  todoDeadline.value = "";
  saveTodos();
});

todoClear.addEventListener("click", () => {
  todos = todos.filter((todo) => !todo.done);
  saveTodos();
});

/* ============================================================
   5. Tagesplan: wann wird welche Aufgabe erledigt
   ============================================================ */

const CALENDAR_START_HOUR = 6;
const CALENDAR_END_HOUR = 22;

const calendarList = document.getElementById("calendar-list");
const calendarDateButton = document.getElementById("calendar-date");
const calendarPrev = document.getElementById("calendar-prev");
const calendarNext = document.getElementById("calendar-next");

let calendarDate = dateKey(new Date());

function renderCalendar() {
  const now = new Date();
  const isToday = calendarDate === dateKey(now);
  calendarDateButton.textContent = isToday ? `Heute · ${formatDay(calendarDate)}` : formatDay(calendarDate);

  const openTodos = todos.filter((todo) => !todo.done);

  calendarList.replaceChildren();
  for (let hour = CALENDAR_START_HOUR; hour <= CALENDAR_END_HOUR; hour++) {
    const li = document.createElement("li");
    li.classList.toggle("now", isToday && hour === now.getHours());

    const label = document.createElement("span");
    label.className = "hour";
    label.textContent = formatHour(hour);

    const slot = document.createElement("div");
    slot.className = "slot";
    const planned = todos.filter((todo) => todo.plan && todo.plan.date === calendarDate && todo.plan.hour === hour);
    for (const todo of planned) {
      const entry = document.createElement("div");
      entry.className = "entry";
      entry.classList.toggle("done", todo.done);

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = todo.done;
      checkbox.addEventListener("change", () => {
        todo.done = checkbox.checked;
        saveTodos();
      });

      const text = document.createElement("span");
      text.textContent = todo.text;

      const unplan = document.createElement("button");
      unplan.className = "delete";
      unplan.textContent = "✕";
      unplan.title = "Aus dem Tagesplan nehmen";
      unplan.addEventListener("click", () => {
        todo.plan = null;
        saveTodos();
      });

      entry.append(checkbox, text, unplan);
      slot.append(entry);
    }

    // Auswahlfeld, um eine offene Aufgabe in diese Stunde zu legen
    const candidates = openTodos.filter((todo) => !planned.includes(todo));
    const picker = document.createElement("select");
    picker.className = "slot-add";
    picker.title = "Aufgabe einplanen";
    picker.append(new Option("+", ""));
    for (const todo of candidates) {
      picker.append(new Option(todo.text, todo.id));
    }
    picker.disabled = candidates.length === 0;
    picker.addEventListener("change", () => {
      const todo = todos.find((item) => String(item.id) === picker.value);
      if (!todo) return;
      todo.plan = { date: calendarDate, hour };
      saveTodos();
    });

    li.append(label, slot, picker);
    calendarList.append(li);
  }
}

function shiftCalendar(days) {
  const date = parseDateKey(calendarDate);
  date.setDate(date.getDate() + days);
  calendarDate = dateKey(date);
  renderCalendar();
}

calendarPrev.addEventListener("click", () => shiftCalendar(-1));
calendarNext.addEventListener("click", () => shiftCalendar(1));
calendarDateButton.addEventListener("click", () => {
  calendarDate = dateKey(new Date());
  renderCalendar();
});

renderTodos();
renderCalendar();

// Beim Öffnen direkt zur aktuellen Stunde scrollen
const currentHourRow = calendarList.querySelector(".now");
if (currentHourRow) {
  calendarList.scrollTop = currentHourRow.offsetTop - calendarList.offsetTop - 40;
}

// Markierung der aktuellen Stunde aktuell halten
setInterval(() => {
  if (!calendarList.contains(document.activeElement)) {
    renderCalendar();
  }
}, 60 * 1000);

/* ============================================================
   6. Notizen: Gedanken schnell ablegen
   ============================================================ */

const noteForm = document.getElementById("note-form");
const noteInput = document.getElementById("note-input");
const noteList = document.getElementById("note-list");

// Notiz: { id, text, createdAt }
let notes = load("notes", []);

function renderNotes() {
  noteList.replaceChildren();
  // Neueste zuerst
  for (const note of [...notes].reverse()) {
    const li = document.createElement("li");

    const text = document.createElement("p");
    text.textContent = note.text;

    const time = document.createElement("time");
    time.textContent = new Date(note.createdAt).toLocaleString("de-DE", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

    const remove = document.createElement("button");
    remove.className = "delete";
    remove.textContent = "✕";
    remove.title = "Löschen";
    remove.addEventListener("click", () => {
      notes = notes.filter((item) => item.id !== note.id);
      saveNotes();
    });

    const body = document.createElement("div");
    body.className = "note-body";
    body.append(text, time);

    li.append(body, remove);
    noteList.append(li);
  }
}

function saveNotes() {
  save("notes", notes);
  renderNotes();
}

noteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = noteInput.value.trim();
  if (!text) return;
  notes.push({ id: Date.now(), text, createdAt: Date.now() });
  noteInput.value = "";
  saveNotes();
});

// Enter speichert, Umschalt+Enter macht eine neue Zeile
noteInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    noteForm.requestSubmit();
  }
});

renderNotes();

/* ============================================================
   Mehrere offene Tabs synchron halten
   ============================================================ */

window.addEventListener("storage", (event) => {
  if (event.key === "todos") {
    todos = load("todos", []);
    renderTodos();
    renderCalendar();
  }
  if (event.key === "notes") {
    notes = load("notes", []);
    renderNotes();
  }
});
