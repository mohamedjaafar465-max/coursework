# CampusHub — Final Assessment Q&A Preparation

Use this file to revise. Each topic has:

1. **Simple explanation**
2. **Example code**
3. **Relevant project file**
4. **Practical demonstration** — what to click or type in front of your teacher
5. **Simple answer** — a short English answer you can say

Keep the answers short and honest. If you do not know something, say how you would find out (DevTools, console, server log, database query).

---

## 1. HTML

**Simple explanation.** HTML is the structure of a web page. It describes elements such as headings, paragraphs, buttons, inputs, images and links. In Vue, we write HTML inside `.vue` files in the `<template>` block. Vue then renders it into the real browser DOM.

**Example code.**
```vue
<template>
  <main class="event-grid">
    <h1>Discover Events</h1>
    <button class="btn btn-primary" @click="register(event)">Register</button>
  </main>
</template>
```

**Relevant project file.** `client/src/views/EventsView.vue`, `client/index.html`.

**Practical demonstration.** Open `http://localhost:5173/events`, right-click a card, choose **Inspect**, and point to the `<article>` / `<button>` elements in the Elements panel. Show that the text and buttons are real HTML, not an image.

**Simple answer.** "HTML gives the page its structure. In this project I write the structure in Vue single-file component templates, and the browser receives normal HTML elements after Vue renders them."

---

## 2. CSS

**Simple explanation.** CSS controls presentation: colours, spacing, layout, typography and responsiveness. This project uses plain modern CSS with custom properties (variables), Flexbox, CSS Grid and media queries. No UI framework is used, so the design is our own.

**Example code.**
```css
:root {
  --navy: #101d3a;
  --primary: #2563eb;
  --surface: #ffffff;
  --radius-lg: 18px;
}
.stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
@media (max-width: 900px) { .stat-grid { grid-template-columns: repeat(2, 1fr); } }
```

**Relevant project file.** `client/src/assets/styles/main.css` (imported once in `client/src/main.js`).

**Practical demonstration.** On the dashboard, open DevTools, change the window width with the device toolbar, and show that the statistic cards go from four columns to two/one. In the Styles panel, point to a CSS variable such as `--primary`.

**Simple answer.** "I used a single global CSS design system with variables so colours and spacing stay consistent, plus media queries so the same pages work on desktop, tablet and mobile."

---

## 3. JavaScript

**Simple explanation.** JavaScript adds behaviour: handling clicks, calling APIs, changing data and updating the page. This project uses modern JavaScript modules (`import` / `export`), `async/await`, arrow functions and destructuring. Vue component logic lives in `<script setup>`.

**Example code.**
```js
async function loadEvents() {
  loading.value = true;
  try {
    const { data } = await api.get('/events', { params: filters });
    events.value = data.data.events;
  } finally {
    loading.value = false;
  }
}
```

**Relevant project file.** `client/src/views/EventsView.vue`, `client/src/stores/events.js`, all files under `server/src/`.

**Practical demonstration.** In the Events page, type into the search box and show in the Network tab that a GET request with `?search=...` is sent. Or set a breakpoint in DevTools Sources in `loadEvents` and step through it.

**Simple answer.** "JavaScript connects the interface to the API. For example, when the user types in the search field, a Vue function calls the Express endpoint with `async/await`, then updates reactive state so the page re-renders."

---

## 4. Images and relative paths

**Simple explanation.** An image path tells the browser where to find a file. A **relative** path such as `./images/event-tech.svg` is resolved relative to the current document. A **root-relative** path such as `/images/event-tech.svg` always starts from the site root. Vite serves files in `client/public/` from the root, so `/images/...` works in both development and the production build.

**Example code.**
```html
<img src="/images/event-tech.svg" alt="Technology event" />
```
```js
// Stored in SQLite and returned by the API:
image_url: '/images/event-tech.svg'
```

**Relevant project file.** `client/public/images/*.svg`, `server/src/database/seed.js`, `client/src/components/EventCard.vue`.

