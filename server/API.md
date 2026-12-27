# EcoCollect API

Base URL: `http://localhost:4000/api/v1`

All REST endpoints use JSON. Private endpoints require a Better Auth JWT:

```http
Authorization: Bearer <JWT from GET /api/auth/token>
Content-Type: application/json
```

Public registration creates `CUSTOMER` users only. The only roles are
`ADMIN`, `OPERATOR`, and `CUSTOMER`; clients cannot assign roles, owners,
request status, prices, or payment status.

Email/password registration requires a full name, unique email, a password of
12–128 characters, and a phone number of 7–30 characters. Google OAuth remains
available; Google accounts can add a phone number from their customer profile.

## Responses, errors, and list queries

Single-resource and mutation responses use:

```json
{ "data": { "id": "0123456789abcdef01234567" } }
```

List responses use:

```json
{
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
}
```

Lists accept `page` (1-based), `limit` (1–100, default 20), `q`, `sortBy`,
and `order=asc|desc`. Default ordering is newest first, except category
`sortOrder` and area `name` lists, which default to ascending. Each resource
only accepts the `sortBy` fields documented below. Invalid filters or sorts
return `400`.

Errors use one format:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid data.",
    "details": [{ "path": ["quantity"], "message": "Too small: expected number to be >0" }]
  }
}
```

The API uses `400` for invalid input, `401` for missing/invalid authentication,
`403` for an authenticated role without permission, `404` for missing or
out-of-scope records, `409` for duplicate records or invalid state transitions,
and `5xx` for service failures. Cross-user record lookups return `404` to avoid
revealing whether another user's record exists.

## Users

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /users/me` | Any authenticated role | Current verified user ID and role |
| `GET /users/manage?page=1&role=OPERATOR&isActive=true&q=eco` | ADMIN | Search/filter users; `sortBy=name,email,role,createdAt` |
| `GET /users/manage/:id` | ADMIN | Read a user |
| `POST /users/operators` | ADMIN | Create an OPERATOR account |
| `PATCH /users/manage/:id` | ADMIN | Update an operator display name |
| `PATCH /users/manage/:id/status` | ADMIN | Activate or deactivate an operator |
| `PATCH /users/manage/customers/:id/status` | ADMIN | Activate or deactivate a customer |

Operator creation body:

```json
{ "name": "Collection Operator", "email": "operator@example.com", "password": "use-a-unique-long-password", "phone": "+8801712345678" }
```

Operator status body:

```json
{ "isActive": false }
```

Deactivation immediately blocks API access and invalidates the operator's
sessions. User records are not deleted; existing request assignments remain in
history. Only active operators can be assigned new work.

The initial ADMIN is created only with `npm run bootstrap:admin`; there is no
public admin registration endpoint. User records remain in Better Auth's user
collection rather than a second Mongoose collection.

## Waste categories

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /categories?q=plastic&page=1&sortBy=sortOrder&order=asc` | Public | Active categories only |
| `GET /categories/manage?isActive=false` | ADMIN | Manage/list categories |
| `POST /categories` | ADMIN | Create a category |
| `GET /categories/:id` | Authenticated | Read an active category; ADMIN can also read inactive |
| `PATCH /categories/:id` | ADMIN | Update fields; use `isActive:false` to deactivate |

Create category example:

```json
{
  "name": "Plastic",
  "slug": "plastic",
  "description": "Recyclable plastic packaging",
  "unit": "KG",
  "unitPrice": 25,
  "isActive": true,
  "sortOrder": 1
}
```

`unit` is `KG`, `BAG`, or `PIECE`. A positive `unitPrice` is required. Category
records are deactivated rather than deleted, so previous requests keep their
references and price snapshots.

## Collection areas

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /areas?city=Dhaka&district=Uttara` | Public | Active areas |
| `GET /areas/manage?isActive=false` | ADMIN | Manage/list areas |
| `POST /areas` | ADMIN | Create an area |
| `GET /areas/:id` | Authenticated | Read an active area; ADMIN can also read inactive |
| `PATCH /areas/:id` | ADMIN | Update fields or deactivate |

