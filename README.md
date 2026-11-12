# Student Wellbeing Management System

Next.js 16 application with Firebase Authentication, Realtime Database, and Shadcn UI.

## Access roles

- `1` — Root / Developer
- `2` — Admin Prefect
- `3` — Staff
- `4` — Teacher
- `5` — Student

Page permissions are defined in `lib/access-control.ts`; navigation and module metadata are in `lib/workspace.ts`. The responsive dashboard uses an inset sidebar. Protected pages and mutation endpoints both check the authenticated account's current role and active status, not client-supplied roles. Public registration always creates role `5`.

| Role                 | Workspace                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| 1 — Root / Developer | All operational management, Manage System, and Access Roles                                              |
| 2 — Admin Prefect    | Dashboard, Manage Reports, Students, Teachers, Staff, and Clearance; no Manage System or role assignment |
| 3 — Staff            | Dashboard, Student Lookup, Clearance Checking, report summaries                                          |
| 4 — Teacher          | Dashboard, My Advisory Class, Student Reports, Student Records, limited to assigned sections             |
| 5 — Student          | Dashboard, Submit Report, My Reports, My Records                                                         |

All roles have a read-only Profile page. Root has permission to open every module; the root sidebar emphasizes administrative tools.

## Setup and workflows

1. Bootstrap the first trusted root account by setting its existing Firebase Realtime Database `accounts/{uid}/access_role` to the number `1` in the Firebase console. The account must already be active and email-verified. Do not enable public role assignment.
2. As root, use **Manage System** to add School Levels, then Year Levels, then Sections. Names must be unique within their parent. Archive child levels before their parent; existing entries cannot be moved to another parent.
3. Until a school catalog exists, registration retains its legacy school/year choices. Once the first school level is added, registration uses only active catalog choices, so complete at least one school → year → section hierarchy before accepting registrations. Existing student school labels are retained; use Manage Students to reassign students.
4. Root/prefect can provision teacher and staff accounts with an initial password, edit names, and deactivate accounts. These administrator-provisioned accounts can sign in immediately; share initial passwords securely. Student accounts are created through email-verified registration. Only root can change an existing account's access role in **Access Roles**; root cannot demote or deactivate their own account.
5. Assign advisory sections in Manage Teachers. Teachers without assignments see no class records. Legacy students match by the complete school/year/section hierarchy, not just the section name.
6. Students submit incident reports about themselves or another student and track only reports they submitted. Root/prefect review reports and link named parties to student accounts. Review notes are visible to the reporter and the assigned adviser. Staff only receive status summaries, without victim identities or private narratives.
7. Clearance is **On Hold** when a linked suspect has a pending/under-review case or a manual hold. Removing a manual hold cannot clear open cases. Only root/prefect can review and resolve cases; staff can maintain manual holds with a reason. This is an administrative clearance indicator, not an automatic finding of guilt.

Incident evidence uploads, SMS notifications, and automatic disciplinary offense levels from the visual reference are not implemented.

## Data protection and deployment

New data lives in `school_catalog`, `incident_reports`, `student_clearance`, and `report_submission_limits`. Existing `accounts`, `information`, and `school_information` are reused. No seed accounts or sample student records are written by the application or tests.

`database.rules.json` denies direct browser/client Realtime Database access. The application accesses protected records through Firebase Admin on the server, with page/API authorization. These rules must be reviewed and deployed separately to the intended Firebase project; a Vercel deployment does not deploy Firebase rules. Do not deploy them to a shared database if another application requires direct client access without reviewing that application first.

```bash
firebase deploy --only database --project YOUR_FIREBASE_PROJECT_ID
```

Configure server Firebase credentials and email settings in Vercel using `.env.example`; never commit `.env` or service-account private keys. No production deployment is performed by the local build or permission tests.

## Development

```bash
npm run dev
npm run typecheck
npm run lint
npm run test:permissions
npm run build
```

Permission tests use an in-memory database and mocked sessions/Auth. They cover role escalation, data scoping, catalog constraints, report ownership, clearance holds, and rate limits without contacting Firebase or sending emails.
