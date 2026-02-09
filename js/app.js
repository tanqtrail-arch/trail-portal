/**
 * Trail Portal - Main Application
 *
 * Orchestrates the dashboard: renders routine cards, handles user interactions,
 * triggers GitHub Actions workflows, and displays status updates.
 */

(function () {
  "use strict";

  // ===== State =====
  let routines = loadRoutines();
  let history = loadHistory();
  const runningRoutines = new Map(); // routineId -> status

  // ===== DOM References =====
  const $ = (sel) => document.querySelector(sel);
  const routinesGrid = $("#routines-grid");
  const historyList = $("#history-list");
  const settingsPanel = $("#settings-panel");
  const confirmModal = $("#confirm-modal");
  const addModal = $("#add-modal");

  // ===== Initialization =====
  function init() {
    renderRoutines();
    renderHistory();
    updateStats();
    bindEvents();
    checkToken();
  }

  // ===== Token Check =====
  async function checkToken() {
    const token = getGitHubToken();
    const indicator = $("#status-indicator");
    if (!token) {
      indicator.className = "status-dot offline";
      return;
    }
    try {
      await GitHubAPI.validateToken();
      indicator.className = "status-dot online";
    } catch (e) {
      indicator.className = "status-dot offline";
    }
  }

  // ===== Render Routine Cards =====
  function renderRoutines() {
    if (routines.length === 0) {
      routinesGrid.innerHTML = '<p class="empty-state">No routines configured. Click + to add one.</p>';
      return;
    }

    routinesGrid.innerHTML = routines.map((r) => {
      const status = runningRoutines.get(r.id) || "";
      const statusClass = status === "in_progress" ? "is-running"
        : status === "completed" ? "is-success"
        : status === "failure" ? "is-failed"
        : "";
      const btnClass = status === "in_progress" || status === "queued" ? "running"
        : status === "completed" ? "success"
        : status === "failure" ? "failed"
        : "";
      const btnText = status === "in_progress" || status === "queued" ? "Running..."
        : status === "completed" ? "Done"
        : status === "failure" ? "Failed"
        : "Run";
      const disabled = status === "in_progress" || status === "queued" ? "disabled" : "";

      return `
        <div class="routine-card ${statusClass}" data-id="${r.id}">
          <div class="card-header">
            <span class="card-icon">${getIconEmoji(r.icon)}</span>
            <span class="card-title">${escapeHtml(r.name)}</span>
          </div>
          <p class="card-description">${escapeHtml(r.description)}</p>
          <div class="card-meta">
            <span class="repo-badge">${escapeHtml(r.repo)}</span>
            <span>${r.branch || "main"}</span>
          </div>
          <div class="card-actions">
            <button class="run-btn ${btnClass}" data-id="${r.id}" ${disabled}>${btnText}</button>
            <button class="delete-btn" data-id="${r.id}" title="Delete">Del</button>
          </div>
          <div class="card-status-bar"></div>
        </div>
      `;
    }).join("");
  }

  // ===== Render History =====
  function renderHistory() {
    if (history.length === 0) {
      historyList.innerHTML = '<p class="empty-state">No runs yet. Click a routine button to start.</p>';
      return;
    }

    historyList.innerHTML = history.slice(0, 20).map((h) => {
      const time = new Date(h.timestamp);
      const timeStr = time.toLocaleString("ja-JP", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
      return `
        <div class="history-item">
          <span class="history-icon">${getIconEmoji(h.icon)}</span>
          <span class="history-name">${escapeHtml(h.name)}</span>
          <span class="history-time">${timeStr}</span>
          <span class="history-status ${h.status}">${statusLabel(h.status)}</span>
        </div>
      `;
    }).join("");
  }

  function statusLabel(status) {
    const labels = {
      queued: "Queued",
      in_progress: "Running",
      completed: "Success",
      failure: "Failed",
      error: "Error",
      not_found: "Not Found"
    };
    return labels[status] || status;
  }

  // ===== Update Stats =====
  function updateStats() {
    $("#total-routines").textContent = routines.length;
    $("#running-count").textContent = [...runningRoutines.values()].filter(
      (s) => s === "in_progress" || s === "queued"
    ).length;

    const today = new Date().toDateString();
    $("#today-completed").textContent = history.filter(
      (h) => new Date(h.timestamp).toDateString() === today && h.status === "completed"
    ).length;

    const lastRun = history[0];
    if (lastRun) {
      const t = new Date(lastRun.timestamp);
      $("#last-update").textContent = t.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
    }
  }

  // ===== Event Bindings =====
  function bindEvents() {
    // Settings
    $("#settings-btn").addEventListener("click", openSettings);
    $("#close-settings").addEventListener("click", closeSettings);
    $("#save-settings").addEventListener("click", saveSettings);
    $("#toggle-token").addEventListener("click", toggleTokenVisibility);

    // Confirm modal
    $("#modal-cancel").addEventListener("click", () => confirmModal.classList.add("hidden"));
    $("#modal-confirm").addEventListener("click", executeConfirmed);

    // Add routine modal
    $("#add-routine-btn").addEventListener("click", openAddModal);
    $("#add-cancel").addEventListener("click", () => addModal.classList.add("hidden"));
    $("#add-confirm").addEventListener("click", addRoutine);

    // Delegated events for routine cards
    routinesGrid.addEventListener("click", (e) => {
      const runBtn = e.target.closest(".run-btn");
      if (runBtn && !runBtn.disabled) {
        const id = runBtn.dataset.id;
        openConfirmModal(id);
        return;
      }

      const delBtn = e.target.closest(".delete-btn");
      if (delBtn) {
        const id = delBtn.dataset.id;
        deleteRoutine(id);
      }
    });

    // Close modals on backdrop click
    [confirmModal, addModal].forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.add("hidden");
      });
    });

    // Keyboard: Escape closes modals/settings
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        confirmModal.classList.add("hidden");
        addModal.classList.add("hidden");
        closeSettings();
      }
    });
  }

  // ===== Settings =====
  function openSettings() {
    $("#github-token").value = getGitHubToken();
    $("#github-owner").value = getGitHubOwner();
    settingsPanel.classList.remove("hidden");
    // Animate in
    requestAnimationFrame(() => settingsPanel.classList.add("visible"));
  }

  function closeSettings() {
    settingsPanel.classList.remove("visible");
    setTimeout(() => settingsPanel.classList.add("hidden"), 250);
  }

  function saveSettings() {
    setGitHubToken($("#github-token").value.trim());
    setGitHubOwner($("#github-owner").value.trim());
    closeSettings();
    checkToken();
  }

  function toggleTokenVisibility() {
    const input = $("#github-token");
    const btn = $("#toggle-token");
    if (input.type === "password") {
      input.type = "text";
      btn.textContent = "Hide";
    } else {
      input.type = "password";
      btn.textContent = "Show";
    }
  }

  // ===== Confirm Modal =====
  let pendingRoutineId = null;

  function openConfirmModal(routineId) {
    const routine = routines.find((r) => r.id === routineId);
    if (!routine) return;

    if (!getGitHubToken()) {
      openSettings();
      return;
    }

    pendingRoutineId = routineId;
    $("#modal-title").textContent = `Execute: ${routine.name}`;
    $("#modal-description").textContent = `This will trigger Claude Code on ${routine.repo} (${routine.branch || "main"} branch).`;
    $("#modal-prompt-text").value = routine.prompt;
    confirmModal.classList.remove("hidden");
  }

  async function executeConfirmed() {
    if (!pendingRoutineId) return;

    const routine = routines.find((r) => r.id === pendingRoutineId);
    if (!routine) return;

    confirmModal.classList.add("hidden");

    // Update UI to running state
    runningRoutines.set(routine.id, "queued");
    renderRoutines();
    updateStats();

    const triggerTime = new Date().toISOString();

    // Add to history
    const historyEntry = {
      id: Date.now().toString(),
      routineId: routine.id,
      name: routine.name,
      icon: routine.icon,
      status: "queued",
      timestamp: triggerTime
    };
    history.unshift(historyEntry);
    saveHistory(history);
    renderHistory();

    try {
      await GitHubAPI.triggerWorkflow(routine);

      // Start polling for the workflow run
      GitHubAPI.startPolling(routine.id, routine.repo, triggerTime, (status, run) => {
        runningRoutines.set(routine.id, status);

        // Update history entry
        const entry = history.find((h) => h.id === historyEntry.id);
        if (entry) {
          entry.status = status;
          if (run && run.html_url) {
            entry.url = run.html_url;
          }
          saveHistory(history);
        }

        renderRoutines();
        renderHistory();
        updateStats();

        // Clear running state after completion
        if (status === "completed" || status === "failure" || status === "error" || status === "not_found") {
          setTimeout(() => {
            runningRoutines.delete(routine.id);
            renderRoutines();
            updateStats();
          }, 5000);
        }
      });
    } catch (err) {
      runningRoutines.set(routine.id, "failure");
      historyEntry.status = "error";
      saveHistory(history);
      renderRoutines();
      renderHistory();
      updateStats();

      setTimeout(() => {
        runningRoutines.delete(routine.id);
        renderRoutines();
        updateStats();
      }, 5000);

      console.error("Failed to trigger workflow:", err);
      alert(`Error: ${err.message}`);
    }

    pendingRoutineId = null;
  }

  // ===== Add Routine =====
  function openAddModal() {
    // Clear form
    $("#add-name").value = "";
    $("#add-icon").value = "";
    $("#add-repo").value = "";
    $("#add-branch").value = "";
    $("#add-description").value = "";
    $("#add-prompt").value = "";
    addModal.classList.remove("hidden");
  }

  function addRoutine() {
    const name = $("#add-name").value.trim();
    const icon = $("#add-icon").value.trim() || "rocket";
    const repo = $("#add-repo").value.trim();
    const branch = $("#add-branch").value.trim() || "main";
    const description = $("#add-description").value.trim();
    const prompt = $("#add-prompt").value.trim();

    if (!name || !repo || !prompt) {
      alert("Name, Repository, and Prompt are required.");
      return;
    }

    const newRoutine = {
      id: "routine-" + Date.now(),
      name,
      icon,
      repo,
      branch,
      description,
      prompt
    };

    routines.push(newRoutine);
    saveRoutines(routines);
    renderRoutines();
    updateStats();
    addModal.classList.add("hidden");
  }

  // ===== Delete Routine =====
  function deleteRoutine(routineId) {
    const routine = routines.find((r) => r.id === routineId);
    if (!routine) return;
    if (!confirm(`Delete "${routine.name}"?`)) return;

    routines = routines.filter((r) => r.id !== routineId);
    saveRoutines(routines);
    GitHubAPI.stopPolling(routineId);
    runningRoutines.delete(routineId);
    renderRoutines();
    updateStats();
  }

  // ===== Utility =====
  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ===== Boot =====
  document.addEventListener("DOMContentLoaded", init);
})();
