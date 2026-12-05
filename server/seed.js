import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import User from "./models/User.js";

const BCRYPT_ROUNDS = 12;

function validateSeedEnv() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (typeof mongoUri !== "string" || !mongoUri.trim()) {
    throw new Error("MONGODB_URI environment variable is required");
  }

  const seedPassword = process.env.SEED_PASSWORD;
  if (typeof seedPassword !== "string" || seedPassword.length < 8) {
    throw new Error("SEED_PASSWORD environment variable is required and must be at least 8 characters");
  }

  if (Buffer.byteLength(seedPassword, "utf8") > 72) {
    throw new Error("SEED_PASSWORD environment variable must not exceed 72 bytes");
  }

  return {
    mongoUri: mongoUri.trim(),
    seedPassword,
  };
}

const seedUsers = [
  {
    email: "user1@example.com",
    role: "user",
  },
  {
    email: "user2@example.com",
    role: "user",
  },
  {
    email: "admin@example.com",
    role: "admin",
  },
];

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
    ownerEmail: "user1@example.com",
    year: 1949,
    genre: "fiction",
    read: true,
    rating: 5,
    tags: ["dystopia", "classic", "politics"],
  },
  {
    title: "Animal Farm",
    authorName: "George Orwell",
    ownerEmail: "user1@example.com",
    year: 1945,
    genre: "fiction",
    read: true,
    rating: 4,
    tags: ["satire", "classic"],
  },
  {
    title: "The Left Hand of Darkness",
    authorName: "Ursula K. Le Guin",
    ownerEmail: "user1@example.com",
    year: 1969,
    genre: "fantasy",
    read: true,
    rating: 5,
    tags: ["sci-fi", "classic"],
  },
  {
    title: "A Wizard of Earthsea",
    authorName: "Ursula K. Le Guin",
    ownerEmail: "user1@example.com",
    year: 1968,
    genre: "fantasy",
    read: false,
    rating: null,
    tags: ["earthsea", "magic"],
  },
  {
    title: "Sapiens",
    authorName: "Yuval Noah Harari",
    ownerEmail: "user2@example.com",
    year: 2011,
    genre: "history",
    read: true,
    rating: 4,
    tags: ["humanity", "history"],
  },
  {
    title: "Homo Deus",
    authorName: "Yuval Noah Harari",
    ownerEmail: "user2@example.com",
    year: 2015,
    genre: "history",
    read: false,
    rating: null,
    tags: ["future", "history"],
  },
  {
    title: "Kürk Mantolu Madonna",
    authorName: "Sabahattin Ali",
    ownerEmail: "user2@example.com",
    year: 1943,
    genre: "fiction",
    read: true,
    rating: 5,
    tags: ["turkish-literature", "novel"],
  },
  {
    title: "Kuyucaklı Yusuf",
    authorName: "Sabahattin Ali",
    ownerEmail: "user2@example.com",
    year: 1937,
    genre: "fiction",
    read: false,
    rating: null,
    tags: ["turkish-literature", "classic"],
  },
];

async function runSeed() {
  const { mongoUri, seedPassword } = validateSeedEnv();
  let connected = false;

  try {
    await mongoose.connect(mongoUri);
    connected = true;

    await Promise.all([
      Book.deleteMany({}),
      Author.deleteMany({}),
      User.deleteMany({}),
    ]);

    const userMap = new Map();

    for (const item of seedUsers) {
      const normalizedEmail = item.email.trim().toLowerCase();
      const passwordHash = await bcrypt.hash(seedPassword, BCRYPT_ROUNDS);

      const createdUser = await User.create({
        email: normalizedEmail,
        passwordHash,
        role: item.role,
      });

      userMap.set(normalizedEmail, createdUser._id);
    }

    const authorMap = new Map();

    for (const item of seedAuthors) {
      const createdAuthor = await Author.create(item);
      authorMap.set(item.name, createdAuthor._id);
    }

    for (const item of seedBooks) {
      const authorId = authorMap.get(item.authorName);
      const ownerId = userMap.get(item.ownerEmail.trim().toLowerCase());

      if (!authorId || !ownerId) {
        throw new Error(`Missing author or owner reference for book: ${item.title}`);
      }

      await Book.create({
        title: item.title,
        author: authorId,
        owner: ownerId,
        year: item.year,
        genre: item.genre,
        read: item.read,
        rating: item.rating,
        tags: item.tags,
      });
    }

    const userCount = await User.countDocuments();
    const authorCount = await Author.countDocuments();
    const bookCount = await Book.countDocuments();

    console.log(`Seed complete. Users: ${userCount}, Authors: ${authorCount}, Books: ${bookCount}`);
  } finally {
    if (connected) {
      await mongoose.disconnect();
    }
  }
}

runSeed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});