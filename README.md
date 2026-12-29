# EcoCollect

EcoCollect is a smart waste collection and recycling platform. The repository
contains separate Next.js and Express applications:

- `client/` — Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui.
- `server/` — Express, TypeScript, MongoDB/Mongoose, Better Auth, JWT, and Zod.

The existing Next.js starter has been moved into `client/`; it has not been
recreated. The client includes public marketing pages, account form routes,
active waste-category browsing, role-protected dashboards, and an admin
overview with category, operator, area, and collection-request management.
The API includes Better Auth, three-role authorization, and modular collection,
payment-record, recycling, notification, and AI endpoints.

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
npm --prefix server test
```

## Demo accounts

Demo accounts are disabled by default. To create them, configure all demo
environment variables in the backend environment, then run:

```powershell
Set-Location server
$env:DEMO_ENV_ENABLED = "true"
$env:DEMO_ENVIRONMENT = "demo"
$env:DEMO_ADMIN_NAME = "<Admin Demo name>"
$env:DEMO_ADMIN_EMAIL = "<admin demo email>"
$env:DEMO_ADMIN_PASSWORD = "<admin demo password>"
$env:DEMO_ADMIN_PHONE = "<admin demo phone>"
$env:DEMO_OPERATOR_NAME = "<Operator Demo name>"
$env:DEMO_OPERATOR_EMAIL = "<operator demo email>"
$env:DEMO_OPERATOR_PASSWORD = "<operator demo password>"
$env:DEMO_OPERATOR_PHONE = "<operator demo phone>"
$env:DEMO_CUSTOMER_NAME = "<Customer Demo name>"
$env:DEMO_CUSTOMER_EMAIL = "<customer demo email>"
$env:DEMO_CUSTOMER_PASSWORD = "<customer demo password>"
$env:DEMO_CUSTOMER_PHONE = "<customer demo phone>"
npm run seed:demos
Remove-Item Env:DEMO_ENV_ENABLED, Env:DEMO_ENVIRONMENT, Env:DEMO_ADMIN_NAME,
  Env:DEMO_ADMIN_EMAIL, Env:DEMO_ADMIN_PASSWORD, Env:DEMO_ADMIN_PHONE,
  Env:DEMO_OPERATOR_NAME, Env:DEMO_OPERATOR_EMAIL, Env:DEMO_OPERATOR_PASSWORD,
  Env:DEMO_OPERATOR_PHONE, Env:DEMO_CUSTOMER_NAME, Env:DEMO_CUSTOMER_EMAIL,
  Env:DEMO_CUSTOMER_PASSWORD, Env:DEMO_CUSTOMER_PHONE
```

The seed is idempotent. It uses Better Auth's email/password signup and
password hashing flow. Existing unmarked accounts with the configured demo
email are never overwritten; change the demo email or remove the conflicting
account manually.

Required environment variable names:

```text
DEMO_ENV_ENABLED
DEMO_ENVIRONMENT
DEMO_ADMIN_NAME
DEMO_ADMIN_EMAIL
DEMO_ADMIN_PASSWORD
DEMO_ADMIN_PHONE
DEMO_OPERATOR_NAME
DEMO_OPERATOR_EMAIL
DEMO_OPERATOR_PASSWORD
DEMO_OPERATOR_PHONE
DEMO_CUSTOMER_NAME
DEMO_CUSTOMER_EMAIL
DEMO_CUSTOMER_PASSWORD
DEMO_CUSTOMER_PHONE
```

Set `DEMO_ENV_ENABLED=true` and `DEMO_ENVIRONMENT=demo`. Configure all demo
credentials explicitly. Never use default/demo passwords in production.

After seeding, log in through the frontend:

- Admin Demo → `/admin/dashboard`
- Operator Demo → `/operator/dashboard`
- Customer Demo → `/dashboard`

For production, build first, then run `npm run start:client` and
`npm run start:server` in separate terminals.

## Environment variables

### Client (`client/.env.example`)

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public base URL of the client; production: `https://eco-collect-odby.vercel.app` |
| `NEXT_PUBLIC_API_URL` | Public API base URL ending in `/api`; production: `https://eco-collect-o1oh.vercel.app/api` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional public organization email |
| `NEXT_PUBLIC_CONTACT_PHONE` | Optional public organization phone |
| `NEXT_PUBLIC_CONTACT_ADDRESS` | Optional public organization address |
| `NEXT_PUBLIC_INSTAGRAM_URL` | Optional HTTPS Instagram profile URL |
| `NEXT_PUBLIC_FACEBOOK_URL` | Optional HTTPS Facebook profile URL |
| `NEXT_PUBLIC_LINKEDIN_URL` | Optional HTTPS LinkedIn profile URL |

These are public URLs, not credentials.

The public category page reads `GET /api/v1/categories`; only active records
are returned. Add category data through a trusted administrative process in
MongoDB before expecting cards to appear. The project does not seed fake
category records.

### API (`server/.env.example`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | No | `development`, `test`, or `production`; defaults to `development`. |
| `PORT` | No | API port from 1–65535; defaults to `4000`. |
| `CLIENT_ORIGIN` | Yes | Exact client origin allowed by CORS and Better Auth. |
| `MONGODB_URI` | Yes | MongoDB connection URI, normally from Atlas. |
| `BETTER_AUTH_URL` | Yes | Public API base URL; use HTTPS in production. |
| `BETTER_AUTH_SECRET` | Yes | Private Better Auth signing/encryption secret of at least 32 characters. |
| `GOOGLE_CLIENT_ID` | No | Google OAuth client ID; configure together with the secret to enable Google sign-in. |
| `GOOGLE_CLIENT_SECRET` | No | Private Google OAuth client secret; configure together with the ID. |
| `JWT_AUDIENCE` | No | Expected JWT audience; defaults to `ecocollect-api`. |
| `GEMINI_API_KEY` | No | Enables the authenticated Gemini AI assistant. |
| `GEMINI_MODEL` | No | Gemini model name; defaults to `gemini-2.5-flash`. |

Google OAuth callback: `http://localhost:4000/api/auth/callback/google`.
For Vercel Production, use `https://eco-collect-o1oh.vercel.app/api/auth/callback/google`.
Public signup creates CUSTOMER accounts only. Create the first ADMIN with
`npm run bootstrap:admin`; ADMIN users create OPERATOR accounts through
`POST /api/v1/users/operators`.

See [server/API.md](./server/API.md) for endpoint authorization, status
transitions, pagination, request/response examples, and module behavior.
Request creation, payment invoices, status changes, and notifications use
MongoDB transactions; configure MongoDB Atlas or another replica-set deployment.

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

The API implements user administration, waste categories, collection areas and
requests, payment records, recycling, notifications, and an optional Gemini
assistant. Payment records are not a payment-gateway integration; ADMIN
reconciliation requires independently verified payment outcomes. No production
data is seeded. Privacy and terms routes are project notices, not reviewed
production legal documents.
