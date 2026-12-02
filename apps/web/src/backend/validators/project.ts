import { z } from "zod";

export const PROJECT_TYPES = ["web_app", "api", "full_stack", "website", "mobile", "other"] as const;
export const PROJECT_ICONS = ["code", "server", "layers", "rocket", "globe", "car", "user", "smartphone", "cart", "book"] as const;

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((v) => (v ? v : null));

export const projectSchema = z.object({
  name: z.string().trim().min(1, "Give the project a name").max(120, "Name is too long"),
  description: optionalText(300, "Keep the description under 300 characters"),
  type: z.enum(PROJECT_TYPES, { errorMap: () => ({ message: "Choose a project type" }) }),
  icon: z.enum(PROJECT_ICONS).default("code"),
  repoUrl: optionalText(500, "URL is too long").refine(
    (v) => v === null || /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(v),
    "Use a GitHub repo URL like https://github.com/you/repo",
  ),
  monitorId: optionalText(25, "Invalid monitor"),
});

/** PATCH accepts any subset of the fields, plus status for archive/unarchive. */
export const projectUpdateSchema = projectSchema.partial().extend({
  status: z.enum(["active", "archived"]).optional(),
});

export type ProjectInput = z.infer<typeof projectSchema>;