Create area example:

```json
{
  "name": "Uttara",
  "slug": "uttara",
  "city": "Dhaka",
  "district": "Dhaka",
  "postalCodes": ["1230", "1231"],
  "isActive": true
}
```

## Collection requests

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /requests?status=ASSIGNED&paymentStatus=PAID&q=EC-` | Any authenticated role | List only in-scope requests |
| `POST /requests` | CUSTOMER | Create a request |
| `GET /requests/:id` | Any authenticated role | Read an in-scope request |
| `PATCH /requests/:id/assign` | ADMIN | Approve and assign or reassign an active OPERATOR |
| `PATCH /requests/:id/reject` | ADMIN | Reject a pending request with a reason |
| `PATCH /requests/:id/actual-weights` | Assigned OPERATOR | Record actual collected weight for each requested category while the request is `IN_PROGRESS` |
| `PATCH /requests/:id/status` | CUSTOMER, OPERATOR, ADMIN | Change status under role rules |

List filters: `status`, `areaId`, `categoryId`, `customerId` (ADMIN only),
`paymentStatus`, `from`, `to` (creation dates), and `q` (request number,
customer name, customer ID, address, or category name). Sort fields:
`createdAt`, `requestedPickupAt`, `requestNumber`, `status`, `totalPrice`.
CUSTOMER records are scoped by authenticated customer ID. OPERATOR records are
scoped by their assigned operator ID; a client-supplied ID cannot broaden that
scope. Request numbers are generated by the API, and the customer's display
name is snapshotted for administrative search.

Create request example:

```json
{
  "categoryId": "0123456789abcdef01234567",
  "areaId": "1123456789abcdef01234567",
  "quantity": 3.5,
  "address": "12 Example Road, Dhaka",
  "requestedPickupAt": "2030-01-15T09:00:00.000Z",
  "notes": "Please call on arrival"
}
```

The server loads the active category and area, snapshots the category name,
unit, and unit price, calculates the total, and creates a pending invoice and
notification in the same MongoDB transaction. An inactive or unpriced category
and an inactive area are rejected.

Example response (category and IDs are illustrative; no sample records are
seeded):

```json
{
  "data": {
    "id": "2123456789abcdef01234567",
    "requestNumber": "EC-2123456789ABCDEF01234567",
    "customerId": "auth-user-id",
    "customerName": "Customer Name",
    "categorySnapshot": { "name": "Plastic", "unit": "KG", "unitPrice": 25 },
    "quantity": 3.5,
    "totalPrice": 87.5,
    "status": "PENDING",
    "statusHistory": [{ "status": "PENDING", "actorId": "auth-user-id" }]
  }
}
```

Assign request body:

```json
{ "operatorId": "verified-better-auth-user-id" }
```

Assignment is permitted only while a request is `PENDING`, `ASSIGNED`, or
`ACCEPTED`; it changes the status to `ASSIGNED`. Reassignment is not allowed
after collection starts. The API verifies that the target is an active
OPERATOR, preserves assignment history, and notifies the customer and affected
operators.

Reject body:

```json
{ "reason": "The collection address is outside the service area." }
```

Only pending requests can be rejected. Rejection records the reason, cancels
any pending invoice, and notifies the customer. Request records are not deleted.

Status body:

```json
{ "status": "IN_PROGRESS", "note": "Pickup started" }
```

Actual collection weight body (submitted only by the assigned operator):

```json
{ "items": [{ "categoryId": "0123456789abcdef01234567", "quantityKg": 2.75 }] }
```

Every category on the request must be present exactly once. Actual weights are
stored separately from estimated quantities. An operator cannot complete a
request until actual weights have been recorded.

CUSTOMER can cancel only a `PENDING` request. OPERATOR can progress assigned
work through `ASSIGNED → ACCEPTED → IN_PROGRESS → COMPLETED`. ADMIN assigns
work through the assignment endpoint, may cancel active work, and may advance
requests through the same sequence. `COMPLETED` and `CANCELLED` are terminal.

## Admin dashboard

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /admin/dashboard/summary` | ADMIN | Aggregate platform metrics and chart series |

