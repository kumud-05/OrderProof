# OrderProof Database Design

## Database overview

OrderProof uses MongoDB through Mongoose. The application defines four Mongoose models:

| Model | MongoDB collection (default) | Purpose |
|---|---|---|
| `User` | `users` | Accounts and roles |
| `Order` | `orders` | Orders and current specifications |
| `Revision` | `revisions` | Specification proposal snapshots and decisions |
| `AuditLog` | `auditlogs` | Application activity records |

The actual collection names follow Mongoose's default pluralization/lowercasing for these model names.

## Relationships

```mermaid
erDiagram
    USER ||--o{ ORDER : customer
    USER ||--o{ ORDER : createdBy
    ORDER ||--o{ REVISION : has
    USER ||--o{ REVISION : createdBy
    USER o|--o{ REVISION : reviewedBy
    USER ||--o{ AUDIT_LOG : actor
    AUDIT_LOG }o--|| ORDER : entityOrMetadata
```

ObjectId references are application-level MongoDB relationships and are not relational foreign-key constraints.

## `users`

Source: `server/src/models/User.js`.

| Field | Type | Constraints/behavior |
|---|---|---|
| `_id` | ObjectId | Mongoose identifier |
| `name` | String | Required, trimmed, 2–80 characters |
| `email` | String | Required, unique, lowercase, trimmed, max 254, email pattern |
| `passwordHash` | String | Required, `select: false`, bcrypt hash |
| `role` | String enum | `Admin`, `Staff`, `Customer`; required, default `Customer` |
| `createdAt` | Date | Timestamp |
| `updatedAt` | Date | Timestamp |

The email field has `unique: true`. Password hashes are removed in JSON transforms and are normally excluded by queries. Authentication queries explicitly select `+passwordHash` when credential verification is required.

## `orders`

Source: `server/src/models/Order.js`.

| Field | Type | Constraints/behavior |
|---|---|---|
| `_id` | ObjectId | Mongoose identifier |
| `orderNumber` | String | Required, unique, trimmed; generated as `OP-` plus an uppercase `_id` suffix when omitted |
| `customer` | ObjectId ref `User` | Required, indexed |
| `createdBy` | ObjectId ref `User` | Required, indexed |
| `title` | String | Required, trimmed, 2–160 characters |
| `description` | String | Trimmed, max 2000, default `""` |
| `specifications` | Mixed | Default `{}` |
| `revisionVersionCounter` | Number | Default 0, minimum 0, `select: false` |
| `quantity` | Number | Required, integer enforced by API schema; model minimum 1 |
| `quotation` | Number | Required, model minimum 0 |
| `deadline` | Date | Required |
| `status` | Enum | `Draft`, `Open`, `In Progress`, `Completed`, `Cancelled`; required/default `Draft`, indexed |
| `isArchived` | Boolean | Default false, indexed |
| `archivedAt` | Date | Default null |
| `deletedAt` | Date | Default null, indexed |
| `deletedBy` | ObjectId ref `User` | Default null |
| `createdAt` | Date | Timestamp |
| `updatedAt` | Date | Timestamp |

Indexes:

- `orderNumber` unique via field option
- `customer` index
- `createdBy` index
- `status` index
- `isArchived` index
- `deletedAt` index
- Text index on `title`, `description`, and `orderNumber`

The text index is declared in the Mongoose schema. Search behavior may depend on MongoDB text-index support/configuration.

## `revisions`

Source: `server/src/models/Revision.js`.

| Field | Type | Constraints/behavior |
|---|---|---|
| `_id` | ObjectId | Mongoose identifier |
| `order` | ObjectId ref `Order` | Required, immutable, indexed |
| `versionNumber` | Number | Required, minimum 1, immutable |
| `previousSpecifications` | Mixed | Required, immutable |
| `newSpecifications` | Mixed | Required, immutable |
| `changeSummary` | String | Required, trimmed, 3–1000, immutable |
| `createdBy` | ObjectId ref `User` | Required, immutable, indexed |
| `status` | Enum | `Pending`, `Approved`, `Rejected`, default `Pending` |
| `approvalStatus` | Enum | `PENDING`, `APPROVED`, `REJECTED`, default `PENDING`, indexed |
| `reviewedBy` | ObjectId ref `User` | Default null |
| `reviewedAt` | Date | Default null |
| `rejectionReason` | String | Trimmed, max 1000, default null |
| `createdAt` | Date | Timestamp |
| `updatedAt` | Date | Timestamp |

The schema indexes `{ order: 1, versionNumber: 1 }` as unique. The application creates revision proposals transactionally and applies sequential version numbers through the order counter/transaction logic.

Both `status` and `approvalStatus` are present. The approval workflow primarily uses `approvalStatus`/PENDING upper-case values; tests and controllers account for legacy/default `status` values in some protected or compatibility checks.

## `auditlogs`

Source: `server/src/models/AuditLog.js`.

| Field | Type | Constraints/behavior |
|---|---|---|
| `_id` | ObjectId | Mongoose identifier |
| `actor` | ObjectId ref `User` | Required, indexed |
| `action` | Enum | Controlled `AUDIT_ACTIONS` list, required, indexed |
| `entityType` | Enum | `User`, `Order`, `Revision`, required, indexed |
| `entityId` | ObjectId | Required, indexed |
| `description` | String | Required, max 240 |
| `metadata` | Mixed | Default `{}` |
| `timestamp` | Date | Created timestamp; updated timestamp disabled |

Indexes:

- `timestamp: -1`
- `{ "metadata.orderId": 1, timestamp: -1 }`
- Individual fields `actor`, `action`, `entityType`, and `entityId` are indexed by field options.

Allowed actions are `USER_REGISTERED`, `USER_LOGIN`, `USER_LOGOUT`, `USER_ROLE_ASSIGNED`, `ORDER_CREATED`, `ORDER_UPDATED`, `ORDER_STATUS_CHANGED`, `ORDER_ARCHIVED`, `ORDER_RESTORED`, `ORDER_DELETED`, `REVISION_CREATED`, `REVISION_APPROVED`, and `REVISION_REJECTED`.

## Referential integrity and operational notes

- Mongoose references do not enforce deletion constraints. Application code performs access checks and soft deletion for orders.
- Revisions are snapshots and are intended to remain immutable; no general revision edit/delete API is mounted.
- Orders support both archive state (`isArchived`) and soft-deletion state (`deletedAt`).
- A revision approval or decision may be transactional where implemented. Audit writes associated with other mutations may not be in the same transaction as the business mutation.
- Environment-specific MongoDB URI and credentials must not be stored in documentation or source control.
