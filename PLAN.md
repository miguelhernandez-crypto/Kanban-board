# Project 1: Kanban Board Development Plan

## Objective and approved scope

Build a responsive, multi-user project management website with persistent Supabase PostgreSQL storage. Deadline: Thursday, December 17, 2026, at 10:30 AM America/New_York.

Only Project 1 is authorized. Project 2, work-in-progress limits, card comments, activity logs, and real-time updates are on hold. Do not add tables, dependencies, or components for those features.

Confirmed decisions:

- Email/password registration and login without email confirmation or custom SMTP. This removes the assistant-added email-delivery setup, per the student's scope correction.

- Owners invite existing registered users by exact email. Access is granted immediately; no invitation email, pending state, or acceptance screen.
- Every card requires a title, description, assignee, and due date.
- Teammates refresh to see one another's saved changes.
- Exactly five application tables; Supabase-managed Auth tables are separate.
- Review changes and test results at each stage before committing and starting the next stage.

## Technology stack and architecture

Next.js App Router, strict TypeScript, Tailwind CSS, Supabase Auth, Supabase PostgreSQL, GitHub, and Vercel. No separate Express server, ORM, custom password storage, or global state library.

Dependencies introduced only when needed:

| Stage | Dependencies/tools | Purpose |
| --- | --- | --- |
| 2 | next, react, react-dom, TypeScript, required types, Tailwind build integration, ESLint and Next.js configuration | Framework and tooling |
| 3 | @supabase/supabase-js, @supabase/ssr, Supabase CLI development tool | Data, cookie sessions, migrations |
| 5 | Native form validation and Node test runner | Server validation and authentication input tests; no new dependency |
| 9 | @dnd-kit/react | Current React drag-and-drop API; do not mix legacy packages |
| 11 | @playwright/test and browser binaries | End-to-end regression tests |

Choose a supported Node.js LTS compatible with Next.js and Vercel during Stage 2. Record exact versions and commit package-lock.json. Email verification, custom SMTP and email-sending dependencies are outside the required scope. Keep Confirm email OFF for this assignment. No application service-role key is needed.

Browser interactions call Next.js Server Actions. Server Actions verify identity, validate inputs, and call Supabase with the user's session and publishable key. Server Components load dashboard and board data. PostgreSQL RLS protects reads, and authorized transactional database functions control writes. Refresh data after mutations. Do not use shared caching for private pages or browser storage as the source of truth.

### Planned organization

```text
kanban-board/
  PLAN.md, AGENTS.md, README.md
  .env.example, .gitignore, package.json, package-lock.json
  playwright.config.ts
  src/
    app/
      layout.tsx, page.tsx, globals.css
      (auth)/login/page.tsx
      (auth)/register/page.tsx
      (protected)/layout.tsx
      (protected)/dashboard/page.tsx
      (protected)/boards/[boardId]/page.tsx
    actions/{auth,boards,columns,cards,members}.ts
    components/{ui,auth,dashboard,board}/
    lib/supabase/{client,server,proxy}.ts
    lib/validation/
    lib/card-order.ts
    types/database.ts
    proxy.ts
  supabase/{migrations,tests}/
  tests/e2e/
```

Create files when needed, not as empty placeholders.

## Database structure

All fields are NOT NULL. PostgreSQL generates UUID primary keys except users, whose IDs come from Auth. Text fields have trimmed-length constraints.

| Table | Fields and constraints |
| --- | --- |
| users | id UUID PK referencing auth.users(id); email text with normalized unique index; name text |
| boards | id UUID PK; name text; owner_id UUID FK users(id) |
| board_members | board_id UUID FK boards(id) ON DELETE CASCADE; user_id UUID FK users(id); role text CHECK owner/member; composite PK (board_id, user_id) |
| columns | id UUID PK; board_id UUID FK boards(id) ON DELETE CASCADE; title text; position integer >= 0; deferrable UNIQUE (board_id, position) |
| cards | id UUID PK; column_id UUID FK columns(id) ON DELETE CASCADE; title text; description text; assignee_id UUID FK users(id); due_date date; position integer >= 0; deferrable UNIQUE (column_id, position) |

