export default function StatsPanel({ stats, loading, error }) {
  if (loading && !stats) {
    return (
      <section aria-label="Reading statistics">
        <h2>Statistics</h2>
        <p>Loading statistics...</p>
      </section>
    );
  }

  if (error && !stats) {
    return (
      <section aria-label="Reading statistics">
        <h2>Statistics</h2>
        <p role="alert">Statistics error: {error}</p>
      </section>
    );
  }

  if (!stats) {
    return null;
  }

  const genreEntries = Object.entries(stats.byGenre || {});

  return (
    <section aria-label="Reading statistics">
      <h2>Statistics</h2>
      <ul>
        <li>Total books: {stats.total}</li>
        <li>Read: {stats.read}</li>
        <li>Unread: {stats.unread}</li>
        <li>
          Average rating:{" "}
          {stats.averageRating !== null && stats.averageRating !== undefined
            ? `${stats.averageRating} / 5`
            : "No ratings yet"}
        </li>
      </ul>

      <div>
        <strong>By Genre:</strong>
        {genreEntries.length === 0 ? (
          <span> None</span>
        ) : (
          <ul>
            {genreEntries.map(([genreName, count]) => (
              <li key={genreName}>
                {genreName}: {count}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
