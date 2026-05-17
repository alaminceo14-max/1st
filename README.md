# Simple Landing Page + SQLite

A clean, modern landing page with a working contact form backed by **SQLite**.

**Zero npm dependencies** — uses only Node.js built-in modules:
- `node:http` — web server
- `node:sqlite` — SQLite database (built-in since Node 22.5)
- `node:fs`, `node:path` — static file serving

## Requirements

- **Node.js v22.5.0 or newer** (for the built-in `node:sqlite` module)

## Run locally

```bash
node server.js
```

Then open http://localhost:3000

## Project structure

```
.
├── index.html      # Landing page markup
├── styles.css      # Styles
├── script.js       # Client-side form submission
├── server.js       # HTTP server + API routes
├── db.js           # SQLite setup + queries
├── data.db         # SQLite database (auto-created, git-ignored)
└── package.json
```

## Database schema

```sql
CREATE TABLE contacts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    email      TEXT    NOT NULL,
    message    TEXT    NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## API endpoints

| Method | Path                  | Description                       |
|--------|-----------------------|-----------------------------------|
| POST   | `/api/contacts`       | Submit a new contact form         |
| GET    | `/api/contacts`       | List all submissions              |
| DELETE | `/api/contacts/:id`   | Delete a submission by id         |
| GET    | `/api/health`         | Health check + total count        |

### Example

```bash
curl -X POST http://localhost:3000/api/contacts \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada","email":"ada@example.com","message":"Hello!"}'
```
