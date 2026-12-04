# Support Ticket Management System (Mini Helpdesk)

A full stack helpdesk app. **Users** raise support tickets, and **admins** manage and resolve them. Every important action (like creating a ticket or changing its status) fires an **event**, and the system saves an **activity log** and sends **notifications**.

- **Live app:** https://support-ticket-management-system-one.vercel.app/login
- **Live API:** https://helpdesk-api-1yp3.onrender.com/api/health

---

## 1. Features

**Authentication**
- Register and login with JWT (JSON Web Token)
- Passwords are hashed with bcrypt
- Two roles: `user` and `admin`

**For users**
- Create tickets (title, description, category, priority)
- See only their own tickets
- Edit or delete a ticket while its status is `open`
- Track ticket status
- Add comments to their own tickets

**For admins**
- See all tickets from all users
- Filter by status and priority, search, sort, and paginate
- Change ticket status and priority
- Comment on any ticket
- See the global activity log
- Dashboard with ticket statistics

**Event handling**
- Five events: Ticket Created, Ticket Updated, Status Changed, Comment Added, Ticket Resolved
- Each event writes an activity log entry and creates notifications

---

## 2. Tech Stack

| Part | Technology | Why |
|---|---|---|
| Backend | Node.js + Express.js (JavaScript) | Required by the assignment, simple and fast to build |
| Database | MongoDB Atlas + Mongoose | Flexible schemas and free cloud hosting |
| Authentication | JWT + bcryptjs | Stateless login and safe password storage |
| Validation | express-validator | Checks every input before it reaches the controller |
| Security | helmet, cors, express-rate-limit | Security headers, allowed origins, request limits |
| Events | Node.js `EventEmitter` | Built in, no extra library needed |
| Frontend | React (Vite) + React Router | Fast setup and easy page routing |
| API calls | Axios | Interceptor adds the token to every request |
| Styling | Tailwind CSS v4 | Quick, consistent styling with one color theme |

---

## 3. Project Structure

```
helpdesk/
├── backend/
│   ├── src/
│   │   ├── config/          db.js (MongoDB connection)
│   │   ├── models/          User, Ticket, Comment, ActivityLog, Notification
│   │   ├── controllers/     auth, ticket, comment, activity, dashboard, notification
│   │   ├── routes/          URL definitions + validation rules
│   │   ├── middleware/      authMiddleware, validate, errorMiddleware
│   │   ├── events/          eventTypes, eventBus, listeners
│   │   ├── utils/           ApiError, asyncHandler, generateToken
│   │   ├── app.js           Express setup
│   │   ├── server.js        Starts the server
│   │   └── seed.js          Creates the admin user
│   ├── .env.example
│   └── package.json
│
└── frontend/
    └── src/
        ├── api/             axios.js (token + error helper)
        ├── context/         AuthContext.jsx (login state)
        ├── components/      Sidebar, ProtectedRoute, Badges
        ├── pages/           Login, Register, Dashboard, TicketList, TicketForm, TicketDetail
        ├── utils/           format.js (constants and date helper)
        ├── App.jsx          Routes
        ├── main.jsx         Entry point
        └── index.css        Tailwind theme and shared styles
```

**How the backend layers are separated**

| Layer | Job |
|---|---|
| Routes | Define URLs, attach validation and auth middleware |
| Controllers | Hold the request logic |
| Models | Define the database structure |
| Middleware | Auth, roles, validation, error handling |
| Events | React to actions (log and notify) without touching controllers |

---

## 4. How to Run the Project Locally

### What you need
- Node.js 20.19 or newer
- A MongoDB Atlas account (free), or MongoDB installed locally
- Git

### Step 1: Clone the repository

```bash
git clone https://github.com/Humnashinkhan/Support-Ticket-Management-System.git
cd Support-Ticket-Management-System
```

### Step 2: Set up the backend

```bash
cd backend
npm install
```

