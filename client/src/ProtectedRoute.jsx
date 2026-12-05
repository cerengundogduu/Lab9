import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, token, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <main>
        <h1>Reading List</h1>
        <p>Checking session...</p>
      </main>
    );
  }

  if (!user || !token) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  return children;
}