**Practical demonstration.** Open an event card, right-click its image and choose **Copy image address**: it should be `http://localhost:5173/images/event-tech.svg`. Also open that URL directly in a new tab.

**Simple answer.** "Event images live in the client's public folder, so I reference them with a root-relative URL like `/images/event-tech.svg`. The API stores that URL in SQLite and the Vue card binds it to the `src` attribute. This avoids broken paths after the production build."

---

## 5. HTML links

**Simple explanation.** Links move the user to another page. Traditional links use `<a href="...">`. In a single-page application we still use anchors, but Vue Router intercepts clicks and swaps components without a full page reload. Programmatic navigation uses `router.push()`.

**Example code.**
```vue
<RouterLink to="/events" class="nav-link">Events</RouterLink>
```
```js
router.push({ name: 'login', query: { redirect: to.fullPath } });
```

**Relevant project file.** `client/src/router/index.js`, `client/src/components/AppSidebar.vue`, `client/src/views/NotFoundView.vue`.

**Practical demonstration.** Click **Events** in the dark sidebar and watch the URL change to `/events` while the top bar and sidebar remain mounted. Then use the browser Back button.

**Simple answer.** "I use Vue Router links. They produce real `<a href>` elements, so links can be opened or bookmarked, but Vue handles navigation client-side. The router also checks authentication and admin role before allowing access."

---

## 6. Forms

**Simple explanation.** A form collects user input. HTML forms use `<form>`, `<input>`, `<select>` and `<button>`. In Vue, `v-model` binds an input to reactive state. The submit event calls a function. On the backend, every value is validated again — the server never trusts the browser.

**Example code.**
```vue
<form @submit.prevent="submit">
  <input v-model="form.title" placeholder="Event title" />
  <select v-model="form.categoryId">
    <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
  </select>
  <button type="submit" class="btn btn-primary">Save event</button>
</form>
```

**Relevant project file.** `client/src/views/AdminEventsView.vue`, `client/src/views/LoginView.vue`, `server/src/middleware/validate.js`.

**Practical demonstration.** Log in as admin, open **Manage Events**, click **Create Event**, submit an empty or too-short title, and show the validation error toast. Then fill it correctly and show the new row in the table.

**Simple answer.** "Forms use `v-model` to bind fields to state and `@submit.prevent` to handle submission in JavaScript. The same rules are validated again in Express middleware, so invalid data can never reach SQLite."

---

## 7. Radio buttons

**Simple explanation.** Radio buttons let the user choose **one** option from a group. Inputs with the same `name` form a group; selecting one automatically deselects the others. In Vue, `v-model` stores the selected `value`.

**Example code.**
```vue
<label v-for="status in statuses" :key="status">
  <input v-model="form.status" type="radio" name="eventStatus" :value="status" />
  {{ status }}
</label>
```

**Relevant project file.** `client/src/views/AdminEventsView.vue` (event status selector in the create/edit modal).

**Practical demonstration.** As admin, open the event form and click two different status options one after the other. Show that only one stays selected, and save an event with status `cancelled` or `upcoming` to prove the value is sent.

**Simple answer.** "Radio buttons are for one choice out of several. In the event form I bind them all to `form.status` with the same `name`, so Vue stores only the chosen status. I use this for event status because an event has exactly one status."

---

## 8. Checkboxes

**Simple explanation.** A checkbox represents an independent yes/no value. Unlike radio buttons, several checkboxes can be checked at the same time. In Vue, `v-model` gives a boolean `true`/`false`.

**Example code.**
```vue
<label class="check-row">
  <input v-model="form.agree" type="checkbox" />
  I agree to the university terms
</label>
<button type="submit" :disabled="!form.agree">Create account</button>
```

**Relevant project file.** `client/src/views/RegisterView.vue` (terms agreement checkbox that must be checked before registration).

**Practical demonstration.** Open `/register`, try to submit without ticking the box (the button is disabled), then tick it and register a test account.

**Simple answer.** "A checkbox is a boolean input. On the registration page the terms checkbox is bound with `v-model` and the submit button is disabled until it is true, which is a simple client-side validation example."

