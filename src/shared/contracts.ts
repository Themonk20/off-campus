import { z } from "zod";

export const pilotLimits = z.strictObject({
  dailySends: z.number().int().min(1).max(20).default(10),
});

export const listQuery = z.strictObject({
  limit: z.coerce.number().int().min(1).max(50).default(25),
  cursor: z.string().min(1).max(2048).optional(),
});

// Approval and dispatch are separate operations. Verify ownership and
// snapshot freshness again on the server before reserving any send.
export const sendRequest = z.strictObject({
  approvalIds: z.array(z.uuid()).min(1).max(50)
    .refine(ids => new Set(ids).size === ids.length, "Duplicate approval"),
  requestKey: z.string().trim().min(1).max(128),
  confirmed: z.literal(true),
});

export type SendRequest = z.infer<typeof sendRequest>;
export type ApiSuccess<T> = { data: T; requestId: string };
