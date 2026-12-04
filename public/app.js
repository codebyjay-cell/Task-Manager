const API = "/api/tasks";
const elements = {
  taskList: document.getElementById("taskList"),
  loading: document.getElementById("loading"),
  emptyState: document.getElementById("emptyState"),
  message: document.getElementById("message"),
  dialog: document.getElementById("taskDialog"),
  form: document.getElementById("taskForm"),
  formError: document.getElementById("formError")
};

let messageTimer;

function showMessage(text, type = "success") {
  elements.message.textContent = text;
  elements.message.className = `message ${type}`;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => elements.message.classList.add("hidden"), 3500);
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function formatDate(date) {
  if (!date) return "No due date";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  });
}

function getFilters() {
  const params = new URLSearchParams();
  const search = document.getElementById("searchInput").value.trim();
  const status = document.getElementById("statusFilter").value;
  const priority = document.getElementById("priorityFilter").value;
  const sort = document.getElementById("sortFilter").value;
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  if (priority) params.set("priority", priority);
  if (sort) params.set("sort", sort);
  return params.toString();
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.message || "Request failed.");
    error.details = result.errors || {};
    throw error;
  }
  return result;
}

async function loadTasks() {
  elements.loading.classList.remove("hidden");
  elements.taskList.innerHTML = "";
  elements.emptyState.classList.add("hidden");
  try {
    const result = await request(`${API}?${getFilters()}`);
    renderTasks(result.data);
    document.getElementById("visibleCount").textContent = `${result.count} ${result.count === 1 ? "task" : "tasks"}`;
    await loadStats();
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    elements.loading.classList.add("hidden");
  }
}

async function loadStats() {
  // Summary counts are intentionally calculated from all stored tasks, not filtered results.
  const result = await request(API);
  const tasks = result.data;
  document.getElementById("totalCount").textContent = tasks.length;
  document.getElementById("pendingCount").textContent = tasks.filter(t => t.status === "Pending").length;
  document.getElementById("progressCount").textContent = tasks.filter(t => t.status === "In Progress").length;
  document.getElementById("completedCount").textContent = tasks.filter(t => t.status === "Completed").length;
}

function renderTasks(tasks) {
  if (!tasks.length) {
    elements.emptyState.classList.remove("hidden");
    return;
  }
  elements.taskList.innerHTML = tasks.map(task => {
    const statusClass = task.status.toLowerCase().replaceAll(" ", "-");
    const priorityClass = task.priority.toLowerCase();
    return `
      <article class="task-card">
        <div>
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
          <p class="task-description">${escapeHtml(task.description || "No description added.")}</p>
          <div class="task-meta">
            <span class="pill status-${statusClass}">${escapeHtml(task.status)}</span>
            <span class="pill priority-${priorityClass}">${escapeHtml(task.priority)} priority</span>
            <span class="due-date">◷ ${escapeHtml(formatDate(task.dueDate))}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="icon-btn" data-action="edit" data-id="${task.id}">✎ Edit</button>
          <button class="icon-btn delete" data-action="delete" data-id="${task.id}">⌫ Delete</button>
        </div>
      </article>`;
  }).join("");
}

function openDialog(task = null) {
  elements.form.reset();
  elements.formError.classList.add("hidden");
  document.getElementById("taskId").value = task?.id || "";
  document.getElementById("dialogTitle").textContent = task ? "Edit task" : "Create a task";
  document.getElementById("title").value = task?.title || "";
  document.getElementById("description").value = task?.description || "";
  document.getElementById("status").value = task?.status || "Pending";
  document.getElementById("priority").value = task?.priority || "Medium";
  document.getElementById("dueDate").value = task?.dueDate || "";
  elements.dialog.showModal();
  document.getElementById("title").focus();
}

async function editTask(id) {
  try {
    const result = await request(`${API}/${id}`);
    openDialog(result.data);
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function deleteTask(id) {
  if (!confirm("Are you sure you want to delete this task? This action cannot be undone.")) return;
  try {
    const result = await request(`${API}/${id}`, { method: "DELETE" });
    showMessage(result.message);
    await loadTasks();
  } catch (error) {
    showMessage(error.message, "error");
  }
}

elements.taskList.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.dataset.id;
  if (button.dataset.action === "edit") editTask(id);
  if (button.dataset.action === "delete") deleteTask(id);
});

elements.form.addEventListener("submit", async event => {
  event.preventDefault();
  elements.formError.classList.add("hidden");
  const id = document.getElementById("taskId").value;
  const payload = {
    title: document.getElementById("title").value.trim(),
    description: document.getElementById("description").value.trim(),
    status: document.getElementById("status").value,
    priority: document.getElementById("priority").value,
    dueDate: document.getElementById("dueDate").value || null
  };

  const saveButton = document.getElementById("saveTaskBtn");
  saveButton.disabled = true;
  saveButton.textContent = "Saving...";
  try {
    const result = await request(id ? `${API}/${id}` : API, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload)
    });
    elements.dialog.close();
    showMessage(result.message);
    await loadTasks();
  } catch (error) {
    const fieldErrors = Object.values(error.details || {});
    elements.formError.textContent = fieldErrors.length ? fieldErrors.join(" ") : error.message;
    elements.formError.classList.remove("hidden");
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Save task";
  }
});

document.getElementById("addTaskBtn").addEventListener("click", () => openDialog());
document.getElementById("emptyAddBtn").addEventListener("click", () => openDialog());
document.getElementById("closeDialog").addEventListener("click", () => elements.dialog.close());
document.getElementById("cancelDialog").addEventListener("click", () => elements.dialog.close());

let searchTimer;
document.getElementById("searchInput").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadTasks, 250);
});
["statusFilter", "priorityFilter", "sortFilter"].forEach(id => {
  document.getElementById(id).addEventListener("change", loadTasks);
});

loadTasks();