Relationships: Auth identity -> one public user profile; user -> many owned boards; users <-> boards through memberships; board -> many ordered columns; column -> many ordered cards; user -> many assigned cards. A card's board is derived from its column; do not add board_id to cards.

Add indexes for ownership, user memberships, column relationships, and assignees. Existing unique position indexes support ordered loading.

Auth triggers create/synchronize public.users from provider email and registration name. Never store credentials there. Authorization uses auth.uid(), never editable user metadata.

Board creation atomically inserts the board, the owner membership, and columns To Do (0), In Progress (1), Done (2). boards.owner_id is authoritative; write functions maintain exactly one matching owner membership. No ownership transfer. User deletion is restricted while referenced; account deletion is outside scope. Board deletion cascades to children after confirmation. Column deletion/reordering are outside scope.

Removing a member atomically reassigns that member's cards to the board owner before removing access. Validate same-board assignment for creation, editing, and moving. Reject moves across boards.

### Validation

- Name: trimmed 1–100 characters.
- Board/column name: trimmed 1–100 characters.
- Card title: trimmed 1–200 characters.
- Description: trimmed 1–5,000 characters, plain text.
- Email: valid format, normalized lookup; invitation target must be registered.
- Password: keep Supabase's default minimum of 6 characters and match it in form validation, per the student's December 14 decision. The professor did not specify a minimum; the earlier 12-character recommendation was declined.
- Due date: required valid calendar date, past dates permitted; display without timezone conversion.
- Assignee: owner or teammate of the card's board.
- Position: nonnegative integer maintained by database functions.

## Security and permissions

| Action | Owner | Member | Outsider/anonymous |
| --- | --- | --- | --- |
| Read board, columns, cards, members | Yes | Yes | No |
| Create/edit/delete/assign/move cards | Yes | Yes | No |
| Add/rename columns | Yes | No | No |
| Rename/delete board | Yes | No | No |
| Invite/remove teammates | Yes | No | No |

Any authenticated user can create their own boards. Enable RLS on all five tables. Profiles are readable only by self and shared-board participants. No public directory or autocomplete. Helpers in a private schema avoid recursive membership policies.

Revoke direct application-role INSERT/UPDATE/DELETE privileges. Narrow database RPC functions perform writes: reject absent auth.uid(), check current ownership/membership, validate all related IDs and inputs, and apply changes atomically. SECURITY DEFINER functions require explicit authorization because they bypass caller RLS; fix search_path, qualify identifiers, revoke default PUBLIC execution, and grant only intended execution rights. Never trust caller-supplied owner/user identity. Protect owner memberships against modification/removal.

Invitation lookup checks ownership first. Duplicate invitation returns Already a member; owner self-invitation creates no duplicate. Unknown email returns instructions to register first. Removed members lose access on subsequent requests.

Application variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SITE_URL. Keep .env.local untracked; .env.example has placeholders. Vercel stores deployed values. Never expose secret/service-role keys, passwords, or tokens in logs, Git, or client bundles. Verify server sessions rather than trusting getSession() alone. Validate authentication in every action, constrain redirects, and render descriptions as text. Inaccessible boards get a generic unavailable/not-found result.

## Interfaces and card ordering

Login and registration pages; dashboard of owned/shared boards with role labels; create-board dialog; horizontal Kanban board; reusable task create/edit dialog (mobile sheet); owner column controls; owner invitation/member dialog; board rename and confirmed deletion controls. Use neutral surfaces, one accent color, readable typography, clear save/error feedback, responsive horizontal scrolling, labeled inputs, visible focus, and accessible dialogs. Cards show title, assignee, and date; details show description. No unrelated settings/analytics pages.