Create a file named `.env` inside `backend/` (copy from `.env.example`):

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Optional: used by the seed script
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=choose_a_strong_password
```

Start the backend:

```bash
npm run dev
```

You should see:

```
Event listeners registered
MongoDB connected: ...
Server running on port 5000
```

### Step 3: Create the admin user

Registration always creates a normal `user`, so nobody can make themselves an admin. Create the admin with one command (run it from `backend/`):

```bash
npm run seed
```

If the email already exists as a normal user, that account is promoted to admin.

### Step 4: Set up the frontend

Open a **second terminal**:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open **http://localhost:5173**.

### Quick test
1. Register a normal user and create a ticket.
2. Open a private window and log in as the admin.
3. Open the ticket and change its status. Then check the user's ticket page and the activity panel.

---

## 5. Roles and Permissions

| Action | User | Admin |
|---|---|---|
| Register and login | Yes | Yes |
| Create ticket | Yes | Yes |
| See tickets | Only their own | All tickets |
| Edit title, description, category | Own ticket, only while `open` | No |
| Change priority | Own ticket, only while `open` | Yes |
| Change status | **No** | **Yes** |
| Delete ticket | Own ticket, only while `open` | Any ticket |
| Add comment | Own tickets | Any ticket |
| View global activity log | No | Yes |

Access control is enforced **on the server**. Hiding a button in the frontend is only for convenience, and the API returns `403` if someone calls it directly.

---

## 6. How Ticket Status Works

| Status | Meaning |
|---|---|
| `open` | Ticket is submitted. This is the default. |
| `in_progress` | An admin is working on it |
| `resolved` | The problem is fixed (the `resolvedAt` time is saved) |
| `closed` | Finished. No more comments allowed. |

- Only an admin can change the status.
- The order is not forced, so an admin can reopen a ticket if needed.
- Once the status moves away from `open`, the user can no longer edit or delete the ticket. This stops the problem description from changing while an admin is working on it.

---

## 7. Event-Driven Workflow

Controllers do not write logs or notifications themselves. They only announce what happened:

```js
eventBus.emit(EVENTS.TICKET_CREATED, { ticket, actor: req.user });
```

Listeners in `events/listeners.js` then do the work:

| Event | Activity log | Who gets a notification |
|---|---|---|
| Ticket Created | Yes | All admins |
| Ticket Updated | Yes | Nobody |
| Status Changed | Yes | The ticket owner |
| Comment Added | Yes | Admins (if a user commented) or the owner (if an admin commented) |
| Ticket Resolved | Yes | The ticket owner |

Good points about this design:
- **Decoupled:** to add a new action, such as sending an email, you add one listener and change no controller.
- **Safe:** each listener is wrapped in a try/catch, so a failing listener can never break a user's request.
- **No self-notifications:** the person who did the action is not notified about it.
- When a ticket is resolved, the owner gets only one notification, not two.

---

## 8. Database Design

The database is MongoDB. There are 5 collections.

```
User ──< Ticket ──< Comment
  │         │
  │         └──< ActivityLog
  └──< Notification
```

### users
| Field | Type | Notes |
|---|---|---|
| name | String | Required, max 50 characters |
| email | String | Required, unique, lowercase |
| password | String | Hashed with bcrypt, hidden from queries (`select: false`) |
| role | String | `user` or `admin`, default `user` |
| createdAt, updatedAt | Date | Added automatically |

### tickets
| Field | Type | Notes |
|---|---|---|
| title | String | Required, max 100 characters |
| description | String | Required, max 2000 characters |
| category | String | `technical`, `billing`, `account`, `general` |
| priority | String | `low`, `medium`, `high`, `urgent` |
| status | String | `open`, `in_progress`, `resolved`, `closed` |
| createdBy | ObjectId | Reference to `User` |
| resolvedAt | Date | Set when the status becomes `resolved` |

Indexes: `{ createdBy }` and `{ status, priority }` for fast listing and filtering.

### comments
| Field | Type | Notes |
|---|---|---|
| ticket | ObjectId | Reference to `Ticket` |
| author | ObjectId | Reference to `User` |
| message | String | Required, max 1000 characters |

Index: `{ ticket, createdAt }` to load a ticket's comments in order.

### activitylogs
| Field | Type | Notes |
|---|---|---|
| ticket | ObjectId | Reference to `Ticket` |
| actor | ObjectId | The user who did the action |
| action | String | One of the 5 event names |
| details | String | Short readable text |

### notifications
| Field | Type | Notes |
|---|---|---|
| recipient | ObjectId | Reference to `User` |
| ticket | ObjectId | Reference to `Ticket` |
| message | String | Text shown to the user |
| isRead | Boolean | Default `false` |

### Why these choices
- **References instead of embedding:** comments live in their own collection, so a ticket document never grows without limit and comments are easy to query.
- **Indexes** are placed on the fields used most in filters and lists.
- **Activity logs are kept** when a ticket is deleted, as an audit trail. Comments and notifications of that ticket are deleted.

---

## 9. API Documentation

Base URL: `http://localhost:5000/api`

Protected routes need this header:

```
Authorization: Bearer <token>
```

### Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a user account |
| POST | `/auth/login` | Public | Login and get a token |
| GET | `/auth/me` | Logged in | Get the current user |

