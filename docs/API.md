# Snap API Reference

Base URL: `http://localhost:3000`

All request bodies and responses use `application/json`. Authenticated endpoints require an `Authorization` header with a Bearer JWT obtained from `/auth/register` or `/auth/login`.

---

## Authentication

```
Authorization: Bearer <token>
```

Tokens are signed HS256 JWTs, valid for 24 hours. Payload:

```json
{ "sub": 1, "email": "user@example.com", "iat": 1700000000, "exp": 1700086400 }
```

**Auth errors (apply to all protected endpoints)**

| Status | Body |
|--------|------|
| 401 | `{ "error": "Authorization header missing or malformed" }` |
| 401 | `{ "error": "Invalid or expired token" }` |

---

## Endpoints

### GET /health

Health check. No auth required.

**Response 200**
```json
{ "status": "ok" }
```

---

### POST /auth/register

Register a new user. No auth required.

**Body**
```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "minimum8chars"
}
```

**Response 201**
```json
{
  "token": "eyJhbGci...",
  "user": {
    "id": 1,
    "email": "alice@example.com",
    "name": "Alice",
    "createdAt": "2024-01-01T10:00:00.000Z"
  }
}
```

**Errors**

| Status | Body |
|--------|------|
| 400 | `{ "error": "email, password and name are required" }` |
| 400 | `{ "error": "Invalid email format" }` |
| 400 | `{ "error": "Password must be at least 8 characters" }` |
| 409 | `{ "error": "Email already in use" }` |

---

### POST /auth/login

Authenticate an existing user. No auth required.

**Body**
```json
{
  "email": "alice@example.com",
  "password": "minimum8chars"
}
```

**Response 200**
```json
{
  "token": "eyJhbGci...",
  "user": {
    "id": 1,
    "email": "alice@example.com",
    "name": "Alice",
    "createdAt": "2024-01-01T10:00:00.000Z"
  }
}
```

**Errors**

| Status | Body |
|--------|------|
| 400 | `{ "error": "email and password are required" }` |
| 401 | `{ "error": "Invalid credentials" }` |

> The same message is used for unknown email and wrong password to prevent user enumeration.

---

### POST /urls

Create a short URL. **Requires auth.**

**Body**
```json
{ "url": "https://example.com/very/long/path" }
```

**Response 201**
```json
{
  "id": 1,
  "userId": 1,
  "code": "a1b2c3",
  "originalUrl": "https://example.com/very/long/path",
  "createdAt": "2024-01-01T10:00:00.000Z"
}
```

`code` is always 6 lowercase hex characters. The short URL is `http://localhost:3000/<code>`.

**Errors**

| Status | Body |
|--------|------|
| 400 | `{ "error": "url is required" }` |
| 400 | `{ "error": "url must be a valid URL" }` |

---

### GET /urls

List all short URLs, ordered by `id` descending. No auth required.

**Response 200**
```json
[
  {
    "id": 2,
    "userId": 1,
    "code": "d4e5f6",
    "originalUrl": "https://second.com",
    "createdAt": "2024-01-01T10:01:00.000Z"
  },
  {
    "id": 1,
    "userId": 1,
    "code": "a1b2c3",
    "originalUrl": "https://first.com",
    "createdAt": "2024-01-01T10:00:00.000Z"
  }
]
```

Returns `[]` when no URLs exist.

---

### GET /:code

Redirect to the original URL. No auth required.

**Response 301** — `Location` header set to the original URL. Body is empty.

**Errors**

| Status | Body |
|--------|------|
| 404 | `{ "error": "Short URL not found" }` |

---

### DELETE /urls/:code

Delete a short URL. **Requires auth.** Only the owner can delete their own URLs.

**Response 204** — No body.

**Errors**

| Status | Body |
|--------|------|
| 403 | `{ "error": "You do not own this URL" }` |
| 404 | `{ "error": "Short URL not found" }` |

---

## Global error responses

| Status | Body | When |
|--------|------|------|
| 404 | `{ "error": "Cannot GET /unknown-path" }` | Route not found |
| 500 | `{ "error": "Internal server error" }` | Unhandled exception (production) |
| 500 | `{ "error": "Internal server error", "message": "..." }` | Unhandled exception (development) |
