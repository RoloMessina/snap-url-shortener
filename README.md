# Snap

URL shortener with a REST API and a browser-based interface.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to use the web interface.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the server with hot reload (tsx watch) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled build (`node dist/server.js`) |
| `npm test` | Run the test suite |

## Web interface

| Page | URL | Description |
|------|-----|-------------|
| Login / Register | `http://localhost:3000/` | Create an account or sign in |
| Dashboard | `http://localhost:3000/dashboard.html` | Shorten URLs, view and delete your links |

Authentication state is stored in `localStorage` as `snap_token`. The token expires after 24 hours.

## API

The REST API is available at the same port. Full reference: [docs/API.md](docs/API.md).

```
POST   /auth/register   Register a new user
POST   /auth/login      Authenticate and get a token
GET    /health          Health check
POST   /urls            Create a short URL  (auth required)
GET    /urls            List all short URLs
GET    /:code           Redirect to original URL
DELETE /urls/:code      Delete a short URL  (auth required, owner only)
```

## Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js |
| Language | TypeScript |
| Framework | Express 4 |
| Database | SQLite (better-sqlite3) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Frontend | HTML / CSS / Vanilla JS (served as static files by Express) |
| Tests | Vitest + Supertest |

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `JWT_SECRET` | `dev-secret-change-in-production` | JWT signing secret |
| `DB_NAME` | `snap.db` | SQLite file path (required in production) |
| `NODE_ENV` | `development` | `development` \| `production` \| `test` |
