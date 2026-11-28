import mongoose from "mongoose";
import { applyToJSONTransform } from "./toJSON.js";

const currentYear = new Date().getFullYear();
const ALLOWED_GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [1, "Title must be at least 1 character"],
      maxlength: [100, "Title must be at most 100 characters"],
    },
    titleNormalized: {
      type: String,
      select: false,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "Author is required"],
    },
    year: {
      type: Number,
      required: [true, "Year is required"],
      min: [1000, "Year must be at least 1000"],
      max: [currentYear, `Year cannot exceed ${currentYear}`],
      validate: {
        validator(v) {
          return Number.isInteger(v);
        },
        message: "Year must be an integer",
      },
    },
    genre: {
      type: String,
      enum: {
        values: ALLOWED_GENRES,
        message: "Invalid genre",
      },
      default: "other",
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      validate: [
        {
          validator(v) {
            if (v === null || v === undefined) return true;
            return Number.isInteger(v) && v >= 1 && v <= 5;
          },
          message: "Rating must be an integer between 1 and 5 or null",
        },
        {
          validator(v) {
            if (v === null || v === undefined) return true;
            return this.read === true;
          },
          message: "Rating is only allowed when read is true",
        },
      ],
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length <= 5;
        },
        message: "A book can have at most 5 tags",
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

bookSchema.pre("validate", function normalizeBookFields(next) {
  if (typeof this.title === "string") {
    this.title = this.title.trim();
    this.titleNormalized = this.title.toLowerCase();
  }

  if (Array.isArray(this.tags)) {
    const cleanedTags = [];
    for (const rawTag of this.tags) {
      if (typeof rawTag !== "string") continue;
      const normalized = rawTag.trim().toLowerCase();
      if (normalized.length < 1 || normalized.length > 20) {
        return next(
          new mongoose.Error.ValidationError(
            Object.assign(new Error("Each tag must be 1 to 20 characters"), {
              errors: {
                tags: new mongoose.Error.ValidatorError({
                  message: "Each tag must be 1 to 20 characters after trimming",
                  path: "tags",
                  value: rawTag,
                }),
              },
            })
          )
        );
      }
      cleanedTags.push(normalized);
    }
    this.tags = cleanedTags;
  }

  next();
});

bookSchema.index({ author: 1, titleNormalized: 1 }, { unique: true });

applyToJSONTransform(bookSchema);

const Book = mongoose.model("Book", bookSchema);
export default Book;
