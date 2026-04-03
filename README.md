# Finance Data Processing and Access Control Backend

A backend system for a finance dashboard that provides financial record management, role-based access control, and summary analytics — built with a minimal tech stack.

## Tech Stack

| Component | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Database | SQLite (via `better-sqlite3`) |
| Authentication | JWT (`jsonwebtoken`) |
| Password Hashing | `bcryptjs` |
| Config | `dotenv` |

**Total production dependencies: 5** — intentionally minimal.

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env if needed (defaults work out of the box)
```

### 3. Seed sample data (optional but recommended)

```bash
npm run seed
```

This creates 3 users and 30 sample financial records:

| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | Admin |
| `analyst1` | `analyst123` | Analyst |
| `viewer1` | `viewer123` | Viewer |

### 4. Start the server

```bash
npm run dev
```

Server starts at `http://localhost:3000`. Verify with:

```bash
curl http://localhost:3000/api/health
```

### 5. Run tests

```bash
npm test
```

---

## Project Structure

```
├── src/
│   ├── config/
│   │   └── database.js          # SQLite setup, schema, seed
│   ├── middleware/
│   │   ├── auth.js              # JWT verification
│   │   ├── authorize.js         # Role-based access check
│   │   ├── validate.js          # Input validation (hand-rolled)
│   │   └── errorHandler.js      # Global error handler
│   ├── models/
│   │   ├── User.js              # User data access
│   │   └── Record.js            # Financial record data access + aggregations
│   ├── routes/
│   │   ├── auth.routes.js       # Register, Login
│   │   ├── user.routes.js       # User CRUD (admin only)
│   │   ├── record.routes.js     # Record CRUD + filtering
│   │   └── dashboard.routes.js  # Summary analytics
│   ├── services/
│   │   ├── auth.service.js      # Auth business logic
│   │   ├── user.service.js      # User management logic
│   │   ├── record.service.js    # Record business logic
│   │   └── dashboard.service.js # Analytics logic
│   └── app.js                   # Express app setup
├── tests/
│   └── api.test.js              # Integration tests
├── server.js                    # Entry point
├── seed.js                      # Sample data seeder
└── README.md
```

### Architecture

The codebase follows a **layered architecture** with clear separation of concerns:

```
Routes → Services → Models → Database
           ↑
       Middleware (auth, authorize, validate, errorHandler)
```

- **Routes** handle HTTP concerns (parsing request, sending response)
- **Services** contain business logic and orchestrate operations
- **Models** are the data access layer (SQL queries)
- **Middleware** cross-cuts across routes (auth, RBAC, validation, errors)

---

## API Reference

### Authentication

#### `POST /api/auth/register`
Register a new user. Default role is `viewer`.

**Body:**
```json
{
  "username": "john",
  "email": "john@example.com",
  "password": "secret123"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": { "id": 4, "username": "john", "email": "john@example.com", "role": "viewer", "status": "active" },
    "token": "eyJhbGciOiJI..."
  }
}
```

#### `POST /api/auth/login`
Login with credentials and receive a JWT.

**Body:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response (200):** Same structure as register.

---

### Users (Admin only)

All endpoints require `Authorization: Bearer <token>` with an admin account.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/users` | List all users (paginated: `?page=1&limit=20`) |
| `GET` | `/api/users/:id` | Get user by ID |
| `PUT` | `/api/users/:id` | Update user role/status |
| `DELETE` | `/api/users/:id` | Deactivate user |

**Update body example:**
```json
{ "role": "analyst", "status": "active" }
```

---

### Financial Records

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `POST` | `/api/records` | Admin | Create a record |
| `GET` | `/api/records` | Analyst, Admin | List (filtered, paginated) |
| `GET` | `/api/records/:id` | Analyst, Admin | Get single record |
| `PUT` | `/api/records/:id` | Admin | Update record |
| `DELETE` | `/api/records/:id` | Admin | Soft-delete record |

**Create body:**
```json
{
  "amount": 5000,
  "type": "income",
  "category": "Salary",
  "date": "2025-03-15",
  "description": "March salary"
}
```

**Filter query params:**
```
GET /api/records?type=income&category=Salary&from=2025-01-01&to=2025-12-31&search=march&page=1&limit=10
```

---

### Dashboard

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/api/dashboard/summary` | All | Total income, expenses, net balance |
| `GET` | `/api/dashboard/recent-activity` | All | Last N records (`?limit=10`) |
| `GET` | `/api/dashboard/category-breakdown` | Analyst, Admin | Category-wise totals |
| `GET` | `/api/dashboard/trends` | Analyst, Admin | Monthly trends (12 months) |

**Summary response example:**
```json
{
  "success": true,
  "data": {
    "total_income": 45000,
    "total_expenses": 18500,
    "net_balance": 26500
  }
}
```

---

## Access Control Matrix

| Action | Viewer | Analyst | Admin |
|---|---|---|---|
| View dashboard summary | ✅ | ✅ | ✅ |
| View recent activity | ✅ | ✅ | ✅ |
| View category breakdown | ❌ | ✅ | ✅ |
| View trends | ❌ | ✅ | ✅ |
| List/view records | ❌ | ✅ | ✅ |
| Create records | ❌ | ❌ | ✅ |
| Update records | ❌ | ❌ | ✅ |
| Delete records | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |

---

## Error Handling

All errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input.",
    "details": ["amount must be at least 0.01.", "type must be one of: income, expense."]
  }
}
```

| Status | Meaning |
|---|---|
| `400` | Validation error |
| `401` | Missing or invalid token |
| `403` | Insufficient permissions |
| `404` | Resource not found |
| `409` | Duplicate entry (username/email) |
| `500` | Server error |

---

## Design Decisions & Assumptions

1. **SQLite** was chosen for zero-configuration setup — no external database server needed. The file is stored in `data/finance.db` and is gitignored.

2. **Hand-rolled validation** instead of a library like Joi/Zod to keep dependencies minimal. The `validate.js` middleware supports required fields, type checks, enums, regex patterns, and string length constraints.

3. **Soft deletes** for financial records — records are never permanently removed, they're marked with a `deleted_at` timestamp and excluded from queries. This preserves audit trails.

4. **Default admin seeding** — the database auto-seeds an admin user on first run so the API is immediately usable.

5. **JWT-based stateless auth** — tokens expire after 24 hours (configurable via `.env`). No session storage needed.

6. **Roles are stored as strings** (`viewer`, `analyst`, `admin`) with a CHECK constraint at the database level for integrity.

7. **All financial records are global** — not scoped to individual users. The `user_id` field tracks who created the record, but all authorized users can see all records. This matches the "shared finance dashboard" scenario.

---

## Optional Enhancements Included

- ✅ **JWT Authentication** — full register/login flow with hashed passwords
- ✅ **Pagination** — all list endpoints support `?page=1&limit=20`
- ✅ **Search** — record listing supports `?search=keyword` across description and category
- ✅ **Soft Delete** — records use `deleted_at` instead of hard delete
- ✅ **Integration Tests** — Jest test suite covering auth, RBAC, CRUD, and dashboard
- ✅ **Seed Data** — script to populate sample users and 30 financial records
