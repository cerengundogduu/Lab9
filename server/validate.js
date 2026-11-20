export const VALID_GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];

export const VALID_SORTS = ["title", "author", "year", "rating"];
export const VALID_ORDERS = ["asc", "desc"];

export function parsePositiveIntId(rawId) {
  if (typeof rawId !== "string" || !/^[1-9]\d*$/.test(rawId.trim())) {
    return null;
  }
  const num = Number(rawId);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function isDuplicateBook(books, title, author, excludeId = null) {
  const normTitle = title.trim().toLowerCase();
  const normAuthor = author.trim().toLowerCase();

  return books.some((book) => {
    if (excludeId !== null && book.id === excludeId) {
      return false;
    }
    return (
      book.title.trim().toLowerCase() === normTitle &&
      book.author.trim().toLowerCase() === normAuthor
    );
  });
}

function validateCommonFields(input, partial = false) {
  const errors = [];
  const data = {};
  const currentYear = new Date().getFullYear();

  const hasTitle = Object.prototype.hasOwnProperty.call(input, "title");
  if (!partial || hasTitle) {
    if (typeof input.title !== "string") {
      errors.push("title must be a string");
    } else {
      const trimmed = input.title.trim();
      if (trimmed.length < 1 || trimmed.length > 100) {
        errors.push("title must be between 1 and 100 characters after trimming");
      } else {
        data.title = trimmed;
      }
    }
  }

  const hasAuthor = Object.prototype.hasOwnProperty.call(input, "author");
  if (!partial || hasAuthor) {
    if (typeof input.author !== "string") {
      errors.push("author must be a string");
    } else {
      const trimmed = input.author.trim();
      if (trimmed.length < 1 || trimmed.length > 100) {
        errors.push("author must be between 1 and 100 characters after trimming");
      } else {
        data.author = trimmed;
      }
    }
  }

  const hasYear = Object.prototype.hasOwnProperty.call(input, "year");
  if (!partial || hasYear) {
    if (
      typeof input.year !== "number" ||
      !Number.isInteger(input.year) ||
      input.year < 1000 ||
      input.year > currentYear
    ) {
      errors.push(`year must be an integer between 1000 and ${currentYear}`);
    } else {
      data.year = input.year;
    }
  }

  const hasGenre = Object.prototype.hasOwnProperty.call(input, "genre");
  if (!partial || hasGenre) {
    if (typeof input.genre !== "string" || !VALID_GENRES.includes(input.genre)) {
      errors.push(`genre must be one of: ${VALID_GENRES.join(", ")}`);
    } else {
      data.genre = input.genre;
    }
  }

  const hasRead = Object.prototype.hasOwnProperty.call(input, "read");
  if (!partial || hasRead) {
    if (input.read === undefined && !partial) {
      data.read = false;
    } else if (typeof input.read !== "boolean") {
      errors.push("read must be a boolean");
    } else {
      data.read = input.read;
    }
  }

  const hasRating = Object.prototype.hasOwnProperty.call(input, "rating");
  if (!partial || hasRating) {
    if (input.rating === undefined && !partial) {
      data.rating = null;
    } else if (input.rating === null) {
      data.rating = null;
    } else if (
      typeof input.rating !== "number" ||
      !Number.isInteger(input.rating) ||
      input.rating < 1 ||
      input.rating > 5
    ) {
      errors.push("rating must be an integer between 1 and 5, or null");
    } else {
      data.rating = input.rating;
    }
  }

  return { errors, data };
}

export function validateCreateOrReplaceBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object", data: null };
  }

  const { errors, data } = validateCommonFields(body, false);

  if (errors.length === 0) {
    if (!data.read && data.rating !== null) {
      errors.push("rating is only allowed when read is true");
    }
  }

  if (errors.length > 0) {
    return { valid: false, error: errors.join("; "), data: null };
  }

  return { valid: true, error: null, data };
}

export function validatePatchBody(body, existingBook) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object", data: null };
  }

  const { errors, data: patchFields } = validateCommonFields(body, true);
  if (errors.length > 0) {
    return { valid: false, error: errors.join("; "), data: null };
  }

  const merged = {
    ...existingBook,
    ...patchFields,
    id: existingBook.id,
  };

  if (Object.prototype.hasOwnProperty.call(patchFields, "read") && patchFields.read === false) {
    if (!Object.prototype.hasOwnProperty.call(patchFields, "rating")) {
      merged.rating = null;
    }
  }

  const fullCheck = validateCreateOrReplaceBody({
    title: merged.title,
    author: merged.author,
    year: merged.year,
    genre: merged.genre,
    read: merged.read,
    rating: merged.rating,
  });

  if (!fullCheck.valid) {
    return { valid: false, error: fullCheck.error, data: null };
  }

  return {
    valid: true,
    error: null,
    data: {
      ...patchFields,
      rating: fullCheck.data.rating,
    },
  };
}

export function validateBookQuery(query) {
  const errors = [];
  const options = {
    genre: null,
    read: null,
    q: null,
    sort: "id",
    order: "asc",
    limit: 50,
    page: 1,
  };

  const checkNotRepeated = (key) => {
    if (Array.isArray(query[key])) {
      errors.push(`Query parameter '${key}' cannot be repeated`);
      return false;
    }
    return true;
  };

  if (query.genre !== undefined && checkNotRepeated("genre")) {
    if (typeof query.genre !== "string" || !VALID_GENRES.includes(query.genre)) {
      errors.push(`Invalid genre filter: must be one of ${VALID_GENRES.join(", ")}`);
    } else {
      options.genre = query.genre;
    }
  }

  if (query.read !== undefined && checkNotRepeated("read")) {
    if (query.read === "true") {
      options.read = true;
    } else if (query.read === "false") {
      options.read = false;
    } else {
      errors.push("Invalid read filter: must be 'true' or 'false'");
    }
  }

  if (query.q !== undefined && checkNotRepeated("q")) {
    if (typeof query.q !== "string" || query.q.trim().length === 0) {
      errors.push("Invalid q parameter: must be a non-empty string");
    } else {
      options.q = query.q.trim().toLowerCase();
    }
  }

  if (query.sort !== undefined && checkNotRepeated("sort")) {
    if (typeof query.sort !== "string" || !VALID_SORTS.includes(query.sort)) {
      errors.push(`Invalid sort field: must be one of ${VALID_SORTS.join(", ")}`);
    } else {
      options.sort = query.sort;
    }
  }

  if (query.order !== undefined && checkNotRepeated("order")) {
    if (typeof query.order !== "string" || !VALID_ORDERS.includes(query.order)) {
      errors.push("Invalid order: must be 'asc' or 'desc'");
    } else {
      options.order = query.order;
    }
  }

  if (query.limit !== undefined && checkNotRepeated("limit")) {
    if (typeof query.limit !== "string" || !/^\d+$/.test(query.limit)) {
      errors.push("Invalid limit: must be an integer between 1 and 50");
    } else {
      const lim = Number(query.limit);
      if (lim < 1 || lim > 50) {
        errors.push("Invalid limit: must be between 1 and 50");
      } else {
        options.limit = lim;
      }
    }
  }

  if (query.page !== undefined && checkNotRepeated("page")) {
    if (typeof query.page !== "string" || !/^[1-9]\d*$/.test(query.page)) {
      errors.push("Invalid page: must be a positive integer starting at 1");
    } else {
      options.page = Number(query.page);
    }
  }

  if (errors.length > 0) {
    return { valid: false, error: errors.join("; "), options: null };
  }

  return { valid: true, error: null, options };
}
