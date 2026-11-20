const INITIAL_BOOKS = [
  {
    id: 1,
    title: "Dune",
    author: "Frank Herbert",
    year: 1965,
    genre: "fantasy",
    read: true,
    rating: 5,
  },
  {
    id: 2,
    title: "Sapiens",
    author: "Yuval Noah Harari",
    year: 2011,
    genre: "history",
    read: true,
    rating: 4,
  },
  {
    id: 3,
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    year: 1988,
    genre: "science",
    read: false,
    rating: null,
  },
  {
    id: 4,
    title: "1984",
    author: "George Orwell",
    year: 1949,
    genre: "fiction",
    read: true,
    rating: 5,
  },
  {
    id: 5,
    title: "Atomic Habits",
    author: "James Clear",
    year: 2018,
    genre: "non-fiction",
    read: false,
    rating: null,
  },
  {
    id: 6,
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    year: 1937,
    genre: "fantasy",
    read: true,
    rating: 4,
  },
];

let booksState = INITIAL_BOOKS.map((book) => ({ ...book }));
let nextId = INITIAL_BOOKS.reduce((max, b) => Math.max(max, b.id), 0) + 1;

function delay(ms = 25) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneBooks(list) {
  return list.map((item) => ({ ...item }));
}

export async function getAllBooks() {
  await delay();
  return cloneBooks(booksState);
}

export async function getBookById(id) {
  await delay();
  const found = booksState.find((b) => b.id === id);
  return found ? { ...found } : null;
}

export async function createBook(data) {
  await delay();
  const newBook = {
    id: nextId,
    title: data.title,
    author: data.author,
    year: data.year,
    genre: data.genre,
    read: data.read,
    rating: data.read ? data.rating : null,
  };
  nextId += 1;
  booksState = [...booksState, newBook];
  return { ...newBook };
}

export async function replaceBook(id, data) {
  await delay();
  const index = booksState.findIndex((b) => b.id === id);
  if (index === -1) return null;

  const updatedBook = {
    id,
    title: data.title,
    author: data.author,
    year: data.year,
    genre: data.genre,
    read: data.read,
    rating: data.read ? data.rating : null,
  };

  booksState = booksState.map((b, i) => (i === index ? updatedBook : b));
  return { ...updatedBook };
}

export async function updateBook(id, patchData) {
  await delay();
  const index = booksState.findIndex((b) => b.id === id);
  if (index === -1) return null;

  const current = booksState[index];
  const merged = {
    ...current,
    ...patchData,
    id,
  };

  if (merged.read === false) {
    merged.rating = null;
  }

  booksState = booksState.map((b, i) => (i === index ? merged : b));
  return { ...merged };
}

export async function deleteBook(id) {
  await delay();
  const exists = booksState.some((b) => b.id === id);
  if (!exists) return false;

  booksState = booksState.filter((b) => b.id !== id);
  return true;
}
