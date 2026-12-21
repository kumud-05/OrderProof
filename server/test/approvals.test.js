import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import express from "express";
import mongoose from "mongoose";
import { createApprovalRouter } from "../src/routes/approvalRoutes.js";

const customerId = new mongoose.Types.ObjectId();
const otherCustomerId = new mongoose.Types.ObjectId();
const staffId = new mongoose.Types.ObjectId();
const orderId = new mongoose.Types.ObjectId();
const revisionId = new mongoose.Types.ObjectId();

let orders;
let revisions;
let transactionTail;
const auditEvents = [];

const queryResult = (value) => {
  const query = {
    select() { return query; },
    session() { return query; },
    populate() { return query; },
    sort() { return query; },
    then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
  };
  return query;
};

const isMatch = (record, query) => {
  for (const [key, expected] of Object.entries(query)) {
    if (key === "$or") {
      if (!expected.some((clause) => isMatch(record, clause))) return false;
      continue;
    }
    if (expected && typeof expected === "object" && "$in" in expected) {
      if (!expected.$in.some((item) => item.toString() === record[key]?.toString())) return false;
      continue;
    }
    if (expected && typeof expected === "object" && "$exists" in expected) {
      if ((record[key] !== undefined) !== expected.$exists) return false;
      continue;
    }
    if (record[key]?.toString() !== expected?.toString()) return false;
  }
  return true;
};

const fakeOrderModel = {
  find(query) {
    return queryResult(orders.filter((order) => isMatch(order, query)));
  },
  findOne(query) {
    return queryResult(orders.find((order) => isMatch(order, query)) ?? null);
  },
};

