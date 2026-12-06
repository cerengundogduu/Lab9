import mongoose from "mongoose";

export function translateMongoError(err) {
  if (!err) {
    return {
      status: 500,
      message: "Internal server error",
    };
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});

    if (fields.includes("email")) {
      return {
        status: 409,
        message: "An account with this email already exists",
      };
    }

    if (
      fields.includes("author") &&
      fields.includes("titleNormalized")
    ) {
      return {
        status: 409,
        message: "A book with this title already exists for this author",
      };
    }

    if (fields.includes("name")) {
      return {
        status: 409,
        message: "An author with this name already exists",
      };
    }

    return {
      status: 409,
      message: "Duplicate record violates unique constraint",
    };
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((error) =>
      error instanceof mongoose.Error.CastError
        ? `Invalid ${error.path || "value"}`
        : error.message
    );

    return {
      status: 400,
      message: details[0] || "Validation failed",
      details,
    };
  }

  if (err instanceof mongoose.Error.CastError) {
    return {
      status: 400,
      message: `Invalid ${err.path || "value"}`,
    };
  }

  if (
    Number.isInteger(err.status) &&
    err.status >= 400 &&
    err.status < 500
  ) {
    return {
      status: err.status,
      message: err.message || "Request error",
    };
  }

  return {
    status: 500,
    message: "Internal server error",
  };
}