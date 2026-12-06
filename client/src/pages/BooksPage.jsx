import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";

import {
  createBook,
  deleteBook,
  fetchBooks,
  fetchStats,
  patchBook,
  replaceBook,
} from "../api/books.js";

import { fetchAuthors } from "../api/authors.js";

import BookForm from "../components/BookForm";
import BookList from "../components/BookList";
import FilterBar from "../components/FilterBar";
import StatsPanel from "../components/StatsPanel";
import AuthorManager from "../components/AuthorManager";

const DEFAULT_FILTERS = {
  q: "",
  genre: "",
  read: "",
  sort: "createdAt",
  order: "desc",
};

export default function BooksPage() {
  const { user, logout } = useAuth();

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [authors, setAuthors] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState("");

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  const [editingBook, setEditingBook] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyBookId, setBusyBookId] = useState(null);

  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAuthors() {
      try {
        const data = await fetchAuthors({
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setAuthors(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (
          controller.signal.aborted ||
          err.name === "AbortError" ||
          err.status === 401
        ) {
          return;
        }

        setActionError(err.message || "Failed to load authors");
      }
    }

    loadAuthors();

    return () => controller.abort();
  }, [refreshVersion]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      setLoading(true);
      setListError("");

      try {
        const data = await fetchBooks(filters, {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setBooks(Array.isArray(data) ? [...data] : []);
        }
      } catch (err) {
        if (
          controller.signal.aborted ||
          err.name === "AbortError" ||
          err.status === 401
        ) {
          return;
        }

        setListError(err.message || "Failed to load books");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBooks();

    return () => controller.abort();
  }, [filters, refreshVersion]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStats() {
      setStatsLoading(true);
      setStatsError("");

      try {
        const data = await fetchStats({
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setStats(data ? { ...data } : null);
        }
      } catch (err) {
        if (
          controller.signal.aborted ||
          err.name === "AbortError" ||
          err.status === 401
        ) {
          return;
        }

        setStatsError(
          err.message || "Failed to load statistics"
        );
      } finally {
        if (!controller.signal.aborted) {
          setStatsLoading(false);
        }
      }
    }

    loadStats();

    return () => controller.abort();
  }, [refreshVersion]);

  function refreshAfterMutation() {
    setRefreshVersion((previous) => previous + 1);
  }

  function handleFilterChange(patch) {
    setFilters((previous) => ({
      ...previous,
      ...patch,
    }));
  }

  function handleResetFilters() {
    setFilters({ ...DEFAULT_FILTERS });
  }

  async function handleFormSubmit(bookPayload, editingId) {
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

      refreshAfterMutation();
      return true;
    } catch (err) {
      setFormError(err.message || "Could not save book");
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleRead(book) {
    setBusyBookId(book.id);
    setActionError("");

    try {
      const nextRead = !book.read;

      const patchPayload = nextRead
        ? { read: true }
        : { read: false, rating: null };

      await patchBook(book.id, patchPayload);

      refreshAfterMutation();
    } catch (err) {
      setActionError(
        err.message || "Could not update read status"
      );
    } finally {
      setBusyBookId(null);
    }
  }

  async function handleRateBook(book, newRating) {
    setBusyBookId(book.id);
    setActionError("");

    try {
      await patchBook(book.id, {
        rating: newRating,
      });

      refreshAfterMutation();
    } catch (err) {
      setActionError(
        err.message || "Could not update rating"
      );
    } finally {
      setBusyBookId(null);
    }
  }

  async function handleDeleteBook(book) {
    setBusyBookId(book.id);
    setActionError("");

    try {
      await deleteBook(book.id);

      if (editingBook?.id === book.id) {
        setEditingBook(null);
      }

      refreshAfterMutation();
    } catch (err) {
      setActionError(
        err.message || "Could not delete book"
      );
    } finally {
      setBusyBookId(null);
    }
  }

  return (
    <main>
      <header>
        <h1>Reading List</h1>

        <p>
          Signed in as <strong>{user.email}</strong>
          {" "}(role: <strong>{user.role}</strong>)
        </p>

        <button type="button" onClick={logout}>
          Logout
        </button>
      </header>

      {actionError && (
        <p role="alert" style={{ color: "crimson" }}>
          {actionError}
        </p>
      )}

      <StatsPanel
        stats={stats}
        loading={statsLoading}
        error={statsError}
      />

      <hr />

      <AuthorManager
        authors={authors}
        onChanged={refreshAfterMutation}
      />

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
        currentUser={user}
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