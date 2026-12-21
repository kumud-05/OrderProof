import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import express from "express";
import mongoose from "mongoose";
import { createOrderRouter } from "../src/routes/orderRoutes.js";
import { createOrderSchema, updateOrderSchema } from "../src/validators/orderSchemas.js";

const customerId = new mongoose.Types.ObjectId();
const otherCustomerId = new mongoose.Types.ObjectId();
const staffId = new mongoose.Types.ObjectId();
const adminId = new mongoose.Types.ObjectId();
const orderId = new mongoose.Types.ObjectId();

let orders = [];
const auditEvents = [];
const users = [
  { _id: customerId, id: customerId.toString(), name: "Customer One", email: "customer@example.com", role: "Customer" },
  { _id: otherCustomerId, id: otherCustomerId.toString(), name: "Customer Two", email: "other@example.com", role: "Customer" },
  { _id: staffId, id: staffId.toString(), name: "Staff One", email: "staff@example.com", role: "Staff" },
  { _id: adminId, id: adminId.toString(), name: "Admin One", email: "admin@example.com", role: "Admin" },
];

const populateOrder = (order) => ({
  ...order,
  customer: users.find((user) => user.id === order.customer?.toString()) ?? order.customer,
  createdBy: users.find((user) => user.id === order.createdBy?.toString()) ?? order.createdBy,
});

const matchesScope = (order, query) => {
  if (query.customer && order.customer.toString() !== query.customer.toString()) return false;
  if (query.createdBy && order.createdBy.toString() !== query.createdBy.toString()) return false;
  if (query._id && order._id.toString() !== query._id.toString()) return false;
  if (query.isArchived !== undefined && order.isArchived !== query.isArchived) return false;
  if (query.status && order.status !== query.status) return false;
  if (query.$or) {
    const matchesText = query.$or.some((clause) => {
      const [field, condition] = Object.entries(clause)[0];
      return new RegExp(condition.$regex, condition.$options).test(order[field] ?? "");
    });
    if (!matchesText) return false;
  }
  return true;
};

const fakeQuery = (initial) => {
  let data = initial;
  const chain = {
    populate() { return chain; },
    sort() { return chain; },
    skip(value) { chain.skipped = value; return chain; },
    limit(value) { chain.limited = value; return chain; },
    then(resolve, reject) {
      let result = [...data];
      if (chain.skipped) result = result.slice(chain.skipped);
      if (chain.limited) result = result.slice(0, chain.limited);
      return Promise.resolve(result.map(populateOrder)).then(resolve, reject);
    },
  };
  return chain;
};

const fakeOrderModel = {
  async create(input) {
    const order = {
      ...input,
      _id: new mongoose.Types.ObjectId(),
      orderNumber: `OP-${new mongoose.Types.ObjectId().toString().slice(-8).toUpperCase()}`,
      status: "Draft",
      isArchived: false,
      archivedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      async save() { return this; },
      async populate() { return populateOrder(this); },
    };
    orders.push(order);
    return order;
  },
  find(query) {
    return fakeQuery(orders.filter((order) => matchesScope(order, query)));
  },
  async countDocuments(query) {
    return orders.filter((order) => matchesScope(order, query)).length;
  },
  findOne(query) {
    const order = orders.find((entry) => matchesScope(entry, query));
    return {
      populate: async () => (order ? populateOrder(order) : null),
      then: async (resolve, reject) => Promise.resolve(order ? populateOrder(order) : null).then(resolve, reject),
    };
  },
  findById(id) {
    const order = orders.find((entry) => entry._id.toString() === id?.toString());
    if (!order) return null;
    const chain = {
      populate() { return chain; },
      then(resolve, reject) {
        return Promise.resolve(populateOrder(order)).then(resolve, reject);
      },
    };
    order.populate = () => chain;
    return order;
  },
};

