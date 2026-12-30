// Run only against a development database. This script creates test users and events.
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const base = "http://localhost:5000/api/v1";
if (!process.argv.includes("--confirm-test-db")) {
  console.error("Use a development database, then run: node scripts/test-api.cjs --confirm-test-db");
  process.exit(1);
}

const suffix = randomUUID().slice(0, 12);
const password = "Test-" + randomUUID();
const futureDate = new Date(Date.now() + 7 * 86400000).toISOString();
let passed = 0;

async function request(method, path, expected, body, token, raw = false) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = raw ? token : "Bearer " + token;

  const response = await fetch(base + path, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(30000),
  });
  const result = await response.json();
  assert.equal(response.status, expected, method + " " + path + ": " + result.message);
  assert.equal(result.success, expected < 400);
  assert.equal(typeof result.message, "string");
  if (expected < 400) assert.ok(Object.hasOwn(result, "data"));
  passed++;
  console.log("PASS", response.status, method, path);
  return result;
}

function keys(object, expected) {
  assert.deepEqual(Object.keys(object).sort(), [...expected].sort());
}

function validation(result, field) {
  assert.equal(result.message, "Validation Error");
  assert.ok(result.errors.some((error) => error.field === field));
}

async function register(name, role) {
  const body = { name, email: name.toLowerCase() + "-" + suffix + "@example.invalid", password };
  if (role) body.role = role;
  const signup = await request("POST", "/auth/signup", 201, body);
  assert.equal(signup.message, "User registered successfully");
  keys(signup.data, ["id", "name", "email", "role", "created_at", "updated_at"]);
  assert.equal(signup.data.role, role || "attendee");
  const login = await request("POST", "/auth/login", 200, { email: body.email, password });
  assert.equal(login.message, "Login successful");
  keys(login.data, ["token", "user"]);
  keys(login.data.user, ["id", "name", "email", "role"]);
  assert.equal(login.data.user.id, signup.data.id);
  return { ...login.data.user, token: login.data.token };
}

