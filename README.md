# 🏦 Banking Transaction System

A backend-focused banking transaction system built with **Node.js, Express.js, and MongoDB**. The project explores account management, JWT authentication, ledger-based accounting, and reliable money transfers using MongoDB transactions.

The main goal of this project was to understand how financial operations can be handled at the backend while maintaining data consistency and transaction integrity.

## 🔗 Project Links

- **Live API:** https://banking-system-lq9p.onrender.com/
- **GitHub Repository:** https://github.com/sahilaayre43/Banking-System

## 🚀 Features

### 1. Authentication & Authorization
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- HTTP-only authentication cookies.
- Protected routes using custom authentication middleware.
- Token blacklisting during logout.
- Separate authorization middleware for system users.

### 2. Account Management
- Create bank accounts for authenticated users.
- Retrieve accounts associated with the logged-in user.
- Check account balances.
- Account status management through account model states (`ACTIVE`, `INACTIVE`, `FROZEN`).

### 3. Ledger-Based Accounting

Instead of directly storing and modifying account balances, the system calculates balances using ledger entries.

Each ledger entry represents either:
- **CREDIT:** Adds funds to an account.
- **DEBIT:** Deducts funds from an account.

**Balance Calculation:**

```text
Balance = Total Credits - Total Debits
```

Ledger entries use immutable fields, with middleware to prevent modification and deletion through supported Mongoose query operations.

### 4. Money Transfers
- Transfer funds between accounts.
- Validate account ownership and account status.
- Check available balance before processing transfers.
- Create corresponding debit and credit ledger entries.
- Track transaction status (`PENDING`, `COMPLETED`, `FAILED`, `REVERSED`).

### 5. MongoDB Transactions

Money transfers use MongoDB sessions and `withTransaction()` to group related database operations.

The transaction includes:
1. Validating and locking the sender account through a version update.
2. Verifying the destination account.
3. Checking the sender's available balance.
4. Creating a transaction record.
5. Creating debit and credit ledger entries.
6. Updating the transaction status.

This helps ensure that the related database operations succeed or roll back together.

### 6. Idempotency

Every transaction requires a unique `idempotencyKey`.

A unique database index prevents the same key from being used to create another transaction. This helps prevent duplicate processing when a client retries a request.

### 7. Email Notifications
Integrated Nodemailer with Gmail OAuth2 to send:
- Registration confirmation emails.
- Transaction notifications to senders.
- Transaction received notifications to recipients.

Email notifications are handled separately from the main transaction response.

---

## 🛠 Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| MongoDB | NoSQL database |
| Mongoose | ODM and database operations |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Nodemailer | Email notifications |
| Cookie Parser | Cookie handling |
| dotenv | Environment configuration |
| Postman | API testing |
| MongoDB Atlas | Cloud database |

---

## 📁 Project Structure

```text
Banking-System/
│
├── src/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   ├── account.controller.js
│   │   ├── auth.controller.js
│   │   └── transaction.controller.js
│   │
│   ├── middleware/
│   │   └── auth.middleware.js
│   │
│   ├── models/
│   │   ├── account.js
│   │   ├── blackList.js
│   │   ├── ledger.js
│   │   ├── transaction.js
│   │   └── user.js
│   │
│   ├── routes/
│   │   ├── account.route.js
│   │   ├── auth.route.js
│   │   └── transaction.route.js
│   │
│   ├── services/
│   │   └── email.service.js
│   │
│   └── app.js
│
├── server.js
├── package.json
├── package-lock.json
└── .gitignore
```

### Architecture Overview

The application follows a modular structure:

- **Routes:** Define API endpoints and connect them to controllers.
- **Controllers:** Handle incoming requests, validation, and business logic.
- **Models:** Define MongoDB schemas and database-level constraints.
- **Middleware:** Handle authentication and authorization.
- **Services:** Handle reusable operations such as email notifications.
- **Config:** Manage database connectivity.

---

## 📡 API Endpoints

Base URL:

```text
https://banking-system-lq9p.onrender.com
```

### Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Register a new user | Public |
| POST | `/api/auth/login` | Login user | Public |
| POST | `/api/auth/logout` | Logout user | Public |

**Register Request:**

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Login Request:**

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

### Accounts

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/accounts/` | Create an account | Protected |
| GET | `/api/accounts/` | Get user's accounts | Protected |
| GET | `/api/accounts/balance/:accountId` | Get account balance | Protected |

Account creation does not require a request body. The account is associated with the authenticated user.

### Transactions

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/transactions/` | Transfer funds between accounts | Protected |
| POST | `/api/transactions/system/initial-funds` | Initialize funds through a system account | System User |

**Money Transfer Request:**

```json
{
  "fromAccount": "SENDER_ACCOUNT_ID",
  "toAccount": "RECIPIENT_ACCOUNT_ID",
  "amount": 500,
  "idempotencyKey": "unique-transfer-key-001"
}
```

**Initial Funds Request:**

```json
{
  "toAccount": "RECIPIENT_ACCOUNT_ID",
  "amount": 2000,
  "idempotencyKey": "initial-funds-key-001"
}
```

> Protected endpoints accept authentication through the HTTP-only cookie or an `Authorization: Bearer <token>` header. The initial-funds endpoint requires a system-user account.

---

## ⚙️ Installation & Setup

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account or a MongoDB deployment supporting transactions

### 1. Clone the repository

```bash
git clone https://github.com/sahilaayre43/Banking-System.git

cd Banking-System
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root.

```env
PORT=3000

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret

EMAIL_USER=your_email_address

CLIENT_ID=your_google_oauth_client_id

CLIENT_SECRET=your_google_oauth_client_secret

REFRESH_TOKEN=your_google_oauth_refresh_token
```

Never commit your `.env` file or expose credentials in your repository.

### 4. Start the development server

```bash
npm run dev
```

### 5. Start the production server

```bash
npm start
```

The server will run on:

```text
http://localhost:3000
```

**Note:** MongoDB transactions require a replica set or sharded cluster. MongoDB Atlas supports this requirement. A standalone MongoDB server is not sufficient for this implementation.

---

## 🧪 API Testing

The APIs were tested using Postman.

Suggested testing workflow:

1. Register and log in as two separate users.
2. Create an account for each user.
3. Initialize funds using an authorized system-user account.
4. Retrieve the initial account balances.
5. Transfer funds between the two accounts.
6. Verify the updated balances.
7. Test insufficient-balance and duplicate-idempotency-key scenarios.

---

## 📚 Key Learning Outcomes

Building this project helped me gain practical experience with:

- Designing modular backend architecture.
- Implementing authentication and authorization using JWT.
- Understanding database relationships using Mongoose.
- Working with MongoDB sessions and transactions.
- Implementing ledger-based accounting.
- Understanding idempotency in financial operations.
- Managing asynchronous operations and email notifications.
- Testing REST APIs using Postman.

---

## ⚠️ Disclaimer

This project is an educational backend application developed to explore banking transaction concepts.

It is not a production banking platform and should not be used to process real financial transactions.

---

## 👨‍💻 Author

**Sahil Aayre**

- GitHub: https://github.com/sahilaayre43

If you find this project interesting, feel free to explore the repository and share your feedback.