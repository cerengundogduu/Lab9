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
};

export default function BookForm({
  editingBook,
  onSubmit,
  onCancelEdit,
  submitting,
  errorMessage,
}) {
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (editingBook) {
      setForm({
        title: editingBook.title ?? "",
        author: editingBook.author ?? "",
        year: editingBook.year !== undefined ? String(editingBook.year) : "",
        genre: editingBook.genre ?? "fiction",
        read: Boolean(editingBook.read),
        rating:
          editingBook.rating !== null && editingBook.rating !== undefined
            ? String(editingBook.rating)
            : "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [editingBook]);

  const handleReadChange = (checked) => {
    setForm((prev) => ({
      ...prev,
      read: checked,
      rating: checked ? prev.rating : "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const parsedYear =
      form.year.trim() === "" ? NaN : Number(form.year);
    const parsedRating =
      !form.read || form.rating === "" ? null : Number(form.rating);

    const payload = {
      title: form.title,
      author: form.author,
      year: parsedYear,
      genre: form.genre,
      read: form.read,
      rating: parsedRating,
    };

    const ok = await onSubmit(payload, editingBook?.id ?? null);
    if (ok && !editingBook) {
      setForm(EMPTY_FORM);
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
            <input
              type="text"
              value={form.author}
              onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
              required
            />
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
