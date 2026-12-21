# EcoCollect

EcoCollect is a smart waste collection and recycling platform. The repository
contains separate Next.js and Express applications:

- `client/` — Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui.
- `server/` — Express, TypeScript, MongoDB/Mongoose, Better Auth, JWT, and Zod.

The existing Next.js starter has been moved into `client/`; it has not been
recreated. Business workflows remain out of scope at this foundation stage.

## Requirements

- Node.js 20.19+ on the 20.x line, 22.13+ on the 22.x line, or 24+
- npm
- MongoDB Atlas URI for running the API

## Install

Install each application's dependencies from the repository root:

```powershell
npm --prefix client install
npm --prefix server install
```

Copy the environment templates:

```powershell
Copy-Item client\.env.example client\.env.local
Copy-Item server\.env.example server\.env
```

Set the required backend values in `server/.env`. Generate a Better Auth
secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Environment files are ignored by Git. Never put secrets in `NEXT_PUBLIC_*`
variables or commit local `.env` files.

## Run the applications

Run these commands in separate terminals from the repository root:

```powershell
npm run dev:client
```

Client: <http://localhost:3000>

```powershell
npm run dev:server
```

API: <http://localhost:4000>. MongoDB must be reachable before the API starts.
The readiness endpoint is <http://localhost:4000/api/health>.

## Build and checks

```powershell
npm run build:client
npm run build:server
npm run lint:client
npm run lint:server
npm run typecheck:client
npm run typecheck:server
```

For production, build first, then run `npm run start:client` and
`npm run start:server` in separate terminals.

## Environment variables

### Client (`client/.env.example`)

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public base URL of the client |
| `NEXT_PUBLIC_API_URL` | Public base URL of the API |

These are public URLs, not credentials.

### API (`server/.env.example`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | No | `development`, `test`, or `production`; defaults to `development`. |
| `PORT` | No | API port from 1–65535; defaults to `4000`. |
| `CLIENT_ORIGIN` | Yes | Exact client origin allowed by CORS and Better Auth. |
| `MONGODB_URI` | Yes | MongoDB connection URI, normally from Atlas. |
| `BETTER_AUTH_URL` | Yes | Public API base URL; use HTTPS in production. |
| `BETTER_AUTH_SECRET` | Yes | Private Better Auth signing/encryption secret of at least 32 characters. |
| `JWT_AUDIENCE` | No | Expected JWT audience; defaults to `ecocollect-api`. |

## Project structure

```text
.
├── client/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│   ├── .env.example
│   ├── package.json
│   └── next.config.ts
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   └── package.json
├── package.json
└── README.md
```

The API currently has authentication and user foundations. Other business
modules are placeholders; no collection, payment, AI, or notification
workflows have been implemented.