---

## 9. SVG versus JPG

**Simple explanation.** JPG (and PNG) are raster images made of pixels — good for photographs, but they blur when enlarged. SVG is vector XML — sharp at any size, small in file size, and styleable with CSS. This project uses SVG for the banner, event illustrations, icons and favicon, because the design is graphic rather than photographic.

**Example code.**
```html
<!-- SVG used directly as an image -->
<img src="/images/event-career.svg" alt="Career fair" />
```
```vue
<!-- Icon component from lucide-vue-next, also SVG -->
<TicketCheck :size="18" />
```

**Relevant project file.** `client/public/images/*.svg`, `client/public/favicon.svg`, `client/src/components/StatCard.vue`.

**Practical demonstration.** Zoom the browser to 200% on the Events page and show the illustrations stay sharp. Open one `.svg` file in the editor to show it is text/XML.

**Simple answer.** "JPG is pixel-based and best for photos; SVG is vector and stays sharp at any size. I chose SVG for icons and event illustrations because it is lightweight, scalable and works well with the blue design palette. No photo JPGs were needed."

---

## 10. JavaScript variables

**Simple explanation.** Variables store values. Use `const` when the binding never changes, `let` when it changes, and avoid `var` in modern code. In Vue 3, reactive state is created with `ref()` for single values and `reactive()` for objects. A `ref` is read/written through `.value` in JavaScript, but Vue unwraps it automatically in the template.

**Example code.**
```js
const filters = reactive({ search: '', category: '', status: '' });
const loading = ref(false);
let requestId = 0;   // reassigned later
```
```js
loading.value = true;
```

**Relevant project file.** `client/src/views/EventsView.vue`, `client/src/stores/ui.js`.

**Practical demonstration.** In `EventsView.vue`, point to `filters`, `loading` and `events`, then show in the browser that typing in the search field changes the rendered card list without a page reload.

**Simple answer.** "I prefer `const` and `let`. Vue state uses `ref` for primitive values and `reactive` for objects. When a ref changes, Vue re-renders the part of the template that uses it — that is the reactivity system."

---

## 11. Browser Developer Tools

**Simple explanation.** DevTools is the built-in browser toolbox (F12 or Ctrl+Shift+I). The most useful panels are **Elements** (DOM/CSS), **Console** (JavaScript errors and `console.log`), **Network** (HTTP requests, status codes, payloads), **Application** (localStorage) and **Sources** (debugging).

**Example code.** In Console you can inspect the saved session:
```js
localStorage.getItem('campushub_token');
```

**Relevant project file.** `client/src/api/client.js` (interceptors), `client/src/stores/auth.js` (localStorage keys).

**Practical demonstration.**
1. Press F12 → **Network**, log in, and show `POST /api/auth/login` returning 200 with a token.
2. **Application → Local Storage** → show `campushub_token` and `campushub_user`.
3. Register for an event and show `POST /api/bookings` returning 201.
4. Force an error (duplicate registration) and show 409 in Network and the toast in the UI.
5. **Console** → show there are no uncaught errors on a normal flow.

**Simple answer.** "I use DevTools mainly for the Network panel to check request URLs, status codes and JSON bodies, and the Console for JavaScript errors. I also use Application → Local Storage to verify the JWT is stored and removed on logout."

---

## 12. Git and Gitee

**Simple explanation.** Git is version control: it records snapshots of your files so you can see history, revert mistakes and collaborate. Gitee is a Chinese hosting website for Git repositories (similar to GitHub). Basic workflow: `git status`, `git add`, `git commit`, `git push`.

**Example code.**
```bash
git init
git add .
git commit -m "Add CampusHub full-stack application"
git remote add origin https://gitee.com/<your-account>/campushub.git
git branch -M main
git push -u origin main
```

**Relevant project file.** `.gitignore` (excludes `node_modules/`, `.env`, `server/data/*.db*`, `dist/`).

