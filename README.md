# Kanban Board — Web Development Final Project

A multi-user project management website in development, designed to use persistent Supabase PostgreSQL storage. Stage 4 database setup and SQL tests passed in Supabase. Stage 5 registration, login, logout and protected workspace are implemented. The student confirmed the signed-in profile screen, persistence after refresh, logout and login with a real account. Stage 6 board screens and RPC source are implemented, and the student reported successful migration execution; the database security tests passed in the student-provided screenshot; the student also confirmed the requested browser board-management checks passed. Node.js 24 verification and commits remain outstanding. Nothing is deployed.

- Development plan and acceptance checklist: [PLAN.md](PLAN.md)
- Implementation rules: [AGENTS.md](AGENTS.md)
- Deadline: December 17, 2026, 10:30 AM America/New_York.
- GitHub repository URL: pending repository creation.
- Public website URL: pending deployment.

## Technology stack

Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth, PostgreSQL, GitHub and Vercel. Installed versions: Next.js 16.4.6, React/React DOM 19.3.1, TypeScript 5.9.3, Tailwind/PostCSS integration 4.3.5 and ESLint 9.39.5. ESLint 9 is deprecated; migration to supported ESLint 10 is pending a successful download and compatibility checks. Stage 3 installed @supabase/ssr 0.12.7 and @supabase/supabase-js 2.120.0; package-lock.json is synchronized. Stage 5 uses native form/server validation and Node's built-in test runner without additional packages. dnd-kit React and Playwright come in their planned stages.

## Planned features

- Email/password registration, login and logout.
- Private and shared boards; multiple boards per user.
- Automatic To Do, In Progress and Done columns.
- Owner-controlled column creation and renaming.
- Task creation, viewing, editing and deletion with required title, description, assignee and due date.
- Drag-and-drop movement and reordering saved in PostgreSQL.
- Owner invitations by existing registered user's email, granting immediate access without an invitation email.
- Responsive desktop/mobile interfaces and public deployment.

Comments, activity logs, WIP limits, real-time updates and Project 2 are not included.

## Installation and running

Use Node.js **24 LTS** (specified in .nvmrc and package.json). The machine's default Node.js 25.2.1 is outside the selected project version. If you use nvm, run `nvm install` and `nvm use` inside this directory; otherwise install Node.js 24 using your preferred version manager.

From this project directory, install the locked dependencies:

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. The home page opens /login. Create an account at /register; successful signup/login opens the protected /dashboard workspace. The public Supabase environment settings must be configured. The dashboard now includes Create board and links to available boards; apply the Stage 6 migration before creating boards. Clean installations use `npm ci` with package-lock.json.

Available verification commands:

```sh
npm run lint
npm run typecheck
npm run test:auth
npm run test:cards
npm run test:order
npm run build
```

To serve a successful production build, run `npm start`. Both development and production start scripts bind to 127.0.0.1 for local use. Automated browser/database test scripts will be added in Stage 11.

In the Codex execution environment, default Turbopack builds fail on process/port permissions and development mode hits file-watcher failures. The built-in fallback `npm run build -- --webpack` passed; `npm start -- --port 3001` then served the page successfully. Webpack development mode also hit watcher limits here. Separately, the student ran npm run dev successfully in Terminal and confirmed the page loads at http://127.0.0.1:3000. Do not interpret these results as a verified Node.js 24 or browser layout test.

Prerequisites for later stages: supported Node.js LTS/npm, Git, GitHub, Supabase and Vercel accounts, two test email addresses for separate registered accounts.

## Environment setup

.env.example contains placeholders. During Stage 3, copy it to .env.local and supply your actual project values; do not overwrite an existing configured file. Variables:

| Variable | Purpose |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Supabase project endpoint |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Public client key; authorization is enforced in PostgreSQL |
| NEXT_PUBLIC_SITE_URL | Local or deployed application origin |

Keep actual values in untracked .env.local and Vercel environment settings. Never commit passwords, access tokens or secret/service-role keys. The application does not need an administrative Supabase key. No SMTP setup is required.

### Stage 3: hosted project setup

