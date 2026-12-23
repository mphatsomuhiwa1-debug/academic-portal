
import type { Request, Response, NextFunction } from "express";
import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "../../db/client.js";
import { sessions, users } from "../../db/schema.js";
import { verifyAccessToken } from "./services/token.service.js";

export interface AuthContext {
  userId: string;
  sessionId: string;
}

// Extend Express Request so controllers can access the authenticated user.
declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // 1. Read the Authorization header.
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    // 2. Extract the access token.
    const accessToken = authorization.slice(7).trim();

    if (!accessToken) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication credentials.",
      });
      return;
    }

    // 3. Verify the JWT signature, issuer, audience and expiry.
    const tokenPayload = await verifyAccessToken(accessToken);

    if (!tokenPayload) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired access token.",
      });
      return;
    }

    // 4. Confirm that the session is still active in the database.
    const now = new Date();

    const [activeSession] = await db
      .select({
        userId: sessions.userId,
        sessionId: sessions.id,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(
          eq(sessions.id, tokenPayload.sessionId),
          eq(sessions.userId, tokenPayload.userId),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, now),
          eq(users.accountStatus, "active")
        )
      )
      .limit(1);

    if (!activeSession) {
      res.status(401).json({
        success: false,
        message: "Your session is no longer active. Please sign in again.",
      });
      return;
    }

    // 5. Attach authenticated identity to the request.
    req.auth = {
      userId: activeSession.userId,
      sessionId: activeSession.sessionId,
    };

    // 6. Allow the request to continue to its controller.
    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);

    res.status(500).json({
      success: false,
      message: "An authentication error occurred.",
    });
  }
}
