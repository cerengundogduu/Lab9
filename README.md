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