1. Create a separate Supabase project named Kanban Board in your account and wait until it is ready. Keep the database password in your password manager, not source code or chat. The student created the Kanban project; its URL and publishable key are saved only in ignored .env.local. The student confirmed the Auth settings endpoint returns HTTP 200. Email/password settings and email delivery remain unverified.
2. From the project's Connect dialog, copy the HTTPS project URL and publishable key (sb_publishable_ prefix) into .env.local. Use NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000 for this development setup.
3. In Authentication → Sign In / Providers, enable new-user signup and the Email provider. Set Confirm email OFF so registration does not require email delivery. Leave anonymous sign-ins and manual linking OFF. Keep the default minimum password length of 6, per the student's decision.
4. Keep the local Site URL at http://127.0.0.1:3000. The previously discussed /auth/confirm redirect entries are unused in this simplified flow; no confirmation handler is needed. Add the production Site URL in Stage 12.
5. No custom SMTP, email sender account or email-delivery test is required. Those were extra assistant recommendations removed from scope.
6. Run `npm run check:supabase`. It checks Auth settings and Auth health with the public key without creating users, tables or records. Both endpoints returned HTTP 200 in the student's Terminal. Data API table access is deferred to Stage 4 because the OpenAPI root requires a secret key.
7. Restart Next.js after environment changes. Prepare versioned migrations and database security in Stage 4; registration/login screens are Stage 5.

Prepared files: src/lib/supabase/config.ts validates public settings; client.ts creates browser clients; server.ts creates per-request cookie clients; proxy.ts prepares session refresh and private cache headers. The session helper is now wired into src/proxy.ts for authentication and protected routes. Protected pages also verify the current user on the server. No login, board or public diagnostic page is added in Stage 3.

If check:supabase reports missing settings, populate .env.local. If it reports HTTP 401/403, check the project/key pair and project status. On DNS/timeout failure, check connectivity. Never paste an administrative key  into the application to fix connectivity.

Reference: [Supabase cookie-client setup](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs).

## Database schema and setup

Exactly five application tables are planned:

| Table | Columns |
| --- | --- |
| users | id, email, name |
| boards | id, name, owner_id |
| board_members | board_id, user_id, role |
| columns | id, board_id, title, position |
| cards | id, column_id, title, description, assignee_id, due_date, position |

users.id references Supabase auth.users. Membership has a composite primary key; other tables use UUID IDs. Boards own columns and memberships; columns own cards. All card fields are required. RLS controls reads; authorized transactional database functions control writes. Owners manage board settings/members/columns; participants manage tasks.

The student reported that the Stage 4 schema migration succeeded in Supabase on December 15 (Success. No rows returned). The student also reported PASS for the Stage 4 security/integrity script, with all fixtures rolled back. Migration/test instructions:

1. Open [the schema migration](supabase/migrations/202612140001_schema_and_security.sql), copy its entire contents, and paste into a new query in this project's Supabase SQL Editor. Run as the postgres role. Run the migration once; do not rerun it after success. The transaction creates exactly the five tables, constraints, profile triggers, RLS read policies and restricted privileges. No extra application tables or optional features are added.
2. After the migration succeeds, open [the database tests](supabase/tests/stage4_security.sql) and run the entire file as a separate postgres query. It creates temporary fixture records, assumes authenticated/anonymous database roles, checks isolation and constraints, and rolls back all fixture changes. Expected final result: `PASS: Stage 4 security and integrity checks; all fixtures rolled back.` If it fails, stop and share the error. No fixture accounts are intended for login.
3. In Table Editor confirm that users, boards, board_members, columns and cards exist with RLS enabled. TypeScript schema types in src/types/database.ts mirror the migration and are used by the Supabase clients.

The SQL tests exercise RLS under database roles with simulated user subjects. Actual signed-in JWT/API tests remain for Stage 5 onward; SQL Editor's privileged connection alone does not validate an API login. The student ran the SQL tests successfully in Supabase SQL Editor. They were not executed from Codex because no PostgreSQL executable, Supabase CLI, Docker or connected database session is available here.

At this stage only authorized reads are allowed; raw application writes are intentionally denied. Board creation with default columns and individually authorized write RPCs are added in Stages 6–10, before their matching screens. Do not loosen grants or policies to make unfinished features work. The only account setup change reported by the student since the connection test is Confirm email OFF; email delivery remains out of scope.

## Stage 5 browser acceptance test

The student confirmed the core real-account flow: profile display, refresh persistence, logout and login. Duplicate accounts, second-account isolation and expired sessions still need integration testing. Restart the development server after adding src/proxy.ts: stop it with Ctrl+C, then run `npm run dev`.

