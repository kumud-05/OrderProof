import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createAuthRouter } from "../src/routes/authRoutes.js";

const testSecret = "authentication-test-secret-that-is-long-enough";
const password = "correct-horse-battery-staple";
const users = [];
const auditEvents = [];
let server;
let baseUrl;

const fakeUserModel = {
  async create(input) {
    if (users.some((user) => user.email === input.email)) {
      const error = new Error("duplicate key");
      error.code = 11000;
      throw error;
    }

    const user = {
      ...input,
      _id: `user-${users.length + 1}`,
      id: `user-${users.length + 1}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    users.push(user);
    return user;
  },
  findOne(query) {
    const user = users.find((entry) => entry.email === query.email);
    return { select: async () => user };
  },
  findById(id) {
    const user = users.find((entry) => entry.id === id);
    return { select: async () => user };
  },
  find() {
    let result = [...users];
    const query = {
      select() { return query; },
      sort() {
        result.sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
        return query;
      },
      then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); },
    };
    return query;
  },
};

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...options.headers,
    },
  });
  return {
    status: response.status,
    body: await response.json(),
  };
};

const post = (path, body, headers = {}) =>
  request(path, {
    method: "POST",
    body: JSON.stringify(body),
    headers,
  });

const tokenFor = (user, expiresIn = "1h") =>
  jwt.sign({ sub: user.id }, testSecret, { expiresIn });

before(async () => {
  const app = express();
  app.use(express.json());
  app.use(
    "/api/auth",
    createAuthRouter({
      User: fakeUserModel,
      secretProvider: () => testSecret,
      audit: async (event) => auditEvents.push(event),
    })
  );
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/auth`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
});

beforeEach(() => {
  users.length = 0;
  auditEvents.length = 0;
});

test("public registration creates a Customer even if the request asks for Admin", async () => {
  const result = await post("/register", {
    name: "Test Customer",
    email: "  Customer@Example.com ",
    password,
    role: "Admin",
  });

  assert.equal(result.status, 201);
  assert.equal(result.body.user.role, "Customer");
  assert.equal(result.body.user.email, "customer@example.com");
  assert.ok(result.body.token);
  assert.equal("passwordHash" in result.body.user, false);
  assert.notEqual(users[0].passwordHash, password);
  assert.equal(await bcrypt.compare(password, users[0].passwordHash), true);
  assert.equal(auditEvents[0].action, "USER_REGISTERED");
});

test("registration validates required fields and password strength", async () => {
  const result = await post("/register", {
    name: "A",
    email: "not-an-email",
    password: "short",
  });

  assert.equal(result.status, 400);
  assert.ok(Array.isArray(result.body.errors));
});

test("duplicate registration returns a safe conflict response", async () => {
  await post("/register", {
    name: "First Customer",
    email: "duplicate@example.com",
    password,
  });
  const result = await post("/register", {
    name: "Second Customer",
    email: "duplicate@example.com",
    password,
  });

  assert.equal(result.status, 409);
  assert.equal(result.body.message, "An account with this email already exists.");
});

test("login accepts valid credentials and does not expose the password hash", async () => {
  const registered = await post("/register", {
    name: "Test Customer",
    email: "login@example.com",
    password,
  });
  const result = await post("/login", {
    email: "LOGIN@example.com",
    password,
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.user.id, registered.body.user.id);
  assert.equal("passwordHash" in result.body.user, false);
  assert.equal(auditEvents.at(-1).action, "USER_LOGIN");
});

test("login rejects unknown users and incorrect passwords consistently", async () => {
  const wrongPassword = await post("/register", {
    name: "Test Customer",
    email: "login@example.com",
    password,
  });
  assert.equal(wrongPassword.status, 201);

  const wrong = await post("/login", {
    email: "login@example.com",
    password: "incorrect-password",
  });
  const missing = await post("/login", {
    email: "absent@example.com",
    password,
  });

  assert.equal(wrong.status, 401);
  assert.equal(missing.status, 401);
  assert.equal(wrong.body.message, missing.body.message);
  assert.equal(auditEvents.length, 1);
});

test("identity endpoint requires a token and returns the signed-in user", async () => {
  const registered = await post("/register", {
    name: "Test Customer",
    email: "me@example.com",
    password,
  });
  const missing = await request("/me");
  const valid = await request("/me", {
    headers: { authorization: `Bearer ${registered.body.token}` },
  });

  assert.equal(missing.status, 401);
  assert.equal(valid.status, 200);
  assert.equal(valid.body.user.role, "Customer");
  assert.equal("passwordHash" in valid.body.user, false);
});

test("invalid bearer tokens are rejected and create no login audit event", async () => {
  await post("/register", {
    name: "Test Customer",
    email: "invalid-token@example.com",
    password,
  });
  const result = await request("/me", {
    headers: { authorization: "Bearer not-a-valid-jwt" },
  });

  assert.equal(result.status, 401);
  assert.equal(auditEvents.filter((event) => event.action === "USER_LOGIN").length, 0);
});

test("expired tokens are rejected", async () => {
  const registered = await post("/register", {
    name: "Test Customer",
    email: "expired@example.com",
    password,
  });
  const expired = tokenFor(users[0], "1ms");
  await new Promise((resolve) => setTimeout(resolve, 20));
  const result = await request("/me", {
    headers: { authorization: `Bearer ${expired}` },
  });

  assert.equal(registered.status, 201);
  assert.equal(result.status, 401);
});

test("only Admin can provision Staff accounts", async () => {
  const customer = await post("/register", {
    name: "Test Customer",
    email: "customer@example.com",
    password,
  });
  const denied = await post(
    "/staff",
    {
      name: "Test Staff",
      email: "staff@example.com",
      password,
    },
    { authorization: `Bearer ${customer.body.token}` }
  );

  const admin = {
    id: "seed-admin",
    _id: "seed-admin",
    name: "Test Admin",
    email: "admin@example.com",
    role: "Admin",
  };
  users.push(admin);
  const allowed = await post(
    "/staff",
    {
      name: "Test Staff",
      email: "staff@example.com",
      password,
      role: "Admin",
    },
    { authorization: `Bearer ${tokenFor(admin)}` }
  );

  assert.equal(denied.status, 403);
  assert.equal(allowed.status, 201);
  assert.equal(allowed.body.user.role, "Staff");
  assert.equal(auditEvents.at(-1).action, "USER_ROLE_ASSIGNED");
  assert.equal(auditEvents.at(-1).actor, admin.id);
});

test("Staff account creation also requires a valid token", async () => {
  const result = await post("/staff", {
    name: "Test Staff",
    email: "staff@example.com",
    password,
  });

  assert.equal(result.status, 401);
});

test("only Admin can list users and the response omits password hashes", async () => {
  const customer = await post("/register", {
    name: "Test Customer",
    email: "listed-customer@example.com",
    password,
  });
  const denied = await request("/users", {
    headers: { authorization: `Bearer ${customer.body.token}` },
  });
  const admin = {
    id: "list-admin",
    _id: "list-admin",
    name: "Test Admin",
    email: "admin@example.com",
    role: "Admin",
  };
  users.push(admin);
  const allowed = await request("/users", {
    headers: { authorization: `Bearer ${tokenFor(admin)}` },
  });

  assert.equal(denied.status, 403);
  assert.equal(allowed.status, 200);
  assert.equal(allowed.body.users.length, 2);
  assert.ok(allowed.body.users.every((user) => !("passwordHash" in user)));
  assert.deepEqual(
    Object.keys(allowed.body.users[0]).sort(),
    ["createdAt", "email", "id", "name", "role", "updatedAt"].sort()
  );
});

test("authenticated logout is recorded without claiming token revocation", async () => {
  const registered = await post("/register", {
    name: "Test Customer",
    email: "logout@example.com",
    password,
  });
  const result = await request("/logout", {
    method: "POST",
    headers: { authorization: `Bearer ${registered.body.token}` },
  });

  assert.equal(result.status, 200);
  assert.match(result.body.message, /remains valid until it expires/);
  assert.equal(auditEvents.at(-1).action, "USER_LOGOUT");
});
