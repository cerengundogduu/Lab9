import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/lab10_books";

const seedAuthors = [
  { name: "George Orwell", born: 1903 },
  { name: "Ursula K. Le Guin", born: 1929 },
  { name: "Yuval Noah Harari", born: 1976 },
  { name: "Sabahattin Ali", born: 1907 },
];

const seedBooks = [
  {
    title: "1984",
    authorName: "George Orwell",
    year: 1949,
    genre: "fiction",
    read: true,
    rating: 5,
    tags: ["dystopia", "classic", "politics"],
  },
  {
    title: "Animal Farm",
    authorName: "George Orwell",
    year: 1945,
    genre: "fiction",
    read: true,
    rating: 4,
    tags: ["satire", "classic"],
  },
  {
    title: "The Left Hand of Darkness",
    authorName: "Ursula K. Le Guin",
    year: 1969,
    genre: "fantasy",
    read: true,
    rating: 5,
    tags: ["sci-fi", "classic"],
  },
  {
    title: "A Wizard of Earthsea",
    authorName: "Ursula K. Le Guin",
    year: 1968,
    genre: "fantasy",
    read: false,
    rating: null,
    tags: ["earthsea", "magic"],
  },
  {
    title: "Sapiens",
    authorName: "Yuval Noah Harari",
    year: 2011,
    genre: "history",
    read: true,
    rating: 4,
    tags: ["humanity", "history"],
  },
  {
    title: "Kürk Mantolu Madonna",
    authorName: "Sabahattin Ali",
    year: 1943,
    genre: "fiction",
    read: false,
    rating: null,
    tags: ["turkish-literature", "novel"],
  },
];

async function runSeed() {
  try {
    await mongoose.connect(mongoUri);

    const authorMap = new Map();
    for (const item of seedAuthors) {
      let author = await Author.findOne({ name: item.name });
      if (!author) {
        author = await Author.create(item);
      }
      authorMap.set(item.name, author._id);
    }

    for (const item of seedBooks) {
      const authorId = authorMap.get(item.authorName);
      if (!authorId) continue;

      const titleNormalized = item.title.trim().toLowerCase();
      const existing = await Book.findOne({
        author: authorId,
        titleNormalized,
      });

      if (!existing) {
        await Book.create({
          title: item.title,
          author: authorId,
          year: item.year,
          genre: item.genre,
          read: item.read,
          rating: item.rating,
          tags: item.tags,
        });
      }
    }

    const authorCount = await Author.countDocuments();
    const bookCount = await Book.countDocuments();
    console.log(`Seed complete. Authors: ${authorCount}, Books: ${bookCount}`);
  } finally {
    await mongoose.disconnect();
  }
}

runSeed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
// Idempotent seed: safe to re-run without duplicating authors or books
