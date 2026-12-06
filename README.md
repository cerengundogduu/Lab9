
# Reading List — Assignment 11

A multi-user Reading List application using Node.js 24, Express 5, Mongoose 9, MongoDB 8, React and Vite.

## Features

- User registration and login with bcrypt and JWT.
- Protected routes and persistent sessions.
- Private book collections and user-specific statistics.
- Administrator-only author editing and deletion.
- Book searching, filtering, sorting, ratings and tags.
- Responsive interface and consistent JSON error responses.

## Installation and Setup

Requirements: Node.js LTS, npm, Docker Desktop and Git.

Start MongoDB and install dependencies:

```bash
docker compose up -d
npm --prefix server install
npm --prefix client install
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Configure `server/.env`:

```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/reading_list
JWT_SECRET=replace_with_random_secret
JWT_EXPIRES_IN=1h
SEED_PASSWORD=your_seed_password
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password
```

Generate a strong JWT secret:

```bash
node --input-type=module -e 'import { randomBytes } from "node:crypto"; console.log(randomBytes(32).toString("hex"));'
```

Replace the secret and password placeholders with suitable values.

Configure `client/.env`:

```env
VITE_API_URL=http://localhost:3000
```

Seed the database and configure the administrator:

```bash
npm --prefix server run seed
npm --prefix server run seed-admin
```

The seed script creates two normal users, one administrator, four authors and eight books.

| Email | Role |
| --- | --- |
| user1@example.com | user |
| user2@example.com | user |
| admin@example.com | admin |

Seeded users use `SEED_PASSWORD`. The administrator password is updated using `ADMIN_PASSWORD` when running seed-admin.

**Warning:** Seeding removes existing books, authors and users from the configured database.

Start the backend and frontend in separate terminals:

```bash
npm --prefix server run dev
npm --prefix client run dev
```

- Backend: http://localhost:3000
- Frontend: http://localhost:5173
- MongoDB: localhost:27017

Build check:

```bash
npm --prefix client run build
```

The frontend build completed successfully in 79 ms.

## Project Structure

```text
Lab9/
├── compose.yaml
├── README.md
├── server/
│   ├── models/
│   │   ├── User.js
│   │   ├── Book.js
│   │   ├── Author.js
│   │   └── toJSON.js
│   ├── middleware/auth.js
│   ├── server.js
│   ├── errors.js
│   ├── seed.js
│   ├── seed-admin.js
│   └── .env.example
└── client/
    ├── src/
    │   ├── api/
    │   ├── components/
    │   ├── pages/
    │   ├── AuthContext.jsx
    │   ├── ProtectedRoute.jsx
    │   ├── App.jsx
    │   └── index.css
    └── .env.example
```

## Architecture and Security

User passwords are hashed with bcrypt using cost 12. JWTs are signed with HS256 and contain the user's ID (`sub`), role and standard timestamps. Tokens expire after one hour by default.

The Book model includes an owner reference and a unique compound index:

```javascript
{ owner: 1, author: 1, titleNormalized: 1 }
```

All private book operations are restricted to the authenticated owner, including administrator accounts. Password hashes and normalized titles are excluded from API responses.

AuthContext manages the token, user, login, registration and logout. The shared request module adds the Authorization header and handles unauthorized responses. ProtectedRoute redirects unauthenticated visitors to login.

## Middleware Order

1. Logger: records method, URL, status and duration.
2. CORS: handles cross-origin and preflight requests.
3. express.json(): parses request bodies.
4. Public routes: registration, login and health.
5. requireAuth: verifies protected requests.
6. requireRole and validateId: check permissions and IDs.
7. Route handlers: execute application logic.
8. API fallback: returns JSON 404 responses.
9. Error handler: translates errors into JSON responses.

CORS runs before authentication because OPTIONS requests do not carry the actual Bearer token.

## API Endpoints

| Endpoint | Access |
| --- | --- |
| GET /api/health | Public |
| POST /api/auth/register | Public |
| POST /api/auth/login | Public |
| GET /api/me | Authenticated |
| GET, POST /api/books | Authenticated, own books |
| GET, PUT, PATCH, DELETE /api/books/:id | Owner only |
| GET /api/stats | Own statistics |
| GET, POST /api/authors | Authenticated |
| GET /api/authors/:id | Authenticated |
| PUT, PATCH, DELETE /api/authors/:id | Admin only |

## API Testing Evidence

Tests were performed on December 6, 2026 using `curl --include`. The following are selected response headers and bodies from the actual tests. Tokens are redacted and JSON is formatted for readability.

### 1. Registration with role: admin

```http
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8

