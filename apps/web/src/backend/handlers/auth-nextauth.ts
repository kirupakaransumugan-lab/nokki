import { handlers } from "@/backend/auth/config";

/** GET/POST /api/auth/* (sign-in, sign-out, session, CSRF), handled by Auth.js. */
export const { GET, POST } = handlers;
