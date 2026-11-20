import express from "express";
import cors from "cors";
import {
  createBook,
  deleteBook,
  getAllBooks,
  getBookById,
  replaceBook,
  updateBook,
} from "./booksStore.js";
import {
  isDuplicateBook,
  parsePositiveIntId,
  validateBookQuery,
  validateCreateOrReplaceBody,
  validatePatchBody,
} from "./validate.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(
  cors({
    origin: CLIENT_ORIGIN,
  })
);

app.use(express.json());

function compareBooks(a, b, sortField, order) {
  const dir = order === "desc" ? -1 : 1;

  if (sortField === "rating") {
    const aUnrated = a.rating === null || a.rating === undefined;
    const bUnrated = b.rating === null || b.rating === undefined;
    if (aUnrated && bUnrated) return (a.id - b.id) * dir;
    if (aUnrated) return 1;
    if (bUnrated) return -1;
    if (a.rating !== b.rating) return (a.rating - b.rating) * dir;
    return a.id - b.id;
  }

  if (sortField === "year" || sortField === "id") {
    if (a[sortField] !== b[sortField]) {
      return (a[sortField] - b[sortField]) * dir;
    }
    return a.id - b.id;
  }

  const cmp = String(a[sortField]).localeCompare(String(b[sortField]), undefined, {
    sensitivity: "base",
  });
  if (cmp !== 0) return cmp * dir;
  return a.id - b.id;
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/crash", async (req, res, next) => {
  try {
    await Promise.resolve();
    throw new Error("Deliberate async crash for error middleware verification");
  } catch (err) {
    return next(err);
  }
});

app.get("/api/books", async (req, res, next) => {
  try {
    const check = validateBookQuery(req.query);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const { genre, read, q, sort, order, limit, page } = check.options;
    const allBooks = await getAllBooks();

    const filtered = allBooks.filter((book) => {
      if (genre && book.genre !== genre) return false;
      if (read !== null && book.read !== read) return false;
      if (q) {
        const inTitle = book.title.toLowerCase().includes(q);
        const inAuthor = book.author.toLowerCase().includes(q);
        if (!inTitle && !inAuthor) return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => compareBooks(a, b, sort, order));
    const startIndex = (page - 1) * limit;
    const paginated = sorted.slice(startIndex, startIndex + limit);

    return res.status(200).json(paginated);
  } catch (err) {
    return next(err);
  }
});

app.get("/api/books/:id", async (req, res, next) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Book id must be a positive integer" });
    }

    const book = await getBookById(id);
    if (!book) {
      return res.status(404).json({ error: `Book with id ${id} not found` });
    }

    return res.status(200).json(book);
  } catch (err) {
    return next(err);
  }
});

app.post("/api/books", async (req, res, next) => {
  try {
    const check = validateCreateOrReplaceBody(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const existingBooks = await getAllBooks();
    if (isDuplicateBook(existingBooks, check.data.title, check.data.author)) {
      return res.status(409).json({
        error: "A book with the same title and author already exists",
      });
    }

    const created = await createBook(check.data);
    return res.status(201).location(`/api/books/${created.id}`).json(created);
  } catch (err) {
    return next(err);
  }
});

app.put("/api/books/:id", async (req, res, next) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Book id must be a positive integer" });
    }

    const existing = await getBookById(id);
    if (!existing) {
      return res.status(404).json({ error: `Book with id ${id} not found` });
    }

    const check = validateCreateOrReplaceBody(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const allBooks = await getAllBooks();
    if (isDuplicateBook(allBooks, check.data.title, check.data.author, id)) {
      return res.status(409).json({
        error: "Another book with the same title and author already exists",
      });
    }

    const updated = await replaceBook(id, check.data);
    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
});

app.patch("/api/books/:id", async (req, res, next) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Book id must be a positive integer" });
    }

    const existing = await getBookById(id);
    if (!existing) {
      return res.status(404).json({ error: `Book with id ${id} not found` });
    }

    const check = validatePatchBody(req.body, existing);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const nextTitle = check.data.title ?? existing.title;
    const nextAuthor = check.data.author ?? existing.author;

    const allBooks = await getAllBooks();
    if (isDuplicateBook(allBooks, nextTitle, nextAuthor, id)) {
      return res.status(409).json({
        error: "Another book with the same title and author already exists",
      });
    }

    const updated = await updateBook(id, check.data);
    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
});

app.delete("/api/books/:id", async (req, res, next) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Book id must be a positive integer" });
    }

    const deleted = await deleteBook(id);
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
    const books = await getAllBooks();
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

  console.error(err);
  return res.status(500).json({ error: "Something went wrong" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT} (origin: ${CLIENT_ORIGIN})`);
});
