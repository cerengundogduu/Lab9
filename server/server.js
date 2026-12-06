
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import User from "./models/User.js";
import { requireAuth, requireRole } from "./middleware/auth.js";
import { translateMongoError } from "./errors.js";

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI =
  process.env.MONGODB_URI || process.env.MONGO_URI || "mongodb://127.0.0.1:27017/lab10_books";
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";
const BCRYPT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;
const GENERIC_AUTH_ERROR = "Authentication failed";

const ALLOWED_GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];

const ALLOWED_SORT_FIELDS = new Set(["title", "year", "rating", "createdAt", "updatedAt"]);
const ALLOWED_BOOK_PATCH_FIELDS = ["title", "author", "year", "genre", "read", "rating", "tags"];

// Request logger runs first, before CORS and JSON body parsing
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`);
  });
  next();
});

app.use(
  cors({
    origin: CLIENT_ORIGIN,
  })
);

app.use(express.json());

function isValidObjectId(id) {
  return typeof id === "string" && mongoose.isValidObjectId(id);
}

function validateId(req, res, next) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid id format" });
  }
  return next();
}

function parsePositiveInt(val, fallback) {
  if (val === undefined) return fallback;
  if (typeof val !== "string" || !/^\d+$/.test(val.trim())) return null;
  const num = Number(val.trim());
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function validateStartupConfig() {
  if (typeof JWT_SECRET !== "string" || JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 characters long");
  }
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: JWT_EXPIRES_IN,
    }
  );
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    return `Password must not exceed ${MAX_PASSWORD_BYTES} bytes`;
  }
  return null;
}

function pickAllowedBookPatchFields(body) {
  const updates = {};
  if (!body || typeof body !== "object") return updates;
  for (const field of ALLOWED_BOOK_PATCH_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      updates[field] = body[field];
    }
  }
  return updates;
}

// Public routes defined before protected prefix middlewares
app.get("/api/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(200).json({
    status: "ok",
    db: dbReady ? "connected" : "disconnected",
  });
});

app.post("/api/auth/register", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ error: "Email is required" });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ error: passwordError });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const createdUser = await User.create({
      email: email.trim().toLowerCase(),
      passwordHash,
      role: "user",
    });

    const token = signToken(createdUser);

    return res.status(201).json({
      token,
      user: createdUser.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json({ error: GENERIC_AUTH_ERROR });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");

    if (!user || !user.passwordHash) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json({ error: GENERIC_AUTH_ERROR });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json({ error: GENERIC_AUTH_ERROR });
    }

    const token = signToken(user);

    return res.status(200).json({
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

app.get("/api/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json({ error: GENERIC_AUTH_ERROR });
    }
    return res.status(200).json({ user: user.toJSON() });
  } catch (err) {
    return next(err);
  }
});

app.get("/api/crash", async (req, res, next) => {
  try {
    await Promise.resolve();
    throw new Error("Deliberate async crash for error middleware verification");
  } catch (err) {
    return next(err);
  }
});

// Apply requireAuth to protected /api path prefixes
app.use("/api/books", requireAuth);
app.use("/api/authors", requireAuth);
app.use("/api/stats", requireAuth);

app.get("/api/authors", async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.status(200).json(authors.map((a) => a.toJSON()));
  } catch (err) {
    return next(err);
  }
});

app.get("/api/authors/:id", validateId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const author = await Author.findById(id);
    if (!author) {
      return res.status(404).json({ error: `Author with id ${id} not found` });
    }
    return res.status(200).json(author.toJSON());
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

app.put("/api/authors/:id", requireRole("admin"), validateId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await Author.findById(id);
    if (!existing) {
      return res.status(404).json({ error: `Author with id ${id} not found` });
    }

    existing.set(req.body);
    await existing.save();
    return res.status(200).json(existing.toJSON());
  } catch (err) {
    return next(err);
  }
});

app.patch("/api/authors/:id", requireRole("admin"), validateId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await Author.findById(id);
    if (!existing) {
      return res.status(404).json({ error: `Author with id ${id} not found` });
    }

    existing.set(req.body);
    await existing.save();
    return res.status(200).json(existing.toJSON());
  } catch (err) {
    return next(err);
  }
});

app.delete("/api/authors/:id", requireRole("admin"), validateId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await Author.findById(id);
    if (!existing) {
      return res.status(404).json({ error: `Author with id ${id} not found` });
    }

    const hasBooks = await Book.exists({ author: id });
    if (hasBooks) {
      return res.status(409).json({
        error: "Cannot delete author because books reference this author",
      });
    }

    await existing.deleteOne();
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

app.get("/api/books", async (req, res, next) => {
  try {
    const { genre, read, q, authorId, tag, sort = "createdAt", order = "desc" } = req.query;

    const filter = { owner: req.user.id };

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

app.get("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const book = await Book.findOne({ _id: id, owner: req.user.id }).populate("author", "name born");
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
    const payload = {
      ...req.body,
      owner: req.user.id,
    };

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

app.put("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await Book.findOne({ _id: id, owner: req.user.id });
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

app.patch("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await Book.findOne({ _id: id, owner: req.user.id });
    if (!existing) {
      return res.status(404).json({ error: `Book with id ${id} not found` });
    }

    const updates = pickAllowedBookPatchFields(req.body);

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

app.delete("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await Book.findOneAndDelete({ _id: id, owner: req.user.id });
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
    const books = await Book.find({ owner: req.user.id });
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

  if (err && err.headers) {
    res.set(err.headers);
  }

  const translated = translateMongoError(err);
  if (translated.status >= 500) {
    console.error("Server error:", err?.name || "UnknownError");
  }

  return res.status(translated.status).json({
    error: translated.message,
    ...(translated.details ? { details: translated.details } : {}),
  });
});

async function startServer() {
  try {
    validateStartupConfig();
    await mongoose.connect(MONGODB_URI);
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT} (origin: ${CLIENT_ORIGIN})`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

startServer();