The summary reads current MongoDB and Better Auth data and returns customer and
operator totals, request counts and statuses, scheduled pickups, paid revenue,
completed KG-based waste, recycling weight and CO₂ records, 12-month request,
revenue, and recycling series, completed-request category distribution, and
recent requests. Waste collected is reported only for requests measured in KG;
unconverted `BAG` and `PIECE` quantities are not combined with kilograms.
Revenue includes only invoices with `PAID` status. The endpoint does not seed
or fabricate records.

## Payments

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /payments?status=PENDING` | CUSTOMER, ADMIN | List own payments or all payments |
| `GET /payments/:id` | CUSTOMER, ADMIN | Read own payment or any payment as ADMIN |
| `PATCH /payments/:id/status` | ADMIN | Reconcile status after external confirmation |

List filters: `status`, `method`, `from`, `to`, and `q` (gateway reference or
customer ID). Sort fields: `createdAt`, `amount`, `status`. A pending invoice is created
atomically with its collection request. This module does **not** initiate a
card/SSLCommerz charge; an ADMIN may record a verified `PAID` or `FAILED`
outcome, and may mark a paid record `REFUNDED`. Cancelling a request voids its
pending invoice by setting the payment status to `CANCELLED`.

Reconciliation example:

```json
{
  "status": "PAID",
  "method": "SSL_COMMERZ",
  "gatewayReference": "verified-provider-reference"
}
```

Accepted methods: `CASH`, `CARD`, `SSL_COMMERZ`. Do not mark a payment paid
until the provider or cash collection has been independently confirmed.

## Recycling

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /recycling?from=2030-01-01T00:00:00.000Z` | Any authenticated role | List own, assigned, or all records |
| `GET /recycling/:id` | Any authenticated role | Read an in-scope record |
| `POST /recycling` | ADMIN, OPERATOR | Record recycling from a completed request |

Sort fields: `recordedAt`, `material`, `recycledQuantityKg`, `co2SavedKg`.
Filters: `requestId`, `from`, `to`, `q` (material). An OPERATOR can record
recycling only for a request assigned to them; customers can read only their
own recycling history. Records are immutable and unique per request.

Create example:

```json
{
  "requestId": "2123456789abcdef01234567",
  "material": "PET plastic",
  "recycledQuantityKg": 3.2,
  "co2SavedKg": 5.1,
  "notes": "Sorted and sent to the recycling partner"
}
```

The CO2 value is recorded by the authorized operator or ADMIN; it is not
calculated by the API.

## Notifications

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /notifications?unreadOnly=true` | Any authenticated role | List the current user's notifications |
| `PATCH /notifications/:id/read` | Any authenticated role | Mark own notification read |
| `PATCH /notifications/read-all` | Any authenticated role | Mark all own notifications read |

Notifications are generated by request, payment, and recycling changes. There
is no endpoint to create arbitrary notifications or read another user's.

## AI assistant

| Method and path | Access | Purpose |
| --- | --- | --- |
| `POST /ai/chat` | Any authenticated role | Ask for waste-sorting/recycling guidance |

Example:

```json
{ "message": "Can clean cardboard go in paper recycling?" }
```

Response:

```json
{ "data": { "answer": "..." } }
```

Set optional `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) to enable the
provider. Without a key, this endpoint returns `503 AI_NOT_CONFIGURED`. The
service does not persist conversations or claim to schedule a collection.

## Health

`GET /api/health` is outside the `/api/v1` prefix and reports MongoDB readiness.
It returns `200` when connected and `503` when disconnected.