**Practical demonstration.** Run `git status`, show the new/modified files, stage them, commit with a clear message, then show `git log --oneline`. If a Gitee remote exists, show `git remote -v` and push — only say it succeeded if the command actually succeeded.

**Simple answer.** "Git tracks changes locally and Gitee hosts the repository remotely. I keep generated files out of the repository with `.gitignore`, commit logical changes with clear messages, and push to Gitee when the teacher requires submission. I will only claim a push succeeded after seeing the command output."

---

## 13. Vue and Pinia

**Simple explanation.** Vue 3 is a frontend framework for building component-based interfaces. A component has a template (HTML), script (logic) and optional scoped styles. Vue updates the DOM automatically when reactive state changes. Pinia is Vue's official state-management library: it stores shared state (logged-in user, events, bookings, dashboard data) so multiple pages can read the same data without prop drilling.

**Example code.**
```js
// client/src/stores/auth.js
export const useAuthStore = defineStore('auth', {
  state: () => ({ user: storedUser(), token: localStorage.getItem(TOKEN_KEY) }),
  getters: { isAuthenticated: (s) => Boolean(s.token), isAdmin: (s) => s.user?.role === 'admin' },
  actions: {
    async login(credentials) {
      const { data } = await api.post('/auth/login', credentials);
      this.setSession(data);
      return data.user;
    }
  }
});
```
```vue
<script setup>
const auth = useAuthStore();
const store = useEventsStore();
</script>
<template><h1>Welcome, {{ auth.firstName }}</h1></template>
```

**Relevant project file.** `client/src/main.js` (registers Pinia), `client/src/stores/*.js`, `client/src/components/AppSidebar.vue`.

**Practical demonstration.** Log in on one page, navigate to the dashboard and point to the greeting with your name — it comes from the Pinia auth store. Show in DevTools → Vue (if the extension is installed) that the store contains `user` and `token`.

**Simple answer.** "Vue renders reactive components; Pinia holds shared state. For example, after login the auth store saves the JWT and user, so the sidebar, header and dashboard all know the role and name without passing props through every level."

---

## 14. Express REST API

**Simple explanation.** Express is a Node.js web framework. A REST API exposes URLs (endpoints) that clients call with HTTP methods: GET to read, POST to create, PUT/PATCH to update, DELETE to remove. Each response has a status code and JSON body. In this project, routes call controllers, controllers call services, and services talk to SQLite.

**Example code.**
```js
// server/src/routes/bookingRoutes.js
router.post('/', validate(...), controller.store);
router.patch('/:id/cancel', controller.cancel);

// server/src/controllers/bookingController.js
export async function store(req, res) {
  const booking = createBooking(req.user.id, req.body.eventId, req.body.notes);
  ok(res, { booking }, 'Registered for event', 201);
}
```

**Relevant project file.** `server/src/routes/*.js`, `server/src/controllers/*.js`, `server/src/services/*.js`, `server/src/app.js`.

**Practical demonstration.** In a terminal run:
```bash
curl http://localhost:5000/api/health
curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d '{"email":"<student-email>","password":"<student-password>"}'
```
Show the JSON response and status. Then show in DevTools Network how the Vue app calls the same endpoints.

**Simple answer.** "Express handles HTTP requests and returns JSON. I organized it into routes, controllers, services and database code. Routes choose the endpoint, controllers read the request, services contain business rules, and centralized middleware handles errors and validation."

---

## 15. SQLite

**Simple explanation.** SQLite is a lightweight relational database stored in a single file. Tables have columns, primary keys and foreign keys. SQL queries use parameters (`?`) instead of string concatenation, which prevents SQL injection. This project uses Node's built-in `node:sqlite` module, enables `PRAGMA foreign_keys = ON`, and uses WAL mode for safer concurrent reads/writes.

**Example code.**
```sql
CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  seats_available INTEGER NOT NULL CHECK (seats_available >= 0 AND seats_available <= capacity)
);
CREATE UNIQUE INDEX idx_bookings_active_user_event
  ON bookings(user_id, event_id) WHERE status = 'confirmed';
```
```js
db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
```

