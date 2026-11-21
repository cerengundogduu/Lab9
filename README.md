# Assignment 9 — Reading List Full-Stack Application

## How to Install and Run

### Prerequisites
- Node.js (LTS) and npm
- Git

### 1. Server Setup & Start
```bash
cd server
npm install
```

Environment variables (optional; defaults shown):
- `PORT` (default: `3000`)
- `CLIENT_ORIGIN` (default: `http://localhost:5173`)

Run the server:
```bash
npm run dev
# or for standard start:
npm start
```

### 2. Client Setup & Start
```bash
cd client
npm install
cp .env.example .env
npm run dev
```

In `client/.env`:
```env
VITE_API_URL=http://localhost:3000
```

The Vite client runs on `http://localhost:5173` without any Vite proxy configured; CORS is handled directly on the Express server.

---

## File Organization

```text
Lab9/
 ├─ server/
 │   ├─ server.js
 │   ├─ booksStore.js
 │   ├─ validate.js
 │   ├─ package.json
 │   └─ package-lock.json
 ├─ client/
 │   ├─ src/
 │   │   ├─ api/books.js
 │   │   ├─ components/
 │   │   │   ├─ BookForm.jsx
 │   │   │   ├─ BookList.jsx
 │   │   │   ├─ FilterBar.jsx
 │   │   │   └─ StatsPanel.jsx
 │   │   ├─ App.jsx
 │   │   └─ main.jsx
 │   ├─ .env.example
 │   ├─ index.html
 │   └─ package.json
 ├─ .gitignore
 └─ README.md
```

Note on deliberate test route: `GET /api/crash` is included in `server/server.js` to trigger an unhandled async error and verify the 4-argument Express error middleware returns `500` with `{ "error": "Something went wrong" }`.

---

## Testing Evidence (`curl --include`)

### 1. `GET /api/stats` (Before Changes)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-v84OChmGOAIQkWlGe2IxLYXB5LI"
Date: Sat, 21 Nov 2026 15:49:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":6,"read":4,"unread":2,"averageRating":4.5,"byGenre":{"fantasy":2,"history":1,"science":1,"fiction":1,"non-fiction":1}}
```

### 2. `GET /api/books` with Two Query Parameters (`200`)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 212
ETag: W/"d4-UEOUCXxBqt9yp1Jm2PyJdwklvyg"
Date: Sat, 21 Nov 2026 15:50:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"id":1,"title":"Dune","author":"Frank Herbert","year":1965,"genre":"fantasy","read":true,"rating":5},{"id":6,"title":"The Hobbit","author":"J.R.R. Tolkien","year":1937,"genre":"fantasy","read":true,"rating":4}]
```

### 3. `GET /api/books/:id` (`200`)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 101
ETag: W/"65-Hyywy/gzkRCvqljDHBWAi++ZYhE"
Date: Sat, 21 Nov 2026 15:50:47 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Dune","author":"Frank Herbert","year":1965,"genre":"fantasy","read":true,"rating":5}
```

### 4. `POST /api/books` (`201` with `Location` Header)
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Location: /api/books/7
Content-Type: application/json; charset=utf-8
Content-Length: 126
ETag: W/"7e-oh1XhjstXFnHfmAQHxd9XkS/UoQ"
Date: Sat, 21 Nov 2026 15:51:16 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"The Left Hand of Darkness","author":"Ursula K. Le Guin","year":1969,"genre":"fantasy","read":true,"rating":5}
```

### 5. `POST /api/books` Invalid Body (`400`)
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 116
ETag: W/"74-H1RS40pLDoW2zrHznIDKG+yefRU"
Date: Sat, 21 Nov 2026 15:51:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"title must be between 1 and 100 characters after trimming; year must be an integer between 1000 and 2026"}
```

### 6. `GET /api/books` Repeated Query Parameter (`400`)
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 54
ETag: W/"36-9SEUpnUx1GLF+4knO8j4ESs0EvU"
Date: Sat, 21 Nov 2026 15:52:24 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Query parameter 'genre' cannot be repeated"}
```

### 7. `GET /api/books/:id` Missing Book (`404`)
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 38
ETag: W/"26-NCNuNg8Bq8kpSh64K6XedJL3BrE"
Date: Sat, 21 Nov 2026 15:52:52 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book with id 999 not found"}
```

### 8. `POST /api/books` Duplicate Book (`409`)
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 64
ETag: W/"40-Y8ZVtnRDFrTFCmvse+K/kdGoMVg"
Date: Sat, 21 Nov 2026 15:53:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with the same title and author already exists"}
```

