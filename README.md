# Hangout Board — Web App Final

## Overview
Hangout Board is a full-stack web application meant to address the least fun part about seeing your friends: planning. It works like a ticketing hub, except for upcoming hangouts. After creating an account, users create a board for their friend group (or join a friend's board with an invite code). On a board, friends pitch events, move them through a status workflow as plans develop, RSVP, comment, and see who's in. Each board's data is visible only to its members.

Built with **Django REST Framework** (Python) on the back end and **React + TypeScript** on the front end.

## A Note on the Final
This submission builds on the app from my midterm. The [Features](#features) section separates the **15 new features added for the final** from the features that already existed, and calls out anywhere the final changed existing behavior (for example, permissions are now per board).

## Contents
- [Features](#features)
- [Stack](#stack)
- [Setup](#setup)
- [Suggested Walkthrough](#suggested-walkthrough)
- [Tests](#tests)
- [Data Model](#data-model)
- [Status Workflow](#status-workflow)
- [API Overview](#api-overview)
- [Security](#security)
- [Design Notes](#design-notes)
- [Rubric Map](#rubric-map)
- [Project Structure](#project-structure)

## Features

### New in the Final: 15 Features
Feature numbers are used throughout this README (including the Rubric Map).

#### Security Improvements
- **#5 Board-scoped access control:** Every event, comment, RSVP, and activity entry belongs to a board and is visible only to its members. Anyone else gets a "not found" response, so they can't even tell whether a board exists. Covered by isolation tests. *See it:* paste a board's URL while logged in as someone who isn't a member.
- **#6 Rate limiting:** Login (10/min), registration (5/hour), joining by invite code (10/min), and password changes (5/min) are throttled, and each user can own at most 10 boards. The UI shows a "try again in N seconds" message. *See it:* fail a login 11 times in a minute.
- **#7 Password hardening:** Passwords are hashed with Argon2, and Django's validators (common passwords, all-numeric, too similar to the username) run on signup and password change. *See it:* try registering with the password `password`.
- **#8 Input sanitization, security headers, and cache-control:** HTML tags and control characters are stripped from text fields on the server (React also escapes output), all `/api/` responses send `Cache-Control: no-store`, and production settings (HTTPS redirect, secure cookies, HSTS) switch on when `DEBUG=False`. *See it:* create an event titled `<b>Pizza</b>` and it is saved as `Pizza`.

#### UI / UX Improvements
- **#10 Navigation bar and app shell:** A persistent top bar with a board switcher, a link to the current board's settings, an account link, and log out.
- **#11 Welcome page, onboarding, and empty states:** A landing page for logged-out visitors, first-time steps on the boards page, and a clear prompt whenever a list is empty.
- **#12 Responsive layout and design tokens:** Colors, spacing, radii, and type sizes are CSS variables. The board is an auto-fit grid, forms and headers reflow at narrow widths, and long text wraps instead of overflowing.
- **#13 Loading and feedback:** A shared `Spinner` for loading states, pending labels and disabled buttons while actions run, success and error toasts, retry buttons when a load fails, and plain-language error messages.
- **#14 Accessibility:** A skip-to-content link, labeled inputs, field errors tied to their inputs (`aria-describedby` and `aria-invalid`), `role="alert"` and `role="status"` regions, visible focus rings, and `prefers-reduced-motion` support. **Lighthouse accessibility score: 100 on all main pages.**

#### Additional Improvements
- **#1 Create boards:** From the "Your boards" page. The creator becomes the board's owner.
- **#2 Join a board by invite code:** Each board has a random invite code that members can share.
- **#3 Member management:** Board settings list the members. Owners can remove a member (which also clears their RSVPs), and members can leave. Owners can't leave their own board.
- **#4 Board settings:** Owners can rename the board, generate a new invite code (the old one stops working), or delete the board and its events.
- **#9 Account page:** Edit your username and display name, and change your password.
- **#15 Edit and delete your own comments:** Edited comments are marked "(edited)". Board owners can also delete any comment on their board.

### Features From the Midterm
#### Accounts & Access
- **JWT login with a persistent session:** Stay logged in across refreshes, with logout
- **Permissions:** Only an event's creator or the board's owner can edit or delete it *(changed in the final: permissions are now per board, and the midterm's site-wide join code was replaced by board invite codes)*

#### Events
- **Create events:** Title, description, location, optional date and capacity
- **Edit events:** Capacity can't be lowered below the number of people already going
- **Delete events:** With a confirmation prompt
- **Event detail page:** Everything about an event in one place
- **Search and status filter:** Find events by text or narrow the board to one status

#### Workflow
- **Status workflow with validated transitions:** Illegal moves are rejected, and Confirmed requires a date and location
- **Board view:** One column per status, with a control offering only the legal next moves
- **Activity timeline:** Who created an event and who changed its status, and when

#### Collaboration
- **RSVP:** Going, Maybe, or Can't go, with live counts
- **Capacity limit:** "Going" is rejected once an event is full, enforced atomically on the server
- **Comments:** A discussion thread on each event
- **Creator attribution:** Shown on cards and the detail page

#### Quality
- **Error handling:** Toasts, form errors, login redirect on expired sessions, a not-found page, an error boundary, and retry on load failures
- **Also included:** a `seed_data` command with demo users, a demo board, and events, plus automated backend tests

## Stack
- **Back End:** **Django** and its libraries receive, store, and provide event, board, and user information
    - **Django REST Framework (DRF):** Equips Django to be a JSON API in line with REST
    - **SimpleJWT:** Login endpoint that allows for token-based authentication for users
    - **argon2-cffi:** Argon2 password hashing
    - **django-cors-headers:** Enables the React page (at port 5173) to call the Django API (at port 8000)
    - **django-filter:** Lets the back end define filters for rows by query parameters, so only matching events are returned
    - **python-dotenv:** Loads secret values from `.env` files into `settings.py` so they are not uploaded to Git/GitHub (the example `.env` can be used instead)
    - **SQLite:** Stores all data in a `.sqlite3` database file
- **Front End:** **React** updates components as data changes (like event cards), with **TypeScript** enforcing proper typing in line with Django's serialization
    - **Vite:** Runs the development server with live reload and builds the app
    - **React Router:** Manages pages and URLs without full reloads
    - **Axios:** Sends HTTP requests, with an interceptor attaching the JWT to each
    - **TanStack Query:** Fetches and caches data, tracks loading and error states, and refetches after changes
    - **react-hot-toast:** Pop-ups for successes and errors

## Setup
**Prerequisites:** Python 3.12 or newer (developed on 3.14) and Node.js (current LTS).

### Back End (Terminal 1)
```bash
cd backend
python -m venv venv
venv\Scripts\activate                # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env               # macOS/Linux: cp .env.example .env
python manage.py migrate
python manage.py seed_data           # optional: demo users, a demo board, and events
python manage.py runserver
```
Runs on http://localhost:8000. The `SECRET_KEY` in `.env.example` is a demo value for class use only.

### Front End (Terminal 2)
```bash
cd frontend
npm install
copy .env.example .env               # macOS/Linux: cp .env.example .env
npm run dev
```
Runs on http://localhost:5173.

### Creating an Account and a Board
1. Open the front page and click **Create an account** (or "Need an account? Register" below the login form).
2. Enter a username, a display name (how others see you, e.g. "Created by Alex"), and a password. Passwords are checked against Django's validators.
3. You'll land on **Your boards**, where you can:
    - **Create a board** by entering a name (e.g. "Book Club"). You become its owner.
    - **Join a board** by entering the invite code a member shared with you.

### Demo Data (after running `seed_data`)
- Accounts: `demo_admin` (owns the "Demo Friends" board), and `demo_alex`, `demo_sam`, `demo_jordan` (members)
- Password for all: `demo1234` (for class demo use only)
- The demo board's invite code is `DEMO-BOARD`
- Re-running `seed_data` resets the demo events to their starting state

## Suggested Walkthrough
1. Run the setup steps including `seed_data`, then log in as `demo_admin` / `demo1234`. "Your boards" shows **Demo Friends**.
2. **Board and workflow:** events appear in a column per status. On "Birthday dinner", use "Move to" to reach Open, then try Confirmed; it is rejected because the event has no location.
3. **RSVP and capacity:** "Escape room" is full, so "Going" is disabled for anyone not already attending.
4. **History:** open "Movie marathon" to see its activity timeline and comments.
5. **Search and filter:** type "movie", or filter the board by Open.
6. **Permissions:** log in as `demo_alex`. Edit and Delete appear only on events Alex created, and Alex can edit or delete only his own comments. The board owner (`demo_admin`) sees them everywhere on that board.
7. **Boards:** in a private window, register a new account, create a board, and copy its invite code. Join it from another account, then open Board settings to see members, rename the board, and generate a new code.
8. **Board privacy:** as that new account, paste a Demo Friends event URL; you get "not found".
9. **Security:** try registering with the password `password` (validator errors), fail a login 11 times (rate-limit message), and create an event titled `<b>Pizza</b>` (the tags are stripped).
10. **Account page:** click your name in the nav to edit your profile or change your password.
11. **Error handling:** visit `/events/9999` to see the not-found page.
12. **Responsive layout:** narrow the browser window to phone width.

## Tests
### Backend
```bash
cd backend
python manage.py test
```
Runs the tests for all three apps: board access and isolation, rate limits, registration and passwords, input safety, status transitions, RSVP rules, and comments.

### Frontend
```bash
cd frontend
npm run build        # type-checks the project and bundles it
npm run lint
```

### Accessibility
Lighthouse (Chrome DevTools) accessibility score: **100 on all main pages.**

## Data Model
- **User (accounts):** username, display_name, role (admin | member; a site-level label, since permissions come from board membership)
- **Board:** name, invite_code (unique, random), owner -> User, created_at
- **Membership:** board -> Board, user -> User, role (owner | member), joined_at; unique per (board, user). This is the many-to-many between Board and User.
- **Event:** board -> Board, created_by -> User, title, description, location, starts_at (nullable), status, max_attendees (nullable), created_at
- **ActivityLog:** event -> Event, actor -> User, action, old_value, new_value, created_at
- **RSVP:** user -> User, event -> Event, response (going | maybe | no); unique per (user, event). This is the many-to-many between Event and User.
- **Comment:** event -> Event, author -> User, body, created_at, edited_at (nullable)

## Status Workflow
Statuses are restricted in how they may shift from one to another:
- **Idea** => Planning, On Hold, Cancelled
- **Planning** => Open, On Hold, Cancelled
- **Open** => Confirmed, Planning, On Hold, Cancelled
- **Confirmed** => Done, Open, Cancelled
- **On Hold** => Planning, Cancelled
- **Cancelled** => Idea (if reopening)
- **Done** => None (final status)

### Additional Rules
- An event can only be moved to Confirmed if it has a date and a location.
- RSVPs are only accepted while an event is Open or Confirmed.
- If an event has a capacity, new "Going" RSVPs are rejected once it is full.
- Events, comments, RSVPs, and history are visible only to members of the event's board.
- Any member of a board can change its events' statuses. Only an event's creator or the board's owner can edit or delete the event.
- Only a comment's author can edit it. The author or the board's owner can delete it.

## API Overview
| Endpoint | Purpose |
|---|---|
| `POST /api/auth/register/`, `login/`, `refresh/` | Register (open registration), log in, refresh token |
| `GET, PATCH /api/auth/me/` | Current user; edit username and display name |
| `POST /api/auth/change-password/` | Change password (requires the current one) |
| `GET, POST /api/boards/` | My boards; create a board |
| `POST /api/boards/join/` | Join a board by invite code |
| `GET, PATCH, DELETE /api/boards/{id}/` | Board detail; rename or delete (owner) |
| `POST /api/boards/{id}/regenerate-code/` | New invite code (owner) |
| `GET /api/boards/{id}/members/` | Member list |
| `DELETE /api/boards/{id}/members/{user_id}/` | Remove a member (owner) |
| `POST /api/boards/{id}/leave/` | Leave a board (members) |
| `GET, POST /api/events/` | List (with `?board=`, `?search=`, `?status=`) and create (a board is required) |
| `GET, PATCH, DELETE /api/events/{id}/` | Detail, edit, delete (creator or board owner) |
| `POST /api/events/{id}/transition/` | Change status (validated) |
| `PUT, DELETE /api/events/{id}/rsvp/` | Set or clear my RSVP |
| `GET, POST /api/events/{id}/comments/` | Comment thread |
| `PATCH, DELETE /api/comments/{id}/` | Edit (author) or delete (author or board owner) a comment |
| `GET /api/events/{id}/activity/` | Activity timeline |

## Security
| Threat | Mitigation | Where |
|---|---|---|
| Reading another board's data | Querysets filtered by board membership; non-members get 404 | `backend/events/views.py`, `backend/boards/views.py`; `BoardIsolationTests` |
| Brute-forcing logins, signups, invite codes, or the current password | Scoped throttles (login 10/min, register 5/hour, join 10/min, password change 5/min), global anonymous and user limits, and a 10-board cap per user | `backend/config/settings.py`, `backend/accounts/views.py`, `backend/boards/views.py`; `ThrottleTests` |
| Stolen password database | Argon2 hashing | `PASSWORD_HASHERS` in `backend/config/settings.py` |
| Weak passwords | Django validators on registration and password change | `backend/accounts/serializers.py` |
| XSS | React escapes output, no `dangerouslySetInnerHTML`, and the server strips HTML and control characters from text fields | `backend/config/safety.py`; `InputSafetyTests` |
| SQL injection | ORM only (no raw SQL), with injection strings covered by tests | `InputSafetyTests` |
| Privilege tampering through the API | `role`, `status`, `created_by`, and board `owner` are read-only in serializers | `backend/accounts/serializers.py`, `backend/events/serializers.py`, `backend/boards/serializers.py` |
| Private data cached by browsers or proxies | `Cache-Control: no-store` on all `/api/` responses | `backend/config/middleware.py` |
| Secrets in the repository | `.env` files are git-ignored, `.env.example` files are committed, and the front end holds only a non-secret API URL | `.gitignore` |
| Misconfiguration | HTTPS redirect, secure cookies, and HSTS switch on when `DEBUG=False`; audit with `python manage.py check --deploy` | `backend/config/settings.py` |

### Known Limitations
- JWTs stay valid for up to 12 hours after a password change, and there is no refresh flow.
- Tokens are stored in `localStorage`; the XSS defenses above reduce, but don't remove, that risk.
- A Content Security Policy for the React page has to be set where its HTML is served, so it is a deployment-time item.
- Throttle counters use an in-memory cache, which is per process.
- There is no password reset or email verification, since the app sends no email.
- Board ownership can't be transferred, and owners can't leave (they delete the board instead).
- Stripping HTML means text that looks like a tag (such as `x<y and z>w`) is altered.
- Search matches the title, description, and location only, and lists are not paginated.
- SQLite ignores `select_for_update`, so row locks are enforced only on a database like PostgreSQL.

## Design Notes
- Status changes and RSVPs run inside `transaction.atomic()`; a status change and its `ActivityLog` row are saved together or not at all.
- RSVP capacity and status changes use `select_for_update()` to prevent overbooking under concurrent requests. SQLite ignores the row lock (it serializes writes at the database level), but the code is written for a database like PostgreSQL, where the lock is enforced.
- Board scoping lives in each viewset's `get_queryset`, so every action built on `get_object()` (detail, comments, RSVP, transition, activity) is protected by one filter. Non-members receive 404 instead of 403.
- The event list uses `select_related` and annotations so its query count stays flat as events are added (covered by a test in `backend/events/tests.py`).
- Business rules (transitions, RSVP capacity) live in `backend/events/services.py`, keeping views thin and rules testable.

## Rubric Map
### 1. Core Features (15)
- The 15 new features are listed under [New in the Final](#new-in-the-final-15-features), each with a way to see it. Tests for them are in [/backend/boards/tests.py](/backend/boards/tests.py), [/backend/events/tests.py](/backend/events/tests.py), and [/backend/accounts/tests.py](/backend/accounts/tests.py).

### 2. Web Security
- **Passwords hashed securely:** Argon2 is the first entry in `PASSWORD_HASHERS` in [/backend/config/settings.py](/backend/config/settings.py), and Django's validators run on signup and password change in [/backend/accounts/serializers.py](/backend/accounts/serializers.py).
- **Routes protected by role or session checks:** JWT authentication with `IsAuthenticated` as the default in settings; membership-scoped querysets in [/backend/events/views.py](/backend/events/views.py) and [/backend/boards/views.py](/backend/boards/views.py); owner and author permissions in [/backend/events/permissions.py](/backend/events/permissions.py); owner-only board actions in `boards/views.py`; and rate limits on login, registration, invite codes, and password changes.
- **Inputs sanitized against XSS and SQL injection:** [/backend/config/safety.py](/backend/config/safety.py) strips HTML and control characters from text fields, the Django ORM parameterizes every query, and React escapes output. See `InputSafetyTests` in [/backend/events/tests.py](/backend/events/tests.py).
- **Secrets in environment variables:** `SECRET_KEY`, `DEBUG`, and `ALLOWED_HOSTS` come from the git-ignored `backend/.env`; [/backend/.env.example](/backend/.env.example) is the template, and the front end holds only a non-secret API URL ([/frontend/.env.example](/frontend/.env.example)).

### 3. User Interface
- **Responsive and consistent:** design tokens, breakpoints, and an auto-fit board grid in [/frontend/src/index.css](/frontend/src/index.css), applied across every page: welcome, login and register, boards, board, board settings, event detail, new and edit event, account, and not-found.

### 4. User Experience
- **Feedback:** a shared `Spinner`, pending button states, and `FieldError` messages in [/frontend/src/components](/frontend/src/components); toasts and status-code handling in the interceptor in [/frontend/src/api/client.ts](/frontend/src/api/client.ts); plain-language errors from [/frontend/src/utils/errors.ts](/frontend/src/utils/errors.ts); retry buttons on failed loads.
- **Accessibility:** skip link, labeled inputs, errors linked with `aria-describedby`, `role="alert"` and `role="status"` regions, visible focus rings, and reduced-motion support. Lighthouse accessibility score: 100 on all main pages.
- **Navigation:** nav bar with a board switcher, welcome page and onboarding, a not-found page with a catch-all route, and an error boundary ([/frontend/src/components/ErrorBoundary.tsx](/frontend/src/components/ErrorBoundary.tsx)).

### Bonus
- **Code quality and documentation:** this README covers setup, the features, the security design, and tests; the repository separates `/backend` and `/frontend`, with environment files and `.gitignore` configured, and a commit history showing steady progress.
- **Deployment:** not attempted. Production settings are in place and can be audited with `python manage.py check --deploy`.

## Project Structure
```
hangout-board/
├─ backend/
│  ├─ config/       settings, root URLs, input sanitization, no-store middleware
│  ├─ accounts/     custom User, registration, login, account, change password
│  ├─ boards/       boards, memberships, invite codes
│  ├─ events/       models, serializers, views, permissions, services, filters, tests, seed command
│  └─ requirements.txt
├─ frontend/
│  └─ src/          api, components, context, hooks, pages, types, utils
└─ README.md
```