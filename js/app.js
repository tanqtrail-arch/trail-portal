/**
 * Trail Portal - Main Application
 *
 * Simple dashboard: click a card to copy a Claude Code prompt to clipboard.
 * No API keys, no tokens, no setup required.
 */

(function () {
  "use strict";

  let routines = loadRoutines();
  let history = loadHistory();
  let editingId = null;

  const $ = (sel) => document.querySelector(sel);
  const routinesGrid = $("#routines-grid");
  const historyList = $("#history-list");
  const previewModal = $("#preview-modal");
  const addModal = $("#add-modal");
  const toast = $("#toast");

  function init() {
    $("#today-date").textContent = new Date().toLocaleDateString("ja-JP", {
      year: "numeric", month: "long", day: "numeric", weekday: "short"
    });
    renderRoutines();
    renderHistory();
    updateStats();
    bindEvents();
  }

  // ===== Render =====
  function renderRoutines() {
    if (routines.length === 0) {
      routinesGrid.innerHTML = '<p class="empty-state">No routines. Click + to add one.</p>';
      return;
    }

    routinesGrid.innerHTML = routines.map((r) => `
      <div class="routine-card" data-id="${r.id}">
        <div class="card-header">
          <span class="card-icon">${getIconEmoji(r.icon)}</span>
          <span class="card-title">${esc(r.name)}</span>
        </div>
        <p class="card-description">${esc(r.description)}</p>
        <div class="card-actions">
          <button class="copy-btn" data-id="${r.id}">Copy Prompt</button>
          <button class="preview-btn" data-id="${r.id}">Preview</button>
          <button class="edit-btn" data-id="${r.id}">Edit</button>
          <button class="delete-btn" data-id="${r.id}">Del</button>
        </div>
      </div>
    `).join("");
  }

  function renderHistory() {
    const today = new Date().toDateString();
    const todayHistory = history.filter((h) => new Date(h.timestamp).toDateString() === today);

    if (todayHistory.length === 0) {
      historyList.innerHTML = '<p class="empty-state">No copies today. Click a routine to start.</p>';
      return;
    }

    historyList.innerHTML = todayHistory.map((h) => {
      const time = new Date(h.timestamp);
      const timeStr = time.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
      return `
        <div class="history-item">
          <span class="history-icon">${getIconEmoji(h.icon)}</span>
          <span class="history-name">${esc(h.name)}</span>
          <span class="history-time">${timeStr}</span>
          <span class="history-status">Copied</span>
        </div>
      `;
    }).join("");
  }

  function updateStats() {
    $("#total-routines").textContent = routines.length;
    const today = new Date().toDateString();
    const todayCount = history.filter((h) => new Date(h.timestamp).toDateString() === today).length;
    $("#today-completed").textContent = todayCount;
    const last = history[0];
    if (last) {
      const t = new Date(last.timestamp);
      $("#last-update").textContent = t.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
    }
  }

  // ===== Events =====
  function bindEvents() {
    routinesGrid.addEventListener("click", (e) => {
      const id = e.target.dataset.id;
      if (!id) return;

      if (e.target.classList.contains("copy-btn")) { copyPrompt(id, e.target); }
      else if (e.target.classList.contains("preview-btn")) { previewPrompt(id); }
      else if (e.target.classList.contains("edit-btn")) { openEditModal(id); }
      else if (e.target.classList.contains("delete-btn")) { deleteRoutine(id); }
    });

    $("#modal-copy").addEventListener("click", () => {
      const text = $("#modal-prompt-text").value;
      navigator.clipboard.writeText(text);
      previewModal.classList.add("hidden");
      showToast("Copied!");
    });
    $("#modal-cancel").addEventListener("click", () => previewModal.classList.add("hidden"));

    $("#add-routine-btn").addEventListener("click", () => openAddModal());
    $("#add-confirm").addEventListener("click", saveRoutine);
    $("#add-cancel").addEventListener("click", () => addModal.classList.add("hidden"));

    [previewModal, addModal].forEach((m) => {
      m.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        previewModal.classList.add("hidden");
        addModal.classList.add("hidden");
      }
    });
  }

  // ===== Copy =====
  async function copyPrompt(routineId, btn) {
    const routine = routines.find((r) => r.id === routineId);
    if (!routine) return;

    try {
      await navigator.clipboard.writeText(routine.prompt);

      btn.textContent = "Copied!";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = "Copy Prompt";
        btn.classList.remove("copied");
      }, 2000);

      history.unshift({
        id: Date.now().toString(),
        routineId: routine.id,
        name: routine.name,
        icon: routine.icon,
        timestamp: new Date().toISOString()
      });
      saveHistory(history);
      renderHistory();
      updateStats();
      showToast("Copied! Paste into Claude Code");
    } catch (err) {
      // Fallback: open preview modal
      previewPrompt(routineId);
    }
  }

  // ===== Preview =====
  function previewPrompt(routineId) {
    const routine = routines.find((r) => r.id === routineId);
    if (!routine) return;
    $("#modal-title").textContent = routine.name;
    $("#modal-prompt-text").value = routine.prompt;
    previewModal.classList.remove("hidden");
  }

  // ===== Add / Edit =====
  function openAddModal() {
    editingId = null;
    $("#add-modal-title").textContent = "Add New Routine";
    $("#add-name").value = "";
    $("#add-icon").value = "rocket";
    $("#add-description").value = "";
    $("#add-prompt").value = "";
    addModal.classList.remove("hidden");
  }

  function openEditModal(routineId) {
    const routine = routines.find((r) => r.id === routineId);
    if (!routine) return;
    editingId = routineId;
    $("#add-modal-title").textContent = "Edit Routine";
    $("#add-name").value = routine.name;
    $("#add-icon").value = routine.icon;
    $("#add-description").value = routine.description;
    $("#add-prompt").value = routine.prompt;
    addModal.classList.remove("hidden");
  }

  function saveRoutine() {
    const name = $("#add-name").value.trim();
    const icon = $("#add-icon").value;
    const description = $("#add-description").value.trim();
    const prompt = $("#add-prompt").value.trim();

    if (!name || !prompt) {
      alert("Name and Prompt are required.");
      return;
    }

    if (editingId) {
      const routine = routines.find((r) => r.id === editingId);
      if (routine) {
        routine.name = name;
        routine.icon = icon;
        routine.description = description;
        routine.prompt = prompt;
      }
    } else {
      routines.push({
        id: "routine-" + Date.now(),
        name, icon, description, prompt
      });
    }

    saveRoutines(routines);
    renderRoutines();
    updateStats();
    addModal.classList.add("hidden");
    editingId = null;
  }

  // ===== Delete =====
  function deleteRoutine(routineId) {
    const routine = routines.find((r) => r.id === routineId);
    if (!routine || !confirm(`"${routine.name}" を削除しますか？`)) return;
    routines = routines.filter((r) => r.id !== routineId);
    saveRoutines(routines);
    renderRoutines();
    updateStats();
  }

  // ===== Utils =====
  function esc(str) {
    const d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }

  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.remove("hidden");
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.classList.add("hidden"), 300);
    }, 2500);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
