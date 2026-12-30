# EventHive – Event & Ticket Booking API

EventHive is a REST API for managing public events and reserving tickets. Organizers manage their own events, and authenticated users book tickets, view their booking history, and cancel reservations.

**Developer:** Mohammad Abubakar  
**Repository:** https://github.com/abubakar787/eventhive-api  
**Live API:** https://eventhive-api-gtnn.onrender.com/

**Interview video:** https://drive.google.com/file/d/1as5xwZWJ54r8ctDhXys-lmBffzRpXaLI/view?usp=sharing

## Technology

Node.js 22.x or 24.x LTS, Express 5, TypeScript (strict mode), PostgreSQL on Neon, native `pg.Pool`, bcrypt, JSON Web Tokens, dotenv, tsx and tsup. The API uses feature-based routes, controllers, services and shared middleware without an ORM.

## Setup

1. Clone the repository and install packages:

   ```bash
   git clone https://github.com/abubakar787/eventhive-api.git
   cd eventhive-api
   npm ci
   ```

2. Create a local `.env` using `.env.example`. Fill in the actual PostgreSQL connection string and a securely generated secret.

   ```dotenv
   PORT=5000
   NODE_ENV=development
   DATABASE_URL=your_postgresql_connection_string
   JWT_SECRET=your_secure_jwt_secret
   JWT_EXPIRES_IN=7d
   ```

   Generate a secret with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

   Never commit the actual `.env` or share database credentials or tokens.

3. Execute `src/database/schema.sql` against the selected PostgreSQL database (for Neon, use its SQL Editor).
4. Run the development server:

   ```bash
   npm run dev
   ```

   Visit `http://localhost:5000/` to check the server.

## Build and test

```bash
npm run typecheck
npm run build
npm start
```

Use a separate terminal and a disposable development database for the integration checks, if `scripts/test-api.cjs` is included:

```bash
node scripts/test-api.cjs --confirm-test-db
```

The script creates unique test accounts and a temporary event; it exercises authentication, event CRUD, booking and cancellation, concurrency and authorization. It removes the test event and associated bookings on success. Test accounts remain because there is no delete-user endpoint. If a check fails, test data may remain. Do not use a production database.

## API reference

Base path: `/api/v1`. JSON requests use `Content-Type: application/json`. Protected endpoints accept either `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`.

| Method | Endpoint | Access | Success |
|---|---|---|---|
| POST | /api/v1/auth/signup | Public | 201 |
| POST | /api/v1/auth/login | Public | 200 |
| POST | /api/v1/events | Organizer | 201 |
| GET | /api/v1/events | Public | 200 |
| GET | /api/v1/events/:id | Public | 200 |
| PATCH | /api/v1/events/:id | Event owner (organizer) | 200 |
| DELETE | /api/v1/events/:id | Event owner (organizer) | 200 |
| POST | /api/v1/bookings | Authenticated | 201 |
| GET | /api/v1/bookings | Authenticated | 200 |
| PATCH | /api/v1/bookings/:id/cancel | Booking owner | 200 |

In the examples below, identifiers and timestamps are illustrative. Use the IDs and tokens returned by your own requests.

### 1. Signup

`POST /api/v1/auth/signup`

Request:

```json
{"name":"Example Organizer","email":"organizer@example.com","password":"ExamplePassword123","role":"organizer"}
```

The role is optional and defaults to `attendee`. Only `attendee` and `organizer` are allowed.

Response (201):

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1, "name": "Example Organizer", "email": "organizer@example.com",
    "role": "organizer", "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: 400 invalid input; 409 duplicate email.

### 2. Login

`POST /api/v1/auth/login`

Request:

```json
{"email":"organizer@example.com","password":"ExamplePassword123"}
```

