import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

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
    const authHeader = req.get("Authorization") || "";
    const [scheme, token] = authHeader.trim().split(/\s+/);

    if (scheme !== "Bearer" || !token) {
      return next(createAuthError(401, "Authentication required"));
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(createAuthError(500, "JWT secret is not configured"));
    }

    let payload;
    try {
      payload = jwt.verify(token, secret);
    } catch {
      return next(createAuthError(401, "Invalid or expired token"));
    }

    const userId = payload.sub || payload.id;
    if (!userId || typeof userId !== "string" || !mongoose.isValidObjectId(userId)) {
      return next(createAuthError(401, "Invalid token subject"));
    }

    const user = await User.findById(userId);
    if (!user) {
      return next(createAuthError(401, "User no longer exists"));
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
