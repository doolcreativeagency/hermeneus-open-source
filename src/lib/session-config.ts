import type { SessionOptions } from "iron-session";

export interface SessionData {
  userId: string;
  email: string;
  name: string;
  role: "admin" | "user";
}

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET ?? "development-secret-min-32-characters-long",
  cookieName: "hermeneus_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  },
};
