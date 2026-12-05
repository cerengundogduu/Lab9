const BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3001").replace(/\/+$/, "");
const TOKEN_STORAGE_KEY = "reading_list_token";

let unauthorizedHandler = null;

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (typeof token === "string" && token.trim()) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token.trim());
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === "function" ? handler : null;
}

export function buildQueryString(params = {}) {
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

export async function request(path, { method = "GET", body, signal, auth = true } = {}) {
  const headers = {};
  const hasBody = body !== undefined && body !== null;

  if (hasBody) {
    headers["Content-Type"] = "application/json";
  }

  const token = auth ? getAuthToken() : null;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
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
    if (response.status === 401 && token) {
      clearAuthToken();
      if (unauthorizedHandler) {
        unauthorizedHandler(payload);
      }
    }

    const message =
      payload && typeof payload === "object" && payload.error
        ? payload.error
        : `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}
