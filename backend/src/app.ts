
import express from "express";

import authRouter from "./modules/auth/auth.routes.js";
import profileRouter from "./modules/profile/profile.routes.js";
import accountRouter from "./modules/account/account.routes.js";
import academicRouter from "./modules/academic/academic.routes.js";

import studyPlanningRouter from "./modules/study-planning/study-planning.routes.js";
import studyTaskRouter from "./modules/study-planning/study-task.routes.js";
import studyScheduleRouter from "./modules/study-planning/scheduling/study-schedule.routes.js";

const app = express();

// Parse incoming JSON requests.
app.use(express.json({ limit: "100kb" }));

// Authentication API.
app.use("/api/auth", authRouter);

// Profile API.
app.use("/api/profile", profileRouter);

// Account API.
app.use("/api/account", accountRouter);

// Academic API.
app.use("/api/academic", academicRouter);

// Study Planning API.
app.use("/api/study-planning", studyPlanningRouter);

// Study Task API.
app.use("/api/study-planning", studyTaskRouter);

// Study Scheduling API.
app.use("/api/study-planning", studyScheduleRouter);

// Server health check.
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "Study Hub. Server is running",
  });
});

export default app;
