# OrderProof Testing Report

## Verification performed

The following commands were executed in the project workspace:

```text
cd server
npm test

cd ../client
npm run lint
npm run build
```

This report only records observed results.

## Backend test result

Command: `npm test` from `server/`.

- Result: 44 passed, 0 failed
- Suites: 0 (Node's output reported tests rather than suite summary)
- Duration reported: 35.3822499 seconds
- Runner: Node.js built-in `node --test`

## Backend test cases

The five test files and their cases are listed below.

### Approvals

| Test | Expected | Actual | Status |
|---|---|---|---|
| Pending list includes only pending revisions belonging to signed-in Customer | List is Customer/order restricted | Passed | PASS |
| Assigned Customer can retrieve own revision; another Customer cannot | Foreign revisions are denied | Passed | PASS |
| Approval atomically records reviewer/time and applies specifications | Approval and order update commit together | Passed | PASS |
| Rejection requires reason and leaves specifications unchanged | Rejection is validated and order remains unchanged | Passed | PASS |
| Staff cannot decide revision | Staff decision denied | Passed | PASS |
| Customer cannot decide another Customer's revision | Foreign decision denied | Passed | PASS |
| Decided revision cannot be decided again | Repeat decision denied | Passed | PASS |
| Concurrent approve/reject results in one decision | Exactly one decision wins | Passed | PASS |
| Stale proposal is refused | Stale proposal remains undecided | Passed | PASS |

### Audit

| Test | Expected | Actual | Status |
|---|---|---|---|
| Admin receives filterable paginated audit history | Admin receives filtered/paginated records | Passed | PASS |
| Customers see only own activity and assigned-order events | Visibility constrained | Passed | PASS |
| Staff see own activity and created-order events | Visibility constrained | Passed | PASS |
| Order activity limited to authorized order users | Unauthorized order activity denied | Passed | PASS |
| Audit API rejects invalid filters and is read-only | Invalid filters rejected; no mutation route | Passed | PASS |
| Audit service filters metadata and rejects unknown actions | Unsafe metadata removed; unknown action rejected | Passed | PASS |

### Authentication

| Test | Expected | Actual | Status |
|---|---|---|---|
| Public registration creates Customer even if request asks for Admin | Public caller cannot privilege-escalate | Passed | PASS |
| Registration validates fields/password strength | Invalid input rejected | Passed | PASS |
| Duplicate registration returns safe conflict | Duplicate email conflict returned safely | Passed | PASS |
| Login accepts valid credentials and hides password hash | Login succeeds; hash not exposed | Passed | PASS |
| Unknown user/incorrect password rejected consistently | Generic authentication failure | Passed | PASS |
| Identity endpoint requires token and returns signed-in user | Missing/invalid auth rejected; valid auth succeeds | Passed | PASS |
| Invalid bearer token rejected and no login audit event | Token rejected; no login event | Passed | PASS |
| Expired tokens rejected | Expired token denied | Passed | PASS |
| Only Admin can provision Staff | Admin-only provisioning enforced | Passed | PASS |
| Staff creation also requires valid token | Missing token denied | Passed | PASS |
| Only Admin can list users; password hashes omitted | Admin-only list; safe fields | Passed | PASS |
| Authenticated logout recorded without claiming revocation | Logout event recorded; revocation not claimed | Passed | PASS |

### Orders

| Test | Expected | Actual | Status |
|---|---|---|---|
| Create schema validates quote, quantity, deadline | Invalid schema input rejected | Passed | PASS |
| Update schema rejects empty updates | Empty update rejected | Passed | PASS |
| Staff can create/list order for Customer | Staff creation/listing succeeds | Passed | PASS |
| Customers see only own orders | Customer visibility constrained | Passed | PASS |
| Customer cannot retrieve another Customer's order | Foreign order denied | Passed | PASS |
| Non-Admins cannot retrieve/update/change status of archived orders | Archived order restrictions enforced | Passed | PASS |
| Listing supports literal search/status/pagination | Filters and pagination succeed | Passed | PASS |
| Staff cannot update/access another Staff member's order | Foreign Staff order denied | Passed | PASS |
| Admin can oversee/update status for all orders | Admin access succeeds | Passed | PASS |
| Only Admin can archive and restore | Admin-only operation enforced | Passed | PASS |

### Revisions

| Test | Expected | Actual | Status |
|---|---|---|---|
| Proposals increment versions and preserve immutable snapshots | Sequential versions/snapshots preserved | Passed | PASS |
| Concurrent proposals receive distinct sequential versions | No duplicate sequence observed | Passed | PASS |
| History newest-first and details accessible | Ordering/detail behavior succeeds | Passed | PASS |
| Comparison identifies changed fields | Comparison output correct | Passed | PASS |
| Customers see own revisions and cannot create | Visibility/create authorization enforced | Passed | PASS |
| Users cannot substitute another order/foreign order ID | Access substitution denied | Passed | PASS |
| Invalid proposal data rejected | Invalid proposal denied | Passed | PASS |

## Frontend validation

### ESLint

Command: `npm run lint` from `client/`.

- Result: exit 0
- ESLint reported no errors or warnings in the command output.

### Production build

Command: `npm run build` from `client/`.

- Result: successful
- Vite transformed 2,339 modules and emitted build assets.
- This run successfully generated `client/dist/`.

No frontend unit or end-to-end test script is currently defined in `client/package.json`; lint and production build were the available automated frontend checks.

## Backend startup/static checks

Backend JavaScript syntax checks were performed in prior workspace verification and server test execution succeeds, but the testing report's source of truth for this step is `npm test`. A live MongoDB-backed server startup was not performed as part of this documentation run.

## Coverage and limitations

- The automated suite is primarily Node.js API/controller/model behavior tests.
- No frontend unit-test or browser E2E suite is recorded in the repository.
- No live external MongoDB integration/startup smoke test was recorded for this documentation run.
- No credentialed deployment test was performed.
- Test pass status is based on the executed `npm test` run: 44 pass, 0 fail.
