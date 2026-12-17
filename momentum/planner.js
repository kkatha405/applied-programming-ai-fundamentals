/* ============================================================
   To-do list and notes
   (uses load/save from script.js)
   ============================================================ */

// Date as "YYYY-MM-DD" in local time (the same format <input type="date"> uses)
function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/* ============================================================
   4. To-do list with deadlines
   ============================================================ */

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoDeadline = document.getElementById("todo-deadline");
const todoDeadlineTime = document.getElementById("todo-deadline-time");
const todoList = document.getElementById("todo-list");
const todoCount = document.getElementById("todo-count");
const todoClear = document.getElementById("todo-clear");

// Task: { id, text, done, deadline: "YYYY-MM-DD" | "", deadlineTime: "HH:MM" | "" }
let todos = load("todos", []);

function markDeadline(li, todo) {
  const now = new Date();
  const today = dateKey(now);
  const time = now.toTimeString().slice(0, 5);
  const open = Boolean(todo.deadline) && !todo.done;
  // Without a time, the deadline lasts until the end of the day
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

    // Row for the deadline (date + time) – can be changed at any time
    const deadlineRow = document.createElement("div");
    deadlineRow.className = "deadline";
    const deadline = document.createElement("input");
    deadline.type = "date";
    deadline.value = todo.deadline || "";
    deadline.setAttribute("aria-label", "Due date");
    const deadlineTime = document.createElement("input");
    deadlineTime.type = "time";
    deadlineTime.value = todo.deadlineTime || "";
    deadlineTime.setAttribute("aria-label", "Due time");

    const storeDeadline = () => {
      todo.deadline = deadline.value;
      todo.deadlineTime = deadlineTime.value;
      // Only save and recolour: re-rendering would interrupt typing
      save("todos", todos);
      markDeadline(li, todo);
    };
    deadline.addEventListener("change", () => {
      // A time without a date makes no sense
      if (!deadline.value) deadlineTime.value = "";
      storeDeadline();
    });
    deadlineTime.addEventListener("change", () => {
      // Only a time given: today is meant
      if (deadlineTime.value && !deadline.value) deadline.value = dateKey(new Date());
      storeDeadline();
    });
    // A click opens the picker; typing still works
    for (const field of [deadline, deadlineTime]) {
      field.addEventListener("click", () => {
        try {
          field.showPicker();
        } catch {
          // Picker cannot be opened – keyboard input still works
        }
      });
    }
    deadlineRow.append("Due ", deadline, deadlineTime);

    const body = document.createElement("div");
    body.className = "todo-body";
    body.append(text, deadlineRow);

    const remove = document.createElement("button");
    remove.className = "delete";
    remove.textContent = "✕";
    remove.title = "Delete";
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
  // Only a time given: today is meant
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

// Keep overdue tasks up to date (but not while the user is typing)
setInterval(() => {
  if (!todoList.contains(document.activeElement)) {
    renderTodos();
  }
}, 60 * 1000);

/* ============================================================
   5. Notes: capture thoughts quickly
   ============================================================ */

const noteForm = document.getElementById("note-form");
const noteInput = document.getElementById("note-input");
const noteList = document.getElementById("note-list");

// Note: { id, text, createdAt }
let notes = load("notes", []);

function renderNotes() {
  noteList.replaceChildren();
  // Newest first
  for (const note of [...notes].reverse()) {
    const li = document.createElement("li");

    const text = document.createElement("p");
    text.textContent = note.text;

    const time = document.createElement("time");
    time.textContent = new Date(note.createdAt).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

    const remove = document.createElement("button");
    remove.className = "delete";
    remove.textContent = "✕";
    remove.title = "Delete";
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

// Enter saves, Shift+Enter adds a new line
noteInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    noteForm.requestSubmit();
  }
});

renderNotes();

/* ============================================================
   Keep several open tabs in sync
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