1. Open http://127.0.0.1:3000/register and create an account with a name, email and matching password of at least 6 characters. With Confirm email OFF, signup should open /dashboard immediately and show the profile name/email.
2. Refresh and confirm the user stays signed in. Open a second tab and verify the same session.
3. Log out. In an incognito window, opening /dashboard should redirect to /login. After logging out in the original window, refreshing protected content must also return to login.
4. Log in using the new account. A wrong password must show an error; valid credentials must return to the workspace.
5. Try duplicate registration, blank/invalid inputs and mismatched passwords. Confirm errors are clear and no password is echoed in error messages.
6. Create a second account in a separate browser session. Confirm both profiles remain separate. Session expiry/refresh and actual authenticated API isolation still need explicit testing; do not count the anonymous HTTP smoke test as proof of these.

The built HTTP smoke tests passed for /login, /register, private cache headers and anonymous /dashboard redirects. Lint, TypeScript, validation tests and the Webpack build passed on Node.js 25.2.1. The student completed the basic real-account browser checks. No real user was created from Codex; real credentials should only be entered in the local website. No email delivery or confirmation callback is required.

## Stage 6: board setup and acceptance

Apply the new [board-management migration](supabase/migrations/202612150002_board_management.sql) once in a NEW Supabase SQL Editor query, after the Stage 4 migration. This adds three database functions, not tables, and does not delete existing boards. The delete function only runs when explicitly called later. Do not rerun the initial Stage 4 schema migration.

Terminal shortcut to copy the Stage 6 migration:

```sh
pbcopy < "$HOME/Desktop/2026- 2027 Junior Year/ITS 252/kanban-board/supabase/migrations/202612150002_board_management.sql"
```

After migration success, run [the Stage 6 SQL tests](supabase/tests/stage6_boards.sql) as a separate query. Run the entire file, including ROLLBACK. It checks multiple boards, default column names/order, owner membership, name rejection, owner rename, member/outsider mutation denial, anonymous creation denial and deletion cascade. All fixtures are rolled back. The student reported successful Stage 6 migration execution (Success. No rows returned); the student then supplied a screenshot showing PASS for the Stage 6 security/creation/deletion tests with all fixtures rolled back.

Then test in the website:

1. Log in and refresh /dashboard. Click Create board, enter a project name and submit. It should open the board with To Do, In Progress and Done horizontally.
2. Refresh to confirm the name and columns persist. Return with All boards, create another board and confirm both appear.
3. Rename a board and verify its name updates on both dashboard and board page after refresh.
4. Create a disposable board and test Cancel on deletion, then confirm deletion. Only that board and its children should be removed.
5. A second account must not see private boards or open their URLs. Shared-member owner-only controls are also covered by SQL fixtures; invitation UI is Stage 10.

Local lint, type checking, six auth regression tests, board-name/UUID validation and Webpack build passed. The SQL RPC migration was applied successfully according to the student; the student-provided screenshot confirms its SQL tests passed. The student showed a real board with default columns and confirmed refresh persistence, rename, multiple boards and disposable-board deletion work. Task card CRUD, column management and dragging come in Stages 7–9; the Stage 6 board page displays columns only.

## Stage 7: column setup and acceptance

Run [the column-management migration](supabase/migrations/202612150003_column_management.sql) once in a new Supabase SQL Editor query after the earlier migrations. It adds two authorized functions without new tables or dependencies. Then run [the Stage 7 SQL tests](supabase/tests/stage7_columns.sql) in a separate query, including the final ROLLBACK. Expected result: `PASS: Stage 7 column creation, renaming and permissions; all fixtures rolled back.` The student reported successful migration execution in Supabase; the student subsequently reported that the separate Stage 7 test script passed with fixtures rolled back.

Terminal shortcut for the migration:

```sh
pbcopy < "$HOME/Desktop/2026- 2027 Junior Year/ITS 252/kanban-board/supabase/migrations/202612150003_column_management.sql"
```

After SQL checks pass, refresh an owned board. Find Add column at the right end of the horizontal columns (scroll right on small screens), enter Review and submit. It must append after existing columns. Click Rename under a column heading, enter its new name and Save. Refresh to confirm the new title and order persist. Test Cancel and blank/oversized input. Renaming must preserve column IDs and any existing tasks; SQL fixtures test task preservation. Members/outsiders must not be able to add or rename, even with direct RPC requests. Two-session concurrent additions still need a live concurrency test; the functions serialize them using a board-row lock and unique positions.