{"token":"[REDACTED]","user":{"email":"test@example.com","role":"user","createdAt":"2026-12-06T14:55:06.015Z","updatedAt":"2026-12-06T14:55:06.015Z","id":"6b15774ac9b35b4b0e703304"}}
```

The requested admin role was ignored. No password hash was returned.

### 2. Duplicate email

```http
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8

{"error":"An account with this email already exists"}
```

### 3. Invalid email

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":"Please provide a valid email address","details":["Please provide a valid email address"]}
```

### 4. Short password

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":"Password must be at least 8 characters"}
```

### 5. Successful login

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"token":"[REDACTED]","user":{"email":"test@example.com","role":"user","createdAt":"2026-12-06T14:55:06.015Z","updatedAt":"2026-12-06T14:55:06.015Z","id":"6b15774ac9b35b4b0e703304"}}
```

### 6. Wrong password

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Authentication failed"}
```

### 7. Unknown email

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Authentication failed"}
```

### 8. GET /api/me with a valid token

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"user":{"email":"test@example.com","role":"user","createdAt":"2026-12-06T14:55:06.015Z","updatedAt":"2026-12-06T14:55:06.015Z","id":"6b15774ac9b35b4b0e703304"}}
```

### 9. GET /api/me without a token

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Authentication failed"}
```

### 10. Tampered token

I changed the token payload role to admin without updating its signature.

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Authentication failed"}
```

### 11. Expired token

I generated a signed test token using `expiresIn: -60`.

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Authentication failed"}
```

### 12. Access another user's book

```http
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8

{"error":"Book with id 6b15765df94792039513a302 not found"}
```

### 13. Client-supplied owner ignored

User2 submitted User1's owner ID: `6b15765cf94792039513a2fb`.

```http
HTTP/1.1 201 Created
Location: /api/books/6b157949c9b35b4b0e703307
Content-Type: application/json; charset=utf-8

{"owner":"6b15765cf94792039513a2fc","title":"Ownership Test Book","author":{"name":"George Orwell","born":1903,"id":"6b15765df94792039513a2fe"},"year":2020,"genre":"fiction","read":false,"rating":null,"tags":[],"titleNormalized":"ownership test book","createdAt":"2026-12-06T15:03:37.730Z","updatedAt":"2026-12-06T15:03:37.730Z","id":"6b157949c9b35b4b0e703307"}
```

The server assigned User2 as the owner. This response was recorded before titleNormalized was removed from API responses.

### 14. Normal user deleting an author

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json; charset=utf-8

{"error":"Forbidden"}
```

### 15. Administrator deleting a referenced author

```http
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8

{"error":"Cannot delete author because books reference this author"}
```

The administrator was authorized, but existing book references prevented deletion.

### 16. User1 statistics

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"total":4,"read":3,"unread":1,"averageRating":4.7,"byGenre":{"fiction":2,"fantasy":2}}
```

