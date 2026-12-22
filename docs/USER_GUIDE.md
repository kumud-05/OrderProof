# OrderProof User Guide

## Getting started

1. Open the deployed or locally started frontend.
2. Public users can register a Customer account.
3. Sign in with a registered account or an account provisioned for that role.
4. The application routes users to a role-specific dashboard.

The initial Admin is not created by public registration. Configure and run the server's one-time initial-Admin script if no Admin exists.

## Public and account actions

### Register

Public registration creates a Customer account. Requests for another role are not honored by public registration.

### Log in

Enter email and password. A successful login opens the role-specific dashboard. Logout records an audit event; existing stateless JWTs remain valid until expiry.

## Admin guide

### Dashboard

Use the Admin dashboard to view the available order/activity summary and navigate to orders, users, and audit logs.

### Users

- List application users and their roles.
- Provision Staff accounts.
- Public registration remains limited to Customer accounts.

### Orders

- View all orders subject to list filters.
- Create orders and assign a Customer.
- Edit eligible order fields.
- Change order status.
- Archive or restore orders.
- Delete supported orders through the soft-delete action and restore deleted orders where the interface provides it.
- Open order details, revision history, and audit logs.

### Revisions

Admin can propose specification revisions for accessible orders and view revision history/comparisons.

### Audit logs

Admin can filter and review application-wide audit history.

## Staff guide

### Dashboard

Use Staff navigation for orders and dashboard information.

### Orders

- Create orders for available Customer accounts.
- View and manage orders created by the signed-in Staff user.
- Edit accessible order fields.
- Change accessible order status.
- Create accessible orders.
- Soft-delete eligible own orders according to backend restrictions.

Staff cannot access another Staff member's order unless the server's implemented access rules permit it.

### Revisions

Staff can propose specification revisions for accessible orders and review revision history/comparison.

Staff cannot approve or reject revisions as a substitute for the Customer.

## Customer guide

### Dashboard

View the Customer dashboard and navigate to assigned orders and approvals.

### Orders

View assigned orders and order details. Customers cannot create or edit orders or change order status through Customer routes.

### Approvals

1. Open **Approvals**.
2. Review pending revisions for orders assigned to the signed-in Customer.
3. Open a revision and compare proposed specifications with the current/previous specifications.
4. Approve to apply the proposal or reject it and provide a reason.
5. Refresh or navigate to order details/revisions to review the resulting state.

A stale proposal may be rejected by the system if the proposal's previous specifications no longer match the current order. Submit or wait for a new proposal where required.

## Search and filters

Order and audit pages may provide filters supported by the backend, such as:

- order text search/status/archive/deleted filters
- audit action, actor, entity type, and date range filters

The exact controls available in the interface may depend on the current page and role.

## Troubleshooting

### Login fails

- Confirm the email and password.
- Confirm the account exists and was provisioned successfully.
- Confirm the backend is running and `VITE_API_URL` points to it.

### “Unauthorized” or unexpected redirect

- The account role may not have permission.
- The browser session may have expired or the token may be invalid.
- Sign in again.

### Order or revision is not visible

- Customer: confirm the order is assigned to the account.
- Staff: confirm the order was created by the account.
- Admin: check archived/deleted filters and account permissions.

### Approval cannot be submitted

- The revision may no longer be pending.
- It may belong to another Customer.
- It may be stale because specifications changed since the proposal.
- A rejection reason may be required.

### Backend cannot start

- Confirm MongoDB is reachable.
- Confirm `MONGO_URI` is valid.
- Confirm `JWT_SECRET` is configured and at least 32 characters.
- Confirm the port and CORS origin are not conflicting with the frontend.
