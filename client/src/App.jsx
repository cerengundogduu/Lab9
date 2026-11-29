import { useCallback, useEffect, useState } from "react";
import {
  createBook,
  deleteBook,
  fetchAuthors,
  fetchBooks,
  fetchStats,
  patchBook,
  replaceBook,
} from "./api/books";
import BookForm from "./components/BookForm";
import BookList from "./components/BookList";
import FilterBar from "./components/FilterBar";
import StatsPanel from "./components/StatsPanel";

const DEFAULT_FILTERS = {
  q: "",
  genre: "",
  read: "",
  sort: "createdAt",
  order: "desc",
};

export default function App() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [authors, setAuthors] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  const [editingBook, setEditingBook] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyBookId, setBusyBookId] = useState(null);

  const loadAuthors = useCallback(async (signal) => {
    try {
      const data = await fetchAuthors({ signal });
      if (!signal?.aborted) {
        setAuthors(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        return;
      }
      if (!signal?.aborted) {
        setActionError(err?.message || "Failed to load authors");
      }
    }
  }, []);

  const loadBooks = useCallback(async (currentFilters, signal) => {
    setLoading(true);
    setListError("");

    try {
      const data = await fetchBooks(currentFilters, { signal });
      if (!signal?.aborted) {
        setBooks([...data]);
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        return;
      }
      if (!signal?.aborted) {
        setListError(err?.message || "Failed to load books");
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  const loadStats = useCallback(async (signal) => {
    setStatsLoading(true);
    setStatsError("");

    try {
      const data = await fetchStats({ signal });
      if (!signal?.aborted) {
        setStats({ ...data });
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        return;
      }
      if (!signal?.aborted) {
        setStatsError(err?.message || "Failed to load statistics");
      }
    } finally {
      if (!signal?.aborted) {
        setStatsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadAuthors(controller.signal);
    return () => controller.abort();
  }, [loadAuthors]);

  useEffect(() => {
    const controller = new AbortController();
    loadBooks(filters, controller.signal);
    return () => controller.abort();
  }, [filters, loadBooks]);

  useEffect(() => {
    const controller = new AbortController();
    loadStats(controller.signal);
    return () => controller.abort();
  }, [loadStats]);

  const refreshAfterMutation = useCallback(async () => {
    await Promise.all([
      loadBooks(filters),
      loadStats(),
      loadAuthors(),
    ]);
  }, [filters, loadAuthors, loadBooks, loadStats]);

  const handleFilterChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilters({ ...DEFAULT_FILTERS });
  };

  const handleFormSubmit = async (bookPayload, editingId) => {
    setSubmitting(true);
    setFormError("");
    setActionError("");

    try {
      if (editingId) {
        await replaceBook(editingId, bookPayload);
        setEditingBook(null);
      } else {
        await createBook(bookPayload);
      }

      await refreshAfterMutation();
      return true;
    } catch (err) {
      setFormError(err?.message || "Could not save book");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRead = async (book) => {
    setBusyBookId(book.id);
    setActionError("");

    try {
      const nextRead = !book.read;
      const patchPayload = nextRead
        ? { read: true }
        : { read: false, rating: null };

      await patchBook(book.id, patchPayload);
      await refreshAfterMutation();
    } catch (err) {
      setActionError(err?.message || "Could not update read status");
    } finally {
      setBusyBookId(null);
    }
  };

  const handleRateBook = async (book, newRating) => {
    setBusyBookId(book.id);
    setActionError("");

    try {
      await patchBook(book.id, { rating: newRating });
      await refreshAfterMutation();
    } catch (err) {
      setActionError(err?.message || "Could not update rating");
    } finally {
      setBusyBookId(null);
    }
  };

  const handleDeleteBook = async (book) => {
    setBusyBookId(book.id);
    setActionError("");

    try {
      await deleteBook(book.id);
      if (editingBook?.id === book.id) {
        setEditingBook(null);
      }
      await refreshAfterMutation();
    } catch (err) {
      setActionError(err?.message || "Could not delete book");
    } finally {
      setBusyBookId(null);
    }
  };

  return (
    <main>
      <h1>Reading List</h1>

      {actionError && (
        <p role="alert" style={{ color: "crimson" }}>
          {actionError}
        </p>
      )}

      <StatsPanel stats={stats} loading={statsLoading} error={statsError} />

      <hr />

      <BookForm
        authors={authors}
        editingBook={editingBook}
        onSubmit={handleFormSubmit}
        onCancelEdit={() => {
          setEditingBook(null);
          setFormError("");
        }}
        submitting={submitting}
        errorMessage={formError}
      />

      <hr />

      <FilterBar
        q={filters.q}
        genre={filters.genre}
        read={filters.read}
        sort={filters.sort}
        order={filters.order}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      <hr />

      <BookList
        books={books}
        loading={loading}
        error={listError}
        onEdit={(book) => {
          setEditingBook({ ...book });
          setFormError("");
        }}
        onToggleRead={handleToggleRead}
        onRate={handleRateBook}
        onDelete={handleDeleteBook}
        busyBookId={busyBookId}
      />
    </main>
  );
}
