const GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];

export default function FilterBar({
  q,
  genre,
  read,
  sort,
  order,
  onChange,
  onReset,
}) {
  return (
    <section aria-label="Search, filter, and sort books">
      <div>
        <label>
          Search (title or author):{" "}
          <input
            type="search"
            value={q}
            placeholder="e.g. Dune or Orwell"
            onChange={(e) => onChange({ q: e.target.value })}
          />
        </label>{" "}

        <label>
          Genre:{" "}
          <select
            value={genre}
            onChange={(e) => onChange({ genre: e.target.value })}
          >
            <option value="">All genres</option>
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>{" "}

        <label>
          Read status:{" "}
          <select
            value={read}
            onChange={(e) => onChange({ read: e.target.value })}
          >
            <option value="">All</option>
            <option value="true">Read</option>
            <option value="false">Unread</option>
          </select>
        </label>
      </div>

      <div>
        <label>
          Sort by:{" "}
          <select
            value={sort}
            onChange={(e) => onChange({ sort: e.target.value })}
          >
            <option value="id">Default (ID)</option>
            <option value="title">Title</option>
            <option value="author">Author</option>
            <option value="year">Year</option>
            <option value="rating">Rating</option>
          </select>
        </label>{" "}

        <label>
          Order:{" "}
          <select
            value={order}
            onChange={(e) => onChange({ order: e.target.value })}
          >
            <option value="asc">Ascending (asc)</option>
            <option value="desc">Descending (desc)</option>
          </select>
        </label>{" "}

        <button type="button" onClick={onReset}>
          Reset filters
        </button>
      </div>
    </section>
  );
}
