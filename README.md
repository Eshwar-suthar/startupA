# RozWork

RozWork is a React/Vite frontend with an Express API backed by MongoDB Atlas.
The backend accepts remote MongoDB URIs only; local MongoDB is not used.

## Setup

1. Install frontend dependencies with `npm install`.
2. Install API dependencies with `npm install --prefix server`.
3. Copy `server/.env.example` to `server/.env` and configure the remote `MONGO_URI`,
   `JWT_SECRET`, and admin credentials. Keep secrets in the ignored `.env` file.
4. Start the frontend and API with `npm run dev`.

The frontend runs at `http://localhost:5173` and the API at `http://localhost:5000`.
`GET /api/health` checks that the API process is alive; `GET /api/ready` reports
whether the remote database is connected. API requests return `503` until Atlas is
reachable.

## Checks

- Frontend production build: `npm run build`
- Backend unit tests (no local database required): `npm --prefix server run test:unit`
- Backend lint: `npx oxlint server/src server/test`