Use dedicated drag handles with pointer, touch, and keyboard support. Card editor includes a destination column selector as an accessible alternative. Integer positions start at zero. A move submits card ID, target column/index, and expected ordered card IDs for affected source/destination columns. Lock the board row, validate current order, then update column_id and renumber affected columns atomically, deferring position uniqueness during the transaction. Card creation/deletion and membership removal follow the same board-lock convention where they affect ordering or assignment. Stale ordering rejects and refreshes; failed network operations roll back visible state and refetch; disable local moves while saving. Concurrent text edits use last successful save; no collaborative text merging.

## Development stages

Stage 13 documentation: README rewritten for the completed application with repository/public links, installation/environment instructions, schema/security, deployment, reported test evidence, pending checks, accurate Codex/student contributions and a timed demonstration outline. The student intends to demonstrate in person. Documentation upload, exact two-laptop evidence and completed demonstration must not be claimed before confirmation. Historical progress entries below describe earlier points in development; current status is recorded here and in README.

Stage 11 update, December 16: the student confirmed the conflict banner appeared and the retry saved successfully; anonymous access required login; wrong-password login was rejected and correct-password login succeeded; each missing required task field prevented saving. These are student-performed browser checks. Production deployment, actual two-device testing, interrupted-network behavior and actual phone touch testing remain unverified.

Stage 12 result (student evidence, December 16): commit e7aefa5 was pushed to https://github.com/miguelhernandez-crypto/Kanban-board. Vercel imported main and showed Ready. Production URL: https://kanban-board-gules-phi.vercel.app. After an initial DEPLOYMENT_NOT_FOUND response, both direct and production URLs worked in student browsers. Login, saved data and public access worked with the local dev server stopped. The student reported a successful Mac-and-phone refresh/persistence test. The exact two-laptop test remains pending. No production credentials are committed.

Stage 10 acceptance: the student reported successful hosted membership migration and PASS for the rollback SQL tests. Using Chrome and Safari with separate real accounts, the student verified invitations, shared task creation/deletion/movement after refresh, removal denying the old board URL (404), disappearance from the dashboard, task preservation and reassignment to the owner, and reinvitation. Teammates cannot change column names; owner column additions/renames appear after refresh. Stage 10 browser feature checks passed as reported.

Stage 11 progress (student reports): boards/tasks/order survived stopping and restarting the app; responsive mobile preview, horizontal access and task forms work; Move task works in mobile preview; Escape cancels without saving; keyboard dragging persists. Actual phone touch, interrupted-network recovery, expired-session and duplicate registration checks remain unverified. Concurrent Chrome/Safari moves left only the first saved move, preserving both tasks, but no conflict message was noticed. A UI patch separates errors from the saving status and displays a persistent bordered banner that scrolls into view. Browser conflict-message retesting is pending. Public deployment and the actual two-laptop test remain pending. Invitation emails/codes and real-time updates remain on hold.

Stage 10 progress: owner-only registered-email invitations, teammate listing, confirmed removal and atomic reassignment to the owner are prepared. Migration 202612150006_board_members.sql adds two narrowly authorized functions without new tables or dependencies. Rollback tests in supabase/tests/stage10_members.sql cover normalized/duplicate/self/unknown invitations, denied member/outsider/anonymous writes, member reads, removal, board-scoped reassignment and reinvitation. Hosted migration, SQL tests and two-account browser acceptance are pending. Git author identity was supplied on December 16; earlier stages were not committed separately. The first upload uses a consolidated commit without fabricating historical stage commits.

