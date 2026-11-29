import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import { translateMongoError } from "./errors.js";

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/lab10_books";

const ALLOWED_GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];
const ALLOWED_SORT_FIELDS = new Set(["title", "year", "rating", "createdAt", "updatedAt"]);

app.use(
  cors({
    origin: CLIENT_ORIGIN,
  })
);

app.use(express.json());

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function parsePositiveInt(val, fallback) {
  if (val === undefined) return fallback;
  if (typeof val !== "string" || !/^\d+$/.test(val.trim())) return null;
  const num = Number(val.trim());
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

app.get("/api/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(200).json({
    status: "ok",
    db: dbReady ? "connected" : "disconnected",
  });
});

app.get("/api/crash", async (req, res, next) => {
  try {
    await Promise.resolve();
    throw new Error("Deliberate async crash for error middleware verification");
  } catch (err) {
    return next(err);
  }
});

app.get("/api/authors", async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.status(200).json(authors.map((a) => a.toJSON()));
  } catch (err) {
    return next(err);
  }
});

app.post("/api/authors", async (req, res, next) => {
  try {
    const created = await Author.create(req.body);
    return res.status(201).location(`/api/authors/${created.id}`).json(created.toJSON());
  } catch (err) {
    return next(err);
  }
});

app.get("/api/books", async (req, res, next) => {
  try {
    const { genre, read, q, authorId, tag, sort = "createdAt", order = "desc" } = req.query;

    const filter = {};

    if (genre !== undefined && String(genre).trim() !== "") {
      const g = String(genre).trim();
      if (!ALLOWED_GENRES.includes(g)) {
        return res.status(400).json({ error: "Invalid genre filter" });
      }
      filter.genre = g;
    }

    if (read !== undefined && String(read).trim() !== "") {
      if (read === "true") filter.read = true;
      else if (read === "false") filter.read = false;
      else return res.status(400).json({ error: "Invalid read filter" });
    }

    if (authorId !== undefined && String(authorId).trim() !== "") {
      if (!isValidObjectId(String(authorId).trim())) {
        return res.status(400).json({ error: "Invalid authorId" });
      }
      filter.author = String(authorId).trim();
    }

    if (tag !== undefined && String(tag).trim() !== "") {
      filter.tags = String(tag).trim().toLowerCase();
    }

    if (q !== undefined && String(q).trim() !== "") {
      const term = String(q).trim().toLowerCase();
      filter.$or = [
        { title: { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
        { tags: term },
      ];
    }

    const sortField = ALLOWED_SORT_FIELDS.has(String(sort)) ? String(sort) : "createdAt";
    const sortDir = order === "asc" ? 1 : -1;

    const limit = parsePositiveInt(req.query.limit, 50);
    const page = parsePositiveInt(req.query.page, 1);
    if (!limit || !page) {
      return res.status(400).json({ error: "limit and page must be positive integers" });
    }

    const skip = (page - 1) * limit;

    const books = await Book.find(filter)
      .populate("author", "name born")
      .sort({ [sortField]: sortDir, _id: sortDir })
      .skip(skip)
      .limit(limit);

    return res.status(200).json(books.map((b) => b.toJSON()));
  } catch (err) {
    return next(err);
  }
});

app.get("/api/books/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }

    const book = await Book.findById(id).populate("author", "name born");
    if (!book) {
      return res.status(404).json({ error: `Book with id ${id} not found` });
    }

    return res.status(200).json(book.toJSON());
  } catch (err) {
    return next(err);
  }
});

app.post("/api/books", async (req, res, next) => {
  try {
    const payload = { ...req.body };

    if (!payload.author || !isValidObjectId(String(payload.author))) {
      return res.status(400).json({ error: "Valid author ObjectId is required" });
    }

    const authorDoc = await Author.findById(payload.author);
    if (!authorDoc) {
      return res.status(404).json({ error: "Referenced author not found" });
    }

    const created = await Book.create(payload);
    await created.populate("author", "name born");
    return res.status(201).location(`/api/books/${created.id}`).json(created.toJSON());
  } catch (err) {
    return next(err);
  }
});

app.put("/api/books/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }

    const existing = await Book.findById(id);
    if (!existing) {
      return res.status(404).json({ error: `Book with id ${id} not found` });
    }

    const payload = { ...req.body };
    if (!payload.author || !isValidObjectId(String(payload.author))) {
      return res.status(400).json({ error: "Valid author ObjectId is required" });
    }

    const authorDoc = await Author.findById(payload.author);
    if (!authorDoc) {
      return res.status(404).json({ error: "Referenced author not found" });
    }

    existing.set({
      title: payload.title,
      author: payload.author,
      year: payload.year,
      genre: payload.genre ?? "other",
      read: payload.read ?? false,
      rating: payload.rating ?? null,
      tags: payload.tags ?? [],
    });

    await existing.save();
    await existing.populate("author", "name born");
    return res.status(200).json(existing.toJSON());
  } catch (err) {
    return next(err);
  }
});

app.patch("/api/books/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }

    const existing = await Book.findById(id);
    if (!existing) {
      return res.status(404).json({ error: `Book with id ${id} not found` });
    }

    const updates = { ...req.body };
    if (updates.author !== undefined) {
      if (!isValidObjectId(String(updates.author))) {
        return res.status(400).json({ error: "Valid author ObjectId is required" });
      }
      const authorDoc = await Author.findById(updates.author);
      if (!authorDoc) {
        return res.status(404).json({ error: "Referenced author not found" });
      }
    }

    existing.set(updates);
    await existing.save();
    await existing.populate("author", "name born");
    return res.status(200).json(existing.toJSON());
  } catch (err) {
    return next(err);
  }
});

app.delete("/api/books/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }

    const deleted = await Book.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: `Book with id ${id} not found` });
    }

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

app.get("/api/stats", async (req, res, next) => {
  try {
    const books = await Book.find();
    const total = books.length;
    const readCount = books.filter((b) => b.read === true).length;
    const unreadCount = total - readCount;

    const ratedBooks = books.filter((b) => typeof b.rating === "number");
    const averageRating =
      ratedBooks.length > 0
        ? Math.round(
            (ratedBooks.reduce((sum, b) => sum + b.rating, 0) / ratedBooks.length) * 10
          ) / 10
        : null;

    const byGenre = {};
    for (const book of books) {
      byGenre[book.genre] = (byGenre[book.genre] || 0) + 1;
    }

    return res.status(200).json({
      total,
      read: readCount,
      unread: unreadCount,
      averageRating,
      byGenre,
    });
  } catch (err) {
    return next(err);
  }
});

app.use("/api", (req, res) => {
  return res.status(404).json({ error: "Not found" });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }

  const translated = translateMongoError(err);
  if (translated.status >= 500) {
    console.error(err);
  }

  return res.status(translated.status).json({
    error: translated.message,
    ...(translated.details ? { details: translated.details } : {}),
  });
});

async function startServer() {
  try {
    await mongoose.connect(MONGO_URI);
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT} (origin: ${CLIENT_ORIGIN})`);
    });
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err);
    process.exit(1);
  }
}

startServer();
