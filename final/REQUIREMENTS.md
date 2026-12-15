# CampusHub — Software Requirements Specification

**Version:** 1.0  
**Status:** Final assessment submission  
**Document type:** Requirements contract written from the user's perspective

---

## 1. Project overview

CampusHub is a university management web application for students and administrators. Students use it to discover university events, register for activities, manage their bookings and maintain a personal profile. Administrators use it to manage events, students, registrations and to monitor university activity through statistics and reports.

The application must look and behave like a real commercial university platform: a dark navy sidebar, a clean top navigation bar, blue/white palette, rounded cards, modern typography, responsive pages and meaningful feedback for every action. It must be a working full-stack system, not a static mock-up. Real data is stored in SQLite and all important data is read and changed through an Express REST API.

---

## 2. Intended users

| User | Description | Main needs |
| --- | --- | --- |
| Student (authenticated) | An enrolled university student with a personal account. | Browse and filter events, register, cancel bookings, see a personal dashboard and edit a profile. |
| Administrator (authenticated) | A university staff member with elevated privileges. | Create/edit/delete events, view participants, manage student accounts, view reports and activity logs. |
| Visitor | A person who has not logged in. | Register an account or log in; all other pages redirect to login. |

---

## 3. Problems solved

1. Event information is scattered; students need one place to discover all university activities.
2. Manual registration causes duplicate bookings and overbooking.
3. Students need a reliable way to see what they registered for and cancel when plans change.
4. Administrators need a single place to manage events, students and registrations.
5. Available seats must always match the real number of confirmed bookings.
6. The university needs a record of important actions for accountability.

---

## 4. User actions (user stories)

### Student

- As a student, I want to log in so that the system knows my identity and role.
- As a student, I want to see a welcome dashboard with my name, upcoming events, number of registered events, total available events, recent activities and quick navigation.
- As a student, I want to search events by name and filter by category, date and status so that I can find relevant events quickly.
- As a student, I want to open event details and see the image, date, location, category and available seats.
- As a student, I want to register for an event and receive a clear success or error message.
- As a student, I want to view my bookings, see their status and cancel a booking.
- As a student, I want to view and edit my personal information and change my password.

### Administrator

- As an administrator, I want an overview with total students, total events, total registrations, statistics and recent activities.
- As an administrator, I want to create, edit and delete events, including capacity, date, location, category, status and image.
- As an administrator, I want to view the students registered for an event and monitor available seats.
- As an administrator, I want to display students, view their details, manage their accounts and see their registration history.
- As an administrator, I want an activity log to review important actions.

---

## 5. Functional requirements

### FR-1 Authentication and roles

| ID | Requirement |
| --- | --- |
| FR-1.1 | The system shall provide registration with full name, email, password, optional student ID, phone and department. |
| FR-1.2 | Passwords shall be stored as bcrypt hashes, never in plain text. |
| FR-1.3 | Login shall return a signed JWT containing the user id and role; the token is required for protected endpoints. |
| FR-1.4 | The frontend shall attach the token as `Authorization: Bearer <token>` to every protected request. |
| FR-1.5 | A student shall not access administrator routes or pages. The backend and the router shall both enforce this. |
| FR-1.6 | An expired or invalid token shall produce HTTP 401 and the frontend shall return the user to login. |
| FR-1.7 | New accounts shall start unverified. A single-use verification email shall be generated on registration; opening the link shall set `email_verified_at`. Resending shall be limited to one email per 60 seconds. |
| FR-1.8 | Changing an account email shall clear verification status and send a fresh verification link. |
| FR-1.9 | Password recovery shall accept an email address and always return the same generic response to avoid account enumeration. A single-use reset link, valid for 30 minutes, shall allow setting a new password; used links shall be rejected. |

### FR-2 Student dashboard

