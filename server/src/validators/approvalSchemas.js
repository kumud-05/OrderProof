import { z } from "zod";

export const rejectRevisionSchema = z.object({
  rejectionReason: z.string().trim().min(3).max(1000),
});
