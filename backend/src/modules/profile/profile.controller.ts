
import type { Request, Response } from "express";

import { updateProfileSchema } from "./profile.schemas.js";
import {
  getStudentProfile,
  updateStudentProfile,
} from "./profile.service.js";

// GET /api/profile
export async function getProfileController(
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

    const student = await getStudentProfile(req.auth.userId);

    if (!student) {
      res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      student,
    });
  } catch (error) {
    console.error("Get profile error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve student profile.",
    });
  }
}

// PATCH /api/profile
export async function updateProfileController(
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

    const validation = updateProfileSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid profile information.",
        errors: validation.error.flatten(),
      });
      return;
    }

    const updatedProfile = await updateStudentProfile(
      req.auth.userId,
      validation.data
    );

    if (!updatedProfile) {
      res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      profile: updatedProfile,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update student profile.",
    });
  }
}