Stage 9 progress: drag handles, sortable cards, empty-column drop targets, optimistic display with failed/stale-save refresh, a separate column/position form inside the task editor, and a transactional move_card RPC are prepared. The RPC checks source location and expected source/destination order under the board lock before updating column_id and normalized positions. Seven pure ordering tests and lint passed. The student installed @dnd-kit/react 0.5.4 and synchronized package-lock.json, reporting zero vulnerabilities. Stage 9 lint, type checking and the Webpack production build passed. The student reported successful Stage 9 migration execution in Supabase (Success. No rows returned). The student subsequently reported that the Stage 9 SQL movement tests passed with fixtures rolled back. The student initially reported movement worked, then supplied a removeChild Runtime NotFoundError screenshot while dropping into an occupied column. This reopened Stage 9. The patch prevents library DOM sorting during dragover, uses a separate DragOverlay, and resolves drops from the hovered target in the immutable snapshot. React exclusively places card nodes. Lint, type checking, 17 unit tests and Webpack build passed after the patch. The student subsequently reported that everything is working and requested the next stage. Core movement is accepted for progression to Stage 10. Explicit cancellation, keyboard/touch, network-failure and concurrent-session checks remain in Stage 11; do not claim those browser checks have passed.

Stage 8 progress: task creation/read/edit/delete UI, required title/description/assignee/date validation, typed RPC actions and rollback-based SQL tests are prepared. Migration supabase/migrations/202612150004_card_management.sql adds three board-member-authorized functions. Creation appends a position, metadata edits keep the column/order, and deletion renumbers the affected column under the same board lock. Assignees must belong to the board. No new tables, packages or optional features. Local lint, type checking, six auth tests, four card-validation tests and Webpack build passed. The student reported successful Stage 8 migration execution in Supabase (Success. No rows returned). The student subsequently reported that the Stage 8 SQL task tests passed with fixtures rolled back. The student confirmed task creation, editing, deletion and refresh persistence work in the browser. Stage 8 feature checks passed; Git author identity was supplied on December 16; earlier stages were not committed separately. The first upload uses a consolidated commit without fabricating historical stage commits. Stage 9 drag-and-drop is next and is not implemented yet.

The student withdrew the additional sizing/background request on December 16; it is excluded from remaining work.

Stage 7 progress: owner-only inline column renaming and an append-column form are implemented. Migration supabase/migrations/202612150003_column_management.sql adds add_column and rename_column with explicit owner checks, safe search paths, restricted execution grants and board locking. New columns append after the highest saved position; rename only changes the title. No new tables or dependencies. Lint, type checking, six auth regression tests, column input boundary checks and Webpack production build passed. The student reported successful Stage 7 migration execution (Success. No rows returned). The student then reported that the rollback-based Stage 7 SQL tests passed. The student confirmed adding/renaming and persistence work in the browser. Stage 7 feature checks have passed. The student requested moving on to required functionality; Stage 8 is now in progress.

Stage 6 progress: board list, creation dialog, owner rename/delete controls and horizontal board-column page are implemented. The new migration supabase/migrations/202612150002_board_management.sql adds create_board, rename_board and delete_board RPCs; creation atomically saves the board, owner membership and three default columns. No new tables or dependencies. Local lint, type checking, six auth regression tests, board input checks and the Webpack build passed. The student reported successful Stage 6 migration execution in Supabase on December 15 (Success. No rows returned). The student supplied a screenshot showing PASS for the rollback-based Stage 6 board creation, permissions and deletion tests. The student then showed a real board with the three default columns and confirmed the requested refresh, rename, second-board and disposable-board deletion checks work. Stage 6 feature checks passed according to the student; Git author identity was supplied on December 16; earlier stages were not committed separately. The first upload uses a consolidated commit without fabricating historical stage commits. The Stage 6 database and requested browser checks have passed; Stage 7 column management is next.

Current progress: Stage 4 migration and SQL security/integrity tests passed in the student's Supabase SQL Editor on December 15; fixtures were rolled back. Confirm email is OFF and the password minimum remains 6. Stage 5 source is implemented: registration/login/logout, cookie refresh, verified server-side identity checks, protected workspace and profile display. Local lint, type checking, six authentication-validation tests and Webpack production build passed on Node.js 25.2.1. HTTP checks confirmed login/register forms return 200 with private cache headers and anonymous dashboard access redirects to /login. The student showed the signed-in workspace with their profile, then confirmed refresh persistence, logout and login all work. Duplicate-account, second-account and expired-session integration tests remain for further verification. Stage 5 is not yet complete; do not begin Stage 6 until reviewed and tested.

