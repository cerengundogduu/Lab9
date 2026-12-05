import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  setUnauthorizedHandler,
} from "./api/request.js";

import {
  loginUser,
  registerUser,
  fetchCurrentUser,
} from "./api/auth.js";

const AuthContext = createContext(null);
const USER_STORAGE_KEY = "reading_list_user";

function readStoredUser() {
  try {
    if (!getAuthToken()) return null;

    const stored = localStorage.getItem(USER_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function storeUser(user) {
  try {
    if (user) {
      localStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify(user)
      );
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getAuthToken);
  const [user, setUser] = useState(readStoredUser);
  const [checking, setChecking] = useState(true);
  const [sessionMessage, setSessionMessage] = useState("");

  const resetSession = useCallback((message = "") => {
    clearAuthToken();
    storeUser(null);

    setToken(null);
    setUser(null);
    setSessionMessage(message);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      resetSession("Your session has expired. Please sign in again.");
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [resetSession]);

  useEffect(() => {
    const storedToken = getAuthToken();

    if (!storedToken) {
      resetSession();
      setChecking(false);
      return;
    }

    const controller = new AbortController();

    async function restoreSession() {
      try {
        const data = await fetchCurrentUser({
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (!data?.user) {
          resetSession("Could not restore your session.");
          return;
        }

        setUser(data.user);
        setToken(storedToken);
        storeUser(data.user);
      } catch (err) {
        if (
          err.name === "AbortError" ||
          controller.signal.aborted
        ) {
          return;
        }

        if (err.status === 401) {
          resetSession(
            "Your session has expired. Please sign in again."
          );
        } else {
          resetSession(
            err.message || "Could not restore your session."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setChecking(false);
        }
      }
    }

    restoreSession();

    return () => controller.abort();
  }, [resetSession]);

  function saveSession(data) {
    if (!data?.token || !data?.user) {
      resetSession();
      throw new Error("Invalid authentication response");
    }

    setAuthToken(data.token);
    storeUser(data.user);

    setToken(data.token);
    setUser(data.user);
    setSessionMessage("");

    return data.user;
  }

  async function login(credentials) {
    const data = await loginUser(credentials);
    return saveSession(data);
  }

  async function register(credentials) {
    const data = await registerUser(credentials);
    return saveSession(data);
  }

  function logout() {
    resetSession();
  }

  function clearSessionMessage() {
    setSessionMessage("");
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        checking,
        sessionMessage,
        clearSessionMessage,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}