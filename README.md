# Todo API (Day 10 Checkpoint)

FastAPI-based Todo API with:

- Full CRUD operations
- Input validation using Pydantic
- Auto-generated docs (Swagger + ReDoc)
- Basic logging middleware

This repo also includes a small sample browser UI served by the same FastAPI app.

## Requirements Mapping (Where each requirement is implemented)

### Full CRUD operations

- Create: `POST /todos/`
- Read all: `GET /todos/`
- Read one: `GET /todos/{todo_id}`
- Update: `PUT /todos/{todo_id}`
- Delete: `DELETE /todos/{todo_id}`

Code locations:

- Routes: `app/api/routes/todos.py`
- In-memory store + CRUD helpers: `app/storage/todos.py`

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
        todos.py
    schemas/
      todo.py
    storage/
      todos.py
    middleware/
      logging.py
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

The UI lets you create todos, list todos, mark done/pending (update), and delete todos.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Root endpoint with API info |
| GET | `/todos/` | Get all todos |
| POST | `/todos/` | Create a new todo |
| GET | `/todos/{todo_id}` | Get a specific todo |
| PUT | `/todos/{todo_id}` | Update a todo |
| DELETE | `/todos/{todo_id}` | Delete a todo |

## Example Usage (cURL)

Create a todo:

```bash
curl -X POST "http://localhost:8000/todos/" \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy groceries","description":"Milk, eggs, bread","completed":false}'
```

List todos:

```bash
curl "http://localhost:8000/todos/"
```

Update a todo (use the real `id` from the create/list response):

```bash
curl -X PUT "http://localhost:8000/todos/<REAL_ID_HERE>" \
  -H "Content-Type: application/json" \
  -d '{"completed":true}'
```

Delete a todo:

```bash
curl -X DELETE "http://localhost:8000/todos/<REAL_ID_HERE>"
```

## Notes

- Storage is in-memory (for checkpoint/demo). Restarting the server resets the data.