Outstanding tooling: Node.js 24 verification and Git commits remain pending; author name/email has not been supplied. User Terminal network access works; Codex network requests fail. The student explicitly requested advancing through the stages with these limitations documented. Stage 5 uses native form/server validation and Node's built-in test runner rather than adding Zod; no new dependencies were needed.

Each stage must pass its checks, be shown for student review, and have feedback addressed before its commit and the next stage. Suggested commits are below. Stage 1 has no running application to test.

### 1. Project planning and documentation

- Objective/work: establish scope; create the three documents in a separate project directory after approval.
- Files: PLAN.md, AGENTS.md, README.md. Dependencies: none.
- Database: document schema, permissions, and transactions.
- Tests: cross-check every professor requirement, dependency, decision, and test against this plan.
- Complete when: documents agree, all requirements are mapped, and student review passes.
- Commit: `docs: define Kanban requirements and development plan`.

### 2. Project initialization and environment setup

- Objective/work: initialize App Router, strict TypeScript, Tailwind, ESLint, npm, isolated Git repository, layout and environment placeholders.
- Files: package/configuration files, src/app/, .env.example, .gitignore.
- Dependencies: framework, styling, TypeScript/types, ESLint. Database: none.
- Tests: development server, lint, type checking, production build; verify ignored secrets.
- Complete when: reproducible starter works and tool versions/scripts are documented.
- Commit: `chore: initialize Next.js TypeScript application`.

### 3. Supabase configuration

- Objective/work: connect hosted Supabase; configure email/password signup with email confirmation OFF, the local Site URL and cookie clients.
- Files: src/lib/supabase/, supabase/, .env.example, README.
- Dependencies: Supabase client, SSR and development CLI. Database: connected project, no public application access.
- Tests: Auth settings/health connectivity, missing-env errors and absence of client secrets.
- Complete when: Auth connectivity is proven and basic email/password settings are confirmed. No SMTP account is required.
- Commit: `chore: configure Supabase clients and authentication environment`.

### 4. Database schema and security policies

- Objective/work: migrations for five tables, constraints, indexes, profile trigger, RLS, helpers and write authorization conventions.
- Files: supabase/migrations/, supabase/tests/, src/types/database.ts.
- Dependencies: existing tooling. Database: full schema/security foundations.
- Tests: clean migration apply; profile creation; FK/duplicate rejection; owner/member/outsider reads; raw write denial; no policy recursion.
- Complete when: reproducible schema has exactly five application tables and isolation passes.
- Commit: `feat: add Kanban schema and database security`.

### 5. User registration and authentication

- Objective/work: forms, authenticated identity checks, refresh, logout and protected routes.
- Files: auth routes/actions/components, proxy helpers, validation.
- Dependencies: existing packages; native validation and Node test runner. Database: Auth and synchronized users.
- Tests: valid/invalid signup, duplicate email, weak password, immediate signup/login without email confirmation, bad login, logout, refresh, expired session, protected URLs.
- Complete when: two registered users independently retain valid sessions.
- Commit: `feat: implement registration login and protected sessions`.

### 6. User dashboard and board management

- Objective/work: owned/shared dashboard, create dialog, board shell, owner rename/delete, atomic creation RPC.
- Files: dashboard/board routes, board actions/components, migrations.
- Dependencies: existing. Database: boards, owner memberships, default columns.
- Tests: multiple boards, exact defaults/order, rename, deletion cascade, failed creation rollback, guessed-ID denial, restart persistence.
- Complete when: private persistent boards always have complete default columns.
- Commit: `feat: add dashboard and board management`.

### 7. Column management

