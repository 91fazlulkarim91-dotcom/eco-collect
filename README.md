# EcoCollect

EcoCollect is a smart waste collection and recycling platform. This repository
contains a Next.js client at the repository root and an independently
configurable Express API in `server/`.

> **Stage 01 — project foundation.** This stage sets up the applications and
> their tooling only. It does not implement authentication, role-based access,
> collection workflows, payments, AI, or image uploads.

## Technology

| Area | Stack |
| --- | --- |
| Client | Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui |
| Client libraries already installed | Better Auth, Motion (`framer-motion`), Recharts |
| API | Node.js, Express, TypeScript |
| Data layer dependency | MongoDB with Mongoose (integration is reserved for a later stage) |
| API foundations | Helmet, CORS, dotenv, ESLint |

The existing client starter was retained in place so its configuration and
installed dependencies are preserved. The API has its own `package.json`,
TypeScript configuration, ESLint configuration, source tree, and lockfile.

## Requirements

- Node.js 20.19 or later on the 20.x line, 22.13 or later on the 22.x line, or 24+
- npm
- MongoDB is **not** required to run this foundation; connect it when the data
  layer is implemented.

## Setup

Install client dependencies from the repository root and API dependencies:

```bash
npm install
npm --prefix server install
```

Create local environment files from the examples:

```powershell
Copy-Item .env.example .env
Copy-Item server\.env.example server\.env
```

The `.env` files are ignored by Git. Keep credentials and secrets there, never
in source code or `NEXT_PUBLIC_*` variables.

## Development

Run each application in a separate terminal from the repository root:

```bash
npm run dev
```

Starts the client at <http://localhost:3000>.

```bash
npm run dev:server
```

Starts the API at <http://localhost:4000>. Its infrastructure-only health
endpoint is <http://localhost:4000/api/health>.

## Build and checks

Run these commands from the repository root:

```bash
npm run build
npm run build:server
npm run lint
npm run lint:server
npm run typecheck:server
```

## Environment variables

### Client (`.env.example`)

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public base URL of the client |
| `NEXT_PUBLIC_API_URL` | Public base URL of the API |

Only public URLs belong in `NEXT_PUBLIC_*` variables; Next.js exposes them to
browser code.

### API (`server/.env.example`)

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Runtime environment |
| `PORT` | API listening port |
| `CLIENT_ORIGIN` | Allowed client origin for CORS |
| `MONGODB_URI` | MongoDB connection string for the later data-layer setup |
| `BETTER_AUTH_SECRET` | Secret for the later Better Auth/JWT setup |
| `BETTER_AUTH_URL` | Base URL reserved for the later authentication setup |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz store identifier |
| `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz store password |
| `SSLCOMMERZ_IS_LIVE` | Whether to use SSLCommerz live mode (`false` for development) |
| `GEMINI_API_KEY` | Google Gemini API key |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

Integration credentials are blank placeholders and are not read by this
foundation. Do not populate them until the corresponding integrations are
implemented. The API currently requires only `PORT` and `CLIENT_ORIGIN`.

## Project structure

```text
.
├── app/                       # Next.js App Router client
├── components/                # Shared and shadcn/ui components
├── lib/                       # Client utilities
├── public/                    # Client static assets
├── server/
│   ├── src/
│   │   ├── config/env.ts      # API environment validation
│   │   ├── app.ts             # Express middleware and health endpoint
│   │   └── server.ts          # API process entry point
│   ├── .env.example
│   ├── eslint.config.mjs
│   ├── package-lock.json
│   ├── package.json
│   └── tsconfig.json
├── .env.example
└── README.md
```

## Remaining setup

- Copy the environment examples to local `.env` files.
- Add MongoDB connection lifecycle and models in the data-layer stage.
- Configure Better Auth and JWT-based access control for the three planned
  roles: Admin, Operator, and Customer.
- Integrate SSLCommerz, Gemini, and Cloudinary in their respective later stages.