### 9. `PUT /api/books/:id` (`200`) vs `PATCH /api/books/:id` (`200`)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 130
ETag: W/"82-vqyJHnR3bxqyXn5ylw5XsYdsSP0"
Date: Sat, 21 Nov 2026 16:12:52 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"The Left Hand of Darkness","author":"Ursula K. Le Guin","year":1969,"genre":"science","read":false,"rating":null}
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 126
ETag: W/"7e-G3zpjfeZYqFC4PRgUY6nrkinttE"
Date: Sat, 21 Nov 2026 16:16:19 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"The Left Hand of Darkness","author":"Ursula K. Le Guin","year":1969,"genre":"science","read":true,"rating":4}
```

### 10. `DELETE /api/books/:id` (`204`) Followed by Repeat Delete (`404`)
```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Date: Sat, 21 Nov 2026 16:17:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 36
ETag: W/"24-HIfh0codT9o3vSyTciAegQybDnI"
Date: Sat, 21 Nov 2026 16:18:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book with id 7 not found"}
```

### 11. `GET /api/stats` (After Changes)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-v84OChmGOAIQkWlGe2IxLYXB5LI"
Date: Sat, 21 Nov 2026 16:20:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":6,"read":4,"unread":2,"averageRating":4.5,"byGenre":{"fantasy":2,"history":1,"science":1,"fiction":1,"non-fiction":1}}
```
---

## Browser Preflight (`OPTIONS`) Evidence

When the React client (`http://localhost:5173`) sends a cross-origin request with a JSON body or non-simple method (such as `POST`, `PUT`, `PATCH`, or `DELETE`) to `http://localhost:3000`, the browser sends an `OPTIONS` preflight request first. The Express `cors` middleware responds with `204 No Content` and includes `Access-Control-Allow-Origin: http://localhost:5173` along with the allowed methods and headers so the browser permits the actual request.

---

## Reasoning Questions

1. **Parameters.** A book's `id` identifies a specific resource in the hierarchy (`/api/books/:id`), making it a natural part of the resource path, whereas `genre` and `sort` filter, sort, or paginate a collection without changing which resource type is addressed. If `id` were passed as a query parameter instead, the endpoint would look less like a direct resource identifier and require extra query-parsing checks on collection routes.

2. **Body parsing.** Moving `app.use(express.json())` below the routes left `req.body` `undefined` inside the route handlers because the JSON body parser ran after the route handlers were already registered. As a result, `validateCreateOrReplaceBody(req.body)` saw missing fields and returned a `400 Bad Request` error instead of parsing the JSON payload.

3. **One response.** Removing `return` before an early `404` response (such as when a requested book is not found) allowed execution to continue into the remaining handler logic and attempt to send a second response. In Express/Node.js, attempting to send a second response after headers are already sent triggers an `ERR_HTTP_HEADERS_SENT` error.

4. **PUT and PATCH.** `PATCH` is better when toggling a book's `read` status or updating only its `rating` without resending every field. `PUT` is better when replacing the entire book record from an edit form with a complete set of validated fields.

5. **CORS.** When `CLIENT_ORIGIN` was set to a non-matching value, the browser blocked reading the cross-origin response and logged a CORS policy error in the console, while the request still reached the Express server. `curl` continued to work normally because CORS enforcement is a browser security behavior rather than a server-side block on HTTP clients.

6. **Validation.** Client-side checks improve user experience, but any client can bypass the UI or send raw HTTP requests directly to the API. Server-side validation protects data integrity, enforces business rules like duplicate prevention and `400`/`409` status codes, and keeps the API safe regardless of the caller.

7. **State.** Restarting the server resets the books list back to the initial seed data because all state is kept in memory inside `booksStore.js`. In-memory state is fast for development but disappears on restart, so persisting data across restarts requires a database or file-based storage.

---

## Self-Study Notes

- **`URLSearchParams`:** Built a query string from active filter, search, and sort values so special characters and spaces are URL-encoded cleanly without manual string concatenation.
- **`localeCompare`:** Used `localeCompare` when sorting string fields like `title` and `author` so alphabetical ordering handles casing and character comparison reliably instead of raw code-point order.
- **`import.meta.env` & `VITE_` prefix:** Read `import.meta.env.VITE_API_URL` in the client API module; Vite only exposes variables prefixed with `VITE_` to client code to avoid accidentally leaking non-public environment variables.
- **`204` responses in Express 5:** Returned `res.status(204).send()` (with no body) on `DELETE` so HTTP `204 No Content` is sent cleanly without a response payload.
- **`AbortController` & `AbortError`:** Passed an `AbortController` `signal` to `fetch` on filter/search changes and aborted previous requests in cleanup, checking `err.name === "AbortError"` so aborted requests are ignored rather than treated as UI errors.

---

## Challenges Faced

- Keeping immutable state and store updates consistent across create, full replace (`PUT`), partial update (`PATCH`), and delete flows while surfacing clear backend error messages in the UI.
- Running end-to-end `curl` verification and organizing Git commits cleanly across both the server and client parts of the repository.
