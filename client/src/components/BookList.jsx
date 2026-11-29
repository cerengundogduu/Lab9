function getAuthorName(author) {
  if (!author) return "Unknown Author";
  if (typeof author === "string") {
    const trimmed = author.trim();
    return trimmed || "Unknown Author";
  }
  return author.name?.trim() || "Unknown Author";
}

export default function BookList({
  books,
  loading,
  error,
  onEdit,
  onToggleRead,
  onRate,
  onDelete,
  busyBookId,
}) {
  if (loading) {
    return <p role="status">Loading books...</p>;
  }

  if (error) {
    return (
      <div role="alert">
        <p>Could not load books: {error}</p>
      </div>
    );
  }

  if (!books || books.length === 0) {
    return <p>No books match the current view.</p>;
  }

  return (
    <ul>
      {books.map((book) => {
        const isBusy = busyBookId === book.id;
        const tags = Array.isArray(book.tags) ? book.tags : [];
        return (
          <li key={book.id}>
            <div>
              <strong>{book.title}</strong> — {getAuthorName(book.author)} ({book.year})
            </div>
            <div>
              <span>Genre: {book.genre}</span> |{" "}
              <span>Status: {book.read ? "Read" : "Unread"}</span> |{" "}
              <span>Rating: {book.rating !== null ? `${book.rating}/5` : "None"}</span>
              {tags.length > 0 && <span> | Tags: {tags.join(", ")}</span>}
            </div>
            <div>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onToggleRead?.(book)}
              >
                {book.read ? "Mark Unread" : "Mark Read"}
              </button>

              <label>
                {" "}
                Rate:{" "}
                <select
                  disabled={isBusy || !book.read}
                  value={book.rating ?? ""}
                  onChange={(e) => {
                    const val = e.target.value === "" ? null : Number(e.target.value);
                    onRate?.(book, val);
                  }}
                >
                  <option value="">—</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="4">4</option>
                  <option value="5">5</option>
                </select>
              </label>{" "}

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onEdit?.(book)}
              >
                Edit
              </button>{" "}

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onDelete?.(book)}
              >
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