Response (200):

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {"id":1,"name":"Example Organizer","email":"organizer@example.com","role":"organizer"}
  }
}
```

Errors: 400 invalid input; 401 invalid credentials (same message for unknown email and wrong password).

### 3. Create event

`POST /api/v1/events` — organizer token required.

Request:

```json
{
  "title":"TypeScript Masterclass",
  "description":"Learn backend development",
  "category":"tech",
  "date":"2027-02-15T10:00:00.000Z",
  "location":"Dhaka Tech Hub",
  "total_seats":50,
  "price":1500
}
```

Response (201):

```json
{
  "success":true,
  "message":"Event created successfully",
  "data":{
    "id":1,
    "title":"TypeScript Masterclass",
    "description":"Learn backend development",
    "category":"tech",
    "date":"2027-02-15T10:00:00.000Z",
    "location":"Dhaka Tech Hub",
    "total_seats":50,
    "available_seats":50,
    "price":"1500.00",
    "organizer_id":1,
    "created_at":"2026-12-29T10:00:00.000Z",
    "updated_at":"2026-12-29T10:00:00.000Z"
  }
}
```

This `data` object defines the standard event shape. Price is returned as a decimal string. Organizer ID comes from the token, not the request. Errors: 400 input; 401 token; 403 role.

### 4. List and search events

`GET /api/v1/events` or `GET /api/v1/events?search=typescript`

No request body or authorization. Search uses case-insensitive partial matches on title or description. Events are ordered newest first.

Response (200): `{"success":true,"message":"Events retrieved successfully","data":[]}`

When matches exist, `data` is an array of standard event objects (see endpoint 3).

### 5. Get one event

`GET /api/v1/events/1`

Response (200) uses `message: "Event retrieved successfully"`. Its `data` has all standard event fields plus the nested object:

```json
{"organizer":{"id":1,"name":"Example Organizer","email":"organizer@example.com"}}
```

Errors: 400 invalid ID; 404 missing event.

### 6. Update event

`PATCH /api/v1/events/1` — owner token required.

Request:

```json
{"title":"Advanced TypeScript Masterclass","total_seats":60}
```

At least one of `title`, `description`, `category`, `date`, `location`, `total_seats`, or `price` must be supplied.

Response (200): `success: true`, `message: "Event updated successfully"`, `data`: updated standard event object. Confirmed ticket counts determine the new available seats when capacity changes. Price changes affect only future bookings.

Errors: 400 invalid input or capacity below confirmed tickets; 401 token; 403 non-owner; 404 missing event.

### 7. Delete event

`DELETE /api/v1/events/1` — owner token required. No body.

Response (200):

```json
{"success":true,"message":"Event deleted successfully","data":null}
```

Deletion is blocked while confirmed bookings exist. Cancelled bookings cascade with the event.

Errors: 400 confirmed bookings; 401 token; 403 non-owner; 404 missing event.

### 8. Book tickets

`POST /api/v1/bookings` — authenticated attendee or organizer.

Request:

```json
{"event_id":1,"tickets_booked":2}
```

Response (201):

```json
{
  "success":true,
  "message":"Tickets booked successfully",
  "data":{
    "id":1,
    "event_id":1,
    "attendee_id":2,
    "tickets_booked":2,
    "total_price":"3000.00",
    "status":"confirmed",
    "created_at":"2026-12-29T11:15:00.000Z",
    "updated_at":"2026-12-29T11:15:00.000Z"
  }
}
```

This is the standard booking shape. The server calculates the total price and reduces seats in one transaction. Errors: 400 invalid input, insufficient seats or past event; 401 token; 403 organizer booking own event; 404 event not found.

### 9. Get booking history

`GET /api/v1/bookings` — authenticated user, own bookings only, newest first.

Response (200):

```json
{
  "success":true,
  "message":"Bookings retrieved successfully",
  "data":[
    {
      "id":1,
      "event":{
        "id":1,
        "title":"TypeScript Masterclass",
        "date":"2027-02-15T10:00:00.000Z",
        "location":"Dhaka Tech Hub"
      },
      "tickets_booked":2,
      "total_price":"3000.00",
      "status":"confirmed",
      "created_at":"2026-12-29T11:15:00.000Z"
    }
  ]
}
```

An empty history returns `data: []`. Error: 401 missing or invalid token.

### 10. Cancel booking

`PATCH /api/v1/bookings/1/cancel` — booking owner token required. No body.

Response (200): `success: true`, `message: "Booking cancelled successfully"`, `data`: standard booking shape (endpoint 8), with `status: "cancelled"` and refreshed `updated_at`.

Cancellation restores the reserved seats in the same transaction. Errors: 400 invalid ID or event already started; 401 token; 403 non-owner; 404 missing booking; 409 already cancelled.

## Error format

Validation failures use HTTP 400 with field-specific information:

```json
{
  "success":false,
  "message":"Validation Error",
  "errors":[{"field":"tickets_booked","message":"Must be at least 1"}]
}
```

Business-rule errors use `success: false` with a clear message. Unexpected failures return HTTP 500 without exposing stack traces or SQL details.

## Database integrity and security

- Tables: `users`, `events`, and `bookings`; relationships enforced with foreign keys.
- Passwords are hashed with bcrypt (cost 10) and never returned in API responses.
- JWTs are signed and verified with a server-side secret; role and ownership are checked before protected operations.
- SQL values are parameterized. Dynamic update column names come from an explicit allowlist.
- Constraints protect unique emails, valid roles, positive ticket counts and seat ranges.
- Transactions lock event rows so concurrent bookings, cancellation, seat updates and deletion do not oversell or corrupt seat inventory.

## Deployment

The API can be deployed as a Node web service on Render using `npm ci && npm run build` as the build command and `npm start` as the start command. Configure the database URL, JWT secret, JWT expiration and production environment in the hosting dashboard. Use a supported Node LTS version. Run the schema in the deployment database first.

## License

ISC
