# EventHive — Event & Ticket Booking API

A RESTful backend application for event management and ticket booking. Organizers can create and manage events, while authenticated users can book tickets, view booking history, and cancel bookings.

## Developer

- Mohammad Abubakar
- GitHub: https://github.com/abubakar787

## Live API

- Deployment URL: To be added after deployment
- Repository: https://github.com/abubakar787/eventhive-api

## Technology Stack

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- NeonDB
- JWT
- bcrypt
- pg
- tsup

## Features

- User registration and login
- JWT-based authentication
- Role-based authorization
- Event creation, search, update and deletion
- Event ownership verification
- Ticket booking and cancellation
- Automatic ticket price calculation
- Seat availability management
- PostgreSQL transactions and row locking
- Parameterized SQL queries
- Request validation
- Centralized error handling

## Installation

Clone the repository:

```bash
git clone https://github.com/abubakar787/eventhive-api.git
cd eventhive-api
npm install
```

Create a `.env` file using `.env.example`.

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=7d
```

Execute `src/database/schema.sql` in your PostgreSQL database.

Start the development server:

```bash
npm run dev
```

## Production Build

```bash
npm run typecheck
npm run build
npm start
```

## API Endpoints

Base URL: `/api/v1`

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/signup | Public |
| POST | /auth/login | Public |

### Events

| Method | Endpoint | Access |
|---|---|---|
| POST | /events | Organizer |
| GET | /events | Public |
| GET | /events/:id | Public |
| PATCH | /events/:id | Event owner |
| DELETE | /events/:id | Event owner |

Search events using:

```http
GET /api/v1/events?search=typescript
```

### Bookings

| Method | Endpoint | Access |
|---|---|---|
| POST | /bookings | Authenticated |
| GET | /bookings | Authenticated |
| PATCH | /bookings/:id/cancel | Booking owner |

## Authentication Header

Protected endpoints require a valid JWT.

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

Raw JWT authorization is also supported.

## Example Registration Request

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "Test1234",
  "role": "attendee"
}
```

## Example Event Request

```json
{
  "title": "TypeScript Masterclass",
  "description": "Learn backend development",
  "category": "tech",
  "date": "2027-02-15T10:00:00.000Z",
  "location": "Dhaka",
  "total_seats": 50,
  "price": 1500
}
```

## Example Booking Request

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

## Business Rules

- Only organizers can create events.
- Only event owners can update or delete their events.
- Events with confirmed bookings cannot be deleted.
- Users cannot book their own events.
- Bookings cannot exceed available seats.
- Ticket prices are calculated on the server.
- Cancellation restores available seats.
- Booking and cancellation operations use database transactions.

## Interview Video

To be added before final submission.

## License

ISC

Developed by Mohammad Abubakar as part of the Programming Hero Level 2 Backend Assignment.
