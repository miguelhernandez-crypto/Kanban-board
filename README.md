# Kanban Board — ITS 252 Final Project

A multi-user task management website built by Miguel Hernandez with Codex assistance. Users create private boards, organize tasks into columns, invite registered teammates and save their work in Supabase PostgreSQL.

- **Live website:** https://kanban-board-gules-phi.vercel.app
- **Source code:** https://github.com/miguelhernandez-crypto/Kanban-board
- **Development plan:** [PLAN.md](PLAN.md)
- **Development rules:** [AGENTS.md](AGENTS.md)
- **Submission deadline:** December 17, 2026, at 10:30 AM America/New_York.

## Features

- Email/password registration, login, logout and protected pages.
- Multiple boards; only owners and invited teammates can access a board.
- New boards automatically receive To Do, In Progress and Done columns.
- Owners can rename/delete boards and add/rename columns.
- Participants can create, view, edit and delete tasks with required title, description, assignee and due date.
- Drag cards between columns or reorder within a column; positions persist in the database.
- Keyboard dragging, Escape cancellation and a separate Move task form.
- Owner invitations by a registered teammate's exact email; duplicate invitations do not create duplicate memberships.
- Removing a teammate revokes access and reassigns their tasks on that board to the owner.
- Responsive layout with horizontal column scrolling.
- Concurrent moves reject outdated ordering and display a retry message.

Invitations grant immediate access to an existing account; they do not send email or an invitation code. Shared changes appear after refreshing. Real-time updates, comments, activity logs, WIP limits, column deletion/reordering and ownership transfer are outside this project's scope. Additional sizing/background changes were declined by the student.

## Technology stack and architecture

Next.js App Router, React, TypeScript, Tailwind CSS, Supabase Authentication, PostgreSQL, GitHub and Vercel. Dragging uses `@dnd-kit/react`. Supabase clients use `@supabase/ssr` and `@supabase/supabase-js`. Versions are recorded in [package.json](package.json) and [package-lock.json](package-lock.json); use Node.js 24 as specified in `.nvmrc`.

Next.js renders pages and verifies sessions on the server. Client components handle forms, dialogs and dragging. Server actions validate input and call authorized PostgreSQL functions using the signed-in user's session. Supabase stores accounts and persistent records. Vercel hosts the website independently of the local development server.

| Folder | Purpose |
| --- | --- |
| `src/app` | Login, registration, dashboard, board pages and shared layouts |
| `src/actions` | Authenticated server actions for application changes |
| `src/components` | Forms, dialogs and Kanban interaction |
| `src/lib` | Supabase clients, validation and card ordering helpers |
| `src/types` | Database and RPC TypeScript definitions |
| `supabase/migrations` | Ordered schema, permissions and database functions |
| `supabase/tests` | Transactional database regression tests |
| `tests` | Authentication, task-validation and ordering unit tests |
| `scripts` | Read-only Supabase connection diagnostic |

## Installation and environment setup

Install Node.js 24 and Git, and have a Supabase project available. Clone the source:

```sh
git clone https://github.com/miguelhernandez-crypto/Kanban-board.git
cd Kanban-board
npm ci
cp .env.example .env.local
```

