/**
 * Trail Portal - GitHub API Integration
 *
 * Handles workflow_dispatch triggers and run status polling.
 * Uses GitHub REST API v3.
 */

const GitHubAPI = (() => {
  const API_BASE = "https://api.github.com";
  const WORKFLOW_FILE = "claude-update.yml";
  const POLL_INTERVAL = 15000; // 15 seconds

  /** Active polling timers, keyed by routine id */
  const _pollers = {};

  /** Make authenticated GitHub API request */
  async function request(method, path, body) {
    const token = getGitHubToken();
    if (!token) {
      throw new Error("GitHub token not configured. Open Settings to add your token.");
    }

    const options = {
      method,
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
      }
    };

    if (body) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_BASE}${path}`, options);

    if (!response.ok) {
      const errorBody = await response.text();
      let message = `GitHub API error: ${response.status}`;
      try {
        const parsed = JSON.parse(errorBody);
        message = parsed.message || message;
      } catch (e) { /* use default message */ }
      throw new Error(message);
    }

    // 204 No Content (e.g., dispatch success)
    if (response.status === 204) return null;

    return response.json();
  }

  /**
   * Trigger a workflow_dispatch event for the given routine.
   * The workflow must exist in the target repo at .github/workflows/claude-update.yml
   */
  async function triggerWorkflow(routine) {
    const repo = routine.repo;
    const ref = routine.branch || "main";

    await request("POST", `/repos/${repo}/actions/workflows/${WORKFLOW_FILE}/dispatches`, {
      ref,
      inputs: {
        routine_id: routine.id,
        routine_name: routine.name,
        prompt: routine.prompt,
        target_repo: repo
      }
    });

    return true;
  }

  /**
   * Get recent workflow runs for a repo, filtered by workflow file.
   * Returns the most recent runs.
   */
  async function getWorkflowRuns(repo, limit) {
    const count = limit || 10;
    const data = await request(
      "GET",
      `/repos/${repo}/actions/workflows/${WORKFLOW_FILE}/runs?per_page=${count}`
    );
    return data.workflow_runs || [];
  }

  /**
   * Get a specific workflow run by ID.
   */
  async function getWorkflowRun(repo, runId) {
    return request("GET", `/repos/${repo}/actions/runs/${runId}`);
  }

  /**
   * Find the most recent run triggered after a given timestamp.
   * Used to match a dispatch to its resulting run.
   */
  async function findRecentRun(repo, afterTimestamp) {
    const runs = await getWorkflowRuns(repo, 5);
    const after = new Date(afterTimestamp);

    for (const run of runs) {
      const created = new Date(run.created_at);
      if (created >= after) {
        return run;
      }
    }
    return null;
  }

  /**
   * Start polling for a workflow run's status.
   * Calls onUpdate(status, run) on each poll.
   * Stops when the run completes or fails.
   */
  function startPolling(routineId, repo, afterTimestamp, onUpdate) {
    // Stop any existing poller for this routine
    stopPolling(routineId);

    let runId = null;
    let attempts = 0;
    const maxFindAttempts = 20; // Give GitHub time to register the run

    const poll = async () => {
      try {
        if (!runId) {
          // Try to find the run
          attempts++;
          const run = await findRecentRun(repo, afterTimestamp);
          if (run) {
            runId = run.id;
            onUpdate(run.status, run);
          } else if (attempts >= maxFindAttempts) {
            onUpdate("not_found", null);
            stopPolling(routineId);
            return;
          } else {
            onUpdate("queued", null);
          }
        } else {
          // Poll the known run
          const run = await getWorkflowRun(repo, runId);
          onUpdate(run.status, run);

          if (run.status === "completed") {
            onUpdate(run.conclusion === "success" ? "completed" : "failure", run);
            stopPolling(routineId);
            return;
          }
        }
      } catch (err) {
        console.error(`Polling error for ${routineId}:`, err);
        onUpdate("error", null);
        stopPolling(routineId);
        return;
      }

      _pollers[routineId] = setTimeout(poll, POLL_INTERVAL);
    };

    // Start first poll after a brief delay (give GitHub time to process)
    _pollers[routineId] = setTimeout(poll, 3000);
  }

  /** Stop polling for a routine */
  function stopPolling(routineId) {
    if (_pollers[routineId]) {
      clearTimeout(_pollers[routineId]);
      delete _pollers[routineId];
    }
  }

  /** Check if a token is valid by fetching the authenticated user */
  async function validateToken() {
    const user = await request("GET", "/user");
    return user;
  }

  return {
    triggerWorkflow,
    getWorkflowRuns,
    getWorkflowRun,
    findRecentRun,
    startPolling,
    stopPolling,
    validateToken
  };
})();
