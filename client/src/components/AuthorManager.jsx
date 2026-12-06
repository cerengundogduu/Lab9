import { useState } from "react";
import { useAuth } from "../AuthContext";

import {
  createAuthor,
  patchAuthor,
  deleteAuthor,
} from "../api/authors.js";

export default function AuthorManager({
  authors = [],
  onChanged,
}) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function resetForm() {
    setName("");
    setBorn("");
    setEditingId(null);
  }

  function handleEdit(author) {
    if (!isAdmin) return;

    setEditingId(author.id);
    setName(author.name);
    setBorn(author.born ?? "");
    setError("");
    setSuccess("");
  }

  function handleCancel() {
    resetForm();
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const authorData = {
        name: name.trim(),
        born: born === "" ? null : Number(born),
      };

      if (editingId) {
        await patchAuthor(editingId, authorData);
        setSuccess("Author updated successfully.");
      } else {
        await createAuthor(authorData);
        setSuccess("Author created successfully.");
      }

      resetForm();
      onChanged?.();
    } catch (err) {
      setError(err.message || "Could not save author");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(author) {
    if (!isAdmin || submitting) return;

    const confirmed = window.confirm(
      `Delete author "${author.name}"?`
    );

    if (!confirmed) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await deleteAuthor(author.id);

      if (editingId === author.id) {
        resetForm();
      }

      setSuccess("Author deleted successfully.");
      onChanged?.();
    } catch (err) {
      setError(err.message || "Could not delete author");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <h2>Author Management</h2>

      <p>
        All authenticated users can add authors.
        Only administrators can edit or delete them.
      </p>

      {error && (
        <p role="alert" style={{ color: "crimson" }}>
          {error}
        </p>
      )}

      {success && (
        <p role="status" style={{ color: "green" }}>
          {success}
        </p>
      )}

      <h3>
        {editingId ? "Edit Author" : "Add Author"}
      </h3>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="author-name">Author name</label>

          <input
            id="author-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            disabled={submitting}
          />
        </div>

        <div>
          <label htmlFor="author-born">Birth year</label>

          <input
            id="author-born"
            type="number"
            value={born}
            onChange={(event) => setBorn(event.target.value)}
            disabled={submitting}
          />
        </div>

        <button type="submit" disabled={submitting}>
          {submitting
            ? "Please wait..."
            : editingId
              ? "Save Changes"
              : "Add Author"}
        </button>

        {editingId && (
          <button
            type="button"
            onClick={handleCancel}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
      </form>

      <h3>Authors</h3>

      {authors.length === 0 ? (
        <p>No authors found.</p>
      ) : (
        <ul>
          {authors.map((author) => (
            <li key={author.id}>
              <strong>{author.name}</strong>

              {author.born != null && (
                <span> ({author.born})</span>
              )}

              {isAdmin && (
                <>
                  {" "}
                  <button
                    type="button"
                    onClick={() => handleEdit(author)}
                    disabled={submitting}
                  >
                    Edit
                  </button>

                  {" "}
                  <button
                    type="button"
                    onClick={() => handleDelete(author)}
                    disabled={submitting}
                  >
                    Delete
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}