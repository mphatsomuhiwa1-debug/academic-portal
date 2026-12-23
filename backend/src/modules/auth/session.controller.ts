
import type { Request, Response } from "express";
import { createHash } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { db } from "../../db/client.js";
import { sessions, users, profiles } from "../../db/schema.js";

import { loginUser } from "./services/login.service.js";
import { refreshUserSession } from "./services/refresh-token.service.js";


// Validate incoming login data.
const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
});

// Validate native refresh/logout requests.
const refreshSchema = z.object({
  refreshToken: z.string().regex(/^[a-f0-9]{64}$/i),
});

// Identify whether the request comes from the native Android app.
function isNativeClient(req: Request): boolean {
  return req.headers["x-client-type"] === "native";
}

// Read refresh token from the native request body or browser cookie.
function getRefreshToken(req: Request): string | undefined {
  if (isNativeClient(req)) {
    const result = refreshSchema.safeParse(req.body);
    return result.success ? result.data.refreshToken : undefined;
  }

  const cookieHeader = req.headers.cookie;

  if (!cookieHeader) {
    return undefined;
  }

  const cookies = cookieHeader.split(";");

  const refreshCookie = cookies.find((cookie) =>
    cookie.trim().startsWith("study_hub_refresh=")
  );

  if (!refreshCookie) {
    return undefined;
  }

  return decodeURIComponent(
    refreshCookie.trim().substring("study_hub_refresh=".length)
  );
}

// Configure the browser refresh-token cookie.
function setRefreshCookie(res: Response, token: string, expiresAt: Date) {
  res.cookie("study_hub_refresh", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth",
    expires: expiresAt,
  });
}

// Remove the browser refresh-token cookie.
function clearRefreshCookie(res: Response) {
  res.clearCookie("study_hub_refresh", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth",
  });
}

// POST /api/auth/login
export async function loginController(req: Request, res: Response) {
  try {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid email and password.",
      });
      return;
    }

    const login = await loginUser(
      result.data.email,
      result.data.password
    );

    if (!login) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password, or account not yet active.",
      });
      return;
    }

    // Browser: store refresh token in an HttpOnly cookie.
    // Android: return it for storage in secure device storage.
    if (isNativeClient(req)) {
      res.status(200).json({
        success: true,
        message: "Login successful.",
        student: login.student,
        accessToken: login.accessToken,
        accessExpiresAt: login.accessExpiresAt,
        refreshToken: login.session.refreshToken,
        refreshExpiresAt: login.session.refreshExpiresAt,
      });
      return;
    }

    setRefreshCookie(
      res,
      login.session.refreshToken,
      login.session.refreshExpiresAt
    );

    res.status(200).json({
      success: true,
      message: "Login successful.",
      student: login.student,
      accessToken: login.accessToken,
      accessExpiresAt: login.accessExpiresAt,
    });
  } catch (error) {
    console.error("Login controller error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to complete login.",
    });
  }
}

// POST /api/auth/refresh
export async function refreshController(req: Request, res: Response) {
  try {
    const refreshToken = getRefreshToken(req);

    if (!refreshToken) {
      res.status(401).json({
        success: false,
        message: "Refresh token is missing or invalid.",
      });
      return;
    }

    const result = await refreshUserSession(refreshToken);

    if (!result) {
      clearRefreshCookie(res);

      res.status(401).json({
        success: false,
        message: "Session expired or invalid. Please sign in again.",
      });
      return;
    }

    if (isNativeClient(req)) {
      res.status(200).json({
        success: true,
        accessToken: result.accessToken,
        accessExpiresAt: result.accessExpiresAt,
        refreshToken: result.refreshToken,
        refreshExpiresAt: result.refreshExpiresAt,
      });
      return;
    }

    setRefreshCookie(
      res,
      result.refreshToken,
      result.refreshExpiresAt
    );

    res.status(200).json({
      success: true,
      accessToken: result.accessToken,
      accessExpiresAt: result.accessExpiresAt,
    });
  } catch (error) {
    console.error("Refresh controller error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to refresh session.",
    });
  }
}

// POST /api/auth/logout
export async function logoutController(req: Request, res: Response) {
  try {
    const refreshToken = getRefreshToken(req);

    if (refreshToken) {
      const tokenHash = createHash("sha256")
        .update(refreshToken)
        .digest("hex");

      await db
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(sessions.tokenHash, tokenHash),
            isNull(sessions.revokedAt)
          )
        );
    }

    clearRefreshCookie(res);

    res.status(200).json({
      success: true,
      message: "You have been signed out.",
    });
  } catch (error) {
    console.error("Logout controller error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to complete logout.",
    });
  }
}

// POST /api/auth/logout-all
export async function logoutAllController(req: Request, res: Response) {
  try {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const now = new Date();

    await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(
        and(
          eq(sessions.userId, req.auth.userId),
          isNull(sessions.revokedAt)
        )
      );

    clearRefreshCookie(res);

    res.status(200).json({
      success: true,
      message: "All active sessions have been signed out.",
    });
  } catch (error) {
    console.error("Logout all controller error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to sign out all sessions.",
    });
  }
}

// GET /api/auth/me
export async function meController(req: Request, res: Response) {
  try {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const [student] = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: profiles.firstName,
        lastName: profiles.lastName,
      })
      .from(users)
      .innerJoin(profiles, eq(users.id, profiles.userId))
      .where(eq(users.id, req.auth.userId))
      .limit(1);

    if (!student) {
      res.status(404).json({
        success: false,
        message: "Student account not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      student,
    });
  } catch (error) {
    console.error("Current student controller error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve student information.",
    });
  }
}
