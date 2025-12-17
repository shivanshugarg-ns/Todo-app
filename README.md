# Todo API (Day 10 + Day 13)

FastAPI-based Todo API with:

- Full CRUD operations
- Input validation using Pydantic
- Auto-generated docs (Swagger + ReDoc)
- Basic logging middleware

Day 13 enhancements:

- Multi-user system (register/login)
- JWT auth (Bearer tokens)
- User-specific todos (per-user data isolation)
- Admin endpoints
- Rate limiting (in-memory)
- Email verification (mock)

This repo also includes a small sample browser UI served by the same FastAPI app.

## Requirements Mapping (Where each requirement is implemented)

### Full CRUD operations (user-scoped)

- Create: `POST /todos/`
- Read all: `GET /todos/`
- Read one: `GET /todos/{todo_id}`
- Update: `PUT /todos/{todo_id}`
- Delete: `DELETE /todos/{todo_id}`

Code locations:

- Routes: `app/api/routes/todos.py`
- In-memory store + CRUD helpers: `app/storage/todos.py`

Auth dependency enforcing user scope:

- `app/dependencies/auth.py` (`get_current_verified_user`)

### JWT authentication (Day 13)

- Register: `POST /auth/register`
- Verify email (mock): `GET /auth/verify?token=...`
- Login (JSON): `POST /auth/login`
- Token (Swagger / OAuth2): `POST /auth/token`
- Current user: `GET /auth/me`

Code locations:

- Routes: `app/api/routes/auth.py`
- JWT helpers: `app/auth/jwt.py`
- Password hashing: `app/auth/security.py`
- User store: `app/storage/users.py`

### Admin endpoints (Day 13)

- List all users: `GET /admin/users`
- Make user admin: `POST /admin/users/{user_id}/make-admin`
- List all todos (all users): `GET /admin/todos`

Code locations:

- Routes: `app/api/routes/admin.py`
- Admin dependency: `app/dependencies/auth.py` (`require_admin`)

Note: since storage is in-memory, the **first registered user** is automatically made admin.

### Rate limiting (Day 13)

In-memory rate limiting is applied per client IP:

- Default: 120 requests / 60 seconds

Code location:

- `app/middleware/rate_limit.py` (wired in `app/main.py`)

### Input validation (Pydantic)

Validation rules are declared in:

- `app/schemas/todo.py`

Examples:

- `title` is required and must be `1..100` characters
- `description` is optional and max `500` characters
- `completed` is boolean

FastAPI automatically validates request bodies using these schemas and returns `422` on invalid input.

### Auto-generated documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Basic logging middleware

Middleware logs each request method + URL, then logs response status + request duration.

- Middleware: `app/middleware/logging.py`
- Wired into the app: `app/main.py` (`add_logging_middleware(app)`)

## Project Structure

```text
Todo-app/
  main.py                  # thin entrypoint (keeps `uvicorn main:app` working)
  app/
    main.py                # FastAPI app setup
    api/
      router.py
      routes/
        auth.py
        admin.py
        todos.py
    schemas/
      todo.py
      user.py
    storage/
      todos.py
      users.py
    middleware/
      logging.py
      rate_limit.py
    ui/
      index.html
      app.js
      styles.css
  requirements.txt
```

## Setup

Create a virtual environment (recommended):

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

## Run

Option A (simple):

```bash
python3 main.py
```

Option B (reload during development):

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Base URL: `http://localhost:8000`

## Sample UI

Open:

- `http://localhost:8000/ui`

The UI supports:

- Register → verify email (mock token) → login
- Create/list/update/delete your own todos

Because todos are now protected by JWT, you must login in the UI first.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Root endpoint with API info |
| POST | `/auth/register` | Register user (returns verification token) |
| GET | `/auth/verify?token=...` | Verify email (mock) |
| POST | `/auth/login` | Login (JSON) |
| POST | `/auth/token` | Login (OAuth2 form for Swagger) |
| GET | `/auth/me` | Current user |
| GET | `/todos/` | Get your todos (JWT required) |
| POST | `/todos/` | Create a todo (JWT required) |
| GET | `/todos/{todo_id}` | Get a todo (JWT required, owner-only) |
| PUT | `/todos/{todo_id}` | Update a todo (JWT required, owner-only) |
| DELETE | `/todos/{todo_id}` | Delete a todo (JWT required, owner-only) |
| GET | `/admin/users` | Admin: list users |
| POST | `/admin/users/{user_id}/make-admin` | Admin: promote user |
| GET | `/admin/todos` | Admin: list all todos |

## Example Usage (cURL)

Register:

```bash
curl -X POST "http://localhost:8000/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"username":"john","email":"john@mail.com","password":"password123"}'
```

Verify email (use the `verification_token` returned by register):

```bash
curl "http://localhost:8000/auth/verify?token=<VERIFICATION_TOKEN>"
```

Login (JSON):

```bash
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username_or_email":"john","password":"password123"}'
```

Export token:

```bash
export TOKEN="<PASTE_access_token_HERE>"
```

Create a todo (authorized):

```bash
curl -X POST "http://localhost:8000/todos/" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Buy groceries","description":"Milk, eggs, bread","completed":false}'
```

List your todos:

```bash
curl "http://localhost:8000/todos/" \
  -H "Authorization: Bearer $TOKEN"
```

Update a todo (use the real `id` from the create/list response):

```bash
curl -X PUT "http://localhost:8000/todos/<REAL_ID_HERE>" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"completed":true}'
```

Delete a todo:

```bash
curl -X DELETE "http://localhost:8000/todos/<REAL_ID_HERE>" \
  -H "Authorization: Bearer $TOKEN"
```

## Notes

- Storage is in-memory (for checkpoint/demo). Restarting the server resets the data.
- JWT secret is read from `TODO_APP_JWT_SECRET` (defaults to a dev value).