| ID | Requirement |
| --- | --- |
| FR-2.1 | The dashboard shall greet the student by name. |
| FR-2.2 | It shall display registered event count, total available events, total activity points and upcoming bookings. |
| FR-2.3 | It shall display upcoming events and a recent activity timeline loaded from the API. |
| FR-2.4 | It shall provide quick navigation links to Events, My Bookings and Profile. |
| FR-2.5 | If the student's email is not verified, the dashboard shall show a reminder with a resend action. |

### FR-3 Events catalogue

| ID | Requirement |
| --- | --- |
| FR-3.1 | The events page shall display all events from `GET /api/events` with pagination. |
| FR-3.2 | It shall support search by event title, category filter, date filter (`today`, `week`, `month`, `past`), status filter and sorting. |
| FR-3.3 | Each event card shall show an image, title, category badge, date, time, location, description and available seats. |
| FR-3.4 | The user shall be able to open a modal with the full event details. |
| FR-3.5 | The user shall be able to register directly from a card or the details modal. |

### FR-4 Bookings

| ID | Requirement |
| --- | --- |
| FR-4.1 | A student shall see only their own bookings; an administrator may see all bookings. |
| FR-4.2 | A booking list shall show the event, date, location, status and available actions. |
| FR-4.3 | A student shall be able to cancel a confirmed booking after confirming a dialog. |
| FR-4.4 | A cancelled booking shall remain in the list/history with status `cancelled`. |
| FR-4.5 | The backend shall prevent duplicate confirmed bookings for the same student and event. |
| FR-4.6 | The backend shall prevent registration for a full event or an event that has started or been cancelled/completed. |
| FR-4.7 | Registration shall atomically decrease `events.seats_available` by one; cancellation shall atomically increase it by one, never above capacity. |
| FR-4.8 | Registration shall award 10 activity points; cancellation shall remove those points, never below zero. |

### FR-5 Administrator dashboard and reports

| ID | Requirement |
| --- | --- |
| FR-5.1 | The admin dashboard shall show total students, total events, total registrations and total categories. |
| FR-5.2 | It shall show charts of registrations by month and events by category, plus a recent activity feed. |
| FR-5.3 | It shall provide quick links to event management and student management. |
| FR-5.4 | The admin statistics and activity endpoints shall be restricted to administrators. |

### FR-6 Event administration

| ID | Requirement |
| --- | --- |
| FR-6.1 | An administrator shall be able to create an event with title, description, category, location, start/end time, capacity, status and image. |
| FR-6.2 | An administrator shall be able to edit and delete events. |
| FR-6.3 | The admin event table shall show capacity, available seats, category, date, status and action buttons. |
| FR-6.4 | Deletion shall ask for confirmation. Events with existing bookings are deleted together with those bookings through `ON DELETE CASCADE`. |
| FR-6.5 | An administrator shall be able to view the students registered for an event. |

### FR-7 Student management

| ID | Requirement |
| --- | --- |
| FR-7.1 | An administrator shall be able to search and filter students by status and role with pagination. |
| FR-7.2 | An administrator shall be able to view student details including registration history. |
| FR-7.3 | An administrator shall be able to update a student's name, email, student ID, phone, department, role and status. |

### FR-8 Profile

| ID | Requirement |
| --- | --- |
| FR-8.1 | A user shall be able to view personal information. |
| FR-8.2 | A user shall be able to edit name, email, student ID, phone, department and avatar URL. |
| FR-8.3 | A user shall be able to change password by supplying the current password and a valid new password. |

### FR-9 Frontend quality

| ID | Requirement |
| --- | --- |
| FR-9.1 | All pages shall be responsive on desktop, tablet and mobile, with a collapsible sidebar on small screens. |
| FR-9.2 | The design system shall use a dark navy sidebar, blue/white palette, rounded components and consistent spacing. |
| FR-9.3 | Loading indicators, success/error toasts, empty states and confirmation dialogs shall be present where appropriate. |
| FR-9.4 | All buttons and links shall work; no placeholder or fake controls shall be shipped. |
| FR-9.5 | No important application data shall be hardcoded in the frontend; it shall come from the REST API. |

### FR-10 Backend quality

