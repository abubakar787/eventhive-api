import { pool } from "../../config/db";
import AppError from "../../errors/AppError";

import type {
  IEvent,
  ICreateEvent,
  IUpdateEvent,
  IEventDetails,
} from "./event.interface";

import type {
  IJwtPayload,
} from "../auth/auth.interface";

// Create an event
const createEvent = async (
  payload: ICreateEvent,
  organizerId: number
): Promise<IEvent> => {
  const result = await pool.query<IEvent>(
    `
    INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *
    `,
    [
      payload.title,
      payload.description,
      payload.category,
      payload.date,
      payload.location,
      payload.total_seats,
      payload.price,
      organizerId,
    ]
  );

  const event = result.rows[0];

  if (!event) {
    throw new AppError(500, "Failed to create event");
  }

  return event;
};

// Get all events with optional search
const getAllEvents = async (
  search?: string
): Promise<IEvent[]> => {
  if (search) {
    const result = await pool.query<IEvent>(
      `
      SELECT * FROM events
      WHERE title ILIKE $1
         OR description ILIKE $1
      ORDER BY created_at DESC
      `,
      [`%${search}%`]
    );

    return result.rows;
  }

  const result = await pool.query<IEvent>(
    `
    SELECT * FROM events
    ORDER BY created_at DESC
    `
  );

  return result.rows;
};

// Get a single event with organizer details
const getSingleEvent = async (
  id: number
): Promise<IEventDetails> => {
  const result = await pool.query<IEventDetails>(
    `
    SELECT
      e.*,
      json_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email
      ) AS organizer
    FROM events e
    JOIN users u ON e.organizer_id = u.id
    WHERE e.id = $1
    `,
    [id]
  );

  const event = result.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  return event;
};

// Update an event
const updateEvent = async (
  id: number,
  payload: IUpdateEvent,
  user: IJwtPayload
): Promise<IEvent> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event during the transaction
    const existingResult =
      await client.query<IEvent>(
        `
        SELECT * FROM events
        WHERE id = $1
        FOR UPDATE
        `,
        [id]
      );

    const event = existingResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // Verify ownership
    if (
      user.role !== "organizer" ||
      event.organizer_id !== user.id
    ) {
      throw new AppError(403, "Forbidden access");
    }

    let availableSeats = event.available_seats;

    // Recalculate seats when capacity changes
    if (payload.total_seats !== undefined) {
      const soldResult = await client.query<{
        sold: string;
      }>(
        `
        SELECT COALESCE(
          SUM(tickets_booked), 0
        ) AS sold
        FROM bookings
        WHERE event_id = $1
          AND status = 'confirmed'
        `,
        [id]
      );

      const sold = Number(
        soldResult.rows[0]?.sold ?? 0
      );

      if (payload.total_seats < sold) {
        throw new AppError(
          400,
          "Total seats cannot be lower than confirmed tickets"
        );
      }

      availableSeats = payload.total_seats - sold;
    }

    // Build the update using allowed fields only
    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ] as const;

    const fields: string[] = [];
    const values: (string | number)[] = [];

    for (const field of allowedFields) {
      const value = payload[field];

      if (value !== undefined) {
        values.push(value);
        fields.push(`${field} = $${values.length}`);
      }
    }

    if (fields.length === 0) {
      throw new AppError(
        400,
        "No fields provided for update"
      );
    }

    if (payload.total_seats !== undefined) {
      values.push(availableSeats);

      fields.push(
        `available_seats = $${values.length}`
      );
    }

    fields.push("updated_at = NOW()");

    values.push(id);

    const result = await client.query<IEvent>(
      `
      UPDATE events
      SET ${fields.join(", ")}
      WHERE id = $${values.length}
      RETURNING *
      `,
      values
    );

    const updatedEvent = result.rows[0];

    if (!updatedEvent) {
      throw new AppError(500, "Failed to update event");
    }

    await client.query("COMMIT");

    return updatedEvent;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// Delete an event
const deleteEvent = async (
  id: number,
  user: IJwtPayload
): Promise<null> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingResult =
      await client.query<IEvent>(
        `
        SELECT * FROM events
        WHERE id = $1
        FOR UPDATE
        `,
        [id]
      );

    const event = existingResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (
      user.role !== "organizer" ||
      event.organizer_id !== user.id
    ) {
      throw new AppError(403, "Forbidden access");
    }

    // Prevent deletion with confirmed bookings
    const bookings = await client.query(
      `
      SELECT id FROM bookings
      WHERE event_id = $1
        AND status = 'confirmed'
      LIMIT 1
      `,
      [id]
    );

    if (bookings.rows.length > 0) {
      throw new AppError(
        400,
        "Cannot delete event with confirmed bookings"
      );
    }

    await client.query(
      "DELETE FROM events WHERE id = $1",
      [id]
    );

    await client.query("COMMIT");

    return null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const EventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};