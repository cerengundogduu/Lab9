import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

const GENERIC_AUTH_ERROR = "Authentication failed";

function createAuthError(status, message) {
  const err = new Error(message);
  err.status = status;
  if (status === 401) {
    err.headers = {
      "WWW-Authenticate": "Bearer",
    };
  }
  return err;
}

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.get("Authorization");
    if (typeof authHeader !== "string") {
      return next(createAuthError(401, GENERIC_AUTH_ERROR));
    }

    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2) {
      return next(createAuthError(401, GENERIC_AUTH_ERROR));
    }

    const [scheme, token] = parts;
    if (scheme !== "Bearer" || !token) {
      return next(createAuthError(401, GENERIC_AUTH_ERROR));
    }

    const secret = process.env.JWT_SECRET;
    if (!secret || typeof secret !== "string" || secret.length < 32) {
      return next(createAuthError(500, "JWT_SECRET must be set and at least 32 characters long"));
    }

    let payload;
    try {
      payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    } catch {
      return next(createAuthError(401, GENERIC_AUTH_ERROR));
    }

    const userId = payload?.sub;
    if (!userId || typeof userId !== "string" || !mongoose.isValidObjectId(userId)) {
      return next(createAuthError(401, GENERIC_AUTH_ERROR));
    }

    const user = await User.findById(userId);
    if (!user) {
      return next(createAuthError(401, GENERIC_AUTH_ERROR));
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(createAuthError(401, GENERIC_AUTH_ERROR));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(createAuthError(403, "Forbidden"));
    }

    return next();
  };
}
