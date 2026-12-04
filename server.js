const express = require("express");
const path = require("path");
const db = require("./database/db");

const app = express();
const PORT = process.env.PORT || 5000;
const ALLOWED_STATUSES = ["Pending", "In Progress", "Completed"];
const ALLOWED_PRIORITIES = ["Low", "Medium", "High"];

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function validateTask(body) {
  const errors = {};
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const status = body.status || "Pending";
  const priority = body.priority || "Medium";
  const dueDate = body.dueDate || null;

  if (!title) errors.title = "Title is required.";
  else if (title.length > 100) errors.title = "Title must be 100 characters or fewer.";
  if (description.length > 500) errors.description = "Description must be 500 characters or fewer.";
  if (!ALLOWED_STATUSES.includes(status)) errors.status = "Choose a valid status.";
  if (!ALLOWED_PRIORITIES.includes(priority)) errors.priority = "Choose a valid priority.";
  if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) errors.dueDate = "Due date must be a valid YYYY-MM-DD date.";

  return {
    errors,
    values: { title, description, status, priority, dueDate }
  };
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /api/tasks?search=&status=&priority=&sort=
app.get("/api/tasks", (req, res, next) => {
  try {
    const { search = "", status = "", priority = "", sort = "newest" } = req.query;
    const conditions = [];
    const params = [];

    if (search.trim()) {
      conditions.push("title LIKE ?");
      params.push(`%${search.trim()}%`);
    }
    if (status && ALLOWED_STATUSES.includes(status)) {
      conditions.push("status = ?");
      params.push(status);
    }
    if (priority && ALLOWED_PRIORITIES.includes(priority)) {
      conditions.push("priority = ?");
      params.push(priority);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderBy = sort === "dueDate" ? "due_date IS NULL, due_date ASC" :
      sort === "title" ? "title COLLATE NOCASE ASC" : "created_at DESC";

    const tasks = db.prepare(`
      SELECT id, title, description, status, priority,
             due_date AS dueDate, created_at AS createdAt, updated_at AS updatedAt
      FROM tasks ${where} ORDER BY ${orderBy}
    `).all(...params);

    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (error) {
    next(error);
  }
});

// GET /api/tasks/:id
app.get("/api/tasks/:id", (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid task ID." });

    const task = db.prepare(`
      SELECT id, title, description, status, priority,
             due_date AS dueDate, created_at AS createdAt, updated_at AS updatedAt
      FROM tasks WHERE id = ?
    `).get(id);

    if (!task) return res.status(404).json({ success: false, message: "Task not found." });
    res.json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
});

// POST /api/tasks
app.post("/api/tasks", (req, res, next) => {
  try {
    const { errors, values } = validateTask(req.body);
    if (Object.keys(errors).length) {
      return res.status(400).json({ success: false, message: "Please correct the highlighted fields.", errors });
    }

    const result = db.prepare(`
      INSERT INTO tasks (title, description, status, priority, due_date)
      VALUES (@title, @description, @status, @priority, @dueDate)
    `).run(values);

    const task = db.prepare("SELECT id, title, description, status, priority, due_date AS dueDate, created_at AS createdAt, updated_at AS updatedAt FROM tasks WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: "Task created successfully.", data: task });
  } catch (error) {
    next(error);
  }
});

// PUT /api/tasks/:id
app.put("/api/tasks/:id", (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid task ID." });

    const existing = db.prepare("SELECT id FROM tasks WHERE id = ?").get(id);
    if (!existing) return res.status(404).json({ success: false, message: "Task not found." });

    const { errors, values } = validateTask(req.body);
    if (Object.keys(errors).length) {
      return res.status(400).json({ success: false, message: "Please correct the highlighted fields.", errors });
    }

    db.prepare(`
      UPDATE tasks
      SET title = @title, description = @description, status = @status,
          priority = @priority, due_date = @dueDate,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `).run({ ...values, id });

    const task = db.prepare("SELECT id, title, description, status, priority, due_date AS dueDate, created_at AS createdAt, updated_at AS updatedAt FROM tasks WHERE id = ?").get(id);
    res.json({ success: true, message: "Task updated successfully.", data: task });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/tasks/:id
app.delete("/api/tasks/:id", (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: "Invalid task ID." });

    const result = db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
    if (!result.changes) return res.status(404).json({ success: false, message: "Task not found." });

    res.json({ success: true, message: "Task deleted successfully." });
  } catch (error) {
    next(error);
  }
});

// Fallback for unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "API endpoint not found." });
});

// Central error handler
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ success: false, message: "Something went wrong on the server." });
});

app.listen(PORT, () => {
  console.log(`Task Manager is running at http://localhost:${PORT}`);
});