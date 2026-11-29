import { useEffect, useState } from "react";

const GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];

const EMPTY_FORM = {
  title: "",
  author: "",
  year: "",
  genre: "fiction",
  read: false,
  rating: "",
  tagsText: "",
};

function getAuthorId(author) {
  if (!author) return "";
  if (typeof author === "string") return author;
  return author.id || "";
}

function buildInitialForm(authors = []) {
  return {
    ...EMPTY_FORM,
    author: authors[0]?.id ?? "",
  };
}

export default function BookForm({
  authors = [],
  editingBook,
  onSubmit,
  onCancelEdit,
  submitting,
  errorMessage,
}) {
  const [form, setForm] = useState(() => buildInitialForm(authors));

  useEffect(() => {
    if (editingBook) {
      setForm({
        title: editingBook.title ?? "",
        author: getAuthorId(editingBook.author),
        year: editingBook.year !== undefined ? String(editingBook.year) : "",
        genre: editingBook.genre ?? "fiction",
        read: Boolean(editingBook.read),
        rating:
          editingBook.rating !== null && editingBook.rating !== undefined
            ? String(editingBook.rating)
            : "",
        tagsText: Array.isArray(editingBook.tags) ? editingBook.tags.join(", ") : "",
      });
    } else {
      setForm(buildInitialForm(authors));
    }
  }, [editingBook, authors]);

  const handleReadChange = (checked) => {
    setForm((prev) => ({
      ...prev,
      read: checked,
      rating: checked ? prev.rating : "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const parsedYear = form.year.trim() === "" ? NaN : Number(form.year);
    const parsedRating =
      !form.read || form.rating === "" ? null : Number(form.rating);
    const parsedTags = form.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: form.title,
      author: form.author,
      year: parsedYear,
      genre: form.genre,
      read: form.read,
      rating: parsedRating,
      tags: parsedTags,
    };

    const ok = await onSubmit(payload, editingBook?.id ?? null);
    if (ok && !editingBook) {
      setForm(buildInitialForm(authors));
    }
  };

  const isEditing = Boolean(editingBook);

  return (
    <section aria-label={isEditing ? "Edit book" : "Add new book"}>
      <h2>{isEditing ? `Edit Book #${editingBook.id}` : "Add a Book"}</h2>

      {errorMessage && (
        <p role="alert" style={{ color: "crimson" }}>
          {errorMessage}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div>
          <label>
            Title:{" "}
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              required
            />
          </label>
        </div>

        <div>
          <label>
            Author:{" "}
            <select
              value={form.author}
              onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
              required
            >
              <option value="" disabled>
                Select an author
              </option>
              {authors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <label>
            Year:{" "}
            <input
              type="number"
              value={form.year}
              onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value }))}
              required
            />
          </label>
        </div>

        <div>
          <label>
            Genre:{" "}
            <select
              value={form.genre}
              onChange={(e) => setForm((prev) => ({ ...prev, genre: e.target.value }))}
            >
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <label>
            <input
              type="checkbox"
              checked={form.read}
              onChange={(e) => handleReadChange(e.target.checked)}
            />{" "}
            Read
          </label>
        </div>

        <div>
          <label>
            Rating (1-5):{" "}
            <select
              disabled={!form.read}
              value={form.read ? form.rating : ""}
              onChange={(e) => setForm((prev) => ({ ...prev, rating: e.target.value }))}
            >
              <option value="">None</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
              <option value="5">5</option>
            </select>
          </label>
        </div>

        <div>
          <label>
            Tags (comma separated, up to 5):{" "}
            <input
              type="text"
              value={form.tagsText}
              placeholder="e.g. classic, sci-fi"
              onChange={(e) => setForm((prev) => ({ ...prev, tagsText: e.target.value }))}
            />
          </label>
        </div>

        <div>
          <button type="submit" disabled={submitting}>
            {submitting
              ? "Saving..."
              : isEditing
              ? "Update Book (PUT)"
              : "Add Book (POST)"}
          </button>{" "}
          {isEditing && (
            <button
              type="button"
              disabled={submitting}
              onClick={onCancelEdit}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
