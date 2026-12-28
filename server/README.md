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
Better Auth secret. Google OAuth credentials are optional locally, but must be
set together to enable Google sign-in. Generate a secret with:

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
| `GOOGLE_CLIENT_ID` | No | OAuth client ID from Google Cloud. Configure with the matching secret to enable Google sign-in. |
| `GOOGLE_CLIENT_SECRET` | No | Private OAuth client secret from Google Cloud; never expose it to the client. Configure with the client ID. |
| `JWT_AUDIENCE` | No | Expected audience for API JWTs; defaults to `ecocollect-api`. Keep it consistent across token issuance and verification. |
| `GEMINI_API_KEY` | No | Enables the authenticated AI assistant. Without it, `/api/v1/ai/chat` returns `503`. |
| `GEMINI_MODEL` | No | Gemini model name; defaults to `gemini-2.5-flash`. |

Configure this callback URL in Google Cloud, replacing the host in production:
`http://localhost:4000/api/auth/callback/google`.

## Deploy to Vercel

Create a Vercel project for this backend with **Root Directory** set to
`server`. Vercel detects the Express app exported by `src/index.ts`; keep the
existing `src/server.ts` entry for local development. The API root (`/`) returns
service information, and `/api/health` reports MongoDB readiness.

Set these backend project environment variables for Production:

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `CLIENT_ORIGIN` | `https://eco-collect-one.vercel.app` |
| `BETTER_AUTH_URL` | `https://eco-collect-o1oh.vercel.app` |
| `MONGODB_URI` | Your MongoDB Atlas connection URI |
| `BETTER_AUTH_SECRET` | A unique secret of at least 32 characters |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials, configured together |

The production runtime uses the exact frontend and API origins above for CORS
and Better Auth, even if a previous deployment still has localhost values in
`CLIENT_ORIGIN` or `BETTER_AUTH_URL`. Update those Vercel variables as shown
and redeploy so the dashboard configuration matches the running application.

Keep existing optional Gemini, Cloudinary, Stripe, and JWT variables as needed
for enabled features. Add the deployed callback
`https://eco-collect-o1oh.vercel.app/api/auth/callback/google` to the Google
OAuth client's authorized redirect URIs. For MongoDB Atlas, allow Vercel
function connections through the project's network access configuration.

For the frontend Vercel project, set `NEXT_PUBLIC_API_URL` to
`https://eco-collect-o1oh.vercel.app/api` and `NEXT_PUBLIC_APP_URL` to
`https://eco-collect-one.vercel.app` before building. These public variables
contain URLs only; keep all credentials in the backend project. Better Auth
uses secure cross-site cookies in production and the API allows credentials
only from the exact `CLIENT_ORIGIN` value.

After deployment, check `https://eco-collect-o1oh.vercel.app/` and
`https://eco-collect-o1oh.vercel.app/api/health`. The root check confirms the
function is serving; the health endpoint should return `200` with
`"database":"connected"` once Atlas is reachable. A `503` means to inspect
the function logs and verify its environment values and Atlas network access.

## Initial administrator

The initial ADMIN is created only by a local CLI command, never public
registration. Run the server once with the temporary bootstrap values below.
The password is read without echoing it to the terminal:

```powershell
$env:INITIAL_ADMIN_NAME = "EcoCollect Administrator"
$env:INITIAL_ADMIN_EMAIL = "admin@example.com"
$env:INITIAL_ADMIN_PHONE = "+8801712345678"
$securePassword = Read-Host "Initial admin password" -AsSecureString
$env:INITIAL_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $securePassword).Password
npm run bootstrap:admin
Remove-Item Env:INITIAL_ADMIN_NAME, Env:INITIAL_ADMIN_EMAIL, Env:INITIAL_ADMIN_PHONE, Env:INITIAL_ADMIN_PASSWORD
```

Use a valid phone number and a unique password of at least 12 characters. The command atomically claims
the one-time bootstrap lock and refuses to create another ADMIN after one
already exists. A successful lock is retained in MongoDB; remove it only after
manually verifying the administrator account and database state.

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
  adapter, Google OAuth provider, and signed JWT plugin. Public accounts are
  always assigned `CUSTOMER`; clients cannot set or change roles.
- `GET /api/auth/token` issues a short-lived JWT from the current Better Auth
  session. The client sends it as `Authorization: Bearer <token>` to protected
  Express endpoints.
- `GET /api/v1/users/me` is private and requires a valid Better Auth JWT in
  `Authorization: Bearer <token>`. JWT signature, issuer, audience, and expiry
  are checked by Better Auth; the user's current role is loaded from MongoDB on
  each request.
- `POST /api/v1/users/operators` requires an ADMIN bearer token and creates
  only an OPERATOR account. The initial ADMIN is provisioned by the one-time
  CLI setup above.
- Customers can only access their own requests, payments, recycling history,
  and notifications. Operators can only access requests assigned to them.
- Assigned operators can record measured category weights while a collection
  is in progress; request completion is rejected until those actual weights
  are saved. Customer and admin collected-weight totals use these measurements,
  not customer estimates.
- Request creation snapshots the category name, unit, and unit price; inactive
  categories and areas cannot be selected. A pending invoice and notification
  are created atomically with the request.
- Cancelling a request voids its still-pending invoice; payment and request
  status histories are retained.
- Payment records are invoices/reconciliation records only. This backend does
  not initiate SSLCommerz or card charges. ADMIN status updates must reflect a
  verified external payment outcome.
- The AI endpoint is authenticated and uses Gemini only when configured. Chat
  messages are not persisted.
- MongoDB transactions are used for workflows that write related request,
  payment, recycling, and notification records. Use Atlas or another
  replica-set deployment.
- Frontend routes redirect authenticated users to `/dashboard`,
  `/operator/dashboard`, or `/admin/dashboard` according to the verified
  `/users/me` response. Role guards are a UI boundary; Express authorization
  remains authoritative.
- Admin routes include a live-data overview, category, operator, and area
  management, and request review/assignment. The dashboard aggregates MongoDB
  records; its totals use paid invoices and KG-based completed requests.
- Admin request assignment checks active operator status and is limited to
  requests before collection starts. Rejection records a reason, cancels a
  pending invoice, and notifies the customer.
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
│   ├── users/                # Roles, operator provisioning, current user
│   ├── categories/           # Public active-category read endpoint
│   ├── areas/
│   ├── requests/
│   ├── payments/
│   ├── recycling/
│   ├── notifications/
│   └── ai/
├── routes/                   # HTTP route registration
├── scripts/                  # One-time initial ADMIN bootstrap
├── utils/                    # Shared API errors
├── types/                   # Express request/locals extensions
├── app.ts
└── server.ts
```

Better Auth owns the persisted auth user model; a parallel Mongoose user
collection is intentionally not created. Endpoint definitions and example
requests/responses are documented in [API.md](./API.md).

## Checks

```powershell
npm --prefix server run build
npm --prefix server run lint
npm --prefix server run typecheck
npm --prefix server test
```
