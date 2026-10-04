/* ============================================================
   To-do-Liste und Notizen
   (nutzt load/save aus script.js)
   ============================================================ */

// Datum als "JJJJ-MM-TT" in Ortszeit (so speichert es auch <input type="date">)
function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/* ============================================================
   4. To-do-Liste mit Deadlines
   ============================================================ */

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoDeadline = document.getElementById("todo-deadline");
const todoDeadlineTime = document.getElementById("todo-deadline-time");
const todoList = document.getElementById("todo-list");
const todoCount = document.getElementById("todo-count");
const todoClear = document.getElementById("todo-clear");

// Aufgabe: { id, text, done, deadline: "JJJJ-MM-TT" | "", deadlineTime: "HH:MM" | "" }
let todos = load("todos", []);

function markDeadline(li, todo) {
  const now = new Date();
  const today = dateKey(now);
  const time = now.toTimeString().slice(0, 5);
  const open = Boolean(todo.deadline) && !todo.done;
  // Ohne Uhrzeit gilt die Deadline bis zum Ende des Tages
  const overdue =
    open && (todo.deadline < today || (todo.deadline === today && Boolean(todo.deadlineTime) && todo.deadlineTime <= time));
  li.classList.toggle("overdue", overdue);
  li.classList.toggle("due-today", open && !overdue && todo.deadline === today);
  li.classList.toggle("no-deadline", !todo.deadline);
}

function renderTodos() {
  const scrollTop = todoList.scrollTop;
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

    // Zeile für die Deadline (Datum + Uhrzeit) – lässt sich jederzeit ändern
    const deadlineRow = document.createElement("div");
    deadlineRow.className = "deadline";
    const deadline = document.createElement("input");
    deadline.type = "date";
    deadline.value = todo.deadline || "";
    deadline.setAttribute("aria-label", "Fällig am (Datum)");
    const deadlineTime = document.createElement("input");
    deadlineTime.type = "time";
    deadlineTime.value = todo.deadlineTime || "";
    deadlineTime.setAttribute("aria-label", "Fällig um (Uhrzeit)");

    const storeDeadline = () => {
      todo.deadline = deadline.value;
      todo.deadlineTime = deadlineTime.value;
      // Nur speichern und einfärben: Neuzeichnen würde die Eingabe unterbrechen
      save("todos", todos);
      markDeadline(li, todo);
    };
    deadline.addEventListener("change", () => {
      // Ohne Datum ergibt eine Uhrzeit keinen Sinn
      if (!deadline.value) deadlineTime.value = "";
      storeDeadline();
    });
    deadlineTime.addEventListener("change", () => {
      // Nur eine Uhrzeit angegeben: heute ist gemeint
      if (deadlineTime.value && !deadline.value) deadline.value = dateKey(new Date());
      storeDeadline();
    });
    // Ein Klick öffnet die Auswahl; tippen geht weiterhin
    for (const field of [deadline, deadlineTime]) {
      field.addEventListener("click", () => {
        try {
          field.showPicker();
        } catch {
          // Auswahl lässt sich nicht öffnen – Eingabe per Tastatur bleibt möglich
        }
      });
    }
    deadlineRow.append("Fällig ", deadline, deadlineTime);

    const body = document.createElement("div");
    body.className = "todo-body";
    body.append(text, deadlineRow);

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

  todoList.scrollTop = scrollTop;

  const open = todos.filter((todo) => !todo.done).length;
  todoCount.textContent = open > 0 ? `(${open})` : "";
  todoClear.hidden = !todos.some((todo) => todo.done);
}

function saveTodos() {
  save("todos", todos);
  renderTodos();
}

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;
  const deadlineTime = todoDeadlineTime.value;
  // Nur eine Uhrzeit angegeben: heute ist gemeint
  const deadline = todoDeadline.value || (deadlineTime ? dateKey(new Date()) : "");
  todoInput.value = "";
  todoDeadline.value = "";
  todoDeadlineTime.value = "";
  todos.push({ id: Date.now(), text, done: false, deadline, deadlineTime });
  saveTodos();
});

todoClear.addEventListener("click", () => {
  todos = todos.filter((todo) => !todo.done);
  saveTodos();
});

renderTodos();

// Überfällige Aufgaben aktuell halten (nicht, während gerade getippt wird)
setInterval(() => {
  if (!todoList.contains(document.activeElement)) {
    renderTodos();
  }
}, 60 * 1000);

/* ============================================================
   5. Notizen: Gedanken schnell ablegen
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
  }
  if (event.key === "notes") {
    notes = load("notes", []);
    renderNotes();
  }
});
