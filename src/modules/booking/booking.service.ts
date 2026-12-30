import { pool } from "../../config/db";
import AppError from "../../errors/AppError";

import type { IEvent } from "../event/event.interface";
import type { IJwtPayload } from "../auth/auth.interface";

import type {
  IBooking,
  ICreateBooking,
  IBookingDetails,
} from "./booking.interface";

// Book event tickets
const createBooking = async (
  payload: ICreateBooking,
  user: IJwtPayload
): Promise<IBooking> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock event to prevent overbooking
    const eventResult = await client.query<IEvent>(
      `
      SELECT * FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [payload.event_id]
    );

    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // Organizers cannot book their own events
    if (event.organizer_id === user.id) {
      throw new AppError(
        403,
        "Cannot book tickets for your own event"
      );
    }

    // Reject booking for past events
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Event has already passed"
      );
    }

    // Check available seats
    if (
      event.available_seats < payload.tickets_booked
    ) {
      throw new AppError(
        400,
        "Insufficient available seats for this event"
      );
    }

    // Reduce available seats
    await client.query(
      `
      UPDATE events
      SET
        available_seats = available_seats - $1,
        updated_at = NOW()
      WHERE id = $2
      `,
      [
        payload.tickets_booked,
        payload.event_id,
      ]
    );

    // Calculate price using PostgreSQL numeric
    const bookingResult = await client.query<IBooking>(
      `
      INSERT INTO bookings (
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status
      )
      VALUES (
        $1,
        $2,
        $3,
        $4::numeric * $3::integer,
        'confirmed'
      )
      RETURNING *
      `,
      [
        payload.event_id,
        user.id,
        payload.tickets_booked,
        event.price,
      ]
    );

    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError(
        500,
        "Failed to create booking"
      );
    }

    await client.query("COMMIT");

    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// Get authenticated user's bookings
const getUserBookings = async (
  userId: number
): Promise<IBookingDetails[]> => {
  const result = await pool.query<IBookingDetails>(
    `
    SELECT
      b.id,
      json_build_object(
        'id', e.id,
        'title', e.title,
        'date', e.date,
        'location', e.location
      ) AS event,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at
    FROM bookings b
    JOIN events e ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC
    `,
    [userId]
  );
return result.rows.map((booking) => ({
  ...booking,
  event: {
    ...booking.event,
    date: new Date(booking.event.date).toISOString(),
  },
}));
};

// Cancel a booking
const cancelBooking = async (
  id: number,
  userId: number
): Promise<IBooking> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Find booking before checking ownership
    const initialResult = await client.query<IBooking>(
      `
      SELECT * FROM bookings
      WHERE id = $1
      `,
      [id]
    );

    const initialBooking = initialResult.rows[0];

    if (!initialBooking) {
      throw new AppError(404, "Booking not found");
    }

    if (initialBooking.attendee_id !== userId) {
      throw new AppError(403, "Forbidden access");
    }

    // Lock event first to maintain consistent lock order
    const eventResult = await client.query<IEvent>(
      `
      SELECT * FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [initialBooking.event_id]
    );

    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // Lock and recheck booking
    const bookingResult = await client.query<IBooking>(
      `
      SELECT * FROM bookings
      WHERE id = $1
      FOR UPDATE
      `,
      [id]
    );

    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    if (booking.attendee_id !== userId) {
      throw new AppError(403, "Forbidden access");
    }

    if (booking.status === "cancelled") {
      throw new AppError(
        409,
        "Booking already cancelled"
      );
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel booking after event has started"
      );
    }

    // Cancel booking
    const updatedResult = await client.query<IBooking>(
      `
      UPDATE bookings
      SET
        status = 'cancelled',
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    // Restore available seats
    await client.query(
      `
      UPDATE events
      SET
        available_seats = available_seats + $1,
        updated_at = NOW()
      WHERE id = $2
      `,
      [
        booking.tickets_booked,
        booking.event_id,
      ]
    );

    const updatedBooking = updatedResult.rows[0];

    if (!updatedBooking) {
      throw new AppError(
        500,
        "Failed to cancel booking"
      );
    }

    await client.query("COMMIT");

    return updatedBooking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const BookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};