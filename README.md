# OrderProof

### Order Management and Specification Approval System

OrderProof is a web-based order management application designed to simplify order tracking, specification management, and customer approval workflows. It provides a centralized platform where administrators, staff members, and customers can manage orders and track specification changes.

The application follows role-based access control so that each user can access functionality according to their assigned role. It also supports specification revision tracking, allowing customers to review proposed changes before they are approved.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Features and Functionality](#2-features-and-functionality)
3. [Technologies Used](#3-technologies-used)
4. [Application Architecture](#4-application-architecture)
5. [Screenshots and Demonstration](#5-screenshots-and-demonstration)
6. [Setup and Installation](#6-setup-and-installation)
7. [Running the Application](#7-running-the-application)
8. [AI Development Experience – Code0](#8-ai-development-experience--code0)
9. [Specific Tasks Performed Using Code0](#9-specific-tasks-performed-using-code0)

---

## 1. Project Overview

OrderProof aims to improve communication and transparency between staff members and customers during the order management process.

The application provides different dashboards for different user roles:

- **Admin:** Manages and oversees application activities and orders.
- **Staff:** Handles order-related activities and specification-change proposals.
- **Customer:** Views their orders and reviews proposed specification changes.

The system maintains order information and revision history to make changes easier to track and review.

## 2. Features and Functionality

### Authentication and User Management
- User login and authentication.
- Role-based access control.
- Different dashboards for Admin, Staff, and Customer.
- Display of authenticated user information.
- Logout functionality.

### Order Management
- Create and manage orders.
- View order details.
- Track order status and deadlines.
- Manage order specifications.
- Role-based order access and actions.

### Specification Management
- View existing order specifications.
- Propose specification changes.
- Enter specification details using a key-value format.
- Maintain separate proposed and approved specifications.
- Track specification versions and revision history.

### Customer Approval Workflow
- Customers can review proposed specification changes.
- Compare existing specifications with proposed changes.
- Approve or reject proposals.
- Maintain records of specification decisions.

### Order Tracking and Audit
- Track order information and status.
- Maintain revision history.
- Record important order activities through audit logs.
- Support authorized order deletion and restoration, where implemented.

---

## 3. Technologies Used

| Category | Technology |
|---|---|
| Frontend | React.js |
| Frontend Styling | CSS |
| Backend | Node.js |
| Backend Framework | Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JSON Web Token (JWT) |
| Password Security | bcryptjs |
| API Communication | REST APIs |
| Development Environment | Visual Studio Code |
| AI Development Tool | Code0 |

---

## 4. Application Architecture

OrderProof follows a client-server architecture.

### Architecture Overview

1. The React frontend provides the user interface and dashboards.
2. Users interact with the application through the frontend.
3. The frontend communicates with the Express backend through REST APIs.
4. The backend handles authentication, business logic, and authorization.
5. Mongoose communicates with MongoDB to store and retrieve application data.
6. JWT-based authentication helps identify authenticated users and control access.

### Architecture Diagram

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[Express.js REST API]
    C --> D[Authentication and Authorization]
    D --> E[Business Logic]
    E --> F[Mongoose]
    F --> G[(MongoDB Database)]

    E --> H[Order Management]
    E --> I[Specification Revision]
    E --> J[Approval Workflow]
    E --> K[Audit Logging]
```

### Main Application Components

- **Frontend:** Displays dashboards, order information, forms, and revision interfaces.
- **Backend:** Handles API requests, authentication, authorization, and application logic.
- **Database:** Stores user, order, revision, and audit-related information according to the implemented models.

---

## 5. Screenshots and Demonstration

The following screenshots demonstrate the main interfaces and functionality of OrderProof.

### 5.1 Login Page

![OrderProof Login Page](docs/img/login.png)

### 5.2 Admin Dashboard

![Admin Dashboard](docs/img/admin-dashboard.png)

### 5.3 Staff Dashboard

![Staff Dashboard](docs/img/staff-dashboard.png)

### 5.4 Customer Dashboard

![Customer Dashboard](docs/img/customer-dashboard.png)

### 5.5 Order Details

![Order Details](docs/img/order-details.png)

### 5.6 Specification Management

![Specification Management](docs/screenshots/specification-management.png)

### 5.7 Customer Approval Workflow

![Customer Approval Workflow](docs/img/approval-workflow.png)

---

## 6. Setup and Installation

### Prerequisites

Install the following software before running the project:

- Node.js and npm
- MongoDB or a MongoDB Atlas account
- Git
- Visual Studio Code (recommended)

### Step 1: Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

Navigate to the project directory:

```bash
cd OrderProof
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Configure Backend Environment Variables

Create a `.env` file inside the `server` directory.

Example configuration:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
```

Add any other environment variables required by the actual backend configuration.

**Important:** Never upload your actual `.env` file or private credentials to GitHub.

### Step 4: Install Frontend Dependencies

Open another terminal:

```bash
cd OrderProof/client
npm install
```

Configure any frontend environment variables required by the project.

---

## 7. Running the Application

The frontend and backend should be started in separate terminals.

### Start Backend

```bash
cd OrderProof/server
npm run dev
```

### Start Frontend

```bash
cd OrderProof/client
npm run dev
```

After starting the frontend, open the local URL displayed in the terminal.

Example:

```text
http://localhost:5173
```

The backend URL and port depend on the project's configuration.

Log in using an account created through the application's supported registration or administrator setup process.

---

## 8. AI Development Experience – Code0

Code0 was used as an AI-assisted development tool during the development of OrderProof.

It helped support the development process by assisting with understanding the existing codebase, analyzing application requirements, planning improvements, and working on implementation-related tasks.

Code0 was used as a development assistant rather than a replacement for understanding and reviewing the code.

During development, AI-generated suggestions and code were reviewed and adjusted according to the existing project architecture and requirements.

The experience helped improve familiarity with AI-assisted software development, debugging, code organization, and iterative application improvement.

---

## 9. Specific Tasks Performed Using Code0

The following are examples of development activities involving Code0. Keep only the tasks that accurately reflect your actual work.

### 1. Project Architecture Analysis

- Used Code0 to understand the existing OrderProof project structure.
- Examined the frontend and backend organization.
- Reviewed existing components, API routes, database models, and authentication flow.
- Used the analysis to plan improvements without rebuilding the application.

### 2. Specification Management and Revision Workflow

- Worked on improving the specification-change proposal functionality.
- Planned a more user-friendly way to enter specification details.
- Worked on the proposal and revision workflow.
- Considered how customers should review, approve, or reject proposed changes.

### 3. User Authentication and Role-Based Functionality

- Worked on role-specific application functionality.
- Reviewed how authenticated user information is handled.
- Improved the presentation of user information across dashboards.
- Considered access restrictions for Admin, Staff, and Customer roles.

### 4. Order Management Improvements

- Worked on improving order-related functionality.
- Reviewed order deletion permissions and user confirmation flows.
- Considered maintaining order history and audit records.
- Focused on preserving existing application functionality while introducing improvements.

### 5. User Interface Improvements and Debugging

- Used Code0 to analyze UI-related issues.
- Worked on improving dashboard components and application styling.
- Reviewed component behavior and suggested corrections.
- Focused on making the application more consistent and user-friendly.

---

## Conclusion

OrderProof provides a centralized approach to order management and specification approval. By combining role-based access, order tracking, specification revisions, and customer approval workflows, the application aims to make order-related communication and management more organized and transparent.

The development process also provided practical experience with full-stack web development and AI-assisted development using Code0.