- Objective/work: owner-only add/rename and safe append RPC.
- Files: board components, column actions, migrations. Dependencies: existing.
- Database: columns, ownership authorization.
- Tests: add/rename, whitespace/length rejection, reload order, member/outsider denial.
- Complete when: owner customization persists without lost tasks/order.
- Commit: `feat: add column creation and renaming`.

### 8. Task card management

- Objective/work: reusable card/dialog, CRUD, member selector, date input, delete confirmation, validated write RPCs.
- Files: card components/actions, validation, migrations. Dependencies: existing.
- Database: cards, same-board assignees, append/delete renumbering.
- Tests: CRUD, all required fields, invalid dates/assignees, past dates, wrong-board IDs, input boundaries, refresh.
- Complete when: owners/members manage complete persistent tasks with outsider writes denied.
- Commit: `feat: implement task cards assignments and due dates`.

### 9. Drag-and-drop functionality

- Objective/work: sortable cards, empty targets, touch/keyboard, atomic movement, optimistic UI and recovery.
- Files: board components, ordering helper, card actions, migrations.
- Dependencies: @dnd-kit/react. Database: transactional movement, locks, expected-order checks.
- Tests: top/middle/bottom, empty/nonempty destinations, cancel/no-op, touch/keyboard, network failure, concurrent moves, reload.
- Complete when: database and visible order agree after refresh, including stale-operation tests.
- Commit: `feat: persist accessible drag-and-drop card ordering`.

### 10. Teammate invitations and access permissions

- Objective/work: owner email invitation/member UI, registered-user lookup, removal/reassignment, shared dashboard access.
- Files: member components/actions, migrations, permission tests. Dependencies: existing, no invitation-email SDK.
- Database: memberships, owner invariant, atomic reassignment on removal.
- Tests: registered/unknown email, duplicates, self-invitation, nonowner denial, self-add denial, removed access.
- Complete when: a second account edits only its shared boards.
- Commit: `feat: add teammate invitations and membership permissions`.

### 11. Testing and debugging

- Objective/work: automated critical workflows, direct database permission tests, responsive/accessibility checks, two-laptop test and fixes.
- Files: tests/e2e/, supabase/tests/, affected implementation, documentation.
- Dependencies: @playwright/test and browsers. Database: isolated development test records, not submission data.
- Tests: full acceptance checklist, lint, type checking, build, keyboard/mobile review.
- Complete when: all mandatory checks pass with evidence and no unresolved security/persistence defects.
- Commit: `test: verify Kanban workflows security and persistence`.

### 12. Website deployment

- Objective/work: GitHub-to-Vercel deployment, production variables/Node version, Supabase production Site URL.
- Files: necessary configuration and README. Dependencies: existing/Vercel integration.
- Database: production matches committed migrations.
- Tests: public HTTPS incognito access, registration/login, CRUD, invitations, cross-device refresh, no deployment login wall or client secrets.
- Complete when: public site works without local server.
- Commit: `chore: document and verify Vercel deployment`.

### 13. GitHub documentation and final demonstration

- Objective/work: finalize setup/deployment docs, links, evidence, accurate contribution notes and demo.
- Files: README.md, PLAN.md checklists, AGENTS.md. Dependencies: none.
- Database: non-sensitive demo board and two registered accounts.
- Tests: clean-checkout README walkthrough, three-minute rehearsal, deployed two-laptop test.
- Complete when: repository, README, public URL, invitations, demo and persistence evidence are ready.
- Commit: `docs: finalize submission setup and demonstration guide`.

## Mandatory requirements and testing checklist

These boxes describe implementation status; do not check them merely because they are planned.

