# Reading List — Lab 10 (MongoDB, Mongoose & Docker)

Full-stack Reading List application built with **Express 5**, **Mongoose**, **MongoDB 8** (via Docker Compose), and a **React (Vite)** client.

## Architecture & Key Features
- **MongoDB 8 & Docker Compose**: Local MongoDB container configured in `compose.yaml` (`mongo:8` on `127.0.0.1:27017`).
- **Mongoose Models (`server/models/`)**:
  - `toJSON.js`: Shared schema transform converting `_id` to `id` and removing `__v`.
  - `Author.js`: Author schema (`name`, `born`, timestamps).
  - `Book.js`: Book schema (`title`, `titleNormalized`, `author` ref to `Author`, `year`, `genre`, `read`, `rating`, `tags`, timestamps) with validation, tag normalization, and a unique compound index on `{ author, titleNormalized }`.
- **Error Translation (`server/errors.js`)**: Maps MongoDB duplicate key (`11000` -> `409`) and Mongoose `ValidationError` / `CastError` (`400`) into clean HTTP JSON responses.
- **Idempotent Seed (`server/seed.js`)**: Populates initial authors and books safely across repeated runs (`npm --prefix server run seed`).
- **React Client (`client/`)**: Connects to `http://localhost:3001` (or `VITE_API_URL`), supporting author dropdown selection, tags, filtering, sorting, read status toggling, rating, editing, and deletion.

## Setup & Running

### 1. Start MongoDB with Docker Compose
```bash
docker compose up -d
```

### 2. Environment Variables
Copy `.env.example` to `.env` (and `server/.env` if running commands with `--prefix server`):
```bash
cp .env.example .env
cp .env.example server/.env
```

### 3. Install Dependencies & Seed Database
```bash
npm --prefix server install
npm --prefix server run seed
npm --prefix client install
```

### 4. Start Server & Client
```bash
npm --prefix server run dev
```
In another terminal:
```bash
npm --prefix client run dev
```
Production client build check:
```bash
npm --prefix client run build
```

## API Endpoints
- `GET /api/health` — Server and MongoDB connection status
- `GET /api/authors` — List authors
- `POST /api/authors` — Create an author
- `GET /api/books` — List books (`q`, `genre`, `read`, `authorId`, `tag`, `sort`, `order`, `limit`, `page`)
- `GET /api/books/:id` — Get a single book by ObjectId
- `POST /api/books` — Create a book (`201 Created` or `409 Conflict` on duplicate author + title)
- `PUT /api/books/:id` — Replace a book
- `PATCH /api/books/:id` — Partial update (e.g. `read` status or `rating`)
- `DELETE /api/books/:id` — Delete a book (`204 No Content`)
- `GET /api/stats` — Reading statistics (`total`, `read`, `unread`, `averageRating`, `byGenre`)
## Reasoning Questions

1. **Persistence.** Restarting the Express server leaves MongoDB data intact because the database runs externally in a container. Running `docker compose down` and `docker compose up -d` also preserves the data because the named volume in `compose.yaml` (`volumes:` section) persists across container restarts. Running `docker compose down -v` followed by `docker compose up -d` removes the named volume and creates a fresh empty database, wiping unseeded data.

2. **`unique`.** Creating the same book twice for the same author triggers a MongoDB duplicate key error (`name: "MongoServerError"`, `code: 11000`). In Mongoose, `unique` is not a schema validator—it creates a unique index in MongoDB, so index violations surface as database errors rather than `ValidationError`. In `server/errors.js`, checking `err?.code === 11000` maps this error to HTTP `409 Conflict` with a clear JSON message.

3. **Update validators.** Calling `findByIdAndUpdate` with a future `year` and no options skips schema validation by default, whereas passing `{ runValidators: true }` enables validators on the update. This assignment prefers loading the document (`findById`), mutating fields in JavaScript, and calling `save()` so full document validation, pre-save/pre-validate hooks (`titleNormalized` and tag normalization), and `read`/`rating` invariants run consistently for both `PATCH` and `PUT`.

4. **Not found vs invalid.** A malformed ID is not a valid 24-character hex `ObjectId` string, causing Mongoose to throw a `CastError` (or fail ID validation) which `server/errors.js` translates into HTTP `400 Bad Request`. A well-formed 24-character hex ID that matches no document returns `null` from `findById`, so the route handler returns HTTP `404 Not Found`.

5. **Embedding vs referencing.** Tags are embedded as a small array on `Book` because they belong directly to a single book, have bounded size, and are read together with the book. Author is referenced by `ObjectId` (`ref: "Author"`) because authors are shared entities across multiple books and can be listed or created independently; if authors were static display labels with no separate management or updates, embedding author details could also be considered.

6. **Integrity and `populate`.** If an author with existing books is deleted without a guard and a book is fetched afterward, `book.author` is either `null` (if populated after deletion) or a dangling `ObjectId` reference whose author document no longer exists. When requesting a list of ten books with `.populate("author")`, Mongoose first queries the `books` collection and then runs a separate query (`$in` on `_id`s) against the `authors` collection to attach the matching author documents.

7. **Secrets and configuration.** Connection string settings live in `.env` / `server/.env` (and example templates in `.env.example`), while `.env` files are excluded by `.gitignore` and not committed to Git. A classmate or deployment environment can change the database target without touching source code by setting `MONGODB_URI` (or `MONGO_URI`) in `.env` or passing environment variables/flags when starting the server.
## Self-Study Notes

- **Case-insensitive title uniqueness:** Normalized `titleNormalized` (trimmed/lowercased) on `Book` paired with a compound unique index on `{ author, titleNormalized }` prevents duplicates like `"Dune"` and `"dune"` for the same author.
- **Aggregation pipeline vs JS:** Statistics can be computed via MongoDB aggregation (`$group` / `$facet`), or in application code; keeping the logic explicit and aligned with the existing stats shape makes edge cases like empty collections and `null` average ratings easy to verify.
- **`isValidObjectId` vs `isObjectIdOrHexString`:** `isObjectIdOrHexString` checks strictly for a valid `ObjectId` instance or 24-hex-character string, whereas `isValidObjectId` also accepts certain other 12-byte strings—making `isObjectIdOrHexString` safer when checking hex IDs.
- **Query logging & `lean()`:** Enabling Mongoose debug logging (`mongoose.set("debug", true)`) prints executed queries and shows the separate lookup query issued by `populate()`. Using `.lean()` returns plain JS objects instead of Mongoose documents, which bypasses schema `toJSON` transforms and document methods unless formatted explicitly.
- **MongoDB container logs:** `docker compose logs -f mongo` (or `docker compose logs`) streams container stdout/stderr logs to inspect startup, connections, and database messages.
