// Data is saved in the browser's localStorage under this key.
const STORAGE_KEY = "habit_heatmap_tracker_v1";

// Default state if the user has never used the app before.
let state = loadState();
let timerInterval = null;
let elapsedSeconds = 0;

// DOM elements
const habitSelect = document.getElementById("habitSelect");
const newHabitInput = document.getElementById("newHabitInput");
const addHabitBtn = document.getElementById("addHabitBtn");
const timerDisplay = document.getElementById("timerDisplay");
const startPauseBtn = document.getElementById("startPauseBtn");
const saveSessionBtn = document.getElementById("saveSessionBtn");
const resetTimerBtn = document.getElementById("resetTimerBtn");
const manualMinutes = document.getElementById("manualMinutes");
const manualLogBtn = document.getElementById("manualLogBtn");
const dailyTotalEl = document.getElementById("dailyTotal");
const weeklyTotalEl = document.getElementById("weeklyTotal");
const monthlyTotalEl = document.getElementById("monthlyTotal");
const heatmapGrid = document.getElementById("heatmapGrid");
const heatmapTooltip = document.getElementById("heatmapTooltip");

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  return {
    activeHabit: "DSA",
    // logs[habitName][YYYY-MM-DD] = total minutes logged on that day
    logs: {
      DSA: {},
      "Web Dev": {},
    },
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(totalSeconds) {
  const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

// Intensity: every 0.5 hour (30 mins) increases level from 0 up to 4.
function getIntensityLevel(minutes) {
  if (!minutes || minutes <= 0) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 90) return 3;
  return 4;
}

function logMinutes(minutes) {
  if (minutes <= 0) return;
  const habit = state.activeHabit;
  if (!state.logs[habit]) state.logs[habit] = {};
  const todayKey = getDateKey();
  state.logs[habit][todayKey] = (state.logs[habit][todayKey] || 0) + minutes;
  saveState();
  renderAll();
}

function renderHabitSelect() {
  habitSelect.innerHTML = "";
  Object.keys(state.logs).forEach((habit) => {
    const option = document.createElement("option");
    option.value = habit;
    option.textContent = habit;
    if (habit === state.activeHabit) option.selected = true;
    habitSelect.appendChild(option);
  });
}

function renderStats() {
  const habitLogs = state.logs[state.activeHabit] || {};
  const now = new Date();
  const todayKey = getDateKey(now);

  // Start of current week (Sunday)
  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(now.getDate() - now.getDay());

  // Start of current month
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  let dailyMins = habitLogs[todayKey] || 0;
  let weeklyMins = 0;
  let monthlyMins = 0;

  for (const [dateStr, mins] of Object.entries(habitLogs)) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const entryDate = new Date(y, m - 1, d);
    if (entryDate >= weekStart) weeklyMins += mins;
    if (entryDate >= monthStart) monthlyMins += mins;
  }

  dailyTotalEl.textContent = `${(dailyMins / 60).toFixed(1)} hrs`;
  weeklyTotalEl.textContent = `${(weeklyMins / 60).toFixed(1)} hrs`;
  monthlyTotalEl.textContent = `${(monthlyMins / 60).toFixed(1)} hrs`;
}

function renderHeatmap() {
  heatmapGrid.innerHTML = "";
  const habitLogs = state.logs[state.activeHabit] || {};
  const totalDays = 26 * 7; // 26 weeks
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getDateKey(d);
    const mins = habitLogs[key] || 0;
    const level = getIntensityLevel(mins);

    const cell = document.createElement("div");
    cell.className = `cell level-${level}`;
    const hrs = (mins / 60).toFixed(2);
    cell.title = `${key}: ${hrs} hrs`;

    cell.addEventListener("mouseenter", () => {
      heatmapTooltip.textContent = `${key} — ${hrs} hrs (${mins} mins) on ${state.activeHabit}`;
    });

    heatmapGrid.appendChild(cell);
  }
}

function renderAll() {
  renderHabitSelect();
  renderStats();
  renderHeatmap();
}

// Event Listeners
habitSelect.addEventListener("change", (e) => {
  state.activeHabit = e.target.value;
  saveState();
  renderAll();
});

addHabitBtn.addEventListener("click", () => {
  const name = newHabitInput.value.trim();
  if (!name) return;
  if (!state.logs[name]) state.logs[name] = {};
  state.activeHabit = name;
  newHabitInput.value = "";
  saveState();
  renderAll();
});

startPauseBtn.addEventListener("click", () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    startPauseBtn.textContent = "Resume";
  } else {
    timerInterval = setInterval(() => {
      elapsedSeconds += 1;
      timerDisplay.textContent = formatTime(elapsedSeconds);
      saveSessionBtn.disabled = elapsedSeconds < 60;
    }, 1000);
    startPauseBtn.textContent = "Pause";
  }
});

saveSessionBtn.addEventListener("click", () => {
  const mins = Math.max(1, Math.round(elapsedSeconds / 60));
  logMinutes(mins);
  clearInterval(timerInterval);
  timerInterval = null;
  elapsedSeconds = 0;
  timerDisplay.textContent = "00:00:00";
  startPauseBtn.textContent = "Start";
  saveSessionBtn.disabled = true;
});

resetTimerBtn.addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  elapsedSeconds = 0;
  timerDisplay.textContent = "00:00:00";
  startPauseBtn.textContent = "Start";
  saveSessionBtn.disabled = true;
});

manualLogBtn.addEventListener("click", () => {
  const mins = Number(manualMinutes.value);
  if (!mins || mins <= 0) return;
  logMinutes(mins);
  manualMinutes.value = "";
});

// Initial render
renderAll();
