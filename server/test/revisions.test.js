import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import express from "express";
import mongoose from "mongoose";
import { createRevisionRouter } from "../src/routes/revisionRoutes.js";

const orderId = new mongoose.Types.ObjectId();
const customerId = new mongoose.Types.ObjectId();
const staffId = new mongoose.Types.ObjectId();
const adminId = new mongoose.Types.ObjectId();
const otherOrderId = new mongoose.Types.ObjectId();
const users = [
  { _id: customerId, id: customerId.toString(), name: "Customer", email: "customer@example.com", role: "Customer" },
  { _id: staffId, id: staffId.toString(), name: "Staff", email: "staff@example.com", role: "Staff" },
  { _id: adminId, id: adminId.toString(), name: "Admin", email: "admin@example.com", role: "Admin" },
];

let orders;
let revisions;
let transactionTail;
const auditEvents = [];

const orderQuery = (order) => {
  const query = {
    select() { return query; },
    session() { return query; },
    then(resolve, reject) { return Promise.resolve(order ?? null).then(resolve, reject); },
  };
  return query;
};

const revisionQuery = (revision) => {
  const query = {
    populate() { return query; },
    then(resolve, reject) { return Promise.resolve(revision ?? null).then(resolve, reject); },
  };
  return query;
};

const fakeOrderModel = {
  findOne(query) {
    const found = orders.find(
      (order) =>
        order._id.toString() === query._id.toString() &&
        order.isArchived === query.isArchived &&
        (!query.customer || order.customer.toString() === query.customer.toString()) &&
        (!query.createdBy || order.createdBy.toString() === query.createdBy.toString())
    );
    return orderQuery(found);
  },
  async findOneAndUpdate(query, update) {
    const order = orders.find(
      (item) =>
        item._id.toString() === query._id.toString() &&
        item.isArchived === query.isArchived &&
        (!query.customer || item.customer.toString() === query.customer.toString()) &&
        (!query.createdBy || item.createdBy.toString() === query.createdBy.toString())
    );
    if (!order) return null;
    order.revisionVersionCounter += update.$inc.revisionVersionCounter;
    return { revisionVersionCounter: order.revisionVersionCounter };
  },
};

