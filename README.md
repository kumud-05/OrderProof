# OrderProof

OrderProof is a role-based order management and specification approval application. It allows Admin, Staff, and Customer users to manage orders, propose specification revisions, review approval decisions, and inspect audit activity.

## Features

- Public Customer registration and JWT login
- Role-based navigation and API authorization
- Admin, Staff, and Customer dashboards
- Order creation, editing, status changes, archive/restore, soft deletion, and restoration
- Customer assignment and role-restricted order access
- Specification proposal, version history, and snapshot comparison
- Customer approval/rejection workflow
- Filterable audit history
- MongoDB persistence through Mongoose

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 19, React Router 7, Vite 8, Bootstrap 5, Axios, Lucide React |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose 9 |
| Authentication | JWT, bcryptjs |
| Validation | Zod |
| Testing | Node.js built-in test runner |

## Repository structure

```text
OrderProof/
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── routes/
│       ├── services/
│       └── utils/
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   └── test/
└── docs/
    └── img/
```

## Prerequisites

- Node.js and npm
- MongoDB or MongoDB Atlas
- A configured JWT secret

## Installation

Install dependencies separately in both applications:

```bash
cd server
npm install

cd ../client
npm install
```

## Environment variables

### Server (`server/.env`)

Copy `server/.env.example` and configure:

| Variable | Purpose |
|---|---|
| `PORT` | API port; defaults to `5000` in `src/server.js` |
| `CLIENT_URL` | Allowed frontend CORS origin; defaults to `http://localhost:5173` |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign JWTs; must be at least 32 characters |
| `JWT_EXPIRES_IN` | Optional JWT lifetime; defaults to `1h` |
| `INITIAL_ADMIN_*` | One-time values used only by the initial Admin provisioning script |

### Frontend (`client/.env`)

Copy `client/.env.example`:

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL, such as `http://localhost:5000/api` |

Do not commit real `.env` files or credentials.

## Database configuration

Set `MONGO_URI` to a MongoDB database connection string, then start the server. Mongoose connects using `server/src/config/db.js`. The application uses `users`, `orders`, `revisions`, and `auditlogs` collections (MongoDB pluralization is Mongoose default behavior).

The initial Admin is not created by normal application startup. After configuring an environment, run from `server/`:

```bash
node src/scripts/createInitialAdmin.js
```

The script requires `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD`.

## Development commands

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend:

```bash
cd client
npm run dev
```

Frontend build, preview, and lint:

```bash
cd client
npm run build
npm run preview
npm run lint
```

Backend tests:

```bash
cd server
npm test
```

## Documentation

- [Project architecture](docs/PROJECT_ARCHITECTURE.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [User guide](docs/USER_GUIDE.md)
- [Testing report](docs/TESTING_REPORT.md)
- [AI activity log](docs/AI_ACTIVITY_LOG.md)

## Screenshots

![OrderProof Login Page](docs/img/login.png)

![Admin Dashboard](docs/img/admin-dashboard.png)

![Staff Dashboard](docs/img/staff-dashboard.png)

![Customer Dashboard](docs/img/customer-dashboard.png)

![Order Details](docs/img/order-details.png)

![Customer Approval Workflow](docs/img/approval-workflow.png)
