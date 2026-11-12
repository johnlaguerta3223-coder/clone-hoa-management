# In-app notifications

The navbar loads `/api/notifications` when mounted, when opened, when the tab becomes visible, and every 30 seconds while visible. It shows the latest 100 applicable notifications, newest first. Notification dates use Philippine time (`Asia/Manila`). This is an in-app feed, not email or push delivery.

| Access role | Notifications |
| --- | --- |
| 1 — Root / Developer | New accounts, incident reports, school levels, year levels, sections, published terms, clearance saves, and recorded parent communications. |
| 2 — Admin Prefect | New incident reports. |
| 3 — Staff | New incident reports, linking to report summaries. |
| 4 — Teacher | Reports submitted by or linked to students in their current advisory classes. Legacy class assignments match the full school/year/section hierarchy. |
| 5 — Student | Their own submitted report is accepted for review, or their account is linked as a victim or suspect. |

Acceptance means entering **Under Review**. The first acceptance timestamp is retained when the report is later resolved or dismissed. Existing Under Review reports use their update/creation timestamp if no acceptance timestamp exists. Student involvement is determined by account IDs, never names. Notifications omit report narratives and other students' identities; students are directed to their own records and the prefect for further details.

The feed is derived from saved application records, so existing records with timestamps also appear. New catalog entries now retain a creation timestamp; older catalog entries without one are omitted. This feed is not an immutable audit log: deleted source records disappear, clearance saves show the latest save, and teacher visibility follows current assignments.

Read state is stored in Realtime Database at `notification_reads/{authenticatedUserId}/{notificationId}`. The API derives the role from the verified session, validates every requested read ID against the user's current feed, and rejects cross-origin writes. No client database access or rules changes are required. The endpoint does not read authentication secrets, verification records, or rate-limit data into the feed.

Verification: `npm run typecheck`, targeted ESLint, and `npm run test:permissions`. In environments that block test subprocesses, use `node --test --experimental-test-isolation=none tests/workspace.test.mjs`.