### 17. User2 statistics

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"total":5,"read":2,"unread":3,"averageRating":4.5,"byGenre":{"fiction":3,"history":2}}
```

The statistics are different because each user has a separate book collection. User2 had an additional book from the ownership test.

## MongoDB Evidence

```bash
docker compose exec mongo mongosh reading_list --quiet --eval 'db.users.findOne()'
```

```javascript
{
  _id: ObjectId('6b15765cf94792039513a2fb'),
  email: 'user1@example.com',
  passwordHash: '$2b$12$[REDACTED]',
  role: 'user',
  createdAt: ISODate('2026-12-06T14:51:08.631Z'),
  updatedAt: ISODate('2026-12-06T14:51:08.631Z'),
  __v: 0
}
```

MongoDB stores the bcrypt hash, not the original password.

```bash
docker compose exec mongo mongosh reading_list --quiet --eval 'db.books.findOne()'
```

```javascript
{
  _id: ObjectId('6b15765df94792039513a302'),
  owner: ObjectId('6b15765cf94792039513a2fb'),
  title: '1984',
  author: ObjectId('6b15765df94792039513a2fe'),
  year: 1949,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: ['dystopia', 'classic', 'politics'],
  titleNormalized: '1984',
  createdAt: ISODate('2026-12-06T14:51:09.030Z'),
  updatedAt: ISODate('2026-12-06T14:51:09.030Z'),
  __v: 0
}
```

Owner and author are stored as ObjectId references.

## CORS Preflight Evidence

```bash
curl --include -X OPTIONS http://localhost:3000/api/books -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: authorization"
```

```http
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: authorization
Vary: Origin, Access-Control-Request-Headers
Content-Length: 0
```

I inspected requests in Safari's Network tab with caching disabled. Safari did not display OPTIONS separately, but the backend logs confirmed the browser preflight:

```text
OPTIONS /api/books?preflight=1796575825012 -> 204 (0ms)
GET /api/books?preflight=1796575825012 -> 401 (1ms)
```

The GET request used an intentionally invalid token. The preflight succeeded, and authentication correctly rejected the token. Normal authenticated browser requests returned 200.

## Reasoning Questions

### 1. Middleware order

I temporarily moved CORS after requireAuth. Safari displayed "Preflight response is not successful. Status code: 401" and "TypeError: Load failed". The OPTIONS request failed first because it did not contain a Bearer token. Restoring the correct middleware order returned 204 and fixed the problem.

### 2. Hashing

SHA-256 alone is too fast for password storage, while bcrypt uses salts and an adjustable computational cost. My experiment produced the following results:

| Cost | Time |
| --- | ---: |
| 10 | 48.61 ms |
| 14 | 769.61 ms |

Cost 14 took approximately 15.83 times longer, making password guessing more expensive but also increasing login processing time. I used cost 12 as a balance between security and performance.

### 3. JWT tampering

I changed the role in a valid token to admin without changing its signature. The jwt.decode function displayed "admin", but the API returned 401 because the signature was invalid. Therefore, jwt.decode must not be used for authorization decisions without verification.

### 4. Status codes

GET /api/me without a token returns 401 because the caller is unauthenticated, rather than forbidden or accessing a missing resource. A normal user deleting an author receives 403 because the user is authenticated but lacks permission. Accessing another user's book returns 404 instead of 403 to hide its existence, while 401 would incorrectly imply failed authentication.

### 5. Login messages

Wrong passwords and unknown emails returned identical 401 responses and authentication headers.

| Attempt | Wrong password (ms) | Unknown email (ms) |
| --- | ---: | ---: |
| 1 | 194.952 | 1.695 |
| 2 | 194.243 | 1.627 |
| 3 | 194.909 | 1.340 |
| 4 | 195.443 | 1.164 |
| 5 | 195.908 | 0.936 |
| Average | 195.091 | 1.3524 |

The unknown-email request was faster because it skipped bcrypt comparison. This timing difference could reveal registered email addresses. A dummy bcrypt hash could reduce the difference.

### 6. Logout

I saved a terminal-issued token for the same account used in the browser and tested it before and after browser logout. Both requests returned 200 OK. Logout removes the local session but does not revoke previously issued tokens. Immediate invalidation would require server-side revocation or token versioning.

### 7. Token storage

The token and user object are stored in localStorage. An XSS vulnerability could allow malicious JavaScript to steal the token. HttpOnly cookies prevent direct JavaScript access but introduce CSRF concerns because cookies can be sent automatically.

## Self-Study Notes

- **Bcrypt:** Only the first 72 bytes are used. I enforce this limit with `Buffer.byteLength(password, "utf8")`.
- **Timing attacks:** Comparing against a dummy hash for unknown users could reduce login timing differences. This is a future improvement.
- **JWT secret:** Node.js `crypto.randomBytes(32)` generates random bytes for a strong signing secret.
- **JWT verification:** I use `jwt.verify` with `algorithms: ["HS256"]`. TokenExpiredError indicates expiration, while JsonWebTokenError includes invalid signatures and malformed tokens.
- **WWW-Authenticate:** The Bearer header identifies the authentication scheme required when a request receives 401.
- **Expired tokens:** Setting `expiresIn: -60` generated an already expired token for testing.
- **Refresh tokens:** They allow new access tokens to be issued without another login. They require secure storage, expiration and revocation management. Refresh tokens were researched but not implemented.

### References

- https://github.com/kelektiv/node.bcrypt.js
- https://github.com/auth0/node-jsonwebtoken
- https://nodejs.org/api/crypto.html
- https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/WWW-Authenticate
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS
- https://www.rfc-editor.org/rfc/rfc9700.html

## Challenges Faced

- Correctly ordering CORS and authentication middleware.
- Enforcing ownership in database queries.
- Replacing bcryptjs with native bcrypt.
- Updating Mongoose and validation middleware.
- Restoring client sessions after page reload.
- Verifying browser preflight requests using backend logs.

## Git Workflow

The previous assignment is preserved under the `assignment10-final` tag. Development was divided into meaningful commits covering models, authentication, authorization, React components, testing and styling.

```bash
git log --oneline assignment10-final..HEAD
git rev-list --count assignment10-final..HEAD
```

Real environment files and node_modules are excluded from Git.
