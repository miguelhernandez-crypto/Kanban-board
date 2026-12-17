# Kanban Board Development Instructions

## Assignment and scope

Build Project 1 only: a fully functional multi-user Kanban website. Deadline: December 17, 2026, 10:30 AM America/New_York. PLAN.md is the approved implementation reference. Never begin Project 2.

Mandatory: registration/login; private and invited board access; multiple boards; default To Do/In Progress/Done columns; add/rename columns; card CRUD with required title, description, assignee and due date; drag between columns and reorder within columns; database-persisted order; registered-user invitations; public deployment. Deliver GitHub source, completed README, public URL, three-minute demo and successful two-laptop test.

Optional features ON HOLD: WIP limits, comments, activity logs and real-time subscriptions. Do not add their tables, components or dependencies. No ownership transfer, column deletion/reordering or account deletion in this scope.

Email verification and SMTP are not professor requirements and are excluded. Keep Confirm email OFF; do not add email-delivery dependencies or require verified email for board membership. Registration/login and database authorization remain mandatory.

Deferred student design request: after completing mandatory functionality, make columns taller, fit the board to the viewport and adjust sizing/background. Preserve horizontal/mobile usability. Do not prioritize visual polish over the required features.

## Stack and schema

Use Next.js App Router, strict TypeScript, Tailwind, Supabase Auth/PostgreSQL, GitHub and Vercel. Keep exactly five application tables and the professor's fields:

- users: id (UUID PK -> auth.users), email, name.
- boards: id (UUID PK), name, owner_id (FK users).
- board_members: board_id (FK boards), user_id (FK users), role (owner/member); composite PK (board_id,user_id).
- columns: id (UUID PK), board_id (FK boards), title, position.
- cards: id (UUID PK), column_id (FK columns), title, description, assignee_id (FK users), due_date (date), position.

All fields required. Positions nonnegative and unique within their parent with deferrable uniqueness. Auth maintains profiles; never store passwords. boards.owner_id is authoritative and must match the sole owner membership. Create board, owner membership and three default columns atomically. Board deletion cascades to memberships/columns/cards. Referenced user deletion is restricted. Same-board assignments required. Removing a member atomically reassigns their tasks to the owner.

## Security

- Enable RLS on all five tables. Only current board participants read board data; profiles readable by self/shared-board participants.
- Owners manage board settings, columns and membership; owners and members manage cards. Deny outsiders and anonymous users.
- Revoke raw application table writes. Use narrowly scoped transactional RPCs with explicit auth.uid()-based authorization.
- SECURITY DEFINER functions bypass caller RLS: qualify names, fix search_path, revoke PUBLIC execution and validate every relationship/permission inside the function.
- Prevent recursive RLS via reviewed private helpers. Never derive roles from user-editable metadata or submitted identity.
- No service-role/secret key in the application; use publishable key and caller session. Never log credentials or tokens.
- Keep .env.local ignored; commit only placeholders. Store deployed environment values in Vercel.
- Verify sessions server-side, authenticate every action, validate input in server and database, constrain redirects and avoid shared private-page caches.
- Plain-text descriptions only. Validate exact-email invitations after ownership checks; registered users only; no public user directory.
- Test RLS/RPC using ordinary user JWTs, not only privileged SQL tooling.

## Workflow and coding standards

1. Follow the 13 stages in PLAN.md; do not advance past an incomplete stage.
2. Implement one feature at a time. Show every change and test result for student review; resolve feedback before committing the accepted stage and advancing.
3. Commit after each successful reviewed stage using its suggested message. Never claim a test passed unless it ran successfully.
4. Preserve unrelated projects and student changes. Create files only when needed.
5. Use meaningful names, small readable functions, strict types and accessible HTML. Explain important/non-obvious decisions. The student must be able to explain every file/function.
6. Avoid unnecessary dependencies, generic frameworks and premature abstractions. Use the current @dnd-kit/react API consistently.
7. Maintain migrations in Git; do not silently change production schema outside them. Use development data for destructive tests.
8. Persist all application state in PostgreSQL. Atomic moves use board locking, expected-order validation and renumbering; creation/deletion follow the same lock convention. On stale saves refresh and retry, never silently overwrite ordering.
9. Validate required fields and documented length limits. Keep due dates date-only, allow past dates, and use valid board participants as assignees.
   Passwords use Supabase's default minimum of 6 characters, per the student's December 14 decision. Do not reintroduce the declined 12-character recommendation as an assignment requirement.
10. Keep PLAN.md checklists honest and README setup/contribution records current. Document limitations and blockers without inventing completed features.

## Acceptance

Run stage-specific checks before review. Once available, run lint, type checking and production build for implementation changes. Add meaningful end-to-end/database regression tests for authorization, transactions and critical workflows. Verify desktop/mobile, touch/keyboard and failure states. Complete the deployed two-laptop test with different users and refresh; real-time updates are not required.