Local lint, type checking, six auth regression tests, title validation checks and the Webpack build passed. Migration application succeeded according to the student. The student reported that SQL permission/integrity tests passed; the student confirmed the live column-add/rename and persistence checks work. No column deletion or column reordering is included. Task card CRUD is Stage 8.

## Stage 8: task setup and acceptance

Run [the task migration](supabase/migrations/202612150004_card_management.sql) once in a new Supabase SQL Editor query after the earlier migrations. It adds create_card, update_card and delete_card; it does not create tables or delete existing tasks merely by being applied. Then run [the Stage 8 SQL tests](supabase/tests/stage8_cards.sql) in a separate query, including ROLLBACK. Expected final result: `PASS: Stage 8 task CRUD, assignment, dates and permissions; all fixtures rolled back.` The student reported successful Stage 8 migration execution; the student subsequently reported that the separate Stage 8 SQL tests passed. The student then confirmed live task creation, editing, deletion and refresh persistence work.

Copy the migration in Terminal:

```sh
pbcopy < "$HOME/Desktop/2026- 2027 Junior Year/ITS 252/kanban-board/supabase/migrations/202612150004_card_management.sql"
```

After SQL tests pass, refresh a board and click Add task within a column. Fill title, description, assignee and due date. Submit and refresh: all fields and the card position must persist. Click the task title to view/edit its full description and other fields; Save changes should preserve its column/order. Close without saving must discard unsaved edits when reopening. Delete a disposable task using its confirmation checkbox and verify unrelated tasks remain. Add multiple tasks and delete a middle one; remaining positions must remain consecutive.

Assignee options contain only current board participants. Before invitations are implemented in Stage 10, an owner-only board offers just the owner's account. Owners and teammates can manage tasks; outsiders and anonymous users are denied. Dates are date-only strings with no timezone conversion; past dates are allowed. Descriptions are plain text. Moving/reordering is Stage 9; task metadata editing does not move a card yet.

Local lint, type checking, six auth tests, four card input tests and the Webpack production build passed. Tests cover required fields, length limits, invalid assignees, file inputs, impossible dates and leap days. The student reported successful Stage 8 SQL tests. The student confirmed the requested real browser task workflows passed; cross-session race checks remain for later verification. No package installation is needed for Stage 8.

Design follow-up requested by the student: taller columns, board sizing to fit the viewport and background adjustments after mandatory functionality is complete. Those changes have not been implemented yet.

## Stage 9: movement setup and acceptance

The new source requires @dnd-kit/react (current React API, not legacy core/sortable packages). Run `npm install @dnd-kit/react` from the project directory to synchronize package-lock.json. The student installed version 0.5.4 successfully and synchronized package-lock.json, with zero reported vulnerabilities. Stage 9 lint, type checking and the Webpack production build passed. No helpers or legacy drag packages are needed.

Prepared migration: [card movement](supabase/migrations/202612150005_card_movement.sql). Apply once in a new Supabase SQL Editor query after earlier migrations. Prepared tests: [Stage 9 movement](supabase/tests/stage9_movement.sql); run the entire file, including ROLLBACK, as a separate query. Expected result: `PASS: Stage 9 card movement, ordering and stale-state rejection; all fixtures rolled back.` The student reported successful Stage 9 migration execution; the student subsequently reported that the separate movement test script passed with fixtures rolled back.

`npm run test:order` runs seven pure ordering tests. The occupied-column removeChild crash was patched by preventing automatic DOM reparenting, using a separate DragOverlay and resolving the destination from a saved snapshot. All 17 unit tests, lint, type checking and Webpack build passed after the patch. The student subsequently reported that everything is working and requested the next stage. Core movement is accepted; explicit keyboard/touch, cancellation, network-failure and concurrent-session browser checks remain for Stage 11.

After dependency and SQL checks pass:

1. Create at least three tasks. Drag by the Drag handle to reorder within To Do, then refresh and verify exact saved order.
2. Move a task to an empty column and into the middle of a populated column. Move the last task out of a column. Refresh each time.
3. Focus a Drag handle: Space picks up, arrows move, Space drops and Escape cancels. Verify canceled/outside drops do not persist a move. Test touch dragging and horizontal scrolling on mobile.
4. Open a task and use its separate Move task form to choose a column and a one-based position. Saving task text remains a separate action. Test that this alternative preserves all existing fields.
5. Use two tabs: change order in one and try a move based on stale data in the other. The second move must reject and reload, without lost/duplicated cards. SQL fixtures simulate stale source/order conditions; a real two-session race remains untested.
6. Interrupt the network during save, then reconnect/refresh. Optimistic display must not become the source of truth; verify the database's actual saved result. Local moves are disabled while saving.

