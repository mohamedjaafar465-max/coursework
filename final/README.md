# CampusHub — University Management Platform

CampusHub is a complete full-stack university management web application. Students can discover university events, register for activities, manage their bookings and maintain a personal profile. Administrators can manage events and students, view registrations and monitor university activity through a professional dashboard.

The interface follows a blue-and-white commercial dashboard design: dark navy sidebar, clean top bar, rounded statistic cards, image-based event cards, professional tables and responsive layouts. All primary data is stored in SQLite and accessed through a REST API — the frontend does not use a fake data source.

---

## Screenshots

Real screenshots captured from the running application with `npm run screenshots`.

### Student dashboard

![Student dashboard](docs/screenshots/student-dashboard.png)

### Events catalogue

![Events catalogue](docs/screenshots/events-catalogue.png)

### My bookings

![My bookings](docs/screenshots/my-bookings.png)

### Admin dashboard

![Admin dashboard](docs/screenshots/admin-dashboard.png)

### Admin event management

![Admin event management](docs/screenshots/admin-events.png)

---

## Features

### Students

- JWT login and registration with email verification.
- Password recovery by single-use email link; password change from the profile page.
- Personal dashboard: greeting, registered event count, available events, activity points, upcoming events, recent activity timeline and a verification reminder.
- Events catalogue with search, category, date and status filters plus sorting and pagination.
- Event detail modal with image, description, date, location, category and live seat count.
- Event registration with duplicate and capacity protection.
- My Bookings page with statuses, details and cancellation with confirmation.
- Editable profile and password change.

### Administrators

- Admin dashboard with totals (students, events, registrations, categories), monthly registration chart, category donut chart and activity feed.
- Full event CRUD: create, edit, delete, capacity, dates, location, category, status and image.
- Registered-student list for each event.
- Student management: search, filter, view details, edit account details, role and status.
- Activity logs for important actions.

### Business rules and data integrity

- One active booking per student per event (SQLite partial unique index + transaction check).
- Registration rejected for full, cancelled, completed or already-started events.
- `seats_available` atomically decreases on registration and increases on cancellation, never outside `0..capacity`.
- 10 activity points awarded on registration and removed on cancellation (floored at zero).
- Only administrators can create, edit or delete events and manage students.
- Server-side validation for all input; centralized JSON error handling.
- Email verification/reset links are single-use, expire (24 hours / 30 minutes), and are stored only as SHA-256 hashes.
- Changing an email address resets verification and sends a new link.
- SQLite foreign keys enforced; related bookings cascade when a student or event is deleted.
- Persistent SQLite storage — data survives a server restart.

---

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | Vue 3, Vite 6, Pinia, Vue Router 4, modern CSS, Axios, lucide-vue-next icons |
| Backend | Node.js 22+, Express 4, REST API, JWT, bcryptjs, Helmet, CORS, Morgan |
| Database | SQLite through Node.js built-in `node:sqlite`, WAL mode, foreign keys on |
| Tests | Node.js test runner, Puppeteer browser smoke checks |

> Node.js **22.5 or newer** is required because the project uses the built-in `node:sqlite` module instead of an external SQLite driver.

---

## Installation

### 1. Install dependencies

From the project root:

```bash
cd C:/Users/moham/Desktop/coursework/final
npm install
```

This installs both npm workspaces (`server` and `client`).

### 2. Configure environment (optional)

Copy `.env.example` to `.env` if you want to change defaults:

```bash
cp .env.example .env
```

```dotenv
PORT=5000
JWT_SECRET=change-this-secret-before-submitting
JWT_EXPIRES_IN=7d
DB_PATH=./server/data/campushub.db
CORS_ORIGIN=http://localhost:5173
```

The client uses `VITE_API_URL` (see `client/.env.example`); by default it points to `http://localhost:5000/api`.

### 3. Initialize the database

```bash
npm run seed
```

To **delete and recreate** the database with fresh demo data:

```bash
npm run seed:reset
```

The seed creates 7 users, 6 categories, 10 events and sample bookings.

**Demo accounts**

| Role | Email | Password |
| --- | --- | --- |
| Student | `student@campushub.edu` | `Student@123` |
| Admin | `admin@campushub.edu` | `Admin@123` |

The login page also has one-click demo buttons for both roles. Seeded accounts are already verified; newly registered accounts start unverified.

### 3b. Demonstrating verification and password recovery

No external SMTP account is required. Sent messages are written to the SQLite `email_outbox` table and can be viewed in the terminal:

