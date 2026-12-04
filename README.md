# COMP3123 Assignment 2 – Employee Management (MERN)

A full stack employee management app. Users sign up, log in and manage **their own** employees (create, view, update, delete, search) with profile pictures. Each user can only ever see and change the employees they created.

- **Backend:** Node.js, Express, MongoDB/Mongoose, JWT, bcrypt, Helmet, express-rate-limit, express-validator, Multer, CORS, Winston logging
- **Frontend:** React 18 (Vite), react-router-dom, Axios, Material UI, TanStack Query, notistack (toasts)
- **Deployment:** Docker Compose with four services: `mongo`, `mongo-express`, `backend`, `frontend`
- **Database name:** `comp3123_assignment2`

> The frontend was created with **Vite** instead of create-react-app (allowed by the spec). Vite env variables start with `VITE_`.

---

## Table of contents

1. [Architecture](#architecture)
2. [Project structure](#project-structure)
3. [Installation and running](#installation-and-running)
4. [Configuration (environment variables)](#configuration-environment-variables)
5. [API](#api)
6. [Authentication and authorization](#authentication-and-authorization)
7. [Security](#security)
8. [Frontend](#frontend)
9. [Logging and health check](#logging-and-health-check)
10. [Testing](#testing)
11. [How it works (evaluation talking points)](#how-it-works-evaluation-talking-points)
12. [Known limitations](#known-limitations)
13. [Generative AI usage](#generative-ai-usage)

---

## Architecture

```
          Browser (http://localhost:3000)
   ┌──────────────────────────────────────────┐
   │ React app (served by nginx, "frontend")  │
   │  Axios ── Authorization: Bearer <jwt> ───┼──────┐
   └──────────────────────────────────────────┘      │ HTTP/JSON + multipart (CORS)
                                                     ▼
                                  ┌──────────────────────────────────┐
                                  │ Express API ("backend", :5000)    │
                                  │ Helmet · CORS · rate limit ·      │
                                  │ JWT auth · validation · Multer    │
                                  │ /api/v1/user  /api/v1/emp         │
                                  │ /uploads (images)  /health        │
                                  └───────────────┬──────────────────┘
                                                  │ Mongoose (mongodb://mongo:27017)
                                                  ▼
       mongo-express (:8081) ───────────► ┌──────────────────┐
       (DB viewer, basic auth)            │ MongoDB ("mongo") │  not exposed to the host
                                          └──────────────────┘
```

- The **browser** loads the React app from the `frontend` container and then talks **directly** to the backend on `http://localhost:5000`. Because these are two different origins (port 3000 vs 5000), the backend must allow the frontend origin with **CORS**.
- **Only the backend connects to MongoDB.** The frontend never has a database URL or credentials.
- Profile pictures are saved on disk in the backend (`uploads/`, a Docker volume) and only their path (e.g. `/uploads/3f9c…e1.png`) is stored in MongoDB.

## Project structure

```
101569135_comp3123_assignment2_reactjs/
├── docker-compose.yml          # 4 services: mongo, mongo-express, backend, frontend
├── .env.example                # variables for Docker Compose (copy to .env)
├── README.md
├── .gitignore
├── postman/
│   ├── COMP3123_Assignment2.postman_collection.json
│   └── sample-files/           # avatar.png, not-an-image.txt, too-large.jpg for upload tests
├── backend/
│   ├── Dockerfile
│   ├── .env.example            # variables for running the backend without Docker
│   ├── server.js               # connects to MongoDB, starts the server
│   ├── app.js                  # Express app: Helmet, CORS, logging, routes, errors
│   ├── config/                 # env.js (validated env vars), db.js (Mongo connection), paths.js
│   ├── routes/                 # userRoutes.js, employeeRoutes.js
│   ├── controllers/            # userController.js, employeeController.js
│   ├── models/                 # User.js, Employee.js
│   ├── middleware/             # auth, validate, upload (Multer), rateLimiter, requestLogger, errorHandler
│   ├── validators/             # express-validator rules for users, employees, search
│   ├── utils/                  # logger, ApiError, escapeRegex, files, asyncHandler
│   ├── uploads/                # stored profile pictures (git-ignored, .gitkeep only)
│   └── logs/                   # app.log, error.log (git-ignored, .gitkeep only)
└── frontend/
    ├── Dockerfile              # multi-stage: build with Node, serve with nginx
    ├── nginx.conf              # SPA fallback so deep links like /employees/123 work
    ├── .env.example
    └── src/
        ├── api/                # client.js (Axios instance + interceptors), auth.js, employees.js
        ├── context/            # AuthContext.jsx (session state, login/logout)
        ├── components/         # NavBar, ProtectedRoute, PublicOnlyRoute, EmployeeTable, EmployeeForm, ...
        ├── pages/              # Login, Signup, EmployeeList, AddEmployee, EmployeeDetails, EditEmployee, NotFound
        ├── hooks/              # useDebounce, useDeleteEmployee
        └── utils/              # session.js, validation.js, errors.js, format.js
```

## Installation and running

### 1. Clone the repository

```bash
git clone https://github.com/cholohotsauce/101569135_comp3123_assignment2_reactjs.git
cd 101569135_comp3123_assignment2_reactjs
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and set at least `JWT_SECRET` (a long random string) and `MONGO_EXPRESS_PASSWORD`. Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`.env` is git-ignored and must never be committed.

### 3a. Run with Docker Compose (recommended)

```bash
docker compose up --build
```

Shortcut for steps 2 and 3a on macOS/Linux: `./setup.sh` creates `.env` with a random `JWT_SECRET` on first run and then runs `docker compose up --build`.

This builds and starts all four services. The frontend waits until the backend's health check passes, and the backend waits until MongoDB is healthy.

| Service | URL |
|---|---|
| React app | http://localhost:3000 |
| Backend API | http://localhost:5000/api/v1 |
| Health check | http://localhost:5000/health |
| mongo-express | http://localhost:8081 (login with `MONGO_EXPRESS_USER` / `MONGO_EXPRESS_PASSWORD`) |

Stop with `Ctrl+C` or `docker compose down`. Add `-v` (`docker compose down -v`) to also delete the database, uploaded pictures and logs.

### 3b. Run locally without Docker

Requires Node.js 18+ and a MongoDB server on `localhost:27017`.

```bash
# Terminal 1: backend
cd backend
cp .env.example .env        # set JWT_SECRET
npm install
npm run dev                 # http://localhost:5000

# Terminal 2: frontend
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:3000
```

### 4. Open the application

Go to http://localhost:3000, sign up, log in and add employees.

**Sample test credentials** (create them through the Signup screen; they are not real accounts):

| User | Username | Email | Password |
|---|---|---|---|
| User A | `usera` | `usera@example.com` | `Password1` |
| User B | `userb` | `userb@example.com` | `Password1` |

### 5. Run the API tests

Import `postman/COMP3123_Assignment2.postman_collection.json` into Postman and run the whole collection in order with the Collection Runner (set the runner's working directory to the `postman/` folder so the sample upload files are found). Or from the command line, with the app running:

```bash
cd postman
npx newman run COMP3123_Assignment2.postman_collection.json --working-dir .
```

The last folder deliberately triggers the login rate limit (429), so login/signup is blocked for the rest of the window (15 minutes by default). Restart the backend (`docker compose restart backend`) to reset it.

## Configuration (environment variables)

### Root `.env` (used by Docker Compose)

| Variable | Example | Purpose |
|---|---|---|
| `JWT_SECRET` | *(long random string)* | **Secret.** Signs and verifies JWTs. Required. |
| `JWT_EXPIRES_IN` | `1h` | Token lifetime. |
| `MONGO_EXPRESS_USER` | `admin` | mongo-express login. Required. |
| `MONGO_EXPRESS_PASSWORD` | *(choose one)* | **Secret.** mongo-express password. Required. |
| `CORS_ORIGIN` | `http://localhost:3000` | Frontend origin(s) allowed by CORS, comma-separated. No wildcard. |
| `VITE_API_URL` | `http://localhost:5000` | Backend URL baked into the frontend build (the browser calls it). |
| `FRONTEND_PORT` / `BACKEND_PORT` / `MONGO_EXPRESS_PORT` | `3000` / `5000` / `8081` | Host ports. |
| `AUTH_RATE_LIMIT_MAX` | `10` | Failed login/signup attempts allowed per window, per IP. |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` | Auth rate-limit window (15 minutes). |
| `API_RATE_LIMIT_MAX` | `500` | Requests per 15 minutes per IP for all other `/api` routes. |
| `MAX_UPLOAD_MB` | `2` | Maximum profile picture size. |

`MONGODB_URI` and `PORT` are set inside `docker-compose.yml` (`mongodb://mongo:27017/comp3123_assignment2`, `5000`) because they contain no secrets.

### `backend/.env` (only when running without Docker)

Same variables as above plus `MONGODB_URI=mongodb://localhost:27017/comp3123_assignment2`, `PORT=5000`, `LOG_LEVEL=info`, `NODE_ENV`. See `backend/.env.example`. The server refuses to start if `MONGODB_URI` or `JWT_SECRET` is missing.

### `frontend/.env`

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000` | Backend origin used by the shared Axios instance. |

Every `VITE_` variable ends up in the JavaScript bundle and is **visible to anyone**, so the frontend contains no secrets.

## API

Base URL: `http://localhost:5000`. All employee routes require `Authorization: Bearer <jwt>`. All errors use one JSON shape:

```json
{ "status": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "Email must be a valid email address" }] }
```

| # | Method | Endpoint | Success | Description |
|---|---|---|---|---|
| 1 | POST | `/api/v1/user/signup` | 201 | Register. Body: `username`, `email`, `password`. |
| 2 | POST | `/api/v1/user/login` | 200 | Body: `username` **or** `email`, plus `password`. Returns `token`. |
| 3 | GET | `/api/v1/emp/employees` | 200 | List the logged-in user's employees. |
| 4 | POST | `/api/v1/emp/employees` | 201 | Create. JSON or `multipart/form-data` with optional `profile_picture` file. |
| 5 | GET | `/api/v1/emp/employees/{eid}` | 200 | One employee (owned by the user). |
| 6 | PUT | `/api/v1/emp/employees/{eid}` | 200 | Partial update. JSON or multipart; a new `profile_picture` replaces the old one; `remove_picture=true` removes it. |
| 7 | DELETE | `/api/v1/emp/employees?eid=xxx` | 204 | Delete (also deletes the stored picture). |
| 8 | GET | `/api/v1/emp/employees/search?department=&position=` | 200 | **New.** Owner-scoped, case-insensitive, partial match. Returns `[]` when nothing matches. |
| – | GET | `/uploads/<file>` | 200 | Serves stored pictures. |
| – | GET | `/health` | 200 / 503 | Health check. |

**Examples**

```http
POST /api/v1/user/login
{ "email": "usera@example.com", "password": "Password1" }

200 OK
{ "status": true, "message": "Login successful.", "token": "eyJhbGciOi...", "user": { "id": "…", "username": "usera", "email": "usera@example.com" } }
```

```http
POST /api/v1/emp/employees   (multipart/form-data)
first_name=Ann  last_name=Lee  email=ann@company.com  position=Developer
department=Engineering  salary=85000  date_of_joining=2024-03-01  profile_picture=<file>

201 Created
{ "status": true, "message": "Employee created successfully.", "employee_id": "…",
  "employee": { "_id": "…", "first_name": "Ann", …, "profile_picture": "/uploads/42077c35-…-76bb16f1ec92.png", "user": "<owner id>" } }
```

```http
GET /api/v1/emp/employees/search?department=engin&position=dev
200 OK  →  [ { …employee… } ]      (or [] when nothing matches)
```

**Employee fields and validation**

| Field | Rule |
|---|---|
| `first_name`, `last_name`, `position`, `department` | required text, 1–50 chars |
| `email` | required, valid email, unique per user (409 on duplicate) |
| `salary` | required, number > 0 |
| `date_of_joining` | required, ISO date `YYYY-MM-DD` |
| `profile_picture` | optional file, JPEG/PNG/WebP only, max 2 MB |
| `user` | **never accepted from the client**; set from the JWT (sending it is a 400) |

**Status codes used:** `200, 201, 204, 400` (validation, bad id, bad file, malformed JSON), `401` (no/invalid/expired token, wrong credentials), `403` (employee belongs to another user), `404` (employee or route not found), `409` (duplicate username/email), `429` (rate limit), `500` (unexpected error, no stack trace sent), `503` (health check when the DB is down).

## Authentication and authorization

1. **Signup:** the password is validated (8–64 chars, at least one letter and one number), then hashed with **bcrypt** (12 salt rounds) in the User model's `pre('save')` hook. The hash is excluded from queries (`select: false`) and from JSON output.
2. **Login:** the user is found by username **or** email and the password is compared with `bcrypt.compare`. Wrong username and wrong password give the same message, so accounts can't be enumerated. On success the server signs a JWT `{ sub: userId, username }` with `JWT_SECRET`, valid for `JWT_EXPIRES_IN` (1 hour).
3. **Frontend storage:** the token and basic user info are stored in `localStorage` (keys `token`, `user`) and mirrored in React Context, so the session survives a page refresh.
4. **Sending the token:** an Axios **request interceptor** adds `Authorization: Bearer <jwt>` to every request.
5. **Verifying:** `middleware/auth.js` verifies the signature and expiry. Missing, malformed, invalid or expired tokens get `401`. The user id is taken **only** from the verified token (`req.user.id`).
6. **Ownership:** every employee query includes `{ user: req.user.id }`, e.g. `Employee.findOne({ _id: eid, user: req.user.id })`. Changing the `eid` in the URL cannot reach another user's employee because the database simply returns nothing. When nothing is found, the API checks whether the id exists at all to answer `403` (belongs to someone else) or `404` (doesn't exist); the other user's data is never returned or modified. Search uses the same owner filter.

## Security

| Feature | Where | Details |
|---|---|---|
| Password hashing | `models/User.js` | bcrypt, 12 rounds; never stored or returned in plain text |
| JWT | `middleware/auth.js` | HS256 signed with `JWT_SECRET`, 1 h expiry, `Authorization: Bearer` |
| Helmet | `app.js` | Security headers (CSP, `X-Content-Type-Options`, frame protection, HSTS, …). `crossOriginResourcePolicy` is set to `cross-origin` so the React app on port 3000 may display images from `/uploads` on port 5000 (Helmet's default `same-origin` would block them). |
| Rate limiting | `middleware/rateLimiter.js` | **What:** caps how many requests one IP may make in a time window. **Protected:** `POST /api/v1/user/login` and `/signup` allow 10 failed attempts per 15 min per IP (successful logins don't count, so real users aren't locked out); all other `/api` routes allow 500 requests per 15 min. **When exceeded:** `429 Too Many Requests` with a JSON message and `Retry-After`/`RateLimit` headers; the event is logged; the UI shows the message on the form. |
| Input validation | `validators/`, `middleware/validate.js` | express-validator on every body field, query and id; unknown search params rejected; owner field rejected; only validated fields (`matchedData`) reach the database |
| CORS | `app.js` | Only origins in `CORS_ORIGIN` get CORS headers (no wildcard). Allowed methods `GET, POST, PUT, DELETE, OPTIONS`; allowed headers `Content-Type, Authorization`. |
| File uploads | `middleware/upload.js` | Multer disk storage, 1 file, `profile_picture` field, JPEG/PNG/WebP MIME types only, **plus a magic-byte check** of the file contents, 2 MB limit, random UUID file names with the extension chosen from the MIME type (the client's file name is never used → no path traversal, no `.html`/`.js`/`.php` uploads). Images are served with `nosniff` and a restrictive CSP. Rejected or orphaned uploads are deleted. |
| Regex safety | `utils/escapeRegex.js` | Search text is escaped before being used in a `$regex`, so `.*` or `(a+)+$` are matched literally (no regex injection / ReDoS). |
| Environment variables | `config/env.js` | Secrets only from env; `.env` is git-ignored; `.env.example` files provided; the server won't start without `JWT_SECRET`. |
| Errors | `middleware/errorHandler.js` | Central JSON errors, no stack traces to clients; malformed JSON → 400. |
| Containers | Dockerfiles, compose | Backend runs as non-root `node` user; MongoDB has no published port; mongo-express protected by basic auth. |

## Frontend

### Routes

| Route | Screen | Access |
|---|---|---|
| `/login` | Login (username or email + password) | Public (logged-in users are redirected to `/employees`) |
| `/signup` | Signup | Public (same redirect) |
| `/employees` | Employee list with search | Protected |
| `/employees/add` | Add employee (with picture + preview) | Protected |
| `/employees/:id` | Employee details | Protected |
| `/employees/:id/edit` | Update employee (pre-filled, replace/remove picture) | Protected |
| `*` | Not Found page | Any |

### Main components

- `ProtectedRoute` / `PublicOnlyRoute`: route guards using `useAuth()`.
- `NavBar`: shows Employees / Add employee / username / Logout when logged in, Login / Sign up otherwise.
- `EmployeeTable`: picture thumbnail, name, position, department, salary, join date, View/Update/Delete actions; hides less important columns on phones.
- `EmployeeForm`: controlled form shared by Add and Update; client validation; file type/size check; image preview with `URL.createObjectURL`; shows backend field errors next to the fields.
- `ConfirmDialog`: confirmation step before every delete.
- `StateViews`: loading, empty ("No employees yet") and error states. `AccessProblem`: friendly 400/403/404 screen.

### State and session management

- `AuthContext` keeps `{ token, user }`, initialised from `localStorage` on load (expired tokens are discarded). It also logs the user out automatically when the token's `exp` time passes, and in all tabs at once.
- Server data (lists, details, search results) is handled with **TanStack Query** (`useQuery`/`useMutation`), which provides loading/error states and caching; after create/update/delete the `employees` queries are invalidated so the list refreshes.
- **Logout** clears `localStorage`, the context and the whole query cache, then navigates to `/login` with `replace`, so the Back button leads to a protected route that immediately redirects to `/login` again.

### Axios configuration (`src/api/client.js`)

- One shared instance: `baseURL = VITE_API_URL + '/api/v1'`, 15 s timeout.
- **Request interceptor:** adds the Bearer token.
- **Response interceptor:** on `401` from any non-auth endpoint, clears the session and redirects to `/login` with "Your session has expired" / "Invalid token". A 401 from `/user/login` is shown on the login form instead ("Invalid username/email or password").
- `src/utils/errors.js` turns every failure into a friendly message: 400 validation, 401, 403, 404, 409 duplicate, 429 rate limit, network failure/server down and timeouts. Raw error objects and stack traces are never shown.
- Search inputs are **debounced** (400 ms) and call the backend search API; nothing is filtered only in the browser.

## Logging and health check

**Where:** `backend/logs/app.log` (everything) and `backend/logs/error.log` (errors only), JSON lines with timestamps, rotated at 5 MB. In Docker the folder is the `logs` volume:

```bash
docker compose exec backend tail -n 20 logs/app.log
```

**What is logged:** server start (port, allowed origins), MongoDB connect/disconnect, every request (method, path, status, duration, IP, user id), signups, login success/failure, validation failures (field names only), authorization failures (cross-user access), rate-limit hits, employee create/update/delete/search, and unexpected errors.

**What is never logged:** passwords, request bodies, query strings, the `Authorization` header / JWTs, `JWT_SECRET`, or DB credentials.

**Health check:** `GET http://localhost:5000/health`

```json
{ "status": "ok", "database": "connected", "uptime": 37, "timestamp": "2026-11-30T00:27:28.881Z" }
```

Returns `503` with `"status": "degraded"` when MongoDB is unreachable. The backend Dockerfile's `HEALTHCHECK` calls it, and the frontend container starts only after the backend is healthy.

## Testing

- **Postman/newman:** 47 requests and 70 assertions, run in order: signup/login (success, duplicate 409, invalid 400, wrong password 401, malformed JSON 400), employees CRUD with picture upload, wrong file type and too-large file (400), picture replaced and old file deleted, search (department, partial position, both, no match `[]`, regex characters escaped, missing params 400), **two-user checks** (User B gets 403 for view/update/replace picture/delete of User A's employee; lists and searches never contain the other user's employees), delete 204 with picture removal, CORS allowed/blocked origin, unknown route 404 and the 429 rate limit.
- **Through the UI:** signup/login validation, add/view/update/delete, search and clear, upload preview and rejected files, two users opening each other's `/employees/<id>` URLs (shows "Access denied"), logout + Back button, invalid/expired token redirect, 429 message on the login form, and mobile width.

### Screenshots

All evidence screenshots are in [`screenshots/`](screenshots/). Test accounts: `usera` / `userb`, password `Password1`.

| Screenshot | Shows |
|---|---|
| [00-docker-compose-ps.png](screenshots/00-docker-compose-ps.png) | All four Compose services running (backend and mongo healthy) |
| [01-health-check.png](screenshots/01-health-check.png) | Health check `GET /health` |
| [02-signup-validation.png](screenshots/02-signup-validation.png) | Signup client-side validation errors |
| [03-signup-duplicate-409.png](screenshots/03-signup-duplicate-409.png) | Duplicate username (409) |
| [03a-signup-success.png](screenshots/03a-signup-success.png) | Signup success, redirected to login |
| [04-login-invalid.png](screenshots/04-login-invalid.png) | Invalid credentials (401) |
| [05-empty-list.png](screenshots/05-empty-list.png) | After login: empty state |
| [06-add-validation.png](screenshots/06-add-validation.png) | Add employee validation errors |
| [07-add-picture-preview.png](screenshots/07-add-picture-preview.png) | Picture preview before upload |
| [08-employee-details.png](screenshots/08-employee-details.png) | Employee details with picture |
| [09-upload-wrong-type.png](screenshots/09-upload-wrong-type.png) | Rejected file type |
| [10-upload-too-large.png](screenshots/10-upload-too-large.png) | Rejected file over 2 MB |
| [11-employee-list.png](screenshots/11-employee-list.png) | Employee list with thumbnails and placeholder |
| [12-search-department.png](screenshots/12-search-department.png) | Search by department ("eng") |
| [13-search-both.png](screenshots/13-search-both.png) | Search by department and position |
| [14-search-no-results.png](screenshots/14-search-no-results.png) | Search with no results |
| [15-update-form.png](screenshots/15-update-form.png) | Update form pre-filled |
| [16-update-success.png](screenshots/16-update-success.png) | Update saved, picture replaced |
| [17-delete-confirm.png](screenshots/17-delete-confirm.png) | Delete confirmation dialog |
| [18-after-delete.png](screenshots/18-after-delete.png) | List after delete |
| [19-logout-back-button.png](screenshots/19-logout-back-button.png) | After logout, the Back button stays on login |
| [20-protected-route-redirect.png](screenshots/20-protected-route-redirect.png) | Visiting /employees while logged out redirects to /login |
| [21-userB-empty-list.png](screenshots/21-userB-empty-list.png) | User B sees none of User A's employees |
| [22-userB-search.png](screenshots/22-userB-search.png) | User B's search only returns User B's employee |
| [23-userB-view-A-denied.png](screenshots/23-userB-view-A-denied.png) | User B opening User A's employee URL: Access denied (403) |
| [24-userB-edit-A-denied.png](screenshots/24-userB-edit-A-denied.png) | User B opening User A's edit URL: Access denied (403) |
| [25-userA-list-again.png](screenshots/25-userA-list-again.png) | User A sees only User A's employees |
| [26-userA-search.png](screenshots/26-userA-search.png) | User A's search excludes User B's employee |
| [27-invalid-token-redirect.png](screenshots/27-invalid-token-redirect.png) | Invalid token: session cleared, redirected to login |
| [28-mobile-view.png](screenshots/28-mobile-view.png) | Responsive layout at phone width |
| [29-db-users-hashed.png](screenshots/29-db-users-hashed.png) | MongoDB users with bcrypt-hashed passwords |
| [30-db-employees.png](screenshots/30-db-employees.png) | MongoDB employees with `user` owner and `profile_picture` |
| [31-db-ownership.png](screenshots/31-db-ownership.png) | Employee document: `user` references User A's `_id` |
| [32-logs.png](screenshots/32-logs.png) | Local log file entries (no passwords or tokens) |
| [33-rate-limit-429.png](screenshots/33-rate-limit-429.png) | Rate limit (429) message in the UI |
| [34-postman-summary.png](screenshots/34-postman-summary.png) | Postman/newman run: all assertions pass |
| [35-postman-two-user.png](screenshots/35-postman-two-user.png) | Postman two-user authorization tests (403s) |
| [36-postman-429.png](screenshots/36-postman-429.png) | Postman rate-limit test reaching 429 |

### Screenshot checklist for submission

MongoDB `users` (hashed passwords) and `employees` (`user` owner id, `profile_picture`) in mongo-express · signup/login incl. validation errors · list, add, view, update, delete (confirmation dialog) · search results · picture upload success and rejected file · protected route/logout redirect · 429 message · `/health` · `docker compose exec backend tail logs/app.log` · User A vs User B access test.

## How it works (evaluation talking points)

**How do the frontend and backend communicate?** The React app calls the REST API over HTTP using one shared Axios instance (`src/api/client.js`) whose `baseURL` comes from `VITE_API_URL`. Requests and responses are JSON, except create/update with a picture, which send `multipart/form-data` built with `FormData`. The browser talks to the backend directly; the frontend never touches MongoDB.

**How does JWT authentication work, and where is the token stored?** On login the backend checks the bcrypt hash and signs a JWT containing the user id, valid 1 hour. The frontend stores it in `localStorage` (and React Context) so it survives refresh, and the request interceptor sends it as `Authorization: Bearer <jwt>`. The backend verifies the signature and expiry on every employee request. *Trade-off:* `localStorage` is readable by any script on the page, so an XSS bug could steal the token. React escapes output by default, we never use `dangerouslySetInnerHTML`, and tokens are short-lived, which reduces the risk. A more secure alternative is an `httpOnly`, `Secure`, `SameSite` cookie set by the backend: JavaScript can't read it, but you then need CSRF protection and `credentials: true` CORS.

**How do protected routes work?** `<ProtectedRoute>` wraps the employee routes and renders `<Navigate to="/login">` when there's no token. This is only a UX guard; real protection is on the server, which returns 401 without a valid JWT. The response interceptor turns any 401 into "clear session + go to /login".

**How is employee ownership enforced on the server?** The owner id comes from the verified token, never from the request. Every query filters by `{ user: req.user.id }`, so another user's employee is never found, updated or deleted, whatever id is put in the URL. The API answers 403 if the id belongs to someone else and 404 if it doesn't exist.

**How do search and picture upload work end to end?** *Search:* typing in the department/position boxes is debounced 400 ms, then `GET /employees/search?department=…&position=…` is sent. The backend validates the params, escapes the text, and runs `find({ user, department: /text/i, position: /text/i })`; results appear in the same table, and "Clear search" returns to the full list. *Upload:* the form checks type/size, shows a preview, and sends `FormData` with `profile_picture`. Multer checks MIME type and size, writes the file with a random UUID name, the magic bytes are checked, and the controller saves `/uploads/<uuid>.<ext>` in the employee. The frontend displays `VITE_API_URL + profile_picture`, or a placeholder when there is none. Replacing or deleting removes the old file.

**Why is CORS needed and how is it configured?** The app is served from `http://localhost:3000` and the API from `http://localhost:5000`. Different ports are different origins, so the browser blocks the API responses unless the API sends `Access-Control-Allow-Origin`. The `cors` middleware only allows origins listed in `CORS_ORIGIN` (no `*`), the methods GET/POST/PUT/DELETE/OPTIONS and the `Authorization`/`Content-Type` headers, which also makes the preflight for the Bearer header succeed. Helmet's Cross-Origin-Resource-Policy is set to `cross-origin` so `<img>` tags on port 3000 can load pictures from port 5000.

**How does Docker Compose connect the services?** Compose puts all four containers on one private network where each service name is a hostname. The backend connects to `mongodb://mongo:27017/comp3123_assignment2`, and mongo-express to `mongo:27017`. MongoDB has no published port, so only those two can reach it. The backend publishes 5000 and the frontend (nginx) 3000 for the browser. Named volumes keep the database (`mongo-data`), pictures (`uploads`) and logs (`logs`) across rebuilds. Health checks make the backend wait for MongoDB and the frontend wait for the backend's `/health`. Secrets come from the git-ignored `.env`.

**How are errors, 401s and rate limits handled in the UI?** All failures go through `getErrorMessage()`, which maps status codes to friendly text: inline alerts on forms, field-level messages for 400 validation errors, toasts for success/failure, "Access denied"/"Employee not found" screens for 403/404, a retry button for network errors. A 401 clears the session and redirects to login with a message. A 429 shows "Too many login or signup attempts. Please wait…" on the form. Submit buttons are disabled during requests and the app never crashes on a failed request.

## Known limitations

- The JWT is kept in `localStorage` (see the trade-off above) and there is no refresh token: after 1 hour the user must log in again.
- Rate limiting is stored in memory, so it resets when the backend restarts and isn't shared between several backend instances (a Redis store would fix that).
- Pictures are stored on the backend's local disk (Docker volume). That is fine for Docker Compose, but a cloud deployment with an ephemeral disk would need cloud storage (e.g. Cloudinary or S3).
- The frontend's `VITE_API_URL` is baked in at build time; changing it requires `docker compose up --build`.
- MongoDB runs without authentication inside the private Compose network (not exposed to the host). A production setup should enable MongoDB users.
- No pagination on the employee list (fine for assignment-sized data).

## Generative AI usage

Generative AI (Claude, by Anthropic) was used to help write and test this project, as permitted for this assignment, and is declared on the D2L AI Usage Declaration form. All code was reviewed, run and tested, and the author can explain every part of the implementation (see the talking points above).
