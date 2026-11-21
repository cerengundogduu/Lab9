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
