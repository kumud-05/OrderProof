import { z } from "zod";

export const createRevisionSchema = z.object({
  newSpecifications: z.record(z.string(), z.unknown()),
  changeSummary: z.string().trim().min(3).max(1000),
});

export const listRevisionSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
