import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import express from "express";
import mongoose from "mongoose";
import { createAuditRouter } from "../src/routes/auditRoutes.js";
import { createAuditController } from "../src/controllers/auditController.js";
import { createAuditService } from "../src/services/auditService.js";

const adminId = new mongoose.Types.ObjectId();
const staffId = new mongoose.Types.ObjectId();
const otherStaffId = new mongoose.Types.ObjectId();
const customerId = new mongoose.Types.ObjectId();
const otherCustomerId = new mongoose.Types.ObjectId();
const ownOrderId = new mongoose.Types.ObjectId();
const otherOrderId = new mongoose.Types.ObjectId();
let logs;
let orders;

const valueAt = (object, path) => path.split(".").reduce((value, key) => value?.[key], object);

const matches = (record, query) => Object.entries(query).every(([key, expected]) => {
  if (key === "$and") return expected.every((clause) => matches(record, clause));
  if (key === "$or") return expected.some((clause) => matches(record, clause));
  const actual = valueAt(record, key);
  if (expected && typeof expected === "object" && "$in" in expected) {
    return expected.$in.some((item) => item.toString() === actual?.toString());
  }
  if (expected instanceof Date || (expected && typeof expected === "object" && ("$gte" in expected || "$lte" in expected))) {
    const date = new Date(actual).getTime();
    return (!expected.$gte || date >= expected.$gte.getTime()) &&
      (!expected.$lte || date <= expected.$lte.getTime());
  }
  return actual?.toString() === expected?.toString();
});