const fakeRevisionModel = {
  async create(documents) {
    const created = documents.map((document) => ({
      ...document,
      previousSpecifications: structuredClone(document.previousSpecifications),
      newSpecifications: structuredClone(document.newSpecifications),
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    revisions.push(...created);
    return created;
  },
  find(query) {
    let rows = revisions.filter(
      (revision) => revision.order.toString() === query.order.toString()
    );
    const chain = {
      populate() { return chain; },
      sort() {
        rows = [...rows].sort((a, b) => b.versionNumber - a.versionNumber);
        return chain;
      },
      skip(amount) { chain.offset = amount; return chain; },
      limit(amount) { chain.count = amount; return chain; },
      then(resolve, reject) {
        let result = rows.slice(chain.offset ?? 0);
        if (chain.count !== undefined) result = result.slice(0, chain.count);
        return Promise.resolve(result).then(resolve, reject);
      },
    };
    return chain;
  },
  async countDocuments(query) {
    return revisions.filter((revision) => revision.order.toString() === query.order.toString()).length;
  },
  findOne(query) {
    const revision = revisions.find(
      (entry) =>
        entry._id.toString() === query._id.toString() &&
        entry.order.toString() === query.order.toString()
    );
    return revisionQuery(revision);
  },
};

const startSession = async () => ({
  async withTransaction(callback) {
    const prior = transactionTail;
    let release;
    transactionTail = new Promise((resolve) => { release = resolve; });
    await prior;
    try {
      await callback();
    } finally {
      release();
    }
  },
  async endSession() {},
});

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use(
    "/api/orders/:orderId/revisions",
    createRevisionRouter({
      Order: fakeOrderModel,
      Revision: fakeRevisionModel,
      audit: async (event) => auditEvents.push(event),
      startSession,
      authenticate: (req, _res, next) => {
        const role = req.get("x-test-role");
        const id = req.get("x-test-user");
        req.user = users.find((user) => user.role === role && user.id === id);
        next();
      },
    })
  );
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/orders/${orderId}/revisions`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
});

beforeEach(() => {
  orders = [{
    _id: orderId,
    customer: customerId,
    createdBy: staffId,
    isArchived: false,
    specifications: { size: "small", color: "red" },
    revisionVersionCounter: 0,
  }];
  revisions = [];
  transactionTail = Promise.resolve();
  auditEvents.length = 0;
});

const request = async (path, { method = "GET", role = "Staff", user = staffId, body } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      "x-test-role": role,
      "x-test-user": user.toString(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: await response.json() };
};

test("revision proposals increment sequential versions and preserve immutable snapshots", async () => {
  const first = await request("", {
    method: "POST",
    body: {
      newSpecifications: { size: "medium", color: "red" },
      changeSummary: "Increase the label size",
    },
  });
  const second = await request("", {
    method: "POST",
    body: {
      newSpecifications: { size: "large", color: "blue" },
      changeSummary: "Increase size and change color",
    },
  });

  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.equal(first.body.revision.versionNumber, 1);
  assert.equal(second.body.revision.versionNumber, 2);
  assert.deepEqual(first.body.revision.previousSpecifications, { size: "small", color: "red" });
  assert.deepEqual(first.body.revision.newSpecifications, { size: "medium", color: "red" });
  assert.deepEqual(revisions[0].newSpecifications, { size: "medium", color: "red" });
  assert.deepEqual(orders[0].specifications, { size: "small", color: "red" });
  assert.deepEqual(
    auditEvents.map((event) => event.action),
    ["REVISION_CREATED", "REVISION_CREATED"]
  );
});

test("concurrent proposals receive distinct sequential version numbers", async () => {
  const proposals = Array.from({ length: 8 }, (_, index) =>
    request("", {
      method: "POST",
      body: {
        newSpecifications: { quantity: index + 1 },
        changeSummary: `Change proposed ${index + 1}`,
      },
    })
  );
  const results = await Promise.all(proposals);

  assert.ok(results.every((result) => result.status === 201));
  assert.deepEqual(
    results.map((result) => result.body.revision.versionNumber).sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6, 7, 8]
  );
  assert.equal(new Set(revisions.map((revision) => revision.versionNumber)).size, 8);
});

test("revision history lists newest first and details remain accessible", async () => {
  await request("", {
    method: "POST",
    body: { newSpecifications: { size: "medium" }, changeSummary: "Increase label size" },
  });
  const list = await request("");
  const revisionId = list.body.revisions[0]._id;
  const detail = await request(`/${revisionId}`);

  assert.equal(list.status, 200);
  assert.equal(list.body.revisions.length, 1);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.revision.versionNumber, 1);
});

test("comparison identifies fields changed between snapshots", async () => {
  const proposal = await request("", {
    method: "POST",
    body: {
      newSpecifications: { size: "medium", color: "blue", finish: "matte" },
      changeSummary: "Change size, color, and finish",
    },
  });
  const compare = await request(`/${proposal.body.revision._id}/compare`);

  assert.equal(compare.status, 200);
  assert.deepEqual(
    compare.body.changedFields.map((field) => field.field).sort(),
    ["color", "finish", "size"]
  );
});

test("Customers may view only their own order revisions and cannot create them", async () => {
  const forbidden = await request("", {
    method: "POST",
    role: "Customer",
    user: customerId,
    body: { newSpecifications: { size: "large" }, changeSummary: "Propose a size change" },
  });
  const visible = await request("", {
    role: "Customer",
    user: customerId,
  });

  assert.equal(forbidden.status, 403);
  assert.equal(visible.status, 200);
});

test("Users cannot access revisions by substituting another order or a foreign order ID", async () => {
  const created = await request("", {
    method: "POST",
    body: { newSpecifications: { size: "large" }, changeSummary: "Increase label size" },
  });
  const foreignRevision = await request(`/${created.body.revision._id}`, {
    method: "GET",
  });

  assert.equal(foreignRevision.status, 200);

  const foreignOrderApp = express();
  foreignOrderApp.use(express.json());
  foreignOrderApp.use(
    "/api/orders/:orderId/revisions",
    createRevisionRouter({
      Order: fakeOrderModel,
      Revision: fakeRevisionModel,
      audit: async () => {},
      startSession,
      authenticate: (req, _res, next) => {
        req.user = users.find((user) => user.role === "Customer");
        next();
      },
    })
  );
  const foreignServer = foreignOrderApp.listen(0);
  await new Promise((resolve) => foreignServer.once("listening", resolve));
  try {
    const response = await fetch(
      `http://127.0.0.1:${foreignServer.address().port}/api/orders/${otherOrderId}/revisions/${created.body.revision._id}`
    );
    assert.equal(response.status, 404);
  } finally {
    await new Promise((resolve) => foreignServer.close(resolve));
  }
});

test("invalid proposal data is rejected", async () => {
  const response = await request("", {
    method: "POST",
    body: { newSpecifications: ["not", "an", "object"], changeSummary: "x" },
  });
  assert.equal(response.status, 400);
  assert.equal(auditEvents.length, 0);
});