**Relevant project file.** `server/src/database/schema.sql`, `connection.js`, `seed.js`, `server/src/services/bookingService.js`.

**Practical demonstration.** After registering for an event, show that `seats_available` decreased on the UI. Restart the server and show the booking is still present. If you have a SQLite viewer, open `server/data/campushub.db` and show the `bookings` and `events` rows.

**Simple answer.** "SQLite stores all persistent data in `server/data/campushub.db`. I use primary keys, foreign keys, CHECK constraints and a partial unique index. Booking operations run inside a transaction so the booking row and seat count always change together."

---

## 16. Frontend-to-backend data flow

**Simple explanation.** The browser never reads SQLite directly. It calls the Express API over HTTP, and Express reads/writes the database. The token travels in the `Authorization` header. Axios intercepts responses to normalize errors.

**Steps to remember:**
1. User clicks a button in a Vue component.
2. Component calls a Pinia store action.
3. Store calls Axios (`client/src/api/client.js`) with the JWT header.
4. Express route → validation middleware → controller → service → SQL.
5. JSON response comes back; the store updates state; Vue re-renders the page.

**Example code.**
```js
// client/src/stores/bookings.js
async function createBooking(payload) {
  const { data } = await api.post('/bookings', payload);
  await loadBookings();
  return data;
}
```

**Relevant project file.** `client/src/api/client.js`, `client/src/stores/bookings.js`, `server/src/routes/bookingRoutes.js`, `server/src/services/bookingService.js`.

**Practical demonstration.** In DevTools → Network, filter **Fetch/XHR**, register for an event and click the `bookings` request. Show the request payload (`eventId`), the `Authorization` header, the 201 status and the response JSON. Then show the UI updating after the response.

**Simple answer.** "The frontend sends an HTTP request with a JWT; Express validates it and calls a service that runs parameterized SQL in a transaction. The API returns JSON, the Pinia store updates, and Vue re-renders. The browser never touches the database directly."

---

## 17. Project file structure

**Simple explanation.** A clean structure makes the project easy to explain and maintain. Frontend and backend are separate npm workspaces under the project root.

**Example code (tree).**
```text
final/
├─ package.json              # root scripts: dev, start, build, test, screenshots
├─ REQUIREMENTS.md
├─ QNA_PREPARATION.md
├─ README.md
├─ server/
│  ├─ src/
│  │  ├─ app.js              # Express app, middleware, health route
│  │  ├─ server.js           # starts HTTP server
│  │  ├─ config/             # environment configuration
│  │  ├─ database/           # connection, schema.sql, seed.js
│  │  ├─ middleware/         # auth, validation, centralized errors
│  │  ├─ routes/             # URL definitions
│  │  ├─ controllers/        # request/response handling
│  │  ├─ services/           # business rules and SQL
│  │  └─ utils/              # AppError, response helpers, dates
│  └─ tests/api.test.js
├─ client/
│  ├─ src/
│  │  ├─ api/client.js       # Axios instance and interceptors
│  │  ├─ assets/styles/      # global CSS design system
│  │  ├─ components/         # reusable cards, badges, dialogs
│  │  ├─ layouts/            # AppLayout
│  │  ├─ router/             # routes and guards
│  │  ├─ stores/             # Pinia stores
│  │  ├─ views/              # pages
│  │  ├─ App.vue
│  │  └─ main.js
│  └─ public/images/         # SVG artwork
├─ scripts/                  # screenshot capture and UI verification
└─ docs/screenshots/         # real UI screenshots
```

**Relevant project file.** All of the above.

**Practical demonstration.** In your terminal run `find . -maxdepth 2 -type d` (or open the folder in your editor) and walk through: "frontend here, API here, database schema here, tests here, documentation here."

**Simple answer.** "I separated the app into a Vue client and an Express server. The server has layers — routes, controllers, services and database — so business rules are not inside one file. Tests, scripts and documentation have their own folders too."

---

## 18. Email verification and password recovery

