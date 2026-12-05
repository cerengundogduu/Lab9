import { request, buildQueryString } from "./request.js";
import { fetchAuthors } from "./authors.js";

export { fetchAuthors };
export {
  request,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  setUnauthorizedHandler,
} from "./request.js";
export { registerUser, loginUser, logoutUser, fetchCurrentUser } from "./auth.js";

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
