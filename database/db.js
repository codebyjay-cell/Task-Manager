const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "tasks.db"));
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL CHECK(length(trim(title)) > 0),
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending'
      CHECK(status IN ('Pending', 'In Progress', 'Completed')),
    priority TEXT NOT NULL DEFAULT 'Medium'
      CHECK(priority IN ('Low', 'Medium', 'High')),
    due_date TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const count = db.prepare("SELECT COUNT(*) AS total FROM tasks").get().total;
if (count === 0) {
  const insert = db.prepare(`
    INSERT INTO tasks (title, description, status, priority, due_date)
    VALUES (?, ?, ?, ?, ?)
  `);
  const seed = db.transaction(() => {
    insert.run("Complete assignment", "Finish the Task Manager technical assignment.", "In Progress", "High", "2026-12-08");
    insert.run("Review JavaScript basics", "Revise arrays, functions and DOM events.", "Pending", "Medium", "2026-12-10");
    insert.run("Update project README", "Add setup instructions and API documentation.", "Completed", "Low", "2026-12-02");
  });
  seed();
}

module.exports = db;