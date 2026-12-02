import { z } from "zod";

export const MONITOR_INTERVALS = [60, 300, 900] as const; // 1 / 5 / 15 minutes (PRD F-05)

export const createMonitorSchema = z.object({
  name: z.string().trim().min(1, "Give the monitor a name").max(120, "Name is too long"),
  url: z.string().trim().url("Enter a full URL, e.g. https://example.com").max(500, "URL is too long"),
  method: z.enum(["GET", "HEAD", "POST"]).default("GET"),
  intervalSec: z.coerce
    .number()
    .refine((v) => (MONITOR_INTERVALS as readonly number[]).includes(v), "Choose 1, 5 or 15 minutes"),
  timeoutMs: z.coerce.number().int().min(1000, "At least 1 second").max(30000, "At most 30 seconds").default(10000),
  expectedStatus: z.coerce.number().int().min(100, "Use a status between 100 and 599").max(599, "Use a status between 100 and 599").default(200),
  keyword: z
    .string()
    .trim()
    .max(200, "Keyword is too long")
    .optional()
    .transform((v) => (v ? v : null)),
});

export const updateMonitorSchema = z.object({
  paused: z.boolean(),
});

export type CreateMonitorInput = z.infer<typeof createMonitorSchema>;
