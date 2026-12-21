# EcoCollect API

Backend foundation for EcoCollect, built with Node.js, Express, TypeScript,
MongoDB Atlas, Mongoose, Better Auth, JWT, and Zod. This directory is an
independent API application; no frontend is required to run it.

## Requirements

- Node.js 20.19+ on the 20.x line, 22.13+ on the 22.x line, or 24+
- npm
- A MongoDB Atlas cluster and connection string

## Install and configure

Run these commands from the repository root in PowerShell:

```powershell
npm --prefix server install
Copy-Item server\.env.example server\.env
```

Edit `server/.env` and set the required Atlas connection string and a unique
Better Auth secret. Generate a secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

The server validates its environment at startup and fails with the missing or
invalid variable names (never their values). It does not start with a fake
database or authentication provider.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | No | `development`, `test`, or `production`; defaults to `development`. Production hides internal error messages. |
| `PORT` | No | HTTP port from 1–65535; defaults to `4000`. |
| `CLIENT_ORIGIN` | Yes | Exact trusted origin allowed by CORS and Better Auth, for example `http://localhost:3000`. Use the deployed client origin in production. |
| `MONGODB_URI` | Yes | Atlas connection URI beginning with `mongodb+srv://` or `mongodb://`. Keep Atlas credentials in this ignored `.env` file. |
| `BETTER_AUTH_URL` | Yes | Public base URL of this API, such as `http://localhost:4000`; use HTTPS in production. |
| `BETTER_AUTH_SECRET` | Yes | Private Better Auth signing/encryption secret of at least 32 characters. Generate a unique value; do not commit it. |
| `JWT_AUDIENCE` | No | Expected audience for API JWTs; defaults to `ecocollect-api`. Keep it consistent across token issuance and verification. |

## Run

Start the development server from the repository root:

```powershell
npm run dev:server
```

Or run it from `server/`:

```powershell
Set-Location server
npm run dev
```

The API listens at `http://localhost:4000` by default. MongoDB must be reachable
before the server starts.

## Build and production

From the repository root:

```powershell
npm run build:server
npm --prefix server start
```

Or, from `server/`:

```powershell
npm run build
npm start
```

## API foundation

- `GET /api/health` reports API and MongoDB readiness (`200` when connected,
  `503` otherwise).
- Better Auth handles sign-up/sign-in under `/api/auth/*`, using its MongoDB
  adapter and signed JWT plugin.
- `GET /api/v1/users/me` is private and requires a valid Better Auth JWT in
  `Authorization: Bearer <token>`.
- New accounts receive the server-controlled `CUSTOMER` role. Better Auth
  excludes the role field from client input. Only the exact roles `ADMIN`,
  `OPERATOR`, and `CUSTOMER` are accepted in verified JWT claims.
- `authorizeRoles(...)` is available for role-gated routes. No elevated-role
  provisioning or business workflows are implemented in this foundation.
- Zod request validation, CORS, JSON parsing, not-found handling, and
  centralized error responses are configured.

## Module structure

Implemented modules:

```text
src/
├── config/                  # Validated env and Mongoose connection
├── middleware/              # Authentication, authorization, validation, errors
├── modules/
│   ├── auth/                 # Better Auth configuration
│   ├── users/                # Role definitions and current-user logic
│   ├── categories/           # Reserved for a later stage
│   ├── areas/
│   ├── requests/
│   ├── payments/
│   ├── recycling/
│   ├── notifications/
│   └── ai/
├── routes/                   # HTTP route registration
├── utils/                    # Shared API errors
├── types/                   # Express request/locals extensions
├── app.ts
└── server.ts
```

The non-auth business modules are placeholders only. Add each as a focused
module with routes, controllers, services, models, and validations when that
feature is implemented. Better Auth owns the persisted auth user model; a
parallel Mongoose user collection is intentionally not created.

## Checks

```powershell
npm --prefix server run build
npm --prefix server run lint
npm --prefix server run typecheck
```
