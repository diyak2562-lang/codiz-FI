import { COOKIE_NAME } from "@shared/const";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { getSessionCookieOptions } from "./_core/cookies";
import { ENV } from "./_core/env";
import { upsertUser } from "./db";

// Admin credentials are validated server-side. Rotate this deployment's
// organizer credential before making the application publicly reachable.
const ADMIN_USERNAME = "codiz_admin";
const ADMIN_PASSWORD_HASH = "$2b$10$2rbQIZv9zOAzCpAxtAHfNu7pWotyk0rUJBwUc1ucEbgSIJDsKMpe.";

// A fixed openId for the admin (not tied to any real OAuth user)
const ADMIN_OPEN_ID = "admin_codiz_panel";

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function getSessionSecret(): Buffer {
  const secret = process.env.JWT_SECRET || ENV?.cookieSecret;
  if (!isNonEmptyString(secret)) {
    throw new Error("[Auth] Missing JWT_SECRET");
  }
  return Buffer.from(secret);
}

async function signAdminSession(): Promise<string> {
  const { SignJWT } = await import("jose");
  const issuedAt = Date.now();
  const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;
  const expiresInMs = ONE_YEAR_MS;
  const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1000);
  const secretKey = getSessionSecret();

  return new SignJWT({
    openId: ADMIN_OPEN_ID,
    appId: process.env.VITE_APP_ID || ENV?.appId || "codiz",
    name: "Codiz Admin",
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(expirationSeconds)
    .sign(secretKey);
}

export function registerAdminRoutes(app: Router) {
  // Admin login endpoint
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          success: false,
          error: "Username and password are required",
        });
      }

      // Verify credentials
      const usernameMatch = username === ADMIN_USERNAME;
      const passwordMatch = usernameMatch
        ? await bcrypt.compare(password, ADMIN_PASSWORD_HASH)
        : false;

      if (!usernameMatch || !passwordMatch) {
        return res.status(401).json({
          success: false,
          error: "Invalid username or password",
        });
      }

      // Upsert the admin user in the database
      await upsertUser({
        openId: ADMIN_OPEN_ID,
        name: "Codiz Admin",
        email: null,
        loginMethod: "password",
        role: "admin",
        lastSignedIn: new Date(),
      });

      // Create a session token for the admin
      const sessionToken = await signAdminSession();

      // Set the session cookie
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, {
        ...cookieOptions,
        maxAge: 1000 * 60 * 60 * 24 * 365, // 1 year
      });

      return res.json({
        success: true,
        user: {
          openId: ADMIN_OPEN_ID,
          name: "Codiz Admin",
          role: "admin",
        },
      });
    } catch (err: any) {
      console.error("[Admin Login Error]", err);
      return res.status(500).json({
        success: false,
        error: "Internal server error",
      });
    }
  });

  // Admin logout endpoint
  app.post("/api/admin/logout", async (req, res) => {
    const cookieOptions = getSessionCookieOptions(req);
    res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return res.json({ success: true });
  });
}
