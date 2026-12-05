import { request } from "./request.js";

export function fetchAuthors({ signal } = {}) {
  return request("/api/authors", { method: "GET", signal });
}

export function fetchAuthorById(id, { signal } = {}) {
  return request(`/api/authors/${id}`, { method: "GET", signal });
}

export function createAuthor(authorData, { signal } = {}) {
  return request("/api/authors", {
    method: "POST",
    body: authorData,
    signal,
  });
}

export function updateAuthor(id, authorData, { signal } = {}) {
  return request(`/api/authors/${id}`, {
    method: "PUT",
    body: authorData,
    signal,
  });
}

export function patchAuthor(id, patchData, { signal } = {}) {
  return request(`/api/authors/${id}`, {
    method: "PATCH",
    body: patchData,
    signal,
  });
}

export function deleteAuthor(id, { signal } = {}) {
  return request(`/api/authors/${id}`, {
    method: "DELETE",
    signal,
  });
}
