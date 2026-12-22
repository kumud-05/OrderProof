# OrderProof API Documentation

## Base information

- Default API port: `5000`
- Default frontend origin: `http://localhost:5173`
- Default API base URL: `http://localhost:5000/api`
- Data format: JSON
- Authentication: `Authorization: Bearer <JWT>`
- Health/root: `GET /` and `GET /api/health`

The frontend base is configured with `VITE_API_URL`.

## General conventions

Successful responses generally include `success: true`. Errors generally include `success: false` and `message`, often with additional fields. Validation/error middleware determines exact status and shape.

Public endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`

All endpoints below except public auth and the health/root routes require authentication unless otherwise stated.

## Authentication

### `POST /api/auth/register`

Public. Creates a Customer regardless of any role requested by the caller.

Request:

```json
{
  "name": "Example Customer",
  "email": "customer@example.com",
  "password": "not-a-real-password"
}
```

Response `201`:

```json
{
  "success": true,
  "token": "<jwt>",
  "user": {
    "name": "Example Customer",
    "email": "customer@example.com",
    "role": "Customer"
  }
}
```

### `POST /api/auth/login`

Public.

```json
{
  "email": "customer@example.com",
  "password": "not-a-real-password"
}
```

Success `200` contains `success`, `token`, and `user`.

### `GET /api/auth/me`

Bearer required. Returns the current public user profile.

### `POST /api/auth/logout`

Bearer required. Records logout. The response explains that the stateless token remains valid until expiry.

### `GET /api/auth/users`

Bearer + `Admin`. Returns safe user profiles.

### `POST /api/auth/staff`

Bearer + `Admin`. Creates a Staff account.

```json
{
  "name": "Example Staff",
  "email": "staff@example.com",
  "password": "not-a-real-password"
}
```

## Orders

All order routes are mounted under `/api/orders` and require authentication.

### `GET /api/orders/customers`

Roles: `Admin`, `Staff`. Returns Customer accounts usable in order forms.

### `GET /api/orders`

Roles: role-constrained access for all authenticated roles.

Query parameters:

- `page` positive integer, default 1
- `limit` positive integer, max 100, default 10
- `search`
- `status`: `Draft`, `Open`, `In Progress`, `Completed`, or `Cancelled`
- `archived`: `true` or `false`
- `deleted`: `true` or `false`

Success `200`:

```json
{
  "success": true,
  "orders": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "pages": 0
  }
}
```

Access is constrained: Customers see assigned orders, Staff normally see created orders, and Admin can oversee orders subject to filters.

### `POST /api/orders`

Roles: `Admin`, `Staff`.

```json
{
  "customerId": "64b000000000000000000001",
  "title": "Custom panel order",
  "description": "Production order",
  "specifications": {
    "Material": "Steel",
    "Finish": "Powder coat"
  },
  "quantity": 20,
  "quotation": 2500,
  "deadline": "2026-12-31"
}
```

Returns `201` with `order`.

### `GET /api/orders/:orderId`

Returns an accessible order or `404`.

### `PATCH /api/orders/:orderId`

Roles: `Admin`, `Staff`, subject to order access. At least one supported field is required.

Fields: `title`, `description`, `specifications`, `quantity`, `quotation`, `deadline`, `customerId`.

### `PATCH /api/orders/:orderId/status`

Roles: `Admin`, `Staff`.

```json
{ "status": "In Progress" }
```

### `PATCH /api/orders/:orderId/archive`

Role: `Admin`.

```json
{ "isArchived": true }
```

### `DELETE /api/orders/:orderId`

Roles: `Admin`, `Staff`. Moves an order to the soft-deleted state. Staff can delete only created orders and are prohibited under implemented revision-protection rules for pending/approved revisions.

### `PATCH /api/orders/:orderId/restore`

Role: `Admin`. Restores a soft-deleted order.

## Revisions

Revision routes are mounted below `/api/orders/:orderId/revisions`.

### `GET /api/orders/:orderId/revisions`

Authenticated and constrained to accessible orders. Query `page`, default 1; `limit`, default 20, max 100. Returns revisions newest first.

### `POST /api/orders/:orderId/revisions`

Roles: `Admin`, `Staff`.

```json
{
  "newSpecifications": {
    "Material": "Aluminium",
    "Finish": "Anodized"
  },
  "changeSummary": "Change material and finish"
}
```

Returns `201` with revision data. The proposal is snapshot-based and does not automatically replace current order specifications.

### `GET /api/orders/:orderId/revisions/:revisionId`

Returns an accessible revision.

### `GET /api/orders/:orderId/revisions/:revisionId/compare`

Returns previous and proposed specifications and changed fields for an accessible revision.

## Customer approvals

All routes in `/api/approvals` require `Customer`.

### `GET /api/approvals/pending`

Lists pending revisions for orders assigned to the authenticated Customer.

### `GET /api/approvals/:revisionId`

Returns a revision only if associated with one of the Customer's assigned orders.

### `PATCH /api/approvals/:revisionId/approve`

No request body is required by the route/controller. Approval is conditional on pending state and specification consistency. On success, proposed specifications are applied transactionally to the order.

### `PATCH /api/approvals/:revisionId/reject`

Request:

```json
{
  "reason": "The proposed finish does not meet the requirement."
}
```

The implemented rejection schema field may be `reason`; rejection requires a reason and leaves current specifications unchanged.

## Audit

### `GET /api/audit-logs`

Authenticated. Visibility:

- Admin: all
- Staff: own actor events plus order activity for created orders
- Customer: own actor events plus assigned-order activity

Filters: `page`, `limit`, `actor`, `action`, `entityType`, `from`, `to`.

### `GET /api/orders/:orderId/audit-logs`

Authenticated and constrained to users who can access the order. Supports the audit filters.

Audit routes are read-only. `POST`, `PATCH`, and `DELETE` under `/api/audit-logs` are not provided; the mounted read-only router returns `404`.

## Health

### `GET /`

Text response: `OrderProof API is running`.

### `GET /api/health`

Returns API health and Mongoose connection state.

## Authentication and common status codes

- `400`: validation or bad request
- `401`: missing/invalid authentication
- `403`: authenticated but insufficient role/access
- `404`: resource not found or inaccessible
- `409`: conflict (duplicates, decisions already made, stale revision, etc.)
- `500`: unexpected server error

Bearer tokens are stateless. Logout records activity but does not revoke an already-issued token.
