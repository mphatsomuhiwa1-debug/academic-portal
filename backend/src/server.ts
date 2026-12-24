
import express from "express";

import { testDatabaseConnection } from "./db/client.js";
import authRouter from "./modules/auth/auth.routes.js";
import profileRouter from "./modules/profile/profile.routes.js";
import accountRouter from "./modules/account/account.routes.js";
import academicRouter from "./modules/academic/academic.routes.js";

const app = express();

const PORT = Number(process.env.PORT) || 5000;

// Parse incoming JSON requests.
app.use(express.json({ limit: "100kb" }));

// Authentication API.
app.use("/api/auth", authRouter);

// Profile API.
app.use("/api/auth", authRouter);
app.use("/api/profile", profileRouter);

// Account API.
app.use("/api/account", accountRouter);

// Academic API.
app.use("/api/academic", academicRouter);

// Server health check.
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "STUDY HUB Server is running",
  });
});

// Start the server after confirming database connectivity.
async function startServer() {
  try {
    await testDatabaseConnection();

    app.listen(PORT, () => {
      console.log(`Study Hub server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error(
      "Failed to start server due to database connection error:",
      error
    );

    process.exit(1);
  }
}

startServer();