If using nvm, run `nvm install` and `nvm use` in the project folder. Edit the new `.env.local` file with your own Supabase project's values:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_replace-with-your-project-key
NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000
```

The first two variables are required. `NEXT_PUBLIC_SITE_URL` is retained in the environment template but is not read by the current application; login uses relative application redirects. Use the base Supabase HTTPS project URL without `/rest/v1/`. Use the publishable key, never an administrative secret/service-role key. `.env.local` is ignored by Git; only the placeholder `.env.example` is committed.

In Supabase Authentication, enable email/password signups. This project's tested configuration has Confirm email OFF and a minimum password length of six. Email confirmation, custom SMTP and anonymous sign-ins are not used. Existing deployed accounts use the deployed Supabase project; a new Supabase project starts with separate accounts and data.

## Database schema and setup

Exactly five application tables are used; Supabase manages `auth.users` separately.

| Table | Fields and relationships |
| --- | --- |
| `users` | `id` UUID primary key referencing `auth.users.id`; unique normalized `email`; `name` |
| `boards` | `id` UUID primary key; `name`; `owner_id` references `users.id` |
| `board_members` | Composite primary key (`board_id`, `user_id`); foreign keys to boards/users; `role` is owner or member |
| `columns` | `id` UUID primary key; `board_id` references boards; `title`; nonnegative `position` unique within the board |
| `cards` | `id` UUID primary key; `column_id` references columns; `title`, `description`; `assignee_id` references users; `due_date` date; nonnegative `position` unique within the column |

All listed fields are required. An Auth trigger creates/synchronizes profiles without storing passwords in application tables. Assignees must belong to the card's board. Board deletion cascades to its memberships, columns and cards. Removing a member first reassigns their board tasks to the owner. Owner membership must match `boards.owner_id`; ownership transfer is disabled.

For a **new database**, run these files in Supabase SQL Editor as separate queries, once each, in this order:

1. [Schema and security](supabase/migrations/202612140001_schema_and_security.sql)
2. [Board management](supabase/migrations/202612150002_board_management.sql)
3. [Column management](supabase/migrations/202612150003_column_management.sql)
4. [Task management](supabase/migrations/202612150004_card_management.sql)
5. [Card movement](supabase/migrations/202612150005_card_movement.sql)
6. [Board membership](supabase/migrations/202612150006_board_members.sql)

The existing deployed project already has these migrations applied. Do not rerun initial migrations on that database. Run each matching script in `supabase/tests` as a separate complete query, including its final ROLLBACK. The scripts create fixture accounts/records and roll back all fixture changes; they simulate authenticated/anonymous database roles and user identities.

## Security and persistence

RLS is enabled on every application table. Reads are restricted to authorized board participants, with profiles limited to self/shared-board participants. Raw application table writes are revoked. Narrow database functions explicitly verify identity, role and board relationships before changing records. Security-definer functions use fixed search paths and restricted execution grants.

Owners manage settings, columns and membership. Owners and teammates manage cards. Anonymous users and outsiders cannot access board data. Unauthorized board URLs return 404; logged-out protected requests redirect to login. Validation runs in forms, server actions and database constraints/functions.

Board mutations lock the board row. Moves compare expected source/destination ordering before atomically updating `column_id` and positions. An outdated move is rejected and the saved board reloaded for retry. Sensitive credentials are not required by the application. Persistent data is stored in PostgreSQL, independent of browser memory or the local server.

## Running locally

After configuring the environment and database:

```sh
npm run dev
```

Open http://127.0.0.1:3000. Register an account, create a board, add tasks and invite another registered account. Use separate browsers or an Incognito session to test two accounts; normal tabs share login cookies.

For a local production build:

```sh
npm run build
npm start
```

The local scripts bind to `127.0.0.1`. The public Vercel website works without either local command running. Restart the development server after changing environment variables.

## Validation and test results

```sh
npm run lint
npm run typecheck
npm run test:auth
npm run test:cards
npm run test:order
npm run check:supabase
npm run build
```

Codex ran lint, TypeScript and all 17 unit tests successfully. The production build passed with `npm run build -- --webpack`; the default Turbopack build encountered process/port restrictions in the Codex environment. Those local checks ran on Node.js 25.2.1; a separate local Node.js 24 run was not recorded. The student subsequently deployed successfully on Vercel.

Student-reported verification on December 15–16, 2026:

- All six SQL stage test files passed in Supabase, with fixture changes rolled back.
- Registration/login/logout, wrong-password rejection, required task-field validation and logged-out protection worked.
- Board management, default columns, column addition/renaming, task CRUD, assignees and dates worked.
- Dragging, reordering, Escape cancellation, keyboard dragging and Move task worked; order survived refresh and application restart.
- Separate Chrome/Safari accounts verified invitations, shared changes after refresh, owner permissions, removal, access denial, task reassignment and reinvitation.
- Concurrent outdated moves were rejected; the revised conflict banner appeared and retry succeeded.
- Responsive browser preview and the public website worked; the public site remained available after the local server stopped.
- A Mac-and-phone test confirmed saved changes could be accessed across physical devices.

**Still unverified:** the professor's exact two-laptop test, interrupted-network recovery, explicit session-expiry and duplicate-registration scenarios, and a dedicated phone touch-drag test. The Mac-and-phone result is recorded separately from the two-laptop requirement. SQL role simulations and manual browser tests are not a comprehensive automated JWT/API security audit.

To complete the professor's two-laptop test:

1. Open the public URL on laptop A as the owner and laptop B as an invited teammate.
2. Create/assign/move a task on A; refresh B and verify fields and position.
3. Edit/reorder a task on B; refresh A and verify the saved result.
4. Record the date, devices, browsers and outcome. Real-time updates are not required.

## Deployment

The student pushed the repository to GitHub and imported its `main` branch into Vercel through the Vercel GitHub App. The project uses the Next.js preset, root directory `./`, Hobby hosting and these environment variables in Production/Preview:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Vercel supports the project's Node.js 24 engine range. The build completed and deployment was marked Ready. An initial domain request returned DEPLOYMENT_NOT_FOUND; subsequent direct-deployment and production-domain checks worked in the student's browsers. The public login and saved workspace were verified with the local server stopped.

To deploy another copy: import your repository into Vercel, select Next.js and root `./`, configure the required environment variables and deploy. Use an already configured Supabase project, or apply the ordered migrations to a new one. No optional Vercel storage integration is needed. Check that an unauthenticated visitor can reach the application's login page without a Vercel login wall. Push future changes to `main` to trigger a new deployment. Environment-variable changes require a new deployment.

## Three-minute demonstration

Use prepared test data and two registered accounts. Suggested sequence:

- **0:00–0:25:** Open the public URL, log in and explain the website's purpose.
- **0:25–0:55:** Create/open a board, show the default columns and add/rename a column.
- **0:55–1:35:** Create/edit a task with description, assignee and due date; drag/reorder and refresh to show persistence.
- **1:35–2:20:** Invite a registered teammate and show shared changes after refreshing on the other device.
- **2:20–2:45:** Explain owner permissions and demonstrate removal blocking access while preserving/reassigning tasks.
- **2:45–3:00:** Show GitHub and summarize Supabase Auth, the five tables, RLS and Vercel hosting.

The student will present the demonstration to the professor. Completion has not yet been recorded.

## Contributions

### Codex developed

Codex drafted the plan/documentation, application configuration and source code: authentication/session handling; dashboard/board management; column forms; task CRUD; drag/keyboard/form-based movement; invitations/removal; validation; typed Supabase clients; schema/RLS/transactional functions; and unit/database tests. Codex fixed the occupied-column drag crash and made conflict feedback prominent, ran local checks and guided setup/deployment.

### Miguel Hernandez contributed

Miguel supplied the professor's requirements, reviewed and approved stages, chose the project scope and invitation behavior, required all task fields, and chose the six-character password minimum without email verification. He installed dependencies, created/configured Supabase, applied migrations, ran SQL tests, created real test accounts and performed the reported browser/device checks. He configured Git identity, created the GitHub repository, uploaded the code and configured/deployed Vercel with guided instructions. He reported bugs and verified fixes.

No independently edited application source changes by the student have been recorded. This distinguishes setup, testing and design decisions from code authored with Codex assistance. The first source upload used one consolidated commit after author identity was configured; separate historical stage commits were not created.
