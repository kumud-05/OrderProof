# OrderProof – Project Architecture

## 1. Project Overview

OrderProof is a MERN stack-based order change tracking and approval management system designed for small businesses.

It helps businesses maintain order specifications, quotations, revisions, customer approvals and activity history.

## 2. Technology Stack

- Frontend: React.js, Vite, Bootstrap
- Backend: Node.js, Express.js
- Database: MongoDB Atlas
- ODM: Mongoose
- Authentication: JWT and bcryptjs
- API communication: Axios
- Version Control: Git and GitHub
- AI Development Tools: Code0 and GitHub Copilot

## 3. User Roles

1. Admin
2. Staff
3. Customer

## 4. Main Modules

1. User Authentication and Management
2. Order Management
3. Order Revision Management
4. Customer Approval Management
5. Audit History

## 5. Database Collections

- users
- orders
- revisions
- auditlogs

## 6. Main Workflow

1. User logs into the application.
2. Staff creates a customer order.
3. Order specifications are stored.
4. Staff creates a revision when requirements change.
5. Customer reviews the revision.
6. Customer approves or rejects the revision.
7. The system maintains all historical revisions.
8. Important activities are stored in the audit history.

## 7. Core Engineering Features

- JWT-based authentication with role-based API authorization.
- Role-based authorization.
- Version-controlled order specifications.
- Customer approval workflow.
- Historical revision preservation.
- Audit trail for important activities.
- Input validation and secure API handling.

## 8. Authentication

The API exposes these authentication endpoints:

- `POST /api/auth/register` creates a Customer account. Public registration never accepts or assigns a privileged role.
- `POST /api/auth/login` verifies email and password and returns a short-lived bearer token.
- `GET /api/auth/me` returns the current account and requires a valid bearer token.
- `GET /api/auth/users` returns safe user profile fields to Admin users only.
- `POST /api/auth/staff` creates a Staff account and is restricted to Admin users.

The first Admin is provisioned by running `node src/scripts/createInitialAdmin.js` from the `server` directory with the one-time `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD` values configured in the environment. The script refuses to create another Admin after one exists.

The backend requires `MONGO_URI` and a `JWT_SECRET` of at least 32 characters. `JWT_EXPIRES_IN` optionally controls token lifetime and defaults to `1h`. The frontend API base URL is controlled by `VITE_API_URL`. Example variable names are provided in the client and server `.env.example` files; do not commit real credentials.

The frontend keeps its bearer token in session storage, verifies it with `/api/auth/me` when the app loads, and removes it on logout. `POST /api/auth/logout` records an authenticated sign-out action; tokens are stateless and cannot be revoked by logout, so a copied token remains valid until its expiry.

## 9. Order management

- `POST /api/orders` creates an order for Admin and Staff.
- `GET /api/orders` lists paginated orders with search, status and archive filters.
- `GET /api/orders/customers` returns Customer accounts for Admin and Staff order forms.
- `GET /api/orders/:orderId` returns an accessible order.
- `PATCH /api/orders/:orderId` updates order business fields.
- `PATCH /api/orders/:orderId/status` changes an order status.
- `PATCH /api/orders/:orderId/archive` archives or restores an order and is Admin-only.

Customer records are order-owned, Staff are restricted to orders they created, and Admin can oversee all orders. Customers cannot create or edit orders or change status. Customer, Staff and Admin selections are always checked on the server.

Every order has a unique `orderNumber`, references to `customer` and `createdBy`, timestamps, and `Draft`, `Open`, `In Progress`, `Completed` or `Cancelled` status. `isArchived` is false by default and `archivedAt` is set only during archive. Archived orders are excluded from normal lists and remain available only to Admin.

## 10. Order revisions

- `POST /api/orders/:orderId/revisions` proposes new specifications for Admin or Staff.
- `GET /api/orders/:orderId/revisions` returns paginated revision history, newest first.
- `GET /api/orders/:orderId/revisions/:revisionId` returns a revision snapshot.
- `GET /api/orders/:orderId/revisions/:revisionId/compare` returns the previous and proposed specifications plus the changed fields.

Each revision has a unique sequential `versionNumber` within its order, the specification snapshots, a change summary, its proposer, approval status, and timestamps. Creating a proposal increments an order-specific version counter and inserts the revision in one MongoDB transaction. The proposal does not change `Order.specifications`. Snapshot fields are immutable and no revision update/delete APIs exist. Access to revision history is constrained by the same order ownership rules as order details.

## 11. Customer revision approvals

- `GET /api/approvals/pending` lists pending revisions for the authenticated Customer.
- `GET /api/approvals/:revisionId` returns a revision only when it belongs to an order assigned to the authenticated Customer.
- `PATCH /api/approvals/:revisionId/approve` approves a pending revision.
- `PATCH /api/approvals/:revisionId/reject` rejects a pending revision and requires a reason.

Approval state is `PENDING`, `APPROVED`, or `REJECTED`. A decision records `reviewedBy`, `reviewedAt`, and (for rejection) `rejectionReason`. A MongoDB transaction conditionally changes only pending revisions and, on approval, applies the proposed specifications to the order in the same commit. Rejection never changes the order. A proposal whose previous specification snapshot no longer matches the current order returns a conflict and stays pending; a new proposal must be submitted. Customers can decide only revisions attached to their own orders; Staff/Admin cannot decide for a Customer.

## 12. Audit history

The server writes controlled activity records for Customer registration, successful login/logout, Staff role assignment, order creation/updates/status/archive/restore, revision proposals, and customer approval/rejection. The initial Admin bootstrap is also recorded as a role assignment. The existing account API has no general role-edit endpoint; role assignment during Staff provisioning is the role-management event.

Audit records contain an actor, action, entity type and ID, a short server-generated description, timestamp, and a small metadata allowlist (order ID, revision version, and status transition). Passwords, password hashes, bearer tokens, secrets, request bodies, and unnecessary personal data are not included. Failed authentication and failed business operations do not produce success events. Revision creation and customer decisions write the audit event in the same MongoDB transaction as their business operation. Other events are written after the business mutation succeeds; if that audit write fails, the business change may already have committed even though the request reports an error.

- `GET /api/audit-logs` returns paginated audit history and supports `page`, `limit`, `actor`, `action`, `entityType`, `from`, and `to` filters.
- `GET /api/orders/:orderId/audit-logs` returns paginated events attached to an accessible order and supports the same filters.

Admin can view all events. Staff can view their own actor events and activity for orders they created. Customers can view their own actor events and activity for their own orders. Audit endpoints are authenticated and read-only; there are no audit edit or delete APIs. These records are server-controlled application records, not cryptographically tamper-proof or legally immutable.