| ID | Requirement |
| --- | --- |
| FR-10.1 | The backend shall use separate folders for config, database, middleware, routes, controllers, services and utils. |
| FR-10.2 | Endpoints shall be RESTful and return proper HTTP status codes (200, 201, 400, 401, 403, 404, 409, 500). |
| FR-10.3 | All input shall be validated on the server; invalid data shall be rejected with a descriptive JSON error. |
| FR-10.4 | SQL shall use parameterized queries. |
| FR-10.5 | Errors shall be handled by one centralized error middleware. |
| FR-10.6 | Booking creation and cancellation shall use database transactions. |

---

## 6. Error handling

| Situation | Expected behaviour |
| --- | --- |
| Missing/invalid token | HTTP 401; frontend clears local session and redirects to login. |
| Student accesses admin endpoint | HTTP 403 with `FORBIDDEN`. |
| Validation failure | HTTP 400 with a field-specific message, e.g. "Capacity must be at least 1". |
| Duplicate email | HTTP 409 with `EMAIL_TAKEN`. |
| Duplicate booking | HTTP 409 with `DUPLICATE_BOOKING` and message "You are already registered for this event". |
| Event full | HTTP 409 with `EVENT_FULL`. |
| Event not found / booking not found | HTTP 404. |
| Seat count cannot be restored | Transaction is rolled back; HTTP 500 with `CAPACITY_INCONSISTENT`. |
| Invalid/expired/used verification or reset link | HTTP 400 with `INVALID_TOKEN`, `TOKEN_EXPIRED` or `TOKEN_USED`. |
| Verification email requested too frequently | HTTP 429 with `TOO_MANY_REQUESTS`. |
| Unknown route | HTTP 404 from centralized middleware. |
| Network/server failure | Axios interceptor normalizes the error; a toast shows a readable message. |

Every API error response has the shape:

```json
{ "success": false, "error": { "message": "...", "code": "...", "details": [] } }
```

---

## 7. Database information

SQLite is used with `PRAGMA foreign_keys = ON` and WAL journal mode. The database file is created at `server/data/campushub.db` by `npm run seed`.

| Table | Purpose | Important constraints |
| --- | --- | --- |
| `users` | Students and administrators. | PK `id`, unique case-insensitive `email`, unique `student_id`, role CHECK (`student`/`admin`), status CHECK, hashed password, points CHECK. |
| `categories` | Event categories. | PK `id`, unique name, color and icon for UI badges. |
| `events` | University events. | PK `id`, FK `category_id` (RESTRICT), FK `created_by` (SET NULL), `end_at > start_at`, `capacity > 0`, `0 <= seats_available <= capacity`, status CHECK. |
| `bookings` | Registrations. | PK `id`, FK `user_id` (CASCADE), FK `event_id` (CASCADE), status CHECK, cancelled_at consistency CHECK, partial unique index on (`user_id`, `event_id`) where status is confirmed. |
| `activity_logs` | Audit/timeline records. | PK `id`, FK `user_id` (SET NULL), action, entity type/id, description, timestamp. |
| `auth_tokens` | Single-use verification/reset tokens. | PK `id`, FK `user_id` (CASCADE), type CHECK, unique `token_hash` (SHA-256 only), `expires_at`, `used_at`. |
| `email_outbox` | Development mail log for verification/reset links. | PK `id`, recipient, subject, body, link, timestamp. |

Indexes: event category, event status+start date, booking user, booking event, activity creation time, plus the partial unique booking index.

Data consistency is protected by:
- foreign keys and CHECK constraints in the schema,
- the partial unique index for duplicate prevention,
- conditional UPDATE statements for atomic seat changes,
- `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK` transactions for booking changes.

---

## 8. Core workflows

### Student registration for an event

1. Student logs in; JWT is saved in `localStorage`.
2. Student searches/filters events in the catalogue and opens details.
3. Student clicks **Register**.
4. Frontend calls `POST /api/bookings` with `{ eventId }` and the Bearer token.
5. Backend authenticates, validates input and opens a transaction.
6. Backend checks event exists, is upcoming and has not started, checks for a duplicate, then atomically decrements seats.
7. Backend inserts the booking, awards 10 points, logs the activity and commits.
8. Frontend shows a success toast and refreshes events/bookings/dashboard data.

