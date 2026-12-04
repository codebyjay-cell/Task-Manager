# TaskFlow – Task Manager

A full-stack task management application built for the Full-Stack Developer technical assignment (Assignment 1).

## Features

- Create, view, edit and delete tasks
- Task title, description, status, priority and due date
- Search by title
- Filter by status and priority
- Sort by newest, due date or title
- Delete confirmation
- Server-side validation and clear API error responses
- Responsive desktop and mobile layout
- SQLite persistence and sample tasks

## Technology

- Frontend: HTML5, CSS3, Vanilla JavaScript
- Backend: Node.js and Express
- Database: SQLite using better-sqlite3

## Prerequisites

1. Node.js 20 or later (LTS recommended)
2. npm (installed with Node.js)
3. Visual Studio Code
4. Git (for GitHub submission)

Check installation in the VS Code terminal:

```bash
node -v
npm -v
git --version
```

## Setup and run

1. Extract the project ZIP.
2. Open the extracted `task-manager-assignment` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Install dependencies:

```bash
npm install
```

5. Start the application:

```bash
npm start
```

6. Open this address in your browser:

```text
http://localhost:5000
```

The SQLite database is created automatically at `database/tasks.db` the first time the server starts. Three sample tasks are inserted only when the database is empty. The database file is excluded from Git; the schema is provided in `database/schema.sql`.

For development with automatic server restart:

```bash
npm run dev
```

## Project structure

```text
task-manager-assignment/
├── database/
│   ├── db.js
│   └── schema.sql
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## API endpoints

Base URL: `http://localhost:5000/api/tasks`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/tasks` | List tasks |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

### List query parameters

- `search`: partial title search
- `status`: `Pending`, `In Progress`, or `Completed`
- `priority`: `Low`, `Medium`, or `High`
- `sort`: `newest`, `dueDate`, or `title`

Example:

```text
GET /api/tasks?search=assignment&status=Pending&priority=High
```

### Example request body

```json
{
  "title": "Prepare project report",
  "description": "Complete the report and review it.",
  "status": "In Progress",
  "priority": "High",
  "dueDate": "2026-12-15"
}
```

The title is required. The server validates title and description length, accepted status and priority values, and due-date format. Invalid input returns HTTP 400; a missing task returns HTTP 404.

## Database

The `tasks` table contains:

- `id` – primary key
- `title` – required task title
- `description` – task details
- `status` – Pending / In Progress / Completed
- `priority` – Low / Medium / High
- `due_date` – optional date
- `created_at` – creation timestamp
- `updated_at` – last update timestamp

## Testing checklist

Test these scenarios before submission:

1. Create a task with all fields.
2. Try to create a task without a title.
3. Edit the title, status and priority of a task.
4. Delete a task and test both Cancel and OK in the confirmation.
5. Search for a task by part of its title.
6. Filter by each status and priority.
7. Refresh the browser and verify saved tasks remain.
8. Try an invalid task ID using `/api/tasks/99999`.
9. Check the layout at desktop and mobile widths.

## GitHub submission

Create a **public** GitHub repository named `task-manager-assignment`. From the project folder, run:

```bash
git init
git add .
git commit -m "Build full-stack task manager assignment"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/task-manager-assignment.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username. Do not commit `node_modules`, `database/tasks.db`, passwords or API keys.

Include screenshots of the dashboard, create/edit form, and filtered task list in your submission. You can create a `screenshots` folder in the repository and add the images.

## Before you submit

- Run the app from a fresh terminal using the README steps.
- Verify every feature in the testing checklist.
- Confirm the GitHub repository is public.
- Add screenshots or a short screen recording.
- Be ready to explain the frontend-to-backend API flow, SQLite storage, validation, error handling and one challenge you solved.