const fakeUserModel = {
  find(query) {
    const data = users.filter((user) => !query?.role || user.role === query.role);
    return fakeQuery(data);
  },
  async findOne(query) {
    return users.find((user) =>
      (!query._id || user._id.toString() === query._id.toString()) &&
      (!query.role || user.role === query.role)
    ) ?? null;
  },
};

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());
  app.use(
    "/api/orders",
    createOrderRouter({
      Order: fakeOrderModel,
      User: fakeUserModel,
      audit: async (event) => auditEvents.push(event),
      authenticate: (req, _res, next) => {
        const role = req.get("x-test-role");
        const id = req.get("x-test-user");
        req.user = users.find((user) => user.role === role && user.id === id);
        if (!req.user) req.user = users.find((user) => user.role === role);
        next();
      },
    })
  );
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/orders`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
});

beforeEach(() => {
  orders = [];
  auditEvents.length = 0;
});

const request = async (path, { method = "GET", role = "Customer", user, body } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      "x-test-role": role,
      "x-test-user": user,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: await response.json() };
};

test("create schema validates quote, quantity and deadline", () => {
  const valid = createOrderSchema.safeParse({
    customerId: customerId.toString(),
    title: "Printed labels",
    description: "",
    specifications: { color: "Blue", material: "Mesh", size: "Medium" },
    quantity: 50,
    quotation: 125.5,
    deadline: "2030-01-31",
  });
  const invalid = createOrderSchema.safeParse({
    customerId: customerId.toString(),
    title: "Labels",
    quantity: 0,
    quotation: -1,
    deadline: "bad-date",
  });
  assert.equal(valid.success, true);
  assert.equal(invalid.success, false);
});

test("update schema rejects empty updates", () => {
  assert.equal(updateOrderSchema.safeParse({}).success, false);
});

test("Staff can create and list an order for a Customer", async () => {
  const created = await request("", {
    method: "POST",
    role: "Staff",
    user: staffId.toString(),
    body: {
      customerId: customerId.toString(),
      title: "Printed labels",
      description: "Blue labels",
      specifications: { color: "Blue", material: "Mesh", size: "Medium" },
      quantity: 50,
      quotation: 125.5,
      deadline: "2030-01-31",
    },
  });
  assert.equal(created.status, 201);
  assert.match(created.body.order.orderNumber, /^OP-[A-F0-9]{8}$/);
  assert.deepEqual(created.body.order.specifications, {
    color: "Blue",
    material: "Mesh",
    size: "Medium",
  });
  assert.equal(auditEvents[0].action, "ORDER_CREATED");

  const listed = await request("", { role: "Staff", user: staffId.toString() });
  assert.equal(listed.status, 200);
  assert.equal(listed.body.orders.length, 1);
});

test("Customers can only see their own orders", async () => {
  orders = [
    {
      _id: orderId,
      orderNumber: "OP-12345678",
      customer: customerId,
      createdBy: staffId,
      title: "Owned order",
      description: "",
      quantity: 1,
      quotation: 10,
      deadline: new Date("2030-01-31"),
      status: "Open",
      isArchived: false,
      archivedAt: null,
      async save() { return this; },
    },
    {
      ...({
        _id: new mongoose.Types.ObjectId(),
        orderNumber: "OP-87654321",
        customer: otherCustomerId,
        createdBy: staffId,
        title: "Other order",
        description: "",
        quantity: 1,
        quotation: 10,
        deadline: new Date("2030-01-31"),
        status: "Open",
        isArchived: false,
        archivedAt: null,
      }),
      async save() { return this; },
    },
  ];

  const own = await request(`/${orderId}`, { role: "Customer", user: customerId.toString() });
  const denied = await request(`/${new mongoose.Types.ObjectId()}`, {
    role: "Customer",
    user: customerId.toString(),
  });
  const list = await request("", { role: "Customer", user: customerId.toString() });

  assert.equal(own.status, 200);
  assert.equal(denied.status, 404);
  assert.equal(list.body.orders.length, 1);
});

test("customers cannot retrieve another customer's order by ID", async () => {
  const foreignOrder = {
    _id: new mongoose.Types.ObjectId(),
    orderNumber: "OP-FOREIGN01",
    customer: otherCustomerId,
    createdBy: staffId,
    title: "Private order",
    description: "",
    quantity: 1,
    quotation: 10,
    deadline: new Date("2030-01-31"),
    status: "Open",
    isArchived: false,
    archivedAt: null,
    async save() { return this; },
  };
  orders = [foreignOrder];

  const denied = await request(`/${foreignOrder._id}`, {
    role: "Customer",
    user: customerId.toString(),
  });

  assert.equal(denied.status, 404);
});

test("non-Admins cannot retrieve, update, or change status of archived orders", async () => {
  const archivedOrder = {
    _id: orderId,
    orderNumber: "OP-ARCHIVED1",
    customer: customerId,
    createdBy: staffId,
    title: "Archived order",
    description: "",
    quantity: 2,
    quotation: 20,
    deadline: new Date("2030-01-31"),
    status: "Open",
    isArchived: true,
    archivedAt: new Date(),
    async save() { return this; },
  };
  orders = [archivedOrder];

  for (const role of ["Customer", "Staff"]) {
    const user = role === "Customer" ? customerId : staffId;
    const detail = await request(`/${orderId}`, { role, user: user.toString() });
    const update = await request(`/${orderId}`, {
      method: "PATCH",
      role,
      user: user.toString(),
      body: { title: "Should not update" },
    });
    const status = await request(`/${orderId}/status`, {
      method: "PATCH",
      role,
      user: user.toString(),
      body: { status: "Completed" },
    });
    assert.equal(detail.status, 404);
    assert.equal(update.status, role === "Customer" ? 403 : 404);
    assert.equal(status.status, role === "Customer" ? 403 : 404);
  }

  const adminDetail = await request(`/${orderId}`, {
    role: "Admin",
    user: adminId.toString(),
  });
  assert.equal(adminDetail.status, 200);
  assert.equal(adminDetail.body.order.isArchived, true);
});

test("order listing supports literal search, status filters and pagination", async () => {
  orders = [
    {
      _id: new mongoose.Types.ObjectId(),
      orderNumber: "OP-LITERAL1",
      customer: customerId,
      createdBy: staffId,
      title: "Batch 100% complete",
      description: "",
      quantity: 1,
      quotation: 10,
      deadline: new Date("2030-01-31"),
      status: "Open",
      isArchived: false,
      archivedAt: null,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      orderNumber: "OP-LITERAL2",
      customer: customerId,
      createdBy: staffId,
      title: "Batch 1000 complete",
      description: "",
      quantity: 1,
      quotation: 10,
      deadline: new Date("2030-01-31"),
      status: "Completed",
      isArchived: false,
      archivedAt: null,
    },
  ];

  const literal = await request("?search=100%25&status=Open", {
    role: "Customer",
    user: customerId.toString(),
  });
  const paginated = await request("?page=1&limit=1", {
    role: "Customer",
    user: customerId.toString(),
  });

  assert.equal(literal.status, 200);
  assert.equal(literal.body.orders.length, 1);
  assert.equal(literal.body.orders[0].orderNumber, "OP-LITERAL1");
  assert.equal(paginated.body.orders.length, 1);
  assert.equal(paginated.body.pagination.total, 2);
  assert.equal(paginated.body.pagination.pages, 2);
});

test("Staff cannot update or access another Staff member's order", async () => {
  const foreignId = new mongoose.Types.ObjectId();
  orders = [{
    _id: foreignId,
    orderNumber: "OP-FOREIGN",
    customer: customerId,
    createdBy: adminId,
    title: "Admin order",
    description: "",
    quantity: 2,
    quotation: 20,
    deadline: new Date("2030-01-31"),
    status: "Open",
    isArchived: false,
    archivedAt: null,
    async save() { return this; },
  }];

  const detail = await request(`/${foreignId}`, { role: "Staff", user: staffId.toString() });
  const update = await request(`/${foreignId}`, {
    method: "PATCH",
    role: "Staff",
    user: staffId.toString(),
    body: { title: "Unauthorized change" },
  });

  assert.equal(detail.status, 404);
  assert.equal(update.status, 404);
});

test("Admin can oversee and update status for all orders", async () => {
  const id = new mongoose.Types.ObjectId();
  orders = [{
    _id: id,
    orderNumber: "OP-ADMIN01",
    customer: customerId,
    createdBy: staffId,
    title: "Admin-managed order",
    description: "",
    quantity: 2,
    quotation: 20,
    deadline: new Date("2030-01-31"),
    status: "Open",
    isArchived: false,
    archivedAt: null,
    async save() { return this; },
  }];

  const updated = await request(`/${id}/status`, {
    method: "PATCH",
    role: "Admin",
    user: adminId.toString(),
    body: { status: "Completed" },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.order.status, "Completed");
});

test("Only Admin can archive and restore orders", async () => {
  const id = new mongoose.Types.ObjectId();
  orders = [{
    _id: id,
    orderNumber: "OP-ARCHIVE",
    customer: customerId,
    createdBy: staffId,
    title: "Archivable order",
    description: "",
    quantity: 2,
    quotation: 20,
    deadline: new Date("2030-01-31"),
    status: "Open",
    isArchived: false,
    archivedAt: null,
    async save() { return this; },
  }];

  const denied = await request(`/${id}/archive`, {
    method: "PATCH",
    role: "Staff",
    user: staffId.toString(),
    body: { isArchived: true },
  });
  const archived = await request(`/${id}/archive`, {
    method: "PATCH",
    role: "Admin",
    user: adminId.toString(),
    body: { isArchived: true },
  });
  const archivedList = await request("?archived=true", { role: "Admin", user: adminId.toString() });
  const restored = await request(`/${id}/archive`, {
    method: "PATCH",
    role: "Admin",
    user: adminId.toString(),
    body: { isArchived: false },
  });

  assert.equal(denied.status, 403);
  assert.equal(archived.status, 200);
  assert.deepEqual(
    auditEvents.map((event) => event.action),
    ["ORDER_ARCHIVED", "ORDER_RESTORED"]
  );
  assert.equal(archived.body.order.isArchived, true);
  assert.equal(archivedList.body.orders.length, 1);
  assert.equal(restored.status, 200);
  assert.equal(restored.body.order.archivedAt, null);
});