### Cancellation

1. Student opens **My Bookings** and clicks **Cancel**.
2. A confirmation dialog is shown.
3. Frontend calls `PATCH /api/bookings/:id/cancel`.
4. Backend verifies ownership, marks the booking cancelled, atomically restores one seat (capped at capacity), removes 10 points and logs the activity — all in one transaction.
5. Frontend refreshes the list and shows the new status.

### Email verification

1. A new student submits the registration form.
2. The API creates the account with `email_verified_at = NULL` and generates a random token.
3. Only the SHA-256 hash of the token is stored in `auth_tokens`; the full token is placed in a verification link in `email_outbox`.
4. The student opens `/verify-email?token=...` from the email (or from `npm run mail:list`).
5. The frontend calls `POST /api/auth/verify-email`; the API checks expiry and single use, sets `email_verified_at`, logs the activity and returns the updated user.
6. The dashboard verification reminder disappears after the Pinia auth store refreshes.

### Password recovery

1. The user clicks **Forgot password?** and submits their email.
2. The API always returns the same generic message, whether or not the account exists.
3. For an existing active account, a reset token is hashed into `auth_tokens` and a `/reset-password?token=...` link is written to `email_outbox`.
4. The user opens the link, enters a new password and submits.
5. The API validates the token, updates the bcrypt hash, invalidates all other reset tokens for that user and logs the activity in one transaction.
6. The old password no longer works; the used link cannot be reused.

### Administrator event management

1. Administrator logs in and opens **Manage Events**.
2. Create/Edit opens a validated form; submit sends `POST /api/events` or `PUT /api/events/:id`.
3. Delete asks for confirmation, then calls `DELETE /api/events/:id`.
4. Server validates role and fields, writes to SQLite and logs the activity.
5. The table refreshes with current seat counts.

---

## 9. Acceptance criteria

1. A fresh clone can install dependencies, seed the database and start both servers with the documented commands.
2. Seeded student and administrator accounts can log in and are redirected to role-appropriate dashboards.
3. All listed pages load real API data and no primary data is hardcoded in Vue components.
4. Search, category, date and status filters return correct results from the API.
5. A student can register once; a second attempt is rejected.
6. A full event rejects new registrations; cancellation restores exactly one seat.
7. Students cannot create/edit/delete events; administrators can.
8. Invalid form data is rejected by the backend with a useful error.
9. Data survives a backend restart because it is stored in an SQLite file.
10. New accounts can be verified by a single-use email link, and password recovery replaces the password with a single-use reset link.
11. `npm test` passes all backend integration tests; `npm run test:ui` passes all browser interaction checks.
12. `npm run build` produces a production bundle without errors.
13. Screenshots exist in `docs/screenshots/` and match the blue/white design reference.
14. `README.md`, `REQUIREMENTS.md` and `QNA_PREPARATION.md` are present and complete.

---

## 10. Required technology stack (non-negotiable)

| Layer | Technology |
| --- | --- |
| Frontend | Vue 3, Vite, Pinia, Vue Router, modern CSS, Axios |
| Backend | Node.js, Express.js, REST API |
| Database | SQLite via Node.js built-in `node:sqlite` with parameterized queries |
| Testing | Node.js test runner, Puppeteer-driven browser smoke checks |
| Runtime | Node.js 22.5+ (for the built-in SQLite module) |

Any change to this stack would violate the assessment brief.

---

## 11. Out of scope / limitations

- Email delivery uses a local SQLite outbox rather than an external SMTP provider because no mail credentials are supplied. The verification/reset token flow itself is complete.
- JWT refresh tokens are not implemented; tokens are valid for 7 days.
- File uploads for event images are not implemented; images are selected from bundled SVG assets by URL.
- Real payment functionality is not applicable to university event registration.