The movement function locks the board and validates expected UUID arrays before writing. Unauthorized and cross-board moves are rejected. No new tables or real-time subscriptions are added. Styling/background work remains deferred.

## Stage 10: teammate invitations

Local validation passed: lint, TypeScript, all 17 existing unit tests and the Webpack production build. The membership SQL tests are prepared but have not been executed against Supabase yet.

Apply [membership migration](supabase/migrations/202612150006_board_members.sql) once in a new SQL Editor query after earlier migrations. Then run the entire [membership test](supabase/tests/stage10_members.sql) separately, including ROLLBACK. Expected result: `PASS: Stage 10 invitations, removal, reassignment and permissions; all fixtures rolled back.` Hosted execution and browser acceptance are pending.

Open a board and select Teammates. Only the owner can invite an existing registered email or remove a teammate. Access is immediate; no email is sent. Unknown emails must register first. Duplicate invitations are harmless. Removal reassigns that member's tasks on this board to the owner in the same transaction. Other boards are unaffected. No new tables or dependencies are added.

Browser acceptance uses two real accounts in separate browser sessions:

1. Before invitation, account B cannot see or open account A's board.
2. As owner A, invite B. Refresh B's dashboard and open the shared board.
3. As B, create/edit/move a task and assign it to a board participant. Refresh A to verify persistence. B must not have owner controls.
4. As A, test duplicate and unknown email messages. Remove B after assigning a task to B. Verify the task is now assigned to A, and B loses access after refresh.
5. Invite B again and verify restored access. Complete the deployed two-laptop test in Stage 12.

Codex prepared the membership actions, dialog, typed RPC definitions, migration and rollback tests. The student reviews the changes, applies hosted SQL and performs browser acceptance.

## Deployment

Source repository destination: https://github.com/miguelhernandez-crypto/Kanban-board. Upload and deployment have not yet been verified. Git author identity is configured; earlier stages were not committed individually, so the first upload uses a consolidated commit.

Stage 12 will connect GitHub to Vercel, configure production environment variables, apply reviewed migrations, and update Supabase Site URL and Site URL configuration. Verify production HTTPS access without a Vercel login wall, authentication, task saves and invitations. Provider-specific setup steps and the actual public URL will be recorded after validation.

## Testing and two-laptop test

December 16 student-reported checks: conflict feedback appeared and retry succeeded; logged-out access required login; incorrect password rejected, correct password accepted; required task fields blocked incomplete saves. Public two-device testing, actual phone touch and interrupted-network recovery remain pending.

Stage 10 acceptance: the student reported successful hosted membership migration and PASS for the rollback SQL tests. Using Chrome and Safari with separate real accounts, the student verified invitations, shared task creation/deletion/movement after refresh, removal denying the old board URL (404), disappearance from the dashboard, task preservation and reassignment to the owner, and reinvitation. Teammates cannot change column names; owner column additions/renames appear after refresh. Stage 10 browser feature checks passed as reported.

Stage 11 progress (student reports): boards/tasks/order survived stopping and restarting the app; responsive mobile preview, horizontal access and task forms work; Move task works in mobile preview; Escape cancels without saving; keyboard dragging persists. Actual phone touch, interrupted-network recovery, expired-session and duplicate registration checks remain unverified. Concurrent Chrome/Safari moves left only the first saved move, preserving both tasks, but no conflict message was noticed. A UI patch separates errors from the saving status and displays a persistent bordered banner that scrolls into view. Browser conflict-message retesting is pending. Public deployment and the actual two-laptop test remain pending. Invitation emails/codes and real-time updates remain on hold.


Six authentication validation tests now run with `npm run test:auth`. Stage 2 static checks validate configuration JSON, required files, scripts and Git ignore rules. Lint and type checking passed, as did `npm run build -- --webpack` and a production HTTP 200 smoke check validating the heading, metadata and generated asset references. These checks ran on Node.js 25.2.1, not the required Node.js 24. The student confirmed the starter page loads in their browser; responsive and accessibility checks are not yet recorded. Planned later checks cover authentication, board/column/card workflows, assignment/dates, persisted order, direct unauthorized requests, concurrent moves, responsive layouts and public deployment.

