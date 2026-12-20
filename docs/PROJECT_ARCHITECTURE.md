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

- JWT-based authentication.
- Role-based authorization.
- Version-controlled order specifications.
- Customer approval workflow.
- Historical revision preservation.
- Audit trail for important activities.
- Input validation and secure API handling.