const fakeQuery = (getRows) => {
  const chain = {
    populate() { return chain; },
    sort() { return chain; },
    skip(amount) { chain.offset = amount; return chain; },
    limit(amount) { chain.count = amount; return chain; },
    select() { return chain; },
    then(resolve, reject) {
      let result = [...getRows()];
      if (chain.offset) result = result.slice(chain.offset);
      if (chain.count !== undefined) result = result.slice(0, chain.count);
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  return chain;
};

const fakeAuditModel = {
  find(query) {
    return fakeQuery(() => logs.filter((log) => matches(log, query)));
  },
  async countDocuments(query) {
    return logs.filter((log) => matches(log, query)).length;
  },
};

const fakeOrderModel = {
  find(query) {
    return fakeQuery(() => orders.filter((order) => matches(order, query)));
  },
  findOne(query) {
    const result = () => orders.find((order) => matches(order, query)) ?? null;
    const chain = {
      select() { return chain; },
      then(resolve, reject) { return Promise.resolve(result()).then(resolve, reject); },
    };
    return chain;
  },
};

let server;
let baseUrl;

before(async () => {
  const app = express();
  const authenticate = (req, _res, next) => {
    const role = req.get("x-test-role");
    const userId = req.get("x-test-user");
    req.user = { id: userId, _id: userId, role };
    next();
  };
  app.use(
    "/api/audit-logs",
    createAuditRouter({
      AuditLog: fakeAuditModel,
      Order: fakeOrderModel,
      authenticate,
    })
  );
  const auditController = createAuditController({
    AuditLog: fakeAuditModel,
    Order: fakeOrderModel,
  });
  app.get("/api/orders/:orderId/audit-logs", authenticate, auditController.orderHistory);
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/audit-logs`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
});

beforeEach(() => {
  orders = [
    { _id: ownOrderId, customer: customerId, createdBy: staffId, isArchived: false },
    { _id: otherOrderId, customer: otherCustomerId, createdBy: otherStaffId, isArchived: false },
  ];
  logs = [
    {
      actor: staffId,
      action: "ORDER_CREATED",
      entityType: "Order",
      entityId: ownOrderId,
      metadata: { orderId: ownOrderId.toString() },
      timestamp: new Date("2026-12-20T08:00:00.000Z"),
    },
    {
      actor: customerId,
      action: "REVISION_APPROVED",
      entityType: "Revision",
      entityId: new mongoose.Types.ObjectId(),
      metadata: { orderId: ownOrderId.toString(), revisionVersion: 1 },
      timestamp: new Date("2026-12-20T09:00:00.000Z"),
    },
    {
      actor: otherStaffId,
      action: "ORDER_CREATED",
      entityType: "Order",
      entityId: otherOrderId,
      metadata: { orderId: otherOrderId.toString() },
      timestamp: new Date("2026-12-20T10:00:00.000Z"),
    },
    {
      actor: otherCustomerId,
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: otherCustomerId,
      metadata: {},
      timestamp: new Date("2026-12-20T11:00:00.000Z"),
    },
    {
      actor: customerId,
      action: "USER_LOGIN",
      entityType: "User",
      entityId: customerId,
      metadata: {},
      timestamp: new Date("2026-12-20T12:00:00.000Z"),
    },
  ];
});

const request = async (path = "", { role = "Admin", user = adminId, method = "GET" } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "x-test-role": role,
      "x-test-user": user.toString(),
    },
  });
  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  return { status: response.status, body };
};

test("Admin receives filterable paginated audit history", async () => {
  const result = await request("?action=ORDER_CREATED&page=1&limit=1");
  assert.equal(result.status, 200);
  assert.equal(result.body.logs.length, 1);
  assert.equal(result.body.pagination.total, 2);
  assert.equal(result.body.pagination.pages, 2);
});

test("Customers see only events from their own activity and assigned orders", async () => {
  const result = await request("", { role: "Customer", user: customerId });
  assert.equal(result.status, 200);
  assert.equal(result.body.logs.length, 3);
  assert.ok(result.body.logs.every((log) =>
    log.actor.toString() !== otherCustomerId.toString() &&
    log.metadata.orderId !== otherOrderId.toString()
  ));
});

test("Staff see only their own activity and orders they created", async () => {
  const result = await request("", { role: "Staff", user: staffId });
  assert.equal(result.status, 200);
  assert.equal(result.body.logs.length, 2);
  assert.equal(result.body.logs[0].entityId.toString(), ownOrderId.toString());
});

test("order activity is limited to users who can access that order", async () => {
  const path = `/api/orders/${ownOrderId}/audit-logs`;
  const customerResponse = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    headers: {
      "x-test-role": "Customer",
      "x-test-user": customerId.toString(),
    },
  });
  const foreignResponse = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    headers: {
      "x-test-role": "Customer",
      "x-test-user": otherCustomerId.toString(),
    },
  });
  const result = await customerResponse.json();
  assert.equal(customerResponse.status, 200);
  assert.equal(result.logs.length, 2);
  assert.ok(result.logs.every((log) => log.action !== "USER_LOGIN"));
  assert.ok(result.logs.every((log) =>
    ["ORDER_CREATED", "ORDER_UPDATED", "ORDER_STATUS_CHANGED", "ORDER_ARCHIVED",
      "ORDER_RESTORED", "ORDER_DELETED", "REVISION_CREATED", "REVISION_APPROVED",
      "REVISION_REJECTED"].includes(log.action)
  ));
  assert.equal(foreignResponse.status, 404);
});

test("audit API rejects invalid filters and provides no mutation endpoint", async () => {
  const invalid = await request("?page=0");
  const mutation = await request("", { method: "DELETE" });
  assert.equal(invalid.status, 400);
  assert.equal(mutation.status, 404);
});

test("audit service filters unsafe metadata and rejects unknown event actions", async () => {
  const saved = [];
  const audit = createAuditService({
    AuditLog: { async create(input) { saved.push(input); return input; } },
  });
  await audit.record({
    actor: staffId,
    action: "ORDER_UPDATED",
    entityType: "Order",
    entityId: ownOrderId,
    description: "Order updated.",
    metadata: {
      orderId: ownOrderId.toString(),
      passwordHash: "must-not-be-recorded",
      token: "must-not-be-recorded",
      customerEmail: "private@example.com",
    },
  });
  assert.deepEqual(saved[0].metadata, { orderId: ownOrderId.toString() });
  await assert.rejects(() => audit.record({
    actor: staffId,
    action: "UNSUPPORTED",
    entityType: "Order",
    entityId: ownOrderId,
    description: "Invalid",
  }), /Unsupported audit action/);
});
