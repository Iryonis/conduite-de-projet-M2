# Backend Developer Documentation

## 📋 Table of Contents

- [Quick Start](#-quick-start)
- [Architecture](#️-architecture)
- [Project Structure](#-project-structure)
- [Development Setup](#️-development-setup)
- [Authentication](#-authentication)
- [API Endpoints](#️-api-endpoints)
- [Development Guidelines](#-development-guidelines)
- [Database Schema](#-database-schema)
- [Testing](#-testing)
- [Debugging](#-debugging)
- [Common Issues](#-common-issues)

## 🚀 Quick Start

```bash
# 1. Install dependencies
cd backend
npm install

# 2. Start MongoDB (in separate terminal)
mongod  # or: docker run -d -p 27017:27017 mongo:6

# 3. Start development server
npm run dev  # Starts on http://localhost:5000
```

**Access**:
- API: http://localhost:5000
- Swagger Docs: http://localhost:5000/docs

## 🏗️ Architecture

### Technology Stack

- **Runtime**: Node.js 22
- **Framework**: Express 5.x
- **Database**: MongoDB 6 with Mongoose ODM
- **Authentication**: JWT (jsonwebtoken) with bcrypt
- **Validation**: express-validator
- **Logging**: Winston + Morgan
- **Documentation**: Swagger/OpenAPI
- **Testing**: Vitest + Supertest
- **Development**: Nodemon (hot-reload)

### Architecture Pattern

**Layered MVC** with middleware pipeline:

```
┌─────────────┐
│   Routes    │  → HTTP endpoints + Swagger docs
└──────┬──────┘
       │
┌──────▼──────┐
│  Middleware │  → Auth + Validation + Logging
└──────┬──────┘
       │
┌──────▼──────┐
│ Controllers │  → Business logic
└──────┬──────┘
       │
┌──────▼──────┐
│   Models    │  → Mongoose schemas
└──────┬──────┘
       │
┌──────▼──────┐
│  MongoDB    │  → Data persistence
└─────────────┘
```

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/              # Configuration
│   │   ├── db.js           # MongoDB connection
│   │   ├── jwt.js          # JWT setup
│   │   └── logger.js       # Winston logger
│   │
│   ├── controllers/         # Business logic
│   │   ├── authController.js
│   │   ├── projectsController.js
│   │   ├── issuesController.js
│   │   ├── tasksController.js
│   │   └── releasesController.js
│   │
│   ├── middleware/          # Express middleware
│   │   ├── requireAuth.js  # JWT verification
│   │   ├── requestLogger.js # Request/error logging
│   │   └── validators.js   # Input validation
│   │
│   ├── models/              # Mongoose schemas
│   │   ├── userModel.js
│   │   ├── projectsModel.js
│   │   ├── issuesModel.js
│   │   ├── tasksModel.js
│   │   └── releaseModel.js
│   │
│   └── routes/
│       └── index.js        # API routes + OpenAPI docs
│
├── tests/                   # Vitest tests
│   ├── unit/               # Unit tests
│   ├── integration/        # Integration tests
│   └── helpers/            # Test utilities
│
├── client/                  # HTTP test files
│   ├── user.http
│   ├── project.http
│   ├── issue.http
│   ├── tasks.http
│   └── release.http
│
├── logs/                    # Generated logs
│   ├── error.log
│   └── combined.log
│
├── server.js                # Entry point
├── package.json
├── vitest.config.js
└── Dockerfile
```

## ⚙️ Development Setup

### Prerequisites

- Node.js 22+ ([Download](https://nodejs.org/))
- MongoDB 6+ ([Download](https://www.mongodb.com/try/download/community))
- npm 11+ (included with Node.js)
- Git

### Environment Configuration

Create `.env` file in backend root:

```env
# Server
HOST=localhost
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017
DB_NAME=M2CDP

# Authentication
JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters
JWT_EXPIRES_IN=1h

# Logging
LOG_LEVEL=info
```

### Available Commands

```bash
npm run dev    # Development with hot-reload (nodemon)
npm start      # Production mode
npm test       # Run all tests
npm run test:unit        # Unit tests only
npm run test:integration # Integration tests only
```

## 🔐 Authentication

### JWT Authentication Flow

1. **Register**: `POST /api/users/register` → Create account
2. **Login**: `POST /api/users/login` → Receive JWT token
3. **Use**: Add `Authorization: <token>` header to protected requests

```bash
# Example header
Authorization: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Security Features

- ✅ Passwords hashed with bcrypt (10 salt rounds)
- ✅ JWT tokens expire after 1 hour
- ✅ All project/issue/task/release endpoints require authentication
- ✅ Member-based access control (owner/member permissions)
- ✅ Input validation on all endpoints

### Permission Levels

- **Owner**: Full control (CRUD + delete + member management)
- **Member**: Create/read/update (no delete, no member management)
- **Public**: Only registration and login

## 🛣️ API Endpoints

**Base URL**: `http://localhost:5000/api`

### Users & Authentication

| Method | Endpoint              | Description       | Auth |
|--------|-----------------------|-------------------|------|
| POST   | `/users/register`     | Register account  | -    |
| POST   | `/users/login`        | Login & get JWT   | -    |
| GET    | `/users`              | List all users    | ✅   |
| GET    | `/users/:id`          | Get user by ID    | ✅   |

### Projects

| Method | Endpoint                      | Description              | Auth | Owner Only |
|--------|-------------------------------|--------------------------|------|------------|
| GET    | `/projects`                   | List user's projects     | ✅   | -          |
| GET    | `/projects/:id`               | Get project details      | ✅   | -          |
| POST   | `/projects`                   | Create project           | ✅   | -          |
| PUT    | `/projects/:id`               | Update project           | ✅   | -          |
| DELETE | `/projects/:id`               | Delete project           | ✅   | ✅         |
| POST   | `/projects/:id/members`       | Add member               | ✅   | ✅         |
| DELETE | `/projects/:id/members/:userId` | Remove member          | ✅   | ✅         |
| PATCH  | `/projects/:id/test`          | Update test status       | ✅   | ✅         |
| PATCH  | `/projects/:id/documentation` | Update documentation     | ✅   | -          |

### Issues

| Method | Endpoint                           | Description        | Auth |
|--------|------------------------------------|-------------------|------|
| GET    | `/projects/:projectId/issues`      | List project issues | ✅   |
| GET    | `/issues/:id`                      | Get issue details   | ✅   |
| POST   | `/projects/:projectId/issues`      | Create issue        | ✅   |
| PUT    | `/issues/:id`                      | Update issue        | ✅   |
| DELETE | `/issues/:id`                      | Delete issue        | ✅   |
| PATCH  | `/issues/:id/close`                | Close issue         | ✅   |
| PATCH  | `/issues/:id/reopen`               | Reopen issue        | ✅   |
| PATCH  | `/issues/:id/assign`               | Assign user         | ✅   |
| PATCH  | `/issues/:id/unassign`             | Unassign user       | ✅   |

### Tasks

| Method | Endpoint                      | Description        | Auth |
|--------|-------------------------------|-------------------|------|
| GET    | `/issues/:issueId/tasks`      | List issue tasks   | ✅   |
| GET    | `/tasks/:id`                  | Get task details   | ✅   |
| POST   | `/issues/:issueId/tasks`      | Create task        | ✅   |
| PUT    | `/tasks/:id`                  | Update task        | ✅   |
| DELETE | `/tasks/:id`                  | Delete task        | ✅   |
| PATCH  | `/tasks/:id/close`            | Close task         | ✅   |
| PATCH  | `/tasks/:id/reopen`           | Reopen task        | ✅   |
| PATCH  | `/tasks/:id/unassign`         | Unassign user      | ✅   |

### Releases

| Method | Endpoint                            | Description         | Auth | Owner Only |
|--------|-------------------------------------|---------------------|------|------------|
| GET    | `/projects/:projectId/releases`     | List releases       | ✅   | -          |
| GET    | `/releases/:id`                     | Get release details | ✅   | -          |
| POST   | `/projects/:projectId/releases`     | Create release      | ✅   | -          |
| PUT    | `/releases/:id`                     | Update release      | ✅   | -          |
| DELETE | `/releases/:id`                     | Delete release      | ✅   | ✅         |

**Full API documentation**: http://localhost:5000/docs (Swagger UI)

## 🧪 Testing

### HTTP Test Files

Located in `client/` folder - use with **REST Client** VS Code extension:

- `user.http` - Authentication & user management
- `project.http` - Project CRUD + members + test status
- `issue.http` - Issue lifecycle (create, assign, close)
- `tasks.http` - Task management with assignments
- `release.http` - Version releases

### Running Tests

```bash
npm test                    # All tests
npm run test:unit          # Unit tests only
npm run test:integration   # Integration tests only

# Run specific test file
npx vitest run tests/unit/authController.unit.test.js
```

### Test Structure

```
tests/
├── unit/                  # Unit tests for controllers
│   ├── authController.unit.test.js
│   ├── projectsController.unit.test.js
│   └── validators.test.js
│
├── integration/           # Integration tests for routes
│   ├── authController.integration.test.js
│   ├── projectsController.integration.test.js
│   └── routes.integration.test.js
│
└── helpers/
    └── setupTestDB.js    # Test database utilities
```

## 🐛 Debugging

### Logging

**Winston logs** written to:
- `logs/error.log` - Errors only
- `logs/combined.log` - All logs

**In code**:
```javascript
import logger from './config/logger.js';

logger.info('User registered', { userId: user._id });
logger.error('Database error', { error: err.message });
```

**HTTP request logging** via Morgan (console output in dev mode)

## 🔨 Development Guidelines

### Code Organization

**Controllers**:
- Contain business logic only
- All functions are async/await
- Return standardized objects: `{success: boolean, data?: any, message?: string}`
- Handle permissions and validation
- Use try-catch for error handling

**Example controller pattern**:
```javascript
export async function getResource(id, userId) {
  try {
    const resource = await Model.findById(id);
    if (!resource) {
      return { success: false, message: "Not found" };
    }
    // Check permissions
    if (!hasAccess(resource, userId)) {
      return { success: false, message: "Unauthorized" };
    }
    return { success: true, data: resource };
  } catch (err) {
    return { success: false, message: err.message };
  }
}
```

**Models**:
- Define Mongoose schemas with validation
- Include timestamps: `{ timestamps: true }`
- Use enums for status fields
- Create indexes on frequently queried fields
- Use `ref` for relationships

**Middleware**:
- `requireAuth.js`: Verifies JWT and adds `req.user`
- `validators.js`: express-validator chains for input validation
- `requestLogger.js`: Winston logging for all requests

**Routes**:
- Define endpoints with proper HTTP methods
- Apply middleware in order: auth → validation → handler
- Document with OpenAPI/Swagger comments

### Naming Conventions

- **Functions**: `camelCase` with verb (get, create, update, delete)
- **Models**: `PascalCase` singular (User, Project, Issue)
- **Routes**: plural resources (`/projects`, `/issues`)
- **Variables**: `camelCase` descriptive names

### Error Handling

| Status Code | Use Case |
|-------------|----------|
| 200 | Success |
| 201 | Created |
| 400 | Validation error |
| 401 | Authentication required |
| 403 | Forbidden (insufficient permissions) |
| 404 | Resource not found |
| 500 | Server error |

### Adding New Endpoints

1. **Create Model** in `src/models/` with Mongoose schema
2. **Create Controller** in `src/controllers/` with business logic
3. **Add Validation** in `src/middleware/validators.js`
4. **Register Route** in `src/routes/index.js` with Swagger docs
5. **Write Tests** in `tests/`
6. **Create HTTP Examples** in `client/`

### Best Practices

**Security**:
- ✅ Always validate input with express-validator
- ✅ Hash passwords with bcrypt (never store plain text)
- ✅ Verify JWT tokens on protected routes
- ✅ Check user permissions before operations
- ✅ Never log sensitive data (passwords, tokens)

**Performance**:
- ✅ Create database indexes on frequently queried fields
- ✅ Use pagination for large datasets
- ✅ Avoid N+1 queries (use `.populate()` wisely)

**Code Quality**:
- ✅ Add JSDoc comments to functions
- ✅ Use meaningful variable names
- ✅ Keep functions small and focused
- ✅ Write unit tests for controllers
- ✅ Write integration tests for endpoints

## 📊 Database Schema

### Collections

- `users` - User accounts
- `projects` - Projects with members
- `issues` - Project issues
- `tasks` - Issue tasks
- `releases` - Project versions

### Relationships

```
User
 ├─ owns → Projects (one-to-many)
 └─ member of → Projects (many-to-many)

Project
 ├─ has → Issues (one-to-many)
 ├─ has → Tasks (one-to-many, denormalized)
 ├─ has → Releases (one-to-many)
 └─ has → Members (many-to-many with Users)

Issue
 ├─ belongs to → Project
 ├─ has → Tasks (one-to-many)
 ├─ created by → User
 └─ assigned to → User (optional)

Task
 ├─ belongs to → Issue
 ├─ belongs to → Project (denormalized for queries)
 ├─ created by → User
 └─ assigned to → User (optional)

Release
 ├─ belongs to → Project
 └─ created by → User
```

### Key Fields

**User**: `name`, `email`, `password` (hashed)

**Project**: `name`, `description`, `owner`, `members[]`, `status`, `tags[]`, `test`, `documentation`

**Issue**: `project`, `issueNumber`, `title`, `description`, `status`, `priority`, `assignedTo`, `labels[]`

**Task**: `issue`, `project`, `title`, `description`, `status`, `priority`, `assignedTo`, `dueDate`

**Release**: `project`, `version`, `title`, `description`, `url`, `createdBy`

## ⚠️ Common Issues

| Problem | Solution |
|---------|----------|
| MongoDB connection failed | Verify MongoDB is running: `mongod` or Docker container |
| Port 5000 already in use | Change `PORT` in `.env` or kill process: `npx kill-port 5000` |
| "No token provided" error | Add `Authorization` header with valid JWT token |
| "Token expired" error | Re-login to get new token (1h validity) |
| Validation errors (400) | Check request body format in Swagger docs |
| "Unauthorized" (401) | Ensure token is valid and not expired |
| "Forbidden" (403) | Check user has required permissions (owner/member) |

### Troubleshooting Steps

1. **Check MongoDB**: `mongod` or `docker ps` (if using Docker)
2. **Check .env**: Verify all required variables are set
3. **Check logs**: Review `logs/error.log` for detailed errors
4. **Check Swagger**: http://localhost:5000/docs for correct request format
5. **Check token**: Ensure JWT is included in Authorization header

## 📚 Resources

### Internal Documentation
- **TRANSLATION_SUMMARY.md**: Complete codebase overview
- **TEST.md**: Testing strategy and guidelines
- Swagger UI: http://localhost:5000/docs

### External References
- [Express.js Documentation](https://expressjs.com/)
- [Mongoose Documentation](https://mongoosejs.com/)
- [MongoDB Manual](https://docs.mongodb.com/)
- [JWT.io](https://jwt.io/)
- [Swagger/OpenAPI Spec](https://swagger.io/specification/)

---

**Happy coding! 🚀**