Stage 3 checks: lint passed; direct configuration checks rejected missing settings, secret keys, insecure URLs, URL paths and embedded credentials, and accepted valid public settings. check:supabase originally reported absent configuration correctly. The student subsequently supplied the project URL and publishable key, which are now saved in ignored .env.local. Codex network requests failed, but the student confirmed Auth settings returns HTTP 200 from Terminal. The original Data API root check incorrectly treated an expected publishable-key 401 as a connection failure; it now uses the documented Auth health endpoint. A mocked regression check confirmed public-key headers and no secret-only endpoint requests. The student reran the revised checker: Auth settings and Auth health both returned HTTP 200. No users, tables or records were created. After installing Supabase packages, lint, type checking and the Webpack production build passed on Node.js 25.2.1. Database-table access and hosted Auth configuration remain pending; email delivery is out of scope; the live Auth settings and health checks passed.

1. Owner on laptop A creates a board and invites the registered user on laptop B.
2. B refreshes to open the board.
3. A creates, assigns and moves a task; B refreshes to verify fields and position.
4. B edits/reorders the task; A refreshes to verify the saved changes.
5. Verify persistence after restarting the development application; repeat collaboration on the deployed website.

Result: not run. Record devices, browsers, date and evidence when complete. Real-time updates without refreshing are not required.

## Final demonstration

Prepare two registered accounts and rehearse a three-minute walkthrough: login; board/default columns; column changes; task CRUD/assignment/date; drag/reorder; invitation and two-laptop refresh; outsider denial; repository, deployed URL and database security. Detailed timing appears in PLAN.md.

## Contributions

### Developed with Codex

- Proposed the architecture, schema, permissions, staged workflow and acceptance tests.
- Drafted Stage 1 PLAN.md, AGENTS.md and README.md.
- Added Stage 2 starter source: application layout/home screen, styles, package scripts, TypeScript/ESLint/PostCSS/Next.js configuration, Node version declaration and environment/ignore files.
- Initialized the local Git repository. No commit exists yet because Git author identity is not configured.
- Verified Stage 2 lint, type checking, Webpack production build and production HTTP response. npm access from Codex still fails, blocking a Node.js 24 download and ESLint upgrade.
- Prepared Stage 3 public configuration validation, browser/server/session helpers and a read-only connection diagnostic. Supabase packages are installed; Stage 3 lint, type checking and Webpack build passed. Hosted configuration, CLI setup and live Stage 3 verification are pending.
- Prepared Stage 9 movement UI, snapshot/optimistic helpers, SQL movement function/tests and five order tests. The dependency is installed and local type/build checks passed; SQL and browser verification are pending.
- Implemented Stage 8 task forms/actions, typed RPCs, migration, SQL tests and four card input tests. Local checks passed; Supabase and browser task checks are pending.
- Implemented Stage 7 column forms/actions, typed RPCs, migration and rollback tests. Local checks passed; Supabase application and browser tests are pending.
- Implemented Stage 6 board dashboard, dialogs, column shell, typed RPC actions, migration and rollback tests. Local checks passed; Supabase execution and browser tests are pending.
- Implemented Stage 5 auth forms/actions, session proxy, protected workspace and six validation tests. The student confirmed basic real-account login/logout and refresh persistence; additional integration scenarios remain pending.
- Prepared Stage 4 migration, rollback-based database tests and schema types; connected the types to all three Supabase helpers. Lint, type checking and Webpack build passed. The student reported successful migration execution in Supabase; the student also reported PASS for the security/constraint tests with fixtures rolled back.

### Student decisions and changes

- Supplied the professor's requirements, technology stack, deadline and development constraints.
- Selected existing-registered-user invitations and required all four card fields.
- Kept the default 6-character password minimum and removed extra email-verification/SMTP setup.
- Approved implementation of the plan.
- Installed starter dependencies in Terminal: 363 packages added and zero reported vulnerabilities.
- Started the Turbopack development server and confirmed the starter page loads at http://127.0.0.1:3000.
- Requested moving on to Stage 3 with the remaining Stage 2 checks documented.
- Installed the Supabase packages in Terminal: 15 packages added and zero reported vulnerabilities.
- Confirmed real-account profile display, refresh persistence, logout and login in the browser.
- Confirmed Stage 6 board creation/default columns, refresh persistence, rename, multiple boards and disposable-board deletion work.
- Student code changes: none recorded yet; update this section as work proceeds.
