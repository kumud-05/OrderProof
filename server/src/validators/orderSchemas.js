import { z } from "zod";

export const orderStatusSchema = z.enum([
  "Draft",
  "Open",
  "In Progress",
  "Completed",
  "Cancelled",
]);

export const createOrderSchema = z.object({
  customerId: z.string().regex(/^[a-f\d]{24}$/i),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional().default(""),
  specifications: z.record(z.string(), z.unknown()).optional().default({}),
  quantity: z.number().int().positive(),
  quotation: z.number().finite().nonnegative(),
  deadline: z.string().datetime({ offset: true }).or(z.string().date()),
});

export const updateOrderSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  specifications: z.record(z.string(), z.unknown()).optional(),
  quantity: z.number().int().positive().optional(),
  quotation: z.number().finite().nonnegative().optional(),
  deadline: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  customerId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: "At least one order field must be provided.",
});

export const statusOrderSchema = z.object({
  status: orderStatusSchema,
});

export const archiveOrderSchema = z.object({
  isArchived: z.boolean(),
});

export const listOrderSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().trim().max(160).optional(),
  status: orderStatusSchema.optional(),
  archived: z.enum(["true", "false"]).optional(),
  deleted: z.enum(["true", "false"]).optional(),
});