- [ ] Registration, login, logout and valid session persistence (Stage 5).
- [ ] Only owned/invited boards are accessible (Stages 4, 6, 10, 11).
- [x] Multiple boards, creation, rename and confirmed deletion (Stage 6).
- [x] Exactly three initial columns with required titles/order (Stage 6).
- [x] Add and rename columns; reject unauthorized edits (Stage 7).
- [x] Create/read/update/delete cards (Stage 8).
- [x] Required title, description, same-board assignee and date; reject incomplete/invalid input (Stage 8).
- [ ] Drag between columns, including empty targets (Stage 9).
- [ ] Reorder within columns; pointer/touch/keyboard (Stage 9).
- [ ] Atomic position persistence, stale-move handling, failure recovery (Stage 9).
- [ ] Existing-user invitations, duplicate handling and removal/reassignment (Stage 10).
- [ ] Direct unauthorized read/write/RPC and identifier-tampering tests (Stages 4, 10, 11).
- [ ] Data survives refresh, browser closure, app restart and device changes (Stages 6–12).
- [ ] Mobile/desktop, keyboard focus, labeled forms/dialogs (Stage 11).
- [ ] Public deployment with working Auth redirects and no deployment login wall (Stage 12).
- [ ] Two-laptop test and final GitHub/README/demo submission (Stage 13).

Use owner A, member B, outsider C, and anonymous browser sessions. Security tests must use real user JWTs and the publishable key; privileged SQL Editor results do not prove RLS. Test members cannot rename/delete boards or manage invitations, outsiders cannot read child records, raw writes fail, tampered assignees/columns/cards fail, and revoked membership is effective on the next request.

### Professor's two-laptop test

1. Laptop A logs in as owner; laptop B as another registered user.
2. A creates a board and invites B's email.
3. B refreshes and opens the shared board.
4. A creates a card with all four fields, assigns B, and moves/reorders it.
5. B refreshes and verifies fields, column and exact order.
6. B edits/moves the card; A refreshes and verifies saved changes.
7. During development, restart Next.js and verify persistence.
8. Repeat collaboration on the public URL; record date, devices/browsers and results.

Real-time updates without refresh are not required.

## Deployment and submission

Apply reviewed migrations before dependent application changes. Configure Vercel environment variables and Supabase production Site URL. Keep localhost redirects only for development; do not use an unrestricted redirect wildcard. Build and run all stage checks before release. Run a production smoke test and repeat the two-laptop scenario. Preserve the last working Git commit for application rollback; never blindly reset production data or reverse migrations.

Suggested schedule: Dec 10 Stages 1–3; Dec 11 Stages 4–5; Dec 12 Stage 6; Dec 13 Stages 7–8; Dec 14 Stages 9–10; Dec 15 Stage 11; Dec 16 Stages 12–13; Dec 17 before 10:30 AM final verification. A failing stage takes priority over the schedule; reserve deployment/testing buffer and omit all optional work.

Final deliverables: GitHub source repository, completed README with actual Codex/student contributions, public website URL, working invitations, successful two-laptop evidence, and three-minute demonstration.

Demo timing: 0:00–0:25 stack/login/registration location; 0:25–0:55 board/defaults/column management; 0:55–1:35 task CRUD/fields/drag/reorder; 1:35–2:15 invite and laptop-B refresh/edit; 2:15–2:40 laptop-A refresh and outsider denial; 2:40–3:00 GitHub, README, URL and database security. Prepare registered accounts in advance.

## Prerequisites, limitations and reference documentation

- Need GitHub, Supabase and Vercel account access; never request secrets in committed files.
- Email confirmation and SMTP were removed as extra setup; the professor requires registration and login, not email delivery.
- Invitation means immediate access for registered users, not email delivery or pending acceptance.
- Concurrency, security-definer authorization and session redirects require focused tests.
- Supplied Slide 5/6 text is authoritative; no slide attachments were supplied.

Official references checked during planning:

- [Next.js installation](https://nextjs.org/docs/app/getting-started/installation)
- [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs)
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Database functions](https://supabase.com/docs/guides/database/functions)
- [API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [dnd-kit React](https://dndkit.com/react/quickstart/)
- [Vercel Next.js](https://vercel.com/docs/frameworks/full-stack/nextjs)
