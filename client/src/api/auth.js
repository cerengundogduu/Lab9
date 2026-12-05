import { request, setAuthToken, clearAuthToken } from "./request.js";

export async function registerUser(credentials, { signal } = {}) {
  const data = await request("/api/auth/register", {
    method: "POST",
    body: credentials,
    signal,
    auth: false,
  });
  if (data && data.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function loginUser(credentials, { signal } = {}) {
  const data = await request("/api/auth/login", {
    method: "POST",
    body: credentials,
    signal,
    auth: false,
  });
  if (data && data.token) {
    setAuthToken(data.token);
  }
  return data;
}

export function logoutUser() {
  clearAuthToken();
}

export function fetchCurrentUser({ signal } = {}) {
  return request("/api/me", { method: "GET", signal });
}
