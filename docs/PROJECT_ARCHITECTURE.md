# OrderProof Project Architecture

## Overview

OrderProof is a MERN-style client-server application for order management and specification-change approval. The React client calls an Express REST API. The API uses Mongoose to persist users, orders, revisions, and audit logs in MongoDB.

## System diagram

```mermaid
flowchart LR
    U[Browser user] --> F[React/Vite frontend]
    F -->|Axios REST/JSON| A[Express API]
    A -->|JWT authentication| M[Authorization middleware]
    M --> C[Controllers]
    C --> V[Zod validators]
    C --> DB[(MongoDB via Mongoose)]
    C --> AU[Audit service]
    AU --> DB
```

## Frontend

The frontend is under `client/`.

- `src/routes/AppRoutes.jsx` defines public, Admin, Staff, and Customer routes.
- `src/layouts/` provides role layouts and the shared dashboard shell.
- `src/pages/` contains dashboards, authentication, order, approval, users, and audit pages.
- `src/components/` contains reusable order, revision, audit, navigation, and UI components.
- `src/context/AuthContext.jsx` and `src/hooks/useAuth.js` manage authenticated state.
- `src/services/api.js` configures Axios and adds bearer-token authorization.
- `src/utils/auth.js` contains shared authentication/navigation helpers.

The frontend stores the bearer token in session storage and calls `/api/auth/me` to verify the session. Routes are guarded by role and redirect unauthorized users through protected route logic.

## Backend

The backend is under `server/src/`.

- `config/db.js` connects Mongoose to MongoDB.
- `routes/` mounts authentication, order/revision, approval, and audit endpoints.
- `middleware/` implements authentication, role authorization, request validation, and error handling.
- `controllers/` implements API business operations.
- `validators/` defines Zod request schemas.
- `models/` defines Mongoose schemas and indexes.
- `services/auditService.js` centralizes controlled audit-log writes.
- `utils/jwt.js` handles JWT configuration.
- `scripts/createInitialAdmin.js` provisions the first Admin interactively through environment variables.

`app.js` applies Helmet, CORS, JSON parsing, and request logging. `server.js` validates JWT configuration, connects to MongoDB, and starts the HTTP server.

## Database

MongoDB collections used by the models are:

- `users`
- `orders`
- `revisions`
- `auditlogs`

Core relationships:

- `Order.customer` references `User`.
- `Order.createdBy` references `User`.
- `Revision.order` references `Order`.
- `Revision.createdBy` references `User`.
- `Revision.reviewedBy` references `User` where applicable.
- `AuditLog.actor` references `User`; `entityId` identifies the referenced entity.

See [DATABASE_DESIGN.md](DATABASE_DESIGN.md).

## Modules

### Authentication and users

Public registration creates a Customer only. Login issues a JWT. Admin can list users and provision Staff. The initial Admin is provisioned by the setup script.

### Orders

Admin and Staff can create orders and manage order fields. Staff are normally restricted to orders they created. Customers can access only their assigned orders. Admin can oversee all orders and use archive/restore operations.

### Specifications and revisions

Admin and Staff can propose specification changes. Revisions preserve previous and proposed snapshots, a change summary, sequential versions, and an immutable creation snapshot. A proposal does not directly alter the current order specifications.

### Customer approvals

Customers list pending revisions belonging to their assigned orders. They can approve or reject eligible revisions. Approval applies proposed specifications to the order in the same transaction. Rejection records a reason and does not change order specifications.

### Audit history

Authorized users can read audit records. Admin can view all records; Staff and Customer visibility is constrained by actor and order ownership rules. Audit routes are read-only.

## Roles and access

| Capability | Admin | Staff | Customer |
|---|---:|---:|---:|
| Register publicly | - | - | Yes |
| View all orders | Yes | Only created orders | Only assigned orders |
| Create/update orders | Yes | Yes | No |
| Change order status | Yes | Yes | No |
| Archive/restore | Yes | No | No |
| Delete/restore deleted orders | Admin delete/restore routes | Delete own eligible orders | No |
| Propose revisions | Yes | Yes | No |
| Decide revisions | No | No | Yes, for own assigned orders |
| Provision/list users | Yes | No | No |
| Audit history | All | Own and created-order activity | Own and assigned-order activity |

## Main workflows

```mermaid
sequenceDiagram
    participant S as Staff/Admin
    participant API as Express API
    participant DB as MongoDB
    participant C as Customer
    S->>API: Create/update order
    API->>DB: Persist order
    S->>API: Propose revision
    API->>DB: Persist revision snapshot
    C->>API: List/view pending revision
    C->>API: Approve or reject
    API->>DB: Transactionally decide and, if approved, update order
```

## Deployment/runtime considerations

- Use a MongoDB deployment accessible to the backend.
- Serve the frontend separately or configure hosting/reverse proxy routing appropriately.
- Set `CLIENT_URL` to the deployed frontend origin for CORS.
- Set `VITE_API_URL` to the deployed API `/api` base.
- Configure `JWT_SECRET` and MongoDB credentials securely.
- Run `npm run build` for the frontend production assets.

## Known operational notes

- Logout records an audit event but JWTs are stateless and cannot be revoked by logout.
- Audit writes are not all equally transactional with their source mutation; see [TESTING_REPORT.md](TESTING_REPORT.md) and source for caveats.
- The API contains soft-delete and restore routes in addition to archive routes; frontend controls expose these according to role/route props.
