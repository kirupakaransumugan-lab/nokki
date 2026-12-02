import { z } from "zod";

export const PASSWORD_MIN = 8;
// bcrypt only uses the first 72 bytes of a password, so longer input would be silently ignored.
export const PASSWORD_MAX = 72;

export const passwordRule = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
  .max(PASSWORD_MAX, `Use ${PASSWORD_MAX} characters or fewer`);
// TODO(human): add any extra password strength rules here (chain .regex(...) or .refine(...) above)

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your full name").max(120, "Name is too long"),
    email: z.string().trim().toLowerCase().email("Enter a valid email address").max(191, "Email is too long"),
    password: passwordRule,
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "Please accept the Terms of Service and Privacy Policy" }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });

export type RegisterInput = z.infer<typeof registerSchema>;

// Login only checks the shape: password strength rules apply at sign-up, not here.
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password").max(PASSWORD_MAX),
});
