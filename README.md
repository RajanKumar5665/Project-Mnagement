# TaskFlow

A project and task management app: projects, tasks, a Kanban board, calendar, analytics, activity feed, comments, and team roles.

**Stack:** React 18 + Vite + Tailwind (frontend) · Express 5 + MongoDB/Mongoose (backend) · JWT auth

## Getting started

Requirements: Node 20+ and MongoDB (local install or Atlas).

```bash
npm install
npm install --prefix frontend
```

Create a `.env` file in the project root:

```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/taskflow
JWT_SECRET=change-me-to-a-long-random-string
JWT_EXPIRES_IN=1d
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
APP_URL=http://localhost:5173
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
SMTP_FROM=TaskFlow <no-reply@example.com>
```

Configure these SMTP values with your email provider to enable **Forgot password**. Reset links expire after 30 minutes; reset tokens are stored hashed and can only be used once.

### Development

```bash
npm run dev:all      # API on :5001 and the web app on :5173 together
# or in two terminals:
npm run dev          # API (auto-restarts)
npm run client       # web app
```

Open http://localhost:5173. The Vite dev server proxies `/api` to the API.

### Production

```bash
npm run build        # builds frontend/dist
npm start            # Express serves the API and the built app on :5001
```

## How it works

1. **Team leader signs up** on the website and picks their role title (Team Leader, Pod Leader, Manager, or their own).
2. **Creates a project** with a start date, deadline and milestones (the timeline), then on the project page clicks **Add members**. Each member gets an account,
   and the team leader receives their login details to send them.
3. **Assigns tasks** to members (the **Assign** button next to each member, or **Assign task**).
4. **Members log in** to their own dashboard and see only their tasks. They click **Start**, do the work,
   then **Submit for review**.
5. **The team leader reviews**: **Approve** marks the task Done; **Request changes** sends it back with a note
   that the member sees on their dashboard.

Task statuses: `To do` -> `In progress` -> `In review` -> `Done`

The project page shows the **timeline** to everyone: days left, milestones, and whether the team is on track
(time used vs. work done). Members' **Profile** shows their projects, completed tasks and what they're working on now.

## Roles

| Role        | Can do |
|-------------|--------|
| Member      | See and update only their own tasks (start, submit for review, comment). Cannot create projects or tasks, or mark work Done. |
| Team leader | Create projects, add members, assign tasks, approve work or request changes, see analytics. Manages the members they added. |
| Admin       | Everything, across all teams and projects. Can change roles. |

The **first account that signs up becomes the admin**; every later sign-up is a team leader.
To promote an existing account to admin from the command line:

```bash
npm run make-admin -- someone@example.com
```

## Keyboard shortcuts

- `/` focuses search
- `N` assigns a new task (team leaders)
- `Esc` closes dialogs
- `Ctrl+Enter` sends a comment
