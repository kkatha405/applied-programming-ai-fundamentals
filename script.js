// Kleine Helfer für localStorage (gilt für alle neuen Tabs gemeinsam)
function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Speicher voll oder blockiert – die Seite funktioniert trotzdem weiter
  }
}

/* ============================================================
   1. Naturbilder, die sich automatisch abwechseln
   ============================================================ */

const IMAGE_INTERVAL_SECONDS = 30;

// Fotos von Unsplash. Eigene Bilder: URL hier ergänzen oder
// z. B. "images/mein-bild.jpg" eintragen und die Datei in den Ordner legen.
const IMAGES = [
  "1506744038136-46273834b3fb",
  "1501785888041-af3ef285b470",
  "1470071459604-3b5ec3a7fe05",
  "1441974231531-c6227db76b6e",
  "1469474968028-56623f02e42e",
  "1447752875215-b2761acb3c5d",
  "1433086966358-54859d0ed716",
  "1472214103451-9374bd1c798e",
  "1464822759023-fed622ff2c3b",
  "1507525428034-b723cf961d3e",
  "1426604966848-d7adac402bff",
  "1418065460487-3e41a6c84dc5",
  "1475924156734-496f6cac6ec1",
  "1439066615861-d1af74d74000",
  "1465146344425-f00d5f5c8f07",
  "1500530855697-b586d89ba3ee",
].map((id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1920&q=80`);

const bgLayers = [document.getElementById("bg-a"), document.getElementById("bg-b")];
let activeLayer = 0;
let imageIndex = Math.floor(Math.random() * IMAGES.length);
let imageTimer = null;

function showNextImage() {
  clearTimeout(imageTimer);
  imageIndex = (imageIndex + 1) % IMAGES.length;
  const url = IMAGES[imageIndex];

  // Erst vorladen, dann überblenden – so gibt es kein Flackern
  const img = new Image();
  img.onload = () => {
    const next = 1 - activeLayer;
    bgLayers[next].style.backgroundImage = `url("${url}")`;
    bgLayers[next].classList.add("visible");
    bgLayers[activeLayer].classList.remove("visible");
    activeLayer = next;
    imageTimer = setTimeout(showNextImage, IMAGE_INTERVAL_SECONDS * 1000);
  };
  // Bild nicht erreichbar (z. B. offline): kurz warten, dann das nächste versuchen
  img.onerror = () => {
    imageTimer = setTimeout(showNextImage, 5000);
  };
  img.src = url;
}

document.getElementById("bg-next").addEventListener("click", showNextImage);
showNextImage();

/* ============================================================
   3. Timer
   ============================================================ */

const timerPanel = document.querySelector(".timer");
const timerDisplay = document.getElementById("timer-display");
const timerMinutes = document.getElementById("timer-minutes");
const timerToggle = document.getElementById("timer-toggle");
const timerReset = document.getElementById("timer-reset");

const TIMER_DEFAULT = { duration: 25 * 60, remaining: 25 * 60, endAt: null };

// endAt = Zeitpunkt, an dem der Timer abläuft (null = pausiert).
// Dadurch läuft der Timer weiter, auch wenn der Tab geschlossen wird.
let timer = load("timer", TIMER_DEFAULT);

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.35, 0.7].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.3);
    });
  } catch {
    // Kein Ton möglich – die Anzeige blinkt trotzdem
  }
}

function renderTimer() {
  const running = timer.endAt !== null;
  const finished = !running && timer.remaining === 0;
  timerDisplay.textContent = formatTime(timer.remaining);
  timerToggle.textContent = running ? "Pause" : "Start";
  timerPanel.classList.toggle("done", finished);
  document.title = running ? `${formatTime(timer.remaining)} – Timer` : finished ? "Zeit ist um!" : "Neuer Tab";
}

function tickTimer() {
  if (timer.endAt === null) return;
  timer.remaining = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
  if (timer.remaining === 0) {
    timer.endAt = null;
    save("timer", timer);
    beep();
  }
  renderTimer();
}

function setTimerMinutes(minutes) {
  const clamped = Math.min(600, Math.max(1, Math.round(minutes) || 1));
  timerMinutes.value = clamped;
  timer = { duration: clamped * 60, remaining: clamped * 60, endAt: null };
  save("timer", timer);
  renderTimer();
}

timerToggle.addEventListener("click", () => {
  if (timer.endAt !== null) {
    // Pause: Restzeit merken
    timer.remaining = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
    timer.endAt = null;
  } else {
    if (timer.remaining === 0) {
      timer.remaining = timer.duration;
    }
    timer.endAt = Date.now() + timer.remaining * 1000;
  }
  save("timer", timer);
  renderTimer();
});

timerReset.addEventListener("click", () => setTimerMinutes(timer.duration / 60));

timerMinutes.addEventListener("change", () => setTimerMinutes(Number(timerMinutes.value)));

document.querySelectorAll(".chip[data-minutes]").forEach((chip) => {
  chip.addEventListener("click", () => setTimerMinutes(Number(chip.dataset.minutes)));
});

timerMinutes.value = Math.round(timer.duration / 60);
tickTimer();
renderTimer();
setInterval(tickTimer, 250);

/* ============================================================
   4. To-do-Liste
   ============================================================ */

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoList = document.getElementById("todo-list");
const todoCount = document.getElementById("todo-count");
const todoClear = document.getElementById("todo-clear");

let todos = load("todos", []);

function renderTodos() {
  todoList.replaceChildren();
  for (const todo of todos) {
    const li = document.createElement("li");
    li.classList.toggle("done", todo.done);

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = todo.done;
    checkbox.addEventListener("change", () => {
      todo.done = checkbox.checked;
      saveTodos();
    });

    const text = document.createElement("span");
    text.textContent = todo.text;

    const remove = document.createElement("button");
    remove.className = "delete";
    remove.textContent = "✕";
    remove.title = "Löschen";
    remove.addEventListener("click", () => {
      todos = todos.filter((item) => item.id !== todo.id);
      saveTodos();
    });

    li.append(checkbox, text, remove);
    todoList.append(li);
  }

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
  todos.push({ id: Date.now(), text, done: false });
  todoInput.value = "";
  saveTodos();
});

todoClear.addEventListener("click", () => {
  todos = todos.filter((todo) => !todo.done);
  saveTodos();
});

renderTodos();

/* ============================================================
   5. Uhr und Begrüßung
   ============================================================ */

const clock = document.getElementById("clock");
const greeting = document.getElementById("greeting");

function renderClock() {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

  const hour = now.getHours();
  const hello = hour < 5 ? "Gute Nacht" : hour < 11 ? "Guten Morgen" : hour < 18 ? "Guten Tag" : "Guten Abend";
  const date = now.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
  greeting.textContent = `${hello} · ${date}`;
}

renderClock();
setInterval(renderClock, 1000);

/* ============================================================
   Mehrere offene Tabs synchron halten
   ============================================================ */

window.addEventListener("storage", (event) => {
  if (event.key === "todos") {
    todos = load("todos", []);
    renderTodos();
  }
  if (event.key === "timer") {
    timer = load("timer", TIMER_DEFAULT);
    timerMinutes.value = Math.round(timer.duration / 60);
    renderTimer();
  }
});
