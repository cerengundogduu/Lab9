const BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3001").replace(/\/+$/, "");

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) {
      continue;
    }
    const normalized = String(value).trim();
    if (!normalized) {
      continue;
    }
    searchParams.set(key, normalized);
  }

  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

async function request(path, { method = "GET", body, signal } = {}) {
  const headers = {};
  const hasBody = body !== undefined && body !== null;

  if (hasBody) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: hasBody ? JSON.stringify(body) : undefined,
    signal,
  });

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { error: text } : null;
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && payload.error
        ? payload.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

export function fetchAuthors({ signal } = {}) {
  return request("/api/authors", { method: "GET", signal });
}

export function fetchBooks(queryParams = {}, { signal } = {}) {
  const qs = buildQueryString(queryParams);
  return request(`/api/books${qs}`, { method: "GET", signal });
}

export function fetchBookById(id, { signal } = {}) {
  return request(`/api/books/${id}`, { method: "GET", signal });
}

export function createBook(bookData, { signal } = {}) {
  return request("/api/books", {
    method: "POST",
    body: bookData,
    signal,
  });
}

export function replaceBook(id, bookData, { signal } = {}) {
  return request(`/api/books/${id}`, {
    method: "PUT",
    body: bookData,
    signal,
  });
}

export function patchBook(id, patchData, { signal } = {}) {
  return request(`/api/books/${id}`, {
    method: "PATCH",
    body: patchData,
    signal,
  });
}

export function deleteBook(id, { signal } = {}) {
  return request(`/api/books/${id}`, {
    method: "DELETE",
    signal,
  });
}

export function fetchStats({ signal } = {}) {
  return request("/api/stats", { method: "GET", signal });
}