**Simple explanation.** Verification proves the user owns the email address; password recovery lets them set a new password through a link sent to that address. Both use a random token that expires and can be used only once. For security the server stores only the SHA-256 hash of the token. In this assessment there is no external SMTP account, so "sending" a message means writing it to the SQLite `email_outbox` table; the teacher can read it with `npm run mail:list`.

**Example code.**
```js
const token = randomBytes(32).toString('hex');
const tokenHash = createHash('sha256').update(token).digest('hex');
// Store tokenHash, not token. Put token in the emailed link.
```
```js
const record = consumeAuthToken(token, 'verify_email'); // checks expiry + single use
UPDATE users SET email_verified_at = ? WHERE id = ?;
```

**Relevant project file.** `server/src/services/authTokenService.js`, `server/src/services/mailService.js`, `server/src/services/authService.js`, `server/src/routes/authRoutes.js`, `client/src/views/VerifyEmailView.vue`, `client/src/views/ForgotPasswordView.vue`, `client/src/views/ResetPasswordView.vue`, `scripts/show-mail.mjs`.

**Practical demonstration.**
1. Register a new account. Run `npm run mail:list`, copy the `/verify-email?token=...` link into the browser, and show that the dashboard reminder disappears.
2. Log out, click **Forgot password?**, submit your email, run `npm run mail:list` again and open the reset link.
3. Set a new password, sign in with it, and show that the old password gives HTTP 401.
4. Try to open the same reset link twice: the second time shows `This link has already been used`.

**Simple answer.** "Registration creates a single-use verification token; only its hash is stored in SQLite. The user opens the emailed link, the server marks the email as verified, and the same mechanism handles password resets with a 30-minute expiry. Because the assessment has no SMTP credentials, emails are written to a local outbox that can be viewed with `npm run mail:list`."

---

## 19. Quick command cheat sheet

```bash
cd <project-folder>/final
npm install                 # install all dependencies
npm run seed:reset          # recreate and seed server/data/campushub.db
npm run dev                 # start API (5000) and Vue dev server (5173) together
npm test                    # 10 backend integration tests
npm run test:ui             # 8 browser interaction checks
npm run build               # production frontend bundle
npm run screenshots         # regenerate docs/screenshots/*.png
npm run mail:list           # read verification/reset emails and links
```

**Demo accounts**

Use the one-click **Student demo** and **Admin demo** buttons on the login page — they fill a seeded account automatically. No credentials are stored in this document.

Seeded accounts are already email-verified. Newly registered accounts start unverified.

---

## 20. Likely teacher questions — fast answers

| Question | Short answer |
| --- | --- |
| Why Vue 3 and Pinia? | Vue gives reactive components; Pinia shares state such as the logged-in user across pages. |
| Why Express? | It is a minimal Node framework for clean REST endpoints and middleware. |
| Why SQLite? | It is required by the brief, needs no separate server, and is reliable for a small university system. |
| How do you prevent duplicate bookings? | A partial unique index in SQLite plus an explicit check inside a transaction; the API returns 409. |
| How do you prevent overbooking? | An atomic `UPDATE ... WHERE seats_available > 0`; zero changed rows means the event is full. |
| What happens if registration fails halfway? | The transaction rolls back, so no booking or seat change is kept. |
| How do you protect admin pages? | Router guards in Vue and `requireAdmin` middleware on the server. |
| Are passwords safe? | They are hashed with bcrypt and never returned by the API. |
| How does email verification work? | A single-use token is generated; only its SHA-256 hash is stored. Opening the emailed link sets `email_verified_at`. |
| How does password recovery work? | Forgot-password creates a 30-minute single-use reset link; submitting it updates the bcrypt password hash and invalidates other links. |
| Where is data stored? | In `server/data/campushub.db`, which survives server restarts. |
| How did you test? | `npm test` for API/business rules and `npm run test:ui` for real browser interactions. |

**Final tip.** If asked to demonstrate anything, use the browser: log in, register for an event, show the toast, open Network to show the API call, then cancel and show the seat count change. That single flow proves frontend, backend, database, business rules and error handling at once.
