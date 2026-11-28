import mongoose from "mongoose";
import { applyToJSONTransform } from "./toJSON.js";

const currentYear = new Date().getFullYear();

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      minlength: [1, "Author name must be at least 1 character"],
      maxlength: [100, "Author name must be at most 100 characters"],
      unique: true,
    },
    born: {
      type: Number,
      min: [1000, "Birth year must be at least 1000"],
      max: [currentYear, `Birth year cannot exceed ${currentYear}`],
      validate: {
        validator(v) {
          return v === undefined || v === null || Number.isInteger(v);
        },
        message: "Birth year must be an integer",
      },
      default: null,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

applyToJSONTransform(authorSchema);

const Author = mongoose.model("Author", authorSchema);
export default Author;