### Tickets
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/tickets` | Logged in | Create a ticket |
| GET | `/tickets` | Logged in | List tickets (user: own, admin: all) |
| GET | `/tickets/:id` | Owner or admin | Get one ticket |
| PUT | `/tickets/:id` | Owner or admin | Update a ticket |
| DELETE | `/tickets/:id` | Owner or admin | Delete a ticket |

List query options: `status`, `priority`, `category`, `search`, `sort` (`newest`, `oldest`, `updated`), `page`, `limit` (max 50).

Example: `GET /tickets?status=open&priority=high&search=login&page=1&limit=10`

### Comments
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/tickets/:ticketId/comments` | Owner or admin | Add a comment |
| GET | `/tickets/:ticketId/comments` | Owner or admin | List comments (oldest first) |

### Dashboard, Activity, Notifications
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/dashboard` | Logged in | Ticket statistics (user: own, admin: all) |
| GET | `/activity` | Admin | Global activity log (filters: `ticket`, `action`, `page`, `limit`) |
| GET | `/activity/ticket/:ticketId` | Owner or admin | Activity timeline of one ticket |
| GET | `/notifications` | Logged in | My notifications and unread count |
| PATCH | `/notifications/read-all` | Logged in | Mark all as read |
| PATCH | `/notifications/:id/read` | Logged in | Mark one as read |

### Health check
| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check that the API is running |

### Example requests

**Register**
```json
POST /api/auth/register
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "123456"
}
```

**Create a ticket**
```json
POST /api/tickets
{
  "title": "Cannot login to my account",
  "description": "I get an error even after resetting my password.",
  "category": "technical",
  "priority": "high"
}
```

**Admin changes the status**
```json
PUT /api/tickets/<ticketId>
{
  "status": "in_progress"
}
```

### Error format

All errors use the same shape:

```json
{
  "success": false,
  "message": "Ticket not found"
}
```

| Code | Meaning |
|---|---|
| 400 | Invalid input |
| 401 | Not logged in, or token invalid or expired |
| 403 | Logged in but not allowed |
| 404 | Not found |
| 409 | Duplicate (for example, email already registered) |

---

## 10. Security Measures

- Passwords are hashed with bcrypt (10 salt rounds) and never returned by the API.
- JWT is verified on every protected route.
- The role is **never** read from the request body, so nobody can register as admin.
- The same error message is shown for a wrong email or a wrong password.
- `createdBy` and comment `author` always come from the token, not from the request.
- Users can only access their own tickets, comments, activity and notifications. This is checked on the server.
- Input is validated with express-validator on every route (body, params and query).
- Query values are checked with `isIn()` and `isString()`, which blocks NoSQL injection such as `?status[$ne]=x`.
- Search text is regex-escaped.
- `helmet` adds security headers. CORS allows only the frontend URL.
- Rate limit: 200 requests per 15 minutes per IP.
- A central error handler gives clean messages, and the stack trace is hidden in production.
- Secrets are kept in `.env`, which is not committed to Git.

---

## 11. Implementation Decisions

- **JavaScript instead of TypeScript:** faster to build and explain within the deadline.
- **MongoDB:** ticket data fits documents well, and Atlas is free to host.
- **`EventEmitter` instead of a message queue:** enough for a basic in-process workflow. For production scale, it can be replaced by a queue such as BullMQ or RabbitMQ so that events survive a restart.
- **Admin cannot rewrite a user's text:** admins can change only status and priority.
- **Native `<select>` dropdowns:** keyboard and accessibility support come for free.
- **Token in localStorage:** simple to build. HttpOnly cookies are safer against XSS and would be the next improvement.
- **Search is debounced** (400 ms) so the frontend does not call the API on every keystroke.
- **Dashboard uses MongoDB `$facet`:** one database query returns all the counts.

---

## 12. Deployment

| Part | Platform |
|---|---|
| Database | MongoDB Atlas |
| Backend | Render |
| Frontend | Vercel |

Set these environment variables on the backend host: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `CLIENT_URL` (the exact frontend URL, with no trailing slash).

Set this on the frontend host: `VITE_API_URL` (your backend URL followed by `/api`).

Run `npm run seed` once against the production database to create the admin. Use a strong `ADMIN_PASSWORD`.

**Demo accounts** (replace with your own):

| Role | Email | Password |
|---|---|---|
| Admin | `ADD_ADMIN_EMAIL` | `ADD_ADMIN_PASSWORD` |
| User | `ADD_USER_EMAIL` | `ADD_USER_PASSWORD` |

---

## 13. Possible Future Improvements

- A notification bell in the frontend (the notifications API is already built)
- Email notifications
- Automated tests (Jest and Supertest)
- Docker support
- HttpOnly cookie authentication
- A stricter status flow (`open → in_progress → resolved → closed`)
- File attachments on tickets

---

## 14. Author

**Humnashin Khan**
GitHub: [Humnashinkhan](https://github.com/Humnashinkhan)