const fakeRevisionModel = {
  find(query) {
    const list = revisions.filter(
      (revision) =>
        isMatch(revision, { order: query.order }) &&
        (query.$or ? query.$or.some((clause) => isMatch(revision, clause)) : true)
    );
    return queryResult(list);
  },
  findById(id) {
    return queryResult(revisions.find((revision) => revision._id.toString() === id) ?? null);
  },
  findOne(query) {
    return queryResult(revisions.find((revision) => isMatch(revision, query)) ?? null);
  },
  async findOneAndUpdate(query, update) {
    const revision = revisions.find((item) => isMatch(item, query));
    if (!revision) return null;
    Object.assign(revision, update.$set);
    return revision;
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
    "/api/approvals",
    createApprovalRouter({
      Order: fakeOrderModel,
      Revision: fakeRevisionModel,
      audit: async (event) => auditEvents.push(event),
      startSession,
      now: () => new Date("2026-12-21T00:00:00.000Z"),
      authenticate: (req, _res, next) => {
        const role = req.get("x-test-role");
        const userId = req.get("x-test-user");
        req.user = {
          id: userId,
          _id: userId,
          role,
        };
        next();
      },
    })
  );
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/approvals`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
});

beforeEach(() => {
  orders = [
    {
      _id: orderId,
      customer: customerId,
      isArchived: false,
      specifications: { color: "red", size: "small" },
      markModified() {},
      async save() { return this; },
    },
  ];
  revisions = [
    {
      _id: revisionId,
      order: orderId,
      versionNumber: 1,
      previousSpecifications: { color: "red", size: "small" },
      newSpecifications: { color: "blue", size: "small" },
      createdBy: staffId,
      status: "Pending",
      approvalStatus: "PENDING",
      reviewedBy: null,
      reviewedAt: null,
      rejectionReason: null,
    },
  ];
  transactionTail = Promise.resolve();
  auditEvents.length = 0;
});

const request = async (path, { method = "GET", role = "Customer", user = customerId, body } = {}) => {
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

test("pending list includes only pending revisions belonging to the signed-in customer", async () => {
  revisions.push({
    ...revisions[0],
    _id: new mongoose.Types.ObjectId(),
    approvalStatus: "APPROVED",
    status: "Approved",
  });
  const result = await request("/pending");

  assert.equal(result.status, 200);
  assert.equal(result.body.revisions.length, 1);
  assert.equal(result.body.revisions[0].approvalStatus, "PENDING");
});

test("the assigned customer can retrieve a revision, while another customer cannot", async () => {
  const visible = await request(`/${revisionId}`);
  const hidden = await request(`/${revisionId}`, { user: otherCustomerId });

  assert.equal(visible.status, 200);
  assert.equal(hidden.status, 404);
});

test("approval atomically records reviewer/time and applies proposed specifications", async () => {
  const result = await request(`/${revisionId}/approve`, { method: "PATCH" });

  assert.equal(result.status, 200);
  assert.equal(revisions[0].approvalStatus, "APPROVED");
  assert.equal(revisions[0].status, "Approved");
  assert.equal(revisions[0].reviewedBy.toString(), customerId.toString());
  assert.equal(revisions[0].reviewedAt.toISOString(), "2026-12-21T00:00:00.000Z");
  assert.deepEqual(orders[0].specifications, { color: "blue", size: "small" });
  assert.equal(auditEvents[0].action, "REVISION_APPROVED");
});

test("rejection requires a reason and leaves current specifications unchanged", async () => {
  const invalid = await request(`/${revisionId}/reject`, {
    method: "PATCH",
    body: { rejectionReason: " " },
  });
  const rejected = await request(`/${revisionId}/reject`, {
    method: "PATCH",
    body: { rejectionReason: "Color is not correct" },
  });

  assert.equal(invalid.status, 400);
  assert.equal(rejected.status, 200);
  assert.equal(revisions[0].approvalStatus, "REJECTED");
  assert.equal(revisions[0].rejectionReason, "Color is not correct");
  assert.equal(revisions[0].reviewedBy.toString(), customerId.toString());
  assert.deepEqual(orders[0].specifications, { color: "red", size: "small" });
  assert.equal(auditEvents.length, 1);
  assert.equal(auditEvents[0].action, "REVISION_REJECTED");
});

test("Staff cannot decide a revision", async () => {
  const result = await request(`/${revisionId}/approve`, {
    method: "PATCH",
    role: "Staff",
    user: staffId,
  });
  assert.equal(result.status, 403);
});

test("a customer cannot decide a revision belonging to another customer", async () => {
  const wrongCustomer = await request(`/${revisionId}/approve`, {
    method: "PATCH",
    user: otherCustomerId,
  });
  assert.equal(wrongCustomer.status, 404);
  assert.equal(revisions[0].approvalStatus, "PENDING");
  assert.deepEqual(orders[0].specifications, { color: "red", size: "small" });
});

test("a decided revision cannot be decided again", async () => {
  const first = await request(`/${revisionId}/approve`, { method: "PATCH" });
  const second = await request(`/${revisionId}/reject`, {
    method: "PATCH",
    body: { rejectionReason: "Changed my mind" },
  });

  assert.equal(first.status, 200);
  assert.equal(second.status, 409);
  assert.equal(revisions[0].approvalStatus, "APPROVED");
  assert.deepEqual(orders[0].specifications, { color: "blue", size: "small" });
});

test("simultaneous approve and reject requests result in only one decision", async () => {
  const [approved, rejected] = await Promise.all([
    request(`/${revisionId}/approve`, { method: "PATCH" }),
    request(`/${revisionId}/reject`, {
      method: "PATCH",
      body: { rejectionReason: "Please keep the original" },
    }),
  ]);
  const statuses = [approved.status, rejected.status].sort();

  assert.deepEqual(statuses, [200, 409]);
  assert.equal(auditEvents.length, 1);
  assert.ok(["APPROVED", "REJECTED"].includes(revisions[0].approvalStatus));
  if (revisions[0].approvalStatus === "APPROVED") {
    assert.deepEqual(orders[0].specifications, { color: "blue", size: "small" });
  } else {
    assert.deepEqual(orders[0].specifications, { color: "red", size: "small" });
  }
});

test("approval refuses stale proposals without deciding or overwriting newer specifications", async () => {
  orders[0].specifications = { color: "green", size: "large" };
  const result = await request(`/${revisionId}/approve`, { method: "PATCH" });

  assert.equal(result.status, 409);
  assert.equal(result.body.staleRevision, true);
  assert.equal(revisions[0].approvalStatus, "PENDING");
  assert.deepEqual(orders[0].specifications, { color: "green", size: "large" });
  assert.equal(auditEvents.length, 0);
});