```bash
npm run mail:list
npm run mail:list -- --email=student@campushub.edu
```

1. Register a new account. A verification email is created automatically.
2. Run `npm run mail:list`, copy the `/verify-email?token=...` link into the browser, and the account becomes verified.
3. On the login page click **Forgot password?**, submit the email, run `npm run mail:list` again, and open the `/reset-password?token=...` link.
4. Choose a new password and sign in with it. Old passwords stop working and used links cannot be reused.

Signed-in users can also open **Profile** to resend a verification email or view their own development mailbox through `GET /api/auth/mailbox`.

### 4. Start the application

Run both servers together:

```bash
npm run dev
```

Or start them separately in two terminals:

```bash
npm run dev:server     # API
npm run dev:client     # Vue app
```

For a production-style run:

```bash
npm run build
npm start
```

### URLs

| Service | URL |
| --- | --- |
| Frontend (Vue dev server) | http://localhost:5173 |
| Backend health check | http://localhost:5000/api/health |
| REST API base | http://localhost:5000/api |

---

## Main npm scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start API and Vue dev server together. |
| `npm run dev:server` | Start API in watch mode. |
| `npm run dev:client` | Start Vue dev server. |
| `npm run build` | Build the production frontend into `client/dist`. |
| `npm start` | Start the Express API. |
| `npm run seed` | Create/seed the SQLite database if empty. |
| `npm run seed:reset` | Recreate the database from scratch. |
| `npm test` | Run 8 backend API and business-rule tests. |
| `npm run test:ui` | Run 8 real-browser interaction checks. |
| `npm run screenshots` | Capture screenshots into `docs/screenshots`. |
| `npm run mail:list` | Show development emails (verification/reset links). |

---

## Project structure

```text
final/
├─ package.json                 # root workspace scripts
├─ .env.example / .gitignore
├─ README.md
├─ REQUIREMENTS.md
├─ QNA_PREPARATION.md
├─ server/
│  ├─ src/
│  │  ├─ config/index.js        # configuration from environment
│  │  ├─ database/
│  │  │  ├─ connection.js       # SQLite connection, PRAGMAs, transactions
│  │  │  ├─ schema.sql          # tables, constraints and indexes
│  │  │  └─ seed.js             # realistic demo data
│  │  ├─ middleware/
│  │  │  ├─ auth.js             # JWT authentication and admin guard
│  │  │  ├─ validate.js         # reusable validation rules
│  │  │  └─ errorHandler.js     # 404 and centralized error responses
│  │  ├─ routes/                # auth, events, bookings, dashboard, admin
│  │  ├─ controllers/           # request/response layer
│  │  ├─ services/              # business rules, SQL, auth tokens, mail outbox
│  │  ├─ utils/                 # AppError, response helper, date helpers
│  │  ├─ app.js                 # Express app setup
│  │  └─ server.js              # HTTP server entry point
│  └─ tests/api.test.js
├─ client/
│  ├─ index.html
│  ├─ vite.config.js
│  ├─ public/
│  │  ├─ favicon.svg
│  │  └─ images/*.svg           # banner and event illustrations
│  └─ src/
│     ├─ main.js / App.vue
│     ├─ api/client.js          # Axios instance, JWT and error interceptors
│     ├─ assets/styles/main.css # global design system
│     ├─ components/            # EventCard, StatCard, badges, dialogs, charts
│     ├─ layouts/AppLayout.vue
│     ├─ router/index.js        # page routes and guards
│     ├─ stores/                # Pinia: auth, ui, events, bookings, dashboard, admin
│     ├─ utils/format.js
│     └─ views/                 # dashboard, events, bookings, profile, admin, verification/recovery pages
├─ scripts/
│  ├─ capture-screenshots.mjs
│  ├─ verify-ui.mjs
│  └─ show-mail.mjs             # print development emails and links
└─ docs/screenshots/
```

---

## Database structure

| Table | Description |
| --- | --- |
| `users` | Students and admins; unique email, hashed password, role, status, points. |
| `categories` | Event categories with colour and icon metadata. |
| `events` | Event details, capacity, live `seats_available`, status and creator. |
| `bookings` | Registrations with status and timestamps; one active booking per user/event. |
| `activity_logs` | Audit records shown in dashboards and activity timelines. |
| `auth_tokens` | Hashed, single-use verification and password-reset tokens. |
| `email_outbox` | Development mail log containing sent verification/reset links. |

Relationships:

- `events.category_id → categories.id` (`ON DELETE RESTRICT`)
- `events.created_by → users.id` (`ON DELETE SET NULL`)
- `bookings.user_id → users.id` (`ON DELETE CASCADE`)
- `bookings.event_id → events.id` (`ON DELETE CASCADE`)
- `activity_logs.user_id → users.id` (`ON DELETE SET NULL`)
- `auth_tokens.user_id → users.id` (`ON DELETE CASCADE`)

The full schema, including CHECK constraints and indexes, is in `server/src/database/schema.sql`.

---

## API overview

All endpoints are prefixed with `/api`. All errors use the shape:

```json
{ "success": false, "error": { "message": "...", "code": "..." } }
```

### Public

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Service health check. |
| POST | `/api/auth/register` | Create a student account. |
| POST | `/api/auth/login` | Log in and receive a JWT. |
| GET | `/api/events` | List events with `search`, `category`, `status`, `date`, `sort`, `page`, `limit`. |
| GET | `/api/events/categories` | List categories. |
| GET | `/api/events/:id` | Event details. |
| POST | `/api/auth/verify-email` | Verify email with `{ "token": "..." }`. |
| POST | `/api/auth/forgot-password` | Request a password reset link. |
| POST | `/api/auth/reset-password` | Set a new password with `{ "token": "...", "password": "..." }`. |

### Authenticated

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/auth/me` | Current user from JWT. |
| GET/PATCH | `/api/auth/profile` | View/update profile. |
| PATCH | `/api/auth/password` | Change password. |
| POST | `/api/auth/resend-verification` | Resend verification email (60-second cooldown). |
| GET | `/api/auth/mailbox` | Development emails sent to the signed-in user. |
| GET | `/api/bookings` | My bookings (all bookings for admins). |
| POST | `/api/bookings` | Register for an event: `{ "eventId": 1, "notes": "" }`. |
| GET | `/api/bookings/:id` | Booking details. |
| PATCH | `/api/bookings/:id/cancel` | Cancel a booking and restore a seat. |
| GET | `/api/dashboard/student` | Student dashboard data. |

### Administrator only

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST/PUT/DELETE | `/api/events`, `/api/events/:id` | Create, edit, delete events. |
| GET | `/api/events/:id/participants` | Students registered for an event. |
| GET | `/api/dashboard/admin` | Admin statistics and charts. |
| GET | `/api/admin/students` | List/search students. |
| GET/PATCH | `/api/admin/students/:id` | Student detail / update account. |
| GET | `/api/admin/activity-logs` | Activity log entries. |

Protected endpoints require the header `Authorization: Bearer <jwt>`.

---

## Testing

```bash
npm test        # backend integration tests
npm run test:ui # browser interaction tests
npm run build   # production build check
```

**Backend results (10/10 passing):** login/JWT, event filters, admin-only event CRUD, duplicate registration rejection, capacity/cancellation consistency, invalid input rejection, role-appropriate dashboards, SQLite persistence, single-use email verification, password recovery with reset link.

**Browser results (8/8 passing):** student login form, event search, registration from event card, cancellation with confirmation dialog, admin login/dashboard, event create, event edit, event delete with confirmation dialog.

**Restart persistence:** a fresh API process started against the same database file returned all 10 seeded events and accepted the seeded student login, confirming data survives a server restart.

---

## Preparing for Gitee submission

The repository root is this `final` folder. `.gitignore` already excludes `node_modules/`, `.env`, `dist/` and generated `*.db*` files, so no secrets or large generated files are committed. The database is recreated with `npm run seed`.

```bash
git init
git add .
git commit -m "Add CampusHub full-stack university management platform"
git remote add origin https://gitee.com/<your-account>/campushub.git
git branch -M main
git push -u origin main
```

Replace `<your-account>` with your Gitee username. Only report a successful push after the command completes without errors.

---

## Known limitations

- Email delivery uses a local SQLite outbox instead of an external SMTP provider, because no mail credentials are provided in the assessment environment. The token/link logic is complete and can be switched to SMTP by replacing `sendMail()`.
- No JWT refresh token. Tokens last 7 days.
- Event images are selected from bundled SVG assets; there is no file-upload UI.
- The charts are hand-built SVG/CSS components rather than a charting library, keeping dependencies small.
- The application is designed for a single university instance; there is no multi-tenant organisation model.

For a detailed requirements contract and teacher Q&A practice, read `REQUIREMENTS.md` and `QNA_PREPARATION.md`.