async function main() {
  const owner = await register("Organizer", "organizer");
  const attendee = await register("Attendee");
  const other = await register("Other", "organizer");
  const ownerToken = owner.token;
  const attendeeToken = attendee.token;

  await request("POST", "/auth/signup", 409, {
    name: owner.name, email: owner.email, password, role: "organizer"
  });
  await request("POST", "/auth/login", 401, { email: owner.email, password: "Wrong1234" });
  validation(await request("POST", "/auth/signup", 400, {
    name: "Invalid", email: "invalid", password
  }), "email");

  const eventBody = {
    title: "Review " + suffix,
    description: "TypeScript backend review " + suffix,
    category: "tech",
    date: futureDate,
    location: "Dhaka",
    total_seats: 10,
    price: 1500,
  };

  await request("POST", "/events", 401, eventBody);
  await request("POST", "/events", 401, eventBody, "invalid-token");
  await request("POST", "/events", 403, eventBody, attendeeToken);
  const created = await request("POST", "/events", 201, eventBody, ownerToken, true);
  assert.equal(created.message, "Event created successfully");
  keys(created.data, ["id", "title", "description", "category", "date", "location",
    "total_seats", "available_seats", "price", "organizer_id", "created_at", "updated_at"]);
  const id = created.data.id;
  const path = "/events/" + id;
  assert.equal(created.data.available_seats, 10);
  assert.equal(created.data.organizer_id, owner.id);
  assert.equal(created.data.price, "1500.00");

  const listed = await request("GET", "/events", 200);
  assert.ok(listed.data.some((event) => event.id === id));
  const search = await request("GET", "/events?search=" + suffix.toUpperCase(), 200);
  assert.ok(search.data.some((event) => event.id === id));
  const detail = await request("GET", path, 200);
  keys(detail.data.organizer, ["id", "name", "email"]);
  assert.equal(detail.data.organizer.id, owner.id);

  await request("PATCH", path, 403, { title: "Denied" }, other.token);
  await request("DELETE", path, 403, undefined, attendeeToken);
  validation(await request("PATCH", path, 400, {}, ownerToken), "body");
  await request("GET", "/events/abc", 400);

  await request("POST", "/bookings", 403, { event_id: id, tickets_booked: 1 }, ownerToken);
  await request("POST", "/bookings", 400, { event_id: id, tickets_booked: 11 }, attendeeToken);
  validation(await request("POST", "/bookings", 400, {
    event_id: id, tickets_booked: 0
  }, attendeeToken), "tickets_booked");
  await request("POST", "/bookings", 401, { event_id: id, tickets_booked: 1 });

  // An organizer can book another organizer's event.
  const otherBooking = await request("POST", "/bookings", 201,
    { event_id: id, tickets_booked: 1 }, other.token);
  await request("PATCH", "/bookings/" + otherBooking.data.id + "/cancel", 200, undefined, other.token);

  // Two requests each ask for eight of the ten seats.
  const book = () => fetch(base + "/bookings", {
    method: "POST",
    headers: { Authorization: "Bearer " + attendeeToken, "Content-Type": "application/json" },
    body: JSON.stringify({ event_id: id, tickets_booked: 8 }),
    signal: AbortSignal.timeout(30000),
  }).then(async (response) => ({ status: response.status, body: await response.json() }));
  const concurrent = await Promise.all([book(), book()]);
  assert.deepEqual(concurrent.map((r) => r.status).sort(), [201, 400]);
  const booked = concurrent.find((r) => r.status === 201).body;
  assert.equal(booked.message, "Tickets booked successfully");
  keys(booked.data, ["id", "event_id", "attendee_id", "tickets_booked", "total_price",
    "status", "created_at", "updated_at"]);
  assert.equal(booked.data.total_price, "12000.00");
  assert.equal(booked.data.attendee_id, attendee.id);
  assert.equal(booked.data.status, "confirmed");
  passed++;
  console.log("PASS concurrent booking — one accepted, one rejected");
  const bookingId = booked.data.id;
  const cancelPath = "/bookings/" + bookingId + "/cancel";

  const afterBooking = await request("GET", path, 200);
  assert.equal(afterBooking.data.available_seats, 2);
  await request("DELETE", path, 400, undefined, ownerToken);
  await request("PATCH", path, 400, { total_seats: 7 }, ownerToken);
  const updated = await request("PATCH", path, 200, { total_seats: 12, price: 2000 }, ownerToken);
  assert.equal(updated.data.available_seats, 4);
  assert.equal(updated.data.price, "2000.00");
  const history = await request("GET", "/bookings", 200, undefined, attendeeToken, true);
  const historyRow = history.data.find((row) => row.id === bookingId);
  assert.ok(historyRow);
  keys(historyRow, ["id", "event", "tickets_booked", "total_price", "status", "created_at"]);
  keys(historyRow.event, ["id", "title", "date", "location"]);
  assert.equal(historyRow.event.date, futureDate);
  assert.equal(historyRow.total_price, "12000.00");
  const ownerHistory = await request("GET", "/bookings", 200, undefined, ownerToken);
  assert.equal(ownerHistory.data.some((row) => row.id === bookingId), false);

  await request("PATCH", cancelPath, 403, undefined, ownerToken);
  const pastDate = new Date(Date.now() - 86400000).toISOString();
  await request("PATCH", path, 200, { date: pastDate }, ownerToken);
  await request("POST", "/bookings", 400, { event_id: id, tickets_booked: 1 }, attendeeToken);
  await request("PATCH", cancelPath, 400, undefined, attendeeToken);
  await request("PATCH", path, 200, { date: futureDate }, ownerToken);
  const cancelled = await request("PATCH", cancelPath, 200, undefined, attendeeToken);
  assert.equal(cancelled.data.status, "cancelled");
  await request("PATCH", cancelPath, 409, undefined, attendeeToken);
  const restored = await request("GET", path, 200);
  assert.equal(restored.data.available_seats, 12);

  const deleted = await request("DELETE", path, 200, undefined, ownerToken);
  assert.equal(deleted.data, null);
  await request("GET", path, 404);
  await request("PATCH", cancelPath, 404, undefined, attendeeToken);
  const endHistory = await request("GET", "/bookings", 200, undefined, attendeeToken);
  assert.equal(endHistory.data.some((row) => row.id === bookingId), false);

  console.log("\nAll " + passed + " checks passed.");
  console.log("Test event and bookings were removed via the API. Three uniquely named test accounts remain.");
}

main().catch((error) => {
  console.error("FAIL after " + passed + " checks:", error.message);
  console.error("Test data may remain. Test email and title suffix:", suffix);
  process.exitCode = 1;
});
