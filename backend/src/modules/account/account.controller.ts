
import type { Request, Response } from "express";

import { changePasswordSchema } from "./account.schemas.js";
import { changeStudentPassword } from "./account.service.js";
import { sendPasswordChangedEmail } from "../auth/services/email.service.js";
import { db } from "../../db/client.js";
import { users, profiles } from "../../db/schema.js";
import { eq } from "drizzle-orm";
import {
  getStudentSessions,
  revokeStudentSession,
} from "./session-management.service.js";
import { z } from "zod";
import {
  requestAccountDeletion,
  cancelAccountDeletion,
} from "./account-deletion.service.js";

export async function changePasswordController(
  req: Request,
  res: Response
) {
  try {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const validation = changePasswordSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid password information.",
        errors: validation.error.flatten(),
      });
      return;
    }

    const { currentPassword, newPassword } = validation.data;

    const changed = await changeStudentPassword(
      req.auth.userId,
      req.auth.sessionId,
      currentPassword,
      newPassword
    );

    if (!changed) {
      res.status(400).json({
        success: false,
        message: "Unable to change password. Check your current password and account status.",
      });
      return;
    }

    // Retrieve notification details after the password change.
    const [student] = await db
      .select({
        email: users.email,
        firstName: profiles.firstName,
      })
      .from(users)
      .innerJoin(profiles, eq(users.id, profiles.userId))
      .where(eq(users.id, req.auth.userId))
      .limit(1);

    // Email failure must not undo a successful password change.
    if (student) {
      try {
        await sendPasswordChangedEmail(
          student.email,
          student.firstName
        );
      } catch (emailError) {
        console.error(
          "Password change notification failed:",
          emailError
        );
      }
    }

    res.status(200).json({
      success: true,
      message: "Your password has been changed successfully.",
    });
  } catch (error) {
    console.error("Change password error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to change your password.",
    });
  }
}


const sessionIdSchema = z.string().uuid();

// GET /api/account/sessions
export async function getSessionsController(
  req: Request,
  res: Response
) {
  try {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const activeSessions = await getStudentSessions(
      req.auth.userId
    );

    res.status(200).json({
      success: true,
      currentSessionId: req.auth.sessionId,
      sessions: activeSessions,
    });
  } catch (error) {
    console.error("Get sessions error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve active sessions.",
    });
  }
}

// DELETE /api/account/sessions/:sessionId
export async function revokeSessionController(
  req: Request,
  res: Response
) {
  try {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const validation = sessionIdSchema.safeParse(
      req.params.sessionId
    );

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid session ID.",
      });
      return;
    }

    const revoked = await revokeStudentSession(
      req.auth.userId,
      validation.data
    );

    if (!revoked) {
      res.status(404).json({
        success: false,
        message: "Active session not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Session revoked successfully.",
    });
  } catch (error) {
    console.error("Revoke session error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to revoke session.",
    });
  }
}


export async function requestDeletionController(
  req: Request,
  res: Response
) {
  try {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const requested = await requestAccountDeletion(
      req.auth.userId
    );

    if (!requested) {
      res.status(400).json({
        success: false,
        message: "Unable to submit account deletion request.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message:
        "Account deletion requested. Your active sessions have been revoked.",
    });
  } catch (error) {
    console.error("Account deletion request error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit account deletion request.",
    });
  }
}

export async function cancelDeletionController(
  req: Request,
  res: Response
) {
  try {
    if (!req.auth) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const cancelled = await cancelAccountDeletion(
      req.auth.userId
    );

    if (!cancelled) {
      res.status(400).json({
        success: false,
        message: "No pending deletion request was found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Account deletion request cancelled.",
    });
  } catch (error) {
    console.error("Cancel deletion error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to cancel deletion request.",
    });
  }
}
